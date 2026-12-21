---
name: app-compliance-launch-gate
description: >-
  Enforce pre-launch legal, privacy, licensing, data-deletion, consent, and
  regulatory compliance checks (Global GDPR/CCPA + Vietnam Decree 13/2023/ND-CP,
  Personal Data Protection Law, Decree 52/2013/ND-CP, Cybersecurity, IP, and
  SBV fintech boundaries) for DEFT. Use when designing or reviewing user
  onboarding, auth/consent flows, analytics/cookies, billing/subscriptions,
  AI-generated outputs, third-party assets/OSS licenses, or pre-release readiness.
---

# App Compliance & Launch Gate (Global + Vietnam)

Separates **Engineering Controls** (what coding agents MUST build and test in code)
from **Founder / Legal Pre-Launch Gates** (what founders and legal counsel MUST
clear before public launch or monetization).

## 1. Engineering Controls (Agents MUST Build & Verify in Code)

### 1.1 Consent, Privacy & User Rights
1. **Explicit Consent Before Data Collection:** Registration (`RegisterScreen` / Web signup) and onboarding MUST present clear **Privacy Policy** and **Terms of Service** links and require explicit user consent before collecting personal data or optional analytics.
2. **Data Minimization:** Never collect fields, device identifiers, location, or permissions unnecessary for personal budgeting (`email`, `display_name`, `currency`, budget/transaction records).
3. **Full Account & Data Deletion:** Provide a real, self-service account deletion endpoint (`DELETE /users/me`) and UI control in `SettingsScreen` / Web Settings that atomically purges or irreversibly anonymizes `users`, `refresh_tokens`, `categories`, `budget_periods`, `budgets`, `transactions`, `notifications`, and `alert_logs` (verified with integration tests).
4. **Encryption In Transit & At Rest:** Enforce HTTPS/TLS in production, bcrypt (`cost >= 10`) for passwords, SHA-256 hashing for refresh tokens, and encrypted DB storage/backups (`DATABASE_URL` SSL mode).
5. **Cookie & Tracking Banner (Web):** If any non-essential cookies, analytics, or tracking SDKs exist on Web, render an explicit opt-in/opt-out cookie consent banner and block non-essential trackers until consent is granted.

### 1.2 UI Honesty, AI Disclosure & Financial Boundaries
6. **Zero Fake Social Proof or Unproven Claims:** Never ship hardcoded/fabricated user reviews, ratings, testimonials, or unverified financial return promises (`"tiết kiệm chắc chắn X%"`).
7. **AI Content Disclosure:** If any screen or insight uses AI/LLM generation (e.g., spending analysis or smart categorization), clearly label the output as AI-generated and allow verification against raw numbers.
8. **Licensed Assets & Open-Source Hygiene:**
   - Use only properly licensed icons/fonts/media (e.g., MIT/ISC `lucide-react` / `lucide-react-native` and system/SIL-OFL fonts); never copy competitor UI layouts, copywriting, or proprietary illustrations.
   - Audit npm dependencies before release (`npx license-checker` / lockfile review) to catch incompatible copyleft (`GPL`/`AGPL`) or restrictive licenses in commercial builds.
9. **Subscription / Paid Flows (If Added Later):** Show transparent pricing, refund/cancellation terms before checkout, and provide an easy self-serve cancellation path in Settings (never dark patterns).
10. **Fintech Scope Guardrail:** Keep DEFT strictly within **personal expense & budget tracking**. Do **NOT** implement custodial wallets, P2P money transfers, payment intermediation, or lending/credit scoring without explicit legal clearance & State Bank of Vietnam (NHNN) licensing review.

## 2. Current Gaps Observed in DEFT Codebase (Action Backlog)

As of inspection of `backend-deft/src/users/users.controller.ts` and `mobile-deft/src/screens/`:
- **Missing `DELETE /users/me`** endpoint + confirmation UI in `SettingsScreen.tsx` (required for GDPR/CCPA, App Store/Play Store, and Vietnam Decree 13/2023/NĐ-CP).
- **Missing Privacy Policy / Terms of Service links & consent checkbox** on `RegisterScreen.tsx`.
- **Missing automated OSS license & dependency audit step** in CI/PR gates.

## 3. Full Legal & Vietnam Regulatory Checklist

Before any public release, paid launch, or domain expansion, consult [references/vietnam-and-global-checklist.md](./references/vietnam-and-global-checklist.md) and confirm every applicable item with qualified legal counsel.
