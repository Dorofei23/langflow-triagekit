# Automated regression · TriageKit 2.2

[Open the build report](https://dorofei23.github.io/langflow-triagekit/?demo=ci) and select a scenario. The report fills the editor and enables the sandbox. Select **Analyze & test** to start a fresh local retest. This action runs Fieldnotes in your browser and never dispatches a GitHub job.

![Regression panel from a local verification run](ci.png)

## When checks run

[Fieldnotes regression](../.github/workflows/regression.yml) runs automatically on pull requests and pushes to branches other than main. On main, [Pages](../.github/workflows/pages.yml) calls the same workflow before building and deploying. A failing regression blocks that deployment. The existing release job requires both Pages and TriageKit checks to succeed on the current main commit.

The regression workflow also runs on Mondays at 05:17 UTC. To run it on demand, use [Actions → Fieldnotes regression → Run workflow](https://github.com/Dorofei23/langflow-triagekit/actions/workflows/regression.yml). Scheduled, manual and pull request checks do not republish the site. The UI links to the exact Actions attempt for the deployed build. A later failed or scheduled run does not replace that snapshot. Branch protection remains a repository setting.

## What counts as a pass

Each of the six Fieldnotes scenarios runs in a fresh Chrome context on the original and updated layouts, against both builds. The 24 checks include 12 negative controls on A and 12 checks of corrected behavior on B. For example, A must produce two records after a double save and B must produce one. The totals describe fixture behavior, not a production pass rate.

[Independent expectations](../web/ci.ts) keep the expected observations separate from the application. The [report evaluator](../ci/report.mjs) verifies the route, build, layout, action order, locator decisions, intermediate states, final value and verdict. The updated layout must exercise self-healing. Errors, missing evidence, inconclusive results and a failed browser process fail the job. There are no automatic retries to mask a failure.

## Investigate a failure

1. Open the Actions run summary and find the route, layout and build in the failed row.
2. Download **fieldnotes-evidence** from that run. It includes a Markdown table, JSON, JUnit XML and per-run evidence when available. Artifacts are configured for seven days. Inspect a trace locally with `npx playwright show-trace path/to/trace.zip`.
3. Run the same case, for example `npm run agent -- SAVE-03 fixed updated`. Check the intermediate observations and locator decisions before changing the application or the baseline.

The workflow uses read-only repository permissions. It needs no model API keys or user reports. Only validated summary fields reach Pages. Video, traces and detailed logs remain separate downloadable Actions artifacts. Anyone with artifact access may be able to read them. The page checks the report version and commit, and omits a passing status if the snapshot is missing, stale or incomplete.

## Run locally

Use Node 24, installed Google Chrome and the Playwright video encoder.

```sh
npm ci --ignore-scripts
npx playwright install ffmpeg
node test_ci.mjs
npm run regression
```

The command prints the evidence directory under `.cache/regression/` and returns a nonzero exit code on failure. Open `summary.md` for the matrix or import `regression.xml` into a JUnit viewer.

After building Pages with the normal Python dependencies, use `npm run regression -- --pages` to write the successful local snapshot into `pages/regression.json`. Local reports are labeled **Local regression**. A new Pages build recreates that directory. Studio and Docker keep their existing workflows. This suite covers the bundled web fixtures only.
