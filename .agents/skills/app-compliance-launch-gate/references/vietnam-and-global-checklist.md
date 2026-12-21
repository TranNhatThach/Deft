# App Launch Legal, Privacy & Compliance Checklist (Global + Vietnam)

> **Disclaimer:** Technical & operational pre-launch checklist for DEFT founders and engineering agents. Always validate final legal obligations with a licensed lawyer before public commercial launch.

---

## 1. Global Privacy, IP & Product Compliance

### Privacy & User Data Protection
- [ ] **Privacy Policy tử tế:** Công bố rõ dữ liệu gì được thu thập, mục đích xử lý, thời gian lưu trữ, bên thứ ba nhận dữ liệu (hosting, analytics, Cloudflare), và cách liên hệ yêu cầu quyền dữ liệu.
- [ ] **Terms of Service (Điều khoản sử dụng):** Quy định rõ phạm vi dịch vụ quản lý ngân sách cá nhân, giới hạn trách nhiệm, điều khoản tài khoản và chấm dứt dịch vụ.
- [ ] **Xin đồng ý (Consent) trước khi thu thập dữ liệu:** Không thu thập telemetry/tracking hoặc dữ liệu không thiết yếu trước khi người dùng đồng ý rõ ràng.
- [ ] **GDPR (nếu có người dùng EU) & CCPA (nếu có người dùng California):** Quyền truy cập/xuất dữ liệu, chỉnh sửa, rút lại đồng ý, và xóa dữ liệu.
- [ ] **Data Minimization:** Không thu thập dữ liệu thừa ngoài nghiệp vụ cốt lõi.
- [ ] **Mã hóa dữ liệu người dùng:** TLS 1.2+/HTTPS khi truyền tải, mã hóa DB/backup khi lưu trữ, hash mật khẩu & refresh token.
- [ ] **Cho người dùng xóa tài khoản:** Nút xóa tài khoản ngay trong app (`DELETE /users/me`) xóa sạch dữ liệu liên quan.
- [ ] **Cookie Banner (Web):** Nếu có tracking/analytics cookies, phải có banner xin phép và không bắn tracker trước khi người dùng chọn.

### IP, Licensing & Truthful Marketing
- [ ] **Kiểm tra tên app & thương hiệu:** Rà soát trùng nhãn hiệu (trademark) trước khi phát hành.
- [ ] **Không copy thiết kế hoặc nội dung đối thủ:** Chỉ dùng thiết kế nguyên bản (chuẩn Plane-grade UI của DEFT) và nội dung tự viết.
- [ ] **Bản quyền font, ảnh và icon:** Chỉ dùng tài nguyên có giấy phép rõ ràng (ví dụ Lucide MIT, font SIL OFL/hệ thống, ảnh tự tạo/mua license).
- [ ] **Kiểm tra giấy phép Open-Source (OSS):** Rà soát dependency tree (`backend-deft`, `mobile-deft`, `web-deft`) không dính license xung đột với mô hình thương mại.
- [ ] **Chính sách hoàn tiền & hủy (nếu thu phí):** Công bố rõ ràng, dễ tìm trước thanh toán; hủy subscription phải dễ dàng ngay trong cài đặt.
- [ ] **Không đánh giá / testimonial giả & không tuyên bố vô căn cứ:** Mọi số liệu hiệu quả hay review phải có thật và chứng minh được.
- [ ] **Công bố nội dung do AI tạo:** Gắn nhãn minh bạch nếu app hiển thị phân tích/gợi ý sinh bởi AI.

### Business Entity & Legal Structure
- [ ] **Thành lập pháp nhân (LLC / Công ty TNHH / CP):** Tách bạch trách nhiệm pháp lý cá nhân của founder.
- [ ] **Trao đổi với luật sư trước khi mở rộng** (đặc biệt khi mở rộng sang thị trường quốc tế hoặc thêm tính năng tài chính nhạy cảm).

---

## 2. Quy Định Riêng Tại Việt Nam (Vietnam Launch Gate)

- [ ] **Dữ liệu cá nhân — Nghị định 13/2023/NĐ-CP & Luật Bảo vệ dữ liệu cá nhân mới:**
  - Thông báo rõ mục đích, loại dữ liệu cá nhân (cơ bản/nhạy cảm), cách xử lý và xin sự đồng ý hợp lệ của chủ thể dữ liệu.
  - Đánh giá tác động xử lý dữ liệu cá nhân (DPIA) và chỉ định bộ phận/nhân sự phụ trách bảo vệ dữ liệu khi pháp luật yêu cầu.
- [ ] **Thanh toán online / Thương mại điện tử — Nghị định 52/2013/NĐ-CP (sửa đổi bởi NĐ 85/2021/NĐ-CP):**
  - Nếu app/website có chức năng đặt hàng, thu phí hoặc thanh toán trực tuyến: thực hiện thủ tục **thông báo/đăng ký với Bộ Công Thương** theo đúng loại hình.
- [ ] **Ranh giới Fintech — Ngân hàng Nhà nước (NHNN):**
  - DEFT hiện là công cụ **ghi chép & quản lý ngân sách cá nhân** (không giữ tiền, không chuyển tiền, không trung gian thanh toán, không cho vay).
  - Nếu mở rộng sang ví điện tử, trung gian thanh toán, kết nối tài khoản ngân hàng mở (Open Banking), đầu tư hoặc cho vay: **BẮT BUỘC** rà soát và xin giấy phép từ Ngân hàng Nhà nước trước khi triển khai.
- [ ] **Nội dung, Mạng xã hội, Game (nếu bổ sung cộng đồng/tính năng tương tác):**
  - Nếu có diễn đàn/MXH/chia sẻ nội dung công khai hoặc yếu tố game có quy định riêng: phải xin giấy phép cung cấp dịch vụ mạng xã hội / phát hành game phù hợp.
- [ ] **Luật An ninh mạng & Luật An toàn thông tin mạng:**
  - Tuân thủ lưu trữ, bảo vệ an toàn dữ liệu và quản lý nội dung trên không gian mạng.
- [ ] **Luật Bảo vệ quyền lợi người tiêu dùng:**
  - Công bố rõ chính sách đổi trả, bảo hành, gia hạn/hủy gói và quy trình tiếp nhận, giải quyết khiếu nại.
- [ ] **Sở hữu trí tuệ:**
  - Đăng ký bảo hộ nhãn hiệu (tên & logo `DEFT`) tại **Cục Sở hữu trí tuệ** nếu muốn bảo vệ độc quyền thương hiệu.
- [ ] **Thuế & Hóa đơn điện tử:**
  - Khi phát sinh doanh thu: xuất hóa đơn điện tử và kê khai, nộp thuế đầy đủ theo quy định.
- [ ] **Pháp nhân tại Việt Nam:**
  - Thành lập doanh nghiệp (**Công ty TNHH / Cổ phần**) thay vì kinh doanh cá nhân để giới hạn trách nhiệm pháp lý.
