import type { Result } from "./shared";
import type contracts from "./roles.json";
export type Role = Exclude<keyof typeof contracts, "Judge" | "Refiner">;
export type Turn = {
  role: Role;
  round: number;
  started: number;
  ms?: number;
  note: string;
  to?: Role;
  output?: Record<string, string>;
};
export type Verdict = "Clarify" | "Review required" | "Ready for review";
export type Plan = { steps: string; check: string };
export type TeamResult = {
  verdict: Verdict;
  report: string;
  events: Turn[];
  plan?: Plan;
  reference?: string;
  route?: string;
  sources: NonNullable<Result["sources"]>;
  feedback: string;
  engine: string;
};
export type Think = (
  role: Role,
  data: Record<string, unknown>,
) => Promise<Record<string, string>>;
export function validate(fields: Record<string, string[]>, value: unknown) {
  if (!value || typeof value !== "object")
    throw Error("Missing agent response");
  const obj = value as Record<string, unknown>;
  const answer: Record<string, string> = {};
  for (const [key, options] of Object.entries(fields)) {
    const s = obj[key];
    if (
      typeof s !== "string" ||
      s.trim().length < 2 ||
      s.length > 700 ||
      (options.length && !options.includes(s))
    )
      throw Error("Invalid " + key + " from agent. Try again or use Rules.");
    answer[key] = s.trim();
  }
  return answer;
}
const numeric = (s: string) =>
  s.replace(/^\s*\d+[.)]\s+/gm, "").match(/\b\d+(?:[.,]\d+)?\b/g) || [];
