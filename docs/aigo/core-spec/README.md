# AIGO Core functional specification package

**Target specification, 28 November 2026.** This package describes the complete product requested by the AIGO RFP and subsequent conversation. It is a developer handoff, not a claim that the inherited VerifyWise fork implements these capabilities.

Start with [FUNCTIONAL_SPEC.md](FUNCTIONAL_SPEC.md). It contains 286 numbered requirements covering all eight oversight outcomes, business roles and permissions, lifecycle, screens, configurable columns, CSV mapping, source integrations, access provenance, governance, operations, actual costs, forecasts, chat, exports, security and recovery. Section 30 identifies nine decisions and the owners/gates needed to settle them.

## Contents

| File | Purpose |
| --- | --- |
| [FUNCTIONAL_SPEC.md](FUNCTIONAL_SPEC.md) | Authoritative functional rules, workflows, edge cases, proposed defaults, decision register and delivery criteria |
| [requirements-index.json](requirements-index.json) | Every normative ID, source line and related acceptance-design links |
| [rfp-traceability.csv](rfp-traceability.csv) | 62 formal RFP items and 12 subsequent user requirements mapped to requirement IDs and scenarios |
| [acceptance.feature](acceptance.feature) | 61 positive/negative scenario designs for implementation acceptance |
| [openapi.json](openapi.json) | OpenAPI 3.1 target: 122 paths, 165 operations and 239 schemas, including protocol/discovery routes |
| [API_OPERATIONS.md](API_OPERATIONS.md) | Business/health operation inventory with permissions and input/output types; protocol routes additionally appear in OpenAPI |
| [data-dictionary.json](data-dictionary.json) | 42 primary logical entities, fields, ownership and mutability rules; child objects are embedded schemas |
| [mcp-tools.json](mcp-tools.json) | Eleven read-only tools, strict inputs, independent input/output schema definitions and API mappings |
| [fixtures](fixtures) | Editable fictional registry, CSV and mappings, deployment/access/operational detail, exact-money allocation and driver-forecast examples |
| [VALIDATION.md](VALIDATION.md) | Observed package checks and their limits |
| [validation-results.json](validation-results.json) | Machine-readable mechanical-check result |
| [build_contracts.py](build_contracts.py), [build_handoff.py](build_handoff.py), [validate_spec.py](validate_spec.py) | Dependency-free generators and consistency checks |

## Decisions preserved

- SharePoint supplies the initial CSV; the application subsequently owns maintained registry data.
- AI IDs are permanent. Systems/use cases, reusable tools and shared AI services have separate record types in one registry. Deployment/component native IDs remain traceable without automatically becoming portfolio entries.
- The interface supports typed configurable columns, inline maintenance and a visual CSV mapping/preview/commit workflow.
- APIs collect external evidence; read-only MCP and the configured chat query the same scoped services.
- All eight RFP outcomes remain in scope, including access review, discovery, actual costs, budgets, forecasts and audit export. There is no Jira dependency.
- Dataverse is the RFP governance-store baseline. A custom portal supports the requested grid/import behavior. PostgreSQL is an alternative requiring an explicit architecture decision. Exactly one store is the governance authority.
- VerifyWise is a selective reuse candidate. Section 27 defines keep/adapt/replace criteria and licence review; the full upstream service estate is not an automatic target dependency.

The earlier Core proposal's reduced operational scope and PostgreSQL-only assumption are superseded where they conflict with this package. Existing implementation documentation continues to describe the inherited application, not this target.

## Use as a developer handoff

Read the functional document before using individual schemas. Settle D-01 before production persistence design and qualify source capabilities before claiming complete access or financial coverage. Translate the scenario designs into implementation tests with exact requirement/assertion links; topic-level traceability in this package does not prove full executable coverage. Proposed numeric defaults require the approvals named in D-02.

`openapi.json` is a target interface, not a list of working routes. Permission strings are granular capabilities mapped to the role bundles in section 2; record/field/workspace policy always applies in addition. Money and high-precision quantities use decimal strings. The dictionary is logical: physical Dataverse/PostgreSQL names and indexes are architecture deliverables.

`mcp-tools.json` is a handoff bundle. Each `inputSchema` and `outputSchema` is independently resolvable with its own `$defs`; publish only the selected protocol's permitted tool fields in `tools/list`. `x-*` fields describe the REST adapter, authorization and any serialization needed, not extra model-controlled permissions. The bundle is not an MCP server or a ready-made client configuration.

The fixtures are editable source examples, not an executable mockup or migration for the current application. Preserve stable IDs when modifying labels. `initial-registry.csv` uses UTF-8 BOM and semicolon delimiters to demonstrate detection/mapping. Owner email labels require Entra resolution; their illustrative resolution table grants no real identity. Financial prices are invented solely to produce reproducible calculations.

## Reproduce package checks

From this directory, with Python 3.10 or newer and its standard library:

```sh
python3 build_contracts.py
python3 build_handoff.py
python3 validate_spec.py --write-report
```

Edit source requirements and generator inputs, then regenerate the index/contracts/fixtures; avoid hand-editing generated files without updating their generator. `build_handoff.py` regenerates illustrative fixtures, so preserve custom fixture changes separately before rerunning it.

No dependencies, services or databases need installing. These commands generate and check documentation only. Product/provider/security/performance/recovery acceptance remains to be performed against the implemented system and approved tenant scopes. The private RFP and runtime dependencies are excluded from the distributable package.
