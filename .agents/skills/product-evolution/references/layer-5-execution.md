# Layer 5: Improvement Execution

Layer 5 turns an approved improvement from Layer 4 into clean, targeted, maintainable code changes while preserving architectural integrity and avoiding regressions.

## 1. Pre-Execution Gate

Before modifying any source file:
1. Verify autonomy level (`L1` stops before code edits; `L2` default prepares an isolated branch/change set; `L3` applies only to approved low-risk items). See [autonomy-and-safety.md](./autonomy-and-safety.md).
2. Confirm the improvement scope, success criteria, and rollback path from `# Improvement Proposal`.
3. Check whether the host repository defines specialized coding, UI, security, compliance, or PR rules (e.g., `AGENTS.md`, `CONTRIBUTING.md`, or companion skills). **Compose with and obey them**—do not duplicate or contradict host engineering standards.
4. Capture baseline state before editing (current tests, build status, and before-screenshots when making UI changes).

## 2. Supported Improvement Types

- UI redesign (targeted)
- UX optimization and workflow simplification
- Feature implementation
- Component improvements
- Design system refinement
- Code refactoring (behavior-preserving)
- Performance optimization
- Accessibility improvements

## 3. Ten Mandatory Execution Rules

1. **Inspect before editing:** Read all target files, callers, contracts, tests, and schemas before writing code.
2. **Understand existing dependencies:** Check upstream/downstream impacts across packages, shared types, API clients, and database constraints.
3. **Preserve established architecture:** Follow the repository's existing layering and patterns unless an architectural shift is explicitly justified and approved.
4. **Avoid unnecessary rewrites:** Favor surgical, minimal diffs over sweeping rewrites or unrelated cleanup.
5. **Follow existing coding conventions:** Match naming, formatting, typing strictness, error handling, and module layout already used in the project.
6. **Reuse existing components and helpers:** Search before introducing new utilities, UI primitives, or abstractions.
7. **Maintain responsive behavior:** Preserve and verify mobile, tablet, and desktop layouts wherever UI is touched.
8. **Avoid breaking existing functionality:** Keep backward compatibility for public contracts, routes, and user data unless a breaking change was explicitly approved.
9. **Use isolated Git branches when possible:** Under `L2`/`L3`, isolate work on a dedicated branch (e.g., `evolve/<short-slug>`) when Git branch creation is permitted by user/workspace policy; never push or merge directly into main/production branches without approval.
10. **Provide a complete modification summary:** Record every changed file, rationale, and behavioral delta for Layer 6 evaluation and the final `# Improvement Report`.

## 4. Seven UI Improvement Rules

Apply whenever executing UI or UX changes:

1. **Respect visual identity:** Preserve established brand tokens, typography, color semantics, and Light/Dark theme systems.
2. **Improve information hierarchy:** Make primary metrics, statuses, and actions immediately scannable; demote secondary metadata.
3. **Improve spacing and consistency:** Align rhythm, padding, borders, and alignment with the project's existing spacing scale.
4. **Optimize mobile-first layouts when relevant:** Ensure touch targets, viewport ergonomics, and safe areas work cleanly on narrow screens.
5. **Avoid unnecessary decorative elements:** Eliminate visual noise, gimmicky animations, or gratuitous containers that do not clarify user tasks.
6. **Prioritize clarity and usability:** Ensure Loading, Empty, Error, and Success states are explicit, actionable, and honest (zero fake hardcoded mock lists in production views).
7. **Maintain accessibility:** Preserve keyboard focus, contrast ratios, semantic HTML/ARIA roles, and accessible labels.

**Targeted Scope Guardrail:** Never redesign an entire application or screen when a targeted, high-leverage adjustment solves the verified problem.

## 5. Handoff to Layer 6

Layer 5 is **never complete on its own**. Immediately proceed to [layer-6-evaluation.md](./layer-6-evaluation.md) to verify Visual, Functional, Technical, and Product Value outcomes.
