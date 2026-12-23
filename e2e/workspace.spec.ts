import { test, expect } from "@playwright/test";
test("Workspace follows a report through review to a manual run", async ({
  page,
}) => {
  await page.goto("/?demo=workspace");
  const btn = (name: string) => page.getByRole("button", { name, exact: true });
  const input = page.getByLabel("Issue report", { exact: true });
  await expect(input).toBeEmpty();
  await expect(btn("Generate test plan")).toBeDisabled();
  await expect(btn("Qwen AI")).not.toBeVisible();
  await page.getByRole("button", { name: /^(More|Developer tools)$/ }).click();
  await expect(page.getByText("AI Lab", { exact: true })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(btn("Review")).toHaveCount(0);
  await btn("Duplicate save").click();
  await btn("Generate test plan").click();
  await expect(page.locator("#result")).toContainText("Duplicate submission");
  if (process.env.CAPTURE)
    await page.screenshot({
      animations: "disabled",
      path: "docs/plan.png",
      fullPage: true,
    });
  await btn("Edit & review plan").click();
  await page
    .getByLabel("Reproduction steps")
    .fill("Tap Save twice with a slow connection.");
  await page.getByLabel("Review note").fill("Checked the plan.");
  await btn("Approve for testing").click();
  await btn("Continue to manual runs").click();
  await page.getByLabel("Build identifier").fill("Demo 18");
  await page.getByLabel("Device and OS").fill("Sample device");
  await btn("Start manual run").click();
  await expect(page.getByLabel("Observed result")).toBeVisible();
  await btn("History").click();
  await page.locator(".history button").first().click();
  await expect(page.locator("#result")).toContainText("Duplicate submission");
  await btn("Edit report").click();
  await expect(input).toHaveValue(/Tapping Save/);
  await btn("New report").click();
  await expect(input).toBeEmpty();
});
test("Workspace imports text and keeps options reachable on mobile", async ({
  page,
}) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto("/?demo=workspace");
  const btn = (name: string) => page.getByRole("button", { name, exact: true });
  const file = page.getByLabel("Import report");
  await btn("Toggle theme").click();
  await expect(page.locator("html")).toHaveClass(/dark/);
  await expect(btn("Duplicate save")).toHaveCSS(
    "background-color",
    "rgb(25, 27, 42)",
  );
  if (process.env.CAPTURE)
    await page.screenshot({
      animations: "disabled",
      path: "docs/workspace-mobile.png",
    });
  await file.setInputFiles({
    name: "bad.txt",
    mimeType: "text/plain",
    buffer: Buffer.from("x".repeat(2001)),
  });
  await expect(page.getByRole("alert")).toBeVisible();
  await file.setInputFiles({
    name: "case.md",
    mimeType: "text/markdown",
    buffer: Buffer.from("Keyboard covers Save"),
  });
  await expect(page.getByLabel("Issue report", { exact: true })).toHaveValue(
    "Keyboard covers Save",
  );
  await btn("Options").click();
  await expect(btn("Run with agents")).toBeVisible();
  await page.getByRole("button", { name: /^(More|Developer tools)$/ }).click();
  await expect(btn("Knowledge base")).toBeInViewport();
  expect(
    await page.locator("body").evaluate((e) => e.scrollWidth),
  ).toBeLessThanOrEqual(375);
  await page.keyboard.press("Escape");
  await page.getByLabel("Issue report", { exact: true }).press("Control+Enter");
  await expect(page.locator("#result")).toContainText("INPUT-05");
});
test("Workspace lets users clarify a vague report and inspect the workflow", async ({
  page,
}) => {
  await page.goto("/?demo=workspace");
  const btn = (name: string) => page.getByRole("button", { name, exact: true });
  await btn("More examples").click();
  await btn("Unclear").click();
  await btn("Generate test plan").click();
  await expect(page.locator("#result")).toContainText("Needs clarification");
  await expect(btn("Edit & review plan")).toHaveCount(0);
  await page.getByText("How it worked", { exact: true }).click();
  await expect(page.locator(".node.done").first()).toBeVisible();
  await btn("Add details").click();
  await expect(page.getByLabel("Issue report", { exact: true })).toHaveValue(
    /strange/,
  );
  await page.setViewportSize({ width: 320, height: 760 });
  await page.getByRole("button", { name: /^(More|Developer tools)$/ }).click();
  await expect(btn("Agents")).toBeInViewport();
  expect(
    await page.locator("body").evaluate((e) => e.scrollWidth),
  ).toBeLessThanOrEqual(320);
});
