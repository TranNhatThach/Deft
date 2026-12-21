/**
 * LoginScreen — Honest, accessible Plane-grade login screen with Dark Mode parity.
 */
import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Alert,
  Image,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { useToast } from '../hooks/useToast';
import { Icon } from '../components/Icon';
import { Toast } from '../components/Toast';
import { LegalModal, LegalDocType } from '../components/LegalModal';
import { RADII, SHADOWS } from '../constants/theme';
import { extractApiErrorMessage } from '../api/mappers';

const AUTH_HERO_IMAGE = require('../../assets/auth-hero.jpg');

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

  const handleLogin = async () => {
    const trimmedEmail = email.trim();
    if (!trimmedEmail || !password) {
      showToast('Vui lòng nhập đầy đủ email và mật khẩu.', 'error');
      return;
    }
    try {
      await login({ email: trimmedEmail, password });
    } catch (err) {
      showToast(extractApiErrorMessage(err, 'Đăng nhập thất bại. Vui lòng thử lại.'), 'error');
    }
  };

  const handleForgotPassword = () => {
    Alert.alert(
      'Quên mật khẩu',
      'Trong phiên bản MVP hiện tại, vui lòng liên hệ quản trị viên hệ thống hoặc gửi yêu cầu tới email hỗ trợ (support@deftfinance.local) từ địa chỉ email đã đăng ký để được hỗ trợ đặt lại mật khẩu.',
      [{ text: 'Đã hiểu' }],
    );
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
            { paddingTop: insets.top + 20, paddingBottom: insets.bottom + 24 },
          ]}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View
            style={[
              s.card,
              !isDark && SHADOWS.elevated,
              { backgroundColor: colors.card, borderColor: colors.border },
            ]}
          >
            <View style={[s.heroWrap, { borderBottomColor: colors.border }]}>
              <Image
                source={AUTH_HERO_IMAGE}
                style={s.heroImg}
                resizeMode="cover"
                accessibilityIgnoresInvertColors
              />
              <View style={s.heroScrim} />
              <View style={s.heroTopRow}>
                <View style={[s.heroBrandPill, { backgroundColor: colors.primary }]}>
                  <Icon name="landmark" size={14} color="#FFFFFF" />
                  <Text style={s.heroBrandText}>DEFT</Text>
                </View>
                <TouchableOpacity
                  style={s.themeToggleBtn}
                  onPress={() => void toggleTheme()}
                  hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                  accessibilityRole="button"
                  accessibilityLabel={isDark ? 'Chuyển sang giao diện Sáng' : 'Chuyển sang giao diện Tối'}
                >
                  <Icon name={isDark ? 'sun' : 'moon'} size={15} color="#FFFFFF" />
                </TouchableOpacity>
              </View>
              <View style={s.heroBottomText}>
                <Text style={s.heroTitle}>Deft Finance</Text>
                <Text style={s.heroSub}>Kỷ luật tài chính, rõ ràng từng kỳ</Text>
              </View>
            </View>

            <View style={s.formBody}>
              <View style={s.featureRow}>
                <View style={[s.featureChip, { backgroundColor: colors.subtle, borderColor: colors.border }]}>
                  <Icon name="pie-chart" size={12} color={colors.safe} />
                  <Text style={[s.featureChipText, { color: colors.textSecondary }]}>Ngân sách</Text>
                </View>
                <View style={[s.featureChip, { backgroundColor: colors.subtle, borderColor: colors.border }]}>
                  <Icon name="bell" size={12} color={colors.warning} />
                  <Text style={[s.featureChipText, { color: colors.textSecondary }]}>Cảnh báo</Text>
                </View>
                <View style={[s.featureChip, { backgroundColor: colors.subtle, borderColor: colors.border }]}>
                  <Icon name="target" size={12} color={colors.text} />
                  <Text style={[s.featureChipText, { color: colors.textSecondary }]}>Tiết kiệm</Text>
                </View>
              </View>

              <Text style={[s.label, { color: colors.text }]}>Email</Text>
            <View
              style={[
                s.inputRow,
                {
                  backgroundColor: colors.inputBg,
                  borderColor: focusedField === 'email' ? colors.primary : colors.border,
                },
              ]}
            >
              <Icon
                name="mail"
                size={18}
                color={focusedField === 'email' ? colors.primary : colors.muted}
              />
              <TextInput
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
                accessibilityLabel="Email đăng nhập"
              />
            </View>

            <Text style={[s.label, { color: colors.text }]}>Mật khẩu</Text>
            <View
              style={[
                s.inputRow,
                {
                  backgroundColor: colors.inputBg,
                  borderColor: focusedField === 'password' ? colors.primary : colors.border,
                },
              ]}
            >
              <Icon
                name="lock"
                size={18}
                color={focusedField === 'password' ? colors.primary : colors.muted}
              />
              <TextInput
                style={[s.input, { color: colors.text }]}
                value={password}
                onChangeText={setPassword}
                onFocus={() => setFocusedField('password')}
                onBlur={() => setFocusedField(null)}
                placeholder="Nhập mật khẩu"
                placeholderTextColor={colors.muted}
                secureTextEntry={!showPw}
                accessibilityLabel="Mật khẩu"
              />
              <TouchableOpacity
                onPress={() => setShowPw((prev) => !prev)}
                hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                accessibilityRole="button"
                accessibilityLabel={showPw ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
              >
                <Icon name={showPw ? 'eye-off' : 'eye'} size={18} color={colors.muted} />
              </TouchableOpacity>
            </View>

            <TouchableOpacity
              style={s.forgotBtn}
              onPress={handleForgotPassword}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              accessibilityRole="button"
              accessibilityLabel="Quên mật khẩu"
            >
              <Text style={[s.forgotText, { color: colors.primaryText }]}>Quên mật khẩu?</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                s.loginBtn,
                !isDark && SHADOWS.primaryButton,
                { backgroundColor: colors.primary },
                isSubmitting && s.disabled,
              ]}
              activeOpacity={0.85}
              disabled={isSubmitting}
              onPress={handleLogin}
              accessibilityRole="button"
              accessibilityLabel="Đăng nhập"
            >
              {isSubmitting ? (
                <ActivityIndicator color="#FFFFFF" />
              ) : (
                <>
                  <Text style={s.loginText}>Đăng nhập</Text>
                  <Icon name="arrow-right" size={18} color="#FFFFFF" />
                </>
              )}
            </TouchableOpacity>

            <View style={s.signupRow}>
              <Text style={[s.signupPrompt, { color: colors.muted }]}>Chưa có tài khoản? </Text>
              <TouchableOpacity
                onPress={() => navigation.navigate('Register')}
                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                accessibilityRole="button"
                accessibilityLabel="Chuyển tới màn hình đăng ký"
              >
                <Text style={[s.signupLink, { color: colors.primaryText }]}>Đăng ký</Text>
              </TouchableOpacity>
            </View>
            </View>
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
  card: {
    width: '100%',
    maxWidth: 420,
    borderRadius: RADII.card + 4,
    borderWidth: 1,
    overflow: 'hidden',
  },
  heroWrap: {
    width: '100%',
    height: 176,
    position: 'relative',
    borderBottomWidth: 1,
    justifyContent: 'space-between',
    padding: 16,
  },
  heroImg: {
    ...StyleSheet.absoluteFillObject,
    width: '100%',
    height: '100%',
  },
  heroScrim: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(15, 23, 42, 0.72)',
  },
  heroTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    zIndex: 2,
  },
  heroBrandPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
  },
  heroBrandText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.8,
  },
  themeToggleBtn: {
    width: 32,
    height: 32,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(15, 23, 42, 0.58)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.18)',
  },
  heroBottomText: {
    zIndex: 2,
  },
  heroTitle: {
    color: '#FFFFFF',
    fontSize: 22,
    fontWeight: '800',
    letterSpacing: -0.3,
  },
  heroSub: {
    color: 'rgba(244, 244, 245, 0.9)',
    fontSize: 13,
    marginTop: 2,
  },
  formBody: {
    padding: 22,
  },
  featureRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 18,
  },
  featureChip: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    paddingVertical: 7,
    paddingHorizontal: 8,
    borderRadius: 10,
    borderWidth: 1,
  },
  featureChipText: {
    fontSize: 11,
    fontWeight: '600',
  },
  label: { fontSize: 12, fontWeight: '600', marginBottom: 6 },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: RADII.input,
    paddingHorizontal: 12,
    height: 46,
    marginBottom: 14,
    gap: 8,
  },
  input: { flex: 1, fontSize: 14 },
  forgotBtn: { alignSelf: 'flex-end', marginBottom: 20 },
  forgotText: { fontSize: 12, fontWeight: '600' },
  loginBtn: {
    borderRadius: RADII.button,
    height: 48,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginBottom: 20,
  },
  disabled: { opacity: 0.7 },
  loginText: { color: '#FFFFFF', fontSize: 15, fontWeight: '700' },
  signupRow: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center' },
  signupPrompt: { fontSize: 13 },
  signupLink: { fontSize: 13, fontWeight: '700' },
  footnoteRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    marginTop: 20,
  },
  fnLink: { fontSize: 12, textDecorationLine: 'underline' },
  fnDot: { fontSize: 12 },
});
