# Changelog

Stable versions use Semantic Versioning. The package version drives the UI, page title and release tag. Model assets have a separate models-v1 tag.

## 2.6.0 · Simpler navigation and searchable guides

[Open TriageKit](https://dorofei23.github.io/langflow-triagekit/) · [Search Docs](https://dorofei23.github.io/langflow-triagekit/?demo=docs) · [What’s new](https://dorofei23.github.io/langflow-triagekit/?demo=new)

- Start with a task on Home. History and Help stay visible. More groups Workspace and specialist tools.
- Connect Local Runner in three steps and return to your draft.
- Read a result summary and see a suggested next action after planning, recording or running a test.
- Watch short GIFs for the demo, planning, recording and setup on demand.
- Open What’s new for a guided tour of this release.
- Search 15 guides with examples, direct links and detailed references. GitHub and in-app instructions share one source.

The sample store runs in the browser. Testing your own site still requires Local Runner, Chrome and an authorized single-origin test environment.

## 2.5.1 · Reliable recording restart

- [Record a browser test](https://dorofei23.github.io/langflow-triagekit/?demo=app) or [try the sample store](https://dorofei23.github.io/langflow-triagekit/?demo=record).
- Wait for Chrome to close before reporting a finished or discarded recording. The UI waits for the response to finish before enabling the next recording.
- Added a regression test that delays shutdown beyond the previous grace period and immediately starts a second recording.
- Restart with the attached 2.5.1 runner for the updated session lifecycle. [Recording guide](https://github.com/Dorofei23/langflow-triagekit/blob/v2.5.1/docs/local-runner.md#record-a-test).

## 2.5.0 · Record actions and export a Playwright test

- [Try recording in the sample store](https://dorofei23.github.io/langflow-triagekit/?demo=record). Replay your clicks from an empty bag and export a runnable test. No installation is needed for the demo. A short captioned walkthrough is attached as MP4 and GIF.
- [Test your own app](https://dorofei23.github.io/langflow-triagekit/?demo=app) with the attached Local Runner 2.5. Choose Record actions to open a dedicated Chrome window with visible controls for selecting the expected text, finishing or discarding.
- Review and remove steps, supply synthetic form values and replay in a clean context. The recorder skips password fields and omits typed values. Review labels, screenshots and selected text before sharing.
- CI exercises recording against a separate test store and runs the exported Playwright spec.

Recording supports up to six labelled clicks, text field edits and reloads on a single authorized origin, plus a visible text check. Recording and replay both act on the application. Use a disposable test environment. [Guide and limits](https://github.com/Dorofei23/langflow-triagekit/blob/v2.5.0/docs/local-runner.md#record-a-test).

## 2.4.0 · Test your app

- [Test your app](https://dorofei23.github.io/langflow-triagekit/?demo=app) opens a short form for the app URL, scenario and desktop or mobile layout. The existing sandbox and report editor stay available.
- Run the attached Local Runner package with Node.js 22.16+ and Chrome. Pair once, review the steps and follow snapshots from a fresh local Playwright session. [Setup and examples](https://github.com/Dorofei23/langflow-triagekit/blob/v2.4.0/docs/local-runner.md)
- Use explicit click, fill and reload steps with one final visible text assertion. On Pages, optional on-device Qwen drafts a simple button scenario and suggests a follow-up after execution.
- Compare before and after, enlarge screenshots, rerun, copy a report or export JSON evidence and a standalone Playwright spec.
- CI now checks the runner against an independent store fixture and executes the exported test.

Use an authorized single-origin web test environment. Write requests need explicit opt-in. Mobile emulates a viewport in Chrome. Native apps and cross-origin login are outside this release. The attached GIF and video cover the no-install sample app.

## 2.3.0 · From a bug report to a verified example

- [Open TriageKit](https://dorofei23.github.io/langflow-triagekit/) and choose **Try live demo**. A single click runs the double-save scenario on two sandbox builds. Compare the observed counts and screenshots, replay or export the evidence.
- Watch the four-step animated preview, pause it or step through it with reduced motion. The optional captioned video shows both the demo and a custom report.
- Start with a developer, QA or product example, or [go straight to Workspace](https://dorofei23.github.io/langflow-triagekit/?demo=workspace). Copy a plan for your team. Existing deep links and advanced tools remain available.
- Added desktop and mobile coverage for the guided flow, cancellation, downloads, reduced motion and video playback. The release includes the GIF, MP4 and share image.

The demo verifies Fieldnotes only. A plan for your own product still needs testing on that product.

## 2.2.0 · GitHub Actions and automated regression

[Explore the build report](https://dorofei23.github.io/langflow-triagekit/?demo=ci) · [Regression guide](https://github.com/Dorofei23/langflow-triagekit/blob/v2.2.0/docs/ci.md)

- Run 24 Playwright checks on pushes and pull requests, weekly or on demand. Pages requires all checks to pass.
- Verify known defects on A and corrected behavior on B across original and updated layouts.
- Inspect the Actions summary, JUnit results and evidence bundle. Download artifacts within seven days.
- Open the deployed commit's report in Workspace and select a scenario to retest in the sandbox.

The matrix covers six bundled Fieldnotes scenarios. Manual and scheduled checks leave the deployed snapshot unchanged.

## 2.1.0 · Self-healing and replay

[Try the changed UI](https://dorofei23.github.io/langflow-triagekit/?demo=heal) · [Execution guide](https://github.com/Dorofei23/langflow-triagekit/blob/v2.1.0/docs/browser.md#self-healing-and-replay)

- Recover a missing control by role and known label across six Fieldnotes scenarios. Inspect the replacement alongside the result.
- Confirm ambiguous matches before a click. Stop on unknown targets or unexpected observations.
- Replay a scenario once or three times in clean sandboxes and inspect the last eight attempts in Workspace.
- Export resolved Playwright locators and JSON evidence. Run repeated comparisons in Chrome with `npm run agent -- all both updated 2`.

Matching is rule-based and scoped to the demo app. The original assertions stay unchanged. Local unattended runs stop on ambiguity.

## 2.0.0 · Browser Agent

[Run the demo](https://dorofei23.github.io/langflow-triagekit/?demo=browser) · [Execution guide](https://github.com/Dorofei23/langflow-triagekit/blob/v2.0.0/docs/browser.md)

- Run six predefined scenarios from Workspace against buggy and fixed builds of Fieldnotes.
- Inspect observed DOM states and step snapshots, stop a run, compare outcomes and reopen evidence from History.
- Download a JSON report and standalone Playwright test. Use the local Chrome runner for native screenshots, video and traces.
- Keep planning as the default. The demo runs in an isolated browser frame. Unrecognized or edited instructions never execute as code.

Results apply to the bundled web fixtures only. Existing plans, agent workflows, reviews and manual runs remain available.

## 1.9.0 · Adaptive triage

[Try the payment example](https://dorofei23.github.io/langflow-triagekit/?demo=auto) · [Guide](https://github.com/Dorofei23/langflow-triagekit/blob/v1.9.0/docs/adaptive.md)

- Answer up to three questions inline in English or Russian to turn a vague report into a reviewable plan.
- Start in Auto with local matching and optional document retrieval. Opt into semantic fallback or request a model explicitly.
- Refine a plan in plain language, restore earlier versions and export or review the selected revision.
- Expand the evidence label to see the routing decision, direct matches and review warnings.

All four changes live in Workspace. Versions stay in tab memory. Evidence labels are heuristic and device testing remains manual.

## 1.8.0 · Simpler workspace

[Open Workspace](https://dorofei23.github.io/langflow-triagekit/) · [Feature guide](https://github.com/Dorofei23/langflow-triagekit/blob/v1.8.0/docs/workspace.md)

- Start with a blank mobile bug report, pick an example or import TXT or Markdown. Use Options for models, documents and MCP.
- Move directly from a generated plan to editing, human approval and manual regression. A vague report prompts a follow-up instead.
- Reopen recent reports in History. Find analysis and evaluation tools under More, inspect a run under How it worked and access test templates under Tools & code.
- Ask for more detail when a generic appearance report resembles an unrelated ticket.
- Keep existing demo links, on-device processing and installed integrations. History and reviews still live only in the current tab.

## 1.7.0 · Manual regression runs

[Start with a sample plan](https://dorofei23.github.io/langflow-triagekit/?demo=review) · [Run instructions](https://github.com/Dorofei23/langflow-triagekit/blob/v1.7.0/docs/regression.md)

Replace the two-second delay with a slow connection, add a review note, approve the plan and select **Manual runs**.

- Group approved cases by build and device under Review → Manual runs. Record observed behavior and mark a case passed, failed or blocked.
- Retain prior attempts when retesting. Filter by the latest outcome and export all cases as Markdown or JSON.
- Keep an approved snapshot in each run. Reopening a plan locks the old case for further recording.
- Import a 1.6 Review JSON file as a pending plan and approve again. Refreshing clears in-memory runs. Device execution remains manual.

## 1.6.0 · Human review

[Open the review queue](https://dorofei23.github.io/langflow-triagekit/?demo=review) · [Workflow and limits](https://github.com/Dorofei23/langflow-triagekit/blob/v1.6.0/docs/review.md)

- Move a proposed plan from Agents into a tab-local review queue. Try the duplicate-save example at `?demo=review`.
- Edit actions and expected results with immediate rule feedback. Inspect original advice and explain approval or requested changes.
- Reopening a decision invalidates approval. Export the decision history as JSON or the approved manual test as Markdown.
- The queue lives in memory. Review is a local decision without identity verification or device execution.

## 1.5.0 · LLM-as-a-Judge

[Try the judge](https://dorofei23.github.io/langflow-triagekit/?demo=judge) · [Rubric and limitations](https://github.com/Dorofei23/langflow-triagekit/blob/v1.5.0/docs/judge.md)

- Automatically grade team answers for relevance, grounding and testability when enabled. Inspect model feedback, deterministic warnings and separate first and final scores.
- Explore a recorded Qwen mistake instantly or rerun the case on device. Installed Studio offers opt-in grading via up to two extra OpenAI calls.
- Compare final scores, human ratings, token usage and grading times in Observability. Keep the team answer if evaluation fails or stops.
- Export assessments as JSON. Session metrics omit answer text and free-form feedback. Scores are advisory and require human review.

## 1.4.0 · AI Observability & Evaluation

[Open Observability](https://dorofei23.github.io/langflow-triagekit/?demo=metrics) · [Metric definitions](https://github.com/Dorofei23/langflow-triagekit/blob/v1.4.0/docs/observability.md)

- Compare keyword and hybrid retrieval on 30 synthetic English and Russian reports. Inspect routing errors, source ranks and false positives, rerun the benchmark and export JSON.
- Track run outcomes, median and P95 latency, individual agent turns and usefulness ratings in the current tab. Run four samples without a provider key.
- Inspect reported Qwen and OpenAI token counts. Installed users can enter provider rates to estimate cost.
- Reproduce the Studio snapshot in CI. Hybrid retrieved the labeled source in 18/24 cases at depth three, compared with 11/24 for keyword search. This benchmark covers routing and retrieval only.

## 1.3.0 · Agent team

[Run the interactive demo](https://dorofei23.github.io/langflow-triagekit/?demo=agents) · [Architecture and limits](https://github.com/Dorofei23/langflow-triagekit/blob/v1.3.0/docs/agents.md)

- Follow Supervisor, Investigator, QA Engineer and Critic on a live network. Inspect role outputs and durations, pause, cancel or replay a completed run.
- Choose a fast rules walkthrough or run separate model calls using on-device Qwen or installed OpenAI. The installed investigator uses Langflow Studio.
- Review the original and revised plan. One correction is allowed. Unresolved feedback is returned for human review.
- Export Markdown and JSON. The existing Playground and MCP tools remain available. Rebuild local Studio to enable the new role endpoint.

## 1.2.0 · MCP investigations

[Try the interactive investigation](https://dorofei23.github.io/langflow-triagekit/?demo=mcp) · [Configure local connections](https://github.com/Dorofei23/langflow-triagekit/blob/v1.2.0/docs/integrations.md)

- Search scoped GitHub issues and PRs, Linear tickets and Sentry errors from the installed dashboard or the new investigate_bug MCP tool.
- Select evidence, inspect source links, compare releases and export a hypothesis for review. Each provider reports its own search status.
- Try the public demo with ten synthetic records and three preselected examples. The browser demo needs no credentials.
- Rebuild the dashboard or container for local use. Integrations are optional. Sentry requires an existing hosted MCP OAuth access token. Protocol tests use simulated provider responses.

## 1.1.0 · Knowledge & RAG

[Try the sample report and policy](https://dorofei23.github.io/langflow-triagekit/?demo=rag). Select **Analyze report**, then **Compare**.

- Import Markdown, plain text, logs, CSV, JSON and text PDFs. Keep files in the session or opt in to IndexedDB.
- Inspect ranked excerpts, locations and scores. Export the evidence to Markdown and flag numbers absent from the retrieved text.
- Compare two real runs. Qwen uses hybrid retrieval with documents. Quick mode shows supporting excerpts beside the original template.
- Run a local read-only MCP server with four tools. Installed Langflow uses request-scoped Qdrant for document similarity.
- The document library starts empty after upgrading. Existing API requests remain valid. Rebuild the container or install the updated Python and npm dependencies for local use.

## 1.0.0 · AI Triage

- Six-stage Langflow Studio runtime and public in-browser dashboard.
- Local Qwen and MiniLM inference, screenshot OCR, Linear preview and QA exports.
