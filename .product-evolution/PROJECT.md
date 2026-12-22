<!-- product-evolution-memory -->
- **Last Updated:** 2026-12-22
- **Commit / Ref:** d650a3a (+ uncommitted EVO-001/EVO-002 working tree)
- **Status:** Active
- **Confidence:** High
- **Confirmed By:** User (2026-12-22 — Live External Beta confirmed)

# Project Identity

## Overview
- **Project Name:** DEFT `[FACT: README.md, AGENTS.md]`
- **Project Type:** Contract-First Monorepo (NestJS REST API + Vite React Web Workspace + Expo React Native Mobile App + Shared TypeScript Contracts) `[FACT: backend-deft/package.json, web-deft/package.json, mobile-deft/package.json, shared/types.ts]`
- **Domain & Industry:** Personal Finance & Budget Management — non-custodial personal ledger & budget tool (not a bank, e-wallet, payment intermediary, or lender) `[FACT: README.md, PRE_LAUNCH_CHECKLIST.md]`
- **Intended Platform(s):** Web (Cloudflare Pages / Netlify), iOS & Android (Expo SDK 53 / EAS), REST API (Docker / Railway / Render) `[FACT: web-deft/public/_headers, web-deft/netlify.toml, mobile-deft/eas.json, backend-deft/Dockerfile, render.yaml]`
- **Primary Language / Locale:** Vietnamese UI copy with multi-currency formatting (`VND`, `USD`, `EUR`, `JPY`, `GBP`, `SGD`) `[FACT: shared/types.ts, Deft_UIUX_Spec.md]`

## Main Purpose & Core Problem
- **Purpose:** Enable individuals to log income/expenses quickly, allocate period and category budgets, manage recurring bills and savings goals, and receive synchronous 50%/70%/80%/100% spend-threshold alerts `[FACT: Deft_MVP_Spec.md, backend-deft/src/, web-deft/src/, mobile-deft/src/]`
- **Problem Solved:** Overspending and poor cash-flow visibility across daily expenses, recurring bills, and monthly budget limits `[FACT: Deft_UIUX_Spec.md]`

## Target Users
- **Primary Persona:** Vietnamese students and young adults managing monthly personal allowances/salaries and recurring living costs (evidenced by `STUDENT_PRESETS` and `StudentOnboardingWizard`) `[FACT: mobile-deft/src/screens/DashboardScreen.tsx, web-deft/src/pages/OverviewPage.tsx]`
- **Secondary Persona(s):** General individual budget trackers using VND or supported international currencies `[HYPOTHESIS: shared/types.ts SUPPORTED_CURRENCIES]`

## Canonical Sources in Repository
- `shared/types.ts` & `shared/themes.ts` — Single source of truth for DTOs, `API_PATHS`, budget thresholds, and ThemeSkin V2 tokens `[FACT: AGENTS.md]`
- `backend-deft/prisma/schema.prisma` & `schema.sql` — Synchronized database DDL, constraints, triggers, views, and RLS policies `[FACT: SHA-256 identical]`
- `README.md`, `PRE_LAUNCH_CHECKLIST.md`, `SECURITY_AUDIT.md` — Reconciled on 2026-12-22 against `d650a3a` `[FACT]`
- `Deft_MVP_Spec.md` & `Deft_UIUX_Spec.md` — Original baseline product & UI specs (older than v2 additions such as `savings_goals`, `recurring_transactions`, `receipt_image`, `ThemeSkin V2`) `[FACT]`

## Open Questions
- `[CONFIRMED]` **Live Beta Active (2026-12-22):** DEFT is already open to external beta testers; security hardening, attack-surface reduction, and runtime performance take strict priority over new features.
- `[UNKNOWN]` Is mobile camera receipt capture (`receipt_image` parity with Web) required for V1 public launch, or deferred to V1.1?
- `[UNKNOWN]` What are the founder's confirmed target metrics (e.g., D7/D30 retention, weekly active loggers, monetization timeline)?
