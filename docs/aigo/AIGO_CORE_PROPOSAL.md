# AIGO Core: stripped-down product proposal

Status: proposed scope and architecture, not an implemented stripped-down application.
Date: 28 November 2026
Starting point: the AIGO implementation on `feature/aigo-workspace` (commit `1c105ac50`).

## Recommendation

Use `proposal/aigo-core` in `kr1szto/aigo_verify` to compare this proposal with the working application. Once the scope is accepted and AIGO Core is treated as an independent application, a separate repository can hold the extracted implementation. This proposal does not create a second GitHub repository or delete existing VerifyWise modules.

Keep all eight agreed requirements. Reduce the number of screens, services, configurable workflows and unrelated governance modules. This is one coherent product scope; the list below is not a sequence of versions.

## Product purpose

Give the AIGO one place to maintain the organization's AI registry, see delivery/evidence/cost information gathered from existing tools, identify missing information, and ask questions about the portfolio. Existing teams continue doing their delivery, documentation and approval work in their established systems.

## Four main screens

| Screen | What the AIGO can do |
| --- | --- |
| Portfolio | Search and filter AI use cases/tools. See owner, business area, lifecycle, recorded risk/classification, evidence freshness, selected-month cost and attention reasons. Open an entry from any row. |
| AI entry detail | Edit registry information; inspect owners, source mappings, source evidence and links, costs, and change history. Retire or restore the entry. |
| Connections and data | Preview/commit the initial SharePoint CSV; configure API connections, mappings and schedules; inspect collection failures; manage cost allocations. |
| Ask AIGO | Ask natural-language questions grounded in the same authorized records and source snapshots. Show citations, timestamps, gaps and demo/live status. |

CSV import is an action within Connections and data. Registry editing is a form within an entry. Costs appear within portfolio and detail, with month selection and a portfolio breakdown. Audit history appears within the entry; a collection log appears within Connections and data.

## Essential capabilities to retain

1. **Registry ownership.** A one-time SharePoint CSV initializes the registry. The application owns subsequent creates, reads, updates and retirement. Preserve unknown imported values rather than inventing completed assessments.
2. **Permanent AI identity.** Preserve imported AI IDs, allocate new IDs transactionally, never reuse a retired/deleted ID, and associate multiple external objects with each AI ID. Distinguish the business-owner label from the account's access permissions.
3. **Automatic evidence retrieval.** Configured API collectors retrieve scoped information from Jira, Azure, Confluence, Azure DevOps and Git providers. Keep a small adapter contract so other providers can be added. Review mappings and expose conflicts; source refreshes never overwrite registry governance decisions.
4. **Useful oversight.** Display missing owners, pending recorded assessments, missing mappings, failed or stale evidence and unmapped costs. Every attention reason should explain the underlying condition and link to its source or entry.
5. **Financial visibility.** Show monthly costs with currency, source scope and as-of date. Retain direct/shared/unmapped attribution and simple effective-dated allocation rules. Open periods are provisional; corrections to closed periods need an explicit reason. Preserve exact decimal reconciliation.
6. **Read-only agent access.** Provide an MCP endpoint and a configurable model-backed chat over the same query services used by the screens. Tool calls cannot modify the registry or upstream tools. An unconfigured model produces an explicit unavailable state.
7. **Editable demonstration.** Include portfolio/detail fixtures and editable demo evidence, visibly separated from live observations. Demo data must not be counted silently as live costs or evidence.
8. **Complete configurable package.** Keep environment examples, migrations, import examples, adapter configuration, tests and run/deployment instructions. Fine-tuning means changing configuration, mappings, prompts or presentation; no model training is required.

## Remove from the AIGO Core product surface

The following are proposed exclusions, not changes already made to the existing fork:

- Full framework implementation and control-assessment workspaces, including dedicated ISO/NIST/EU AI Act questionnaire engines. Retain classification/risk/assessment references in the registry.
- A separate vendor-management platform, vendor research/crawling and vulnerability databases. Retain vendor names and supplier-review links on entries.
- AI model evaluation laboratories and experiment/scorer management. Retain approved evaluation summaries and evidence links when collected.
- An AI Gateway, model routing, inference proxying, virtual keys and inference guardrails.
- Shadow AI discovery, endpoint/network monitoring and source-code scanning. Collect their approved findings later through an adapter if needed.
- Internal task/project management, document authoring, incident workflow engines, policy authoring and training administration. Retain relevant linked evidence and status summaries.
- Configurable multi-step approval workflow builders. Record approval state/reference and responsible person; collect supporting evidence from the authoritative workflow.
- Public trust centres, external sharing portals and an extension marketplace.
- Multi-organization administration and billing. Start with one organization per deployment and two human roles: Administrator and Viewer.
- Budget planning, forecasting, currency conversion and complex chargeback engines. Keep observed spend and simple allocations.

Reducing the feature surface does not mean deleting folders at random from VerifyWise. Its routes, models, authorization and migrations are coupled. The extraction should preserve the tested AIGO domain behavior while replacing dependencies on native VerifyWise project/auth/history services explicitly.

## Proposed deployment architecture

One application codebase, one PostgreSQL database, and the organization's identity provider. The application serves the UI, REST endpoints and read-only MCP endpoint. A background collection loop uses PostgreSQL job records and leases; it can run alongside the web process or as a second process from the same codebase.

A separate Redis/BullMQ service, evaluation server and AI Gateway are not required by this proposed architecture. Replacing BullMQ requires real durable scheduling, lease expiry, bounded retries/backoff and concurrency tests; an in-memory timer is insufficient.

Use organizational sign-in, preferably the existing Microsoft Entra tenant if available. Administrators manage the registry, imports, connections and allocations. Viewers read the approved shared dataset and use chat. If records require differing confidentiality, define and enforce record-level permissions before collecting them; do not assume that a broad connector credential grants all viewers access.

Use a shared query layer for UI, REST, exports, MCP and chat. Keep registry data, mappings, collected evidence and billing as distinct database entities. Retain only necessary source metadata and approved excerpts; keep restricted documents in their originating tools.

## Controls that remain essential

- Server-side authentication and authorization on every request and tool call.
- Encrypted/server-managed credentials, scoped outbound requests and read-only provider permissions.
- Revision checks, transactional imports and ID allocation, immutable audit events and database migrations.
- Source provenance, last-success timestamps, explicit failure states and retained last-known-good evidence.
- Exact monetary arithmetic, deduplication/idempotence and visible attribution gaps.
- Backup/restore procedures, actionable job logs, health checks and basic operational monitoring.

## Relationship to the eight recorded requirements

| Recorded requirement | AIGO Core treatment |
| --- | --- |
| Initial SharePoint CSV | Retained with preview, validation and commit. |
| Application owns registry afterward | Retained; no ongoing SharePoint synchronization. |
| Full registry maintenance | Retained through forms and API, including retirement/restore and history. |
| Permanent cross-tool AI ID | Retained, with explicit mappings and conflict handling. |
| Automated API dashboard population | Retained for configured providers/scopes, with freshness and failures visible. |
| Agent/chat access through MCP | Retained as read-only, grounded queries. |
| Editable mock data and local package | Retained; package contains source and fixtures, not installed dependencies or local secrets. |
| Complete scope that can be refined later | Retained; smaller supporting platform and fewer unrelated modules. |

## Verification required before replacing the current implementation

- Import a representative registry, preserve IDs/ownership/links, edit an entry, and reject stale concurrent saves.
- Run representative live-provider collectors, exercise pagination/permissions/rate limits, and preserve snapshots on failure.
- Reconcile a billing month with direct/shared/unmapped charges and a corrected closed period, separated by currency.
- Demonstrate that chat and direct MCP clients see the same authorized facts and expose no write tool.
- Verify Administrator/Viewer boundaries and any required record restrictions across UI/API/MCP/chat.
- Restart during a collection job, recover its lease safely, and restore a backup into an isolated environment.
- Keep the full existing implementation available until the extracted application passes those checks.

The existing fork's source license and attribution obligations remain applicable to any reused code. A new repository alone does not change them.
