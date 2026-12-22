# Evaluating team answers

[Open the recorded case](https://dorofei23.github.io/langflow-triagekit/?demo=judge) · [Prompt and output contract](../web/roles.json) · [Scoring code](../web/judge.ts)

## Try it

The [recording](../web/judge-example.json) captures Qwen grading a rules-generated duplicate-save case. A delay of two seconds appears only in the first draft. Both answers received 6/6. Open the first draft to see the independent number check catch the mistake. The recording creates no session activity.

Replace the report or keep the example. Enable **Auto-score with LLM judge** on Agents and select **Run team**. The public judge link enables the switch initially. Grading runs after the team has finished. The Critic can request a revision, while the Judge only evaluates. Each request contains one answer without the verdict, Critic feedback, draft order or other grades. The delivered answer goes first, followed by the initial proposal if revised. A clarification receives its own evaluation instead of a plan score.

## Rubric qa-v1

| Criterion | What to check |
| --- | --- |
| Relevance | The proposed test covers the reported action and failure. |
| Grounding | The case, playbook reference or first passage supports the details. Check invented numbers, causes and execution claims. |
| Testability | Steps are repeatable and success is observable. A clarification asks for specific missing information without assumptions. |

Fail scores 0, Partial 1 and Pass 2. The sum is out of six. A total under five or a separate rule warning triggers **Needs attention**. Rules leave the original grades intact. These thresholds are heuristics. No accuracy or calibration claim follows from this example. A judge can repeat mistakes from its own model, misunderstand a language or follow misleading input. Verify its advice.

**Observability → Session** aggregates the delivered answer once per scored run. Missing grades are excluded. A human vote of Needs work is compared with the attention flag. This comparison measures disagreement, not correctness. Interrupted comparisons retain completed grades and show an incomplete status.

## Cost, privacy and failure

- Pages runs Qwen 2.5 0.5B locally. The first live run downloads about 500 MB. Generating and judging with Qwen shares the same model. Use a desktop browser.
- Installed Studio requires OPENAI_API_KEY and explicit opt-in for grading. Even Rules can incur one or two additional GPT-4.1 mini calls. Stopping cannot undo a submitted call.
- Inputs include up to 700 report characters, 240 characters of playbook reference, 280 of the top excerpt and 420 each for steps and expected result or 600 for a clarification. The model has a finite context. Invalid output or a failed request leaves the team answer available without a fabricated grade.
- Scores JSON contains answers and model comments. Trace JSON includes the case and sources. Review before sharing. Session JSON retains numeric scores, labels, flags, model, timing and counts without report or feedback text.

## Verification

Run `node test_judge.mjs` for scoring, privacy, malformed output, disagreement and cancellation. Run `python -m unittest test_agents` for the installed API contracts. After `npm run build:pages`, use `npm run e2e -- e2e/judge.spec.ts` for the mobile controls and live local inference. The installed browser tests use simulated provider responses.
