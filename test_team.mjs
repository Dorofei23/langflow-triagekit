import assert from "node:assert/strict";
import { runTeam, validate } from "./web/team.ts";
const report = "Save created a duplicate record on slow Wi-Fi.";
const base = {
  report,
  engine: "test",
  signal: new AbortController().signal,
  gate: async () => {},
  update: () => {},
  lookup: async () => ({
    similar: [],
    draft: "Test plan",
    semantic: [],
    book: {
      id: "SAVE-03",
      title: "Duplicate submission",
      check: "One record persists.",
    },
    sources: [{ name: "policy", loc: "§1", text: "Show one confirmation." }],
  }),
};
let calls = [],
  snapshots = [];
const result = await runTeam({
  ...base,
  update: (events) => snapshots.push(events),
  think: async (role, input) => {
    calls.push(role);
    switch (role) {
      case "Supervisor":
        return { decision: "investigate", brief: "Check submission count." };
      case "Investigator":
        assert.equal(input.objective, "Check submission count.");
        return { finding: "Possible double submit", risk: "Check retries" };
      case "QA Engineer":
        assert.equal(input.finding, "Possible double submit");
        if (input.previous) {
          assert.equal(input.feedback, "Check the record count");
          assert.equal(input.previous[1], "One record exists");
          return { steps: "Tap Save twice", check: "One record persists" };
        }
        return { steps: "Tap Save twice", check: "One record exists" };
      case "Critic":
        return { decision: "revise", feedback: "Check the record count" };
    }
  },
});
assert.deepEqual(calls, [
  "Supervisor",
  "Investigator",
  "QA Engineer",
  "Critic",
  "QA Engineer",
  "Critic",
]);
assert.equal(result.verdict, "Review required");
assert.equal(result.plan.check, "One record persists");
assert.equal(snapshots.length, 14);
assert.equal(snapshots[0][0].ms, undefined);
assert.equal(snapshots[1][0].to, "Investigator");
assert.throws(() =>
  validate({ decision: ["accept", "revise"] }, { decision: "unknown" }),
);
const clarify = await runTeam({
  ...base,
  lookup: () => assert.fail("No tool call expected"),
  think: async () => ({ decision: "clarify", brief: "Which action?" }),
});
assert.equal(clarify.verdict, "Clarify");
const controller = new AbortController();
await assert.rejects(
  runTeam({
    ...base,
    signal: controller.signal,
    gate: async () => controller.abort(),
    lookup: () => assert.fail("Cancelled"),
  }),
  { name: "AbortError" },
);
for (const [check, expected] of [
  ["Exactly one record, the second record, persists", "Review required"],
  ["1. Exactly one record persists", "Ready for review"],
]) {
  const run = await runTeam({
    ...base,
    think: async (role) =>
      ({
        Supervisor: { brief: "Check duplicate saves", decision: "investigate" },
        Investigator: { finding: "Repeated save", risk: "Network retries" },
        "QA Engineer": { steps: "Tap Save twice", check },
        Critic: { decision: "accept", feedback: "Check records" },
      })[role],
  });
  assert.equal(run.verdict, expected);
}
