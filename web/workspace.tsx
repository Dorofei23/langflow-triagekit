import { Outcome } from "./outcome";
import { CopyReport } from "./home";
import { hypothesis } from "./investigate";
import { Sources, Reference, Compare } from "./library";
import { playwrightSpec } from "./spec";
import { useState } from "react";
import {
  Activity,
  BookOpen,
  Boxes,
  Check,
  ChevronRight,
  ClipboardCheck,
  Code2,
  Database,
  Download,
  FileInput,
  GitBranch,
  Layers,
  ScanSearch,
  Search,
  ShieldCheck,
  Sparkles,
  Waypoints,
  ArrowUpRight,
} from "lucide-react";
import {
  download,
  Linear,
  pages,
  type Trace,
  type Run,
  type Status,
} from "./shared";
import catalog from "./catalog.json";
import comparison from "../evaluation/semantic.json";
import results from "../evaluation/results.json";
export const repo = "https://github.com/Dorofei23/langflow-triagekit";
export const stages = [
  {
    id: "intake",
    icon: FileInput,
    name: "Input guardrails",
    info: "Check report length and flag possible resolution language. Screenshot text is editable before submission.",
  },
  {
    id: "triage",
    icon: GitBranch,
    name: "Issue triage",
    info: "Look for an action and symptom in the same sentence. Multiple competing candidates trigger clarification in browser mode.",
  },
  {
    id: "retrieve",
    icon: Database,
    name: "Issue retrieval",
    info: "BM25 ranks shared words. Optional MiniLM compares the report to two descriptions of each ticket. Similarity alone does not establish a duplicate.",
  },
  {
    id: "plan",
    icon: Sparkles,
    name: "QA planning",
    info: "Choose a matching playbook, ask for details or draft a new test with the selected language model.",
  },
  {
    id: "tests",
    icon: Code2,
    name: "Test generation",
    info: "Compile a Detox template for known routes. Custom scenarios get a manual check. The device and application fixtures remain yours.",
  },
  {
    id: "validate",
    icon: ShieldCheck,
    name: "Evidence check",
    info: "Check route membership and output structure. A reviewer must confirm observed behavior and expected results.",
  },
];
export function TracePanel({
  trace,
  active,
  full = false,
}: {
  trace: Trace[];
  active: string;
  full?: boolean;
}) {
  const [step, setStep] = useState(0);
  const sum = trace.reduce((s, t) => s + t.ms, 0);
  return (
    <div className={"flow card " + (full ? "expanded" : "")}>
      <div className="between">
        <h3>
          <Waypoints />
          Workflow
        </h3>
        <span className="tag">
          {active
            ? "Running"
            : trace.length
              ? sum.toFixed(1) + " ms"
              : "6 stages"}
        </span>
      </div>
      <div className="pipeline">
        {stages.map(({ id, icon: Icon, name }, i) => {
          const row = trace.find((t) => t.id === id);
          return (
            <button
              className={
                "node " +
                (row ? "done " : "") +
                (active === id ? "current " : "") +
                (step === i ? "chosen" : "")
              }
              key={id}
              onClick={() => setStep(i)}
            >
              <i>
                <Icon />
              </i>
              <div>
                <b>{name}</b>
                {(row || full) && (
                  <small>{row?.detail || "Waiting for a run"}</small>
                )}
              </div>
              <em>
                {row
                  ? row.ms.toFixed(1) + " ms"
                  : active === id
                    ? "Running"
                    : "0" + (i + 1)}
              </em>
              {row ? <Check /> : <ChevronRight />}
            </button>
          );
        })}
      </div>
      <div className="explain">
        <b>{stages[step].name}</b>
        <p>{stages[step].info}</p>
      </div>
      {full && (
        <small>
          {pages
            ? "Browser runtime · Stage order from the Langflow graph"
            : "Langflow Runtime · Studio.json"}{" "}
          · Compute times exclude UI rendering and transport.
        </small>
      )}
    </div>
  );
}

