import assert from "node:assert/strict";
import {
  approved,
  createCard,
  exampleCard,
  decide,
  handoff,
  issue,
  status,
} from "./web/review.ts";
assert.throws(() => createCard({}, 1), /clarification/);
const sample = exampleCard();
assert.equal(status(sample), "Pending");
assert.match(issue(sample), /unsupported/);
assert.throws(
  () => decide({ ...sample, note: "Good" }, "Approved"),
  /unsupported/,
);
const rejected = decide({ ...sample, note: "Fix timing" }, "Changes requested");
assert.throws(() => approved(rejected));
assert.throws(() => decide(rejected, "Approved"));
const pending = decide(rejected, "Reopened");
pending.plan = {
  ...pending.plan,
  steps: "Tap Save twice on a slow connection",
};
assert.throws(() => decide(pending, "Approved"), /note/);
const signed = decide({ ...pending, note: "Reviewed" }, "Approved");
assert.match(handoff(signed), /Reviewed/);
assert.equal(signed.history.length, 3);
assert.match(signed.history[0].plan.steps, /2 seconds/);
assert.doesNotMatch(handoff(signed), /2 seconds/);
assert.throws(() => approved(decide(signed, "Reopened")));
assert.throws(() =>
  approved({ ...signed, plan: { ...signed.plan, steps: "Other action" } }),
);
assert.equal(signed.mark.score, 6);
assert.equal(signed.mark.flagged, true);
console.log("Review decisions passed");
