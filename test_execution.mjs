import assert from "node:assert/strict";
import {
  fixtures,
  fixtureFor,
  verdict,
  target,
  replay,
} from "./web/execution.ts";
import { readFileSync } from "node:fs";
const catalog = JSON.parse(readFileSync("web/catalog.json"));
assert.deepEqual(
  Object.keys(fixtures).sort(),
  catalog.books.map((b) => b.id).sort(),
);
for (const [id, f] of Object.entries(fixtures)) {
  const initial = f.steps.slice(0, -1).map((s) => s[2]);
  assert.equal(verdict(f, initial), "Inconclusive");
  assert.equal(verdict(f, [...initial, f.failure]), "Reproduced");
  assert.equal(verdict(f, [...initial, f.expected]), "Not reproduced");
  assert.equal(verdict(f, [...initial, "missing"]), "Inconclusive");
  assert.equal(
    verdict(f, ["wrong", ...initial.slice(1), f.failure]),
    "Inconclusive",
  );
  assert.match(replay(id, "fixed"), /build=fixed/);
  assert.throws(() => target(id, "other"));
}
for (const unknown of [
  "CUSTOM",
  "constructor",
  "__proto__",
  "https://example.org",
  "SAVE-03&build=fixed",
]) {
  assert.equal(fixtureFor(unknown), undefined);
  assert.throws(() => target(unknown, "buggy"));
}
console.log(
  "Six sandbox contracts, intermediate states and unknown route guards passed",
);
