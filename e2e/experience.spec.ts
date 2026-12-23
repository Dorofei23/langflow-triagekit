import { test, expect } from "@playwright/test";
import { readFile } from "node:fs/promises";
test("Experience runs both builds in one click and exports observed evidence", async ({
  page,
}) => {
  const builds: string[] = [];
  page.on("request", (r) => {
    if (r.url().includes("lab.html"))
      builds.push(new URL(r.url()).searchParams.get("build")!);
  });
  await page.goto("/");
  const click = (name: string) =>
    page.getByRole("button", { name, exact: true }).click({ timeout: 8000 });
  await expect(
    page.getByRole("heading", { name: /Turn a bug report/ }),
  ).toBeVisible();
  await click("Pause preview");
  await click("Report");
  await page.waitForTimeout(450);
  if (process.env.CAPTURE)
    await page.screenshot({
      animations: "disabled",
      path: "docs/home.png",
      fullPage: true,
    });
  await click("Verify");
  await expect(page.locator(".scene")).toContainText("1 record");
  expect(builds).toEqual([]);
  await click("Try live demo");
  await expect(page.locator(".live23 h1")).toHaveText("The fix worked.", {
    timeout: 26000,
  });
  expect(builds).toEqual(["buggy", "fixed"]);
  await expect(page.locator(".duo23 strong")).toHaveText([
    "2 records",
    "1 record",
  ]);
  await expect(page.locator(".duo23 img")).toHaveCount(2);
  await page.waitForTimeout(650);
  if (process.env.CAPTURE)
    await page.screenshot({
      animations: "disabled",
      path: "docs/comparison.png",
      fullPage: true,
    });
  await page.getByText("Test plan and downloads").click();
  const file = page.waitForEvent("download");
  await click("Evidence JSON");
  const data = JSON.parse(await readFile(await (await file).path(), "utf8"));
  expect(data.map((r: any) => r.outcome)).toEqual([
    "Reproduced",
    "Not reproduced",
  ]);
  await click("Try your own report");
  await expect(page.getByLabel("Issue report", { exact: true })).toBeEmpty();
  await click("Home");
  await click("Use my own report");
  await page
    .getByLabel("Issue report", { exact: true })
    .fill("Keyboard covers Save");
  await click("Generate test plan");
  await expect(page.getByRole("button", { name: "Copy report" })).toBeVisible();
  await expect(page.locator("#result")).toContainText("INPUT-05");
});
test("Experience handles reduced motion, role examples and cancellation on mobile", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.setViewportSize({ width: 375, height: 810 });
  await page.goto("/");
  await expect(
    page.getByRole("button", { name: "Play preview" }),
  ).toBeVisible();
  if (process.env.CAPTURE)
    await page.screenshot({
      animations: "disabled",
      path: "docs/home-mobile.png",
      fullPage: true,
    });
  const fit = async () =>
    expect(
      await page.locator("body").evaluate((e) => e.scrollWidth),
    ).toBeLessThanOrEqual(375);
  await fit();
  await page.getByRole("button", { name: "Try live demo" }).click();
  await page
    .getByRole("button", { name: "Stop", exact: true })
    .click({ timeout: 15000 });
  await expect(page.locator(".live23 h1")).toHaveText("Check incomplete");
  await fit();
  await page.getByRole("button", { name: "Back to home" }).click();
  await page.getByRole("button", { name: /QA engineer/ }).click();
  await expect(page.getByLabel("Issue report", { exact: true })).toHaveValue(
    /Offline edits/,
  );
  await expect(
    page.getByRole("button", { name: "Analyze & test" }),
  ).toBeVisible();
  await fit();
});

test("Experience plays the walkthrough on demand", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: /Watch the walkthrough/ }).click();
  const video = page.locator("video");
  await expect
    .poll(() => video.evaluate((v) => v.currentTime), { timeout: 14000 })
    .toBeGreaterThan(0.1);
  expect(await video.evaluate((v) => v.duration)).toBeGreaterThan(29);
  await page.getByRole("button", { name: "Close video" }).click();
  await expect(video).not.toBeVisible();
  await expect.poll(() => video.evaluate((v) => v.paused)).toBe(true);
});
