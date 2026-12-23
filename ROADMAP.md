# TriageKit roadmap

The roadmap records intent. Only tagged releases are shipped.

| Version | Status | Scope |
| --- | --- | --- |
| 1.0.0 | Released | Mobile QA workflow, interactive playground, exports |
| 1.1.0 | Released | Document retrieval, source comparison and read-only MCP tools |
| 1.2.0 | Released | Read-only GitHub, Linear and Sentry investigations, selected evidence and export |
| 1.3.0 | Released | Separate investigator and reviewer roles, bounded retries and visible handoff decisions |
| 1.4.0 | Released | Bilingual retrieval benchmark, session traces, latency, token counts and cost estimates |
| 1.5.0 | Released | Optional LLM evaluation of team answers, draft comparison and review flags |
| 1.6.0 | Released | Human review, editable plans and decision history |
| 1.7.0 | Released | Manual regression runs, retest history and review import |
| 1.8.0 | Released | Simplified workspace, report import, history and direct handoff to review and manual runs |
| 1.9.0 | Released | Adaptive routing, inline questions, evidence explanations and reversible plan edits |
| 2.0.0 | Released | Opt-in Browser Agent, six isolated demo scenarios, observable outcomes and local Playwright replay |
| 2.1.0 | Released | Role and label recovery, ambiguity confirmation, isolated replay and attempt history |
| 2.2.0 | Released | Automated Playwright regression, GitHub Actions deployment gate and build report |
| 2.3.0 | Released | Guided home, one-click sandbox comparison, report copying and recorded walkthrough |
| 2.4.0 | Released | Local Runner for authorized web apps, optional Qwen planning, live snapshots and portable checks |
| 2.5.0 | Released | Record Chrome actions, pick an assertion, review and replay, export a Playwright check |
| 2.5.1 | Released | Wait for Chrome shutdown before restarting a recording |
| 2.6.0 | Released | Task-based home, guided setup, result summaries and searchable documentation |

## Release procedure

Use `npm version patch --no-git-tag-version` for compatible fixes or `npm version minor --no-git-tag-version` for compatible features. Reserve major versions for breaking changes. Add a section headed `## X.Y.Z · Name` to CHANGELOG.md, align the Local Runner version and download URL, update documentation and commit the lockfile. Update the release tour in `web/docs26.tsx` and guides in `web/guides.json`. Regenerate with `node docs/index.mjs` and run `node docs/index.mjs --check`. Push to main. Check the public sample and both CI workflows. Run **Publish version** on main to create a GitHub Release using that section. The workflow checks both push runs and the current head. It never moves an existing tag.
