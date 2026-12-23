# Adaptive triage in Workspace

[Open the payment example](https://dorofei23.github.io/langflow-triagekit/?demo=auto) and select **Generate test plan**. The link fills in a sample without running any models.

## Clarify a report

Select **Android**, **Loading never ends** and **Payment confirmation appears**, then build the plan. Use **Other** to describe your own symptom. The form asks for up to three missing details. English and Russian wording follows the report. Platform is optional. If an issue is flagged as resolved or ambiguous, edit the original report to describe one current failure.

![Payment follow-up questions](clarify.png)

The guided draft uses the action, symptom and expected result supplied by the user. The retrieval trace describes the underlying search, which can return no match even when the answers support a custom plan.

## Understand Auto

On Pages, Auto tries Quick first and searches enabled documents. A sufficiently detailed unmatched report can offer MiniLM, a first download of about 145 MB. Accepting enables semantic fallback for this tab. Disable it in Advanced options. The fallback only runs on eligible reports. Payment questions use a local template. Direct model buttons reanalyze the report without pending answers.

Qwen runs locally on request (about 500 MB, plus MiniLM for document search). Screenshot OCR has its own assets. Installed Studio starts with the local backend and can use a preinstalled semantic index. OpenAI requires server configuration and an explicit paid action. Comparing with and without documents can run the analysis twice.

Expand the label above the plan. **Strong evidence** requires matching playbook clues and passing basic checks. **Needs verification** covers inferred matches, guided drafts, revisions and warnings such as unsupported numbers. **Insufficient information** means there is no plan. These rules provide no probability of correctness. No device tests have run.

## Revise and restore

Try “Add a negative case” or “Сделай вариант для iOS”. **Apply locally** recognizes a limited set of patterns for platform, slow networks, negative and edge cases. Check the resulting text for compound requests. For broader edits, explicitly choose Qwen or configured OpenAI. The Refiner receives the requested change, excerpts of the report and current plan, and optionally part of the first source. It returns steps and an expected check. A failed response leaves the current plan intact.

![Selected plan revision](refine.png)

Select a previous version or **Restore original**. Markdown and **Edit & review plan** use the selected version. Code templates remain tied to the original playbook. Revisions live in the current tab's 15-report history. Export before reloading, clearing history or changing the knowledge library.
