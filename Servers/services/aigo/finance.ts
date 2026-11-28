import { Actor, AigoError, allocate, decimal, Json, micro, totals } from "./domain";
import { atomic, audit, entry, projects, put, query, records } from "./store";
import { readRows } from "./imports";
export async function publishCosts(actor: Actor, input: Json): Promise<Json> {
  const { scope, period, asOf, closed = false, complete = true, reason = "API collection" } = input;
  if (
    typeof scope !== "string" ||
    !scope.trim() ||
    !/^\d{4}-(0[1-9]|1[0-2])$/.test(period || "") ||
    !/^\d{4}-\d{2}-\d{2}$/.test(asOf || "") ||
    !Number.isFinite(Date.parse(asOf)) ||
    new Date(asOf).toISOString().slice(0, 10) !== asOf ||
    !asOf.startsWith(period) ||
    typeof closed !== "boolean" ||
    typeof complete !== "boolean"
  )
    throw new AigoError(422, "Provide one valid billing month, scope and as-of date");
  let raw;
  try {
    raw =
      input.rows ||
      readRows({ text: input.text, format: input.format, delimiter: input.delimiter });
  } catch (error) {
    throw new AigoError(422, (error as Error).message);
  }
  if (!Array.isArray(raw) || !raw.length || raw.length > 25000)
    throw new AigoError(422, "Provide a non-empty complete cost snapshot");
  const entries = (await projects(actor)).map(entry),
    mappings = await records(actor, "mapping"),
    rules = await records(actor, "rule");
  const charges = raw.map((r: Json, index: number) => {
    const native = Object.fromEntries(
      Object.entries(r).map(([k, v]) => [
        k.toLowerCase().replace(/[^a-z]/g, ""),
        String(v ?? "").trim(),
      ]),
    );
    const amount = decimal(micro(native.amount)),
      currency = native.currency?.toUpperCase();
    if (!/^[A-Z]{3}$/.test(currency || "")) throw new AigoError(422, "Invalid billing currency");
    if (native.period && native.period !== period)
      throw new AigoError(422, "Rows must belong to one billing month");
    const explicit = (native.aiid || "").toUpperCase(),
      resourceId = native.resourceid || "";
    const candidates = [
      ...new Set(
        mappings
          .filter(
            (m) =>
              m.provider === "azure" &&
              m.nativeId.toLowerCase() === resourceId.toLowerCase() &&
              m.active !== false,
          )
          .map((m) => m.aiId),
      ),
    ];
    let aiId = entries.some((e) => e.aiId === explicit)
      ? explicit
      : !explicit && candidates.length === 1
        ? candidates[0]
        : null;
    let conflict =
      explicit && !aiId
        ? "UNKNOWN_AI_ID"
        : explicit && candidates.length === 1 && candidates[0] !== explicit
          ? "ATTRIBUTION_CONFLICT"
          : "";
    if (conflict) aiId = null;
    let allocation: Json[];
    const rule = rules.find(
      (r) =>
        r.resourceId.toLowerCase() === resourceId.toLowerCase() &&
        r.scope === scope &&
        r.from <= period &&
        (!r.to || r.to >= period),
    );
    if (!explicit && rule) {
      allocation = allocate(amount, rule.shares);
    } else
      allocation = [
        {
          aiId,
          amount,
          attribution: aiId
            ? native.attribution?.toLowerCase() === "shared"
              ? "shared"
              : "direct"
            : "unmapped",
        },
      ];
    if (native.attribution?.toLowerCase() === "unmapped")
      allocation = [{ aiId: null, amount, attribution: "unmapped" }];
    return {
      sourceKey: native.sourcekey || String(index),
      resourceId,
      amount,
      currency,
      rawAiId: explicit || null,
      reason: conflict,
      allocation,
    };
  });
  if (new Set(charges.map((c) => c.sourceKey)).size !== charges.length)
    throw new AigoError(422, "Duplicate billing source key");
  const scopes = (await records(actor, "cost")).map((s) =>
    String(s.scope).toLowerCase().replace(/\/$/, ""),
  );
  const normalizedScope = scope.toLowerCase().replace(/\/$/, "");
  if (
    normalizedScope.startsWith("/subscriptions/") &&
    scopes.some(
      (s) =>
        s !== normalizedScope &&
        (s.startsWith(normalizedScope + "/") || normalizedScope.startsWith(s + "/")),
    )
  )
    throw new AigoError(409, "Overlapping Azure billing scopes would double count costs");
  const sourceTotal = totals(charges);
  const allocated = totals(
    charges.flatMap((c) => c.allocation.map((a) => ({ ...a, currency: c.currency }))),
  );
  if (JSON.stringify(sourceTotal) !== JSON.stringify(allocated))
    throw new AigoError(422, "Allocation does not reconcile");
  return atomic(async (tx) => {
    await query(`SELECT pg_advisory_xact_lock(8467,:organizationId) AS lock`, actor, tx);
    const key = scope + "|" + period;
    const stored = await query(
      `SELECT id,document FROM aigo_records WHERE organization_id=:organizationId AND kind='cost' AND record_key=:key FOR UPDATE`,
      { ...actor, key },
      tx,
    );
    const previous = stored[0]?.document;
    if (previous?.closed && !input.correction)
      throw new AigoError(409, "Closed period requires an explicit correction");
    if (previous?.closed && (!reason?.trim() || !input.confirmed))
      throw new AigoError(422, "Confirm the correction and supply a reason");
    if (previous?.complete && !complete)
      throw new AigoError(409, "Partial data cannot replace a complete snapshot");
    if (previous?.asOf > asOf) throw new AigoError(409, "A newer snapshot exists");
    const result = await put(
      actor,
      "cost",
      {
        scope,
        period,
        asOf,
        closed,
        complete,
        charges,
        totals: sourceTotal,
        mode: input.mode || "live",
      },
      tx,
      { id: stored[0]?.id, key },
    );
    await audit(actor, "cost.publish", reason, previous, result, tx);
    return result;
  });
}
export async function financialView(actor: Actor, period?: string, aiId?: string): Promise<Json> {
  const visible = (await projects(actor)).map(entry),
    allowed = new Set(visible.map((e) => e.aiId));
  const all = await records(actor, "cost");
  const scopes = [...new Set(all.map((s) => s.scope))];
  const closedPeriods = [...new Set(all.filter((s) => s.closed && s.complete).map((s) => s.period))]
    .sort()
    .reverse();
  const selected =
    period ||
    closedPeriods.find((p) =>
      scopes.every((scope) =>
        all.some((s) => s.scope === scope && s.period === p && s.closed && s.complete),
      ),
    );
  const snapshots = all.filter((s) => s.period === selected);
  const rows = snapshots
    .flatMap((s) =>
      s.charges.flatMap((c: Json) =>
        c.allocation.map((a: Json) => ({
          ...a,
          currency: c.currency,
          resourceId: c.resourceId,
          period: s.period,
          scope: s.scope,
          snapshotId: s.id,
          reason: c.reason,
        })),
      ),
    )
    .filter(
      (r) => (r.aiId ? allowed.has(r.aiId) : actor.role === "Admin") && (!aiId || r.aiId === aiId),
    );
  return {
    period: selected || null,
    totals: totals(rows),
    rows,
    reporting: snapshots
      .filter((s) => actor.role === "Admin" || rows.some((r) => r.snapshotId === s.id))
      .map((s) => ({
        id: s.id,
        scope: s.scope,
        asOf: s.asOf,
        closed: s.closed,
        complete: s.complete,
      })),
    warning: !selected
      ? "No common complete closed period"
      : snapshots.some((s) => !s.complete)
        ? "Incomplete billing snapshot"
        : snapshots.some((s) => !s.closed)
          ? "Open billing period; amounts may change"
          : null,
  };
}
export async function saveRule(actor: Actor, input: Json): Promise<Json> {
  if (
    !input.scope ||
    !input.resourceId ||
    !/^\d{4}-(0[1-9]|1[0-2])$/.test(input.from) ||
    !Array.isArray(input.shares)
  )
    throw new AigoError(422, "Provide scope, resource and effective period");
  allocate("1.000000", input.shares);
  if (input.to && (!/^\d{4}-(0[1-9]|1[0-2])$/.test(input.to) || input.to < input.from))
    throw new AigoError(422, "Invalid allocation end month");
  const allowed = new Set((await projects(actor)).map((p) => p.aigo_ai_id));
  if (input.shares.some((s: Json) => !allowed.has(s.aiId)))
    throw new AigoError(422, "Allocation references an unknown AI ID");
  return atomic(async (tx) => {
    await query("SELECT pg_advisory_xact_lock(8467,:organizationId) AS lock", actor, tx);
    const existing = await records(actor, "rule", tx);
    if (
      existing.some(
        (r) =>
          r.scope === input.scope &&
          r.resourceId.toLowerCase() === input.resourceId.toLowerCase() &&
          (!r.to || r.to >= input.from) &&
          (!input.to || input.to >= r.from),
      )
    )
      throw new AigoError(409, "Overlapping allocation rules");
    const result = await put(actor, "rule", input, tx);
    await audit(actor, "allocation.create", input.reason || "Allocation rule", null, result, tx);
    return result;
  });
}
