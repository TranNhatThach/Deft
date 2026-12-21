---
name: subagent-orchestrator
description: >-
  Orchestrate multi-agent software engineering across DEFT with strict rules on
  when tasks MUST run sequentially (single AI / pipeline) versus concurrently
  (parallel isolated subagents). Synthesizes obra/superpowers
  (subagent-driven-development, dispatching-parallel-agents, writing-plans)
  with Antigravity invoke_subagent and run_workflow primitives. Use when
  planning multi-module features, delegating subagents, auditing codebases, or
  running pre-PR verification pipelines.
---

# Subagent Orchestrator (Sequential vs. Parallel Engineering Rules)

Lead Agent = Architect & Conductor. Keep the lead context clean, never dump raw multi-file debugging logs into the main thread, and enforce strict sequential vs. parallel execution boundaries.

## 1. The Golden Split: Sequential vs. Parallel

### A. MUST RUN SEQUENTIALLY (Single AI or `pipeline()`)
Use a **single sequential track** whenever step $N+1$ depends on step $N$'s output or shares mutable state/files:
1. **Phase 0 / Phase 1 Spec & Contracts:** Requirements analysis -> ERD -> `schema.sql` & `backend-deft/prisma/schema.prisma` -> `shared/types.ts` (API DTOs & design constants). *Nothing downstream starts until contracts freeze.*
2. **Database Lifecycle:** Prisma schema change -> `prisma generate` / migration -> real DB seed data -> backend boot verification.
3. **Coupled State-Machine Logic:** Edits touching shared invariants inside the same module (e.g., `transactions.service.ts` + `budgets.service.ts` + `notifications.service.ts` threshold atomicity).
4. **Two-Stage Review Order:** **Stage 1 (Spec & Contract Compliance)** MUST pass BEFORE **Stage 2 (Code Quality & Cloudflare Security Judge)**.
5. **Security Audit Pipeline (`security-audit` skill):** Reconnaissance & `coverage-ledger.json` -> Hunting Waves -> Fresh Candidate Verifier -> Schema Validation -> Final Report.
6. **Bug Isolation Loop:** Reproduce -> Single Hypothesis -> Minimal Fix -> Regression Test.

### B. RUN IN PARALLEL (`parallel()` or simultaneous `invoke_subagent` calls)
Dispatch **multiple isolated subagents in the same turn** ONLY when workstreams are **independent** and have **disjoint write targets**:
1. **Multi-Surface Exploration (`research` / `workspace="inherit"`):** Read-only scans across `backend-deft`, `mobile-deft`, `web-deft`, `schema.sql`, and specs simultaneously.
2. **Disjoint Vertical Slices (`workspace="branch"` or `"share"`):** After `shared/types.ts` freezes, run independent builders concurrently (e.g., Backend Endpoint Slice vs. Web Plane-UI Screen vs. Mobile Screen vs. Unit/Integration Test Author).
3. **Multi-File Independent Test Failures:** 3+ failing test suites with separate root causes and zero shared fixtures.
4. **Cloudflare Security Hunting Waves (`security-audit`):** Separate isolated hunters per attack class (`WEB-PROTOCOL-AND-AUTH`, `DATA-ISOLATION-AND-LIFECYCLE`, `CLIENT-SIDE`, `CLOUD-AND-DEPLOYMENT`).
5. **Parallel Pre-PR Gates (`scripts/parallel_pr_gate.py`):** Typecheck + Unit Tests + Cloudflare Quick Security Scan + UI Visual/Playwright Inspection running simultaneously.

## 2. Mandatory Subagent Brief Contract

Subagents start with a **fresh context** and do NOT inherit your chat history. Every `invoke_subagent` or `agent()` prompt MUST include all 6 fields:
1. **Role & Ownership:** Clear 2-5 word role and exact task scope.
2. **Owned Files & Forbidden Files:** Explicit paths the subagent MAY edit vs. paths it MUST NOT touch (especially `shared/types.ts` unless explicitly designated contract owner).
3. **Contract Anchors:** Exact files to read first (`shared/types.ts`, `Deft_MVP_Spec.md`, relevant DTOs/Prisma models).
4. **Skill Constraints:** Name the mandatory skill(s) to obey (`ship-1000-prs`, `cloudflare-edge-security`, `plane-grade-ui`).
5. **Proving Commands:** Exact checks the subagent must execute and report (`tsc --noEmit`, `npm test`, etc.).
6. **Structured Output Contract:** Exact JSON schema or bullet template to return via `finish` / final message.

## 3. Workspace Isolation Rules

| Subagent Activity | Antigravity `Workspace` Mode | Rule |
| :--- | :--- | :--- |
| Read-only exploration, code review, security hunting | `"inherit"` | Never edit source files. |
| Visual UI inspection or Playwright check | `browser` subagent (`"inherit"`) | Reuse same browser subagent ID via `send_message` for same-site flows. |
| Parallel code/test authoring | `"branch"` or `"share"` | Strictly disjoint file scopes; lead merges/integrates sequentially and re-runs full tests! |
| Single sequential feature edit | `"inherit"` | Only 1 writer active at a time. |

## 4. "Rulings, Not Stalls" & Hard Stop Triggers

- **Do not pause** between routine plan steps to ask *"Should I proceed?"* — advance sequentially once verification passes.
- **Minor ambiguity:** Make a binding, reversible engineering ruling aligned with `Deft_MVP_Spec.md` & `shared/types.ts`, record it as `Ruling: <decision> — <rationale> — <rollback cost>`, and keep moving.
- **Hard Stop ONLY for:**
  1. Destructive or irreversible data/schema actions.
  2. Unresolved security boundary or credential exposure (`needs_validation`).
  3. External side effects (`git commit`, `git push`, PR creation/merge, production deploy).
  4. Fundamental spec contradictions between `Deft_MVP_Spec.md`, `schema.sql`, and `shared/types.ts`.

## 5. Ready-to-Use `run_workflow` Scripts

- [scripts/feature_pipeline.py](./scripts/feature_pipeline.py) — Hybrid Sequential (`pipeline` / `phase`) + Parallel (`parallel`) feature delivery workflow (Contract Check -> Parallel Layer Build -> Sequential Two-Stage Review & Verification).
- [scripts/parallel_pr_gate.py](./scripts/parallel_pr_gate.py) — Parallel Pre-PR Gate fanning out across Typecheck/Build, Tests, Cloudflare Edge Security Review, and Plane-UI Audit.
