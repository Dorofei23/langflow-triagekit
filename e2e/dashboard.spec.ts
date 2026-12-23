import { test, expect } from "@playwright/test";
test.beforeEach(async ({ page }) => {
  page.on("pageerror", (e) => console.log("UI error", e.message));
  page.on("console", (m) => {
    if (m.type() === "error") console.log("Error", m.text().slice(-400));
  });
  await page.goto("/?demo=workspace");
});
test("Analyze, export, inspect, filter and reuse", async ({ page }) => {
  const click = (name: string) =>
    page.getByRole("button", { name, exact: true }).click();
  if (process.env.CAPTURE)
    await page.screenshot({
      animations: "disabled",
      path: "docs/playground.png",
      fullPage: true,
    });
  await click("Duplicate save");
  await click("Generate test plan");
  await expect(
    page.getByRole("heading", { name: "Duplicate submission" }),
  ).toBeVisible();
  await expect(page.locator(".node.done")).toHaveCount(6);
  await click("Tools & code");
  await click("Detox");
  const download = page.waitForEvent("download");
  await click(".e2e.js");
  expect((await download).suggestedFilename()).toBe("SAVE-03.e2e.js");
  await click("Playwright");
  await expect(page.locator("pre")).toContainText("dblclick");
  await page.getByRole("button", { name: /^(More|Developer tools)$/ }).click();
  await click("Workflow");
  await expect(page.locator(".node.done")).toHaveCount(6);
  await page.getByRole("button", { name: /^(More|Developer tools)$/ }).click();
  await click("Evaluations");
  if (process.env.CAPTURE)
    await page.screenshot({
      animations: "disabled",
      path: "docs/evaluations.png",
    });
  await page.getByLabel("Filter runs").selectOption("Misses");
  await expect(
    page
      .locator(".card")
      .filter({ has: page.getByLabel("Filter runs") })
      .locator("details"),
  ).toHaveCount(2);
  await page.getByRole("button", { name: /^(More|Developer tools)$/ }).click();
  await click("Architecture");
  await expect(page.getByText("Execution paths")).toBeVisible();
  await page.getByRole("button", { name: /^(More|Developer tools)$/ }).click();
  await click("Knowledge base");
  await page.getByLabel("Search tickets").fill("MOB-118");
  await expect(page.locator(".ticket")).toHaveCount(1);
  await page.getByText("Try report").click();
  await expect(page.getByLabel("Issue report", { exact: true })).toHaveValue(
    /swipe back/,
  );
  await click("Toggle theme");
  await page.setViewportSize({ width: 375, height: 812 });
  await click("Generate test plan");
  await expect(
    page.getByRole("heading", { name: "Lost scroll position" }),
  ).toBeVisible();
  expect(
    await page.locator("body").evaluate((el) => el.scrollWidth),
  ).toBeLessThanOrEqual(375);
});
test("Read screenshot locally", async ({ page }) => {
  const image = await page
    .getByRole("heading", { name: /Describe the bug/ })
    .screenshot({ animations: "disabled" });
  await page.locator("input[accept^=image]").setInputFiles({
    name: "report.png",
    mimeType: "image/png",
    buffer: image,
  });
  await expect(page.getByLabel("Extracted text")).toHaveValue(/bug|describe/i, {
    timeout: 25000,
  });
});
test("Qwen drafts an unknown issue", async ({ page }) => {
  await page
    .getByLabel("Issue report", { exact: true })
    .fill(
      "On Android the app crashes when I select a large photo for my avatar.",
    );
  await page.getByRole("button", { name: "Options" }).click();
  await page.getByRole("button", { name: "Qwen AI" }).click();
  await page.getByRole("button", { name: "Generate test plan" }).click();
  await expect(page.locator("#result,[role=alert]")).toBeVisible({
    timeout: 135000,
  });
  console.log(await page.locator("#result,[role=alert]").innerText());
  await expect(page.locator("#result")).toContainText("CUSTOM");
});
