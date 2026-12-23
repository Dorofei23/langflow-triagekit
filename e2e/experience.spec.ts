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
    page.getByRole("heading", { name: /What would you/ }),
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
  await click("Create a test plan");
  await page
    .getByLabel("Issue report", { exact: true })
    .fill("Keyboard covers Save");
  await click("Generate test plan");
  await expect(page.getByRole("button", { name: "Copy report" })).toBeVisible();
  await expect(page.locator("#result")).toContainText("INPUT-05");
  await expect(page.getByLabel("Result summary")).toContainText(
    "Test plan ready",
  );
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
  await page.getByText("More examples by role").click();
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

test("Experience finds tasks and keeps the report when help closes", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  const click = (name: string) =>
    page.getByRole("button", { name, exact: true }).click();
  const shot = async (name: string) => {
    if (process.env.PREVIEW26)
      await page.screenshot({
        path: "../triagekit-" + name + ".png",
        fullPage: true,
        animations: "disabled",
      });
  };
  await expect(
    page.getByRole("button", { name: "Record a sample test" }),
  ).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
  await shot("home");
  await click("Record a sample test");
  await expect(page.getByRole("button", { name: "Add to cart" })).toBeVisible();
  await click("Back to your app");
  await expect(page.getByLabel("Application URL")).toBeVisible();
  await page
    .getByRole("navigation")
    .getByRole("button", { name: "Home", exact: true })
    .click();
  await click("Test your app");
  await expect(
    page.getByRole("button", { name: "Record actions" }),
  ).toBeVisible();
  await page
    .getByRole("navigation")
    .getByRole("button", { name: "Home", exact: true })
    .click();
  await page.setViewportSize({ width: 375, height: 812 });
  await shot("mobile");
  await click("Create a test plan");
  const input = page.getByLabel("Issue report", { exact: true });
  await input.fill("The keyboard covers Save");
  for (const width of [320, 375, 768, 1440]) {
    await page.setViewportSize({ width, height: 812 });
    await click("Help");
    const help = page.getByRole("dialog", { name: /How do I/ });
    const query = help.getByRole("searchbox");
    await expect(query).toHaveValue("");
    await query.fill("nonsense");
    await expect(help).toContainText("No matching guides");
    await query.fill("record");
    await help.getByText("Record a test", { exact: true }).click();
    await expect(
      help.getByRole("link", { name: "Open in new tab" }).first(),
    ).toHaveAttribute("href", "?demo=record");
    expect(await help.evaluate((e) => e.scrollWidth <= e.clientWidth)).toBe(
      true,
    );
    expect(
      await page.locator("body").evaluate((e) => e.scrollWidth),
    ).toBeLessThanOrEqual(width);
    if (width === 1440) await shot("help");
    await page.keyboard.press("Escape");
    await expect(input).toHaveValue("The keyboard covers Save");
  }
});

test("Experience opens Docs and release notes without losing a draft", async ({
  page,
}) => {
  await page.goto("/?demo=workspace");
  const input = page.getByLabel("Issue report", { exact: true });
  await input.fill("Preserve this report");
  await page.getByRole("button", { name: "More", exact: true }).click();
  const [docs] = await Promise.all([
    page.waitForEvent("popup"),
    page.locator("#more-tools").getByText("Documentation").click(),
  ]);
  await expect(
    docs.getByRole("heading", { name: "Documentation" }),
  ).toBeVisible();
  await expect(docs.locator("aside a")).toHaveCount(15);
  await docs.getByRole("searchbox").fill("Sentry");
  await expect(docs.locator("article h2")).toContainText("Connect GitHub");
  await docs.getByRole("searchbox").fill("");
  await docs.getByRole("link", { name: "Record a test", exact: true }).click();
  await expect(docs).toHaveURL(/#record$/);
  if (process.env.CAPTURE)
    await docs.screenshot({ path: "docs/guides.png", animations: "disabled" });
  await docs.setViewportSize({ width: 360, height: 795 });
  for (const slug of ["intro", "app", "record", "plan"]) {
    await docs.getByRole("combobox").selectOption(slug);
    await expect(docs).toHaveURL(new RegExp("#" + slug + "$"));
    await docs.getByRole("button", { name: "Watch short guide" }).click();
    await expect
      .poll(() =>
        docs
          .locator("article img")
          .evaluate((e) => (e as HTMLImageElement).naturalWidth),
      )
      .toBeGreaterThan(400);
    expect(
      await docs.locator("body").evaluate((e) => e.scrollWidth),
    ).toBeLessThanOrEqual(360);
    await docs.getByText("Hide animation").click();
  }
  await docs.getByRole("link", { name: "What's new" }).click();
  await expect(docs.locator("h1")).toHaveText("What's new");
  await expect(docs.locator(".news26>a")).toHaveCount(6);
  await docs.close();
  await expect(input).toHaveValue("Preserve this report");
});
