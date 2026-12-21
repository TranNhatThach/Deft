---
name: plane-grade-ui
description: >-
  Build enterprise-grade, Plane-inspired (make.plane.so) web and mobile UI/UX
  for DEFT with crisp typography, monochrome surfaces, strict Lucide iconography,
  deterministic Light/Dark theming, and high-performance React hygiene.
  Synthesizes makeplane/plane (Navigation 2.0, @makeplane/propel),
  vercel-labs/agent-skills (react-best-practices), anthropics/skills
  (frontend-design), and ai-software-architect UI guardrails. Use when designing
  or building any DEFT web or mobile screen, component, or design token.
---

# Plane-Grade UI & Design System for DEFT

Transform DEFT into a crisp, high-craft financial operations workspace inspired by
**Plane (`makeplane/plane`)** — clean information hierarchy, compact density,
zero toy aesthetics, and instant keyboard/visual clarity.

## 1. Plane-Inspired Information Architecture (Navigation 2.0)

For Web / Desktop workspaces (and adapted consistently to Mobile):
1. **Collapsible Left Sidebar (`240px` expanded / `60px` collapsed):**
   - Workspace / Period Switcher at top (active budget period indicator).
   - Core navigation items (max 5-7 crisp items): `Overview`, `Transactions`, `Budgets`, `Categories`, `Notifications (Inbox)`, `Settings`.
   - Zero decorative banners, zero giant gradients, subtle active state (`bg-surface-active` + crisp `1px` border or left indicator).
2. **Anchored Global Top Bar (`48px` height):**
   - Left: Current view breadcrumb + active period pill (`01/12 – 31/12/2026`).
   - Right: Global Search trigger (`Cmd/Ctrl+K`), Filter/View toggle (`List | Analytics`), Inbox/Notifications bell with subtle numeric count badge, and **one primary CTA** (`+ New Transaction`).
3. **2-Column Balanced Canvas (Anti-Emptiness Rule):**
   - **Primary Column (65%–70%):** Interactive ledger table / category budget breakdown / filter toolbar with inline quick actions.
   - **Companion Right Rail or Peek Detail Drawer (30%–35% / `440px`):** Burn-rate forecast, threshold pacing indicators, category allocation summary, or slide-over transaction/budget inspector — avoiding full-page context switches!

## 2. Strict Icon & Anti-Clutter Policy (CRITICAL)

- **100% Unified Lucide Icons:** Use `lucide-react` (Web) and `lucide-react-native` (Mobile) with uniform stroke weight (`1.75` or `1.5`) and fixed sizing (`16px` nav/rows, `14px` metadata/badges, `18–20px` headers).
- **STRICTLY BANNED in Production UI:**
  - Decorative emojis (`🏠`, `💸`, `🎯`, `🔔`, `⚙️`, `🚀`, `🔥`) in headers, tabs, buttons, empty states, or category defaults. (Map every category icon key through an explicit Lucide icon registry like `mobile-deft/src/components/Icon.tsx`).
  - Flashy multi-stop neon gradients, pulsing/blinking alert badges, or inconsistent mixed icon packs (never mix FontAwesome + Material + emojis).
  - **"Box-in-a-box" visual fatigue:** Avoid heavy dark/gray Excel-like nested borders. Use Plane-style **hairline `1px` borders** (`border-slate-200/80` light / `border-zinc-800` dark) and subtle **tone-on-tone surface elevation** (`bg-canvas` -> `bg-surface` -> `bg-subtle`).
- **Financial Number Discipline:** Every amount, delta, and percentage MUST use `font-variant-numeric: tabular-nums` and right-alignment in tables so columns scan cleanly.

## 3. Deterministic Light/Dark Theme & Tokens

- Always read canonical semantic colors from `shared/types.ts` (`THEME`, `BUDGET_COLORS`) and [references/plane-design-tokens.md](./references/plane-design-tokens.md).
- On Web with Tailwind CSS v4, **ALWAYS** declare explicit class-based dark mode:
  `@custom-variant dark (&:where(.dark, .dark *));`
  Never let OS `prefers-color-scheme` override app state silently and break text contrast.

