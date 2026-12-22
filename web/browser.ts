import type { Result } from "./main";
type Book = Omit<NonNullable<Result["book"]>, "evidence"> & {
  trigger: string;
  symptom: string;
  test: Result["test"];
};
type Issue = { id: string; title: string; route: string };
type Catalog = { books: Book[]; issues: Issue[] };
let cached: Catalog | undefined;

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
): Promise<Result> {
  if (!cached)
    cached = (await (await fetch("./catalog.json")).json()) as Catalog;
  const { books, issues } = cached;
  const similar = rank(report, issues);
  const hits = model ? (await import("./minilm")).find(report, issues) : [];
  const ranked = await hits;
  const semantic = ranked.slice(0, 2);
  const matches = books.flatMap((b) => {
    const spans = evidence(report, b);
    return spans ? [{ ...b, evidence: spans }] : [];
  });
  const blocked =
    /больше не|исправлено|не перекрывает|\b(no longer|fixed|resolved|never|doesn['’]t|does not|works fine|no duplicates?|nothing|i want to|how can i)\b/i.test(
      report,
    );
  const best = ranked[0];
  if (!matches.length && best && report.trim().split(/\s+/).length >= 4) {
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
      matches.push({ ...candidate, evidence: ["Semantic match", best.id] });
  }
  const book = !blocked && matches.length === 1 ? matches[0] : null;
  const mode = model ? "MiniLM + BM25" : "Browser";
  const reason = blocked
    ? "Possible negation or resolved report."
    : matches.length > 1
      ? "Multiple issues detected."
      : "No clear playbook match.";
  const draft = book
    ? [
        "## " + book.title,
        "Matched: " + book.evidence.join(" + "),
        "**Reproduce** " + book.steps,
        "**Regression check** " + book.check,
        ...(semantic.length ? semantic : similar).map(
          (i) => i.id + " · " + i.title,
        ),
        "Draft for human review.",
      ].join("\n\n")
    : reason +
      " Describe one action, its expected result and what went wrong. Try a navigation, refresh, duplicate save, deep link, keyboard or offline issue.";
  return { book, mode, draft, semantic, similar, test: book?.test ?? null };
}
