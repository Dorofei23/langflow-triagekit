import { Outcome } from "./outcome";
import { useEffect, useState, useRef } from "react";
import {
  ArrowRight,
  ArrowUpRight,
  Play,
  Pause,
  Check,
  MousePointer2,
  X,
  Code2,
  ClipboardCheck,
  MessagesSquare,
  Bug,
  LoaderCircle,
  CheckCircle2,
  ClipboardCopy,
  RotateCcw,
  Download,
  Square,
} from "lucide-react";
import { api, pages, examples, download, type Result } from "./shared";
import { Runner, type RecordOfRun } from "./runner";
import { replay } from "./execution";
import { repo } from "./workspace";
const sample = examples[2][1];
const scenes = ["Report", "Plan", "Reproduce", "Verify"];
function Preview() {
  const [tick, time] = useState(() =>
    matchMedia("(prefers-reduced-motion: reduce)").matches ? 32 : 0,
  );
  const [paused, pause] = useState(
    () => matchMedia("(prefers-reduced-motion: reduce)").matches,
  );
  useEffect(() => {
    if (paused) return;
    const timer = setInterval(() => {
      if (!document.hidden) time((t) => (t + 1) % 200);
    }, 100);
    return () => clearInterval(timer);
  }, [paused]);
  const step = Math.floor(tick / 50),
    t = tick % 50;
  return (
    <section className="preview" aria-label="Animated product preview">
      <div className="previewTop">
        <b>
          <i />
          Product preview
        </b>
        <button
          aria-label={paused ? "Play preview" : "Pause preview"}
          onClick={() => pause(!paused)}
        >
          {paused ? <Play /> : <Pause />}
        </button>
      </div>
      <div className="vignette" aria-hidden="true">
        <div className="window23">
          <div className="bar23">
            <i />
            <i />
            <i />
            <b>{step === 2 ? "Fieldnotes" : "TriageKit"}</b>
          </div>
          <div className="scene" key={step}>
            {step === 0 ? (
              <>
                <span className="sceneLabel">
                  <Bug /> Customer report
                </span>
                <strong>
                  {"“When I tap Save twice, I get two copies of the same note.”".slice(
                    0,
                    Math.min(60, Math.max(1, t * 2)),
                  )}
                </strong>
                <div className="faux">
                  Create test plan <ArrowRight />
                </div>
              </>
            ) : step === 1 ? (
              <>
                <span className="sceneLabel">
                  <ClipboardCheck /> Test plan
                </span>
                {[
                  "Create a new note",
                  "Tap Save twice",
                  "Expect one saved note",
                ].map((s, i) => (
                  <div className="check23" key={s}>
                    <i>{t >= i * 10 && <Check />}</i>
                    {s}
                  </div>
                ))}
              </>
            ) : step === 2 ? (
              <>
                <b>New note</b>
                <div className="input23">Plan the spring release</div>
                <div
                  className={
                    "faux save23 " + (t === 16 || t === 19 ? "pressed23" : "")
                  }
                >
                  Save
                </div>
                <div className="count23">
                  {t < 21 ? "0 records" : "2 records · Duplicate found"}
                </div>
              </>
            ) : (
              <>
                <span className="sceneLabel">
                  <CheckCircle2 /> Regression check
                </span>
                <div className="check23">
                  Before fix <b className="bad23">2 records</b>
                </div>
                <div className="check23">
                  After fix <b className="good23">1 record</b>
                </div>
                <div className="good23 confirm23">
                  <Check /> Fix verified in Fieldnotes
                </div>
              </>
            )}
          </div>
        </div>
        {(step === 0 || step === 2) && (
          <MousePointer2
            className={"cursor23 " + (step === 2 ? "second" : "")}
            style={{
              transform:
                "translate(" +
                Math.max(0, (step === 0 ? 33 : 16) - t) * 2 +
                "px," +
                Math.max(0, (step === 0 ? 33 : 16) - t) +
                "px) rotate(-8deg)",
            }}
          />
        )}
      </div>
      <div className="timeline23">
        {scenes.map((s, i) => (
          <button
            key={s}
            aria-pressed={step === i}
            onClick={() => {
              time(i * 50 + 32);
              pause(true);
            }}
          >
            <i
              style={{
                width: (i < step ? 100 : i === step ? t * 2 + 2 : 0) + "%",
              }}
            />
            {s}
          </button>
        ))}
      </div>
    </section>
  );
}
type Props = {
  own: () => void;
  example: (i: number) => void;
  launch: () => void;
  testApp: () => void;
  record: () => void;
  busy: boolean;
};
export function Home({ own, example, launch, testApp, record, busy }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const film = useRef<HTMLVideoElement>(null);
  return (
    <>
      <div className="landingHero">
        <div className="pitch">
          <div className="kicker23">
            <span />
            TriageKit · Web and mobile QA
          </div>
          <h1>
            What would you <em>like to do?</em>
          </h1>
          <div className="start26">
            {(
              [
                [
                  ClipboardCheck,
                  "Create a test plan",
                  "Turn a bug report or screenshot into steps to follow.",
                  own,
                ],
                [
                  MousePointer2,
                  "Record a sample test",
                  "Click through a store and download a Playwright test.",
                  record,
                ],
                [
                  Code2,
                  "Test your app",
                  "Test your own URL in Chrome. Requires Local Runner.",
                  testApp,
                ],
              ] as const
            ).map(([Icon, title, body, action]) => (
              <button
                key={title}
                aria-label={title}
                disabled={busy}
                onClick={action}
              >
                <Icon />
                <span>
                  <b>{title}</b>
                  <small>{body}</small>
                </span>
                <ArrowRight />
              </button>
            ))}
          </div>
          <button className="demo26" onClick={launch}>
            <Play />
            Try live demo
          </button>
        </div>
        <Preview />
      </div>
      <details className="examples26">
        <summary>More examples by role</summary>
        <section className="roles23">
          <div>
            {(
              [
                [
                  Code2,
                  "Developer",
                  "Reproduce a bug",
                  "Investigate a duplicate save and export a Playwright test.",
                  2,
                ],
                [
                  ClipboardCheck,
                  "QA engineer",
                  "Check a fix",
                  "Test whether an offline draft survives a restart.",
                  5,
                ],
                [
                  MessagesSquare,
                  "Product manager",
                  "Turn feedback into a ticket",
                  "Describe a lost scroll position and copy a report for engineering.",
                  0,
                ],
              ] as const
            ).map(([Icon, label, title, desc, index]) => (
              <button
                key={label}
                disabled={busy}
                onClick={() => example(index)}
              >
                <span>
                  <Icon />
                  {label}
                </span>
                <strong>{title}</strong>
                <p>{desc}</p>
                <b>
                  Try example <ArrowRight />
                </b>
              </button>
            ))}
          </div>
        </section>
      </details>
      <div className="shelf23">
        <a href={repo + "/blob/main/docs/browser.md"}>
          How the sandbox works <ArrowUpRight />
        </a>
        <button
          onClick={() => {
            dialog.current?.showModal();
            void film.current?.play().catch(() => {});
          }}
        >
          Watch the walkthrough <Play />
        </button>
        <dialog
          ref={dialog}
          aria-label="TriageKit walkthrough"
          className="film23"
          onClose={() => film.current?.pause()}
        >
          <div className="between">
            <b>TriageKit walkthrough</b>
            <button
              aria-label="Close video"
              onClick={() => dialog.current?.close()}
            >
              <X />
            </button>
          </div>
          <video
            ref={film}
            controls
            playsInline
            muted
            preload="none"
            src="./walkthrough.mp4"
            aria-label="A double save reproduced and checked, then a new bug report converted to a test plan"
          />
        </dialog>
      </div>
    </>
  );
}
export function CopyReport({ text }: { text: string }) {
  const [state, set] = useState("Copy report");
  return (
    <>
      <button
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(text);
            set("Copied");
            setTimeout(() => set("Copy report"), 2200);
          } catch {
            set("Select and copy");
          }
        }}
      >
        <ClipboardCopy />
        {state}
      </button>
      {state === "Select and copy" && (
        <textarea
          aria-label="Report to copy"
          readOnly
          value={text}
          onFocus={(e) => e.target.select()}
        />
      )}
    </>
  );
}
export function LiveDemo({ own, back }: { own: () => void; back: () => void }) {
  const [plan, ready] = useState<Result>(),
    [error, fail] = useState(""),
    [pair, finish] = useState<RecordOfRun[]>(),
    [attempt, restart] = useState(0);
  useEffect(() => {
    const abort = new AbortController();
    async function start() {
      try {
        const [r] = await Promise.all([
          pages
            ? (await import("./browser")).analyzeBrowser(
                sample,
                false,
                false,
                () => {},
                abort.signal,
              )
            : api<Result>("triage", {
                report: sample,
                chunks: [],
                ai: false,
                image: null,
              }),
          new Promise((resolve) => setTimeout(resolve, 1300)),
        ]);
        if (r.book?.id !== "SAVE-03")
          throw Error("The sample did not match the duplicate-save scenario.");
        if (!abort.signal.aborted) ready(r);
      } catch {
        if (!abort.signal.aborted)
          fail(
            "The sample could not be analyzed. Check your connection and try again.",
          );
      }
    }
    void start();
    return () => abort.abort();
  }, [attempt]);
  const [before, after] = pair || [];
  const ok =
    before?.outcome === "Reproduced" && after?.outcome === "Not reproduced";
  const report = [
    sample,
    plan?.book?.steps,
    plan?.book?.check,
    ...(pair || []).map(
      (r) =>
        r.build +
        " · " +
        r.outcome +
        " · " +
        (r.frames.at(-1)?.actual || "No observation"),
    ),
  ].join("\n\n");
  return (
    <section className="live23" key={attempt}>
      <div className="between">
        <div className="kicker23">
          <span />
          Live demo · Fieldnotes
        </div>
        <button onClick={back}>
          {pair || error ? (
            "Back to home"
          ) : (
            <>
              <Square />
              Exit demo
            </>
          )}
        </button>
      </div>
      <h1 aria-live="polite">
        {error
          ? "Demo unavailable"
          : pair
            ? ok
              ? "The fix worked."
              : "Check incomplete"
            : plan
              ? "Testing a double save"
              : "Preparing a test plan"}
      </h1>
      <p className="report23">“{sample}”</p>
      {error ? (
        <p role="alert">{error}</p>
      ) : !plan ? (
        <div className="pending23">
          <LoaderCircle className="spin" />
          Looking for a matching test…
        </div>
      ) : !pair ? (
        <>
          <p>
            Double-click Save in two builds. Each should create just one record.
          </p>
          <Runner
            key={attempt}
            id="SAVE-03"
            auto
            updated={false}
            session={plan}
            tour={finish}
          />
        </>
      ) : (
        <>
          <div className="duo23">
            {[before, after].map((r, i) => (
              <div key={i}>
                <b>{i ? "After fix" : "Before fix"}</b>
                {r ? (
                  <>
                    <strong
                      className={
                        r.outcome === "Reproduced"
                          ? "bad23"
                          : r.outcome === "Not reproduced"
                            ? "good23"
                            : ""
                      }
                    >
                      {r.outcome === "Inconclusive"
                        ? "Inconclusive"
                        : r.frames.at(-1)?.actual}
                    </strong>
                    {r.frames.at(-1)?.png && (
                      <img
                        src={r.frames.at(-1)?.png}
                        alt={
                          i
                            ? "Fixed build observation"
                            : "Original build observation"
                        }
                      />
                    )}
                    <small>
                      {r.outcome} {r.errors.join(" ")}
                    </small>
                  </>
                ) : (
                  <p>Not run</p>
                )}
              </div>
            ))}
          </div>
          <Outcome
            state={ok ? "ok" : "attention"}
            title="Sample app · Fieldnotes"
            next={
              ok
                ? "Copy the report or try your own issue."
                : "Replay from a clean sandbox."
            }
          >
            {ok
              ? "Two notes before the fix, one after the same double-click."
              : "We couldn’t verify the fix in this run."}
          </Outcome>
          <div className="cta23">
            <button className="primary" onClick={own}>
              Try your own report <ArrowRight />
            </button>
            <CopyReport text={report} />
          </div>
          <details>
            <summary>Test plan and downloads</summary>
            <p>{plan.book?.steps}</p>
            <p>{plan.book?.check}</p>
            <div className="cta23">
              <button
                onClick={() =>
                  download("fieldnotes.json", JSON.stringify(pair, null, 2))
                }
              >
                <Download />
                Evidence JSON
              </button>
              {ok && (
                <button
                  onClick={() =>
                    download(
                      "save.spec.ts",
                      replay("SAVE-03", "fixed", "classic", after.bindings),
                    )
                  }
                >
                  Playwright test
                </button>
              )}
            </div>
          </details>
        </>
      )}
      {(pair || error) && (
        <button
          onClick={() => {
            ready(undefined);
            finish(undefined);
            fail("");
            restart((a) => a + 1);
          }}
        >
          <RotateCcw />
          Replay demo
        </button>
      )}
    </section>
  );
}
