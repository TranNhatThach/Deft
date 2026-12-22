# Canonical Output Formats

Use these structured templates for user-facing reports so outputs stay concise, scannable, and consistent across projects. Preserve the exact section headings below and include epistemic tags (`[FACT]`, `[CONFIRMED]`, `[HYPOTHESIS]`, `[UNKNOWN]`) where distinction matters.

---

## 1. Project Discovery Output (`MODE A: DISCOVER` / Layer 0–1)

```markdown
# Project Profile

## Project Identity
- **Name & Type:** ...
- **Domain / Industry:** ...
- **Main Purpose:** ...
- **Intended Platform(s):** ...

## Problem
- <Core user/business problem being solved, tagged [FACT] / [CONFIRMED] / [HYPOTHESIS]>

## Target Users
- <Primary and secondary personas + usage context>

## Product Goals
- **Maturity Stage:** <Concept | Prototype | MVP | Early Product | Growth | Mature Product>
- **Vision / Mission:** ...
- **Short-term & Long-term Goals:** ...
- **Success Metrics / Non-goals:** ...

## Existing Features
- <Grouped list of verified features with file/module references>

## Architecture
- **Stack & Frameworks:** ...
- **Application Structure:** ...
- **Data Models & APIs:** ...
- **Integrations, Testing & Deployment:** ...

## Current State
| Capability | State | Evidence / Notes |
| :--- | :--- | :--- |
| `<Capability>` | `Implemented and Verified` / `Implemented but Incomplete` / `Partially Implemented` / `Planned` / `Missing` / `Unknown / Unverified` | `<File path, test result, or gap>` |

## Constraints
- <Technical, design, dependency, security, performance, and development constraints>

## Unknowns
- <Targeted, high-leverage open questions NOT discoverable from the repository>
```

---

## 2. Product Audit Output (`MODE B: AUDIT` / `MODE F: REVIEW` / Layer 2)

```markdown
# Product Audit

## Overall Assessment
- **Maturity Stage & Fit:** ...
- **Summary Verdict:** <Concise grounded judgment; explicitly state if no urgent changes are warranted>
- **Dimensions Evaluated:** <List of evaluated dimensions and any N/A exclusions>

## Strengths
- <Verified areas that work well and should be preserved>

## Weaknesses
- **[PROB-001] <Title>** (`<Dimension>`, Confidence: `<High|Medium|Low>`)
  - **Problem:** ...
  - **Evidence:** ...
  - **Affected Users & Impact:** ...
  - **Root Cause:** ...

## Opportunities
- <Evidence-backed opportunities to strengthen UX, differentiation, reliability, or retention>

## Critical Issues
- <Blockers, security/data integrity risks, broken core flows, or "None identified in audited scope">

## Recommended Actions
1. **<Priority Tier>:** <Concrete next action + rationale>
```

---

## 3. Improvement Proposal Output (`MODE C: IDEATE` / `MODE D: PLAN` / Layers 3–4)

```markdown
# Improvement Proposal

## Problem
- <Link to [PROB-NNN] and concise description of what is broken, missing, or sub-optimal>

## Evidence
- <Exact file paths, test/build outputs, user journey friction, or doc-vs-code mismatches>

## Proposed Change
- **Selected Option:** <Simplest high-value solution + explicit in-scope / out-of-scope boundaries>
- **Alternatives Considered:** <Briefly list Option 0 (Do nothing) and at least 1 other option + why rejected>

## Expected Value
- **Who Benefits:** ...
- **Expected Outcome:** ...
- **Scoring Summary:** User Value `X/10` | Goal Alignment `X/10` | Reach `X/10` | Confidence `X/10` | Effort `X/10` | Risk `X/10` -> Priority Index `P` (**Tier:** `<Critical|High|Medium|Low|Not Recommended>`)

## Goal Alignment
- <How this advances Layer 1 goals and fits the current maturity stage without violating Non-goals>

## Complexity
- <Small / Medium / Large, affected modules/files, dependency or migration impact>

## Risks
- <Regression, UX, security, or maintenance risks + concrete mitigation & rollback plan>

## Success Criteria
- <Observable functional, technical, visual, and product checks required in Layer 6>
```

---

## 4. Completed Work Output (`MODE E: IMPROVE` / `MODE G: EVOLVE` / Layers 5–6)

```markdown
# Improvement Report

## What Changed
- <Concise user-facing and technical summary of the implemented change>

## Why It Changed
- <Original [PROB-NNN], product goal, and reason this targeted approach was selected>

## Files Modified
- `<path/to/file>` — <1-line summary of change>

## Tests Performed
| Check / Pillar | Command or Method | Result |
| :--- | :--- | :--- |
| Visual Quality | ... | `PASS` / `FAIL` / `UNVERIFIED` / `N/A` |
| Functional Quality | ... | `PASS` / `FAIL` / `UNVERIFIED` |
| Technical Quality (Build/Lint/Tests) | `<exact command>` | `PASS (exit 0)` / `FAIL` / `UNVERIFIED` |
| Product Value | Before vs. After check | `PASS` / `PARTIAL` / `UNVERIFIED` |

## Results
- **Before vs. After:** <Concrete observable difference>
- **Memory Updated:** <Which `.product-evolution/*.md` files were updated, if any>

## Remaining Issues
- <Any unverified live-environment items, residual edge cases, or "None">

## Next Opportunities
- <Top 1–3 next backlog items, or "No further immediate changes recommended">
```
