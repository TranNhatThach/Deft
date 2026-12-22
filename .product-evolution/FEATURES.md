<!-- product-evolution-memory -->
- **Last Updated:** 2026-12-22
- **Commit / Ref:** d650a3a (+ uncommitted EVO-001/EVO-002 working tree)
- **Status:** Active
- **Confidence:** High
- **Confirmed By:** Unconfirmed (Agent Discovery)

# Feature Inventory

## Core Modules & Capabilities

| Feature / Module | User Value | Platforms / Surfaces | Evidence (Paths) | Notes / Gaps |
| :--- | :--- | :--- | :--- | :--- |
| Auth, Sessions & Password Reset | Register with consent, login, refresh token rotation, change password, Resend forgot/reset password | API, Web, Mobile | `backend-deft/src/auth/`, `web-deft/src/pages/AuthPage.tsx`, `mobile-deft/src/screens/LoginScreen.tsx`, `mobile-deft/src/utils/secureStorage.ts` `[FACT]` | Live Resend email delivery & live Turnstile check still `NEEDS_VALIDATION` |
| Account & Privacy Controls | Profile/currency update, JSON data export, permanent FK-safe account deletion | API, Web, Mobile | `backend-deft/src/users/`, `web-deft/src/pages/SettingsPage.tsx`, `mobile-deft/src/screens/SettingsScreen.tsx` `[FACT]` | Compliant with consent & deletion engineering gates |
| Categories CRUD | Custom expense/income categories with unified Lucide icons | API, Web, Mobile | `backend-deft/src/categories/`, `web-deft/src/pages/BudgetsPage.tsx`, `mobile-deft/src/screens/CategoryManagementScreen.tsx` `[FACT]` | Blocks deletion with `409` when linked to transactions/budgets |
| Budget Periods & Category Budgets | Single open period invariant, historical periods, category limits, copy from previous period, burn-rate & weekly analytics | API, Web, Mobile | `backend-deft/src/budget-periods/`, `backend-deft/src/budgets/`, `web-deft/src/pages/OverviewPage.tsx`, `web-deft/src/pages/BudgetsPage.tsx`, `mobile-deft/src/screens/BudgetScreen.tsx` `[FACT]` | `BudgetScreen.tsx` is 1,481 lines (refactoring candidate `EVO-004`) |
| Transactions & Smart Quick-Add | Income/expense CRUD, natural-language quick-add, filters, CSV export (formula-safe) | API, Web, Mobile | `backend-deft/src/transactions/`, `shared/smartInput.ts`, `web-deft/src/pages/TransactionsPage.tsx`, `mobile-deft/src/screens/TransactionsScreen.tsx` `[FACT]` | Web CSV exports current loaded page (`<= 20` rows) |
| Receipt Image Attachment (`receipt_image`) | Attach and inspect base64 receipt image (`<= 350KB`) on transactions | API, Web | `schema.sql#L207`, `web-deft/src/components/drawers/TransactionForm.tsx`, `web-deft/src/components/ui/TransactionItem.tsx` `[FACT]` | **Missing on Mobile** (0 references in `mobile-deft/src/`) -> `EVO-003` |
| Recurring Transactions | Manage daily/weekly/monthly recurring bills & 1-click apply + Overview/Dashboard due-bill banner | API, Web, Mobile | `backend-deft/src/recurring-transactions/`, `web-deft/src/components/RecurringBillsPanel.tsx`, `web-deft/src/components/DueRecurringBanner.tsx`, `mobile-deft/src/screens/DashboardScreen.tsx`, `mobile-deft/src/screens/BudgetScreen.tsx` `[FACT]` | Web Overview parity completed in `EVO-002` with `?tab=recurring` deep-link |
| Savings Goals | Create goals, atomic `top-up`, visual progress & remaining amount | API, Web, Mobile | `backend-deft/src/savings-goals/`, `web-deft/src/pages/GoalsPage.tsx`, `mobile-deft/src/screens/GoalsScreen.tsx` `[FACT]` | Full parity across API, Web, Mobile |
| Threshold Notifications | Synchronous deduplicated alerts at 50/70/80/100% + period reminders + unread badge | API, Web, Mobile | `backend-deft/src/notifications/`, `web-deft/src/pages/NotificationsPage.tsx`, `mobile-deft/src/screens/NotificationsScreen.tsx` `[FACT]` | Partial unique indexes in `schema.sql` prevent duplicates |
| ThemeSkin V2 & Ambient Workspace | Synchronized Light/Dark + theme packs (`shared/themes.ts`), optional decorations & royalty-free Web vinyl player | Web, Mobile (themes synced via `user.ui_preferences`) | `shared/themes.ts`, `web-deft/src/themes/`, `mobile-deft/src/context/ThemeContext.tsx` `[FACT]` | Optional overlays hardened with `useOptionalTheme()` in `EVO-002` |

## Existing UI & Design Patterns
- **Navigation Shell:** Plane Navigation 2.0 collapsible sidebar + 48px topbar + `Cmd/Ctrl+K` palette + Peek Drawer on Web; 5-tab bottom navigation + modal stack on Mobile `[FACT: web-deft/src/, mobile-deft/src/]`
- **Design Tokens / Component System:** Shared semantic palette (`shared/types.ts`, `shared/themes.ts`), 100% Lucide icons, zero decorative emojis, `tabular-nums` financial formatting `[FACT: plane-grade-ui, web-deft/src/components/Icon.tsx, mobile-deft/src/utils/iconRegistry.ts]`
- **Key Interaction Patterns:** Skeleton loading states, actionable Error banners, Student 30s Onboarding Wizard, 1-click due recurring banners, confirm dialogs (zero `window.alert`) `[FACT]`

## Planned or Documented Features Not Yet Built
- Full server-side multi-page CSV export on Web — Source: `PRE_LAUNCH_CHECKLIST.md` Section 2.4 `[FACT]`
- Web `refresh_token` migration from `sessionStorage` to `httpOnly; Secure; SameSite=Lax` cookie — Source: `SECURITY_AUDIT.md` Section 3 `[FACT]`
