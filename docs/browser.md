# Browser Agent · TriageKit 2.0

[Open the duplicate-save demo](https://dorofei23.github.io/langflow-triagekit/?demo=browser). Select **Analyze & test**, watch Fieldnotes run and choose **Test fixed build**. A fresh editor should show one record instead of two. Select a snapshot to download it. **Evidence JSON** includes elapsed times, observations, errors and images. **Playwright test** downloads an executable regression assertion.

![Observed changes after a double submission](browser.png)

## What runs

On a blank Workspace the default remains planning only. Check **Test in demo app** before submitting, or choose **Run in sandbox** on a supported result. The demo link preselects the checkbox. Opening the link executes nothing. Stop interrupts the run and releases the frame.

The existing triage pipeline picks a playbook. The Browser Agent maps its ID to a bounded sequence of browser actions, checks intermediate observations, and compares the final DOM value to known outcomes. It never evaluates generated code, report text or custom plan edits. Model use in planning remains optional. Unsupported cases stay manual.

| ID | Fieldnotes scenario | Build A | Build B |
| --- | --- | --- | --- |
| SAVE-03 | Double-submit a note during a delayed save | 2 records | 1 record |
| NAV-01 | Open row 40 and return | Row 1 | Row 40 |
| SYNC-02 | Publish a change while away and resume | Original | Updated |
| LINK-04 | Open a cold link to note 42 | All notes | Note 42 |
| INPUT-05 | Tap the input and hit-test Save with a keyboard overlay | Covered | Reachable |
| QUEUE-06 | Restart the offline editor and reconnect | No drafts | Meet at noon |

**Reproduced** requires a match to the known failure after every precondition passes. **Not reproduced** requires the expected final state. Timeouts, interrupted runs, unexpected states and execution errors are **Inconclusive**. Results are scoped to Fieldnotes. Deep links, the keyboard, connectivity, list position and app lifecycle are modeled inside the fixture. They do not certify a mobile device or the reporter's app.

## Isolation and evidence

Pages and Studio run a fresh scripted iframe with an opaque origin for each build. A private MessageChannel carries predefined action IDs and DOM observations. The frame has no access to application storage or remote resources. The public runner dispatches DOM actions, including two Save activations. It renders cloned DOM snapshots to PNG. If the browser cannot render them, the step remains available as text. The latest run and comparison stay with the report in tab memory. Download evidence before clearing history or reloading.

## Independent Playwright run

Use Node 24 and installed Chrome from the repository root. The Playwright video encoder is required. The Chromium install command also installs its matching encoder.

```sh
npm ci --ignore-scripts
npx playwright install chromium
npm run agent -- SAVE-03 buggy
npm run agent -- all both
```

The CLI accepts a playbook ID or `all` and a build of `buggy`, `fixed` or `both`. It intercepts the fixture document from disk, blocks other requests and creates a clean Chrome context for each run. Playwright drives the real controls and captures native screenshots, video, trace, console errors, request failures and response statuses in `.cache/browser/run-*/`. Each directory includes a JSON report and a standalone test. Inspect the trace with `npx playwright show-trace path/to/trace.zip`. Keep generated artifacts local unless reviewed for disclosure.

The CLI verifies the expected outcome of each fixture, including the known defect on A. An exported regression test always asserts correct behavior, so it should fail on A and pass on B. Place the downloaded file in a Playwright test directory and run it with Chrome. By default it opens the public fixture. Set `BASE_URL` to a trusted directory URL ending in a slash to run against your own hosted copy of Fieldnotes. Arbitrary applications require adapting the locators, steps and assertions. No server accepts an arbitrary test URL.

## Flow

```mermaid
flowchart LR
  R[Report] --> P[Triage playbook]
  P --> C{User opted in?}
  C -->|Yes, supported| A[Browser Agent]
  C -->|No or unsupported| H[Manual review]
  A --> F[Fresh Fieldnotes instance]
  F --> D[Observe DOM]
  D -->|Step verified| A
  D -->|Final or interrupted| V[Verdict and evidence]
  V --> T[Playwright regression test]
```
