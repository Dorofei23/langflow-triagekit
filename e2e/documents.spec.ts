import { test, expect, type Page } from "@playwright/test";
const click = (page: Page, name: string) =>
  page.getByRole("button", { name, exact: true }).click();
test.beforeEach(async ({ page }) => {
  await page.goto("/?demo=workspace");
  await page.getByRole("button", { name: /^(More|Developer tools)$/ }).click();
  await click(page, "Knowledge base");
});
test("RAG compare, export and forget", async ({ page }) => {
  await click(page, "Try sample policy");
  await click(page, "Generate test plan");
  await expect(page.locator("#result")).toContainText("AC-17");
  await click(page, "Inspect sources");
  await expect(page.locator("#result")).toContainText("BM25");
  await click(page, "Compare");
  const cards = page.locator(".comparison article");
  await expect(cards.first()).not.toContainText("AC-17");
  await expect(cards.last()).toContainText("AC-17");
  if (process.env.CAPTURE)
    await page.screenshot({
      animations: "disabled",
      path: "docs/compare.png",
      fullPage: true,
    });
  const pending = page.waitForEvent("download");
  await click(page, "Download QA report");
  const file = await pending;
  const fs = await import("node:fs/promises");
  expect(await fs.readFile(await file.path(), "utf8")).toContain(
    "Save policy.md · §1",
  );
  await page.getByRole("button", { name: /^(More|Developer tools)$/ }).click();
  await click(page, "Knowledge base");
  await page.getByLabel("Remember in this browser").click();
  await expect(page.getByText(/Saved in IndexedDB/)).toBeVisible();
  await page.reload();
  await page.getByRole("button", { name: /^(More|Developer tools)$/ }).click();
  await click(page, "Knowledge base");
  await click(page, "Remove Save policy.md");
  await expect(page.getByText("0 / 120 passages")).toBeVisible();
  await page.reload();
  await click(page, "Options");
  await expect(
    page.getByText("Add documents or try a sample policy"),
  ).toBeVisible();
});
test("RAG import CSV, JSON, log and PDF", async ({ page }) => {
  const stream = "BT /F1 14 Tf 30 150 Td (Save twice policy) Tj ET";
  const objects = [
    "<< /Type /Catalog /Pages 2 0 R >>",
    "<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
    "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 250 250] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>",
    "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>",
    "<< /Length " + stream.length + " >>\nstream\n" + stream + "\nendstream",
  ];
  let pdf = "%PDF-1.4\n",
    xref = "xref\n0 6\n0000000000 65535 f \n";
  objects.forEach((x, i) => {
    xref += String(pdf.length).padStart(10, "0") + " 00000 n \n";
    pdf += i + 1 + " 0 obj\n" + x + "\nendobj\n";
  });
  pdf +=
    xref +
    "trailer\n<< /Root 1 0 R /Size 6 >>\nstartxref\n" +
    pdf.length +
    "\n%%EOF";
  await page.getByLabel("Import files").setInputFiles(
    [
      ["a.csv", 'code,description\nAC,"Keyboard, overlay"'],
      ["b.json", '{"issues":[{"title":"Timeout"}]}'],
      ["c.log", "error 503"],
      ["d.pdf", pdf],
    ].map(([name, data]) => ({
      name,
      buffer: Buffer.from(data),
      mimeType: "application/octet-stream",
    })),
  );
  await expect(page.getByText("4 / 120 passages")).toBeVisible({
    timeout: 15000,
  });
  await page.getByText("d.pdf · 1").click();
  await expect(page.getByText(/Save twice policy/)).toBeVisible();
  await page.setViewportSize({ width: 375, height: 812 });
  expect(
    await page.locator("body").evaluate((el) => el.scrollWidth),
  ).toBeLessThanOrEqual(375);
  await page.reload();
  await click(page, "Options");
  await expect(
    page.getByText("Add documents or try a sample policy"),
  ).toBeVisible();
});
test("Hybrid RAG with Qwen", async ({ page }) => {
  await click(page, "Try sample policy");
  await click(page, "Options");
  await page.getByLabel("Compare with and without documents").uncheck();
  await click(page, "Qwen AI");
  await click(page, "Generate test plan");
  await expect(page.locator("#result")).toContainText("AC-17", {
    timeout: 140000,
  });
  await click(page, "Inspect sources");
  await expect(page.locator("#result")).toContainText("MiniLM");
});

test("RAG compare from a shareable sample", async ({ page }) => {
  await page.goto("./?demo=rag");
  await click(page, "Generate test plan");
  await expect(page.locator("#result")).toContainText("AC-17");
  await expect(page.locator("#result")).toContainText("Check separately");
  await click(page, "Compare");
  await expect(page.locator(".comparison article")).toHaveCount(2);
  await page.getByRole("button", { name: /^(More|Developer tools)$/ }).click();
  await click(page, "Knowledge base");
  await expect(page.getByLabel("Remember in this browser")).toBeDisabled();
});
