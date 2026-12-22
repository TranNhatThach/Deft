# DEFT — Personal Finance & Budget Management System

**DEFT** là hệ thống ghi chép chi tiêu và quản lý ngân sách cá nhân theo kiến trúc **Contract-First**, đồng bộ hợp đồng dữ liệu và giao diện giữa Backend API, Web Workspace và Mobile App.

> **Phạm vi sản phẩm:** DEFT chỉ là công cụ ghi chép và lập kế hoạch ngân sách cá nhân — không giữ tiền, không phải ví điện tử, không thực hiện trung gian thanh toán hay cung cấp dịch vụ tín dụng/cho vay.

---

## Kiến trúc & Công nghệ (Tech Stack)

- **Shared Contract Layer (`shared/`)**: Single Source of Truth cho Domain Entities, DTOs, `API_PATHS`, ngưỡng cảnh báo ngân sách, Smart Quick-Add parser và ThemeSkin V2 (`shared/themes.ts`).
- **Backend API (`backend-deft`)**: NestJS 10, Prisma ORM, PostgreSQL 16 (kèm triggers, CHECK constraints, partial unique indexes và RLS templates trong `schema.sql`), JWT Access Token + Refresh Token Rotation (SHA-256), `@nestjs/throttler`, Resend email reset password, Cloudflare Turnstile verification.
- **Web Workspace (`web-deft`)**: Vite 6, React 19, TypeScript, Tailwind CSS v4, Lucide Icons, Recharts, Plane-inspired Navigation 2.0 shell và ThemeSkin V2.
- **Mobile App (`mobile-deft`)**: Expo SDK 53, React Native, TypeScript, Lucide Icons Native, `expo-secure-store` (Keychain/Keystore trên thiết bị native), đồng bộ ThemeSkin V2.
- **Containerization & Deploy Config**: Docker, Docker Compose, Cloudflare Pages (`web-deft/public/_headers`, `_redirects`), Netlify (`web-deft/netlify.toml`), Render (`render.yaml`), Expo EAS (`mobile-deft/eas.json`).

---

## Tính năng cốt lõi (Key Features)

1. **Kỳ ngân sách & Hạn mức danh mục**: Quản lý kỳ mở/đóng (tối đa 1 kỳ mở/user), phân bổ hạn mức theo danh mục, sao chép hạn mức từ kỳ trước, phân tích theo tuần và dự báo tốc độ chi tiêu (burn rate).
2. **Cảnh báo ngưỡng đồng bộ**: Tự động ghi nhận cảnh báo in-app chống trùng ở các mốc **50%, 70%, 80%, 100%** theo từng danh mục và tổng kỳ.
3. **Giao dịch Thu/Chi & Hóa đơn định kỳ**: Nhập nhanh ngôn ngữ tự nhiên (Smart Quick-Add), lọc theo danh mục/thời gian, đính kèm ảnh hóa đơn trên Web (`receipt_image`), xuất CSV chống formula injection, và quản lý lịch thu/chi định kỳ (Recurring Transactions) kèm ghi nhận 1 chạm.
4. **Mục tiêu tiết kiệm (Savings Goals)**: Tạo mục tiêu, nạp tiền atomic (`top-up`), theo dõi tiến độ hoàn thành trên cả Web và Mobile.
5. **Kiểm soát bảo mật & quyền riêng tư dữ liệu**:
   - Rate limiting `5 lần/15 phút` trên các endpoint xác thực; kiểm tra mật khẩu mạnh; hỗ trợ quên/đặt lại mật khẩu qua Resend (`POST /auth/forgot-password`, `/auth/reset-password`).
   - JWT Access Token ngắn hạn + Refresh Token Rotation mã hóa SHA-256 và thu hồi toàn bộ phiên khi đổi mật khẩu.
   - Chấp thuận Điều khoản & Chính sách bảo mật trước khi tạo tài khoản, tự xuất dữ liệu cá nhân (`GET /users/me/export`) và xóa tài khoản vĩnh viễn (`DELETE /users/me`).

---

## Hướng dẫn chạy dự án (Quick Start)

### 1. Yêu cầu môi trường
- Node.js `v18+` (khuyến nghị `v20+` hoặc `v22+`)
- PostgreSQL 16 (hoặc Docker & Docker Compose)
- Ứng dụng **Expo Go** trên iOS / Android (nếu chạy Mobile trên thiết bị thật)

### 2. Cấu hình môi trường
Sao chép file mẫu `.env.example` (hoặc `backend-deft/.env.example`) thành `.env` và điền `DATABASE_URL`, `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET` (tối thiểu 32 ký tự ngẫu nhiên, khác nhau khi chạy production):
```bash
cp backend-deft/.env.example backend-deft/.env
```

### 3. Chạy Backend (`backend-deft`)
```bash
cd backend-deft
npm install
npx prisma generate
npm run start:dev
```
*Backend API mặc định chạy tại `http://localhost:3000` (health check: `GET /health`).*

### 4. Chạy Web Workspace (`web-deft`)
```bash
cd web-deft
npm install
npm run dev
```
*Web app mặc định chạy tại `http://localhost:5173`.*

### 5. Chạy Mobile App (`mobile-deft`)
```bash
cd mobile-deft
npm install
npx expo start
```
*Quét mã QR bằng **Expo Go** trên điện thoại hoặc chạy bản web preview bằng `npm run web`.*

---

## Kiểm định chất lượng (Lint, Test & Build)

```bash
# Backend
cd backend-deft && npm run lint && npm test -- --no-cache && npm run build

# Web
cd web-deft && npm run lint && npm test && npm run build

# Mobile
cd mobile-deft && npm run lint && npm test
```

---

## Giấy phép (License)
Bản quyền thuộc về **Deft Startup Team**.
