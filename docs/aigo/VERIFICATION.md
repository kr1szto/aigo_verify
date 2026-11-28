# Observed verification

Executed locally against the fork using Node 24.22.1, PostgreSQL 17 and Redis. Real provider tenants and an LLM were not configured.

- Server TypeScript build: passed.
- Client typecheck and production Vite build: passed. Existing Vite configuration/chunk-size warnings remain.
- Domain unit suite: 14 passed (exact decimals above JavaScript safe-integer range, credits, deterministic rounding, invalid allocations, unsafe URLs and freshness).
- Cross-tenant integration: passed against a separate database. Exercises registry list/read/write, private import commit, private connection collection and accessible history.
- Sidebar regression suite: 175 passed after adding the authorized AIGO navigation entry to its item contract.
- Authenticated API smoke: native login, registry edit, permanent ID, stale revision conflict, CSV preview/commit and repeat commit, mapped evidence, cost currency, history, explicit unconfigured-chat response, and seven read-only MCP tools passed.
- Browser: real login, six-row portfolio (five seeded examples plus a test CSV import), detail, successful registry edit, financial tables, connection editor, and explicit model-configuration state passed. No page errors; no document overflow at 390px width.
- Database: full upstream migration chain plus the AIGO migration applied to local development and separate test databases.
- API route/OpenAPI drift: passed after regeneration.
- New-module lint: no errors; a backend dynamic-JSON type warning and client async-loading-effect warning remain.

Editable local demo entries use AI-DEMO-001 through AI-DEMO-005. The smoke check creates AI-SMOKE-001. Secrets, runtime database, screenshots, logs, and credentials are ignored under `.local`/environment files and are absent from the source package.

Not validated: Docker execution, live Jira/Confluence/Git/Azure tenant behavior, real model responses, operational load/recovery, or the native dedicated-runtime-role RLS rollout. Do not interpret local checks as production certification.
