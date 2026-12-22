<!-- product-evolution-memory -->
- **Last Updated:** 2026-12-22
- **Commit / Ref:** d650a3a (+ uncommitted EVO-001/EVO-002 working tree)
- **Status:** Active
- **Confidence:** High
- **Confirmed By:** Unconfirmed (Agent Discovery & Layer 6 Evaluation)

# Lessons Learned

## Lessons & User Feedback

### [LES-001] Optional Theme Decoration Overlays Must Use `useOptionalTheme()`
- **Date:** `2026-12-22`
- **Source:** `Evaluation`
- **Related IDs:** `EVO-002`, `EXP-002`, `DEC-003`
- **Observation:** Although `OverviewPage.tsx` used `useOptionalTheme()`, its child `FrameDecorationOverlay` in `ThemeDecorations.tsx` called strict `useTheme()`, causing an uncaught exception whenever `OverviewPage` mounted an active period without `ThemeProvider` `[FACT]`.
- **Root Cause:** Defensive optional-context usage was applied on the parent page but missed on decorative child overlays.
- **Rule for Future Cycles:** Every purely decorative or optional ThemeSkin V2 component must call `useOptionalTheme()` and return `null` cleanly when no provider is present.

### [LES-002] Reset Queued Vitest `mockResolvedValueOnce` Mocks in `beforeEach`
- **Date:** `2026-12-22`
- **Source:** `Evaluation`
- **Related IDs:** `EVO-002`, `EXP-002`
- **Observation:** When an earlier test failed mid-assertion before consuming its second `mockResolvedValueOnce(...)`, `vi.clearAllMocks()` left the queued return value behind and poisoned a subsequent test `[FACT]`.
- **Root Cause:** `vi.clearAllMocks()` clears call history but does not drain pending `.mockResolvedValueOnce()` queues.
- **Rule for Future Cycles:** Call `.mockReset()` on mocked API functions in `beforeEach` whenever tests queue multiple `mockResolvedValueOnce` responses.

### [LES-003] Audit Code Against Launch Checklists After Feature Bursts
- **Date:** `2026-12-22`
- **Source:** `Discovery`
- **Related IDs:** `PROB-001`, `EVO-001`, `EXP-001`
- **Observation:** Rapid commits (`7bceb31`, `d650a3a`) shipped `expo-secure-store`, Resend password reset, recurring transactions, and production CSP origins while `README.md`, `PRE_LAUNCH_CHECKLIST.md`, and `SECURITY_AUDIT.md` stayed outdated—and `README.md` still contained a prohibited bank-grade marketing phrase `[FACT]`.
- **Root Cause:** Checklist and README updates were omitted from subsequent feature commits.
- **Rule for Future Cycles:** Always cross-check `README.md`, `.env.example`, and launch checklists against actual source code during Layer 0 discovery before trusting status claims.

### [LES-004] Restore `devDependencies` After `npm audit fix --omit=dev`
- **Date:** `2026-12-22`
- **Source:** `Evaluation`
- **Related IDs:** `EVO-007`, `EXP-003`
- **Observation:** Running `npm audit fix --omit=dev` in `backend-deft` patched production lockfile entries cleanly (`proxy-addr@2.0.8`), but npm pruned local `devDependencies` (`tsc`, `jest`, `nest`) from `node_modules` `[FACT]`.
- **Root Cause:** Passing `--omit=dev` to mutating npm commands omits dev packages from the local `node_modules` tree.
- **Rule for Future Cycles:** Follow any `npm audit fix --omit=dev` with `npm install` + `npx prisma generate` (if Prisma is present) before running `lint`/`test`/`build`, and never skip post-patch verification.

## Rejected Patterns / Anti-Patterns to Avoid
- Adding background cron auto-posting for recurring bills during MVP scope (`EVO-006` / `DEC-001`).
- Relying on stale audit/checklist documents as truth without verifying source code and running fresh tests.
