// Only static actions are emitted. Model text is never interpreted as source.
const actions: Record<string, string[]> = {
  "NAV-01": [
    "const row = id('row-40');",
    "await row.scrollIntoViewIfNeeded();",
    "await row.click();",
    "await page.goBack();",
    "await expect(row).toBeInViewport();",
  ],
  "SYNC-02": [
    "await expect(id('value')).toHaveText('Before');",
    "const other = await context.newPage();",
    "await other.bringToFront();",
    "await other.goto('/fixtures/update');",
    "await page.bringToFront();",
    "await expect(id('value')).toHaveText('After');",
  ],
  "SAVE-03": [
    "await id('save').dblclick();",
    "await expect(id('record-count')).toHaveText('1');",
    "await page.reload();",
    "await expect(id('record-count')).toHaveText('1');",
  ],
  "LINK-04": [
    "await page.goto('/item/42');",
    "await expect(id('item-42')).toBeVisible();",
  ],
  "INPUT-05": [
    "await page.setViewportSize({ width: 360, height: 430 });",
    "await id('last-input').fill('42');",
    "await expect(id('submit')).toBeInViewport();",
    "await id('submit').click();",
    "await expect(id('success')).toBeVisible();",
  ],
  "QUEUE-06": [
    "await context.setOffline(true);",
    "await id('draft').fill('offline edit');",
    "await id('save').click();",
    "await expect(id('pending')).toBeVisible();",
    "await context.setOffline(false);",
    "await expect(id('synced-text')).toHaveText('offline edit');",
  ],
};
export function playwrightSpec(route: string) {
  if (!Object.hasOwn(actions, route)) return "";
  return `import { test, expect } from '@playwright/test';

// Set baseURL, app fixtures, routes and data-testid values first.
// Web equivalent only. A reduced viewport approximates keyboard overlap.
test('${route} regression', async ({ page, context }) => {
  const id = (value: string) => page.getByTestId(value);
  await page.goto('/');
  ${actions[route].join("\n  ")}
});
`;
}
