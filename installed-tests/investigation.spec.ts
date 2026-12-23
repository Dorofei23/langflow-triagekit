import { test, expect } from "@playwright/test";
test("Installed dashboard sends only selected records to Langflow", async ({
  page,
}) => {
  await page.route("**/api/status", (r) =>
    r.fulfill({
      json: {
        team: "",
        ai: false,
        semantic: true,
        integrations: { GitHub: "orbit/mobile", Linear: "Mobile" },
      },
    }),
  );
  await page.route("**/api/investigate", (r) => {
    expect(r.request().postDataJSON()).toEqual({
      query: "Save twice",
      providers: ["GitHub", "Linear"],
    });
    return r.fulfill({
      json: {
        groups: [
          {
            provider: "GitHub",
            status: "ok",
            items: [
              {
                provider: "GitHub",
                key: "#284",
                kind: "PR",
                title: "Tapping Save twice created two records",
                detail: "Save twice",
                url: "https://github.com/orbit/mobile/pull/284",
              },
            ],
          },
          { provider: "Linear", status: "timeout", items: [] },
        ],
      },
    });
  });
  await page.goto("/?demo=workspace");
  await page.getByRole("button", { name: "Duplicate save" }).click();
  await page.getByRole("button", { name: "Options" }).click();
  await page.getByRole("button", { name: /MCP investigation/ }).click();
  for (const name of [/GitHub orbit/, /Linear Mobile/])
    await page.getByRole("button", { name }).click();
  await page.getByLabel("Search evidence").fill("Save twice");
  await page.getByRole("button", { name: "Search", exact: true }).click();
  await expect(page.getByText(/Timed out/)).toBeVisible();
  await page.getByLabel("Include #284").check();
  await page.getByRole("button", { name: "Generate test plan" }).click();
  await page.getByRole("button", { name: "Sources", exact: true }).click();
  await expect(page.locator("#result")).toContainText("GitHub PR");
  await page.getByRole("button", { name: "Evidence", exact: true }).click();
  await expect(page.locator("#result a")).toHaveAttribute(
    "href",
    "https://github.com/orbit/mobile/pull/284",
  );
});
