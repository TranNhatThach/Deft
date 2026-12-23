<!-- product-evolution-memory -->
- **Last Updated:** 2026-12-22
- **Commit / Ref:** d650a3a (+ uncommitted EVO-001/EVO-002 working tree)
- **Status:** Active
- **Confidence:** High
- **Confirmed By:** Unconfirmed (Agent Layer 6 Verified)

# Improvement Experiments Log

## Experiment Entries

### [EXP-001] Reconcile Compliance & Launch Documentation with Commit `d650a3a` (`EVO-001`)
- **Date:** `2026-12-22`
- **Autonomy Level:** `L2`
- **Outcome:** `Succeeded`
- **Hypothesis:** Removing the prohibited bank-grade claim in `README.md`, adding missing Resend env vars in `.env.example`, updating `PRE_LAUNCH_CHECKLIST.md` & `SECURITY_AUDIT.md`, and registering `product-evolution` in `AGENTS.md` will eliminate compliance contradictions and stale launch tracking.
- **What Changed:** Updated `README.md`, `.env.example`, `AGENTS.md`, `PRE_LAUNCH_CHECKLIST.md`, `SECURITY_AUDIT.md`.
- **Before vs. After Evidence:**
  - **Before:** `README.md` advertised *"Bảo mật Cấp Ngân hàng (Bank-grade Security)"* and omitted `web-deft` & v2 modules; `.env.example` lacked `RESEND_API_KEY`/`MAIL_FROM`; checklists reported `73/23/20` tests and pending `expo-secure-store` / `forgot-password` / `localhost:3000` CSP `[FACT]`.
  - **After:** Static scan confirmed **0** prohibited bank-grade claims in root docs; all docs match freshly verified `d650a3a` + `EVO-002` state (`87/44/27 = 158` passing tests) `[FACT]`.
- **Verification Summary:**
  - Visual: `N/A` (documentation & config slice)
  - Functional: `PASS` (cross-checked directly against source files & env usage)
  - Technical: `PASS` (compliance grep 0 hits; zero code regressions)
  - Product Value: `PASS` (closes compliance drift before external launch)
- **Follow-up / Rollback Notes:** Pure Markdown/config edits cleanly revertible via `git checkout -- <files>`.

### [EXP-002] Web Overview Due Recurring Bills Banner & Deep-Link (`EVO-002`)
- **Date:** `2026-12-22`
- **Autonomy Level:** `L2`
- **Outcome:** `Succeeded`
- **Hypothesis:** Surfacing due recurring bills with a 1-click **"Ghi ngay"** CTA on Web `OverviewPage` (matching Mobile `DashboardScreen`) and deep-linking **"Xem tất cả"** to `/budgets?tab=recurring` removes a recurring-bill discovery gap without backend changes.
- **What Changed:**
  - Created `web-deft/src/components/DueRecurringBanner.tsx` (with pure `getDueRecurringItems()` selector)
  - Updated `web-deft/src/pages/OverviewPage.tsx` (concurrent `recurringApi.list()` in `Promise.allSettled`, `handleApplyDueRecurring` with toast + `bumpRevision()` + `refreshUnreadCount?.()`)
  - Updated `web-deft/src/pages/BudgetsPage.tsx` (`resolveBudgetsTab()` + `?tab=recurring` support)
  - Hardened `web-deft/src/components/theme/ThemeDecorations.tsx` (`useOptionalTheme()` on optional overlays)
  - Expanded `web-deft/src/__tests__/overviewAndGoals.test.tsx` (`3 -> 7` tests: 1 Happy Path + 3 Negative/Boundary/Fault/Liveness tests)
- **Before vs. After Evidence:**
  - **Before:** `OverviewPage.tsx` never fetched `recurringApi.list()`; `web-deft` had `11/11` files, `40/40` tests PASS; `FrameDecorationOverlay` crashed outside `ThemeProvider` `[FACT]`.
  - **After:** `OverviewPage.tsx` renders accessible `DueRecurringBanner` when active bills are due `<= today`, supports 1-click apply + error recovery, and `web-deft` passes `npm run lint` (`0`), `npm test` (`11/11 files, 44/44 tests`), and `npm run build` (`0`, `8.95s`) `[FACT]`.
- **Verification Summary:**
  - Visual: `UNVERIFIED` (jsdom rendered DOM & Tailwind tokens verified; live browser screenshot QA across 360px/768px/1280px not run because dev server/backend were not started)
  - Functional: `PASS` (4 new Happy/Boundary/Fault/Liveness tests PASS)
  - Technical: `PASS` (`tsc --noEmit` exit `0`, `vitest run` 44/44 exit `0`, `vite build` exit `0`)
  - Product Value: `PASS` (closes Web–Mobile daily recurring-bill UX parity gap)
- **Follow-up / Rollback Notes:** Run visual check on live `web-deft` dev server (`360px` & `1280px`, Light/Dark) before merging; rollback is a single isolated 5-file revert.

