import { review, type Plan, type TeamResult } from "./team.ts";
import type { Mark } from "./judge.ts";
import sample from "./judge-example.json" with { type: "json" };

type Outcome = "Approved" | "Changes requested" | "Reopened";
type Entry = { decision: Outcome; at: string; plan: Plan; note: string };
export type Card = {
  id: number;
  report: string;
  route?: string;
  engine: string;
  original: Plan;
  plan: Plan;
  source: string;
  feedback: string;
  mark?: Mark;
  note: string;
  history: Entry[];
};
export function createCard(team: TeamResult, id: number, mark?: Mark): Card {
  if (!team.plan) throw Error("A clarification has no test plan.");
  const { report, route, engine, plan, feedback } = team;
  return {
    id,
    report,
    route,
    engine,
    feedback,
    mark,
    original: { ...plan },
    plan: { ...plan },
    source: team.sources[0]?.text.slice(0, 280) || "",
    note: "",
    history: [],
  };
}
export function exampleCard(): Card {
  const m = sample.results[1];
  return createCard(
    {
      report: sample.report,
      engine: "Recorded sample",
      plan: m.answer,
      feedback: m.warning,
      route: "SAVE-03",
      sources: [],
      events: [],
      verdict: "Review required",
    },
    1,
    {
      model: m.model,
      version: "First draft",
      rubric: "qa-v1",
      grades: m.grades as Mark["grades"],
      score: m.score,
      ms: m.ms,
      flagged: m.flagged,
      clipped: false,
    },
  );
}
export function issue(c: Card) {
  const plan = { steps: c.plan.steps.trim(), check: c.plan.check.trim() };
  return review(plan, c.report.slice(0, 700) + " " + c.source, c.route);
}
export function status(c: Card) {
  return c.history.at(-1)?.decision === "Approved"
    ? "Approved"
    : c.history.at(-1)?.decision === "Changes requested"
      ? "Changes requested"
      : "Pending";
}
export function decide(c: Card, decision: Outcome): Card {
  const locked = status(c) !== "Pending";
  if (locked !== (decision === "Reopened"))
    throw Error("Reopen a decision before editing.");
  if (decision === "Approved" && issue(c)) throw Error(issue(c));
  if (!locked && !c.note.trim()) throw Error("Add a review note.");
  const entry = {
    decision,
    at: new Date().toISOString(),
    plan: { ...c.plan },
    note: c.note.trim(),
  };
  return { ...c, note: "", history: [...c.history, entry] };
}
export function approved(c: Card) {
  const last = c.history.at(-1);
  if (
    !last ||
    last.decision !== "Approved" ||
    last.plan.steps !== c.plan.steps ||
    last.plan.check !== c.plan.check ||
    issue(c)
  )
    throw Error("Approval missing or stale.");
  return last;
}
export function handoff(c: Card) {
  const last = approved(c);
  return [
    "# Manual regression · #" + c.id,
    c.report,
    "## Actions",
    last.plan.steps,
    "## Expected",
    last.plan.check,
    "## Review",
    last.at + " · " + last.note,
    "Approved for manual testing. No device result recorded.",
  ].join("\n\n");
}
