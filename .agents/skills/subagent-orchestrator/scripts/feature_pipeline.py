"""
DEFT Hybrid Feature Workflow (Sequential Core + Parallel Leaf Execution).
Run via Antigravity `run_workflow` tool with Args:
  {"feature": "<feature name>", "spec_path": "Deft_MVP_Spec.md"}
"""

feature = args.get("feature", "New DEFT feature")
spec_path = args.get("spec_path", "Deft_MVP_Spec.md")

phase("1. Sequential Contract & Architecture Check")
contract_plan = await agent(
    f"""Act as Lead Architect for feature: {feature}.
Read AGENTS.md, shared/types.ts, backend-deft/prisma/schema.prisma, and {spec_path}.
DO NOT edit source files yet. Produce:
1) Required contract updates (if any) in shared/types.ts and Prisma schema
2) Sequential vs parallel work slices with disjoint file ownership
3) 6 Formal Block Properties per slice (State, Transitions, Pre, Post, Invariants, Liveness).""",
    role="Contract Architect",
    type_name="research",
    workspace="inherit",
    schema={
        "type": "object",
        "properties": {
            "contract_ok": {"type": "boolean"},
            "backend_task": {"type": "string"},
            "frontend_task": {"type": "string"},
            "test_task": {"type": "string"},
            "risks": {"type": "array", "items": {"type": "string"}},
        },
        "required": ["contract_ok", "backend_task", "frontend_task", "test_task"],
    },
)
log("Contract check complete:", contract_plan)

if not contract_plan["contract_ok"]:
    log("STOP: Contract conflicts detected. Resolve before parallel build:", contract_plan.get("risks", []))
else:
    phase("2. Parallel Disjoint Implementation Slices (Branched Workspaces)")
    slices = [
        {"role": "Backend Slice Builder", "task": contract_plan["backend_task"], "scope": "backend-deft/src/** only"},
        {"role": "Frontend Slice Builder", "task": contract_plan["frontend_task"], "scope": "mobile-deft/src/** or web-deft/** only"},
        {"role": "Adversarial Test Author", "task": contract_plan["test_task"], "scope": "*.spec.ts / tests/** only (1 Happy : 3 Negative)"},
    ]
    build_results = await parallel(
        slices,
        lambda s: agent(
            f"""Implement DEFT slice for '{feature}'.
Task: {s['task']}
Owned Scope: {s['scope']} (do NOT modify shared/types.ts or files outside your owned scope).
Follow .agents/skills/ship-1000-prs/SKILL.md and .agents/skills/cloudflare-edge-security/SKILL.md.
Run relevant lint/test commands and report changed files + exact command outputs.""",
            role=s["role"],
            type_name="self",
            workspace="branch",
            schema={"type": "string"},
        ),
    )
    for res in build_results:
        log("Slice result:", res)

    phase("3. Sequential Two-Stage Independent Review (Spec THEN Quality/Security)")
    spec_verdict = await agent(
        f"""Stage 1 Spec Compliance Review for '{feature}'.
Inspect shared/types.ts, {spec_path}, and branch outputs: {build_results}.
Verify exact DTO shapes, HTTP status codes, and business rules. Do NOT edit files.""",
        role="Spec Compliance Reviewer",
        type_name="research",
        workspace="inherit",
        schema={"type": "string"},
    )
    log("Stage 1 Spec Review:", spec_verdict)

    judge_verdict = await agent(
        f"""Stage 2 Independent Quality & Cloudflare Security Judge for '{feature}'.
Read .agents/skills/ship-1000-prs/references/pr-ship-checklist.md and .agents/skills/cloudflare-edge-security/SKILL.md.
Audit the integrated changes for the 7 Junior Traps, tenant IDOR, input validation, and verification proof.
Stage 1 notes: {spec_verdict}.""",
        role="Independent PR Judge",
        type_name="research",
        workspace="inherit",
        schema={"type": "string"},
    )
    log("Stage 2 Judge Verdict:", judge_verdict)
