import { test, expect } from "@playwright/test";
import { readFile } from "node:fs/promises";
test("Review desk records a revision and invalidates approval", async ({
  page,
}) => {
  await page.goto("/?demo=review");
  expect(
    await page.locator("body").evaluate((e) => e.scrollWidth),
  ).toBeLessThanOrEqual(1440);
  const button = (name: string) =>
    page.getByRole("button", { name, exact: true });
  const note = page.getByLabel("Review note");
  await note.fill("Unsupported timing");
  await expect(button("Approve for testing")).toBeDisabled();
  if (process.env.REVIEW_CAPTURE)
    await page.screenshot({ animations: "disabled", path: "docs/review.png" });
  await button("Request changes").click();
  await button("Reopen review").click();
  await page
    .getByLabel("Reproduction steps")
    .fill("Tap Save twice over slow Wi-Fi.");
  await note.fill("Verified the pass condition.");
  await button("Approve for testing").click();
  await page.getByRole("button", { name: /^(More|Developer tools)$/ }).click();
  await button("Observability").click();
  await page.getByRole("button", { name: /^(More|Developer tools)$/ }).click();
  await button("Review").click();
  const file = page.waitForEvent("download");
  await button("Approved plan").click();
  const text = await readFile(await (await file).path(), "utf8");
  expect(text).toContain("slow Wi-Fi");
  expect(text).not.toContain("2 seconds");
  await button("Reopen review").click();
  await expect(button("Approved plan")).toHaveCount(0);
  await expect(page.locator(".desk details")).toHaveCount(4);
  await page.setViewportSize({ width: 375, height: 812 });
  expect(
    await page.locator("body").evaluate((e) => e.scrollWidth),
  ).toBeLessThanOrEqual(375);
});
test("Review desk receives an agent plan", async ({ page }) => {
  await page.goto("/?demo=agents");
  await page.getByRole("button", { name: "Run team" }).click();
  await page.getByRole("button", { name: "Review plan" }).click();
  await expect(page.getByLabel("Expected result")).toHaveValue(/one record/);
  await expect(
    page.getByRole("heading", { name: "Review queue" }),
  ).toBeVisible();
});
