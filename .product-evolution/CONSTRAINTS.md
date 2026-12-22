<!-- product-evolution-memory -->
- **Last Updated:** 2026-12-22
- **Commit / Ref:** d650a3a (+ uncommitted EVO-001/EVO-002 working tree)
- **Status:** Active
- **Confidence:** High
- **Confirmed By:** Unconfirmed (Agent Discovery)

# Project Constraints

## Technical & Architecture Constraints
- **Contract-First Single Source of Truth:** Entities, DTOs, `API_PATHS`, and ThemeSkin V2 palettes must originate from `shared/types.ts` and `shared/themes.ts` `[FACT: AGENTS.md]`
- **Dual Schema Synchronization:** `schema.sql` and `backend-deft/prisma/schema.sql` must remain SHA-256 identical whenever database structures change `[FACT: AGENTS.md, PRE_LAUNCH_CHECKLIST.md]`
- **MVP Synchronous Architecture:** No Redis/BullMQ, WebSockets, or background cron workers in current scope; financial mutations and threshold alerts run atomically and synchronously `[FACT: Deft_MVP_Spec.md]`

## Design & UX Conventions
- **Plane-Grade UI & Zero Emojis:** Strict Lucide iconography (`lucide-react`, `lucide-react-native`), zero decorative emojis in `src/**`, `tabular-nums` for monetary figures, deterministic class-based Light/Dark mode (`@custom-variant dark`), zero hardcoded mock arrays, zero `window.alert` `[FACT: AGENTS.md, plane-grade-ui]`
- **Minimal Auth Screens:** Zero threshold chips, theme pills, or swatch bars on Login/Register screens; theme customization stays in Settings `[FACT: AGENTS.md]`

## Dependency & Runtime Constraints
- Known transitive dependency advisories awaiting dedicated planned upgrade PRs (do not run blind `npm audit fix --force`): `backend-deft` (`bcrypt@5` -> `bcrypt@6.0.0`), `mobile-deft` (Expo SDK 53 upgrade chain) `[FACT: SECURITY_AUDIT.md]`

## Security, Privacy & Compliance Requirements
- **Multi-Tenant Isolation:** Always derive `user_id` from verified JWT `sub`; keep `FORCE ROW LEVEL SECURITY` on all 7 user-scoped tables in `schema.sql`; never return HTTP 200 for error states `[FACT: AGENTS.md, schema.sql]`
- **Fintech Regulatory Boundary (Vietnam SBV / Decree 13):** Never advertise *"Bảo mật cấp ngân hàng"* / *"Bank-grade security"* or imply e-wallet, custody, payment-intermediary, or lending functions `[FACT: PRE_LAUNCH_CHECKLIST.md, app-compliance-launch-gate]`
- **Data Rights:** Maintain mandatory Terms/Privacy consent before registration, JSON export (`GET /users/me/export`), and FK-safe permanent account deletion (`DELETE /users/me`) `[FACT: PRE_LAUNCH_CHECKLIST.md]`

## Development & Process Constraints
- **Git Safety:** Never run `git commit`, `git push`, `git rebase`, `git merge`, or `gh pr create` without explicit user authorization in the latest prompt `[FACT: AGENTS.md]`
- **Verification Gate:** Fresh `npm run lint`, `npm test`, and `npm run build` must exit `0` after the final edit; critical paths follow 1 Happy Path + >= 3 Negative/Boundary tests `[FACT: AGENTS.md, ship-1000-prs]`
