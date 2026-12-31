import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { SUPPORTED_CURRENCIES } from '@shared/types';
import { authApi, usersApi } from '@/api/services';
import { useAuth } from '@/contexts/AuthContext';
import { useTheme } from '@/contexts/ThemeContext';
import { useToast } from '@/contexts/ToastContext';
import { useWorkspace } from '@/contexts/WorkspaceContext';
import type { BackdropIntensity } from '@/themes';
import {
  extractApiError,
  isPasswordStrong,
  toDateInputValue,
  triggerFileDownload,
} from '@/utils/format';
import { getStoredReminderPrefs, setStoredReminderPrefs } from '@/utils/storage';
import { Icon } from '@/components/Icon';
import { PasswordStrengthChecklist } from '@/components/PasswordStrengthChecklist';
import { Badge, Button, Card, Dialog, Input, Select } from '@/components/ui';

export const SettingsPage: React.FC = () => {
  const { user, setUser, logout, deleteAccount } = useAuth();
  const {
    themePreference,
    setThemePreference,
    packSelection,
    activePack,
    hasThemeOverrides,
    backdropIntensity,
    setBackdropIntensity,
    ambientFxEnabled,
    setAmbientFxEnabled,
    decorationsEnabled,
    setDecorationsEnabled,
  } = useTheme();
  const { openLegalDoc } = useWorkspace();
  const { showToast } = useToast();
  const navigate = useNavigate();

  // Profile form
  const [displayName, setDisplayName] = useState<string>(user?.display_name ?? '');
  const [currency, setCurrency] = useState<string>(user?.currency ?? 'VND');
  const [notificationsEnabled, setNotificationsEnabled] = useState<boolean>(
    user?.notifications_enabled ?? true,
  );
  const [savingProfile, setSavingProfile] = useState<boolean>(false);
  const [profileError, setProfileError] = useState<string>('');
  const [reminderEnabled, setReminderEnabled] = useState<boolean>(
    () => getStoredReminderPrefs().enabled,
  );
  const [reminderTime, setReminderTime] = useState<string>(
    () => getStoredReminderPrefs().time,
  );

  useEffect(() => {
    if (user) {
      setDisplayName(user.display_name);
      setCurrency(user.currency);
      setNotificationsEnabled(user.notifications_enabled ?? true);
      if (user.ui_preferences) {
        if (typeof user.ui_preferences.reminderEnabled === 'boolean') {
          setReminderEnabled(user.ui_preferences.reminderEnabled);
        }
        if (user.ui_preferences.reminderTime) {
          setReminderTime(user.ui_preferences.reminderTime);
        }
      }
    }
  }, [user]);

  const handleSaveReminder = async (nextEnabled: boolean, nextTime: string) => {
    setReminderEnabled(nextEnabled);
    setReminderTime(nextTime);
    setStoredReminderPrefs({ ...getStoredReminderPrefs(), enabled: nextEnabled, time: nextTime });

    if (
      nextEnabled &&
      typeof Notification !== 'undefined' &&
      Notification.permission === 'default'
    ) {
      try {
        await Notification.requestPermission();
      } catch {
        // Ignore browser notification permission denials
      }
    }

    try {
      const updated = await usersApi.updateMe({
        ui_preferences: {
          reminderEnabled: nextEnabled,
          reminderTime: nextTime,
        },
      });
      setUser(updated);
      showToast({
        variant: 'success',
        title: nextEnabled ? `Đã bật nhắc ghi chi tiêu lúc ${nextTime}` : 'Đã tắt nhắc ghi chi tiêu',
      });
    } catch (err) {
      showToast({
        variant: 'error',
        title: 'Không thể lưu lịch nhắc',
        description: extractApiError(err),
      });
    }
  };

  // Change password form
  const [currentPassword, setCurrentPassword] = useState<string>('');
  const [newPassword, setNewPassword] = useState<string>('');
  const [confirmPassword, setConfirmPassword] = useState<string>('');
  const [savingPassword, setSavingPassword] = useState<boolean>(false);
  const [passwordError, setPasswordError] = useState<string>('');

  // Export & Delete
  const [exporting, setExporting] = useState<boolean>(false);
  const [deleteModalOpen, setDeleteModalOpen] = useState<boolean>(false);
  const [confirmEmail, setConfirmEmail] = useState<string>('');
  const [deleting, setDeleting] = useState<boolean>(false);
  const [deleteError, setDeleteError] = useState<string>('');

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setProfileError('');
    if (displayName.trim().length < 2) {
      setProfileError('Tên hiển thị cần ít nhất 2 ký tự.');
      return;
    }

    setSavingProfile(true);
    try {
      const updated = await usersApi.updateMe({
        display_name: displayName.trim(),
        currency,
        notifications_enabled: notificationsEnabled,
      });
      setUser(updated);
      showToast({ variant: 'success', title: 'Đã lưu cài đặt hồ sơ' });
    } catch (err) {
      setProfileError(extractApiError(err, 'Không thể lưu cài đặt hồ sơ.'));
    } finally {
      setSavingProfile(false);
    }
  };

  const handleToggleNotifications = async (checked: boolean) => {
    const previous = notificationsEnabled;
    setNotificationsEnabled(checked);
    try {
      const updated = await usersApi.updateMe({ notifications_enabled: checked });
      setUser(updated);
      showToast({
        variant: 'success',
        title: checked ? 'Đã bật cảnh báo ngân sách' : 'Đã tắt cảnh báo ngân sách',
      });
    } catch (err) {
      setNotificationsEnabled(previous);
      showToast({
        variant: 'error',
        title: 'Không thể cập nhật tùy chọn thông báo',
        description: extractApiError(err),
      });
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPasswordError('');

    if (!currentPassword) {
      setPasswordError('Vui lòng nhập mật khẩu hiện tại.');
      return;
    }
    if (!isPasswordStrong(newPassword)) {
      setPasswordError('Mật khẩu mới chưa đạt đủ 4 tiêu chí an toàn.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setPasswordError('Xác nhận mật khẩu mới không khớp.');
      return;
    }

    setSavingPassword(true);
    try {
      await authApi.changePassword({
        current_password: currentPassword,
        new_password: newPassword,
      });
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      showToast({
        variant: 'success',
        title: 'Đã đổi mật khẩu thành công',
        description: 'Phiên cũ đã bị thu hồi. Vui lòng đăng nhập lại.',
      });
      await logout();
      navigate('/login', { replace: true });
    } catch (err) {
      setPasswordError(extractApiError(err, 'Không thể đổi mật khẩu.'));
    } finally {
      setSavingPassword(false);
    }
  };

  const handleExportJson = async () => {
    setExporting(true);
    try {
      const data = await usersApi.exportData();
      triggerFileDownload(
        JSON.stringify(data, null, 2),
        `deft-data-export-${toDateInputValue()}.json`,
        'application/json;charset=utf-8',
      );
      showToast({ variant: 'success', title: 'Đã xuất dữ liệu cá nhân (JSON)' });
    } catch (err) {
      showToast({
        variant: 'error',
        title: 'Không thể xuất dữ liệu',
        description: extractApiError(err),
      });
    } finally {
      setExporting(false);
    }
  };

  const handleConfirmDeleteAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    setDeleteError('');
    if (!user || confirmEmail.trim().toLowerCase() !== user.email.toLowerCase()) {
      setDeleteError('Email xác nhận không khớp với tài khoản hiện tại.');
      return;
    }

    setDeleting(true);
    try {
      await deleteAccount();
      showToast({ variant: 'info', title: 'Tài khoản và dữ liệu đã được xóa vĩnh viễn' });
      navigate('/login', { replace: true });
    } catch (err) {
      setDeleteError(extractApiError(err, 'Không thể xóa tài khoản.'));
    } finally {
      setDeleting(false);
    }
  };

  const handleLogout = async () => {
    await logout();
    navigate('/login', { replace: true });
  };

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <div>
        <h2 className="text-lg font-bold tracking-tight text-ink">Hồ sơ &amp; Cài đặt</h2>
        <p className="mt-0.5 text-xs text-ink-muted">
          Quản lý hồ sơ cá nhân, giao diện, bảo mật, quyền dữ liệu và phiên đăng nhập.
        </p>
      </div>

      {/* Profile Identity Header Card */}
      <Card padding="md" className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex min-w-0 items-center gap-3.5">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-brand-border bg-brand-soft text-base font-bold text-brand-text">
            {(user?.display_name ?? user?.email ?? 'U').slice(0, 1).toUpperCase()}
          </div>
          <div className="min-w-0">
            <h3 className="truncate text-sm font-bold text-ink">
              {user?.display_name ?? 'Người dùng DEFT'}
            </h3>
            <p className="truncate text-xs text-ink-muted">{user?.email}</p>
            <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
              <Badge tone="brand">{user?.currency ?? 'VND'}</Badge>
              <Badge tone={notificationsEnabled ? 'safe' : 'neutral'}>
                {notificationsEnabled ? 'Cảnh báo: Bật' : 'Cảnh báo: Tắt'}
              </Badge>
            </div>
          </div>
        </div>
        <Button
          variant="secondary"
          size="sm"
          leftIcon="log-out"
          onClick={() => void handleLogout()}
          className="w-full sm:w-auto"
        >
          Đăng xuất
        </Button>
      </Card>

      {/* Profile & Preferences */}
      <Card padding="md">
        <form onSubmit={handleSaveProfile} className="space-y-4">
          <div className="flex items-center gap-3">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-brand-soft text-brand-text">
              <Icon name="user" size={16} />
            </span>
            <div>
              <h3 className="text-sm font-semibold text-ink">Hồ sơ &amp; Tùy chọn</h3>
              <p className="text-xs text-ink-muted">Thông tin cơ bản và trải nghiệm hiển thị.</p>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <Input
              id="settings-display-name"
              type="text"
              required
              maxLength={100}
              label="Tên hiển thị"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
            />

            <Select
              id="settings-currency"
              label="Đơn vị tiền tệ"
              value={currency}
              onChange={(e) => setCurrency(e.target.value)}
            >
              {SUPPORTED_CURRENCIES.map((code) => (
                <option key={code} value={code}>
                  {code}
                </option>
              ))}
            </Select>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-hairline pt-4">
            <div>
              <span id="settings-notifications-label" className="block text-xs font-semibold text-ink">
                Bật cảnh báo ngưỡng ngân sách
              </span>
              <p className="text-[11px] text-ink-muted">
                Lưu trực tiếp vào tài khoản trên máy chủ.
              </p>
            </div>
            <label className="relative inline-flex cursor-pointer items-center">
              <input
                id="settings-notifications"
                type="checkbox"
                role="switch"
                aria-labelledby="settings-notifications-label"
                checked={notificationsEnabled}
                onChange={(e) => void handleToggleNotifications(e.target.checked)}
                className="peer sr-only"
              />
              <span className="h-6 w-11 rounded-full border border-hairline bg-subtle transition-colors peer-checked:border-brand peer-checked:bg-brand peer-focus-visible:ring-2 peer-focus-visible:ring-brand/40" />
              <span className="pointer-events-none absolute left-0.5 h-5 w-5 rounded-full bg-white shadow-xs transition-transform peer-checked:translate-x-5" />
            </label>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-hairline pt-4">
            <div>
              <span id="settings-reminder-label" className="block text-xs font-semibold text-ink">
                Nhắc ghi chi tiêu hàng ngày
              </span>
              <p className="text-[11px] text-ink-muted">
                Nhắc nhẹ trong ứng dụng và thông báo trình duyệt (nếu bạn cho phép).
              </p>
            </div>
            <div className="flex items-center gap-2.5">
              <input
                id="settings-reminder-time"
                type="time"
                aria-label="Giờ nhắc ghi chi tiêu"
                value={reminderTime}
                onChange={(e) => void handleSaveReminder(reminderEnabled, e.target.value)}
                className="h-9 rounded-xl border border-hairline bg-subtle/60 px-2.5 text-xs font-semibold text-ink tabular-nums focus:border-brand focus:outline-none"
              />
              <label className="relative inline-flex cursor-pointer items-center">
                <input
                  id="settings-reminder"
                  type="checkbox"
                  role="switch"
                  aria-labelledby="settings-reminder-label"
                  checked={reminderEnabled}
                  onChange={(e) => void handleSaveReminder(e.target.checked, reminderTime)}
                  className="peer sr-only"
                />
                <span className="h-6 w-11 rounded-full border border-hairline bg-subtle transition-colors peer-checked:border-brand peer-checked:bg-brand peer-focus-visible:ring-2 peer-focus-visible:ring-brand/40" />
                <span className="pointer-events-none absolute left-0.5 h-5 w-5 rounded-full bg-white shadow-xs transition-transform peer-checked:translate-x-5" />
              </label>
            </div>
          </div>

          {profileError && (
            <p role="alert" className="rounded-xl border border-exceeded/30 bg-exceeded/5 px-3.5 py-2.5 text-xs text-exceeded">
              {profileError}
            </p>
          )}

          <div className="flex justify-end">
            <Button
              type="submit"
              variant="primary"
              size="md"
              leftIcon="check"
              loading={savingProfile}
              className="w-full sm:w-auto"
            >
              {savingProfile ? 'Đang lưu...' : 'Lưu hồ sơ'}
            </Button>
          </div>
        </form>
      </Card>

      {/* Compact Display & Theme Summary Card (Full catalog & AI Studio live in /themes) */}
      <Card padding="md" className="space-y-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-brand-soft text-brand-text">
              <Icon name="palette" size={16} forceLucide />
            </span>
            <div>
              <h3 className="text-sm font-semibold text-ink">Hiển thị &amp; Giao diện</h3>
              <p className="text-xs text-ink-muted">
                Chế độ sáng/tối và mức thoải mái hiển thị.
              </p>
            </div>
          </div>

          <div className="inline-flex self-start rounded-xl border border-hairline bg-subtle p-1">
            {([
              { id: 'light', label: 'Sáng', icon: 'sun' },
              { id: 'dark', label: 'Tối', icon: 'moon' },
              { id: 'system', label: 'Hệ thống', icon: 'settings' },
            ] as const).map((item) => (
              <button
                key={item.id}
                type="button"
                aria-pressed={themePreference === item.id}
                onClick={() => setThemePreference(item.id)}
                className={`inline-flex h-8 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg px-2.5 text-xs font-medium transition-colors ${
                  themePreference === item.id
                    ? 'bg-surface font-semibold text-brand-text shadow-xs'
                    : 'text-ink-secondary hover:text-ink'
                }`}
              >
                <Icon name={item.icon} size={13} forceLucide />
                {item.label}
              </button>
            ))}
          </div>
        </div>

        {/* Active Theme Summary Row */}
        <div className="flex flex-col gap-3 rounded-2xl border border-hairline bg-subtle/45 p-3.5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex min-w-0 items-center gap-3">
            <div className="flex shrink-0 -space-x-1">
              {activePack.previewSwatches.map((hex, i) => (
                <span
                  key={`active-sw-${i}`}
                  className="h-5 w-5 rounded-full border-2 border-surface"
                  style={{ backgroundColor: hex }}
                />
              ))}
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="truncate text-xs font-bold text-ink">{activePack.name}</span>
                <Badge tone={hasThemeOverrides ? 'warning' : 'brand'}>
                  {packSelection === 'auto'
                    ? 'Tự động theo mùa'
                    : hasThemeOverrides
                      ? 'Đã tinh chỉnh lớp'
                      : 'Đang áp dụng'}
                </Badge>
              </div>
              <p className="mt-0.5 text-[11px] text-ink-muted">
                Khám phá bộ giao diện mới, xem Story dùng thử hoặc mở Studio AI.
              </p>
            </div>
          </div>

          <div className="flex shrink-0 flex-wrap items-center gap-2">
            <Button
              variant="secondary"
              size="sm"
              leftIcon="sliders-horizontal"
              onClick={() => navigate('/themes?tab=customize')}
            >
              Tinh chỉnh lớp
            </Button>
            <Button
              variant="primary"
              size="sm"
              leftIcon="palette"
              onClick={() => navigate('/themes')}
            >
              Cửa hàng Giao diện
            </Button>
          </div>
        </div>

        {/* Compact Comfort Controls */}
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
          <div className="flex items-center justify-between gap-2 rounded-xl border border-hairline bg-surface px-3 py-2">
            <span className="flex items-center gap-1.5 text-xs font-semibold text-ink">
              <Icon name="image" size={14} className="text-brand-text" forceLucide />
              Hình nền
            </span>
            <div role="group" aria-label="Mức hiển thị hình nền" className="inline-flex rounded-lg bg-subtle p-0.5">
              {(
                [
                  { value: 'off', label: 'Tắt' },
                  { value: 'subtle', label: 'Vừa' },
                  { value: 'vivid', label: 'Rõ' },
                ] as Array<{ value: BackdropIntensity; label: string }>
              ).map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  aria-pressed={backdropIntensity === opt.value}
                  onClick={() => setBackdropIntensity(opt.value)}
                  className={`h-6 rounded-md px-2 text-[11px] font-medium transition-colors ${
                    backdropIntensity === opt.value
                      ? 'bg-brand-soft font-semibold text-brand-text'
                      : 'text-ink-secondary hover:text-ink'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center justify-between gap-2 rounded-xl border border-hairline bg-surface px-3 py-2">
            <span className="flex items-center gap-1.5 text-xs font-semibold text-ink">
              <Icon name="sparkles" size={14} className="text-brand-text" forceLucide />
              Hoạt ảnh
            </span>
            <button
              type="button"
              role="switch"
              aria-checked={ambientFxEnabled}
              onClick={() => setAmbientFxEnabled(!ambientFxEnabled)}
              className={`inline-flex h-7 items-center rounded-lg px-2.5 text-[11px] font-semibold transition-colors ${
                ambientFxEnabled ? 'bg-brand-soft text-brand-text' : 'bg-subtle text-ink-muted'
              }`}
            >
              {ambientFxEnabled ? 'Bật' : 'Tắt'}
            </button>
          </div>

          <div className="flex items-center justify-between gap-2 rounded-xl border border-hairline bg-surface px-3 py-2">
            <span className="flex items-center gap-1.5 text-xs font-semibold text-ink">
              <Icon name="heart" size={14} className="text-brand-text" forceLucide />
              Trang trí
            </span>
            <button
              type="button"
              role="switch"
              aria-checked={decorationsEnabled}
              onClick={() => setDecorationsEnabled(!decorationsEnabled)}
              className={`inline-flex h-7 items-center rounded-lg px-2.5 text-[11px] font-semibold transition-colors ${
                decorationsEnabled ? 'bg-brand-soft text-brand-text' : 'bg-subtle text-ink-muted'
              }`}
            >
              {decorationsEnabled ? 'Bật' : 'Tắt'}
            </button>
          </div>
        </div>
      </Card>

      {/* Change Password */}
      <Card padding="md">
        <form onSubmit={handleChangePassword} className="space-y-4">
          <div className="flex items-center gap-3">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-brand-soft text-brand-text">
              <Icon name="lock" size={16} />
            </span>
            <div>
              <h3 className="text-sm font-semibold text-ink">Đổi mật khẩu</h3>
              <p className="text-xs text-ink-muted">
                Sử dụng mật khẩu mạnh và khác với các dịch vụ khác.
              </p>
            </div>
          </div>

          <Input
            id="pw-current"
            type="password"
            autoComplete="current-password"
            label="Mật khẩu hiện tại"
            value={currentPassword}
            onChange={(e) => setCurrentPassword(e.target.value)}
          />

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <Input
                id="pw-new"
                type="password"
                autoComplete="new-password"
                label="Mật khẩu mới"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
              />
              <PasswordStrengthChecklist password={newPassword} />
            </div>

            <Input
              id="pw-confirm"
              type="password"
              autoComplete="new-password"
              label="Xác nhận mật khẩu mới"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
            />
          </div>

          {passwordError && (
            <p role="alert" className="rounded-xl border border-exceeded/30 bg-exceeded/5 px-3.5 py-2.5 text-xs text-exceeded">
              {passwordError}
            </p>
          )}

          <div className="flex justify-end">
            <Button
              type="submit"
              variant="soft"
              size="md"
              leftIcon="lock"
              loading={savingPassword}
              className="w-full sm:w-auto"
            >
              {savingPassword ? 'Đang cập nhật...' : 'Cập nhật mật khẩu'}
            </Button>
          </div>
        </form>
      </Card>

      {/* Data Rights & Legal */}
      <Card padding="md" className="space-y-3.5">
        <div className="flex items-center gap-3">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-safe/10 text-safe">
            <Icon name="shield" size={16} />
          </span>
          <div>
            <h3 className="text-sm font-semibold text-ink">Quyền dữ liệu &amp; Pháp lý</h3>
            <p className="text-xs text-ink-muted">
              Tuân thủ nguyên tắc minh bạch dữ liệu theo Nghị định 13/2023/NĐ-CP và GDPR.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 pt-1">
          <Button
            variant="soft"
            size="sm"
            leftIcon="download"
            loading={exporting}
            onClick={() => void handleExportJson()}
          >
            {exporting ? 'Đang xuất...' : 'Xuất dữ liệu của tôi (JSON)'}
          </Button>
          <Button
            variant="secondary"
            size="sm"
            leftIcon="shield"
            onClick={() => openLegalDoc('privacy')}
          >
            Chính sách bảo mật
          </Button>
          <Button
            variant="secondary"
            size="sm"
            leftIcon="file-text"
            onClick={() => openLegalDoc('terms')}
          >
            Điều khoản sử dụng
          </Button>
          <Button
            variant="secondary"
            size="sm"
            leftIcon="shield-check"
            onClick={() => openLegalDoc('cookies')}
          >
            Chính sách Cookie
          </Button>
        </div>
      </Card>

      {/* Danger Zone: Account Deletion */}
      <div className="card-elevated rounded-2xl border border-exceeded/30 bg-exceeded/5 p-5 dark:bg-exceeded/10">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-exceeded/15 text-exceeded">
              <Icon name="alert-triangle" size={16} />
            </span>
            <div>
              <h3 className="text-sm font-semibold text-exceeded">Khu vực nguy hiểm: Xóa tài khoản</h3>
              <p className="mt-1 max-w-lg text-xs text-ink-secondary">
                Xóa vĩnh viễn tài khoản cùng toàn bộ danh mục, kỳ ngân sách, giao dịch, mục tiêu tiết kiệm và thông báo. Hành động không thể hoàn tác.
              </p>
            </div>
          </div>
          <Button
            variant="danger"
            size="sm"
            leftIcon="trash-2"
            onClick={() => {
              setConfirmEmail('');
              setDeleteError('');
              setDeleteModalOpen(true);
            }}
            className="w-full shrink-0 sm:w-auto"
          >
            Xóa tài khoản
          </Button>
        </div>
      </div>

      {/* Typed-email Account Deletion Confirmation Modal */}
      <Dialog
        open={deleteModalOpen}
        title="Xác nhận xóa vĩnh viễn tài khoản"
        onClose={() => setDeleteModalOpen(false)}
        closeDisabled={deleting}
        titleId="delete-account-title"
      >
        <form onSubmit={handleConfirmDeleteAccount} className="space-y-4">
          <p className="text-xs leading-relaxed text-ink-secondary">
            Nhập chính xác email <strong className="text-ink">{user?.email}</strong> để xác nhận xóa vĩnh viễn toàn bộ dữ liệu cá nhân của bạn trên máy chủ.
          </p>

          <Input
            id="delete-confirm-email"
            type="email"
            required
            label="Email xác nhận"
            value={confirmEmail}
            onChange={(e) => setConfirmEmail(e.target.value)}
            placeholder={user?.email ?? ''}
            error={deleteError || undefined}
          />

          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <Button
              variant="secondary"
              size="md"
              disabled={deleting}
              onClick={() => setDeleteModalOpen(false)}
              className="w-full sm:w-auto"
            >
              Hủy
            </Button>
            <Button
              type="submit"
              variant="danger"
              size="md"
              loading={deleting}
              disabled={confirmEmail.trim().toLowerCase() !== (user?.email ?? '').toLowerCase()}
              className="w-full sm:w-auto"
            >
              {deleting ? 'Đang xóa...' : 'Xóa vĩnh viễn'}
            </Button>
          </div>
        </form>
      </Dialog>
    </div>
  );
};
