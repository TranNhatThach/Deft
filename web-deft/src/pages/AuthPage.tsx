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
import { ThemeBackdrop } from '@/components/ThemeBackdrop';
import { TurnstileSlot } from '@/components/TurnstileSlot';
import { Badge, Button, Input } from '@/components/ui';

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
  const [legalDoc, setLegalDoc] = useState<'privacy' | 'terms' | null>(null);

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
    <div className="relative flex min-h-screen bg-canvas text-ink">
      <ThemeBackdrop />

      {/* Left Distinctive Fintech Showcase Panel (Desktop) */}
      <aside className="relative z-10 hidden flex-col justify-between border-r border-hairline bg-sidebar/75 p-10 backdrop-blur-[2px] lg:flex lg:w-[46%] xl:w-[48%]">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-50"
          style={{
            backgroundImage: 'radial-gradient(var(--border-hairline) 1px, transparent 1px)',
            backgroundSize: '20px 20px',
          }}
        />

        {/* Brand Lockup */}
        <div className="relative z-10 flex items-center gap-3">
          <BrandMark size={32} />
          <div>
            <span className="block text-base font-bold tracking-tight text-ink">DEFT</span>
            <span className="block text-[11px] font-medium text-ink-muted">
              Student Finance Workspace
            </span>
          </div>
        </div>

        {/* Core Positioning & Clean Product Preview */}
        <div className="relative z-10 mx-auto w-full max-w-md space-y-6">
          <div>
            <Badge tone="brand">Ngân sách sinh viên tinh gọn</Badge>
            <h1 className="mt-3 text-2xl font-bold leading-snug tracking-tight text-ink">
              Kiểm soát chi tiêu hàng ngày và ngân sách theo kỳ thật rõ ràng.
            </h1>
            <p className="mt-2.5 text-sm leading-relaxed text-ink-secondary">
              Ghi giao dịch trong vài giây, theo dõi hạn mức theo danh mục, nhận cảnh báo ngưỡng 50% – 100% và tích lũy mục tiêu tiết kiệm trên cùng một giao diện.
            </p>
          </div>

          {/* Crisp UI Preview Card (Zero Stock Photos) */}
          <div className="card-elevated rounded-2xl border border-hairline bg-surface p-5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-brand-soft text-brand-text">
                  <Icon name="wallet" size={16} />
                </span>
                <div>
                  <p className="text-xs font-semibold text-ink">Cơ chế theo dõi ngân sách kỳ</p>
                  <p className="text-[11px] text-ink-muted">4 mốc cảnh báo tự động</p>
                </div>
              </div>
              <Badge tone="safe">Cập nhật tức thì</Badge>
            </div>

            {/* Clean Visual Threshold Strip */}
            <div className="mt-4 grid grid-cols-4 gap-2 text-center tabular-nums">
              <div className="rounded-xl border border-amber-200/80 bg-amber-50 px-2 py-2 dark:border-amber-500/25 dark:bg-amber-500/10">
                <p className="text-xs font-bold text-amber-700 dark:text-amber-300">50%</p>
                <p className="mt-0.5 text-[10px] font-medium text-amber-700/80 dark:text-amber-200/80">
                  Chú ý
                </p>
              </div>
              <div className="rounded-xl border border-orange-200/80 bg-orange-50 px-2 py-2 dark:border-orange-500/25 dark:bg-orange-500/10">
                <p className="text-xs font-bold text-orange-700 dark:text-orange-300">70%</p>
                <p className="mt-0.5 text-[10px] font-medium text-orange-700/80 dark:text-orange-200/80">
                  Cảnh báo
                </p>
              </div>
              <div className="rounded-xl border border-red-200/80 bg-red-50 px-2 py-2 dark:border-red-500/25 dark:bg-red-500/10">
                <p className="text-xs font-bold text-red-700 dark:text-red-300">80%</p>
                <p className="mt-0.5 text-[10px] font-medium text-red-700/80 dark:text-red-200/80">
                  Cao
                </p>
              </div>
              <div className="rounded-xl border border-rose-200/80 bg-rose-50 px-2 py-2 dark:border-rose-500/25 dark:bg-rose-500/10">
                <p className="text-xs font-bold text-rose-700 dark:text-rose-300">100%</p>
                <p className="mt-0.5 text-[10px] font-medium text-rose-700/80 dark:text-rose-200/80">
                  Vượt mức
                </p>
              </div>
            </div>

            <div className="mt-4 space-y-2.5 border-t border-hairline pt-4">
              <div className="flex items-center gap-2.5 text-xs text-ink-secondary">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-brand-soft text-brand-text">
                  <Icon name="bar-chart-3" size={13} />
                </span>
                <span>Phân tích chi tiêu 4 tuần &amp; tỷ trọng từng danh mục.</span>
              </div>
              <div className="flex items-center gap-2.5 text-xs text-ink-secondary">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-brand-soft text-brand-text">
                  <Icon name="target" size={13} />
                </span>
                <span>Lập mục tiêu tiết kiệm và nạp dần theo từng khoản nhỏ.</span>
              </div>
              <div className="flex items-center gap-2.5 text-xs text-ink-secondary">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-brand-soft text-brand-text">
                  <Icon name="shield-check" size={13} />
                </span>
                <span>Toàn quyền xuất dữ liệu JSON/CSV hoặc xóa tài khoản bất kỳ lúc nào.</span>
              </div>
            </div>
          </div>
        </div>

        <p className="relative z-10 text-xs leading-relaxed text-ink-muted">
          DEFT là công cụ ghi chép và lập ngân sách cá nhân. Ứng dụng không phải ngân hàng, ví điện tử hay dịch vụ tín dụng.
        </p>
      </aside>

      {/* Right Auth Form Column (Mobile-first) */}
      <div className="relative z-10 flex min-w-0 flex-1 flex-col">
        <header className="flex h-14 items-center justify-between px-4 sm:px-6">
          <Link to="/login" className="flex items-center gap-2.5 lg:hidden">
            <BrandMark size={28} />
            <span className="text-base font-bold tracking-tight text-ink">DEFT</span>
          </Link>
          <div className="ml-auto flex items-center gap-2">
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={theme === 'dark' ? 'Chuyển sang giao diện Sáng' : 'Chuyển sang giao diện Tối'}
              className="flex h-9 w-9 items-center justify-center rounded-xl border border-hairline bg-surface text-ink-secondary transition-colors hover:border-brand-border hover:bg-brand-soft hover:text-brand-text"
            >
              <Icon name={theme === 'dark' ? 'sun' : 'moon'} size={16} />
            </button>
          </div>
        </header>

        <main className="flex flex-1 items-center justify-center px-4 pt-2 pb-24 sm:px-6">
          <div className="w-full max-w-[432px] space-y-5">
            {/* Mobile Brand Intro */}
            <div className="text-center lg:hidden">
              <p className="text-xs font-semibold uppercase tracking-wider text-brand-text">
                DEFT Student Finance
              </p>
              <h1 className="mt-1 text-xl font-bold tracking-tight text-ink">
                {isRegister ? 'Bắt đầu quản lý ngân sách' : 'Chào mừng trở lại'}
              </h1>
            </div>

            <div className="card-elevated rounded-2xl border border-hairline bg-surface p-5 sm:p-7">
              {/* Segmented Auth Mode Switcher */}
              <div
                role="tablist"
                aria-label="Chế độ xác thực"
                className="mb-6 grid grid-cols-2 gap-1 rounded-xl border border-hairline bg-subtle p-1"
              >
                <Link
                  to="/login"
                  role="tab"
                  aria-selected={!isRegister}
                  className={`flex h-9 items-center justify-center rounded-lg text-xs font-semibold transition-colors ${
                    !isRegister
                      ? 'bg-surface text-brand-text shadow-xs'
                      : 'text-ink-secondary hover:text-ink'
                  }`}
                >
                  Đăng nhập
                </Link>
                <Link
                  to="/register"
                  role="tab"
                  aria-selected={isRegister}
                  className={`flex h-9 items-center justify-center rounded-lg text-xs font-semibold transition-colors ${
                    isRegister
                      ? 'bg-surface text-brand-text shadow-xs'
                      : 'text-ink-secondary hover:text-ink'
                  }`}
                >
                  Đăng ký
                </Link>
              </div>

              <div className="mb-5">
                <h2 className="text-xl font-bold tracking-tight text-ink">
                  {recoveryMode === 'forgot'
                    ? 'Quên mật khẩu'
                    : recoveryMode === 'reset'
                      ? 'Đặt lại mật khẩu mới'
                      : isRegister
                        ? 'Tạo tài khoản DEFT'
                        : 'Đăng nhập vào DEFT'}
                </h2>
                <p className="mt-1 text-xs leading-relaxed text-ink-secondary">
                  {recoveryMode === 'forgot'
                    ? 'Nhập email tài khoản để nhận hướng dẫn và mã đặt lại mật khẩu.'
                    : recoveryMode === 'reset'
                      ? 'Nhập mã xác nhận và mật khẩu mới để khôi phục quyền truy cập.'
                      : isRegister
                        ? 'Thiết lập tài khoản để bắt đầu theo dõi chi tiêu và ngân sách cá nhân.'
                        : 'Nhập email và mật khẩu để truy cập không gian tài chính của bạn.'}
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

              <p className="mt-5 text-center text-xs text-ink-secondary">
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
                      Đăng ký ngay
                    </Link>
                  </>
                )}
              </p>
            </div>

            <p className="px-2 text-center text-[11px] leading-relaxed text-ink-muted lg:hidden">
              DEFT là công cụ ghi chép ngân sách cá nhân, không phải ngân hàng hay ví điện tử.
            </p>
          </div>
        </main>
      </div>

      <LegalModal doc={legalDoc} onClose={() => setLegalDoc(null)} />
      <CookieNotice onOpenPrivacy={() => setLegalDoc('privacy')} aboveBottomNav={false} />
    </div>
  );
};
