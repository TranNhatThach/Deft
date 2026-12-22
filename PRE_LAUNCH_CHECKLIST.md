# DEFT — Pre-Launch Audit & Verification Checklist

**Ngày rà soát:** 2026-12-22 (đối chiếu trên commit `d650a3a` + chu kỳ `product-evolution` `EVO-001`/`EVO-002`/`EVO-007`/`EVO-008` — Live Beta)  
**Phạm vi:** `shared/`, `backend-deft/` (NestJS 10 + Prisma 5 + PostgreSQL 16), `web-deft/` (Vite 6 + React 19 + Tailwind CSS v4), `mobile-deft/` (Expo SDK 53 React Native), `schema.sql`, `docs/deft-trailer.html`.

> **Ghi chú:** File này phân tách rõ:
> - `[x]` **Đã hoàn tất & có bằng chứng kiểm chứng tự động / static audit** trong repo.
> - `[ ]` **Cần kiểm chứng / thực thi trên môi trường live hoặc pháp lý** trước khi mở cho người dùng thật.

---

## 1. Bảng Verification Snapshot (Bằng chứng đã chạy)

| Hạng mục | Kết quả | Lệnh / Bằng chứng |
| :--- | :--- | :--- |
| Đồng bộ `schema.sql` ↔ `backend-deft/prisma/schema.sql` | **PASS** | SHA-256 trùng khớp (`A06E06DB...82A204`) |
| Prisma schema & Client | **PASS** | Đã kiểm định (`2026-12-20`, schema giữ nguyên sau `d650a3a`) |
| Shared contract strict typing | **PASS** | Biên dịch qua `tsc --noEmit` cả 3 app (`0`) |
| Backend (`backend-deft`) | **PASS** | `npm run lint` (`0`), `npm test -- --no-cache` (`13/13 suites, 89/89 tests`), `npm run build` (`0`) |
| Web Plane UI (`web-deft`) | **PASS** | `npm run lint` (`0`), `npm test` (`11/11 files, 45/45 tests`), `npm run build` (`0`), `npm audit --omit=dev` (**0 vulns**) |
| Mobile (`mobile-deft`) | **PASS** | `npm run lint` (`0`), `npm test` (`9/9 suites, 27/27 tests`) |
| Static Hygiene Scan (`src/**` cả 3 app) | **PASS** | `Math.random`: **0**, `innerHTML`/`dangerouslySetInnerHTML`: **0**, `window.alert`: **0**, `origin: true`: **0**, fake claims: **0**, emojis: **0** |
| Git secret safety | **PASS** | `backend-deft/.env`, `web-deft/.env`, `mobile-deft/.env` đều bị `.gitignore` chặn |
| 3D Showcase Trailer | **PASS** | `docs/deft-trailer.html` (`0` emojis, JS syntax OK) |

---

## 2. Rà soát Chức năng Nghiệp vụ (Functional Checklist)

### 2.1 Xác thực & Tài khoản (`AuthModule` + `UsersModule`)
- [x] Đăng ký (`POST /auth/register`) bắt buộc email hợp lệ, tên `2–100` ký tự, mật khẩu mạnh (`8–128` ký tự, chữ hoa, chữ số, ký tự đặc biệt), và `accepted_terms: true`.
- [x] Đăng nhập (`POST /auth/login`), làm mới phiên (`POST /auth/refresh`) atomic rotation (conditional `updateMany` chống double-mint race), đăng xuất (`POST /auth/logout` `@Public()`).
- [x] Đổi mật khẩu (`POST /auth/change-password`) thu hồi toàn bộ refresh token cũ; cả Web & Mobile skip 401 refresh retry trên `/auth/change-password` và tự logout sạch.
- [x] Cập nhật hồ sơ (`PATCH /users/me`): tên hiển thị, tiền tệ (`SUPPORTED_CURRENCIES`: `VND`, `USD`, `EUR`, `JPY`, `GBP`, `SGD`), bật/tắt thông báo (`notifications_enabled`).
- [x] Xuất toàn bộ dữ liệu cá nhân (`GET /users/me/export` không kèm `password_hash` / `refresh_tokens`).
- [x] Xóa tài khoản vĩnh viễn (`DELETE /users/me`) xóa FK-safe toàn bộ bảng con trong `$transaction`.
- [ ] **Smoke test live E2E:** Đăng ký → Đăng nhập → Refresh → Đổi mật khẩu → Đăng nhập lại → Xuất JSON → Xóa tài khoản trên PostgreSQL thật.
- [x] Quên/Đặt lại mật khẩu (`POST /auth/forgot-password`, `POST /auth/reset-password` + `PasswordResetToken` + Resend HTTP API trong `mail.service.ts`) đã hoàn thiện cả Backend, Web (`AuthPage.tsx`) và Mobile (`LoginScreen.tsx`).
- [ ] **Kiểm chứng live Resend:** Cấu hình `RESEND_API_KEY` & `MAIL_FROM` trên môi trường production và test gửi email thực tế.

