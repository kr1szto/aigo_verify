import { z } from "zod";
export type Actor = { organizationId: number; userId: number; role: string };
export type Json = Record<string, any>;
export class AigoError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}
export const providers = [
  "jira",
  "devops",
  "github",
  "gitlab",
  "azure",
  "confluence",
  "azure-cost",
] as const;
export const metadataSchema = z
  .object({
    businessOwner: z.string().max(200).optional(),
    externalIdentifiers: z.record(z.string(), z.string()).default({}),
    recordType: z.enum(["USE_CASE", "AI_TOOL"]).default("USE_CASE"),
    area: z.string().max(200).default(""),
    productOwner: z.string().max(200).default(""),
    dataScienceOwner: z.string().max(200).default(""),
    internalRisk: z.enum(["Pending", "Low", "Medium", "High", "Critical"]).default("Pending"),
    phase: z.enum(["Idea", "Assessment", "Pilot", "Paused"]).default("Idea"),
    role: z.string().max(200).default(""),
    classification: z.string().max(500).default("Pending"),
    transparency: z.string().max(500).default("Pending"),
    vendor: z.string().max(200).default(""),
    flags: z.string().max(2000).default(""),
    links: z.record(z.string(), z.string()).default({}),
    retirementReason: z.string().max(2000).default(""),
  })
  .strict();
export const entrySchema = z
  .object({
    name: z.string().trim().min(1).max(200),
    purpose: z.string().max(6000).default(""),
    businessOwner: z.string().trim().min(1).max(200),
    metadata: metadataSchema,
    changeReason: z.string().trim().min(1).max(2000),
  })
  .strict();
export const connectionSchema = z
  .object({
    name: z.string().trim().min(1).max(200),
    provider: z.enum(providers),
    baseUrl: z.string().url(),
    scope: z.string().max(2000).default(""),
    username: z.string().max(200).default(""),
    token: z.string().max(8000).optional(),
    clientId: z.string().max(200).default(""),
    tenantId: z.string().max(200).default(""),
    clientSecret: z.string().max(8000).optional(),
    enabled: z.boolean().default(false),
    intervalMinutes: z.number().int().min(5).max(2880).default(15),
    staleHours: z.number().min(0.1).max(720).default(24),
    aiIdField: z.string().max(200).default("AI_ID"),
    mode: z.enum(["demo", "live"]).default("demo"),
    changeReason: z.string().min(1).max(2000),
  })
  .strict();
export function httpsUrl(input: string, allowedHost?: string): URL {
  const url = new URL(input);
  if (url.protocol !== "https:" || url.username || url.password)
    throw new AigoError(422, "Use HTTPS without embedded credentials");
  if (allowedHost && url.host !== allowedHost)
    throw new AigoError(422, "Source host is not allowed");
  if (
    url.hostname === "localhost" ||
    /^(127\.|0\.|169\.254\.|10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(url.hostname) ||
    url.hostname.includes(":")
  )
    throw new AigoError(422, "Private source addresses are not allowed");
  return url;
}
export function micro(value: string): bigint {
  if (!/^-?\d+(?:\.\d{1,6})?$/.test(value))
    throw new AigoError(422, "Amounts need at most six decimal places");
  const negative = value.startsWith("-");
  const [whole, fraction = ""] = value.replace(/^-/, "").split(".");
  return (
    (negative ? -BigInt(1) : BigInt(1)) *
    (BigInt(whole) * BigInt(1000000) + BigInt(fraction.padEnd(6, "0")))
  );
}
export function decimal(value: bigint): string {
  const sign = value < BigInt(0) ? "-" : "";
  const amount = value < BigInt(0) ? -value : value;
  return (
    sign +
    String(amount / BigInt(1000000)) +
    "." +
    String(amount % BigInt(1000000)).padStart(6, "0")
  );
}
export function totals(rows: Json[]): Json[] {
  const result = new Map<string, bigint>();
  for (const row of rows)
    result.set(row.currency, (result.get(row.currency) || BigInt(0)) + micro(String(row.amount)));
  return [...result].map(([currency, amount]) => ({ currency, amount: decimal(amount) }));
}
export function allocate(amount: string, shares: { aiId: string; percentage: string }[]): Json[] {
  const value = micro(amount),
    sign = value < BigInt(0) ? -BigInt(1) : BigInt(1),
    abs = value < BigInt(0) ? -value : value;
  const weights = shares.map((s) => ({ ...s, weight: micro(s.percentage) }));
  const denominator = BigInt(100000000);
  const sum = weights.reduce((n, s) => n + s.weight, BigInt(0));
  if (sum > denominator || weights.some((s) => s.weight < BigInt(0)))
    throw new AigoError(422, "Allocation percentages must total at most 100");
  if (new Set(weights.map((s) => s.aiId)).size !== weights.length)
    throw new AigoError(422, "Duplicate allocation AI ID");
  const all = [
    ...weights,
    ...(sum < denominator ? [{ aiId: "", percentage: "", weight: denominator - sum }] : []),
  ].map((s) => ({
    ...s,
    amount: (abs * s.weight) / denominator,
    remainder: (abs * s.weight) % denominator,
  }));
  let remaining = abs - all.reduce((n, s) => n + s.amount, BigInt(0));
  for (const row of [...all].sort((a, b) =>
    a.remainder === b.remainder ? a.aiId.localeCompare(b.aiId) : a.remainder > b.remainder ? -1 : 1,
  )) {
    if (remaining-- > BigInt(0)) row.amount++;
  }
  return all.map((s) => ({
    aiId: s.aiId || null,
    amount: decimal(s.amount * sign),
    attribution: s.aiId ? "shared" : "unmapped",
  }));
}
export function freshness(mapping: Json, staleHours = 24, now = Date.now()): string {
  const time = Date.parse(mapping.lastSuccessAt || "");
  if (!Number.isFinite(time)) return "Never";
  if (time > now + 300000) return "Invalid timestamp";
  return now - time > staleHours * 3600000 ? "Stale" : "Fresh";
}
export function attention(entry: Json, mappings: Json[], connections: Json[]): string[] {
  const reasons = [];
  if (!entry.businessOwner) reasons.push("Business owner missing");
  if (!entry.classification || entry.classification === "Pending")
    reasons.push("Assessment pending");
  if (!entry.metadata?.internalRisk || entry.metadata.internalRisk === "Pending")
    reasons.push("Internal risk pending");
  for (const m of mappings) {
    const c = connections.find((c) => c.id === m.connectionId);
    if (m.error || freshness(m, c?.staleHours) !== "Fresh")
      reasons.push("Evidence needs attention");
  }
  return [...new Set(reasons)];
}
