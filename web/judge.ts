import { review, validate, type TeamResult, type Plan } from "./team.ts";
import roles from "./roles.json" with { type: "json" };

export const criteria = ["relevance", "grounding", "testability"] as const;
type Level = "Fail" | "Partial" | "Pass";
const points = { Fail: 0, Partial: 1, Pass: 2 };
export type Mark = {
  model: string;
  rubric: "qa-v1";
  version: "First draft" | "Final plan" | "Clarification";
  grades: Record<(typeof criteria)[number], Level>;
  score: number;
  flagged: boolean;
  ms: number;
  clipped: boolean;
};
export type Assessment = Mark & {
  reason: string;
  next: string;
  warning: string;
  answer: Plan | string;
};
export type Evaluation = {
  results: Assessment[];
  status: "Scored" | "Stopped" | "Unavailable";
};
export function summary({
  model,
  rubric,
  version,
  grades,
  score,
  flagged,
  ms,
  clipped,
}: Assessment): Mark {
  return { model, rubric, version, grades, score, flagged, ms, clipped };
}
export async function evaluate(
  team: TeamResult,
  model: string,
  signal: AbortSignal,
  ask: (
    data: Record<string, unknown>,
    version: Mark["version"],
  ) => Promise<unknown>,
  timed: (ms: number) => void,
): Promise<Evaluation> {
  const results: Assessment[] = [];
  // Score the delivered answer first so an interrupted comparison retains its grade.
  const candidates: [Mark["version"], Plan | string][] = team.plan
    ? [["Final plan", team.plan]]
    : [["Clarification", team.feedback]];
  const proposals = team.events.filter((e) => e.role === "QA Engineer");
  const first = proposals[0]?.output;
  if (team.plan && proposals.length > 1 && first?.steps && first.check)
    candidates.push([
      "First draft",
      { steps: first.steps, check: first.check },
    ]);
  try {
    for (const [version, answer] of candidates) {
      signal.throwIfAborted();
      let clipped = false;
      function limit(text: string, n: number) {
        if (text.length > n) clipped = true;
        return text.slice(0, n);
      }
      const excerpt = team.sources[0]?.text || "";
      const data = {
        report: limit(team.report, 700),
        reference: team.reference,
        excerpt: limit(excerpt, 280),
        answer:
          typeof answer === "string"
            ? { clarification: limit(answer, 600) }
            : {
                steps: limit(answer.steps, 420),
                check: limit(answer.check, 420),
              },
      };
      const start = performance.now();
      let ms = 0,
        value;
      try {
        value = validate(roles.Judge.fields, await ask(data, version));
        signal.throwIfAborted();
      } finally {
        ms = performance.now() - start;
        timed(ms);
      }
      const grades = Object.fromEntries(
        criteria.map((k) => [k, value[k]]),
      ) as Mark["grades"];
      const score = criteria.reduce((n, k) => n + points[grades[k]], 0);
      const warning =
        typeof answer === "string"
          ? ""
          : review(answer, data.report + " " + data.excerpt, team.route);
      results.push({
        model,
        rubric: "qa-v1",
        version,
        answer,
        grades,
        score,
        warning,
        reason: value.reason,
        next: value.next,
        ms,
        clipped,
        flagged: !!warning || score < 5,
      });
    }
    return { results, status: "Scored" };
  } catch {
    return { results, status: signal.aborted ? "Stopped" : "Unavailable" };
  }
}
