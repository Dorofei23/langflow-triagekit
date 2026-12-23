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
export function Local({ back }: { back: () => void }) {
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
    "/releases/download/v2.4.0/triagekit-runner-2.4.0.tgz " +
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
      parse(text);
      confirm(true);
    } catch (e) {
      warn((e as Error).message);
    }
  }
  function draft() {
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
  function run() {
    const plan = { url, ...parse(text), mobile, writes };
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
            you own or have permission to test.
          </p>
          <article>
            <label>
              Application URL
              <input
                type="url"
                placeholder="https://staging.example.com"
                value={url}
                disabled={review || !!status}
                onChange={(e) => {
                  address(e.target.value);
                  connect(false);
                  copy(false);
                }}
              />
            </label>
            {setup && !link ? (
              <div className="pair24">
                <h3>Connect once for this session</h3>
                <p>
                  Install Node.js 22.16+ and Chrome. Run this command in your
                  terminal. Only {origin} is in scope.
                </p>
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
              </div>
            ) : (
              <>
                <label>
                  What should we test?
                  <textarea
                    disabled={review || !!status}
                    value={text}
                    placeholder={example}
                    maxLength={900}
                    onChange={(e) => write(e.target.value)}
                  />
                </label>
                {!review && (
                  <>
                    <button
                      className="example24"
                      disabled={!!status}
                      onClick={() => write(example)}
                    >
                      Use cart example
                    </button>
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
                    {pages && (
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
                            draft();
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
                    onClick={review ? run : prepare}
                  >
                    <Play />
                    {review
                      ? "Run test"
                      : link
                        ? "Review test"
                        : "Set up Local Runner"}
                  </button>
                </div>
              </>
            )}
          </article>
          <p className="hint24">
            Use test data only. Screenshots can include private information.{" "}
            <a
              href={repo + "/blob/main/docs/local-runner.md"}
              target="_blank"
              rel="noreferrer"
            >
              Setup & supported steps ↗
            </a>
          </p>
          {link && (
            <button
              disabled={!!status}
              onClick={() => {
                setLink(undefined);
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
          {finished && (
            <p>
              Looked for <b>“{expected}”</b> on the final screen.{" "}
              {last?.found
                ? "The text was visible."
                : "No exact visible match within 4.5 seconds. Check the screenshot and wording."}
            </p>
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
            {last?.error && <p role="alert">{last.error}</p>}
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
      {error && <p role="alert">{error}</p>}
    </section>
  );
}
