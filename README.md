# TriageKit · Mobile QA with Langflow

[![Build and regression checks](https://github.com/Dorofei23/langflow-triagekit/actions/workflows/checks.yml/badge.svg)](https://github.com/Dorofei23/langflow-triagekit/actions/workflows/checks.yml)

Describe a mobile bug in your own words. Find related issues, review a QA plan, download a Detox test and optionally file an issue in Linear. The React dashboard runs locally. The default configuration requires no accounts or API keys.

## [Try TriageKit in your browser ↗](https://dorofei23.github.io/langflow-triagekit/)

Type an English or Russian report, select **Analyze report**, then inspect **Plan**, **Matches** and **Detox**. The public playground runs a TypeScript port of the routing rules with generated Langflow playbooks and Detox templates. It processes input in the tab. GitHub Pages serves static assets only. Linear and OpenAI require the local dashboard.

Optional semantic search runs MiniLM via WebAssembly. The first model-enabled run downloads roughly 145 MB. On mobile, try the default lightweight mode first. [Third-party notices](docs/third-party.txt).

The Pages workflow packages only the browser build and public model files. To reproduce after local setup, run `npm run build:pages`, `node test_pages.mjs` and `python -m http.server 8020 --bind 127.0.0.1 --directory pages`.

## Run the dashboard

With Docker, from this directory

```sh
docker build -t triagekit .
docker run --rm -p 127.0.0.1:8018:8018 triagekit
```

Or use Python 3.13, Node 24 and curl on macOS or Linux

```sh
python3.13 -m venv .venv
source .venv/bin/activate
python -m pip install -r requirements.txt
npm ci --ignore-scripts
npm run build
python fetch_model.py
npm start
```

Open [localhost:8018](http://127.0.0.1:8018/). Run **Analyze report** with the sample or paste `Дважды нажал сохранить и создалось две записи`. The latter should find MOB-192, suggest a delayed save test and produce a JavaScript file under **Detox**. Pick **Unclear** to see the clarification path. The last 15 runs stay in tab memory until refresh. Outputs are in English.

The first setup fetches about 130 MB of [multilingual MiniLM artifacts](https://huggingface.co/Xenova/paraphrase-multilingual-MiniLM-L12-v2). The downloader verifies both SHA-256 hashes. Skip this step on a fresh manual install for BM25 only. The semantic tests require the model.

## What runs where

```mermaid
flowchart TD
    UI[React + TypeScript] --> API[FastAPI on localhost]
    API --> P[Langflow playbook and history components]
    P --> V[MiniLM and SQLite vector index]
    V --> D[Langflow planner and evidence check]
    D --> Q[QA draft and Detox compiler]
    D -. optional .-> M[OpenAI]
    Q -. optional .-> M
    UI --> R[Review and confirm]
    R --> L[Linear MCP]
```

- **Retrieval** — The web API calls the same Python component classes as the portable Langflow graph. It adds an ONNX encoder, normalized vectors cached in SQLite and exact cosine search in NumPy over 12 synthetic tickets with two descriptions each. User queries are embedded in memory. The encoder reads up to 128 tokens. See [vectors.py](vectors.py) for thresholds, margin and ticket mappings.
- **Routing** — Keyword candidates take priority. On missing evidence, a sufficiently separated semantic match can propose a playbook. Heuristics can miss negation, especially across languages. Review the suggested route and similar issues. Unsupported cases can return a clarification.
- **Detox** — Local mode compiles a template for each supported playbook. In AI mode the model can select ordered setup actions, a test name and repetition. [The compiler](detox.py) validates the selections and emits fixed Detox calls. Replace testIDs, configure fixture reset and adapt the deep link or network stubs before running in your app’s Detox suite. CI checks JS syntax. It has no mobile simulator.
- **Scope** — This is a single-user localhost application. Keep the loopback binding. It has no user authentication. Avoid customer data, credentials and confidential logs.

## Optional integrations

Set variables in the server environment before starting. For Docker, pass the appropriate `-e VARIABLE_NAME` flags before the image name. Never put keys in the frontend, flow export or version control.

| Setting | Behavior |
| --- | --- |
| `OPENAI_API_KEY` | Enables the opt-in AI switch. Eligible reports, candidate playbooks and retrieved semantic references go to GPT-4.1 mini. A second call can tailor the Detox variant. Charges may apply. |
| `LINEAR_API_KEY` and `LINEAR_TEAM` | Enables manual search and issue creation through [Linear MCP](https://linear.app/docs/mcp). Use a scoped key and a sandbox team identifier supported by your MCP server. |

Search sends the edited query only when you click **Search Linear**. Inspect the team, title and description under **Review issue** before **Confirm creation**. The preview token is single-use, expires in five minutes and lives in one server process. If a request times out, check Linear before retrying. The adapter checks the advertised search and creation tool schemas and fails closed on incompatibility.

## Portable flow and reproducible evaluation

The standalone JSON uses BM25 and the original Langflow execution path. The dashboard adds semantic search, test generation and Linear. The numbers below describe the portable graph only.

**[Download the interactive replay](https://github.com/Dorofei23/langflow-triagekit/raw/refs/heads/main/demo.html)** · **[Get the Langflow graph](https://github.com/Dorofei23/langflow-triagekit/raw/refs/heads/main/TriageKit.json)** · [Inspect all results](evaluation/results.json)

Open the downloaded HTML locally. Filter 40 recorded runs by **Changed route** or **Missed cases**, compare the original and current decisions, and export a Markdown draft. No installation or API key required. To process a new report, use the graph below.

![How a navigation complaint becomes a QA draft](workflow.svg)

## Try three reports

Review the embedded Python in [TriageKit.json](TriageKit.json), import it into Langflow 1.14.0 and open Playground. Leave the optional key blank.

| Paste this report | What to inspect |
| --- | --- |
| On iOS, going back resets scroll to top. | NAV-01 suggests a scroll restoration test and retrieves MOB-118. |
| On return the scroll jumps and data is stale. | Two playbooks match. The offline router requests a single failing action. |
| The keyboard no longer covers Save. | A resolution cue suppresses the draft even though both keywords match. |

For the first case, scroll to row 40, open an item and go back. Check that the same row remains visible. Then cold-start the list through a deep link and check its initial position. Row 40 is a proposed fixture. Confirm the expected behavior with the product team.

## How the flow makes decisions

```mermaid
flowchart LR
    A[Chat Input] --> B[Find playbooks]
    B --> C[Rank similar issues]
    C --> D[QA planner]
    D --> E[Check evidence]
    E --> F[Chat Output]
```

1. [Find playbooks](components/retrieve.py) looks for a trigger and a symptom in the same sentence. Six English playbooks cover navigation, refresh, duplicate saves, deep links, keyboard overlap and offline edits.
2. [Rank similar issues](components/history.py) uses BM25 over 12 synthetic tickets with two descriptions each. It requires two shared terms, shows the overlapping words and returns up to two references. Similarity alone cannot authorize a draft.
3. [QA planner](components/plan.py) skips the model for missing evidence and selected negation or resolution cues. Offline it requires one candidate. With a key, GPT-4.1 mini can choose a retrieved ID, request clarification and suggest an additional check.
4. [Check evidence](components/review.py) rejects IDs outside the candidate set. The draft uses stored test steps and labels generated suggestions for review. A timeout or malformed selection leads to clarification. No tickets are created and no device tests are executed.

**Data boundary** — Use synthetic reports. When enabled, the model receives the full report and candidate playbooks. In the standalone graph, ticket history stays local. Store the key as a secret in Langflow and keep it out of exports. API calls may incur charges.

## What changed since the first version?

| Offline check | Original | Current |
| --- | ---: | ---: |
| Exact routing decisions, including clarification | 15 / 40 | 38 / 40 |
| Supported playbooks | 3 | 6 |
| Expected issue among the first two suggestions | — | 15 / 15 |

The [regression suite](evaluation/cases.json) contains 26 reports with a target playbook and 14 that should trigger clarification. The current flow drafted 24 correct plans, missed two and asked for clarification on all 14 ambiguous or unsupported inputs. Only 15 reports have a labeled reference.

These examples were developed alongside the rules. The original [baseline](evaluation/baseline.py) lacks three categories. The comparison measures coverage on this fixture set. It cannot estimate real-world accuracy or the benefit of an LLM.

**Inspect runs 37 and 38.** “Cold launch from a URL” misses the deep-link vocabulary. “The list starts over” misses scroll restoration. Both stop before the model. A useful next experiment would compare semantic candidate retrieval on independently written paraphrases while monitoring incorrect drafts.

## Reproduce the results

From the repository root with Node 24 and an activated Python 3.13 virtual environment, run

```sh
python -m pip install -r requirements.txt
python fetch_model.py
python -m unittest -v test_flow test_api
python evaluate.py
git diff --exit-code -- evaluation/results.json demo.html
```

The tests exercise the JSON export via LFX, compare component source, check retrieval and simulate model responses and failures. The evaluation replays the current exported graph, runs the original routing rules on the same inputs and rebuilds the standalone demo. All reported scores are offline.

After editing components, run `python build.py` before testing. Langflow assigns new node IDs on rebuild. The export includes built-in chat components under the [Langflow MIT license](LANGFLOW-LICENSE).

Independent project inspired by Denys Linkov’s [Build AI Agents with Langflow](https://www.linkedin.com/learning/build-ai-agents-with-langflow).
