-- Migration: Add privacy-minimized activity_logs table for admin observability
-- Strictly stores event types & safe non-financial metadata (max 90 days retention).

DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'activity_category') THEN
        CREATE TYPE activity_category AS ENUM ('auth', 'feature', 'admin');
    END IF;
END
$$;

CREATE TABLE IF NOT EXISTS activity_logs (
    id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id    UUID NULL,
    category   activity_category NOT NULL,
    action     VARCHAR(80) NOT NULL,
    platform   VARCHAR(20) NULL,
    metadata   JSONB NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CONSTRAINT fk_activity_logs_user
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL,
    CONSTRAINT chk_activity_logs_action_length
        CHECK (char_length(btrim(action)) >= 2)
);

CREATE INDEX IF NOT EXISTS idx_activity_logs_created
    ON activity_logs(created_at DESC);

CREATE INDEX IF NOT EXISTS idx_activity_logs_category_created
    ON activity_logs(category, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_activity_logs_user_created
    ON activity_logs(user_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_activity_logs_action_created
    ON activity_logs(action, created_at DESC);

ALTER TABLE activity_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE activity_logs FORCE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS p_user_isolation_activity_logs ON activity_logs;
CREATE POLICY p_user_isolation_activity_logs ON activity_logs
    FOR ALL
    USING (user_id = NULLIF(current_setting('app.current_user_id', true), '')::UUID)
    WITH CHECK (user_id = NULLIF(current_setting('app.current_user_id', true), '')::UUID);
