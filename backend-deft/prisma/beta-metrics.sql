-- ==============================================================================
-- DEFT Live Beta — Anonymous Aggregate Product Metrics (Read-Only, Zero PII)
-- Run inside Railway PostgreSQL Query Console whenever reviewing beta adoption.
-- Never selects emails, display names, notes, or receipt images.
-- ==============================================================================

-- 1. Overall Funnel & Feature Adoption Snapshot
SELECT
    COUNT(*)                                                                  AS total_users,
    COUNT(*) FILTER (WHERE created_at >= NOW() - INTERVAL '7 days')           AS signups_last_7d,
    COUNT(*) FILTER (WHERE created_at >= NOW() - INTERVAL '30 days')          AS signups_last_30d,
    (SELECT COUNT(DISTINCT user_id) FROM budget_periods)                      AS users_with_period,
    (SELECT COUNT(DISTINCT user_id) FROM transactions)                        AS users_with_txn,
    (SELECT COUNT(DISTINCT user_id) FROM transactions
      WHERE created_at >= NOW() - INTERVAL '7 days')                          AS wau_loggers_7d,
    (SELECT COUNT(DISTINCT user_id) FROM transactions
      WHERE created_at >= NOW() - INTERVAL '30 days')                         AS mau_loggers_30d,
    (SELECT COUNT(DISTINCT user_id) FROM recurring_transactions)              AS users_with_recurring,
    (SELECT COUNT(DISTINCT user_id) FROM savings_goals)                       AS users_with_goals,
    (SELECT COUNT(*) FROM transactions WHERE receipt_image IS NOT NULL)       AS total_receipt_uploads
FROM users;

-- 2. Weekly Activity Trend (Last 6 Weeks)
SELECT
    DATE_TRUNC('week', created_at)::DATE                                      AS week_start,
    COUNT(*)                                                                  AS txns_created,
    COUNT(DISTINCT user_id)                                                   AS active_users,
    ROUND(COUNT(*)::NUMERIC / NULLIF(COUNT(DISTINCT user_id), 0), 1)          AS avg_txns_per_user
FROM transactions
WHERE created_at >= NOW() - INTERVAL '6 weeks'
GROUP BY 1
ORDER BY 1 DESC;

-- 3. Threshold Alert Engagement (Read Rate)
SELECT
    type,
    COUNT(*)                                                                  AS total_alerts,
    COUNT(*) FILTER (WHERE is_read = TRUE)                                    AS read_alerts,
    ROUND(
        100.0 * COUNT(*) FILTER (WHERE is_read = TRUE) / NULLIF(COUNT(*), 0),
        1
    )                                                                         AS read_rate_percent
FROM notifications
GROUP BY 1
ORDER BY 1;
