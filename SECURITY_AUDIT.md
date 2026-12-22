# DEFT Security & Compliance Audit Report

**Project:** DEFT — Personal Finance & Budget Management System (`backend-deft`, `web-deft`, `mobile-deft`, `shared/`)  
**Audit Date:** 2026-12-22 (reconciled against commit `d650a3a` + Live-Beta Hardening `EVO-001`/`EVO-002`/`EVO-007`/`EVO-008`)  
**Methodology:** Two-Stage Independent Review (`Stage 1 Spec & Cross-App Contract Compliance` -> `Stage 2 Cloudflare Edge Security, 7 Junior Developer Traps & Compliance Launch Gate`)  
**Status:** Source-level hardening complete (`0 CRITICAL`, `0 HIGH` open). Deployment/runtime items listed under Section 6 require live environment verification (`NEEDS_VALIDATION`).

---

## 1. Endpoint & Rate Limiting Matrix

| Route Group | Auth / Guard | Rate Limit | Cache Policy |
| :--- | :--- | :--- | :--- |
| `GET /health` | `@Public()` | Global (`100 / 60s`) | Default |
| `POST /auth/register`, `/login`, `/refresh` | `@Public()` (+ optional Turnstile `siteverify`) | `5 / 15m` (`900000ms`) | `private, no-store` |
| `POST /auth/logout` | `@Public()` (token-hash revocation) | Global (`100 / 60s`) | `private, no-store` |
| `POST /auth/change-password` | JWT Bearer | `5 / 15m` (`900000ms`) | `private, no-store` |
| `GET / PATCH / DELETE /users/me`, `GET /users/me/export` | JWT Bearer | Global (`100 / 60s`) | `private, no-store` |
| `/categories/*`, `/budget-periods/*` (incl. `summary`, `weekly-analytics`), `/budgets/*`, `/savings-goals/*` (incl. `top-up`), `/transactions/*`, `/incomes/*`, `/notifications/*` | JWT Bearer + `ParseUUIDPipe({ version: '4' })` + strict `user_id` ownership | Global (`100 / 60s`) | `private, no-store` |

---

## 2. Hardened Controls Verified in Source

- **Secrets & Production Fail-Fast (`env.validation.ts`):** Aborts startup in `production` when `JWT_ACCESS_SECRET` / `JWT_REFRESH_SECRET` is missing, `< 32` chars, matches known placeholders, or are identical. Zero hardcoded secret fallbacks in `auth.service.ts` / `jwt.strategy.ts`. Zero `Math.random()` across `backend-deft/src`, `web-deft/src`, and `mobile-deft/src`.
- **Transport, CORS & Edge Headers (`main.ts`, `SecurityHeadersMiddleware`, `web-deft/public/_headers`):**
  - Explicit `CORS_ALLOWED_ORIGINS` allowlist in production (fail-closed when unset); `1mb` JSON/URL-encoded body limit; optional `TRUST_PROXY`.
  - `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy`, `Permissions-Policy`, `CSP`, and HSTS (`production`).
  - `Cache-Control: private, no-store` + `Vary: Authorization, Origin` emitted in middleware for ALL non-`/health` routes (including `401`/`404`/`429` error responses).
- **Auth & Session Lifecycle:**
  - Strong password policy (`8..128` chars, uppercase, digit, special char).
  - Refresh token hashed with SHA-256 (`crypto.randomBytes(40)`), rotated atomically via conditional `updateMany({ where: { id, revoked_at: null } })`, with **reuse detection** (replaying an already-revoked token revokes all active sessions for that user immediately).
  - Fail-closed password reset (`forgotPassword`): `dev_reset_token` is never exposed unless `NODE_ENV` is explicitly `development`/`test` AND `ALLOW_DEV_RESET_TOKEN=true` AND email was not sent; `login()` equalizes timing via dummy bcrypt compare on unknown emails.
  - `POST /auth/change-password` revokes all active refresh tokens atomically; both Web and Mobile exclude `/auth/change-password`, `/auth/forgot-password`, and `/auth/reset-password` from 401 refresh retry.
  - `app.disable('x-powered-by')` hides Express stack fingerprint; case-insensitive `NODE_ENV` HSTS + `payment=()` in `Permissions-Policy`; deep-OFFSET DoS prevented via `@Max(10000)` on `page`.
  - Performance & financial concurrency: `getWeeklyAnalytics()` uses minimal `select` excluding `receipt_image` blobs; `copyBudgetsFromPeriod()` uses batched `groupBy` (0 N+1) + `@Throttle(10/60s)`; `RecurringTransactionsService.apply()` uses optimistic conditional claim (`ConflictException` on double-apply) + `@Throttle(20/60s)`.
  - Web access token lives strictly in memory; `onAuthFailure` resets UI state cleanly (zero Zombie 401 loops).
