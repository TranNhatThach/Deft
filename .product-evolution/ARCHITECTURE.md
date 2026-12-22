<!-- product-evolution-memory -->
- **Last Updated:** 2026-12-22
- **Commit / Ref:** d650a3a (+ uncommitted EVO-001/EVO-002 working tree)
- **Status:** Active
- **Confidence:** High
- **Confirmed By:** Unconfirmed (Agent Discovery)

# Technical Architecture

## Stack & Frameworks
- **Languages:** TypeScript (strict) across `shared/`, `backend-deft`, `web-deft`, `mobile-deft`; PostgreSQL SQL DDL (`schema.sql`) `[FACT]`
- **Frameworks & Core Libraries:**
  - Backend: NestJS `^10.4.0`, Prisma 5, PostgreSQL 16, `bcrypt`, JWT, `@nestjs/throttler` `[FACT: backend-deft/package.json]`
  - Web: Vite `^6.1.0`, React `^19.0.0`, React Router `^7.1.5`, Tailwind CSS v4, Recharts `^2.15.1`, Lucide React, Vitest + Testing Library `[FACT: web-deft/package.json]`
  - Mobile: Expo `~53.0.0`, React Native `0.76.7`, React Navigation 7, `expo-secure-store`, AsyncStorage, Lucide React Native `[FACT: mobile-deft/package.json]`
- **Package / Build Tooling:** Independent `package.json` per sub-app; Metro (`mobile-deft`) & Vite (`web-deft`) resolve `../shared` `[FACT]`

## Application Structure
- **Architectural Style:** Contract-First Modular Monolith API + Dual Client Monorepo (Web SPA + Mobile Native/Web) `[FACT]`
- **Top-Level Modules:**
  - `shared/` — Canonical domain types, DTOs, API paths, Smart Quick-Add parser, ThemeSkin V2 palettes `[FACT]`
  - `backend-deft/src/` — `auth`, `users`, `categories`, `budget-periods`, `budgets`, `transactions`, `recurring-transactions`, `savings-goals`, `notifications`, `health`, `prisma`, `config`, `common` `[FACT]`
  - `web-deft/src/` — `pages/`, `components/`, `contexts/`, `api/`, `themes/`, `audio/`, `utils/`, `__tests__/` `[FACT]`
  - `mobile-deft/src/` — `screens/`, `components/`, `context/`, `api/`, `constants/`, `hooks/`, `utils/` `[FACT]`
- **Shared Contracts / Single Source of Truth:** `shared/types.ts`, `shared/themes.ts`, `shared/smartInput.ts`, `backend-deft/prisma/schema.prisma`, `schema.sql` `[FACT]`

## Data Models & Persistence
- **Database / Storage Engine:** PostgreSQL 16 via Prisma ORM `[FACT: backend-deft/prisma/schema.prisma]`
- **Core Entities & Relationships:** `users`, `refresh_tokens`, `password_reset_tokens`, `categories`, `budget_periods`, `budgets`, `transactions` (with optional `receipt_image`), `recurring_transactions`, `savings_goals`, `notifications`, `alert_logs` `[FACT: schema.prisma, schema.sql]`
- **Migration & Seeding Strategy:** `schema.sql` synced identically (`SHA-256`) with `backend-deft/prisma/schema.sql` for triggers, CHECK constraints, partial unique indexes, burn-rate views, and `FORCE ROW LEVEL SECURITY` on 7 user-scoped tables; idempotent `prisma/seed.ts` `[FACT]`

## API & Integration Surface
- **API Style & Auth Model:** RESTful JSON API with global `ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true })`, UUIDv4 path validation, JWT Bearer access tokens (`15m`) + SHA-256 rotated refresh tokens, `5 req / 15m` auth rate limit, `Cache-Control: private, no-store` middleware `[FACT: SECURITY_AUDIT.md, backend-deft/src/]`
- **External / Third-Party Integrations:** Optional Cloudflare Turnstile (`siteverify`) and Resend HTTP API (`https://api.resend.com/emails`) for password resets `[FACT: backend-deft/src/auth/mail.service.ts, turnstile.service.ts]`

## Testing & Deployment Infrastructure
- **Test Suites & Commands (Verified 2026-12-22):**
  - `backend-deft`: `npm run lint` (`0`), `npm test -- --no-cache` (`13/13 suites, 87/87 tests`), `npm run build` (`0`) `[FACT]`
  - `web-deft`: `npm run lint` (`0`), `npm test` (`11/11 files, 44/44 tests`), `npm run build` (`0`) `[FACT]`
  - `mobile-deft`: `npm run lint` (`0`), `npm test` (`9/9 suites, 27/27 tests`) `[FACT]`
- **CI/CD & Hosting Config:** `backend-deft/Dockerfile` (non-root `USER node`), `backend-deft/docker-compose.yml`, `render.yaml`, `web-deft/public/_headers` (targeting `deft-backend-production.up.railway.app`), `web-deft/netlify.toml`, `mobile-deft/eas.json` `[FACT]`
