import express, { Request, Response, NextFunction } from "express";
import { z, ZodError } from "zod";
import { StreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/streamableHttp.js";
import authenticateJWT from "../../middleware/auth.middleware";
import authorize from "../../middleware/accessControl.middleware";
import { CustomException } from "../../domain.layer/exceptions/custom.exception";
import { Actor, AigoError, Json } from "../../services/aigo/domain";
import {
  createEntry,
  updateEntry,
  lifecycle,
  previewImport,
  commitImport,
} from "../../services/aigo/registry";
import { portfolio, detail, connectionsView } from "../../services/aigo/views";
import {
  saveConnection,
  saveMapping,
  enqueueCollection,
  editDemoEvidence,
} from "../../services/aigo/sources";
import { financialView, publishCosts, saveRule } from "../../services/aigo/finance";
import { chat, buildAigoMcp } from "../../services/aigo/agent";
import { visibleEntry } from "../../services/aigo/store";
import { getProjectAccessQuery } from "../../utils/project.utils";
const router = express.Router();
router.use(authenticateJWT);
router.use((req: Request, res: Response, next: NextFunction) => {
  if (!req.organizationId) return res.status(403).json({ error: "Organization context required" });
  return next();
});
function actor(req: Request): Actor {
  return { organizationId: req.organizationId!, userId: req.userId!, role: req.role! };
}
const revision = (req: Request) =>
  z.coerce.number().int().positive().parse(req.headers["if-match"]);
function handle(work: (a: Actor, r: Request) => Promise<unknown>) {
  return async (req: Request, res: Response) => {
    try {
      return res.json({ data: await work(actor(req), req) });
    } catch (e) {
      const status =
        e instanceof AigoError
          ? e.status
          : e instanceof ZodError
            ? 422
            : e instanceof CustomException
              ? e.statusCode
              : 500;
      if (status === 500)
        console.error("AIGO operation failed", e instanceof Error ? e.message : "unknown");
      const message =
        status === 500
          ? "AIGO operation failed"
          : e instanceof Error
            ? e.message
            : "Invalid request";
      return res.status(status).json({ error: req.t ? req.t(message) : message });
    }
  };
}
async function writable(a: Actor, aiId: string): Promise<void> {
  const row = await visibleEntry(a, aiId);
  if ((await getProjectAccessQuery(row.id, a, a.organizationId)) !== "allowed")
    throw new AigoError(403, "Entry write access required");
}
const aigoGetPortfolio = handle((a, r) => portfolio(a, r.query as Json));
router.get("/portfolio", aigoGetPortfolio);
const aigoGetEntriesAiId = handle((a, r) => detail(a, String(r.params.aiId)));
router.get("/entries/:aiId", aigoGetEntriesAiId);
const aigoPostEntries = handle((a, r) => createEntry(a, r.body));
router.post("/entries", authorize("useCase.edit"), aigoPostEntries);
const aigoPatchEntriesAiId = handle(async (a, r) => {
  const id = String(r.params.aiId);
  await writable(a, id);
  return updateEntry(a, id, r.body, revision(r));
});
router.patch("/entries/:aiId", authorize("useCase.edit"), aigoPatchEntriesAiId);
const aigoPostEntriesAiIdLifecycle = handle(async (a, r) => {
  const id = String(r.params.aiId);
  await writable(a, id);
  return lifecycle(
    a,
    id,
    z.enum(["live", "retire", "restore"]).parse(r.body.action),
    r.body.reason,
    revision(r),
  );
});
router.post("/entries/:aiId/lifecycle", authorize("useCase.edit"), aigoPostEntriesAiIdLifecycle);
const aigoPostImportsPreview = handle((a, r) => previewImport(a, r.body));
router.post("/imports/preview", authorize("extension.admin"), aigoPostImportsPreview);
const aigoPostImportsIdCommit = handle((a, r) => commitImport(a, z.uuid().parse(r.params.id)));
router.post("/imports/:id/commit", authorize("extension.admin"), aigoPostImportsIdCommit);
const aigoGetConnections = handle((a) => connectionsView(a));
router.get("/connections", authorize("extension.admin"), aigoGetConnections);
const aigoPostConnections = handle((a, r) => saveConnection(a, r.body));
router.post("/connections", authorize("extension.admin"), aigoPostConnections);
const aigoPatchConnectionsId = handle((a, r) =>
  saveConnection(a, r.body, z.uuid().parse(r.params.id), revision(r)),
);
router.patch("/connections/:id", authorize("extension.admin"), aigoPatchConnectionsId);
const aigoPostConnectionsIdCollect = handle((a, r) =>
  enqueueCollection(a, z.uuid().parse(r.params.id)),
);
router.post("/connections/:id/collect", authorize("extension.admin"), aigoPostConnectionsIdCollect);
const aigoPostMappings = handle((a, r) => saveMapping(a, r.body));
router.post("/mappings", authorize("extension.admin"), aigoPostMappings);
const aigoPostMappingsIdDemoEvidence = handle((a, r) =>
  editDemoEvidence(a, z.uuid().parse(r.params.id), r.body),
);
router.post(
  "/mappings/:id/demo-evidence",
  authorize("extension.admin"),
  aigoPostMappingsIdDemoEvidence,
);
const aigoGetCosts = handle((a, r) =>
  financialView(a, typeof r.query.period === "string" ? r.query.period : undefined),
);
router.get("/costs", aigoGetCosts);
const aigoPostCostsSnapshots = handle((a, r) => publishCosts(a, r.body));
router.post("/costs/snapshots", authorize("extension.admin"), aigoPostCostsSnapshots);
const aigoPostCostsRules = handle((a, r) => saveRule(a, r.body));
router.post("/costs/rules", authorize("extension.admin"), aigoPostCostsRules);
const aigoPostChat = handle((a, r) => chat(a, r.body));
router.post("/chat", aigoPostChat);
const aigoPostMcp = async (req: Request, res: Response) => {
  const server = buildAigoMcp(actor(req)),
    transport = new StreamableHTTPServerTransport({
      sessionIdGenerator: undefined,
      enableJsonResponse: true,
    });
  res.on("close", () => {
    void transport.close();
    void server.close();
  });
  try {
    await server.connect(transport);
    await transport.handleRequest(req, res, req.body);
  } catch {
    if (!res.headersSent) res.status(500).json({ error: "MCP request failed" });
  }
};
router.post("/mcp", aigoPostMcp);
export default router;
