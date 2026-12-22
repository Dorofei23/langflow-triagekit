# Manual regression · 1.7.0

A reviewed plan describes what should happen. A manual run records what a tester actually observed on a specific build and device.

## Try the workflow

1. Open `?demo=review` on the 1.7 build. Correct the unsupported delay and [approve the sample](review.md). For your own cases, send plans from Agents or choose **Import review**.
2. Select **Review → Manual runs**. Enter a build identifier, device and OS. Choose one or more approved plans. Select **Start manual run**. Each case starts as Untested.
3. Perform the steps on the target device. Enter the observation and choose **Record passed**, **Record failed** or **Record blocked**. A result requires text. Use Blocked if a missing prerequisite prevents testing.
4. Retesting adds a dated attempt. The counters use the latest status per case. Click a counter to filter the list. A new build or device warrants a new run.
5. Download **Run Markdown** or **Run JSON** before refreshing. Both include all cases in the selected run and all attempts, even when filtered. Review the contents for sensitive data.

## What carries over

A run snapshots the case, approved steps, expected result, review note and decision time. Reopening a plan makes the old case read-only. Later approval allows new runs. It never rewrites earlier observations. A run export is a report, not a restorable session.

Import accepts one `triagekit.review.v1` Review JSON file up to 256 KiB. The importer checks the report and plan fields, retains the route when present and assigns a fresh local ID. It discards approvals, model grades, source passages and history. Verify the new pending plan against the original evidence. Numbers that relied on omitted passages can require revision.

## Limits and verification

The browser stores plans and recorded results in tab memory. Refresh clears them. Entered observations must be recorded before leaving a run. Anyone using the tab can record results. TriageKit does not control the device, verify identity or independently confirm an observation. Screenshot data and test fixtures are illustrative.

Run `node test_regression.mjs` to check multi-case counts, duplicate prevention, reapproval, stale plans and retest history. After building Pages, run `npm run e2e -- e2e/regression.spec.ts` for the browser workflow. For the installed build use `npm run e2e -- --config playwright.installed.cjs` with the Python environment active.

## Local results for the 1.7.0 candidate

Both TypeScript builds and the six Node checks passed. Chrome passed 21 of 21 Pages scenarios with real local Qwen and MiniLM, and 7 of 7 installed scenarios with simulated paid provider responses. An additional compatibility check built a reviewed card with the 1.6.0 code, serialized the review envelope and verified that 1.7 retained edited fields and discarded approval history.

Neither candidate was pushed. No new GitHub Actions, Docker or public Pages verification was performed for these candidates. The Python unit suite was last run for 1.5.0. Neither candidate changes the Python runtime.
