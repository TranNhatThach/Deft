-- ==============================================================================
-- DEFT Beta Feedback Triage Inbox (Operator Read-Only Query)
-- ==============================================================================

-- 1. Open / Triaged feedback reports (newest first)
SELECT
    f.id,
    f.category,
    f.status,
    f.app_platform,
    f.page_path,
    f.message,
    f.created_at
FROM feedbacks f
WHERE f.status IN ('open', 'triaged')
ORDER BY
    CASE f.category WHEN 'bug' THEN 0 WHEN 'ux' THEN 1 WHEN 'feature' THEN 2 ELSE 3 END,
    f.created_at DESC
LIMIT 50;

-- 2. Summary counts by category & status
SELECT category, status, COUNT(*) AS total
FROM feedbacks
GROUP BY category, status
ORDER BY category, status;
