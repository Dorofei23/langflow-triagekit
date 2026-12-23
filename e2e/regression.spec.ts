import { test, expect } from "@playwright/test";
import { readFile } from "node:fs/promises";
test.beforeEach(async ({ page }) => {
  await page.goto("/?demo=review");
});
test("Manual regression tracks retests, snapshots and revoked approval", async ({
  page,
}) => {
  const btn = (name: string) => page.getByRole("button", { name, exact: true });
  await page
    .getByLabel("Reproduction steps")
    .fill("Tap Save twice over slow Wi-Fi.");
  await page.getByLabel("Review note").fill("Verified");
  await btn("Approve for testing").click();
  await btn("Manual runs · 0").click();
  await expect(btn("Start manual run")).toBeDisabled();
  await page.getByLabel("Build identifier").fill("Sample 2.4");
  await page.getByLabel("Device and OS").fill("Demo device · Android");
  await btn("Start manual run").click();
  await expect(btn("Record passed")).toBeDisabled();
  const actual = page.getByLabel("Observed result");
  await actual.fill("Sample observation · Two records appeared");
  await btn("Record failed").click();
  await expect(btn("1 Failed")).toBeVisible();
  if (process.env.RUN_CAPTURE)
    await page.screenshot({
      animations: "disabled",
      path: "docs/regression.png",
      fullPage: true,
    });
  await actual.fill("Sample retest · One record");
  await btn("Record passed").click();
  await expect(btn("1 Passed")).toBeVisible();
  await btn("0 Failed").click();
  await expect(actual).not.toBeVisible();
  await btn("Show all").click();
  const file = page.waitForEvent("download");
  await btn("Run JSON").click();
  const json = JSON.parse(await readFile(await (await file).path(), "utf8"));
  expect(json.cycle.cases[0].attempts).toHaveLength(2);
  expect(json.counts.Passed).toBe(1);
  await btn("Plans · 1").click();
  await btn("Reopen review").click();
  await btn("Manual runs · 1").click();
  await expect(page.getByText(/Approval changed/)).toBeVisible();
  await expect(actual).toHaveCount(0);
  await expect(page.getByText(/Sample retest/)).toBeVisible();
  await page.setViewportSize({ width: 375, height: 812 });
  expect(
    await page.locator("body").evaluate((e) => e.scrollWidth),
  ).toBeLessThanOrEqual(375);
});
test("Manual regression imports review JSON as pending and rejects invalid files", async ({
  page,
}) => {
  const btn = (name: string) => page.getByRole("button", { name, exact: true });
  await page
    .getByLabel("Reproduction steps")
    .fill("Tap Save twice over slow Wi-Fi.");
  await page.getByLabel("Review note").fill("Sample");
  await btn("Approve for testing").click();
  const file = page.waitForEvent("download");
  await btn("Review JSON").click();
  const path = await (await file).path();
  await page.reload();
  const input = page.getByLabel("Select review JSON");
  await input.setInputFiles({
    name: "invalid.json",
    mimeType: "application/json",
    buffer: Buffer.from("{}"),
  });
  await expect(page.getByText(/Choose a valid Review/)).toBeVisible();
  await input.setInputFiles(path);
  await expect(page.getByText(/Imported as pending/)).toBeVisible();
  await expect(page.getByRole("heading", { name: "Plan #2" })).toBeVisible();
  await expect(btn("Approved plan")).toHaveCount(0);
  await btn("Manual runs · 0").click();
  await expect(page.getByText(/Approve a plan in Review/)).toBeVisible();
});
