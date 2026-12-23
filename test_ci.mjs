import assert from "node:assert/strict";
import { matrix, validateSnapshot } from "./web/ci.ts";
import { fixtures } from "./web/execution.ts";
import { evaluate, junit, summary } from "./ci/report.mjs";
assert.equal(matrix.length, 24);
assert.equal(new Set(matrix.map((r) => r.route + r.layout + r.build)).size, 24);
assert.deepEqual(
  new Set(Object.keys(fixtures)),
  new Set(matrix.map((r) => r.route)),
);
const checks = matrix.map((entry) => {
  const f = fixtures[entry.route];
  const log = {
    ...entry,
    expected: f.expected,
    attempt: 1,
    errors: [],
    outcome: entry.build === "buggy" ? "Reproduced" : "Not reproduced",
    frames: f.steps.map(([, step, s]) => ({
      step,
      actual: s || entry.expected,
    })),
    bindings: f.steps
      .slice(1)
      .map(([key]) => ({
        key,
        method: entry.layout === "classic" ? "matched" : "healed",
      })),
  };
  for (const change of [
    { errors: ["timeout"] },
    { frames: [] },
    { bindings: [] },
    { attempt: 2 },
    { outcome: "Inconclusive" },
    {
      frames: [
        ...log.frames.slice(0, -1),
        { ...log.frames.at(-1), actual: "wrong" },
      ],
    },
    { frames: [{ ...log.frames[0], actual: "wrong" }, ...log.frames.slice(1)] },
  ])
    assert.equal(evaluate(entry, { ...log, ...change }).passed, false);
  assert.equal(evaluate(entry, null).passed, false);
  return evaluate(entry, log);
});
const sha = "a".repeat(40);
const report = {
  schema: 1,
  sha,
  run: "123",
  attempt: "1",
  version: "2.2.0",
  finished: new Date().toISOString(),
  checks,
};
assert.ok(validateSnapshot(report, report.version, sha));
for (const patch of [
  { version: "other" },
  { sha: "b".repeat(40) },
  { run: "bad" },
  { checks: checks.slice(1) },
  { checks: checks.map((r) => checks[0]) },
  { checks: checks.map((r) => ({ ...r, passed: false })) },
])
  assert.equal(
    validateSnapshot({ ...report, ...patch }, report.version, sha),
    false,
  );
assert.match(summary(checks), /24\/24/);
assert.match(
  junit([...checks, { ...checks[0], passed: false, reason: "a & b" }]),
  /failures="1".*a &amp; b/s,
);
console.log(
  "Regression gates reject stale, incomplete, ambiguous and mismatched runs",
);
