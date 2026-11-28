# AIGO documentation: Core proposal branch

**Complete target specification:** [AIGO Core functional specification package](core-spec/README.md) now defines the RFP-based target, including all eight oversight capabilities, Dataverse baseline/approved PostgreSQL alternative, configurable registry/import, APIs and read-only MCP/chat. It supersedes conflicting scope/architecture assumptions in the earlier Core proposal. The implementation descriptions below remain historical/current-code documentation, not proof that the target is implemented.

**Branch status:** `proposal/aigo-core` contains the [AIGO Core proposal](AIGO_CORE_PROPOSAL.md), including configurable registry columns and a CSV mapping wizard. The source code inherited from `feature/aigo-workspace` remains the full VerifyWise-based application. The setup and capability descriptions below refer to that inherited implementation.

## Implemented and proposed capabilities

| Capability | Current inherited implementation | AIGO Core requirement |
| --- | --- | --- |
| Registry entry editing | Detail form and API, revision checks and audit | Also edit allowed values inline in the portfolio. |
| Registry columns | Fixed field definitions and table columns | Typed custom fields; rename labels, reorder/show/hide, archive/restore; preserve values by field ID. |
| CSV import | Header aliases, API-supplied mapping, staged preview and atomic commit | Visual CSV-to-field mapping wizard; create custom fields, ignore columns and save reusable profiles. |
| Cross-tool identity | Permanent AI IDs and reviewed source-object mappings | Retained. |
| Evidence, costs and agent access | Bounded API collectors, cost attribution, read-only MCP and configurable chat | Retained in the four-screen Core product. |
| Supporting platform | VerifyWise frontend/backend, PostgreSQL, Redis and worker; original optional services | One application codebase and PostgreSQL, with durable database-backed collection jobs. |

