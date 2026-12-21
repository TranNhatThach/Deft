---
name: ai-software-architect
description: Bộ quy chuẩn và quy trình kiến trúc phần mềm chuyên nghiệp trong kỷ nguyên AI. Định hướng lập trình viên và AI cộng tác theo 4 pha nghiêm ngặt (Spec-Driven, Constrained Implementation, Cold Testing, Production Audit), triệt tiêu các lỗi kinh điển (N+1 query, SQLite foreign keys, Dark Mode xung đột, giao diện trống trải, Zombie Token, rò rỉ dữ liệu), ngăn chặn tình trạng mỗi dự án đi một hướng và đảm bảo chất lượng phần mềm đạt chuẩn doanh nghiệp.
---

# AI Software Architect: Bộ Quy Chuẩn & Quy Trình Kỹ Sư Phần Mềm Kỷ Nguyên AI

> **"AI sinh mã với tốc độ ánh sáng (High-Speed Engine), nhưng con người phải cầm lái với tầm nhìn của một Kiến trúc sư trưởng (Lead Architect & Product Conductor)."**

Tài liệu này kết tinh toàn bộ kinh nghiệm thực chiến, bài học xương máu và quy trình chuẩn mực được đúc rút từ các hệ thống sản phẩm quy mô lớn. Áp dụng tài liệu này khi khởi động hoặc triển khai bất kỳ dự án phần mềm nào để đảm bảo hệ thống không bị chệch hướng, không vướng bẫy nghiệp vụ sơ đẳng và giữ vững giá trị cốt lõi của lập trình viên.

---

## 🏛️ PHẦN 1: BẢN TUYÊN NGÔN VỊ THẾ (THE ARCHITECT MANIFESTO)

Trong kỷ nguyên AI-Native Engineering, sự phân định vai trò phải luôn rõ ràng:

1. **Lập trình viên (Architect & Conductor)**:
   * **Nắm giữ bức tranh toàn cảnh**: Hiểu sâu bài toán kinh doanh, trải nghiệm con người và mục tiêu của sản phẩm.
   * **Thiết lập ranh giới an toàn**: Đặt ra các luật lệ (Invariants), hợp đồng dữ liệu (Data Contracts), ma trận phân quyền (RBAC) và tiêu chí nghiệm thu (Acceptance Criteria).
   * **Phản biện lạnh lùng**: Không bao giờ tin tưởng mù quáng vào mã nguồn AI sinh ra; luôn đặt câu hỏi *"Nếu hệ thống mất mạng, dữ liệu phình to gấp 100 lần, hoặc kẻ gian tấn công thì chuyện gì sẽ xảy ra?"*.

2. **AI Assistant (High-Speed Engine / Super Junior)**:
   * Chuyên trách tốc độ thực thi, chuyển đổi từ đặc tả chi tiết sang mã nguồn cụ thể, sinh boilerplate, cấu trúc thư mục và viết kịch bản test.
   * Luôn phải hoạt động dưới sự giám sát và các rào chắn kỹ thuật của Architect.

---

## 🔄 PHẦN 2: QUY TRÌNH 4 PHA CHUẨN MỰC BẮT ĐẦU MỌI DỰ ÁN

Mọi tính năng, module hoặc dự án mới đều phải đi qua tuần tự 4 pha:

```
┌────────────────────────────────────────────────────────────────────────┐
│  PHA 1: ĐẶC TẢ TRƯỚC KHI GÕ CODE (Spec-Driven & Contract-First)        │
│  - Mô hình thực thể & quan hệ (ERD)                                    │
│  - Máy chuyển đổi trạng thái (State Machine)                           │
│  - Ma trận quyền hạn (RBAC) & Ngữ cảnh sản phẩm                        │
└────────────────────────────────────┬───────────────────────────────────┘
                                     │
                                     ▼
┌────────────────────────────────────────────────────────────────────────┐
│  PHA 2: PHÁT TRIỂN CÓ RÀO CHẮN (Constrained Implementation)            │
│  - Rào chắn Dữ liệu: Cấm mock data cứng; seed dữ liệu thật vào DB      │
│  - Rào chắn Giao diện: Bố cục 2 cột cân đối; tone-on-tone layering     │
│  - Rào chắn Theme: Class-based theme toggle (@custom-variant dark)     │
└────────────────────────────────────┬───────────────────────────────────┘
                                     │
                                     ▼
┌────────────────────────────────────────────────────────────────────────┐
│  PHA 3: KIỂM THỬ LẠNH LÙNG (Cold Testing & Fault Injection)            │
│  - Kim tự tháp 5 tầng (Happy Path ➔ Invariants ➔ Boundary ➔ Fault ➔ RBAC)│
│  - Tỷ lệ vàng: 1 Happy Path bắt buộc có ít nhất 3 Negative Cases       │
│  - Ép code chạy vào khối except và finally (Shadow Branch Testing)     │
└────────────────────────────────────┬───────────────────────────────────┘
                                     │
                                     ▼
┌────────────────────────────────────────────────────────────────────────┐
│  PHA 4: RÀ SOÁT TỔNG THỂ & TỐI ƯU HÓA (Production Audit & Hardening)  │
│  - Kiểm định 7 cạm bẫy Junior Developer                                │
│  - Zero Regression check: 100% test suite xanh trước khi bàn giao      │
└────────────────────────────────────────────────────────────────────────┘
```

