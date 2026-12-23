import { test, expect } from "@playwright/test";
import { readFile } from "node:fs/promises";
test.beforeEach(async ({ page }) => {
  page.on("pageerror", (e) => console.log(e.message));
  await page.goto("/?demo=agents");
});
test("Agent network exposes a revision and export", async ({ page }) => {
  await page.getByRole("button", { name: "Run team" }).click();
  await expect(
    page.getByRole("heading", { name: "Ready for review" }),
  ).toBeVisible();
  await expect(page.locator(".timeline button")).toHaveCount(7);
  await page.locator(".timeline button").nth(3).click();
  await expect(page.locator(".turnInfo")).toContainText(
    "Remove unsupported numbers",
  );
  if (process.env.CAPTURE)
    await page.screenshot({
      animations: "disabled",
      path: "docs/agents.png",
      fullPage: true,
    });
  await page.getByRole("button", { name: "Replay", exact: true }).click();
  await expect(page.getByText("Turn 1 / 7")).toBeVisible();
  await page.getByRole("button", { name: "Stop replay" }).click();
  const download = page.waitForEvent("download");
  await page.getByText("Trace .json").click();
  const trace = JSON.parse(
    await readFile(await (await download).path(), "utf8"),
  );
  expect(trace.events[3].to).toBe("QA Engineer");
  expect(trace.events[4].round).toBe(2);
  expect(trace.plan.steps).not.toContain("2 seconds");
  expect(trace.events.every((e: { ms: number }) => e.ms >= 0)).toBeTruthy();
  await page
    .getByLabel("Agent report")
    .fill("Resolved: Save twice duplicated drafts");
  await page.getByRole("button", { name: "Run team" }).click();
  await expect(page.getByRole("heading", { name: "Clarify" })).toBeVisible();
  await expect(page.locator(".timeline button")).toHaveCount(1);
});
test("Agent network pauses and cancels on mobile", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.getByLabel("Pause at each handoff").check();
  await page.getByRole("button", { name: "Run team" }).click();
  await expect(page.getByText("Paused", { exact: true })).toBeVisible();
  await expect(page.locator(".timeline button")).toHaveCount(1);
  await page.getByRole("button", { name: "Next handoff" }).click();
  await expect(page.locator(".timeline button")).toHaveCount(2);
  await page.getByRole("button", { name: "Stop", exact: true }).click();
  await expect(page.getByRole("alert")).toContainText("Run stopped");
  await expect(page.getByRole("button", { name: "Run team" })).toBeEnabled();
  expect(
    await page.locator("body").evaluate((e) => e.scrollWidth),
  ).toBeLessThanOrEqual(375);
});
test("Local Qwen team exchanges model outputs", async ({ page }) => {
  test.setTimeout(540000);
  await page.getByLabel("Auto-score with LLM judge").check();
  await page.getByRole("button", { name: "Qwen AI" }).click();
  await page.getByRole("button", { name: "Run team" }).click();
  await expect(page.locator(".teamResult,[role=alert]")).toBeVisible({
    timeout: 510000,
  });
  console.log(await page.locator(".teamResult,[role=alert]").innerText());
  await expect(page.locator(".teamResult")).toContainText("Expected");
  await expect(page.locator(".judgeCard")).toBeVisible({ timeout: 240000 });
  await expect(page.locator(".judgeLine")).toHaveCount(3);
  const count = await page.locator(".timeline button").count();
  expect([5, 7]).toContain(count);
  await page.getByRole("button", { name: /^(More|Developer tools)$/ }).click();
  await page
    .getByRole("button", { name: "Observability", exact: true })
    .click();
  await expect(page.getByText("Session · 1")).toBeVisible();
  await expect(page.locator(".usage strong")).not.toHaveText("—");
  await expect(page.getByText(/metered calls/).first()).toBeVisible();
});
