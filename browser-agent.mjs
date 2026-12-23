import { bind } from "./web/healing.ts";
// Local runner. No evaluation of report text or model output.
import { chromium } from "@playwright/test";
import { mkdir, writeFile, mkdtemp, readFile } from "node:fs/promises";
import {
  fixtures,
  fixtureFor,
  verdict,
  target,
  replay,
} from "./web/execution.ts";
const [route = "SAVE-03", build = "buggy", layout = "classic", repeat = "1"] =
  process.argv.slice(2);
if (!/^[1-3]$/.test(repeat)) throw Error("Choose 1 to 3 attempts");
const ids = route === "all" ? Object.keys(fixtures) : [route];
const builds = build === "both" ? ["buggy", "fixed"] : [build];
for (const id of ids) for (const variant of builds) target(id, variant, layout);
const host = "http://127.0.0.1:8018/";
const html = await readFile(new URL("./web/public/lab.html", import.meta.url));
await mkdir(".cache/browser", { recursive: true });
const root =
  process.env.TRIAGEKIT_RUN_DIR || (await mkdtemp(".cache/browser/run-"));
if (process.env.TRIAGEKIT_RUN_DIR) await mkdir(root);
const browser = await chromium.launch({ channel: "chrome" });
try {
  for (const id of ids)
    for (const variant of builds)
      for (let attempt = 1; attempt <= Number(repeat); attempt++) {
        const dir = root + "/" + id + "-" + variant + "-" + attempt;
        await mkdir(dir);
        const context = await browser.newContext({
          viewport: { width: 360, height: 290 },
          recordVideo: { dir, size: { width: 360, height: 290 } },
          serviceWorkers: "block",
          acceptDownloads: false,
        });
        const url = host + target(id, variant, layout);
        const log = {
          route: id,
          layout,
          attempt,
          bindings: [],
          build: variant,
          started: new Date().toISOString(),
          expected: fixtureFor(id).expected,
          frames: [],
          errors: [],
          network: [],
          outcome: "Inconclusive",
        };
        try {
          await context.route("**/*", (route) =>
            route.request().url() === url
              ? route.fulfill({ body: html, contentType: "text/html" })
              : route.abort(),
          );
          await context.tracing.start({ screenshots: true, snapshots: true });
          const page = await context.newPage();
          page.setDefaultTimeout(5000);
          page.on("pageerror", (error) => log.errors.push(error.message));
          page.on("console", (m) => {
            if (m.type() === "error") log.errors.push(m.text());
          });
          page.on("response", (r) =>
            log.network.push({ url: r.url(), status: r.status() }),
          );
          page.on("requestfailed", (r) =>
            log.errors.push("Failed request: " + r.url()),
          );
          const start = performance.now();
          await page.goto(url);
          for (const [key, step, precondition] of fixtureFor(id).steps) {
            if (key !== "inspect") {
              const controls = await page
                .locator("button[data-testid],input[data-testid]")
                .evaluateAll((nodes) =>
                  nodes
                    .filter(
                      (el) =>
                        !el.disabled &&
                        el.checkVisibility({
                          visibilityProperty: true,
                          opacityProperty: true,
                        }) &&
                        el.getClientRects().length,
                    )
                    .map((el) => ({
                      id: el.dataset.testid,
                      role: el.tagName === "BUTTON" ? "button" : "textbox",
                      name:
                        el.getAttribute("aria-label") || el.textContent.trim(),
                    })),
                );
              const selected = bind(id, key, controls);
              log.bindings.push(selected);
              const control = page.getByTestId(selected.id).and(
                page.getByRole(selected.role, {
                  name: selected.name,
                  exact: true,
                }),
              );
              if (id === "SAVE-03") {
                await control.dblclick();
                await page.locator("output[data-settled=true]").waitFor();
              } else await control.click();
            }
            const actual = await page.getByTestId("observation").innerText();
            const png = log.frames.length + 1 + ".png";
            await page.screenshot({ path: dir + "/" + png });
            log.frames.push({
              step,
              actual,
              ms: Math.round(performance.now() - start),
              png,
            });
            if (precondition && actual !== precondition)
              throw Error("Unexpected initial or intermediate state");
            await new Promise((resolve) => setTimeout(resolve, 310));
          }
          if (!log.errors.length)
            log.outcome = verdict(
              fixtureFor(id),
              log.frames.map((f) => f.actual),
            );
        } catch (e) {
          log.errors.push(String(e));
        } finally {
          await context.tracing
            .stop({ path: dir + "/trace.zip" })
            .finally(() => context.close());
          await writeFile(dir + "/report.json", JSON.stringify(log, null, 2));
          if (!log.errors.length)
            await writeFile(
              dir + "/" + id + ".spec.ts",
              replay(id, variant, layout, log.bindings),
            );
        }
        console.log(dir, log.outcome, log.frames.at(-1)?.actual, log.errors);
        if (
          log.outcome !==
          (variant === "fixed" ? "Not reproduced" : "Reproduced")
        )
          process.exitCode = 1;
        if (log.outcome === "Inconclusive") break;
      }
} finally {
  await browser.close();
}