### 2.2 Danh mục Thu/Chi (`CategoriesModule`)
- [x] CRUD đầy đủ (`GET/POST/PATCH/DELETE /categories`), chặn trùng `(user_id, name, type)`.
- [x] Chặn xóa danh mục khi còn `transactions` hoặc `budgets` liên kết (`HTTP 409 Conflict`).
- [x] Bộ icon Lucide đồng nhất giữa backend seed, `web-deft` (`Icon.tsx`) và `mobile-deft` (`iconRegistry.ts`), đã có test kiểm chứng không rơi về fallback với mọi key mặc định.
- [ ] **Kiểm chứng live:** Tạo danh mục mới, đổi icon/tên, thử xóa danh mục đã có giao dịch (phải trả `409` và UI hiển thị thông báo rõ ràng).

### 2.3 Kỳ ngân sách & Hạn mức (`BudgetPeriodsModule` + `BudgetsModule`)
- [x] Tối đa 1 kỳ `open` cho mỗi user; tạo kỳ mới tự đóng kỳ `open` cũ trong `$transaction`.
- [x] Chặn `start_date >= end_date` (`400 Bad Request`) và validate ngày lịch thực (chặn `2026-02-31`).
- [x] Chặn sửa hạn mức danh mục hoặc sửa/xóa giao dịch thuộc kỳ đã `closed`.
- [x] Kiểm tra `category.type === 'expense'` khi phân bổ ngân sách.
- [x] Tổng kết kỳ (`GET /budget-periods/:id/summary`) trả đủ `total_limit`, `total_spent`, `total_income`, `cash_remaining`, `share_of_total_percent`, `burn_rate_per_day` (2 số thập phân cho tiền tệ nhỏ), `forecast_days_left`.
- [x] Phân tích tuần (`GET /budget-periods/:id/weekly-analytics`) chia 4 tuần (`Tuần 1..4`) và xem lại kỳ lịch sử.
- [ ] **Kiểm chứng live:** Tạo kỳ mới khi đang có kỳ mở → xác nhận kỳ cũ chuyển `closed`; thử sửa giao dịch/hạn mức kỳ cũ → phải bị chặn `400`.

### 2.4 Giao dịch Thu/Chi (`TransactionsModule` + `IncomesController`)
- [x] CRUD giao dịch (`/transactions`, `/incomes`), lọc theo `category_id`, `budget_period_id`, `type`, `search`, `from`, `to`, phân trang `limit <= 100`.
- [x] Hỗ trợ xóa ghi chú (`note: null`), giới hạn số tiền `[0.01, 999999999999.99]` (`DECIMAL(14,2)`).
- [x] So khớp ngày biên cuối kỳ theo UTC (`23:59:59.999Z`), định dạng ngày phía client theo lịch local (chống lệch UTC+7).
- [x] Reassign `budget_period_id` và tính lại `spent_amount` atomic khi sửa ngày hoặc đổi loại giao dịch.
- [x] Xuất CSV trên Web có escape chống CSV formula injection (`=`, `+`, `-`, `@`).
- [ ] **Backlog thấp:** Nâng cấp xuất CSV Web từ trang hiện tại (`<= 20` dòng) sang xuất toàn bộ các dòng đã lọc từ server.

