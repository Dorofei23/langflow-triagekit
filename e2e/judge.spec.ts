import { test, expect } from "@playwright/test";
import { readFile } from "node:fs/promises";
test.beforeEach(async ({ page }) => {
  await page.goto("/?demo=judge");
});
test("Judge controls and mobile layout", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  const toggle = page.getByLabel("Auto-score with LLM judge");
  await expect(toggle).toBeChecked();
  await expect(page.getByText("Recorded example")).toBeVisible();
  await expect(page.locator(".judgeRule")).toContainText("unsupported numbers");
  expect(
    await page.locator("body").evaluate((e) => e.scrollWidth),
  ).toBeLessThanOrEqual(375);
  await page.getByRole("button", { name: /Final plan/ }).click();
  await expect(page.locator(".judgeRule")).toHaveCount(0);
  await page
    .getByLabel("Agent report")
    .fill("Tapping Save twice created two records on a slow connection.");
  await toggle.uncheck();
  await toggle.check();
  await expect(page.locator(".judgeIntro")).toBeVisible();
  await toggle.uncheck();
  await page.getByRole("button", { name: "Run team" }).click();
  await expect(page.locator(".teamResult")).toBeVisible();
  await expect(page.locator(".judgeCard")).toHaveCount(0);
  expect(
    await page.locator("body").evaluate((e) => e.scrollWidth),
  ).toBeLessThanOrEqual(375);
});
test("Qwen judge grades both drafts and exports private metrics", async ({
  page,
}) => {
  test.setTimeout(360000);
  await page.getByRole("button", { name: "Run team" }).click();
  await expect(page.locator(".judgeCard:not(:has(.recorded))")).toBeVisible({
    timeout: 330000,
  });
  console.log(await page.locator(".judgeCard").innerText());
  await expect(page.locator(".judgeLine")).toHaveCount(3);
  await expect(page.locator(".judgeTabs button")).toHaveCount(2);
  if (process.env.CAPTURE)
    await page.screenshot({ animations: "disabled", path: "docs/judge.png" });
  await page.getByRole("button", { name: /First draft/ }).click();
  await expect(page.locator(".judgeRule")).toContainText(
    "Remove unsupported numbers",
  );
  const file = page.waitForEvent("download");
  await page.getByText("Scores .json").click();
  const data = JSON.parse(await readFile(await (await file).path(), "utf8"));
  console.log(JSON.stringify(data));
  expect(data.status).toBe("Scored");
  expect(data.results[0].model).toContain("Qwen");
  await page.setViewportSize({ width: 375, height: 812 });
  expect(
    await page.locator("body").evaluate((e) => e.scrollWidth),
  ).toBeLessThanOrEqual(375);
  await page.getByRole("button", { name: /^(More|Developer tools)$/ }).click();
  await page
    .getByRole("navigation")
    .getByRole("button", { name: "Observability" })
    .click();
  await expect(page.getByText("LLM judge · Final answers")).toBeVisible();
  const session = page.waitForEvent("download");
  await page.getByText("Export session").click();
  const row = JSON.parse(await readFile(await (await session).path(), "utf8"))
    .runs[0];
  expect(row.judge.results[0].score).toBe(data.results[0].score);
  expect(row.judge.results[0]).not.toHaveProperty("reason");
  expect(row.usage).toHaveLength(2);
});
