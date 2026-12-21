# Audit & Extraction Blueprint: `App_ngan_sach_ver17.html` -> Plane-Grade DEFT

Source inspected: `App_ngân_sách_ver17.html` (1,646 lines, ~89.6 KB single-file Vanilla HTML/CSS/JS prototype).

## 1. Functional Modules to Keep & Adapt into DEFT

| Module in `ver17` | What It Does | Status in DEFT Backend/Specs | Target Adaptation (Plane-Grade Web + Mobile) |
| :--- | :--- | :--- | :--- |
| **Auth + Password Rules** | Login/Register + 4-line live strength checklist (`>=7 chars`, uppercase, digit, special char) + Change Password in Settings | `auth` module exists (`MinLength(6)`); **missing** Change Password endpoint & live rules in Web | Align password rule (`>=8` recommended), add `POST /auth/change-password`, add ToS/Privacy consent + `DELETE /users/me` (`app-compliance-launch-gate`) |
| **Budget Overview (`homeSummary` + `catList`)** | 3 KPI summary metrics (Total Limit, Spent, Remaining/Over) + per-category progress bars with Edit/Delete | Core DEFT MVP (`budget-periods/:id/summary`) | Plane 2-column canvas: KPI strip + dense tabular category budget table (`tabular-nums`) + slide-over Peek Drawer for edits |
| **Weekly Stacked Bar Chart (`renderWeekChart`)** | Screen Time-style 4-week stacked expense chart (`Tuần 1..4`) with clickable column drill-down + per-category color legend + income per week + Period selector | **NEW** (not yet in `Deft_MVP_Spec.md`) | Build clean SVG/Recharts stacked chart in Plane Web Analytics & Mobile Insights; compute server-side per `budget_period_id` |
| **Category Spending Share (`renderDashCategories`)** | Category rows sorted by spend showing both `% of category budget` and `% share of total spend` | Partial (`by_category` summary exists) | Add `share_of_total_percent` in summary response or selector |
| **Savings Goals (`savingsGoals`)** | Create target goal + top-up (`Nạp tiền`) + progress bar | **NEW** (requires `savings_goals` table + `shared/types.ts` DTOs) | Add `SavingsGoal` Prisma/SQL model + CRUD + top-up endpoint in sequential Contract-First PR |
| **Daily Grouped Ledger (`renderDailyStats`)** | Transactions grouped by date descending, filtered by budget category, with Edit & Delete | Core DEFT MVP (`TransactionsScreen` + `/transactions`) | Plane filter toolbar + grouped ledger table + right Peek Drawer for Add/Edit (`txnCard` + `incomeCard` unified cleanly) |
| **Tiered Threshold Notifications (`notifScreen` + `toast` + `fcTile`)** | `normal`, `t50`, `t70`, `t80`, `t100` tiers + Forecast tiles (`Số tiền còn lại`, `Dự kiến hết sau X ngày`) + one-click contextual CTAs (`Xem giao dịch`, `Xem ngân sách`, `Thay đổi ngân sách`) | Backend `fn_audit_budget_thresholds` & `notifications` metadata already track `burn_rate_per_day`, `forecast_days_left` | Render forecast KPIs cleanly inside Plane Inbox / Notification rows with per-item `is_read` persistence + `Mark all read` |
| **Notification Opt-In Prompt & Walkthrough** | `doneModal` prompting user to enable alerts after 1st budget + 4-step onboarding `guideModal` | Missing in `mobile-deft` | Keep lightweight dismissible first-run checklist / subtle popover (no blocking full-screen spam) |
| **Dev Day Simulator (`daySlider`)** | Slider `1..31` to test burn-rate threshold alerts on arbitrary days of month | Dev/demo helper only | Expose ONLY in non-production / explicit "Forecast Sandbox" mode; never mutate real DB timestamps silently |

## 2. Unprofessional Icons & Clutter to Strip Out

Replace **100% of the 66 emoji occurrences (29 unique emojis)** with `lucide-react` / `lucide-react-native` (`strokeWidth={1.75}`):

| `ver17` Emoji / Element | Context | Replacement (`lucide-react*`) |
| :--- | :--- | :--- |
| `.phone-frame`, `.notch`, `.status-bar` (`9:41 📶 🔋`) | Artificial mobile shell on desktop | **DELETE COMPLETELY** — build true responsive Plane Navigation 2.0 layout |
| `💰` | App logo, Add Income, Income card | `Wallet` / `ArrowDownLeft` / `TrendingUp` |
| `🏠` | Home nav / guide | `Home` / `LayoutDashboard` |
| `📊` / `📈` | Overview, Weekly Chart, Category Analysis | `BarChart3` / `PieChart` |
| `🔔` | Notification bell / Inbox | `Bell` |
| `💸` | Record Transaction / expense alert | `ArrowUpRight` / `ArrowRightLeft` / `Receipt` |
| `🎯` | Savings Goals | `Target` |
| `🗓️` / `📅` | Daily history / New budget period | `Calendar` / `CalendarRange` |
| `➕` / `✕` | Add / Close sheet | `Plus` / `X` |
| `✏️` / `🗑️` | Edit / Delete actions | `Pencil` / `Trash2` |
| `⚙️` / `🌙` / `🔒` / `📖` / `🚪` | Settings, Dark Mode, Password, Guide, Logout | `Settings`, `Moon` / `Sun`, `Lock`, `BookOpen`, `LogOut` |
| `✅` / `⚠️` / `🟠` / `🔴` / `🚨` | Toast & threshold badges (`t50/t70/t80/t100`) | `CheckCircle2`, `AlertTriangle`, `AlertCircle`, `OctagonAlert` + monochrome surface + crisp color dot/pill |
| `📌` / `☰` / `🔄` | Summary heading / Menu / Theme cycler | `Pin` (or omit icon on card header), `Menu`, **DELETE `reopenBtn` random theme cycler** |

## 3. Critical Bugs & Anti-Patterns in `ver17` Never to Port

1. **Infinite `pulse` animation on `.notif.t100`:** Causes visual fatigue; replace with crisp static `2px` left accent border + clear badge (`>= 100%`).
2. **Global un-scoped `localStorage` data (`STORAGE_KEY = 'budgetApp_v1'`):** Storing `categories`, `txnLog`, `incomeList`, `savingsGoals` globally causes **User B to read User A's financial data** on login switch! Production DEFT MUST isolate all state via authenticated API + JWT `sub` + PostgreSQL RLS and purge client cache on logout.
3. **Cross-period calculation mismatch:** `ver17` sums `dashIncome` / `dashExpense` across all periods and compares historical spending against current category limits. DEFT backend MUST query `budgets` per `budget_period_id` cleanly.
4. **Weak/banned crypto (`Math.random()` salt fallback + 3000-round custom SHA-256 in browser):** Keep auth strictly server-side (`bcrypt` + CSPRNG `crypto.randomBytes` / SHA-256 refresh token hashes).
5. **Raw `innerHTML` rendering in toasts & notifications + `window.alert()` popups:** Use pure React JSX text/components (XSS-safe) and inline field errors / confirm modals instead of `alert()`.
6. **Dark mode contrast gap:** `.summary-box.remain .summary-value` uses `--primary-dark` (`#3E5FE0`) on dark surface `#212638`; ensure bright accessible primary (`#7C98FF` or `#93ACFF`) in dark tokens.
7. **21 unlabeled form fields & missing compliance hooks:** Wrap every auth/CRUD form in `<form>` with `<label htmlFor=...>`, and add ToS/Privacy consent + `DELETE /users/me`.
