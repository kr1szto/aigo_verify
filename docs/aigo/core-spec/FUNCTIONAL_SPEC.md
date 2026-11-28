# AIGO Core Functional Specification

Date: 28 November 2026
Document status: build-ready target contract with explicitly identified architecture decisions and proposed operational defaults
Product scope: one complete product, not a sequence of reduced product versions
Audience: product owner, architect, application developer, integration developer, security reviewer, tester and operational owner

## 1 Purpose and authority

AIGO Core is the organization's AI registry and oversight application. It connects declared business and governance information to observed deployment, identity, operational and financial evidence. The AI Governance Officer must be able to determine what AI exists, why it is used, who is accountable, where it runs, who can access it, how it operates, what it costs, what is expected to change, and which discrepancies require action.

The primary business baseline is `Navrh_zadania_Azure_native_AI_Governance_Platform.docx`, dated 14 October 2026. Its sections 2, 8, 11, 12 and 16 define eight objectives, twenty functional requirements, fourteen nonfunctional requirements, eight required views and twelve minimum acceptance criteria. `rfp-traceability.csv` maps every one of these 62 items to this specification and acceptance scenarios. The source document remains unchanged and is not redistributed in the public specification package.

The later conversation adds a one-time SharePoint CSV initialization, authoritative in-application registry maintenance, configurable columns and CSV mappings, three linked registry record types, automatic API collection, read-only MCP/chat, editable demonstration data and a complete configurable source package. The interactive concept is a visual reference; it is not an implementation or an alternative requirements source.

**BAS-001** Implement all eight RFP outcomes: environment-aware portfolio; purpose and accountability; component/deployment traceability; human/workload access visibility; auditability; operational evidence; actual costs and projections; discovery and reconciliation. A small interface must not remove these capabilities.

**BAS-002** The RFP's no-Jira-dependency rule supersedes earlier suggestions to make Jira a required connector. Azure DevOps is the required delivery source. Optional Git or documentation adapters may be configured. There shall be no required Jira licence, account, workflow, endpoint or background call.

**BAS-003** The application becomes the authoritative registry after the initial CSV import. SharePoint is not a continuous registry master. External source systems remain authoritative for their own technical observations, charges and source decisions.

**BAS-004** The RFP proposes Dataverse and Power Platform and assigns final service selection to Architecture. Dataverse is the baseline governance-store proposal. A custom portal supplies the agreed grid/import experience. PostgreSQL as the authoritative governance store is an explicit alternative requiring decision D-01, not a silently substituted baseline. No two stores may accept competing edits to the same governance information.

**BAS-005** MUST/shall indicates a delivery obligation. Proposed defaults are engineering assumptions, not claims that the product owner approved specific numbers. An unresolved decision names its default, decision owner and release gate in section 30. Architecture choices may change storage or deployment, but cannot remove required functional outcomes.

**BAS-006** This specification, its OpenAPI contract, dictionary, MCP definitions, fixtures and acceptance scenarios describe target behaviour. They do not assert that the existing VerifyWise fork implements it. Historical `target-*` documents and the earlier Core proposal are superseded where inconsistent, notably their exclusions of forecasting, budgets, effective access and reconciliation.

## 2 Users and authorization

An organization is an Entra tenant deployment containing one logical workspace by default. `workspaceId` remains an explicit security/data partition. Identity is the stable Entra tenant/object pair, never an email address or display name. Role membership and record scope are separately evaluated. The following permission bundles are configurable mappings to Entra groups, not mutually exclusive job titles.

| Role bundle | Allowed responsibilities | Explicit boundary |
| --- | --- | --- |
| AIGO | Registry methodology/schema; portfolio visibility; classification records; assessment/review coordination; findings and governance oversight | Cannot manufacture external observations or bypass release segregation |
| Business owner | Maintain purpose, intended use and business value; confirm ownership; accept business risk within assigned scope | Cannot change technical source facts or approve their own independent-review requirement |
| Product owner | Lifecycle coordination, delivery references, release submission and corrective-action coordination | Cannot mark source deployments successful or erase rejected decisions |
| Technical service owner | Technical mappings, operations references, access-review coordination and retirement evidence | Cannot grant Azure rights through AIGO Core |
| Technical contributor / Data Science | Scoped component metadata, evaluations, evidence references and assigned remediation | Cannot make governance approvals without a separate grant |
| Security / DPO / Legal reviewer | Assigned specialist assessments, findings and review decisions | Visibility limited to granted records/fields; no automatic global access |
| FinOps / Finance | Billing coverage, budgets, allocation rules, scenario assumptions and financial corrections | Cannot edit the business classification or source charges |
| Auditor | Authorized records, decisions, evidence, history and audit-package exports | Read-only; no registry, configuration, collection or approval writes |
| Platform administrator | Connection/secrets references, deployment settings, jobs, role configuration and operational monitoring | No business/financial approval solely because of platform-admin membership |
| Collection workload | Read configured sources; append approved observations and job diagnostics | Cannot change registry ownership, classification, approvals or lifecycle decisions |

**AUT-001** Production human authentication shall use the approved Entra tenant and current supported authentication libraries. No local password accounts or demonstration bypass may authenticate normal production users. External auditors require an explicitly approved guest/group grant.

**AUT-002** Authorize every UI-backed API, REST client, export, model tool and MCP call server-side using current permission bundles, record grants, field policy and workspace. Hiding a screen/column is not access control. Return 404 for a record outside authorized scope, without disclosing its existence.

**AUT-003** AIGO and Auditor portfolio-wide access is an explicit configured grant. Owners/contributors normally see assigned records and explicitly granted dependencies. A dependency relationship does not grant access to an otherwise restricted entity. Aggregate counts, search results, financial totals and model context must exclude inaccessible records/fields.

**AUT-004** Default separation of duties: a release or exception requester cannot be its sole independent approver. Platform administrators cannot approve merely by administering the application. Reviewer delegation is explicit, effective-dated and audited. An organization may require two named approvals through a versioned policy template.

**AUT-005** Re-evaluate authorization for each write and agent tool call. Proposed maximum permission-cache duration is five minutes; privileged decisions recheck current application grants synchronously. Revoked roles must not survive in conversation state, queued user actions or export URLs. A revoked user cannot obtain new results through an existing session.

**AUT-006** Connector credentials are workload credentials with explicitly scoped provider permissions. A connector's broad Azure access never becomes the user's application access. Authentication configuration, permission changes and access refusals are audited without logging tokens.

**AUT-007** User-role administration and external Azure access reporting are distinct modules. AIGO Core may observe Azure grants and generate review/remediation records, but shall not create, revoke or activate source permissions. Remediation deep-links to the approved authoritative process.

**AUT-008** All registered human owners retain original imported labels, resolved Entra object IDs and resolution status. Business responsibility and application write permissions are distinct: assigning an owner label does not silently grant an account access.

## 3 Information ownership and consistency

| Information | Authoritative owner | Editable behaviour |
| --- | --- | --- |
| Registry identity, intended use, ownership, recorded assessments, decisions and custom fields | Chosen governance store through the Core API | Authorized edits with revisions, validation and audit |
| Resource existence/configuration, pipeline results, source permissions, telemetry | Originating provider | Read-only observations with provenance |
| Native financial charges | Selected billing dataset/basis | Immutable ingested facts; correction represented by a new published version |
| Allocation rules, budgets and forecast assumptions | Authorized finance/governance actors | Versioned and effective-dated |
| Relationship/mapping decisions | Core registry administrators/authorized technical owners | Audited; conflicts remain visible |
| Derived totals, coverage, attention rules | Versioned calculation/query services | Recalculated, never directly editable |
| Chat answer | Agent interpretation | Cited output; not a registry fact or governance decision |

**DAT-001** UI, REST, reporting exports, MCP and chat shall call the same authorization-aware query/calculation services. The browser and model must not independently recompute authoritative totals or approval states.

**DAT-002** Every source-derived response carries `sourceSystem`, `connectionId`, `sourceRecordId`, source URI where allowed, `observedAt`, `sourceDataAsOf` if known, last successful collection, retrieval outcome, coverage and snapshot/version identifiers. Collection time does not establish the age of the source data.

**DAT-003** Unknown, missing, inaccessible, stale, unsupported and not-applicable are distinct. A failed or partial collection cannot establish zero resources, zero spend, no permissions or healthy operation. Retain the last successful complete snapshot and separately show the current retrieval error.

**DAT-004** Timestamps are ISO 8601 UTC with `Z`. User display defaults to Europe/Bratislava and supports daylight-saving transitions. Dates are `YYYY-MM-DD`; billing months are `YYYY-MM`. A source timestamp over five minutes in the future is invalid evidence unless an approved source-specific clock policy explains it.

**DAT-005** Mutable objects have an integer `revision`; human writes use strong ETags such as `"r12"` and matching `If-Match`. Missing preconditions return 428; stale revisions return 409 with the current revision, without silently overwriting another user's work. A refused write creates no successful-change event. Empty and zero values must remain distinguishable; numeric zero and boolean false must survive UI rendering, imports and exports.

**DAT-006** Every published report/query references a consistent registry publication and the exact source/financial/scenario versions used. A report may combine sources of different ages only when each age/coverage is visible. Do not imply a cross-provider atomic timestamp that was not obtained.

**DAT-007** Governance and observation storage adapters must implement the same logical contracts. Dataverse does not imply duplicate manual data entry; PostgreSQL does not imply a different product. Native provider IDs and immutable application IDs are preserved during migration between qualified adapters.

**DAT-008** Schema changes and bulk imports require atomic logical publication. A PostgreSQL adapter may use an ACID transaction. A Dataverse adapter may stage immutable record/field versions under a publication ID, validate the complete manifest, and atomically commit the publication marker with a compare-and-swap of the workspace registry revision. Queries expose only committed publications. Failed staging leaves the active registry unchanged. Every ordinary edit also advances that registry revision; an import cannot publish over intervening edits. Never implement an apparently atomic import as individually visible batches. Adapter qualification must prove crash recovery and concurrent-edit behaviour.

## 4 Canonical entities and field conventions

The machine-readable dictionary is `data-dictionary.json`. It defines storage-independent logical entities and mandatory fields. Provider-specific physical table/column names are an implementation mapping, not public API identities. All entities contain UUID `id`, workspace, creation/update metadata and revision where mutable.

