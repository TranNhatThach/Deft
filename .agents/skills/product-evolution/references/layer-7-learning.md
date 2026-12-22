# Layer 7: Continuous Learning

Layer 7 closes the evolution loop so every cycle makes the next cycle smarter, faster, and less repetitive. It turns ephemeral session insights into durable, lightweight Markdown memory in `<project-root>/.product-evolution/`.

## 1. What to Record

Update only the files supported by real events in the current cycle:

| Outcome / Signal | Target Memory File(s) | What to Capture |
| :--- | :--- | :--- |
| Implemented change (passed or failed) | `EXPERIMENTS.md` | Hypothesis, change summary, before/after verification results, status (`Succeeded`, `Partial`, `Failed`, `Reverted`), evidence links. |
| Accepted, deferred, or rejected option | `DECISIONS.md` | Decision ID, date, options considered, rationale, rejected alternatives, conditions that would reopen the decision. |
| Durable insight, pitfall, or user feedback | `LESSONS_LEARNED.md` | What happened, root cause, actionable rule for future cycles, source (`Evaluation`, `User Feedback`, `Incident`, `Audit`). |
| Remaining or newly surfaced opportunities | `EVOLUTION_BACKLOG.md` | Mark completed items `Done`, remove obsolete items, add newly discovered items with initial evidence. |
| Material change to capabilities or architecture | `PROJECT.md`, `FEATURES.md`, `ARCHITECTURE.md`, `USER_JOURNEYS.md`, `CURRENT_STATE.md`, `CONSTRAINTS.md` | Refresh affected entries, update capability states (e.g., `Partially Implemented -> Implemented and Verified`), bump `Last Updated` and `Commit / Ref`. |

## 2. Anti-Repeat Guardrail (Respect Prior Decisions)

Before proposing any improvement in future cycles:
1. Check `DECISIONS.md` for rejected or `Not Recommended` entries.
2. Check `EXPERIMENTS.md` for previously failed or reverted experiments.
3. **Never repeatedly suggest a rejected or failed improvement** unless concrete new evidence justifies reconsideration (e.g., user priorities shifted, a blocking constraint was removed, or maturity stage advanced).
4. When reopening a prior decision, explicitly cite the prior Decision/Experiment ID and state **what new evidence changed**.

## 3. Profile Refresh Triggers

Refresh Project Profile memory files (`PROJECT.md`, `FEATURES.md`, `ARCHITECTURE.md`, `CURRENT_STATE.md`, `CONSTRAINTS.md`) when:
- A new module, platform, major dependency, or data model is added or removed.
- A capability changes state (e.g., `Planned` -> `Implemented and Verified`).
- Previously `Unknown / Unverified` items are confirmed by the user or live testing.
- Significant drift is detected between existing memory files and current `git` state.

Do **not** rewrite unchanged memory files just to bump timestamps.

## 4. Product Vision Protection Rule

- **Never automatically modify confirmed Product Vision, Mission, Target Users, or Non-goals in `PRODUCT_GOALS.md` without explicit user approval.**
- If evidence suggests a strategic pivot may be warranted, log the observation as a `[HYPOTHESIS]` in `LESSONS_LEARNED.md` and present a concise recommendation to the user for explicit sign-off.

## 5. Closing a Cycle Cleanly

At the end of an `EVOLVE` cycle, verify:
1. All modified memory files have accurate `Last Updated`, `Commit / Ref`, and epistemic tags (`[FACT]`, `[CONFIRMED]`, `[HYPOTHESIS]`, `[UNKNOWN]`).
2. `EVOLUTION_BACKLOG.md` reflects current priorities (or explicitly notes **"No further high-value improvements currently recommended"**).
3. Project-specific memory remains strictly inside `<project-root>/.product-evolution/` and never leaks into the reusable `product-evolution` Skill directory.
