import { approved, createCard, status, type Card } from "./review.ts";

export type Verdict = "Passed" | "Failed" | "Blocked";
type Attempt = { at: string; actual: string; verdict: Verdict };
export type CaseRun = {
  id: number;
  report: string;
  steps: string;
  check: string;
  reviewedAt: string;
  reviewNote: string;
  revision: number;
  attempts: Attempt[];
};
export type Cycle = {
  id: number;
  build: string;
  device: string;
  started: string;
  cases: CaseRun[];
};

export function importReview(text: string, id: number): Card {
  const data = JSON.parse(text);
  const c = data?.card;
  const valid = (s: unknown, max: number) =>
    typeof s === "string" && s.trim().length > 0 && s.length <= max;
  if (
    data?.schema !== "triagekit.review.v1" ||
    !valid(c?.report, 2000) ||
    !valid(c?.plan?.steps, 1500) ||
    !valid(c?.plan?.check, 1500) ||
    (c.route != null && !valid(c.route, 60))
  )
    throw Error("Invalid review");
  return createCard(
    {
      report: c.report,
      route: c.route,
      engine: "Imported review",
      plan: { steps: c.plan.steps, check: c.plan.check },
      sources: [],
      feedback:
        "Verify the imported text against the report. Previous approvals and source excerpts are excluded.",
      events: [],
      verdict: "Review required",
    },
    id,
  );
}

export function startCycle(
  cards: Card[],
  build: string,
  device: string,
  id: number,
): Cycle {
  if (
    !build.trim() ||
    !device.trim() ||
    !cards.length ||
    new Set(cards.map((c) => c.id)).size !== cards.length
  )
    throw Error("Choose distinct approved tests, build and device.");
  return {
    id,
    build: build.trim(),
    device: device.trim(),
    started: new Date().toISOString(),
    cases: cards.map((c) => {
      const signed = approved(c);
      return {
        id: c.id,
        report: c.report,
        steps: signed.plan.steps,
        check: signed.plan.check,
        reviewedAt: signed.at,
        reviewNote: signed.note,
        revision: c.history.length,
        attempts: [],
      };
    }),
  };
}
export function currentApproval(item: CaseRun, cards: Card[]) {
  const c = cards.find((c) => c.id === item.id);
  if (!c || status(c) !== "Approved" || c.history.length !== item.revision)
    return false;
  const sign = c.history.at(-1)!;
  return (
    sign.at === item.reviewedAt &&
    c.plan.steps === item.steps &&
    c.plan.check === item.check
  );
}
export function record(
  cycle: Cycle,
  id: number,
  cards: Card[],
  verdict: Verdict,
  actual: string,
): Cycle {
  const item = cycle.cases.find((x) => x.id === id);
  if (!item || !currentApproval(item, cards))
    throw Error("Approval changed. Start another run.");
  if (
    !["Passed", "Failed", "Blocked"].includes(verdict) ||
    !actual.trim() ||
    actual.trim().length > 1200
  )
    throw Error("Provide the observed result.");
  const attempt = {
    verdict,
    actual: actual.trim(),
    at: new Date().toISOString(),
  };
  return {
    ...cycle,
    cases: cycle.cases.map((x) =>
      x !== item ? x : { ...item, attempts: [...item.attempts, attempt] },
    ),
  };
}
export const latest = (x: CaseRun) => x.attempts.at(-1)?.verdict ?? "Untested";
export function totals(cycle: Cycle) {
  const counts = { Passed: 0, Failed: 0, Blocked: 0, Untested: 0 };
  for (const x of cycle.cases) counts[latest(x)]++;
  return counts;
}
export function report(cycle: Cycle) {
  return [
    "# Manual regression · " + cycle.build,
    cycle.device,
    cycle.started,
    "Human-entered observations. No automated device execution.",
    Object.entries(totals(cycle))
      .map(([k, v]) => k + " " + v)
      .join(" · "),
    ...cycle.cases.map((c) =>
      [
        "## #" + c.id + " · " + latest(c),
        c.report,
        "Reviewed " + c.reviewedAt + " · " + c.reviewNote,
        "### Actions",
        c.steps,
        "### Expected",
        c.check,
        ...c.attempts.map(
          (a, i) =>
            "### Attempt " +
            (i + 1) +
            " · " +
            a.verdict +
            " · " +
            a.at +
            "\n\n" +
            a.actual,
        ),
      ].join("\n\n"),
    ),
  ].join("\n\n");
}
