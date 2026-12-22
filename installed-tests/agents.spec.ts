import { test, expect } from "@playwright/test";
test("Agents run the installed graph and revise an invalid proposal", async ({
  page,
}) => {
  const calls: string[] = [];
  await page.route("**/api/status", (r) =>
    r.fulfill({ json: { team: "", ai: true, semantic: true } }),
  );
  await page.route("**/api/agent", (r) => {
    const { role, payload } = r.request().postDataJSON();
    calls.push(role);
    const input = JSON.parse(payload);
    if (role === "Investigator")
      expect(input.playbook).toBe("Duplicate submission");
    const replies: Record<string, object> = {
      Supervisor: { decision: "investigate", brief: "Verify record count" },
      Investigator: {
        finding: "Possible duplicate",
        risk: "Check request retries",
      },
      "QA Engineer": input.feedback
        ? { steps: "Tap Save twice", check: "One record persists" }
        : { steps: "Tap Save twice", check: "2. Tap Save twice" },
      Critic: { decision: "accept", feedback: "Check one record" },
    };
    return r.fulfill({ json: replies[role] });
  });
  await page.goto("/?demo=agents");
  await page.getByRole("button", { name: "OpenAI" }).click();
  const graph = page.waitForResponse("**/api/triage");
  await page.getByRole("button", { name: "Run team" }).click();
  expect((await graph).request().postDataJSON().ai).toBe(false);
  await expect(page.locator(".teamResult")).toContainText(
    "One record persists",
    { timeout: 60000 },
  );
  expect(calls).toEqual([
    "Supervisor",
    "Investigator",
    "QA Engineer",
    "Critic",
    "QA Engineer",
    "Critic",
  ]);
});
