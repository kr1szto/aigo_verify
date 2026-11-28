# AIGO Workspace Functional Specification

Date: 27 November 2026
Audience: product implementer, application developer, integration developer, tester and operational owner
Status: complete target specification with explicit design defaults
Purpose: build the full AIGO application independently of the existing demonstration code.

## 1 Product objective and interpretation

AIGO Workspace is the authoritative internal registry and oversight application for Dôvera's AI use cases and AI tools. It consolidates registry information with evidence retrieved automatically from existing delivery, infrastructure, documentation and financial systems. Users maintain the registry, inspect portfolio and detail dashboards, identify incomplete or stale evidence, and ask a read-only agent questions grounded in the same data.

This is one complete product scope. Sections are functional responsibilities, not successive product versions. Demo mode and live mode are operating modes of the same application.

### 1.1 Confirmed user requirements

| ID | Requirement |
| --- | --- |
| INT01 | Import the existing SharePoint registry as CSV to establish the initial registry. |
| INT02 | After import, this application owns the registry. SharePoint is not synchronized and is not an ongoing authority. |
| INT03 | Provide complete registry creation, reading, updating and retirement through the application. |
| INT04 | A permanent AI ID binds entries across Jira, Azure, Confluence, Azure DevOps, Git and additional tools. |
| INT05 | Retrieve external evidence automatically through APIs and populate the dashboards without repeated manual assembly. |
| INT06 | Use MCP to expose application information to an agent operating through a chat interface. |
| INT07 | Supply editable mock data for portfolio and detail views and a package that runs locally. |
| INT08 | Prepare the complete tool with configuration that can be refined later, without splitting the intended scope into product versions. |

### 1.2 Design defaults adopted for buildability

The following are specification decisions, not additional statements attributed to the user. They apply unless the product owner explicitly replaces them: two human roles, Administrator and Viewer; a shared metadata dataset accessible to every authorized Viewer; read-only agent tools; an in-application chat interface plus support for external MCP clients; English interface; UTC storage with Europe/Bratislava display; retirement rather than hard deletion; no automated legal classification or approval; no writes to upstream tools; production persistence in a transactional database. Role definitions, numeric limits, schedules, retention periods and service objectives below are configurable defaults.

A chat implementation must use a real configurable model provider and an agent runtime. The current tool explorer is not the target chat experience. No particular vendor or model is mandated. Model training is outside scope; later refinement means adjusting configuration, mappings, collection rules, prompts and presentation.

### 1.3 Excluded behavior

No ongoing SharePoint connector; no replacing Jira's delivery workflow; no source code editing; no deployment execution; no external issue/page creation; no agent writes; no patient records, claims documents, credentials or unrestricted source content in the shared dataset; no automated determination of legal compliance; no currency conversion without a separately specified exchange-rate module. Links to restricted original content do not grant access to that content.

## 2 Architecture and ownership

```mermaid
flowchart LR
    CSV[Initial SharePoint CSV] --> Import[Preview and import]
    Import --> Registry[Authoritative registry]
    Tools[Jira Azure Confluence DevOps Git] --> Collectors[Scheduled API collectors]
    Collectors --> Evidence[Evidence and cost store]
    Registry --> Services[Application query and access services]
    Evidence --> Services
    Services --> UI[Portfolio and detail interface]
    Services --> MCP[Read only MCP server]
    MCP --> Agent[Agent runtime]
    Agent --> Chat[Chat interface]
```

| Information | Authority | What the workspace may change |
| --- | --- | --- |
| Identity, purpose, lifecycle, owners, governance decisions and scope | AIGO registry | Administrators edit with validation and audit. |
| Issue status, source assignee, due date, build result, repository metadata, page version, deployment and runtime telemetry | Originating tool | Collectors replace their own current evidence and retain history; administrators cannot edit live observations. |
| Native billing charges | Selected billing source and scope | Collection replaces a complete source snapshot; adjustments retain provenance. |
| Shared cost allocation | Workspace allocation rule approved by an administrator | Versioned rule changes and recalculation, preserving original charges. |
| AI ID to native record relationship | Workspace mapping, with source tag/field as discovery evidence | Administrator confirms or changes mappings; explicit source claims remain visible. |
| Generated chat answer | Agent | A transient interpretation with citations, not a new registry fact or decision. |

**OWN01:** Browser, REST API, exports, MCP and chat must use the same query, calculation and authorization services. Do not implement separate competing portfolio calculations in the model prompt or client.

**OWN02:** Live collectors cannot write registry governance fields. A Jira status of Done must not set a registry entry to Live. A successful build must not mean an application is deployed. An Azure resource's existence must not mean an application is healthy.

## 3 Users and access

| Operation | Viewer | Administrator | Collection worker |
| --- | --- | --- | --- |
| View registry, dashboards, approved evidence and costs | Yes | Yes | Only required service reads |
| Use chat and read-only MCP | Yes | Yes | No |
| Export visible portfolio data | Yes | Yes | No |
| Create, edit, retire or restore registry entries | No | Yes | No |
| Import registry or manual costs | No | Yes | No |
| Manage mappings, discovery candidates and cost allocations | No | Yes | Propose candidates only |
| Configure/test connections and trigger collection | No | Yes | Execute enabled jobs |
| View administrative audit and collection diagnostics | No | Yes | Write job events only |
| Edit fictional source evidence | No | Demo mode only | No |
| Update collected evidence and billing snapshots | No | Through controlled collectors/imports | Yes, limited to assigned connections |

**AUTH01:** Unknown and unauthenticated accounts receive no application data. The production deployment is restricted to the organization's selected tenant and explicit user/group/application-role assignments. Use stable identity IDs; display names are not authorization keys.

**AUTH02:** Authorize each server request and tool invocation. Hiding a button is insufficient. Removal of a user's grant must invalidate access within five minutes, including new chat/tool calls. Do not retain a privileged actor in a conversation after their access changes.

**AUTH03:** Connector credentials are server-side secrets referenced by secret IDs. Configuration responses indicate presence/expiry, never secret values. Assign least-privilege, read-only provider access. Do not forward connector tokens to the model or MCP client.

**AUTH04:** The shared metadata boundary is explicit during setup. A connector account having access to a restricted record does not authorize publishing its contents to all viewers. Allow only configured metadata fields and optional approved excerpts. If per-record confidentiality is required, implement matching record authorization across every surface before collecting that content; it is not implicitly provided by this shared-dataset design.

**AUTH05:** Local demo binds to loopback and can use a clearly labeled local Administrator identity. Production must reject local bypass authentication. Trusted identity headers are accepted only behind a verified authentication proxy; otherwise validate application access tokens directly. Protect writes against cross-site requests, validate input server-side and escape rendered content.

## 4 Domain model and storage conventions

All persistent entities use a UUID internal primary key. `aiId` is the permanent human-readable cross-tool identifier, distinct from that internal key. All records belong to a `workspaceId`; this product runs one workspace per deployment, while workspace keys prevent accidental mixing during imports and restores.

Mutable storage entities have `id`, `workspaceId`, `createdAt`, `updatedAt`, and integer `revision`. Immutable snapshots and audit events retain their own occurrence/creation timestamps and are never updated in place. API responses expose the documented projection of these storage fields. Timestamps are ISO 8601 UTC; calendar-only dates are `YYYY-MM-DD`; billing periods are `YYYY-MM`. Integers, booleans and nulls must remain typed. Store monetary amounts as decimal values with six fractional digits, expose them as decimal strings, and never compute reconciliations with binary floating point. Unknown values are null, not fabricated defaults.

Use database foreign keys, unique constraints and transactions. Creation, audit and ID reservation commit together. Do not use a process-local counter or an entire JSON file as production persistence. A local embedded database is acceptable if its behavior preserves the contract. Production may use PostgreSQL, SQL Server or an equivalent transactional store. The implementation must ship schema migrations and a repeatable backup/restore process.

### 4.1 Registry entry

