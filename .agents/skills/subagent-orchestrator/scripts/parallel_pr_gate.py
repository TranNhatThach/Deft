"""
DEFT Parallel Pre-PR Gate Workflow.
Fans out read-only verification & security/UI checks concurrently before shipping a PR.
Run via Antigravity `run_workflow`.
"""

target_scope = args.get("scope", "full workspace")

phase("Parallel Pre-PR Verification Gates")
gates = [
    {
        "role": "Backend Build & Test Gate",
        "prompt": (
            f"Run fresh typecheck, tests, and build in backend-deft (`npm run lint`, `npm test`, `npm run build`). "
            f"Report exact commands, exit codes, pass/fail counts, and any failing specs. Scope: {target_scope}."
        ),
    },
    {
        "role": "Mobile/Web Lint & UI Hygiene Gate",
        "prompt": (
            f"Check mobile-deft (`npm run lint` and theme/contract specs) and any web frontend for: "
            f"1) Zero hardcoded mock lists in active screens, 2) Lucide icons only (zero decorative emojis), "
            f"3) ErrorBoundary + Empty/Loading/Error states. Report exact file:line findings and command exit codes."
        ),
    },
    {
        "role": "Cloudflare Edge Security Gate",
        "prompt": (
            f"Execute quick PR security review using .agents/skills/cloudflare-edge-security/SKILL.md and "
            f".agents/skills/cloudflare-edge-security/references/deft-security-checklist.md across {target_scope}. "
            f"Check CORS, secrets, Math.random(), auth/ownership checks, Prisma N+1/raw SQL, and private Cache-Control."
        ),
    },
    {
        "role": "7 Junior Traps & Contract Audit",
        "prompt": (
            f"Verify alignment across shared/types.ts, backend-deft/prisma/schema.prisma, and schema.sql, plus "
            f"the 7 Junior Developer Traps in .agents/skills/ship-1000-prs/references/pr-ship-checklist.md. "
            f"Do not edit files; report concrete pass/fail evidence."
        ),
    },
    {
        "role": "App Compliance & Licensing Gate",
        "prompt": (
            f"Audit {target_scope} against .agents/skills/app-compliance-launch-gate/SKILL.md: check Privacy/ToS consent hooks, "
            f"account deletion support (DELETE /users/me), cookie banner if web tracking exists, OSS/icon/font licensing, "
            f"AI content disclosure, and zero fake claims or unlicensed fintech scope."
        ),
    },
]

results = await parallel(
    gates,
    lambda g: agent(
        g["prompt"],
        role=g["role"],
        type_name="self",
        workspace="inherit",
        schema={
            "type": "object",
            "properties": {
                "gate": {"type": "string"},
                "passed": {"type": "boolean"},
                "summary": {"type": "string"},
                "blockers": {"type": "array", "items": {"type": "string"}},
            },
            "required": ["gate", "passed", "summary"],
        },
    ),
)

phase("Aggregate PR Readiness")
all_passed = all(r["passed"] for r in results)
log(f"PR GATE VERDICT: {'READY TO SHIP' if all_passed else 'BLOCKED'}")
for r in results:
    log(f"[{ 'PASS' if r['passed'] else 'FAIL' }] {r['gate']}: {r['summary']}")
    if r.get("blockers"):
        log("  Blockers:", r["blockers"])