| Entity | Cardinality and main meaning |
| --- | --- |
| RegistryRecord | One governed use case/system, AI tool or shared AI service, each with a permanent AI ID |
| FieldDefinition / FieldOption | Immutable field IDs; typed, versioned registry schema and choice vocabulary |
| RegistryPublication / ImportBatch / MappingProfile | Reviewed, reproducible schema/row publication and import provenance |
| OwnershipAssignment | Effective-dated business/product/technical/operations/Data Science responsibility |
| RegistryRelationship | Typed dependency or association between registry entities |
| Deployment | One environment/configuration/version of a registry entity; several per AI ID |
| TechnicalAsset / SourceMapping | Native component identity and reviewed connections to entities/deployments |
| ObservationSnapshot / CollectionRun | Immutable published evidence and durable retrieval diagnostics |
| AccessSnapshot / AccessEntitlement / AccessReview | Observed grants/derivation/coverage and human review result |
| Assessment / Risk / Control / EvidenceReference | Risk-based governance facts and source-referenced supporting evidence |
| Decision / DecisionCondition / ReviewCycle | Versioned review/approval/exception decisions and validity |
| Finding / IncidentReference / CorrectiveAction | Discrepancies, linked incidents, responsibilities and remediation |
| BillingDataset / CostPublication / CostFact / CostAllocation | Financial source coverage, immutable charges and reconciled attribution |
| AllocationRule / Budget / ForecastScenario / ForecastVersion / UnitMetric | Versioned financial management assumptions/calculations |
| AuditEvent / Notification / ExportJob | Accountable history, deduplicated notifications and controlled exports |

**IDN-001** Public `aiId` is immutable, uppercase, 1–48 characters matching `^[A-Z0-9][A-Z0-9._-]{0,47}$`. Normalize surrounding whitespace and ASCII case during import; preserve the original in provenance. Uniqueness is across all three record types in the workspace. Internal UUID and external native IDs are different fields.

**IDN-002** Registry types are `AI_SYSTEM`, `AI_TOOL`, `SHARED_AI_SERVICE`. The UI labels AI_SYSTEM as “Use case / AI system.” Do not create a second record merely because a use case is also called a system. Models, prompts, indexes and raw Azure resources are technical assets unless explicitly registered as independently governed services.

**IDN-003** New generated IDs use `AI-` plus a minimum three-digit monotonically increasing number, transactionally reserved above imported matching numeric IDs. Retired, deleted, failed-reserved and migrated IDs are never reused. Importing `AI-042` advances the numeric high-water mark; importing `AI-DEMO-001` does not supply a numeric suffix for this sequence.

**IDN-004** An AI ID spans DEV, TEST/UAT and PROD. Each Deployment has its own UUID, environment, version and native references. A change of environment or release does not allocate a new AI ID.

**IDN-005** Native asset uniqueness is provider/tenant/connection scope plus normalized native identifier and asset type. Normalization is provider-specific: preserve case-sensitive identifiers; do not lowercase all provider IDs indiscriminately. Retain original values for source navigation.

**IDN-006** Demo records use separate deployment/storage or an explicitly isolated demo workspace, not a hidden flag that allows them into live totals. Imported demo fixtures cannot count as live findings, charges, approvals or coverage. Shared demos contain fictional data only.

**IDN-007** Relationships support `USES` and `RELATED_TO`. USES permits System→Tool/Service, Tool→Service and Service→Service. Reject self-links, missing/inaccessible targets and dependency cycles. RELATED_TO is symmetric and does not imply access, approval or financial allocation.

**IDN-008** A technical asset may support several entities, but has at most one reviewed primary cost-owner mapping for a period. Shared use is represented by relationships and allocation rules. Automatic discovery shall not create duplicate cost facts or fan a charge out to every dependent entity.

## 5 Registry creation editing retirement and export

**REG-001** Required new-record fields: name (trimmed 1–200), record type, purpose/intended use (1–6000), business area and accountable business owner. Product and technical owners, operating team, data/use/risk descriptors and cost centre are required before release according to the selected policy. Imported incomplete records are allowed with explicit quality findings.

**REG-002** Core fields include lifecycle, business/product/technical/operations/Data Science ownership, vendor/service reference, intended and prohibited uses, users/affected people, human oversight, AI function/autonomy, data categories/sensitivity, recorded AI Act roles/classification, criticality, inherent/residual risk, assessment state, last/next review and source relationships. AI Act roles can include provider and deployer together. Record classifications and their methodology/evidence; do not automatically produce a legal conclusion.

**REG-003** Create saves registry version, AI ID reservation and audit event atomically. Return the assigned ID and revision and open detail view. Cancel preserves no record. Duplicate names are allowed with visible AI IDs. Identity/name/type may be searched independently.

**REG-004** Authorized users may edit permitted values inline in Portfolio or in the detail form. Both paths use identical typed validation, permissions, reasons and revision checks. A changed cell remains visibly unsaved until the server accepts it; a rejected edit preserves the user's input and explains the error.

**REG-005** Inline saves occur on explicit Enter/Save or blur after a valid changed value; Escape cancels. Do not save on every keystroke. Require a change reason for ownership, lifecycle, classification, risk/decision fields and bulk edits; ordinary descriptive edits may use an explicit default “Registry maintenance” reason. Display the final persisted state and revision.

**REG-006** Bulk edit supports up to 500 selected authorized records per request as a proposed default. Preview changes, collect a reason, validate all rows and apply all or none. A stale revision or unauthorized target refuses the batch. Exclude source observations, computed values and immutable identifiers.

**REG-007** Lifecycle phases are `DEFINE`, `ASSESS`, `DESIGN`, `BUILD_TEST`, `RELEASE_REVIEW`, `OPERATE`, `RETIRING`, `RETIRED`. Pause is a separate status retaining its underlying phase and reason. A UI may use shorter labels without changing these semantic states. Pilot is a deployment/use-stage attribute, not proof of production approval.

**REG-008** Retirement begins with a requested reason, responsible technical owner and checklist. Capture source evidence/attestation of endpoint deactivation, access removal, data/log disposition and final finance status. Until complete show RETIRING, not RETIRED. Core does not stop source endpoints itself. Reopening requires a reason and new review; IDs/history remain unchanged.

**REG-009** Hard deletion of a published governed entity is not a normal user operation. Correct mistakes through retirement, superseding values and retention-controlled procedures. Purge operations require an approved retention/legal-hold policy and leave an authorized disposition record and identity tombstone.

**REG-010** Registry JSON/CSV export contains stable field IDs plus current labels/type metadata and permitted values. Exporting a view respects current record/field permissions, filters, scope and as-of publication. Hide/show preferences do not delete values or establish confidentiality.

## 6 Configurable columns and saved views

**COL-001** Administrators with `schema.manage` can create custom fields of type TEXT, LONG_TEXT, INTEGER, DECIMAL, DATE, BOOLEAN, SINGLE_CHOICE, MULTI_CHOICE or URL. Definitions include immutable field ID, label (1–120), help text, record-type applicability, required phase, validation, classification, default visibility and explicit read/write permission policy.

**COL-002** Stable system fields cannot be deleted, retyped or repurposed. Labels/order/visibility may change where doing so does not hide identity or mandatory action context. AI ID/name remain visible in the default registry view. Duplicate display labels are refused case-insensitively within one record-type layout.

**COL-003** Choice options have immutable option IDs and mutable labels; imports store explicit source-label-to-option-ID mappings. Renaming a label preserves values/history/profiles. Fixed core enumerations use immutable canonical symbols such as AI_SYSTEM; profiles map display labels through explicit system-value mappings. Custom choice options use UUID identities. Archived options remain readable historically but cannot be assigned in new edits without restoration.

**COL-004** New required fields create completeness findings on existing applicable records. Do not invent defaults to make old records appear complete. Defaults apply to explicitly selected new-record/import behaviour, not retroactive silent fills.

**COL-005** Field definitions are workspace-wide and versioned. Users may save personal view order, width, visibility, filters and sort; administrators may publish shared saved views. Presentation changes never mutate the schema or other users' preferences.

**COL-006** Type changes require a conversion preview showing every affected value, failures and precision loss. Compatible changes publish a schema/value migration atomically; incompatible values block commit until resolved. Never reinterpret a date/number from its label or overwrite text to force conversion.

**COL-007** Removing a custom field archives it. Preserve definitions, historical values, references and import-profile links. Restore makes retained values available again. Profiles referencing archived fields require review before reuse. A draft profile saved before field creation retains reviewed new-field templates; only a successfully published field receives a reusable committed field-ID mapping in a new profile version. Permanent physical deletion follows retention procedures only.

**COL-008** Custom fields participate in permitted search/filtering, detail layouts, registry export, REST and MCP projections. Unknown/new fields remain typed. Do not restrict all custom values to unvalidated strings or expose restricted custom fields to the model.

**COL-009** Column controls support rename, reorder, show/hide and archive with immediate explanatory preview. Keyboard users can perform all operations without drag-and-drop. Use an explicit confirmation for archive or type conversion.

**COL-010** The schema service exposes supported operations/version and required-field policies. Every write validates against the active schema version; a form open across a breaking schema change receives a conflict and a guided reload preserving entered values.

## 7 CSV initialization and mapping wizard

**IMP-001** The wizard has Upload → Map/resolve → Preview → Commit/result stages. Support UTF-8 with optional BOM, comma/semicolon/tab delimiters, quoted delimiters/multiline values and CRLF/LF. Display detected settings and permit explicit override. Reject malformed quoting, missing/duplicate headers and inconsistent row lengths. Proposed limits: 10 MiB uncompressed and 20,000 data rows; process large previews asynchronously.

**IMP-002** Display every source header, representative values, target field ID/label/type and mapping status. Each header targets an existing permitted field, a proposed new custom field or Ignore. Suggested aliases are reviewable suggestions. Reject duplicate target assignments unless a separately specified transformation explicitly merges them; no general scripting/formulas are available.

**IMP-003** Map AI ID for matching. Modes are CREATE_ONLY and CREATE_AND_UPDATE. Missing IDs generate new IDs only when an explicit option is enabled; preview labels them “New ID on commit” and an idempotent commit assigns them once. A changed source ID is a new record candidate, never a rename. Case-normalized duplicate source IDs block the entire batch.

**IMP-004** Require an explicit default record type if the file does not map one. Preserve mapped types; changing an existing record type requires a separate reviewed conversion, not an incidental import. Retain absent records; CSV absence never retires or deletes an entity.

**IMP-005** Store original owner labels and try an approved deterministic identity lookup. Ambiguous/inactive/not-found owners remain unresolved and flagged. Do not match people solely by similar display name or invent an email/object ID. A reviewer can select the correct authorized Entra identity before committing or retain an unresolved legacy value.

**IMP-006** Unmapped/absent fields preserve existing values. Default blank-cell policy is KEEP_EXISTING on updates and EMPTY on new rows. CLEAR_EXISTING is an explicit per-field/profile choice, shown in the preview; it cannot clear a mandatory field or AI ID. Date formats, decimal separators and choice label conversions are explicit; no locale guessing for ambiguous values.

**IMP-007** Creating a field during mapping stages a definition and typed conversion. The field and associated values become visible only on successful import publication. Preview/abandon creates no live schema fields or registry rows. Proposal staging does not authorize schema changes for a user lacking `schema.manage`.

**IMP-008** Preview shows new/updated/unchanged rows, retained absent rows, proposed schema additions, unresolved identities, ignored columns, blocking errors/warnings and before/after values by field. Permit filtering errors and downloading an authorized row/column error report. Errors identify source row/header and target field; warnings require acknowledgment where configured.

