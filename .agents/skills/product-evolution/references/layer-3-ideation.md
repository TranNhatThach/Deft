# Layer 3: Ideation

Layer 3 converts verified problems and strategic opportunities from Layer 2 into concrete, well-reasoned candidate improvements. Good ideation explores options and converges on the **simplest change delivering meaningful user value**.

## 1. Ten Improvement Levers

Consider the full spectrum of levers before defaulting to "build a new feature":

1. **UX Simplification** — Remove friction, steps, clutter, or confusing controls (often highest ROI).
2. **Existing Feature Improvements** — Complete edge cases, strengthen feedback, or improve accuracy of what already exists.
3. **Workflow Optimization** — Shorten end-to-end paths, add smart defaults, batch actions, or preserve context across screens.
4. **UI Redesign (Targeted)** — Improve hierarchy, scannability, responsive layout, or visual feedback without gratuitous overhaul.
5. **Performance Improvements** — Cut perceived latency, remove blocking work, optimize queries/renders/bundle size.
6. **Technical Improvements** — Eliminate failure modes, harden security/data integrity, unify contracts, or reduce high-friction debt.
7. **Automation** — Remove repetitive manual work via deterministic rules, sensible defaults, or background handling.
8. **Personalization** — Adapt views or defaults to real user preferences/history (only when meaningful for the product stage).
9. **New Features** — Add net-new capability ONLY when it solves a verified user problem aligned with `PRODUCT_GOALS.md` and does not violate `Non-goals`.
10. **AI Integration (High Bar)** — Propose AI ONLY when deterministic software cannot solve the problem well, latency/cost/error tolerance are acceptable, and user value is unmistakable. Never add AI for novelty.

## 2. Eight Mandatory Questions Per Idea

Every candidate improvement MUST answer all 8 questions cleanly:

1. **What should change?** (Concrete scope and boundaries—what is in and out.)
2. **Why is this change necessary?** (Link directly to Layer 2 `[PROB-NNN]` evidence and Layer 1 goals/stage.)
3. **What problem does it solve?** (Specific user pain or system failure removed.)
4. **Who benefits?** (Target persona(s) and frequency of impact.)
5. **What is the expected outcome?** (Observable behavioral, UX, reliability, or business improvement.)
6. **How can success be measured?** (Concrete verification checks, metrics, or before/after criteria.)
7. **What are the risks?** (Regressions, UX disruption, scope creep, maintenance burden, security/data risk.)
8. **What is the implementation complexity?** (Small / Medium / Large, touched subsystems, migration/dependency impact.)

## 3. Multi-Option Exploration (Anti-Tunnel-Vision Rule)

For every significant problem, evaluate **at least 2–3 distinct candidate options** before recommending one:

| Option | Approach | User Value | Effort / Complexity | Risks / Trade-offs |
| :--- | :--- | :--- | :--- | :--- |
| **Option 0 (Baseline)** | Do nothing / document constraint | Baseline | None | Problem persists |
| **Option A (Minimal)** | Simplest targeted fix / simplification | High / Med | Low | May leave edge cases |
| **Option B (Balanced)** | Clean structural improvement | High | Medium | Moderate diff/test scope |
| **Option C (Ambitious)** | Broader redesign or new capability | High / Speculative | High | Regression & scope risk |

**Selection Principle:** Pick the simplest option that solves the verified problem and fits the product's current maturity stage. Justify why rejected options were not chosen so the reasoning can be logged in `DECISIONS.md`.

## 4. Ideation Guardrails

- **Memory Check:** Before generating ideas, check `DECISIONS.md`, `EXPERIMENTS.md`, and `LESSONS_LEARNED.md` (if present). Do NOT re-propose rejected ideas unless new evidence changes the trade-off—and explicitly cite the new evidence.
- **Problem-First Rule:** Every idea must trace back to a specific Layer 2 problem or verified user goal. Orphan "cool feature" ideas are discarded.
- **Stage Filter:** Reject Growth/Mature optimizations on a Prototype/MVP if core flows still have unresolved reliability or usability gaps.

## 5. Layer 3 Outputs

- Structured candidate ideas ready for Layer 4 scoring, or formatted as `# Improvement Proposal` (see [output-formats.md](./output-formats.md)) when proposing a focused improvement directly.
