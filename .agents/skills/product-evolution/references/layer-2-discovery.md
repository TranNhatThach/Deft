# Layer 2: Product Discovery

Layer 2 systematically uncovers real weaknesses, friction, risks, and high-leverage opportunities across the product. Every finding must be grounded in verifiable evidence and mapped to user/goal impact.

## 1. Twelve Discovery Dimensions

Evaluate all relevant dimensions (skip dimensions strictly inapplicable to the project type—e.g., visual UI layout on a headless CLI—and explicitly state `N/A` with reason):

| # | Dimension | What to Inspect |
| :--- | :--- | :--- |
| 1 | **UI Quality** | Visual hierarchy, layout balance, spacing/typography consistency, theme parity, responsive overflow, component reuse. |
| 2 | **UX Quality** | Cognitive load, discoverability, error messaging clarity, empty/loading/error states, feedback after actions, undo/recovery. |
| 3 | **Feature Completeness** | Half-wired flows, missing CRUD edges, doc-vs-code drift, stubbed actions, platform parity gaps (e.g., web vs. mobile). |
| 4 | **User Journey** | End-to-end friction from onboarding to core repeat task; dead ends, redundant steps, context loss across screens/commands. |
| 5 | **Product Differentiation** | Where the product is generic vs. uniquely valuable; underserved moments in the user's real workflow. |
| 6 | **Accessibility** | Keyboard navigation, focus order, contrast, semantic landmarks/ARIA, screen-reader labels, touch target size, reduced motion. |
| 7 | **Performance** | Bundle/startup size, slow queries/N+1 patterns, redundant re-renders, blocking I/O, missing pagination/caching. |
| 8 | **Reliability** | Race conditions, non-atomic state mutations, unhandled rejections, offline/network failure recovery, test gaps. |
| 9 | **Security** | Auth/session handling, authorization/tenant isolation, input validation, secret hygiene, XSS/CSRF/injection, dependency CVEs. |
| 10 | **Technical Debt** | Tight coupling, duplicated business logic across layers, brittle workarounds, stale configs, missing contracts. |
| 11 | **Maintainability** | Code clarity, modularity, testability, build/dev DX, onboarding documentation accuracy, upgrade readiness. |
| 12 | **User Retention** | Habit loops, time-to-first-value, re-engagement clarity, trust signals, reasons users abandon after first session. |

## 2. Discovery Methods

Combine at least 3 complementary methods suited to the task scope:

1. **Product Criticism:** Critique the product as a skeptical first-time user and as a power user. Does it actually solve the core job better than alternatives?
2. **UX Heuristic Evaluation:** Audit against Nielsen's usability heuristics (visibility of system status, match with real world, user control & freedom, consistency, error prevention, recognition over recall, flexibility, minimalist design, error recovery, help).
3. **UI Inspection:** Inspect rendered views (live browser/app screenshots when available) or component markup/styles across mobile, tablet, and desktop breakpoints and Light/Dark modes.
4. **Codebase Inspection:** Trace real data flow from input -> API/service -> persistence -> UI output; identify silent failure paths, N+1 calls, duplicated constants, or skipped validations.
5. **Feature Gap Analysis:** Compare `FEATURES.md`, product specs, and `CURRENT_STATE.md` against actual user needs and maturity stage priorities.
6. **User Journey Analysis:** Walk step-by-step through the top 2–3 critical journeys (First-Time Setup, Core Daily Action, Error/Recovery Flow) counting clicks, waiting points, and failure modes.
7. **Competitive Research (when appropriate):** Benchmark against category conventions or user-named competitors ONLY when differentiation or UX norms genuinely benefit—never copy features blindly.
8. **Self-Critique:** Challenge your own draft findings: *"Is this a real user problem or developer nitpicking? Does fixing it actually move a product goal?"*
9. **Hypothesis Generation:** Convert unverified signals (e.g., suspected onboarding drop-off or unused screens) into testable hypotheses tagged `[HYPOTHESIS]`.

## 3. Mandatory Problem Card Schema

Every discovered problem MUST include all 7 fields—drop any candidate that lacks evidence:

```markdown
### [PROB-NNN] <Concise Problem Title>
- **Dimension:** <One of the 12 dimensions>
- **Problem Description:** <Specific user or system failure, not vague taste>
- **Evidence:** <Exact file paths + line ranges, test/build output, screenshot observation, or doc-vs-code mismatch>
- **Affected Users:** <Who experiences this and in what context>
- **Impact:** <Severity: Critical / High / Medium / Low + concrete consequence on user trust, workflow, or goals>
- **Root Cause:** <Identified architectural, UX, or process cause, or "Unverified — needs runtime profiling/user data">
- **Potential Solutions:** <1–3 brief solution directions, not locked to one implementation>
- **Confidence Level:** <High / Medium / Low + why>
```

## 4. Discovery Guardrails

- **Anti-bloat rule:** Do NOT invent arbitrary feature ideas to pad an audit. If the product is solid in an area, say so explicitly under **Strengths**.
- **Check memory first:** Consult `DECISIONS.md` and `EXPERIMENTS.md` (if present) so previously accepted trade-offs or rejected directions are acknowledged rather than naively re-reported.
- **No-Op recognition:** If discovery reveals no high-impact issues appropriate for the current stage, recommend maintaining current focus rather than manufacturing busywork.

## 5. Layer 2 Outputs & Memory Updates

- Deliverable: `# Product Audit` (see [output-formats.md](./output-formats.md)).
- Update `USER_JOURNEYS.md` (friction points discovered) and `CURRENT_STATE.md` (newly verified gaps or status corrections) as evidence warrants.