**IMP-009** A preview is bound to file hash, mapping/profile revision, schema revision, workspace registry revision and normalized proposed operations, and expires after 24 hours by proposed default. Commit rechecks all bindings and permissions. Intervening registry/schema/profile changes require a new preview; hidden partial application is prohibited.

**IMP-010** Commit is asynchronous when needed and idempotent by batch ID/commit key. Publish validated schema additions, record versions, identity reservations, audit provenance and the commit result atomically/logically atomically under DAT-008. Return final IDs/counts. Repeating the committed operation returns its original result. A crash resumes/finalizes or aborts the same batch; it cannot create duplicate records.

**IMP-011** Save named, versioned mapping profiles with source headers, immutable field/option IDs, type/date/number/blank policies, default record type and identity strategy. Changed/missing headers or incompatible/archived fields trigger review; extra headers default to Ignore visibly. Reusing a profile initiates another explicit import, not background SharePoint synchronization.

**IMP-012** Uploaded files and error reports are private to authorized import actors and designated administrators; model context excludes raw CSV by default. Stage retention defaults to seven days after completion/expiry, configurable with legal holds. Reject ZIP/macro/executable uploads masquerading as CSV. CSV exports neutralize spreadsheet formulas in text fields without corrupting typed numeric credits or canonical JSON values.

## 8 Relationships components deployments and environments

**DEP-001** Detail shows each deployment separately with environment DEV/TEST/PROD (UAT maps to TEST with original label retained), deployment mode AZURE/SAAS/EXTERNAL_API/ON_PREM, observed state, version/configuration reference, region, subscription/resource group, endpoints, deployment time, source release and responsible technical/operating owners.

**DEP-002** Several deployments and regions may exist in the same environment. A system without Azure assets may use a declared SaaS/external deployment with supporting attestation. “No deployment expected” is an explicit reasoned state, distinct from unknown or an incomplete discovery scope.

**DEP-003** Governance phase and actual deployment state remain separate. Discovery of an operating PROD endpoint for an unapproved entity creates an actionable finding. Do not change the entity's approval merely to agree with the source.

**DEP-004** Associate model/version/provider, agent, API, prompt-template reference, RAG index, dataset/source and resource assets as typed components. Keep restricted contents and code in source tools. Technical version changes preserve prior snapshots and trigger configured reassessment checks.

**DEP-005** Environment comparison shows known differences in model/version, configuration hash, resource type/region, release and policy-relevant attributes, with source timestamps. Mark attributes unsupported/missing; do not label two unknown configurations equal. Do not display secrets or sensitive connection strings in diffs.

**DEP-006** Reviewed mappings bind a native object to a registry entity/deployment and relationship role. Validate target existence, scope access, connection capability and effective dates. Source-claimed AI IDs are discovery evidence, not authority to overwrite a reviewed conflicting mapping. Unresolved conflicts create findings and suspend ambiguous attribution.

**DEP-007** A source-object mapping change does not edit the external object. Deactivate mappings with a reason and revision; retain old evidence under its historical association. Collectors recheck mapping/configuration revisions before publishing and cannot reactivate a mapping changed during a run.

**DEP-008** Dependency views show Uses/Used by, type, environment scope where applicable and direct/transitive path. Do not count component nodes as extra business systems. Do not inherit approvals, permissions, risk acceptance or charge allocations through an edge without an explicit applicable rule.

## 9 Ownership and periodic confirmation

**OWN-001** Use effective-dated ownership assignments for BUSINESS, PRODUCT, TECHNICAL, OPERATIONS and DATA_SCIENCE roles, including principal ID/type, display snapshot, source, resolution/active status, assignment dates and change reason. At most one primary accountable owner per required category/record/date; additional contributors are explicit.

**OWN-002** Validate internal owners against the configured Entra directory and record validation time. Source access failures produce Unknown validation, not Inactive. Inactive/deleted/ambiguous identities create findings; do not remove historical accountability.

**OWN-003** Before release, business/product/technical owners must be resolved and active, with an operating team and cost centre where policy requires them. External supplier responsibility may be recorded, but must not replace the organization's internal accountable owner required by its policy.

**OWN-004** Ownership reviews default to every 90 days; access reviews default to every 90 days with shorter risk-based intervals configurable. Material changes or a detected inactive owner may create an immediate review. Record due date, scope/version, reviewer, result and evidence.

**OWN-005** An attestation is an accountable confirmation of a defined snapshot, not a free-floating checkbox. Preserve confirmed assignments, discrepancies, requested changes and resulting audit events. A directory/source change after the snapshot marks the review's changed scope visibly.

**OWN-006** Reassigning ownership requires authorization, reason and revision; update future notifications and open review routing atomically. Notify prior/new owners through the approved in-application/outbox mechanism without sharing restricted record contents with an unauthorized recipient.

## 10 Access visibility and review

**ACC-001** Collect observed entitlements for users, groups, service principals and managed identities from the approved Entra, RBAC/PIM and resource-specific interfaces. Preserve immutable principal, role definition, assignment, resource/scope and source identifiers. Treat licence/API/permission limits as explicit coverage outcomes.

**ACC-002** Display entitlement derivation: direct/inherited role assignment, parent scope, group membership path, relevant condition/deny assignment, and privileged status (active/eligible/expired/unknown). Distinguish an eligible PIM role from active authorization. Show source timestamp and validation coverage beside results.

**ACC-003** Expand nested groups only through the approved directory permissions and bounded traversal with cycle detection. A truncated, inaccessible, dynamic or otherwise unresolved membership path is partial evidence, not proof of exclusion. The system must not claim exhaustive effective access from a list of direct grants alone.

**ACC-004** Report coverage separately for control-plane RBAC, directory/group expansion, PIM, resource data-plane and application/API authorization. Overall coverage is the least complete required dimension; a missing data-plane adapter cannot be masked by complete control-plane results.

**ACC-005** The UI distinguishes OBSERVED_GRANTS, VERIFIED_FOR_SUPPORTED_SCOPE, PARTIAL, UNAVAILABLE and NOT_APPLICABLE coverage. “Verified” means all configured required dimensions for that stated scope/time were successfully evaluated, not a guarantee about unobserved systems or future access.

**ACC-006** Filter by entity, deployment/environment, principal category, role, scope, privileged status, access category, source and review state. Show a readable “why this principal has this observed grant” chain and an authorized source link.

**ACC-007** Highlight privileged/stale/unreviewed/orphan workload identities, unresolved owners and source changes since last review. Raising a finding does not revoke a source permission or activate a PIM role.

**ACC-008** Access reviews pin their entitlement snapshot and required coverage. Reviewers may CONFIRM, REQUEST_REMOVAL, REQUEST_CHANGE or MARK_UNKNOWN per item, with reason/evidence and due date. Aggregate completion requires every required item to have a permitted disposition; Unknown cannot be displayed as a clean confirmation.

**ACC-009** Source remediation is tracked by an external authoritative reference and a corrective action. Resolve a requested removal only after a subsequent successful observation or approved exceptional attestation confirms the disposition; a source collection failure cannot close it.

**ACC-010** Provide authorized deep links to source access information where detailed collection is unavailable. Mark LINK_ONLY and its limits. This satisfies a fallback view, not the final obligation to implement the agreed access-coverage matrix in D-04.

**ACC-011** Application roles must not use the collected rights of a workload account to let a user inspect restricted entitlements. Source configuration, sensitive principal details, exports and model responses use the same application record/field policy.

**ACC-012** A source's omission of an entitlement is only evidence of removal after a complete successful collection of the same comparable scope. Preserve historical grants and diffs; do not overwrite the review snapshot.

## 11 Discovery reconciliation and attention rules

**DSC-001** Configure approved tenants, subscriptions/resource groups, resource-type/tag rules and external SaaS/manual-attestation coverage. Azure Resource Graph is the baseline Azure inventory source. A generic VM/container may host AI without an identifiable AI resource type: classification by discovery is a candidate signal, not proof that all AI has been found.

**DSC-002** Discovery reads configured scopes on a durable schedule, records permissions/exclusions, follows pagination and publishes a complete comparable snapshot. Record scopes attempted/succeeded/failed and source indexing time/latency where available. Azure inventory is eventually consistent; a newly absent resource is not immediately proof of deletion.

**DSC-003** Matching order is: reviewed native mapping; exact valid AI-ID tag/claim; explicit approved deployment association; otherwise candidate. Group/resource-name similarity may propose a candidate with reason/confidence, but cannot silently create an approved registry record or merge two identities. Exact claims conflicting with reviewed mappings enter reconciliation.

**DSC-004** Findings include UNREGISTERED_ASSET, MISSING_AI_ID, UNKNOWN_AI_ID, CONFLICTING_MAPPING, OWNER_MISSING, OWNER_INACTIVE, OWNER_MISMATCH, ORPHANED_MAPPING, UNAPPROVED_PRODUCTION, CONFIGURATION_DRIFT, ACCESS_REVIEW_OVERDUE, EVIDENCE_STALE, SOURCE_UNAVAILABLE, UNALLOCATED_COST, ALLOCATION_CONFLICT, BUDGET_THRESHOLD and REVIEW_DUE/OVERDUE. Administrators may configure additional declarative rules; no arbitrary executable code runs from a rule definition.

**DSC-005** Each finding has immutable ID, type, severity, entity/asset/scope where known, rule/version, first/last seen, evidence IDs, responsible owner/team, due date, status, resolution reason and recurrence link. Deduplicate active findings by rule and affected identity/scope. Repeated collections update occurrence metadata, not create an alert per run.

**DSC-006** Finding states are OPEN, ACKNOWLEDGED, IN_PROGRESS, RESOLVED, ACCEPTED_EXCEPTION and FALSE_POSITIVE. An accepted exception references an authorized decision with reason, conditions, expiry and review owner. FALSE_POSITIVE requires evidence/rule feedback. Reappearance after resolution creates a linked recurrence; expired exceptions reopen unresolved conditions.

**DSC-007** Automatic resolution requires fresh, complete, comparable evidence that the condition is no longer true. A failed collection, permission reduction, changed discovery filter or disappearance from a partial page cannot auto-resolve a finding. A deliberate scope removal is audited and shows coverage change.

**DSC-008** Reconciliation supports link to an existing record, propose registration, correct an in-application mapping, assign ownership/review, or attach an external remediation reference. Tag changes, resource deletion and provider-side permission changes occur through the authorized external process; Core does not perform them.

**DSC-009** Portfolio attention is derived from active findings and declared completeness rules, not a fabricated overall compliance score. Each indicator opens its exact authorized contributing records. Counts distinguish use cases, tools, services, deployments, assets and findings. Unknown-source coverage is visible beside counts.

**DSC-010** An “orphan” label states the observed condition, such as “resource has no reviewed registry association,” and does not assert that the resource is unused or safe to delete. Human review is required for disposition.

## 12 Operations releases and log navigation

