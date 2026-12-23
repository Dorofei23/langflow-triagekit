import { Outcome } from "./outcome";
import {
  bind,
  candidates,
  type Layout,
  type Binding,
  type Control,
} from "./healing";
import { useRef, useState, useEffect } from "react";
import {
  Play,
  Square,
  Download,
  RotateCcw,
  CheckCircle2,
  LoaderCircle,
} from "lucide-react";
import { fixtureFor, verdict, replay, target, type Build } from "./execution";
import { download } from "./shared";
import "./runner.css";
type Capture = { step: string; actual: string; ms: number; png: string };
type Sample = {
  controls: Control[];
  route: string;
  build: Build;
  actual: string;
  width: number;
  html: string;
  errors: string[];
  error?: string;
};
export type RecordOfRun = {
  series?: { requested: number; outcomes: string[] };
  layout: Layout;
  bindings: Binding[];
  route: string;
  build: Build;
  started: string;
  expected: string;
  frames: Capture[];
  errors: string[];
  outcome: string;
};
async function rasterize(data: Sample) {
  const img = new Image();
  const svg =
    '<svg xmlns="http://www.w3.org/2000/svg" width="' +
    data.width +
    '" height="290"><foreignObject width="100%" height="100%">' +
    data.html +
    "</foreignObject></svg>";
  img.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg);
  await img.decode();
  const canvas = document.createElement("canvas");
  canvas.width = data.width;
  canvas.height = 290;
  canvas.getContext("2d")!.drawImage(img, 0, 0);
  return canvas.toDataURL();
}
function waitFor<T>(
  signal: AbortSignal,
  start: (ok: (v: T) => void) => void,
  timeout = 8000,
) {
  return new Promise<T>((resolve, reject) => {
    const stop = () => finish(undefined, "Stopped by user");
    const timer = setTimeout(
      () => finish(undefined, "Sandbox timed out"),
      timeout,
    );
    function finish(value?: T, error?: string) {
      clearTimeout(timer);
      signal.removeEventListener("abort", stop);
      if (error) reject(Error(error));
      else resolve(value!);
    }
    if (signal.aborted) return stop();
    signal.addEventListener("abort", stop, { once: true });
    start((v) => finish(v));
  });
}
// Key by original analysis so edits share evidence and history eviction releases it.
const sessions = new WeakMap<object, RecordOfRun[]>();
export function Runner({
  id,
  auto,
  updated,
  tour,
  session,
}: {
  id: string;
  auto: boolean;
  updated: boolean;
  tour?: (records: RecordOfRun[]) => void;
  session: object;
}) {
  const fixture = fixtureFor(id);
  const frame = useRef<HTMLIFrameElement>(null),
    control = useRef<AbortController | null>(null);
  const [history, save] = useState<RecordOfRun[]>(sessions.get(session) || []);
  const [record, set] = useState<RecordOfRun | undefined>(history[0]);
  const [running, busy] = useState(false);
  const [pending, ask] = useState<{
    options: Control[];
    resolve: (id: string) => void;
  }>();
  const [batch, progress] = useState("");
  const [layout, select] = useState<Layout>(
    record?.layout || (updated ? "updated" : "classic"),
  );
  const other = history.find(
    (h) =>
      h.build !== record?.build &&
      h.layout === record?.layout &&
      h.outcome !== "Inconclusive",
  );
  async function run(build: Build, variant: Layout = layout, count = 1) {
    if (!fixture || !frame.current || control.current) return;
    const view = frame.current;
    const controller = new AbortController();
    control.current = controller;
    const { signal } = controller;
    const outcomes: string[] = [];
    const results: RecordOfRun[] = [];
    busy(true);
    try {
      for (let attempt = 1; attempt <= count; attempt++) {
        if (tour) build = attempt === 1 ? "buggy" : "fixed";
        const channel = new MessageChannel();
        progress(count > 1 ? attempt + " / " + count : "");
        let controls: Control[] = [];
        const current: RecordOfRun = {
          route: id,
          layout: variant,
          bindings: [],
          build,
          started: new Date().toISOString(),
          expected: fixture.expected,
          frames: [],
          errors: [],
          outcome: "Running",
        };
        const prior = sessions.get(session) || [];
        sessions.set(
          session,
          [
            {
              ...current,
              outcome: "Inconclusive",
              errors: ["Left workspace before completion"],
            },
            ...prior,
          ].slice(0, 8),
        );
        set({ ...current });
        const start = performance.now();
        try {
          await waitFor<void>(signal, (ok) => {
            view.onload = () => ok();
            view.src = target(id, build, variant);
          });
          view.contentWindow!.postMessage("connect", "*", [channel.port2]);
          for (const [key, step, precondition] of fixture.steps) {
            await waitFor<void>(signal, (ok) =>
              setTimeout(ok, tour ? 1450 : 650),
            );
            let request: Binding | { key: string } = { key };
            if (key !== "inspect") {
              const options = candidates(id, key, controls);
              let choice: string | undefined;
              if (options.length > 1) {
                choice = await waitFor<string>(
                  signal,
                  (resolve) => ask({ options, resolve }),
                  60000,
                );
                ask(undefined);
              }
              const resolved = bind(id, key, controls, choice);
              request = resolved;
              current.bindings = [...current.bindings, resolved];
            }
            const data = await waitFor<Sample>(signal, (ok) => {
              channel.port1.onmessage = (e) => ok(e.data);
              channel.port1.postMessage(request);
            });
            if (data.error || data.route !== id || data.build !== build)
              throw Error(data.error || "Unexpected fixture");
            controls = data.controls;
            const png = await rasterize(data).catch(() => "");
            signal.throwIfAborted();
            current.frames = [
              ...current.frames,
              {
                step,
                actual: data.actual,
                ms: Math.round(performance.now() - start),
                png,
              },
            ];
            current.errors = [...data.errors];
            set({ ...current });
            if (
              data.errors.length ||
              (precondition && precondition !== data.actual)
            )
              throw Error("Unexpected sandbox state");
          }
          current.outcome = verdict(
            fixture,
            current.frames.map((f) => f.actual),
          );
        } catch (err) {
          current.outcome = "Inconclusive";
          current.errors.push(signal.aborted ? "Stopped by user" : String(err));
        } finally {
          channel.port1.close();
          view.onload = null;
          if (control.current === controller) {
            results.push(current);
            outcomes.push(current.outcome);
            if (count > 1)
              current.series = { requested: count, outcomes: [...outcomes] };
            const next = [current, ...prior].slice(0, 8);
            sessions.set(session, next);
            save(next);
            set({ ...current });
            ask(undefined);
          }
        }
        if (signal.aborted || current.outcome === "Inconclusive") break;
      }
    } finally {
      if (control.current === controller) {
        control.current = null;
        busy(false);
        view.removeAttribute("src");
        tour?.(results);
        progress("");
      }
    }
  }
  useEffect(() => {
    if (auto && !record) void run("buggy", layout, tour ? 2 : 1);
    return () => {
      control.current?.abort();
      control.current = null;
    };
  }, [id]);
  if (!fixture) return null;
  const frames = record?.frames || [],
    fixed = record?.build === "fixed";
  const last = frames.at(-1);
  return (
    <section className="lab card">
      <div className="between">
        <div className="label">
          {tour ? "Testing in the sample app" : "Browser agent · Sandbox"}
        </div>
        {running ? (
          <button onClick={() => control.current?.abort()}>
            <Square />
            Stop
          </button>
        ) : (
          <button
            onClick={() =>
              void run(record?.build || "buggy", record?.layout || layout)
            }
          >
            {record ? (
              <>
                <RotateCcw />
                Run again
              </>
            ) : (
              <>
                <Play />
                Run in sandbox
              </>
            )}
          </button>
        )}
      </div>
      {!record ? (
        <small>
          Test {fixture.title.toLowerCase()} in Fieldnotes, a demo app. Runs the
          predefined scenario only.
        </small>
      ) : (
        <>
          <h2 aria-live="polite">
            {tour
              ? fixed
                ? "2 of 2 · Verify the fix"
                : "1 of 2 · Reproduce the bug"
              : record.outcome}
          </h2>
          {tour ? (
            fixed && other ? (
              <p>Before fix · {other.frames.at(-1)?.actual}</p>
            ) : null
          ) : (
            <p>
              Fieldnotes · Build {fixed ? "B (fixed)" : "A (buggy)"} ·{" "}
              {fixture.title}
              {record.layout !== "classic" ? " · Updated UI" : ""} {batch}
            </p>
          )}
        </>
      )}
      {record && !running && !tour && (
        <Outcome
          state={record.outcome === "Not reproduced" ? "ok" : "attention"}
          title="Sandbox result"
          next={
            record.outcome === "Reproduced"
              ? "Compare with the fixed build or save the evidence."
              : record.outcome === "Not reproduced"
                ? "Review the evidence before closing the issue."
                : "Check the last action and try again."
          }
        >
          {record.outcome === "Inconclusive"
            ? "The scenario did not finish."
            : frames.at(-1)?.actual}
        </Outcome>
      )}
      <div className="labGrid" hidden={!running}>
        <iframe
          ref={frame}
          title="Fieldnotes sandbox"
          sandbox="allow-scripts"
          tabIndex={-1}
        />
        <div>
          {fixture.steps.map(([, step], i) => (
            <div className="labStep" key={step}>
              {frames[i] ? (
                <CheckCircle2 />
              ) : i === frames.length ? (
                <LoaderCircle className="spin" />
              ) : (
                i + 1
              )}{" "}
              {step}
            </div>
          ))}
        </div>
      </div>
      {pending && (
        <div className="healPrompt" role="group" aria-label="Confirm target">
          <b>Two controls match. Which should the agent use?</b>
          <p>No click yet. Choose within 60 seconds or stop the run.</p>
          {pending.options.map((o) => (
            <button key={o.id} onClick={() => pending.resolve(o.id)}>
              {o.name}
            </button>
          ))}
        </div>
      )}
      {record && !running && (
        <>
          <div className="observed">
            <div>
              Expected<strong>{record.expected}</strong>
            </div>
            <div>
              Observed<strong>{last?.actual || "—"}</strong>
            </div>
          </div>
          {record.series && (
            <p className="series">
              Run {record.series.outcomes.length} of {record.series.requested} ·{" "}
              {record.series.outcomes.join(" / ")}
            </p>
          )}
          {record.errors.map((e, i) => (
            <p key={i}>{e}</p>
          ))}
          {other && other.build !== record.build && (
            <p>
              Previous build {other.build === "fixed" ? "B" : "A"} ·{" "}
              {other.outcome} · {other.frames.at(-1)?.actual}
            </p>
          )}
          {record.bindings
            .filter((b) => b.method !== "matched")
            .map((b) => (
              <div className="repair" key={b.key}>
                <b>{b.method === "confirmed" ? "Confirmed" : "Self-healed"}</b>{" "}
                · {b.key} → {b.id} · {b.role} “{b.name}”
              </div>
            ))}
          <small>
            Sandbox evidence only. Your app and custom plan edits were not
            tested.
          </small>
          <details open={auto}>
            <summary>Evidence · {frames.length} steps</summary>
            <div className="captures">
              {frames.map(({ png, step, actual, ms }, i) => (
                <div key={i}>
                  {png ? (
                    <a href={png} download={id + "-" + (i + 1) + ".png"}>
                      <img alt={step} src={png} />
                    </a>
                  ) : (
                    <small>Image unavailable</small>
                  )}
                  <b>{step}</b>
                  <small>
                    {ms} ms · {actual}
                  </small>
                </div>
              ))}
            </div>
            <button
              onClick={() =>
                download(id + "-evidence.json", JSON.stringify(record, null, 2))
              }
            >
              <Download />
              Evidence JSON
            </button>
            <button
              disabled={
                record.bindings.length !== fixture.steps.length - 1 ||
                record.errors.length > 0
              }
              onClick={() =>
                download(
                  id + ".spec.ts",
                  replay(id, record.build, record.layout, record.bindings),
                )
              }
            >
              <Download />
              Playwright test
            </button>
          </details>
          <button
            className="contrastTest"
            onClick={() => void run(fixed ? "buggy" : "fixed", record.layout)}
          >
            <Play />
            {fixed ? "Test buggy build" : "Test fixed build"}
          </button>
          <details className="repeatLab">
            <summary>Replay options & history · {history.length}</summary>
            <div className="replayBar">
              <select
                aria-label="Replay layout"
                value={layout}
                onChange={(e) => select(e.target.value as Layout)}
              >
                <option value="classic">Original UI</option>
                <option value="updated">Updated UI</option>
                {id === "SAVE-03" && (
                  <option value="ambiguous">Two matching buttons</option>
                )}
              </select>
              <button onClick={() => void run(record.build, layout)}>
                Replay once
              </button>
              <button onClick={() => void run(record.build, layout, 3)}>
                Run 3 times
              </button>
            </div>
            <small>
              Same build, fresh sandbox each time. Stops on uncertainty. Last 8
              runs in this tab.
            </small>
            {history.map((h, i) => (
              <button
                className="pastRun"
                key={h.started}
                aria-pressed={h.started === record.started}
                onClick={() => {
                  set(h);
                  select(h.layout);
                }}
              >
                {new Date(h.started).toLocaleTimeString()} ·{" "}
                {h.build === "fixed" ? "B" : "A"} · {h.layout} · {h.outcome} ·{" "}
                {h.frames.at(-1)?.actual || "—"}
              </button>
            ))}
          </details>
        </>
      )}
    </section>
  );
}
