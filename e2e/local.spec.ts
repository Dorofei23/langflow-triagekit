import { test, expect } from "@playwright/test";
test("Local Runner setup isolates the app origin and never probes before pairing", async ({
  page,
}) => {
  const calls: string[] = [];
  page.on("request", (r) => {
    if (r.url().includes(":47731") || r.url().includes("staging.example.org"))
      calls.push(r.url());
  });
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto("/?demo=app");
  const url = page.getByLabel("Application URL");
  await url.fill("https://alice:pass@staging.example.org");
  const setup = page.getByRole("button", { name: "Set up Local Runner" });
  await setup.click();
  await expect(page.getByRole("alert")).toContainText("without credentials");
  await url.fill("https://staging.example.org/orders?token=hidden");
  await page.getByRole("button", { name: "Use cart example" }).click();
  await setup.click();
  const cmd = page.locator(".pair24 code");
  await expect(cmd).toContainText(
    "triagekit-runner-2.6.0.tgz https://staging.example.org",
  );
  await expect(cmd).not.toContainText("hidden");
  expect(
    await page.locator("body").evaluate((e) => e.scrollWidth),
  ).toBeLessThanOrEqual(375);
  await expect(page.locator(".pairStep26")).toHaveCount(3);
  await page.getByText("Back to test").click();
  await expect(page.getByLabel("What should we test?")).toHaveValue(
    /Add to cart/,
  );
  expect(calls).toEqual([]);
});
test("Local Runner recorder demo replays the user's actions and exports a spec", async ({
  page,
}) => {
  await page.goto("/?demo=app");
  const click = (name: string) =>
    page.getByRole("button", { name, exact: true }).click();
  await click("Try recording without installation →");
  await expect(
    page.getByRole("button", { name: "Finish & replay" }),
  ).toBeDisabled();
  await click("Add to cart");
  await click("Add to cart");
  await click("Remove");
  await expect(page.getByTestId("bag-count")).toHaveText("1 item");
  if (process.env.CAPTURE)
    await page.screenshot({
      path: "docs/record-demo.png",
      animations: "disabled",
      fullPage: true,
    });
  await click("Finish & replay");
  await expect(page.getByRole("status")).toContainText("Replay passed");
  await expect(page.getByLabel("Result summary")).toContainText(
    "Observed 1 item",
  );
  const download = page.waitForEvent("download");
  await click("Export test");
  const file = await download;
  const { readFile } = await import("node:fs/promises");
  const spec = await readFile(await file.path(), "utf8");
  expect(spec.match(/\.click\(\)/g)).toHaveLength(3);
  expect(spec).toContain('toHaveText("1 item")');
  if (process.env.SAVE_RECORDER_SPEC)
    await file.saveAs(".cache/sample25/bag.spec.js");
  await click("Start over");
  await page.setViewportSize({ width: 375, height: 812 });
  for (let i = 0; i < 6; i++) await click("Add to cart");
  await expect(page.getByTestId("bag-count")).toHaveText("6 items");
  await expect(
    page.getByRole("button", { name: "Add to cart" }),
  ).toBeDisabled();
  expect(
    await page.locator("body").evaluate((e) => e.scrollWidth),
  ).toBeLessThanOrEqual(375);
  await click("Back to your app");
  await expect(page.getByLabel("Application URL")).toBeVisible();
});
