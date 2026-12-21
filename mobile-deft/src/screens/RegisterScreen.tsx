/**
 * RegisterScreen — Strong 4-rule password checklist + required Terms/Privacy consent.
 */
import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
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
import { extractApiErrorMessage, getPasswordChecks } from '../api/mappers';

const AUTH_HERO_IMAGE = require('../../assets/auth-hero.jpg');

export const RegisterScreen = ({ navigation }: any) => {
  const { register, isSubmitting } = useAuth();
  const { colors, isDark } = useTheme();
  const insets = useSafeAreaInsets();
  const { toast, showToast } = useToast();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPw, setConfirmPw] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [legalDoc, setLegalDoc] = useState<LegalDocType>(null);

  const checks = getPasswordChecks(password);
  const strengthLabels = ['', 'Yếu', 'Trung bình', 'Khá mạnh', 'Mạnh'];
  const strengthColors = [
    colors.border,
    colors.overBudget,
    colors.warning,
    colors.attention,
    colors.safe,
  ];

  const handleRegister = async () => {
    const trimmedName = name.trim();
    const trimmedEmail = email.trim();

    if (!trimmedName || !trimmedEmail || !password || !confirmPw) {
      showToast('Vui lòng điền đầy đủ thông tin đăng ký.', 'error');
      return;
    }
    if (trimmedName.length < 2) {
      showToast('Tên hiển thị cần tối thiểu 2 ký tự.', 'error');
      return;
    }
    if (!checks.isStrong) {
      showToast(
        'Mật khẩu cần 8–128 ký tự, gồm chữ hoa, chữ số và ký tự đặc biệt.',
        'error',
      );
      return;
    }
    if (password !== confirmPw) {
      showToast('Mật khẩu xác nhận không trùng khớp.', 'error');
      return;
    }
    if (!acceptedTerms) {
      showToast('Vui lòng đồng ý với Điều khoản sử dụng và Chính sách bảo mật.', 'error');
      return;
    }

    try {
      await register({
        display_name: trimmedName,
        email: trimmedEmail,
        password,
        accepted_terms: true,
      });
    } catch (err) {
      showToast(extractApiErrorMessage(err, 'Đăng ký thất bại. Vui lòng thử lại.'), 'error');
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
            { paddingTop: insets.top + 16, paddingBottom: insets.bottom + 32 },
          ]}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View style={[s.heroBanner, { borderColor: colors.border }]}>
            <Image
              source={AUTH_HERO_IMAGE}
              style={s.heroImg}
              resizeMode="cover"
              accessibilityIgnoresInvertColors
            />
            <View style={s.heroScrim} />
            <TouchableOpacity
              style={s.backBtn}
              onPress={() => navigation.goBack()}
              accessibilityRole="button"
              accessibilityLabel="Quay lại đăng nhập"
            >
              <Icon name="arrow-left" size={18} color="#FFFFFF" />
            </TouchableOpacity>
            <View style={s.heroTextWrap}>
              <Text style={s.heroTitle}>Tạo tài khoản mới</Text>
              <Text style={s.heroSub}>Quản lý ngân sách rõ ràng cùng Deft Finance</Text>
            </View>
          </View>

          <View
            style={[
              s.card,
              !isDark && SHADOWS.elevated,
              { backgroundColor: colors.card, borderColor: colors.border },
            ]}
          >
            <InputField
              label="Tên hiển thị"
              icon="user"
              value={name}
              onChange={setName}
              placeholder="Ví dụ: Nguyễn Minh An"
              autoCapitalize="words"
            />
            <InputField
              label="Email"
              icon="mail"
              value={email}
              onChange={setEmail}
              placeholder="email@example.com"
              keyboardType="email-address"
            />
            <InputField
              label="Mật khẩu"
              icon="lock"
              value={password}
              onChange={setPassword}
              placeholder="Tối thiểu 8 ký tự"
              secure={!showPw}
              onToggle={() => setShowPw((prev) => !prev)}
              showToggle
            />

            <View style={s.strengthRow}>
              {[0, 1, 2, 3].map((i) => (
                <View
                  key={i}
                  style={[
                    s.strengthSeg,
                    {
                      backgroundColor:
                        i < checks.score ? strengthColors[checks.score] : colors.border,
                    },
                  ]}
                />
              ))}
            </View>
            {checks.score > 0 ? (
              <Text style={[s.strengthLabel, { color: strengthColors[checks.score] }]}>
                Độ mạnh: {strengthLabels[checks.score]}
              </Text>
            ) : null}

            <View style={s.rulesGrid}>
              <PasswordRule met={checks.minLength} label="Tối thiểu 8 ký tự" />
              <PasswordRule met={checks.hasUpper} label="Có chữ hoa (A-Z)" />
              <PasswordRule met={checks.hasDigit} label="Có chữ số (0-9)" />
              <PasswordRule met={checks.hasSpecial} label="Có ký tự đặc biệt (!@#$...)" />
            </View>

            <InputField
              label="Xác nhận mật khẩu"
              icon="rotate-ccw"
              value={confirmPw}
              onChange={setConfirmPw}
              placeholder="Nhập lại mật khẩu"
              secure={!showPw}
            />

            <View style={s.consentRow}>
              <TouchableOpacity
                style={[
                  s.checkbox,
                  {
                    borderColor: acceptedTerms ? colors.primary : colors.border,
                    backgroundColor: acceptedTerms ? colors.primary : colors.inputBg,
                  },
                ]}
                onPress={() => setAcceptedTerms((prev) => !prev)}
                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                accessibilityRole="checkbox"
                accessibilityState={{ checked: acceptedTerms }}
                accessibilityLabel="Đồng ý Điều khoản sử dụng và Chính sách bảo mật"
              >
                {acceptedTerms ? <Icon name="check" size={14} color="#FFFFFF" strokeWidth={2.5} /> : null}
              </TouchableOpacity>
              <Text style={[s.consentText, { color: colors.textSecondary }]}>
                Tôi đã đọc và đồng ý với{' '}
                <Text
                  style={[s.consentLink, { color: colors.primaryText }]}
                  onPress={() => setLegalDoc('terms')}
                >
                  Điều khoản sử dụng
                </Text>{' '}
                và{' '}
                <Text
                  style={[s.consentLink, { color: colors.primaryText }]}
                  onPress={() => setLegalDoc('privacy')}
                >
                  Chính sách bảo mật
                </Text>
                .
              </Text>
            </View>

            <TouchableOpacity
              style={[
                s.regBtn,
                !isDark && SHADOWS.primaryButton,
                { backgroundColor: colors.primary },
                (isSubmitting || !acceptedTerms) && s.disabled,
              ]}
              activeOpacity={0.85}
              disabled={isSubmitting}
              onPress={handleRegister}
              accessibilityRole="button"
              accessibilityLabel="Đăng ký tài khoản"
            >
              {isSubmitting ? (
                <ActivityIndicator color="#FFFFFF" />
              ) : (
                <>
                  <Text style={s.regBtnText}>Đăng ký</Text>
                  <Icon name="arrow-right" size={18} color="#FFFFFF" />
                </>
              )}
            </TouchableOpacity>
          </View>

          <View style={s.loginRow}>
            <Text style={[s.loginPrompt, { color: colors.muted }]}>Đã có tài khoản? </Text>
            <TouchableOpacity
              onPress={() => navigation.navigate('Login')}
              accessibilityRole="button"
              accessibilityLabel="Chuyển tới đăng nhập"
            >
              <Text style={[s.loginLink, { color: colors.primaryText }]}>Đăng nhập</Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>

      <LegalModal docType={legalDoc} onClose={() => setLegalDoc(null)} />
    </View>
  );
};

