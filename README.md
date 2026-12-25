# DEFT — Personal Finance & Budget Management

**DEFT** là ứng dụng ghi chép chi tiêu và quản lý ngân sách cá nhân theo kiến trúc **Contract-First**, đồng bộ dữ liệu và giao diện giữa **Backend API**, **Web Workspace** và **Mobile App**.

> **Phạm vi sản phẩm:** DEFT là công cụ ghi chép và lập ngân sách cá nhân — không giữ tiền, không phải ví điện tử, không thực hiện trung gian thanh toán hay cung cấp dịch vụ tín dụng.

---

## Live Preview

- **Web App:** https://deft-finance-web.netlify.app
- **API Health:** https://deft-backend-production.up.railway.app/health

---

## Kiến trúc & Công nghệ

| Tầng | Công nghệ chính |
| :--- | :--- |
| **Shared Contract (`shared/`)** | TypeScript Single Source of Truth cho DTO, `API_PATHS`, ngưỡng cảnh báo, parser nhập nhanh và bảng màu `shared/themes.ts`. |
| **Backend (`backend-deft/`)** | NestJS 10, Prisma 5, PostgreSQL 18 (Docker Node 22 Alpine), JWT Access + Refresh Token Rotation (SHA-256), `@nestjs/throttler`, Resend email, Cloudflare Turnstile verify. |
| **Web (`web-deft/`)** | Vite 6, React 19, TypeScript, Tailwind CSS v4, Recharts, Lucide Icons, ThemeSkin V2 Engine. |
| **Mobile (`mobile-deft/`)** | Expo SDK 53, React Native, TypeScript, `expo-secure-store`, đồng bộ ThemeSkin V2. |

---

## Tính năng chính

1. **Kỳ ngân sách & Hạn mức danh mục**: Quản lý kỳ mở/đóng (tối đa 1 kỳ mở mỗi tài khoản), phân bổ hạn mức danh mục, sao chép từ kỳ trước, phân tích 4 tuần và dự báo tốc độ chi tiêu (*burn rate*).
2. **Cảnh báo ngưỡng tự động**: Cảnh báo in-app chống trùng ở các mốc **50%, 70%, 80%, 100%** theo từng danh mục và tổng kỳ.
3. **Giao dịch Thu/Chi & Hóa đơn định kỳ**: Nhập nhanh bằng ngôn ngữ tự nhiên (Smart Quick-Add), lọc/tìm kiếm/sắp xếp server-side, lazy-load ảnh hóa đơn (`receipt_image`), xuất CSV chống formula injection, và nhắc/ghi nhận giao dịch định kỳ 1 chạm.
4. **Mục tiêu tiết kiệm**: Theo dõi tiến độ mục tiêu, nạp/rút atomic và minh họa theo mốc phần trăm.
5. **Hệ thống giao diện ThemeSkin V2**:
   - Tách riêng chế độ **Sáng / Tối / Hệ thống** và **6 bộ Theme** (đổi màu, font, bo góc, kiểu bề mặt `clean / sticker / glass / notebook`, hình nền Desktop/Mobile, bộ icon vẽ màu `cute-svg` có fallback về Lucide).
   - **Live Preview Sandbox** (`Xem thử` → `Áp dụng / Hủy` không ghi đè lưu trữ), **ghi đè rời từng lớp** (`Bộ Icon`, `Font chữ`, `Hình nền`) kèm nút `Đặt lại theo Theme gốc`, nhập/xuất JSON theme tùy chỉnh.
6. **Góp ý & Báo lỗi trong ứng dụng (`Feedback`)**: Người dùng gửi báo lỗi/đề xuất kèm ngữ cảnh trang và xem lịch sử xử lý ngay trên Web.
7. **Trung tâm quản trị vận hành (`/admin`)**:
   - Phân quyền **fail-closed** qua biến môi trường `ADMIN_EMAILS` (không lộ menu với người dùng thường, backend kiểm tra lại email DB trên từng request).
   - Tách biệt dữ liệu nhạy cảm: **ẩn email** (`mi***@deft.vn`), **không** hiển thị giao dịch/ghi chú/hóa đơn cá nhân; tự khóa **`Admin Clean Mode`** độ tương phản cao trên `/admin`.
   - 5 tab: **Tổng quan**, **Hộp góp ý** (lọc, xử lý hàng loạt + xác nhận, panel chi tiết), **Người dùng** (table desktop + card di động), **Giao diện & Theme** (thống kê & kiểm định preset JSON), **Thông báo hệ thống** (phát thông báo vào Hộp thư Web/Mobile có xác nhận + audit log).
