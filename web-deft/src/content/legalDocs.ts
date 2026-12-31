import { PRIVACY_POLICY_VERSION, TERMS_VERSION } from '@shared/types';

export type LegalDocKey = 'privacy' | 'terms' | 'cookies';

export interface LegalTableRow {
  cols: string[];
}

export interface LegalSection {
  title: string;
  paragraphs?: string[];
  bullets?: string[];
  table?: {
    headers: string[];
    rows: LegalTableRow[];
  };
}

export interface LegalDocument {
  key: LegalDocKey;
  path: '/privacy' | '/terms' | '/cookies';
  navLabel: string;
  title: string;
  version: string;
  subtitle: string;
  sections: LegalSection[];
}

export const LEGAL_DOCUMENTS: Record<LegalDocKey, LegalDocument> = {
  privacy: {
    key: 'privacy',
    path: '/privacy',
    navLabel: 'Bảo mật',
    title: 'Chính sách bảo mật dữ liệu cá nhân',
    version: PRIVACY_POLICY_VERSION,
    subtitle: 'Áp dụng cho ứng dụng Web & Mobile DEFT (bản Beta).',
    sections: [
      {
        title: '1. Phạm vi dịch vụ & ranh giới tài chính',
        paragraphs: [
          'DEFT là công cụ ghi chép chi tiêu, lập ngân sách cá nhân theo kỳ và theo dõi mục tiêu tiết kiệm. DEFT không phải ngân hàng, không phải ví điện tử, không giữ tiền, không trung gian thanh toán và không cung cấp dịch vụ cho vay hoặc chấm điểm tín dụng.',
        ],
      },
      {
        title: '2. Dữ liệu chúng tôi thu thập (tối thiểu hóa dữ liệu)',
        bullets: [
          'Thông tin tài khoản: địa chỉ email, tên hiển thị, đơn vị tiền tệ, tùy chọn thông báo và dấu thời gian đồng ý chính sách.',
          'Dữ liệu nghiệp vụ do bạn chủ động nhập: danh mục, kỳ ngân sách, hạn mức, giao dịch thu/chi (và ảnh hóa đơn đính kèm nếu có), giao dịch định kỳ, mục tiêu tiết kiệm và thông báo ngưỡng.',
          'Góp ý trong ứng dụng: nội dung bạn gửi kèm đường dẫn trang hiện tại và nền tảng (web/mobile) để hỗ trợ tái hiện lỗi.',
          'Nhật ký hoạt động tối giản phục vụ bảo mật & vận hành: chỉ lưu loại sự kiện (ví dụ: đăng nhập, đổi mật khẩu, tạo kỳ, đổi giao diện, xem Wrapped) và dấu thời gian tối đa 90 ngày; tuyệt đối không lưu số tiền, ghi chú giao dịch hay ảnh hóa đơn trong nhật ký, và xóa toàn bộ bản ghi liên kết khi bạn xóa tài khoản.',
          'Bảo mật xác thực: mật khẩu được băm một chiều (bcrypt); refresh token được băm SHA-256 và có thể thu hồi. DEFT không thu thập danh bạ, vị trí GPS, SMS hay mật khẩu ngân hàng.',
        ],
      },
      {
        title: '3. Tính năng AI & nội dung tự động (DEFT Wrapped)',
        paragraphs: [
          'Khi máy chủ kích hoạt tùy chọn Gemini API, tính năng DEFT Wrapped chỉ gửi số liệu thống kê tổng hợp ẩn danh (số giao dịch, phần trăm giữ hạn mức, chuỗi ngày ghi chép, tên danh mục/mục tiêu ngắn) để tạo lời nhắn cổ vũ/an ủi. DEFT không gửi email, tên hiển thị, ghi chú giao dịch hay ảnh hóa đơn cho AI.',
          'Mọi nội dung sinh bởi AI đều gắn nhãn rõ ràng "Gợi ý bởi AI"; khi tắt AI, ứng dụng dùng bộ câu tổng hợp sẵn trên máy chủ ("Tự động tổng hợp").',
        ],
      },
      {
        title: '4. Bên thứ ba xử lý dữ liệu (Sub-processors)',
        paragraphs: [
          'DEFT không bán dữ liệu cá nhân và không nhúng SDK quảng cáo hay tracking hành vi. Để vận hành kỹ thuật, một số nhà cung cấp hạ tầng sau có thể tiếp nhận dữ liệu cần thiết:',
        ],
        table: {
          headers: ['Nhà cung cấp', 'Mục đích', 'Dữ liệu liên quan', 'Khu vực'],
          rows: [
            ['Cloudflare Pages', 'Phân phối giao diện Web (CDN/HTTPS)', 'IP, header yêu cầu HTTP', 'Mạng toàn cầu'].map(String),
            ['Google Cloud Run & PostgreSQL', 'Chạy Backend API & lưu trữ CSDL', 'Dữ liệu tài khoản & ngân sách', 'Hạ tầng đám mây (Cloud Run)'],
            ['Resend', 'Gửi email đặt lại mật khẩu & cảnh báo góp ý', 'Địa chỉ email, nội dung email giao dịch', 'Toàn cầu'],
            ['Google Fonts', 'Tải phông chữ Inter & Nunito', 'IP & header trình duyệt khi tải font', 'Toàn cầu'],
            ['Cloudflare Turnstile (tùy chọn)', 'Chống bot khi đăng ký/đăng nhập (khi bật)', 'Tín hiệu trình duyệt, IP', 'Toàn cầu'],
            ['Google Gemini API (tùy chọn)', 'Sinh lời nhắn DEFT Wrapped (khi bật)', 'Chỉ số tổng hợp ẩn danh (không PII)', 'Toàn cầu'],
          ].map((cols) => ({ cols })),
        },
      },
      {
        title: '5. Thời gian lưu trữ & quyền của chủ thể dữ liệu',
        paragraphs: [
          'Dữ liệu được lưu giữ trong suốt thời gian tài khoản còn hoạt động. Bạn có đầy đủ quyền theo Nghị định 13/2023/NĐ-CP và GDPR:',
        ],
        bullets: [
          'Truy cập & chỉnh sửa hồ sơ, danh mục, giao dịch bất kỳ lúc nào.',
          'Xuất toàn bộ dữ liệu cá nhân dạng JSON (Cài đặt → Xuất dữ liệu của tôi).',
          'Xóa vĩnh viễn tài khoản và toàn bộ bản ghi liên quan ngay trong ứng dụng (Cài đặt → Xóa tài khoản). Dữ liệu trong bản sao lưu tự động (nếu có) sẽ được ghi đè theo chu kỳ lưu trữ hạ tầng.',
        ],
      },
      {
        title: '6. Đơn vị vận hành & kênh liên hệ (bản Beta)',
        paragraphs: [
          'DEFT hiện đang ở giai đoạn thử nghiệm Beta do Nhóm phát triển DEFT vận hành. Trong thời gian hoàn thiện thông tin pháp nhân và địa chỉ liên hệ chính thức trước khi phát hành thương mại rộng rãi, vui lòng gửi mọi yêu cầu hỗ trợ hoặc thắc mắc về dữ liệu qua mục Góp ý ngay trong ứng dụng (kèm phân loại "Khác" hoặc "Báo lỗi").',
        ],
      },
    ],
  },
  terms: {
    key: 'terms',
    path: '/terms',
    navLabel: 'Điều khoản',
    title: 'Điều khoản sử dụng DEFT',
    version: TERMS_VERSION,
    subtitle: 'Quy định quyền, trách nhiệm và giới hạn dịch vụ (bản Beta).',
    sections: [
      {
        title: '1. Bản chất công cụ',
        paragraphs: [
          'DEFT là công cụ ghi chép và theo dõi ngân sách cá nhân dựa trên dữ liệu do chính bạn nhập. DEFT không thay thế tư vấn tài chính, thuế hoặc pháp lý chuyên nghiệp và không cam kết mức tiết kiệm hay lợi nhuận cụ thể.',
        ],
      },
      {
        title: '2. Không phải dịch vụ ngân hàng hoặc ví điện tử',
        paragraphs: [
          'Ứng dụng không lưu giữ tiền thật, không kết nối tài khoản ngân hàng để trích nợ tự động, không thực hiện chuyển tiền hộ và không chấm điểm tín dụng.',
        ],
      },
      {
        title: '3. Độ tuổi & trách nhiệm tài khoản',
        bullets: [
          'Người dùng cần đủ 16 tuổi trở lên (hoặc có sự đồng ý của cha mẹ/người giám hộ hợp pháp theo quy định pháp luật hiện hành).',
          'Cung cấp địa chỉ email hợp lệ và tự bảo mật mật khẩu đăng nhập.',
          'Không sử dụng hệ thống cho mục đích trái pháp luật, quấy rối, phát tán mã độc hoặc gây gián đoạn dịch vụ.',
          'Mọi chỉ số dự báo tốc độ chi tiêu, mô phỏng cục bộ và nội dung DEFT Wrapped chỉ mang tính tham khảo cá nhân.',
        ],
      },
      {
        title: '4. Giai đoạn Beta & chi phí sử dụng',
        paragraphs: [
          'Hiện tại DEFT được cung cấp miễn phí ở giai đoạn Beta và chưa tích hợp thu phí hay cổng thanh toán trực tuyến. Nếu bổ sung gói trả phí trong tương lai, giá cả, điều khoản gia hạn/hủy và chính sách hoàn tiền sẽ được công bố rõ ràng trước khi bạn thanh toán.',
        ],
      },
      {
        title: '5. Chấm dứt & luật điều chỉnh',
        paragraphs: [
          'Bạn có thể ngừng sử dụng và xóa vĩnh viễn tài khoản bất kỳ lúc nào tại trang Cài đặt. Khi điều khoản thay đổi quan trọng, phiên bản mới sẽ được cập nhật và thông báo trong ứng dụng.',
          'Các điều khoản này được định hướng tuân thủ pháp luật Việt Nam (bao gồm quy định về bảo vệ dữ liệu cá nhân và người tiêu dùng). Thông tin pháp nhân chính thức sẽ được cập nhật trước khi phát hành thương mại.',
        ],
      },
    ],
  },
  cookies: {
    key: 'cookies',
    path: '/cookies',
    navLabel: 'Cookie & Bộ nhớ',
    title: 'Chính sách Cookie & Bộ nhớ trình duyệt',
    version: PRIVACY_POLICY_VERSION,
    subtitle: 'DEFT không sử dụng cookie quảng cáo hoặc theo dõi hành vi bên thứ ba.',
    sections: [
      {
        title: '1. Tổng quan sử dụng bộ nhớ',
        paragraphs: [
          'DEFT hiện không cài đặt cookie phân tích, quảng cáo hay pixel theo dõi của bên thứ ba (như Google Analytics, Meta Pixel, Hotjar...). Dữ liệu tài chính cá nhân (giao dịch, ngân sách, mục tiêu) tuyệt đối không được lưu trong localStorage hoặc sessionStorage để tránh rò rỉ khi dùng chung thiết bị.',
        ],
      },
      {
        title: '2. Danh sách khóa lưu trữ thiết yếu trên trình duyệt',
        table: {
          headers: ['Khóa lưu trữ', 'Loại', 'Mục đích', 'Thời hạn'],
          rows: [
            ['deft.refresh_token', 'sessionStorage', 'Duy trì phiên đăng nhập an toàn', 'Xóa khi đóng tab hoặc đăng xuất'],
            ['deft.ui.theme', 'localStorage', 'Ghi nhớ chế độ Sáng / Tối / Hệ thống', 'Cho tới khi bạn xóa dữ liệu trình duyệt'],
            ['deft.ui.theme_pack', 'localStorage', 'Ghi nhớ bộ giao diện đã chọn', 'Cho tới khi bạn xóa dữ liệu trình duyệt'],
            ['deft.ui.theme_overrides_v1', 'localStorage', 'Tùy chỉnh ghi đè icon / font / hình nền', 'Cho tới khi bạn đặt lại hoặc xóa'],
            ['deft.ui.backdrop_intensity', 'localStorage', 'Mức độ hiển thị hình nền', 'Cho tới khi bạn xóa dữ liệu trình duyệt'],
            ['deft.ui.ambient_fx / decorations', 'localStorage', 'Trạng thái bật/tắt hiệu ứng trang trí', 'Cho tới khi bạn xóa dữ liệu trình duyệt'],
            ['deft.ui.custom_theme_packs_v2', 'localStorage', 'Các theme JSON do chính bạn nhập cục bộ', 'Cho tới khi bạn xóa trong Cài đặt'],
            ['deft.ui.sidebar_collapsed', 'localStorage', 'Trạng thái thu gọn thanh điều hướng', 'Cho tới khi bạn xóa dữ liệu trình duyệt'],
            ['deft.ui.daily_reminder_v1', 'localStorage', 'Cài đặt nhắc ghi chi tiêu hàng ngày', 'Cho tới khi bạn tắt hoặc xóa'],
            ['deft.ui.cookie_notice_ack', 'localStorage', 'Ghi nhớ đã đọc thông báo bộ nhớ phiên', 'Cho tới khi bạn xóa dữ liệu trình duyệt'],
          ].map((cols) => ({ cols })),
        },
      },
      {
        title: '3. Cách kiểm soát & xóa bộ nhớ',
        bullets: [
          'Bạn có thể đăng xuất bất kỳ lúc nào để xóa ngay token phiên (deft.refresh_token) và thu hồi trên máy chủ.',
          'Bạn có thể xóa toàn bộ tùy chọn giao diện bằng cách xóa dữ liệu trang web (Site Data) trong cài đặt trình duyệt.',
          'Nếu trong tương lai DEFT bổ sung cookie hoặc công cụ phân tích không thiết yếu, chúng tôi sẽ hiển thị bảng xin phép (opt-in/opt-out) và chặn script cho tới khi bạn đồng ý.',
        ],
      },
    ],
  },
};

export const LEGAL_DOC_LIST: LegalDocument[] = [
  LEGAL_DOCUMENTS.privacy,
  LEGAL_DOCUMENTS.terms,
  LEGAL_DOCUMENTS.cookies,
];
