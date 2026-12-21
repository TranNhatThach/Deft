---
name: cloudflare-edge-security
description: >-
  Enforce Cloudflare-grade edge, API, auth, secrets, Turnstile, Zero Trust,
  and multi-tenant security guardrails for DEFT (NestJS, PostgreSQL RLS,
  Cloudflare Workers/Pages, Web, and Expo Mobile). Use when writing or
  reviewing auth, endpoints, edge/Workers routes, Turnstile verification,
  CORS/CSP headers, database access, or deployment config. Pairs with
  `security-audit` (cloudflare/security-audit-skill) for full audits.
---

# Cloudflare Edge & Application Security Guardrails

Adapted from `cloudflare/skills` (`workers-best-practices`, `turnstile-spin`,
`cloudflare-one`, `web-perf`, `frameworks-on-cloudflare`) and
`cloudflare/security-audit-skill` for the DEFT codebase.

## 1. Non-Negotiable Security Rules

### 1.1 Cryptography, Tokens & Secrets
- **CSPRNG only:** Use `crypto.randomUUID()` or `crypto.getRandomValues()` (or Node `crypto.randomBytes()`). **NEVER** use `Math.random()` for tokens, IDs, nonces, or state values.
- **Secrets isolation:** Keep secrets strictly in server runtime env (`ConfigService` / `wrangler secret put`). Never commit `.env` or secret keys, and never place secrets under `EXPO_PUBLIC_*`, `NEXT_PUBLIC_*`, or `VITE_*`.
- **Refresh token storage:** Store only SHA-256 hashes in `refresh_tokens.token_hash`; rotate on `/auth/refresh` and revoke old tokens (`revoked_at`) on refresh/logout.
- **Fail-fast config in production:** Reject sample/placeholder `JWT_ACCESS_SECRET` or `JWT_REFRESH_SECRET` at startup when `NODE_ENV === 'production'`.

### 1.2 Cloudflare Edge, Workers & Bot Protection
- **Turnstile two-step invariant:** Any public auth or abuse-prone form (`/auth/register`, `/auth/login`, `/auth/refresh` on Web) protected by Cloudflare Turnstile **MUST** validate the submitted token server-side against Cloudflare `siteverify` (`remoteip` + `secret` + single-use check). A frontend widget without server verification is a critical bypass.
- **Workers runtime hygiene (if using Workers / Pages Functions):**
  - Never call `passThroughOnException()` — catch explicitly and return structured JSON errors without stack traces.
  - Never buffer unbounded payloads with `await response.text()` or `await request.text()`; enforce size caps (1 MB max on JSON APIs) and stream large payloads to stay well inside the 128 MB Worker memory ceiling.
- **Cloudflare One / Zero Trust:** Admin, metrics, internal diagnostics, or staging environments should sit behind Cloudflare Access / Service Tokens rather than relying solely on obscurity or client IP headers.
- **Trusted proxy headers:** Only trust `CF-Connecting-IP`, `X-Forwarded-For`, or `Forwarded` when verified to originate behind Cloudflare / trusted ingress; never let arbitrary clients spoof rate-limit keys.

### 1.3 Web & API Transport Hardening
- **Strict CORS allowlist:** Replace permissive dev settings (`origin: true` in `backend-deft/src/main.ts`) with explicit origin allowlists via env (`CORS_ALLOWED_ORIGINS`) in staging/production.
- **Browser session & token safety:** On Web, prefer `httpOnly; Secure; SameSite=Lax` cookies or in-memory short-lived access tokens over persisting long-lived tokens in `localStorage`. Pair any cookie-authenticated state-changing route with Origin/CSRF validation.
- **Security headers:** Enforce `Strict-Transport-Security`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `X-Frame-Options: DENY` (or `frame-ancestors 'none'`), and strict `Content-Security-Policy` without unsafe inline scripts.
- **Cache-Control safety:** Private API responses (`/users/me`, `/transactions`, `/budgets`, `/notifications`) MUST emit `Cache-Control: no-store, private` so Cloudflare CDN edge caching can never cache authenticated user data across tenants.

### 1.4 Input Validation & Multi-Tenant Isolation
- **Global DTO validation:** Keep `ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true })` and explicit DTO numeric bounds (`@Min`, `@Max`, `@IsUUID('4')`, `@IsISO8601()`).
- **Server-derived identity:** Derive `user_id` exclusively from verified JWT `sub` (`@CurrentUser()`). Ignore or reject `user_id` fields supplied in request bodies or query strings.
- **PostgreSQL RLS + service ownership:** Scope every Prisma query by `user_id`, AND when executing raw/transactional SQL align with `SET LOCAL app.current_user_id` per `schema.sql` RLS policies (`categories`, `budget_periods`, `budgets`, `transactions`, `notifications`).
- **Sanitized error surface:** Map Prisma/DB exceptions (`P2002`, `P2003`, `P2025`) in `HttpExceptionFilter` to clean REST status codes (`400`, `401`, `403`, `404`, `409`) without exposing SQL, schema names, or stack traces.

## 2. Quick PR Security Gate (Run Before Every Merge)

Before marking any PR ready, inspect [references/deft-security-checklist.md](./references/deft-security-checklist.md) and confirm:
1. Every new/modified endpoint enforces `@Public()` only intentionally, enforces `user_id` ownership, and sets explicit `@Throttle(...)` limits on sensitive paths.
2. Every query/mutation validates bounds, rejects negative/NaN/overflow currency numbers, and avoids N+1 loops or raw SQL string interpolation.
3. No secret strings, `.env` edits, `Math.random()`, `origin: true` in prod config, or unkeyed CDN cacheability slipped into the diff.
4. For deep multi-file or release-level security reviews, run the full 6-phase workflow in the sibling `security-audit` skill (`cloudflare/security-audit-skill`) and validate outputs with `node .agents/skills/security-audit/validate-findings.cjs`.