export function Output({
  run,
  status,
  children,
}: {
  run: Run;
  status: Status;
  children?: React.ReactNode;
}) {
  const [tab, set] = useState("Plan");
  const [tools, toggle] = useState(false);
  const r = run.result,
    b = r.book;
  const spec = playwrightSpec(b?.id || "");
  const tabs = [
    "Plan",
    ...(r.evidence ? ["Evidence"] : []),
    ...(r.sources ? ["Sources"] : []),
    ...(r.baseline ? ["Compare"] : []),
    ...(tools
      ? [
          "Matches",
          "Detox",
          ...(spec ? ["Playwright"] : []),
          ...(pages ? [] : ["Linear"]),
        ]
      : []),
  ];
  return (
    <section className="card output" id="result">
      {tab === "Plan" && (
        <Outcome
          state="draft"
          title={r.book ? "Test plan ready" : "Draft for review"}
          next={
            r.book
              ? "Check the steps, then copy the report or send it for review."
              : "Add details about the action and the expected behavior."
          }
        >
          {r.book
            ? "This plan describes what to test. Browser runs have their own results."
            : "Confirm the suggested behavior before testing."}
        </Outcome>
      )}
      <div className="between">
        <div className="tabs">
          {tabs.map((t) => (
            <button key={t} aria-pressed={tab === t} onClick={() => set(t)}>
              {t}
            </button>
          ))}
          <button
            aria-expanded={tools}
            onClick={() => {
              if (tools) set("Plan");
              toggle(!tools);
            }}
          >
            {tools ? "Fewer tools" : "Tools & code"}
          </button>
        </div>
        <button
          aria-label="Download QA report"
          title="Download Markdown"
          onClick={() => download("triage.md", run.report + "\n\n" + r.draft)}
        >
          <Download /> Markdown
        </button>
      </div>
      {tab === "Evidence" && r.evidence && (
        <>
          <div className="label">
            {pages ? "Synthetic records" : "Selected MCP records"} · For review
          </div>
          {hypothesis(r.evidence) && <p>{hypothesis(r.evidence)}</p>}
          {r.evidence.map((x) => (
            <div key={x.provider + x.key} className="quote">
              <b>
                {x.provider} · {x.kind} {x.key}
              </b>
              <p>{x.title}</p>
              <small>{x.detail}</small>
              {x.url && (
                <a href={x.url} target="_blank" rel="noreferrer">
                  {" "}
                  Open source <ArrowUpRight />
                </a>
              )}
            </div>
          ))}
          <small>
            Sources shows only the highest-ranked passages. Evidence includes
            every selected record.
          </small>
        </>
      )}
      {tab === "Plan" && (
        <>
          <div className="label">
            {b?.id || "ASK"} · {r.mode} · For review
          </div>
          <h2>{b?.title || "Needs clarification"}</h2>
          {b ? (
            <>
              <div className="tags">
                {b.evidence.map((s, i) => (
                  <span key={i}>{s}</span>
                ))}
              </div>
              <div className="instruction">
                <ScanSearch />
                <div>
                  <b>How to reproduce</b>
                  <p>{b.steps}</p>
                </div>
              </div>
              <div className="instruction">
                <ClipboardCheck />
                <div>
                  <b>Expected result</b>
                  <p>{b.check}</p>
                </div>
              </div>
              {r.probe && <p>Additional check · {r.probe}</p>}
              <div className="copy23">
                <CopyReport text={run.report + "\n\n" + r.draft} />
                <small>Draft for review. No device tests have run.</small>
              </div>
            </>
          ) : (
            children || <p>{r.draft.replace(/^.*?— /, "")}</p>
          )}
        </>
      )}
      {tab === "Sources" && <Sources r={r} />}
      {tab === "Compare" && <Compare r={r} />}
      {tab === "Plan" && <Reference r={r} show={() => set("Sources")} />}
      {tab === "Matches" && (
        <>
          {[r.semantic, r.similar].map((items, i) => (
            <div key={i}>
              <h3>
                {i ? "BM25 · Keyword matches" : "MiniLM · Semantic matches"}
              </h3>
              {items.map((item) => (
                <div className="item" key={item.id}>
                  <b>{item.id}</b>
                  <span>{item.title}</span>
                  <code>{item.score}</code>
                </div>
              ))}
              {!items.length && (
                <p>
                  {!i && pages && r.mode !== "MiniLM + BM25"
                    ? "Choose Semantic search for vector results."
                    : "No close matches."}
                </p>
              )}
            </div>
          ))}
          <small>
            Ranking scores are not probabilities. All tickets are synthetic.
          </small>
        </>
      )}
      {tab === "Detox" &&
        (r.test ? (
          <>
            <div className="between">
              <h3>{r.test.source}</h3>
              <button onClick={() => download(b?.id + ".e2e.js", r.test!.code)}>
                <Download /> .e2e.js
              </button>
            </div>
            <p>{r.test.fixture}</p>
            <pre>{r.test.code}</pre>
            <small>
              Adapt testIDs and fixtures before running. The template covers the
              playbook, not every generated step.
            </small>
          </>
        ) : (
          <p>
            There is no verified device template for this case. Use the manual
            plan or add more detail.
          </p>
        ))}
      {tab === "Playwright" && (
        <>
          <div className="between">
            <h3>Web equivalent</h3>
            <button onClick={() => download(b?.id + ".spec.ts", spec)}>
              <Download />
              .spec.ts
            </button>
          </div>
          <p>
            Configure baseURL, fixtures and selectors. Mobile browser tests do
            not cover native behavior.
          </p>
          <pre>{spec}</pre>
        </>
      )}
      {tab === "Linear" && <Linear run={run} team={status.team} />}
    </section>
  );
}
export function Knowledge({ use }: { use: (report: string) => void }) {
  const [q, query] = useState("");
  const [route, filter] = useState("");
  const list = catalog.issues.filter(
    (x) =>
      (!route || x.route === route) &&
      (x.title + " " + x.id).toLowerCase().includes(q.toLowerCase()),
  );
  return (
    <>
      <div className="toolbar">
        <div className="search">
          <Search />
          <input
            aria-label="Search tickets"
            placeholder="Search ticket ID or title"
            value={q}
            onChange={(e) => query(e.target.value)}
          />
        </div>
        <select
          aria-label="Playbook"
          value={route}
          onChange={(e) => filter(e.target.value)}
        >
          <option value="">All playbooks</option>
          {catalog.books.map((b) => (
            <option value={b.id} key={b.id}>
              {b.title}
            </option>
          ))}
        </select>
      </div>
      <div className="cards">
        {list.map((i) => (
          <div key={i.id} className="card ticket">
            <div className="between">
              <code>{i.id}</code>
              <span className="tag">{i.route}</span>
            </div>
            <h3>{i.title}</h3>
            <p>{catalog.books.find((b) => b.id === i.route)?.check}</p>
            <button onClick={() => use(i.title)}>
              Try report <ArrowUpRight />
            </button>
          </div>
        ))}
      </div>
      {!list.length && <p>No tickets match these filters.</p>}
    </>
  );
}
export function Evaluations({ use }: { use: (s: string) => void }) {
  const [filter, set] = useState("All runs");
  const [hybrid, choose] = useState(false);
  const models = new Map(comparison.map((x) => [x.report, x]));
  const dataset = results.rows.map((row) => {
    const model = models.get(row.report)!;
    return hybrid
      ? {
          ...row,
          baseline: row.actual,
          actual: model.actual,
          answer: model.answer,
          retrieved: model.references,
        }
      : row;
  });
  const s = {
    cases: dataset.length,
    baseline_correct: dataset.filter((x) => x.baseline === x.expected).length,
    correct: dataset.filter((x) => x.actual === x.expected).length,
    hit_at_2: dataset.filter(
      (x) => x.reference && x.retrieved.includes(x.reference),
    ).length,
    labeled: results.scores.labeled,
    missed_drafts: dataset.filter(
      (x) => x.actual === "ASK" && x.expected !== "ASK",
    ).length,
  };
  const rows = dataset.filter(
    (x) =>
      filter === "All runs" ||
      (filter === "Misses"
        ? x.actual !== x.expected
        : filter === "Changed"
          ? x.baseline !== x.actual
          : x.actual === "ASK"),
  );
  return (
    <>
      <div className="modes compare">
        <button aria-pressed={!hybrid} onClick={() => choose(false)}>
          Original vs. rules
        </button>
        <button aria-pressed={hybrid} onClick={() => choose(true)}>
          Rules vs. MiniLM
        </button>
      </div>
      <div className="metrics">
        {[
          [hybrid ? "Rules" : "Original router", s.baseline_correct, s.cases],
          [hybrid ? "Rules + MiniLM" : "Current router", s.correct, s.cases],
          ["Reference in top 2", s.hit_at_2, s.labeled],
          ["Missed drafts", s.missed_drafts, s.cases],
        ].map(([label, n, d]) => (
          <div className="card" key={label}>
            <small>{label}</small>
            <strong>
              {n} <small>/ {d}</small>
            </strong>
            <progress value={n} max={d} />
          </div>
        ))}
      </div>
      <div className="card">
        <div className="between">
          <h3>
            <Activity />
            Recorded decisions
          </h3>
          <select
            aria-label="Filter runs"
            value={filter}
            onChange={(e) => set(e.target.value)}
          >
            {["All runs", "Misses", "Changed", "Clarifications"].map((x) => (
              <option key={x}>{x}</option>
            ))}
          </select>
        </div>
        <p>
          Curated regression fixtures, written alongside the rules.{" "}
          {hybrid
            ? "Studio adds MiniLM to the rules. Top 2 counts semantic references."
            : "The portable graph uses BM25 references."}{" "}
          No generative model is scored here.
        </p>
        {rows.map((x) => (
          <details key={x.report}>
            <summary>
              <span className={x.expected === x.actual ? "ok" : "miss"}>
                {x.actual}
              </span>
              {x.report}
              <ChevronRight />
            </summary>
            <p>
              Baseline {x.baseline} · Expected {x.expected} · Current {x.actual}
            </p>
            <pre>{x.answer}</pre>
            <button onClick={() => use(x.report)}>
              Try in Workspace <ArrowUpRight />
            </button>
          </details>
        ))}
      </div>
    </>
  );
}
export function Architecture() {
  return (
    <>
      <div className="card system">
        <div className="between">
          <h3>
            <Boxes />
            Execution paths
          </h3>
          <a href={repo + "/blob/main/Studio.json"}>
            Studio.json <ArrowUpRight />
          </a>
        </div>
        <div className="paths">
          {[
            [Layers, "React interface", "Report + screenshot"],
            [Waypoints, "Shared graph", "Six ordered stages"],
            [ClipboardCheck, "Review", "Plan · Detox · Linear"],
          ].map(([Icon, name, desc]) => {
            const I = Icon as typeof Layers;
            return (
              <div key={String(name)}>
                <I />
                <b>{String(name)}</b>
                <small>{String(desc)}</small>
              </div>
            );
          })}
        </div>
      </div>
      <div className="cards">
        {[
          [
            "Public playground",
            "Runs TypeScript operations in the order exported from Studio.json. Reports and OCR stay on device. Qwen uses MiniLM when documents are enabled. Imported passages stay in the browser.",
          ],
          [
            "Local dashboard",
            "FastAPI executes Studio.json with Langflow Runtime. Optional OpenAI receives the report and context, plus a screenshot only in vision mode. Linear creation needs a reviewed preview.",
          ],
          [
            "Portable workflow",
            "Import TriageKit.json in Langflow for the standalone six-playbook flow. It runs BM25 without the dashboard, vector model or Studio modules.",
          ],
        ].map(([title, body]) => (
          <div className="card" key={title}>
            <h3>
              <BookOpen />
              {title}
            </h3>
            <p>{body}</p>
          </div>
        ))}
      </div>
      <div className="card">
        <h3>Document retrieval</h3>
        <p>
          Documents are split into passages. Hybrid ranking combines BM25,
          MiniLM similarity and term coverage. Studio uses a temporary Qdrant
          collection. The local MCP server can search scoped GitHub, Linear and
          Sentry workspaces. The public demo uses synthetic records. The local
          server accepts supplied passages over stdio. It has no access to the
          browser library.
        </p>
        <h3>Retrieval and validation</h3>
        <p>
          BM25 compares keywords. MiniLM scores two descriptions per ticket by
          cosine similarity. A semantic route needs a lead of 0.055 over another
          category and a score of 0.50, or 0.45 with support from another
          ticket. Tests come from reviewed templates. A generated plan may be
          wrong and needs human review.
        </p>
        <a href={repo}>
          Source and local setup <ArrowUpRight />
        </a>
      </div>
    </>
  );
}
