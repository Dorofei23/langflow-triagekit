import { retrieve, cite, type Chunk, type Source } from "./rag.ts";
import type { Result } from "./shared";
type Book = Omit<NonNullable<Result["book"]>, "evidence"> & {
  trigger: string;
  symptom: string;
  test: Result["test"];
};
type Issue = { id: string; title: string; route: string };
export type Catalog = { books: Book[]; issues: Issue[] };
let cached: Catalog | undefined;

const genericWords = new Set(
  "the a this my it is looks seems feels app application page screen ui very really strange odd weird wrong bad broken off something with это этот мой экран страница приложение выглядит как то очень странно непонятно плохо".split(
    " ",
  ),
);
export function missingDetail(report: string) {
  return (report.toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? []).every((w) =>
    genericWords.has(w),
  );
}
const stop = new Set(
  "the in from and on to an of after a is my at for it when".split(" "),
);
function words(text: string) {
  return (text.toLowerCase().match(/[a-z0-9]+/g) || []).filter(
    (x) => !stop.has(x),
  );
}
function rank(report: string, issues: Issue[]) {
  const docs = issues.map((i) => words(i.title)),
    query = [...new Set(words(report))];
  const n = docs.length,
    mean = docs.flat().length / n;
  return docs
    .flatMap((doc, i) => {
      const terms = query.filter((t) => doc.includes(t));
      if (terms.length < 2) return [];
      const k = 1.2 * (0.25 + (0.75 * doc.length) / mean);
      const score = terms.reduce((total, t) => {
        const freq = doc.filter((w) => w === t).length;
        const df = docs.filter((d) => d.includes(t)).length;
        return (
          total +
          (Math.log(1 + (n - df + 0.5) / (df + 0.5)) * freq * 2.2) / (freq + k)
        );
      }, 0);
      return [{ ...issues[i], score: +score.toFixed(2) }];
    })
    .sort((a, b) => b.score - a.score)
    .slice(0, 2);
}
const ru: Record<string, [RegExp, RegExp]> = {
  "NAV-01": [/назад|возврат|возвращ/i, /прокрут|начал|позици|наверх/i],
  "SYNC-02": [/возвращ|открыва|возврат|фона/i, /старые|устарел|не обнов/i],
  "SAVE-03": [/дважды|два раза|две |дубли/i, /сохран|запис|отправ/i],
  "LINK-04": [/ссылк|диплинк/i, /главн|не тот|не туда/i],
  "INPUT-05": [/клавиатур/i, /перекры|закрыва|скрыва|заслон/i],
  "QUEUE-06": [/офлайн|без сети|авиарежим/i, /исчез|пропал|потер/i],
};
function evidence(text: string, book: Book) {
  const pair = [book.trigger, book.symptom].map(
    (s) => new RegExp("\\b(?:" + s + ")\\b", "i"),
  );
  for (const sentence of text.split(/[.!?]+/)) {
    for (const patterns of [pair, ru[book.id] || []]) {
      const hits = patterns
        .map((p) => sentence.match(p)?.[0])
        .filter((v): v is string => !!v);
      if (hits.length === 2) return hits;
    }
  }
}
export async function analyzeBrowser(
  report: string,
  model: boolean,
  generative = false,
  notify: (s: string) => void = () => {},
  signal = new AbortController().signal,
  update: (trace: Result["trace"], id: string) => void = () => {},
  chunks: Chunk[] = [],
  meter?: (u: import("./metrics").Usage) => void,
): Promise<Result> {
  const vague = missingDetail(report);
  let sources: Source[] | undefined;
  if (!cached)
    cached = (await (await fetch("./catalog.json")).json()) as Catalog;
  const { books, issues } = cached;
  const operations: string[] = await (await fetch("./workflow.json")).json();
  const trace: Result["trace"] = [];
  let similar: Result["similar"] = [],
    ranked: (Issue & { score: number })[] = [];
  let probe: string | undefined;
  let book: Result["book"] = null,
    test: Result["test"] = null,
    draft = "",
    blocked = false;
  let matches: (Book & { evidence: string[] })[] = [];
  const mode = generative ? "Qwen" : model ? "MiniLM + BM25" : "Browser";
  for (const id of operations) {
    update([...trace], id);
    const start = performance.now();
    signal.throwIfAborted();
    let detail = "";
    switch (id) {
      case "intake":
        if (!report.trim() || report.length > 2000)
          throw Error("Enter 1–2000 characters.");
        blocked =
          /больше не|исправлено|не перекрывает|\b(no longer|fixed|resolved|never|doesn['’]t|does not|works fine|no duplicates?|nothing|i want to|how can i)\b/i.test(
            report,
          );
        detail = blocked
          ? "Potential negation or resolution"
          : report.length + " characters";
        break;
      case "triage":
        matches = books.flatMap((b) => {
          const spans = evidence(report, b);
          return spans ? [{ ...b, evidence: spans }] : [];
        });
        detail = matches.map((x) => x.id).join(", ") || "No exact match";
        break;
      case "retrieve": {
        similar = rank(report, issues);
        if (model) {
          notify("Running MiniLM");
          ranked = await (await import("./minilm")).find(report, issues);
        }
        const best = ranked[0];
        if (
          !vague &&
          !matches.length &&
          best &&
          report.trim().split(/\s+/).length >= 4
        ) {
          const next = ranked.find((x) => x.route !== best.route)?.score || 0;
          const support = ranked
            .slice(1)
            .some((x) => x.route === best.route && x.score >= 0.4);
          const candidate = books.find((x) => x.id === best.route);
          if (
            candidate &&
            best.score >= (support ? 0.45 : 0.5) &&
            best.score - next >= 0.055
          )
            matches.push({
              ...candidate,
              evidence: ["Semantic match", best.id],
            });
        }
        detail =
          [
            ...new Set([...ranked.slice(0, 2), ...similar].map((x) => x.id)),
          ].join(" · ") || "No similar tickets";
        if (chunks.length) {
          sources = await retrieve(report, chunks, model, notify, signal);
          detail +=
            " · " +
            sources.length +
            (sources.length === 1 ? " passage" : " passages");
        }
        break;
      }
      case "plan": {
        const selected = !blocked && matches.length === 1 ? matches[0] : null;
        book = selected;
        if (
          generative &&
          !vague &&
          !blocked &&
          matches.length <= 1 &&
          report.trim().length >= 12
        ) {
          const context = [
            ...(sources || []).map(
              (s, i) => "[" + (i + 1) + "] " + s.text.slice(0, 155),
            ),
            selected?.title,
            selected?.steps,
            ...similar.map((x) => x.title),
          ]
            .filter(Boolean)
            .join(" · ");
          const proposal = await (
            await import("./qwen")
          ).plan(report, context, notify, signal, meter);
          book = {
            ...proposal,
            id: selected?.id || "CUSTOM",
            evidence: selected?.evidence || ["Model proposal"],
          };
        }
        detail = book ? mode + " · " + book.title : "Clarification requested";
        break;
      }
      case "tests":
        test = book
          ? (matches.find((x) => x.id === book?.id)?.test ?? null)
          : null;
        detail = test
          ? "Detox template · " + book?.id
          : book
            ? "Manual check only"
            : "Waiting for evidence";
        break;
      case "validate": {
        if (
          book &&
          book.id !== "CUSTOM" &&
          !matches.some((b) => b.id === book?.id)
        )
          throw Error("Unverified route");
        if (generative && book && report.trim().length >= 12) {
          probe = await (
            await import("./qwen")
          ).review(report, book.steps, notify, signal, meter);
        }
        const reason = blocked
          ? "Possible negation or resolved report."
          : matches.length > 1
            ? "Multiple issues detected."
            : "No clear playbook match.";
        draft = book
          ? [
              "## " + book.title,
              "Evidence: " + book.evidence.join(" + "),
              "**Reproduce** " + book.steps,
              "**Regression check** " + book.check,
              ...(ranked.length ? ranked.slice(0, 2) : similar).map(
                (i) => i.id + " · " + i.title,
              ),
              ...(probe ? ["Additional pass criterion: " + probe] : []),
              "Draft for human review.",
            ].join("\n\n")
          : reason +
            " Describe one action, its expected result and what went wrong.";
        detail = book ? "Draft ready for review" : "No test issued";
        break;
      }
      default:
        throw Error("Unexpected workflow step");
    }
    trace.push({ id, ms: performance.now() - start, detail });
  }
  signal.throwIfAborted();
  const result: Result = {
    sources,
    book,
    mode,
    draft,
    semantic: ranked.slice(0, 2),
    similar,
    test,
    trace,
    probe,
  };
  cite(result);
  return result;
}
