# Changelog

Stable versions use Semantic Versioning. The package version drives the UI, page title and release tag. Model assets have a separate models-v1 tag.

## 1.3.0 · Agent team

[Run the interactive demo](https://dorofei23.github.io/langflow-triagekit/?demo=agents) · [Architecture and limits](https://github.com/Dorofei23/langflow-triagekit/blob/v1.3.0/docs/agents.md)

- Follow Supervisor, Investigator, QA Engineer and Critic on a live network. Inspect role outputs and durations, pause, cancel or replay a completed run.
- Choose a fast rules walkthrough or run separate model calls using on-device Qwen or installed OpenAI. The installed investigator uses Langflow Studio.
- Review the original and revised plan. One correction is allowed. Unresolved feedback is returned for human review.
- Export Markdown and JSON. The existing Playground and MCP tools remain available. Rebuild local Studio to enable the new role endpoint.

## 1.2.0 · MCP investigations

[Try the interactive investigation](https://dorofei23.github.io/langflow-triagekit/?demo=mcp) · [Configure local connections](https://github.com/Dorofei23/langflow-triagekit/blob/v1.2.0/docs/integrations.md)

- Search scoped GitHub issues and PRs, Linear tickets and Sentry errors from the installed dashboard or the new investigate_bug MCP tool.
- Select evidence, inspect source links, compare releases and export a hypothesis for review. Each provider reports its own search status.
- Try the public demo with ten synthetic records and three preselected examples. The browser demo needs no credentials.
- Rebuild the dashboard or container for local use. Integrations are optional. Sentry requires an existing hosted MCP OAuth access token. Protocol tests use simulated provider responses.

## 1.1.0 · Knowledge & RAG

[Try the sample report and policy](https://dorofei23.github.io/langflow-triagekit/?demo=rag). Select **Analyze report**, then **Compare**.

- Import Markdown, plain text, logs, CSV, JSON and text PDFs. Keep files in the session or opt in to IndexedDB.
- Inspect ranked excerpts, locations and scores. Export the evidence to Markdown and flag numbers absent from the retrieved text.
- Compare two real runs. Qwen uses hybrid retrieval with documents. Quick mode shows supporting excerpts beside the original template.
- Run a local read-only MCP server with four tools. Installed Langflow uses request-scoped Qdrant for document similarity.
- The document library starts empty after upgrading. Existing API requests remain valid. Rebuild the container or install the updated Python and npm dependencies for local use.

## 1.0.0 · AI Triage

- Six-stage Langflow Studio runtime and public in-browser dashboard.
- Local Qwen and MiniLM inference, screenshot OCR, Linear preview and QA exports.
