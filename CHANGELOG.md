# Changelog

Stable versions use Semantic Versioning. The package version drives the UI, page title and release tag. Model assets have a separate models-v1 tag.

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
