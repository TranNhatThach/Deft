# Layer 4: Decision & Prioritization

Layer 4 filters candidate ideas into an ordered, transparent backlog so engineering effort focuses on the highest-leverage work and avoids cosmetic busywork.

## 1. Six-Factor Scoring Framework (1–10 Scale)

Score every candidate honestly using anchored 1–10 scales:

| Factor | 1–3 (Low) | 4–6 (Moderate) | 7–10 (High) |
| :--- | :--- | :--- | :--- |
| **User Value** | Marginal convenience or aesthetic polish | Clear workflow improvement or bug fix | Solves acute pain, removes blocker, or protects user trust/data |
| **Goal Alignment** | Tangential to current stage/goals | Supports secondary goal or maintainability | Directly advances top short-term goal or launch readiness |
| **Reach** | Rare edge case (<10% of users/sessions) | Regular subset of users/workflows | Majority of users or every primary session |
| **Confidence** | Speculative hypothesis, little evidence | Indirect evidence or mixed assumptions | Direct code/test/user evidence and well-understood mechanics |
| **Implementation Effort** | Small, localized change (hours, isolated files) | Multi-module change, schema/UI coordination | Cross-cutting rewrite, migration, or new infra |
| **Risk** | Easily reversible, zero data/security blast radius | Moderate regression or UX disruption risk | Data loss, auth/security exposure, breaking API, or hard rollback |

## 2. Transparent Prioritization Formula

Compute an explicit **Priority Index** so trade-offs between value, uncertainty, effort, and risk are visible:

```text
Expected Value     = (0.35 * UserValue + 0.35 * GoalAlignment + 0.30 * Reach) * (Confidence / 10)
Cost & Risk Factor = (0.60 * Effort) + (0.40 * Risk)
Priority Index     = round((Expected Value / max(Cost & Risk Factor, 1)) * 10, 2)
```

- Higher `Expected Value` increases priority; low `Confidence` discounts speculative ideas.
- Higher `Implementation Effort` or `Risk` penalizes heavy or dangerous changes.

## 3. Mandatory Qualitative Overrides (Never Blindly Trust Numbers)

Numbers surface trade-offs; product judgment makes the final call. Always apply these four qualitative checks and **explain your prioritization rationale in prose**:

1. **Criticality Override:** Security vulnerabilities, data corruption, broken core loops, or compliance blockers escalate to **Critical** regardless of effort.
2. **Stage-Appropriateness Check:** Match against Layer 1 Maturity Stage:
   - *Concept / Prototype / MVP:* Demote polish, theming, and speculative features behind core workflow completeness and reliability.
   - *Early Product:* Elevate onboarding, UX friction, and missing core parity.
   - *Growth / Mature:* Elevate retention bottlenecks, performance, accessibility, and high-interest tech debt.
3. **Anti-Cosmetic Guardrail:** Never rank cosmetic styling tweaks above unresolved functional, reliability, accessibility, or UX clarity problems.
4. **Sequencing & Dependency Check:** If Idea B unlocks or simplifies Idea A (e.g., unifying a shared contract before fixing two clients), sequence the enabler first and document the dependency.

## 4. Five Classification Tiers

Assign every backlog item to one tier:

| Tier | Meaning & Action |
| :--- | :--- |
| **Critical** | Must fix before release or further feature work (broken core flow, data/security/compliance risk). |
| **High Priority** | Strong value-to-cost ratio directly aligned with current stage goals; schedule next. |
| **Medium Priority** | Meaningful improvement, but lower urgency or higher effort; queue after High items. |
| **Low Priority** | Nice-to-have polish or low-reach refinement; revisit only when higher tiers are clear. |
| **Not Recommended** | Poor ROI, misaligned with stage/Non-goals, redundant, or excessive risk. Log in `DECISIONS.md` with rationale so it is not repeatedly re-proposed. |

## 5. Layer 4 Outputs & Memory Updates

- Update `EVOLUTION_BACKLOG.md` with scored, tiered items and explicit rationale.
- Record accepted, deferred, and `Not Recommended` strategic choices in `DECISIONS.md`.
- Present top candidate(s) using `# Improvement Proposal` (see [output-formats.md](./output-formats.md)) for user confirmation before entering Layer 5 (unless operating under pre-authorized L3 for low-risk work).
