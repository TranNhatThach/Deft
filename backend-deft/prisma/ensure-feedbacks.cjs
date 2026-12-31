/* eslint-disable no-console */
/**
 * Idempotent additive migration runner executed before starting dist/main.js in production.
 * Ensures `feedbacks` and `published_themes` tables, enums, indexes, triggers, and RLS exist.
 * Safe to run repeatedly on every container boot without opening a public DB TCP proxy.
 */
const { PrismaClient } = require('@prisma/client');

const STATEMENTS = [
  `DO $$
  BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'feedback_category') THEN
      CREATE TYPE feedback_category AS ENUM ('bug', 'ux', 'feature', 'other');
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'feedback_status') THEN
      CREATE TYPE feedback_status AS ENUM ('open', 'triaged', 'resolved', 'dismissed');
    END IF;
  END $$`,
  `CREATE TABLE IF NOT EXISTS feedbacks (
    id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id      UUID NOT NULL,
    category     feedback_category NOT NULL,
    message      VARCHAR(2000) NOT NULL,
    page_path    VARCHAR(200) NULL,
    app_platform VARCHAR(20) NOT NULL DEFAULT 'web',
    status       feedback_status NOT NULL DEFAULT 'open',
    created_at   TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at   TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT fk_feedbacks_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    CONSTRAINT chk_feedbacks_message_length CHECK (char_length(btrim(message)) >= 5),
    CONSTRAINT chk_feedbacks_platform CHECK (app_platform IN ('web', 'mobile', 'mobile-web'))
  )`,
  `CREATE INDEX IF NOT EXISTS idx_feedbacks_user_created ON feedbacks(user_id, created_at DESC)`,
  `CREATE INDEX IF NOT EXISTS idx_feedbacks_status_created ON feedbacks(status, created_at DESC)`,
  `DO $$
  BEGIN
    IF EXISTS (SELECT 1 FROM pg_proc WHERE proname = 'fn_auto_update_timestamp') THEN
      DROP TRIGGER IF EXISTS trg_feedbacks_updated_at ON feedbacks;
      CREATE TRIGGER trg_feedbacks_updated_at
        BEFORE UPDATE ON feedbacks
        FOR EACH ROW EXECUTE FUNCTION fn_auto_update_timestamp();
    END IF;
  END $$`,
  `ALTER TABLE feedbacks ENABLE ROW LEVEL SECURITY`,
  `ALTER TABLE feedbacks FORCE ROW LEVEL SECURITY`,
  `DROP POLICY IF EXISTS p_user_isolation_feedbacks ON feedbacks`,
  `CREATE POLICY p_user_isolation_feedbacks ON feedbacks
    FOR ALL
    USING (user_id = NULLIF(current_setting('app.current_user_id', true), '')::UUID)
    WITH CHECK (user_id = NULLIF(current_setting('app.current_user_id', true), '')::UUID)`,
  `CREATE TABLE IF NOT EXISTS published_themes (
    id           VARCHAR(64) PRIMARY KEY,
    name         VARCHAR(100) NOT NULL,
    status       VARCHAR(20) NOT NULL DEFAULT 'draft',
    manifest     JSONB NOT NULL,
    published_at TIMESTAMPTZ NULL,
    created_by   UUID NULL,
    created_at   TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at   TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT fk_published_themes_creator FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE SET NULL,
    CONSTRAINT chk_published_themes_status CHECK (status IN ('draft', 'published')),
    CONSTRAINT chk_published_themes_id CHECK (id ~ '^[a-z0-9][a-z0-9-_]{1,62}$')
  )`,
  `CREATE INDEX IF NOT EXISTS idx_published_themes_status_updated ON published_themes(status, updated_at DESC)`,
  `DO $$
  BEGIN
    IF EXISTS (SELECT 1 FROM pg_proc WHERE proname = 'fn_auto_update_timestamp') THEN
      DROP TRIGGER IF EXISTS trg_published_themes_updated_at ON published_themes;
      CREATE TRIGGER trg_published_themes_updated_at
        BEFORE UPDATE ON published_themes
        FOR EACH ROW EXECUTE FUNCTION fn_auto_update_timestamp();
    END IF;
  END $$`,
  `DO $$
  BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'activity_category') THEN
      CREATE TYPE activity_category AS ENUM ('auth', 'feature', 'admin');
    END IF;
  END $$`,
  `CREATE TABLE IF NOT EXISTS activity_logs (
    id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id    UUID NULL,
    category   activity_category NOT NULL,
    action     VARCHAR(80) NOT NULL,
    platform   VARCHAR(20) NULL,
    metadata   JSONB NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT fk_activity_logs_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL,
    CONSTRAINT chk_activity_logs_action_length CHECK (char_length(btrim(action)) >= 2)
  )`,
  `CREATE INDEX IF NOT EXISTS idx_activity_logs_created ON activity_logs(created_at DESC)`,
  `CREATE INDEX IF NOT EXISTS idx_activity_logs_category_created ON activity_logs(category, created_at DESC)`,
  `CREATE INDEX IF NOT EXISTS idx_activity_logs_user_created ON activity_logs(user_id, created_at DESC)`,
  `CREATE INDEX IF NOT EXISTS idx_activity_logs_action_created ON activity_logs(action, created_at DESC)`,
  `ALTER TABLE activity_logs ENABLE ROW LEVEL SECURITY`,
  `ALTER TABLE activity_logs FORCE ROW LEVEL SECURITY`,
  `DROP POLICY IF EXISTS p_user_isolation_activity_logs ON activity_logs`,
  `CREATE POLICY p_user_isolation_activity_logs ON activity_logs
    FOR ALL
    USING (user_id = NULLIF(current_setting('app.current_user_id', true), '')::UUID)
    WITH CHECK (user_id = NULLIF(current_setting('app.current_user_id', true), '')::UUID)`,
];

async function main() {
  if (!process.env.DATABASE_URL) {
    console.warn('[migrate] DATABASE_URL missing — skipping ensure-feedbacks.');
    return;
  }
  const prisma = new PrismaClient();
  try {
    await prisma.$connect();
    for (const sql of STATEMENTS) {
      await prisma.$executeRawUnsafe(sql);
    }
    console.log('[migrate] feedbacks, published_themes & activity_logs schemas ensured successfully.');
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((err) => {
  console.error('[migrate] Failed to ensure schemas:', err.message);
  process.exit(1);
});
