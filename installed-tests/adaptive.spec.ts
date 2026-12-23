import { test, expect } from "@playwright/test";
test("Installed Auto uses no paid calls until explicit refinement", async ({
  page,
}) => {
  let count = 0;
  await page.route("**/api/status", (r) =>
    r.fulfill({ json: { ai: true, team: "", semantic: true } }),
  );
  await page.route("**/api/agent", (r) => {
    const { role, payload } = r.request().postDataJSON();
    expect(role).toBe("Refiner");
    expect(JSON.parse(payload).change).toContain("landscape");
    count++;
    return r.fulfill({
      json:
        count === 1
          ? {
              steps: "Rotate to landscape and focus the final field.",
              check: "The action stays reachable.",
            }
          : { steps: "bad" },
    });
  });
  await page.goto("/?demo=auto");
  await page.getByRole("button", { name: "Generate test plan" }).click();
  await expect(page.locator(".guide")).toBeVisible();
  for (const name of [
    "Loading never ends",
    "Payment confirmation appears",
    "Build plan from answers",
  ]) {
    await page.getByRole("button", { name, exact: true }).click();
  }
  await expect(page.locator("#result")).toContainText("Payment regression");
  await page.getByRole("button", { name: "New report" }).click();
  await page
    .getByLabel("Issue report", { exact: true })
    .fill("Keyboard covers Save");
  await page.getByRole("button", { name: "Generate test plan" }).click();
  const edit = page.getByLabel("Refine this plan");
  await edit.fill("Handle landscape rotation");
  expect(count).toBe(0);
  const send = page.getByRole("button", { name: /Refine with OpenAI/ });
  await send.click();
  await expect(page.locator("#result")).toContainText("landscape");
  await edit.fill("Second landscape edit");
  await send.click();
  await expect(page.getByRole("alert")).toBeVisible();
  await expect(page.getByLabel("Plan version")).toHaveValue("1");
  expect(count).toBe(2);
});