function PasswordRule({ met, label }: { met: boolean; label: string }) {
  const { colors } = useTheme();
  return (
    <View style={s.ruleRow}>
      <Icon
        name={met ? 'check-circle-2' : 'circle'}
        size={13}
        color={met ? colors.safe : colors.muted}
      />
      <Text style={[s.ruleText, { color: met ? colors.safe : colors.muted }]}>{label}</Text>
    </View>
  );
}

function InputField({
  label,
  icon,
  value,
  onChange,
  placeholder,
  keyboardType,
  secure,
  showToggle,
  onToggle,
  autoCapitalize = 'none',
}: any) {
  const { colors } = useTheme();
  const [focused, setFocused] = useState(false);
  return (
    <>
      <Text style={[s.inputLabel, { color: colors.text }]}>{label}</Text>
      <View
        style={[
          s.inputRow,
          {
            backgroundColor: colors.inputBg,
            borderColor: focused ? colors.primary : colors.border,
          },
        ]}
      >
        <Icon name={icon} size={18} color={focused ? colors.primary : colors.muted} />
        <TextInput
          style={[s.textInput, { color: colors.text }]}
          value={value}
          onChangeText={onChange}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          placeholder={placeholder}
          placeholderTextColor={colors.muted}
          keyboardType={keyboardType}
          autoCapitalize={autoCapitalize}
          autoCorrect={false}
          secureTextEntry={secure}
          accessibilityLabel={label}
        />
        {showToggle ? (
          <TouchableOpacity
            onPress={onToggle}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
            accessibilityRole="button"
            accessibilityLabel={secure ? 'Hiện mật khẩu' : 'Ẩn mật khẩu'}
          >
            <Icon name={secure ? 'eye' : 'eye-off'} size={18} color={colors.muted} />
          </TouchableOpacity>
        ) : null}
      </View>
    </>
  );
}