export function review(plan: Plan, context: string, route?: string) {
  if (
    /^(?:\s*\d+[.)]\s*)?(?:tap|click|open|swipe|press|select|navigate|enter)\b/i.test(
      plan.check,
    )
  )
    return "Replace the action in check with an observable outcome.";
  if (route === "SAVE-03") {
    const count =
      /\b(?:one|single|1)\s+(?:new |saved )?(?:record|entry|draft|submission|item)\b/i;
    const conflict =
      /\b(?:second|two|multiple|2)\s+(?:new |saved )?(?:records?|entries|entry|drafts?|submissions?|items?)\b/i;
    if (!count.test(plan.check) || conflict.test(plan.check))
      return "State exactly one persisted record. Remove ambiguous or conflicting counts.";
  }
  const allowed = new Set(numeric(context));
  const unknown = numeric(plan.steps + "\n" + plan.check).filter(
    (n) => !allowed.has(n),
  );
  if (unknown.length)
    return (
      "Remove unsupported numbers (" +
      [...new Set(unknown)].join(", ") +
      ") or supply a matching requirement."
    );
  if (
    plan.steps.length < 8 ||
    plan.check.length < 8 ||
    plan.steps === plan.check
  )
    return "Provide distinct actions and observable results.";
  return "";
}
export async function runTeam({
  report,
  engine,
  lookup,
  think,
  update,
  gate,
  signal,
}: {
  report: string;
  engine: string;
  lookup: () => Promise<Result>;
  think?: Think;
  update: (events: Turn[]) => void;
  gate: () => Promise<void>;
  signal: AbortSignal;
}): Promise<TeamResult> {
  const start = performance.now(),
    events: Turn[] = [];
  let sources: TeamResult["sources"] = [];
  const publish = () => {
    signal.throwIfAborted();
    update(events.map((x) => ({ ...x })));
  };
  async function begin(role: Role, note: string, round = 1) {
    if (events.length) await gate();
    signal.throwIfAborted();
    events.push({ role, note, round, started: performance.now() - start });
    publish();
  }
  function send(output: Record<string, string>, to?: Role) {
    const event = events[events.length - 1];
    Object.assign(event, {
      output,
      to,
      ms: performance.now() - start - event.started,
    });
    publish();
  }
  let reference: string | undefined, route: string | undefined;
  function finish(verdict: Verdict, feedback: string, plan?: Plan): TeamResult {
    return {
      events,
      engine,
      verdict,
      report,
      feedback,
      plan,
      sources,
      reference,
      route,
    };
  }
  const input = report.slice(0, 700);
  await begin("Supervisor", "Choose a route");
  const blocked =
    /\b(resolved|fixed|no longer|works fine|never|no duplicates?)\b|исправлено|больше не/i.test(
      report,
    );
  const assignment =
    blocked || report.trim().length < 10
      ? {
          decision: "clarify",
          brief: "What action still fails, and what should happen instead?",
        }
      : think
        ? await think("Supervisor", { report: input })
        : {
            decision: "investigate",
            brief:
              "Reproduce the reported action and verify the expected state.",
          };
  if (assignment.decision === "clarify") {
    send(assignment);
    return finish("Clarify", assignment.brief);
  }
  send(assignment, "Investigator");
  await begin("Investigator", "Retrieve tickets and ranked passages");
  const baseline = await lookup();
  signal.throwIfAborted();
  sources = baseline.sources || [];
  const source = sources[0]?.text.slice(0, 280) || "";
  const refs = (
    baseline.semantic.length ? baseline.semantic : baseline.similar
  ).slice(0, 2);
  const book = baseline.book;
  reference = book?.check.split(". ")[0].slice(0, 240);
  route = book?.id;
  const evidence = {
    report: input,
    objective: assignment.brief.slice(0, 150),
    source,
  };
  const possibleCustom =
    baseline.draft.startsWith("No clear playbook match") ||
    /No matching trigger and symptom/i.test(baseline.draft);
  if (!book && (!think || !possibleCustom)) {
    const question = baseline.draft.split("## Review")[0].slice(0, 400);
    send({ question }, "Supervisor");
    await begin("Supervisor", "Resolve missing evidence");
    send({ decision: "clarify", question });
    return finish("Clarify", question);
  }
  const findings = think
    ? await think("Investigator", {
        ...evidence,
        tickets: refs.map((t) => t.title),
        playbook: book?.title,
      })
    : {
        finding: book!.title,
        risk: refs[0]?.title || "Verify on the reported device and build.",
      };
  send(
    {
      ...findings,
      retrieved:
        [
          book?.id,
          ...refs.map((t) => t.id),
          ...sources.map((x) => x.name + " " + x.loc),
        ]
          .filter(Boolean)
          .join(" · ") || "Report only",
    },
    "QA Engineer",
  );
  let plan: Plan | undefined,
    feedback = "";
  for (const round of [1, 2]) {
    await begin(
      "QA Engineer",
      round === 1
        ? "Draft reproduction and pass condition"
        : "Revise the flagged details",
      round,
    );
    if (think) {
      const proposal = await think("QA Engineer", {
        ...evidence,
        expectedBehavior: book?.check.split(". ")[0],
        finding: findings.finding.slice(0, 160),
        risk: findings.risk.slice(0, 120),
        ...(plan
          ? {
              previous: [plan.steps.slice(0, 180), plan.check.slice(0, 180)],
              feedback: feedback.slice(0, 200),
            }
          : {}),
      });
      const sentence = (s: string) => s.replace(/^\s*\d+[.)]\s+/, "").trim();
      plan = {
        steps: sentence(proposal.steps),
        check: sentence(proposal.check),
      };
    } else {
      const draft = book!;
      const repair = (value: string) =>
        value
          .replace(
            /\b\d+(?:[.,]\d+)?\s*(?:ms|seconds?|minutes?)\b/gi,
            "a simulated delay",
          )
          .replace(
            /Delay the response by a simulated delay/gi,
            "Simulate a slow response",
          );
      plan =
        round === 1
          ? { steps: draft.steps, check: draft.check }
          : { steps: repair(draft.steps), check: repair(draft.check) };
    }
    send({ ...plan }, "Critic");
    await begin("Critic", "Check evidence and observability", round);
    const audit = review(plan, input + " " + source, book?.id);
    const verdict = think
      ? await think("Critic", {
          report: input,
          source,
          steps: plan.steps.slice(0, 320),
          check: plan.check.slice(0, 320),
          audit,
        })
      : {
          decision: "accept",
          feedback:
            "Separate action and expected result. No unmatched numeric literals.",
        };
    feedback = audit || verdict.feedback;
    const revise = !!audit || verdict.decision === "revise";
    const retry = revise && round === 1;
    send(
      { decision: revise ? "revise" : "accept", feedback },
      retry ? "QA Engineer" : "Supervisor",
    );
    if (retry) continue;
    await begin("Supervisor", "Enforce the review limit", round);
    const decision = revise ? "Review required" : "Ready for review";
    send({
      decision,
      summary: revise
        ? "One revision used. Resolve the outstanding feedback manually."
        : "Draft returned for human review. No tests were executed.",
    });
    return finish(decision, feedback, plan);
  }
  throw Error("Unexpected review loop");
}
