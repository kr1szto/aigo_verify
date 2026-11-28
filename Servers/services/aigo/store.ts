import { z } from "zod";
import { QueryTypes, Transaction } from "sequelize";
import { asyncLocalStorage } from "../../utils/context/context";
import { sequelize } from "../../database/db";
import { Actor, AigoError, Json } from "./domain";
import { projectVisibilitySql } from "../../utils/projectVisibility.utils";
export async function query<T = Json>(
  sql: string,
  replacements: Json,
  transaction?: Transaction,
): Promise<T[]> {
  if (!Number.isSafeInteger(replacements.organizationId) || replacements.organizationId < 1)
    throw new AigoError(403, "Organization context required");
  if (transaction && process.env.RLS_ENFORCEMENT_ENABLED === "true")
    await sequelize.query("SELECT set_config('app.current_org',:organizationId,true)", {
      replacements: { organizationId: String(replacements.organizationId) },
      transaction,
      type: QueryTypes.SELECT,
    });
  return sequelize.query(sql, { replacements, type: QueryTypes.SELECT, transaction }) as Promise<
    T[]
  >;
}
export async function records(
  actor: Actor,
  kind: string,
  transaction?: Transaction,
): Promise<Json[]> {
  const rows = await query(
    `SELECT id,project_id,revision,created_at,updated_at,document FROM aigo_records WHERE organization_id=:organizationId AND kind=:kind ORDER BY created_at DESC`,
    { ...actor, kind },
    transaction,
  );
  return rows.map((row) => ({
    ...row.document,
    id: row.id,
    projectId: row.project_id,
    revision: Number(row.revision),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  }));
}
export async function read(
  actor: Actor,
  kind: string,
  id: string,
  transaction?: Transaction,
  lock = false,
): Promise<Json> {
  if (!z.uuid().safeParse(id).success) throw new AigoError(422, "Invalid record identifier");
  const rows = await query(
    `SELECT id,project_id,revision,document FROM aigo_records WHERE organization_id=:organizationId AND kind=:kind AND id=:id ${lock ? "FOR UPDATE" : ""}`,
    { ...actor, kind, id },
    transaction,
  );
  if (!rows[0]) throw new AigoError(404, "Record not found");
  return {
    ...rows[0].document,
    id: rows[0].id,
    projectId: rows[0].project_id,
    revision: Number(rows[0].revision),
  };
}
export async function put(
  actor: Actor,
  kind: string,
  document: Json,
  transaction: Transaction,
  options: { id?: string; projectId?: number | null; key?: string; revision?: number } = {},
): Promise<Json> {
  let rows: Json[];
  if (options.id) {
    rows = await query(
      `UPDATE aigo_records SET document=CAST(:document AS jsonb),revision=revision+1,updated_at=now() WHERE organization_id=:organizationId AND kind=:kind AND id=:id ${options.revision ? "AND revision=:revision" : ""} RETURNING id,revision`,
      {
        ...actor,
        kind,
        id: options.id,
        document: JSON.stringify(document),
        revision: options.revision,
      },
      transaction,
    );
    if (!rows[0]) throw new AigoError(409, "Record changed; reload before saving");
  } else
    rows = await query(
      `INSERT INTO aigo_records(organization_id,kind,project_id,record_key,document) VALUES(:organizationId,:kind,:projectId,:key,CAST(:document AS jsonb)) RETURNING id,revision`,
      {
        ...actor,
        kind,
        projectId: options.projectId || null,
        key: options.key || null,
        document: JSON.stringify(document),
      },
      transaction,
    );
  return { ...document, id: rows[0].id, revision: Number(rows[0].revision) };
}
export async function audit(
  actor: Actor,
  action: string,
  reason: string,
  before: unknown,
  after: unknown,
  transaction: Transaction,
  projectId?: number,
) {
  await query(
    `INSERT INTO aigo_audit(organization_id,project_id,actor_id,action,reason,before_value,after_value) VALUES(:organizationId,:projectId,:userId,:action,:reason,CAST(:before AS jsonb),CAST(:after AS jsonb)) RETURNING id`,
    {
      ...actor,
      projectId: projectId || null,
      action,
      reason,
      before: JSON.stringify(before ?? null),
      after: JSON.stringify(after ?? null),
    },
    transaction,
  );
}
export async function projects(actor: Actor, transaction?: Transaction): Promise<Json[]> {
  const visible = projectVisibilitySql("p", actor);
  return query(
    `SELECT p.*,COALESCE(u.name || ' ' || u.surname,p.external_owner_name) AS business_owner FROM projects p LEFT JOIN users u ON u.id=p.owner WHERE p.organization_id=:organizationId AND p.aigo_ai_id IS NOT NULL ${visible.sql} ORDER BY p.aigo_ai_id`,
    { ...actor, ...visible.replacements },
    transaction,
  );
}
export function entry(row: Json): Json {
  const metadata = row.aigo_metadata || {};
  return {
    aiId: row.aigo_ai_id,
    projectId: row.id,
    ucId: row.uc_id,
    name: row.project_title,
    purpose: row.description || row.goal || "",
    businessOwner: metadata.businessOwner || row.business_owner || row.external_owner_name || "",
    classification: row.ai_risk_classification || metadata.classification || "Pending",
    lifecycle:
      row.lifecycle_stage === "live"
        ? "Live"
        : row.lifecycle_stage === "retired"
          ? "Retired"
          : row.lifecycle_stage === "in_review"
            ? "Assessment"
            : metadata.phase || "Idea",
    nativeStage: row.lifecycle_stage,
    metadata,
    revision: Number(row.aigo_revision),
    updatedAt: row.last_updated,
    mode: row.is_demo ? "demo" : "live",
  };
}
export async function visibleEntry(
  actor: Actor,
  aiId: string,
  transaction?: Transaction,
): Promise<Json> {
  const row = (await projects(actor, transaction)).find((p) => p.aigo_ai_id === aiId);
  if (!row) throw new AigoError(404, "AI ID not found or inaccessible");
  return row;
}
export async function atomic<T>(work: (transaction: Transaction) => Promise<T>): Promise<T> {
  const current = asyncLocalStorage.getStore()?.transaction;
  return current ? work(current) : sequelize.transaction(work);
}