## 4. React / Next.js Production Hygiene (From Vercel `react-best-practices`)

- **No request waterfalls:** Fetch independent period summary, categories, and transactions concurrently with `Promise.all` or parallel queries.
- **Bundle discipline:** Import individual icons/components cleanly without barrel bloat; lazy-load heavy chart modules (`dynamic()` / `React.lazy`).
- **Real data only:** Zero hardcoded `const mockList = [...]` in production UI components. Every view must wire real API calls and gracefully render **Loading (skeleton)**, **Empty (minimal icon + clear next action CTA)**, and **Error (actionable retry)** states, wrapped in a React `ErrorBoundary`.
- **Single-source actions:** Every button ("Edit", "Delete", "Close Period", "Mark Read", "Delete Account") must mutate real backend state and reconcile UI deterministically.
- **Compliance UI Hygiene (`app-compliance-launch-gate`):** Every asset/font/icon must have a clear license (no copied competitor UI or unlicensed stock), no fabricated testimonials/claims, clear AI-generated labels if AI insights exist, and an explicit cookie consent banner on Web if tracking is enabled.

## 5. Extraction from Frontend Prototype (`App_ngan_sach_ver17.html`)

Full source inspection (`1,646` lines, single-file Vanilla HTML/CSS/JS) completed — see exact module mapping, Lucide icon replacement table, and bug list in [references/ver17-prototype-audit.md](./references/ver17-prototype-audit.md).

- **High-Value Modules to Keep & Port into DEFT:**
  1. **Tiered Budget Threshold Notifications (`normal / t50 / t70 / t80 / t100`) + Forecast Tiles (`fcTile`):** Escalating urgency borders, inline `Remaining` & `Projected Days Left` tiles, and contextual one-click actions (`Xem giao dịch`, `Xem ngân sách`, `Thay đổi ngân sách`).
  2. **Weekly Stacked Expense Bar Chart (`renderWeekChart`):** Clickable 4-week stacked breakdown (`Tuần 1..4`) with per-category colors, weekly income/expense totals, and historical period dropdown (`periodSel`).
  3. **Category Spending Share (`renderDashCategories`) & Daily Grouped Ledger (`renderDailyStats`):** Dual-metric progress rows (`% of category limit` + `% share of total spend`) and date-grouped ledger with category filter.
  4. **Savings Goals (`savingsGoals`):** Target goal creation + incremental top-up progress bar (requires adding `SavingsGoal` model to `schema.prisma` + `shared/types.ts` first!).
  5. **Live 4-Rule Password Strength Checklist + Dark Mode Tokens (`[data-theme="dark"]`):** `#12141F` / `#1C2030` surface hierarchy closely aligned with `references/plane-design-tokens.md`.
- **Strip Out & Fix Before Coding:**
  1. **Remove Fake Phone Shell & Random Theme Cycler:** Strip `.phone-frame`, `.notch`, fake `.status-bar` (`9:41 📶 🔋`), and `reopenBtn` random palette cycler; build a responsive Plane Navigation 2.0 shell.
  2. **Replace All 66 Emoji Occurrences (29 unique emojis) with Lucide Icons:** Zero `💰`, `🔔`, `🏠`, `📊`, `💸`, `🎯`, `✏️`, `🗑️`, `🚨`, etc. — use the explicit mapping in [references/ver17-prototype-audit.md](./references/ver17-prototype-audit.md).
  3. **Eliminate Continuous `pulse` Animation & `alert()` Calls:** Replace `.notif.t100` infinite pulse with static `2px` accent border + Plane badge; replace `window.alert()` with inline validation & confirm dialogs.
  4. **Fix Prototype Logic, A11y & Security Flaws:** Fix cross-user `localStorage` leakage via real JWT + PostgreSQL RLS backend calls, fix historical period budget comparison, eliminate `innerHTML` string injection, fix dark-mode `--primary-dark` contrast, and wrap all inputs in proper `<form>` + `<label>` elements.
