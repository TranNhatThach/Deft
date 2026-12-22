# Layer 1: Product Strategy

Layer 1 bridges *what exists today* (Layer 0) with *what the product is trying to become*. Every downstream audit finding, idea, and priority score is judged against this strategic lens.

## 1. Strategic Elements to Capture

Extract what is documented in the repository first (`[FACT]`), label inferences (`[HYPOTHESIS]`), and ask the user to confirm missing or ambiguous strategy items (`[CONFIRMED]`):

| Element | What to Clarify |
| :--- | :--- |
| **Product Vision** | Long-term aspirational impact the product seeks for users. |
| **Product Mission** | Concrete day-to-day purpose: how the product delivers that vision. |
| **Target Users** | Primary persona(s), context of use, skill level, and secondary stakeholders. |
| **Core Problems** | The top 1–3 painful jobs-to-be-done the product exists to solve. |
| **Value Proposition** | Why a target user chooses this product over alternatives or manual workarounds. |
| **Short-term Goals** | Objectives for the next milestone/release (weeks to 1–3 months). |
| **Long-term Goals** | Directional milestones over 6–18+ months. |
| **Success Metrics** | Observable indicators proving the product is working (activation, task completion, latency, retention, defect rate). |
| **Product Principles** | Non-negotiable trade-off rules (e.g., *"clarity over feature density"*, *"offline-first reliability"*). |
| **Non-goals** | Explicit exclusions that protect scope and prevent feature bloat. |

## 2. Maturity Stage Assessment

Classify the project into one of six maturity stages based on codebase reality (not aspirations):

| Stage | Observable Signals | Primary Evolution Focus | What to Avoid |
| :--- | :--- | :--- | :--- |
| **Concept** | Specs, wireframes, or minimal scripts; no working end-to-end user flow. | Validate core thesis, data model, and smallest viable user loop. | Premature scaling, micro-optimizations, polish sweeps. |
| **Prototype** | Working proof-of-concept with hardcoded/limited paths; minimal tests or auth. | Prove technical feasibility, core workflow clarity, and contract stability. | Enterprise compliance overhead, wide feature sprawl. |
| **MVP** | Core loop works end-to-end for primary persona; lean scope; early pre-launch or first users. | **Core functionality, reliability, usability, and launch blockers.** | Decorative redesigns, low-reach power-user features, speculative AI. |
| **Early Product** | Live users using core flows; key workflow gaps and UX rough edges visible. | **User experience polish, feature completeness, onboarding, and trust.** | Premature architectural rewrites or niche customization. |
| **Growth** | Proven core value with expanding user base or multi-platform footprint. | **Retention, differentiation, workflow leverage, and scalability.** | Ignoring activation friction or accumulating unchecked tech debt. |
| **Mature Product** | Broad adoption, stable feature set, high regression cost. | **Quality, performance, accessibility, security hardening, and maintainability.** | Disruptive UX churn or speculative rewrites without clear ROI. |

## 3. Strategy Guardrails

1. **Never invent business goals:** If vision, monetization, target audience, or next-milestone priorities are absent from docs, state what can be inferred as `[HYPOTHESIS]` and ask the user to confirm before making irreversible roadmap commitments.
2. **Detect strategy-to-code misalignment:** Explicitly highlight when the codebase is over-invested in low-stage distractions (e.g., elaborate theming while a core checkout/save flow is fragile) or under-invested in stage-critical foundations (e.g., Growth-stage app lacking telemetry or error recovery).
3. **Protect Non-goals:** Treat `Non-goals` as hard filters during Layer 3 (Ideation) and Layer 4 (Prioritization).
4. **Vision Lock:** Never automatically alter user-confirmed Product Vision, Mission, or Non-goals during later iterations without explicit user approval.

## 4. Layer 1 Outputs & Memory Updates

- Populate or update `PRODUCT_GOALS.md` in `<project-root>/.product-evolution/` with clear tags distinguishing `[CONFIRMED]` goals from `[HYPOTHESIS]` inferences and `[UNKNOWN]` open strategic decisions.
- Include the Product Goals and Maturity Stage summary inside `# Project Profile` or `# Product Audit`.
