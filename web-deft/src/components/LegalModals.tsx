import React, { useEffect } from 'react';
import { PRIVACY_POLICY_VERSION, TERMS_VERSION } from '@shared/types';
import { Icon } from './Icon';

interface LegalModalProps {
  doc: 'privacy' | 'terms' | null;
  onClose: () => void;
}

export const LegalModal: React.FC<LegalModalProps> = ({ doc, onClose }) => {
  useEffect(() => {
    if (!doc) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKey);
    };
  }, [doc, onClose]);

  if (!doc) return null;

  const isPrivacy = doc === 'privacy';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="legal-modal-title"
      onClick={onClose}
    >
      <div
        className="flex max-h-[85vh] w-full max-w-2xl flex-col rounded-2xl border border-hairline bg-surface shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-hairline px-5 py-3.5">
          <div>
            <h2 id="legal-modal-title" className="text-sm font-semibold text-ink">
              {isPrivacy ? 'Chính sách bảo mật dữ liệu cá nhân' : 'Điều khoản sử dụng DEFT'}
            </h2>
            <p className="mt-0.5 text-xs text-ink-muted tabular-nums">
              Phiên bản: {isPrivacy ? PRIVACY_POLICY_VERSION : TERMS_VERSION}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng tài liệu pháp lý"
            className="flex h-7 w-7 items-center justify-center rounded-md text-ink-muted transition-colors hover:bg-subtle hover:text-ink"
          >
            <Icon name="x" size={16} />
          </button>
        </div>

        <div className="space-y-4 overflow-y-auto px-5 py-4 text-xs leading-relaxed text-ink-secondary">
          {isPrivacy ? (
            <>
              <section>
                <h3 className="text-xs font-semibold text-ink">1. Phạm vi dịch vụ</h3>
                <p className="mt-1">
                  DEFT là phần mềm ghi chép chi tiêu, lập ngân sách cá nhân theo kỳ và theo dõi mục tiêu tiết kiệm.
                  DEFT không phải ví điện tử, không phải ngân hàng, không thực hiện chuyển tiền hộ hay cung cấp dịch vụ cho vay/tín dụng.
                </p>
              </section>
              <section>
                <h3 className="text-xs font-semibold text-ink">2. Dữ liệu chúng tôi thu thập (tối thiểu hóa dữ liệu)</h3>
                <ul className="mt-1 list-disc space-y-1 pl-4">
                  <li>Thông tin tài khoản: email, tên hiển thị, đơn vị tiền tệ và trạng thái bật/tắt cảnh báo.</li>
                  <li>Dữ liệu nghiệp vụ do bạn nhập: danh mục, kỳ ngân sách, hạn mức, giao dịch thu/chi, mục tiêu tiết kiệm và thông báo ngưỡng.</li>
                  <li>Mật khẩu được băm một chiều ở máy chủ; mã làm mới phiên (refresh token) được băm SHA-256 và có thể thu hồi.</li>
                  <li>Chúng tôi không bán dữ liệu cá nhân và không nhúng cookie quảng cáo của bên thứ ba.</li>
                </ul>
              </section>
              <section>
                <h3 className="text-xs font-semibold text-ink">3. Quyền của chủ thể dữ liệu (Nghị định 13/2023/NĐ-CP &amp; GDPR)</h3>
                <ul className="mt-1 list-disc space-y-1 pl-4">
                  <li>Quyền được biết và truy cập dữ liệu của bạn bất kỳ lúc nào trong ứng dụng.</li>
                  <li>Quyền xuất dữ liệu cá nhân dưới định dạng JSON (Cài đặt → Xuất dữ liệu của tôi).</li>
                  <li>Quyền chỉnh sửa thông tin hồ sơ, danh mục, giao dịch và rút lại tùy chọn thông báo.</li>
                  <li>Quyền xóa tài khoản và toàn bộ dữ liệu liên quan trực tiếp qua nút Xóa tài khoản trong Cài đặt.</li>
                </ul>
              </section>
              <section>
                <h3 className="text-xs font-semibold text-ink">4. Bộ nhớ trình duyệt &amp; cô lập tài khoản</h3>
                <p className="mt-1">
                  Mã truy cập (access token) được lưu trong bộ nhớ tạm của phiên duyệt web. Dữ liệu tài chính không được lưu trữ lâu dài trong <code className="rounded bg-subtle px-1 py-0.5 font-mono text-[11px] text-ink">localStorage</code> để tránh rò rỉ giữa nhiều tài khoản trên cùng thiết bị.
                </p>
              </section>
            </>
          ) : (
            <>
              <section>
                <h3 className="text-xs font-semibold text-ink">1. Bản chất công cụ</h3>
                <p className="mt-1">
                  DEFT cung cấp công cụ hỗ trợ quản lý ngân sách cá nhân dựa trên số liệu do chính bạn ghi chép.
                  DEFT không thay thế tư vấn tài chính, thuế hoặc pháp lý chuyên nghiệp, và không cam kết lợi nhuận tiết kiệm cụ thể.
                </p>
              </section>
              <section>
                <h3 className="text-xs font-semibold text-ink">2. Không phải dịch vụ ngân hàng hoặc ví điện tử</h3>
                <p className="mt-1">
                  Ứng dụng không lưu giữ tiền thật, không kết nối tài khoản ngân hàng tự động để trích nợ, không trung gian thanh toán và không chấm điểm tín dụng.
                </p>
              </section>
              <section>
                <h3 className="text-xs font-semibold text-ink">3. Trách nhiệm tài khoản</h3>
                <ul className="mt-1 list-disc space-y-1 pl-4">
                  <li>Cung cấp địa chỉ email hợp lệ và tự bảo mật mật khẩu đăng nhập.</li>
                  <li>Không sử dụng hệ thống vào mục đích trái pháp luật hoặc gây gián đoạn dịch vụ.</li>
                  <li>Mọi số liệu dự báo (tốc độ chi tiêu, thanh mô phỏng cục bộ) chỉ mang tính tham khảo.</li>
                </ul>
              </section>
              <section>
                <h3 className="text-xs font-semibold text-ink">4. Chấm dứt &amp; xóa dữ liệu</h3>
                <p className="mt-1">
                  Bạn có thể ngừng sử dụng và xóa vĩnh viễn tài khoản cùng toàn bộ giao dịch, ngân sách, mục tiêu tiết kiệm và thông báo bất kỳ lúc nào tại trang Cài đặt.
                </p>
              </section>
            </>
          )}
        </div>

        <div className="flex justify-end border-t border-hairline px-5 py-3">
          <button
            type="button"
            onClick={onClose}
            className="inline-flex h-9 items-center rounded-xl bg-brand px-4 text-xs font-semibold text-white transition-colors hover:bg-brand-hover"
          >
            Đóng
          </button>
        </div>
      </div>
    </div>
  );
};