---

### 📋 PHA 1: ĐẶC TẢ TRƯỚC KHI GÕ CODE (SPEC-FIRST)
**Quy tắc:** Tuyệt đối cấm ra lệnh cho AI *"Hãy code cho tôi tính năng X"* một cách vu vơ. 

Trước khi một dòng code nào được viết ra, phải cùng AI thống nhất bản đặc tả gồm 4 yếu tố:
1. **Lược đồ dữ liệu (Data Schema)**:
   * Tên các bảng, các trường, kiểu dữ liệu, các ràng buộc `NOT NULL`, `UNIQUE`, `INDEX`.
   * Khóa ngoại và hành vi khi bản ghi cha bị xóa (`ON DELETE CASCADE` hay `RESTRICT`).
2. **Máy trạng thái (State Machine)**:
   * Dữ liệu có những trạng thái nào? (ví dụ: `pending` -> `submitted` -> `approved` / `rejected`).
   * Ai có quyền kích hoạt chuyển đổi trạng thái? Điều kiện tiên quyết là gì?
3. **Hợp đồng API (API Contracts)**:
   * Đường dẫn URL, HTTP Method chuẩn RESTful.
   * Input DTO (Request Body) và Output DTO (Response Body) với schema rõ ràng.
4. **Trải nghiệm đích (Target UX & Mental Model)**:
   * Người dùng nhìn thấy gì trên màn hình khi chưa có dữ liệu? Khi có dữ liệu? Khi dữ liệu đang tải? Khi có lỗi mạng?

---

### 🛡️ PHA 2: PHÁT TRIỂN CÓ RÀO CHẮN (CONSTRAINED IMPLEMENTATION)

Khi yêu cầu AI sinh mã, phải áp dụng **3 Rào chắn Bắt buộc**:

#### 1. Rào chắn Dữ liệu (No Fake Hardcoded Data)
* **Luật:** Cấm nhúng các mảng dữ liệu mẫu `const mockList = [...]` trực tiếp vào mã nguồn Frontend. Dữ liệu giả tạo ra ảo giác rằng hệ thống đã hoàn thiện, trong khi che giấu toàn bộ lỗi định dạng, phân trang và truy vấn database.
* **Thực hành chuẩn:** Luôn bắt AI viết script seed dữ liệu thực tế (`seed_data.py` hoặc migration seed) nạp thẳng vào cơ sở dữ liệu để Frontend gọi qua API 100%.

#### 2. Rào chắn Bố cục & Thẩm mỹ (Anti-Emptiness & Anti-Clutter)
* **Chống trống trải (Anti-Emptiness)**:
  * Trên màn hình rộng (Desktop / Laptop), cấm nhét toàn bộ nội dung vào 1 cột hẹp duy nhất ở giữa màn hình.
  * Phải sử dụng **Bố cục 2 Cột Chuẩn Mực**:
    * **Cột chính (Rộng 65% - 70%)**: Luồng tác vụ trọng tâm, danh sách bản ghi, bộ lọc tương tác.
    * **Cột phụ đồng hành (Rộng 30% - 35%)**: Bảng vinh danh, chỉ số nhịp đập hệ thống, hướng dẫn nhanh, thẻ hành động một chạm.
