/**
 * LegalModal — Honest Terms of Service and Privacy Policy modal aligned with
 * shared/types.ts versions and Vietnam Decree 13/2023/ND-CP + GDPR user rights.
 */
import React from 'react';
import { Modal, View, Text, ScrollView, TouchableOpacity, StyleSheet } from 'react-native';
import { PRIVACY_POLICY_VERSION, TERMS_VERSION } from '../../../shared/types';
import { useTheme } from '../context/ThemeContext';
import { RADII } from '../constants/theme';
import { Icon } from './Icon';

export type LegalDocType = 'privacy' | 'terms' | null;

interface LegalModalProps {
  docType: LegalDocType;
  onClose: () => void;
}

const PRIVACY_SECTIONS = [
  {
    title: '1. Dữ liệu chúng tôi thu thập',
    body: 'Deft Finance chỉ thu thập các thông tin tối thiểu để cung cấp dịch vụ theo dõi ngân sách cá nhân: email, tên hiển thị, đơn vị tiền tệ, danh mục, kỳ ngân sách, giao dịch (và ảnh hóa đơn đính kèm nếu có), mục tiêu tiết kiệm, thông báo ngưỡng, nội dung góp ý bạn chủ động gửi và nhật ký sự kiện bảo mật/tính năng tối giản (không lưu số tiền, ghi chú hay ảnh hóa đơn, tối đa 90 ngày). Ứng dụng không thu thập danh bạ, vị trí hay mật khẩu tài khoản ngân hàng.',
  },
  {
    title: '2. Mục đích xử lý dữ liệu & AI (DEFT Wrapped)',
    body: 'Dữ liệu chỉ được sử dụng để xác thực tài khoản, đồng bộ giao dịch và hạn mức ngân sách của riêng bạn, tạo cảnh báo ngưỡng và thống kê cá nhân. Nếu máy chủ bật tùy chọn Gemini API cho DEFT Wrapped, chỉ số liệu tổng hợp ẩn danh được gửi (không gửi email, tên, ghi chú giao dịch hay ảnh hóa đơn) và luôn gắn nhãn rõ ràng.',
  },
  {
    title: '3. Bên thứ ba xử lý dữ liệu (Sub-processors)',
    body: 'Để vận hành kỹ thuật, dữ liệu cần thiết đi qua: Google Cloud Run & PostgreSQL (máy chủ API & CSDL), Cloudflare (CDN/bảo vệ bot tùy chọn), Resend (email đặt lại mật khẩu & cảnh báo góp ý), và Google Gemini API (tùy chọn, ẩn danh). Chúng tôi không bán dữ liệu cá nhân và không nhúng SDK quảng cáo/tracking.',
  },
  {
    title: '4. Bảo vệ dữ liệu & bộ nhớ thiết bị',
    body: 'Mật khẩu được băm bằng bcrypt và token làm mới được băm SHA-256 trên máy chủ. Trên thiết bị, token phiên lưu trong SecureStore và chỉ tùy chọn giao diện/thông tin hồ sơ cơ bản lưu trong AsyncStorage.',
  },
  {
    title: '5. Quyền người dùng & liên hệ (bản Beta)',
    body: 'Theo Nghị định 13/2023/NĐ-CP & GDPR, bạn có quyền xem, sửa, xuất dữ liệu JSON (Cài đặt -> Xuất dữ liệu cá nhân) và xóa vĩnh viễn tài khoản cùng toàn bộ dữ liệu liên quan (Cài đặt -> Xóa tài khoản). Trong giai đoạn Beta do Nhóm phát triển DEFT vận hành, vui lòng liên hệ qua mục Góp ý trong ứng dụng; thông tin pháp nhân chính thức sẽ được cập nhật trước khi phát hành thương mại.',
  },
];

