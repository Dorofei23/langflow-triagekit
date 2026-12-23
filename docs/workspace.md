# Workspace guide · 2.6

[Open Workspace](https://dorofei23.github.io/langflow-triagekit/?demo=workspace) · [Try the guided demo](experience.md)

Choose **Home** to start a task, **History** for past reports, **Help** for instructions and **More** for Workspace, advanced tools and release notes.

Describe one mobile issue with an action, expected behavior and actual result. Select **Generate test plan** or press Ctrl+Enter or ⌘+Enter. [Auto](adaptive.md) starts with rules and keyword retrieval on Pages and uses the local index in Studio. Choose a different mode under Advanced options if you need semantic search or local AI generation.

## Find a feature

| Task | Where to go |
| --- | --- |
| Record a browser test | Test your app → Record actions. [Try the sample](https://dorofei23.github.io/langflow-triagekit/?demo=record) |
| Check your own web app | Home → Test your app. [Local Runner setup](local-runner.md) |
| Inspect automated checks | Expand the GitHub Actions summary under the Pages editor. [Build report guide](ci.md) |
| Rerun a scenario | Open **Replay options & history** under the sandbox result to switch layouts, repeat the scenario or inspect earlier attempts. |
| Run a browser test | Check **Test in demo app** or choose **Run in sandbox** on a supported plan. [Browser Agent guide](browser.md) |
| Import a single report | Workspace → Import report. A non-empty .txt or .md file up to 2,000 characters replaces the report, screenshot and selected records. |
| Extract text from a screenshot | Workspace → Screenshot. Review the extracted text before submitting. |
| Select a model or add evidence | Workspace → Advanced options. Select analysis mode, add documents or expand MCP investigation. |
| Run multiple agents | Advanced options → Run with agents or More → Agents. Enable the LLM judge there. |
| Inspect a plan | Plan → Tools & code for ticket matches, templates and installed Linear. Evidence, Sources and Compare appear when available. |
| Inspect timings | How it worked under the plan or More → Workflow. |
| Edit a proposed test | Edit & review plan → add a review note → Approve for testing. Clarifications require additional details. |
| Record observed results | Continue to manual runs after approval or More → Review → Manual runs. |
| Return to an earlier result | History stores the last 15 workspace reports in memory. It reopens the report text and result without rerunning models. It does not restore original attachments or the previous configuration. |
| Find tickets and documents | More → Knowledge base. Changing the library clears report history. |
| Inspect model quality and usage | More → AI Lab → Observability. Evaluations shows the original regression cases. Architecture explains the runtimes. |

![Plan with actions and expected result](plan.png)

The Unclear example demonstrates the clarification path. A small English and Russian vocabulary check catches generic appearance descriptions such as “The screen looks strange.” It cannot detect every ambiguous report. Always review the suggested case.

## Privacy and limits

Reloading clears in-memory reports, approvals and runs. Export anything you want to keep. Remembered library documents are managed separately. Check for sensitive content before sharing files. The public workspace processes reports on device. Installed OpenAI and connected services can receive selected data. Installed model calls may incur charges. A generated plan still needs human review. Device testing remains manual.

## Direct links

[Document comparison](https://dorofei23.github.io/langflow-triagekit/?demo=rag) · [MCP](https://dorofei23.github.io/langflow-triagekit/?demo=mcp) · [Agents](https://dorofei23.github.io/langflow-triagekit/?demo=agents) · [Judge](https://dorofei23.github.io/langflow-triagekit/?demo=judge) · [Observability](https://dorofei23.github.io/langflow-triagekit/?demo=metrics) · [Review](https://dorofei23.github.io/langflow-triagekit/?demo=review)
