import { Outcome } from "./outcome";
import { version } from "../package.json";
import { Circle } from "lucide-react";
import { RecorderDemo, Steps, compile, type Tape } from "./record";
import { pages } from "./shared";
import { useState, useRef, useEffect } from "react";
import {
  Play,
  Monitor,
  Smartphone,
  CheckCircle2,
  ArrowLeft,
  PlugZap,
  Copy,
  Sparkles,
  Download,
} from "lucide-react";
import { CopyReport } from "./home";
import { repo } from "./workspace";
import { parse, example, appOrigin } from "./localPlan";
import "./local.css";

type Link = {
  recording?: boolean;
  session: string;
  allowed: string;
  writes: boolean;
  login: boolean;
};
type Event = {
  title?: string;
  image?: string;
  controls?: string[];
  found?: boolean;
  spec?: string;
  error?: string;
};
const api = "http://127.0.0.1:47731/";
let paired: Link | undefined;
async function request(
  path: string,
  token: string,
  body: unknown,
  signal?: AbortSignal,
) {
  const res = await fetch(api + path, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: "Bearer " + token,
    },
    body: JSON.stringify(body),
    signal,
    credentials: "omit",
    redirect: "error",
  });
  if (!res.ok) throw Error((await res.json()).error);
  return res;
}
function save(text: string, name: string) {
  const link = document.createElement("a");
  link.href = URL.createObjectURL(new Blob([text], { type: "text/plain" }));
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 3000);
}
export function Local({
  back,
  sample,
  demo,
}: {
  back: () => void;
  sample: boolean;
  demo: (v: boolean) => void;
}) {
  const [mode, choose] = useState(false),
    [tape, edit] = useState<Tape>(),
    [draft, finish] = useState(false);
  const [link, setLink] = useState(paired),
    [url, address] = useState(paired?.allowed || ""),
    [text, write] = useState(""),
    [code, setCode] = useState(""),
    [mobile, device] = useState(false),
    [writes, allow] = useState(false);
  const [setup, connect] = useState(false),
    [review, confirm] = useState(false),
    [error, warn] = useState(""),
    [status, note] = useState(""),
    [events, update] = useState<Event[]>([]),
    [ai, setAI] = useState("");
  const [copied, copy] = useState(false),
    [aiOpt, opt] = useState(false);
  const zoom = useRef<HTMLDialogElement>(null);
  const [image, expand] = useState<Event>();
  const controller = useRef<AbortController | null>(null);
  useEffect(() => () => controller.current?.abort(), []);
  const origin = appOrigin(url);
  const local =
    location.origin === "https://dorofei23.github.io"
      ? ""
      : " --ui " + location.origin;
  const command =
    "npx " +
    repo +
    `/releases/download/v${version}/triagekit-runner-${version}.tgz ` +
    origin +
    local;
  const last = events.at(-1),
    images = events.filter((e) => e.image),
    finished = last?.found !== undefined;
  const outcome = finished
    ? last?.found
      ? "Expected text found"
      : "Expected text missing"
    : "Check incomplete";
  const expected = finished ? parse(text).expected : "";
  const report = [
    outcome,
    url,
    mobile ? "Mobile" : "Desktop",
    text,
    ...events.map((e) => e.title),
    last?.error,
    ai,
  ]
    .filter(Boolean)
    .join("\n");
  function reset() {
    update([]);
    expand(undefined);
    warn("");
    confirm(false);
    setAI("");
    allow(false);
    opt(false);
    note("");
    window.scrollTo(0, 0);
  }
  async function task(label: string, fn: (s: AbortSignal) => Promise<void>) {
    const ctrl = new AbortController();
    controller.current = ctrl;
    warn("");
    note(label);
    try {
      await fn(ctrl.signal);
    } catch (e) {
      const reason = ctrl.signal.aborted
        ? "Stopped by user."
        : e instanceof TypeError
          ? "Cannot reach Local Runner. Check the terminal and allow local network access in your browser."
          : (e as Error).message;
      warn(reason);
    } finally {
      note("");
      controller.current = null;
    }
  }
  async function pair() {
    await task("Connecting", async (signal) => {
      const result: Link = await (
        await request("pair", code.trim(), {}, signal)
      ).json();
      paired = result;
      setLink(result);
      setCode("");
      connect(false);
      if (result.allowed !== origin) address(result.allowed);
    });
  }
  function record() {
    if (link?.login && !writes)
      return warn("Manual login requires write access.");
    if (!link?.recording)
      return warn("Restart with the latest Local Runner and pair again.");
    edit(undefined);
    finish(false);
    opt(false);
    void task("Opening a recording window", async (signal) => {
      const response = await request(
        "record",
        link.session,
        { url, mobile, writes },
        signal,
      );
      const reader = response
        .body!.pipeThrough(new TextDecoderStream())
        .getReader();
      let rest = "",
        failure = "";
      let recorded: Tape | undefined;
      while (true) {
        const packet = await reader.read();
        if (packet.done) break;
        const lines = (rest + packet.value).split("\n");
        rest = lines.pop()!;
        for (const line of lines) {
          const evt = JSON.parse(line);
          if (evt.error) {
            failure = evt.error;
            note("Closing Chrome");
          }
          if (evt.title) note(evt.title);
          if (evt.recording) {
            edit(evt.recording);
            note("Recording in Chrome · choose Pick result, then Finish");
          }
          if (evt.draft) recorded = evt.draft;
        }
      }
      if (failure) throw Error(failure);
      if (!recorded) throw Error("Window closed. Start a new recording.");
      allow(false);
      edit(recorded);
      finish(true);
    }).finally(() => allow(false));
  }
  function prepare() {
    warn("");
    if (!origin)
      return warn("Enter an HTTP or HTTPS app URL without credentials.");
    if (!link) {
      connect(true);
      return;
    }
    if (link.allowed !== origin)
      return warn(
        "This session is limited to " +
          link.allowed +
          ". Restart the runner to switch apps.",
      );
    try {
      if (mode) {
        if (!draft || !tape) return record();
        if (link.login && !writes)
          return warn("Manual login requires write access.");
        const script = compile(tape);
        parse(script);
        write(script);
        choose(false);
        edit(undefined);
        finish(false);
        run(script);
      } else parse(text);
      confirm(true);
    } catch (e) {
      warn((e as Error).message);
    }
  }
  function draftAI() {
    void task("Preparing AI draft", async (signal) => {
      const { agent } = await import("./qwen");
      const data = await agent(
        "test planner",
        'Extract literal UI labels from the report. button = exact button label without the action verb. expected = shortest exact visible result text. Return empty strings for unused fields. Example report: Tap Save, reload and verify Saved is displayed. Output: {"button":"Save","expected":"Saved"}.',
        { button: [], expected: [] },
        { report: text.slice(0, 800) },
        note,
        signal,
      );
      signal.throwIfAborted();
      const literal = (s: string) => s?.trim().replace(/^["“]|["”]$/g, "");
      const button = literal(data.button),
        expected = literal(data.expected)?.replace(
          /\s+(?:is|should be|must be|remains?)\s+(?:still )?(?:visible|shown|displayed)[.!]?$/i,
          "",
        );
      const draft = [
        button && button !== "none" ? 'Click "' + button + '"' : "",
        /refresh|reload|перезагруз|обнови/i.test(text) ? "Reload" : "",
        'Expect "' + expected + '"',
      ]
        .filter(Boolean)
        .join(", ");
      if (
        !expected ||
        !text.toLowerCase().includes(expected.toLowerCase()) ||
        (button && !text.toLowerCase().includes(button.toLowerCase()))
      )
        throw Error(
          "Could not confirm the labels. Include the exact button and expected text or use the example format.",
        );
      parse(draft);
      opt(true);
      write(draft);
      confirm(false);
    });
  }
  function run(script = text) {
    const plan = { url, ...parse(script), mobile, writes };
    update([]);
    setAI("");
    void task("Opening Chrome", async (signal) => {
      const response = await request("run", link!.session, plan, signal);
      const reader = response
        .body!.pipeThrough(new TextDecoderStream())
        .getReader();
      let buffer = "",
        done = false,
        observed: boolean | undefined;
      while (true) {
        const packet = await reader.read();
        if (packet.done) break;
        buffer += packet.value;
        const lines = buffer.split("\n");
        buffer = lines.pop()!;
        for (const line of lines) {
          const event: Event = JSON.parse(line);
          if (event.title) note(event.title);
          update((prev) => [...prev, event]);
          if (event.found !== undefined) observed = event.found;
          if (event.error || event.found !== undefined) done = true;
        }
      }
      if (!done) throw Error("The connection closed before a verdict.");
      if (aiOpt && observed !== undefined) {
        const { agent } = await import("./qwen");
        const result = await agent(
          "QA reviewer",
          "Suggest one manual follow-up for this observed result. Do not change the result or claim execution.",
          { suggestion: [] },
          { scenario: text, expected: plan.expected, visible: observed },
          note,
          signal,
        );
        if (!signal.aborted) setAI(result.suggestion);
      }
    });
  }
  if (sample) return <RecorderDemo save={save} exit={() => demo(false)} />;
  return (
    <section className="local24">
      <dialog className="still24" ref={zoom} aria-label="Screenshot">
        <div className="between">
          <b>{image?.title}</b>
          <button onClick={() => zoom.current?.close()}>Close</button>
        </div>
        {image && (
          <img
            alt={image.title}
            src={"data:image/jpeg;base64," + image.image}
          />
        )}
      </dialog>
      <div className="between">
        <button disabled={!!status} onClick={back}>
          <ArrowLeft /> Home
        </button>
        <span className="kicker23">
          <PlugZap />
          {link ? "Connected" : "Local Runner"}
        </span>
      </div>
      <h1>
        {events.length
          ? status && !finished
            ? "Testing your app"
            : outcome
          : "Test your app"}
      </h1>
      {!events.length ? (
        <>
          <p>
            Run a check in a fresh Chrome session on your computer. Use an app
            you own or have permission to test.{" "}
            {!status && !review && !setup && (
              <button className="sample25" onClick={() => demo(true)}>
                Try recording without installation →
              </button>
            )}
          </p>
          <article>
            <label>
              Application URL
              <input
                type="url"
                placeholder="https://staging.example.com"
                value={url}
                disabled={review || draft || !!status}
                onChange={(e) => {
                  address(e.target.value);
                  edit(undefined);
                  finish(false);
                  connect(false);
                  copy(false);
                }}
              />
            </label>
            {setup && !link ? (
              <div className="pair24">
                <div className="between">
                  <h3>Connect this browser</h3>
                  <button
                    disabled={!!status}
                    onClick={() => {
                      connect(false);
                      setCode("");
                      warn("");
                    }}
                  >
                    Back to test
                  </button>
                </div>
                <div className="pairStep26">
                  <b>1</b>
                  <strong>Check your computer</strong>
                </div>
                <p>
                  Use Chrome and Node.js 22.16 or newer on this computer. The
                  runner can only test <b>{origin}</b>.
                </p>
                <div className="pairStep26">
                  <b>2</b>
                  <strong>Run this command in Terminal</strong>
                </div>
                <p>Paste the command, press Enter and leave the window open.</p>
                <code>{command}</code>
                <button
                  onClick={async () => {
                    try {
                      await navigator.clipboard.writeText(command);
                      copy(true);
                    } catch {
                      warn("Select and copy the command above.");
                    }
                  }}
                >
                  <Copy />
                  {copied ? "Copied" : "Copy command"}
                </button>
                <div className="pairStep26">
                  <b>3</b>
                  <strong>Connect with the one-time code</strong>
                </div>
                <p>
                  Paste the code printed in Terminal. It expires in ten minutes.
                </p>
                <label>
                  Pairing code
                  <input
                    type="password"
                    autoComplete="off"
                    placeholder="Paste the code from your terminal"
                    value={code}
                    onChange={(e) => setCode(e.target.value)}
                  />
                </label>
                <button
                  className="primary"
                  disabled={!code || !!status}
                  onClick={pair}
                >
                  Connect runner
                </button>
                <details>
                  <summary>Having trouble connecting?</summary>
                  <p>
                    Allow local network access for this site in Chrome. If your
                    code was used or expired, stop the runner with Ctrl+C,
                    repeat step 2 and use the new code.
                  </p>
                </details>
              </div>
            ) : (
              <>
                {!review && !status && !draft && (
                  <div className="recordChoice">
                    <button
                      aria-pressed={!mode}
                      onClick={() => {
                        choose(false);
                        allow(false);
                        warn("");
                      }}
                    >
                      Write steps
                    </button>
                    <button
                      aria-pressed={mode}
                      onClick={() => {
                        choose(true);
                        warn("");
                      }}
                    >
                      <Circle fill="currentColor" />
                      Record actions
                    </button>
                  </div>
                )}
                {mode ? (
                  <>
                    {draft && tape ? (
                      <>
                        <h3>Review your recording</h3>
                        <p>
                          Remove extra steps and supply synthetic test values.
                          Check the final text before replay.
                        </p>
                        <Steps
                          tape={tape}
                          edit={(v) => {
                            edit(v);
                            warn("");
                          }}
                        />
                        {link?.writes && (
                          <label>
                            <input
                              type="checkbox"
                              checked={writes}
                              onChange={(e) => allow(e.target.checked)}
                            />{" "}
                            Allow write requests during replay
                          </label>
                        )}
                        <button
                          onClick={() => {
                            allow(false);
                            finish(false);
                            edit(undefined);
                            warn("");
                          }}
                        >
                          Discard recording
                        </button>
                      </>
                    ) : (
                      <>
                        <p>
                          Use the new Chrome window. Click controls, change
                          plain text fields or refresh. Pick a short result on
                          the page and finish. Up to six steps.
                        </p>
                        <small>
                          Actions affect your test app. Field values stay out of
                          the recording. Use synthetic data only.
                        </small>
                        {link?.writes && !status && (
                          <label>
                            <input
                              type="checkbox"
                              checked={writes}
                              onChange={(e) => allow(e.target.checked)}
                            />{" "}
                            Allow write requests during recording
                          </label>
                        )}
                        {status && tape && <Steps tape={tape} />}
                      </>
                    )}
                  </>
                ) : (
                  <label>
                    What should we test?
                    <textarea
                      disabled={review || draft || !!status}
                      value={text}
                      placeholder={example}
                      maxLength={900}
                      onChange={(e) => write(e.target.value)}
                    />
                  </label>
                )}
                {!review && !draft && !status && (
                  <>
                    {!mode && (
                      <button
                        className="example24"
                        disabled={!!status}
                        onClick={() => write(example)}
                      >
                        Use cart example
                      </button>
                    )}
                    <div className="actions">
                      {["Desktop", "Mobile"].map((name, i) => (
                        <button
                          key={name}
                          disabled={!!status}
                          aria-pressed={mobile === !!i}
                          onClick={() => device(!!i)}
                        >
                          {i ? <Smartphone /> : <Monitor />}
                          {name}
                        </button>
                      ))}
                    </div>
                    {pages && !mode && (
                      <details>
                        <summary>Use plain language with on-device AI</summary>
                        <p>
                          Describe one button, an optional refresh and the
                          expected text. Qwen downloads about 500 MB on first
                          use to draft editable steps and suggest a follow-up
                          after the run. Review every label before running.
                        </p>
                        <button
                          disabled={!text || !!status}
                          onClick={() => {
                            draftAI();
                          }}
                        >
                          <Sparkles />
                          Draft with AI
                        </button>
                      </details>
                    )}
                  </>
                )}
                {review && (
                  <div className="pair24">
                    <b>
                      Review before running · {mobile ? "Mobile" : "Desktop"}
                    </b>
                    <p>
                      {parse(text).steps.length} actions, then look for exact
                      visible text “{parse(text).expected}”. Actions can change
                      app data. Use a test account.
                    </p>
                    {link?.writes ? (
                      <label>
                        <input
                          type="checkbox"
                          checked={writes}
                          onChange={(e) => allow(e.target.checked)}
                        />{" "}
                        Allow requests that can change data for this run
                      </label>
                    ) : (
                      <small>
                        GET and HEAD only · Other requests stop verification.
                      </small>
                    )}
                  </div>
                )}
                <div className="actions">
                  {review && (
                    <button disabled={!!status} onClick={() => confirm(false)}>
                      Edit steps
                    </button>
                  )}
                  <button
                    className="primary"
                    disabled={!!status}
                    hidden={mode && !!status}
                    onClick={review ? () => run() : prepare}
                  >
                    <Play />
                    {review
                      ? "Run test"
                      : link
                        ? mode && !draft
                          ? "Start recording"
                          : draft
                            ? "Replay test"
                            : "Review test"
                        : "Set up Local Runner"}
                  </button>
                </div>
              </>
            )}
          </article>
          <p className="hint24">
            Use test data only. Screenshots can include private information.{" "}
            <a href="?demo=docs#app" target="_blank" rel="noreferrer">
              Setup & supported steps ↗
            </a>
          </p>
          {link && (
            <button
              disabled={!!status}
              onClick={() => {
                setLink(undefined);
                edit(undefined);
                finish(false);
                paired = undefined;
                confirm(false);
                allow(false);
              }}
            >
              Forget connection
            </button>
          )}
        </>
      ) : (
        <>
          {!status && (
            <Outcome
              state={last?.found ? "ok" : "attention"}
              title={finished ? "Final screen" : "No verdict"}
              next={
                !finished
                  ? "Review your steps and reconnect if necessary."
                  : last?.found
                    ? "Export the test to repeat it in Playwright."
                    : "Check the screenshot and wording before filing a bug."
              }
            >
              {finished ? (
                <>
                  “{expected}”{" "}
                  {last?.found
                    ? "was visible."
                    : "was missing after 4.5 seconds."}
                </>
              ) : (
                <span role="alert">
                  {last?.error || error || "The test stopped before the check."}
                </span>
              )}
            </Outcome>
          )}
          <article>
            <div
              className={finished && images.length > 1 ? "pairImages24" : ""}
            >
              {(finished && images.length > 1
                ? [images[0], images.at(-1)!]
                : images.slice(-1)
              ).map((e, i) => (
                <div key={i}>
                  <b>{finished ? (i ? "After" : "Before") : "Live preview"}</b>
                  <button
                    className="zoom24"
                    aria-label={"Enlarge " + e.title}
                    onClick={() => {
                      expand(e);
                      zoom.current?.showModal();
                    }}
                  >
                    <img
                      src={"data:image/jpeg;base64," + e.image}
                      alt={e.title}
                    />
                  </button>
                </div>
              ))}
            </div>
            {events
              .filter((e) => e.title)
              .map((e, i) => (
                <div className="step24" key={i}>
                  <CheckCircle2 />
                  {e.title}
                </div>
              ))}
            {!!images.at(-1)?.controls?.length && (
              <details>
                <summary>Available controls on the last screen</summary>
                {images.at(-1)!.controls!.map((name, i) => (
                  <div key={i}>{name}</div>
                ))}
              </details>
            )}

            {ai && <p>AI follow-up · {ai}</p>}
            {!status && (
              <div className="actions">
                <button onClick={reset}>Edit steps</button>
                <button
                  className="primary"
                  onClick={() => {
                    if (writes) {
                      reset();
                      confirm(true);
                    } else run();
                  }}
                >
                  {writes ? "Review again" : "Run again"}
                </button>
                <CopyReport text={report} />
                {last?.spec && (
                  <button onClick={() => save(last.spec!, "app.spec.js")}>
                    <Download />
                    Export test
                  </button>
                )}
                <button
                  onClick={() =>
                    save(JSON.stringify({ report, events }), "evidence.json")
                  }
                >
                  Evidence JSON
                </button>
              </div>
            )}
          </article>
        </>
      )}
      {status && (
        <div className="between">
          <p role="status">{status}</p>
          <button onClick={() => controller.current?.abort()}>Stop</button>
        </div>
      )}
      {error && (!events.length || finished) && <p role="alert">{error}</p>}
    </section>
  );
}