8. **Bảo mật & Quyền riêng tư dữ liệu**:
   - Rate limit auth, mật khẩu mạnh, quên/đặt lại mật khẩu qua Resend, dummy bcrypt timing equalization, private `Cache-Control`, HSTS & strict CORS allowlist.
   - Đồng ý Chính sách bảo mật trước khi đăng ký, tự xuất dữ liệu cá nhân (`GET /users/me/export`) và xóa vĩnh viễn tài khoản (`DELETE /users/me`).

---

## Cấu trúc thư mục

```text
.
├── backend-deft/   # NestJS API + Prisma + PostgreSQL
├── web-deft/       # React + Vite Web Workspace
├── mobile-deft/    # Expo React Native Mobile App
├── shared/         # Types, DTOs, API paths & Theme tokens dùng chung
└── schema.sql      # Schema PostgreSQL chuẩn (kèm constraints, triggers, RLS)
```

---

## Chạy cục bộ (Quick Start)

### 1. Biến môi trường
Sao chép `.env.example` → `backend-deft/.env` và điền `DATABASE_URL`, `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET` (chuỗi ngẫu nhiên ≥ 32 ký tự, khác nhau khi chạy production):
```bash
cp backend-deft/.env.example backend-deft/.env
```
Các biến tùy chọn chính:
- `CORS_ALLOWED_ORIGINS`: danh sách origin Web được phép truy cập API.
- `RESEND_API_KEY`, `MAIL_FROM`: gửi email đặt lại mật khẩu / thông báo góp ý.
- `FEEDBACK_NOTIFY_EMAIL`: email nhận cảnh báo khi có góp ý mới.
- `ADMIN_EMAILS`: danh sách email quản trị ngăn cách bằng dấu phẩy (để trống = khóa hoàn toàn `/admin`).
- `TURNSTILE_SECRET_KEY`: bật xác minh Cloudflare Turnstile phía server.

### 2. Backend (`backend-deft`)
```bash
cd backend-deft
npm install
npx prisma generate
npm run start:dev
```
API chạy tại `http://localhost:3000` (health check: `GET /health`).

### 3. Web (`web-deft`)
```bash
cd web-deft
npm install
npm run dev
```
Web app chạy tại `http://localhost:5173`.

### 4. Mobile (`mobile-deft`)
```bash
cd mobile-deft
npm install
npx expo start
```

---

## Triển khai Production (Docker Compose)

1. Tạo file `.env` ở thư mục gốc từ mẫu:
   ```bash
   cp .env.deploy.example .env
   ```
   Sinh mật khẩu DB và 2 JWT secret riêng biệt (`openssl rand -hex 32`).
2. Khởi chạy **PostgreSQL 18 + Backend API** *(chỉ bind API vào `127.0.0.1:3000`, Postgres nằm kín trong Docker network nội bộ)*:
   ```bash
   docker compose -f docker-compose.prod.yml up -d --build
   ```
   - Nếu máy chủ chưa có Nginx/Cloudflare Tunnel, bật luôn Caddy HTTPS tự động:
     ```bash
     docker compose -f docker-compose.prod.yml --profile caddy up -d --build
     ```
3. Kiểm tra `GET /health` trả HTTP `200`, sau đó trỏ `VITE_API_URL` bên frontend về domain HTTPS mới.

---

## Kiểm định chất lượng

```bash
cd backend-deft && npm run lint && npm test -- --no-cache && npm run build
cd web-deft     && npm run lint && npm test && npm run build
cd mobile-deft  && npm run lint && npm test
```

---

## Giấy phép
Bản quyền thuộc về **DEFT Team**.