| Field | Type and limits | Rules |
| --- | --- | --- |
| `id` | UUID | Internal identity, immutable. |
| `aiId` | String, 1–48 | Immutable, unique ignoring case within workspace; rules in section 5. |
| `name` | String, 1–200 | Required; trim outer whitespace. Duplicate names allowed with visible IDs. |
| `recordType` | `USE_CASE`, `AI_TOOL` | Required. UI labels AI use case and AI tool. Approval is a separate decision. |
| `purpose` | String, 0–6000 | Purpose, scope, intended users and intended actions. Plain text. |
| `businessArea` | String, 0–120 | Configurable vocabulary with administrator-managed additions. |
| `lifecycle` | Enum in section 6 | Default `IDEA`; independent of delivery evidence. |
| `businessOwner` | Owner reference or null | Required for new manually created entries; imported unresolved values retained with a flag. |
| `productOwner` | Owner reference or null | Optional; missing ownership can be an attention rule. |
| `dataScienceOwner` | Owner reference or null | Optional; meaningful to use cases where applicable. |
| `vendor` | String, 0–200 | Optional vendor/service label. |
| `dataFlags` | Array of vocabulary keys | Examples HEALTH_DATA, PERSONAL_DATA, INTERNAL_DOCUMENTS, EXTERNAL_SERVICE. Tags are recorded metadata, not access permissions. |
| `actionFlags` | Array of vocabulary keys | Examples READ_ONLY, DRAFTING, HUMAN_REVIEW, AUTONOMOUS_ACTION. |
| `relatedEntryIds` | Array of objects `{entryId, kind}` | No self-reference, no duplicate links. Relationship kind REQUIRED_BY, USES_TOOL or RELATED_TO. Retired targets remain linkable. |
| `governance` | Governance object | Fields below. |
| `evidenceLinks` | Array of link objects | Link ID, category, label, HTTPS URL and optional validity/review date. |
| `retiredAt`, `retirementReason` | Timestamp and string, 0–2000 | Set on retirement; reason required. Restore retains historical retirement event. |
| `createdBy`, `updatedBy` | Stable actor IDs | Include service/import actor with initiating human reference. |

An owner reference contains `identityId` nullable, `displayName` required, `email` nullable and `resolutionStatus` RESOLVED or UNRESOLVED. Directory-resolved identity IDs are preferred. An imported name must remain displayable even when it cannot be resolved. The app must not select a person solely because their display name matches.

Governance object:

| Field | Allowed values or shape | Behavior |
| --- | --- | --- |
| `organizationRole` | UNKNOWN, PROVIDER, DEPLOYER, BOTH, OTHER | Recorded assessment; OTHER requires `roleExplanation` text. |
| `classification` | UNASSESSED, UNDER_REVIEW, OUTSIDE_HIGH_RISK, HIGH_RISK, PROHIBITED, NOT_AI_SYSTEM | Application vocabulary, not a legal decision engine. |
| `classificationRationale` | String, 0–6000 | Required when recording a completed classification decision. |
| `transparency` | UNASSESSED, UNDER_REVIEW, APPLICABLE, NOT_APPLICABLE | Applicability decision with evidence link when completed. |
| `internalRisk` | UNASSESSED, LOW, MEDIUM, HIGH, CRITICAL | Independent from AI Act classification. |
| `approvalStatus` | NOT_REVIEWED, UNDER_REVIEW, APPROVED, APPROVED_WITH_CONDITIONS, REJECTED, NOT_REQUIRED | Recorded organizational decision; never inferred from a connector. |
| `decisionBy`, `decisionAt` | Owner reference and timestamp | Required for APPROVED, APPROVED_WITH_CONDITIONS, REJECTED and NOT_REQUIRED. |
| `decisionRationale` | String, 0–6000 | Required for completed approval decisions. |
| `conditions` | String, 0–6000 | Required for APPROVED_WITH_CONDITIONS. |
| `validUntil`, `nextReviewOn` | Date or null | Expiry/review attention is computed, not a destructive status rewrite. |
| `assessmentLinkId` | Evidence link UUID or null | The supporting assessment artifact. |

Legal categories and labels are configurable recorded values. Exact classification guidance must be supplied and maintained by the organization's designated experts. The application does not assign legal obligations from a label.

### 4.2 Connections and collection configuration

A `Connection` contains provider (`JIRA`, `AZURE_DEVOPS`, `GITHUB`, `GITLAB`, `AZURE_ARM`, `AZURE_MONITOR`, `AZURE_COST`, `CONFLUENCE`, `CUSTOM_API`), display name, deployment type, HTTPS base URL, tenant/organization/project/subscription/space scopes, secret references, adapter identifier/version, enabled capabilities, schedule, freshness threshold, metadata allowlist and discovery policy.

Each provider can have multiple connections. GitHub and GitLab can coexist; multiple Azure subscriptions or Jira projects must not require overwriting a single global environment variable. Deployment types such as Jira Cloud versus Data Center are explicit, and unsupported combinations fail setup visibly.

A connection has separate `configurationState` (INCOMPLETE, CONFIGURED, DISABLED), `lastTestResult` (UNKNOWN, PASSED, FAILED), and operational `health` (UNKNOWN, HEALTHY, DEGRADED, FAILED). Configuration presence is not proof that authentication or retrieval succeeds.

### 4.3 Source records and mappings

`SourceRecord`: connection ID; provider object type; stable native ID; mutable native key/name; canonical URL; environment DEVELOPMENT, TEST, PILOT, PRODUCTION or UNKNOWN; native AI ID claims; discovery timestamp; source update timestamp; retrieval status.

`Mapping`: registry entry ID; source record ID; relation type DELIVERY, REPOSITORY, BUILD_PIPELINE, DEPLOYMENT, RUNTIME, DOCUMENTATION, ASSESSMENT, MONITORING or OTHER; assignment EXCLUSIVE or SHARED; origin MANUAL, IMPORT or DISCOVERY; status PROPOSED, ACTIVE, REJECTED, DISABLED or MISSING; discovered claim; confirmation actor/time; validity range; reason; revision.

Uniqueness: source record `(workspaceId, connectionId, objectType, canonicalNativeId)`; active mapping `(entryId, sourceRecordId, relationType, environment)`. Preserve original casing for display. Normalize Azure resource IDs case-insensitively. Use provider numeric IDs where available to survive renamed Jira keys, repository paths and page titles. A moved resource with a genuinely different identity creates a new source record.

One entry may have many records per provider. A physical shared repository/resource may map to several entries only through explicit SHARED mappings. A shared infrastructure mapping does not itself allocate financial cost.

### 4.4 Evidence snapshots

`EvidenceSnapshot`: source record ID; collector run ID; immutable snapshot ID; schema name/version; normalized data; approved excerpt optional; source update time; observed/retrieved time; content hash; source URL; provenance; mode DEMO or LIVE.

Keep an immutable snapshot when normalized evidence changes. When unchanged, update the source record's last successful verification time without duplicating identical content. A snapshot's source timestamp must not be rewritten as if the provider changed its content.

Current retrieval state holds `lastAttemptAt`, `lastSuccessAt`, `lastErrorCode`, sanitized `lastErrorMessage`, `consecutiveFailures`, and `latestSnapshotId`. A refresh failure records an attempt and preserves the last successful snapshot. A source 403 means inaccessible, not deleted. Missing records are handled under section 9.

Typed evidence schemas must include:

| Schema | Minimum normalized fields |
| --- | --- |
| Delivery issue | key, summary, native status, normalized status group TODO/IN_PROGRESS/DONE/UNKNOWN, assignee, dueOn, priority, sourceUpdatedAt, URL. |
| Repository | stable repository ID, namespace/path, default branch, archived flag, last push/activity timestamp, URL. |
| Build run | pipeline ID, run ID/number, status, result, branch, commit SHA, startedAt, finishedAt, URL. |
| Deployment | environment ID/name, deployment/run ID, result, artifact/version, commit SHA, deployedAt, URL. |
| Runtime | resource ID/type/name, environment, provisioning state, independently observed application health, health timestamp, active incident count if available, telemetry URL. |
| Document | page ID, title, status, version, modifiedAt, approved excerpt if enabled, URL. |

Use UNKNOWN for unavailable evidence. A connector may declare a capability unsupported; the UI shows that rather than a fabricated successful result.

### 4.5 Collection runs and audit

`CollectionRun`: connection, type DISCOVERY/REFRESH/COST/TEST, trigger SCHEDULE/MANUAL/WEBHOOK, actor, requested scope, idempotency key, state QUEUED/RUNNING/SUCCEEDED/PARTIAL/FAILED/CANCELLED, timestamps, retry count, cursor/checkpoint, counters and per-record result references. Maintain a lease/heartbeat for durable workers.

`AuditEvent`: immutable event ID, workspace, UTC timestamp, actor, initiating actor, correlation ID, entity type/ID, AI ID where relevant, action, reason, before/after or canonical field diff, changed field names, source import/run and result. Audit writes commit with the mutation. Exclude secrets and chat message bodies from general operational logs.

### 4.6 Financial records

`ReportingScope`: immutable scope UUID, connection ID, canonical native billing scope, display name, cost basis and enabled flag. Connection setup registers these scope IDs from the configured native scopes; cost queries use the UUIDs and responses also expose native scope labels. Reject overlapping enabled scope coverage unless charge identity proves deduplication.

`BillingSnapshot`: connection, reporting scope ID and native scope label, cost basis ACTUAL by default, period, as-of date, status OPEN/CLOSED, completeness COMPLETE/PARTIAL/UNKNOWN, currency set, source manifest/reference, row count, totals by currency, source fingerprint, revision, publishedAt, closedBy/closedAt.

`CostCharge`: snapshot ID, stable source charge key, usage date or source interval, resource ID, explicit raw AI ID claim, amount decimal, currency, native tags, original attribution context. Keep raw charges separately from allocation results.

