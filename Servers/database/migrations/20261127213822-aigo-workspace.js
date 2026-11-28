"use strict";
const tables = ["aigo_identities", "aigo_records", "aigo_audit"];
module.exports = {
  async up(q) {
    await q.sequelize.transaction(async (transaction) => {
      await q.sequelize.query(
        `
        ALTER TABLE verifywise.projects ADD COLUMN aigo_ai_id VARCHAR(48), ADD COLUMN aigo_metadata JSONB NOT NULL DEFAULT '{}', ADD COLUMN aigo_revision BIGINT NOT NULL DEFAULT 1;
        CREATE UNIQUE INDEX projects_aigo_id_unique ON verifywise.projects(organization_id,aigo_ai_id) WHERE aigo_ai_id IS NOT NULL;
        CREATE TABLE verifywise.aigo_identities (
          organization_id INTEGER NOT NULL REFERENCES verifywise.organizations(id) ON DELETE CASCADE,
          ai_id VARCHAR(48) NOT NULL, project_id INTEGER NOT NULL, PRIMARY KEY(organization_id,ai_id)
        );
        CREATE OR REPLACE FUNCTION verifywise.aigo_project_identity() RETURNS trigger LANGUAGE plpgsql AS $$
        DECLARE wanted text; next_number bigint;
        BEGIN
          IF TG_OP='UPDATE' THEN
            IF OLD.aigo_ai_id IS NOT NULL AND NEW.aigo_ai_id IS DISTINCT FROM OLD.aigo_ai_id THEN
              RAISE EXCEPTION 'AIGO AI ID is permanent' USING ERRCODE='23514';
            END IF;
            IF NEW IS DISTINCT FROM OLD THEN NEW.aigo_revision := OLD.aigo_revision+1; END IF;
          END IF;
          IF NOT COALESCE(NEW.is_organizational,false) AND NEW.aigo_ai_id IS NULL THEN
            PERFORM pg_advisory_xact_lock(8466,NEW.organization_id);
            wanted := NULLIF(current_setting('aigo.import_id',true),'');
            IF wanted IS NULL THEN
              SELECT COALESCE(MAX(substring(ai_id FROM '^AI-([0-9]+)$')::bigint),0)+1 INTO next_number FROM verifywise.aigo_identities WHERE organization_id=NEW.organization_id AND ai_id ~ '^AI-[0-9]+$';
              wanted := 'AI-' || lpad(next_number::text,GREATEST(3,length(next_number::text)),'0');
            END IF;
            IF wanted !~ '^[A-Z0-9][A-Z0-9._-]{0,47}$' THEN RAISE EXCEPTION 'Invalid AI ID'; END IF;
            INSERT INTO verifywise.aigo_identities(organization_id,ai_id,project_id) VALUES(NEW.organization_id,wanted,NEW.id);
            NEW.aigo_ai_id := wanted;
          END IF;
          RETURN NEW;
        END $$;
        CREATE TRIGGER aigo_project_identity BEFORE INSERT OR UPDATE ON verifywise.projects FOR EACH ROW EXECUTE FUNCTION verifywise.aigo_project_identity();
        UPDATE verifywise.projects SET aigo_ai_id=NULL WHERE NOT COALESCE(is_organizational,false);
        CREATE TABLE verifywise.aigo_records (
          id UUID PRIMARY KEY DEFAULT gen_random_uuid(), organization_id INTEGER NOT NULL REFERENCES verifywise.organizations(id) ON DELETE CASCADE,
          kind VARCHAR(32) NOT NULL CHECK(kind IN ('connection','mapping','snapshot','run','import','cost','rule','chat')),
          project_id INTEGER, record_key TEXT, document JSONB NOT NULL, revision BIGINT NOT NULL DEFAULT 1,
          created_at TIMESTAMPTZ NOT NULL DEFAULT now(), updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
          FOREIGN KEY(project_id,organization_id) REFERENCES verifywise.projects(id,organization_id) ON DELETE RESTRICT,
          UNIQUE(organization_id,kind,record_key)
        );
        CREATE INDEX aigo_records_scope ON verifywise.aigo_records(organization_id,kind,project_id);
        CREATE INDEX aigo_records_document ON verifywise.aigo_records USING gin(document);
        CREATE TABLE verifywise.aigo_audit (
          id UUID PRIMARY KEY DEFAULT gen_random_uuid(), organization_id INTEGER NOT NULL REFERENCES verifywise.organizations(id) ON DELETE CASCADE,
          project_id INTEGER, actor_id INTEGER, action TEXT NOT NULL, reason TEXT NOT NULL, before_value JSONB, after_value JSONB,
          created_at TIMESTAMPTZ NOT NULL DEFAULT now()
        );
        CREATE INDEX aigo_audit_scope ON verifywise.aigo_audit(organization_id,project_id,created_at DESC);
      `,
        { transaction },
      );
      for (const table of tables)
        await q.sequelize.query(
          `ALTER TABLE verifywise.${table} ENABLE ROW LEVEL SECURITY;
        CREATE POLICY tenant_isolation ON verifywise.${table} USING(organization_id=current_setting('app.current_org',true)::int) WITH CHECK(organization_id=current_setting('app.current_org',true)::int)`,
          { transaction },
        );
    });
  },
  async down(q) {
    await q.sequelize
      .query(`DROP TABLE IF EXISTS verifywise.aigo_audit,verifywise.aigo_records,verifywise.aigo_identities;
      DROP TRIGGER IF EXISTS aigo_project_identity ON verifywise.projects; DROP FUNCTION IF EXISTS verifywise.aigo_project_identity();
      ALTER TABLE verifywise.projects DROP COLUMN aigo_ai_id,DROP COLUMN aigo_metadata,DROP COLUMN aigo_revision;`);
  },
};
