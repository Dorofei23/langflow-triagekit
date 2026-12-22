# Human review · 1.6.0

The recorded judge gave an unsupported two-second delay full marks. Review lets a person correct that plan without changing the original model response.

1. Open **Review → Open sample** on an empty queue or append `?demo=review` to this build's address.
2. Enter a note and request changes. Reopen the review. Replace the timing with “Simulate a slow connection and tap Save twice.”
3. Check the expected outcome, explain the decision and select **Approve for testing**. The approved Markdown is available while the decision stands.
4. Reopen to edit. The previous approval stays in the decision history but cannot authorize the next revision.
5. To review another case, choose **Agents → Run team → Review plan**. Only a completed plan can enter the queue. A clarification has no test to approve.

## Boundaries

Rules check plan structure, numeric literals against the first 700 report characters and 280 of the first excerpt, and the expected record count for SAVE-03. They can miss contradictions or flag legitimate values. The original model grade is never transferred to edited text. A note is required for approval and change requests. Reopening unlocks a plan without rescoring.

Decisions and draft edits survive navigation within the tab. Refreshing clears the queue. Review JSON includes the report, top excerpt, original plan, edits and dated decisions. Check the file for sensitive material before sharing. This local history has no authentication or tamper protection. Approval does not execute a test or publish a ticket.

## Local verification

Run `node test_review.mjs` for rule failures, stale approvals, history and handoff text. After `npm run build:pages`, run `npm run e2e -- e2e/review.spec.ts` for the sample, mobile width, reopening, export and agent handoff. The prepared version is local until explicitly released.

Both local builds passed, including TypeScript checks. The team, judge, metrics, review and Pages Node checks passed. Chrome passed 14 of 14 selected cases including the two review tests. This run excluded tests matching Qwen or Hybrid benchmark. Python, installed integration, Docker, GitHub Actions and public deployment were not rerun for 1.6. The change is confined to the client, tests, workflows and documentation.