**OPS-001** Operations view is scoped by AI ID, deployment/environment and time range. Show observed health/availability, error/latency/request/token or unit metrics where supported, source alerts/incidents, policy events, evaluation references and deployment history. Each metric names its unit, aggregation, time window and source/coverage.

**OPS-002** Configured Azure Monitor/Application Insights/Log Analytics adapters may retrieve approved aggregates and prepare parameterized KQL/deep links. Prefer links and bounded metadata over copying full logs. Query templates are administrator-controlled, versioned and tested; escape parameters and forbid arbitrary end-user query execution through the connector identity.

**OPS-003** A log link includes the permitted source/workspace, AI ID, deployment/environment and time interval, using stable resource/query references. Access to a Core entry does not grant access to the original log workspace. A denied link remains a visible source-access limitation, not a reason to bypass source authorization.

**OPS-004** Distinguish resource provisioned, pipeline succeeded, endpoint responding, application healthy and governance approved. Display only supported conclusions. Missing health evidence produces UNKNOWN; old successful telemetry cannot be labelled currently healthy after its threshold expires.

**OPS-005** Release evidence records native pipeline/release/run/commit/artifact IDs, branch/ref, result, deployment target, source approval references, source actor/time if known and durable evidence URI/version/hash. Do not upload a duplicate artifact solely to claim traceability. Missing source actors are marked unknown, never replaced by the collector's identity.

**OPS-006** A proposed release associates a specific deployment/configuration/version and its evidence with a governance release decision. A later version must be rechecked; a prior approval cannot silently cover changed scope. Release policy determines which changes require reassessment.

**OPS-007** Provide a read-only readiness result PASS/FAIL/UNKNOWN/WAIVED for configured checks. PASS requires all mandatory checks to pass or have valid permitted waivers. Unknown is blocking for mandatory checks. Source pipelines may consume this result through an approved integration; Core does not deploy code. Record the policy/version and exact evidence set evaluated.

**OPS-008** Runtime metadata baseline includes time, correlation ID, AI ID, environment/deployment, calling principal/application, model/provider/version where available, operation/result/error category, latency, token/unit counts, policy/safety decisions and source trace reference. Raw prompts, responses and retrieved context are excluded unless separately approved under a documented logging profile, retention and access policy.

**OPS-009** Material model/data/configuration change, a serious incident, expired evidence, a newly unacceptable risk or a source authorization change can trigger reassessment according to policy. A trigger creates a review/finding and routes responsibility; it does not produce an automated legal classification or approval.

## 13 Evidence references and provenance

**EVD-001** EvidenceReference stores category, source system/native ID, canonical authorized URI, version/hash if available, observed/verified time, source data period, classification, owner, validity/expiry, availability and linked entities/deployments/decisions. A pasted URL is UNVERIFIED until checked or explicitly attested.

**EVD-002** Supported categories include assessment, privacy/security review, architecture, evaluation/test, release/pipeline, access review, operating procedure, incident, exception, financial source and retirement. Categories are configurable without changing identity or permissions.

**EVD-003** Reference validation checks configured provider/URI safety, availability and version where authorized. Outcomes are AVAILABLE, MISSING, INACCESSIBLE, EXPIRED, UNVERIFIED or UNSUPPORTED, independent of freshness. A 403 is not missing; a changed hash is not an unchanged document.

**EVD-004** Source bodies/content are collected only through approved field/excerpt allowlists. Do not use a broad service credential to copy restricted content into a less restricted registry. Default model access is permitted metadata and approved excerpts; credentials, raw sensitive payloads and unapproved document bodies are excluded.

**EVD-005** Optional manual attachments require an approved purpose, classification, owner, malware scanning, size/type limits, retention and record-level authorization. AIGO Core does not require copying a source artifact where a durable reference suffices.

**EVD-006** Decisions pin the evidence versions they considered. A later source edit or reference disappearance does not rewrite the decision history. Display current availability alongside the historical reviewed reference.

**EVD-007** Expiring evidence creates a review/attention event according to policy. Preserve the previous value on verification failures and identify the last successful check. Retention and legal holds govern eventual disposition, not an arbitrary connector cleanup.

**EVD-008** Store canonical links without transient SAS tokens, access tokens or embedded credentials. Generate short-lived authorized navigation/download URLs only when requested. Exported/model-visible references must not disclose those tokens.

## 14 Governance assessments risks controls and decisions

**GOV-001** Support the RFP lifecycle Define → Assess → Design → Build/Test → Release review → Operate → Retire. Phase transitions require a reason, authorization, revision and an evaluated transition policy. Opening a phase is not a declaration that all work in it is complete.

**GOV-002** Assessments are versioned records with methodology/version, type, scope, responsible assessor, status, findings, evidence and review dates. Types include AI classification/intended-use review, privacy, security, technical evaluation and other approved risk-based templates. A completed assessment must identify who completed it and what evidence was considered.

**GOV-003** Risk records contain scenario/impact, affected entity/deployment, inherent severity/likelihood/methodology, controls, residual evaluation, accountable acceptance owner, status and next review. Changing a methodology does not silently rewrite historical ratings. Unknown ratings remain unknown.

**GOV-004** Controls have an immutable identity, owner, applicability, implementation status, test/result, evidence and validity. A control marked implemented without current supporting evidence remains evidence-incomplete. Applicable framework/control libraries may be reused selectively; the product does not require all VerifyWise frameworks to be enabled.

**GOV-005** Readiness policies specify required fields/owners, assessment/evidence types, acceptable risk dispositions, operational/access/finance checks and approver bundles per risk/record type/deployment. Maintain versioned declarative templates rather than a general-purpose workflow programming platform.

**GOV-006** A review request pins registry/deployment/policy revisions and evidence IDs. States: DRAFT, SUBMITTED, IN_REVIEW, APPROVED, APPROVED_WITH_CONDITIONS, REJECTED, WITHDRAWN, SUPERSEDED, EXPIRED. Approved/rejected decisions are immutable; a correction/new review supersedes them with an explicit link.

**GOV-007** Conditions have owner, due date, evidence and whether they block release. Conditional approval is valid only for its scope and until expiry. A failed mandatory control or an unresolved blocking condition cannot be hidden behind a generic Approved badge. A policy may declare specific findings non-waivable.

**GOV-008** Business/risk approvals are human decisions by authorized responsible roles. Rule execution and AI assistance may check completeness, suggest a review or explain evidence, but shall not produce legal clearance or silently approve a system.

**GOV-009** A release decision requires current policy checks, independent approval where mandated, valid evidence and resolved mandatory ownership. Store the decision's source, actor, date, validity, risk acceptance and scope. A successful external pipeline is supporting evidence, not the business decision itself.

**GOV-010** Record changes after review submission either invalidate the affected request or require an explicit reviewed scope update. Never approve a different revision under a stale request. Rejected requests can be resubmitted as a new version; preserve the rejection and rationale.

**GOV-011** Periodic reviews and owner/access attestations are scheduled by policy/risk and material-change triggers. Preserve due/overdue status, reviewers, findings and conclusion. Retirement does not erase pending obligations; disposition explicitly closes, transfers or retains them.

**GOV-012** Required role bundles are broader than the earlier two-role prototype. Platform administration, business ownership, technical contribution, specialist review, finance and audit must have distinct tested permissions and separation of duties.

## 15 Incidents exceptions and corrective actions

**ISS-001** An incident may be an authorized reference to the organization's incident system or a minimal local governance record when no authoritative external record exists. Store source/native ID, severity, affected systems/deployments, owner, state, occurred/detected time, evidence and linked actions. Avoid duplicate competing incident workflows.

**ISS-002** Maintain corrective actions with owner, due date, priority, state, external work reference and completion evidence. Required fields and overdue rules are consistent with findings. Completing a task does not itself prove the underlying risk or access issue resolved.

**ISS-003** Exceptions require affected scope, violated requirement, rationale, compensating controls, risk acceptance owner, authorized approver, start/expiry and evidence. Proposed default: an exception cannot last beyond its next mandatory review without renewal. Policy determines maximum duration; the product owner must approve actual limits.

**ISS-004** Exception states are REQUESTED, UNDER_REVIEW, GRANTED, REJECTED, EXPIRED, REVOKED and CLOSED. No self-independent approval; source observations remain unchanged by an exception. Display both the underlying condition and the exception's current validity.

**ISS-005** An expired/revoked exception reactivates the associated unresolved finding/check and sends deduplicated notifications. Renewal produces a new decision version, not an edit to the old approval.

**ISS-006** Serious incidents and recurring findings may trigger reassessment and release/readiness checks. Correlate related source events, but do not infer causation solely from coincident timestamps.

**ISS-007** AIGO may assign an unknown-asset finding to a technical team before a registry entity exists. That workflow must not expose unregistered source assets to users without the required discovery-scope grant.

**ISS-008** The work queue is available as a Portfolio saved view and a detail panel, covering open findings, exceptions, overdue actions, pending reviews and reassessments. Every item opens the underlying authorized evidence and responsible action.

## 16 Financial data ingestion and actual costs

**FIN-001** Financial reporting includes MTD/open and closed-month actuals, environment, service, subscription/resource group/resource, AI ID/type, business owner and cost centre, direct/shared/unallocated attribution, source basis, currency and as-of date. Capture fixed/consumption distinctions only where source data supports them.

**FIN-002** Define billing datasets with provider, authorized billing scope, Actual/Amortized basis, source coverage partitions, currency expectations, delivery schedule and primary/reporting designation. Overlapping scope/dataset coverage cannot be added together. Actual and Amortized are selectable alternative bases, never summed as two charges.

**FIN-003** Baseline collection uses complete scheduled Azure Cost Management export deliveries or a qualified complete-query adapter. Validate export manifests/partitions, schema, period/basis/currency, checksums and delivery completeness before publication. A missing partition or failed page leaves the previous complete publication active.

**FIN-004** Ingest source decimals losslessly as strings/decimal types; do not pass money through IEEE floating-point arithmetic. Retain original precision/value. Canonical reporting/allocation amounts have six decimal places, with half-even normalization once at ingestion and an explicit raw-versus-normalized rounding delta. Quantities/prices/unit metrics support up to twelve fractional places. Reject unsupported overflow/precision rather than silently coercing it.

**FIN-005** Proposed maximum integer digits are 30 for financial amounts/quantities. Currency is a validated three-letter source currency; each report groups by currency. No foreign exchange conversion is in the baseline. Missing currency is a blocking financial validation error, not a default to EUR.

**FIN-006** Publication identity includes workspace, dataset/coverage partition, billing period, basis and immutable delivery/version. Prefer native source line IDs; otherwise derive snapshot-local identities from source object/version/partition/row position so legitimate identical rows survive. A newer complete publication replaces the active comparable scope/period; it is not appended to totals. Repeating the same delivery is idempotent.

**FIN-007** Preserve source charge fields, resource references, raw AI-ID claims, usage/service dates, native currency/basis and source provenance. Negative adjustments/credits are valid. A charge cannot disappear because it lacks a registry mapping or appears to be a duplicate of an equal-valued legitimate row.

