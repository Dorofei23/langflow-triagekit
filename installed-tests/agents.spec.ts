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
    return r.fulfill({
      json: { ...replies[role], _usage: { input: 100, output: 10 } },
    });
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
  await page.getByRole("button", { name: /^(More|Developer tools)$/ }).click();
  await page
    .getByRole("button", { name: "Observability", exact: true })
    .click();
  await expect(page.locator(".usage strong")).toHaveText("660");
  await page.getByLabel("Input price").fill("1");
  await page.getByLabel("Output price").fill("2");
  await expect(page.getByText("Estimated USD 0.000720")).toBeVisible();
});
test("Opt-in judge scores the installed team and keeps the answer on failure", async ({
  page,
}) => {
  await page.route("**/api/status", (r) =>
    r.fulfill({ json: { team: "", ai: true, semantic: true } }),
  );
  let calls = 0;
  await page.route("**/api/agent", (r) => {
    const { role, payload } = r.request().postDataJSON();
    expect(role).toBe("Judge");
    expect(JSON.parse(payload)).not.toHaveProperty("verdict");
    calls++;
    if (calls > 2) return r.fulfill({ status: 502 });
    return r.fulfill({
      json: {
        relevance: "Pass",
        grounding: calls === 1 ? "Pass" : "Fail",
        testability: "Pass",
        reason: "Compare record count.",
        next: "Observe one persisted record.",
        _usage: { input: 40, output: 10 },
      },
    });
  });
  await page.goto("/?demo=judge");
  const judge = page.getByLabel("Auto-score with LLM judge");
  await expect(judge).not.toBeChecked();
  await judge.check();
  const run = page.getByRole("button", { name: "Run team" });
  await run.click();
  await expect(page.locator(".judgeTabs")).toContainText("Final plan · 6/6", {
    timeout: 60000,
  });
  await expect(page.locator(".judgeTabs")).toContainText("First draft · 4/6");
  await run.click();
  await expect(page.locator(".judgeCard")).toContainText("unavailable");
  await expect(page.locator(".teamResult")).toBeVisible();
  await page.getByRole("button", { name: /^(More|Developer tools)$/ }).click();
  await page
    .getByRole("navigation")
    .getByRole("button", { name: "Observability" })
    .click();
  await expect(page.locator(".judgeCard")).toContainText("1 of 2 scored");
  await expect(page.locator(".usage strong")).toHaveText("100");
});
