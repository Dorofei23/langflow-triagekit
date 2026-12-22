/// <reference types="vite/client" />
import { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import {
  Layers,
  ArrowRight,
  Download,
  FlaskConical,
  ClipboardList,
  Search,
  Code2,
  ChevronRight,
  Activity,
  CircleDot,
  Radio,
  Loader,
  Settings2,
  PanelLeft,
  ArrowUpRight,
  Plus,
} from "lucide-react";
import "./style.css";

type Match = { id: string; title: string; score: number };
const pages = import.meta.env.MODE === "pages";
export type Result = {
  book: null | {
    title: string;
    id: string;
    steps: string;
    check: string;
    evidence: string[];
  };
  mode: string;
  draft: string;
  test: null | { code: string; source: string; fixture: string };
  semantic: Match[];
  similar: Match[];
  probe?: string;
};
type Status = { semantic: boolean; ai: boolean; team: string };
type Run = { report: string; result: Result };
type Preview = {
  team: string;
  token: string;
  title: string;
  description: string;
};
const examples = [
  [
    "Navigation",
    "On iOS, going back from an item resets scroll to top in search results.",
  ],
  ["Sync", "Android shows stale data on resume until I refresh."],
  ["Save", "Tapping Save twice created two records on a slow connection."],
  ["Deep link", "Deep link opens the wrong tab after a cold start."],
  ["Keyboard", "Клавиатура перекрывает кнопку сохранения"],
  ["Offline", "Offline edits disappeared after restart and reconnect."],
  ["Unclear", "The screen looks strange."],
];
async function api<T>(path: string, body?: object): Promise<T> {
  const res = await fetch(
    "/api/" + path,
    body
      ? {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        }
      : {},
  );
  if (!res.ok) {
    const err = await res.json().catch(() => null);
    throw Error(
      typeof err?.detail === "string"
        ? err.detail
        : "Request failed. Check the local server.",
    );
  }
  return res.json();
}
function download(name: string, text: string) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(
    new Blob([text], { type: "text/plain;charset=utf-8" }),
  );
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
function Linear({ run, team }: { run: Run; team: string }) {
  const [title, setTitle] = useState(run.result.book?.title || "");
  const [description, setDescription] = useState(
    run.report + "\n\n" + run.result.draft,
  );
  const [query, setQuery] = useState(title || run.report);
  const [preview, setPreview] = useState<Preview>();
  const [message, setMessage] = useState(""),
    [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  async function send(action: string, fields: object) {
    setBusy(true);
    setMessage("");
    try {
      if (action === "preview")
        setPreview(await api<Preview>("linear/preview", fields));
      else {
        const response = await api<{ result: string }>(
          "linear/" + action,
          fields,
        );
        setMessage(response.result || "Request completed.");
        if (action === "confirm") setSent(true);
      }
    } catch (e) {
      setMessage(String(e));
    } finally {
      if (action === "confirm") setPreview(undefined);
      setBusy(false);
    }
  }
  if (!team)
    return (
      <>
        <h3>Connect Linear MCP</h3>
        <p>
          Set LINEAR_API_KEY and LINEAR_TEAM in the server environment and
          restart. Search and issue creation stay disabled until connected.
        </p>
      </>
    );
  return (
    <fieldset disabled={busy}>
      <h3>Linear · {team}</h3>
      {preview ? (
        <>
          <p>Review exactly what will be sent to {preview.team}.</p>
          <b>{preview.title}</b>
          <pre>{preview.description}</pre>
          <button onClick={() => setPreview(undefined)}>Cancel</button>{" "}
          <button
            className="primary"
            onClick={() => send("confirm", { token: preview.token })}
          >
            Confirm creation
          </button>
        </>
      ) : (
        <>
          <label>
            Search this team
            <input value={query} onChange={(e) => setQuery(e.target.value)} />
          </label>
          <button
            disabled={!query.trim()}
            onClick={() => send("search", { report: query })}
          >
            <Search />
            Search Linear
          </button>
          {run.result.book && !sent && (
            <>
              <label>
                Title
                <input
                  maxLength={180}
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                />
              </label>
              <label>
                Description
                <textarea
                  rows={7}
                  maxLength={6000}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                />
              </label>
              <button
                disabled={!title.trim() || !description.trim()}
                onClick={() => send("preview", { title, description })}
              >
                Review issue <ArrowRight />
              </button>
            </>
          )}
        </>
      )}
      {busy && <p>Working…</p>}
      {message && <pre>{message}</pre>}
    </fieldset>
  );
}
const tabs = pages
  ? ["Plan", "Matches", "Detox"]
  : ["Plan", "Matches", "Detox", "Linear"];
function Output({ run, status }: { run: Run; status: Status }) {
  const [tab, setTab] = useState("Plan");
  const r = run.result,
    b = r.book;
  return (
    <section className="output">
      <div className="tabs">
        {tabs.map((t, i) => {
          const Icon = [ClipboardList, Search, Code2, CircleDot][i];
          return (
            <button key={t} aria-pressed={tab === t} onClick={() => setTab(t)}>
              <Icon />
              {t}
            </button>
          );
        })}
      </div>
      <div className="pad">
        {tab === "Plan" && (
          <>
            <div className="row">
              <span className="badge">
                {b?.id || "ASK"} · {r.mode}
              </span>
              <button
                title="Download Markdown"
                onClick={() =>
                  download("triage.md", run.report + "\n\n" + r.draft)
                }
              >
                <Download /> .md
              </button>
            </div>
            <h2>{b?.title || "Needs clarification"}</h2>
            {b ? (
              <>
                <div className="chips">
                  {b.evidence.map((t, i) => (
                    <span key={i}>{t}</span>
                  ))}
                </div>
                <div className="step">
                  <i>1</i>
                  <div>
                    <h3>Reproduce</h3>
                    <p>{b.steps}</p>
                  </div>
                </div>
                <div className="step">
                  <i>2</i>
                  <div>
                    <h3>Regression check</h3>
                    <p>{b.check}</p>
                  </div>
                </div>
                {r.probe && <p>Model suggestion · {r.probe}</p>}
                {(r.semantic[0] || r.similar[0]) && (
                  <button className="related" onClick={() => setTab("Matches")}>
                    <Search />
                    Similar issue · {(r.semantic[0] || r.similar[0]).id}
                    <ChevronRight />
                  </button>
                )}
                <small>
                  Draft for review. Verify OS, build and expected behavior.
                </small>
              </>
            ) : (
              <p>{r.draft.replace(/^.*?— /, "")}</p>
            )}
          </>
        )}
        {tab === "Matches" && (
          <>
            {[r.semantic, r.similar].map((list, i) =>
              pages && !i && r.mode === "Browser" ? null : (
                <div key={i}>
                  <h3>{i ? "Keyword · BM25" : "Semantic · MiniLM cosine"}</h3>
                  {list.map((item) => (
                    <div className="match" key={item.id}>
                      <div className="row">
                        <b>{item.id}</b>
                        <code>{item.score}</code>
                      </div>
                      {item.title}
                    </div>
                  ))}
                  {!list.length && <p>No matching issues.</p>}
                </div>
              ),
            )}
            <small>
              12 synthetic tickets. Scores are ranking signals, not
              probabilities.
            </small>
          </>
        )}
        {tab === "Detox" &&
          (r.test ? (
            <>
              <div className="row">
                <h3>{r.test.source}</h3>
                <button
                  onClick={() =>
                    download((b?.id || "test") + ".e2e.js", r.test!.code)
                  }
                >
                  <Download /> .e2e.js
                </button>
              </div>
              <p>{r.test.fixture}</p>
              <pre>{r.test.code}</pre>
              <small>
                Review selectors and fixture setup before running in a React
                Native project.
              </small>
            </>
          ) : (
            <p>Clarify the failure to generate a test.</p>
          ))}
        {tab === "Linear" && <Linear run={run} team={status.team} />}
      </div>
    </section>
  );
}
function App() {
  const [status, setStatus] = useState<Status>({
    semantic: false,
    ai: false,
    team: "",
  });
  const [report, setReport] = useState(examples[0][1]),
    [ai, setAi] = useState(false);
  const [runs, setRuns] = useState<Run[]>([]),
    [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  const [show, setShow] = useState(false),
    [selected, setSelected] = useState(-1);
  const run = runs[selected];
  useEffect(() => {
    if (pages) return;
    api<Status>("status")
      .then(setStatus)
      .catch((e) => setError(String(e)));
  }, []);
  function edit(text: string) {
    setReport(text);
    setSelected(-1);
    setError("");
  }
  async function analyze() {
    if (!report.trim() || busy) return;
    setBusy(true);
    setError("");
    try {
      const result = pages
        ? await (await import("./browser")).analyzeBrowser(report, ai)
        : await api<Result>("triage", { report, ai });
      setRuns([{ report, result }, ...runs].slice(0, 15));
      setSelected(0);
      if (window.innerWidth <= 760)
        requestAnimationFrame(() =>
          document
            .querySelector(".output")
            ?.scrollIntoView({ behavior: "smooth" }),
        );
    } catch (e) {
      setError(String(e));
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      <aside className={show ? "open" : ""}>
        <div className="brand">
          <Layers />
          TriageKit
        </div>
        <button
          disabled={busy}
          onClick={() => {
            edit("");
            setShow(false);
          }}
        >
          <Plus />
          New report
        </button>
        <h4>Recent runs</h4>
        {!runs.length && (
          <small>Reports stay in this tab until you refresh.</small>
        )}
        {runs.map((item, i) => (
          <button
            disabled={busy}
            key={i}
            className={i === selected ? "active" : ""}
            onClick={() => {
              setSelected(i);
              setReport(item.report);
              setShow(false);
              setError("");
            }}
          >
            <Activity />
            <span>{item.result.book?.title || "Clarification"}</span>
          </button>
        ))}
        <footer>
          <h4>Runtime</h4>
          <div>
            <Radio />{" "}
            {(pages ? ai : status.semantic) ? "MiniLM + BM25" : "BM25 only"}
          </div>
          <div>
            <CircleDot />{" "}
            {pages
              ? "In-browser analysis"
              : status.team
                ? "Linear · " + status.team
                : "Linear disabled"}
          </div>
          <a href="https://github.com/Dorofei23/langflow-triagekit">
            GitHub <ArrowUpRight />
          </a>
        </footer>
      </aside>
      <main>
        <header>
          <button className="toggle" onClick={() => setShow(!show)}>
            <PanelLeft />
            Menu
          </button>
          <span>
            Workspace &nbsp; / &nbsp; <b>Mobile QA</b>
          </span>
          <span className="version">
            {pages ? "BROWSER DEMO" : "LANGFLOW / 0.3"}
          </span>
        </header>
        <div className="content">
          <h1>Bug triage</h1>
          <p>Turn a mobile report into a regression plan and a Detox test.</p>
          <div className="grid">
            <section className="pad">
              <div className="row">
                <h3>
                  <ClipboardList /> Issue report
                </h3>
                <small>{report.length} / 2000</small>
              </div>
              <textarea
                aria-label="Issue report"
                disabled={busy}
                rows={6}
                maxLength={2000}
                value={report}
                placeholder="What happened? Include the device, trigger and observed behavior."
                onChange={(e) => edit(e.target.value)}
              />
              <h4>Try an example</h4>
              <div className="chips">
                {examples.map(([name, text]) => (
                  <button
                    key={name}
                    disabled={busy}
                    aria-pressed={report === text}
                    onClick={() => edit(text)}
                  >
                    {name}
                  </button>
                ))}
              </div>
              <label className="switch">
                <Settings2 />
                <span>
                  {pages ? "Semantic search · MiniLM" : "AI planning & Detox"}
                </span>
                <input
                  type="checkbox"
                  disabled={(!pages && !status.ai) || busy}
                  checked={ai}
                  onChange={(e) => {
                    setAi(e.target.checked);
                    setSelected(-1);
                  }}
                />
              </label>
              <small>
                {pages
                  ? ai
                    ? "First analysis downloads about 145 MB. Your report stays in this tab."
                    : "English & Russian · No sign-in. Reports stay in your browser. Optional model download ~145 MB."
                  : ai
                    ? "Report and retrieved context go to OpenAI. API charges may apply."
                    : status.ai
                      ? "Local mode. Enable to use OpenAI."
                      : "Local mode · Set OPENAI_API_KEY to enable AI."}
              </small>
              <button
                className="primary"
                disabled={busy || !report.trim()}
                onClick={analyze}
              >
                {busy ? (
                  <>
                    <Loader />
                    {pages && ai ? "Running MiniLM…" : "Analyzing…"}
                  </>
                ) : (
                  <>
                    Analyze report <ArrowRight />
                  </>
                )}
              </button>
              {error && <p role="alert">{error}</p>}
            </section>
            {run && !busy ? (
              <Output
                key={runs.length + "-" + selected + "-" + run.report}
                run={run}
                status={status}
              />
            ) : (
              <section className="empty">
                <div>
                  <FlaskConical />
                  <h2>{busy ? "Checking the report…" : "Ready to analyze"}</h2>
                  <p>
                    Review the plan, compare related issues and export a test
                    for your app.
                  </p>
                </div>
              </section>
            )}
          </div>
        </div>
      </main>
    </>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
