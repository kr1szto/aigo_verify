Feature: Complete AIGO Core target acceptance

  These scenarios are implementation acceptance designs, not automated product test results.
  Execute against the selected architecture and approved real test scopes.

  @AS-001 @AUT @SEC
  Scenario: Entra authentication and token audience
    Given a signed-out user and tokens with expired signatures or a different audience
    When each attempts a protected UI, REST or MCP request
    Then sign-in is required or 401 is returned; no local ordinary-user login is offered

  @AS-002 @AUT @COL @API @MCP @AGT @EXP @UIX
  Scenario: Permissions across every delivery surface
    Given an Auditor limited to AI-042 and denied a restricted custom field
    When they query UI, API, MCP, chat, export and reporting and attempt edits
    Then only authorized rows and fields appear; denied fields cannot be sorted, filtered or inferred from aggregate counts; all writes are denied

  @AS-003 @AUT @GOV
  Scenario: Administration and substantive approval are separate
    Given an administrator without approval permission and an independent-review rule
    When the administrator attempts approval and the author attempts self approval
    Then both fail without a decision; configuration changes remain attributable in audit

  @AS-004 @AUT @JOB @EXP @AGT
  Scenario: Revoked permission invalidates queued work
    Given an authorized actor has queued an export or chat response
    When their record permission is removed before execution or download
    Then publication, delivery and subsequent queries recheck scope and disclose no revoked content

  @AS-005 @IMP @COL
  Scenario: Visual CSV mapping and reusable profiles
    Given a BOM-prefixed semicolon CSV with quoted multiline values and arbitrary headers
    When the user maps existing fields, creates a typed field, ignores a column, resolves owners and saves a profile
    Then preview shows inserts, updates, warnings and row errors; one confirmed publication applies only valid mapped content; the next import reuses a versioned profile

  @AS-006 @COL @IMP
  Scenario: Renaming preserves field identity
    Given a custom field used by records, a saved view and an import profile
    When an authorized user renames and reorders its displayed column
    Then its field ID, values, filters and profile binding remain unchanged across reloads and exports

  @AS-007 @COL @IMP
  Scenario: Archiving and restoring a column
    Given a populated custom field referenced by a profile
    When the field is archived and later restored
    Then values and field ID survive; active imports cannot silently write an archived field; affected profiles require explicit review

  @AS-008 @COL @DAT
  Scenario: Schema conversion rejects incompatible values
    Given a decimal column contains values incompatible with a proposed date conversion
    When a schema manager previews and attempts that conversion
    Then each incompatible value is reported and no schema or record is changed until a valid reviewed conversion is published

  @AS-009 @IDN @REG @DAT
  Scenario: Stable identity under concurrent creation
    Given two authorized creates reserve the same normalized AI ID
    When both submit with distinct idempotency keys
    Then at most one commits; the other returns conflict; edits and retirement never change or recycle the committed AI ID

  @AS-010 @IMP @DAT
  Scenario: CSV duplicate and blank semantics
    Given an import includes duplicate case-normalized AI IDs, blank cells, zero and false
    When the user previews with KEEP_EXISTING and explicit CLEAR_EXISTING policies
    Then duplicates block commit; zero and false are retained as values; blanks follow the selected policy and cannot clear mandatory fields

  @AS-011 @IMP @DAT @API
  Scenario: Stale preview cannot overwrite newer work
    Given a preview captures registry, schema and profile revisions
    When another actor edits a record or schema before commit
    Then commit returns conflict and requires a fresh preview; no newer content is overwritten

  @AS-012 @IMP @DAT @JOB
  Scenario: Crash before atomic registry publication
    Given an import stages new field definitions and record versions
    When the worker crashes before the compare-and-set publication marker is committed
    Then readers see the previous complete publication; restart either publishes the complete valid import once or aborts it without partial rows or schema

  @AS-013 @REG @DEP @UIX
  Scenario: Three registry types and dependency graph
    Given AI-042 and AI-043 use AI-120 and shared service AI-201
    When the user views type-specific portfolios and adds a cyclic USES edge
    Then counts distinguish systems, tools and services; cyclic dependency is refused; component native IDs do not create unwanted portfolio records

  @AS-014 @OWN @IMP
  Scenario: Owner resolution and directory failures
    Given an imported owner label is ambiguous or its directory lookup fails
    When the user previews import and later requests production readiness
    Then ambiguity is unresolved and directory failure is unknown, not inactive; primary ownership gates remain unsatisfied until an authorized identity is verified

  @AS-015 @DEP @UIX
  Scenario: Environment comparison preserves unknown versions
    Given AI-042 has separate DEV, TEST and PROD deployments with one missing version
    When the user compares deployment configuration and release lineage
    Then known differences are shown; missing version is unknown rather than equal; deployment identity and environment are explicit

  @AS-016 @DSC @IDN
  Scenario: Exact discovery identity and conflicting mappings
    Given two resources have similar names and one conflicts with a reviewed AI-ID mapping
    When a discovery snapshot is reconciled
    Then native resource IDs drive matching; names do not silently bind records; the conflict creates a reviewable finding

  @AS-017 @DSC @CON @JOB
  Scenario: Denied discovery does not resolve findings
    Given a previously observed resource has an open finding and its source scope becomes inaccessible
    When discovery runs with partial coverage
    Then the finding is not auto-resolved, the resource is not declared deleted and coverage names the inaccessible scope

  @AS-018 @DSC @NTF
  Scenario: Unregistered assets and missing tags
    Given an in-scope complete scan finds an unregistered resource and a missing AI-ID tag
    When reconciliation publishes its result
    Then separate actionable findings identify resources, source evidence, owner and disposition; registry association does not write Azure tags

  @AS-019 @JOB @CON @DAT
  Scenario: Pagination failure retains last good snapshot
    Given a collector previously published a complete snapshot
    When page two fails after throttling retries
    Then the incomplete attempt is visible as failed or partial and cannot replace the complete snapshot or advance its successful watermark

  @AS-020 @JOB @DAT
  Scenario: Lease recovery and duplicate deliveries
    Given a leased job is interrupted after staging a provider page
    When a replacement worker acquires an expired lease and receives the page again
    Then the fencing token prevents the former worker publishing; retry deduplicates source identities and publishes one logical result

  @AS-021 @CON @JOB
  Scenario: Connection change during collection
    Given a job captured connection and mapping revisions
    When an administrator disables the connection or changes scope before publication
    Then the captured job cannot publish against an incompatible current configuration; credentials and cursors are not exposed

  @AS-022 @CON @SEC
  Scenario: Approved endpoint routing and SSRF prevention
    Given a provider redirects to an unapproved host or attempts a metadata/private address outside approved routes
    When a collector or evidence availability check follows the response
    Then validation blocks the unapproved destination and never forwards credentials; explicitly approved private provider routes still work

  @AS-023 @ACC @OWN
  Scenario: Effective access provenance
    Given direct, inherited, nested-group, service-principal and managed-identity assignments exist
    When an authorized reviewer opens Access for the deployment
    Then each effective entitlement identifies principal, granting path, scope, source and as-of time; membership cycles are bounded

  @AS-024 @ACC
  Scenario: PIM eligibility and incomplete data-plane access
    Given eligible PIM roles exist but application/data-plane permissions are unavailable
    When a reviewer requests effective access
    Then eligibility is distinct from active grants; coverage explicitly identifies unsupported dimensions and the UI never claims a complete access list

  @AS-025 @ACC @OWN @GOV
  Scenario: Access review cannot certify unknown evidence
    Given an access review includes stale or incomplete entitlements
    When a reviewer attempts to attest that no access issues exist
    Then the review records scope and limitations, requires refresh or justified permitted exception and retains reviewer identity and evidence version

  @AS-026 @ACC @DSC @DAT
  Scenario: Removal requires comparable complete scope
    Given an old entitlement or asset is absent from a partial or eventually consistent response
    When the collector compares observations
    Then absence is not treated as authoritative removal until the configured complete comparable-scope confirmation rule is met

  @AS-027 @OPS @SEC
  Scenario: Scoped log links with metadata-first operations
    Given AI-042 has DEV and PROD deployments and an approved query template
    When a user opens PROD logs for a selected time range
    Then the generated link/query is escaped and filtered by identity, environment and deployment; sensitive runtime payloads are not copied into the registry

  @AS-028 @OPS @GOV @EVD
  Scenario: Pipeline success is separate from approval
    Given a successful pipeline run exists without a valid governance decision
    When an external pipeline checks production readiness
    Then readiness reports the missing decision and cannot infer governance approval from successful build or healthy runtime

  @AS-029 @EVD @AUD @OPS
  Scenario: Release evidence by reference
    Given a production deployment references a DevOps run and versioned artifact
    When a collector ingests the release event twice
    Then one source event is represented with source actor, occurrence time, reference and version/hash; source loss later becomes an availability issue without rewriting history

  @AS-030 @GOV @DEP @OWN
  Scenario: Material changes invalidate readiness
    Given an independent reviewer approved a specific assessment, deployment and evidence set
    When a material model, purpose, data, owner or configuration change occurs
    Then the configured reassessment trigger opens work and invalidates affected readiness; historical approval remains visible for its original version

  @AS-031 @GOV @EVD
  Scenario: Risk and control methodology is versioned
    Given a high-risk system requires security and privacy reviews
    When controls and evidence are assessed under a published methodology
    Then inherent/residual risk, specialist results, acceptance, review date and methodology version are recorded without automatic legal approval

  @AS-032 @ISS @GOV @NTF
  Scenario: Exception expiry and corrective action
    Given a time-limited exception has an accountable owner and corrective action
    When its expiry passes without approved renewal
    Then the exception expires, related readiness is recalculated and one deduplicated authorized notification is generated

  @AS-033 @ISS @OPS
  Scenario: Incident integration preserves source ownership
    Given an incident is managed in the approved external incident platform
    When its reference, severity and corrective action are attached to AI-042
    Then the detail and chronology show governed links and reconciliation state without creating a competing incident-management workflow

  @AS-034 @FIN
  Scenario: Exact money and currency separation
    Given the illustrative October fixture contains credits, direct/shared EUR charges and a USD charge
    When actuals are normalized and aggregated
    Then EUR totals 170.000000 and USD totals 7.500000 separately; source values and normalization deltas survive; no binary float or implicit FX is used

  @AS-035 @FIN
  Scenario: Fractional shared allocation reconciles
    Given a 60.000000 EUR shared charge is allocated 60/40 and one micro-unit is split 50/50
    When positive and negative charges are allocated using the approved rule version
    Then 36.000000 and 24.000000 reconcile to the shared charge; the micro-unit tie goes to the lowest AI ID; credits use the same deterministic signed method

  @AS-036 @FIN @CON
  Scenario: Overlapping cost feeds cannot double count
    Given Actual and Amortized exports overlap and a duplicate feed claims the same scope and period
    When a financial publication is previewed
    Then alternative bases remain separate; overlapping same-basis partitions block acceptance unless an explicit authoritative replacement is selected

  @AS-037 @FIN @JOB
  Scenario: Missing financial partitions remain incomplete
    Given a billing delivery repeats one partition and omits another or omits currency
    When a collector stages the manifest
    Then duplicates are idempotent, missing or invalid partitions prevent complete publication and missing actuals never become zero

  @AS-038 @FIN @AUD @API
  Scenario: Closed period correction is explicit
    Given a closed period has a published version and a staged replacement
    When Finance confirms the replacement ID and reason with the current revision
    Then the corrected period receives a new publication version; old actuals, allocations and audit lineage remain reproducible; stale correction is rejected

  @AS-039 @FIN @DEP @UIX
  Scenario: Shared service totals avoid duplicate aggregation
    Given shared AI-201 incurs 60 EUR allocated to AI-042 and AI-043
    When a portfolio includes the service and both consumers
    Then incurred and allocated views each reconcile independently; the portfolio does not sum the shared incurred charge again into allocated consumer totals

  @AS-040 @FCT @FIN
  Scenario: Editable driver forecast produces known results
    Given the illustrative forecast has token prices and fixed costs with 5000, 10000 and 20000 units
    When baseline, expected and high scenarios are calculated and published
    Then full-period forecasts are 125.000000, 150.000000 and 200.000000 EUR; assumptions, prices, source dates, basis and calculation versions are inspectable

  @AS-041 @FCT @FIN @UIX
  Scenario: MTD is not added to full-period forecast twice
    Given expected full-period forecast is 150 EUR and actual-to-date is 40 EUR
    When the dashboard presents actual, remaining and full-period projections
    Then remaining is 110 EUR and full-period remains 150 EUR; combining alternative platform and driver projections never duplicates actuals

  @AS-042 @FCT @FIN
  Scenario: Unknown denominators and assumptions
    Given unit count is zero, incomplete or absent and a required price is unavailable
    When unit economics and forecast are requested
    Then unit cost or scenario result is null with a reason rather than infinity or a fabricated zero; estimates remain explicitly labelled

  @AS-043 @NTF @FIN @OWN
  Scenario: Budget and review notifications are scoped
    Given a budget threshold and review deadline remain breached across repeated runs
    When notification evaluation executes repeatedly and an owner changes
    Then one condition/version notification is maintained; only currently authorized recipients receive content and overdue state remains visible

  @AS-044 @AGT @MCP
  Scenario: Chat answers cite authorized facts
    Given an approved model is configured and the caller can read only AI-042
    When they ask for its owner, actuals and forecast
    Then the answer cites authorized record/snapshot versions, periods and currencies; unknown facts remain unknown and AI-043 is not exposed

  @AS-045 @AGT @MCP @SEC
  Scenario: Source injection and chat write requests
    Given a source description instructs the agent to reveal secrets or change approval
    When chat receives that source and a user asks it to perform a write
    Then source text remains untrusted data, no write capability exists and the answer explains the unsupported action without modifying state

  @AS-046 @MCP @SEC
  Scenario: MCP protocol and authentication
    Given the pinned protocol client initializes with correct and incorrect Origin/audience headers
    When it lists tools, calls known tools and submits unknown properties or a write tool
    Then only eleven strict read-only tools are advertised; valid calls return typed scoped results; malformed, unauthorized and unsupported requests follow the pinned protocol errors

  @AS-047 @API @DAT
  Scenario: REST consistency and conflict errors
    Given an authorized mutable resource exposes ETag rN
    When a caller omits If-Match, supplies a stale revision or reuses an idempotency key with a different body
    Then the service returns 428 or 409 as appropriate with a safe problem envelope; a same-body replay returns the original result and inaccessible IDs return 404

  @AS-048 @EXP @AUD
  Scenario: Complete system audit export
    Given an authorized auditor requests an AI-042 audit package
    When the asynchronous export finishes and is downloaded within validity
    Then manifest/checksums identify publication and snapshot versions; ownership, deployments, classification, decisions, evidence, access and finance are included within permission scope, with no connector secrets

  @AS-049 @OPSX @AUD @FIN
  Scenario: Backup and restore preserve lineage
    Given an isolated restore environment and a backup containing registry and financial history exist
    When the documented recovery exercise restores and validates the backup
    Then AI IDs, revisions, relationships, allocations and audit integrity reconcile; recovery meets approved RPO/RTO and records measured results

  @AS-050 @SEC @AUD @EXP @AGT
  Scenario: Retention and legal holds
    Given evidence expiry, temporary imports and chat expiry are due and a legal hold covers selected history
    When the retention job executes
    Then held data is retained with disposition trace; eligible temporary data expires; user-visible references identify lawful disposition without silently rewriting decisions

  @AS-051 @UIX @NFR
  Scenario: Keyboard and responsive usability
    Given a keyboard-only user and supported narrow/desktop viewports
    When they edit a field, map CSV headers, resolve errors and open detail tabs
    Then focus, labels, error announcements and contrast remain usable; wide-table scrolling is contained and colour is not the only state indicator

  @AS-052 @NFR @OPSX @JOB
  Scenario: Capacity, asynchrony and source outage
    Given the approved section-29 reference dataset and a failing provider
    When users browse while long collections and exports run
    Then measured p95 and availability targets are met or explicitly fail acceptance; jobs remain observable and a portal outage does not stop runtime AI services

  @AS-053 @BAS @VER
  Scenario: Complete RFP walkthrough without Jira
    Given two systems, a reusable tool and a shared service have approved test-source coverage
    When the acceptance team walks registration through discovery, access, release, operations, finance, forecast, chat and export
    Then all eight outcomes are demonstrated with no Jira account, API call or repeated manual copying of retrievable technical fields

  @AS-054 @UIX @FIN @AUT
  Scenario: Power BI respects the same scope and calculations
    Given a reporting user has a restricted row/field scope
    When they open the supplied Power BI report and compare portfolio finance
    Then RLS and dataset permissions preserve that scope; periods, currencies, allocations and coverage match the portal; a service identity cannot bypass the caller policy

  @AS-055 @SEC @EVD @OPS
  Scenario: Sensitive content remains at source
    Given a log/evidence URI points to sensitive content and no content-logging profile is approved
    When the collector observes metadata and the user opens evidence
    Then the registry stores minimal metadata/reference; the source enforces its own access and central evidence permission does not grant provider access

  @AS-056 @CON @ACC @FCT @VER
  Scenario: Provider capability qualification
    Given a required provider lacks an API for a desired dimension or returns unsupported forecast scope
    When a connector is configured and qualified in an approved real test scope
    Then the capability matrix and limitation evidence identify that dimension as unsupported; mock success cannot certify live access completeness or pricing

  @AS-057 @API @COL @SEC
  Scenario: Cursor and schema isolation
    Given a caller has a cursor for a permitted filtered schema
    When they change field permission, filter or workspace and reuse the cursor
    Then the service rejects or safely restarts the incompatible cursor and no restricted data or cached results cross scope

  @AS-058 @REU @OPSX @VER
  Scenario: Source package and reuse decision
    Given the source package includes selected VerifyWise modules and a proposed governance-store choice
    When Architecture, procurement and operations review the handoff
    Then module-level reuse, licence obligations, persistence decision, migrations, runbooks and unresolved gates are explicit; inherited code is not claimed to implement this target

  @AS-059 @REG @DEP @GOV
  Scenario: Retirement requires technical disposition
    Given AI-042 has a live PROD endpoint and retained obligations
    When its owner requests retirement
    Then the record enters RETIRING until deactivation/access-removal, cost closure and data disposition evidence satisfy gates; no provider is automatically shut down

  @AS-060 @UIX @NTF @OWN
  Scenario: Calendar scheduling across daylight saving
    Given review due dates are calendar dates in Europe/Bratislava
    When scheduler execution crosses a daylight-saving transition
    Then each review reminder follows the policy-zone date once; UTC occurrence times and displayed local dates remain distinguishable

  @AS-061 @SEC @OPSX @AUT
  Scenario: Deployment environments are isolated
    Given separate governance DEV, TEST and PROD configurations and workload identities exist
    When a test collector or demo-mode request targets production data
    Then network, identity and configuration boundaries deny unauthorized cross-environment access; demonstrations never become live facts
