import { Docs } from "./help";
import { Local } from "./local";
import { Home, LiveDemo } from "./home";
import { CiView, ciDemo } from "./ciView";
import { Runner } from "./runner";
import { fixtureFor } from "./execution";
const healingDemo = new URLSearchParams(location.search).get("demo") === "heal";
const browserDemo =
  healingDemo || new URLSearchParams(location.search).get("demo") === "browser";
import { Guidance, Signal, Refine } from "./guidance";
import {
  blocked,
  paymentExample,
  canSuggestSearch,
  guidedPlan,
  withPlan,
  type Followup,
} from "./adaptive";
import { Navigation, Hero, sections } from "./shell";
import {
  SlidersHorizontal,
  FileUp,
  Paperclip,
  ChevronDown,
  ArrowLeft,
  ArrowUpRight,
  ListChecks,
} from "lucide-react";
import type { TeamResult } from "./team";
import type { Mark } from "./judge";
import { Runs } from "./regressionview";
import { type Cycle, importReview } from "./regression";
import { ReviewDesk } from "./reviewdesk";
import { createCard, exampleCard, type Card } from "./review";
const reviewDemo =
  new URLSearchParams(location.search).get("demo") === "review";
import { observe } from "./metrics";
import { Dashboard } from "./dashboard";
const metricsDemo =
  new URLSearchParams(location.search).get("demo") === "metrics";