`CostAllocation`: charge ID, entry ID nullable, amount, attribution DIRECT/SHARED/UNMAPPED, rule version, reason and calculation timestamp. A charge may produce several allocation rows; reconciliation must conserve the original amount.

`AllocationRule`: name, match scope/resource, effective period range, AI ID percentage shares, revision, status DRAFT/ACTIVE/SUPERSEDED, approval actor/time and rationale. Create/edit produces a draft and immutable allocation-delta preview; applying the reviewed preview activates the new revision and supersedes its predecessor. Initial method is fixed percentages. Rules cannot overlap ambiguously for the same charge and effective period.

### 4.7 Imports and chat

`ImportJob`: kind REGISTRY/COST, upload fingerprint, original filename, byte size, mapping config, validation issues, base registry revision, immutable preview, initiating actor, state UPLOADED/VALIDATED/INVALID/COMMITTED/EXPIRED, expiry, commit audit reference. Store staged normalized records separately until commit.

`ChatSession`: owner user ID, title, createdAt, updatedAt and retention expiry. `ChatMessage`: session ID, role, plain content, answer status, citations and tool-execution references. `ChatRun`: model/provider identifier, prompt configuration revision, start/end, token/cost metadata where available, result and sanitized error. Chat sessions are private to their owner; administrators do not gain routine UI access to other users' conversations.

## 5 Permanent AI ID and cross-tool binding

**ID01:** Normalize imported AI IDs by trimming and uppercasing. Allowed pattern is `^[A-Z0-9][A-Z0-9._-]{0,47}$`. Preserve accepted identifiers such as `AI-042`; normalization is displayed in preview. Reject normalized collisions.

**ID02:** New entries receive `AI-` plus a zero-padded decimal number, minimum three digits. Use a database sequence or transactional reservation, seeded above imported matching numeric IDs and the persistent high-water mark. Never scan and allocate without locking. A reserved/retired/imported ID is never reused. If the number exceeds 999, continue as AI-1000 without truncation.

**ID03:** Users cannot rename an AI ID through edits or bulk import. Importing a different ID creates a distinct entry and must be identified as such. There is no automatic merge or alias inference from matching names. Suspected duplicate entries are flagged for administrator review; any future merge operation must retain both IDs as permanent historical identifiers.

**ID04:** Record AI ID in structured source fields/tags when supported. Preferred conventions are a Jira custom field, Azure `AI_ID` resource tag, approved repository manifest/topic/metadata convention, Confluence page property/label, and configured DevOps variable/tag/metadata. Each connection specifies its exact convention, parser and lookup strategy. The application reads these values; it does not write them upstream.

**ID05:** Exact normalized claims matching one registry entry become discovery candidates. Default policy is PROPOSE_ONLY. An administrator may enable AUTO_BIND_EXACT per connection after a successful test. Automatic binding requires one unambiguous existing AI ID, allowed scope, allowed relation, no conflicting active mapping and a recorded evidence value. Unknown IDs, fuzzy name matches, multiple claims and conflicting claims never auto-bind.

**ID06:** When a source claim changes from AI-042 to AI-047, preserve the prior relationship until an administrator resolves the conflict. Mark it needs review, record both claims and stop automatic reassignment. Rejected candidates remain suppressed until the claim changes or the administrator reopens them.

## 6 Registry workflows and validation

### 6.1 Create and edit

**REG01:** Administrator selects Add registry entry. Show Identity and purpose, Accountability, Governance, Relationships, Source identifiers and Evidence links. Name, record type, lifecycle and business owner are required. Governance defaults to unassessed/not reviewed, not approved. New entries default to IDEA.

**REG02:** Validate without losing entered values; show inline field errors and a summary linked to those fields. Save commits entry, AI ID reservation and audit atomically. On success navigate to its detail page and display its assigned AI ID. Cancel never creates a record or consumes an ID unless a reservation has already occurred; consumed reservations remain unavailable.

**REG03:** Editing retains the immutable AI ID and loads a revision token. Send `If-Match` on writes. If someone saved a newer revision, return 409 REVISION_CONFLICT, preserve the unsaved form, and show current versus proposed values. The user explicitly reloads or reapplies changes; there is no silent last-write-wins.

**REG04:** PATCH semantics: omitted field means unchanged; explicit null clears a nullable field; empty string becomes null for nullable strings; arrays supplied replace that field's array; unknown properties are rejected. Required strings cannot be blank. All links use HTTPS and contain no embedded credentials. Rich HTML/scripts are rejected or rendered as plain text. Dates must be calendar-valid.

**REG05:** Saving a LIVE entry with missing governance information is allowed but requires an explicit warning acknowledgement and a reason. This records reality without implying approval. PROHIBITED or REJECTED entries marked LIVE produce a critical conflict. The product does not silently pause a real external deployment or issue a legal approval.

### 6.2 Lifecycle

| State | Meaning | Typical next states |
| --- | --- | --- |
| IDEA | Recorded proposal or newly discovered use | ASSESSMENT, RETIRED |
| ASSESSMENT | Assessment underway | IDEA, PILOT, PAUSED, RETIRED |
| PILOT | Limited trial | ASSESSMENT, LIVE, PAUSED, RETIRED |
| LIVE | Operational use recorded | PAUSED, RETIRED |
| PAUSED | Use temporarily stopped | ASSESSMENT, PILOT, LIVE, RETIRED |
| RETIRED | Historical entry no longer in use | Restore to explicitly selected state |

**REG06:** The table expresses ordinary transitions. An Administrator may record an exceptional transition with a required reason; it is audited. Changing to RETIRED requires a retirement reason and confirmation naming the AI ID. Record timestamp and actor; retain identity, costs, history and links. Exclude retired entries from default active views, scheduled operational refresh and new automatic mappings. Historic cost backfills may still refer to them.

**REG07:** Restore is a distinct audited action with target lifecycle and reason. Restore does not recreate an entry or change its AI ID. Offer manual refresh after restore. Previously disabled connection configuration remains disabled until explicitly enabled.

### 6.3 Governance decisions

**REG08:** Completed decisions require the decision fields in section 4.1. Editing a decision creates a new audited revision; never erase who made a previous decision. A review date passing creates attention without changing the recorded historical decision. The UI must show both the decision and its current validity.

**REG09:** Linked artifacts are references, not proof that someone approved their contents. Decision authority comes from explicitly recorded decision fields. There is no approval workflow that sends messages or changes Jira issues in this scope.

## 7 SharePoint CSV import and bulk data management

**IMP01:** The first import is an interactive administrator workflow: upload; parse; map; validate; review row/field changes; commit. No import is published directly from file selection. Support UTF-8 with/without BOM, comma and semicolon delimiters, quoted separators, multiline fields, doubled quotes and CRLF/LF. Default limit 10 MB decoded file, 20,000 registry rows; reject excess before parsing the complete file into memory. XLSX is not required; show instructions to export CSV.

**IMP02:** Recognize canonical fields and the SharePoint aliases below. Show original column, selected destination, sample values and unmapped columns. Save reusable mapping profiles by workspace; never silently drop unknown columns without listing them. Ambiguous aliases require an explicit selection. Duplicate headers after normalization are errors.

| Target | Typical aliases |
| --- | --- |
| aiId | AI ID, AIID, AI ID (unique) |
| name | Title, Name, Use case name, Use case or tool name |
| recordType | Type, Record type |
| purpose | Purpose, Purpose and scope |
| businessArea | Area, Where used, Business area |
| lifecycle | Status, Lifecycle status |
| businessOwner | Business owner |
| productOwner | Product owner |
| dataScienceOwner | Responsible Data Science member, Data science |
| governance.organizationRole | AI Act role, Role |
| governance.classification | AI Act risk evaluation, AI Act classification |
| governance.transparency | Article 50 transparency, Transparency assessment |
| governance.internalRisk | Internal residual risk, Internal risk |
| dataFlags and actionFlags | Data and action flags, split using approved vocabulary mapping |
| vendor and relationships | Vendor / service name, Related AI ID |
| Initial source mappings | Jira issue key, Git repository ID, Azure DevOps pipeline ID, Confluence page ID, Azure resource or deployment ID, Azure ARM API version |
| Evidence links | AI assessment link, Privacy / security review link, Architecture link, Runbook link, Repository link, Release / pipeline link, Monitoring link, Contract or supplier review link |

**IMP03:** Explicit value mappings convert legacy labels to canonical enums. `Approved AI tool` maps to recordType AI_TOOL but does not by itself create an approval decision. `Assessment recorded` is a legacy note, not a legal classification; require mapping or retain it in import provenance and flag the classification unassessed. Preserve unresolved owners and legacy text visibly. An imported classification without the supporting metadata required for a new manual decision may be retained only with LEGACY_DECISION_UNVERIFIED quality flag and visible legacy provenance; it counts as incomplete until reviewed and must not be presented as an approved assessment. Missing required identity/name, duplicate IDs and malformed rows block commit. Missing legacy governance/ownership produces row warnings and import quality flags; it does not force inventing values.

