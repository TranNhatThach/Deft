# PR Ship & Production Audit Checklist

Run this gate before declaring any PR or feature ready to merge.

## 1. The 7 Junior Developer Traps (From `ai-software-architect`)
- [ ] **Foreign Keys & Cascades:** Constraints enabled and `ON DELETE` (`CASCADE` / `RESTRICT` / `SET NULL`) matches `schema.prisma` & `schema.sql`.
- [ ] **Zero N+1 Queries:** No Prisma/SQL queries inside `for`/`map` loops; use `include`, `select`, `groupBy`, or batched queries.
- [ ] **Database Indexes:** `WHERE`, `JOIN`, and `ORDER BY` columns have explicit indexes (`schema.prisma` `@@index` + `schema.sql`).
- [ ] **Proper HTTP Status Codes:** Never return `HTTP 200` with an error payload; emit `400`, `401`, `403`, `404`, `409`, `429` cleanly.
- [ ] **Zero Zombie 401 Loops:** Client auth interceptor clears session and rejects queued requests cleanly when refresh fails.
- [ ] **React Error Boundary:** Root/feature layouts wrapped with `ErrorBoundary` + clean reload recovery (no white screen of death).
- [ ] **No Sample Secrets or Open CORS in Prod:** Production env enforces real secrets and explicit CORS origin allowlists.

## 2. Five-Axis Code Review Gate
1. **Security:** Input validation (`whitelist: true`), `user_id` ownership check, no secrets, no XSS/SQLi/IDOR.
2. **Correctness:** Edge cases (`null`, `0`, empty lists, timezone boundaries, concurrent requests, rollback on partial DB failure).
3. **Maintainability:** Small single-purpose functions (<50 lines), shallow nesting, no duplicated logic, clear why-comments.
4. **Architecture:** Respects `shared/types.ts` contracts; business logic stays in backend services, not leaked into UI components.
5. **Testing & Evidence:** Fresh `tsc --noEmit`, unit/integration tests (`1 Happy : 3 Negative`), build check, and live UI visual inspection.

## 3. Privacy, Licensing & Launch Compliance Check
- [ ] **Consent & Legal Links:** New registration/onboarding/tracking flows enforce Privacy Policy + Terms links and explicit consent (plus cookie banner if web analytics/tracking exists).
- [ ] **User Data Deletion:** Account/data mutations preserve cascade deletion (`DELETE /users/me`) without orphan PII.
- [ ] **Assets & OSS Licenses:** Only licensed fonts/icons (`lucide-react*`) and compatible OSS dependencies; no copied competitor UI/copy, fake testimonials, or unverified claims.
- [ ] **AI Disclosure & Fintech Guardrail:** Any AI-generated text is labeled clearly; no unlicensed e-wallet/payment/lending logic added without legal gate (`app-compliance-launch-gate`).

## 4. Clean PR Packaging
- Scope strictly matches task (no drive-by edits to unrelated files).
- Explicit list of changed files, exact verification command outputs, known limitations / `needs_validation` items, and rollback plan.
- Never execute `git commit`, `git push`, or `gh pr create` unless explicitly instructed in the user's request.
