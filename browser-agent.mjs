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
const [route = "SAVE-03", build = "buggy"] = process.argv.slice(2);
const ids = route === "all" ? Object.keys(fixtures) : [route];
const builds = build === "both" ? ["buggy", "fixed"] : [build];
for (const id of ids) for (const variant of builds) target(id, variant);
const host = "http://127.0.0.1:8018/";
const html = await readFile(new URL("./web/public/lab.html", import.meta.url));
await mkdir(".cache/browser", { recursive: true });
const root = await mkdtemp(".cache/browser/run-");
const browser = await chromium.launch({ channel: "chrome" });
try {
  for (const id of ids)
    for (const variant of builds) {
      const dir = root + "/" + id + "-" + variant;
      await mkdir(dir);
      const context = await browser.newContext({
        viewport: { width: 360, height: 290 },
        recordVideo: { dir, size: { width: 360, height: 290 } },
        serviceWorkers: "block",
        acceptDownloads: false,
      });
      const url = host + target(id, variant);
      const log = {
        route: id,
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
          const control = page.getByTestId(key);
          if (key !== "inspect") {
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
        await writeFile(dir + "/" + id + ".spec.ts", replay(id, variant));
      }
      console.log(dir, log.outcome, log.frames.at(-1)?.actual, log.errors);
      if (
        log.outcome !== (variant === "fixed" ? "Not reproduced" : "Reproduced")
      )
        process.exitCode = 1;
    }
} finally {
  await browser.close();
}
