import { readFileSync, writeFileSync } from "node:fs";
import { validateSnapshot } from "../web/ci.ts";
const data = JSON.parse(readFileSync(process.argv[2], "utf8"));
const { version } = JSON.parse(readFileSync("package.json"));
const sha = process.env.GITHUB_SHA || "local";
if (
  !validateSnapshot(data, version, sha) ||
  data.run !== (process.env.GITHUB_RUN_ID || "local")
)
  throw Error("Incomplete, stale or failing regression report");
const { schema, run, attempt, finished, checks } = data;
writeFileSync(
  "pages/regression.json",
  JSON.stringify({
    schema,
    version,
    sha,
    run,
    attempt,
    finished,
    checks: checks.map(
      ({ route, layout, build, expected, actual, passed }) => ({
        route,
        layout,
        build,
        expected,
        actual,
        passed,
      }),
    ),
  }),
);
