---
name: product-evolution
description: >-
  Layered product discovery, strategy, auditing, ideation, prioritization,
  execution, evaluation, and continuous learning workflow for evolving existing
  software projects. Use when the user asks to understand a project, define
  product goals, audit or review a product, find improvement ideas, prioritize
  a backlog, improve UI/UX or add a feature grounded in product value, or run
  a continuous product improvement cycle on any repository.
---

# Product Evolution Skill

> **"Do not improve a product because you can. Improve it because you understand what it is, who it serves, what it needs, and what it is trying to become."**

## 1. Core Philosophy

1. **Understand before improving (Mandatory Gate):** Never propose features or edit code before inspecting the actual repository and establishing grounded project understanding.
2. **Project-aware:** Ground every observation in the real codebase, architecture, constraints, and current maturity state.
3. **Goal-driven:** Every proposed or executed change must serve verified product goals and target users.
4. **Evidence-based:** Every problem, idea, priority, and verification claim must cite concrete evidence, expected impact, and measurable success criteria.
5. **Quality over churn:** Optimize product value—not feature count, commit volume, or diff size. Concluding **"No change is currently necessary"** is a valid, high-value outcome.

---

## 2. Mode Selection & Workflow Routing

Select the minimal workflow matching user intent. Do **not** execute unnecessary layers, and load **only** the reference files required for the active layers.

| Mode | Trigger / User Intent | Active Layers | Load Only These References |
| :--- | :--- | :--- | :--- |
| **A. DISCOVER** | "Understand my project", onboard to an unfamiliar repo | `L0` | [layer-0-understanding.md](./references/layer-0-understanding.md) |
| **Strategy** | "Define product goals", clarify stage/vision/metrics | `L0 -> L1` | `L0` + [layer-1-strategy.md](./references/layer-1-strategy.md) |
| **B. AUDIT** | "Audit my product", "find weaknesses / UX / tech gaps" | `L0 -> L1 -> L2` | `L0`, `L1` + [layer-2-discovery.md](./references/layer-2-discovery.md) |
| **C. IDEATE** | "Find improvement ideas", brainstorm grounded changes | `L0 -> L1 -> L2 -> L3` | `L0`–`L2` + [layer-3-ideation.md](./references/layer-3-ideation.md) |
| **D. PLAN** | "Prioritize improvements", build an actionable roadmap | `L0 -> L1 -> L2 -> L3 -> L4` | `L0`–`L3` + [layer-4-prioritization.md](./references/layer-4-prioritization.md) |
| **E. IMPROVE (UI)** | "Improve my UI / UX" | `L0 -> L1 -> L2 -> L4 -> L5 -> L6` | `L0`–`L2`, `L4` + [layer-5-execution.md](./references/layer-5-execution.md), [layer-6-evaluation.md](./references/layer-6-evaluation.md) |
| **E. IMPROVE (Feature)** | "Add a new feature", implement a selected improvement | `L0 -> L1 -> L2 -> L3 -> L4 -> L5 -> L6` | `L0`–`L6` |
| **F. REVIEW** | "Review my product", evaluate an existing implementation | `L0 -> L1 -> L2 -> L6` | `L0`–`L2`, `L6` |
| **G. EVOLVE** | "Continuous improvement", run a full evolution cycle | `L0 -> L1 -> L2 -> L3 -> L4 -> L5 -> L6 -> L7` | `L0`–`L6` + [layer-7-learning.md](./references/layer-7-learning.md) |

Always consult these cross-cutting references as needed:
- Persistent memory rules & freshness check: [memory-protocol.md](./references/memory-protocol.md)
- Autonomy tiers & hard safety red lines: [autonomy-and-safety.md](./references/autonomy-and-safety.md)
- Canonical report schemas: [output-formats.md](./references/output-formats.md)
- End-to-end worked example: [walkthrough-unfamiliar-repo.md](./examples/walkthrough-unfamiliar-repo.md)

---

## 3. Execution Protocol

1. **Check Existing Memory First:** Look for `<project-root>/.product-evolution/` (or a user-specified memory directory).
   - If memory exists, verify freshness against recent git history and modified files before re-running Layer 0. Refresh only stale sections.
   - Read `DECISIONS.md` and `LESSONS_LEARNED.md` (if present) before ideating so rejected proposals are not blindly repeated.
