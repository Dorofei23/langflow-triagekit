import { spawnSync } from "node:child_process";
import {
  appendFileSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  writeFileSync,
  statSync,
  readdirSync,
} from "node:fs";
import { matrix, validateSnapshot } from "../web/ci.ts";
import { evaluate, summary, junit } from "./report.mjs";
const env = process.env;
mkdirSync(".cache/regression", { recursive: true });
const root = mkdtempSync(".cache/regression/run-");
console.log("Regression evidence:", root);
if (env.GITHUB_OUTPUT) appendFileSync(env.GITHUB_OUTPUT, "root=" + root + "\n");
let failed = false;
for (const layout of ["classic", "updated"]) {
  const child = spawnSync(
    process.execPath,
    ["browser-agent.mjs", "all", "both", layout],
    {
      stdio: "inherit",
      timeout: 240000,
      env: { ...env, TRIAGEKIT_RUN_DIR: root + "/" + layout },
    },
  );
  if (child.status !== 0) failed = true;
}
const rows = matrix.map((entry) => {
  const dir =
    root + "/" + entry.layout + "/" + entry.route + "-" + entry.build + "-1/";
  try {
    const log = JSON.parse(readFileSync(dir + "report.json", "utf8"));
    const result = evaluate(entry, log);
    if (!result.passed) return result;
    const video = readdirSync(dir).find((f) => f.endsWith(".webm"));
    if (
      !video ||
      ![
        "trace.zip",
        video,
        entry.route + ".spec.ts",
        ...log.frames.map((_, i) => i + 1 + ".png"),
      ].every((f) => statSync(dir + f).size > 0)
    )
      throw Error("Missing artifacts");
    return result;
  } catch {
    return {
      ...entry,
      actual: "unavailable",
      passed: false,
      reason: "Missing or invalid evidence",
    };
  }
});
const report = {
  schema: 1,
  version: JSON.parse(readFileSync("package.json")).version,
  sha: env.GITHUB_SHA || "local",
  run: env.GITHUB_RUN_ID || "local",
  attempt: env.GITHUB_RUN_ATTEMPT || "1",
  finished: new Date().toISOString(),
  checks: rows,
};
const md =
  summary(rows) + (failed ? "\nBrowser process failed. See logs.\n" : "");
writeFileSync(root + "/regression.json", JSON.stringify(report, null, 2));
writeFileSync(root + "/regression.xml", junit(rows));
writeFileSync(root + "/summary.md", md);
if (env.GITHUB_STEP_SUMMARY) appendFileSync(env.GITHUB_STEP_SUMMARY, md);
console.log(md);
if (failed || !validateSnapshot(report, report.version, report.sha))
  process.exitCode = 1;

if (!process.exitCode && process.argv.includes("--pages")) {
  const copy = spawnSync(
    process.execPath,
    ["ci/publish.mjs", root + "/regression.json"],
    { stdio: "inherit" },
  );
  if (copy.status !== 0) process.exitCode = 1;
}