The configurable-column and CSV-mapping requirements are detailed in [the proposal](AIGO_CORE_PROPOSAL.md#configurable-portfolio-registry-and-csv-mapping). They have not been implemented by this documentation change.

## Inherited application

This fork retains VerifyWise as the authoritative governance application and adds an AIGO operational workspace at `/aigo`. SharePoint is an initial CSV export source only. Registry changes thereafter are stored in PostgreSQL. External collectors never update upstream tools or overwrite registry decisions.

## Run locally

Use a supported Node version from `Servers/package.json` (tested with 24.22.1), PostgreSQL 16+ and Redis. Install with `npm ci` in `Servers` and `Clients`. Copy `Servers/.env.example` to `Servers/.env`, configure database/Redis, encryption and token secrets, and set the required super-admin credentials. For an empty development database, the documented `DEV_AUTO_BOOTSTRAP` settings create a local organization and Admin. Never enable that setting for production.

In `Servers`, run `npm run build`, `npm run migrate-db`, then `node dist/index.js`. Run `node dist/jobs/worker.js` in another terminal; scheduled retrieval requires this worker and Redis. In `Clients`, run `npm run dev:vite`; its `/api` proxy defaults to port 3000. `VITE_API_PROXY_TARGET` overrides the backend origin and `VITE_APP_PORT` changes the client port. This avoids the upstream `npm run dev` command's optional system nginx process.

A previous local verification used API port 3200, UI port 5174, PostgreSQL 55432 and Redis 56379. Those values are optional local examples. Local installations, running services, databases and generated credentials were subsequently removed; configure a fresh environment before running. No login credentials or installed dependencies are committed or bundled. Run `node scripts/aigo-demo.cjs` from `Servers` after building/bootstrap to seed five editable demo entries, evidence, mappings and closed-month EUR billing. This is explicit, idempotent and disabled in production. Demo records use `AI-DEMO-*` IDs so they remain distinguishable from live entries.

For containers, use the original stack with the fork-build override: `docker compose -f docker-compose.yml -f docker-compose.aigo.yml up --build`. Configure the original root environment template first. This builds the changed backend, frontend and worker rather than downloading unmodified upstream images. Container execution has not been validated on this workstation because Docker is unavailable.

## Registry and identity

Every non-organizational native VerifyWise use case receives a permanent `aigo_ai_id`, including records created in the original VerifyWise forms. A database trigger allocates IDs under an organization advisory lock. Deleted IDs remain reserved. AIGO supports create, read, revision-checked update, retire and restore; retirement retains operational history. Native approval rules govern going live. Hard deletion is intentionally not exposed by AIGO; mapped operational records prevent native hard deletion through a foreign key.

The imported business-owner label remains editable and independent of the VerifyWise user who controls access. Native account ownership, members, frameworks and legal assessments remain available in the governance record. AIGO metadata includes area, type, product/data-science ownership, internal risk, phase, role, classification, transparency, vendor and flags. Existing native legal classification takes precedence in the displayed effective classification. Imported lifecycle labels never bypass a go-live approval.

CSV imports accept comma/semicolon delimiters, quoted multiline fields, BOM and documented header aliases. Preview stores an immutable staged proposal for 24 hours. Commit rechecks registry revisions, applies all changes in one transaction and is idempotent. Absent CSV records are retained. Errors reject the batch. Custom column mappings are accepted through the API's `mapping` object; the screen uses aliases. Imported URLs remain metadata; source mappings must explicitly identify a configured connection and native object.

## External retrieval

Configure connections under **Connections & imports**, choose `live`, supply credentials, enable collection, then bind native source IDs to permanent AI IDs. The same AI ID can have several objects and connections. Conflicting object mappings are refused. Deactivation preserves snapshots. Settings changes require `extension.admin`; registry editing requires `useCase.edit` and project access. Visibility uses VerifyWise's existing organization and project rules.

| Provider | API origin | Native mapping ID | Retrieval |
| --- | --- | --- | --- |
| GitHub | `https://api.github.com` | `owner/repository` | Repository issues/PR summaries |
| GitLab | GitLab HTTPS origin | project numeric ID or encoded path input | Project issue summaries |
| Jira Cloud | Site HTTPS origin | project key | JQL issue summaries; email + API token |
| Confluence Cloud | Site HTTPS origin | space numeric ID | Page summaries |
| Azure DevOps | `https://dev.azure.com/organization` | repository ID; connection scope = project | Commit summaries; PAT |
| Azure ARM | `https://management.azure.com` | full resource ID | Resource summary |
| Azure Cost Management | `https://management.azure.com` | no per-object mapping; connection scope = subscription/resource group path | Month-to-date actual cost by resource |

Azure ARM and billing support Entra tenant ID, client ID and encrypted client secret, acquiring a fresh access token for each run. Alternatively supply a bearer token and rotate it before expiration. Other tokens are encrypted with VerifyWise's AES-GCM helper. Responses and audits never return secrets. HTTPS, same-host pagination, DNS address checks with pinned resolution, redirect rejection, timeouts, response/page/item caps and queued retry limits bound retrieval. Last successful snapshots survive collection failure; run status, timestamps and mapping errors explain freshness. Demo evidence can be edited in detail view and its scheduled collector retains edits.

These are bounded collectors for the listed data, not full mirrors of every provider feature. GitHub Actions, GitLab pipelines, Azure Monitor metrics and arbitrary on-premises/private-network endpoints need dedicated adapters. The configured `aiIdField` is reserved metadata; automatic scanning/matching by custom AI-ID fields is not implemented. Reviewed mappings are authoritative. API collectors have not been exercised against the user's live tenants because credentials have not been provided.

## Costs

Billing publication uses `/api/v1/aigo/costs/snapshots`. Submit a complete scope/month with `period`, `asOf`, `closed`, `complete` and either CSV text or rows with `sourceKey`, `aiId`, `resourceId`, decimal-string `amount` and ISO currency. Amounts reconcile exactly at six decimal places using integers; no currency conversion or cross-currency total occurs. Azure Query numeric responses are explicitly rounded to six decimal places at ingestion. Native Azure resource IDs can resolve attribution. Unknown/conflicting IDs remain unmapped.

Allocation rules specify scope, resource, effective month range and `{aiId, percentage}` shares. Rounding residue is allocated deterministically; unallocated shares remain unmapped. Republish affected snapshots after changing rules. Closed snapshots require explicit `correction`, `confirmed` and a reason. Prior values remain in the audit record. Automated Azure collection updates the current open month; finance must review and publish/close historical months. The overview defaults to the latest common complete closed month across scopes; the month selector also displays automatically retrieved current/open-month data with an explicit provisional warning. Overlapping subscription/resource-group paths are refused. General scope topology reconciliation and invoice certification are not automated.

## MCP and chat

A separate read-only Streamable HTTP endpoint lives at `POST /api/v1/aigo/mcp`. Authenticate with a native VerifyWise bearer JWT. It exposes seven tools: search registry, get portfolio, entry, evidence, costs, attention and history. Every call resolves the caller's visible records. This endpoint is separate from the upstream administrative MCP surface; do not give the chat agent the upstream write tools.

The UI chat requires `AIGO_LLM_BASE_URL` (OpenAI-compatible base URL ending `/v1`), `AIGO_LLM_API_KEY`, and `AIGO_LLM_MODEL`. Requests execute a bounded real model/tool loop, carry no source credentials, use only read-only functions, and return retrieved tool results with timestamps as inspectable references. Without configuration it returns a clear 503. Model answer grounding and resistance to malicious source text require model-specific evaluation before operational reliance. Conversation persistence, streaming, OAuth discovery for external MCP clients and model-provider-specific Azure OpenAI endpoints are not implemented.

## Architecture and verification

`Servers/services/aigo` contains domain validation/exact money, tenant-scoped SQL storage, native registry orchestration, collectors, view queries, and agent/MCP adapters. `aigo_records` stores separately revisioned connection/mapping/snapshot/job/import/cost/allocation documents. Immutable per-entry audit records and reserved identity records are separate tables. All SQL filters by organization; project views additionally apply native visibility. Migrations install tenant RLS policies. The default local environment leaves native RLS enforcement off; validate the upstream dedicated-runtime-role rollout before enabling it in deployment.

Client: `Clients/src/presentation/pages/Aigo` and its repository adapter. Routes and both sidebar variants link to the workspace. OpenAPI and generated endpoint inventory include the new routes. The copied `target-*` files describe the broader original product specification, not a claim that every target requirement is implemented by this adaptation. The provider and operational limitations above are part of the delivered contract.

Run backend build, client typecheck/build, AIGO domain tests and the AIGO tenant-isolation integration test. Integration tests require a separate `.env.test` database; their safety guard refuses the development database. See `VERIFICATION.md` for observed results.

Upstream LICENSE.md is preserved. Deployment and organizational use remain subject to that license. This fork has not been certified production-ready: live tenant testing, model evaluation, dedicated-role RLS tests, retention/backup recovery exercises, monitoring/alerting and organizational configuration remain deployment work.
