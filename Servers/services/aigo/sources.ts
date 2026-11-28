import { z } from "zod";
import { asyncLocalStorage } from "../../utils/context/context";
import { Queue, Worker } from "bullmq";
import redis from "../../database/redis";
import { encrypt, decrypt } from "../../utils/encryption.utils";
import { publishCosts } from "./finance";
import { Actor, AigoError, Json, connectionSchema, httpsUrl } from "./domain";
import { atomic, audit, put, read, records, visibleEntry, query } from "./store";
import { lookup } from "node:dns/promises";
import { roleHasPermission } from "../../utils/rolePermissions.utils";
import { BlockList } from "node:net";
import { Agent, fetch as secureFetch } from "undici";

const blocked = new BlockList();
for (const [ip, bits] of [
  ["0.0.0.0", 8],
  ["10.0.0.0", 8],
  ["100.64.0.0", 10],
  ["127.0.0.0", 8],
  ["169.254.0.0", 16],
  ["172.16.0.0", 12],
  ["192.168.0.0", 16],
  ["224.0.0.0", 4],
  ["240.0.0.0", 4],
] as [string, number][])
  blocked.addSubnet(ip, bits, "ipv4");
blocked.addSubnet("::", 128, "ipv6");
blocked.addSubnet("::1", 128, "ipv6");
blocked.addSubnet("fc00::", 7, "ipv6");
blocked.addSubnet("fe80::", 10, "ipv6");
blocked.addSubnet("::ffff:0:0", 96, "ipv6");
// Pin the checked address in the HTTP dispatcher; a second DNS lookup cannot rebind it.
export async function sourceJson(
  url: string,
  headers: Record<string, string>,
  body?: Json | string,
): Promise<{ data: Json; headers: { get(name: string): string | null } }> {
  const parsed = httpsUrl(url),
    addresses = await lookup(parsed.hostname, { all: true });
  if (
    !addresses.length ||
    addresses.some((a) => blocked.check(a.address, a.family === 6 ? "ipv6" : "ipv4"))
  )
    throw new AigoError(422, "Source resolves to a private network");
  const address = addresses[0];
  const dispatcher = new Agent({
    connect: {
      lookup: (_hostname, _options, callback) => callback(null, address.address, address.family),
    },
  });
  try {
    const response = await secureFetch(parsed, {
      method: body ? "POST" : "GET",
      headers: {
        ...headers,
        Accept: "application/json",
        ...(body
          ? {
              "Content-Type":
                typeof body === "string" ? "application/x-www-form-urlencoded" : "application/json",
            }
          : {}),
      },
      body: body ? (typeof body === "string" ? body : JSON.stringify(body)) : undefined,
      redirect: "error",
      signal: AbortSignal.timeout(30000),
      dispatcher,
    });
    if (!response.ok) throw new AigoError(502, `Source request failed (${response.status})`);
    const chunks: Uint8Array[] = [];
    let size = 0;
    for await (const chunk of response.body!) {
      size += chunk.length;
      if (size > 10 * 1024 * 1024) throw new AigoError(502, "Source response exceeds 10 MB");
      chunks.push(chunk);
    }
    return { data: JSON.parse(Buffer.concat(chunks).toString("utf8")), headers: response.headers };
  } finally {
    await dispatcher.close();
  }
}
export function publicConnection(value: Json): Json {
  const { encryptedToken, encryptedClientSecret, ...safe } = value;
  return { ...safe, hasCredential: Boolean(encryptedToken || encryptedClientSecret) };
}
export const aigoQueue = new Queue("aigo-collection", { connection: redis });
export async function saveConnection(
  actor: Actor,
  body: unknown,
  id?: string,
  revision?: number,
): Promise<Json> {
  const input = connectionSchema.parse(body);
  httpsUrl(input.baseUrl);
  const prior = id ? await read(actor, "connection", id) : null;
  if (prior && prior.provider !== input.provider)
    throw new AigoError(422, "Create a new connection to change provider");
  const { token, clientSecret, changeReason, ...config } = input;
  if (
    input.mode === "live" &&
    !token &&
    !prior?.encryptedToken &&
    !clientSecret &&
    !prior?.encryptedClientSecret
  )
    throw new AigoError(422, "Live sources require credentials");
  const result = await atomic(async (tx) => {
    const result = await put(
      actor,
      "connection",
      {
        ...config,
        encryptedToken: token ? encrypt(token) : prior?.encryptedToken || null,
        encryptedClientSecret: clientSecret
          ? encrypt(clientSecret)
          : prior?.encryptedClientSecret || null,
      },
      tx,
      { id, revision },
    );
    await audit(
      actor,
      "connection.save",
      changeReason,
      prior ? publicConnection(prior) : null,
      publicConnection(result),
      tx,
    );
    return result;
  });
  const key = "aigo-" + actor.organizationId + "-" + result.id;
  await aigoQueue.removeJobScheduler(key);
  if (result.enabled)
    await aigoQueue.upsertJobScheduler(
      key,
      { every: result.intervalMinutes * 60000 },
      {
        name: "collect",
        data: { actor, connectionId: result.id },
        opts: {
          attempts: 3,
          backoff: { type: "exponential", delay: 10000 },
          removeOnComplete: 100,
          removeOnFail: 100,
        },
      },
    );
  return publicConnection(result);
}
export async function saveMapping(actor: Actor, input: Json): Promise<Json> {
  input = z
    .object({
      aiId: z.string().min(1).max(48),
      connectionId: z.uuid(),
      nativeId: z.string().trim().min(1).max(2048),
      reason: z.string().trim().min(1).max(2000),
      active: z.boolean().default(true),
      id: z.uuid().optional(),
      revision: z.number().int().positive().optional(),
    })
    .parse(input);
  if (input.id && !input.revision) throw new AigoError(422, "Mapping revision required");
  const row = await visibleEntry(actor, String(input.aiId));
  const connection = await read(actor, "connection", String(input.connectionId));
  if (
    typeof input.nativeId !== "string" ||
    !input.nativeId.trim() ||
    input.nativeId.length > 2048 ||
    !input.reason?.trim()
  )
    throw new AigoError(422, "Native ID and mapping reason required");
  return atomic(async (tx) => {
    await query("SELECT pg_advisory_xact_lock(8468,:organizationId) AS lock", actor, tx);
    const existing = await records(actor, "mapping", tx);
    if (
      existing.some(
        (m) =>
          m.active !== false &&
          m.connectionId === connection.id &&
          m.nativeId.toLowerCase() === input.nativeId.toLowerCase() &&
          m.id !== input.id,
      )
    )
      throw new AigoError(409, "Source object is already mapped; deactivate its mapping first");
    const old = input.id ? await read(actor, "mapping", input.id, tx, true) : null;
    if (
      old &&
      (old.aiId !== input.aiId ||
        old.connectionId !== connection.id ||
        old.nativeId !== input.nativeId)
    )
      throw new AigoError(
        422,
        "Mapping identity is immutable; deactivate and create a replacement",
      );
    const result = await put(
      actor,
      "mapping",
      {
        ...old,
        aiId: input.aiId,
        connectionId: connection.id,
        provider: connection.provider,
        nativeId: input.nativeId.trim(),
        active: input.active !== false,
        reason: input.reason,
      },
      tx,
      { id: input.id, revision: input.revision, projectId: row.id },
    );
    await audit(actor, "mapping.save", input.reason, old, result, tx, row.id);
    return result;
  });
}
function endpoint(c: Json, m: Json): string {
  const base = c.baseUrl.replace(/\/$/, "");
  const id = encodeURIComponent(m.nativeId);
  switch (c.provider) {
    case "github":
      if (!/^[^/]+\/[^/]+$/.test(m.nativeId))
        throw new AigoError(422, "GitHub native ID must be owner/repository");
      return (
        base +
        "/repos/" +
        m.nativeId.split("/").map(encodeURIComponent).join("/") +
        "/issues?state=all&per_page=100"
      );
    case "gitlab":
      return base + "/api/v4/projects/" + id + "/issues?per_page=100";
    case "jira":
      return (
        base +
        "/rest/api/3/search/jql?jql=" +
        encodeURIComponent(
          'project = "' + m.nativeId.replace(/["\\]/g, "") + '" ORDER BY updated DESC',
        ) +
        "&maxResults=100"
      );
    case "confluence":
      return base + "/wiki/api/v2/pages?space-id=" + id + "&limit=100";
    case "devops":
      return (
        base +
        "/" +
        encodeURIComponent(c.scope) +
        "/_apis/git/repositories/" +
        id +
        "/commits?api-version=7.1&$top=100"
      );
    case "azure":
      return (
        "https://management.azure.com/" + m.nativeId.replace(/^\//, "") + "?api-version=2024-03-01"
      );
    default:
      throw new AigoError(422, "Use the billing snapshot API for Azure cost exports");
  }
}
async function sourceToken(c: Json): Promise<string> {
  if (c.tenantId && c.clientId && c.encryptedClientSecret) {
    if (!/^[a-zA-Z0-9.-]+$/.test(c.tenantId)) throw new AigoError(422, "Invalid Entra tenant");
    const { data } = await sourceJson(
      "https://login.microsoftonline.com/" + c.tenantId + "/oauth2/v2.0/token",
      {},
      new URLSearchParams({
        client_id: c.clientId,
        client_secret: decrypt(c.encryptedClientSecret),
        grant_type: "client_credentials",
        scope: "https://management.azure.com/.default",
      }).toString(),
    );
    if (!data.access_token) throw new AigoError(502, "Azure authentication failed");
    return data.access_token;
  }
  return decrypt(c.encryptedToken);
}
async function collectBilling(actor: Actor, c: Json): Promise<Json> {
  if (c.mode === "demo")
    return atomic((tx) =>
      put(
        actor,
        "run",
        {
          connectionId: c.id,
          mode: "demo",
          succeeded: 0,
          failed: 0,
          note: "Demo billing is editable via the snapshot API",
        },
        tx,
      ),
    );
  if (
    new URL(c.baseUrl).origin !== "https://management.azure.com" ||
    !/^\/subscriptions\/[a-zA-Z0-9-]+(?:\/resourceGroups\/[^/?#]+)?$/.test(c.scope)
  )
    throw new AigoError(
      422,
      "Azure billing requires a subscription or resource-group scope and management.azure.com",
    );
  const token = await sourceToken(c),
    today = new Date().toISOString().slice(0, 10),
    period = today.slice(0, 7),
    body = {
      type: "ActualCost",
      timeframe: "MonthToDate",
      dataset: {
        granularity: "None",
        aggregation: { totalCost: { name: "PreTaxCost", function: "Sum" } },
        grouping: [{ type: "Dimension", name: "ResourceId" }],
      },
    };
  let next: string | null =
    c.baseUrl.replace(/\/$/, "") +
    c.scope +
    "/providers/Microsoft.CostManagement/query?api-version=2025-03-01";
  const rows: Json[] = [];
  for (let page = 0; next; page++) {
    if (page >= 100) throw new AigoError(502, "Billing pagination limit exceeded");
    httpsUrl(next, "management.azure.com");
    const { data } = await sourceJson(next, { Authorization: "Bearer " + token }, body);
    const columns = (data.properties?.columns || []).map((x: Json) => x.name.toLowerCase());
    for (const raw of data.properties?.rows || []) {
      const value = (name: string) => raw[columns.indexOf(name)];
      const numeric = value("pretaxcost") ?? value("cost");
      if (typeof numeric !== "number" || !Number.isFinite(numeric))
        throw new AigoError(502, "Invalid Azure cost amount");
      rows.push({
        sourceKey: String(rows.length),
        amount: numeric.toFixed(6),
        currency: value("currency"),
        resourceId: value("resourceid") || "",
      });
    }
    if (rows.length > 25000) throw new AigoError(502, "Billing scope exceeds 25,000 rows");
    next = data.properties?.nextLink || null;
  }
  if (!rows.length)
    throw new AigoError(
      502,
      "Empty billing response; previous snapshot retained because no billing currency was supplied",
    );
  await publishCosts(actor, {
    scope: c.scope,
    period,
    asOf: today,
    closed: false,
    complete: true,
    rows,
    mode: "live",
    reason:
      "Scheduled Azure Cost Management query; amounts rounded to six decimal places at ingestion",
  });
  return atomic((tx) =>
    put(actor, "run", { connectionId: c.id, mode: "live", period, succeeded: 1, failed: 0 }, tx),
  );
}
export async function collect(actor: Actor, connectionId: string): Promise<Json> {
  const c = await read(actor, "connection", connectionId);
  if (!c.enabled) throw new AigoError(409, "Connection is disabled");
  if (c.provider === "azure-cost") return collectBilling(actor, c);
  const credential = c.mode === "live" ? await sourceToken(c) : "";
  const mappings = (await records(actor, "mapping")).filter(
    (m) => m.connectionId === connectionId && m.active !== false,
  );
  let succeeded = 0,
    failed = 0;
  // Last successful snapshots survive errors. A per-connection advisory lock prevents overlaps across workers.
  return atomic(async (tx) => {
    const lock = await query(
      "SELECT pg_try_advisory_xact_lock(hashtext(:key)) AS acquired",
      { ...actor, key: "aigo:" + actor.organizationId + ":" + connectionId },
      tx,
    );
    if (!lock[0].acquired) throw new AigoError(409, "Collection already running");
    for (const m of mappings) {
      try {
        const project = await visibleEntry(actor, m.aiId, tx);
        let items: Json[] = [];
        let sourceUrl: string | null = null;
        if (c.mode === "demo") {
          items = m.demoItems || [
            {
              id: "demo-" + m.nativeId,
              title: "Editable demonstration evidence",
              status: "Open",
              url: null,
            },
          ];
        } else {
          sourceUrl = endpoint(c, m);
          httpsUrl(sourceUrl, new URL(c.baseUrl).host);
          let next: string | null = sourceUrl;
          const headers: Record<string, string> = {
            Authorization:
              c.provider === "jira" || c.provider === "confluence" || c.provider === "devops"
                ? "Basic " + Buffer.from(c.username + ":" + credential).toString("base64")
                : "Bearer " + credential,
          };
          if (c.provider === "gitlab") {
            delete headers.Authorization;
            headers["PRIVATE-TOKEN"] = credential;
          }
          for (let page = 0; next; page++) {
            if (page >= 100)
              throw new AigoError(502, "Pagination limit reached; narrow the source scope");
            const currentUrl: URL = new URL(next);
            httpsUrl(next, new URL(c.baseUrl).host);
            const response = await sourceJson(next, headers);
            const data = response.data;
            const batch = Array.isArray(data)
              ? data
              : data.issues || data.results || data.value || [data];
            items.push(
              ...batch.map((r: Json) => ({
                id: String(r.id || r.sha || r.key || ""),
                title: String(
                  r.title || r.summary || r.fields?.summary || r.comment || r.name || "",
                ),
                status: String(r.state || r.fields?.status?.name || r.status || ""),
                url: r.html_url || r.web_url || r._links?.webui || null,
                updatedAt: r.updated_at || r.fields?.updated || r.updatedDate || null,
              })),
            );
            if (items.length > 25000)
              throw new AigoError(502, "Source scope exceeds 25,000 records");
            next =
              data.nextLink ||
              data._links?.next ||
              (data.nextPageToken
                ? (() => {
                    currentUrl.searchParams.set("nextPageToken", data.nextPageToken);
                    return currentUrl.href;
                  })()
                : null);
            const link = response.headers.get("link")?.match(/<([^>]+)>;\s*rel="next"/);
            if (link) next = link[1];
            if (next) next = new URL(next, sourceUrl).href;
            if (!next && Array.isArray(data) && batch.length === 100) {
              currentUrl.searchParams.set(
                "page",
                String(Number(currentUrl.searchParams.get("page") || "1") + 1),
              );
              next = currentUrl.href;
            }
            if (!next && c.provider === "devops" && batch.length === 100) {
              currentUrl.searchParams.set("$skip", String(items.length));
              next = currentUrl.href;
            }
          }
        }
        const latestMapping = await read(actor, "mapping", m.id, tx, true);
        if (latestMapping.revision !== m.revision) {
          failed++;
          continue;
        }
        const now = new Date().toISOString();
        await put(
          actor,
          "snapshot",
          {
            aiId: m.aiId,
            mappingId: m.id,
            connectionId,
            provider: c.provider,
            nativeId: m.nativeId,
            sourceUrl,
            mode: c.mode,
            observedAt: now,
            items,
          },
          tx,
          { projectId: project.id },
        );
        await put(actor, "mapping", { ...m, lastSuccessAt: now, error: null }, tx, {
          id: m.id,
          revision: m.revision,
        });
        succeeded++;
      } catch (error) {
        failed++;
        const latestMapping = await read(actor, "mapping", m.id, tx, true);
        if (latestMapping.revision !== m.revision) continue;
        await put(
          actor,
          "mapping",
          {
            ...m,
            lastAttemptAt: new Date().toISOString(),
            error:
              error instanceof AigoError
                ? error.message
                : "Collection failed; check connection credentials and server logs",
          },
          tx,
          { id: m.id, revision: m.revision },
        );
      }
    }
    const run = await put(
      actor,
      "run",
      { connectionId, startedAt: new Date().toISOString(), succeeded, failed, mode: c.mode },
      tx,
    );
    return run;
  });
}
export async function enqueueCollection(actor: Actor, id: string): Promise<Json> {
  await read(actor, "connection", id);
  const job = await aigoQueue.add(
    "collect",
    { actor, connectionId: id },
    {
      attempts: 3,
      backoff: { type: "exponential", delay: 10000 },
      removeOnComplete: 100,
      removeOnFail: 100,
    },
  );
  return { jobId: job.id };
}
export function createAigoWorker(): Worker {
  return new Worker(
    "aigo-collection",
    async (job) => {
      const a = job.data.actor as Actor;
      const run = await atomic(async (tx) => {
        await query(
          "SELECT set_config('app.current_org',:org,true) AS value",
          { ...a, org: String(a.organizationId) },
          tx,
        );
        return asyncLocalStorage.run({ ...a, transaction: tx }, async () => {
          const membership = await query(
            "SELECT r.name FROM organization_members om JOIN roles r ON r.id=om.role_id WHERE om.organization_id=:organizationId AND om.user_id=:userId",
            a,
            tx,
          );
          if (
            !membership[0] ||
            !(await roleHasPermission(a.organizationId, membership[0].name, "extension.admin"))
          )
            throw new AigoError(403, "Connection owner no longer has integration permissions");
          return collect({ ...a, role: membership[0].name }, job.data.connectionId);
        });
      });
      if (run.failed) throw new AigoError(502, "Source collection failed; retrying");
      return run;
    },
    { connection: redis, concurrency: 3 },
  );
}

export async function editDemoEvidence(actor: Actor, id: string, input: Json): Promise<Json> {
  const m = await read(actor, "mapping", id),
    c = await read(actor, "connection", m.connectionId);
  const row = await visibleEntry(actor, m.aiId);
  if (c.mode !== "demo") throw new AigoError(409, "Only demo evidence is editable");
  const items = z
    .array(
      z.object({
        id: z.string().min(1).max(200),
        title: z.string().max(2000),
        status: z.string().max(200),
        url: z.string().url().nullable().optional(),
      }),
    )
    .max(2000)
    .parse(input.items);
  if (!input.reason?.trim()) throw new AigoError(422, "Change reason required");
  return atomic(async (tx) => {
    const updated = await put(
      actor,
      "mapping",
      { ...m, demoItems: items, lastSuccessAt: new Date().toISOString() },
      tx,
      { id, revision: input.revision },
    );
    await put(
      actor,
      "snapshot",
      {
        aiId: m.aiId,
        mappingId: m.id,
        connectionId: m.connectionId,
        provider: c.provider,
        nativeId: m.nativeId,
        mode: "demo",
        observedAt: new Date().toISOString(),
        items,
      },
      tx,
      { projectId: row.id },
    );
    await audit(
      actor,
      "demo.evidence.edit",
      input.reason,
      { items: m.demoItems || [] },
      { items },
      tx,
      row.id,
    );
    return updated;
  });
}