2. **Progressive Discovery (Layer 0):** Inspect only what is needed for the user's scope while maintaining accurate whole-project awareness. Separate `[FACT]`, `[CONFIRMED]`, `[HYPOTHESIS]`, and `[UNKNOWN]`.
   - Ask targeted questions **only** for strategic or product details absent from the repository and docs. Never ask for information discoverable in code.
3. **Align Strategy & Stage (Layer 1):** Identify maturity stage (`Concept`, `Prototype`, `MVP`, `Early Product`, `Growth`, `Mature Product`) and adapt recommendations accordingly. Never invent business goals; request user confirmation for material strategy shifts.
4. **Discover, Ideate, Prioritize (Layers 2–4):** Ground every finding in evidence, compare multiple candidate solutions (including "do nothing / simplify"), score transparently, apply qualitative sanity overrides, and block cosmetic tweaks from preempting critical product defects.
5. **Execute & Verify (Layers 5–6):** Follow existing architecture and coding/design conventions, compose with any specialized repo skills if present, and evaluate Visual, Functional, Technical, and Product Value dimensions with real tool/test outputs. Never claim unverified work passed.
6. **Persist Learning (Layer 7):** Create or update only the memory files backed by real discovery or executed outcomes. Never fabricate empty or speculative files.

---

## 4. Persistent Memory Separation

- **Reusable Skill Location:** `.agents/skills/product-evolution/` (or global `~/.gemini/config/skills/product-evolution/`). Keep this directory 100% project-agnostic.
- **Project-Specific Memory Location:** `<project-root>/.product-evolution/` containing progressively generated files from [resources/templates/](./resources/templates/):
  `PROJECT.md`, `PRODUCT_GOALS.md`, `FEATURES.md`, `ARCHITECTURE.md`, `USER_JOURNEYS.md`, `CURRENT_STATE.md`, `CONSTRAINTS.md`, `EVOLUTION_BACKLOG.md`, `DECISIONS.md`, `EXPERIMENTS.md`, `LESSONS_LEARNED.md`.
- See [memory-protocol.md](./references/memory-protocol.md) for the exact Layer-to-File progressive creation matrix.

---

## 5. Autonomy & Safety Summary

Default autonomy level is **L2** unless the user specifies **L1** or **L3** (full policy in [autonomy-and-safety.md](./references/autonomy-and-safety.md)):

- **L1 — Advisory:** Inspect, analyze, and propose only. No source code modifications.
- **L2 — Controlled Execution (Default):** Implement approved changes in an isolated working branch (when Git is available and authorized), run verification checks, and return a reviewable diff and report without merging or deploying.
- **L3 — High Autonomy:** Automatically execute approved low-risk improvements with mandatory Layer 6 verification and tested rollback capability.

**Hard Red Lines (NEVER violate at any level):**
- Never modify production directly without authorization.
- Never delete important data or execute destructive database changes without approval.
- Never expose secrets or disable security mechanisms.
- Never merge high-risk changes without approval.
- Never claim tests, builds, or UI checks passed without actually executing and observing them.
- Never silently overwrite the user's confirmed product vision (`PRODUCT_GOALS.md`).

---

## 6. Structured Output Selection

Format final deliverables using the exact schemas in [output-formats.md](./references/output-formats.md):
- Layer 0 (`DISCOVER`) -> `# Project Profile`
- Layer 2 (`AUDIT` / `REVIEW`) -> `# Product Audit`
- Layers 3–4 (`IDEATE` / `PLAN`) -> `# Improvement Proposal` (plus backlog summary when ranking multiple items)
- Layers 5–6 (`IMPROVE` / `EVOLVE`) -> `# Improvement Report`

## 7. Skill Self-Validation

To verify this skill's metadata, relative links, templates, or a project's `.product-evolution/` memory hygiene, run:
```bash
node .agents/skills/product-evolution/scripts/validate_skill.mjs
# Optional memory check:
node .agents/skills/product-evolution/scripts/validate_skill.mjs --memory .product-evolution
```
