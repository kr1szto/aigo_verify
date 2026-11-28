import { Actor, attention, freshness, Json, AigoError } from "./domain";
import { entry, projects, records, visibleEntry, query } from "./store";
import { financialView } from "./finance";
import { publicConnection } from "./sources";
export async function portfolio(actor: Actor, filters: Json = {}): Promise<Json> {
  const entries = (await projects(actor)).map(entry),
    connections = await records(actor, "connection"),
    allMappings = await records(actor, "mapping");
  const rows = entries
    .map((e): Json => {
      const mappings = allMappings
        .filter((m) => m.aiId === e.aiId && m.active !== false)
        .map((m) => ({
          ...m,
          freshness: freshness(m, connections.find((c) => c.id === m.connectionId)?.staleHours),
        }));
      return { ...e, mappings, attention: attention(e, mappings, connections) };
    })
    .filter(
      (e) =>
        (!filters.search ||
          JSON.stringify(e).toLowerCase().includes(String(filters.search).toLowerCase())) &&
        (!filters.lifecycle || e.lifecycle === filters.lifecycle) &&
        (!filters.recordType || e.metadata.recordType === filters.recordType) &&
        (!filters.attention || e.attention.length > 0),
    );
  return {
    entries: rows,
    counts: {
      total: rows.length,
      live: rows.filter((e) => e.lifecycle === "Live").length,
      retired: rows.filter((e) => e.lifecycle === "Retired").length,
      attention: rows.filter((e) => e.attention.length).length,
    },
    generatedAt: new Date().toISOString(),
  };
}
export async function detail(actor: Actor, aiId: string): Promise<Json> {
  const row = await visibleEntry(actor, aiId);
  const mappings = (await records(actor, "mapping")).filter((m) => m.aiId === aiId),
    snapshots = (await records(actor, "snapshot")).filter((s) => s.aiId === aiId);
  return {
    ...entry(row),
    mappings,
    evidence: mappings.map((m) => snapshots.find((s) => s.mappingId === m.id)).filter(Boolean),
    costs: await financialView(actor, undefined, aiId),
    history: await query(
      "SELECT id,action,reason,before_value,after_value,created_at FROM aigo_audit WHERE organization_id=:organizationId AND project_id=:projectId ORDER BY created_at DESC LIMIT 200",
      { ...actor, projectId: row.id },
    ),
  };
}
export async function connectionsView(actor: Actor): Promise<Json> {
  return {
    connections: (await records(actor, "connection")).map(publicConnection),
    runs: await records(actor, "run"),
    rules: await records(actor, "rule"),
  };
}
export const readTools = [
  {
    name: "aigo_search_registry",
    description: "Search accessible registry entries by AI ID or text.",
  },
  {
    name: "aigo_get_entry",
    description: "Get one accessible entry, evidence, costs and audit history by AI ID.",
  },
  { name: "aigo_get_portfolio", description: "Get accessible portfolio and counts." },
  {
    name: "aigo_get_evidence",
    description: "Get latest mapped evidence with provenance and timestamps.",
  },
  {
    name: "aigo_get_costs",
    description: "Get exact decimal costs by currency for a billing period and optional AI ID.",
  },
  { name: "aigo_get_attention", description: "Get entries requiring attention." },
  { name: "aigo_get_history", description: "Get registry change history by AI ID." },
];
export async function callReadTool(actor: Actor, name: string, args: Json): Promise<Json> {
  switch (name) {
    case "aigo_search_registry":
      return portfolio(actor, { search: args.search });
    case "aigo_get_portfolio":
      return portfolio(actor);
    case "aigo_get_attention":
      return portfolio(actor, { attention: true });
    case "aigo_get_entry":
      return detail(actor, String(args.aiId));
    case "aigo_get_evidence": {
      const d = await detail(actor, String(args.aiId));
      return { aiId: d.aiId, mappings: d.mappings, evidence: d.evidence };
    }
    case "aigo_get_history": {
      const d = await detail(actor, String(args.aiId));
      return { aiId: d.aiId, history: d.history };
    }
    case "aigo_get_costs":
      if (args.aiId) await visibleEntry(actor, String(args.aiId));
      return financialView(actor, args.period, args.aiId);
    default:
      throw new AigoError(404, "Unknown read-only tool");
  }
}