* **Chống mệt mỏi thị giác (Anti-Clutter / Anti-Box-in-a-box)**:
  * Tránh kẻ các đường viền đen/xám đậm lồng nhau như bảng tính Excel.
  * Phân tách tầng không gian bằng **Tone-on-tone Layering**: Viền mỏng hairline (`border-slate-200/80`), nền chuyển màu mờ nhẹ (`bg-slate-50/70`), bóng đổ mềm đa tầng (`shadow-[0_4px_24px_rgba(0,0,0,0.04)]`) và bo góc squircle mềm mại (`rounded-2xl`, `rounded-3xl`).

#### 3. Rào chắn Quản lý Giao diện Tối/Sáng (Theme Determinism)
* Khi dùng Tailwind CSS v4, luôn định nghĩa rõ `@custom-variant dark (&:where(.dark, .dark *));` trong CSS gốc.
* Không bao giờ để mặc định `@media (prefers-color-scheme: dark)` tự do kích hoạt gây lỗi vỡ màu (chữ trắng trên nền trắng) khi người dùng bật Dark Mode trên máy.

---

### 🧪 PHA 3: KIỂM THỬ LẠNH LÙNG (COLD TESTING & ADVERSARIAL VERIFICATION)

Lập trình viên chuyên nghiệp không đánh giá chất lượng bằng việc "bấm thử thấy chạy", mà đánh giá bằng **Độ vững chắc của bộ Test Suite tự động**:

#### Kim tự tháp 5 tầng kiểm thử:
* **Tầng 1 - Happy Path**: Kiểm tra luồng chuẩn với đầu vào đẹp nhất. Đảm bảo HTTP `200/201` và JSON schema khớp 100%.
* **Tầng 2 - Data Invariants**: Kiểm tra chữ ký file nhị phân (Magic Bytes `%PDF-`), giới hạn dung lượng tải lên, chống ghi đè tài nguyên.
* **Tầng 3 - Boundary & Negative Paths**: 
  * *Tỷ lệ vàng*: **1 Happy Path bắt buộc đi kèm ít nhất 3 Negative Cases**.
  * Chuỗi rỗng, chuỗi trắng `"   "`, số âm, ký tự Unicode đặc biệt, SQL injection, Path traversal (`../../etc/passwd`).
* **Tầng 4 - Fault Injection (Ép chạy nhánh lỗi)**:
  * Giả lập máy chủ bên thứ ba chết hoặc trả về mã `403/500`.
  * Ép mã nhảy vào khối `except` và `finally` để chắc chắn không xảy ra lỗi kép (`UnboundLocalError`).
* **Tầng 5 - RBAC & Concurrency**:
  * Kiểm tra ma trận phân quyền: User thường không được gọi API của Admin.
  * Chống lỗi tự duyệt (Self-approval exploit): Người yêu cầu không được tự duyệt bài nộp của chính mình.
  * Chống đua tài nguyên (Race Condition): 2 người bấm đồng thời không được làm vỡ dữ liệu.

---

### 🔍 PHA 4: BỘ QUY CHUẨN 7 CẠM BẪY JUNIOR DEVELOPER CẦN TRIỆT TIÊU

Trước khi đưa bất kỳ hệ thống nào vào vận hành, Architect phải rà soát qua bảng checklist 7 cạm bẫy sau:

| STT | Cạm bẫy thường gặp | Hậu quả thực tế | Giải pháp bắt buộc |
| :---: | :--- | :--- | :--- |
| **1** | **Quên bật Foreign Keys trên SQLite** | `CASCADE DELETE` vô hiệu, sinh dữ liệu con mồ côi khi xóa cha | Chạy `cursor.execute("PRAGMA foreign_keys=ON")` ngay trong hook `connect` của SQLAlchemy Engine |
| **2** | **Vấn đề N+1 Query trong ORM** | Truy vấn DB trong vòng lặp `for`, làm nghẽn CPU và sập database khi dữ liệu lớn | Dùng `GROUP BY` khi đếm và dùng `selectinload` / `joinedload` để eager loading theo lô |
| **3** | **Thiếu Database Index** | Sắp xếp `ORDER BY created_at DESC` và tìm kiếm `WHERE key = ...` phải quét toàn bộ ổ đĩa (Full Table Scan) | Tự động tạo chỉ mục `CREATE INDEX IF NOT EXISTS` trên các cột sắp xếp và tìm kiếm chính |
| **4** | **Lỗi API trả về HTTP 200 OK** | Endpoint không tồn tại trả về `{"error": ...}` với mã `200 OK`, gây sai lệch giám sát APM và client | Luôn trả về đúng chuẩn HTTP status: `404 Not Found`, `400 Bad Request`, `401`, `403` |
| **5** | **Vòng lặp Zombie Token (401)** | Token hết hạn nhưng Frontend không dọn dẹp `localStorage`, tiếp tục gửi token chết gây lỗi vô tận | Cài đặt interceptor tập trung tự động dọn sạch phiên đăng nhập ngay khi nhận mã 401 |
| **6** | **Thiếu React Error Boundary** | Một lỗi render JavaScript nhỏ làm sập toàn bộ cây DOM, biến màn hình thành trang trắng xóa | Bọc toàn bộ ứng dụng bằng `ErrorBoundary` với thông báo thân thiện và nút tải lại |
| **7** | **Bẫy Secret Key mẫu & CORS** | Mang nguyên `SECRET_KEY` mẫu lên Production; cấu hình CORS thiếu cổng Frontend | Cảnh báo `CRITICAL` khi phát hiện key mẫu ở môi trường Production; tự động mở cổng an toàn ở môi trường Dev |