const s = StyleSheet.create({
  container: { flex: 1 },
  scroll: { paddingHorizontal: 18 },
  heroBanner: {
    height: 132,
    borderRadius: RADII.card + 2,
    borderWidth: 1,
    overflow: 'hidden',
    position: 'relative',
    justifyContent: 'space-between',
    padding: 14,
    marginBottom: 16,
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
  backBtn: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: 'rgba(15, 23, 42, 0.62)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.18)',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 2,
  },
  heroTextWrap: { zIndex: 2 },
  heroTitle: { color: '#FFFFFF', fontSize: 20, fontWeight: '800', letterSpacing: -0.2 },
  heroSub: { color: 'rgba(244, 244, 245, 0.9)', fontSize: 12, marginTop: 2 },
  card: {
    borderRadius: RADII.card + 2,
    borderWidth: 1,
    padding: 20,
    marginBottom: 20,
  },
  inputLabel: { fontSize: 12, fontWeight: '600', marginBottom: 6 },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: RADII.input,
    paddingHorizontal: 12,
    height: 46,
    marginBottom: 12,
    gap: 8,
  },
  textInput: { flex: 1, fontSize: 14 },
  strengthRow: { flexDirection: 'row', gap: 6, marginBottom: 6 },
  strengthSeg: { flex: 1, height: 4, borderRadius: 2 },
  strengthLabel: { fontSize: 11, fontWeight: '700', marginBottom: 6 },
  rulesGrid: { gap: 4, marginBottom: 14 },
  ruleRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  ruleText: { fontSize: 12 },
  consentRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    marginTop: 4,
    marginBottom: 14,
  },
  checkbox: {
    width: 20,
    height: 20,
    borderRadius: 6,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 1,
  },
  consentText: { flex: 1, fontSize: 12, lineHeight: 18 },
  consentLink: { fontWeight: '700', textDecorationLine: 'underline' },
  regBtn: {
    borderRadius: RADII.button,
    height: 48,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginTop: 4,
  },
  disabled: { opacity: 0.65 },
  regBtnText: { color: '#FFFFFF', fontSize: 15, fontWeight: '700' },
  loginRow: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center' },
  loginPrompt: { fontSize: 13 },
  loginLink: { fontSize: 13, fontWeight: '700' },
});
