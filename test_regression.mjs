import assert from "node:assert/strict";
import { exampleCard, decide, status } from "./web/review.ts";
import {
  startCycle,
  record,
  importReview,
  report,
  totals,
  currentApproval,
} from "./web/regression.ts";
const c = exampleCard();
c.plan.steps = "Tap Save twice in quick succession";
c.note = "Checked";
const good = decide(c, "Approved");
const restored = importReview(
  JSON.stringify({ schema: "triagekit.review.v1", card: good }),
  2,
);
assert.equal(status(restored), "Pending");
assert.equal(restored.mark, undefined);
assert.throws(() => importReview("{}", 1));
assert.throws(() =>
  importReview(
    JSON.stringify({
      schema: "triagekit.review.v1",
      card: { ...good, report: [] },
    }),
    2,
  ),
);
assert.throws(() => startCycle([good, restored], "A", "iOS", 1));
assert.throws(() => startCycle([good, good], "A", "iOS", 1));
assert.throws(() => startCycle([good], " ", "iOS", 1));
const cards = [good, decide({ ...restored, note: "Confirmed" }, "Approved")];
const run = startCycle(cards, "A", "Android", 1);
assert.throws(() => record(run, 1, cards, "Passed", " "));
assert.throws(() => record(run, 1, cards, "Unknown", "OK"));
const fail = record(run, 1, cards, "Failed", "Two records");
assert.deepEqual(totals(fail), {
  Passed: 0,
  Failed: 1,
  Blocked: 0,
  Untested: 1,
});
const blocked = record(fail, 2, cards, "Blocked", "No device");
const retry = record(blocked, 1, cards, "Passed", "One record");
assert.deepEqual(totals(retry), {
  Passed: 1,
  Failed: 0,
  Blocked: 1,
  Untested: 0,
});
assert.equal(fail.cases[0].attempts.length, 1);
assert.match(report(retry), /Two records/);
assert.match(report(retry), /One record/);
const reopened = decide(good, "Reopened");
assert.throws(() => record(retry, 1, [reopened], "Passed", "Yes"));
const revised = decide({ ...reopened, note: "Rechecked" }, "Approved");
assert(!currentApproval(retry.cases[0], [revised]));
assert.equal(startCycle([revised], "B", "iOS", 2).cases[0].attempts.length, 0);
console.log("Manual regression contracts passed");
