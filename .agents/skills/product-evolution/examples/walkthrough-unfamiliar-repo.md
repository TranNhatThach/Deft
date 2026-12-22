# Practical Walkthrough: Applying Product Evolution to an Unfamiliar Repository

This reusable example demonstrates how `product-evolution` operates on a generic, unfamiliar repository—illustrating progressive loading, epistemic rigor, multi-option ideation, transparent scoring, verification honesty, persistent memory separation, and a valid **No-Op** decision.

---

## Scenario: Unfamiliar Open-Source CLI & Web Tool (`invoice-lite`)

User prompt: *"Review my project and suggest the highest-value improvement I should make next."*

### Step 1: Mode & Reference Selection
- Detected Mode: **MODE D: PLAN** (`L0 -> L1 -> L2 -> L3 -> L4`), Autonomy **L1 (Advisory)** until the user approves an implementation.
- Loaded references progressively: `layer-0-understanding.md`, `layer-1-strategy.md`, `layer-2-discovery.md`, `layer-3-ideation.md`, `layer-4-prioritization.md`, `output-formats.md`. (`layer-5`, `layer-6`, `layer-7` stay unloaded until execution begins.)
- Checked `<project-root>/.product-evolution/`: does not exist yet -> run Layer 0 discovery.

---

### Step 2: Layer 0 & Layer 1 — Grounded Discovery (`# Project Profile` excerpt)
- **Project Identity:** `invoice-lite` — local-first Node.js + React web app generating PDF invoices for solo freelancers `[FACT: package.json, src/App.tsx]`.
- **Maturity Stage:** **MVP** `[FACT: working core invoice editor + PDF export, single-user localStorage persistence, 4 unit tests, no user auth or cloud sync]`.
- **Current State Highlights:**
  - Invoice line-item editor & tax calculator: `Implemented and Verified` `[FACT: npm test passes 4/4 calc tests]`
  - PDF export (`window.print` stylesheet): `Implemented but Incomplete` `[FACT: src/styles/print.css omits multi-page table header repeat and clips >15 line items]`
  - Client address book: `Planned` `[FACT: listed in README.md Roadmap, absent from src/]`
  - Recurring invoices: `Missing` `[FACT: not in code or docs]`
- **Targeted Unknowns (NOT in repo):**
  1. `[UNKNOWN]` Are you keeping `invoice-lite` strictly local-first (zero backend), or planning multi-device sync?
  2. `[UNKNOWN]` Is your immediate priority public launch polish for solo freelancers, or adding multi-currency tax support?

*(Notice: The agent did NOT ask what tech stack or storage engine the project uses because `package.json` and `src/storage.ts` already answered those.)*

---

### Step 3: Layer 2 — Evidence-Backed Audit (`# Product Audit` excerpt)

#### `[PROB-001]` Multi-page PDF export clips line items beyond 15 rows
- **Dimension:** Feature Completeness / UI Quality
- **Problem Description:** Invoices with >15 line items overflow page 1 without repeating table headers and cut off the total block across page breaks.
- **Evidence:** `src/styles/print.css#L18-L44` sets `overflow: hidden` on `.invoice-sheet` and lacks `thead { display: table-header-group; }` and `break-inside: avoid` on `.totals-box`.
- **Affected Users:** Freelancers billing hourly/itemized monthly work.
- **Impact:** **High** — corrupts the core deliverable (the exported invoice sent to paying clients).
- **Root Cause:** Print stylesheet reused fixed screen card container rules.
- **Potential Solutions:** (A) Fix CSS `@media print` rules + add 25-row visual test fixture; (B) Replace print CSS with server-side headless Chromium PDF generation.
- **Confidence Level:** **High** (directly visible in CSS).

#### `[PROB-002]` Dark-mode accent theme picker requested in a TODO comment
- **Dimension:** UI Quality
- **Evidence:** `src/components/Header.tsx#L12` (`// TODO: add 6 accent color themes`).
- **Impact:** **Low** — purely cosmetic; does not unblock core MVP billing reliability.

---

### Step 4: Layers 3 & 4 — Multi-Option Ideation & Prioritization

Comparing options for `[PROB-001]`:
- **Option 0 (Do nothing):** Freelancers continue producing broken PDFs on >15 items -> unacceptable for MVP core loop.
- **Option A (Minimal — Selected):** Fix `@media print` pagination rules (`overflow: visible`, `table-header-group`, `break-inside: avoid` on rows & totals) + add print-layout test fixture. Small diff, zero new dependencies, preserves local-first architecture.
- **Option B (Ambitious — Rejected):** Add Playwright/Puppeteer PDF rendering backend. Violates local-first simplicity and adds heavy infrastructure for an MVP.

**Scoring Comparison (`EVOLUTION_BACKLOG.md`):**

| ID | Candidate | UV | GA | R | Conf | Effort | Risk | Priority Index | Tier | Qualitative Rationale |
| :--- | :--- | :-: | :-: | :-: | :-: | :-: | :-: | :-: | :--- | :--- |
| `EVO-001` | Fix multi-page print CSS pagination (Option A) | 9 | 10 | 7 | 9 | 2 | 2 | **39.38** | **Critical** | Fixes broken core MVP output with minimal risk. |
| `EVO-002` | Add 6 accent color themes (`PROB-002`) | 2 | 2 | 5 | 8 | 3 | 1 | **10.55** | **Not Recommended** | Cosmetic polish while MVP core loop had defects; deferred per Anti-Cosmetic Guardrail. |

---

### Step 5: Layers 5, 6 & 7 — Approved Execution, Honest Evaluation & Learning
Once the user approves `EVO-001` under **L2 (Controlled Execution)**:
1. **Layer 5:** Inspect `src/styles/print.css` and `src/components/InvoiceSheet.tsx`; apply surgical CSS pagination rules; preserve screen styling intact.
2. **Layer 6:**
   - Run `npm run lint` (`exit 0`), `npm test` (`exit 0`), `npm run build` (`exit 0`).
   - Open app in browser print emulation with 25 line items -> verify clean page-2 header repeat and intact totals block (before/after visual proof).
   - If browser print preview is unavailable in the environment, honestly mark Visual Print Check as `UNVERIFIED` and give the exact manual Print Preview verification step.
3. **Layer 7:**
   - Create ONLY the memory files supported by real evidence in `.product-evolution/`: `PROJECT.md`, `CURRENT_STATE.md`, `EVOLUTION_BACKLOG.md`, `DECISIONS.md` (recording Option B & `EVO-002` rejections), `EXPERIMENTS.md`, and `LESSONS_LEARNED.md`.
   - Do **not** fabricate empty `PRODUCT_GOALS.md` entries where the user has not yet confirmed vision/long-term strategy.

---

## Companion Example: Valid "No Change Necessary" (No-Op) Outcome

Suppose in the next cycle the user asks: *"Should we add an AI invoice assistant right now?"*
- **Layer 1 & 2 Check:** Core invoice creation takes <45 seconds with structured form inputs; no user feedback indicates text-entry friction; adding an LLM introduces API key management, latency, cost, and hallucinated tax totals on a local-first MVP.
- **Decision:** **Not Recommended (No Change Necessary).**
- **Outcome:** Log `[DEC-002]` in `DECISIONS.md` with clear reopen condition (*"Revisit only if users report importing unstructured timesheets/emails as a top recurring pain point"*). Zero wasted code churn.
