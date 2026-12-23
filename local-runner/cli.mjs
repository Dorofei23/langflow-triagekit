#!/usr/bin/env node
import { setTimeout as delay } from "node:timers/promises";
import { createServer } from "node:http";
import { randomBytes } from "node:crypto";
import { parseArgs } from "node:util";
import { createInterface } from "node:readline/promises";
import { record } from "./record.mjs";
import { chromium } from "playwright";
import { exercise, validate, spec, settings } from "./browser.mjs";

const { values: flags, positionals } = parseArgs({
  allowPositionals: true,
  options: {
    ui: { type: "string", default: "https://dorofei23.github.io" },
    writes: { type: "boolean" },
    login: { type: "boolean" },
    headed: { type: "boolean" },
  },
});
const host = "127.0.0.1:47731";
function origin(value) {
  const u = new URL(value);
  if (
    !/^https?:$/.test(u.protocol) ||
    u.username ||
    u.password ||
    u.origin !== value ||
    u.host === host
  )
    throw Error(
      "Use a single HTTP(S) origin without credentials, path or trailing slash.",
    );
  return u.origin;
}
if (positionals.length !== 1)
  throw Error(
    "Usage: triagekit-runner https://staging.example.com [--writes] [--login]",
  );
const allowed = origin(positionals[0]),
  ui = origin(flags.ui);
if (ui === allowed)
  throw Error("Keep the controller and test app on separate origins.");
if (flags.login && (!flags.writes || !process.stdin.isTTY))
  throw Error("Manual login requires an interactive terminal and --writes.");
let pairing = randomBytes(18).toString("base64url"),
  session,
  active = false;
const expires = Date.now() + 10 * 60_000;
let endSession, draining;
const server = createServer(async (req, res) => {
  const reply = (status, body) => {
    res.writeHead(status, { "Content-Type": "application/json" });
    res.end(JSON.stringify(body));
  };
  if (req.headers.host !== host || req.headers.origin !== ui)
    return reply(403, { error: "Untrusted origin" });
  res.setHeader("Access-Control-Allow-Origin", ui);
  res.setHeader("Cache-Control", "no-store");
  if (req.method === "OPTIONS") {
    res.setHeader("Access-Control-Allow-Methods", "POST");
    res.setHeader("Access-Control-Allow-Headers", "authorization,content-type");
    res.setHeader("Access-Control-Allow-Private-Network", "true");
    res.writeHead(204);
    return res.end();
  }
  if (
    req.method !== "POST" ||
    req.headers["content-type"] !== "application/json"
  )
    return reply(400, { error: "Invalid request" });
  const auth = req.headers.authorization;
  if (req.url === "/pair") {
    if (!pairing || Date.now() > expires || auth !== "Bearer " + pairing)
      return reply(403, {
        error:
          "Code expired, incorrect or already used. Restart the runner for a fresh code.",
      });
    pairing = null;
    session = randomBytes(32).toString("base64url");
    return reply(200, {
      recording: true,
      session,
      allowed,
      writes: !!flags.writes,
      login: !!flags.login,
    });
  }
  const recording = req.url === "/record";
  if (
    (!recording && req.url !== "/run") ||
    !session ||
    auth !== "Bearer " + session
  )
    return reply(403, { error: "Reconnect the runner." });
  let plan;
  try {
    let body = "";
    req.setEncoding("utf8");
    for await (const chunk of req) {
      body += chunk;
      if (body.length > 10000) throw Error("Input too long");
    }
    const input = JSON.parse(body);
    plan = validate(
      recording ? { ...input, steps: [], expected: "pending" } : input,
      allowed,
      !!flags.writes,
    );
  } catch (e) {
    return reply(400, { error: e.message });
  }
  // A stopped client can reconnect before Chrome finishes closing.
  for (let i = 0; active && !draining && i < 50 && !res.destroyed; i++)
    await delay(60);
  if (draining) await draining;
  if (res.destroyed) return;
  if (active) return reply(409, { error: "A test is already running." });
  if (flags.login && !plan.writes)
    return reply(400, { error: "Confirm write access for manual login." });
  active = true;
  res.writeHead(200, { "Content-Type": "application/x-ndjson" });
  const emit = (event) => {
    if (!res.destroyed && !res.writableEnded)
      res.write(JSON.stringify(event) + "\n");
  };
  let outcome;
  let browser,
    stopped = false,
    terminal;
  const loginAbort = new AbortController();
  const close = () => {
    loginAbort.abort();
    stopped = true;
    terminal?.close();
    return browser?.close().catch(() => {});
  };
  endSession = close;
  const lifecycle = Promise.withResolvers();
  res.once("close", () => {
    if (endSession === close) {
      draining = lifecycle.promise;
      void close();
    }
  });
  const timer = setTimeout(
    () => {
      emit({ error: "Run timed out." });
      res.end();
      void close();
    },
    recording ? 300000 : flags.login ? 240000 : 90000,
  );
  try {
    emit({ title: "Starting a clean Chrome session" });
    browser = await chromium.launch({
      channel: "chrome",
      headless: !(recording || flags.headed || flags.login),
    });
    if (stopped) return;
    const context = await browser.newContext(settings(plan));
    const found = await exercise(
      context,
      plan,
      emit,
      flags.login
        ? async () => {
            emit({
              title:
                "Sign in manually in Chrome, then press Enter in the terminal",
            });
            terminal = createInterface({
              input: process.stdin,
              output: process.stdout,
            });
            await terminal.question(
              "Sign in, open the test screen and press Enter. ",
              { signal: loginAbort.signal },
            );
            terminal.close();
          }
        : undefined,
      recording ? record : undefined,
    );
    outcome = recording ? { draft: found } : { found, spec: spec(plan) };
  } catch (e) {
    const reason = e.message.split("\n")[0];
    outcome = {
      error: !browser
        ? "Chrome could not start. Install Google Chrome and retry."
        : /timeout|waiting for|strict mode/i.test(reason)
          ? "Could not locate one unique control or the app timed out. Check labels and try again."
          : reason.slice(0, 200),
    };
  } finally {
    clearTimeout(timer);
    await close();
    active = false;
    endSession = undefined;
    draining = undefined;
    lifecycle.resolve();
    // A terminal event must mean a new session can start immediately.
    if (outcome) emit(outcome);
    res.end();
  }
});
server.on("error", (e) => {
  console.error(e.message);
  process.exitCode = 1;
});
server.listen(47731, "127.0.0.1", () => {
  console.log(
    "TriageKit Local Runner •",
    allowed,
    "•",
    flags.writes ? "writes available" : "GET and HEAD only",
  );
  console.log(
    "Controller",
    ui,
    "• Use only with authorized test data. Stop with Ctrl+C.",
  );
  console.log("Pairing code:", pairing);
  setTimeout(() => {
    console.log("Session expired. Restart to reconnect.");
    void endSession?.();
    server.close();
    server.closeAllConnections();
  }, 60 * 60_000).unref();
});
process.once("SIGINT", async () => {
  await endSession?.();
  server.close();
  server.closeAllConnections();
});
