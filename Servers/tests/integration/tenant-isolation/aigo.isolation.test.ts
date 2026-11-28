jest.setTimeout(60000);
import { seedTwoTenantContexts } from "./tenantIsolation.harness";
import { cleanupDatabase } from "../helpers";
import { sequelize } from "../../../database/db";
import { metadataSchema } from "../../../services/aigo/domain";
describe("AIGO tenant isolation", () => {
  afterEach(async () => {
    await sequelize.query(
      "TRUNCATE verifywise.aigo_records,verifywise.aigo_audit,verifywise.aigo_identities",
    );
    await cleanupDatabase();
  });
  it("keeps registry IDs, imported previews, operational data and audit private", async () => {
    const { owner, attacker } = await seedTwoTenantContexts();
    const root = "/api/v1/aigo";
    const created = await owner.request
      .post(root + "/entries")
      .send({
        name: "Tenant private AI",
        businessOwner: "External owner",
        purpose: "Private",
        metadata: metadataSchema.parse({}),
        changeReason: "Isolation test",
      });
    expect(created.status).toBe(200);
    const entry = created.body.data;
    expect((await attacker.request.get(root + "/portfolio")).body.data.entries).toEqual([]);
    expect((await attacker.request.get(root + "/entries/" + entry.aiId)).status).toBe(404);
    expect(
      (
        await attacker.request
          .patch(root + "/entries/" + entry.aiId)
          .set("If-Match", String(entry.revision))
          .send({ name: "Hijack" })
      ).status,
    ).toBe(404);
    const preview = await owner.request
      .post(root + "/imports/preview")
      .send({ text: "AI ID,Name\nAI-999,Private import" });
    expect(preview.status).toBe(200);
    expect(
      (await attacker.request.post(root + "/imports/" + preview.body.data.id + "/commit")).status,
    ).toBe(404);
    const c = await owner.request
      .post(root + "/connections")
      .send({
        name: "Private source",
        provider: "github",
        baseUrl: "https://api.github.com",
        mode: "demo",
        enabled: false,
        changeReason: "Isolation test",
      });
    expect(c.status).toBe(200);
    expect(
      (await attacker.request.post(root + "/connections/" + c.body.data.id + "/collect")).status,
    ).toBe(404);
    const own = await owner.request.get(root + "/entries/" + entry.aiId);
    expect(own.body.data.history.length).toBeGreaterThan(0);
  });
});
