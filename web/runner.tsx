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
  route: string;
  build: Build;
  actual: string;
  width: number;
  html: string;
  errors: string[];
  error?: string;
};
type RecordOfRun = {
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
const sessions = new WeakMap<
  object,
  { record: RecordOfRun; other?: RecordOfRun }
>();
export function Runner({
  id,
  auto,
  session,
}: {
  id: string;
  auto: boolean;
  session: object;
}) {
  const fixture = fixtureFor(id);
  const frame = useRef<HTMLIFrameElement>(null),
    control = useRef<AbortController | null>(null);
  const [record, set] = useState<RecordOfRun | undefined>(
      sessions.get(session)?.record,
    ),
    [running, busy] = useState(false);
  const [other, compare] = useState<RecordOfRun | undefined>(
    sessions.get(session)?.other,
  );
  async function run(build: Build) {
    if (!fixture || !frame.current || control.current) return;
    const view = frame.current;
    const controller = new AbortController();
    control.current = controller;
    const { signal } = controller,
      channel = new MessageChannel();
    const current: RecordOfRun = {
      route: id,
      build,
      started: new Date().toISOString(),
      expected: fixture.expected,
      frames: [],
      errors: [],
      outcome: "Running",
    };
    const previous =
      record && record.build !== build && record.outcome !== "Inconclusive"
        ? record
        : other;
    compare(previous);
    sessions.set(session, {
      record: {
        ...current,
        outcome: "Inconclusive",
        errors: ["Left workspace before completion"],
      },
      other: previous,
    });
    busy(true);
    set({ ...current });
    const start = performance.now();
    try {
      await waitFor<void>(signal, (ok) => {
        view.onload = () => ok();
        view.src = target(id, build);
      });
      view.contentWindow!.postMessage("connect", "*", [channel.port2]);
      for (const [key, step, precondition] of fixture.steps) {
        await waitFor<void>(signal, (ok) => setTimeout(ok, 650));
        const data = await waitFor<Sample>(signal, (ok) => {
          channel.port1.onmessage = (e) => ok(e.data);
          channel.port1.postMessage(key);
        });
        if (data.error || data.route !== id || data.build !== build)
          throw Error(data.error || "Unexpected fixture");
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
        control.current = null;
        sessions.set(session, { record: current, other: previous });
        busy(false);
        set({ ...current });
        view.removeAttribute("src");
      }
    }
  }
  useEffect(() => {
    if (auto && !record) void run("buggy");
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
        <div className="label">Browser agent · Sandbox</div>
        {running ? (
          <button onClick={() => control.current?.abort()}>
            <Square />
            Stop
          </button>
        ) : (
          <button onClick={() => void run(record?.build || "buggy")}>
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
          <h2 aria-live="polite">{record.outcome}</h2>
          <p>
            Fieldnotes · Build {fixed ? "B (fixed)" : "A (buggy)"} ·{" "}
            {fixture.title}
          </p>
        </>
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
          {record.errors.map((e, i) => (
            <p key={i}>{e}</p>
          ))}
          {other && other.build !== record.build && (
            <p>
              Previous build {other.build === "fixed" ? "B" : "A"} ·{" "}
              {other.outcome} · {other.frames.at(-1)?.actual}
            </p>
          )}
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
              onClick={() =>
                download(id + ".spec.ts", replay(id, record.build))
              }
            >
              <Download />
              Playwright test
            </button>
          </details>
          <button
            className="contrastTest"
            onClick={() => void run(fixed ? "buggy" : "fixed")}
          >
            <Play />
            {fixed ? "Test buggy build" : "Test fixed build"}
          </button>
        </>
      )}
    </section>
  );
}
