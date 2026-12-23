// Test-only preload for the CLI process. Drive the recording window as a user.
// No remote debugging port or automation hook is included in the shipped package.
import { createRequire } from "node:module";
import { resolve } from "node:path";
import { expect } from "@playwright/test";
const { chromium } = createRequire(resolve(process.argv[1]))("playwright");
const launch = chromium.launch.bind(chromium);
chromium.launch = async (options) => {
  const interactive = !options.headless;
  const chrome = await launch({
    ...options,
    headless: !interactive || !process.env.VISIBLE_RECORDER,
  });
  if (interactive) {
    // Keep the first two sessions busy beyond the former 3 s overlap allowance.
    if (started < 2) {
      const close = chrome.close.bind(chrome);
      let closing;
      chrome.close = (...args) =>
        (closing ??= new Promise((r) => setTimeout(r, 3700)).then(() =>
          close(...args),
        ));
    }
    const newContext = chrome.newContext.bind(chrome);
    chrome.newContext = async (settings) => {
      const context = await newContext(settings);
      context.once("page", (page) =>
        drive(page).catch((e) => {
          console.error(e);
          process.exitCode = 1;
          void chrome.close();
        }),
      );
      return context;
    };
  }
  return chrome;
};
let started = 0;
async function drive(page) {
  const button = (name) => page.getByRole("button", { name, exact: true });
  await button("Pick result").waitFor({ timeout: 10000 });
  started++;
  if (started === 2) return; // Stop from the paired UI.
  if (started === 1) {
    await button("Discard")
      .click()
      .catch((e) => {
        if (!page.isClosed()) throw e;
      });
    return;
  }
  await page.getByLabel("Private code").fill("synthetic-secret");
  await page.getByLabel("Note", { exact: true }).fill("private-note");
  await button("Apply").click();
  await expect(page.getByRole("status")).toContainText("2/6");
  await button("Add to cart").click();
  await expect(page.getByRole("status")).toContainText("3/6");
  await page.reload();
  await expect(page.getByRole("status")).toContainText("4/6");
  await button("Pick result").click();
  await page.getByText("1 item", { exact: true }).click();
  await expect(page.getByRole("status")).toContainText("Result selected");
  if (process.env.CAPTURE)
    await page.screenshot({
      path: "docs/recorder-window.png",
      mask: [page.locator("input")],
    });
  await button("Finish")
    .click()
    .catch((e) => {
      if (!page.isClosed()) throw e;
    });
}
