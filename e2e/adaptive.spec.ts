import { test, expect, type Page } from "@playwright/test";
import { readFile } from "node:fs/promises";
const button = (p: Page, name: string) =>
  p.getByRole("button", { name, exact: true });
test("Adaptive payment questions, versioned edits and handoff", async ({
  page,
}) => {
  const heavy: string[] = [];
  page.on("request", (r) => {
    if (/model\.json|model\.onnx|wllama\.wasm|\/api\/agent/.test(r.url()))
      heavy.push(r.url());
  });
  await page.goto("/?demo=auto");
  const click = (s: string) => button(page, s).click();
  await click("Options");
  await expect(button(page, "Auto")).toHaveAttribute("aria-pressed", "true");
  await click("Options");
  await click("Generate test plan");
  await expect(page.locator(".signal")).toContainText(
    "Insufficient information",
  );
  await expect(page.locator(".answerField")).toHaveCount(3);
  await expect(button(page, "Build plan from answers")).toBeDisabled();
  await page
    .locator(".answerField")
    .first()
    .getByRole("button", { name: "Other" })
    .click();
  await page.locator("#answer-platform").fill("Tablet");
  await click("Android");
  await expect(page.locator("#answer-platform")).toHaveCount(0);
  await click("Loading never ends");
  await click("Payment confirmation appears");
  if (process.env.CAPTURE)
    await page.screenshot({
      animations: "disabled",
      path: "docs/clarify.png",
      fullPage: true,
    });
  await click("Build plan from answers");
  const output = page.locator("#result");
  await expect(output).toContainText("Payment regression");
  await expect(output).toContainText("Android");
  await expect(output).toContainText("Loading never ends");
  await expect(page.locator(".guide")).toHaveCount(0);
  const edit = page.getByLabel("Refine this plan");
  await edit.fill("Add a negative case");
  await click("Apply locally");
  await expect(output).toContainText("rejected request");
  await edit.fill("Сделай вариант для iOS");
  await click("Apply locally");
  await expect(output).toContainText("iOS");
  await click("Restore original");
  await expect(output).not.toContainText("rejected request");
  await page.getByLabel("Plan version").selectOption("1");
  await expect(output).toContainText("rejected request");
  await expect(output).not.toContainText("iOS");
  if (process.env.CAPTURE)
    await page.screenshot({
      animations: "disabled",
      path: "docs/refine.png",
      fullPage: true,
    });
  await click("History");
  await page.locator(".history button").first().click();
  await expect(page.getByLabel("Plan version")).toHaveValue("1");
  const pending = page.waitForEvent("download");
  await click("Download QA report");
  const exported = await readFile(await (await pending).path(), "utf8");
  expect(exported).toContain("rejected request");
  expect(exported).not.toContain("iOS");
  await click("Edit & review plan");
  await expect(page.getByLabel("Reproduction steps")).toHaveValue(
    /rejected request/,
  );
  expect(heavy).toEqual([]);
});
test("Adaptive evidence and Russian mobile questions", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto("/?demo=workspace");
  const click = (s: string) => button(page, s).click();
  await page
    .getByLabel("Issue report", { exact: true })
    .fill("После обновления на Android иногда не работает оплата");
  await click("Generate test plan");
  await expect(page.locator(".answerField")).toHaveCount(2);
  await click("Ошибка оплаты");
  await click("Появляется подтверждение оплаты");
  await click("Составить план");
  await expect(page.locator("#result")).toContainText("Проверка оплаты");
  expect(
    await page.locator("body").evaluate((e) => e.scrollWidth),
  ).toBeLessThanOrEqual(375);
  await click("New report");
  await page
    .getByLabel("Issue report", { exact: true })
    .fill("Keyboard covers Save");
  await click("Generate test plan");
  await page.locator(".signal summary").click();
  await expect(page.locator(".signal")).toContainText("Strong evidence");
  await expect(page.locator(".signal")).toContainText("keyboard", {
    ignoreCase: true,
  });
  await click("New report");
  await click("Duplicate save");
  await click("Generate test plan");
  await page.locator(".signal summary").click();
  await expect(page.locator(".signal")).toContainText("Needs verification");
  await expect(page.locator(".signal")).toContainText("unsupported numbers");
});
test("Auto MiniLM fallback waits for opt-in", async ({ page }) => {
  test.setTimeout(180000);
  let loads = 0;
  page.on("request", (r) => {
    if (r.url().endsWith("model.onnx")) loads++;
  });
  await page.goto("/?demo=workspace");
  await page
    .getByLabel("Issue report", { exact: true })
    .fill("Cold launch from a URL sends me to the main screen.");
  await button(page, "Generate test plan").click();
  const offer = page.getByRole("button", { name: /Use MiniLM for Auto/ });
  await expect(offer).toBeVisible();
  expect(loads).toBe(0);
  await offer.click();
  await expect(page.locator("#result")).toContainText("LINK-04", {
    timeout: 160000,
  });
  expect(loads).toBeGreaterThan(0);
  await button(page, "New report").click();
  await button(page, "Options").click();
  await expect(page.getByLabel(/Allow MiniLM/)).toBeChecked();
});
test("Qwen refines a plan on explicit request", async ({ page }) => {
  test.setTimeout(240000);
  await page.goto("/?demo=workspace");
  await button(page, "Offline edits").click();
  await button(page, "Generate test plan").click();
  await page
    .getByLabel("Refine this plan")
    .fill(
      "Add a second restart before reconnecting. Verify the draft survives both restarts.",
    );
  await page.getByRole("button", { name: /Refine with Qwen/ }).click();
  await expect(page.locator(".revisionBar,[role=alert]")).toBeVisible({
    timeout: 220000,
  });
  await expect(page.getByLabel("Plan version")).toHaveValue("1");
  await expect(page.locator("#result")).toContainText("Qwen refinement");
});
