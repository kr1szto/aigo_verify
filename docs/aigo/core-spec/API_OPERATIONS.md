# Target REST operation inventory

These operations describe the complete target, not the current fork. Permissions also require current workspace/record/field scope. Strong If-Match and idempotency semantics are defined in the functional specification.

| Operation | Permission | Input | Result | Revision |
| --- | --- | --- | --- | --- |
| `GET /me` | `session.read` | — | Me | — |
| `GET /configuration` | `configuration.read` | — | Configuration | — |
| `PATCH /configuration` | `configuration.manage` | ConfigurationInput | Configuration | If-Match |
| `GET /portfolio` | `registry.read` | — | PortfolioSummary | — |
| `GET /registry/records` | `registry.read` | — | RegistryRecord | — |
| `POST /registry/records` | `registry.create` | RecordCreate | RegistryRecord | — |
| `GET /registry/records/{aiId}` | `registry.read` | — | RegistryRecord | — |
| `PATCH /registry/records/{aiId}` | `registry.edit` | RecordPatch | RegistryRecord | If-Match |
| `POST /registry/bulk-edits` | `registry.edit` | BulkEditInput | 202 job → CollectionRun | — |
| `POST /registry/records/{aiId}/transitions` | `registry.transition` | TransitionInput | RegistryRecord | If-Match |
| `POST /registry/records/{aiId}/pause` | `registry.transition` | PauseInput | RegistryRecord | If-Match |
| `POST /registry/records/{aiId}/restore` | `registry.transition` | ReasonInput | RegistryRecord | If-Match |
| `POST /registry/records/{aiId}/type-conversion-preview` | `schema.manage` | TypeConversionInput | PreviewResult | If-Match |
| `POST /registry/records/{aiId}/type-conversion-commit` | `schema.manage` | CommitPreviewInput | RegistryRecord | If-Match |
| `GET /registry/records/{aiId}/ownership` | `registry.read` | — | OwnershipAssignment | — |
| `POST /registry/records/{aiId}/ownership` | `ownership.manage` | OwnershipInput | OwnershipAssignment | — |
| `PATCH /ownership/{id}` | `ownership.manage` | OwnershipInput | OwnershipAssignment | If-Match |
| `GET /relationships` | `registry.read` | — | RegistryRelationship | — |
| `POST /relationships` | `mapping.manage` | RelationshipInput | RegistryRelationship | — |
| `POST /relationships/{id}/deactivate` | `mapping.manage` | ReasonInput | RegistryRelationship | If-Match |
| `GET /fields` | `schema.read` | — | FieldDefinition | — |
| `POST /fields` | `schema.manage` | FieldCreate | FieldDefinition | — |
| `PATCH /fields/{id}` | `schema.manage` | FieldPatch | FieldDefinition | If-Match |
| `POST /fields/{id}/archive` | `schema.manage` | ReasonInput | FieldDefinition | If-Match |
| `POST /fields/{id}/restore` | `schema.manage` | ReasonInput | FieldDefinition | If-Match |
| `POST /fields/{id}/conversion-preview` | `schema.manage` | FieldConversionInput | PreviewResult | If-Match |
| `POST /fields/{id}/conversion-commit` | `schema.manage` | CommitPreviewInput | 202 job → FieldDefinition | If-Match |
| `GET /views` | `registry.read` | — | SavedView | — |
| `POST /views` | `view.manage` | SavedViewInput | SavedView | — |
| `PATCH /views/{id}` | `view.manage` | SavedViewInput | SavedView | If-Match |
| `POST /views/{id}/archive` | `view.manage` | ReasonInput | SavedView | If-Match |
| `POST /imports` | `import.manage` | ImportUpload | ImportBatch | — |
| `GET /imports/{id}` | `import.manage` | — | ImportBatch | — |
| `POST /imports/{id}/preview` | `import.manage` | ImportPreviewInput | 202 job → PreviewResult | If-Match |
| `POST /imports/{id}/commit` | `import.manage` | CommitPreviewInput | 202 job → ImportBatch | If-Match |
| `POST /imports/{id}/discard` | `import.manage` | ReasonInput | ImportBatch | If-Match |
| `GET /import-profiles` | `import.manage` | — | MappingProfile | — |
| `POST /import-profiles` | `import.manage` | ProfileInput | MappingProfile | — |
| `PATCH /import-profiles/{id}` | `import.manage` | ProfileInput | MappingProfile | If-Match |
| `GET /deployments` | `registry.read` | — | Deployment | — |
| `POST /deployments` | `deployment.manage` | DeploymentInput | Deployment | — |
| `GET /deployments/{id}` | `registry.read` | — | Deployment | — |
| `PATCH /deployments/{id}` | `deployment.manage` | DeploymentInput | Deployment | If-Match |
| `GET /assets` | `evidence.read` | — | TechnicalAsset | — |
| `GET /assets/{id}` | `evidence.read` | — | TechnicalAsset | — |
| `GET /mappings` | `mapping.read` | — | SourceMapping | — |
| `POST /mappings` | `mapping.manage` | MappingInput | SourceMapping | — |
| `PATCH /mappings/{id}` | `mapping.manage` | MappingInput | SourceMapping | If-Match |
| `POST /mappings/{id}/deactivate` | `mapping.manage` | ReasonInput | SourceMapping | If-Match |
| `GET /connections` | `connection.manage` | — | Connection | — |
| `POST /connections` | `connection.manage` | ConnectionInput | Connection | — |
| `GET /connections/{id}` | `connection.manage` | — | Connection | — |
| `PATCH /connections/{id}` | `connection.manage` | ConnectionInput | Connection | If-Match |
| `POST /connections/{id}/test` | `connection.manage` | ReasonInput | 202 job → CollectionRun | If-Match |
| `POST /connections/{id}/collect` | `collection.trigger` | ReasonInput | 202 job → CollectionRun | If-Match |
| `GET /connections/{id}/capabilities` | `connection.manage` | — | CapabilityProfile | — |
| `GET /runs` | `operations.manage` | — | CollectionRun | — |
| `GET /jobs/{id}` | `job.read_own` | — | CollectionRun | — |
| `POST /jobs/{id}/cancel` | `job.cancel_own` | ReasonInput | 202 job → CollectionRun | If-Match |
| `GET /runs/{id}` | `operations.manage` | — | CollectionRun | — |
| `POST /runs/{id}/cancel` | `operations.manage` | ReasonInput | 202 job → CollectionRun | If-Match |
| `POST /runs/{id}/retry` | `operations.manage` | ReasonInput | 202 job → CollectionRun | If-Match |
| `GET /registry/records/{aiId}/access` | `access.read` | — | AccessSnapshot | — |
| `GET /access-reviews` | `access.review` | — | AccessReview | — |
| `POST /access-reviews` | `access.review` | AccessReviewInput | AccessReview | — |
| `GET /access-reviews/{id}` | `access.review` | — | AccessReview | — |
| `PATCH /access-reviews/{id}/dispositions` | `access.review` | AccessDispositionInput | AccessReview | If-Match |
| `POST /access-reviews/{id}/complete` | `access.review` | ReasonInput | AccessReview | If-Match |
| `GET /registry/records/{aiId}/operations` | `operations.read` | — | OperationsView | — |
| `GET /evidence` | `evidence.read` | — | EvidenceReference | — |
| `POST /evidence` | `evidence.manage` | EvidenceInput | EvidenceReference | — |
| `GET /evidence/{id}` | `evidence.read` | — | EvidenceReference | — |
| `PATCH /evidence/{id}` | `evidence.manage` | EvidenceInput | EvidenceReference | If-Match |
| `GET /assessments` | `assessment.read` | — | Assessment | — |
| `POST /assessments` | `assessment.manage` | AssessmentInput | Assessment | — |
| `GET /assessments/{id}` | `assessment.read` | — | Assessment | — |
| `PATCH /assessments/{id}` | `assessment.manage` | AssessmentInput | Assessment | If-Match |
| `GET /risks` | `risk.read` | — | Risk | — |
| `POST /risks` | `risk.manage` | RiskInput | Risk | — |
| `GET /risks/{id}` | `risk.read` | — | Risk | — |
| `PATCH /risks/{id}` | `risk.manage` | RiskInput | Risk | If-Match |
| `GET /controls` | `control.read` | — | Control | — |
| `POST /controls` | `control.manage` | ControlInput | Control | — |
| `GET /controls/{id}` | `control.read` | — | Control | — |
| `PATCH /controls/{id}` | `control.manage` | ControlInput | Control | If-Match |
| `GET /incidents` | `incident.read` | — | IncidentReference | — |
| `POST /incidents` | `incident.manage` | IncidentInput | IncidentReference | — |
| `GET /incidents/{id}` | `incident.read` | — | IncidentReference | — |
| `PATCH /incidents/{id}` | `incident.manage` | IncidentInput | IncidentReference | If-Match |
| `GET /actions` | `action.read` | — | CorrectiveAction | — |
| `POST /actions` | `action.manage` | ActionInput | CorrectiveAction | — |
| `GET /actions/{id}` | `action.read` | — | CorrectiveAction | — |
| `PATCH /actions/{id}` | `action.manage` | ActionInput | CorrectiveAction | If-Match |
| `POST /evidence/{id}/verify` | `evidence.manage` | ReasonInput | 202 job → EvidenceReference | If-Match |
| `POST /assessments/{id}/complete` | `assessment.manage` | ReasonInput | Assessment | If-Match |
| `POST /risks/{id}/accept` | `risk.accept` | ReviewInput | Decision | If-Match |
| `GET /reviews` | `decision.read` | — | Decision | — |
| `POST /reviews` | `decision.request` | ReviewInput | Decision | — |
| `GET /reviews/{id}` | `decision.read` | — | Decision | — |
| `POST /reviews/{id}/submit` | `decision.request` | ReasonInput | Decision | If-Match |
| `POST /reviews/{id}/decide` | `decision.approve` | DecisionInput | Decision | If-Match |
| `POST /reviews/{id}/withdraw` | `decision.request` | ReasonInput | Decision | If-Match |
| `GET /readiness/{aiId}` | `registry.read` | — | ReadinessResult | — |
| `GET /findings` | `finding.read` | — | Finding | — |
| `GET /findings/{id}` | `finding.read` | — | Finding | — |
| `PATCH /findings/{id}` | `finding.manage` | FindingUpdate | Finding | If-Match |
| `GET /exceptions` | `exception.read` | — | Exception | — |
| `POST /exceptions` | `exception.request` | ExceptionInput | Exception | — |
| `GET /exceptions/{id}` | `exception.read` | — | Exception | — |
| `POST /exceptions/{id}/decide` | `exception.approve` | DecisionInput | Exception | If-Match |
| `POST /exceptions/{id}/revoke` | `exception.approve` | ReasonInput | Exception | If-Match |
| `GET /billing/datasets` | `finance.manage` | — | BillingDataset | — |
| `POST /billing/datasets` | `finance.manage` | BillingDatasetInput | BillingDataset | — |
| `PATCH /billing/datasets/{id}` | `finance.manage` | BillingDatasetInput | BillingDataset | If-Match |
| `GET /billing/publications` | `finance.read` | — | CostPublication | — |
| `POST /billing/publications` | `finance.collect` | CostPublicationInput | 202 job → CostPublication | — |
| `GET /billing/publications/{id}` | `finance.read` | — | CostPublication | — |
| `POST /billing/publications/{id}/close` | `finance.close` | FinancialConfirmation | CostPublication | If-Match |
| `POST /billing/publications/{id}/correct` | `finance.close` | CostCorrectionInput | 202 job → CostPublication | If-Match |
| `GET /costs` | `finance.read` | — | CostView | — |
| `GET /billing/allocations` | `finance.read` | — | CostAllocation | — |
| `GET /allocation-rules` | `finance.read` | — | AllocationRule | — |
| `POST /allocation-rules` | `finance.allocate` | AllocationRuleInput | AllocationRule | — |
| `GET /allocation-rules/{id}` | `finance.read` | — | AllocationRule | — |
| `PATCH /allocation-rules/{id}` | `finance.allocate` | AllocationRuleInput | AllocationRule | If-Match |
| `GET /budgets` | `finance.read` | — | Budget | — |
| `POST /budgets` | `finance.budget` | BudgetInput | Budget | — |
| `GET /budgets/{id}` | `finance.read` | — | Budget | — |
| `PATCH /budgets/{id}` | `finance.budget` | BudgetInput | Budget | If-Match |
| `GET /forecast-scenarios` | `finance.read` | — | ForecastScenario | — |
| `POST /forecast-scenarios` | `finance.forecast` | ScenarioInput | ForecastScenario | — |
| `GET /forecast-scenarios/{id}` | `finance.read` | — | ForecastScenario | — |
| `PATCH /forecast-scenarios/{id}` | `finance.forecast` | ScenarioInput | ForecastScenario | If-Match |
| `POST /allocation-rules/{id}/recalculate` | `finance.allocate` | ReasonInput | 202 job → CostPublication | If-Match |
| `POST /forecast-scenarios/{id}/calculate` | `finance.forecast` | ReasonInput | 202 job → ForecastVersion | If-Match |
| `POST /forecast-scenarios/{id}/publish` | `finance.forecast` | ReasonInput | ForecastVersion | If-Match |
| `GET /forecasts` | `finance.read` | — | ForecastVersion | — |
| `GET /forecasts/{id}` | `finance.read` | — | ForecastVersion | — |
| `GET /unit-metrics` | `finance.read` | — | UnitMetric | — |
| `POST /unit-metrics` | `finance.forecast` | UnitMetricInput | UnitMetric | — |
| `GET /audit` | `audit.read` | — | AuditEvent | — |
| `GET /notifications` | `notification.read` | — | Notification | — |
| `POST /notifications/{id}/acknowledge` | `notification.read` | ReasonInput | Notification | If-Match |
| `POST /exports` | `export.create` | ExportInput | 202 job → ExportJob | — |
| `GET /exports/{id}` | `export.read` | — | ExportJob | — |
| `GET /exports/{id}/download` | `export.read` | — | ExportJob | — |
| `GET /retention` | `retention.manage` | — | RetentionPolicy | — |
| `PATCH /retention` | `retention.manage` | RetentionInput | RetentionPolicy | If-Match |
| `GET /legal-holds` | `retention.manage` | — | LegalHold | — |
| `POST /legal-holds` | `retention.manage` | LegalHoldInput | LegalHold | — |
| `POST /legal-holds/{id}/release` | `retention.manage` | ReasonInput | LegalHold | If-Match |
| `GET /reporting/definitions` | `reporting.read` | — | SavedView | — |
| `GET /reporting/datasets/{id}` | `reporting.read` | — | PortfolioSummary | — |
| `GET /chat/conversations` | `chat.use` | — | Conversation | — |
| `POST /chat/conversations` | `chat.use` | ConversationInput | Conversation | — |
| `GET /chat/conversations/{id}` | `chat.use` | — | Conversation | — |
| `POST /chat/conversations/{id}/messages` | `chat.use` | ChatInput | 202 job → ChatMessage | — |
| `GET /chat/messages/{id}` | `chat.use` | — | ChatMessage | — |
| `POST /chat/messages/{id}/cancel` | `chat.use` | ReasonInput | 202 job → ChatMessage | If-Match |
| `GET /health/live` | `public` | — | Health | — |
| `GET /health/ready` | `public` | — | Health | — |

MCP and public metadata/health exceptions are additionally declared in `openapi.json`.
