---
name: ship-1000-prs
description: >-
  Production-grade engineering workflow for shipping small, formally verified,
  independently reviewed PRs with zero regressions ("1000-PR velocity").
  Synthesizes DeadInternetStudios/100x-engineer-skill, obra/superpowers
  (TDD, systematic debugging, verification-before-completion, code review),
  ai-software-architect, and Docx-Agent engineering invariants. Use for any
  feature implementation, bug fix, refactor, or PR readiness gate.
---

# Ship-1000-PRs Engineering Skill

Eliminate the "almost works, fails in production" gap. Every change ships as a
small, formally verified, independently reviewed vertical slice with fresh
command and visual evidence.

## 1. Core Execution Loop (Atomic Slice -> Verify -> Judge -> Ship)

1. **Slice Before Coding:** Keep each PR/change set focused on **one atomic concern** (~100–300 lines of meaningful diff). Never bundle unrelated refactors, schema rewrites, and feature code into one mega-PR.
2. **Contract First:** Confirm data shapes in `shared/types.ts`, `backend-deft/prisma/schema.prisma`, and `Deft_MVP_Spec.md` before writing implementation code.
3. **Define the 6 Formal Block Properties** (see [references/formal-properties.md](./references/formal-properties.md)):
   For every state-mutating service, hook, or UI workflow block, explicitly verify:
   - **State**: Valid data domain & persisted structures
   - **Transitions**: Allowed state changes (`open -> closed`, unread -> read, expense -> `spent_amount`)
   - **Preconditions**: Auth, ownership, date window, non-negative bounds
   - **Postconditions**: Exact DB/UI state guaranteed after execution
   - **Invariants**: Rules that must ALWAYS hold (e.g., max 1 `open` period per user; unique `(budget_period_id, category_id, threshold)` in `alert_logs`; zero negative balances/corrupted caches)
   - **Liveness**: Async/loading/retry flows always terminate cleanly (never infinite spinner or Zombie 401 loop)
4. **TDD & Planted-Bug Proof:**
   - Write failing test(s) first following the **1:3 Ratio**: every **1 Happy Path** test requires at least **3 Negative / Boundary / Fault / RBAC** tests (empty input, negative/overflow money, cross-tenant IDOR `user B` accessing `user A`, third-party/DB fault).
   - **Planted-bug sanity check:** Confirm each critical test genuinely fails when the guarded invariant is violated (Red -> Green -> Refactor).
5. **Systematic Debugging (When Anything Breaks):**
   Never shotgun-patch. Run the 4 phases:
   1. **Isolate Root Cause** (reproduce with minimal failing test; inspect logs/stack/DB state)
   2. **Compare Against Working Path** (check `shared/types.ts`, sibling services, git diff)
   3. **Single-Hypothesis Test** (change one variable at a time)
   4. **Permanent Regression Test + Fix** (and if the same failure repeats 3+ times, STOP and re-evaluate the design)
6. **Two-Stage Independent Review ("Another Chair" Judge):**
   Never rely solely on the author agent's self-assessment:
   - **Stage 1 — Spec & Contract Compliance:** Verify exact alignment with `shared/types.ts`, DTOs, status codes, and business rules.
   - **Stage 2 — Independent Fresh-Context Judge:** Invoke a fresh review pass (via `invoke_subagent` or `run_workflow` using a clean context) checking [references/pr-ship-checklist.md](./references/pr-ship-checklist.md) and the **7 Junior Developer Traps**.
7. **Verification-Before-Completion Gate (Zero Unverified Claims):**
   - You are **strictly forbidden** from saying *"should work"*, *"looks good"*, or *"tests pass"* without running fresh proving commands after your final edit and observing `exit code 0`.
   - For UI changes, verify in a real browser / Playwright / rendered screen: zero console errors, zero uncaught exceptions, zero overflow/clipping, real API round-trip (not hardcoded mock arrays).

## 2. Mandatory Verification Ledger (Include in Every Feature / PR Summary)

```markdown
| Block / Module | 6 Properties Verified | Proving Commands & Exit Codes | Independent Review | Rollback / Blast Radius |
| :--- | :--- | :--- | :--- | :--- |
| `<module>` | State, Trans, Pre, Post, Inv, Live | `npm run lint` (0), `npm test` (0), `npm run build` (0) | Spec: PASS / Judge: PASS | Revert single slice commit / reversible migration |
```

## 3. Hard Stop Conditions

Stop immediately and escalate/reassess rather than forcing a bad PR when:
- Two competing sources of truth appear (e.g., `schema.prisma` vs `schema.sql` vs `shared/types.ts` disagree).
- A change silently drops or alters user-authored data or unrelated subsystems.
- Tests pass only by mocking away the core invariant or relaxing assertions.
- Security/auth boundaries are uncertain without deployed infra visibility (`needs_validation`).
