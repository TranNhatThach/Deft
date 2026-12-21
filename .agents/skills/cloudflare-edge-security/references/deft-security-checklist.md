# DEFT Cloudflare & Application Security Checklist

Use this concrete checklist for PR reviews and pre-release security sweeps in `DEFT`.

## A. Known Baseline Items to Track in DEFT
1. **CORS allowlist (`backend-deft/src/main.ts`)**: Currently uses `origin: true` for mobile dev. Production builds must read an explicit allowlist from `CORS_ALLOWED_ORIGINS` and reject unknown browser origins.
2. **Production JWT secret guard**: Startup config validation (`ConfigModule` / Zod or Joi schema) must abort boot if `NODE_ENV=production` and `JWT_ACCESS_SECRET` / `JWT_REFRESH_SECRET` match `.env.example` defaults or are < 32 bytes.
3. **Private API cache headers**: Ensure CDN / Cloudflare rules + NestJS interceptor set `Cache-Control: private, no-store` and `Vary: Authorization, Origin` on authenticated endpoints.
4. **Database RLS session binding**: `schema.sql` defines RLS policies using `current_setting('app.current_user_id', true)`. Any Prisma `$transaction` or pooled query relying on RLS must bind `SET LOCAL app.current_user_id` inside the transaction rather than relying on connection-scoped `SET`.
5. **Financial precision & negative checks**: Reject negative or zero transaction amounts, reject numeric strings exceeding `DECIMAL(14,2)`, and verify atomicity when updating `budgets.spent_amount` and `alert_logs`.

## B. Cloudflare Deployment Checklist (Web / Edge / Workers)
- [ ] **Turnstile**: Site key in frontend env + server-side `https://challenges.cloudflare.com/turnstile/v0/siteverify` verification on auth/signup/reset endpoints.
- [ ] **WAF & Rate Limiting**: Cloudflare Edge rate limiting aligned with NestJS `@nestjs/throttler` (`5 / 15m` on `/auth/*`, `100 / 1m` on standard routes).
- [ ] **Cloudflare Zero Trust (`cloudflare-one`)**: Internal admin/staging/Prisma Studio/health-debug endpoints disabled or gated behind Cloudflare Access.
- [ ] **No client secret leaks**: Run regex scan for `JWT_`, `DATABASE_URL`, `CF_`, `SECRET`, `-----BEGIN` across `mobile-deft` and any `web-deft` build output.
- [ ] **Dependency hygiene**: Run `npm audit --omit=dev` in `backend-deft`, `mobile-deft`, and any web workspace before shipping releases.
