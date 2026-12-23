# Agent team

[Try the duplicate submission case](https://dorofei23.github.io/langflow-triagekit/?demo=agents) · [Role contracts](../web/roles.json) · [Coordinator](../web/team.ts)

Optional [LLM grading](judge.md) runs after the team finishes. The engine table covers generation only. Grading can add up to two calls even with Rules.

Open **Developer tools → Agents**. Select **Pause at each handoff** for a guided inspection and choose **Run team**. Inspect each delivered message before moving to the next turn. For automatic execution leave the switch off. Select a previous turn or drag the slider after the run. Replay advances through recorded messages every 1.5 seconds. Replay makes no model calls.

## Execution

```mermaid
flowchart LR
    S[Supervisor] -->|Objective| I[Investigator]
    S -->|Clarify| H[Human]
    I -->|Local lookup| L[Studio or browser retrieval]
    L -->|Ranked context| I
    I -->|Ambiguous| S
    I -->|Finding and risk| Q[QA Engineer]
    Q -->|Steps and check| C[Critic]
    C -->|Once with feedback| Q
    C -->|Decision or retry limit| F[Supervisor final check]
    F --> H
```

One coordinator in the dashboard routes typed messages. In AI mode the four agents have separate system instructions, inputs and constrained JSON response schemas. They share one language model and run sequentially. The investigator alone can use the existing triage pipeline as a read-only lookup. The other agents receive bounded context. They cannot call MCP tools, write tickets or execute tests. The coordinator enforces the retry budget and the final disposition in code. No background agent continues after the page is closed.

| Mode | Execution | Limits |
| --- | --- | --- |
| Rules | Deterministic role policies and QA playbooks | No LLM. Unsupported cases ask for clarification. |
| Qwen AI on Pages | Local Qwen 2.5 0.5B Instruct in WebAssembly, browser keyword retrieval | About 500 MB on first use. Desktop recommended. Small models can misclassify or produce weak plans. |
| Installed OpenAI | Separate role requests through the local API. Investigator uses local Langflow Studio with AI disabled for retrieval | Requires OPENAI_API_KEY. Up to six paid calls. OpenAI receives report excerpts and context. |

The Supervisor chooses clarification or investigation. The Investigator supplies a finding and a risk. The QA Engineer drafts actions and an observable outcome. The Critic can accept or request a correction. The QA Engineer receives the previous draft and feedback on its second turn. A second rejection leaves **Review required**. **Ready for review** still requires a human. Automated checks catch missing fields, some action-like expected results and unmatched numeric literals. The duplicate-save route also checks for an explicit single record and flags conflicting counts in English. These checks cannot establish entailment or prove a fix.

## Inspect a run

1. In Rules mode use the default Save report. The retrieved template introduces a two-second delay absent from the report. Turn 4 flags the unsupported number. Turn 5 replaces the delay with a slow response. Turn 6 checks the revised draft.
2. Add “The network delay was 2 seconds.” to the report and rerun. The same number is now supported, so the numeric check permits the shorter path.
3. Try a resolved report. The initial guard can request clarification before any model call.
4. Switch to Qwen AI to observe real model outputs. Decisions and turn counts can differ. Stop interrupts orchestration. Already submitted provider requests may still complete and incur charges.

## Data and diagnostics

Use Workspace → Advanced options to select MCP records and add report text or reviewed screenshot OCR. Use Knowledge base to import documents. Then open Agents. The report is copied into an editable brief. The original image is not sent. Disable the passage checkbox to omit selected evidence and documents. The direct sample URL ignores saved documents. The browser lookup runs locally on Pages. Installed Studio receives the report and enabled passages and runs the six-stage graph. It uses the configured vector index where available. The agent loop runs outside the portable Langflow export.

The lookup uses up to 2,000 report characters. Role inputs use the first 700 characters and at most 280 characters of the top passage. The Critic sees up to 320 characters per plan field. Other returned excerpts are available for inspection. Treat records and proposals as untrusted. Check the report and evidence before sharing exports.

The network and log use start and finish events from the coordinator. Active time includes model loading, retrieval, inference and network latency during a turn. It excludes time between turns. Markdown and JSON contain the report, returned passages, role outputs and timing information. Export before navigating away. No hidden model reasoning or credentials are requested.

## Verification

- `node test_team.mjs` checks delegation, feedback propagation, early exit, cancellation and the hard retry cap.
- `python -m unittest test_agents` checks the installed role API with a simulated provider.
- `npm run e2e -- e2e/agents.spec.ts` runs the browser walkthrough, cancellation and real on-device inference after the Pages build.
- `npm run e2e -- --config playwright.installed.cjs` exercises the installed Langflow pipeline with simulated external responses.
