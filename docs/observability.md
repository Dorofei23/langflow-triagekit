# Observability & Evaluation

[Open the dashboard](https://dorofei23.github.io/langflow-triagekit/?demo=metrics)

## Compare two pipelines

The initial view loads a recorded [Studio run](../evaluation/benchmark.json). The [fixture](../evaluation/holdout.json) contains 15 English and 15 Russian reports and 12 English policy passages. Each of 24 reports has one labeled passage. Six unrelated reports should trigger a clarification (ASK) with no passage. These synthetic examples are separate from the 40 regression reports.

| Metric at depth 3 | Keyword | Hybrid |
| --- | ---: | ---: |
| Correct route, including ASK | 13/30 | 24/30 |
| Recall@3 | 11/24 | 18/24 |
| MRR@3 | 0.458 | 0.750 |
| Citation precision@3 | 11/13 | 18/21 |
| Correctly returned no sources | 5/6 | 5/6 |

Select a language and a depth from 1 to 3. Open a case to inspect the predicted route and excerpts. The depth limits the ranked list used for scoring. It leaves the route unchanged. Recall counts reports where the target appears. Mean reciprocal rank averages 1/rank over reports with a target, assigning zero to misses. Citation precision divides target hits by all returned passages, including false positives on unrelated reports. An empty denominator has no score.

A matching passage ID does not establish that a generated answer follows from the text. The benchmark does not grade generated plans or predict production accuracy. Both routing and retrieval can change when MiniLM is enabled.

**Run benchmark** reruns the selected method on all 30 reports with the fixed corpus. The public demo runs locally and downloads MiniLM for hybrid search. Installed hybrid runs use Studio. No generative model is required. Check the origin of each series before comparing results across runtimes. **Restore snapshot** reloads the reference predictions. Export JSON preserves the language selection, scoring depth and full rankings.

## Investigate a slow run

Open **Session** and select **Run 4 samples** for three Playground runs and one rules-based agent run. Expand a row to inspect the steps and rate the result. Try your own report, then filter by engine. The benchmark does not contribute to this history.

![Agent timings and usefulness controls](session.png)

The tab retains the last 100 runs in memory. Refreshing or clearing the session removes them. Session JSON includes timings, outcomes, counts and ratings for the selection. It omits report text, documents and model responses. Imported library storage is managed separately.

- Median and P95 use nearest ranks. End-to-end time includes loading and manual pauses. Timed agent turns exclude waits between handoffs. Comparison variants count separately. Replay creates no run.
- A completed run can request clarification or human review. Usefulness reflects only explicit votes.
- Usage totals include only calls with reported counts. Interrupted or failed calls can leave gaps. On-device inference has no provider charge. For installed OpenAI runs enter input and output prices in USD per million tokens. The estimate multiplies each reported count by its rate and divides the sum by one million. Billing adjustments are outside this calculation.

The [optional judge](judge.md) adds scoring time, usage and final-answer metrics to Agents runs. The retrieval benchmark remains independent.

## Reproduce the snapshot

After the [local setup](../README.md), run the following from the project root.

```sh
python fetch_model.py
python benchmark.py --check
node test_metrics.mjs
```

The Python check runs Studio with and without its semantic index, verifies excerpt text and compares routes and ranked IDs with the snapshot. Run `python benchmark.py` to regenerate predictions after an intentional change. Review the diff before committing. Keep the labels independent of the predictions.
