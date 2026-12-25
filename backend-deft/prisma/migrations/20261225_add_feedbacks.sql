-- Idempotent additive migration for `feedbacks` table (safe for live beta PostgreSQL).
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'feedback_category') THEN
        CREATE TYPE feedback_category AS ENUM ('bug', 'ux', 'feature', 'other');
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'feedback_status') THEN
        CREATE TYPE feedback_status AS ENUM ('open', 'triaged', 'resolved', 'dismissed');
    END IF;
END
$$;

CREATE TABLE IF NOT EXISTS feedbacks (
    id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id      UUID NOT NULL,
    category     feedback_category NOT NULL,
    message      VARCHAR(2000) NOT NULL,
    page_path    VARCHAR(200) NULL,
    app_platform VARCHAR(20) NOT NULL DEFAULT 'web',
    status       feedback_status NOT NULL DEFAULT 'open',
    created_at   TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at   TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CONSTRAINT fk_feedbacks_user
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    CONSTRAINT chk_feedbacks_message_length
        CHECK (char_length(btrim(message)) >= 5),
    CONSTRAINT chk_feedbacks_platform
        CHECK (app_platform IN ('web', 'mobile', 'mobile-web'))
);

CREATE INDEX IF NOT EXISTS idx_feedbacks_user_created
    ON feedbacks(user_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_feedbacks_status_created
    ON feedbacks(status, created_at DESC);

DROP TRIGGER IF EXISTS trg_feedbacks_updated_at ON feedbacks;
CREATE TRIGGER trg_feedbacks_updated_at
    BEFORE UPDATE ON feedbacks
    FOR EACH ROW EXECUTE FUNCTION fn_auto_update_timestamp();

ALTER TABLE feedbacks ENABLE ROW LEVEL SECURITY;
ALTER TABLE feedbacks FORCE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS p_user_isolation_feedbacks ON feedbacks;
CREATE POLICY p_user_isolation_feedbacks ON feedbacks
    FOR ALL
    USING (user_id = NULLIF(current_setting('app.current_user_id', true), '')::UUID)
    WITH CHECK (user_id = NULLIF(current_setting('app.current_user_id', true), '')::UUID);