- **Atomicity, Validation & Financial Invariants:**
  - Global `ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true })`.
  - All amount DTOs bounded to `[0.01, 999999999999.99]` (`DECIMAL(14,2)`); strict Y/M/D round-trip date parsing; decimal burn-rate rounding for small non-VND spend.
  - `TransactionsService.update/remove` block mutations on `closed` periods (`400 BadRequestException`).
  - Atomic `$transaction` wrapping across `auth`, `budget-periods`, `budgets`, `transactions`, `savings-goals`, and `users/me` FK-safe cascade delete.
  - `alert_logs` partial unique indexes (`WHERE category_id IS NOT NULL` / `WHERE category_id IS NULL`) + `createMany({ skipDuplicates: true })`.
  - Parameterized `set_config` in `PrismaService.withUserRls`; zero raw SQL string interpolation.
  - `HttpExceptionFilter` maps `P2002->409`, `P2025->404`, `P2023/P2003/P2000/22003->400` without leaking SQL/stack.
- **Compliance & UI Hygiene:**
  - Explicit `accepted_terms: true` consent + `consent_accepted_at` / `privacy_policy_version` stored on registration.
  - Self-service `DELETE /users/me` cascade deletion + `GET /users/me/export` data portability (excludes `password_hash` and `refresh_tokens`).
  - Privacy Policy & Terms modals across Web and Mobile; OWASP formula-injection escaping on CSV export; zero `innerHTML`/`dangerouslySetInnerHTML`/`mockServer.ts`/decorative emojis/unverified marketing claims.
- **Container Hardening:** `Dockerfile` runs as non-root `USER node` with `HEALTHCHECK` on `/health`; `docker-compose.yml` binds Postgres to `127.0.0.1:${POSTGRES_PORT:-5432}:5432` and requires explicit `POSTGRES_PASSWORD` / `DATABASE_URL`.

---

## 3. Residual Hardening Backlog (Non-Blocking Tracked Items)

| Item | Severity | Notes |
| :--- | :--- | :--- |
| Wire `PrismaService.withUserRls` under dedicated non-superuser DB role | Medium | `FORCE ROW LEVEL SECURITY` policies are defined for all 7 user-scoped tables in `schema.sql` (`categories`, `budget_periods`, `budgets`, `transactions`, `notifications`, `savings_goals`, `recurring_transactions`), while current ORM services enforce `where: { user_id }`. |
| Migrate Mobile tokens from `AsyncStorage` to `expo-secure-store` | **Done** | Implemented in `mobile-deft/src/utils/secureStorage.ts` (Keychain/Keystore on native + one-time legacy `AsyncStorage` migration; `AsyncStorage` fallback on web). |
| Enforce `TURNSTILE_SECRET_KEY` on production Web + coordinate Mobile attestation | Medium | Web resets single-use Turnstile widget on failed submit; mobile auth does not yet pass `turnstile_token`. |
| Upgrade Web `refresh_token` from `sessionStorage` to `httpOnly; Secure; SameSite=Lax` cookie | Low | Requires backend cookie-setting auth flow. |
| Dynamic `AUTH_THROTTLE_TTL` / `AUTH_THROTTLE_LIMIT` env wiring | Low | Currently hardcoded `{ limit: 5, ttl: 900000 }` on auth routes. |
| Full multi-page server CSV export (Web) & `Share` file export for large JSON (Mobile) | Low | Current Web CSV exports the loaded page (`<= 20` rows). |

---

## 4. `NEEDS_VALIDATION` Before Public Production Launch

1. **Live PostgreSQL 16 verification:** Start Docker Desktop / PostgreSQL, apply `schema.sql` (do not rely on `prisma db push` alone for partial unique indexes, triggers, CHECK constraints, and RLS policies), run `npx prisma db push --skip-generate` check or migration baseline, run `npm run prisma:seed` twice (idempotency check), and verify `/health` + E2E API flows.
2. **Dependency CVE & OSS license scan:**
   - `npm audit --omit=dev` (2026-12-20):
     - `web-deft`: **0 vulnerabilities**.
     - `backend-deft`: **13 vulnerabilities** (`5 moderate, 7 high, 1 critical` — reduced from `18` after safe `npm audit fix` patched **Critical `proxy-addr@2.0.8` IP spoofing**, **High `brace-expansion@1.1.22`**, `qs@6.14.4`, and `semver`; remaining install-time `node-tar` via `bcrypt@5` and NestJS 10 -> 12 require planned major-upgrade PRs, do not blind `--force`).
     - `mobile-deft`: **56 vulnerabilities** (`37 moderate, 17 high, 2 critical`) — transitive Expo SDK 53 / Metro / `ws` chain (requires planned Expo SDK upgrade).
   - `npx license-checker` OSS license audit still pending prior to public commercial launch.
3. **Production edge & hosting configuration:** `web-deft/public/_headers` CSP `connect-src` now targets `https://deft-backend-production.up.railway.app` and `https://*.deft.app`; verify `VITE_API_URL`, `RESEND_API_KEY` / `MAIL_FROM`, Cloudflare WAF rate limiting, TLS termination, and Zero Trust Access on internal endpoints.
4. **Legal counsel review:** Have licensed counsel review Privacy Policy / Terms text for Vietnam Decree 13/2023/NĐ-CP, Personal Data Protection Law, Decree 52/2013/NĐ-CP (if monetization added), GDPR/CCPA, and SBV fintech scope boundaries.
