import { useState, useRef, useEffect } from "react";
import { ArrowRight, Undo2, ShieldCheck, ChevronDown } from "lucide-react";
import { pages, api, type Run } from "./shared";
import {
  blocked,
  questions,
  confidence,
  canSuggestSearch,
  describe,
  localEdit,
  restore,
  revise,
  withPlan,
  type Followup,
} from "./adaptive";
import { evidenceText } from "./investigate";
import { validate, type Plan } from "./team";
import { observe, type Usage } from "./metrics";
import roles from "./roles.json";
import "./guidance.css";

export function Signal({ run }: { run: Run }) {
  const { label, reason } = confidence(run);
  return (
    <details className="signal">
      <summary>
        <span data-label={label}>
          <ShieldCheck />
          {label}
        </span>
        <ChevronDown />
      </summary>
      <p>
        {run.path} {reason}
      </p>
    </details>
  );
}
export function Guidance({
  run,
  available,
  retry,
  complete,
  allowSemantic,
  compare,
  hasShot,
  context,
}: {
  run: Run;
  available: boolean;
  retry: (mode: number) => void;
  complete: (report: string, f: Followup) => void;
  allowSemantic: boolean;
  compare: boolean;
  hasShot: boolean;
  context: boolean;
}) {
  const { ru, payment, fields } = questions(run.report);
  const [answers, set] = useState(fields);
  const [custom, show] = useState<Partial<Record<keyof Followup, boolean>>>({});
  if (blocked(run.result)) return null;
  const labels = ru
    ? {
        action: "Какое действие вызвало проблему?",
        actual: "Что произошло?",
        expected: "Какой результат ожидался?",
        platform: "На какой платформе?",
      }
    : {
        action: "Which action triggered the issue?",
        actual: "What happened?",
        expected: "What should happen?",
        platform: "Which platform is affected?",
      };
  const missing = (
    ["action", "platform", "actual", "expected"] as const
  ).filter((k) => !fields[k] && (k !== "platform" || !!fields.action));
  const choices: Partial<Record<keyof Followup, string[]>> = {
    platform: [
      "iOS",
      "Android",
      ru ? "Обе" : "Both",
      ru ? "Не знаю" : "Not sure",
    ],
    actual: payment
      ? ru
        ? ["Приложение вылетает", "Бесконечная загрузка", "Ошибка оплаты"]
        : ["App crashes", "Loading never ends", "Payment error"]
      : [],
    expected: payment
      ? ru
        ? ["Появляется подтверждение оплаты"]
        : ["Payment confirmation appears"]
      : [],
  };
  const enriched = describe(run.report, answers);
  const valid =
    answers.action.trim().length > 2 &&
    answers.actual.trim().length > 2 &&
    answers.expected.trim().length > 2 &&
    answers.expected.trim().toLowerCase() !==
      answers.actual.trim().toLowerCase();
  const search =
    pages && allowSemantic && canSuggestSearch(run.report, run.result);
  return (
    <section className="guide">
      {fields.action && <p>{fields.action}</p>}
      {fields.expected && <p>{fields.expected}</p>}
      {missing.map((k) => (
        <div key={k} className="answerField">
          <label htmlFor={"answer-" + k}>
            {labels[k]}
            {k === "platform" && (ru ? " · необязательно" : " · optional")}
          </label>
          {!!choices[k]?.length && (
            <div className="tags">
              {choices[k]?.map((x) => (
                <button
                  key={x}
                  aria-pressed={!custom[k] && answers[k] === x}
                  onClick={() => {
                    show({ ...custom, [k]: false });
                    set({ ...answers, [k]: x });
                  }}
                >
                  {x}
                </button>
              ))}
              <button
                aria-pressed={!!custom[k]}
                onClick={() => {
                  if (!custom[k]) set({ ...answers, [k]: "" });
                  show({ ...custom, [k]: true });
                }}
              >
                {ru ? "Свой вариант" : "Other"}
              </button>
            </div>
          )}
          {(!choices[k]?.length || custom[k]) && (
            <input
              id={"answer-" + k}
              value={answers[k]}
              onChange={(e) => set({ ...answers, [k]: e.target.value })}
              maxLength={360}
              placeholder={ru ? "Свой ответ" : "Your answer"}
            />
          )}
        </div>
      ))}
      {enriched.length > 2000 && (
        <p role="alert">Shorten the report and answers to 2,000 characters.</p>
      )}
      <button
        className="primary"
        disabled={!valid || enriched.length > 2000}
        onClick={() => complete(enriched, answers)}
      >
        {ru ? "Составить план" : "Build plan from answers"}
        <ArrowRight />
      </button>
      <small>
        {ru
          ? "По вашим ответам · без загрузки модели"
          : "Uses your answers locally. No model download."}
      </small>
      {(search || available) && (
        <details className="tryModel" open={search && !payment}>
          <summary>
            {ru ? "Другие способы анализа" : "Try another analysis"}
          </summary>
          <p>
            These options reanalyze the original report without the answers
            above.
          </p>
          {search && (
            <button onClick={() => retry(1)}>
              Use MiniLM for Auto in this tab · 145 MB
            </button>
          )}
          {available && (
            <button onClick={() => retry(pages ? 2 : 1)}>
              {pages
                ? "Generate with Qwen · " +
                  (context ? "~645 MB including MiniLM" : "~500 MB")
                : "Send to OpenAI · paid"}
            </button>
          )}
          {!pages && (
            <small>
              Shares report{context ? ", selected context" : ""}
              {hasShot ? " and screenshot" : ""}.{" "}
              {compare ? "Comparison runs twice." : ""}
            </small>
          )}
        </details>
      )}
    </section>
  );
}

