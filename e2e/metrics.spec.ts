import { test, expect } from "@playwright/test";
import { readFile } from "node:fs/promises";
test.beforeEach(async ({ page }) => {
  await page.goto("/?demo=metrics");
});
test("Observability benchmark filters, rerun and export", async ({ page }) => {
  const click = (name: string) =>
    page.getByRole("button", { name, exact: true }).click();
  await expect(page.locator(".kpi").first()).toContainText("80%");
  await expect(page.locator(".cells button")).toHaveCount(30);
  if (process.env.CAPTURE)
    await page.screenshot({ animations: "disabled", path: "docs/metrics.png" });
  await click("RU");
  await expect(page.locator(".cells button")).toHaveCount(15);
  await page.getByLabel("Retrieval depth").selectOption("1");
  await expect(page.getByText("Recall@1").first()).toBeVisible();
  await click("Inspect case 2");
  await expect(page.locator("#bench-1")).toContainText("NAV-A");
  await click("All");
  await click("Keyword");
  await click("Run benchmark");
  await expect(page.getByText(/Keyword · Browser run/)).toBeVisible({
    timeout: 30000,
  });
  await page.getByLabel("Case filter").selectOption("All errors");
  expect(await page.locator(".obsRow").count()).toBeGreaterThan(0);
  const pending = page.waitForEvent("download");
  await click("Export JSON");
  const data = JSON.parse(await readFile(await (await pending).path(), "utf8"));
  expect(data.rows.length).toBe(30);
  expect(data.k).toBe(1);
  expect(data.origins.lexical).toBe("Browser run");
  await page.setViewportSize({ width: 375, height: 812 });
  expect(
    await page.locator("body").evaluate((e) => e.scrollWidth),
  ).toBeLessThanOrEqual(375);
});
test("Observability records real runs, ratings and sanitized session data", async ({
  page,
}) => {
  const click = (name: string) =>
    page.getByRole("button", { name, exact: true }).click();
  await click("Session · 0");
  await click("Run 4 samples");
  await expect(page.getByText("Session · 4")).toBeVisible({ timeout: 20000 });
  await page.locator(".rowBtn:visible").first().click();
  await click("Useful");
  await expect(page.locator(".kpi").last()).toContainText("100%");
  if (process.env.CAPTURE)
    await page.screenshot({ animations: "disabled", path: "docs/session.png" });
  await page.getByLabel("Filter engine").selectOption("Rules");
  await expect(page.locator(".rowBtn:visible")).toHaveCount(1);
  const pending = page.waitForEvent("download");
  await click("Export session");
  const data = JSON.parse(await readFile(await (await pending).path(), "utf8"));
  expect(data.runs[0].rating).toBe("Useful");
  expect(data.runs[0].origin).toBe("Agents");
  expect(data.runs[0].spans.length).toBeGreaterThan(2);
  expect(data.runs[0]).not.toHaveProperty("report");
  await click("Clear session metrics");
  await click("More");
  await page
    .getByRole("navigation")
    .getByRole("button", { name: "Workspace" })
    .click();
  await page
    .getByLabel("Issue report", { exact: true })
    .fill("Save twice created two records for PRIVATE123");
  await click("Generate test plan");
  await expect(page.locator("#result")).toBeVisible();
  await page.getByRole("button", { name: /^(More|Developer tools)$/ }).click();
  await click("Observability");
  await expect(page.getByText("Session · 1")).toBeVisible();
  const file = page.waitForEvent("download");
  await click("Export session");
  expect(await readFile(await (await file).path(), "utf8")).not.toContain(
    "PRIVATE123",
  );
});
test("Hybrid benchmark replays with real MiniLM", async ({ page }) => {
  test.setTimeout(180000);
  await page.getByRole("button", { name: "Run benchmark" }).click();
  await expect(page.getByText(/Hybrid · Browser run/)).toBeVisible({
    timeout: 170000,
  });
  await expect(page.locator(".kpi").nth(1)).toContainText("sources found");
});