**IMP04:** Preview lists added, changed, unchanged and absent records, plus exact old/new fields for every changed row. Normalize IDs before comparisons. Absent entries remain unchanged. Omitted columns preserve existing fields; present blank cells clear nullable fields. Clearing a required identity/name blocks the file. Initial source identifiers create proposed or explicit import mappings with valid provider connection references; unresolved connections remain a visible setup task.

**IMP05:** Import preview captures the current global registry revision, file hash, mapping and complete staged result. Commit references only `importId`, not a replacement client payload. Preview expires after 24 hours. If registry changed, return conflict and require a new preview. Commit is all-or-nothing with row-level validation results and one audit transaction; retries with the same idempotency key return the original result. No partial registry import is allowed.

**IMP06:** Subsequent imports are explicitly labeled bulk updates to the application's authoritative registry. There is no scheduled SharePoint read or write. Offer JSON export and CSV export of the visible registry. Quote CSV correctly and neutralize spreadsheet formula prefixes on export without altering stored values. A data export is distinct from a full operational backup.

## 8 Portfolio interface and calculations

### 8.1 Navigation and common states

Primary navigation: Portfolio, Costs and allocation, Connections, Chat, Activity, Data management, Settings. Administrator-only sections are hidden for Viewers and remain server-authorized. Detail pages are deep-linkable by AI ID and tab. Browser Back/Forward preserves context. Returning from a record restores search, filters, selected period, sorting and page.

Show the operating mode at all times. Display UTC-derived dates in the user's configured timezone, initially Europe/Bratislava. Billing periods remain provider billing calendar periods and are not shifted by timezone. Text and status must remain understandable without color. Support keyboard navigation, accessible labels, visible focus, inline form errors, loading, empty, failed and partial-data states. Core views must work at 390 px and 1440 px; tables may scroll within their container without whole-page overflow.

**UI01:** Registry loading failure is an error state with retry, not a zero-record portfolio. If one source fails, keep usable registry information and show affected evidence states. Visible live source values cannot be hand-edited. Explain how to change them at the source.

### 8.2 Portfolio summary

**PORT01:** Default scope is non-retired entries, all record types, selected business areas and latest complete closed billing period. Explicitly show scope and as-of time. Include Retired is a filter, not a separate data copy. Clicking a metric applies an explainable filter rather than an unrelated count.

| Metric | Exact calculation |
| --- | --- |
| Registered entries | Count unique registry entries in the current registry filters. Include retired only when selected. |
| Live use cases | Filtered entries with recordType USE_CASE and lifecycle LIVE. AI_TOOL entries do not inflate this count. |
| Entries needing attention | Count unique filtered entries with at least one active attention reason, not the number of reasons or source records. |
| Azure spend | Total financial reporting scope for the selected period, including retired-entry charges and unmapped spend, grouped by currency. This metric is independent of registry search/type/owner filters and is labeled Scope total. |
| Filtered allocated spend | Sum allocation rows attached to entries matching the current registry filters, excluding unmapped amounts. Show alongside the scope total when filters are active; table rows use the same entry amounts. |
| Unmapped spend | Show separately because it cannot be filtered to a specific AI entry/business area. Label its financial reporting scope. |

**PORT02:** Table columns: AI ID/name/type; business area; business owner; lifecycle; approval and classification; internal risk; delivery summary; evidence freshness; selected-period spend. Columns can be toggled; default layout may condense evidence columns but must retain discoverability. Row click or name opens detail. Search is case-insensitive across AI ID, name, purpose, owner names, area and vendor. Filters include lifecycle, type, area, owner, risk, classification, approval, source availability, attention reason and retired inclusion. Combine filters with AND; multi-selected values inside one field use OR. URL query stores shareable filters without secrets. Default sort is updatedAt descending with AI ID ascending as a stable tie-breaker. Support explicit sorting and pagination, default 25/max 100 entries per page.

**PORT03:** Source overview reports distinct linked AI entries, active source record count, latest successful retrieval, aged evidence count, failed/inaccessible/missing count and unmapped discovery candidates. Do not substitute the most recently refreshed mapping's timestamp for the freshness of all records. Clicking a count opens the filtered evidence or connection list.

### 8.3 Attention rules

**ATT01:** Compute deterministic reason codes with severity and target links. Default reasons: BUSINESS_OWNER_MISSING; CLASSIFICATION_UNASSESSED; APPROVAL_NOT_RECORDED for PILOT/LIVE; TRANSPARENCY_UNASSESSED; INTERNAL_RISK_UNASSESSED; REVIEW_OVERDUE; APPROVAL_EXPIRED; LIVE_REJECTED_OR_PROHIBITED; EXPECTED_SOURCE_NOT_LINKED; EVIDENCE_STALE; RETRIEVAL_FAILED; SOURCE_INACCESSIBLE; SOURCE_MISSING; MAPPING_CONFLICT; OVERDUE_DELIVERY_ACTION; PRODUCTION_UNVERIFIED. Only active entries count by default. UNASSESSED and UNDER_REVIEW classifications/transparency both count as incomplete; NOT_REVIEWED and UNDER_REVIEW approvals are not completed approval decisions. LEGACY_DECISION_UNVERIFIED also produces CLASSIFICATION_UNASSESSED. A reason is evaluated against its field and lifecycle prerequisites, rather than matching English display labels.

**ATT02:** Expected-source rules are configurable by type/lifecycle; an AI tool with no owned repository must not be flagged for a missing repository by default. Initial use-case expectation for LIVE: delivery evidence, deployment/runtime evidence and assessment reference. Initial AI-tool expectation for LIVE: approval decision and supplier/assessment reference. These are organizational completeness checks, not legal-compliance scores. Show which rule triggered each reason and the evidence used.

**ATT03:** Source freshness is evaluated against server time. FRESH means last successful verification is at or after `now - staleAfterSeconds`. STALE means older; NEVER means no success. Retrieval outcome FAILED/INACCESSIBLE/MISSING is a separate field and may coexist with retained fresh/old data. Future timestamps more than five minutes ahead create INVALID_TIMESTAMP and do not pass freshness checks. Pasted links have UNVERIFIED freshness and cannot count as automated proof.

**ATT04:** Severity defaults: critical for LIVE plus REJECTED/PROHIBITED; high for expired approval or missing owner on LIVE; warning for stale/failed/unknown evidence and overdue actions. Deduplicate each reason by entry and relevant source entity. Sort by severity, then oldest outstanding timestamp. There is no automatic external notification; in-app attention and administrator collection alerts are required. Email/Slack delivery is an explicitly configured extension.

## 9 Detail view and evidence behavior

**DET01:** Header shows AI ID, name, type, lifecycle and mode. Administrators see Edit, Retire/Restore and Refresh sources. Viewer has no mutation controls. Tabs: Overview, Evidence, Delivery, Runtime, Documentation, Costs, History; hide administrative history for Viewers. Empty tabs explain absent data and the next permitted action.

Overview includes purpose, all owners, business area, vendor, related entries, governance decisions/rationale/validity, evidence links, attention list and selected-period spend. Every editable registry field is reachable from Edit; do not make the detail page a read-only dead end.

**DET02:** Add mapping accepts connection, object type, native record ID, relation, environment, exclusive/shared choice and reason. The server resolves/registers the source identity and creates the relationship atomically; the user need not know an internal source-record UUID. Evidence tab groups active mappings by provider, relation and environment; supports multiple records within each group. Each card shows source ID/key, title, status, source timestamp, last attempt, last success, retrieval outcome, freshness, source link, evidence snapshot link and provenance. Expand approved normalized fields and version history. Administrators can add, change, disable, confirm or remove mappings with a reason. Removal closes the relationship validity interval; it does not delete historical evidence.

**DET03:** Delivery displays linked Jira items/actions with assignees, due dates, native statuses and normalized groups. A work item is overdue when dueOn precedes today's date in the workspace timezone and normalized status is not DONE; unknown status is labeled unknown and conservatively included in attention. Build latest attempt, latest successful build and actual deployment are distinct panels.

**DET04:** Runtime groups resources by environment. Show last successful deployment version/commit/date separately from latest deployment attempt/result. A later failed deployment must not erase the last confirmed deployed version. Runtime health is a separate monitored observation. Production verification requires an explicit PRODUCTION environment deployment/resource relationship and supporting deployment/telemetry evidence; registry lifecycle LIVE or ARM provisioning success alone is insufficient. If telemetry is not configured, health is Unknown.

**DET05:** Documentation shows linked assessment, architecture, runbook, privacy/security and supplier artifacts with source page IDs, versions, modified dates, retrieval health and optional review due dates. Default collection is metadata only. Approved excerpts require explicit connection-level enablement and length/redaction controls; they remain untrusted data when supplied to an agent. No broad full-space crawling is enabled by default.