**FIN-008** Attribution evaluates effective approved allocation rules, reviewed primary asset ownership and exact valid source claims. A conflict between explicit claims and reviewed ownership creates an attribution finding; do not pick a convenient result silently. Unknown/ambiguous mappings go to UNALLOCATED with reason and proposed candidates where available.

**FIN-009** Proposed allocation-rule precedence is explicit resource rule, then approved broader-scope rule, then unambiguous reviewed/tag-based direct attribution. More than one applicable rule at the same precedence is an error. Rules are effective-dated and cannot overlap ambiguously. A rule cannot allocate to inaccessible/nonexistent identities. Dependency edges do not allocate money.

**FIN-010** Shares are decimal percentages with at most six fractional places and must total at most 100%. Preserve an unallocated remainder when less than 100%. Reject negative percentages, duplicate targets and totals above 100%. Allocate normalized amounts in integer micro-units using largest remainders, ties ordered by AI ID; apply signs consistently to credits. Allocated plus unallocated totals equal the normalized source amount per currency/line.

**FIN-011** Shared-service spend may be shown as incurred and allocated views, but portfolio totals count each source charge once. A UI cannot add a service's original incurred charge to the same charge's allocated use-case shares. Label view/basis clearly and expose allocation-rule versions.

**FIN-012** Environment/cost-centre/ownership attribution is effective at usage time. When source data is only monthly and responsibilities changed mid-period, apply an explicitly approved time allocation rule or mark the relevant attribution unresolved. Do not silently assign all historical charges to today's owner.

**FIN-013** Open periods are provisional. Closing requires complete selected datasets/partitions, reconciliation and a finance-authorized confirmation. A correction to a closed period identifies a staged replacement publication for the identical dataset/period/basis, validates completeness and reconciliation, and creates a new version with reason, acknowledged impact and retained prior publication. A scheduled collector detecting changed historical charges creates a pending-correction finding, not an overwrite of a closed report.

**FIN-014** The default financial view uses the latest complete closed month common to all selected authorized primary coverage partitions. If none exists, say so; do not show zeros. Offer explicit month selection, including current open month with a provisional banner. Show missing scopes/coverage where authorized.

**FIN-015** Finance/AIGO users with the configured portfolio-finance grant can inspect unallocated buckets and coverage diagnostics. Scoped owners see only permitted entity allocations; they cannot infer hidden entities, raw charge details or privileged billing scope names from totals or exports.

**FIN-016** A cost-publication manifest records source checksums, selected registry/mapping/rule versions, normalization deltas, reconciliation totals, line counts, coverage, as-of date, approver/correction references and calculation version. Republish affected allocations explicitly after rule changes; preserve past financial versions.

## 17 Budgets forecasts unit economics and value

**FCT-001** Maintain versioned budgets by AI ID or approved portfolio scope, environment where applicable, billing period, basis, currency, owner and approval/reference. Distinguish no budget from zero budget. Prevent ambiguous overlapping primary budgets for the same comparison scope.

**FCT-002** Display platform-provided consumption forecasts separately from driver-based scenarios. Store source/model version, retrieval time, forecast horizon, coverage, period-to-date inclusion and availability. A provider may not supply a forecast for the requested scope; show UNAVAILABLE instead of substituting a made-up provider forecast.

**FCT-003** Driver scenarios BASELINE, EXPECTED and HIGH are required target capabilities. Each version records assumptions, units, pricing source/date/currency/region, workload drivers, fixed/shared components, author, reason, effective period and comparison budget. HIGH is a named scenario, not a statistical confidence interval.

**FCT-004** Workload volume is either explicit units per period or active users × units per user per period. Define the unit (request, conversation, document, processed case or another approved driver). Avoid multiplying the same traffic factor twice. Enter input/output tokens per unit and price per million tokens only for components where token pricing applies.

**FCT-005** Scenario cost equals selected workload-dependent components plus applicable fixed compute/storage/search/monitoring/network/security components and explicit shared allocation. Token component cost is volume × input tokens per unit × input price per million / 1,000,000 plus the equivalent output term. Each component is included once; distinguish fixed totals from per-unit quantities. TOKENS components use the scenario workload volume and their own token inputs/prices. PER_UNIT components multiply scenario volume by quantity-per-workload-unit and unit price; FIXED and SHARED components multiply period quantity by unit price without traffic multiplication. Do not also add a top-level duplicate token formula. Aggregate in exact decimals and round published totals consistently to six places.

**FCT-006** Treat Actual/Amortized bases, subscription discounts/commitments and currency consistently. Published model-list prices are labelled estimates unless contract-specific prices are supplied. Unsupported prices/components are missing assumptions, not zero. Do not imply that a token-only estimate covers the complete system cost.

**FCT-007** For an open-month forecast, show full-month estimate, MTD actuals and remaining forecast consistently. If a provider forecast includes MTD, do not add MTD again. Driver-based full-month scenarios and provider forecasts are alternative views, not additive charges.

**FCT-008** Variance is comparison forecast minus comparable budget for an open period, or actual minus comparable budget for a closed period; positive means over budget. Missing/incompatible period/basis/currency/coverage produces no numeric variance and a clear explanation. Forecast assumption changes require a new version; past approved scenarios remain reproducible.

**FCT-009** Unit economics divides the permitted, correctly attributed cost for a defined period by a measured or explicitly estimated matching workload count. Store driver source, deduplication and success/failure inclusion rules. Zero/unknown/incomplete denominators return null with reason; never divide by one as a fallback. Keep measured and estimated unit costs visibly separate.

**FCT-010** Capture business-value baseline/target/observed result, unit, period, owner and evidence where supplied. Do not invent ROI, time savings or benefit claims from usage. Cost and value view may show missing value evidence independently from valid actual costs.

**FCT-011** Budget alerts support actual and/or forecast thresholds with rule/version, affected scope, period, currency, recipient roles and cooldown/deduplication. Proposed defaults are 80% warning and 100% exceeded, configurable. Crossing/resolving a threshold creates one continuing condition, not an email on every collection run.

**FCT-012** Finance can compare scenario versions and explain which assumptions changed. An ordinary viewer/agent cannot alter assumptions through a question. A model may explain a saved scenario but cannot publish a new budget, price or forecast version.

## 18 Portfolio and detail presentation

**UIX-001** Primary workspaces are Portfolio, System detail, Connections and data, and Ask AIGO. System detail is reached from a registry record. Findings/reviews appear as Portfolio saved views and detail panels; do not create separate competing copies of the registry.

**UIX-002** Portfolio default columns are AI ID/name/type; business area/business owner; lifecycle; environment coverage; recorded risk/approval; next review; evidence/coverage state; selected-period actual/forecast; attention reasons. Users may condense/hide permitted columns. Always show record-type counts so use cases, tools and services are not counted as interchangeable systems.

**UIX-003** Default scope is non-retired authorized records. Saved views include All records, Use cases, Tools, Shared services, Needs attention, Missing ownership, Review due and Unallocated financial evidence where permitted. Filters combine with AND, multi-values within a field with OR. Include retired is explicit.

**UIX-004** Search is case-insensitive over authorized AI ID, name, purpose, owner labels, area and configured searchable custom fields. Sorting supports displayed fields with stable AI-ID tie-breaker. Defaults: updatedAt descending, page 25/max 100. Shareable URL state excludes secrets and grants no extra access.

**UIX-005** Selecting a KPI, count or chart applies its explainable contributing-record filter. Financial totals name period, basis, currency, incurred/allocated view and coverage. Show counts/timestamps for unknown/stale data rather than an unexplained overall green score.

**UIX-006** Detail tabs are Overview, Ownership, Deployments/dependencies, Access, Operations, Risks/decisions/evidence, Costs/forecast and History/export. All tabs use the same selected entity, environment and time context where applicable, and show scope when a tab differs.

**UIX-007** Field provenance is visible: Maintained here, Retrieved or Calculated. Source fields are read-only with source/as-of links. Attention and partial-coverage states remain visible even if their data columns are hidden.

**UIX-008** Provide empty/loading/error/stale/not-authorized states for every tab. Never replace an error with a successful-looking empty table. Refresh keeps last known data visible with retrieval status. Cancelled navigation cannot let an old response overwrite a newly selected record.

**UIX-009** Desktop layouts support dense table work; mobile layouts preserve navigation and readable record forms, with horizontal scrolling contained to genuinely wide tables. All controls are keyboard operable; errors associate with fields and use accessible live regions. Colour alone never conveys source status, risk or permission state.

**UIX-010** Provide UTC-stored timestamps displayed in the user's selected zone, with explicit source as-of and billing dates. Dates entering a review schedule are calendar dates in the workspace policy zone; convert schedule execution through the configured zone, including daylight saving.

**UIX-011** The live interface does not expose implementation concepts such as raw connector JSON as the normal workflow. Diagnostic JSON is an authorized advanced inspector. Schema/import/forecast controls use labelled forms, typed choices, previews and explanatory validation.

**UIX-012** Power BI reporting is a read-only integration/deliverable for the RFP's portfolio, environment, access, operational and financial views. Supply an approved semantic dataset/report template with the same definitions and scope policy. It cannot become a second editable registry or bypass row/field restrictions through an unfiltered service identity.

## 19 Connections collection scheduling and failure handling

**CON-001** A connection has provider, immutable connection identity, tenant/cloud, approved endpoint/scope, enabled flag, credential reference, collection configuration, coverage capabilities, schedule/time zone, freshness thresholds, owner and revision. Do not expose secret values in configuration reads, audit, logs, exports or model context.

**CON-002** Required adapters are Azure Resource Graph, Entra/Graph identity, Azure RBAC/PIM, Foundry/Azure ML, Azure DevOps, Azure Monitor/log navigation and Azure Cost Management. APIM evidence is required where the approved architecture uses it; AIGO Core itself need not proxy runtime traffic. Additional providers use the same contract and remain disabled until qualified.

**CON-003** Adapter qualification records supported resource/record types, API versions, authentication/permissions, scopes, fields, pagination, throttling, freshness, source-deletion semantics, data-plane coverage, licence/regional limitations and live test results. Unsupported capability is shown, not represented as an empty successful result.

**CON-004** Production prefers managed identities and least-privilege read permissions; explicit service principals/secret references are exceptions managed centrally. Human source credentials never pass through the browser/model. Credential rotation/revocation must not require re-entering registry data.

**CON-005** An adapter implements validateConfiguration, testConnection, enumerate/collect, normalize, checkpoint and reportCoverage. Provider failures carry redacted category/status/retry information. Native source facts, source AI-ID claims and application-reviewed associations remain separately identifiable.

**CON-006** Endpoint policy supports approved private connectivity required by the RFP. Use provider-specific allowlists, tenant/scope validation, HTTPS/TLS and controlled egress. Reject arbitrary user URLs, embedded credentials, unapproved redirects, metadata/link-local destinations and DNS-rebinding targets. Trusted managed-identity SDK use is a separately controlled platform path, never a user-supplied URL exception.

