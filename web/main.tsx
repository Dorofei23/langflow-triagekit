import { Runs } from "./regressionview";
import { type Cycle, importReview } from "./regression";
import { ReviewDesk } from "./reviewdesk";
import { createCard, exampleCard, type Card } from "./review";
import { ClipboardCheck } from "lucide-react";
const reviewDemo =
  new URLSearchParams(location.search).get("demo") === "review";
import { observe } from "./metrics";
import { Dashboard } from "./dashboard";
import { ChartNoAxesCombined } from "lucide-react";
const metricsDemo =
  new URLSearchParams(location.search).get("demo") === "metrics";
import { TeamView } from "./teamview";
import { Users } from "lucide-react";
const judgeDemo = new URLSearchParams(location.search).get("demo") === "judge";
const agentDemo =
  judgeDemo || new URLSearchParams(location.search).get("demo") === "agents";
import {
  Panel,
  initialRecords,
  demo,
  asPassage,
  evidenceText,
  type Evidence,
} from "./investigate";
import { Library } from "./library";
import { library, example, type Chunk } from "./rag";
import { version } from "../package.json";
import { useState, useEffect, useRef } from "react";
import { createRoot } from "react-dom/client";
import {
  Sun,
  Moon,
  ArrowUpRight,
  ArrowRight,
  Layers,
  Waypoints,
  BookOpen,
  Activity,
  Boxes,
  SquareTerminal,
  ImagePlus,
  Check,
  X,
  LoaderCircle,
  LockKeyhole,
  Plus,
  History,
} from "lucide-react";
import {
  api,
  examples,
  pages,
  type Status,
  type Run,
  type Trace,
  type Result,
} from "./shared";
import {
  Architecture,
  Evaluations,
  Knowledge,
  Output,
  TracePanel,
  repo,
} from "./workspace";
import "@fontsource-variable/inter";
import "./style.css";
const sections = [
  "Playground",
  "Workflow",
  "Knowledge base",
  "Evaluations",
  "Architecture",
  "Agents",
  "Observability",
  "Review",
];
const subtitles = [
  "From bug report to regression test.",
  "Inspect each stage of your latest run.",
  "Manage your documents and explore 12 sample incidents.",
  "Compare two offline routers on the same 40 reports.",
  "See how the browser and installed runtimes work.",
  "Inspect each handoff and score the team’s answer with an LLM judge.",
  "Compare retrieval quality and inspect runs from this tab.",
  "Approve a plan, then log manual results by build and device.",
];
const modes = pages ? ["Quick", "Semantic", "Qwen AI"] : ["Local", "OpenAI"];
function App() {
  const [cycles, saveCycles] = useState<Cycle[]>([]);
  const [runsView, viewRuns] = useState(false);
  const [notice, tell] = useState("");
  const fileReview = useRef<HTMLInputElement>(null);
  async function loadReview(file: File) {
    try {
      if (file.size > 256 * 1024) throw Error();
      const incoming = importReview(await file.text(), 0);
      setCards((prev) => [{ ...incoming, id: prev.length + 1 }, ...prev]);
      setCurrent(0);
      viewRuns(false);
      tell("Imported as pending. Verify the report and approve again.");
    } catch {
      tell("Choose a valid Review JSON file up to 256 KB.");
    }
  }
  const [cards, setCards] = useState<Card[]>(() =>
    reviewDemo ? [exampleCard()] : [],
  );
  const [current, setCurrent] = useState(1);
  const [page, go] = useState(
      reviewDemo ? 7 : metricsDemo ? 6 : agentDemo ? 5 : 0,
    ),
    [dark, theme] = useState(false);
  const [status, setStatus] = useState<Status>({
    semantic: false,
    ai: false,
    team: "",
  });
  const [text, write] = useState(examples[2][1]),
    [mode, select] = useState(0);
  const [history, save] = useState<Run[]>([]),
    [run, setRun] = useState<Run>();
  const [active, setActive] = useState(""),
    [trace, setTrace] = useState<Trace[]>([]);
  const [message, notify] = useState(""),
    [error, fail] = useState("");
  const [shot, setShot] = useState(""),
    [ocr, setOcr] = useState(""),
    [reading, read] = useState(false);
  const cancel = useRef<AbortController | null>(null);
  const [docs, setDocs] = useState<Chunk[]>([]),
    [remember, persist] = useState(false),
    [useDocs, enable] = useState(true),
    [compare, pair] = useState(false),
    [loading, wait] = useState(true);
  const [teamBusy, lock] = useState(false);
  const busy = teamBusy || !!active || reading || loading;
  const [chosen, choose] = useState<Evidence[]>(initialRecords);
  const [panelKey, restart] = useState(0);
  const passages = [...(useDocs ? docs : []), ...chosen.map(asPassage)];
  useEffect(() => {
    if (page !== 0 && page !== 5) choose([]);
  }, [page]);
  useEffect(() => {
    if (reviewDemo || metricsDemo || demo || agentDemo) {
      wait(false);
      return;
    }
    if (new URLSearchParams(window.location.search).get("demo") === "rag") {
      setDocs(example);
      pair(true);
      wait(false);
      return;
    }
    library()
      .then((d) => {
        setDocs(d);
        persist(!!d.length);
      })
      .catch(() => fail("Storage unavailable. Use session files."))
      .finally(() => wait(false));
  }, []);
  async function change(next: Chunk[], keep: boolean) {
    if (keep || remember) await library(keep ? next : []);
    setDocs(next);
    persist(keep && !!next.length);
    enable(true);
    reset();
    save([]);
  }
  useEffect(() => {
    if (!pages)
      api<Status>("status")
        .then(setStatus)
        .catch(() => fail("Start the local API to analyze a report."));
  }, []);
  useEffect(() => {
    document.documentElement.classList.toggle("dark", dark);
  }, [dark]);
  function reset() {
    setRun(undefined);
    setTrace([]);
    fail("");
  }
  function start(report: string) {
    if (busy) {
      go(0);
      return;
    }
    reset();
    choose([]);
    restart((k) => k + 1);
    write(report);
    setOcr("");
    setShot("");
    go(0);
  }
  async function screenshot(file?: File) {
    if (!file) return;
    reset();
    read(true);
    notify("Reading screenshot");
    setOcr("");
    setShot("");
    try {
      const vision = await import("./vision");
      const img = await vision.prepare(file);
      setShot(img);
      setOcr(await vision.readImage(img, notify));
    } catch (e) {
      fail(String(e));
    } finally {
      read(false);
      notify("");
    }
  }
  const report = [text.trim(), ocr.trim()].filter(Boolean).join("\n");
  async function analyze() {
    if (busy || !report || report.length > 2000) return;
    reset();
    if (passages.length > 120) {
      fail("Over 120 passages. Deselect records or disable documents.");
      return;
    }
    setActive("intake");
    notify("Analyzing report");
    const control = new AbortController();
    cancel.current = control;
    try {
      const execute = async (chunks: Chunk[], variant: string) => {
        const measurement = observe("Playground", modes[mode], variant);
        try {
          const output = pages
            ? await (
                await import("./browser")
              ).analyzeBrowser(
                report,
                mode === 1 || (mode === 2 && passages.length > 0),
                mode === 2,
                notify,
                control.signal,
                (t, id) => {
                  setTrace(t);
                  setActive(id);
                },
                chunks,
                measurement.meter,
              )
            : await api<Result>("triage", {
                report,
                chunks,
                ai: mode === 1,
                image: mode === 1 && shot ? shot : null,
              });
          control.signal.throwIfAborted();
          measurement.analysis(output);
          return output;
        } catch (err) {
          measurement.end(control.signal.aborted ? "Stopped" : "Failed", "—");
          throw err;
        }
      };
      const baseline =
        compare && useDocs && docs.length
          ? await execute(chosen.map(asPassage), "Baseline")
          : undefined;
      control.signal.throwIfAborted();
      const result = await execute(
        passages,
        passages.length ? "With context" : "Standard",
      );
      result.baseline = baseline;
      if (chosen.length) {
        result.evidence = chosen;
        result.draft += evidenceText(chosen);
      }
      control.signal.throwIfAborted();
      const item = { report, result };
      save((old) => [item, ...old].slice(0, 15));
      setRun(item);
      setTrace(result.trace);
      if (page === 0)
        requestAnimationFrame(() =>
          document
            .getElementById("result")
            ?.scrollIntoView({ behavior: "smooth", block: "nearest" }),
        );
    } catch (e) {
      if (!control.signal.aborted) fail(String(e));
    } finally {
      setActive("");
      notify("");
      cancel.current = null;
    }
  }
  return (
    <>
      <header>
        <nav>
          <a className="logo" href="./">
            <i>
              <Layers />
            </i>
            TriageKit <sup>{version}</sup>
          </a>
          <div className="navlinks">
            {sections.map((name, i) => {
              const Icon = [
                SquareTerminal,
                Waypoints,
                BookOpen,
                Activity,
                Boxes,
                Users,
                ChartNoAxesCombined,
                ClipboardCheck,
              ][i];
              return (
                <button
                  key={name}
                  disabled={teamBusy || (i === 5 && busy)}
                  aria-pressed={page === i}
                  onClick={() => go(i)}
                >
                  <Icon />
                  {name}
                </button>
              );
            })}
          </div>
          <div className="tools">
            <button aria-label="Toggle theme" onClick={() => theme(!dark)}>
              {dark ? <Sun /> : <Moon />}
            </button>
            <a href={repo}>
              GitHub <ArrowUpRight />
            </a>
          </div>
        </nav>
      </header>
      <main>
        <div className="between intro">
          <div>
            <div className="label">
              <span className="dot" />
              {pages ? "On-device · browser" : "Langflow Runtime"} / Mobile QA
            </div>
            <h1>
              {page
                ? sections[page]
                : demo
                  ? "Investigate a duplicate save"
                  : "Bug triage"}
            </h1>
            <p>
              {demo && !page
                ? "Select Analyze report, then open Evidence to review the three sample records."
                : subtitles[page]}
            </p>
          </div>
          {page === 0 ? (
            <button disabled={busy} onClick={() => start("")}>
              <Plus />
              New report
            </button>
          ) : (
            <button disabled={busy} onClick={() => go(0)}>
              Playground <ArrowRight />
            </button>
          )}
        </div>
        {page === 0 && (
          <div className="grid">
            <div className="column">
              <section className="card report">
                <div className="between">
                  <h3>
                    <SquareTerminal />
                    Issue report
                  </h3>
                  <small>{report.length} / 2000</small>
                </div>
                <textarea
                  aria-label="Issue report"
                  disabled={busy}
                  maxLength={2000}
                  value={text}
                  onChange={(e) => {
                    reset();
                    write(e.target.value);
                  }}
                  placeholder="Describe what you did, what happened and what you expected…"
                />
                <label className="upload">
                  <ImagePlus />
                  {reading
                    ? message
                    : shot
                      ? "Replace screenshot"
                      : "Attach screenshot"}
                  <span>PNG, JPG, WebP · 8 MB</span>
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    disabled={busy}
                    onChange={(e) => {
                      screenshot(e.target.files?.[0]);
                      e.target.value = "";
                    }}
                  />
                </label>
                {shot && (
                  <div className="ocr">
                    <img src={shot} alt="Attached screenshot" />
                    <div>
                      <b>Review extracted text</b>
                      <textarea
                        aria-label="Extracted text"
                        disabled={busy}
                        value={ocr}
                        onChange={(e) => {
                          reset();
                          setOcr(e.target.value);
                        }}
                        placeholder="No readable text. Describe the image."
                      />
                    </div>
                    <button
                      aria-label="Remove screenshot"
                      disabled={busy}
                      onClick={() => {
                        reset();
                        setShot("");
                        setOcr("");
                      }}
                    >
                      <X />
                    </button>
                  </div>
                )}
                <button
                  className="doclink"
                  onClick={() => go(2)}
                  disabled={busy}
                >
                  <BookOpen />
                  {docs.length
                    ? docs.length + " passages · Manage documents"
                    : "Add documents or try a sample policy"}
                  <ArrowRight />
                </button>
                {!!docs.length && (
                  <>
                    <label className="switch">
                      <input
                        type="checkbox"
                        disabled={busy}
                        checked={useDocs}
                        onChange={() => {
                          enable(!useDocs);
                          reset();
                        }}
                      />
                      Use my documents
                    </label>
                    {useDocs && (
                      <>
                        <label className="switch">
                          <input
                            type="checkbox"
                            disabled={busy}
                            checked={compare}
                            onChange={() => {
                              pair(!compare);
                              reset();
                            }}
                          />
                          Compare with and without documents
                        </label>
                        <small>
                          {pages
                            ? mode === 2
                              ? "Documents add MiniLM (~145 MB) for hybrid retrieval."
                              : "Matched passages are quoted alongside the plan. Select Qwen AI for generation."
                            : "Passages go to your local runtime. OpenAI mode can send matches to OpenAI."}{" "}
                          {compare &&
                            "Runs twice. Allow extra time and, for OpenAI, additional API charges."}
                        </small>
                      </>
                    )}
                  </>
                )}
                <div className="label">Try an example</div>
                <div className="tags">
                  {examples.map(([name, example]) => (
                    <button
                      key={name}
                      disabled={busy}
                      aria-pressed={text === example}
                      onClick={() => start(example)}
                    >
                      {name}
                    </button>
                  ))}
                </div>
                {!!chosen.length && (
                  <div className="quote">
                    <b>{chosen.length} investigation records</b>
                    <p>{chosen.map((x) => x.key).join(" · ")}</p>
                    <small>
                      {pages
                        ? "Synthetic records. Qwen adds MiniLM (~145 MB)."
                        : "Only selected records will be included. Review before using OpenAI."}
                    </small>
                  </div>
                )}
                <div className="label">Analysis mode</div>
                <div className="modes">
                  {modes.map((m, i) => (
                    <button
                      disabled={busy || (!pages && i === 1 && !status.ai)}
                      key={m}
                      onClick={() => {
                        reset();
                        select(i);
                      }}
                      aria-pressed={mode === i}
                    >
                      {mode === i && <Check />}
                      {m}
                    </button>
                  ))}
                </div>
                <p className="note">
                  {pages
                    ? [
                        "Rules and keyword search. Works instantly in English and Russian for supported cases.",
                        "MiniLM finds paraphrases locally. First use downloads about 145 MB.",
                        "Generate a custom QA plan with Qwen 0.5B on this device. First use downloads about 500 MB. Desktop recommended.",
                      ][mode]
                    : mode
                      ? "Sends report, references and attached image to OpenAI. API charges may apply."
                      : status.ai
                        ? "Local retrieval and templates."
                        : "Local retrieval. Set OPENAI_API_KEY on the server for vision and custom plans."}
                </p>
                <div className="actions">
                  <button
                    className="primary"
                    disabled={busy || !report || report.length > 2000}
                    onClick={analyze}
                  >
                    {active ? (
                      <>
                        <LoaderCircle className="spin" />
                        {message}
                      </>
                    ) : (
                      <>
                        Analyze report <ArrowRight />
                      </>
                    )}
                  </button>
                  {active && pages && (
                    <button
                      onClick={() => {
                        cancel.current?.abort();
                        notify("Stopping…");
                      }}
                    >
                      Stop
                    </button>
                  )}
                </div>
                {error && <p role="alert">{error}</p>}
                {report.length > 2000 && (
                  <p role="alert">Shorten the report or extracted text.</p>
                )}
                <small className="privacy">
                  <LockKeyhole />
                  {pages
                    ? "Your report stays in this tab. Screenshots use local OCR."
                    : "Local session · Review all generated steps."}
                </small>
              </section>
              {run && (
                <Output
                  key={history.indexOf(run) + run.report + run.result.mode}
                  run={run}
                  status={status}
                />
              )}
            </div>
            <div className="column">
              <Panel
                key={panelKey}
                status={status}
                busy={busy}
                chosen={chosen}
                change={(v) => {
                  choose(v);
                  reset();
                }}
              />
              <TracePanel active={active} trace={trace} />
              {history.length > 0 && (
                <section className="card history">
                  <h3>
                    <History />
                    Recent runs
                  </h3>
                  {history.map((h, i) => (
                    <button
                      key={i}
                      disabled={busy}
                      onClick={() => {
                        start(h.report);
                        setTrace(h.result.trace);
                        setRun(h);
                      }}
                    >
                      <span>{h.result.book?.id || "ASK"}</span>
                      {h.report.slice(0, 48)}
                    </button>
                  ))}
                </section>
              )}
            </div>
          </div>
        )}
        {page === 1 && (
          <>
            <TracePanel full trace={trace} active={active} />
            {!trace.length && (
              <p>
                Analyze a report in Playground to capture durations and
                decisions.
              </p>
            )}
          </>
        )}
        {page === 2 && (
          <>
            <Library
              docs={docs}
              change={change}
              busy={busy}
              remember={remember}
              sandbox={
                reviewDemo ||
                metricsDemo ||
                agentDemo ||
                demo ||
                new URLSearchParams(window.location.search).get("demo") ===
                  "rag"
              }
              trySample={() => {
                start(examples[2][1]);
                select(0);
                pair(true);
              }}
            />
            <Knowledge use={start} />
          </>
        )}
        {page === 3 && <Evaluations use={start} />}
        {page === 4 && <Architecture />}
        {page === 5 && (
          <TeamView
            sendReview={(team, mark) => {
              const c = createCard(team, cards.length + 1, mark);
              setCards([c, ...cards]);
              viewRuns(false);
              tell("");
              setCurrent(c.id);
              go(7);
              window.scrollTo(0, 0);
            }}
            judgeDemo={judgeDemo}
            report={report}
            chunks={passages}
            available={pages || status.ai}
            lock={lock}
          />
        )}
        {page === 6 && <Dashboard go={go} busy={busy} />}
        {page === 7 && (
          <>
            <div className="reviewTools">
              <button aria-pressed={!runsView} onClick={() => viewRuns(false)}>
                Plans · {cards.length}
              </button>
              <button aria-pressed={runsView} onClick={() => viewRuns(true)}>
                Manual runs · {cycles.length}
              </button>
              <input
                type="file"
                hidden
                ref={fileReview}
                accept=".json"
                aria-label="Select review JSON"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  e.target.value = "";
                  if (file) void loadReview(file);
                }}
              />
              <button onClick={() => fileReview.current?.click()}>
                Import review
              </button>
              {notice && <small role="status">{notice}</small>}
            </div>
            {runsView ? (
              <Runs
                cycles={cycles}
                cards={cards}
                save={saveCycles}
                back={() => viewRuns(false)}
              />
            ) : (
              <ReviewDesk
                cards={cards}
                current={current}
                setCurrent={setCurrent}
                replace={(item) =>
                  setCards(cards.map((x) => (x.id === item.id ? item : x)))
                }
                agents={() => go(5)}
                addSample={() => setCards([exampleCard()])}
              />
            )}{" "}
          </>
        )}
        <footer>
          TriageKit {version} · Mobile QA
          <a href={repo + "/blob/main/README.md"}>
            Documentation <ArrowUpRight />
          </a>
        </footer>
      </main>
    </>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