import { TeamView } from "./teamview";
import { Users } from "lucide-react";
const judgeDemo = new URLSearchParams(location.search).get("demo") === "judge";
const smartDemo = new URLSearchParams(location.search).get("demo") === "auto";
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
  ArrowRight,
  BookOpen,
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
} from "./workspace";
import "@fontsource-variable/inter";
import "./style.css";
import "./simplify.css";
import "./experience.css";
const subtitles = [
  "From bug report to regression test.",
  "Inspect each stage of your latest run.",
  "Manage your documents and explore 12 sample incidents.",
  "Compare two offline routers on the same 40 reports.",
  "See how the browser and installed runtimes work.",
  "Inspect each handoff and score the team’s answer with an LLM judge.",
  "Compare retrieval quality and inspect runs from this tab.",
  "Approve a plan, then log manual results by build and device.",
  "Reopen the last 15 workspace reports in this tab.",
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
      new URLSearchParams(location.search).get("demo") === "app"
        ? 11
        : new URLSearchParams(location.search).get("demo") === "record"
          ? 12
          : reviewDemo
            ? 7
            : metricsDemo
              ? 6
              : agentDemo
                ? 5
                : new URLSearchParams(location.search).has("demo")
                  ? 0
                  : 9,
    ),
    [dark, theme] = useState(false);
  const [status, setStatus] = useState<Status>({
    semantic: false,
    ai: false,
    team: "",
  });
  const ragDemo = new URLSearchParams(location.search).get("demo") === "rag";
  const [sandbox, enableSandbox] = useState(browserDemo);
  const [launch, setLaunch] = useState(false);
  const [options, configure] = useState(demo || ragDemo);
  const [allExamples, expand] = useState(false);
  const prompt = useRef<HTMLTextAreaElement>(null);
  const [text, write] = useState(
      smartDemo
        ? paymentExample
        : browserDemo || demo || ragDemo || agentDemo
          ? examples[2][1]
          : "",
    ),
    [mode, select] = useState(-1);
  const [semanticConsent, consent] = useState(false);
  const [editing, editLock] = useState(false);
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
  const busy = editing || teamBusy || !!active || reading || loading;
  const [chosen, choose] = useState<Evidence[]>(initialRecords);
  const [panelKey, restart] = useState(0);
  const passages = [...(useDocs ? docs : []), ...chosen.map(asPassage)];

  useEffect(() => {
    if (
      ciDemo ||
      browserDemo ||
      smartDemo ||
      reviewDemo ||
      metricsDemo ||
      demo ||
      agentDemo
    ) {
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
    setLaunch(false);
    setTrace([]);
    fail("");
  }
  function start(report: string) {
    if (busy) {
      go(0);
      return;
    }
    reset();
    if (!report) enableSandbox(false);
    expand(false);
    choose([]);
    restart((k) => k + 1);
    write(report);
    window.scrollTo(0, 0);
    setOcr("");
    setShot("");
    go(0);
  }
  function sendReview(team: TeamResult, mark?: Mark) {
    const c = createCard(team, cards.length + 1, mark);
    setCards([c, ...cards]);
    viewRuns(false);
    tell("");
    setCurrent(c.id);
    go(7);
    window.scrollTo(0, 0);
  }
  async function importText(file?: File) {
    if (!file) return;
    read(true);
    notify("Reading report");
    try {
      if (!/\.(txt|md)$/i.test(file.name) || file.size > 10000) throw Error();
      const content = (await file.text()).trim();
      if (!content || content.length > 2000 || content.includes("\0"))
        throw Error();
      reset();
      write(content);
      choose([]);
      restart((k) => k + 1);
      setShot("");
      setOcr("");
      requestAnimationFrame(() => prompt.current?.focus());
    } catch {
      fail("Choose a .txt or .md report with 1–2,000 characters.");
    } finally {
      read(false);
      notify("");
    }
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
  function updateRun(next: Run) {
    setRun(next);
    save((old) => old.map((h) => (h === run ? next : h)));
  }
  async function analyze(
    requested = mode,
    reportOverride?: string,
    answers?: Followup,
    useSemantic = semanticConsent,
  ) {
    const report =
      reportOverride ?? [text.trim(), ocr.trim()].filter(Boolean).join("\n");
    const automatic = requested === -1;
    let engine = automatic ? 0 : requested;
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
        const measurement = observe(
          "Playground",
          modes[engine],
          automatic ? "Auto · " + variant : variant,
        );
        try {
          let output = pages
            ? await (
                await import("./browser")
              ).analyzeBrowser(
                report,
                engine === 1 || (engine === 2 && passages.length > 0),
                engine === 2,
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
                ai: engine === 1,
                image: engine === 1 && shot ? shot : null,
              });
          control.signal.throwIfAborted();
          // The initial report passed the guard before questions were shown.
          // An explicit symptom (e.g. "Loading never ends") can contain negation.
          if (
            answers &&
            variant !== "Baseline" &&
            run &&
            !blocked(run.result)
          ) {
            const plan = guidedPlan(report, answers);
            output = withPlan(output, plan, "Guided", plan.title);
          }
          measurement.analysis(output);
          return output;
        } catch (err) {
          measurement.end(control.signal.aborted ? "Stopped" : "Failed", "—");
          throw err;
        }
      };
      let baseline =
        compare && useDocs && docs.length
          ? await execute(chosen.map(asPassage), "Baseline")
          : undefined;
      control.signal.throwIfAborted();
      let result = await execute(
        passages,
        passages.length ? "With context" : "Standard",
      );
      if (
        automatic &&
        pages &&
        useSemantic &&
        !answers &&
        canSuggestSearch(report, result)
      ) {
        engine = 1;
        if (baseline)
          baseline = await execute(chosen.map(asPassage), "Semantic baseline");
        result = await execute(passages, "Semantic fallback");
      }
      result.baseline = baseline;
      if (chosen.length) {
        result.evidence = chosen;
        result.draft += evidenceText(chosen);
      }
      control.signal.throwIfAborted();
      const path =
        (automatic ? "Auto → " : "") +
        modes[engine] +
        (result.book?.evidence.includes("Semantic match")
          ? " · Semantic match"
          : "") +
        (passages.length ? " + document retrieval" : "") +
        (result.mode === "Guided" ? " → your answers" : "") +
        ".";
      const item: Run = { report, result, path, auto: automatic && !answers };
      if (reportOverride) {
        write(report);
        setOcr("");
      }
      save((old) => [item, ...old].slice(0, 15));
      setLaunch(sandbox && !reportOverride);
      setRun(item);
      setTrace(result.trace);
      if (page === 0)
        requestAnimationFrame(() =>
          (
            (sandbox && !reportOverride && document.querySelector(".lab")) ||
            document.getElementById("result")
          )?.scrollIntoView({ block: "start" }),
        );
    } catch (e) {
      if (!control.signal.aborted) fail(String(e));
    } finally {
      setActive("");
      notify("");
      cancel.current = null;
    }
  }
  function openWorkspace() {
    if (run) start("");
    enableSandbox(false);
    go(0);
    window.scrollTo(0, 0);
    requestAnimationFrame(() => prompt.current?.focus({ preventScroll: true }));
  }
  function visit(i: number) {
    go(i);
    window.scrollTo(0, 0);
  }
  return (
    <>
      <Navigation
        page={page}
        go={go}
        dark={dark}
        theme={theme}
        locked={teamBusy || editing}
        busy={busy}
      />
      <main
        className={
          page === 9
            ? "landing23"
            : page === 10
              ? "tour23"
              : page === 0
                ? "workspace"
                : ""
        }
      >
        {page === 9 && (
          <Home
            busy={busy}
            own={openWorkspace}
            launch={() => visit(10)}
            testApp={() => visit(11)}
            record={() => visit(12)}
            example={(i) => {
              start(examples[i][1]);
              select(-1);
              configure(false);
              enableSandbox(i !== 0);
              requestAnimationFrame(() =>
                prompt.current?.focus({ preventScroll: true }),
              );
            }}
          />
        )}
        {(page === 11 || page === 12) && (
          <Local
            sample={page === 12}
            demo={(v) => visit(v ? 12 : 11)}
            back={() => visit(9)}
          />
        )}
        {page === 10 && <LiveDemo own={openWorkspace} back={() => visit(9)} />}
        {page !== 0 && page < 9 && (
          <div className="between intro">
            <div>
              <div className="label">
                {[1, 3, 4, 6].includes(page) ? "AI Lab" : "TriageKit"}
              </div>
              <h1>{sections[page]}</h1>
              <p>{subtitles[page]}</p>
            </div>
            <button disabled={busy} onClick={() => go(0)}>
              <ArrowLeft />
              Back to workspace
            </button>
          </div>
        )}
        {page === 0 && (
          <>
            <div hidden={!!run}>
              {demo ? (
                <div className="intro">
                  <h1>Investigate a duplicate save</h1>
                  <p>
                    Generate a test plan, then open Evidence to inspect the
                    sample records.
                  </p>
                </div>
              ) : (
                <Hero />
              )}
              <section className="composer">
                <textarea
                  ref={prompt}
                  onKeyDown={(e) => {
                    if ((e.metaKey || e.ctrlKey) && e.key === "Enter") {
                      e.preventDefault();
                      void analyze();
                    }
                  }}
                  aria-label="Issue report"
                  aria-keyshortcuts="Control+Enter Meta+Enter"
                  disabled={busy}
                  maxLength={2000}
                  value={text}
                  onChange={(e) => {
                    reset();
                    write(e.target.value);
                  }}
                  placeholder="Describe what you did, what happened and what you expected…"
                />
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

                <div className="composeTools">
                  <div>
                    {" "}
                    <label className="upload">
                      <Paperclip />
                      {reading
                        ? message
                        : shot
                          ? "Replace screenshot"
                          : "Screenshot"}

                      <input
                        type="file"
                        aria-label="Upload screenshot"
                        accept="image/png,image/jpeg,image/webp"
                        disabled={busy}
                        onChange={(e) => {
                          screenshot(e.target.files?.[0]);
                          e.target.value = "";
                        }}
                      />
                    </label>
                    <button
                      aria-label="Options"
                      aria-controls="report-options"
                      aria-expanded={options}
                      disabled={busy}
                      onClick={() => configure(!options)}
                    >
                      <SlidersHorizontal />
                      Advanced options
                      {(mode !== -1 || passages.length > 0) && " •"}
                    </button>
                  </div>{" "}
                  <div className="actions">
                    <button
                      className="primary"
                      disabled={busy || !report || report.length > 2000}
                      onClick={() => void analyze()}
                    >
                      {active ? (
                        <>
                          <LoaderCircle className="spin" />
                          {message}
                        </>
                      ) : (
                        <>
                          {sandbox ? "Analyze & test" : "Generate test plan"}{" "}
                          <ArrowRight />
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
                </div>
              </section>
              {error && <p role="alert">{error}</p>}
              {report.length > 2000 && (
                <p role="alert">Shorten the report or extracted text.</p>
              )}

              {!options &&
                (mode !== -1 || docs.length > 0 || chosen.length > 0) && (
                  <div className="modeNotice">
                    {mode === -1 ? "Auto" : modes[mode]} · {passages.length}{" "}
                    passages{" "}
                    {compare && useDocs && docs.length > 0
                      ? " · Comparison on"
                      : ""}
                    {chosen.length > 0 &&
                      " · Evidence: " + chosen.map((x) => x.key).join(", ")}
                    {!pages && mode === 1
                      ? " · Sends input and context to OpenAI. Charges may apply."
                      : ""}
                  </div>
                )}
              {active && (
                <div role="status" className="progressLine">
                  <span />
                  {pages
                    ? trace.length + " stages complete"
                    : "Waiting for Studio"}
                </div>
              )}
              <section
                id="report-options"
                hidden={!options}
                className="settings card"
              >
                <div className="label">Analysis mode</div>
                <div className="modes">
                  <button
                    disabled={busy}
                    onClick={() => select(-1)}
                    aria-pressed={mode === -1}
                  >
                    {mode === -1 && <Check />}Auto
                  </button>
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
                  {mode === -1
                    ? "Start locally with rules and available documents. Ask for details when needed. No paid calls."
                    : pages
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

                {pages && mode === -1 && (
                  <label className="switch">
                    <input
                      type="checkbox"
                      checked={semanticConsent}
                      disabled={busy}
                      onChange={(e) => consent(e.target.checked)}
                    />
                    Allow MiniLM for unmatched reports in this tab (~145 MB)
                  </label>
                )}
                <button
                  className="agentsLink"
                  disabled={busy}
                  onClick={() => go(5)}
                >
                  <Users />
                  Run with agents <ArrowRight />
                </button>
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
              </section>
              {!active && (
                <>
                  <div className="samples">
                    <span>Try an example</span>
                    {(allExamples
                      ? [...examples, ["Payment", paymentExample]]
                      : [examples[2], examples[0], examples[5]]
                    ).map(([name, example]) => (
                      <button
                        key={name}
                        disabled={busy}
                        aria-pressed={text === example}
                        onClick={() => {
                          start(example);
                          prompt.current?.focus();
                        }}
                      >
                        {(
                          {
                            Save: "Duplicate save",
                            Navigation: "Lost scroll",
                            Offline: "Offline edits",
                          } as Record<string, string>
                        )[name] || name}
                      </button>
                    ))}
                    <button
                      disabled={busy}
                      aria-expanded={allExamples}
                      onClick={() => expand(!allExamples)}
                    >
                      {allExamples ? "Less" : "More examples"}
                      <ChevronDown />
                    </button>
                  </div>
                  <div className="importRow">
                    <label className="upload">
                      <FileUp />
                      Import report
                      <input
                        type="file"
                        aria-label="Import report"
                        accept=".txt,.md"
                        disabled={busy}
                        onChange={(e) => {
                          void importText(e.target.files?.[0]);
                          e.target.value = "";
                        }}
                      />
                    </label>
                    <small>TXT or MD · {report.length} / 2000</small>
                    {report && (
                      <button disabled={busy} onClick={() => start("")}>
                        New report
                      </button>
                    )}
                  </div>
                </>
              )}
              <label className="labToggle">
                <input
                  type="checkbox"
                  checked={sandbox}
                  disabled={busy}
                  onChange={(e) => enableSandbox(e.target.checked)}
                />
                Test in demo app{" "}
                {sandbox && (
                  <small>
                    · Fieldnotes, build A · supported scenarios only
                  </small>
                )}
              </label>
              <small className="privacy">
                <LockKeyhole />
                {pages
                  ? "Processed in this browser. Screenshots use local OCR."
                  : "Local Studio session · Check your model settings before sharing data."}
              </small>
              {pages && (
                <CiView
                  busy={busy}
                  select={(report) => {
                    start(report);
                    select(-1);
                    enableSandbox(true);
                    prompt.current?.focus();
                  }}
                />
              )}
            </div>
            {run && (
              <div className="planView">
                <div className="between planHead">
                  <button
                    disabled={editing}
                    onClick={() => {
                      reset();
                      requestAnimationFrame(() => prompt.current?.focus());
                    }}
                  >
                    <ArrowLeft />
                    Edit report
                  </button>
                  <button disabled={editing} onClick={() => start("")}>
                    <Plus />
                    New report
                  </button>
                </div>
                <p className="originalReport">{run.report}</p>
                <Signal run={run} />
                {launch && fixtureFor(run.result.book?.id) ? (
                  <Runner
                    key={run.report}
                    id={run.result.book!.id}
                    session={run.versions?.[0].result || run.result}
                    auto={launch}
                    updated={healingDemo}
                  />
                ) : (
                  launch &&
                  !fixtureFor(run.result.book?.id) && (
                    <p role="status">
                      No matching sandbox scenario. Nothing was executed.
                    </p>
                  )
                )}
                <Output
                  key={history.indexOf(run) + run.report + run.result.mode}
                  run={run}
                  status={status}
                >
                  {run.auto && !run.result.book && !blocked(run.result) && (
                    <Guidance
                      key={run.report}
                      run={run}
                      available={pages || status.ai}
                      context={!!passages.length}
                      compare={compare && useDocs && docs.length > 0}
                      hasShot={!!shot}
                      allowSemantic={!semanticConsent}
                      retry={(i) => {
                        if (pages && i === 1) consent(true);
                        if (pages && i === 1)
                          void analyze(-1, run.report, undefined, true);
                        else void analyze(i, run.report);
                      }}
                      complete={(next, f) => void analyze(-1, next, f)}
                    />
                  )}
                </Output>

                {!launch && fixtureFor(run.result.book?.id) ? (
                  <Runner
                    key={run.report}
                    id={run.result.book!.id}
                    session={run.versions?.[0].result || run.result}
                    auto={launch}
                    updated={healingDemo}
                  />
                ) : null}
                {run.result.book && (
                  <Refine
                    key={history.indexOf(run) + run.report}
                    run={run}
                    available={pages || status.ai}
                    update={updateRun}
                    lock={editLock}
                  />
                )}
                {run.result.book ? (
                  <div className="nextStep">
                    <button
                      disabled={editing}
                      className="primary"
                      onClick={() => {
                        const { book, mode, sources, probe } = run.result;
                        if (!book) return;
                        sendReview({
                          report: run.report,
                          route: book.id,
                          engine: mode,
                          plan: { steps: book.steps, check: book.check },
                          feedback:
                            probe ||
                            "Check the steps and expected behavior against your report.",
                          verdict: "Ready for review",
                          events: [],
                          sources: sources || [],
                        });
                      }}
                    >
                      <ListChecks />
                      Edit & review plan <ArrowRight />
                    </button>
                  </div>
                ) : (
                  <button
                    className="primary"
                    onClick={() => {
                      reset();
                      requestAnimationFrame(() => prompt.current?.focus());
                    }}
                  >
                    Add details
                  </button>
                )}
                <details className="planDetails">
                  <summary>How it worked</summary>
                  <TracePanel active={active} trace={trace} />
                  <button disabled={editing} onClick={() => go(6)}>
                    Open AI Lab
                  </button>
                </details>
              </div>
            )}
          </>
        )}
        {page === 8 && (
          <>
            {history.length ? (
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
                      window.scrollTo(0, 0);
                    }}
                  >
                    <span>{h.result.book?.id || "ASK"}</span>
                    {h.report.slice(0, 95)}
                  </button>
                ))}
              </section>
            ) : (
              <div className="card blank">
                <History />
                <h3>No reports yet</h3>
                <p>Generate a test plan to see it here.</p>
                <button className="primary" onClick={() => go(0)}>
                  Open workspace
                </button>
              </div>
            )}
            <button onClick={() => go(7)}>
              Review queue · {cards.length} plans · {cycles.length} manual runs{" "}
              <ArrowRight />
            </button>
          </>
        )}
        {page === 1 && (
          <>
            <TracePanel full trace={trace} active={active} />
            {!trace.length && (
              <p>
                Generate a plan in Workspace to capture durations and decisions.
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
                ciDemo ||
                browserDemo ||
                smartDemo ||
                reviewDemo ||
                metricsDemo ||
                agentDemo ||
                demo ||
                new URLSearchParams(window.location.search).get("demo") ===
                  "rag"
              }
              trySample={() => {
                start(examples[2][1]);
                select(-1);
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
            sendReview={sendReview}
            judgeDemo={judgeDemo}
            report={report || examples[2][1]}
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
                manual={() => viewRuns(true)}
                addSample={() => setCards([exampleCard()])}
              />
            )}{" "}
          </>
        )}
        <footer>
          TriageKit {version} · Mobile QA
          <a href="?demo=docs" target="_blank" rel="noreferrer">
            Documentation <ArrowUpRight />
          </a>
        </footer>
      </main>
    </>
  );
}
const destination = new URLSearchParams(location.search).get("demo");
createRoot(document.getElementById("root")!).render(
  destination === "docs" || destination === "new" ? (
    <Docs news={destination === "new"} />
  ) : (
    <App />
  ),
);
