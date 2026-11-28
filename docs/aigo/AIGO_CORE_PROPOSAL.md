# AIGO Core: stripped-down product proposal

**Superseded where inconsistent:** The [complete functional specification](core-spec/README.md) is the authoritative target for the RFP and later discussion. Its full operational/FinOps scope and explicit Dataverse-versus-PostgreSQL architecture decision replace this proposal's conflicting exclusions and assumptions. This document is retained as proposal history.

Status: proposed scope and architecture, not an implemented stripped-down application.
Date: 28 November 2026
Starting point: the AIGO implementation on `feature/aigo-workspace` (commit `1c105ac50`).

## Recommendation

Use `proposal/aigo-core` in `kr1szto/aigo_verify` to compare this proposal with the working application. Once the scope is accepted and AIGO Core is treated as an independent application, a separate repository can hold the extracted implementation. This proposal does not create a second GitHub repository or delete existing VerifyWise modules.

Keep all eight agreed requirements. Reduce the number of screens, services, configurable workflows and unrelated governance modules. This is one coherent product scope; the list below is not a sequence of versions.

## Product purpose

Give the AIGO one place to maintain the organization's AI registry, see delivery/evidence/cost information gathered from existing tools, identify missing information, and ask questions about the portfolio. Existing teams continue doing their delivery, documentation and approval work in their established systems.

## Confirmed brainstorming decision: registry entities

The product owner agreed to one registry with three distinct record types and relationships between them. Each use case, AI tool and shared AI service receives its own permanent AI ID. This confirms the entity model; it does not approve all remaining implementation choices in this proposal.

| Record type | Meaning | Example |
| --- | --- | --- |
| AI use case | A specific business application of AI with a purpose and accountable owner. | Claims document assistant. |
| AI tool | A reusable AI product made available for organizational use. | Developer coding assistant. |
| Shared AI service | A reusable technical capability supporting multiple tools or use cases. | Shared model endpoint or retrieval service. |

External Jira issues, Git repositories, Confluence pages and Azure resources retain their native IDs and are mapped to registry entities. They do not automatically become additional AI registry records.

The following are proposed consequences to validate during the remaining brainstorming:

- Provide saved views for each record type and show portfolio counts by type, so a use case, its tool and its supporting service are not presented as three independent use cases.
- Model typed relationships such as a use case using a tool/service, and a tool using a shared service. Show both dependencies and dependants in detail views. Several use cases may reference the same tool or service.
- Share essential fields across all record types; offer additional field groups appropriate to each type. Record-type-specific views do not create separate copies of the data.
- Keep approval, ownership and risk decisions on the entity to which they apply. Approval of a tool does not automatically approve every use case using it.
- Preserve original charges and explicit allocations when displaying shared-service costs across dependent entities. A relationship must not duplicate a charge in portfolio totals.

## Four main screens

| Screen | What the AIGO can do |
| --- | --- |
| Portfolio | Maintain a configurable registry table: add custom columns, edit allowed cell values, rename labels, reorder/show/hide columns, and search/filter entries. See owner, business area, lifecycle, recorded risk/classification, evidence freshness, selected-month cost and attention reasons. Open an entry from any row. |
| AI entry detail | Edit registry information; inspect owners, source mappings, source evidence and links, costs, and change history. Retire or restore the entry. |
| Connections and data | Upload the initial SharePoint CSV, map its headers to registry columns, and preview/commit the import; configure API connections, source-object mappings and schedules; inspect collection failures; manage cost allocations. |
| Ask AIGO | Ask natural-language questions grounded in the same authorized records and source snapshots. Show citations, timestamps, gaps and demo/live status. |

CSV import is an action within Connections and data. Registry values can be edited inline in the portfolio or through the entry form. Column configuration is available from the portfolio toolbar. Costs appear within portfolio and detail, with month selection and a portfolio breakdown. Audit history appears within the entry; a collection log appears within Connections and data.

## Configurable portfolio registry and CSV mapping

The portfolio registry is an editable table backed by a configurable field schema. Column configuration and CSV mapping are part of the core scope.

### Configure columns

- Administrators can add custom columns, change their labels/descriptions, reorder them, and show/hide them. Supported types are text, long text, number, date, checkbox, single choice, multiple choice and URL. Choice columns have configurable allowed values; custom columns can be optional or required.
- Every column has an immutable internal field ID. Renaming or moving a column preserves its values, import mappings, audit history and API identity. Display labels are never database keys.
- The shared column definitions are organization-wide. Viewers may save personal visibility/order preferences; these do not change the registry schema or anyone else's view.
- Essential system fields, including AI ID, remain present in the schema. Their display labels may change, but their identity/validation rules cannot be deleted or repurposed. AI ID remains immutable on existing entries. Hiding a column never deletes its data.
- Registry-owned values are editable by Administrators inline and in the entry form, with the same server-side validation, revision checks and audit rules. Collected source observations and calculated costs/freshness remain read-only and visibly identify their origin.
- Removing a custom column archives its definition and retains existing values/history. Restoring it restores access to those values. A field-type change that cannot preserve current values requires an explicit reviewed conversion; never silently discard or reinterpret data.
- Custom fields are available consistently in portfolio/detail views, applicable search/filter controls, exports, the registry API and read-only MCP/chat results. Introducing a new required field flags incomplete existing entries instead of inventing values.

