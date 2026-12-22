# TriageKit · Mobile QA with Langflow

Turn a bug report into reproduction steps, a regression check and a shortlist of similar tickets. If the evidence is weak, the flow asks for clarification. A reviewer decides what to file.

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
2. [Rank similar issues](components/history.py) uses BM25 over 12 synthetic tickets. It requires two shared terms, shows the overlapping words and returns up to two references. Similarity alone cannot authorize a draft.
3. [QA planner](components/plan.py) skips the model for missing evidence and selected negation or resolution cues. Offline it requires one candidate. With a key, GPT-4.1 mini can choose a retrieved ID, request clarification and suggest an additional check.
4. [Check evidence](components/review.py) rejects IDs outside the candidate set. The draft uses stored test steps and labels generated suggestions for review. A timeout or malformed selection leads to clarification. No tickets are created and no device tests are executed.

**Data boundary** — Use synthetic reports. When enabled, the model receives the full report and candidate playbooks. Ticket history stays local to the workflow. Store the key as a secret in Langflow and keep it out of exports. API calls may incur charges.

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

From the repository root with an activated Python 3.13 virtual environment, run

```sh
python -m pip install -r requirements.txt
python test_flow.py -v
python evaluate.py
git diff --exit-code -- evaluation/results.json demo.html
```

The tests exercise the JSON export via LFX, compare component source, check retrieval and simulate model responses and failures. The evaluation replays the current exported graph, runs the original routing rules on the same inputs and rebuilds the standalone demo. All reported scores are offline.

After editing components, run `python build.py` before testing. Langflow assigns new node IDs on rebuild. The export includes built-in chat components under the [Langflow MIT license](LANGFLOW-LICENSE).

Independent project inspired by Denys Linkov’s [Build AI Agents with Langflow](https://www.linkedin.com/learning/build-ai-agents-with-langflow).
