// Explicit, idempotent local/evaluation seed. Never run automatically.
require("dotenv").config({ quiet: true });
const { QueryTypes } = require("sequelize");
const { sequelize } = require("../dist/database/db");
const { createEntry } = require("../dist/services/aigo/registry");
const { saveConnection, saveMapping, collect } = require("../dist/services/aigo/sources");
const { records, atomic, query } = require("../dist/services/aigo/store");
const { publishCosts } = require("../dist/services/aigo/finance");
(async () => {
  if (process.env.NODE_ENV === "production") throw Error("Demo seed is disabled in production");
  const users = await sequelize.query(
    "SELECT om.organization_id,om.user_id FROM verifywise.organization_members om JOIN verifywise.roles r ON r.id=om.role_id WHERE r.name='Admin' ORDER BY om.organization_id,om.user_id LIMIT 1",
    { type: QueryTypes.SELECT },
  );
  if (!users[0]) throw Error("Create a local Admin first");
  const actor = {
    organizationId: users[0].organization_id,
    userId: users[0].user_id,
    role: "Admin",
  };
  const examples = [
    ["Claims document assistant", "Operations", "Claims Operations", "Medium", "Pilot"],
    ["Clinical knowledge search", "Medical", "Medical Services", "High", "Assessment"],
    ["Developer coding assistant", "IT", "Engineering", "Low", "Pilot"],
    ["Contact centre copilot", "Customer Services", "Service Operations", "Medium", "Idea"],
    ["Document translation", "Shared Services", "Corporate Services", "Low", "Paused"],
  ];
  let entries = await sequelize.query(
    "SELECT aigo_ai_id FROM verifywise.projects WHERE organization_id=:organizationId AND aigo_ai_id IS NOT NULL",
    { replacements: actor, type: QueryTypes.SELECT },
  );
  for (let i = 0; i < examples.length; i++) {
    const aiId = "AI-DEMO-" + String(i + 1).padStart(3, "0");
    if (entries.some((e) => e.aigo_ai_id === aiId)) continue;
    const [name, area, businessOwner, internalRisk, phase] = examples[i];
    const e = await createEntry(
      actor,
      {
        name,
        purpose:
          "Editable demonstration: " +
          name +
          ". Human review and governance assessment remain required.",
        businessOwner,
        metadata: { area, internalRisk, phase, recordType: i === 2 ? "AI_TOOL" : "USE_CASE" },
        changeReason: "Explicit editable AIGO demo seed",
      },
      undefined,
      aiId,
    );
    await atomic((tx) =>
      query(
        "UPDATE projects SET is_demo=true WHERE organization_id=:organizationId AND id=:id RETURNING id",
        { ...actor, id: e.projectId },
        tx,
      ),
    );
  }
  let connection = (await records(actor, "connection")).find(
    (c) => c.name === "AIGO editable demo",
  );
  if (!connection)
    connection = await saveConnection(actor, {
      name: "AIGO editable demo",
      provider: "github",
      baseUrl: "https://api.github.com",
      mode: "demo",
      enabled: true,
      changeReason: "Explicit demo seed",
    });
  const mappings = await records(actor, "mapping");
  for (let i = 0; i < examples.length; i++) {
    const aiId = "AI-DEMO-" + String(i + 1).padStart(3, "0");
    if (!mappings.some((m) => m.aiId === aiId && m.connectionId === connection.id))
      await saveMapping(actor, {
        aiId,
        connectionId: connection.id,
        nativeId: "demo/use-case-" + (i + 1),
        reason: "Explicit demo seed",
      });
  }
  await collect(actor, connection.id);
  const today = new Date(),
    lastDay = new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), 0))
      .toISOString()
      .slice(0, 10);
  const period = lastDay.slice(0, 7);
  if (!(await records(actor, "cost")).some((c) => c.scope === "aigo-demo" && c.period === period))
    await publishCosts(actor, {
      scope: "aigo-demo",
      period,
      asOf: lastDay,
      closed: true,
      complete: true,
      mode: "demo",
      reason: "Editable demo billing",
      rows: examples.map((_, i) => ({
        sourceKey: String(i),
        aiId: "AI-DEMO-" + String(i + 1).padStart(3, "0"),
        amount: String((i + 1) * 111) + ".250000",
        currency: "EUR",
      })),
    });
  console.log(
    "AIGO demonstration ready: five editable entries, mapped evidence and closed-month EUR billing.",
  );
})()
  .catch((e) => {
    console.error(e.message);
    process.exitCode = 1;
  })
  .finally(async () => {
    await require("../dist/services/aigo/sources").aigoQueue.close();
    await require("../dist/database/redis").default.quit();
    await sequelize.close();
  });
