# Investigating a mobile report with MCP

[Try the synthetic incident](https://dorofei23.github.io/langflow-triagekit/?demo=mcp) or [start local Studio](../README.md#run-locally).

## Public demo

Select **Generate test plan → Evidence**. The included PR #284, Linear ticket MOB-42 and Sentry error ANDROID-17 describe a double submission. Deselect the PR and run again to see the hypothesis disappear. Try **Keyboard** or **Offline edits** in the search field. Public search matches all typed terms in ten synthetic records. GitHub Pages has no workspace access or token entry. The example ignores saved browser documents.

## Connect an installed dashboard or stdio process

Set each desired pair of environment variables in the process running Studio or the MCP server. Restart after changes. For Docker pass each variable by name with `-e NAME` from the host environment. Keep secrets in a local secret manager. The project does not load a dotenv file. Use dedicated read credentials limited to a sandbox. Never put them in browser code, Langflow exports or committed configuration.

| Service | Credential | Scope | Operation |
| --- | --- | --- | --- |
| [GitHub MCP](https://github.com/github/github-mcp-server) | TRIAGE_GITHUB_TOKEN, a GitHub PAT with repository metadata, issues and pull request read access | TRIAGE_GITHUB_REPO such as orbit/mobile | search_issues and search_pull_requests with repository qualifiers |
| [Linear MCP](https://linear.app/docs/mcp) | LINEAR_API_KEY, a read key or bearer token | LINEAR_TEAM such as Mobile | list_issues or search_issues on the read-only endpoint |
| [Sentry MCP](https://mcp.sentry.dev/) | SENTRY_MCP_ACCESS_TOKEN, a valid OAuth access token issued for the hosted MCP service with issue read access | TRIAGE_SENTRY_PROJECT such as orbit/android | search_issues on the scoped MCP URL |

Sentry requires an existing MCP OAuth grant. This version has no interactive OAuth flow or token refresh. A regular Sentry API token is not interchangeable with a hosted MCP access token. Rotate expired tokens outside TriageKit. A configured scope indicates that settings are present. Search checks actual availability.

## Search and review

1. Open **MCP investigation**, choose one or more workspaces and type 2–120 plain keyword characters. Avoid operators, sensitive data and customer identifiers. The app forwards the query and fixed scope parameters only. It does not automatically send the report, screenshot or documents during search.
2. Inspect the returned summaries and links. A service can return no matches, time out or be unavailable independently. If unavailable, check the token, permissions, tool catalog and project settings. Provider schemas can change.
3. Select records and analyze the report. The dashboard converts selected records to passages in the same 120-passage budget as imported documents. **Evidence** retains all selections for the run. **Sources** shows up to three ranked passages. Comparison keeps MCP selections fixed while toggling documents.
4. Check the first selected PR and first Sentry issue against the actual builds. The hypothesis is a deterministic test suggestion. It highlights matching version strings and Linear references when present. It cannot confirm a root cause or inspect a diff. Review all text before exporting or filing anything.

Investigation has no write tools. The existing Linear creation flow is separate, requires write permission, a preview and explicit confirmation. Search results are untrusted. Common credential and email patterns are masked in summaries, but this is best effort. Selections can appear in history, Markdown, downstream OpenAI requests when enabled, and manually confirmed Linear submissions. Reports are not saved to the browser document library.

## API and MCP

The local endpoint is `POST /api/investigate`. The stdio tool is `investigate_bug`. Both use the same request shape. A client invoking the tool can initiate outbound searches, so enable approval prompts in that client and specify only the intended providers.

```json
{"providers":["GitHub","Linear","Sentry"],"query":"Save twice"}
```

The response has a groups array with one entry per provider, its status and up to five records per tool. Each record contains provider, kind, key, title, detail and a validated source URL when available. Authentication headers and raw error bodies are excluded. To use a selected item in a subsequent triage_bug call, supply it as a chunk with provider and kind as name, key as loc, and title plus detail as text.

The protocol tests use the MCP SDK and simulated HTTP responses. Run `python -m unittest test_integrations test_knowledge` in a prepared checkout. For a live acceptance check use a known non-sensitive keyword in a sandbox and compare the returned identifiers and links with each provider.

Run the local dashboard smoke test after building the frontend and fetching MiniLM with `npm run e2e -- --config playwright.installed.cjs`. It simulates provider responses and sends the selected record through the real Studio graph.
