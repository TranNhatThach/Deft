-- Idempotent additive migration for `published_themes` table (global Theme Gallery release).
CREATE TABLE IF NOT EXISTS published_themes (
    id           VARCHAR(64) PRIMARY KEY,
    name         VARCHAR(100) NOT NULL,
    status       VARCHAR(20) NOT NULL DEFAULT 'draft',
    manifest     JSONB NOT NULL,
    published_at TIMESTAMPTZ NULL,
    created_by   UUID NULL,
    created_at   TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at   TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CONSTRAINT fk_published_themes_creator
        FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE SET NULL,
    CONSTRAINT chk_published_themes_status
        CHECK (status IN ('draft', 'published')),
    CONSTRAINT chk_published_themes_id
        CHECK (id ~ '^[a-z0-9][a-z0-9-_]{1,62}$')
);

CREATE INDEX IF NOT EXISTS idx_published_themes_status_updated
    ON published_themes(status, updated_at DESC);

DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM pg_proc WHERE proname = 'fn_auto_update_timestamp') THEN
        DROP TRIGGER IF EXISTS trg_published_themes_updated_at ON published_themes;
        CREATE TRIGGER trg_published_themes_updated_at
            BEFORE UPDATE ON published_themes
            FOR EACH ROW EXECUTE FUNCTION fn_auto_update_timestamp();
    END IF;
END
$$;