const TERMS_SECTIONS = [
  {
    title: '1. Phạm vi dịch vụ',
    body: 'Deft Finance là công cụ hỗ trợ ghi chép và theo dõi ngân sách cá nhân (giai đoạn Beta miễn phí). Ứng dụng không phải ví điện tử, không cung cấp dịch vụ trung gian thanh toán, chuyển tiền hay tư vấn đầu tư tài chính.',
  },
  {
    title: '2. Độ tuổi & trách nhiệm tài khoản',
    body: 'Người dùng cần đủ 16 tuổi trở lên (hoặc có sự đồng ý của phụ huynh/người giám hộ). Bạn chịu trách nhiệm bảo mật mật khẩu và các thông tin giao dịch tự nhập vào hệ thống.',
  },
  {
    title: '3. Tính chính xác của số liệu & cảnh báo',
    body: 'Các số liệu thống kê, tỷ lệ phần trăm, dự báo số ngày chi tiêu còn lại và nội dung DEFT Wrapped chỉ mang tính tham khảo cá nhân.',
  },
  {
    title: '4. Cập nhật, chấm dứt & luật điều chỉnh',
    body: 'Bạn có thể ngừng sử dụng và xóa tài khoản bất kỳ lúc nào trong phần Cài đặt. Khi điều khoản thay đổi quan trọng, phiên bản mới sẽ được thông báo trong ứng dụng. Điều khoản được định hướng tuân thủ pháp luật Việt Nam.',
  },
];

export const LegalModal: React.FC<LegalModalProps> = ({ docType, onClose }) => {
  const { colors } = useTheme();
  if (!docType) return null;

  const isPrivacy = docType === 'privacy';
  const title = isPrivacy ? 'Chính sách quyền riêng tư' : 'Điều khoản sử dụng';
  const version = isPrivacy ? PRIVACY_POLICY_VERSION : TERMS_VERSION;
  const sections = isPrivacy ? PRIVACY_SECTIONS : TERMS_SECTIONS;

  return (
    <Modal visible transparent animationType="slide" onRequestClose={onClose}>
      <View style={[s.overlay, { backgroundColor: colors.overlay }]}>
        <View
          style={[
            s.sheet,
            { backgroundColor: colors.card, borderColor: colors.border },
          ]}
        >
          <View style={[s.header, { borderBottomColor: colors.border }]}>
            <View style={{ flex: 1 }}>
              <Text style={[s.title, { color: colors.text }]}>{title}</Text>
              <Text style={[s.version, { color: colors.muted }]}>
                Phiên bản: {version}
              </Text>
            </View>
            <TouchableOpacity
              onPress={onClose}
              style={[s.closeBtn, { backgroundColor: colors.subtle }]}
              hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
              accessibilityRole="button"
              accessibilityLabel="Đóng"
            >
              <Icon name="x" size={18} color={colors.textSecondary} />
            </TouchableOpacity>
          </View>

          <ScrollView style={s.body} showsVerticalScrollIndicator={false}>
            {sections.map((section) => (
              <View key={section.title} style={s.section}>
                <Text style={[s.sectionTitle, { color: colors.text }]}>
                  {section.title}
                </Text>
                <Text style={[s.sectionBody, { color: colors.textSecondary }]}>
                  {section.body}
                </Text>
              </View>
            ))}
          </ScrollView>

          <TouchableOpacity
            style={[s.doneBtn, { backgroundColor: colors.primary }]}
            onPress={onClose}
            accessibilityRole="button"
            accessibilityLabel="Đã hiểu"
          >
            <Text style={s.doneBtnText}>Đã hiểu</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
};

const s = StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  sheet: {
    maxHeight: '82%',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    borderWidth: 1,
    paddingHorizontal: 20,
    paddingTop: 18,
    paddingBottom: 24,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingBottom: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
    marginBottom: 14,
  },
  title: {
    fontSize: 17,
    fontWeight: '700',
  },
  version: {
    fontSize: 12,
    marginTop: 2,
  },
  closeBtn: {
    width: 34,
    height: 34,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  body: {
    marginBottom: 16,
  },
  section: {
    marginBottom: 14,
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: '700',
    marginBottom: 4,
  },
  sectionBody: {
    fontSize: 13,
    lineHeight: 20,
  },
  doneBtn: {
    borderRadius: RADII.button,
    paddingVertical: 13,
    alignItems: 'center',
  },
  doneBtnText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700',
  },
});