### 2.5 Mục tiêu tiết kiệm (`SavingsGoalsModule`)
- [x] Model `savings_goals` đồng bộ trong `schema.prisma`, `schema.sql` (kèm `trg_savings_goals_updated_at` & RLS policy) và `shared/types.ts`.
- [x] CRUD + nạp tiền atomic (`POST /savings-goals/:id/top-up`).
- [x] Đã có màn hình `GoalsPage` (Web) và `GoalsScreen` (Mobile).
- [ ] **Kiểm chứng live:** Tạo mục tiêu → Nạp tiền nhiều lần → Kiểm tra `progress_percent` & `remaining_amount` → Xóa mục tiêu.

### 2.6 Trung tâm thông báo & Cảnh báo ngưỡng (`NotificationsModule` + `BudgetAlertsService`)
- [x] Ngưỡng `50% / 70% / 80% / 100%` chạy đồng bộ ở 2 cấp (danh mục & tổng kỳ), batch query chống N+1.
- [x] 2 partial unique index trên `alert_logs` (`category_id IS NOT NULL` và `category_id IS NULL`) chống trùng tuyệt đối cả dưới tải đồng thời.
- [x] Tôn trọng cờ `notifications_enabled` của người dùng (vẫn cập nhật `spent_amount` chính xác khi tắt thông báo).
- [x] Phân biệt rõ `threshold_alert` và `period_reminder`, trả kèm `unreadCount`, hỗ trợ `markRead` và `markAllRead`.
- [x] UI viền màu tĩnh sắc nét (đã bỏ `pulse` nhấp nháy gây mỏi mắt), kèm Forecast Tiles & nút hành động một chạm.
- [ ] **Kiểm chứng live:** Giao dịch chạm ngưỡng 50% → 70% → 80% → 100%, kiểm tra chỉ bắn 1 thông báo/ngưỡng và badge `unreadCount` giảm ngay khi đọc.

---

## 3. Rà soát Bảo mật & Hạ tầng Cloudflare

- [x] Fail-fast startup env check (`env.validation.ts`): chặn secret rỗng, `< 32` ký tự, trùng nhau hoặc placeholder ở `NODE_ENV=production`.
- [x] Strict CORS allowlist (`CORS_ALLOWED_ORIGINS`), body limit `1mb`, `ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true })`.
- [x] Security headers (`nosniff`, `DENY`, `Referrer-Policy`, `Permissions-Policy`, `CSP`, `HSTS` prod) và `Cache-Control: private, no-store` + `Vary: Authorization, Origin` áp dụng từ middleware cho mọi route trừ `/health`.
- [x] `ParseUUIDPipe({ version: '4' })` trên toàn bộ `:id`; `HttpExceptionFilter` chuẩn hóa mã lỗi (`400/401/403/404/409/429`) không lộ stack/SQL.
- [x] `Dockerfile` chạy user non-root `USER node` + `HEALTHCHECK /health`; `docker-compose.yml` bind Postgres về `127.0.0.1:5432` và bỏ fallback mật khẩu yếu; đã bỏ dòng `version` lỗi thời.
- [x] Cấu hình Cloudflare Pages sẵn sàng (`web-deft/public/_headers`, `_redirects`), Netlify (`web-deft/netlify.toml`), Expo EAS (`mobile-deft/eas.json`).
- [x] **Giao dịch định kỳ (`RecurringTransactionsModule`):** CRUD + ghi nhận 1 chạm (`POST /recurring-transactions/:id/apply`), có UI đầy đủ trên Web (`RecurringBillsPanel`, `DueRecurringBanner` tại Overview) và Mobile (`DashboardScreen`, `BudgetScreen`).
- [x] **Lưu token phần cứng trên Mobile:** `mobile-deft/src/utils/secureStorage.ts` đã dùng `expo-secure-store` (Keychain/Keystore) trên thiết bị native kèm tự động di chuyển token cũ từ `AsyncStorage`.
- [x] **CSP Production trên Web:** `web-deft/public/_headers` đã cập nhật `connect-src` sang `https://deft-backend-production.up.railway.app` và `https://*.deft.app` (không còn `http://localhost:3000`).
- [ ] **Trước public launch (Cloudflare / Production Edge):**
  - Xác nhận `VITE_API_URL` khớp domain HTTPS production và kiểm tra thực tế Cloudflare Pages / Netlify headers.
  - Bật `TURNSTILE_SECRET_KEY` (prod Web) + `VITE_TURNSTILE_SITE_KEY` và phối hợp giải pháp attestation cho Mobile nếu ép buộc Turnstile.
  - Bật `TRUST_PROXY=true` khi backend chạy sau Cloudflare / Render / Railway reverse proxy.
  - Đấu `PrismaService.withUserRls` với DB role non-superuser để kích hoạt defense-in-depth `FORCE ROW LEVEL SECURITY` ở tầng Postgres (đã bật cho 7 bảng người dùng trong `schema.sql`).
  - Cân nhắc chuyển Web `refresh_token` sang `httpOnly; Secure; SameSite=Lax` cookie.
