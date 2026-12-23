import assert from "node:assert/strict";
import {
  questions,
  paymentExample,
  guidedPlan,
  blocked,
  confidence,
  localEdit,
  restore,
  revise,
  canSuggestSearch,
} from "./web/adaptive.ts";
const f = questions(paymentExample).fields;
assert.throws(() => guidedPlan(paymentExample, f));
const answers = {
  ...f,
  actual: "Loading never ends",
  expected: "Receipt appears",
  platform: "Android",
};
const plan = guidedPlan(paymentExample, answers);
assert.match(plan.steps, /Android.*Loading never ends/);
assert.throws(() =>
  guidedPlan(paymentExample, { ...answers, expected: answers.actual }),
);
assert.equal(questions("Оплата на iOS").fields.platform, "iOS");
const result = { draft: "Resolved" };
assert.ok(blocked(result));
assert.equal(canSuggestSearch("Launch opens the wrong page", result), false);
assert.equal(canSuggestSearch(paymentExample, { draft: "ASK" }), false);
assert.equal(confidence({ result }).label, "Insufficient information");
assert.equal(localEdit(plan, "не добавляй Android"), null);
assert.equal(localEdit(plan, "change orientation"), null);
assert.match(localEdit(plan, "добавь медленную сеть").steps, /нестабильное/);
const updated = localEdit(plan, "iOS negative case");
assert.doesNotMatch(updated.steps, /Android/);
const original = { result: { book: plan } };
const edited = revise(original, { book: updated }, "iOS");
assert.equal(restore(edited, 0).result, original.result);
assert.equal(edited.cursor, 1);
assert.throws(() => restore(edited, 2));
console.log("Adaptive routing, guided plans and revision checks passed");
