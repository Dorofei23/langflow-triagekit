import assert from "node:assert/strict";
import { evaluate } from "./web/judge.ts";
import { observe, snapshot } from "./web/metrics.ts";
const draft = {
  steps: "Wait 99 seconds then tap Save twice",
  check: "One record persists.",
};
const plan = { ...draft, steps: "Tap Save twice" };
const team = {
  report: "Save twice duplicates records",
  events: [draft, plan].map((output) => ({ role: "QA Engineer", output })),
  plan,
  feedback: "SECRET",
  route: "SAVE-03",
  sources: [],
  verdict: "Review required",
};
const good = {
  relevance: "Pass",
  grounding: "Pass",
  testability: "Pass",
  reason: "PRIVATE",
  next: "Verify on device.",
};
const controller = new AbortController();
const measure = observe("Agents", "Rules", "Automatic");
const score = (fn, input = team) =>
  evaluate(input, "mock", controller.signal, fn, measure.timing);
const run = await score((data) => {
  assert(!JSON.stringify(data).includes("SECRET"));
  assert(!("verdict" in data));
  return { ...good, irrelevant: "SECRET" };
});
assert.equal(run.status, "Scored");
assert.deepEqual(
  run.results.map((r) => [r.version, r.score, r.flagged]),
  [
    ["Final plan", 6, false],
    ["First draft", 6, true],
  ],
);
assert.match(run.results[1].warning, /99/);
measure.record(run);
measure.end("Complete", "Review required");
assert(!/PRIVATE|SECRET|Save twice|Wait 99/.test(JSON.stringify(snapshot())));
assert.equal(snapshot()[0].spans.length, 2);
const low = await score(() => ({
  ...good,
  grounding: "Fail",
  testability: "Partial",
}));
assert.equal(low.results[0].score, 3);
assert(low.results[0].flagged);
const question = await score(
  (data) => {
    assert.equal(data.answer.clarification, "What failed?");
    return good;
  },
  {
    ...team,
    report: "x".repeat(800),
    plan: undefined,
    feedback: "What failed?",
  },
);
assert.equal(question.results.length, 1);
assert(question.results[0].clipped);
const invalid = await score(() => ({ ...good, grounding: "bogus" }));
assert.equal(invalid.status, "Unavailable");
assert.equal(invalid.results.length, 0);
const partial = await score((data) => {
  if (data.answer.steps === draft.steps) controller.abort();
  return good;
});
assert.equal(partial.status, "Stopped");
assert.equal(partial.results.length, 1);
console.log("Judge contracts passed");
