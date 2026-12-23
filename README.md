# TriageKit 2.6.0 · Web and mobile QA with Langflow

[Search Docs](https://dorofei23.github.io/langflow-triagekit/?demo=docs) · [What’s new](https://dorofei23.github.io/langflow-triagekit/?demo=new) · [User guide](docs/README.md) · [Open TriageKit](https://dorofei23.github.io/langflow-triagekit/) · [Test your app](https://dorofei23.github.io/langflow-triagekit/?demo=app) · [Open Workspace](https://dorofei23.github.io/langflow-triagekit/?demo=workspace) · [Studio graph](Studio.json) · [Portable flow](TriageKit.json) · [Regression suite](evaluation/cases.json)

[![Checks](https://github.com/Dorofei23/langflow-triagekit/actions/workflows/checks.yml/badge.svg)](https://github.com/Dorofei23/langflow-triagekit/actions/workflows/checks.yml)
[![Pages](https://github.com/Dorofei23/langflow-triagekit/actions/workflows/pages.yml/badge.svg)](https://github.com/Dorofei23/langflow-triagekit/actions/workflows/pages.yml)

Start on **Home** to create a test plan, record a sample test or test your app. **Try live demo** compares a bug and its fix. Open **Help** from any screen to find a task without leaving your work.

[![Searchable guides with examples](docs/guides.png)](https://dorofei23.github.io/langflow-triagekit/?demo=docs)

[**Record a test without installing anything**](https://dorofei23.github.io/langflow-triagekit/?demo=record). Change the sample bag quantity, select **Finish & replay**, then download a Playwright test for the same clicks and final count.

[![A recorded shopping flow with three steps and a final assertion](web/public/guides/record.gif)](https://dorofei23.github.io/langflow-triagekit/?demo=record)

For your own app, choose **Test your app → Record actions**. Pair Local Runner, start recording and perform the flow in the new Chrome window. Choose **Pick result**, select visible text, then **Finish**. [Review and replay your recording](docs/local-runner.md#record-a-test) before exporting.

**Test your app** runs a real check in local Chrome. Enter your web app URL and try `Click "Add to cart", reload and expect "1 item"`. Pair the [Local Runner](docs/local-runner.md) with a one-time code, review the steps and run. Compare screenshots, copy the result or export a Playwright test. Use a same-origin test environment and synthetic data.

**Need a plan?** Describe a mobile bug or attach a screenshot. TriageKit retrieves similar issues, drafts a regression plan and shows how each stage reached its decision. The [Browser Agent](docs/browser.md) can run six supported scenarios in an isolated demo app. A reviewer decides what to test or file.

Choose **Try live demo** to run the same double save on two builds of Fieldnotes. Compare the screenshots and record counts, then export the evidence or try your own report.

[Watch the 38-second sample app walkthrough (MP4)](https://github.com/Dorofei23/langflow-triagekit/releases/download/v2.3.0/walkthrough.mp4) · [First run and examples](docs/experience.md)

[![One click runs a browser test before and after the fix. Two saved records become one.](docs/triagekit.gif)](https://dorofei23.github.io/langflow-triagekit/)

[Try the payment example](https://dorofei23.github.io/langflow-triagekit/?demo=auto) · [How Auto and plan versions work](docs/adaptive.md)

## Automated regression

[Inspect the deployed build](https://dorofei23.github.io/langflow-triagekit/?demo=ci) · [Run locally or in GitHub Actions](docs/ci.md)

Every deployment checks six scenarios on two layouts against buggy and fixed builds. The Workspace summary shows the observations for the deployed commit. Choose a row to try the scenario yourself. For failures, the Actions run includes JUnit, screenshots, video and traces.

## Try self-healing and replay

[Open the redesigned editor](https://dorofei23.github.io/langflow-triagekit/?demo=heal) and choose **Analyze & test**. The Save button now has a different ID and label. Inspect the replacement above the evidence, then expand **Replay options & history** to repeat the test or try two matching buttons. [How matching and confirmation work](docs/browser.md#self-healing-and-replay)

## Reproduce a bug in the browser

[Open Fieldnotes](https://dorofei23.github.io/langflow-triagekit/?demo=browser) and choose **Analyze & test**. Watch Save create two notes, inspect the evidence, then choose **Test fixed build**. Export the Playwright test to run the assertion independently. The [local runner](docs/browser.md) also records video and traces. No account or model download is required for the public example.

[![Browser Agent with observed results and step snapshots](docs/browser.png)](https://dorofei23.github.io/langflow-triagekit/?demo=browser)

## First run

1. Choose **Duplicate save** or describe your own issue. You can attach a screenshot or import a plain text or Markdown report.
2. Select **Generate test plan** or press Ctrl+Enter or ⌘+Enter. Auto starts with a local check. Answer any follow-up questions in the plan or select **Add details** to change the report. Expand the evidence label to see why the plan needs review.
3. Select **Edit & review plan**. For Duplicate save, replace the unsupported delay with “Simulate a slow connection and tap Save twice.” Add a note, approve the plan and select **Continue to manual runs**.

[Result preview](docs/plan.png) · [Mobile preview](docs/workspace-mobile.png) · [Find a feature](docs/workspace.md)

## Manual regression runs

[Open the review sample](https://dorofei23.github.io/langflow-triagekit/?demo=review). Choose **Review → Manual runs** after approving a plan. Select the cases, enter your build and device, then record what you observed. Filter by the latest outcome and export all attempts. [Manual workflow and limitations](docs/regression.md)

![Sample observations on the manual regression page](docs/regression.png)

## Human review

Open **More → Review → Open sample** or use `?demo=review` on this build. Replace the invented delay with a slow connection, explain your decision and approve the plan. For your own report choose **More → Agents → Run team → Review plan**. [Workflow, checks and limits](docs/review.md)

![Review desk flags an unsupported delay despite a perfect judge score](docs/review.png)

## LLM-as-a-Judge

[Compare a draft and its revision](https://dorofei23.github.io/langflow-triagekit/?demo=judge) · [Rubric and limitations](docs/judge.md)

The first draft invents a two-second delay. Qwen gave it full marks, but a rule flagged the unsupported number. Select **Final plan** to see the repair. Select **Run team** to evaluate a new case locally, then open **Observability → Session** for scores and latency.

[![Judge comparing the first draft with the revised QA plan](docs/judge.png)](https://dorofei23.github.io/langflow-triagekit/?demo=judge)

## Observability & Evaluation

[Explore the dashboard](https://dorofei23.github.io/langflow-triagekit/?demo=metrics) · [Metrics and reproducibility](docs/observability.md)

On 30 new English and Russian reports, hybrid search found the expected source for **18 of 24** answerable cases. Keyword search found **11 of 24**. Both returned an unrelated source once on the six remaining reports. Select **RU**, inspect a missed case and compare the retrieved passages. Select **Session → Run 4 samples** to profile the pipeline on your device.

[![Benchmark dashboard with routing, retrieval and individual case results](docs/metrics.png)](https://dorofei23.github.io/langflow-triagekit/?demo=metrics)

## Agent team

[Open the agent network](https://dorofei23.github.io/langflow-triagekit/?demo=agents) · [How the agents work](docs/agents.md)

Select **Run team** for a fast rules walkthrough. Inspect turn 4 to see the Critic send an unsupported delay back to the QA Engineer. Use **Replay** to follow the recorded handoffs or **Pause at each handoff** to step through a new run.

Select **Qwen AI** for four separately prompted agents sharing a local model. The first run downloads about 500 MB. Installed Studio supports OpenAI with an API key. Both modes require human review.

[![A Critic returns an unsupported timing assumption for revision](docs/agents.png)](https://dorofei23.github.io/langflow-triagekit/?demo=agents)

## MCP investigation

[Try the investigation](https://dorofei23.github.io/langflow-triagekit/?demo=mcp) · [Connect GitHub, Linear and Sentry](docs/integrations.md)

Select **Generate test plan → Evidence** to investigate a duplicate save. Review the selected pull request, ticket and error, then remove a record and rerun. The public example uses synthetic data. Installed Studio queries the selected MCP services in parallel with scoped credentials. Only records you choose enter the QA analysis.

[![Investigation with three selected records](docs/investigation.png)](https://dorofei23.github.io/langflow-triagekit/?demo=mcp)

## Knowledge & RAG

[Open a preloaded example](https://dorofei23.github.io/langflow-triagekit/?demo=rag) · [Changelog](CHANGELOG.md) · [Roadmap](ROADMAP.md) · [Releases](https://github.com/Dorofei23/langflow-triagekit/releases)

Select **Generate test plan** and open **Compare**. The Save example includes AC-17, which specifies a three-second confirmation window. The generic template uses a two-second simulated network delay. These numbers describe different events. The numeric check flags literals absent from the retrieved passages for human review. It does not detect contradictions or verify entailment.

[![Side-by-side QA plans](docs/compare.png)](https://dorofei23.github.io/langflow-triagekit/?demo=rag)

For your own data open the [main playground](https://dorofei23.github.io/langflow-triagekit/) and choose **More → Knowledge base → Import files**. Use Markdown, TXT, LOG, CSV with headers, JSON arrays or an object with an issues array, or PDFs with selectable text. Up to 8 MB per file, 80 PDF pages and 120 total passages. Paragraphs, records and pages retain their locations. Long passages split at 420 characters with 45 characters of overlap. Text is whitespace-normalized. Remove a file before replacing it. Changing the library clears run history.

- **Quick** uses BM25 and query term coverage. **Semantic** adds cosine similarity. Each run ranks up to three passages and exposes scores under **Sources**. Scores are ranking signals. Empty results stay empty.
- **Qwen AI** with documents loads both models (about 645 MB on first use). The generator receives up to 155 characters per selected passage. The inspector shows the fuller retrieved passages. Review suggestions against the originals. Comparison executes twice with the same model settings, changing document access only. A second generation can take time.
- **Public demo** processes files in the browser. Saved text goes to origin-scoped IndexedDB only when explicitly enabled. Uncheck the option to erase saved passages. The sample URL bypasses saved documents. Avoid confidential data on shared devices and origins.
- **Installed Studio** receives all enabled passages as JSON and creates an in-memory Qdrant collection per request with MiniLM. If embeddings are unavailable it uses lexical search. OpenAI mode can send matches to OpenAI and comparison can incur two charges. Review evidence before sharing exports or posting to Linear.

## Local MCP server

After installing the Python requirements and running `python fetch_model.py`, run `python triage_mcp.py` from the repository root. Configure your MCP client with the absolute Python executable in that environment and the project working directory. For clients without a working-directory field, launch a wrapper that changes to the repository first.

```json
{
  "mcpServers": {
    "triagekit": {
      "command": "/absolute/path/to/.venv/bin/python",
      "args": ["triage_mcp.py"],
      "cwd": "/absolute/path/to/langflow-triagekit"
    }
  }
}
```

| Tool | Input | Output |
| --- | --- | --- |
| investigate_bug | query and selected providers | Scoped GitHub, Linear and Sentry evidence |
| triage_bug | report and optional chunks | Langflow plan, evidence and trace |
| search_knowledge | query and chunks | Ranked excerpts and scores |
| find_duplicates | report | Candidate synthetic tickets |
| generate_test_cases | report | QA draft and supported Detox template |

Example arguments for `search_knowledge`

```json
{"query":"Tapping Save twice created two records","chunks":[{"name":"policy.md","loc":"§1","text":"Tapping Save twice must create exactly one record."}]}
```

The stdio server uses supplied documents and can send search keywords to selected MCP services via investigate_bug. It cannot read your browser storage or arbitrary paths, send tickets, call OpenAI or execute generated tests. Your MCP client controls how it handles tool inputs and outputs. Treat retrieved content as untrusted.

## Try three cases in the browser

| Mode | Paste a report | Inspect |
| --- | --- | --- |
| Quick | Tapping Save twice created two records on a slow connection. | Review SAVE-03 and download its Detox or Playwright template. |
| Semantic | Cold launch from a URL sends me to the main screen. | Compare keyword results with MiniLM similarity to MOB-233. |
| Qwen AI | On Android the app crashes when I select a large photo for my avatar. | A local language model drafts a custom manual test. A second pass proposes a pass criterion. |

The default mode requires no account or weights. Semantic downloads about 145 MB on first use. Qwen downloads roughly 500 MB and can take minutes on a CPU. Use a modern desktop browser with enough memory. Open Advanced options to change the mode before submitting. The model sees the first 900 characters of the report and a bounded context of selected sources, playbooks and matches. Its proposals need review.

Attach a PNG, JPEG or WebP up to 8 MB. Tesseract extracts English and Russian text locally. Review the text before submitting. OCR can miss layout bugs, so describe any important visual details. The public app does not upload reports or screenshots. Reports are held in tab memory until refresh. Avoid confidential data.

## How execution works

```mermaid
flowchart TD
    A[Report and optional screenshot] --> B[Review local OCR]
    B --> C{Runtime}
    C -->|Pages| D[TypeScript stages in Studio graph order]
    C -->|Installed| E[FastAPI and Langflow Runtime]
    N[Selected MCP records or samples] --> F
    D --> F[Triage and retrieve evidence]
    E --> F
    F --> G{Plan}
    G -->|Known case| H[Playbook and test templates]
    G -->|Model enabled| I[Draft and review a proposal]
    G -->|Insufficient evidence| J[Ask for clarification]
    H --> K[Validate and review]
    I --> K
    K --> L[Markdown or test export]
    K -->|Installed only| M[Preview and confirm Linear issue]
```

- **Installed Studio** executes [Studio.json](Studio.json) via LFX on every analysis. Six nodes call [the installed Python operations](studio.py). Each returns a decision and measured duration. The API serializes local graph execution. The graph requires this repository on the Python path.
- **Public playground** compiles the stage order from graph edges at build time. React executes [browser implementations](web/browser.ts), including an optional [Qwen planner and review pass](web/qwen.ts) using WebAssembly. GitHub Pages provides static files. It does not run Python or access your Linear workspace.
- **Portable flow** runs independently. Review the embedded code and import [TriageKit.json](TriageKit.json) in Langflow 1.14.0 for the keyword router, BM25 and optional model selection. It needs no Studio modules.

**Workflow** shows actual stage timings, excluding UI rendering, model-independent setup and transport. **Knowledge base** contains 12 synthetic incidents across navigation, sync, duplicate saves, deep links, keyboard overlap and offline edits. **Architecture** explains the runtime boundaries.

The [vector index](vectors.py) caches two embeddings per ticket in SQLite and uses exact cosine similarity. MiniLM reads up to 128 tokens. When a report lacks an exact candidate, a semantic route must clear a minimum score and lead the next category by 0.055. A nearby ticket is only a suggestion. **Detox and Playwright** export reviewed templates for the six supported routes. Set your own test IDs, fixtures and URLs. Playwright targets the equivalent web flow. Custom proposals stay manual. No generated code executes automatically.

## Run locally

With Docker

```sh
docker build -t triagekit .
docker run --rm -p 127.0.0.1:8018:8018 triagekit
```

Or with Python 3.13, Node 24 and curl

```sh
python3.13 -m venv .venv
source .venv/bin/activate
python -m pip install -r requirements.txt
npm ci --ignore-scripts
npm run build
python fetch_model.py
npm start
```

Open [localhost:8018](http://127.0.0.1:8018/). This single-user service has no authentication. Keep it on loopback. Set optional server variables before startup or pass their names with Docker’s `-e` option.

| Variables | Effect |
| --- | --- |
| `OPENAI_API_KEY` | Opt into GPT-4.1 mini planning. The report, context and any attached image can be sent to OpenAI. API fees may apply. |
| `LINEAR_API_KEY` and `LINEAR_TEAM` | Enable [Linear MCP](https://linear.app/docs/mcp). Search sends the edited query on demand. Creation requires a preview and explicit confirmation. |

Use a sandbox team. Confirmation tokens are single-use and expire after five minutes. Check Linear before retrying a timeout. Keep credentials out of the frontend, flow export and version control.

## Evaluations

[![Recorded comparisons](docs/evaluations.png)](evaluation/results.json)

On [40 curated reports](evaluation/cases.json), the original router matched 15 labels, the portable rules matched 38 and the [recorded Studio run with MiniLM](evaluation/semantic.json) matched 40. The last two examples recovered by MiniLM describe a cold link launch and lost scroll position. The dataset and aliases were developed together. These are coverage checks, not an independent accuracy estimate. Model outputs can vary across platforms. No generative or vision model is scored here.

```sh
python -m unittest -v test_flow test_api test_studio test_knowledge test_integrations test_agents
python evaluate.py
python compare.py
npm run build:pages
node test_pages.mjs
node test_metrics.mjs
node test_judge.mjs
node test_review.mjs
node test_regression.mjs
node test_adaptive.mjs
node test_execution.mjs
node test_ci.mjs
npx playwright install ffmpeg
npm run regression -- --pages
python benchmark.py --check
npm run e2e
```

The last command launches a local test server and uses installed Chrome. Run `python build.py` for the portable flow or `python build_studio.py` for Studio after editing components. The Pages build checks the committed catalog against Python playbooks and pins model checksums.

Independent project inspired by Denys Linkov’s [Build AI Agents with Langflow](https://www.linkedin.com/learning/build-ai-agents-with-langflow). [Langflow license](LANGFLOW-LICENSE) · [Third-party notices](docs/third-party.txt) · [MiniLM](https://huggingface.co/Xenova/paraphrase-multilingual-MiniLM-L12-v2) · [Qwen 0.5B](https://huggingface.co/Qwen/Qwen2.5-0.5B-Instruct-GGUF)
