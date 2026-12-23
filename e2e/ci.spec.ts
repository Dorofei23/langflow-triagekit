import { test, expect } from "@playwright/test";
import { readFile } from "node:fs/promises";
test("CI snapshot shows the verified matrix and starts an opt-in retest", async ({
  page,
}) => {
  await page.goto("/?demo=ci");
  const view = page.locator(".ciView");
  await expect(view.locator("summary")).toContainText("24/24 checks passed");
  await expect(view.locator("button.ciGrid")).toHaveCount(6);
  const save = page.getByRole("button", { name: "Try Duplicate submission" });
  await expect(save).toContainText("2 records");
  if (process.env.CAPTURE)
    await page.screenshot({
      animations: "disabled",
      path: "docs/ci.png",
      fullPage: true,
    });
  const pending = page.waitForEvent("download");
  await view.getByText("Report JSON").click();
  const report = JSON.parse(
    await readFile(await (await pending).path(), "utf8"),
  );
  expect(report.checks).toHaveLength(24);
  if (process.env.GITHUB_SHA || process.env.EXPECT_VERSION) {
    expect(report.sha).toMatch(/^[0-9a-f]{40}$/);
    if (process.env.GITHUB_SHA) expect(report.sha).toBe(process.env.GITHUB_SHA);
    await expect(view.getByText(/Run ·/)).toHaveAttribute(
      "href",
      "https://github.com/Dorofei23/langflow-triagekit/actions/runs/" +
        report.run +
        "/attempts/" +
        report.attempt,
    );
  }
  await page.setViewportSize({ width: 360, height: 820 });
  expect(
    await page.locator("body").evaluate((e) => e.scrollWidth),
  ).toBeLessThanOrEqual(360);
  await save.click();
  await expect(page.getByLabel("Issue report", { exact: true })).toHaveValue(
    /Tapping Save/,
  );
  await expect(page.locator("iframe")).toHaveCount(0);
  await page.getByRole("button", { name: "Analyze & test" }).click();
  await expect(page.locator(".lab h2")).toHaveText("Reproduced", {
    timeout: 12000,
  });
});
test("CI snapshot stays collapsed and never shows stale or missing data as passed", async ({
  page,
}) => {
  await page.goto("/?demo=workspace");
  await expect(page.locator(".ciView summary")).toBeVisible();
  await expect(page.locator(".ciBody")).toBeHidden();
  await page.route("**/regression.json", (route) =>
    route.fulfill({ json: { version: "old", checks: [] } }),
  );
  await page.goto("/?demo=ci");
  await expect(page.locator(".ciEmpty")).toContainText("No verified report");
  await expect(page.locator(".ciView")).toHaveCount(0);
  await page.unroute("**/regression.json");
  await page.route("**/regression.json", (route) => route.abort());
  await page.reload();
  await expect(page.locator(".ciEmpty")).toContainText("No verified report");
  await expect(
    page.getByRole("button", { name: "Generate test plan" }),
  ).toBeVisible();
});
