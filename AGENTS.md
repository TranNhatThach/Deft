# DEFT Engineering Rules & Multi-Agent Operating System

**Product:** DEFT — High-Trust Personal Finance & Budget Management System (`backend-deft` NestJS + Prisma + PostgreSQL, `mobile-deft` Expo React Native, `shared/` contract layer, and Plane-grade Web workspace).

---

## 1. Single Source of Truth (Contract-First)

1. **`shared/types.ts`** is the canonical contract for entities, DTO interfaces, `API_PATHS`, `BUDGET_THRESHOLDS`, `BUDGET_COLORS`, and `THEME`.
2. **`backend-deft/prisma/schema.prisma`** and **`schema.sql`** define database tables, constraints, indexes, triggers, and PostgreSQL RLS policies. Keep Prisma models and SQL schema synchronized whenever data models evolve.
3. **`Deft_MVP_Spec.md`** and **`Deft_UIUX_Spec.md`** define product business rules and screen specs. Do not invent competing DTO shapes or duplicate business rules in UI clients.
4. **`shared/themes.ts`** is the single source of truth for ThemeSkin V2 palette colors, `DEFAULT_THEME_MODE`, `DEFAULT_THEME_PACK_ID`, and shared pack metadata. Both `web-deft` (`src/themes/registry.ts`) and `mobile-deft` (`ThemeContext.tsx`) must derive from it and sync user choices via `user.ui_preferences` (partial merge — never overwrite web-only fields from mobile). Keep Auth screens (`Login` / `Register`) minimal: zero threshold chips, theme pill badges, or swatch bars — theme customization lives in Settings.

---

## 2. Core Engineering Invariants

*(Distilled from `ai-software-architect`, `Docx-Agent`, `VaniAI` Karpathy rules, and `AI Innovation Intelligence Platform`)*

1. **Read & Plan Before Editing:** Inspect target files, contracts, and data flow first. Search before creating new helpers or abstractions — **reuse or extend > duplicate**.
2. **Simplicity & Modularity:** Keep functions small (< 50 lines) with shallow nesting and early returns. Never mix unrelated refactors into a feature PR.
3. **Strict Contracts & HTTP Discipline:** Use TypeScript strict typing, NestJS `ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true })`, and proper REST HTTP status codes (`400`, `401`, `403`, `404`, `409`, `429`). Never return `HTTP 200` for error states.
4. **Zero Hardcoded Mock Lists / Zero Fake UI:** Never embed fake `const mockList = [...]` arrays into production UI components or create buttons that do not mutate real state. Always seed real database fixtures and wire Loading / Empty / Error states cleanly.
5. **Evidence Over Assumption ("Do Not Trust Reasoning Alone"):** Never claim a task is complete based on reading code or memory. Fresh command outputs (`tsc --noEmit`, `npm test`, `npm run build`), DB/API round-trips, and rendered UI checks are mandatory proof.
6. **Atomicity, Idempotency & Multi-Tenant Safety:** Wrap multi-step financial mutations (`transactions` + `budgets.spent_amount` + `alert_logs` + `notifications`) in atomic transactions. Always derive `user_id` from verified JWT `sub`, never from client request bodies.
7. **Git & Scope Safety:** Stay strictly within the assigned task scope. Never run `git commit`, `git push`, `git rebase`, `git merge`, or `gh pr create` unless the user's most recent message explicitly requests that exact action.

---

## 3. Mandatory Skill Routing

Load the matching skill in `.agents/skills/<name>/SKILL.md` **before** planning or editing:

| Task Type | Mandatory Skill | Key Purpose |
| :--- | :--- | :--- |
| New feature / ERD / architecture | `ai-software-architect` | 4-phase Spec-First -> Constrained Build -> Cold Test -> Audit |
| Multi-module / subagent execution | `subagent-orchestrator` | Sequential vs. parallel delegation, `run_workflow` scripts, brief contract |
| Any code change / bug fix / PR | `ship-1000-prs` | Atomic PR slices, 6 Formal Properties, 1:3 TDD, independent judge, verification ledger |
| Auth, API, CORS, Turnstile, Cloudflare | `cloudflare-edge-security` | CSPRNG, `siteverify`, Workers safety, CORS/CSP, private cache headers, RLS |
| Full codebase security audit / pen-test | `security-audit` | Full 6-phase Cloudflare security audit + `validate-findings.cjs` |
| Web / Mobile UI, components, tokens | `plane-grade-ui` | Plane Navigation 2.0 shell, strict Lucide icons (zero emojis), `tabular-nums`, dark mode |
| Privacy, consent, data deletion, OSS/Vietnam launch | `app-compliance-launch-gate` | Consent/ToS/Privacy, `DELETE /users/me`, OSS & asset licenses, VN/Global legal gate |
| Product discovery, strategy, audit, ideation, evolution | `product-evolution` | Layered L0–L7 product discovery, backlog prioritization, evaluated execution, `.product-evolution/` memory |

---

## 4. Sequential vs. Parallel Subagent Execution Policy

- **Run SEQUENTIALLY (Single AI / `pipeline`)** when steps share dependencies or mutate the same files:
  1. Architecture, ERD, `schema.prisma` / `schema.sql`, and `shared/types.ts` contract updates
  2. DB migrations, seed scripts, and coupled transactional business logic (`transactions`, `budgets`, `auth`)
  3. Two-Stage Review: **Stage 1 (Spec Compliance)** MUST pass before **Stage 2 (Quality & Cloudflare Security Judge)**
  4. Final verification commands and integrated build checks
- **Run IN PARALLEL (`parallel` / simultaneous `invoke_subagent`)** ONLY for independent tasks with disjoint file ownership:
  1. Multi-directory read-only codebase/docs research (`research` subagents, `workspace="inherit"`)
  2. Disjoint feature slices after contracts freeze (e.g., `backend-deft` vs. `web-deft` vs. `mobile-deft` vs. tests using `workspace="branch"` or `"share"`)
  3. Independent failing test suites or multi-class Cloudflare security hunting waves
  4. Parallel pre-PR verification gates (`.agents/skills/subagent-orchestrator/scripts/parallel_pr_gate.py`)

---

## 5. "No Test, No Security Gate, No Merge" Policy

No PR or feature is complete until:
- Fresh `npm run lint` (`tsc --noEmit`), `npm test`, and `npm run build` pass with exit code `0` after the final edit.
- Every critical path has **1 Happy Path + >= 3 Negative / Boundary / RBAC** tests and satisfies the 6 Formal Properties.
- The **7 Junior Developer Traps** and `cloudflare-edge-security` quick checks pass.
- Compliance engineering controls in `app-compliance-launch-gate` (consent before collection, `DELETE /users/me` data deletion, licensed icons/fonts/OSS, zero fake claims, AI disclosure, cookie banner if web tracking) are verified before release.
- UI changes are verified visually (no console errors, no decorative emojis, crisp Lucide icons, Light/Dark theme parity).