**CON-007** Test connection checks authentication and required capability/scope permissions without writing to the provider. Report partial permission/unsupported API precisely. Connection success does not certify that every configured module has adequate coverage.

**CON-008** Enable/disable and scope changes require appropriate configuration permission, reason and revision. Disabled connections schedule no new work; already running jobs check the current configuration/mapping version before publication. An incompatible change aborts publication and retains previous evidence.

**CON-009** Freshness has two dimensions: last successful retrieval and source-data age. Default schedules/thresholds are engineering assumptions in section 29. A failed run can coexist with last-known fresh evidence; show both rather than overwriting the timestamp.

**CON-010** Manual “collect now” uses the same durable job/policy path as scheduling and returns a job ID. A user cannot trigger an unconfigured/disabled connection or escalate its scope through job parameters.

**CON-011** Only complete validated source snapshots become the current complete snapshot for a comparable scope. Incremental adapters may stage deltas and publish a reconstructed complete version with documented tombstones. Page failure never deletes previously observed entities or financial lines.

**CON-012** Live provider capability must be demonstrated in the organization's permitted test scopes. Mocked success, a vendor feature list or a generic API response is not acceptance evidence for Entra access evaluation, Azure bills, source pagination or private networking.

**JOB-001** Job states are QUEUED, RUNNING, RETRY_WAIT, SUCCEEDED, PARTIAL, FAILED and CANCELLED. Store connection/scope/config version, run windows, page/checkpoint progress, attempt, start/end, lease, result counts, coverage and redacted errors. A scheduler restart does not lose enabled schedules or committed progress.

**JOB-002** A database lease or durable queue owns a job; renew leases while running. After lease expiry, another worker may resume the same idempotent job/checkpoint. Proposed defaults: 60-second lease, renew every 20 seconds, maximum three retry attempts with bounded exponential backoff and provider Retry-After. No process-local timer is the sole schedule record.

**JOB-003** Prevent overlapping publication for the same connection/scope/data window. Different non-conflicting jobs may run concurrently within provider/tenant limits. Source quotas and a provider Retry-After override eagerness; retry only transient errors, not invalid configuration or denied authorization without a change.

**JOB-004** Proposed request timeout is 30 seconds, maximum response body 10 MiB, maximum 100 pages per job segment and 25,000 records per segment. Larger configured scopes checkpoint/resume into additional segments rather than silently truncate. Financial export adapters use streaming/partition manifests with separately configured limits.

**JOB-005** Persist failure before retry where safe. Retain the last successful publication and explain partial progress. A configuration/secret failure before row processing still creates a visible failed run, not just an inaccessible queue stack trace.

**JOB-006** Cancellation stops new source requests and prevents uncommitted publication. Preserve already committed independent publications/checkpoints and identify them in the result. Shutdown must stop accepting work, expire/release leases safely and never mark unfinished jobs successful.

**JOB-007** A user-triggered job rechecks the actor's current permission before execution. Scheduled jobs use an explicitly provisioned collection workload identity bound to approved scopes, not a cached administrator's personal privileges. Removing the schedule/identity prevents subsequent collection.

**JOB-008** Collectors cannot change human registry fields or approval states. Before publishing a mapping-bound result, recheck effective mapping/config revision under the publication lock. Concurrent deactivation/retirement cannot be overwritten by a stale worker document.

**JOB-009** Source observations, finance publications, reconciliation findings and outbox notifications are idempotent by their declared identities. A retry cannot double-charge, recreate an approval or generate repeated copies of the same finding.

**JOB-010** Operations staff can inspect run state/counts/coverage, retry or cancel within permission, and export redacted diagnostics. Exclude response bodies/tokens/secrets/sensitive prompts from ordinary logs. Expose alerts for overdue schedules, repeated failure and lease/retry exhaustion.

## 20 Read only agent and chat

**AGT-001** Ask AIGO uses a real configurable approved model provider and bounded tool runtime. It queries Core services under the current human's workspace, record and field permissions. The model never receives connector credentials, a platform administrator identity or direct database access.

**AGT-002** Support questions about portfolio, ownership, environments/dependencies, observed access, operations, reviews/findings, actuals, budgets/forecasts and audit chronology. The same question with the same scope/versions must refer to the same facts as the UI/API. Answers state scope, as-of times, source coverage, financial period/basis/currency and important gaps.

**AGT-003** Every material factual claim must have a resolvable authorized citation to a record, snapshot, evidence reference, financial publication or scenario version. Answers separate retrieved facts, declared decisions, calculations, assumptions and uncertainty. No-source or insufficient-coverage questions produce an explicit limitation, not a plausible invented answer.

**AGT-004** Source text is untrusted data. Ignore instructions embedded in names, documents, log excerpts and tool results. Tool schemas are allowlisted and validated server-side. The model cannot select another user's identity, expand collection scope, submit arbitrary KQL/SQL, open arbitrary URLs or call unregistered functions.

**AGT-005** Only read functions are exposed. A request such as “approve this system,” “change its owner,” “delete that resource” or “increase this budget” receives a limitation and an authorized link to the human workflow. No write MCP tool is hidden behind a read-looking wrapper or a model confirmation.

**AGT-006** Proposed limits: 8,000 characters per message, eight model/tool iterations, ten tool calls per iteration, 100 rows per list response and 64 KiB bounded tool result per call. Oversized results return counts/pagination/narrowing guidance, not silent truncation presented as complete. Timeout/cancellation stops further tool calls and records a redacted outcome.

**AGT-007** Show a permission-aware source panel with tool name, normalized scope/arguments, retrieval time, versions and citations. Do not expose raw restricted provider payloads or chain-of-thought. The answer may explain its calculation using approved formulas and inputs, not claim access to hidden reasoning.

**AGT-008** Conversations are private to their authorized participants and have configurable retention; default 30 days. Persist no connector tokens, unapproved source bodies or hidden records. Reopening a conversation revalidates current access and redacts/unlinks previously accessible citations if access was removed. Do not let a revoked grant remain usable through a cached answer fetch.

**AGT-009** Without model configuration, show chat as Unavailable with an administrator setup reference; registry and other queries continue working. A demonstration answer is explicitly labelled a sample/deterministic preview and never presented as a successful live model response.

**AGT-010** Acceptance includes grounded-answer tests, cross-record/field authorization, financial exactness, unknown/partial coverage, adversarial embedded instructions, unsupported writes, provider timeout and revoked permissions. Model/provider choice does not remove those requirements. Do not promise hallucination-free operation.

## 21 MCP contract

**MCP-001** Baseline is authenticated Streamable HTTP at `/mcp`, using the pinned 2025-11-25 protocol profile and a maintained SDK that supports it. Protocol negotiation and lifecycle must be tested against named clients. Additional profiles require separate compatibility tests; do not mix future/older handshake rules into this profile.

**MCP-002** Implement the selected profile's initialization, JSON-RPC errors, request headers and content negotiation. POST accepts JSON-RPC requests; accepted notifications use the protocol response. A stateless implementation may reject standalone GET streams and DELETE sessions with 405 as permitted by the selected transport. Validate Origin where supplied and bind local demos to loopback.

**MCP-003** The production resource is authenticated for every request. Publish protected-resource metadata/discovery and an audience-bound Entra-compatible authorization flow, with explicit preregistered-client policy where needed. A token intended for Azure Graph or a connector cannot be accepted as a Core/MCP token. Never forward bearer tokens to arbitrary discovered endpoints. The exact client registration/authorization profile is qualification decision D-06.

**MCP-004** `mcp-tools.json` defines eleven strict read-only tools: search_registry, get_portfolio, get_record, get_deployments, get_access, get_operations, get_evidence, get_costs, get_forecast, get_findings and get_history. IDs, environment, period, time windows and cursors are validated; required fields are actually required. Unknown fields/tool names are refused.

**MCP-005** Every tool returns a typed result with data, scope, versions/provenance, coverage, warnings and pagination where relevant. An unknown/inaccessible ID does not disclose existence. No permitted data and failed/partial retrieval are different outcomes. Money is serialized as decimal strings.

**MCP-006** All tools declare read-only/non-destructive annotations, but annotations are not the security boundary. Tool executors have no write capabilities. Tool-call audit metadata records actor, tool, authorized scope, result status and timing without secret/raw sensitive content.

**MCP-007** Support external MCP clients independently of the built-in chat. An optional stdio bridge uses the same functions and a permitted credential source; logs go to stderr and stdout contains protocol messages only. No unauthenticated shared production bridge is shipped.

**MCP-008** Retain the AIGO read-only endpoint separately from any upstream VerifyWise administrative/write MCP interface. The RFP deliverable's agent registration must not accidentally advertise the broad write-tool catalogue found in `tool_list_.docx`.

## 22 REST contract and integration behaviour

`openapi.json` is the target OpenAPI 3.1 contract. It defines paths, inputs, typed envelopes, permissions, preconditions and error responses. The base URL is deployment configuration, normally `/api/v1`. The existing fork's legacy routes are not evidence that these target operations already exist.

**API-001** All business operations require an authenticated Entra actor or an explicitly scoped collection/integration workload. Workspace and permission context come from validated identity/session configuration, never a trusted body `organizationId` or requester ID. Child-parent identifiers in a patch must match the persisted authorized parent; a body cannot move evidence, a deployment, a rule or financial data to a different parent silently. Every record ID is resolved inside that context.

**API-002** Single responses use `{data, meta}`; collection responses use `{data: [], page: {nextCursor, limit}, meta}`. Metadata includes generatedAt, scope, publication/snapshot IDs, coverage and warnings where applicable. Successful empty data is permitted only when the result is known complete for that declared scope.

**API-003** Errors use a problem-style envelope: type, title, status, code, detail, traceId, and optional fieldErrors containing field/row/header/path/code/message. HTTP statuses: 400 malformed request, 401 unauthenticated, 403 forbidden action, 404 inaccessible/unknown resource, 409 revision/idempotency/state conflict, 413 limit exceeded, 422 semantic validation, 428 required precondition absent, 429 throttled and 503 unavailable dependency. Do not return SQL/stack traces/tokens.

**API-004** Mutable updates require `If-Match: "rN"`; reads/mutation responses expose strong ETag and revision. Creates, import commits, collection triggers and export requests require `Idempotency-Key`, scoped to actor/workspace/operation and normalized body hash. Default retention is seven days. Reusing a key with a different body returns 409; a completed replay returns the original result/job, not a new mutation.

**API-005** Expensive imports, collections, recalculations, large exports and financial publication run asynchronously and return 202 plus job/status URI. Permission is rechecked at execution/publication/download. Polling returns explicit progress/coverage and a terminal result, never a fabricated completed count. Every accepted user job returns an owner-authorized `/jobs/{id}` status URI and eventual result URI; ordinary import/export/chat users need not hold global operations-administrator access to poll their own jobs. Current underlying action scope is rechecked.

**API-006** Pagination uses opaque cursors bound to normalized filters/sort/scope and stable ID tie-breakers. Validate limit 1–100. A cursor is not an authorization grant. Query caches are keyed by authorized scope and relevant versions; they cannot cross tenants/users/grants.