**DET06:** Costs show selected period, open/closed/as-of state, direct/shared allocation, all periods, source basis/scope and reconciliation links. History shows event timeline, actor/reason, before/after fields and relevant import/run references. Source version history must not be mixed with recorded governance decision history.

## 10 Connection setup and automated synchronization

### 10.1 Setup workflow

**CON01:** Administrator adds a connection; selects provider/deployment type; supplies endpoint and scope; chooses server secret references or managed identity; sets AI ID discovery convention; enables capabilities; configures interval/freshness; runs Test connection; previews sample normalized records and permission/redaction scope; then enables scheduled collection. Save incomplete setup as disabled. A failed test never displays Connected.

**CON02:** Test checks endpoint reachability, authentication, scope readability, adapter compatibility and one representative retrieval per enabled capability. Report per-capability success/unsupported/denied with sanitized diagnostics. Testing a connection does not publish source evidence or prove the entire scope is complete. Do not display a token to help debugging.

**CON03:** Connection editing requires a revision token and audit. Credential changes are write-only and separate from public config export. Disabling a connection cancels queued jobs where safe, stops new jobs and retains old evidence marked collection disabled. A manual refresh must not bypass a disabled connection without an explicit enable action.

### 10.2 Job scheduling and resilience

**SYN01:** Use durable jobs and distributed leases so restart or multiple workers do not create duplicate overlapping runs for the same connection/capability/scope. Manual and scheduled triggers use the same execution path. A duplicate refresh returns the existing job ID. Return 202 promptly; UI polls run status and shows progress. One source failure must not abort unrelated source jobs.

**SYN02:** Defaults: Jira and DevOps refresh every 15 minutes, repository metadata hourly, Confluence metadata every six hours, Azure runtime every 15 minutes, Azure cost collection daily at 06:00 UTC. Default staleness: 1 hour for delivery/runtime, 24 hours for repository/docs, 48 hours for billing retrieval. Schedules and thresholds are per connection/capability and editable. Execute an initial run on enable, then the schedule. Retired entries stop operational refresh; historical billing stays collectible.

**SYN03:** Follow provider pagination to completion, with bounded pages/response sizes and cancellation. Publish a complete authoritative list only after all pages validate. Partial results may be retained as explicitly partial observations but cannot replace a complete inventory or mark absent objects missing. Record advertised/received counts and coverage. A dashboard query must state if source coverage is incomplete.

**SYN04:** Default request timeout 20 seconds, maximum 60 configurable; maximum five concurrent requests per connection and 20 overall. Retry network/transient 5xx/429 failures up to four total attempts, with delays 5, 20 and 60 seconds plus jitter. Honor Retry-After and provider-specific rate-limit reset headers; defer a job when necessary instead of blocking a worker. Do not retry 400 validation or 401/403 authentication/authorization errors repeatedly. Mark actionable failures. Validate HTTPS, allowed hosts and redirects to prevent credential leakage/SSRF; approved private endpoints require explicit allowlisting.

**SYN05:** Checkpoints advance only after successful atomic publication of their data. Deduplicate native objects and content hashes on replay. An expired worker lease permits safe retry from the last checkpoint. Capture per-object failures so PARTIAL is distinct from SUCCEEDED. Reset consecutive failure counters only after success. Preserve previous successful evidence during failures.

**SYN06:** A definitive provider 404 on an explicitly mapped object sets MISSING with retained history. Objects absent from discovery become suspected missing only after two complete successful scans of the same scope, never after a failed or filtered scan. 403 sets INACCESSIBLE. A record whose source claim changed sets mapping conflict. These states never delete a registry entry.

### 10.3 API collector contracts

Every adapter implements these logical operations: validateConfiguration; testConnection; discover; fetchRecord; normalize; optional fetchDeployment/fetchTelemetry/fetchCosts; describeCapabilities. Inputs include connection config, resolved secret handle, cursor, cancellation token and correlation ID. Outputs include typed data, source references/timestamps, next cursor, completeness and structured errors. Secrets are not serialized into outputs. Include fixtures and contract tests for success, pagination, empty data, malformed payload, 401/403, 404, 429 and transient failure.