### Import CSV through a mapping wizard

1. **Upload.** Select the CSV and confirm encoding, delimiter and header row. Show actual source headers and sample rows before making changes. Support the existing SharePoint export without requiring users to rename its headers.
2. **Map columns.** For each CSV header, select an existing registry field, create a new custom field with a chosen type, or ignore the column. Suggest matches from labels/aliases, but require a visible, reviewable mapping. Prevent two source columns from targeting the same field unless an explicit transformation is supported.
3. **Set import behavior.** Map the source AI ID to the immutable system AI ID for matching existing entries. Offer create-only or create-and-update behavior; never treat a changed ID as a rename. New rows without an ID may receive a new ID only when the Administrator explicitly enables generation. Assign generated IDs transactionally at commit. CSV rows absent from the file are retained.
4. **Resolve values.** Map source choice labels to allowed target values and select an explicit date format where ambiguous. Omitted/unmapped fields preserve existing values. Blank cells preserve existing values by default; clearing existing values requires an explicit selected policy and appears in the preview. Validate required fields, types, duplicate IDs and invalid values before commit.
5. **Preview.** Show proposed column additions and row-level before/after differences, with new/updated/unchanged counts, ignored columns, warnings and blocking errors. No schema or registry changes occur during preview. Provide a row/column error report so the CSV can be corrected.
6. **Commit.** Commit the reviewed schema additions and registry changes atomically with audit history. Reject a preview if the registry, mapping or field schema changed since validation. Repeating the same committed import must not create duplicate entries or apply the changes again.
7. **Reuse.** Save a named mapping profile containing source-header-to-field-ID mappings and explicit value/blank/date policies. Reuse it on a later explicit import. Changed/missing headers and archived/incompatible target fields trigger review. Profiles do not establish continuous SharePoint synchronization.

Example mapping:

| CSV header | Registry field | Behavior |
| --- | --- | --- |
| AI Identifier | AI ID | Match an existing entry or preserve the imported ID on creation. |
| Title | Name | Required text. |
| Process owner | Business owner | Editable registry value. |
| Division | Business area | Map to existing choices or review additions. |
| Impact score | New custom field: Impact score | Administrator selects number type. |
| SharePoint Modified By | Ignore | Do not import. |

Column configuration and source-object mapping are different operations: CSV mapping decides where imported registry values go; a source-object mapping binds an external Jira/Azure/Git object to an AI ID for ongoing evidence retrieval.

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
| Initial SharePoint CSV | Retained with configurable CSV-to-registry column mapping, reusable profiles, preview, validation and commit. |
| Application owns registry afterward | Retained; no ongoing SharePoint synchronization. |
| Full registry maintenance | Retained through a configurable editable table, detail forms and API, including custom fields, retirement/restore and history. |
| Permanent cross-tool AI ID | Retained, with explicit mappings and conflict handling. |
| Automated API dashboard population | Retained for configured providers/scopes, with freshness and failures visible. |
| Agent/chat access through MCP | Retained as read-only, grounded queries. |
| Editable mock data and local package | Retained; package contains source and fixtures, not installed dependencies or local secrets. |
| Complete scope that can be refined later | Retained; smaller supporting platform and fewer unrelated modules. |

## Verification required before replacing the current implementation

- Add a typed custom column, edit its values, rename/reorder/hide it, and verify values and saved mappings still resolve to its immutable field ID.
- Import a representative CSV with arbitrary headers, review/save the mapping profile, preserve IDs/ownership/links, edit an entry inline, and reject stale concurrent saves.
- Reject invalid choice/date values and duplicate IDs without partial schema or row writes; verify omitted fields and default blank handling preserve existing data.
- Reuse a profile on changed headers or an archived field and require mapping review before committing.
- Run representative live-provider collectors, exercise pagination/permissions/rate limits, and preserve snapshots on failure.
- Reconcile a billing month with direct/shared/unmapped charges and a corrected closed period, separated by currency.
- Demonstrate that chat and direct MCP clients see the same authorized facts and expose no write tool.
- Verify Administrator/Viewer boundaries and any required record restrictions across UI/API/MCP/chat.
- Restart during a collection job, recover its lease safely, and restore a backup into an isolated environment.
- Keep the full existing implementation available until the extracted application passes those checks.

The existing fork's source license and attribution obligations remain applicable to any reused code. A new repository alone does not change them.