- [ ] **Quét lỗ hổng dependency (`npm audit --omit=dev`):**
  - `web-deft`: **0 vulnerabilities** (sạch).
  - `backend-deft`: đã vá non-breaking giảm từ `18 -> 13` cảnh báo (đã vá **Critical `proxy-addr@2.0.8` IP spoofing**, **High `brace-expansion@1.1.22`**, `qs`, `semver`); còn lại chủ yếu `tar` install-time qua `bcrypt@5.x` và chuỗi NestJS 10 -> 12 → lên lịch PR nâng cấp riêng (không chạy `--force` mù).
  - `mobile-deft`: 56 cảnh báo (chuỗi Expo SDK 53 / Metro / `ws`) → lên lịch PR nâng Expo SDK riêng.

---

## 4. Rà soát UI/UX, Đa thiết bị & Khả năng truy cập (A11y)

- [x] Plane Navigation 2.0 shell (`web-deft`): sidebar thu gọn, topbar `48px`, `Cmd/Ctrl+K`, Peek Drawer `440px`, biểu đồ 4 tuần lazy-loaded.
- [x] `mobile-deft`: `metro.config.js` resolve `../shared`, `tsconfig.json` exclude `dist/`, `ErrorBoundary`, `ThemeContext` Sáng/Tối, `useSafeAreaInsets`, `KeyboardAvoidingView`, `RefreshControl`, `tabular-nums`, A11y labels.
- [x] 0 emoji trang trí, 0 mock arrays trong UI, 0 `window.alert()`, 0 `innerHTML`.
- [x] `mobile-deft/dist` xuất web sạch (`secret_hits=0`).
- [ ] **Thiết bị thật & tài nguyên store:**
  - Thay 4 ảnh placeholder PNG (`256×256` / `64×64`) trong `mobile-deft/assets/` bằng artwork `1024×1024` chính thức trước khi build store / APK phát hành.
  - Test thực tế trên Expo Go (iOS & Android) hoặc bản `.apk` (`eas build --platform android --profile preview`) để kiểm tra bàn phím, safe area, `Share.share` và Dark Mode.
  - Kiểm tra responsive `web-deft` trên màn hình `360px`, `768px`, `1280px`, `1440px` sau khi kết nối backend live.

---

## 5. Rà soát Pháp lý & Tuân thủ trước khi Ra mắt (`app-compliance-launch-gate`)

