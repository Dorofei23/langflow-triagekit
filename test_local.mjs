import { strict as assert } from "node:assert";
import { createServer } from "node:http";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { createInterface } from "node:readline";
import { mkdtempSync, writeFileSync, mkdirSync } from "node:fs";
import { resolve } from "node:path";
import { chromium, expect } from "@playwright/test";
import { validate } from "./local-runner/browser.mjs";
import { example, parse, appOrigin } from "./web/localPlan.ts";

const base = process.env.TEST_UI || "http://127.0.0.1:8049/";
const ui = new URL(base).origin;
const origin = "http://127.0.0.1:48861";
const plan = { ...parse(example), url: origin };
assert.equal(plan.steps.length, 2);
assert.equal(appOrigin("https://name:secret@example.com"), "");
assert.throws(() => parse('click "Pay" or something'));
for (const data of [
  { url: "http://127.0.0.1:48862/" },
  { url: "http://name@127.0.0.1:48861" },
  { steps: [{ kind: "eval" }] },
  { steps: [{ kind: "click", label: "Delete" }] },
  { expected: "" },
  { steps: Array(7).fill({ kind: "reload" }) },
])
  assert.throws(() => validate({ ...plan, ...data }, origin, false));
assert.equal(validate({ ...plan, writes: true }, origin, false).writes, false);
let writes = 0,
  escaped = 0;
const external = createServer((req, res) => {
  escaped++;
  res.end("unexpected");
});
const app = createServer((req, res) => {
  if (req.method === "POST") {
    writes++;
    res.end("ok");
    return;
  }
  if (req.url === "/redirect") {
    res.writeHead(302, { location: "http://127.0.0.1:48862/" });
    res.end();
    return;
  }
  res.setHeader("content-type", "text/html");
  res.end(`<!doctype html><meta name="viewport" content="width=device-width"><style>body{font:20px system-ui;background:#f5f7fc;color:#16294a;padding:6%}main{padding:5%;background:white;border-radius:24px}button,input{padding:14px;border-radius:10px;border:1px solid #ccc}button{background:#156857;color:white;font-weight:bold}section{display:flex;gap:20px;flex-wrap:wrap;align-items:center}</style>
 <main><small>DEMO STORE</small><h1>Canvas bag</h1><section><button id="add">Add to cart</button><strong id="count">0 items</strong></section>
 ${process.env.RECORD_TEST ? '<label>Private code <input type="password"></label>' : ""}
 <p><label>Note <input id="note"></label></p><button id="apply">Apply</button><p id="feedback"></p><button id="post">Send</button></main>
 <script>
 if(localStorage.item)count.textContent="1 item";
 add.onclick=()=>{count.textContent="1 item";if(location.pathname!="/broken")localStorage.item=1};
 apply.onclick=()=>feedback.textContent=note.value;
 post.onclick=async()=>{await fetch("/",{method:"POST"});feedback.textContent="Sent"};
 </script>`);
});
const web = process.env.TEST_UI
  ? null
  : spawn(
      "python3",
      [
        "-m",
        "http.server",
        "8049",
        "--bind",
        "127.0.0.1",
        "--directory",
        "pages",
      ],
      { stdio: "ignore" },
    );
