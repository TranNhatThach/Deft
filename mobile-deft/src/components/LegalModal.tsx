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
    body: 'Deft Finance chỉ thu thập các thông tin tối thiểu để cung cấp dịch vụ theo dõi ngân sách cá nhân: email, tên hiển thị, đơn vị tiền tệ, danh mục, kỳ ngân sách, giao dịch, mục tiêu tiết kiệm và thông báo ngưỡng chi tiêu. Ứng dụng không thu thập danh bạ, vị trí hay thông tin tài khoản ngân hàng.',
  },
  {
    title: '2. Mục đích xử lý dữ liệu',
    body: 'Dữ liệu chỉ được sử dụng để xác thực tài khoản, đồng bộ giao dịch và hạn mức ngân sách của riêng bạn, tạo cảnh báo ngưỡng chi tiêu và hiển thị thống kê cá nhân. Chúng tôi không bán hoặc chia sẻ dữ liệu tài chính cá nhân cho bên thứ ba vì mục đích quảng cáo.',
  },
  {
    title: '3. Bảo vệ dữ liệu',
    body: 'Mật khẩu được băm bằng bcrypt và token làm mới được lưu trữ dưới dạng băm SHA-256 trên máy chủ. Dữ liệu từng người dùng được tách biệt theo định danh tài khoản đã xác thực.',
  },
  {
    title: '4. Quyền của người dùng (Nghị định 13/2023/NĐ-CP & GDPR)',
    body: 'Bạn có quyền xem, chỉnh sửa hồ sơ, xuất toàn bộ dữ liệu cá nhân (mục Cài đặt -> Xuất dữ liệu cá nhân) và yêu cầu xóa vĩnh viễn tài khoản cùng toàn bộ dữ liệu liên quan bất cứ lúc nào (mục Cài đặt -> Xóa tài khoản).',
  },
];

const TERMS_SECTIONS = [
  {
    title: '1. Phạm vi dịch vụ',
    body: 'Deft Finance là công cụ hỗ trợ ghi chép và theo dõi ngân sách cá nhân. Ứng dụng không phải ví điện tử, không cung cấp dịch vụ trung gian thanh toán, chuyển tiền hay tư vấn đầu tư tài chính.',
  },
  {
    title: '2. Trách nhiệm tài khoản',
    body: 'Bạn chịu trách nhiệm bảo mật mật khẩu và các thông tin giao dịch tự nhập vào hệ thống. Không sử dụng ứng dụng cho các mục đích vi phạm pháp luật hoặc gây ảnh hưởng đến hệ thống.',
  },
  {
    title: '3. Tính chính xác của số liệu & cảnh báo',
    body: 'Các số liệu thống kê, tỷ lệ phần trăm và dự báo số ngày chi tiêu còn lại được tính toán tự động dựa trên dữ liệu bạn nhập nhằm mục đích tham khảo quản lý cá nhân.',
  },
  {
    title: '4. Cập nhật điều khoản & chấm dứt sử dụng',
    body: 'Bạn có thể ngừng sử dụng dịch vụ và xóa tài khoản bất kỳ lúc nào trong phần Cài đặt. Khi điều khoản thay đổi quan trọng, phiên bản cập nhật sẽ được thông báo trong ứng dụng.',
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
