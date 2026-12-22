import { Scale, Download } from "lucide-react";
import { criteria, type Evaluation } from "./judge";
import { download } from "./shared";
import { useState } from "react";

export function Scorecard({
  evaluation,
  recorded = false,
}: {
  evaluation: Evaluation;
  recorded?: boolean;
}) {
  const [index, select] = useState(recorded ? 1 : 0);
  const { results, status } = evaluation;
  const mark = results[index];
  return (
    <section className="card judgeCard" aria-label="Answer evaluation">
      <div className="between">
        <h3>
          <Scale /> LLM judge
        </h3>
        {mark && (
          <button
            onClick={() =>
              download("assessment.json", JSON.stringify(evaluation, null, 2))
            }
          >
            <Download /> Scores .json
          </button>
        )}
      </div>
      {recorded && (
        <p className="recorded">
          <b>Recorded example</b> · Qwen missed the invented two-second delay.
          Compare both drafts, or select Run team for a fresh evaluation.
        </p>
      )}
      {status !== "Scored" && (
        <p role="alert">
          Evaluation {status.toLowerCase()}. The team answer is preserved. Run
          again to retry.
        </p>
      )}
      {mark && (
        <>
          <p>
            {mark.model} · {mark.rubric} · {(mark.ms / 1000).toFixed(1)} s{" "}
            {mark.clipped && " · Shortened input"}
          </p>
          <div className="judgeTabs">
            {results.map((m, i) => (
              <button
                key={m.version}
                aria-pressed={index === i}
                onClick={() => select(i)}
              >
                {m.version} · {m.score}/6{m.warning ? " · Rule flag" : ""}
              </button>
            ))}
          </div>
          <div className="judgeGrid">
            <div className="judgeTotal">
              <strong>
                {mark.score}
                <small>/6</small>
              </strong>
              <b>{mark.flagged ? "Needs attention" : "Review normally"}</b>
            </div>
            <div>
              {criteria.map((k) => (
                <div className="judgeLine" key={k}>
                  <span>{k}</span>
                  <i data-level={mark.grades[k]} />
                  <b>{mark.grades[k]}</b>
                </div>
              ))}
            </div>
          </div>
          {mark.warning && (
            <p className="judgeRule">
              <b>Rule check · </b>
              {mark.warning}
            </p>
          )}
          <b>Judge feedback</b>
          <p>{mark.reason}</p>
          <b>Next check</b>
          <p>
            {/^(Fail|Pass|Partial)$/i.test(mark.next)
              ? "No actionable suggestion returned."
              : mark.next}
          </p>
          <details>
            <summary>Scored answer & rubric</summary>
            <p>
              {typeof mark.answer === "string"
                ? mark.answer
                : mark.answer.steps + " — " + mark.answer.check}
            </p>
            <p>
              Relevance to the reported failure, support in the supplied context
              and a testable outcome or specific clarification. Fail = 0,
              Partial = 1, Pass = 2. Scores below 5 or a rule warning need
              attention. Rules never change model scores.
            </p>
          </details>
          <small>
            Model opinion only. A shared model can miss its own mistakes. Verify
            the answer before use.
          </small>
        </>
      )}
    </section>
  );
}
