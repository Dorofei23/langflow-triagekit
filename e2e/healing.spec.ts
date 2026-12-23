import { test, expect, type Page } from "@playwright/test";
import { readFile } from "node:fs/promises";
const click = (page: Page, name: string) =>
  page.getByRole("button", { name, exact: true }).click({ timeout: 7000 });
async function begin(page: Page) {
  await page.goto("/?demo=heal");
  await click(page, "Analyze & test");
  await expect(page.locator(".lab h2")).toHaveText("Reproduced", {
    timeout: 15000,
  });
  await expect(page.locator(".repair")).toContainText(
    "Self-healed · save → commit",
  );
}
test("Self-healing preserves assertions, exports and three independent retries", async ({
  page,
}) => {
  await begin(page);
  const get = async (name: string) => {
    const d = page.waitForEvent("download");
    await click(page, name);
    return readFile(await (await d).path(), "utf8");
  };
  const report = JSON.parse(await get("Evidence JSON"));
  expect(report.bindings[0]).toMatchObject({
    key: "save",
    name: "Save note",
    id: "commit",
    method: "healed",
  });
  const spec = await get("Playwright test");
  expect(spec).toContain('getByTestId("commit")');
  expect(spec).toContain('toHaveText("1 record")');
  await page.locator(".repeatLab summary").click();
  if (process.env.CAPTURE)
    await page.screenshot({
      animations: "disabled",
      path: "docs/healing.png",
      fullPage: true,
    });
  await click(page, "Run 3 times");
  await expect(page.locator(".pastRun")).toHaveCount(4, { timeout: 22000 });
  await expect(
    page.locator(".pastRun").filter({ hasText: "2 records" }),
  ).toHaveCount(4);
  await expect(page.locator(".series")).toContainText(
    "Run 3 of 3 · Reproduced / Reproduced / Reproduced",
  );
  await click(page, "Test fixed build");
  await expect(page.locator(".lab h2")).toHaveText("Not reproduced", {
    timeout: 10000,
  });
  await click(page, "History");
  await page.locator(".history button").first().click();
  await page.locator(".repeatLab summary").click();
  await expect(page.locator(".pastRun")).toHaveCount(5);
  await page.locator(".pastRun").last().click();
  await expect(page.locator(".lab h2")).toHaveText("Reproduced");
});
test("Self-healing waits for confirmation and stops without clicking on ambiguity", async ({
  page,
}) => {
  await page.setViewportSize({ width: 375, height: 820 });
  await begin(page);
  const choose = async () => {
    await page.locator(".repeatLab summary").click();
    await page.getByLabel("Replay layout").selectOption("ambiguous");
    await click(page, "Replay once");
    await expect(page.locator(".healPrompt")).toBeVisible({ timeout: 10000 });
  };
  await choose();
  await expect(
    page.frameLocator("iframe").getByTestId("observation"),
  ).toHaveText("0 records");
  await click(page, "Stop");
  await expect(page.locator(".lab h2")).toHaveText("Inconclusive");
  await expect(page.locator(".lab .observed")).toContainText("0 records");
  await choose();
  await click(page, "Save note");
  await expect(page.locator(".repair")).toContainText("Confirmed");
  await expect(page.locator(".lab h2")).toHaveText("Reproduced");
  await click(page, "Run again");
  await expect(page.locator(".healPrompt")).toBeVisible();
  await click(page, "Store note");
  await expect(page.locator(".lab h2")).toHaveText("Inconclusive");
  expect(
    await page.locator("body").evaluate((e) => e.scrollWidth),
  ).toBeLessThanOrEqual(375);
});
