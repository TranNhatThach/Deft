<!-- product-evolution-memory -->
- **Last Updated:** 2026-12-22
- **Commit / Ref:** d650a3a (+ uncommitted EVO-001/EVO-002 working tree)
- **Status:** Active
- **Confidence:** High
- **Confirmed By:** Unconfirmed (Agent Discovery)

# User Journeys & Friction Map

## Journey 1: First-Time Onboarding & Budget Setup
- **Persona:** New user / student starting monthly budget tracking `[HYPOTHESIS: grounded in StudentOnboardingWizard]`
- **Trigger & Goal:** Sign up, accept Terms/Privacy consent, and create first monthly budget period with default categories.
- **Observed Steps:**
  1. Register with email, display name, strong password, and mandatory Terms/Privacy consent (`web-deft/src/pages/AuthPage.tsx`, `mobile-deft/src/screens/RegisterScreen.tsx`) `[FACT]`
  2. Backend seeds 7 default Vietnamese categories automatically on registration (`backend-deft/src/auth/auth.service.ts`) `[FACT]`
  3. Empty Overview/Dashboard presents 30-second Student Preset onboarding (`Tiết kiệm 3tr` / `Tiêu chuẩn 5tr` / `Thoải mái 8tr`) or custom period modal `[FACT: OverviewPage.tsx, DashboardScreen.tsx]`
- **Observed Friction / Drop-off Risks:**
  - Live email delivery for password recovery requires `RESEND_API_KEY` configured in production (`backend-deft/src/auth/mail.service.ts`) `[FACT]`
- **Error & Recovery Behavior:** Inline form validation, consent-block guard verified by unit tests, clean retry banners `[FACT]`

## Journey 2: Daily Expense Capture & Threshold Feedback
- **Persona:** Active budgeter logging daily spending `[FACT]`
- **Trigger & Goal:** Record an expense in seconds and immediately see remaining budget + threshold status.
- **Observed Steps:**
  1. Use `SmartQuickAddBar` or "+ Giao dịch" drawer/modal (`OverviewPage.tsx`, `DashboardScreen.tsx`) `[FACT]`
  2. Optional receipt attachment (`receipt_image`) available on Web (`TransactionForm.tsx`) `[FACT]`
  3. Backend atomically inserts transaction, updates `budgets.spent_amount`, and emits deduplicated 50/70/80/100% alerts `[FACT: backend-deft/src/transactions/]`
- **Observed Friction / Drop-off Risks:**
  - **Mobile receipt gap (`EVO-003`):** Users on Mobile cannot attach receipt photos even though the schema, API, and Web client support `receipt_image` `[FACT]`
- **Error & Recovery Behavior:** Closed-period mutations rejected with HTTP `400`; API errors surfaced via toast/inline banners `[FACT]`

## Journey 3: Settling Due Recurring Bills
- **Persona:** User with monthly rent, internet, or subscription bills `[FACT]`
- **Trigger & Goal:** Notice an overdue/due-today recurring bill upon opening DEFT and post it in one click.
- **Observed Steps:**
  1. Open Dashboard (Mobile) or Overview (Web): active items with `next_due_date <= today` appear in the Due Recurring banner (`DashboardScreen.tsx`, `DueRecurringBanner.tsx` added in `EVO-002`) `[FACT]`
  2. Click **"Ghi ngay"** -> posts `POST /recurring-transactions/:id/apply`, advances `next_due_date`, refreshes summary & unread alerts, or click **"Xem tất cả"** -> `/budgets?tab=recurring` `[FACT]`
- **Observed Friction / Drop-off Risks:**
  - Previously missing on Web Overview -> **Resolved in `EVO-002`** `[FACT]`
  - Mobile `BudgetScreen.tsx` / `DashboardScreen.tsx` still swallow secondary fetch errors silently via `.catch(() => [])` -> tracked in `EVO-004` `[FACT]`
- **Error & Recovery Behavior:** On Web, `recurringApi.list()` failure degrades gracefully without breaking Overview; `recurringApi.apply()` failure shows error toast and re-enables CTA cleanly `[FACT: verified by Vitest]`
