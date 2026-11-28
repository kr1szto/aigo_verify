import { Transaction } from "sequelize";
import { entrySchema, AigoError, Actor, Json } from "./domain";
import { atomic, audit, entry, projects, put, query, read, visibleEntry } from "./store";
import { createUseCaseService, updateUseCaseService } from "../useCase.service";
import { sequelize } from "../../database/db";
import { applyLifecycleAction, LIFECYCLE_ENTITIES } from "../../utils/lifecycle.utils";
import { IProjectAttributes } from "../../domain.layer/interfaces/i.project";
import { registryImport } from "./imports";

export async function createEntry(
  actor: Actor,
  body: unknown,
  transaction?: Transaction,
  importId?: string,
): Promise<Json> {
  const input = entrySchema.parse(body);
  const run = async (tx: Transaction) => {
    if (importId)
      await query(
        `SELECT set_config('aigo.import_id',:aiId,true) AS value`,
        { ...actor, aiId: importId },
        tx,
      );
    const created = await createUseCaseService(
      {
        project_title: input.name,
        description: input.purpose,
        goal: input.purpose,
        owner: actor.userId,
        external_owner_name: null,
        external_owner_email: null,
        start_date: new Date(),
        geography: 1,
        members: [],
        framework: [],
      },
      { ...actor, actorRole: actor.role, requireOwner: true },
      tx,
    );
    await query(`SELECT set_config('aigo.import_id','',true) AS value`, actor, tx);
    const rows = await query(
      `UPDATE projects SET aigo_metadata=CAST(:metadata AS jsonb) WHERE organization_id=:organizationId AND id=:id RETURNING *`,
      {
        ...actor,
        id: created.useCase.id,
        metadata: JSON.stringify({ ...input.metadata, businessOwner: input.businessOwner }),
      },
      tx,
    );
    await audit(actor, "registry.create", input.changeReason, null, entry(rows[0]), tx, rows[0].id);
    return entry({ ...rows[0], business_owner: input.businessOwner });
  };
  return transaction ? run(transaction) : atomic(run);
}
export async function updateEntry(
  actor: Actor,
  aiId: string,
  body: unknown,
  revision: number,
  transaction?: Transaction,
): Promise<Json> {
  const input = entrySchema.parse(body);
  const run = async (tx: Transaction) => {
    await query(
      `SELECT id FROM projects WHERE organization_id=:organizationId AND aigo_ai_id=:aiId FOR UPDATE`,
      { ...actor, aiId },
      tx,
    );
    const current = await visibleEntry(actor, aiId, tx);
    if (Number(current.aigo_revision) !== revision)
      throw new AigoError(409, "Registry changed; reload before saving");
    await updateUseCaseService(
      current.id,
      {
        project_title: input.name,
        description: input.purpose,
        goal: input.purpose,
        owner: current.owner,
        external_owner_name: current.owner ? null : input.businessOwner,
        external_owner_email: current.external_owner_email,
      },
      current as IProjectAttributes,
      { ...actor, actorRole: actor.role, requireOwner: true },
      tx,
    );
    const rows = await query(
      `UPDATE projects SET aigo_metadata=CAST(:metadata AS jsonb) WHERE organization_id=:organizationId AND id=:id RETURNING *`,
      {
        ...actor,
        id: current.id,
        metadata: JSON.stringify({ ...input.metadata, businessOwner: input.businessOwner }),
      },
      tx,
    );
    await audit(
      actor,
      "registry.update",
      input.changeReason,
      entry(current),
      entry(rows[0]),
      tx,
      current.id,
    );
    return entry({
      ...rows[0],
      business_owner: current.owner ? current.business_owner : input.businessOwner,
    });
  };
  return transaction ? run(transaction) : atomic(run);
}
export async function lifecycle(
  actor: Actor,
  aiId: string,
  action: "live" | "retire" | "restore",
  reason: string,
  revision: number,
): Promise<Json> {
  if (!reason?.trim()) throw new AigoError(422, "A lifecycle reason is required");
  return atomic(async (tx) => {
    await query(
      `SELECT id FROM projects WHERE organization_id=:organizationId AND aigo_ai_id=:aiId FOR UPDATE`,
      { ...actor, aiId },
      tx,
    );
    const current = await visibleEntry(actor, aiId, tx);
    if (Number(current.aigo_revision) !== revision)
      throw new AigoError(409, "Registry changed; reload before saving");
    if (action === "restore") {
      const rows = await query(
        `UPDATE projects SET lifecycle_stage='planned',retired_at=NULL WHERE organization_id=:organizationId AND id=:id AND lifecycle_stage='retired' RETURNING *`,
        { ...actor, id: current.id },
        tx,
      );
      if (!rows[0]) throw new AigoError(409, "Only retired entries can be restored");
    } else {
      const changed = await applyLifecycleAction(
        LIFECYCLE_ENTITIES.use_case,
        actor.organizationId,
        current.id,
        action === "live" ? "go_live" : "retire",
        { userId: actor.userId, goLiveDate: new Date().toISOString().slice(0, 10) },
        tx,
      );
      if (!changed)
        throw new AigoError(
          409,
          "Lifecycle transition refused; check VerifyWise approval and current stage",
        );
    }
    const after = await visibleEntry(actor, aiId, tx);
    await audit(actor, "registry." + action, reason, entry(current), entry(after), tx, current.id);
    return entry(after);
  });
}
function importedBody(record: Json, old?: Json): Json {
  const metadata = {
    ...(old?.aigo_metadata || {}),
    recordType: record.type === "Approved AI tool" ? "AI_TOOL" : "USE_CASE",
    area: record.area || "",
    productOwner: record.productOwner || "",
    dataScienceOwner: record.dataScience || "",
    internalRisk: ["Low", "Medium", "High", "Critical"].includes(record.risk)
      ? record.risk
      : "Pending",
    phase:
      record.status === "Pilot"
        ? "Pilot"
        : record.status === "Paused"
          ? "Paused"
          : record.status === "Assessment"
            ? "Assessment"
            : "Idea",
    classification: record.classification || "Pending",
    transparency: record.transparency || "Pending",
    role: record.role || "",
    vendor: record.vendor || "",
    flags: record.flags || "",
    externalIdentifiers: {
      ...(old?.aigo_metadata?.externalIdentifiers || {}),
      ...Object.fromEntries(
        ["jiraKey", "confluencePageId", "repositoryId", "pipelineId", "azureResourceId", "related"]
          .filter((key) => record[key])
          .map((key) => [key, String(record[key])]),
      ),
    },
    links: {
      ...(old?.aigo_metadata?.links || {}),
      ...Object.fromEntries(
        Object.entries(record).filter(
          ([key, value]) => key.endsWith("Url") && typeof value === "string" && value,
        ),
      ),
    },
  };
  return {
    name: record.name,
    purpose: record.purpose || "",
    businessOwner: record.businessOwner || "Unresolved imported owner",
    metadata,
    changeReason: "Initial or explicit bulk registry import",
  };
}
export async function previewImport(actor: Actor, payload: Json): Promise<Json> {
  if (typeof payload.text !== "string" || Buffer.byteLength(payload.text) > 10 * 1024 * 1024)
    throw new AigoError(413, "Import exceeds limit");
  const current = await projects(actor);
  const base = current.map((row) => ({
    id: row.aigo_ai_id,
    name: row.project_title,
    purpose: row.description || "",
    businessOwner: row.aigo_metadata?.businessOwner || row.business_owner || "",
    ...row.aigo_metadata,
    type: row.aigo_metadata?.recordType === "AI_TOOL" ? "Approved AI tool" : "Use case",
    risk: row.aigo_metadata?.internalRisk || "Pending",
    status: row.aigo_metadata?.phase || "Idea",
    dataScience: row.aigo_metadata?.dataScienceOwner || "",
  }));
  let preview;
  try {
    preview = registryImport({ text: payload.text, ...payload }, base);
  } catch (error) {
    throw new AigoError(422, (error as Error).message);
  }
  if (preview.records.length > 20000) throw new AigoError(413, "Too many registry rows");
  const proposed = preview.records.filter((r: Json) =>
    preview.changes.some((c: Json) => c.id === r.id && c.type !== "absent"),
  );
  for (const record of proposed)
    entrySchema.parse(
      importedBody(
        record,
        current.find((row) => row.aigo_ai_id === record.id),
      ),
    );
  return atomic((tx) =>
    put(
      actor,
      "import",
      {
        preview,
        proposed,
        base: current.map((row) => ({ id: row.id, revision: Number(row.aigo_revision) })),
        expiresAt: new Date(Date.now() + 86400000).toISOString(),
        committed: false,
      },
      tx,
    ),
  );
}
export async function commitImport(actor: Actor, id: string): Promise<Json> {
  return atomic(async (tx) => {
    await query(`SELECT pg_advisory_xact_lock(8466,:organizationId) AS lock`, actor, tx);
    const staged = await read(actor, "import", id, tx, true);
    if (staged.committed) return staged.result;
    if (Date.parse(staged.expiresAt) < Date.now())
      throw new AigoError(409, "Import preview expired");
    const current = await projects(actor, tx);
    if (
      JSON.stringify(
        current.map((row) => ({ id: row.id, revision: Number(row.aigo_revision) })),
      ) !== JSON.stringify(staged.base)
    )
      throw new AigoError(409, "Registry changed; preview the import again");
    const result = [];
    for (const record of staged.proposed) {
      const old = current.find((row) => row.aigo_ai_id === record.id);
      const body = importedBody(record, old);
      result.push(
        old
          ? await updateEntry(actor, record.id, body, Number(old.aigo_revision), tx)
          : await createEntry(actor, body, tx, record.id),
      );
    }
    await put(
      actor,
      "import",
      { ...staged, committed: true, result: { count: result.length } },
      tx,
      { id },
    );
    return { count: result.length };
  });
}
export { sequelize };