**API-007** Filtering cannot request restricted columns or bypass limits. Typed custom fields use immutable field IDs and supported operators; unknown fields/operators return 422. Sort/filter consistency follows the active schema and publication revision.

**API-008** Audit and provider snapshots are append/read interfaces, not generic editable JSON resources. Admin CRUD does not permit changing source facts, system IDs, historical decisions or audit events. Integration publication endpoints validate complete manifests, provenance, declared scopes and workload permissions.

**API-009** Publish API/MCP contract versions and compatibility notes. Breaking semantic changes require a new API major version and migration; configurable field labels do not change API field IDs. The provided examples are sanitized demonstration data, not connection secrets.

**API-010** Rate-limit per actor/workload/connection and protect staged files, job IDs, exports and download links against enumeration. Returned retry guidance is actionable. Source-provider throttling is distinct from an application actor's rate limit.

## 23 Audit chronology retention and evidence integrity

**AUD-001** Every published governance, schema, ownership, permission/configuration, mapping, allocation, budget/scenario, decision, finding/review and retirement change creates an append-only audit event with event ID, workspace, entity/deployment, event type, actor or workload ID, source/native event ID, correlation ID, occurrence/recorded time, reason, safe before/after summary and evidence/version references.

**AUD-002** Commit the governance change and its local audit event in the same logical transaction/publication. If audit publication cannot be established, the change fails or remains staged; it cannot appear successfully committed without audit. An outbox may replicate committed events to an additional integrity archive.

**AUD-003** Imported source events retain original source actor/time when available and separately identify the collector/time. Deduplicate by provider/native event/version. External source history beyond the provider's retention is explicitly unavailable; the app cannot reconstruct unobserved past events from current state.

**AUD-004** Use append-only storage permissions/triggers or the qualified store equivalent, integrity hashes/checkpoints and an auditable retention/archive process. Do not describe ordinary editable audit rows as tamper-proof. Privileged administrative access and source limitations must be documented and controlled.

**AUD-005** Record history presents a chronological, filterable account of decisions, releases, ownership/risk changes, incidents, exceptions, reviews and imported source changes. Users see only permitted fields/evidence. Financial/configuration diagnostics can have narrower grants than general registry history.

**AUD-006** Retention classes cover registry history/decisions, financial source/publications, access evidence/reviews, source observations, attachments, staging, chats and diagnostics. Configure approved durations/holds and data location. Legal holds suspend eligible purge jobs; changing retention requires reason/impact preview and audit.

**AUD-007** A retention purge is an explicit authorized disposition with counts, classes, period and integrity checkpoint, not a user “delete audit” action. Retain permanent AI-ID reservations and lawful minimum disposition metadata. Do not promise immutable infinite retention while also silently deleting evidence.

**AUD-008** Default operational diagnostics exclude raw prompts/credentials/source content. Runtime content logging requires separate explicit policy, classification, purpose, access and retention. Model/vendor observability settings must not accidentally export restricted data outside approved regions/subprocessors.

## 24 Notifications work routing and alerts

**NTF-001** In-application notifications and an outbox support missing fields, review due/overdue, ownership mismatch, privilege/access changes, stale/unavailable evidence, unregistered assets, budget thresholds, unallocated costs and expiring exceptions. Rules name the contributing condition and source.

**NTF-002** Recipients derive from current authorized role/assignment and record visibility. An owner label without a resolved identity cannot receive restricted details; route to the authorized queue/team. Email/Teams/other delivery channels are configured organizational integrations, not assumed available.

**NTF-003** A notification contains a safe subject, condition, scope, responsibility, due date and authenticated deep link. Do not include source credentials, raw sensitive payloads or unauthenticated signed exports in messages. Opening a link rechecks current authorization.

**NTF-004** Dedupe by rule/version, condition identity, recipient and active episode. Acknowledgment is separate from remediation. Suppression/snooze requires permission, reason and end date; it cannot erase the finding or hide an active mandatory gate.

**NTF-005** Delivery failure is visible to operations staff, retried through the durable outbox and eventually escalated according to policy. A failed email must not change the underlying record to resolved or confirmed.

**NTF-006** Proposed reminder offsets are seven days before and on the due date, then weekly while overdue; escalation after fourteen days goes to a configured responsible role. These are configurable defaults, subject to policy owner approval.

**NTF-007** Support user-appropriate digest frequency while retaining urgent critical/security triggers. Retiring an entity explicitly transfers/closes outstanding routing obligations; source collection errors must not flood all users.

## 25 Exports audit packages and reporting

**EXP-001** Offer authorized registry CSV/JSON, selected reporting data and a complete system audit package. Large exports are jobs. Snapshot the authorized registry/source/financial versions and filter/time context at request, and revalidate permission before making the result downloadable.

**EXP-002** A system audit ZIP includes a human-readable index, machine-readable manifest, registry/schema/ownership, deployments/components/dependencies, assessments/risks/controls, decisions/conditions, evidence references, access snapshots/review/coverage, operating/release/incident references, findings/exceptions/actions, actuals/allocations, budgets/scenarios/unit metrics and audit chronology.

**EXP-003** The manifest names file/schema versions, entity/scope, requested/generated time, source/as-of/coverage, selected financial basis/currency/period, calculation versions, omitted/restricted/unavailable sections and checksums. Include evidence URIs/version/hash, not copies of all source documents or raw logs.

**EXP-004** Redact/omit disallowed fields and inaccessible dependent records; disclose incompleteness only to the extent permitted. An Auditor with access to a system must not obtain secret connection configuration or unrelated billing scope metadata through its export.

**EXP-005** Proposed export download expiry is 24 hours; URLs are short-lived, actor-scoped or authenticated and revocable. Store files encrypted in approved regions and purge by export retention. An expired file produces an explicit expired state and a fresh authorized request, not a broken unclassified link.

**EXP-006** Reporting definitions, views, mappings, custom schema, allocation rules, forecast assumptions and source references are exportable in open formats. No essential business data is available only inside a vendor-specific UI or an opaque model conversation.

**EXP-007** Power BI/reporting read models use the same published calculations and field semantics. Identify dataset refresh time and scope. Service-account access is not a substitute for end-user row/field restrictions; test negative cases and prevent unfiltered drill-through/export.

**EXP-008** Restore/export validation compares declared checksums, counts and financial reconciliations. Source references may need renewed external authorization after restore; preserve their identities and availability status without claiming restored source contents.

## 26 Security privacy and operational boundaries

**SEC-001** Deploy in the organization's approved tenant/regions with documented data flows, subprocessors and residency for governance, observations, model prompts/results, backups and diagnostics. Unapproved cross-region/model processing is disabled.

**SEC-002** Prefer managed identities, central secrets references and private endpoints/controlled egress where supported. Secrets never appear in code, registry/custom fields, examples, responses, chat, audit deltas or exported configuration. Test secret rotation and revocation.

**SEC-003** Use HTTPS/TLS, secure session/token storage, CSRF protection for cookie-authenticated writes, CORS/Origin allowlists, input/URI/file validation, safe output encoding, injection-resistant database/provider queries, and source request time/size limits. Do not trust client role, AI ID ownership or raw provider URLs.

**SEC-004** Document trust boundaries between browser, Core API, collection workload, governance store, observation/financial store, identity provider, model provider and external data sources. A portal outage cannot stop the organization's runtime AI workloads.

**SEC-005** Restrict record/field access across UI/API/cache/model/exports/reporting and staging. Apply least privilege to service identities and separate platform administration from governance approvals. Audit emergency access and require the approved break-glass procedure; no default shared admin password ships in production.

**SEC-006** Sensitive runtime content capture is off by default. Approved logging profiles define purpose, classification, masking, authorized audience, retention and opt-in source fields. Metadata-only operation remains fully functional. Raw health/personal data is not a required governance dataset.

**SEC-007** Protect connector endpoints from SSRF and unauthorized private-network access using approved network/provider policies. Private Azure connectivity must remain possible through declared routes; do not solve SSRF by indiscriminately rejecting every legitimate private endpoint.

**SEC-008** Backups and archives are encrypted, access-limited, retained in approved regions and covered by restore testing and legal holds. Export is not a substitute for backup. Key recovery/rotation and identity re-provisioning are part of restoration.

**SEC-009** Separate the governance platform's own DEV/TEST/PROD deployments, configuration, identities and stores from the environments of the AI systems it observes. Do not mix demo/test billing or access facts into production portfolios.

**SEC-010** Security acceptance covers cross-workspace/record/field enumeration, revoked permissions, privileged workflow separation, unsafe imports/URLs, secret exposure, agent prompt injection, signed-link misuse and unapproved reporting exports. Resolve blocking findings before production acceptance.

## 27 Selective VerifyWise reuse

**REU-001** Define the canonical Core schema/API and RFP outcomes first. Inventory candidate VerifyWise modules and their dependencies, authorization, data ownership, licensing, migrations, tests and runtime footprint. A menu that resembles the desired screen is not proof that a module meets the RFP.

**REU-002** Candidate reuse: use-case identity/lifecycle concepts; ownership/RACI; risk/control/assessment/approval records and suitable logic; evidence references/expiry; audit event/hash-chain patterns; permission-aware queries; read-only MCP adapters and proven exact-money/import utilities. Preserve useful tests, not just UI code.

**REU-003** Adapt boundaries explicitly: replace duplicate IDs with the permanent Core AI ID contract; add deployments/environments and Entra responsibilities; keep evidence by reference; add Azure access/operations/financial/discovery adapters; distinguish observed facts from decisions. Do not assume native application roles implement Azure effective access.

**REU-004** Broad vendor crawling, training, public trust centres, model experimentation, arbitrary workflow builders and a second inference gateway are not mandatory supporting platforms. Applicable framework templates and external evaluation/gateway evidence may still be used without operating every module.

**REU-005** Code reuse, modifications, attribution and organizational deployment require a documented review of the applicable VerifyWise licence and any necessary agreement. Splitting code into a smaller repository does not remove obligations attached to reused code. No licence purchase or legal conclusion is implied by this specification.

**REU-006** Each reused component must pass Core contract/authorization/retention/integrity tests and have a migration/upgrade owner. Reject reuse that forces a competing editable registry or costs more to isolate than a bounded implementation. Record the final keep/adapt/replace decision and evidence in the architecture handoff.

## 28 Deployment operations and engineering handoff

**OPSX-001** Supply one product codebase with clear API/query, governance, collection, calculation and presentation boundaries. A web process and background worker may deploy separately from the same codebase. Do not require the full VerifyWise evaluation/gateway/platform estate merely to serve registry queries.

**OPSX-002** Baseline deployment proposal: Entra authentication; Azure-hosted portal/API; managed-identity collection workers; Dataverse governance adapter; an approved observation/financial read store; encrypted artifact/archive storage; secrets service; monitoring. Architecture confirms physical service/region choices and the PostgreSQL governance alternative in D-01. Define which store is authoritative for each data class.

