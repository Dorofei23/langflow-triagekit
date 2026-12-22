# TriageKit 1.0 · Mobile QA with Langflow

[Open the playground](https://dorofei23.github.io/langflow-triagekit/) · [Studio graph](Studio.json) · [Portable flow](TriageKit.json) · [Regression suite](evaluation/cases.json)

[![Checks](https://github.com/Dorofei23/langflow-triagekit/actions/workflows/checks.yml/badge.svg)](https://github.com/Dorofei23/langflow-triagekit/actions/workflows/checks.yml)
[![Pages](https://github.com/Dorofei23/langflow-triagekit/actions/workflows/pages.yml/badge.svg)](https://github.com/Dorofei23/langflow-triagekit/actions/workflows/pages.yml)

Describe a mobile bug or attach a screenshot. TriageKit retrieves similar issues, drafts a regression plan and shows how each stage reached its decision. A reviewer decides what to test or file.

[![TriageKit playground](docs/playground.png)](https://dorofei23.github.io/langflow-triagekit/)

## Try three cases in the browser

| Mode | Paste a report | Inspect |
| --- | --- | --- |
| Quick | Tapping Save twice created two records on a slow connection. | Review SAVE-03 and download its Detox or Playwright template. |
| Semantic | Cold launch from a URL sends me to the main screen. | Compare keyword results with MiniLM similarity to MOB-233. |
| Qwen AI | On Android the app crashes when I select a large photo for my avatar. | A local language model drafts a custom manual test. A second pass proposes a pass criterion. |

The default mode requires no account or weights. Semantic downloads about 145 MB on first use. Qwen downloads roughly 500 MB and can take minutes on a CPU. Use a modern desktop browser with enough memory. Select a mode before submitting. The model sees the first 900 characters of the report and a short excerpt from relevant playbooks and lexical matches. Its proposals need review.

Attach a PNG, JPEG or WebP up to 8 MB. Tesseract extracts English and Russian text locally. Review the text before submitting. OCR can miss layout bugs, so describe any important visual details. The public app does not upload reports or screenshots. Reports are held in tab memory until refresh. Avoid confidential data.

## How execution works

```mermaid
flowchart TD
    A[Report and optional screenshot] --> B[Review local OCR]
    B --> C{Runtime}
    C -->|Pages| D[TypeScript stages in Studio graph order]
    C -->|Installed| E[FastAPI and Langflow Runtime]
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
python -m unittest -v test_flow test_api test_studio
python evaluate.py
python compare.py
npm run build:pages
node test_pages.mjs
npm run e2e
```

The last command launches a local test server and uses installed Chrome. Run `python build.py` for the portable flow or `python build_studio.py` for Studio after editing components. The Pages build checks the committed catalog against Python playbooks and pins model checksums.

Independent project inspired by Denys Linkov’s [Build AI Agents with Langflow](https://www.linkedin.com/learning/build-ai-agents-with-langflow). [Langflow license](LANGFLOW-LICENSE) · [Third-party notices](docs/third-party.txt) · [MiniLM](https://huggingface.co/Xenova/paraphrase-multilingual-MiniLM-L12-v2) · [Qwen 0.5B](https://huggingface.co/Qwen/Qwen2.5-0.5B-Instruct-GGUF)
