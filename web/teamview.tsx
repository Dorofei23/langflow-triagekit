import example from "./judge-example.json" with { type: "json" };
import { evaluate, summary, type Mark, type Evaluation } from "./judge";
import { Scorecard } from "./scorecard";
import { observe, type Usage } from "./metrics";
import { useEffect, useRef, useState } from "react";
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Download,
  FileSearch,
  GitFork,
  Play,
  ShieldCheck,
  Square,
  TestTube2,
  Users,
  Check,
  LoaderCircle,
} from "lucide-react";
import { download, pages } from "./shared";
import type { Result } from "./shared";
import type { Chunk } from "./rag";
import {
  runTeam,
  validate,
  type Turn,
  type Role,
  type TeamResult,
} from "./team";
import roles from "./roles.json" with { type: "json" };
import "./team.css";

const actors = [
  ["Supervisor", GitFork, "Route & finalize"],
  ["Investigator", FileSearch, "Find evidence"],
  ["QA Engineer", TestTube2, "Write the plan"],
  ["Critic", ShieldCheck, "Review & return"],
] as const;
function Network({
  turns,
  selected,
  select,
  busy,
}: {
  turns: Turn[];
  selected: number;
  select: (i: number) => void;
  busy: boolean;
}) {
  const current = turns[selected];
  function node(i: number) {
    const [role, Icon, desc] = actors[i];
    const last = turns
      .slice(0, selected + 1)
      .map((x) => x.role)
      .lastIndexOf(role);
    const active = role === current?.role;
    const live = active && busy && current.ms == null;
    return (
      <button
        className={
          "actor a" + i + (active ? " focused" : "") + (live ? " pulsing" : "")
        }
        aria-label={"Inspect " + role}
        disabled={busy || !turns.some((t) => t.role === role)}
        onClick={() => select(turns.map((t) => t.role).lastIndexOf(role))}
      >
        <i>
          <Icon />
        </i>
        <span>
          <b>{role}</b>
          <small>
            {live ? "Working…" : last >= 0 ? turns[last].note : desc}
          </small>
        </span>
        {last >= 0 &&
          (live ? (
            <LoaderCircle className="spin" />
          ) : turns[last].ms !== undefined ? (
            <Check />
          ) : null)}
      </button>
    );
  }
  const edge = (from: Role, to: Role, Arrow: typeof ArrowDown) => (
    <span
      className={
        "edge" +
        (turns
          .slice(0, selected + 1)
          .some((t) => t.role === from && t.to === to)
          ? " used"
          : "") +
        (current?.role === from && current.to === to ? " sending" : "")
      }
    >
      <Arrow />
    </span>
  );
  return (
    <div className="actorMap">
      {node(0)}
      {edge("Supervisor", "Investigator", ArrowRight)}
      {node(1)}
      {edge("Critic", "Supervisor", ArrowUp)}
      <small>
        {" "}
        {turns.slice(0, selected + 1).some((t) => t.round === 2)
          ? "Round 2"
          : "Round 1"}
      </small>
      {edge("Investigator", "QA Engineer", ArrowDown)}
      {node(3)}
      <div>
        {edge("QA Engineer", "Critic", ArrowLeft)}
        {edge("Critic", "QA Engineer", ArrowRight)}
      </div>
      {node(2)}
    </div>
  );
}
async function post<T>(
  path: string,
  body: object,
  signal: AbortSignal,
): Promise<T> {
  const response = await fetch("/api/" + path, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
    signal,
  });
  if (!response.ok)
    throw Error(
      "Local " +
        path +
        " request failed (" +
        response.status +
        "). Check the service and configuration.",
    );
  return response.json();
}
function markdown(r: TeamResult) {
  return [
    "# " + r.verdict,
    r.report,
    "Engine · " + r.engine,
    r.plan
      ? "## Reproduce\n" + r.plan.steps + "\n\n## Expected\n" + r.plan.check
      : "",
    r.feedback,
    ...r.sources.map((x) => x.name + " · " + x.loc + "\n> " + x.text),
    "## Agent handoffs",
    ...r.events.map(
      (e) =>
        e.role +
        " → " +
        (e.to || "Human") +
        " · " +
        e.ms?.toFixed(1) +
        " ms\n" +
        Object.values(e.output || {}).join("\n"),
    ),
    "Draft only. No device test ran.",
  ]
    .filter(Boolean)
    .join("\n\n");
}
export function TeamView({
  sendReview,
  judgeDemo,
  report,
  chunks,
  available,
  lock,
}: {
  sendReview: (team: TeamResult, mark?: Mark) => void;
  judgeDemo: boolean;
  report: string;
  chunks: Chunk[];
  available: boolean;
  lock: (v: boolean) => void;
}) {
  const [judge, setJudge] = useState(judgeDemo && pages);
  const [preview, showPreview] = useState(
    judgeDemo && pages && report === example.report,
  );
  const [evaluation, setEvaluation] = useState<Evaluation>();
  const [text, edit] = useState(report),
    [ai, useAI] = useState(false),
    [step, setStep] = useState(false),
    [include, setInclude] = useState(true);
  const [events, update] = useState<Turn[]>([]),
    [index, select] = useState(-1),
    [result, finish] = useState<TeamResult>();
  const [busy, work] = useState(false),
    [waiting, pause] = useState(false),
    [message, notify] = useState(""),
    [error, fail] = useState("");
  const controller = useRef<AbortController | null>(null),
    resume = useRef<() => void>(() => {});
  useEffect(() => () => controller.current?.abort(), []);
  const engine = ai ? (pages ? "Qwen" : "OpenAI") : "Rules";
  const selected = events[index];
  const [replay, play] = useState(false);
  useEffect(() => {
    if (!replay) return;
    if (index >= events.length - 1) {
      play(false);
      return;
    }
    const timer = window.setTimeout(() => select(index + 1), 1500);
    return () => window.clearTimeout(timer);
  }, [replay, index, events.length]);
  function inspect(i: number) {
    play(false);
    select(i);
  }

  function reset() {
    play(false);
    update([]);
    select(-1);
    finish(undefined);
    showPreview(false);
    setEvaluation(undefined);
    fail("");
  }
  async function start() {
    if (controller.current || !text.trim()) return;
    reset();
    work(true);
    lock(true);
    const control = new AbortController(),
      signal = control.signal;
    controller.current = control;
    const docs = include ? chunks : [];
    const measurement = observe(
      "Agents",
      engine,
      step ? "Step mode" : "Automatic",
    );
    try {
      const outcome = await runTeam({
        report: text.trim(),
        engine,
        signal,
        update: (turns) => {
          measurement.turns(turns);
          update(turns);
          select(turns.length - 1);
          notify("");
        },
        gate: async () => {
          if (!step) {
            // Yield to paint a real handoff even when the next turn is synchronous.
            await new Promise<void>((resolve) =>
              window.requestAnimationFrame(() => resolve()),
            );
            return;
          }
          pause(true);
          await new Promise<void>((resolve) => {
            const next = () => {
              signal.removeEventListener("abort", next);
              resolve();
            };
            resume.current = next;
            signal.addEventListener("abort", next, { once: true });
            if (signal.aborted) next();
          });
          pause(false);
        },
        lookup: async () => {
          notify(
            pages ? "Searching the local catalog" : "Running Langflow Studio",
          );
          return pages
            ? (await import("./browser")).analyzeBrowser(
                text.trim(),
                false,
                false,
                notify,
                signal,
                undefined,
                docs,
              )
            : post<Result>(
                "triage",
                { report: text.trim(), ai: false, chunks: docs },
                signal,
              );
        },
        think: ai
          ? async (role, data) => {
              const { instruction, fields } = roles[role];
              notify(role + " · generating");
              const value = pages
                ? await (
                    await import("./qwen")
                  ).agent(
                    role,
                    instruction,
                    fields,
                    data,
                    notify,
                    signal,
                    measurement.meter,
                  )
                : await post<{ _usage?: Usage }>(
                    "agent",
                    { role, payload: JSON.stringify(data) },
                    signal,
                  );
              if (!pages && value._usage) measurement.meter(value._usage);
              return validate(fields, value);
            }
          : undefined,
      });
      signal.throwIfAborted();
      finish(outcome);
      if (judge) {
        const grading = await evaluate(
          outcome,
          pages ? "Qwen 2.5 · 0.5B" : "GPT-4.1 mini",
          signal,
          async (data, version) => {
            const progress = (msg: string) => notify(version + " · " + msg);
            progress("Judge is grading");
            if (pages)
              return (await import("./qwen")).agent(
                "Judge",
                roles.Judge.instruction,
                roles.Judge.fields,
                data,
                progress,
                signal,
                measurement.meter,
              );
            const value = await post<{ _usage?: Usage }>(
              "agent",
              { role: "Judge", payload: JSON.stringify(data) },
              signal,
            );
            if (value._usage) measurement.meter(value._usage);
            return value;
          },
          measurement.timing,
        );
        setEvaluation(grading);
        measurement.record(grading);
      }
      measurement.end("Complete", outcome.verdict, outcome.sources.length);
    } catch (err) {
      measurement.end(signal.aborted ? "Stopped" : "Failed", "—");
      fail(
        signal.aborted
          ? "Run stopped. Partial events are shown below."
          : String(err),
      );
    } finally {
      controller.current = null;
      pause(false);
      work(false);
      lock(false);
      notify("");
    }
  }
  return (
    <div className="teamLayout">
      <div>
        <section className="card teamInput">
          <h3>
            <Users />
            Case brief
          </h3>
          <textarea
            aria-label="Agent report"
            disabled={busy}
            value={text}
            maxLength={2000}
            onChange={(e) => {
              reset();
              edit(e.target.value);
            }}
          />
          {text.length > 700 && ai && (
            <small>
              Model inputs use the first 700 characters. Retrieval uses the full
              report.
            </small>
          )}
          {text.length > 2000 && (
            <p role="alert">Shorten the report to 2,000 characters.</p>
          )}
          <div className="label">Decision engine</div>
          <div className="modes">
            {["Rules", pages ? "Qwen AI" : "OpenAI"].map((x, i) => (
              <button
                key={x}
                disabled={busy || (!!i && !available)}
                aria-pressed={ai === !!i}
                onClick={() => {
                  reset();
                  useAI(!!i);
                }}
              >
                {ai === !!i && <Check />}
                {x}
              </button>
            ))}
          </div>
          <p className="note">
            {ai
              ? pages
                ? "Four roles share an on-device model. First use downloads about 500 MB. Desktop recommended."
                : "Up to six paid calls. Sends the report and selected context to OpenAI."
              : "Rules and playbooks draft the answer without model calls."}
            {!available && " Set OPENAI_API_KEY on the server for AI roles."}
          </p>
          <label className="switch">
            <input
              type="checkbox"
              checked={judge}
              disabled={busy || !available}
              onChange={() => {
                reset();
                setJudge(!judge);
              }}
            />
            Auto-score with LLM judge
          </label>
          {judge && (
            <p className="note">
              {pages
                ? "On-device Qwen · about 500 MB on first use."
                : "Up to two additional paid OpenAI calls. Shares the report, reference, top excerpt and answers."}{" "}
              Grades the final answer and any earlier draft.
            </p>
          )}
          {chunks.length > 0 && (
            <label className="switch">
              <input
                type="checkbox"
                checked={include}
                disabled={busy}
                onChange={() => {
                  reset();
                  setInclude(!include);
                }}
              />
              Use {chunks.length} available passages
            </label>
          )}
          <label className="switch">
            <input
              type="checkbox"
              checked={step}
              disabled={busy}
              onChange={() => setStep(!step)}
            />
            Pause at each handoff
          </label>
          <div className="actions">
            {!busy ? (
              <button
                className="primary"
                disabled={
                  !text.trim() ||
                  text.length > 2000 ||
                  (include && chunks.length > 120)
                }
                onClick={start}
              >
                <Play />
                Run team
              </button>
            ) : (
              <>
                <button
                  className="primary"
                  disabled={!waiting}
                  onClick={() => resume.current()}
                >
                  {waiting ? (
                    <>
                      <ArrowRight />
                      Next handoff
                    </>
                  ) : (
                    <>
                      <LoaderCircle className="spin" />
                      Running
                    </>
                  )}
                </button>
                <button onClick={() => controller.current?.abort()}>
                  <Square />
                  Stop
                </button>
              </>
            )}
          </div>
          {busy && result && <p role="status">{message}</p>}
          {include && chunks.length > 120 && (
            <p role="alert">Limit the selection to 120 passages.</p>
          )}
          {error && <p role="alert">{error}</p>}
          <small>One revision maximum · Human review required</small>
        </section>
        {result && (
          <section className="card teamResult">
            <div className="label">
              {result.engine} · {events.length} turns
            </div>
            <h2>{result.verdict}</h2>
            {result.plan && (
              <>
                <b>Reproduce</b>
                <p>{result.plan.steps}</p>
                <b>Expected</b>
                <p>{result.plan.check}</p>
              </>
            )}
            <b>{result.verdict === "Clarify" ? "Question" : "Review note"}</b>
            <p>{result.feedback}</p>
            {result.sources.map((s, i) => (
              <details key={i}>
                <summary>
                  {s.name} · {s.loc}
                </summary>
                <p>{s.text}</p>
              </details>
            ))}
            <div className="tags">
              {result.plan && (
                <button
                  className="primary"
                  disabled={busy}
                  onClick={() =>
                    sendReview(
                      result,
                      evaluation?.results[0]
                        ? summary(evaluation.results[0])
                        : undefined,
                    )
                  }
                >
                  Review plan
                </button>
              )}
              <button onClick={() => download("team.md", markdown(result))}>
                <Download />
                Plan .md
              </button>
              <button
                onClick={() =>
                  download(
                    "trace.json",
                    JSON.stringify({ ...result, evaluation }, null, 2),
                  )
                }
              >
                <Download />
                Trace .json
              </button>
            </div>
          </section>
        )}
      </div>
      <div>
        {preview ? (
          <Scorecard evaluation={example as Evaluation} recorded />
        ) : evaluation ? (
          <Scorecard evaluation={evaluation} />
        ) : (
          judge && (
            <section className="card judgeIntro">
              <h3>
                <ShieldCheck />
                LLM judge
              </h3>
              <p aria-live="polite">
                {busy
                  ? result
                    ? message
                    : "Waiting for the team answer…"
                  : "Select Run team to grade the answer. The judge sees the case and answer without the Critic’s decision."}
              </p>
              <div className="tags">
                {["Relevance", "Grounding", "Testability"].map((x) => (
                  <span className="tag" key={x}>
                    {x} · 0–2
                  </span>
                ))}
              </div>
            </section>
          )
        )}
        <section className="card teamBoard">
          <div className="between">
            <h3>
              <GitFork />
              Agent network
            </h3>
            <span className="tag" role="status">
              {replay
                ? "Replay"
                : waiting
                  ? "Paused"
                  : busy
                    ? "Live"
                    : result
                      ? result.verdict
                      : error
                        ? "Interrupted"
                        : "Standby"}
            </span>
          </div>
          <Network
            turns={events}
            selected={index}
            select={inspect}
            busy={busy}
          />
          <div className="between teamStats">
            <small>
              {events.filter((t) => t.ms != null).length} completed turns
            </small>
            <small>
              {events.reduce((total, t) => total + (t.ms || 0), 0).toFixed(1)}{" "}
              ms active
            </small>
          </div>
          {result && events.length > 1 && (
            <div className="playbar">
              <button
                onClick={() => {
                  if (!replay) select(0);
                  play(!replay);
                }}
              >
                {replay ? "Stop replay" : "Replay"}
              </button>
              <input
                aria-label="Inspect turn"
                type="range"
                min={0}
                max={events.length - 1}
                value={index}
                onChange={(e) => inspect(+e.target.value)}
              />
              <small>
                Turn {index + 1} / {events.length}
              </small>
            </div>
          )}
          <div className="turnInfo" aria-live="polite">
            {selected ? (
              <>
                <b>
                  {selected.role} {selected.to ? "→ " + selected.to : ""} ·{" "}
                  {selected.note}
                </b>
                {selected.output ? (
                  Object.entries(selected.output).map(([k, v]) => (
                    <p key={k}>
                      <strong>{k}</strong> {v}
                    </p>
                  ))
                ) : (
                  <p>{error ? "Interrupted" : message || "Working…"}</p>
                )}
              </>
            ) : (
              <>
                <b>Follow a case through four roles</b>
                <p>
                  Run the team to see the handoffs. Select a turn below to
                  inspect its output.
                </p>
              </>
            )}
          </div>
        </section>
        <section className="card timeline">
          <div className="between">
            <h3>Handoff log</h3>
            <small>{events.length ? engine : "No events yet"}</small>
          </div>
          {events.map((t, i) => (
            <button
              key={i}
              disabled={busy}
              aria-pressed={index === i}
              onClick={() => inspect(i)}
            >
              <code>{String(i + 1).padStart(2, "0")}</code>
              <span>
                {t.role} {t.to ? "→ " + t.to : t.ms != null ? "→ Human" : ""}
                <small>{t.note}</small>
              </span>
              <small>
                {t.ms != null
                  ? t.ms.toFixed(1) + " ms"
                  : busy
                    ? "Live"
                    : "Stopped"}
              </small>
            </button>
          ))}
          {!events.length && (
            <p>
              Actual messages and execution times appear here. Pauses are
              excluded.
            </p>
          )}
        </section>
      </div>
    </div>
  );
}
