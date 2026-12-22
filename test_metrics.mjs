import assert from "node:assert/strict";
import {
  scores,
  percentile,
  estimate,
  observe,
  snapshot,
  rate,
  clearMetrics,
} from "./web/metrics.ts";
import { readFileSync } from "node:fs";
const rows = [
  {
    expected: "A",
    target: "policy",
    hybrid: { route: "B", ranked: ["noise", "policy"] },
  },
  { expected: "ASK", target: null, hybrid: { route: "ASK", ranked: [] } },
  { expected: "A", target: "policy", hybrid: { route: "A", ranked: [] } },
];
const s = scores(rows, "hybrid", 3);
assert.equal(s.accuracy, 2 / 3);
assert.equal(s.recall, 0.5);
assert.equal(s.mrr, 0.25);
assert.equal(s.precision, 0.5);
assert.equal(s.reject, 1);
assert.equal(scores(rows, "hybrid", 1).recall, 0);
assert.equal(scores([], "hybrid", 3).precision, null);
assert.equal(percentile([], 0.95), null);
assert.equal(percentile([8, 5, 6, 17], 0.5), 6);
assert.equal(percentile([8, 5, 6, 17], 0.95), 17);
assert.equal(estimate(1000, 100, "2", "5"), 0.0025);
assert.equal(estimate(100, 50, "", "4"), null);
const r = observe("Playground", "Quick", "Standard");
r.meter({ input: 17, output: 8, detail: "private" });
r.analysis({
  book: { id: "SAVE-03", steps: "private" },
  trace: [{ ms: 5, id: "plan", detail: "private" }],
  sources: [{ text: "private" }],
});
r.end("Failed", "—");
assert.equal(snapshot().length, 1);
assert.equal(JSON.stringify(snapshot()).includes("private"), false);
assert.equal(snapshot()[0].usage[0].input, 17);
const team = observe("Agents", "Rules", "Step mode");
team.turns([{ role: "Critic", ms: 2, round: 2, output: { text: "private" } }]);
team.end("Stopped", "—");
assert.equal(snapshot()[0].revision, true);
assert.equal(snapshot()[0].status, "Stopped");
assert.equal(JSON.stringify(snapshot()).includes("private"), false);
rate(snapshot()[0].id, "Useful");
assert.equal(snapshot()[0].rating, "Useful");
for (let i = 0; i < 102; i++)
  observe("Agents", "Rules", "Sample").end("Complete", "Clarify");
assert.equal(snapshot().length, 100);
clearMetrics();
assert.equal(snapshot().length, 0);
const load = (name) =>
  JSON.parse(readFileSync("evaluation/" + name + ".json", "utf8"));
const predicted = load("benchmark"),
  set = load("holdout");
const cases = set.cases.map(([language, expected, target, report], i) => {
  assert.equal(predicted[i].report, report);
  return { ...predicted[i], language, expected, target };
});
const hybrid = scores(cases, "hybrid", 3);
assert.equal(hybrid.routes, 24);
assert.equal(hybrid.hits, 18);
assert.equal(hybrid.total, 21);
assert.equal(hybrid.rejected, 5);
assert.equal(scores(cases, "lexical", 3).hits, 11);
console.log(hybrid);