---

## 🎯 PHẦN 3: BỘ MẪU LỆNH CHỈ HUY AI (ARCHITECT PROMPT TEMPLATES)

Khi làm việc với các trợ lý AI (như Antigravity, Gemini, Claude, Cursor), hãy sử dụng 3 mẫu chỉ huy chuẩn hóa sau:

### Mẫu 1: Chỉ huy Khởi tạo Tính năng mới (Feature Inception)
```text
Tôi cần triển khai tính năng [TÊN_TÍNH_NĂNG] theo chuẩn AI Software Architect.
YÊU CẦU:
1. KHÔNG được code ngay. Hãy phân tích trước:
   - Data Schema (các trường, kiểu dữ liệu, khóa ngoại, ON DELETE behavior).
   - Máy trạng thái (State Machine) và Ma trận phân quyền RBAC.
   - Hợp đồng API (URL, Method, Request/Response DTO).
2. Viết kèm script seed dữ liệu thực tế vào Database, tuyệt đối không dùng Mock data cứng trong UI.
3. Cấu hình eager loading (selectinload) để chống N+1 query.
4. Lập kế hoạch kiểm thử theo Kim tự tháp 5 tầng (Happy Path, Data Invariants, Boundary, Fault Injection, RBAC).
Hãy xuất bản đặc tả để tôi thẩm định trước khi sinh mã.
```

### Mẫu 2: Chỉ huy Rà soát & Tối ưu (Audit & Hardening)
```text
Hãy thực hiện rà soát chất lượng cấp độ Senior Architect cho module [TÊN_MODULE].
Kiểm tra kỹ:
1. SQLite Foreign Keys có được kích hoạt không?
2. Có câu lệnh truy vấn nào chạy bên trong vòng lặp for (N+1 query) không?
3. Các trường sắp xếp (ORDER BY created_at) đã có Database Index chưa?
4. Các endpoint lỗi có trả về đúng HTTP Status Code chuẩn RESTful không?
5. Frontend có xử lý tự động dọn dẹp khi gặp mã 401 (Zombie token) không?
6. Bố cục giao diện có cân đối, tránh trống trải và chống hiện tượng "hộp lồng trong hộp" chưa?
Chạy toàn bộ test suite để đảm bảo Zero Regression (100% Passed).
```

---

## 🏆 ĐÚC KẾT: CHÍNH SÁCH CHẤT LƯỢNG "NO TEST, NO MERGE"

> **"Không có mã nguồn nào được xem là hoàn tất nếu chưa vượt qua bộ kiểm thử tự động toàn diện."**

Mọi tính năng AI hỗ trợ xây dựng đều phải được nghiệm thu qua 2 thước đo khách quan:
1. **Kiểm thử logic tự động**: 100% Test suite (Unit, Integration, E2E) xanh hoàn toàn.
2. **Kiểm thử vận hành thực tế**: Chạy được mượt mà trên dữ liệu thật nạp từ cơ sở dữ liệu, không có lỗi tiềm ẩn tại console và đạt chuẩn thẩm mỹ học thuật/doanh nghiệp.

Giữ vững bộ quy chuẩn này, bạn sẽ luôn là người làm chủ công nghệ, làm chủ AI và xây dựng nên những sản phẩm phần mềm bền vững qua thời gian.

