# TriageKit

Turn a mobile bug report into a reproducible test plan in Langflow. Try it offline, then give the planner an optional model to handle competing explanations.

![TriageKit workflow from a navigation complaint to a QA draft](workflow.svg)

## Try it in a minute

1. Download [TriageKit.json](https://raw.githubusercontent.com/Dorofei23/langflow-triagekit/main/TriageKit.json). Review the embedded Python before importing.
2. In Langflow 1.14.0, import the flow into a project. Leave the optional key blank.
3. Open Playground and send `On iOS, going back resets scroll to top.`

> **NAV-01 · Lost scroll position** — Offline
>
> Matched terms: back + scroll
>
> **Try** Scroll to row 40, open it, then navigate back.
>
> **Regression check** The same row remains visible. Repeat with a cold deep link and expect row 1.
>
> *Draft only. Confirm OS, build and actual behavior before filing.*

The test distinguishes returning to a mounted list from starting a new navigation stack. Row 40 is a proposed fixture. Confirm the expected behavior with the product team.

## What happens when two bugs look alike?

Send `On return the scroll jumps and data is stale.` Both navigation and synchronization match. The offline path asks for a single failing action. With a key, the planner can select one of the retrieved cases and suggest an extra manual test, or ask for clarification. Try adding `The main issue is that yesterday's data stays visible until I refresh.`

```mermaid
flowchart LR
  A[Chat Input] --> B[Find playbooks]
  B --> C{QA planner}
  C -->|No match| D[Ask for detail]
  C -->|No key| E[Require one match]
  C -->|Key and candidates| F[Model selects ID or ASK]
  E --> G{Check evidence}
  F --> G
  G -->|Retrieved ID| H[QA draft]
  G -->|Other or error| D
  D --> I[Chat Output]
  H --> I
```

| Synthetic report | Offline result |
| --- | --- |
| On iOS, going back resets scroll to top. | NAV-01 · Lost scroll position |
| Android shows stale data on resume. | SYNC-02 · Stale data on resume |
| Tapping Save twice created two records. | SAVE-03 · Duplicate submission |
| The app is broken. | Needs clarification |
| On return the scroll jumps and data is stale. | Needs clarification |

## Design and limits

- [Retrieval](components/retrieve.py) requires a trigger and a symptom from a three-entry English playbook. Literal matching makes the evidence easy to inspect. It misses paraphrases and can match negated statements.
- [Planning](components/plan.py) optionally sends the complete report and retrieved entries to [GPT-4.1 mini](https://developers.openai.com/api/docs/models/gpt-4.1-mini). Use synthetic inputs only. Set a secret via Langflow's global variables in **QA planner**. API usage may cost money. Keep keys out of exports.
- [Review](components/review.py) checks candidate membership. It cannot verify the model's interpretation or extra suggestion. A person reviews the draft. The flow runs no mobile tests and creates no tickets.

## Reproduce locally

With Python 3.13 in a fresh virtual environment, run from the repository root.

```sh
python -m pip install -r requirements.txt
python test_flow.py -v
```

The tests run the exported JSON through LFX for the five examples, check source consistency and simulate model selection, an out-of-set ID and a timeout. The model tests use a mock. No API key is needed.

After changing a component, run `python build.py` to regenerate the self-contained flow, then rerun the tests. Langflow assigns new node IDs on rebuild. The JSON includes built-in chat components under the [Langflow MIT license](LANGFLOW-LICENSE).

## Background

Independent project inspired by Denys Linkov’s [Build AI Agents with Langflow](https://www.linkedin.com/learning/build-ai-agents-with-langflow). I applied the course's support routing and retrieval ideas to mobile regression testing. All examples are synthetic.