const runner = spawn(
  process.execPath,
  [
    ...(process.env.RECORD_TEST ? ["--import", "./test_recorder.mjs"] : []),
    process.env.TEST_CLI || "local-runner/cli.mjs",
    origin,
    "--ui",
    ui,
    "--writes",
  ],
  { stdio: ["ignore", "pipe", "inherit"] },
);
let chrome;
try {
  app.listen(48861, "127.0.0.1");
  external.listen(48862, "127.0.0.1");
  let code;
  for await (const line of createInterface({ input: runner.stdout })) {
    if (line.startsWith("Pairing code:")) {
      code = line.split(" ").at(-1);
      break;
    }
  }
  assert(code);
  const post = (where, key) =>
    fetch("http://127.0.0.1:47731/pair", {
      method: "POST",
      headers: {
        Origin: where,
        Authorization: "Bearer " + key,
        "Content-Type": "application/json",
      },
      body: "{}",
    });
  assert.equal((await post("http://example.invalid", code)).status, 403);
  assert.equal((await post(ui, "invalid")).status, 403);
  chrome = await chromium.launch({ channel: "chrome" });
  const context = await chrome.newContext({
    viewport: { width: 1250, height: 980 },
  });
  if (ui.startsWith("https:"))
    await context.grantPermissions(["local-network-access"], { origin: ui });
  const page = await context.newPage();
  page.setDefaultTimeout(14500);
  page.on("pageerror", (e) => console.error(e.message));
  page.on("console", (m) => {
    if (m.type() === "error") console.error(m.text().slice(0, 180));
  });
  const click = (name) =>
    page.getByRole("button", { name, exact: true }).click();
  const field = (name) => page.getByLabel(name);
  const heading = (name) =>
    expect(page.getByRole("heading", { name, exact: true })).toBeVisible({
      timeout: 19500,
    });
  const shot = async (name) => {
    if (process.env.CAPTURE)
      await page.screenshot({
        path: "docs/" + name + ".png",
        fullPage: true,
        animations: "disabled",
      });
  };
  await page.goto(base);
  await click("Test your app");
  await field("Application URL").fill(origin);
  if (process.env.AI_RUN) {
    await field("What should we test?").fill(
      "Press Add to cart, refresh the page and check that 1 item is still visible.",
    );
    await page.getByText("Use plain language with on-device AI").click();
    await click("Draft with AI");
    await expect(
      page.getByRole("button", { name: "Draft with AI" }),
    ).toBeEnabled({ timeout: 230000 });
    const draft = await field("What should we test?").inputValue();
    console.log(
      "Qwen draft",
      draft,
      await page.getByRole("alert").allTextContents(),
    );
    assert.deepEqual(parse(draft), parse(example));
  } else await click("Use cart example");
  await shot("local-form");
  await click("Set up Local Runner");
  await field("Pairing code").fill(code);
  await click("Connect runner");
  await expect(page.getByText("Connected", { exact: true })).toBeVisible();
  assert.equal((await post(ui, code)).status, 403);
  const go = async () => {
    await click("Review test");
    await click("Run test");
  };
  if (process.env.RECORD_TEST) {
    // Await each completed stream before teardown. The middle stream is aborted.
    const startRecording = async () => {
      const [response] = await Promise.all([
        page.waitForResponse(
          (r) =>
            r.url().endsWith("47731/record") && r.request().method() === "POST",
        ),
        click("Start recording"),
      ]);
      return response;
    };
    const checkPrivacy = async (response) => {
      const payload = await response.text();
      assert.doesNotMatch(
        payload,
        /synthetic-secret|private-note|Private code/,
      );
      console.log("Recording contains no typed values or password field");
    };
    await click("Record actions");
    const started = Date.now();
    const discarded = await startRecording();
    await expect(page.getByRole("alert")).toContainText("discarded", {
      timeout: 15000,
    });
    assert(
      Date.now() - started >= 3700,
      "Discard completed before Chrome closed",
    );
    await checkPrivacy(discarded);
    await click("Start recording");
    await expect(page.getByRole("status")).toContainText(
      "Recording in Chrome",
      { timeout: 15000 },
    );
    await click("Stop");
    await expect(page.getByRole("alert")).toContainText("Stopped");
    const recorded = await startRecording();
    await heading("Review your recording");
    await checkPrivacy(recorded);
    await expect(field("Expected visible text")).toHaveValue("1 item");
    await expect(page.locator(".item25")).toHaveCount(4);
    await click("Replay test");
    await expect(page.getByRole("alert")).toContainText("test data");
    await field("Test value for Note").fill("Ready");
    await expect(page.getByRole("alert")).toHaveCount(0);
    await shot("record-review");
    await click("Remove step 2");
    await expect(page.locator(".item25")).toHaveCount(3);
    await click("Replay test");
  } else await go();
  await heading("Expected text found");
  await expect(page.locator(".pairImages24 img")).toHaveCount(2);
  if (process.env.AI_RUN) {
    await expect(page.getByText(/AI follow-up/)).toBeVisible({
      timeout: 90000,
    });
    console.log("AI plan and review verified");
  }
  await shot("local-result");
  await click("Enlarge Checked the expected text");
  await expect(page.getByRole("dialog")).toBeVisible();
  await click("Close");
  const dl = page.waitForEvent("download");
  await click("Export test");
  mkdirSync(".cache", { recursive: true });
  const directory = resolve(mkdtempSync(".cache/export24-"));
  await (await dl).saveAs(directory + "/app.spec.js");
  writeFileSync(
    directory + "/config.cjs",
    'module.exports={use:{channel:"chrome"},outputDir:__dirname+"/results",testDir:__dirname}',
  );
  const replay = spawn(
    process.execPath,
    [
      "node_modules/@playwright/test/cli.js",
      "test",
      "--config",
      directory + "/config.cjs",
    ],
    { stdio: "inherit" },
  );
  assert.equal((await once(replay, "exit"))[0], 0);
  console.log("Verified pairing, persistence and standalone replay");
  await click("Edit steps");
  await page.setViewportSize({ width: 375, height: 812 });
  await field("Application URL").fill(origin + "/broken");
  await click("Mobile");
  await go();
  await heading("Expected text missing");
  assert(await page.locator("body").evaluate((b) => b.scrollWidth <= 375));
  await click("Run again");
  await expect(
    page.getByText("Starting a clean Chrome session", { exact: true }).first(),
  ).toBeVisible();
  await click("Stop");
  await expect(page.getByRole("alert")).toContainText("Stopped");
  await click("Edit steps");
  await field("What should we test?").fill(
    'Fill "Note" with "Ready", click "Apply", expect "Ready"',
  );
  await go();
  await heading("Expected text found");
  await click("Edit steps");
  await field("What should we test?").fill('Click "Send" then expect "Sent"');
  await go();
  await heading("Check incomplete");
  assert.equal(writes, 0);
  await click("Edit steps");
  await click("Review test");
  await field("Allow requests").check();
  await click("Run test");
  await heading("Expected text found");
  assert.equal(writes, 1);
  await click("Review again");
  await expect(field("Allow requests")).not.toBeChecked();
  await click("Edit steps");
  await field("Application URL").fill(origin + "/redirect");
  await go();
  await heading("Check incomplete");
  assert.equal(escaped, 0);
  console.log(
    "Verified mobile failure, stop, fill, write gate and redirect rejection",
  );
} finally {
  await chrome?.close();
  runner.kill("SIGINT");
  web?.kill();
  app.close();
  external.close();
}
