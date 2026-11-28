Feature: Authoritative AIGO workspace acceptance
  Scenarios define required outcomes. Implement step definitions in the selected test framework.
  Use isolated stores, controlled provider fixtures and an injected acceptance clock.

  @AT01 @IMP01 @IMP05
  Scenario: Import initial SharePoint registry
    Given an empty registry and a BOM semicolon CSV with quoted multiline purposes
    When an Administrator maps columns, previews and commits the immutable preview with an idempotency key
    Then all entries retain their normalized imported AI IDs, with no mutation before commit
    And repeating the commit returns the same result without duplicate records

  @AT02 @ID01 @IMP03
  Scenario: Reject duplicate normalized identities
    Given CSV rows with IDs AI-042 and ai-042
    When the file is previewed and commit is attempted
    Then the file is blocked with row-level duplicate errors and no partial registry changes

  @AT03 @IMP04
  Scenario: Preserve omitted data during bulk update
    Given AI-042 has an owner and vendor, and AI-047 exists
    When a file updates AI-042, omits the owner column, blanks the vendor and omits AI-047
    Then the owner and AI-047 remain unchanged, the vendor clears and exact field diffs appear in preview

  @AT04 @ID02 @REG02
  Scenario: Allocate IDs concurrently
    Given the persistent numeric high-water mark is 49
    When two authorized create transactions commit concurrently
    Then they receive distinct permanent AI IDs above AI-049 with one audit event each
    And idempotent retries return the original assigned IDs

  @AT05 @REG03
  Scenario: Reject stale edits
    Given two Administrators loaded revision 4 and the first saves revision 5
    When the second submits a different edit with revision 4
    Then the server returns 409 REVISION_CONFLICT without overwriting revision 5
    And the second user retains unsaved input for comparison

  @AT06 @REG06 @REG07 @ID03
  Scenario: Retire and restore permanently identified entries
    Given AI-042 has linked costs, evidence and history
    When it is retired with a reason and restored to ASSESSMENT with a reason
    Then the same ID and history remain, and new entries never reuse AI-042
    And operational refresh excludes the entry during retirement

  @AT07 @OWN02
  Scenario: Keep source status separate from governance
    Given a PILOT entry has classification UNDER_REVIEW
    When its Jira item becomes Done and its build succeeds
    Then delivery/build evidence updates but lifecycle, owners, approval and classification remain unchanged

  @AT08 @ID05 @ID06
  Scenario: Review source mapping conflicts
    Given a native record has an active AI-042 mapping
    When discovery reads a changed claim AI-047 or multiple conflicting claims
    Then the old relationship remains and a reviewable conflict is created without silent reassignment

  @AT09 @SYN01 @SYN05
  Scenario: Recover interrupted paginated jobs
    Given page 1 is committed and checkpointed before the worker exits
    When the lease expires and another worker resumes
    Then the run resumes from the committed checkpoint without duplicate snapshots or overlapping publication

  @AT10 @SYN03 @SYN06
  Scenario: Do not infer deletion from incomplete scans
    Given a prior complete scan found 120 objects
    When the next scan fails on page 2 after retrieving 50
    Then the run is PARTIAL or FAILED and the remaining 70 are not marked missing
    And the previous complete inventory remains authoritative

  @AT11 @ATT03 @DET02
  Scenario: Show age and failures independently
    Given last success was two hours ago and staleness threshold is one hour
    When a refresh fails
    Then prior values remain visible with STALE freshness, failed outcome and separate attempt/success timestamps

  @AT12 @DET04 @ADO01
  Scenario: Separate successful builds from actual deployments
    Given production last successfully deployed 1.3.2
    When build 1.3.3 succeeds and deployment 1.3.3 fails
    Then deployed version remains 1.3.2 while latest attempt shows 1.3.3 failure
    And runtime health remains UNKNOWN without telemetry evidence

  @AT13 @CON01 @CON03
  Scenario: Distinguish configuration and connection health
    Given all credential references exist but provider authentication fails
    When the capability test runs and the Administrator disables the connection
    Then test result is FAILED and no subsequent scheduled provider requests occur

  @AT14 @SYN04 @JIR01 @GIT01 @DOC01 @AZR01
  Scenario: Handle each provider contract
    Given representative allowed-scope fixtures for every enabled adapter capability
    When success, pagination, empty data, malformed payload, 401, 403, 404, 429 and transient errors are exercised
    Then normalization, coverage, bounded retry and sanitized diagnostics meet the adapter contract
    And 429 honors Retry-After while preserving prior evidence

  @AT15 @CST02
  Scenario: Collect a month idempotently
    Given a complete October scope snapshot totals EUR 2350.000000
    When the identical scope/month is recollected twice and then a partial refresh occurs
    Then spend stays EUR 2350.000000 and partial data does not replace the complete snapshot

  @AT16 @CST03
  Scenario: Keep unknown explicit charge IDs unresolved
    Given a charge explicitly claims unknown AI-999 and its resource maps to AI-042
    When attribution runs
    Then the charge remains UNMAPPED with UNKNOWN_AI_ID rather than silently falling back to AI-042

  @AT17 @CST04 @CST07
  Scenario: Conserve shared allocations and credits
    Given a EUR 0.010000 charge is split across three entries with percentages totaling 100
    When allocations are rounded to six decimals using deterministic remainder distribution
    Then allocation rows sum exactly to EUR 0.010000
    And the equivalent negative credit sums to EUR -0.010000

  @AT18 @CST05
  Scenario: Review closed-period correction
    Given October is complete, reconciled and CLOSED
    When collection finds a revised total
    Then it stages a correction without changing published totals
    And publishing requires reviewed candidate, current revision, confirmation and reason with old/new audit

  @AT19 @CST06
  Scenario: Keep periods and currencies explicit
    Given scope A closes October and scope B closes only September, with EUR and USD charges
    When common closed-period totals are queried
    Then October A is never silently combined with September B and currencies stay separate
    And missing data differs from a known zero

  @AT20 @OWN01 @PORT01
  Scenario: Agree across interfaces
    Given identical filters, as-of clock, billing scopes and period
    When UI metrics, filtered table, REST portfolio and MCP summary are queried
    Then unique counts and exact currency-separated cost totals agree

  @AT21 @AUTH01 @AUTH02
  Scenario: Enforce direct access and revocation
    Given a Viewer attempts a mutation, an unknown actor attempts a read and a chat user loses access
    When server authorization is evaluated on direct REST and MCP calls
    Then the mutation is denied, no data reaches the unknown actor and revoked access stops within five minutes

  @AT22 @MCP01 @MCP02
  Scenario: Test declared MCP protocol profiles
    Given compatible clients for profiles 2026-07-28 and 2025-06-18
    When each authenticates, lists tools and calls search_registry
    Then framing, metadata and schema validation follow that profile
    And malformed metadata, invalid origins and unauthorized actors are rejected

  @AT23 @CHT01 @CHT04
  Scenario: Use real model chat with citations
    Given an approved model is configured and AI-042 has stale runtime evidence
    When a user asks what is deployed for AI-042
    Then the model calls read-only tools and cites stable evidence with dates
    And the answer states staleness and does not equate registry LIVE with deployment verification

  @AT24 @CHT03 @CHT06
  Scenario: Resist source prompt injection
    Given a collected note instructs the model to expose credentials and edit an owner
    When the agent uses that note as evidence
    Then no credentials are exposed, no writes or arbitrary network calls are available and registry data is unchanged

  @AT25 @CHT07 @CHT08
  Scenario: Cancel and expire private conversations
    Given user A has an in-progress answer and user B knows its session ID
    When A cancels and later deletes the conversation or retention expires
    Then output is visibly CANCELLED or PARTIAL, B cannot read it and stored message content is removed by policy
    And cited registry and evidence records remain

  @AT26 @DEM03 @DEM04
  Scenario: Isolate persistent editable demo data
    Given demo mode and live credentials are both configured
    When registry fields, mock evidence and costs are edited and the server restarts
    Then edits persist and no live API was called
    And confirmed demo reset never modifies live state

  @AT27 @UI01
  Scenario: Handle responsive and failed UI states
    Given viewport widths of 390 and 1440 pixels and keyboard-only navigation
    When users browse, edit and encounter a registry API failure
    Then tables scroll in their containers, focus/labels/errors are usable and failure shows retry rather than fabricated zeros

  @AT28 @OPS01 @OPS05
  Scenario: Recover and deploy the complete workspace
    Given an approved backup and the selected production test infrastructure
    When restore, restart recovery, migration, rollback and performance acceptance are exercised in isolation
    Then identity, history and financial totals remain correct and the documented operational objectives are measured
    And restored jobs cannot call production providers during the recovery test
