<!-- product-evolution-memory -->
- **Last Updated:** 2026-12-23
- **Commit / Ref:** 4755671 (+ uncommitted AuthPage redesign, EVO-009, beta-metrics.sql)
- **Status:** Active
- **Confidence:** High
- **Confirmed By:** Unconfirmed (Agent Discovery & Execution)

# Evolution Backlog

> Formula:
> `Expected Value = (0.35*UV + 0.35*GA + 0.30*R) * (Conf/10)`
> `Cost & Risk = 0.60*Effort + 0.40*Risk`
> `Priority Index = round((Expected Value / max(Cost & Risk, 1)) * 10, 2)`

## Prioritized Items

| ID | Title | Problem Ref | Tier | UV | GA | R | Conf | Effort | Risk | Index | Status | Rationale |
| :--- | :--- | :--- | :--- | :-: | :-: | :-: | :-: | :-: | :-: | :-: | :--- | :--- |
| `EVO-001` | Reconcile `README.md`, `.env.example`, `PRE_LAUNCH_CHECKLIST.md`, `SECURITY_AUDIT.md`, and `AGENTS.md` with `d650a3a` (remove prohibited bank-grade claim) | `PROB-001` | `Critical` | `6` | `9` | `8` | `10` | `2` | `1` | `47.81` | `Done` | Active SBV compliance contradiction + launch truth sync `[FACT]` |
| `EVO-007` | Live-Beta Security Hardening: fail-closed `dev_reset_token`, refresh-token reuse revocation, login timing equalization, `proxy-addr@2.0.8` CVE fix, `x-powered-by` off, HSTS case-insensitivity, `page <= 10000`, Web auth retry skip | `SEC-001..003` | `Critical` | `10` | `10` | `10` | `10` | `3` | `2` | `38.46` | `Done` | Prevents Account Takeover, token replay & IP spoofing in live beta `[FACT]` |
| `EVO-008` | Live-Beta Perf & Financial Race Hardening: exclude `receipt_image` from `getWeeklyAnalytics`, batch `groupBy` in `copyBudgetsFromPeriod`, atomic conditional claim on `recurring.apply`, endpoint throttles | `PERF-001`, `SEC-004` | `Critical` | `9` | `10` | `9` | `10` | `3` | `2` | `36.04` | `Done` | Eliminates 35MB analytics RAM spike, N+1 DB loop & double-apply race `[FACT]` |
| `EVO-002` | Add 1-click `DueRecurringBanner` on Web `OverviewPage` + `?tab=recurring` deep-link to `BudgetsPage` (Web–Mobile UX parity) | `PROB-002` | `High Priority` | `8` | `9` | `8` | `9` | `3` | `2` | `28.73` | `Done` | Closes daily-loop parity gap with zero backend/schema changes `[FACT]` |
| `EVO-010` | In-App Feedback & Bug Report Module (`feedbacks` table, `POST /feedback` + Resend alert, `GET /feedback/mine`, Web `FeedbackModal`, `feedback-inbox.sql`) | `BETA-FB` | `High Priority` | `9` | `10` | `10` | `10` | `3` | `2` | `38.46` | `Done` | Lets beta testers report bugs directly into Postgres + founder email for fast triage & fixing `[FACT]` |
| `EVO-009` | Lazy-load `receipt_image` on `GET /transactions` list (`has_receipt: boolean` on list, fetch full base64 via `GET /transactions/:id`) | `PERF-002` | `High Priority` | `8` | `10` | `8` | `9` | `4` | `3` | `21.11` | `Done` | Eliminates multi-MB list payloads; zero-wipe lazy edit & Undo prefetch verified `[FACT]` |
| `EVO-005` | Live Beta Infrastructure & Major Dependency Upgrades (`TRUST_PROXY=true`, `NODE_ENV=production`, `TURNSTILE_SECRET_KEY`, `RESEND_API_KEY`, non-superuser DB RLS role, planned `bcrypt@6` / NestJS / Expo upgrades, `npx license-checker`) | `PROB-005` | `Critical` | `8` | `10` | `10` | `9` | `5` | `5` | `16.74` | `Proposed` | Live Railway/Cloudflare ops & planned breaking upgrades `[FACT]` |
| `EVO-003` | Add Mobile receipt photo upload/preview (`receipt_image`) in `AddEditTransactionModalScreen` & `TransactionsScreen` | `PROB-003` | `Medium Priority` | `8` | `7` | `8` | `8` | `5` | `3` | `14.57` | `Proposed` | Deferred behind Live-Beta security/perf priorities (`EVO-009`, `EVO-005`) `[CONFIRMED]` |
| `EVO-004` | Decompose monolithic Mobile screens (`BudgetScreen.tsx` 1,481L, `DashboardScreen.tsx` 1,088L, `SettingsScreen.tsx` 1,037L) & surface secondary fetch errors instead of silent `.catch(() => [])` | `PROB-004` | `Medium Priority` | `5` | `6` | `7` | `9` | `5` | `3` | `12.54` | `Proposed` | Improves maintainability & failure visibility `[FACT]` |
| `EVO-006` | Auto-post recurring transactions via background cron/scheduler | `PROB-002` | `Not Recommended` | `5` | `2` | `6` | `6` | `7` | `7` | `3.64` | `Not Recommended` | Violates MVP no-scheduler constraint (`Deft_MVP_Spec.md`) and risks unconfirmed financial mutations (`DEC-001`) `[FACT]` |