export function Refine({
  run,
  update,
  available,
  lock,
}: {
  run: Run;
  update: (r: Run) => void;
  available: boolean;
  lock: (v: boolean) => void;
}) {
  const [request, type] = useState(""),
    [message, notify] = useState(""),
    [error, fail] = useState("");
  const abort = useRef<AbortController | null>(null);
  useEffect(() => () => abort.current?.abort(), []);
  const book = run.result.book!;
  const local = localEdit(book, request);
  const count = run.versions?.length || 1;
  function apply(plan: Plan, label: string) {
    if (plan.steps.length > 1500 || plan.check.length > 1500)
      throw Error("Plan too long. Restore an earlier version and try again.");
    if (plan.steps === book.steps && plan.check === book.check)
      throw Error("No change returned. Try a more specific request.");
    const result = withPlan(run.result, plan, label);
    if (result.evidence) result.draft += evidenceText(result.evidence);
    update(revise(run, result, request.trim()));
    type("");
    fail("");
  }
  async function generate() {
    if (abort.current || !request.trim()) return;
    const control = new AbortController();
    abort.current = control;
    lock(true);
    notify("Revising…");
    fail("");
    const engine = pages ? "Qwen" : "OpenAI";
    const measurement = observe("Playground", engine, "Refinement");
    try {
      const payload = {
        report: run.report.slice(0, 400),
        steps: book.steps.slice(0, 420),
        check: book.check.slice(0, 420),
        change: request.trim(),
        source: run.result.sources?.[0]?.text.slice(0, 200),
      };
      const spec = roles.Refiner;
      const value = pages
        ? await (
            await import("./qwen")
          ).agent(
            "Refiner",
            spec.instruction,
            spec.fields,
            payload,
            notify,
            control.signal,
            measurement.meter,
          )
        : await api<{ _usage?: Usage }>("agent", {
            role: "Refiner",
            payload: JSON.stringify(payload),
          });
      control.signal.throwIfAborted();
      if (!pages && value._usage) measurement.meter(value._usage);
      const { steps, check } = validate(spec.fields, value);
      apply({ steps, check }, engine + " refinement");
      measurement.end("Complete", book.id);
    } catch (e) {
      measurement.end(control.signal.aborted ? "Stopped" : "Failed", "—");
      fail(
        control.signal.aborted ? "Stopped. Your plan is unchanged." : String(e),
      );
    } finally {
      abort.current = null;
      notify("");
      lock(false);
    }
  }
  return (
    <section className="refine">
      {run.versions && (
        <div className="revisionBar">
          <select
            aria-label="Plan version"
            disabled={!!message}
            value={run.cursor}
            onChange={(e) => {
              update(restore(run, +e.target.value));
              fail("");
              type("");
            }}
          >
            {run.versions.map((v, i) => (
              <option value={i} key={i}>
                v{i + 1} · {v.label}
              </option>
            ))}
          </select>
          <button
            disabled={!!message || !run.cursor}
            onClick={() => {
              update(restore(run, 0));
              fail("");
              type("");
            }}
          >
            <Undo2 />
            Restore original
          </button>
        </div>
      )}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (local && !message)
            try {
              apply(local, "Local refinement");
            } catch (err) {
              fail(String(err));
            }
        }}
      >
        <input
          aria-label="Refine this plan"
          placeholder="Refine this plan… e.g. add a negative case"
          maxLength={300}
          disabled={!!message}
          value={request}
          onChange={(e) => {
            type(e.target.value);
            fail("");
          }}
        />
        {local && (
          <button type="submit" disabled={!!message}>
            Apply locally
          </button>
        )}
      </form>
      {!!request.trim() && !message && (
        <div className="refineActions">
          {local ? (
            <small>
              Local suggestion · {local.steps} {local.check}
            </small>
          ) : (
            <small>
              Local edits support iOS, Android, slow networks, negative and edge
              cases.
            </small>
          )}
          {available && (
            <>
              <button onClick={generate}>
                {pages
                  ? "Refine with Qwen · ~500 MB"
                  : "Refine with OpenAI · one paid call"}
              </button>
              <small>
                {pages
                  ? "On device. "
                  : "Sends the edit, report and plan excerpts and top source to OpenAI. "}
                Model input uses up to 420 characters per plan field.
              </small>
            </>
          )}
        </div>
      )}
      {message && (
        <div role="status">
          {message}{" "}
          {pages && (
            <button onClick={() => abort.current?.abort()}>Stop</button>
          )}
        </div>
      )}
      {error && <p role="alert">{error}</p>}
      {count > 1 && (
        <small>
          Selected version goes to Review and Markdown. Code templates stay tied
          to the original playbook.
        </small>
      )}
    </section>
  );
}