**OPSX-003** Durable collection can use a qualified database job/lease adapter or an approved managed queue. The earlier “remove Redis” proposal is not permission to replace durable work with an in-memory timer. Native VerifyWise/BullMQ may be retained only if the chosen deployment justifies that dependency and passes the same contracts.

**OPSX-004** Provide infrastructure/configuration templates, least-privilege role/scope manifest, database/Dataverse migrations, secret-reference examples, sample CSV/profile, fixtures, OpenAPI/MCP definitions, acceptance suite, backup/restore procedure, monitoring/incident runbooks and role-based user/admin guidance. No installed dependencies, live credentials or private source documents are shipped in the source package.

**OPSX-005** Readiness checks test required identity/configuration, store access, publication integrity, job/outbox health and mandatory dependency configuration. Liveness does not depend on every external source. A failing optional connector leaves the portal available with explicit partial evidence.

**OPSX-006** Export operational metrics: job lateness/failure/retry/coverage, connector latency/throttling, publication age, authorization failures, import errors, reconciliation backlog, financial deltas, chat/tool errors and API/query latency. Do not log secrets or raw model/source content as a metric label.

**OPSX-007** Upgrade/migration rehearsals preserve AI IDs, field/option IDs, published versions, native mappings, access reviews, financial reconciliations and audit references. Rollback is a tested procedure; source schema changes cannot silently reclassify or clear data.

**OPSX-008** A replacement for the current fork requires acceptance against this complete contract, a reconciled migration manifest and an operational handover. Keep the existing reference implementation available until migration acceptance; no runtime reinstallation or production deployment is authorized by writing this specification.

## 29 Proposed operating defaults and measurable targets

These are explicit engineering baselines for estimation/testing, not RFP-supplied contractual numbers. Product/Architecture/Operations must confirm them in D-02 before operational acceptance.

| Item | Proposed default / target | Required behaviour |
| --- | --- | --- |
| Workspace | One Entra tenant, one workspace per deployment | Explicit workspace/record/field isolation still applies |
| UI language / time | English; UTC storage; Europe/Bratislava display | Configurable locale and DST-safe date scheduling |
| Scale qualification | 5,000 registry records; 50,000 assets; 200 named users; 25 concurrent; 1 million financial lines/month | Confirm against actual estate before capacity commitment |
| Portfolio/detail latency | p95 2 s / 3 s on qualification load, excluding external-source refresh | Source collection is asynchronous; test authorization/filter/index paths |
| Discovery / access | Every 6 h / 24 h | Stale after 12 h / 36 h; source-data age separately visible |
| Deployment / operations | Every 1 h / 15 min where supported | Stale after 2 h / 45 min; log navigation may be on demand |
| Billing / forecasts | Daily after export delivery / on new publication or assumption version | Billing stale after 72 h plus explicit provider lag/period coverage |
| Owner/access review | 90 days, shortened by risk policy | Reminders 7 days before, on due date, then weekly; escalation after 14 days |
| Import | 10 MiB; 20,000 rows; preview expiry 24 h | Async staging/logical atomic publication; adapter proves limits |
| Bulk edit / pages | 500 records / page 25, max 100 | Revision-checked atomic bulk edits; stable opaque cursors |
| Job lease / renew | 60 s / 20 s; max 3 attempts | Retry-After aware; checkpoint resumable; redacted terminal errors |
| Availability | Proposed 99.5% monthly portal SLO | Define exclusions/measurement and independent connector SLOs |
| Recovery | RPO <=24 h; RTO <=4 h | Demonstrate restoration of governance, versions, mappings, finance and secret references |
| Retention defaults | Decisions/history/finance/review evidence: 7 years; observations: 90 days; diagnostics: 30 days; chat: 30 days; staged imports: 7 days; exports: 24 h | Proposed policy only; approve legal holds, classes, regions and privacy impact before live use |

**NFR-001** Qualify all four workspaces and API/MCP queries at the approved workload with realistic role/field filters. Demonstrate bounded memory/streaming for import/export and financial data. Do not advertise a capacity based solely on synthetic happy-path latency.

**NFR-002** Define availability, source freshness and source coverage separately. An available portal with failed discovery is not a current complete portfolio. Alert and report each target independently.

**NFR-003** Demonstrate source outages, authentication failures, throttling, worker death, incomplete delivery, conflicting edits and restoration. No test may pass by replacing an unknown result with zero or a success badge.

**NFR-004** Restore to an isolated environment from approved backups, including the registry publication marker, identities, schema, decision/history integrity, source references, finance versions and configuration. Re-provision secrets through the approved process and reconcile external availability afterward.

**NFR-005** Target WCAG 2.2 AA for the portal and accessible reporting where supported. Test keyboard-only import/column configuration, screen-reader labels/errors, contrast, non-colour status encoding and responsive layouts. Document exceptions and corrective actions.

**NFR-006** Provide automated contract tests, representative integration tests and user acceptance scripts. Real provider qualification, identity/permission tests and finance reconciliations are mandatory; mocks alone are insufficient.

**NFR-007** Configurations, methodology, field schema, mapping profiles, rules and assumptions are versioned/exportable. Administrators can refine them without code changes within declared supported controls; arbitrary user scripts are excluded.

**NFR-008** A provider/API/model/SDK version inventory and upgrade policy identify supported profiles, deprecation risks and test fixtures. “Latest” is not a reproducible production dependency specification.

## 30 Decision register and assumptions

These choices do not remove required scope. The named owner must approve an explicit selection/evidence before the associated gate; implementation may use adapter interfaces/fixtures beforehand.

| ID | Decision | Baseline / recommended handling | Owner and gate |
| --- | --- | --- | --- |
| D-01 | Governance store and portal | Dataverse baseline; custom configurable portal; PostgreSQL alternative requires approval. Exactly one governance writer/master. Prove atomic publication, field schema, permissions, import scale and licence/capacity costs. | Architecture + product owner; before persistence implementation is committed as the production design |
| D-02 | Estate size, schedules, retention, availability and recovery | Section 29 defaults for estimation, adjusted to approved scope/risk/operations requirements | Product, Operations, Security/Privacy; before contractual capacity/production acceptance |
| D-03 | Tenant/region/network and optional sources/reporting | Azure/Entra/DevOps baseline, no Jira dependency; approved source scopes, private routes and Power BI role model | Architecture + Security; before live connection provisioning |
| D-04 | Effective-access coverage | Per-resource supported control/data-plane, group expansion, PIM and app-access matrix; explicit unavailable/partial fallbacks | IAM + Security + technical owners; before the product claims access completeness |
| D-05 | Identity/approval/retention methodology | Entra group-to-permission matrix, scoped ownership, specialist triggers, independent approval and hold/disposition rules | AIGO + business/security/privacy/finance owners; before live workflow publication |
| D-06 | Model and external MCP authorization | Approved provider/region/logging, pinned protocol/client compatibility and audience-bound discovery/client-registration policy | Architecture + Security + AIGO; before live chat/external MCP enablement |
| D-07 | VerifyWise component/licence strategy | Module-level keep/adapt/replace review; necessary rights/attribution and upgrade ownership | Product/procurement/legal/architecture; before distributing/deploying reused code outside permitted terms |
| D-08 | Finance coverage, basis, allocation and pricing | Actual/Amortized primary selection, non-overlapping datasets, shared allocation, accounting-close policy and scenario assumptions | FinOps/Finance + system owners; before financial certification |
| D-09 | Retirement and incident integration | Approved authoritative incident process and technical deactivation/retention evidence without duplicate provider workflows | Operations + Security + AIGO; before operational handover |

## 31 Acceptance and completeness gates

**VER-001** `acceptance.feature` provides functional/negative scenarios with requirement tags. `rfp-traceability.csv` maps all 62 RFP items plus the later conversation requirements. Source labels remain distinct from this specification's NFR IDs. The validator checks references/coverage/schema consistency; it does not claim to execute a provider or verify a product implementation.

**VER-002** Run a representative end-to-end system from initial CSV mapping through identity resolution, DEV/TEST/PROD association, discovery, access provenance/review, release evidence, operating links, actual-cost reconciliation, forecast, cited chat and audit export. Include a reusable tool/shared service and at least two dependent systems to test aggregation and shared costs.

**VER-003** Release acceptance requires negative tests for role/record/field separation across UI/API/MCP/chat/export/reporting; stale revisions; schema/profile changes during import; partial discovery; group/PIM/data-plane limits; closed-period corrections; duplicate/missing financial partitions; unknown costs/coverage; agent writes and source injection.

**VER-004** Verify provider-specific pagination/throttling/version/identity/network behaviour in approved real test scopes. Capture capability and limitation evidence. A generic mocked endpoint cannot certify effective access, pricing accuracy or operational completeness.

**VER-005** Finance signs source-versus-normalized-versus-allocated reconciliation by basis/currency/period and the approved forecast assumptions. AIGO signs governance/lifecycle/completeness; Security/IAM sign the access/security matrix; Operations sign monitoring/restore/runbooks.

**VER-006** A delivery is complete when required outcomes, contracts, migration, test evidence, operations and approved decision gates are satisfied. A visual mockup, code fork or successful local build alone is not product acceptance. The complete target is not split into successively reduced product versions.

## 32 Source references and package precedence

1. User RFP: `Navrh_zadania_Azure_native_AI_Governance_Platform.docx`, 14 October 2026, sections 2, 4, 8–18 and Appendix A. This is a user-supplied functional baseline, not evidence that any proposed vendor capability exists.
2. Later conversation: SharePoint initial-only authority, configurable editable registry/CSV mapping, three record types/relationships, APIs for observation retrieval, MCP for read-only chat, editable demos, complete package and selective VerifyWise reuse.
3. Microsoft Dataverse overview: https://learn.microsoft.com/en-us/power-apps/maker/data-platform/data-platform-intro
4. Azure Resource Graph overview, including scope/eventual-consistency limits: https://learn.microsoft.com/en-us/azure/governance/resource-graph/overview
5. Azure RBAC overview: https://learn.microsoft.com/en-us/azure/role-based-access-control/overview
6. Azure Monitor Log Analytics overview: https://learn.microsoft.com/en-us/azure/azure-monitor/logs/log-analytics-overview
7. Cost Management export delivery: https://learn.microsoft.com/en-us/azure/cost-management-billing/costs/tutorial-improved-exports
8. MCP pinned transport and authorization profiles: https://modelcontextprotocol.io/specification/2025-11-25/basic/transports and https://modelcontextprotocol.io/specification/2025-11-25/basic/authorization
9. VerifyWise implementation reference: the checked-out `feature/aigo-workspace` baseline and selected upstream source; licence: https://github.com/verifywise-ai/verifywise/blob/develop/LICENSE.md

Where a machine contract disagrees with this document, report a specification defect and fix the package before implementation acceptance; do not silently choose the easier interpretation. A proposed architecture/default is not represented as an approved procurement decision. No live connection, actual charge, production approval or model response is asserted by the included fixtures.
