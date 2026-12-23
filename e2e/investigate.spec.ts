import { test, expect } from "@playwright/test";
import { readFile } from "node:fs/promises";
test("MCP investigation links selected evidence to a plan", async ({
  page,
}) => {
  const external: string[] = [];
  page.on("request", (r) => {
    if (/mcp\.linear|mcp\.sentry|api\.githubcopilot|\/api\//.test(r.url()))
      external.push(r.url());
  });
  await page.goto("/?demo=mcp");
  await expect(page.getByText(/Synthetic records · Try/)).toBeVisible();
  for (const key of ["#284", "MOB-42", "ANDROID-17"])
    await expect(
      page.getByLabel("Include " + key, { exact: true }),
    ).toBeChecked();
  await expect(page.getByText(/Both records mention 4.8.0/)).toBeVisible();
  expect(
    await page
      .locator(".connectors form button")
      .evaluate((e) => e.clientHeight),
  ).toBeLessThan(60);
  await expect(page.getByText("Hypothesis · verify")).toBeVisible();
  if (process.env.CAPTURE)
    await page.screenshot({
      animations: "disabled",
      path: "docs/investigation.png",
      fullPage: true,
    });
  await page.getByRole("button", { name: "Generate test plan" }).click();
  await page.getByRole("button", { name: "Evidence", exact: true }).click();
  await expect(page.locator("#result")).toContainText("DuplicateRecordError");
  await expect(page.locator("#result")).not.toContainText("#301");
  const download = page.waitForEvent("download");
  await page.getByLabel("Download QA report").click();
  const text = await readFile(await (await download).path(), "utf8");
  expect(text).toContain("Synthetic investigation records");
  expect(text).toContain("MOB-42");
  expect(text).not.toContain("#301");
  await page.getByRole("button", { name: "Sources", exact: true }).click();
  await expect(page.locator("#result")).toContainText("Sample GitHub");
  expect(external).toEqual([]);
});
test("MCP investigation filters records on mobile", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto("/?demo=workspace");
  await page.getByRole("button", { name: "Duplicate save" }).click();
  await page.getByRole("button", { name: "Options" }).click();
  await page.getByRole("button", { name: /MCP investigation/ }).click();
  await page.getByRole("button", { name: /Sentry/ }).click();
  await page.getByLabel("Search evidence").fill("keyboard");
  await page.getByRole("button", { name: "Search", exact: true }).click();
  await expect(page.getByLabel("Include MOB-31")).toBeVisible();
  await expect(page.getByLabel("Include ANDROID-8")).toHaveCount(0);
  await page.getByLabel("Include MOB-31").check();
  await page.getByLabel("Search evidence").fill("unknown");
  await page.getByRole("button", { name: "Search", exact: true }).click();
  await expect(page.getByText(/No matches/)).toHaveCount(2);
  await expect(page.getByText(/investigation records/)).toHaveCount(0);
  expect(
    await page.locator("body").evaluate((el) => el.scrollWidth),
  ).toBeLessThanOrEqual(375);
});
