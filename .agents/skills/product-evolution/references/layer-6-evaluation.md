# Layer 6: Evaluation

Every implementation—and any existing product under `MODE F: REVIEW`—must undergo objective, multi-dimensional evaluation. Evaluation answers one question honestly: **Is the product demonstrably better and safer than before?**

## 1. Four Evaluation Pillars

Evaluate every applicable pillar and record explicit status (`PASS`, `FAIL`, `PARTIAL`, `UNVERIFIED`, or `N/A`):

### A. Visual Quality *(UI-bearing projects)*
- Layout consistency and balance across viewports (mobile, tablet, desktop)
- Typography legibility, hierarchy, and numeric alignment
- Spacing rhythm and alignment consistency
- Color contrast and Light/Dark theme parity
- Responsiveness (zero clipping, horizontal overflow, or broken stacking)
- Visual hierarchy (primary data and CTA stand out cleanly)
- Design consistency with existing components and tokens

### B. Functional Quality
- Existing functionality remains intact (zero regressions)
- New or improved functionality matches all acceptance criteria
- End-to-end user workflows complete cleanly from entry to confirmation
- Edge cases handled (empty inputs, invalid data, permission boundaries, offline/error states)
- Regression risks explicitly checked and bounded

### C. Technical Quality
- Build succeeds cleanly (`exit code 0`)
- Automated tests pass (typecheck/lint, unit, integration, E2E as available)
- Zero uncaught runtime or console errors during exercised flows
- Performance verified (no obvious regressions in query count, render loops, or bundle/startup bloat)
- Maintainability (clean diff, adherence to project architecture and conventions)

### D. Product Value
- **Problem solved?** Does the change directly resolve the original `[PROB-NNN]` issue?
- **Goal contribution?** Does it measurably advance the Layer 1 objective and maturity stage?
- **Net improvement?** Is the result genuinely better than the previous version when weighing complexity and maintenance cost?

## 2. Verification Methods & Before/After Comparison

Use real available verification tools rather than static mental simulation:
- **Commands:** Run the repository's actual typecheck, linter, unit/integration/E2E tests, and production build after the **final** edit.
- **UI Inspection:** Capture before-and-after screenshots or inspect live rendered DOM/console logs via browser tools when a UI server or preview is available.
- **Diff Inspection:** Review `git diff --stat` and line-level changes to catch unintended edits, debug leftovers, or secret leakage.
- **Before vs. After Table:** Whenever modifying existing behavior or UI, contrast the prior state against the verified post-change state.

## 3. Strict Verification Honesty Rule

- **Never claim a check passed if it was not executed after the final edit.**
- If an environment constraint prevents a check (e.g., no live DB running, no device simulator attached, no browser server started), mark that specific dimension `UNVERIFIED` and state the exact reason and command/step the user needs to run.
- Distinguish static verification (code review, typecheck, unit tests) from live runtime verification (running app, real DB, visual browser QA).

## 4. Failure Diagnosis & Recovery Loop

When any evaluation pillar fails:
1. **Diagnose:** Capture exact error message, failing test, console stack, or visual defect. Isolate root cause instead of applying random patches.
2. **Correct:** Apply a minimal, targeted fix addressing the diagnosed root cause.
3. **Re-evaluate:** Re-run ALL affected verification checks (including regression tests) from scratch.
4. **Escalation / Rollback Cap:** If the same issue fails after **2–3 focused fix attempts**, or if fixing it requires widening scope/risk beyond approval:
   - Stop iterating blindly.
   - Revert unsafe partial edits (or preserve isolated branch cleanly).
   - Report the exact failure evidence, root-cause hypotheses, and options to the user for intervention.
   - Log failed experiments in `EXPERIMENTS.md` and `LESSONS_LEARNED.md` during Layer 7.

## 5. Layer 6 Outputs

- For `IMPROVE` / `EVOLVE`: Emit `# Improvement Report` (see [output-formats.md](./output-formats.md)).
- For `REVIEW` (existing product): Emit `# Product Audit` enriched with verified evaluation evidence across Pillars A–D.
