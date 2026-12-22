<!-- product-evolution-memory -->
- **Last Updated:** 2026-12-22
- **Commit / Ref:** d650a3a (+ uncommitted EVO-001/EVO-002 working tree)
- **Status:** Active
- **Confidence:** High
- **Confirmed By:** User (2026-12-22 — Live Beta + Security/Performance priority confirmed)

# Product Goals & Strategy

## Maturity Stage
- **Current Stage:** Early Product — Live External Beta `[CONFIRMED: User 2026-12-22]`
- **Stage Evidence:** Beta is open to external users; full backend/web/mobile feature loop is verified by 161 automated tests across 33 suites (`EVO-007`/`EVO-008` hardened) `[FACT]`
- **Stage Evolution Focus:** **Zero-exploit security hardening, runtime performance & DB efficiency under real traffic, multi-tenant defense-in-depth, and zero-regression stability** `[CONFIRMED]`

## Vision & Mission
- **Product Vision:** Become a high-trust, frictionless personal budget companion helping Vietnamese students and individuals stay effortlessly within monthly limits `[HYPOTHESIS: inferred from Deft_UIUX_Spec.md, StudentOnboardingWizard, README.md]`
- **Product Mission:** Deliver fast transaction capture, clear color-coded threshold feedback (50/70/80/100%), and cross-platform web/mobile budget control without bank-grade regulatory risk `[FACT: Deft_MVP_Spec.md, PRE_LAUNCH_CHECKLIST.md]`
- **Value Proposition:** Fast 30-second student onboarding, natural-language Smart Quick-Add, proactive threshold/burn-rate alerts, and polished customizable workspaces (Plane-grade Web + Expo Mobile) `[FACT: web-deft/src/, mobile-deft/src/]`

## Target Users & Core Problems
- **Target Users:** Vietnamese university students & young professionals tracking monthly budgets `[HYPOTHESIS: grounded in STUDENT_PRESETS & Vietnamese UX copy]`
- **Core Problems:**
  1. Forgetting to log expenses and losing track of remaining safe-to-spend budget mid-month `[FACT: OverviewPage safe_to_spend_per_day, Deft_UIUX_Spec.md]`
  2. Missing recurring fixed bills (rent, utilities, subscriptions) and overshooting monthly caps `[FACT: recurring_transactions module & due banners]`
  3. Poor visibility into spending pace until money runs out `[FACT: burn_rate_per_day & 50/70/80/100% alert_logs]`

## Goals & Success Metrics
- **Short-term Goals (Next Milestone):**
  1. Close remaining pre-launch verification items (live DB/API E2E smoke test, Resend email test, OSS license audit, official mobile assets) `[FACT: PRE_LAUNCH_CHECKLIST.md]`
  2. Maintain crisp Web–Mobile UX parity on daily budgeting loops `[FACT: AGENTS.md, EVO-002]`
- **Long-term Goals (6–18+ Months):**
  1. `[UNKNOWN]` Paid tiers, multi-user households, or external integrations — requires user confirmation.
- **Success Metrics:**
  - `[UNKNOWN]` Target activation rate, 7-day logging retention, and acceptable crash/error budget — requires user confirmation.

## Product Principles & Non-Goals
- **Principles:**
  - Contract-first single source of truth (`shared/types.ts`, `shared/themes.ts`) `[FACT: AGENTS.md]`
  - Numbers-first, color-tiered urgency without visual clutter or decorative emojis `[FACT: Deft_UIUX_Spec.md, plane-grade-ui]`
  - Zero fake data / zero unverified claims `[FACT: AGENTS.md]`
- **Non-Goals (Explicit Exclusions):**
  - Holding user funds, operating as an e-wallet, payment intermediary, Open Banking aggregator, or lending service (SBV regulatory boundary) `[FACT: PRE_LAUNCH_CHECKLIST.md, README.md]`
  - Heavy background infrastructure (Redis/BullMQ/WebSockets/cron schedulers) during MVP phase `[FACT: Deft_MVP_Spec.md]`
