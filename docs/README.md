# TriageKit user guide

Start with a task. The sample store and test planner work in your browser. Testing your own website requires Chrome and Local Runner.

## Get started

### See a bug and its fix

Choose Try live demo on Home to run a sandbox test. The same double save creates two notes in the first build and one in the second. Compare both screenshots.

1. Try live demo on Home
2. Watch the two saves in Fieldnotes
3. Compare Before fix and After fix, then open Test plan and downloads

Two records before the fix and one afterwards confirm this particular example. Your own app is untouched.

[Read online](https://dorofei23.github.io/langflow-triagekit/?demo=docs#intro) · [Short GIF](../web/public/guides/demo.gif)

[Open TriageKit](https://dorofei23.github.io/langflow-triagekit/) · [Full guide](experience.md)

### Create a test plan

Paste a bug report or attach a screenshot for OCR in Workspace. Select Generate test plan and review the steps before copying the report. No browser test runs by default.

1. Open Workspace and describe one action, the unexpected result and what you expected
2. Use Screenshot to extract text locally if needed. Correct it before submitting
3. Choose Generate test plan and review the steps. Use Copy report or download Markdown

Try “On Android, opening the keyboard hides Save in the last field. Save should stay visible.” You can attach the resulting steps to a ticket.

[Read online](https://dorofei23.github.io/langflow-triagekit/?demo=docs#plan) · [Short GIF](../web/public/guides/plan.gif)

[Open TriageKit](https://dorofei23.github.io/langflow-triagekit/?demo=workspace) · [Full guide](workspace.md)

### Record a test

Try the sample store. Add an item and choose Finish & replay. Download the Playwright test after the replay passes. No installation needed.

1. Choose Add to cart twice and Remove once
2. Choose Finish & replay to repeat the clicks from an empty bag
3. Check the final count and choose Export test. Run the file from a Playwright project with npx playwright test bag.spec.js

The bag should contain one item. The example runs against this sample store. For your own site choose Test your app, then Record actions.

[Read online](https://dorofei23.github.io/langflow-triagekit/?demo=docs#record) · [Short GIF](../web/public/guides/record.gif)

[Open TriageKit](https://dorofei23.github.io/langflow-triagekit/?demo=record) · [Full guide](local-runner.md#record-a-test)

### Test your own web app

Enter an authorized URL. Choose Write steps or Record actions. Pair Local Runner using Node.js and Chrome, then review the result. Use synthetic data. Mobile emulates a touch viewport.

1. Install Chrome and Node.js 22.16+ on the same computer. Enter an authorized web app URL
2. Select Set up Local Runner and run the displayed command in your terminal. Paste its one-time code and connect
3. Write steps or choose Record actions. In Chrome, choose Pick result, click a short label and finish
4. Supply synthetic values, review the steps and run. Inspect screenshots before exporting

Try Click “Add to cart”, reload and expect “1 item” with your own labels. Use a disposable account. Up to six actions on one origin. Screenshots can include private details.

[Read online](https://dorofei23.github.io/langflow-triagekit/?demo=docs#app) · [Short GIF](../web/public/guides/setup.gif)

[Open TriageKit](https://dorofei23.github.io/langflow-triagekit/?demo=app) · [Full guide](local-runner.md)

### Troubleshoot Local Runner

If pairing fails, keep the terminal open and check the connection before starting over.

1. Use the same computer and Chrome tab. Grant local network access only to the trusted controller
2. If the code was used or expired, stop the runner with Ctrl+C, run the command again and paste the new code
3. If a test is incomplete, compare the URL origin, visible labels and blocked requests. Do not enable writes on production

A different port is a different origin. Use an authorized single-origin test build. Native apps and cross-origin login require other tooling.

[Read online](https://dorofei23.github.io/langflow-triagekit/?demo=docs#troubleshooting)

[Open TriageKit](https://dorofei23.github.io/langflow-triagekit/?demo=app) · [Full guide](local-runner.md)

## Run and review

### Replay a browser test

Run a supported scenario in the demo app. Open Replay options & history to rerun it or inspect how self-healing handles changed controls.

1. Select Analyze & test in the demo
2. Inspect the replacement in the updated layout. Confirm ambiguous matches only after checking them
3. Expand Replay options & history to compare attempts or test the fixed build

An ambiguous Save button can stop a test. A stopped test is inconclusive, even if earlier actions passed.

[Read online](https://dorofei23.github.io/langflow-triagekit/?demo=docs#replay)

[Open TriageKit](https://dorofei23.github.io/langflow-triagekit/?demo=heal) · [Full guide](browser.md)

### Review a plan before testing

Open Review, check the proposed steps and add a note. Approve the plan or request changes before testing.

1. Open More → Review and load the sample
2. Check assumptions in the proposed steps. Add a note and request changes if necessary
3. Approve for testing when the plan matches the report

Replace an unsupported two-second delay with the slow connection the user actually described.

[Read online](https://dorofei23.github.io/langflow-triagekit/?demo=docs#review)

[Open TriageKit](https://dorofei23.github.io/langflow-triagekit/?demo=review) · [Full guide](review.md)

### Log a manual regression

After approval, choose Manual runs. Enter a build and device, then record what actually happened.

1. Approve a plan under More → Review
2. Choose Manual runs, describe the build and device and select a plan
3. Record the actual behavior. Save the result before retesting

For example, record a failure when Save creates two notes on the first build. Retest on the next build to preserve both observations.

[Read online](https://dorofei23.github.io/langflow-triagekit/?demo=docs#manual)

[Open TriageKit](https://dorofei23.github.io/langflow-triagekit/?demo=review) · [Full guide](regression.md)

### Check a deployed build

Expand the GitHub Actions summary on Pages. Inspect the CI results and choose a scenario to retest.

1. On Pages, expand the GitHub Actions check summary
2. Inspect the layout, build and observed result on each row
3. Open an individual case to repeat the scenario in the sandbox

A successful matrix covers six cases on two layouts and two builds. Check the commit before using the report.

[Read online](https://dorofei23.github.io/langflow-triagekit/?demo=docs#ci)

[Open TriageKit](https://dorofei23.github.io/langflow-triagekit/?demo=ci) · [Full guide](ci.md)

## Investigate

### Clarify a vague report

Answer the questions below the report. Refine a plan and compare its versions before sharing.

1. Open the payment example and choose Generate test plan
2. Answer the device and symptom questions
3. Check the revised expectation before sharing the plan

For a payment spinner, specify Android, a loading state that never ends and the expected confirmation.

[Read online](https://dorofei23.github.io/langflow-triagekit/?demo=docs#clarify)

[Open TriageKit](https://dorofei23.github.io/langflow-triagekit/?demo=auto) · [Full guide](adaptive.md)

### Search tickets and documents

Open Knowledge base to import sanitized files. Compare search results and inspect sources for the proposed plan.

1. Open More → Knowledge base and import a sanitized issue or document
2. Describe a similar problem in Workspace and generate a plan
3. Open Sources to check the match and Compare when available

Search for a duplicate save in a support log. Changing the knowledge base clears report history. Export work first.

[Read online](https://dorofei23.github.io/langflow-triagekit/?demo=docs#search)

[Open TriageKit](https://dorofei23.github.io/langflow-triagekit/?demo=rag) · [Full guide](../README.md#knowledge--rag)

### Connect GitHub, Linear or Sentry

Inspect sample MCP evidence on Pages. Live connections require a configured Studio installation.

1. Open the sample and generate a plan
2. Review the evidence and select only records relevant to the issue
3. For live services, configure Studio using the integration guide below

Match a Linear ticket to an Android error and related pull request. Public records are examples. Keep credentials out of the report.

[Read online](https://dorofei23.github.io/langflow-triagekit/?demo=docs#connect)

[Open TriageKit](https://dorofei23.github.io/langflow-triagekit/?demo=mcp) · [Full guide](integrations.md)

## AI and quality

### Inspect the agent workflow

Open Agents and enable Pause at each handoff. Follow the investigator and reviewer through a test plan.

1. Open More → Agents and enable Pause at each handoff
2. Run the team and inspect the messages between stages
3. Continue or stop, then send the completed plan to review

Look for a reviewer correcting an invented delay. Check the source before accepting the change.

[Read online](https://dorofei23.github.io/langflow-triagekit/?demo=docs#agents)

[Open TriageKit](https://dorofei23.github.io/langflow-triagekit/?demo=agents) · [Full guide](agents.md)

### Evaluate an answer

Inspect an example LLM judge score, its reasoning and the proposed changes. Review the plan yourself before approval.

1. Open the recorded judge example
2. Inspect the grade and compare the rationale to the source report
3. Request changes or send the plan to human review

A high score can coexist with an unsupported claim. Treat it as guidance for review.

[Read online](https://dorofei23.github.io/langflow-triagekit/?demo=docs#judge)

[Open TriageKit](https://dorofei23.github.io/langflow-triagekit/?demo=judge) · [Full guide](judge.md)

### Compare model quality and usage

Open Observability for pipeline results and timings. Evaluations lists regression cases. Architecture explains the runtimes.

1. Open More → Observability and inspect the example pipelines
2. Compare timing and quality using the same evaluation cases
3. Use Evaluations for individual cases and Architecture for runtime details

A fast answer can still select the wrong test. Compare both the route and the retrieved ticket.

[Read online](https://dorofei23.github.io/langflow-triagekit/?demo=docs#quality)

[Open TriageKit](https://dorofei23.github.io/langflow-triagekit/?demo=metrics) · [Full guide](observability.md)

---

To update this guide and the in-app Help together, edit [guides.json](../web/guides.json) and run `node docs/index.mjs`. Validate the links and generated text with `node docs/index.mjs --check`.
