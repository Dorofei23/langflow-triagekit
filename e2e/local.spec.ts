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
    "triagekit-runner-2.4.0.tgz https://staging.example.org",
  );
  await expect(cmd).not.toContainText("hidden");
  expect(
    await page.locator("body").evaluate((e) => e.scrollWidth),
  ).toBeLessThanOrEqual(375);
  expect(calls).toEqual([]);
});
