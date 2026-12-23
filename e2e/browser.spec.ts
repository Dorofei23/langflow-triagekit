import { test, expect } from "@playwright/test";
import { readFile } from "node:fs/promises";
test("Browser agent captures real actions, evidence and a clean rerun", async ({
  page,
}) => {
  await page.goto("/?demo=browser");
  const click = (name: string) =>
    page.getByRole("button", { name, exact: true }).click();
  await expect(page.locator("iframe")).toHaveCount(0);
  await click("Analyze & test");
  const lab = page.locator(".lab");
  await expect(lab.locator("h2")).toHaveText("Reproduced", { timeout: 15000 });
  await expect(lab).toContainText("2 records");
  await expect(lab.locator("img")).toHaveCount(2);
  if (process.env.CAPTURE)
    await page.screenshot({
      animations: "disabled",
      path: "docs/browser.png",
      fullPage: true,
    });
  const get = async (name: string) => {
    const d = page.waitForEvent("download");
    await click(name);
    return readFile(await (await d).path(), "utf8");
  };
  const data = JSON.parse(await get("Evidence JSON"));
  expect(data.frames[0].actual).toBe("0 records");
  expect(data.frames[1].png).toMatch(/^data:image\/png;base64,/);
  expect(data.frames[1].png).not.toBe(data.frames[0].png);
  expect(await get("Playwright test")).toContain("dblclick()");
  await click("Test fixed build");
  await expect(lab.locator("h2")).toHaveText("Not reproduced", {
    timeout: 15000,
  });
  await expect(lab).toContainText("Previous build A");
  await expect(lab.locator(".observed")).toHaveText(/Observed1 record/);
  await click("History");
  await page.locator(".history button").first().click();
  await expect(lab.locator("h2")).toHaveText("Not reproduced");
  await click("Run again");
  await click("Stop");
  await expect(lab.locator("h2")).toHaveText("Inconclusive");
  await expect(lab).toContainText("Stopped by user");
});
test("Browser agent rejects unknown scenarios and respects manual launch", async ({
  page,
}) => {
  await page.goto("/?demo=browser");
  await page
    .getByLabel("Issue report", { exact: true })
    .fill("The screen looks strange.");
  await page.getByRole("button", { name: "Analyze & test" }).click();
  await expect(page.getByText(/Nothing was executed/)).toBeVisible();
  await expect(page.locator("iframe")).toHaveCount(0);
  await page.goto("/?demo=workspace");
  await page.getByRole("button", { name: "Duplicate save" }).click();
  await page.getByRole("button", { name: "Generate test plan" }).click();
  await expect(
    page.getByRole("button", { name: "Run in sandbox" }),
  ).toBeVisible();
  await expect(page.locator(".lab h2")).toHaveCount(0);
});
test("Browser agent verifies every other fixture on mobile", async ({
  page,
}) => {
  await page.setViewportSize({ width: 375, height: 820 });
  for (const name of [
    "Lost scroll",
    "Sync",
    "Deep link",
    "Keyboard",
    "Offline edits",
  ]) {
    await page.goto("/?demo=browser");
    await page.getByRole("button", { name: "More examples" }).click();
    await page.getByRole("button", { name, exact: true }).click();
    await page.getByRole("button", { name: "Analyze & test" }).click();
    await expect(page.locator(".lab h2"), name).toHaveText("Reproduced", {
      timeout: 12000,
    });
    await page.getByRole("button", { name: "Test fixed build" }).click();
    await expect(page.locator(".lab h2"), name).toHaveText("Not reproduced", {
      timeout: 12000,
    });
    expect(
      await page.locator("body").evaluate((e) => e.scrollWidth),
    ).toBeLessThanOrEqual(375);
  }
});
