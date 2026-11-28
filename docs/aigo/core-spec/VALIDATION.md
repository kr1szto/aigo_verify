# Specification package validation

Date: 28 November 2026. Outcome: **PASS for the mechanical checks described below.** See `validation-results.json` for current counts.

The dependency-free validator checks unique normative IDs, requirement-index source lines, all 62 formal RFP items and 12 conversation trace rows, acceptance scenario references, local contract references, unique API operations and parameters, declared path parameters, permission metadata, update preconditions, replay protection, eleven read-only MCP tools and their API-argument mappings.

It checks positive registry/detail/mapping/forecast examples against the schema vocabulary they use and checks negative examples for missing explicit volume, missing token inputs, missing mapping field IDs and invalid ignored-column bindings. The included evaluator is deliberately limited; this is not full OpenAPI or JSON Schema conformance certification.

Independent exact-decimal reference calculations reproduce the illustrative source totals, direct/shared allocation, deterministic signed micro-unit residue, unit economics, half-even normalization, three workload forecasts and MTD inclusion once. These verify specification examples, not a production finance implementation.

**Not run:** application behavior, real providers, Entra policies, Dataverse/PostgreSQL publication atomicity, MCP client interoperability, model quality, financial source accuracy, licence entitlement, UI accessibility, penetration testing, load tests or backup/restore. The 61 Gherkin scenarios are test designs and have not passed against an application. Traceability provides topic-level navigation; implementers must refine it into assertion-level executable coverage.

No source dependencies were installed, application services started or external business records changed for this documentation task. Architecture decisions, proposed operating defaults and production qualification remain explicitly gated in the functional specification.