### [EXP-003] Live-Beta Security, Race-Condition & Performance Hardening (`EVO-007` & `EVO-008`)
- **Date:** `2026-12-22`
- **Autonomy Level:** `L2`
- **Outcome:** `Succeeded`
- **Hypothesis:** Closing fail-open password-reset token exposure, adding refresh-token reuse revocation & login timing equalization, fixing `proxy-addr@2.0.8` CVE, stripping `receipt_image` from `getWeeklyAnalytics()`, eliminating N+1 queries in `copyBudgetsFromPeriod()`, and making `recurring.apply()` atomically idempotent will materially lower hack & DoS risk in live beta with zero breaking changes.
- **What Changed:**
  - `backend-deft/src/auth/auth.service.ts` + `auth.service.spec.ts` (fail-closed `ALLOW_DEV_RESET_TOKEN=true`, refresh-token reuse session-family revocation, dummy bcrypt compare on unknown login email)
  - `backend-deft/src/budget-periods/budget-periods.service.ts` + `budget-periods.controller.ts` + `budget-periods.service.spec.ts` (minimal `select` excluding `receipt_image` in `getWeeklyAnalytics`, batched `groupBy` in `copyBudgetsFromPeriod`, `@Throttle(10/60s)`)
  - `backend-deft/src/recurring-transactions/recurring-transactions.service.ts` + `recurring-transactions.controller.ts` + `recurring-transactions.service.spec.ts` (optimistic conditional claim preventing double-apply `ConflictException`, `@Throttle(20/60s)`)
  - `backend-deft/src/main.ts` (`x-powered-by` disabled), `security-headers.middleware.ts` (case-insensitive `NODE_ENV` HSTS + `payment=()`), `query-transactions.dto.ts` & `query-notifications.dto.ts` (`@Max(10000)` page cap)
  - `web-deft/src/api/client.ts` + `client.test.ts` (skip 401 refresh retry on `FORGOT_PASSWORD`/`RESET_PASSWORD`)
  - `backend-deft/package-lock.json` (non-breaking patch: `proxy-addr@2.0.8`, `brace-expansion@1.1.22`, `qs@6.14.4`, `semver`)
- **Before vs. After Evidence:**
  - **Before:** `backend-deft` had 16 prod CVEs (2 critical incl. `proxy-addr` IP spoofing), 87 tests, fail-open `dev_reset_token`, N+1 budget copy, full `receipt_image` fetch in analytics, and raceable `recurring.apply()` `[FACT]`.
  - **After:** `backend-deft` prod CVEs reduced to 13 (0 runtime criticals), `13/13` suites (`89/89` tests PASS), `web-deft` `11/11` files (`45/45` tests PASS, `0` prod vulns), `mobile-deft` `9/9` suites (`27/27` tests PASS) -> **161/161 tests PASS** `[FACT]`.
- **Verification Summary:**
  - Visual: `N/A` (backend API + Axios interceptor hardening)
  - Functional: `PASS` (all new 1:3 security/race/perf regression tests PASS)
  - Technical: `PASS` (`lint`, `test`, `build` exit `0` across all 3 apps)
  - Product Value: `PASS` (directly reduces live-beta compromise, double-charge, and OOM DoS risk)
- **Follow-up / Rollback Notes:** Live Railway env check (`TRUST_PROXY=true`, `NODE_ENV=production`, `RESEND_API_KEY`, `TURNSTILE_SECRET_KEY`) remains an operator action (`EVO-005`).

### [EXP-004] Lazy-Load Receipt Blobs (`EVO-009`) & Zero-PII Beta Metrics SQL
- **Date:** `2026-12-23`
- **Autonomy Level:** `L2`
- **Outcome:** `Succeeded`
- **Hypothesis:** Omitting base64 `receipt_image` blobs from `GET /transactions` list responses (replacing with lightweight `has_receipt` boolean and lazy `GET /transactions/:id` on edit/undo) prevents multi-MB list payloads in live beta without breaking UX; adding a read-only aggregate SQL script answers founder beta-analytics questions without cookies or PII tracking.
- **What Changed:**
  - `shared/types.ts` (added `has_receipt?: boolean` on `Transaction`)
  - `backend-deft/src/transactions/transactions.service.ts` + `transactions.service.spec.ts` (explicit `select` omitting `receipt_image` on `findAll`, lightweight receipt-ID query, new unit test)
  - `web-deft/src/api/services.ts` (`getById`), `TransactionItem.tsx` (`has_receipt`), `TransactionForm.tsx` (lazy fetch + `receiptDirty` guard preventing silent overwrite), `TransactionsPage.tsx` (prefetch receipt before delete so Undo restores full image)
  - `backend-deft/prisma/beta-metrics.sql` (zero-PII aggregate beta KPI queries)
- **Before vs. After Evidence:**
  - **Before:** `GET /transactions?limit=20` could transfer up to `7 MB` of base64 receipt blobs per request `[FACT]`.
  - **After:** List rows omit `receipt_image` completely while preserving receipt badge, edit preview, and delete-Undo; **162/162 tests PASS** (`90` backend, `45` web, `27` mobile) `[FACT]`.
- **Verification Summary:**
  - Visual: `UNVERIFIED` (AuthPage redesign visually verified live prior to EVO-009; Transactions receipt edit drawer not exercised with live DB image yet)
  - Functional: `PASS` (unit tests + TypeScript contract check pass)
  - Technical: `PASS` (`lint`, `test`, `build` exit `0` across all 3 apps)
  - Product Value: `PASS` (protects live-beta speed/memory + unlocks aggregate beta insights)
- **Follow-up / Rollback Notes:** Deploy Web first, then Backend, for zero-downtime compatibility.
