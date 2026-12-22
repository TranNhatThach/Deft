# Layer 0: Project Understanding (Mandatory Discovery Gate)

Layer 0 is the required entry stage for every workflow. Its purpose is to replace guesses with verified knowledge of what the software actually is, how it works, what is complete, and what constraints bind future changes.

## 1. Freshness Check Before Re-Discovering

Before scanning from scratch, check `<project-root>/.product-evolution/`:
1. Read `PROJECT.md` and `CURRENT_STATE.md` if present.
2. Compare their `Commit / Ref` and `Last Updated` headers against `git log -n 10 --oneline` or file modification timestamps.
3. **If accurate for the current task scope:** Confirm accuracy explicitly and proceed to the next layer without redundant reads.
4. **If partially stale:** Inspect only the changed modules, docs, schemas, or configs and update the affected memory sections.
5. **If missing or heavily outdated:** Execute progressive discovery below.

## 2. Progressive Discovery Order

Inspect sources from highest signal to deepest detail—stopping as soon as you have grounded evidence for the requested task:

1. **Manifests & Root Docs:** `README.md`, product specs, architecture docs, `package.json`, `pyproject.toml`, `Cargo.toml`, `go.mod`, `Makefile`, `Dockerfile`, CI/CD files, `.env.example`, `.gitignore`.
2. **Data & Contract Layer:** Database schemas, ORM models, migrations, API specs (OpenAPI/GraphQL/Protobuf), shared DTO/type definitions.
3. **Application Entrypoints & Core Modules:** Routes, controllers/handlers, screens/pages, navigation shells, state management, services.
4. **Verification & Runtime Infra:** Test suites, linters, typecheck configs, build scripts, deployment manifests, security configs.
5. **Docs vs. Code Cross-Check:** Explicitly verify whether claims in `README.md` or specs match the actual source code. Flag any drift as a concrete finding rather than trusting docs blindly.

## 3. Five Required Inspection Dimensions

### A. Project Identity
- Project name and type (web app, mobile app, CLI, API service, SDK/library, monorepo, desktop app, etc.)
- Domain and industry
- Main purpose and core problem being solved
- Target users / personas
- Intended platform(s) and distribution channels

### B. Product Analysis
- Existing user-facing features and core modules
- Primary user journeys and end-to-end workflows
- Current UX quality, friction points, and mental model
- Existing UI architecture, design tokens, visual language, and responsive/accessibility patterns

### C. Technical Analysis
- Programming languages, frameworks, and key libraries
- Application architecture (monolith, modular monolith, microservices, client-server, offline-first, etc.)
- Database engine, schema, data models, and state persistence
- API structure (REST, GraphQL, RPC, CLI flags, IPC)
- Third-party integrations and external dependencies
- Testing infrastructure (unit, integration, E2E, coverage, current status)
- Build, CI/CD, and deployment configuration

### D. Current State Classification
Classify **every discovered capability** using exactly one of these six states:

| State Label | Definition |
| :--- | :--- |
| **Implemented and Verified** | Exists in code AND verified by passing automated tests, build, or live inspection in this or an explicitly cited run. |
| **Implemented but Incomplete** | Exists in code with core logic present, but missing edge cases, UI wiring, error/empty states, or production hardening. |
| **Partially Implemented** | Scaffolded, backend-only or UI-only, stubbed, or covers only a subset of the intended workflow. |
| **Planned** | Documented in specs, roadmaps, TODOs, or backlogs, with no implementation yet. |
| **Missing** | Expected for the product's core workflow or stated goals, yet absent from both code and docs. |
| **Unknown / Unverified** | Exists in code or docs, but runtime behavior, live environment, or business validity cannot be verified from repo inspection alone. |

### E. Project Constraints
- Technical limitations (runtime targets, schema locks, browser/OS support, legacy APIs)
- Existing design conventions (design systems, component libraries, brand tokens, copy rules)
- Dependency constraints (pinned versions, licensing, vulnerabilities, offline restrictions)
- Security and privacy requirements (auth model, tenant isolation, data deletion, encryption)
- Performance requirements (bundle budgets, latency targets, memory/bandwidth limits)
- Development constraints (team size, CI gates, repo rules, compliance obligations)

## 4. Epistemic Rigor & Targeted Questioning

Never invent missing facts. Tag every statement clearly:
- `[FACT]` — Directly observed in repository files, git history, or tool output (cite file path or command).
- `[CONFIRMED]` — Explicitly stated or approved by the user.
- `[HYPOTHESIS]` — Reasonable inference from code/docs not yet confirmed.
- `[UNKNOWN]` — Cannot be determined from the repository.

### Questioning Rules
- **Before asking any question**, verify the answer is NOT already present in READMEs, specs, code, configs, or tests.
- Limit questions to **high-leverage unknowns** that materially change strategy or implementation (typically 2–5 concise questions).
- Group questions cleanly so the user can answer in one turn.

## 5. Layer 0 Outputs & Memory Updates

- Deliverable: `# Project Profile` (see [output-formats.md](./output-formats.md)).
- Memory files created/updated progressively (only when grounded evidence exists):
  - `PROJECT.md`
  - `FEATURES.md`
  - `ARCHITECTURE.md`
  - `USER_JOURNEYS.md` (when user workflows are inspected)
  - `CURRENT_STATE.md`
  - `CONSTRAINTS.md`
