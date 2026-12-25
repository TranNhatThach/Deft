<!-- product-evolution-memory -->
- **Last Updated:** 2026-12-25
- **Commit / Ref:** 6d04a7e (+ uncommitted FeedbackModule / FeedbackModal slice)
- **Status:** Active
- **Confidence:** High
- **Confirmed By:** Unconfirmed (Agent Discovery + Fresh Automated Runs)

# Current State Assessment

## Capability Classification

| Capability | State | Verification Evidence / Observed Gaps |
| :--- | :--- | :--- |
| Schema Sync (`schema.sql` <-> `backend-deft/prisma/schema.sql`) | `Implemented and Verified` | SHA-256 identical (`A06E06DB...82A204`) `[FACT]` |
| Auth, Refresh Rotation, Reuse Detection, Fail-Closed Password Reset, Consent & Privacy | `Implemented and Verified` | `backend-deft` 89/89 tests PASS (fail-closed `dev_reset_token`, refresh-token reuse session-family revocation, login bcrypt timing equalization, `proxy-addr@2.0.8` CVE fix); Web `client.test.ts` 7/7 PASS (`forgot`/`reset` excluded from 401 refresh); live Railway env (`TRUST_PROXY`, `NODE_ENV=production`, `RESEND_API_KEY`, `TURNSTILE_SECRET_KEY`) remains `Unknown / Unverified` `[FACT]` |
| Budget Periods, Category Budgets, Burn-Rate & Weekly Analytics | `Implemented and Verified` | `getWeeklyAnalytics` now uses minimal `select` excluding `receipt_image` blobs; `copyBudgetsFromPeriod` uses single batched `groupBy` (0 N+1) + `@Throttle(10/60s)` `[FACT]` |
| Transactions, Smart Quick-Add & CSV Export | `Implemented and Verified` | Formula-injection escaping verified; `page <= 10000` cap; `EVO-009` lazy-loads `receipt_image` via `GET /transactions/:id` with `has_receipt` on list rows `[FACT]` |
| Recurring Transactions + 1-Click Due Banner (Web & Mobile) | `Implemented and Verified` | Atomic optimistic claim in `apply()` prevents double-apply race (`ConflictException`) + `@Throttle(20/60s)`; Web `DueRecurringBanner` + `/budgets?tab=recurring` verified by 4 new Vitest tests `[FACT]` |
| Receipt Image Attachment (`receipt_image`) | `Partially Implemented` | Implemented in `schema.sql`, `shared/types.ts`, `backend-deft`, and `web-deft` (`TransactionForm.tsx`, `TransactionItem.tsx`); **0 references in `mobile-deft/src`** `[FACT]` |
| Savings Goals (`savings_goals` + `top-up`) | `Implemented and Verified` | Backend + Web `GoalsPage` + Mobile `GoalsScreen` tests PASS `[FACT]` |
| Threshold Notifications (`50/70/80/100%`) | `Implemented and Verified` | Deduplicated partial unique indexes in `schema.sql` + Backend/Web/Mobile tests PASS `[FACT]` |
| ThemeSkin V2 + Optional Decorations + Vinyl Player | `Implemented and Verified` | `themeModule.test.tsx`, `vinylPlayer.test.tsx`, and Mobile `shared theme sync contract` PASS; `ThemeDecorations.tsx` hardened with `useOptionalTheme()` `[FACT]` |
| Live PostgreSQL 16 E2E, Resend Prod Email, `npx license-checker`, Official `1024x1024` Mobile Store Assets | `Unknown / Unverified` | Requires live runtime environment, legal counsel sign-off, and final design assets (`PRE_LAUNCH_CHECKLIST.md`) `[FACT]` |

## Documentation vs. Code Drift
- **Resolved in `EVO-001` (2026-12-22):** Removed prohibited *"Bảo mật Cấp Ngân hàng"* claim from `README.md`, added `web-deft` & v2 features to `README.md`, added `RESEND_API_KEY`/`MAIL_FROM` to root `.env.example`, reconciled `PRE_LAUNCH_CHECKLIST.md` & `SECURITY_AUDIT.md` with `d650a3a` (`expo-secure-store`, Resend password reset, production CSP origin, updated test counts), and registered `product-evolution` in `AGENTS.md` `[FACT]`.
- **Remaining Low-Priority Drift:** `Deft_MVP_Spec.md` and `Deft_UIUX_Spec.md` remain original historical baseline specs predating `savings_goals`, `recurring_transactions`, `receipt_image`, and `ThemeSkin V2` `[FACT]`.

## Baseline Verification Snapshot
| Check | Command | Exit Code / Status | Date |
| :--- | :--- | :--- | :--- |
| In-App Feedback & Beta Bug Reports (`feedbacks`) | `Implemented but Incomplete` | Contract + Prisma/SQL (`34A862B5...`) + `FeedbackModule` + Web `FeedbackModal` + `170/170` tests PASS; pending SQL migration on live Railway Postgres, `FEEDBACK_NOTIFY_EMAIL` env, and Mobile UI button `[FACT]` |
| Backend Lint / Test / Build (post-Feedback) | `cd backend-deft; npm run lint; npm test -- --no-cache; npm run build` | `PASS (0)` — `14/14 suites, 94/94 tests` | `2026-12-25` |
| Web Lint / Test / Build (post-Feedback) | `cd web-deft; npm run lint; npm test; npm run build` | `PASS (0)` — `12/12 files, 49/49 tests` | `2026-12-25` |
| Mobile Lint / Test | `cd mobile-deft; npm run lint; npm test` | `PASS (0)` — `9/9 suites, 27/27 tests` | `2026-12-25` |
| Live Browser Visual QA (`web-deft`) | Not executed in headless L2 cycle | `UNVERIFIED` (manual/browser visual check recommended) | `2026-12-22` |
