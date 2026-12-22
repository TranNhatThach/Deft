<!-- product-evolution-memory -->
- **Last Updated:** 2026-12-22
- **Commit / Ref:** d650a3a (+ uncommitted EVO-001/EVO-002 working tree)
- **Status:** Active
- **Confidence:** High
- **Confirmed By:** Unconfirmed (Agent Recommendations Executed under L2)

# Product & Architecture Decisions

## Decision Log

### [DEC-001] Use 1-Click Due Recurring Banner on Web Overview Instead of Background Auto-Post Cron
- **Date:** `2026-12-22`
- **Status:** `Accepted`
- **Confirmed By:** Agent Recommendation (Executed in `EVO-002`, aligned with `Deft_MVP_Spec.md`)
- **Context & Problem:** Web `OverviewPage` lacked visibility for overdue/due-today recurring bills that Mobile `DashboardScreen` already surfaced (`[PROB-002]`).
- **Options Considered:**
  1. Option 0 (Do nothing) — Web users must manually remember to open `Budgets -> Recurring`.
  2. Option A (`DueRecurringBanner` + 1-click `recurringApi.apply` + `/budgets?tab=recurring` deep-link) — Zero backend/schema changes, preserves user confirmation before mutating budget spend.
  3. Option B (Background cron job auto-posting recurring bills) — Adds scheduler infrastructure and mutates user budgets silently without user confirmation.
- **Decision & Rationale:** Selected **Option A** (`EVO-002`) and marked **Option B** `Not Recommended` (`EVO-006`). Matches Mobile parity, respects MVP no-cron scope, and preserves explicit user consent over financial entries `[FACT]`.
- **Reopen Conditions:** Only revisit automated posting if post-launch user feedback strongly requests opt-in auto-posting AND background scheduler infra is approved.

### [DEC-002] Keep `password_reset_tokens` Outside `app.current_user_id` RLS Policies
- **Date:** `2026-12-22`
- **Status:** `Accepted`
- **Confirmed By:** Agent Architectural Verification
- **Context & Problem:** Layer 0 schema audit confirmed RLS is enabled on 7 user-scoped tables (`categories`, `budget_periods`, `budgets`, `transactions`, `notifications`, `savings_goals`, `recurring_transactions`) while `password_reset_tokens` and `refresh_tokens` do not enable `app.current_user_id` RLS `[FACT: schema.sql#L758-L771]`.
- **Options Considered:**
  1. Enable `app.current_user_id` RLS on `password_reset_tokens`.
  2. Leave `password_reset_tokens` managed by backend auth service (matching `refresh_tokens`).
- **Decision & Rationale:** Selected **Option 2**. Public `/auth/forgot-password` and `/auth/reset-password` requests run before any authenticated JWT `user_id` exists; forcing `app.current_user_id` RLS without a dedicated auth role would break password reset `[FACT]`.
- **Reopen Conditions:** Revisit only when separating PostgreSQL DB roles (`auth_role` vs `app_user_role`) for live RLS enforcement.

### [DEC-003] Harden Optional Theme Decorations with `useOptionalTheme()`
- **Date:** `2026-12-22`
- **Status:** `Accepted`
- **Confirmed By:** Agent Layer 6 Failure Diagnosis (`EVO-002`)
- **Context & Problem:** Rendering `OverviewPage` with an active period outside `ThemeProvider` threw `Error: useTheme must be used within ThemeProvider` inside `FrameDecorationOverlay`, even though `OverviewPage` already used `useOptionalTheme()` `[FACT: web-deft/src/components/theme/ThemeDecorations.tsx]`.
- **Options Considered:**
  1. Only wrap tests in `ThemeProvider` and leave `FrameDecorationOverlay` brittle.
  2. Switch purely decorative `FrameDecorationOverlay` and `LogoAccessoryBadge` to `useOptionalTheme()`.
- **Decision & Rationale:** Selected **Option 2** — eliminates a latent crash edge case while keeping 100% identical runtime behavior inside `ThemeProvider` `[FACT]`.
- **Reopen Conditions:** None unless decorative overlays ever become mandatory state providers.

### [DEC-004] Defer `GET /transactions` `receipt_image` Lazy-Loading to Coordinated Contract Slice (`EVO-009`)
- **Date:** `2026-12-22`
- **Status:** `Accepted`
- **Confirmed By:** Agent Live-Beta Risk Assessment
- **Context & Problem:** While `getWeeklyAnalytics()` could immediately drop `receipt_image` with zero client impact (`EVO-008`), `web-deft` (`TransactionItem.tsx` & `TransactionsPage.tsx`) currently reads `transaction.receipt_image` directly from `GET /transactions` list rows `[FACT]`.
- **Options Considered:**
  1. Strip `receipt_image` from `GET /transactions` immediately without updating deployed beta clients (breaks receipt preview for live beta Web users).
  2. Add `has_receipt: boolean` alongside an explicit query option or coordinated Web+API rollout (`EVO-009`).
- **Decision & Rationale:** Selected **Option 2** to guarantee zero breaking regressions on live external beta while already neutralizing the worst analytics memory amplification in `EVO-008` `[FACT]`.
- **Reopen Conditions:** Execute `EVO-009` in the next coordinated API + Web release window.