- [x] **Consent trước khi thu thập dữ liệu:** Checkbox đồng ý Điều khoản & Chính sách bảo mật bắt buộc ở cả Web & Mobile (`accepted_terms: true`), lưu `consent_accepted_at` và `privacy_policy_version`.
- [x] **Quyền dữ liệu người dùng:** Nút **Xuất dữ liệu JSON** và **Xóa tài khoản** hoạt động thực tế trong Cài đặt.
- [x] **Không claim sai & đúng phạm vi Fintech:** Gỡ bỏ `"Bảo mật cấp ngân hàng"` / `"Hỗ trợ 24/7"`; ghi rõ DEFT chỉ là công cụ ghi chép & quản lý ngân sách cá nhân (không giữ tiền, không ví điện tử, không trung gian thanh toán, không cho vay).
- [x] **Icon & Tracking sạch:** 100% Lucide icons (MIT); thông báo rõ chỉ dùng session storage thiết yếu, không tracking quảng cáo.
- [ ] **Cần Founder / Luật sư xác nhận trước khi thương mại hóa:**
  - Chạy `npx license-checker` kiểm tra giấy phép OSS toàn bộ 3 package (`backend-deft`, `web-deft`, `mobile-deft`).
  - Duyệt nội dung pháp lý Privacy Policy / Terms of Service theo **Nghị định 13/2023/NĐ-CP**, **Luật Bảo vệ dữ liệu cá nhân**, **GDPR/CCPA** (nếu có người dùng quốc tế).
  - Nếu thu phí / thanh toán online tại Việt Nam: thông báo/đăng ký Bộ Công Thương (**Nghị định 52/2013/NĐ-CP**), xuất hóa đơn điện tử, công bố rõ chính sách hoàn tiền/hủy gói.
  - Thành lập pháp nhân (Công ty TNHH / CP) và kiểm tra/đăng ký nhãn hiệu `DEFT` tại Cục Sở hữu trí tuệ.
  - Xác nhận giữ đúng phạm vi công cụ ngân sách cá nhân (nếu mở rộng ví/Open Banking/cho vay phải xin phép **Ngân hàng Nhà nước**).

---

## 6. Checklist Triển khai Thực tế (0đ Miễn phí)

1. **Database — Supabase PostgreSQL (Free):**
   - [ ] Tạo project Supabase → mở **SQL Editor** → chạy toàn bộ [schema.sql](./schema.sql) (để tạo đủ triggers, CHECK constraints, partial unique indexes, và `FORCE ROW LEVEL SECURITY`).
   - [ ] Copy `DATABASE_URL` (dùng pooler/SSL mode phù hợp).
2. **Backend — Render / Koyeb (Free):**
   - [ ] Tạo Web Service từ repo, root `backend-deft/`, build bằng [backend-deft/Dockerfile](./backend-deft/Dockerfile).
   - [ ] Đặt env: `NODE_ENV=production`, `PORT=3000`, `TRUST_PROXY=true`, `DATABASE_URL`, `JWT_ACCESS_SECRET` (>=32 ký tự random), `JWT_REFRESH_SECRET` (>=32 ký tự random, khác access secret), `CORS_ALLOWED_ORIGINS=https://<web-domain>,https://<mobile-web-domain>`.
   - [ ] Kiểm tra `GET https://<backend-domain>/health` trả `HTTP 200 { "status": "ok" }`.
   - [ ] (Tùy chọn) Chạy `npm run prisma:seed` 2 lần để kiểm tra idempotent dữ liệu demo (đặt `DEMO_SEED_PASSWORD` mạnh).
3. **Web App (`web-deft`) — Netlify / Cloudflare Pages (Free):**
   - [ ] Đặt `VITE_API_URL=https://<backend-domain>`, build `npm run build` (hoặc nối Git dùng [web-deft/netlify.toml](./web-deft/netlify.toml)).
   - [ ] Đã có sẵn `public/_headers` (cập nhật domain backend trong `connect-src`) và `public/_redirects`.
4. **Mobile App (`mobile-deft`) — 2 lựa chọn (Free):**
   - [ ] **Web/PWA:** Đặt `EXPO_PUBLIC_API_URL=https://<backend-domain>` → chạy `npx expo export --platform web --output-dir dist` → upload `mobile-deft/dist/` lên Netlify Drop / Cloudflare Pages.
   - [ ] **Android APK test:** Cài `eas-cli` → đăng nhập Expo → chạy `eas build --platform android --profile preview` (dùng [mobile-deft/eas.json](./mobile-deft/eas.json) đã tạo sẵn).