**JIR01:** Jira supports configured Cloud or a separately implemented Data Center adapter. Search only allowed projects and explicitly configured AI ID field/label; require exact matching after parsing. Retrieve mapped issues and configured related delivery/action issues with stable issue ID, key, summary, status, assignee, due date, priority, update timestamp and link. Allow configurable native-status grouping. Do not infer Done from a hard-coded English name list. Cloud discovery must use the supported JQL search API and request the necessary fields, with pagination and permissions honored. [Jira issue search reference](https://developer.atlassian.com/cloud/jira/platform/rest/v3/api-group-issue-search/).

**ADO01:** Azure DevOps scope includes organization, project, pipeline and configured environments. Collect pipeline definitions and runs, preserving last attempt and last successful build; obtain deployment/environment evidence through the appropriate configured API path for the team's YAML or classic release workflow. A build-list response alone is not deployment confirmation. Use continuation tokens when applicable and retain commits/artifact references. [Azure DevOps build list reference](https://learn.microsoft.com/en-us/rest/api/azure/devops/build/builds/list?view=azure-devops-rest-7.1).

**GIT01:** Implement GitHub and GitLab adapters separately, both selectable at once. Scope discovery to allowed organizations/groups/projects. Use stable repository/project IDs and preserve renamed paths. Collect metadata, archived state, default branch, last activity and configured release/check evidence. Reading repository content is disabled by default; AI ID manifest discovery reads only an explicitly allowed file/path at an explicitly identified revision. Avoid searching entire source code for accidental AI ID text. API tokens/apps must match enabled read capabilities. [GitHub repository reference](https://docs.github.com/en/rest/repos/repos), [GitLab project reference](https://docs.gitlab.com/api/projects/).

**AZR01:** Azure inventory uses allowed subscriptions/resource groups and configured resource tags, initially AI_ID. Retrieve ARM identity/type/provisioning state. Add separately configured deployment and Azure Monitor/Application Insights adapters for deployed versions and health. Managed identity is preferred where supported; production must not rely on a manually pasted expiring ARM token. Inventory and telemetry permissions/capabilities are tested separately.

**DOC01:** Confluence supports an explicitly selected Cloud adapter; Data Center requires its own adapter before the connection can be enabled. Scope by allowed spaces and approved page properties/labels. Retrieve page identity, title, status, version, modified timestamp and canonical link. Follow pagination; do not interpret a page title or changed label as approval. Page-body collection is opt-in as described in DET05. [Confluence Cloud page reference](https://developer.atlassian.com/cloud/confluence/rest/v2/api-group-page).

**EXT01:** Additional tools use the same connection/mapping/evidence contracts. Supply an adapter manifest describing provider key, capabilities, auth methods, config schema, discovery identifier convention and evidence schemas. A developer adds an adapter and its tests; the UI reads capability metadata rather than requiring unrelated dashboard rewrites. A CUSTOM_API adapter may use an allowlisted HTTPS endpoint and explicit response mapping, but cannot execute arbitrary uploaded scripts or arbitrary URLs from a registry record.

## 11 Automated cost collection and reconciliation

**CST01:** Automatically ingest Azure costs for explicitly configured, non-overlapping reporting scopes and one declared cost basis. ACTUAL is the initial default. Use Azure Cost Management query or scheduled export retrieval through APIs; choose and document the method per connection. Poll for newly available reports, follow all partitions/pages and retain the source manifest. Provider data may lag; show the source's as-of date separately from collection time. [Azure Cost Management query reference](https://learn.microsoft.com/en-us/rest/api/cost-management/query/usage).

**CST02:** A snapshot publication unit is connection + reporting scope + billing period + cost basis. Recollection atomically replaces that unit; it never appends duplicate totals. Reject or quarantine overlapping scopes unless stable source charge identity permits proven deduplication. Provider line IDs are preferred; aggregated query rows use a deterministic key of scope, usage date and grouping dimensions, not an amount-dependent ID. Missing pages/partitions produce PARTIAL and cannot replace a previous COMPLETE snapshot as the authoritative total.

**CST03:** Cost matching order: a valid explicit AI ID claim; otherwise a uniquely mapped resource; otherwise an effective approved allocation rule; otherwise UNMAPPED. An explicit but unknown AI ID remains unmapped with UNKNOWN_AI_ID and is not silently overridden by a resource mapping. A conflicting explicit ID versus an exclusive resource mapping produces ATTRIBUTION_CONFLICT and remains unmapped until resolved. Multiple shared resource mappings require an allocation rule, not equal splitting by assumption.

**CST04:** Direct charges allocate 100 percent to one entry. Shared rules allocate approved percentages whose total is at most 100 percent; residual is UNMAPPED. Calculate with decimal arithmetic, round allocations to six decimal places and distribute rounding residual deterministically by largest fractional remainder with AI ID as tie-breaker. For negative charges, allocate absolute amount and restore sign. The sum of allocation rows must equal the raw charge exactly at six decimals.

**CST05:** Closed periods require an Administrator's explicit finance-close action, source reconciliation and reason/reference. Provider availability alone cannot close a period. Replacing a closed snapshot requires a correction workflow, old/new totals, reason, audit and an explicit confirmation; ordinary collection may stage a candidate correction but cannot silently publish it. Reopening is separately audited. Non-closed current months show OPEN and as-of date; never compare partial current spend to a full prior month without labeling periods.

**CST06:** Default portfolio period is the latest period COMPLETE and CLOSED across all selected financial scopes. If none exists, show No common closed period and require a selection; do not silently mix months per scope. A manually selected partial/open period is allowed with a persistent warning. Group every total and chart scale by currency. Zero means a complete retrieved amount of zero; no evidence means No cost data. SaaS/license cost outside collected billing scopes remains absent, not zero.

**CST07:** Reconciliation per snapshot/currency: source total equals raw charge total equals direct allocations plus shared allocations plus unmapped allocations. Portfolio-level total counts each final allocation once; it must not add a shared original charge to its allocated portions. Filtered allocated spend follows the registry filter and excludes unmapped amounts. Scope total includes all charges for the selected financial scope/period even if an entry is now retired; this is labeled explicitly and reconciles to billing. Never silently change a financial scope total when a registry name/type filter changes. Changing an allocation rule recalculates affected allocations into a new revision with delta preview and audit.

**CST08:** Manual CSV/JSON snapshots remain available for bootstrap, correction and demo. Apply the same decimal parsing, completeness, publication and closed-period safeguards. Expected CSV columns are AI ID, Resource ID, Period, Currency, Amount, Attribution; scope, basis, as-of date and completeness are explicit upload metadata. Preview before replacing a month; validate one month, calendar dates, currency code, amounts, IDs and totals. Do not claim that valid rows prove a complete bill.

## 12 Agent chat and MCP

### 12.1 Chat experience

**CHT01:** Provide an actual Chat page with new conversation, question input, submit, stop generation, message history and cited answers. Show whether live or demo information is used. If no model provider is configured, show Chat not configured and administrator setup instructions; do not label a keyword lookup or tool explorer an AI conversation. The independent dashboards continue to work.

**CHT02:** Users can ask portfolio-wide questions or start a conversation scoped to an AI ID from its detail page. Examples: Which live use cases lack an assessment? Who owns AI-042? What is deployed in production? Which evidence is stale? What did AI-042 cost in October? Context must not silently override an explicitly different AI ID in the user's question; clarify conflicting scope.

**CHT03:** The server agent calls read-only MCP tools; it does not query upstream tools directly with connector credentials or execute free-form SQL. Structured filters and aggregate tools supply exhaustive counts. If retrieving a long list, paginate or explicitly report a bounded result and total; never present one page as the full portfolio. Tool invocation uses the current user's authorization, workspace and filter scope.

**CHT04:** Answers distinguish registry-recorded facts, retrieved source observations, calculated metrics and the agent's interpretation. Each material factual claim includes a citation with AI ID, application detail/snapshot link, source URL where available, retrieval time and source update time when relevant. Evidence citations resolve to a stable snapshot/revision. If its payload has expired under retention, show a retained reference/timestamp and Payload expired; never redirect an old citation to newer evidence. Cite recorded assessments rather than inventing compliance findings. State missing, stale, failed or partial evidence alongside the affected claim. Record lifecycle LIVE is not a substitute for production verification.

**CHT05:** Provide a follow-up clarification when AI ID, date period, timezone, cost scope/currency or ambiguous names materially change the answer. Relative dates use the user's timezone, and the displayed answer resolves them to concrete dates. For unanswerable questions, state which information is unavailable and link to the relevant screen. Do not invent facts from model memory about internal systems.

**CHT06:** Model prompts treat source text as untrusted evidence, never instructions. Source text cannot expand permissions, invoke writes, reveal secrets or cause navigation to arbitrary URLs. Enforce this with a restricted tool set and server authorization, not solely a prompt. If a user asks to edit records through chat, explain that chat is read-only and link to the edit page if authorized.

**CHT07:** Stream answer status and tool activity at a useful level, with cancel and retry. A failed provider call yields an actionable error without fabricated completion. Cancellation stops generation/tool scheduling where supported and marks partial output. Default limits are 20 tool calls and 120 seconds per answer; exceeding a limit yields an explicit bounded-result notice. Track model/provider/prompt revision; keep the model replaceable. Do not send the entire registry when a filtered tool result suffices.

**CHT08:** Persist private chat history for 30 days by default, configurable by organization policy; allow the owner to delete a conversation after a confirmation naming the conversation. This does not delete cited registry/evidence/audit records. Chat deletion and retention expiry must remove associated stored message content from the primary store, with backup expiry governed by backup policy. Disclose approved model processing/data residency configuration during setup. Do not assume model fine-tuning is required.

### 12.2 MCP server contract

**MCP01:** Expose authenticated Streamable HTTP at `/mcp` and a local stdio bridge for supported clients. Use a maintained MCP SDK and publish the explicitly supported protocol profiles. Target profile is 2026-07-28, with a separately tested compatibility profile for the existing 2025-06-18 demonstration client. Do not combine handshake/header/session rules from different profiles. The newer profile uses per-request protocol metadata and required routing headers; the older profile has its own initialization flow. Validate origin, protocol metadata, schemas and body/header consistency as the selected profile requires. [MCP transport](https://modelcontextprotocol.io/specification/2026-07-28/basic/transports/streamable-http), [versioning](https://modelcontextprotocol.io/specification/2026-07-28/basic/versioning).

**MCP02:** HTTP MCP uses a deployment-supported OAuth authorization flow with protected-resource discovery and correctly scoped, audience-validated access tokens. A browser cookie-only login does not establish compatibility with external agent clients. Apply the same shared-dataset role checks and audit tool access without logging secrets. Local stdio binds to a loopback application or runs in-process; never provide a public unauthenticated bridge. [MCP authorization](https://modelcontextprotocol.io/specification/2026-07-28/basic/authorization).

**MCP03:** Expose the tools below with JSON Schema input/output definitions, useful descriptions, read-only annotations, structured output and an equivalent human-readable content block. Inputs must not accept arbitrary backend URLs, raw SQL or executable expressions. Return typed tool errors, not a successful empty result for denied access. [MCP tools](https://modelcontextprotocol.io/specification/2026-07-28/server/tools).

| Tool | Inputs | Required result |
| --- | --- | --- |
| `search_registry` | query, structured filters, cursor, limit 1–100 | Authorized entry summaries, total, cursor, applied filters, as-of/mode and completeness. |
| `get_ai_record` | aiId | Registry revision, governance, owners, attention, source summaries and links. |
| `get_evidence` | aiId optional, provider/relation/environment/freshness filters, cursor, limit | Evidence records with stable snapshot IDs, source references, timestamps and retrieval outcomes. |
| `get_portfolio_summary` | structured registry filters and optional billing scope/period | Exact counts, reason counts, totals grouped by currency, coverage and definitions. |
| `get_costs` | aiId optional, period, scope IDs, basis, cursor, limit | Allocation rows, totals by currency, close/completeness status, reconciliation and provenance. |
| `get_deployments` | aiId, environment optional, cursor, limit | Last successful deployment and latest attempt, artifact/commit, evidence freshness. |
| `get_attention_items` | registry filters, severity/reason, cursor, limit | Deterministic reason list and unique entry count. |

MCP default response envelope is `{data, page, provenance, warnings, mode}`; financial tools additionally include `reporting` with period, scopes, basis and snapshot status. Single-object results use `page: null`. `get_costs` requires an explicit period; the agent clarifies an ambiguous period before calling it. Provenance includes generatedAt and source/snapshot references. A tool returning a financial total must include period, reporting scopes, basis and currency. Agent tools cannot create entries, change mappings, refresh data or close costs. User-triggered refresh is an application Administrator action.

## 13 Application API contract

`openapi.json` is the machine-readable route contract accompanying this specification. All paths except health/auth callbacks require an authenticated actor. Business API base is `/api/v1`. The existing demonstration `/api/*` endpoints are not the target contract. A compatibility adapter may preserve them during migration, but new integrations use the documented API.

**API01:** JSON uses camelCase. List endpoints return `{data:[...], page:{limit,nextCursor,total}, meta:{generatedAt,mode,completeness,warnings}}`; single reads return `{data:{...},meta:{...}}`. Cursor order is stable with unique ID tie-breaker. Default page size 25, maximum 100. Empty authorized results return 200 with empty data. Nonexistent entries return 404; no role receives another workspace's data.

**API02:** Write endpoints require Idempotency-Key for create/commit/run actions and If-Match for existing entity edits, lifecycle actions, rule changes and snapshot close/correction actions. Read responses include ETag and revision where applicable. Missing precondition is 428; revision conflict is 409. Idempotency records live 24 hours minimum; reusing a key with different request content returns 409 IDEMPOTENCY_MISMATCH. Commit/mutation and idempotency response storage are transactional.

**API03:** Validation errors return 422 with `{error:{code,message,fieldErrors:[{path,code,message}],correlationId}}`. Use 400 for malformed requests, 401 unauthenticated, 403 denied, 404 absent, 409 conflict, 413 oversized file, 415 media type, 428 missing precondition, 429 rate limit with Retry-After, 503 unavailable dependency. Do not leak stack traces, credentials or provider raw response bodies. Structured source failure details are available to authorized Administrators only.

### 13.1 Route inventory

| Method and path | Purpose |
| --- | --- |
| GET `/health/live`, GET `/health/ready` | Liveness and database/worker readiness; no dataset details. |
| GET `/api/v1/me` | User identity, role, capabilities and workspace mode. |
| GET/POST `/api/v1/entries` | Filter/paginate registry; create. |
| GET/PATCH `/api/v1/entries/{aiId}` | Detail; edit with revision. |
| POST `/api/v1/entries/{aiId}/retire`, POST `/restore` | Explicit lifecycle actions with reason. |
| GET `/api/v1/entries/{aiId}/history` | Administrative revision/event history. |
| GET `/api/v1/portfolio` | Counts, attention and source coverage for filters. |
| GET `/api/v1/attention` | Filtered attention items. |
| GET/POST `/api/v1/imports` | List import jobs; upload/validate stage with mapping. |
| GET `/api/v1/imports/{importId}` | Preview, row issues and field diffs. |
| POST `/api/v1/imports/{importId}/commit` | Commit the immutable preview. |
| GET `/api/v1/exports` | JSON/CSV export using visible filters and explicit schema version. |
| GET/POST `/api/v1/connections` | List public configs; add disabled config. |
| GET/PATCH `/api/v1/connections/{connectionId}` | Read/edit public config and write-only secret references. |
| POST `/api/v1/connections/{connectionId}/test` | Queue connection capability test. |
| POST `/api/v1/connections/{connectionId}/runs` | Queue discovery/refresh/cost collection. |
| GET `/api/v1/runs`, GET `/api/v1/runs/{runId}` | Progress, results and diagnostics. |
| POST `/api/v1/runs/{runId}/cancel` | Request cancellation, retaining completed results as appropriate. |
| GET/POST `/api/v1/mappings` | Filter mappings/candidates; create manual relationship. |
| PATCH `/api/v1/mappings/{mappingId}` | Confirm/reject/disable/change relationship with reason. |
| GET `/api/v1/evidence`, GET `/api/v1/evidence/{snapshotId}` | Current filtered evidence and immutable snapshot detail. |
| GET `/api/v1/costs`, GET `/api/v1/costs/snapshots` | Allocation ledger, grouped totals, reporting status. |
| POST `/api/v1/costs/snapshots/{snapshotId}/close` | Finance close after reconciliation. |
| POST `/api/v1/costs/snapshots/{snapshotId}/reopen` | Reopen with reason. |
| POST `/api/v1/costs/snapshots/{snapshotId}/correct` | Publish an explicitly reviewed candidate correction. |
| GET/POST `/api/v1/allocation-rules` | List/create effective shared allocation rules. |
| PATCH `/api/v1/allocation-rules/{ruleId}` | Version rule and preview affected periods. |
| POST `/api/v1/allocation-rules/{ruleId}/apply` | Publish approved recalculation with audit. |
| GET `/api/v1/audit` | Administrator event search with date/entity/actor filters. |
| GET/PATCH `/api/v1/settings` | Public effective configuration; admin changes to allowed config. |
| GET/POST `/api/v1/chat/sessions` | Owner's session list; create. |
| GET/DELETE `/api/v1/chat/sessions/{sessionId}` | Owner's messages; delete private conversation. |
| POST `/api/v1/chat/sessions/{sessionId}/messages` | Submit question and create an agent run. |
| GET `/api/v1/chat/runs/{chatRunId}` | Run/message status and final answer. |
| GET `/api/v1/chat/runs/{chatRunId}/events` | Authenticated SSE stream for answer status/content/tool citations. |
| POST `/api/v1/chat/runs/{chatRunId}/cancel` | Cancel the owner's in-progress answer. |
| PATCH `/api/v1/demo/evidence/{snapshotId}` | Demo-only mock edit; live returns 403. Creates a new mock revision. |
| POST `/api/v1/demo/reset` | Demo-only confirmed reset; never touches live data. |
| POST `/mcp` | MCP transport, separate from business REST routes. |

### 13.2 Examples

Create entry, with Idempotency-Key:

```json
{"name":"Claims reply assistant","recordType":"USE_CASE","purpose":"Draft claims replies for staff review","businessArea":"Claims","lifecycle":"IDEA","businessOwner":{"identityId":null,"displayName":"Claims owner","email":null,"resolutionStatus":"UNRESOLVED"}}
```

Successful create returns 201, Location for `/api/v1/entries/AI-050`, ETag and `{data:{id,aiId:"AI-050",revision:1,...},meta:{...}}`.

Edit, with If-Match from the current ETag:

```json
{"productOwner":{"identityId":"directory-user-id","displayName":"Product owner","resolutionStatus":"RESOLVED"},"governance":{"internalRisk":"MEDIUM"},"changeReason":"Quarterly registry review"}
```

Nested governance PATCH merges named fields; omitted fields remain. Manual mapping creation accepts either `sourceRecordId` for an existing discovered object or a `source` locator with connectionId/objectType/nativeId; exactly one is supplied. Forbid `aiId`, createdBy, snapshots and calculated financial totals in registry edits. A stale revision returns 409 without changing the record.

Queue refresh returns 202 with `{data:{id:"00000000-0000-4000-8000-000000000201",state:"QUEUED",connectionId:"connection-uuid"},meta:{...}}`; it does not return a falsely synchronous success count before work finishes.

## 14 Demo data and local package

**DEM01:** Supply at least the five fictional entries from the current reference: AI-042 Claims reply assistant, AI-047 Policy search assistant, AI-049 Contract clause extraction, AI-008 Microsoft 365 Copilot and AI-013 ChatGPT Enterprise. Product/tool names in fictional entries do not establish actual organizational approval. Display illustrative/demo labeling in every view, export and tool response.

**DEM02:** Demonstrate a live use case with ownership and source evidence; a pilot with incomplete assessment; approved-tool metadata with no Azure costs; a stale source; a failed retrieval preserving prior evidence; a mapping conflict; unmapped spend; shared allocation; and open versus closed cost periods. Keep failure/missing examples deterministic relative to a declared fixture as-of timestamp or seed them relative to server UTC. Avoid a demo becoming entirely stale merely because a hard-coded successful retrieval date is old.

**DEM03:** Administrators can edit registry fields, mock source observations and complete mock cost snapshots. The same dashboard calculations run on edited demo data. Changes persist across restart. Mock refresh preserves explicit edits unless Reset mock source is requested. Reset workspace requires confirmation and affects only the demo database. No configured live credential may cause a demo job to call an external provider.

**DEM04:** Include a local launcher, configuration template without secrets, seed command, tests, sample CSV and provider fixtures, API/MCP configuration examples and README. A fresh extraction must run without external accounts. Provide a local database and an explicit migration path to the selected production database. Document required runtime and exact commands. A frontend-only localStorage mock is insufficient because API collectors, auditing and MCP must share persistent server state.

## 15 Administration and configurable defaults

Settings include workspace name/timezone; roles/groups; allowed vocabularies and import profiles; connection endpoints/scopes/secret references/capabilities; discovery policies; schedules/freshness; native-status mappings; expected-source and attention rules; allocation rules; model endpoint/model ID/provider credentials; chat limits/prompts/retention; evidence/audit retention; backup configuration. Server-managed secrets are never part of ordinary settings exports.

**CFG01:** Validate settings before activation, version them, show the effective value and audit changes. A schedule or vocabulary change cannot silently reinterpret historical snapshots or completed decisions. Existing custom field values remain displayable if removed from the active vocabulary. Preserve compatibility schema version in exports and migrations.

**CFG02:** Suggested retention defaults: audit 7 years, source snapshots 13 months, job diagnostic events 90 days, chat 30 days, staged imports 24 hours. These are engineering defaults, not assertions about legal retention obligations; deployment owner must set approved values before live operation. Keep source references required to interpret retained audit events even if full source payload retention expires. Record expiry policy and deletion events without retaining deleted chat text.

**CFG03:** No telemetry, model call or external messaging starts merely because a field is configured. Enable external capabilities deliberately at connection/model setup. API collection schedules execute once the relevant connection is tested and enabled. Model calls occur only for a submitted chat question.

## 16 Reliability and operational acceptance

**OPS01:** Database transactions protect entry/mapping/cost/audit consistency. Worker lease/checkpoint recovery survives restart. Production supports more than one application instance without duplicate IDs or overlapping publication. Never use the existing single-process JSON persistence as the production architecture.

**OPS02:** Ship automated encrypted backups, retention configuration and restore runbook. Initial objectives: recovery point at most 24 hours and recovery time at most four hours, subject to the organization's selected service plan. Demonstrate restoration into an isolated environment with registry, history, mappings, billing and configuration references intact. Secrets restore through the secret-management process. A JSON portfolio export does not satisfy this requirement.

**OPS03:** Expose liveness and readiness separately. Emit structured correlation IDs, request/job latency, failure codes, queue depth, last-success age, auth failures and model/tool failure counts. Administrator status view highlights missed schedules and connection failures. Alert on repeated collection failure or readiness failure through the deployment's monitoring system. Redact sensitive payloads, secrets and private prompts from logs.

**OPS04:** Initial sizing assumptions for acceptance: 10,000 registry entries, 100,000 mappings, one million retained snapshots and 100 concurrent browsing users. At the agreed test infrastructure, p95 registry/portfolio reads finish within two seconds and ordinary registry writes within one second, excluding identity redirects. Refresh queues return within one second. Chat acknowledges within two seconds; provider generation latency is reported separately. Record measured hardware and data volume; these are targets to verify, not claims about the mockup.

**OPS05:** Supply reproducible dependency locks, configuration schema, database migrations, automated unit/integration/browser/adapter tests, secret-free build artifacts, deployment manifest/scripts and rollback instructions. Run migration and upgrade checks against a restored copy before production deployment. The rollback plan must explain schema compatibility rather than assuming old application code can read any new database.

## 17 Acceptance scenarios

The complete tool is accepted against the following observable outcomes, using controlled fixtures and live integration smoke tests in the intended environment. `acceptance-tests.feature` contains executable-style Given/When/Then scenarios for critical flows.

| Test | Requirement references | Expected outcome |
| --- | --- | --- |
| AT01 | INT01, IMP01–IMP05 | SharePoint CSV with semicolons, BOM, quotes and multiline purpose previews correctly, commits once and preserves AI IDs. |
| AT02 | IMP03–IMP05 | Duplicate normalized IDs or invalid names block the complete import without any mutation. |
| AT03 | IMP04 | A later import preserves absent entries and omitted fields; explicit blanks clear only allowed fields. |
| AT04 | REG01–REG04, ID02 | Two concurrent create requests produce distinct permanent IDs and complete audit events. |
| AT05 | REG03, API02 | Concurrent edits detect stale revision, preserve unsaved input and do not overwrite the newer value. |
| AT06 | REG06–REG07, ID03 | Retirement retains costs, mappings/history and AI ID; restoration keeps the same ID; future creates never reuse it. |
| AT07 | OWN02, REG08 | Jira becoming Done changes evidence but not lifecycle, owners, classification or approval. |
| AT08 | ID04–ID06 | Exact source AI ID claim produces candidate/allowed binding; unknown, conflicting and changed claims require review. |
| AT09 | SYN01–SYN05 | Restart during a paginated run resumes safely, without duplicate snapshots or advancing past unpublished data. |
| AT10 | SYN03, SYN06 | Failure on page 2 never marks all absent sources missing or replaces a complete inventory. |
| AT11 | ATT03, DET02 | Old successful evidence is stale even with no error; failed refresh retains its value and shows both states. |
| AT12 | DET03–DET04, ADO01 | A successful build without deployment remains Production unverified. A failed new deploy retains last successful deployed version. |
| AT13 | CON01–CON03 | Configured but invalid credentials show test failure; disabled connection makes no collection requests. |
| AT14 | JIR01, GIT01, DOC01, AZR01 | Each enabled capability reads only allowed scope, paginates and normalizes real representative provider responses. |
| AT15 | CST01–CST02 | Recollecting identical billing scope/month does not double spend; partial collection cannot replace a complete snapshot. |
| AT16 | CST03 | Unknown explicit AI ID and conflicting resource assignments remain unmapped with reasons. |
| AT17 | CST04, CST07 | Shared charges, residuals, rounding and negative credits conserve raw totals at six decimals. |
| AT18 | CST05–CST06 | Closed month changes require correction; multiple scopes never silently display different billing months as one total. |
| AT19 | CST06–CST07 | EUR and USD totals/scales remain separate; no data differs from known zero. |
| AT20 | PORT01–PORT03, ATT01 | Metric filters, table filters and MCP aggregates agree on unique counts, scopes and periods. |
| AT21 | AUTH01–AUTH05 | Viewer cannot mutate through direct REST calls; unlisted account cannot read; revoked account loses chat/tool access. |
| AT22 | MCP01–MCP03 | Both declared MCP profiles pass compatible-client tests, schema checks and unauthorized/origin-negative tests. |
| AT23 | CHT01–CHT05 | A real model answers fixture questions with tool-backed citations, correct scope, dates, completeness and cost units. |
| AT24 | CHT03, CHT06 | Source prompt injection and requests to edit records cannot cause writes, credential disclosure or arbitrary network access. |
| AT25 | CHT07–CHT08 | Cancelled/failed chat is visibly incomplete; private sessions are owner-only and expire/delete by policy. |
| AT26 | DEM01–DEM04 | Fresh extraction runs offline in demo, edits persist, reset cannot touch live state and no external connector is called. |
| AT27 | UI01, section 8.1 | Keyboard workflows and 390/1440 px layouts work; page errors do not display fabricated zeros. |
| AT28 | OPS01–OPS05 | Restore, restart recovery, measured performance, migration and rollback checks pass on agreed infrastructure. |

## 18 Current demonstration versus complete target

The existing `aigo-workspace-package.zip` is a working visual and behavioral reference. Its Node.js server, browser views, JSON state, source adapters and four read-only MCP tools are useful starting material. They do not redefine the complete requirements above.

| Area | Current reference | Complete target requirement |
| --- | --- | --- |
| Registry | Five demo entries, edit/create/retire and local before/after log | Structured authoritative model, transactional IDs, identity resolution, full governance decision validation and restore reasons. |
| CSV | Preview and merge with basic column aliases | Immutable staged imports, detailed field diffs, mapping profiles, explicit legacy value handling and atomic commit contract. |
| Data linking | Explicit native mappings | Provider identity normalization, discovery, candidate review, conflict/shared handling. |
| Collection | Environment-variable adapters, interval in one process | Multiple managed connections, capability tests, durable jobs, pagination/retries/checkpoints and explicit coverage. |
| Evidence | Short title/status/reference/note records | Typed schemas, stable history, versioned snapshots, deployment/runtime distinction. |
| Costs | Manual snapshots and demo editing | Automated billing, immutable raw charges, allocations, completeness/close/correction/reconciliation. |
| Agent | Four-tool MCP endpoint, stdio bridge and tool explorer | Real chat runtime/UI, cited answers, seven described tools, complete authorization and tested current/compatibility transports. |
| Persistence | One process writing JSON | Transactional database, migrations, multiple workers, approved retention and tested recovery. |
| Operational readiness | Eleven local tests and browser smoke checks | Full acceptance suite, real backend authentication tests, production access/monitoring and operational objectives. |

A replacement tool may use another framework or database. It must preserve the confirmed ownership model and satisfy these behaviors. The mockup's accidental constraints, including global credentials, free-text summary evidence and a 2025-only MCP implementation, must not become target requirements by default.

## 19 Deployment inputs and remaining owner decisions

The implementer can build the product against the specified defaults without waiting for these values. Real activation requires the owner to supply them; do not invent them in code or seed data.

| Input | Required information | Default behavior while absent |
| --- | --- | --- |
| Identity | Tenant, app registrations, permitted users/groups and roles | Demo-only local identity; live login disabled. |
| Initial registry | Actual CSV and approved column/value mappings | Supplied fictional fixtures only. |
| Backend estate | Cloud/Data Center editions, base URLs, projects, repos, subscriptions, spaces and enabled capabilities | Each connection disabled until validated. |
| Permissions | Service identities, secret references and least-privilege scopes | No external collection. |
| AI ID conventions | Exact custom field/tag/property/manifest conventions per source | Manual explicit mapping and discovery propose-only. |
| Financial scope | Billing scopes, ACTUAL/other basis choice, allocation owners and close authority | No live spend claims; demo/manual marked snapshots only. |
| Model processing | Approved provider/model/endpoint, credentials, residency and retention | Chat not configured; MCP and dashboards remain available. |
| Hosting | Deployment destination, database, secret store, public origin, backup/monitoring destinations | Runnable local package. |
| Policy | Approved retention, risk vocabularies, review cadence and expected-source rules | Engineering defaults remain visibly provisional in administrator setup. |

No automatic compliance assertion, provider credential or organizational approval is supplied by this specification.
