# Persistent Memory Protocol

Product Evolution uses lightweight, human-readable Markdown files as persistent project memory. No database, vector store, or orchestration server is required.

## 1. Strict Separation Rule

- **Reusable Skill Files (Project-Agnostic):** Live in `.agents/skills/product-evolution/` (or global `~/.gemini/config/skills/product-evolution/`). Never store repo-specific data here.
- **Project-Specific Memory (Repo-Local):** Live in `<project-root>/.product-evolution/` (or another directory explicitly chosen by the user, e.g., `docs/product-evolution/`).

## 2. The Eleven Memory Files & Progressive Creation Matrix

**Never generate all 11 files upfront with placeholder or fabricated content.** Create each file from its template in [../resources/templates/](../resources/templates/) **only when the corresponding layer discovers real, grounded content**:

| # | File | Created / Updated By | Purpose |
| :--- | :--- | :--- | :--- |
| 1 | `PROJECT.md` | Layer 0, Layer 7 | Project identity, purpose, platform, high-level summary, key references. |
| 2 | `PRODUCT_GOALS.md` | Layer 1 (user-confirmed) | Vision, mission, target users, value prop, short/long goals, metrics, maturity stage, non-goals. |
| 3 | `FEATURES.md` | Layer 0, Layer 2, Layer 7 | Inventory of user-facing and core system features with code evidence. |
| 4 | `ARCHITECTURE.md` | Layer 0, Layer 7 | Tech stack, modules, data models, APIs, integrations, testing, deployment. |
| 5 | `USER_JOURNEYS.md` | Layer 0, Layer 2, Layer 7 | Core workflows, primary personas, step-by-step paths, observed friction points. |
| 6 | `CURRENT_STATE.md` | Layer 0, Layer 2, Layer 6, Layer 7 | 6-state capability table (`Implemented & Verified` through `Unknown / Unverified`) + doc-vs-code drift. |
| 7 | `CONSTRAINTS.md` | Layer 0, Layer 1, Layer 7 | Technical, design, dependency, security, performance, legal/dev constraints. |
| 8 | `EVOLUTION_BACKLOG.md` | Layer 4, Layer 7 | Scored, tiered improvement opportunities (`Critical` through `Not Recommended`). |
| 9 | `DECISIONS.md` | Layer 1, Layer 4, Layer 7 | Strategic, architectural, and prioritization decisions (including rejected ideas). |
| 10 | `EXPERIMENTS.md` | Layer 6, Layer 7 | Executed improvements, before/after measurements, pass/fail/reverted outcomes. |
| 11 | `LESSONS_LEARNED.md` | Layer 7 | Durable insights, recurring pitfalls, user feedback, and rules for future iterations. |

## 3. Standard Metadata Header

Every memory file MUST begin with a lightweight status header so future sessions can check freshness instantly:

```markdown
<!-- product-evolution-memory -->
- **Last Updated:** YYYY-MM-DD
- **Commit / Ref:** <short-sha or "uncommitted / non-git">
- **Status:** Draft | Active | Needs Verification | Stale
- **Confidence:** High | Medium | Low
- **Confirmed By:** Unconfirmed (Agent Discovery) | User (<YYYY-MM-DD>)
```

## 4. Epistemic Tagging Standard

Separate verifiable knowledge from speculation in every memory file and report:

- `[FACT]` — Verified directly from source code, configs, tests, git history, or tool output (include file path or command).
- `[CONFIRMED]` — Explicitly stated, approved, or corrected by the user.
- `[HYPOTHESIS]` — Agent inference, assumption, or unvalidated product hypothesis.
- `[UNKNOWN]` — Open question or missing information that cannot be determined from the repo.

## 5. Freshness & Stale-Detection Protocol

When entering a project that already has `.product-evolution/`:
1. Read `PROJECT.md` and `CURRENT_STATE.md` headers first.
2. Compare `Commit / Ref` against current `git rev-parse --short HEAD` (and check `git status --short`).
3. If commits occurred since `Last Updated`, inspect `git diff --stat <recorded-ref>..HEAD` to see which directories changed.
4. Refresh **only** the memory files affected by changed areas—avoid re-scanning unchanged modules unnecessarily.
5. If a file is clearly outdated and not yet updated, mark its header `Status: Stale` until refreshed.

## 6. Templates Reference

All 11 clean templates are stored in [../resources/templates/](../resources/templates/):
- [PROJECT.md](../resources/templates/PROJECT.md)
- [PRODUCT_GOALS.md](../resources/templates/PRODUCT_GOALS.md)
- [FEATURES.md](../resources/templates/FEATURES.md)
- [ARCHITECTURE.md](../resources/templates/ARCHITECTURE.md)
- [USER_JOURNEYS.md](../resources/templates/USER_JOURNEYS.md)
- [CURRENT_STATE.md](../resources/templates/CURRENT_STATE.md)
- [CONSTRAINTS.md](../resources/templates/CONSTRAINTS.md)
- [EVOLUTION_BACKLOG.md](../resources/templates/EVOLUTION_BACKLOG.md)
- [DECISIONS.md](../resources/templates/DECISIONS.md)
- [EXPERIMENTS.md](../resources/templates/EXPERIMENTS.md)
- [LESSONS_LEARNED.md](../resources/templates/LESSONS_LEARNED.md)
