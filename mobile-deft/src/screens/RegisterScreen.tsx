/**
 * RegisterScreen — Modern Student Fintech redesign (zero stock photos),
 * segmented tabs, strong 4-rule password checklist, required Terms/Privacy consent.
 */
import React, { useRef, useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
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
import { extractApiErrorMessage, getPasswordChecks } from '../api/mappers';

export const RegisterScreen = ({ navigation }: any) => {
  const { register, isSubmitting } = useAuth();
  const { colors, isDark, toggleTheme } = useTheme();
  const insets = useSafeAreaInsets();
  const { toast, showToast } = useToast();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPw, setConfirmPw] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [legalDoc, setLegalDoc] = useState<LegalDocType>(null);
  const emailRef = useRef<TextInput>(null);
  const passwordRef = useRef<TextInput>(null);
  const confirmPwRef = useRef<TextInput>(null);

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
    const trimmedEmail = email.trim().toLowerCase();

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
          {/* Top Bar */}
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
              style={[s.themeBtn, { backgroundColor: colors.card, borderColor: colors.border }]}
              onPress={() => void toggleTheme()}
              accessibilityRole="button"
              accessibilityLabel={isDark ? 'Chuyển sang giao diện Sáng' : 'Chuyển sang giao diện Tối'}
            >
              <Icon name={isDark ? 'sun' : 'moon'} size={17} color={colors.textSecondary} />
            </TouchableOpacity>
          </View>

          <View style={s.intro}>
            <Text style={[s.headline, { color: colors.text }]}>Tạo tài khoản</Text>
            <Text style={[s.subline, { color: colors.textSecondary }]}>
              Quản lý chi tiêu và ngân sách cá nhân.
            </Text>
          </View>

          <View
            style={[
              s.card,
              !isDark && SHADOWS.card,
              { backgroundColor: colors.card, borderColor: colors.border },
            ]}
          >
            {/* Segmented Mode Tabs */}
            <View
              style={[
                s.tabTrack,
                { backgroundColor: colors.subtle, borderColor: colors.border },
              ]}
            >
              <TouchableOpacity
                style={s.tabBtn}
                onPress={() => navigation.navigate('Login')}
                accessibilityRole="tab"
                accessibilityState={{ selected: false }}
              >
                <Text style={[s.tabText, { color: colors.textSecondary }]}>Đăng nhập</Text>
              </TouchableOpacity>
              <View
                style={[
                  s.tabBtn,
                  { backgroundColor: colors.card },
                  !isDark && SHADOWS.card,
                ]}
              >
                <Text style={[s.tabTextActive, { color: colors.primaryText }]}>Đăng ký</Text>
              </View>
            </View>

            <InputField
              nativeID="register-name"
              label="Tên hiển thị"
              icon="user"
              value={name}
              onChange={setName}
              placeholder="Ví dụ: Nguyễn Minh An"
              autoCapitalize="words"
              autoComplete="name"
              textContentType="name"
              returnKeyType="next"
              onSubmitEditing={() => emailRef.current?.focus()}
            />
            <InputField
              inputRef={emailRef}
              nativeID="register-email"
              label="Email"
              icon="mail"
              value={email}
              onChange={setEmail}
              placeholder="email@example.com"
              keyboardType="email-address"
              autoComplete="email"
              textContentType="emailAddress"
              returnKeyType="next"
              onSubmitEditing={() => passwordRef.current?.focus()}
            />
            <InputField
              inputRef={passwordRef}
              nativeID="register-password"
              label="Mật khẩu"
              icon="lock"
              value={password}
              onChange={setPassword}
              placeholder="Tối thiểu 8 ký tự"
              secure={!showPw}
              onToggle={() => setShowPw((prev) => !prev)}
              showToggle
              autoComplete="new-password"
              textContentType="newPassword"
              returnKeyType="next"
              onSubmitEditing={() => confirmPwRef.current?.focus()}
            />

            {password.length > 0 ? (
              <>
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
                <Text style={[s.strengthLabel, { color: strengthColors[checks.score] }]}>
                  Độ mạnh: {strengthLabels[checks.score]}
                </Text>
                <View style={s.rulesGrid}>
                  <PasswordRule met={checks.minLength} label="Tối thiểu 8 ký tự" />
                  <PasswordRule met={checks.hasUpper} label="Có chữ hoa (A-Z)" />
                  <PasswordRule met={checks.hasDigit} label="Có chữ số (0-9)" />
                  <PasswordRule met={checks.hasSpecial} label="Có ký tự đặc biệt (!@#$...)" />
                </View>
              </>
            ) : null}

            <InputField
              inputRef={confirmPwRef}
              nativeID="register-confirm-password"
              label="Xác nhận mật khẩu"
              icon="rotate-ccw"
              value={confirmPw}
              onChange={setConfirmPw}
              placeholder="Nhập lại mật khẩu"
              secure={!showPw}
              autoComplete="new-password"
              textContentType="newPassword"
              returnKeyType="done"
              onSubmitEditing={() => void handleRegister()}
            />

            <View style={s.consentRow}>
              <TouchableOpacity
                style={[
                  s.checkbox,
                  {
                    borderColor: acceptedTerms ? colors.primary : colors.border,
                    backgroundColor: acceptedTerms ? colors.primary : colors.subtle,
                  },
                ]}
                onPress={() => setAcceptedTerms((prev) => !prev)}
                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                accessibilityRole="checkbox"
                accessibilityState={{ checked: acceptedTerms }}
                accessibilityLabel="Đồng ý Điều khoản sử dụng và Chính sách bảo mật"
              >
                {acceptedTerms ? (
                  <Icon name="check" size={14} color="#FFFFFF" strokeWidth={2.5} />
                ) : null}
              </TouchableOpacity>
              <Text style={[s.consentText, { color: colors.textSecondary }]}>
                Tôi đồng ý với{' '}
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
              onPress={() => void handleRegister()}
              accessibilityRole="button"
              accessibilityLabel="Đăng ký tài khoản"
              accessibilityState={{ disabled: isSubmitting || !acceptedTerms }}
            >
              {isSubmitting ? (
                <ActivityIndicator color="#FFFFFF" />
              ) : (
                <>
                  <Text style={s.regBtnText}>Tạo tài khoản</Text>
                  <Icon name="arrow-right" size={18} color="#FFFFFF" />
                </>
              )}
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
  inputRef,
  nativeID,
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
  autoComplete,
  textContentType,
  returnKeyType,
  onSubmitEditing,
}: any) {
  const { colors, isDark } = useTheme();
  const [focused, setFocused] = useState(false);
  return (
    <>
      <Text style={[s.inputLabel, { color: colors.text }]}>{label}</Text>
      <View
        style={[
          s.inputRow,
          {
            backgroundColor: isDark ? colors.subtle : '#FFFFFF',
            borderColor: focused ? colors.primary : colors.border,
          },
        ]}
      >
        <Icon name={icon} size={17} color={focused ? colors.primary : colors.muted} />
        <TextInput
          ref={inputRef}
          nativeID={nativeID}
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
          autoComplete={autoComplete}
          textContentType={textContentType}
          returnKeyType={returnKeyType}
          onSubmitEditing={onSubmitEditing}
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
            <Icon name={secure ? 'eye' : 'eye-off'} size={17} color={colors.muted} />
          </TouchableOpacity>
        ) : null}
      </View>
    </>
  );
}

const s = StyleSheet.create({
  container: { flex: 1 },
  scroll: { flexGrow: 1, alignItems: 'center', paddingHorizontal: 18 },
  topBar: {
    width: '100%',
    maxWidth: 400,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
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
  intro: { width: '100%', maxWidth: 400, marginBottom: 14 },
  headline: { fontSize: 22, fontWeight: '700', letterSpacing: -0.3 },
  subline: { fontSize: 13, lineHeight: 18, marginTop: 4 },
  card: {
    width: '100%',
    maxWidth: 400,
    borderRadius: 16,
    borderWidth: 1,
    padding: 20,
    marginBottom: 20,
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
    borderRadius: RADII.button + 2,
    height: 48,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginTop: 4,
  },
  disabled: { opacity: 0.65 },
  regBtnText: { color: '#FFFFFF', fontSize: 15, fontWeight: '700' },
});
