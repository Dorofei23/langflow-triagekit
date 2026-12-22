# TriageKit roadmap

The roadmap records intent. Only tagged releases are shipped.

| Version | Status | Scope |
| --- | --- | --- |
| 1.0.0 | Released | Mobile QA workflow, interactive playground, exports |
| 1.1.0 | Release | Document retrieval, source comparison and read-only MCP tools |
| 1.2 | Proposed | GitHub and Linear evidence connectors with scoped access, redaction and explicit write approval |
| 1.3 | Proposed | Separate investigator and reviewer roles, bounded retries and visible handoff decisions |
| 1.4 | Proposed | Held-out retrieval benchmarks, citation quality, latency and model cost tracking |
| 2.0 | Exploration | Isolated test execution with human approval and reproducible evidence |

## Release procedure

Use `npm version patch --no-git-tag-version` for compatible fixes or `npm version minor --no-git-tag-version` for compatible features. Reserve major versions for breaking changes. Add a section headed `## X.Y.Z · Name` to CHANGELOG.md, update documentation and commit the lockfile. Push to main. Check the public sample and both CI workflows. Run **Publish version** on main to create a GitHub Release using that section. The workflow checks both push runs and the current head. It never moves an existing tag.
