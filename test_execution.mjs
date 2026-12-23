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
import { candidates, bind } from "./web/healing.ts";
const role = "button",
  changed = { id: "commit", name: "Save note", role };
const match = (controls, choice) => bind("SAVE-03", "save", controls, choice);
assert.equal(match([changed]).method, "healed");
assert.equal(match([changed, { ...changed, id: "save" }]).method, "matched");
const two = [changed, { ...changed, id: "store", name: "Store note" }];
assert.throws(() => match(two), /Confirmation/);
assert.throws(() => match(two, "old"));
assert.equal(match(two, "commit").method, "confirmed");
for (const controls of [
  [],
  [changed, changed],
  [{ ...changed, role: "textbox" }],
  [{ ...changed, name: "Delete note" }],
  [{ ...changed, id: "../foo" }],
])
  assert.throws(() => match(controls));
assert.equal(candidates("QUEUE-06", "save", [changed]).length, 0);
assert.throws(() => target("NAV-01", "fixed", "ambiguous"));
assert.throws(() => target("SAVE-03", "buggy", "missing"));
assert.throws(() => replay("SAVE-03", "fixed", "updated", []));
console.log(
  "Ambiguity, changed role, unknown label, stale choice and invalid layout guards passed",
);
