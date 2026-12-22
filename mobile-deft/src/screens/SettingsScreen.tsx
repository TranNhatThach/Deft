/**
 * SettingsScreen — Currency selector, dark mode, persisted notifications, change password,
 * export data (Share), Privacy/Terms modals, and Danger-Zone Delete Account.
 */
import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Switch,
  ActivityIndicator,
  Modal,
  TextInput,
  Share,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { SUPPORTED_CURRENCIES } from '../../../shared/types';
import { Header } from '../components/Header';
import { Icon } from '../components/Icon';
import { Toast } from '../components/Toast';
import { LegalModal, LegalDocType } from '../components/LegalModal';
import { RADII, SHADOWS, getCurrencyDisplayName } from '../constants/theme';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { useToast } from '../hooks/useToast';
import {
  changePassword,
  exportMyData,
  updateMe,
} from '../api/services/userService';
import { extractApiErrorMessage, getPasswordChecks } from '../api/mappers';

export const SettingsScreen = ({ navigation }: any) => {
  const { logout, deleteAccount, user, updateUser } = useAuth();
  const { colors, isDark, toggleTheme, packs, packId, setPackId } = useTheme();
  const { toast, showToast } = useToast();

  const [notifEnabled, setNotifEnabled] = useState(user?.notifications_enabled ?? true);
  const [updatingNotif, setUpdatingNotif] = useState(false);
  const [reminderEnabled, setReminderEnabled] = useState(
    user?.ui_preferences?.reminderEnabled ?? false,
  );
  const [reminderTime, setReminderTime] = useState(
    user?.ui_preferences?.reminderTime || '20:00',
  );
  const [updatingReminder, setUpdatingReminder] = useState(false);
  const [showReminderModal, setShowReminderModal] = useState(false);
  const [reminderTimeDraft, setReminderTimeDraft] = useState('20:00');
  const [loggingOut, setLoggingOut] = useState(false);
  const [exporting, setExporting] = useState(false);

  // Edit name
  const [showEditName, setShowEditName] = useState(false);
  const [displayName, setDisplayName] = useState(user?.display_name || '');
  const [saving, setSaving] = useState(false);

  // Currency modal
  const [showCurrency, setShowCurrency] = useState(false);

  // Change password modal
  const [showChangePw, setShowChangePw] = useState(false);
  const [currentPw, setCurrentPw] = useState('');
  const [newPw, setNewPw] = useState('');
  const [confirmPw, setConfirmPw] = useState('');

  // Legal modal
  const [legalDoc, setLegalDoc] = useState<LegalDocType>(null);

  // Delete account modal
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deleteConfirmText, setDeleteConfirmText] = useState('');
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    setNotifEnabled(user?.notifications_enabled ?? true);
    if (typeof user?.ui_preferences?.reminderEnabled === 'boolean') {
      setReminderEnabled(user.ui_preferences.reminderEnabled);
    }
    if (user?.ui_preferences?.reminderTime) {
      setReminderTime(user.ui_preferences.reminderTime);
    }
  }, [
    user?.notifications_enabled,
    user?.ui_preferences?.reminderEnabled,
    user?.ui_preferences?.reminderTime,
  ]);

  const handleSaveReminder = async (nextEnabled: boolean, nextTime: string) => {
    if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(nextTime.trim())) {
      showToast('Giờ nhắc phải theo định dạng HH:MM (VD: 20:00).', 'error');
      return;
    }
    const prevEnabled = reminderEnabled;
    const prevTime = reminderTime;
    setReminderEnabled(nextEnabled);
    setReminderTime(nextTime.trim());
    setUpdatingReminder(true);
    try {
      const updated = await updateMe({
        ui_preferences: {
          reminderEnabled: nextEnabled,
          reminderTime: nextTime.trim(),
        },
      });
      updateUser(updated);
      setShowReminderModal(false);
      showToast(
        nextEnabled
          ? `Đã bật nhắc ghi chi tiêu lúc ${nextTime.trim()}.`
          : 'Đã tắt nhắc ghi chi tiêu hàng ngày.',
        'success',
      );
    } catch (err) {
      setReminderEnabled(prevEnabled);
      setReminderTime(prevTime);
      showToast(extractApiErrorMessage(err, 'Không lưu được lịch nhắc.'), 'error');
    } finally {
      setUpdatingReminder(false);
    }
  };

  const handleSaveName = async () => {
    const name = displayName.trim();
    if (!name) {
      showToast('Tên hiển thị không được trống.', 'error');
      return;
    }
    setSaving(true);
    try {
      const updated = await updateMe({ display_name: name });
      updateUser(updated);
      setShowEditName(false);
      showToast('Đã cập nhật tên hiển thị.', 'success');
    } catch (err) {
      showToast(extractApiErrorMessage(err, 'Cập nhật tên thất bại.'), 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleSelectCurrency = async (currency: string) => {
    setSaving(true);
    try {
      const updated = await updateMe({ currency });
      updateUser(updated);
      setShowCurrency(false);
      showToast(`Đã đổi tiền tệ sang ${currency}.`, 'success');
    } catch (err) {
      showToast(extractApiErrorMessage(err, 'Không thể đổi đơn vị tiền tệ.'), 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleToggleNotifications = async (next: boolean) => {
    const previous = notifEnabled;
    setNotifEnabled(next);
    setUpdatingNotif(true);
    try {
      const updated = await updateMe({ notifications_enabled: next });
      updateUser(updated);
      showToast(next ? 'Đã bật cảnh báo ngân sách.' : 'Đã tạm tắt cảnh báo ngân sách.', 'success');
    } catch (err) {
      setNotifEnabled(previous);
      showToast(extractApiErrorMessage(err, 'Không lưu được tùy chọn thông báo.'), 'error');
    } finally {
      setUpdatingNotif(false);
    }
  };

  const handleChangePassword = async () => {
    if (!currentPw || !newPw || !confirmPw) {
      showToast('Vui lòng nhập đầy đủ các trường mật khẩu.', 'error');
      return;
    }
    if (!getPasswordChecks(newPw).isStrong) {
      showToast(
        'Mật khẩu mới cần tối thiểu 8 ký tự, gồm chữ hoa, chữ số và ký tự đặc biệt.',
        'error',
      );
      return;
    }
    if (newPw !== confirmPw) {
      showToast('Mật khẩu xác nhận không trùng khớp.', 'error');
      return;
    }

    setSaving(true);
    try {
      await changePassword({ current_password: currentPw, new_password: newPw });
      setShowChangePw(false);
      setCurrentPw('');
      setNewPw('');
      setConfirmPw('');
      showToast('Đã đổi mật khẩu. Vui lòng đăng nhập lại.', 'success');
      await logout();
    } catch (err) {
      showToast(extractApiErrorMessage(err, 'Đổi mật khẩu thất bại.'), 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleExportData = async () => {
    setExporting(true);
    try {
      const payload = await exportMyData();
      const jsonText = JSON.stringify(payload, null, 2);
      await Share.share({
        title: 'Du-lieu-Deft-Finance.json',
        message: jsonText,
      });
      showToast('Đã sẵn sàng xuất dữ liệu cá nhân.', 'success');
    } catch (err) {
      showToast(extractApiErrorMessage(err, 'Không xuất được dữ liệu.'), 'error');
    } finally {
      setExporting(false);
    }
  };

  const handleDeleteAccount = async () => {
    if (deleteConfirmText.trim().toUpperCase() !== 'XOA') {
      showToast('Vui lòng nhập chính xác chữ XOA để xác nhận.', 'error');
      return;
    }
    setDeleting(true);
    try {
      await deleteAccount();
    } catch (err) {
      showToast(extractApiErrorMessage(err, 'Xoá tài khoản thất bại.'), 'error');
      setDeleting(false);
    }
  };

  const handleLogout = async () => {
    setLoggingOut(true);
    try {
      await logout();
    } finally {
      setLoggingOut(false);
    }
  };

  return (
    <View style={[s.container, { backgroundColor: colors.background }]}>
      <Toast message={toast.message} type={toast.type} visible={toast.visible} />
      <Header
        title="Cá nhân"
        showNotifications
        onNotificationsPress={() => navigation.navigate('Notifications')}
      />

      <ScrollView contentContainerStyle={s.scroll} showsVerticalScrollIndicator={false}>
        {/* Profile */}
        <View
          style={[
            s.profileCard,
            !isDark && SHADOWS.card,
            { backgroundColor: colors.card, borderColor: colors.border },
          ]}
        >
          <View style={s.avatarWrap}>
            <View
              style={[
                s.avatarPlaceholder,
                {
                  backgroundColor: colors.primarySoftBg,
                  borderColor: colors.primaryBorder,
                  borderWidth: 2,
                },
              ]}
            >
              <Text style={[s.avatarInitial, { color: colors.primaryText }]}>
                {(user?.display_name || '?')[0].toUpperCase()}
              </Text>
            </View>
            <TouchableOpacity
              style={[
                s.editBadge,
                { backgroundColor: colors.primary, borderColor: colors.card },
              ]}
              onPress={() => {
                setDisplayName(user?.display_name || '');
                setShowEditName(true);
              }}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              accessibilityRole="button"
              accessibilityLabel="Chỉnh sửa tên hiển thị"
            >
              <Icon name="pencil" size={12} color="#FFFFFF" />
            </TouchableOpacity>
          </View>
          <Text style={[s.userName, { color: colors.text }]}>{user?.display_name || '—'}</Text>
          <Text style={[s.userEmail, { color: colors.muted }]}>{user?.email || '—'}</Text>
          <View style={s.profilePills}>
            <View
              style={[
                s.profilePill,
                { backgroundColor: colors.primarySoftBg, borderColor: colors.primaryBorder },
              ]}
            >
              <Icon name="wallet" size={12} color={colors.primaryText} />
              <Text style={[s.profilePillText, { color: colors.primaryText }]}>
                {user?.currency || 'VND'}
              </Text>
            </View>
            <View
              style={[
                s.profilePill,
                {
                  backgroundColor: notifEnabled ? colors.incomeBg : colors.subtle,
                  borderColor: notifEnabled ? 'transparent' : colors.border,
                },
              ]}
            >
              <Icon
                name={notifEnabled ? 'bell' : 'bell-off'}
                size={12}
                color={notifEnabled ? colors.incomeText : colors.muted}
              />
              <Text
                style={[
                  s.profilePillText,
                  { color: notifEnabled ? colors.incomeText : colors.muted },
                ]}
              >
                {notifEnabled ? 'Cảnh báo: Bật' : 'Cảnh báo: Tắt'}
              </Text>
            </View>
          </View>
        </View>

        {/* Display & Preferences */}
        <Text style={[s.sectionTitle, { color: colors.muted }]}>HIỂN THỊ & DỮ LIỆU</Text>
        <View
          style={[
            s.group,
            !isDark && SHADOWS.card,
            { backgroundColor: colors.card, borderColor: colors.border },
          ]}
        >
          <SettingRow
            icon="credit-card"
            title="Loại tiền tệ chính"
            subtitle={getCurrencyDisplayName(user?.currency || 'VND')}
            onPress={() => setShowCurrency(true)}
            showChevron
          />
          <Divider />
          <SettingRow
            icon={isDark ? 'moon' : 'sun'}
            title="Giao diện tối"
            subtitle={isDark ? 'Đang bật chế độ tối' : 'Đang bật chế độ sáng'}
            toggle={isDark}
            onToggle={() => toggleTheme()}
          />
          <Divider />
          <SettingRow
            icon="bell"
            title="Cảnh báo ngân sách"
            subtitle="Nhận thông báo khi chạm ngưỡng 50/70/80/100%"
            toggle={notifEnabled}
            onToggle={handleToggleNotifications}
            disabled={updatingNotif}
          />
          <Divider />
          <SettingRow
            icon="calendar"
            title="Nhắc ghi chi tiêu hàng ngày"
            subtitle={
              reminderEnabled
                ? `Đồng bộ web • Hẹn lúc ${reminderTime}`
                : 'Tạm tắt (chạm để chọn giờ)'
            }
            toggle={reminderEnabled}
            onToggle={(next) => void handleSaveReminder(next, reminderTime)}
            onPress={() => {
              setReminderTimeDraft(reminderTime);
              setShowReminderModal(true);
            }}
            disabled={updatingReminder}
          />
          <Divider />
          <View style={{ paddingVertical: 12 }}>
            <Text style={[s.rowTitle, { color: colors.text, marginBottom: 8 }]}>
              Gói giao diện (ThemeSkin V2)
            </Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false}>
              <View style={{ flexDirection: 'row', gap: 8 }}>
                {packs.map((pack) => {
                  const active = pack.id === packId;
                  return (
                    <TouchableOpacity
                      key={pack.id}
                      onPress={() => void setPackId(pack.id)}
                      activeOpacity={0.8}
                      accessibilityRole="button"
                      accessibilityState={{ selected: active }}
                      style={{
                        paddingHorizontal: 12,
                        paddingVertical: 8,
                        borderRadius: RADII.button,
                        borderWidth: active ? 2 : 1,
                        borderColor: active ? colors.primary : colors.border,
                        backgroundColor: active ? colors.primarySoftBg : colors.subtle,
                        flexDirection: 'row',
                        alignItems: 'center',
                        gap: 6,
                      }}
                    >
                      <View
                        style={{
                          width: 14,
                          height: 14,
                          borderRadius: 7,
                          backgroundColor: pack.previewSwatches[1],
                          borderWidth: 1,
                          borderColor: pack.previewSwatches[0],
                        }}
                      />
                      <Text
                        style={{
                          fontSize: 12,
                          fontWeight: active ? '700' : '600',
                          color: active ? colors.primaryText : colors.textSecondary,
                        }}
                      >
                        {pack.shortLabel}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </ScrollView>
          </View>
        </View>

        {/* Manage */}
        <Text style={[s.sectionTitle, { color: colors.muted }]}>QUẢN LÝ</Text>
        <View
          style={[
            s.group,
            !isDark && SHADOWS.card,
            { backgroundColor: colors.card, borderColor: colors.border },
          ]}
        >
          <SettingRow
            icon="tag"
            title="Danh mục thu chi"
            subtitle="Thêm, sửa, xoá danh mục và biểu tượng"
            onPress={() => navigation.navigate('CategoryManagement')}
            showChevron
          />
          <Divider />
          <SettingRow
            icon="piggy-bank"
            title="Mục tiêu tiết kiệm"
            subtitle="Quản lý quỹ dự phòng và tích lũy"
            onPress={() => navigation.navigate('Goals')}
            showChevron
          />
        </View>

        {/* Security & Privacy */}
        <Text style={[s.sectionTitle, { color: colors.muted }]}>BẢO MẬT & PHÁP LÝ</Text>
        <View
          style={[
            s.group,
            !isDark && SHADOWS.card,
            { backgroundColor: colors.card, borderColor: colors.border },
          ]}
        >
          <SettingRow
            icon="key-round"
            title="Đổi mật khẩu"
            subtitle="Cập nhật mật khẩu đăng nhập"
            onPress={() => setShowChangePw(true)}
            showChevron
          />
          <Divider />
          <SettingRow
            icon="download"
            title="Xuất dữ liệu cá nhân"
            subtitle="Tải hoặc chia sẻ bản sao JSON của bạn"
            onPress={handleExportData}
            loading={exporting}
            showChevron
          />
          <Divider />
          <SettingRow
            icon="shield-check"
            title="Chính sách quyền riêng tư"
            onPress={() => setLegalDoc('privacy')}
            showChevron
          />
          <Divider />
          <SettingRow
            icon="file-text"
            title="Điều khoản sử dụng"
            onPress={() => setLegalDoc('terms')}
            showChevron
          />
        </View>

        {/* Logout */}
        <TouchableOpacity
          style={[
            s.logoutBtn,
            { backgroundColor: colors.card, borderColor: colors.border },
          ]}
          activeOpacity={0.8}
          disabled={loggingOut}
          onPress={handleLogout}
          accessibilityRole="button"
          accessibilityLabel="Đăng xuất"
        >
          {loggingOut ? (
            <ActivityIndicator color={colors.text} />
          ) : (
            <>
              <Icon name="log-out" size={18} color={colors.text} />
              <Text style={[s.logoutText, { color: colors.text }]}>Đăng xuất</Text>
            </>
          )}
        </TouchableOpacity>

        {/* Danger Zone */}
        <TouchableOpacity
          style={[
            s.dangerBtn,
            { backgroundColor: colors.expenseBg, borderColor: colors.expenseBorder },
          ]}
          activeOpacity={0.8}
          onPress={() => {
            setDeleteConfirmText('');
            setShowDeleteModal(true);
          }}
          accessibilityRole="button"
          accessibilityLabel="Xoá tài khoản vĩnh viễn"
        >
          <Icon name="trash-2" size={18} color={colors.overBudget} />
          <Text style={[s.dangerText, { color: colors.overBudget }]}>
            Xoá tài khoản & toàn bộ dữ liệu
          </Text>
        </TouchableOpacity>
      </ScrollView>

      {/* Edit Name Modal */}
      <Modal visible={showEditName} transparent animationType="slide" onRequestClose={() => setShowEditName(false)}>
        <KeyboardAvoidingView
          style={[s.modalOverlay, { backgroundColor: colors.overlay }]}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
          <View style={[s.modalSheet, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <Text style={[s.modalTitle, { color: colors.text }]}>Đổi tên hiển thị</Text>
            <TextInput
              style={[
                s.fieldInput,
                { backgroundColor: colors.inputBg, borderColor: colors.border, color: colors.text },
              ]}
              value={displayName}
              onChangeText={setDisplayName}
              placeholder="Tên hiển thị"
              placeholderTextColor={colors.muted}
            />
            <View style={s.modalActions}>
              <TouchableOpacity
                style={[s.cancelBtn, { borderColor: colors.border }]}
                onPress={() => setShowEditName(false)}
              >
                <Text style={[s.cancelBtnText, { color: colors.text }]}>Huỷ</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[s.saveBtn, !isDark && SHADOWS.primaryButton, { backgroundColor: colors.primary }]}
                disabled={saving}
                onPress={handleSaveName}
              >
                {saving ? <ActivityIndicator color="#FFFFFF" /> : <Text style={s.saveBtnText}>Lưu</Text>}
              </TouchableOpacity>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* Currency Picker Modal */}
      <Modal visible={showCurrency} transparent animationType="slide" onRequestClose={() => setShowCurrency(false)}>
        <View style={[s.modalOverlay, { backgroundColor: colors.overlay }]}>
          <View style={[s.modalSheet, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <Text style={[s.modalTitle, { color: colors.text }]}>Chọn đơn vị tiền tệ</Text>
            {SUPPORTED_CURRENCIES.map((cur) => {
              const active = (user?.currency || 'VND').toUpperCase() === cur;
              return (
                <TouchableOpacity
                  key={cur}
                  style={[s.currencyRow, { borderBottomColor: colors.border }]}
                  disabled={saving}
                  onPress={() => handleSelectCurrency(cur)}
                  accessibilityRole="button"
                  accessibilityState={{ selected: active }}
                >
                  <Text style={[s.currencyText, { color: colors.text }]}>
                    {getCurrencyDisplayName(cur)}
                  </Text>
                  {active ? <Icon name="check" size={18} color={colors.primaryText} /> : null}
                </TouchableOpacity>
              );
            })}
            <TouchableOpacity
              style={[s.cancelBtn, { borderColor: colors.border, marginTop: 14, flex: 0 }]}
              onPress={() => setShowCurrency(false)}
            >
              <Text style={[s.cancelBtnText, { color: colors.text }]}>Đóng</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* Change Password Modal */}
      <Modal visible={showChangePw} transparent animationType="slide" onRequestClose={() => setShowChangePw(false)}>
        <KeyboardAvoidingView
          style={[s.modalOverlay, { backgroundColor: colors.overlay }]}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
          <View style={[s.modalSheet, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <Text style={[s.modalTitle, { color: colors.text }]}>Đổi mật khẩu</Text>
            <Text style={[s.fieldLabel, { color: colors.muted }]}>Mật khẩu hiện tại</Text>
            <TextInput
              style={[
                s.fieldInput,
                { backgroundColor: colors.inputBg, borderColor: colors.border, color: colors.text },
              ]}
              value={currentPw}
              onChangeText={setCurrentPw}
              secureTextEntry
              placeholder="Nhập mật khẩu hiện tại"
              placeholderTextColor={colors.muted}
            />
            <Text style={[s.fieldLabel, { color: colors.muted }]}>Mật khẩu mới</Text>
            <TextInput
              style={[
                s.fieldInput,
                { backgroundColor: colors.inputBg, borderColor: colors.border, color: colors.text },
              ]}
              value={newPw}
              onChangeText={setNewPw}
              secureTextEntry
              placeholder="≥ 8 ký tự, chữ hoa, số, ký tự đặc biệt"
              placeholderTextColor={colors.muted}
            />
            <Text style={[s.fieldLabel, { color: colors.muted }]}>Xác nhận mật khẩu mới</Text>
            <TextInput
              style={[
                s.fieldInput,
                { backgroundColor: colors.inputBg, borderColor: colors.border, color: colors.text },
              ]}
              value={confirmPw}
              onChangeText={setConfirmPw}
              secureTextEntry
              placeholder="Nhập lại mật khẩu mới"
              placeholderTextColor={colors.muted}
            />
            <View style={s.modalActions}>
              <TouchableOpacity
                style={[s.cancelBtn, { borderColor: colors.border }]}
                onPress={() => setShowChangePw(false)}
              >
                <Text style={[s.cancelBtnText, { color: colors.text }]}>Huỷ</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[s.saveBtn, !isDark && SHADOWS.primaryButton, { backgroundColor: colors.primary }]}
                disabled={saving}
                onPress={handleChangePassword}
              >
                {saving ? (
                  <ActivityIndicator color="#FFFFFF" />
                ) : (
                  <Text style={s.saveBtnText}>Cập nhật</Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* Delete Account Danger Modal */}
      <Modal visible={showDeleteModal} transparent animationType="slide" onRequestClose={() => setShowDeleteModal(false)}>
        <KeyboardAvoidingView
          style={[s.modalOverlay, { backgroundColor: colors.overlay }]}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
          <View style={[s.modalSheet, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <Text style={[s.modalTitle, { color: colors.overBudget }]}>
              Xoá tài khoản vĩnh viễn
            </Text>
            <Text style={[s.modalDesc, { color: colors.textSecondary }]}>
              Thao tác này không thể hoàn tác. Toàn bộ hồ sơ, danh mục, kỳ ngân sách, giao dịch,
              mục tiêu tiết kiệm và thông báo sẽ bị xoá vĩnh viễn khỏi hệ thống.
            </Text>
            <Text style={[s.fieldLabel, { color: colors.muted }]}>
              Nhập XOA để xác nhận xoá tài khoản
            </Text>
            <TextInput
              style={[
                s.fieldInput,
                { backgroundColor: colors.inputBg, borderColor: colors.overBudget, color: colors.text },
              ]}
              value={deleteConfirmText}
              onChangeText={setDeleteConfirmText}
              autoCapitalize="characters"
              placeholder="XOA"
              placeholderTextColor={colors.muted}
            />
            <View style={s.modalActions}>
              <TouchableOpacity
                style={[s.cancelBtn, { borderColor: colors.border }]}
                onPress={() => setShowDeleteModal(false)}
              >
                <Text style={[s.cancelBtnText, { color: colors.text }]}>Huỷ</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[s.saveBtn, { backgroundColor: colors.overBudget }]}
                disabled={deleting}
                onPress={handleDeleteAccount}
              >
                {deleting ? (
                  <ActivityIndicator color="#FFFFFF" />
                ) : (
                  <Text style={s.saveBtnText}>Xoá vĩnh viễn</Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* Daily reminder time modal */}
      <Modal
        visible={showReminderModal}
        transparent
        animationType="slide"
        onRequestClose={() => setShowReminderModal(false)}
      >
        <KeyboardAvoidingView
          style={[s.modalOverlay, { backgroundColor: colors.overlay }]}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
          <View style={[s.modalSheet, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <Text style={[s.modalTitle, { color: colors.text }]}>Giờ nhắc ghi chi tiêu</Text>
            <Text style={[s.fieldLabel, { color: colors.muted }]}>Chọn nhanh</Text>
            <View style={{ flexDirection: 'row', gap: 8, marginBottom: 14 }}>
              {(['19:00', '20:00', '21:00', '22:00'] as const).map((preset) => {
                const active = reminderTimeDraft === preset;
                return (
                  <TouchableOpacity
                    key={preset}
                    onPress={() => setReminderTimeDraft(preset)}
                    style={{
                      flex: 1,
                      paddingVertical: 9,
                      borderRadius: 10,
                      borderWidth: 1,
                      alignItems: 'center',
                      borderColor: active ? colors.primary : colors.border,
                      backgroundColor: active ? colors.primarySoftBg : colors.subtle,
                    }}
                  >
                    <Text
                      style={{
                        fontSize: 13,
                        fontWeight: '700',
                        color: active ? colors.primaryText : colors.textSecondary,
                      }}
                    >
                      {preset}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
            <Text style={[s.fieldLabel, { color: colors.muted }]}>Hoặc nhập giờ (HH:MM)</Text>
            <TextInput
              style={[
                s.fieldInput,
                { backgroundColor: colors.inputBg, borderColor: colors.border, color: colors.text },
              ]}
              value={reminderTimeDraft}
              onChangeText={setReminderTimeDraft}
              placeholder="20:00"
              placeholderTextColor={colors.muted}
              maxLength={5}
            />
            <View style={s.modalActions}>
              <TouchableOpacity
                style={[s.cancelBtn, { borderColor: colors.border }]}
                onPress={() => setShowReminderModal(false)}
              >
                <Text style={[s.cancelBtnText, { color: colors.text }]}>Huỷ</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[s.saveBtn, { backgroundColor: colors.primary }]}
                disabled={updatingReminder}
                onPress={() => void handleSaveReminder(true, reminderTimeDraft)}
              >
                {updatingReminder ? (
                  <ActivityIndicator color="#FFFFFF" />
                ) : (
                  <Text style={s.saveBtnText}>Lưu & bật</Text>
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

function Divider() {
  const { colors } = useTheme();
  return <View style={[s.divider, { backgroundColor: colors.border }]} />;
}

function SettingRow({
  icon,
  title,
  subtitle,
  toggle,
  onToggle,
  onPress,
  showChevron,
  disabled,
  loading,
}: {
  icon: string;
  title: string;
  subtitle?: string;
  toggle?: boolean;
  onToggle?: (v: boolean) => void;
  onPress?: () => void;
  showChevron?: boolean;
  disabled?: boolean;
  loading?: boolean;
}) {
  const { colors } = useTheme();
  const content = (
    <View style={s.settingRow}>
      <View style={s.rowLeft}>
        <View style={[s.rowIcon, { backgroundColor: colors.primarySoftBg }]}>
          <Icon name={icon} size={17} color={colors.primaryText} />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={[s.rowTitle, { color: colors.text }]}>{title}</Text>
          {subtitle ? (
            <Text style={[s.rowSub, { color: colors.muted }]} numberOfLines={2}>
              {subtitle}
            </Text>
          ) : null}
        </View>
      </View>
      {loading ? (
        <ActivityIndicator size="small" color={colors.primary} />
      ) : toggle !== undefined && onToggle ? (
        <Switch
          value={toggle}
          disabled={disabled}
          onValueChange={onToggle}
          trackColor={{ false: colors.border, true: colors.safe }}
          thumbColor="#FFFFFF"
          accessibilityLabel={title}
        />
      ) : showChevron ? (
        <Icon name="chevron-right" size={18} color={colors.muted} />
      ) : null}
    </View>
  );

  if (onPress) {
    return (
      <TouchableOpacity
        activeOpacity={0.75}
        onPress={onPress}
        disabled={disabled || loading}
        accessibilityRole="button"
        accessibilityLabel={title}
      >
        {content}
      </TouchableOpacity>
    );
  }
  return content;
}

const s = StyleSheet.create({
  container: { flex: 1 },
  scroll: { padding: 16, paddingBottom: 40 },
  profileCard: {
    borderRadius: RADII.card,
    borderWidth: 1,
    padding: 20,
    alignItems: 'center',
    marginBottom: 20,
  },
  avatarWrap: { position: 'relative', marginBottom: 10 },
  avatarPlaceholder: {
    width: 68,
    height: 68,
    borderRadius: 34,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarInitial: { fontSize: 26, fontWeight: '800' },
  editBadge: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    width: 24,
    height: 24,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
  },
  userName: { fontSize: 17, fontWeight: '800', marginBottom: 2 },
  userEmail: { fontSize: 13 },
  profilePills: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 8,
    marginTop: 12,
  },
  profilePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: RADII.pill,
    borderWidth: 1,
  },
  profilePillText: { fontSize: 11, fontWeight: '700' },
  sectionTitle: { fontSize: 11, fontWeight: '700', letterSpacing: 0.7, marginBottom: 8, marginLeft: 4 },
  group: {
    borderRadius: RADII.card,
    borderWidth: 1,
    paddingHorizontal: 14,
    marginBottom: 18,
  },
  divider: { height: StyleSheet.hairlineWidth },
  settingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 13,
    gap: 8,
  },
  rowLeft: { flexDirection: 'row', alignItems: 'center', flex: 1 },
  rowIcon: {
    width: 34,
    height: 34,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  rowTitle: { fontSize: 14, fontWeight: '700', marginBottom: 1 },
  rowSub: { fontSize: 12 },
  logoutBtn: {
    borderRadius: RADII.button,
    borderWidth: 1,
    paddingVertical: 13,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginBottom: 10,
  },
  logoutText: { fontSize: 14, fontWeight: '700' },
  dangerBtn: {
    borderRadius: RADII.button,
    borderWidth: 1,
    paddingVertical: 13,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  dangerText: { fontSize: 14, fontWeight: '700' },
  modalOverlay: { flex: 1, justifyContent: 'flex-end' },
  modalSheet: {
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    borderWidth: 1,
    padding: 20,
    paddingBottom: 32,
  },
  modalTitle: { fontSize: 17, fontWeight: '800', marginBottom: 12 },
  modalDesc: { fontSize: 13, lineHeight: 19, marginBottom: 14 },
  fieldLabel: { fontSize: 12, fontWeight: '600', marginBottom: 6 },
  fieldInput: {
    borderWidth: 1,
    borderRadius: RADII.input,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 15,
    marginBottom: 14,
  },
  currencyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 13,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  currencyText: { fontSize: 15, fontWeight: '600' },
  modalActions: { flexDirection: 'row', gap: 12, marginTop: 4 },
  cancelBtn: {
    flex: 1,
    borderWidth: 1,
    borderRadius: RADII.button,
    paddingVertical: 12,
    alignItems: 'center',
  },
  cancelBtnText: { fontWeight: '700' },
  saveBtn: {
    flex: 1,
    borderRadius: RADII.button,
    paddingVertical: 12,
    alignItems: 'center',
  },
  saveBtnText: { color: '#FFFFFF', fontWeight: '700' },
});
