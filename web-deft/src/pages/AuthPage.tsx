import React, { useState } from 'react';
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom';
import { authApi } from '@/api/services';
import { useAuth } from '@/contexts/AuthContext';
import { useTheme } from '@/contexts/ThemeContext';
import { useToast } from '@/contexts/ToastContext';
import { extractApiError, isPasswordStrong } from '@/utils/format';
import { BrandMark } from '@/components/BrandMark';
import { CookieNotice } from '@/components/CookieNotice';
import { Icon } from '@/components/Icon';
import { LegalModal } from '@/components/LegalModals';
import { PasswordStrengthChecklist } from '@/components/PasswordStrengthChecklist';
import { TurnstileSlot } from '@/components/TurnstileSlot';
import { Button, Input } from '@/components/ui';

interface AuthPageProps {
  mode: 'login' | 'register';
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const AuthPage: React.FC<AuthPageProps> = ({ mode }) => {
  const { user, login, register } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  const isRegister = mode === 'register';
  const initialResetToken = searchParams.get('reset_token') ?? '';
  const [recoveryMode, setRecoveryMode] = useState<'none' | 'forgot' | 'reset'>(() =>
    !isRegister && initialResetToken ? 'reset' : 'none',
  );
  const [resetToken, setResetToken] = useState<string>(initialResetToken);
  const [devResetToken, setDevResetToken] = useState<string>('');
  const [displayName, setDisplayName] = useState<string>('');
  const [email, setEmail] = useState<string>('');
  const [password, setPassword] = useState<string>('');
  const [showPassword, setShowPassword] = useState<boolean>(false);
  const [acceptedTerms, setAcceptedTerms] = useState<boolean>(false);
  const [turnstileToken, setTurnstileToken] = useState<string | undefined>(undefined);
  const [turnstileResetKey, setTurnstileResetKey] = useState<number>(0);
  const [legalDoc, setLegalDoc] = useState<'privacy' | 'terms' | 'cookies' | null>(null);

  const [touched, setTouched] = useState<{
    displayName: boolean;
    email: boolean;
    password: boolean;
  }>({ displayName: false, email: false, password: false });
  const [submittedOnce, setSubmittedOnce] = useState<boolean>(false);
  const [error, setError] = useState<string>('');
  const [successMessage, setSuccessMessage] = useState<string>('');
  const [submitting, setSubmitting] = useState<boolean>(false);

  if (user) {
    return <Navigate to="/" replace />;
  }

  const normalizedEmail = email.trim().toLowerCase();
  const displayNameTrimmed = displayName.trim();

  const displayNameError =
    isRegister && (touched.displayName || submittedOnce) && displayNameTrimmed.length < 2
      ? 'Tên hiển thị cần ít nhất 2 ký tự.'
      : undefined;

  const emailError =
    (touched.email || submittedOnce) && (!normalizedEmail || !EMAIL_PATTERN.test(normalizedEmail))
      ? 'Vui lòng nhập địa chỉ email hợp lệ.'
      : undefined;

  const passwordError =
    (touched.password || submittedOnce)
      ? isRegister
        ? !isPasswordStrong(password)
          ? 'Mật khẩu chưa đạt đủ 4 tiêu chí an toàn.'
          : undefined
        : !password
          ? 'Vui lòng nhập mật khẩu.'
          : undefined
      : undefined;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmittedOnce(true);
    setError('');
    setSuccessMessage('');

    if (recoveryMode === 'forgot') {
      if (!normalizedEmail || !EMAIL_PATTERN.test(normalizedEmail)) return;
      setSubmitting(true);
      try {
        const res = await authApi.forgotPassword({
          email: normalizedEmail,
          ...(turnstileToken ? { turnstile_token: turnstileToken } : {}),
        });
        setSuccessMessage(res.message);
        if (res.dev_reset_token) {
          setDevResetToken(res.dev_reset_token);
          setResetToken(res.dev_reset_token);
        }
      } catch (err) {
        setTurnstileResetKey((k) => k + 1);
        setError(extractApiError(err, 'Không thể gửi yêu cầu đặt lại mật khẩu.'));
      } finally {
        setSubmitting(false);
      }
      return;
    }

    if (recoveryMode === 'reset') {
      if (!resetToken.trim() || resetToken.trim().length < 10) {
        setError('Vui lòng nhập mã đặt lại mật khẩu hợp lệ.');
        return;
      }
      if (!isPasswordStrong(password)) {
        return;
      }
      setSubmitting(true);
      try {
        const res = await authApi.resetPassword({
          token: resetToken.trim(),
          new_password: password,
        });
        setSuccessMessage(res.message || 'Đặt lại mật khẩu thành công. Bạn có thể đăng nhập ngay.');
        setDevResetToken('');
        setResetToken('');
        setPassword('');
        setRecoveryMode('none');
        setSearchParams({}, { replace: true });
        showToast({ variant: 'success', title: 'Đặt lại mật khẩu thành công' });
      } catch (err) {
        setError(extractApiError(err, 'Mã đặt lại mật khẩu không hợp lệ hoặc đã hết hạn.'));
      } finally {
        setSubmitting(false);
      }
      return;
    }

    if (!normalizedEmail || !EMAIL_PATTERN.test(normalizedEmail)) {
      return;
    }

    if (isRegister) {
      if (displayNameTrimmed.length < 2) {
        return;
      }
      if (!isPasswordStrong(password)) {
        return;
      }
      if (!acceptedTerms) {
        setError('Bạn cần đồng ý với Điều khoản sử dụng và Chính sách bảo mật trước khi tạo tài khoản.');
        return;
      }
    } else if (!password) {
      return;
    }

    setSubmitting(true);
    try {
      if (isRegister) {
        await register({
          display_name: displayNameTrimmed,
          email: normalizedEmail,
          password,
          accepted_terms: true,
          ...(turnstileToken ? { turnstile_token: turnstileToken } : {}),
        });
        setSuccessMessage('Tạo tài khoản thành công. Đang mở không gian làm việc...');
        showToast({ variant: 'success', title: 'Tạo tài khoản thành công' });
      } else {
        await login({
          email: normalizedEmail,
          password,
          ...(turnstileToken ? { turnstile_token: turnstileToken } : {}),
        });
        setSuccessMessage('Đăng nhập thành công. Đang chuyển hướng...');
      }
      navigate('/', { replace: true });
    } catch (err) {
      setTurnstileResetKey((k) => k + 1);
      setError(extractApiError(err, isRegister ? 'Đăng ký thất bại.' : 'Email hoặc mật khẩu không đúng.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="relative flex min-h-screen bg-white text-ink dark:bg-[#0B1120]">
      {/* Left Minimalist Brand Panel (Desktop) — Obsidian Slate */}
      <aside className="relative hidden flex-col justify-between overflow-hidden bg-[#0A0F1E] p-12 text-white lg:flex lg:w-[44%] xl:w-[46%]">
        {/* Subtle restrained architectural grid + soft ambient brand corner glow */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            backgroundImage:
              'radial-gradient(640px circle at 12% 8%, rgba(47, 111, 237, 0.22), transparent 58%)',
          }}
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-[0.07]"
          style={{
            backgroundImage:
              'linear-gradient(to right, #ffffff 1px, transparent 1px), linear-gradient(to bottom, #ffffff 1px, transparent 1px)',
            backgroundSize: '48px 48px',
            maskImage: 'radial-gradient(ellipse 80% 70% at 30% 45%, #000 30%, transparent 100%)',
            WebkitMaskImage:
              'radial-gradient(ellipse 80% 70% at 30% 45%, #000 30%, transparent 100%)',
          }}
        />

        {/* Brand Lockup */}
        <div className="relative z-10 flex items-center gap-2.5">
          <BrandMark size={30} withAccessory={false} />
          <span className="text-base font-semibold tracking-tight text-white">DEFT</span>
        </div>

        {/* Restrained Editorial Headline & Value Strip (Zero cards/chips/badges) */}
        <div className="relative z-10 max-w-md space-y-8">
          <div className="space-y-4">
            <h1 className="text-[34px] font-semibold leading-[1.15] tracking-[-0.03em] text-white xl:text-[40px]">
              Chi tiêu rõ ràng.
              <br />
              <span className="text-slate-400">Ngân sách chủ động.</span>
            </h1>
            <p className="text-[15px] leading-relaxed text-slate-400">
              Ghi chép thu chi, phân bổ hạn mức theo kỳ và theo dõi dòng tiền cá nhân trên cùng một không gian tinh gọn.
            </p>
          </div>

          <div className="space-y-4 border-t border-white/10 pt-7">
            <div className="flex items-start gap-3">
              <Icon name="zap" size={16} className="mt-0.5 shrink-0 text-blue-400" forceLucide />
              <div>
                <p className="text-sm font-medium text-slate-100">Ghi chép trong vài giây</p>
                <p className="mt-0.5 text-xs text-slate-400">
                  Nhập nhanh bằng ngôn ngữ tự nhiên hoặc hóa đơn định kỳ một chạm.
                </p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <Icon name="layers" size={16} className="mt-0.5 shrink-0 text-blue-400" forceLucide />
              <div>
                <p className="text-sm font-medium text-slate-100">Đồng bộ Web &amp; Mobile</p>
                <p className="mt-0.5 text-xs text-slate-400">
                  Số liệu ngân sách và mục tiêu tiết kiệm nhất quán mọi lúc.
                </p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <Icon name="shield-check" size={16} className="mt-0.5 shrink-0 text-blue-400" forceLucide />
              <div>
                <p className="text-sm font-medium text-slate-100">Toàn quyền dữ liệu</p>
                <p className="mt-0.5 text-xs text-slate-400">
                  Xuất JSON/CSV hoặc xóa vĩnh viễn tài khoản bất kỳ lúc nào.
                </p>
              </div>
            </div>
          </div>
        </div>

        <p className="relative z-10 text-xs text-slate-400">
          Công cụ ghi chép &amp; lập ngân sách cá nhân. Không phải ngân hàng hay ví điện tử.
        </p>
      </aside>

      {/* Right Clean Auth Form Column (Borderless Canvas) */}
      <div className="relative flex min-w-0 flex-1 flex-col">
        <header className="flex h-16 items-center justify-between px-5 sm:px-8">
          <Link to="/login" className="flex items-center gap-2.5 lg:hidden">
            <BrandMark size={28} withAccessory={false} />
            <span className="text-base font-semibold tracking-tight text-ink">DEFT</span>
          </Link>
          <div className="ml-auto">
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={theme === 'dark' ? 'Chuyển sang giao diện Sáng' : 'Chuyển sang giao diện Tối'}
              className="flex h-9 w-9 items-center justify-center rounded-lg border border-hairline bg-surface text-ink-secondary transition-colors hover:bg-subtle hover:text-ink"
            >
              <Icon name={theme === 'dark' ? 'sun' : 'moon'} size={15} forceLucide />
            </button>
          </div>
        </header>

        <main className="flex flex-1 items-center justify-center px-5 pb-12 sm:px-8">
          <div className="w-full max-w-[368px] space-y-6">
            <div className="space-y-1.5">
              <h2 className="text-2xl font-semibold tracking-[-0.025em] text-ink">
                {recoveryMode === 'forgot'
                  ? 'Quên mật khẩu'
                  : recoveryMode === 'reset'
                    ? 'Đặt lại mật khẩu mới'
                    : isRegister
                      ? 'Tạo tài khoản DEFT'
                      : 'Đăng nhập'}
              </h2>
              <p className="text-sm text-ink-secondary">
                {recoveryMode === 'forgot'
                  ? 'Nhập email để nhận hướng dẫn khôi phục tài khoản.'
                  : recoveryMode === 'reset'
                    ? 'Nhập mã xác nhận và mật khẩu mới của bạn.'
                    : isRegister
                      ? 'Bắt đầu theo dõi chi tiêu và ngân sách trong vài phút.'
                      : 'Tiếp tục quản lý ngân sách cá nhân của bạn.'}
              </p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4" noValidate>
                {recoveryMode === 'none' && isRegister && (
                  <Input
                    id="auth-display-name"
                    name="display_name"
                    type="text"
                    required
                    maxLength={100}
                    disabled={submitting}
                    autoComplete="name"
                    label="Tên hiển thị"
                    leftIcon="user"
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    onBlur={() => setTouched((prev) => ({ ...prev, displayName: true }))}
                    placeholder="Nguyễn Minh"
                    error={displayNameError}
                    successMessage={
                      touched.displayName && !displayNameError && displayNameTrimmed.length >= 2
                        ? 'Tên hiển thị hợp lệ'
                        : undefined
                    }
                  />
                )}

                {recoveryMode === 'reset' && (
                  <Input
                    id="auth-reset-token"
                    name="reset_token"
                    type="text"
                    required
                    disabled={submitting}
                    label="Mã đặt lại mật khẩu"
                    leftIcon="key-round"
                    value={resetToken}
                    onChange={(e) => setResetToken(e.target.value)}
                    placeholder="Dán mã token đặt lại..."
                  />
                )}

                {recoveryMode !== 'reset' && (
                <Input
                  id="auth-email"
                  name="email"
                  type="email"
                  required
                  maxLength={255}
                  disabled={submitting}
                  autoComplete="email"
                  label="Địa chỉ email"
                  leftIcon="mail"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  onBlur={() => setTouched((prev) => ({ ...prev, email: true }))}
                  placeholder="ten@example.com"
                  error={emailError}
                  successMessage={
                    touched.email && !emailError && EMAIL_PATTERN.test(normalizedEmail)
                      ? 'Định dạng email hợp lệ'
                      : undefined
                  }
                />
                )}

                {recoveryMode !== 'forgot' && (
                <div>
                  <Input
                    id="auth-password"
                    name="password"
                    type={showPassword ? 'text' : 'password'}
                    required
                    maxLength={128}
                    disabled={submitting}
                    autoComplete={isRegister || recoveryMode === 'reset' ? 'new-password' : 'current-password'}
                    label={recoveryMode === 'reset' ? 'Mật khẩu mới' : 'Mật khẩu'}
                    leftIcon="lock"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    onBlur={() => setTouched((prev) => ({ ...prev, password: true }))}
                    placeholder={isRegister || recoveryMode === 'reset' ? 'Tạo mật khẩu mạnh' : 'Nhập mật khẩu'}
                    error={passwordError}
                    rightAdornment={
                      <button
                        type="button"
                        onClick={() => setShowPassword((prev) => !prev)}
                        aria-label={showPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
                        className="flex h-8 w-8 items-center justify-center rounded-lg text-ink-muted transition-colors hover:bg-subtle hover:text-ink"
                      >
                        <Icon name={showPassword ? 'eye-off' : 'eye'} size={16} />
                      </button>
                    }
                  />
                  {(isRegister || recoveryMode === 'reset') && (
                    <PasswordStrengthChecklist password={password} />
                  )}
                  {!isRegister && recoveryMode === 'none' && (
                    <div className="mt-1.5 flex justify-end">
                      <button
                        type="button"
                        onClick={() => {
                          setRecoveryMode('forgot');
                          setError('');
                          setSuccessMessage('');
                        }}
                        className="text-xs font-medium text-brand-text hover:underline"
                      >
                        Quên mật khẩu?
                      </button>
                    </div>
                  )}
                </div>
                )}

                {recoveryMode === 'forgot' && devResetToken && (
                  <div className="space-y-2 rounded-xl border border-brand-border bg-brand-soft/60 p-3 text-xs text-ink">
                    <p className="font-semibold text-brand-text">Mã đặt lại (chỉ hiển thị môi trường dev):</p>
                    <code className="block break-all rounded-lg bg-surface px-2.5 py-1.5 font-mono text-[11px] text-ink">
                      {devResetToken}
                    </code>
                    <Button
                      type="button"
                      variant="soft"
                      size="sm"
                      onClick={() => {
                        setResetToken(devResetToken);
                        setRecoveryMode('reset');
                        setError('');
                        setSuccessMessage('');
                      }}
                    >
                      Dùng mã này để đặt lại ngay
                    </Button>
                  </div>
                )}

                {recoveryMode === 'none' && isRegister && (
                  <div className="rounded-xl border border-hairline bg-subtle/60 p-3.5">
                    <label
                      htmlFor="auth-consent"
                      className="flex cursor-pointer items-start gap-2.5 text-xs leading-relaxed text-ink-secondary"
                    >
                      <input
                        id="auth-consent"
                        type="checkbox"
                        disabled={submitting}
                        checked={acceptedTerms}
                        onChange={(e) => setAcceptedTerms(e.target.checked)}
                        className="mt-0.5 h-4 w-4 shrink-0 rounded border-hairline accent-brand"
                      />
                      <span>
                        Tôi đồng ý với{' '}
                        <button
                          type="button"
                          onClick={() => setLegalDoc('terms')}
                          className="font-semibold text-brand-text underline underline-offset-2 hover:opacity-80"
                        >
                          Điều khoản sử dụng
                        </button>{' '}
                        và{' '}
                        <button
                          type="button"
                          onClick={() => setLegalDoc('privacy')}
                          className="font-semibold text-brand-text underline underline-offset-2 hover:opacity-80"
                        >
                          Chính sách bảo mật
                        </button>{' '}
                        (bao gồm quyền dữ liệu theo Nghị định 13/2023/NĐ-CP và GDPR).
                      </span>
                    </label>
                  </div>
                )}

                <TurnstileSlot onToken={setTurnstileToken} resetKey={turnstileResetKey} />

                {successMessage && (
                  <div
                    role="status"
                    className="flex items-center gap-2 rounded-xl border border-safe/30 bg-safe/10 px-3.5 py-2.5 text-xs font-medium text-safe"
                  >
                    <Icon name="check-circle-2" size={15} className="shrink-0" />
                    <span>{successMessage}</span>
                  </div>
                )}

                {error && (
                  <div
                    role="alert"
                    className="flex items-start gap-2 rounded-xl border border-exceeded/30 bg-exceeded/5 px-3.5 py-2.5 text-xs text-exceeded"
                  >
                    <Icon name="alert-circle" size={15} className="mt-0.5 shrink-0" />
                    <span>{error}</span>
                  </div>
                )}

                <Button
                  type="submit"
                  variant="primary"
                  size="lg"
                  fullWidth
                  loading={submitting}
                >
                  {submitting
                    ? 'Đang xử lý...'
                    : recoveryMode === 'forgot'
                      ? 'Gửi yêu cầu đặt lại'
                      : recoveryMode === 'reset'
                        ? 'Cập nhật mật khẩu mới'
                        : isRegister
                          ? 'Tạo tài khoản'
                          : 'Đăng nhập'}
                </Button>

                {recoveryMode !== 'none' && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    fullWidth
                    onClick={() => {
                      setRecoveryMode('none');
                      setError('');
                      setSuccessMessage('');
                      setSearchParams({}, { replace: true });
                    }}
                  >
                    Quay lại đăng nhập
                  </Button>
                )}
              </form>

              <p className="text-center text-sm text-ink-secondary">
                {isRegister ? (
                  <>
                    Đã có tài khoản?{' '}
                    <Link to="/login" className="font-semibold text-brand-text hover:underline">
                      Đăng nhập
                    </Link>
                  </>
                ) : (
                  <>
                    Chưa có tài khoản?{' '}
                    <Link to="/register" className="font-semibold text-brand-text hover:underline">
                      Đăng ký
                    </Link>
                  </>
                )}
              </p>

            <CookieNotice onOpenPrivacy={() => setLegalDoc('privacy')} inline />

            <p className="text-center text-[11px] leading-relaxed text-ink-muted lg:hidden">
              Công cụ ghi chép &amp; lập ngân sách cá nhân. Không phải ngân hàng hay ví điện tử.
            </p>
          </div>
        </main>
      </div>

      <LegalModal doc={legalDoc} onClose={() => setLegalDoc(null)} />
    </div>
  );
};
