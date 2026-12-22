/**
 * LoginScreen — Modern Student Fintech redesign (zero stock photos),
 * Light/Dark + ThemeSkin V2 quick swatch bar, segmented Auth tabs,
 * and real Forgot / Reset Password flow (/auth/forgot-password & /auth/reset-password).
 */
import React, { useRef, useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { useToast } from '../hooks/useToast';
import { Icon } from '../components/Icon';
import { Toast } from '../components/Toast';
import { LegalDocType, LegalModal } from '../components/LegalModal';
import { RADII, SHADOWS } from '../constants/theme';
import { forgotPassword, resetPassword } from '../api/services/userService';
import { extractApiErrorMessage, getPasswordChecks } from '../api/mappers';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const LoginScreen = ({ navigation }: any) => {
  const { login, isSubmitting } = useAuth();
  const { colors, isDark, toggleTheme } = useTheme();
  const insets = useSafeAreaInsets();
  const { toast, showToast } = useToast();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [focusedField, setFocusedField] = useState<'email' | 'password' | null>(null);
  const [legalDoc, setLegalDoc] = useState<LegalDocType>(null);
  const passwordInputRef = useRef<TextInput>(null);

  // Real Forgot / Reset Password modal
  const [recoveryOpen, setRecoveryOpen] = useState(false);
  const [recoveryStep, setRecoveryStep] = useState<'forgot' | 'reset'>('forgot');
  const [recoveryEmail, setRecoveryEmail] = useState('');
  const [resetToken, setResetToken] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [recoveryLoading, setRecoveryLoading] = useState(false);

  const handleLogin = async () => {
    const trimmedEmail = email.trim().toLowerCase();
    if (!trimmedEmail || !EMAIL_RE.test(trimmedEmail)) {
      showToast('Vui lòng nhập địa chỉ email hợp lệ.', 'error');
      return;
    }
    if (!password) {
      showToast('Vui lòng nhập mật khẩu.', 'error');
      return;
    }
    try {
      await login({ email: trimmedEmail, password });
    } catch (err) {
      showToast(extractApiErrorMessage(err, 'Email hoặc mật khẩu không đúng.'), 'error');
    }
  };

  const handleSendForgot = async () => {
    const cleaned = recoveryEmail.trim().toLowerCase();
    if (!cleaned || !EMAIL_RE.test(cleaned)) {
      showToast('Vui lòng nhập email hợp lệ.', 'error');
      return;
    }
    setRecoveryLoading(true);
    try {
      const res = await forgotPassword(cleaned);
      showToast(res.message || 'Đã ghi nhận yêu cầu đặt lại mật khẩu.', 'success');
      if (res.dev_reset_token) {
        setResetToken(res.dev_reset_token);
      }
      setRecoveryStep('reset');
    } catch (err) {
      showToast(extractApiErrorMessage(err, 'Không thể gửi yêu cầu.'), 'error');
    } finally {
      setRecoveryLoading(false);
    }
  };

  const handleConfirmReset = async () => {
    if (!resetToken.trim() || resetToken.trim().length < 10) {
      showToast('Vui lòng nhập mã đặt lại mật khẩu hợp lệ.', 'error');
      return;
    }
    if (!getPasswordChecks(newPassword).isStrong) {
      showToast('Mật khẩu mới cần ≥ 8 ký tự, chữ hoa, số và ký tự đặc biệt.', 'error');
      return;
    }
    setRecoveryLoading(true);
    try {
      await resetPassword({ token: resetToken.trim(), new_password: newPassword });
      setRecoveryOpen(false);
      setRecoveryStep('forgot');
      setResetToken('');
      setNewPassword('');
      showToast('Đã đặt lại mật khẩu. Hãy đăng nhập lại!', 'success');
    } catch (err) {
      showToast(extractApiErrorMessage(err, 'Mã đặt lại không hợp lệ hoặc đã hết hạn.'), 'error');
    } finally {
      setRecoveryLoading(false);
    }
  };

  return (
    <View style={[s.container, { backgroundColor: colors.background }]}>
      <Toast message={toast.message} type={toast.type} visible={toast.visible} />

      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          contentContainerStyle={[
            s.scroll,
            { paddingTop: insets.top + 16, paddingBottom: insets.bottom + 24 },
          ]}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {/* Top Bar: Brand + Theme Toggle */}
          <View style={s.topBar}>
            <View style={s.brandRow}>
              <View style={[s.brandMark, { backgroundColor: colors.primary }]}>
                <Icon name="wallet" size={18} color="#FFFFFF" />
              </View>
              <View>
                <Text style={[s.brandName, { color: colors.text }]}>DEFT</Text>
                <Text style={[s.brandSub, { color: colors.muted }]}>Student Finance</Text>
              </View>
            </View>
            <TouchableOpacity
              style={[
                s.themeBtn,
                { backgroundColor: colors.card, borderColor: colors.border },
              ]}
              onPress={() => void toggleTheme()}
              accessibilityRole="button"
              accessibilityLabel={isDark ? 'Chuyển sang giao diện Sáng' : 'Chuyển sang giao diện Tối'}
            >
              <Icon name={isDark ? 'sun' : 'moon'} size={17} color={colors.textSecondary} />
            </TouchableOpacity>
          </View>

          {/* Compact Intro Heading */}
          <View style={s.intro}>
            <Text style={[s.headline, { color: colors.text }]}>Chào mừng trở lại</Text>
            <Text style={[s.subline, { color: colors.textSecondary }]}>
              Quản lý chi tiêu và ngân sách cá nhân.
            </Text>
          </View>

          {/* Clean Auth Card */}
          <View
            style={[
              s.card,
              !isDark && SHADOWS.card,
              {
                backgroundColor: colors.card,
                borderColor: colors.border,
              },
            ]}
          >
            {/* Segmented Mode Tabs */}
            <View
              style={[
                s.tabTrack,
                { backgroundColor: colors.subtle, borderColor: colors.border },
              ]}
            >
              <View
                style={[
                  s.tabBtn,
                  { backgroundColor: colors.card },
                  !isDark && SHADOWS.card,
                ]}
              >
                <Text style={[s.tabTextActive, { color: colors.text }]}>Đăng nhập</Text>
              </View>
              <TouchableOpacity
                style={s.tabBtn}
                onPress={() => navigation.navigate('Register')}
                accessibilityRole="tab"
                accessibilityState={{ selected: false }}
              >
                <Text style={[s.tabText, { color: colors.textSecondary }]}>Đăng ký</Text>
              </TouchableOpacity>
            </View>

            <Text style={[s.label, { color: colors.text }]}>Email</Text>
            <View
              style={[
                s.inputRow,
                {
                  backgroundColor: isDark ? colors.subtle : '#FFFFFF',
                  borderColor: focusedField === 'email' ? colors.primary : colors.border,
                },
              ]}
            >
              <Icon
                name="mail"
                size={17}
                color={focusedField === 'email' ? colors.primary : colors.muted}
              />
              <TextInput
                nativeID="login-email"
                style={[s.input, { color: colors.text }]}
                value={email}
                onChangeText={setEmail}
                onFocus={() => setFocusedField('email')}
                onBlur={() => setFocusedField(null)}
                placeholder="ban@example.com"
                placeholderTextColor={colors.muted}
                keyboardType="email-address"
                autoCapitalize="none"
                autoCorrect={false}
                autoComplete="email"
                textContentType="emailAddress"
                returnKeyType="next"
                onSubmitEditing={() => passwordInputRef.current?.focus()}
                accessibilityLabel="Email đăng nhập"
              />
            </View>

            <Text style={[s.label, { color: colors.text }]}>Mật khẩu</Text>
            <View
              style={[
                s.inputRow,
                {
                  backgroundColor: isDark ? colors.subtle : '#FFFFFF',
                  borderColor: focusedField === 'password' ? colors.primary : colors.border,
                },
              ]}
            >
              <Icon
                name="lock"
                size={17}
                color={focusedField === 'password' ? colors.primary : colors.muted}
              />
              <TextInput
                ref={passwordInputRef}
                nativeID="login-password"
                style={[s.input, { color: colors.text }]}
                value={password}
                onChangeText={setPassword}
                onFocus={() => setFocusedField('password')}
                onBlur={() => setFocusedField(null)}
                placeholder="Nhập mật khẩu"
                placeholderTextColor={colors.muted}
                secureTextEntry={!showPw}
                autoComplete="current-password"
                textContentType="password"
                returnKeyType="done"
                onSubmitEditing={() => void handleLogin()}
                accessibilityLabel="Mật khẩu"
              />
              <TouchableOpacity
                onPress={() => setShowPw((prev) => !prev)}
                hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                accessibilityRole="button"
                accessibilityLabel={showPw ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
              >
                <Icon name={showPw ? 'eye-off' : 'eye'} size={17} color={colors.muted} />
              </TouchableOpacity>
            </View>

            <TouchableOpacity
              style={s.forgotBtn}
              onPress={() => {
                setRecoveryEmail(email.trim());
                setRecoveryStep('forgot');
                setRecoveryOpen(true);
              }}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              accessibilityRole="button"
              accessibilityLabel="Quên mật khẩu"
            >
              <Text style={[s.forgotText, { color: colors.primaryText }]}>Quên mật khẩu?</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                s.loginBtn,
                { backgroundColor: colors.primary },
                isSubmitting && s.disabled,
              ]}
              activeOpacity={0.85}
              disabled={isSubmitting}
              onPress={() => void handleLogin()}
              accessibilityRole="button"
              accessibilityLabel="Đăng nhập"
            >
              {isSubmitting ? (
                <ActivityIndicator color="#FFFFFF" />
              ) : (
                <Text style={s.loginText}>Đăng nhập</Text>
              )}
            </TouchableOpacity>
          </View>

          <View style={s.footnoteRow}>
            <TouchableOpacity onPress={() => setLegalDoc('terms')} accessibilityRole="link">
              <Text style={[s.fnLink, { color: colors.muted }]}>Điều khoản sử dụng</Text>
            </TouchableOpacity>
            <Text style={[s.fnDot, { color: colors.muted }]}>•</Text>
            <TouchableOpacity onPress={() => setLegalDoc('privacy')} accessibilityRole="link">
              <Text style={[s.fnLink, { color: colors.muted }]}>Chính sách bảo mật</Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>

      {/* Forgot / Reset Password Modal */}
      <Modal
        visible={recoveryOpen}
        transparent
        animationType="slide"
        onRequestClose={() => setRecoveryOpen(false)}
      >
        <KeyboardAvoidingView
          style={[s.modalOverlay, { backgroundColor: colors.overlay }]}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
          <View style={[s.modalSheet, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <Text style={[s.modalTitle, { color: colors.text }]}>
              {recoveryStep === 'forgot' ? 'Quên mật khẩu' : 'Đặt lại mật khẩu mới'}
            </Text>
            <Text style={[s.modalDesc, { color: colors.textSecondary }]}>
              {recoveryStep === 'forgot'
                ? 'Nhập email tài khoản để gửi yêu cầu nhận mã đặt lại mật khẩu.'
                : 'Nhập mã xác nhận đã nhận và mật khẩu mới.'}
            </Text>

            {recoveryStep === 'forgot' ? (
              <>
                <Text style={[s.label, { color: colors.text }]}>Email</Text>
                <TextInput
                  style={[
                    s.modalInput,
                    { backgroundColor: colors.subtle, borderColor: colors.border, color: colors.text },
                  ]}
                  value={recoveryEmail}
                  onChangeText={setRecoveryEmail}
                  placeholder="ban@example.com"
                  placeholderTextColor={colors.muted}
                  autoCapitalize="none"
                  keyboardType="email-address"
                />
              </>
            ) : (
              <>
                <Text style={[s.label, { color: colors.text }]}>Mã đặt lại mật khẩu</Text>
                <TextInput
                  style={[
                    s.modalInput,
                    { backgroundColor: colors.subtle, borderColor: colors.border, color: colors.text },
                  ]}
                  value={resetToken}
                  onChangeText={setResetToken}
                  placeholder="Dán mã token..."
                  placeholderTextColor={colors.muted}
                  autoCapitalize="none"
                />
                <Text style={[s.label, { color: colors.text }]}>Mật khẩu mới</Text>
                <TextInput
                  style={[
                    s.modalInput,
                    { backgroundColor: colors.subtle, borderColor: colors.border, color: colors.text },
                  ]}
                  value={newPassword}
                  onChangeText={setNewPassword}
                  placeholder="≥ 8 ký tự, chữ hoa, số, ký tự đặc biệt"
                  placeholderTextColor={colors.muted}
                  secureTextEntry
                />
              </>
            )}

            <View style={s.modalActions}>
              <TouchableOpacity
                style={[s.cancelBtn, { borderColor: colors.border }]}
                onPress={() => setRecoveryOpen(false)}
              >
                <Text style={[s.cancelText, { color: colors.text }]}>Đóng</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[s.confirmBtn, { backgroundColor: colors.primary }]}
                disabled={recoveryLoading}
                onPress={() =>
                  void (recoveryStep === 'forgot' ? handleSendForgot() : handleConfirmReset())
                }
              >
                {recoveryLoading ? (
                  <ActivityIndicator color="#FFFFFF" />
                ) : (
                  <Text style={s.confirmText}>
                    {recoveryStep === 'forgot' ? 'Gửi mã' : 'Đặt lại'}
                  </Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      <LegalModal docType={legalDoc} onClose={() => setLegalDoc(null)} />
    </View>
  );
};

const s = StyleSheet.create({
  container: { flex: 1 },
  scroll: {
    flexGrow: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 18,
  },
  topBar: {
    width: '100%',
    maxWidth: 400,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 18,
  },
  brandRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  brandMark: {
    width: 38,
    height: 38,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  brandName: { fontSize: 17, fontWeight: '800', letterSpacing: -0.3 },
  brandSub: { fontSize: 11, fontWeight: '500' },
  themeBtn: {
    width: 38,
    height: 38,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  intro: {
    width: '100%',
    maxWidth: 400,
    marginBottom: 16,
  },
  headline: { fontSize: 22, fontWeight: '700', letterSpacing: -0.3 },
  subline: { fontSize: 13, lineHeight: 19, marginTop: 4 },
  card: {
    width: '100%',
    maxWidth: 400,
    borderRadius: 16,
    borderWidth: 1,
    padding: 20,
  },
  tabTrack: {
    flexDirection: 'row',
    borderWidth: 1,
    borderRadius: 12,
    padding: 3,
    marginBottom: 18,
  },
  tabBtn: {
    flex: 1,
    height: 36,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tabTextActive: { fontSize: 13, fontWeight: '600' },
  tabText: { fontSize: 13, fontWeight: '500' },
  label: { fontSize: 12, fontWeight: '600', marginBottom: 6 },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 12,
    height: 46,
    marginBottom: 14,
    gap: 8,
  },
  input: { flex: 1, fontSize: 14 },
  forgotBtn: { alignSelf: 'flex-end', marginBottom: 18 },
  forgotText: { fontSize: 12, fontWeight: '600' },
  loginBtn: {
    borderRadius: 12,
    height: 46,
    alignItems: 'center',
    justifyContent: 'center',
  },
  disabled: { opacity: 0.7 },
  loginText: { color: '#FFFFFF', fontSize: 15, fontWeight: '600' },
  footnoteRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    marginTop: 20,
  },
  fnLink: { fontSize: 12 },
  fnDot: { fontSize: 12 },
  modalOverlay: { flex: 1, justifyContent: 'flex-end' },
  modalSheet: {
    borderTopLeftRadius: 22,
    borderTopRightRadius: 22,
    borderWidth: 1,
    padding: 20,
    paddingBottom: 32,
  },
  modalTitle: { fontSize: 18, fontWeight: '800', marginBottom: 4 },
  modalDesc: { fontSize: 12, lineHeight: 18, marginBottom: 14 },
  modalInput: {
    borderWidth: 1,
    borderRadius: RADII.input,
    paddingHorizontal: 14,
    height: 46,
    fontSize: 14,
    marginBottom: 12,
  },
  modalActions: { flexDirection: 'row', gap: 10, marginTop: 6 },
  cancelBtn: {
    flex: 1,
    height: 44,
    borderRadius: RADII.button,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cancelText: { fontWeight: '700', fontSize: 14 },
  confirmBtn: {
    flex: 1,
    height: 44,
    borderRadius: RADII.button,
    alignItems: 'center',
    justifyContent: 'center',
  },
  confirmText: { color: '#FFFFFF', fontWeight: '700', fontSize: 14 },
});
