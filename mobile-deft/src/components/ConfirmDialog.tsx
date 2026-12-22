/**
 * ConfirmDialog — Cross-platform confirmation modal (iOS, Android, Expo Web).
 * Replaces React Native's Alert.alert button arrays which are silent no-ops on react-native-web.
 */
import React from 'react';
import {
  ActivityIndicator,
  Modal,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { RADII, SHADOWS } from '../constants/theme';
import { useTheme } from '../context/ThemeContext';
import { Icon } from './Icon';

export interface ConfirmDialogProps {
  visible: boolean;
  title: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  destructive?: boolean;
  loading?: boolean;
  onConfirm: () => void | Promise<void>;
  onCancel: () => void;
}

export const ConfirmDialog: React.FC<ConfirmDialogProps> = ({
  visible,
  title,
  message,
  confirmLabel = 'Xác nhận',
  cancelLabel = 'Huỷ',
  destructive = false,
  loading = false,
  onConfirm,
  onCancel,
}) => {
  const { colors, isDark } = useTheme();
  const accentColor = destructive ? colors.overBudget : colors.primary;

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={loading ? undefined : onCancel}
    >
      <View style={[s.overlay, { backgroundColor: colors.overlay }]}>
        <TouchableOpacity
          style={StyleSheet.absoluteFill}
          activeOpacity={1}
          disabled={loading}
          onPress={onCancel}
          accessibilityRole="button"
          accessibilityLabel="Đóng hộp thoại xác nhận"
        />
        <View
          style={[
            s.dialog,
            !isDark && SHADOWS.elevated,
            { backgroundColor: colors.card, borderColor: colors.border },
          ]}
          accessibilityViewIsModal
        >
          <View
            style={[
              s.iconBadge,
              {
                backgroundColor: destructive ? colors.expenseBg : colors.primarySoftBg,
              },
            ]}
          >
            <Icon
              name={destructive ? 'alert-triangle' : 'info'}
              size={20}
              color={accentColor}
            />
          </View>
          <Text style={[s.title, { color: colors.text }]}>{title}</Text>
          <Text style={[s.message, { color: colors.textSecondary }]}>{message}</Text>

          <View style={s.actions}>
            <TouchableOpacity
              style={[s.btn, s.cancelBtn, { borderColor: colors.border, backgroundColor: colors.subtle }]}
              disabled={loading}
              onPress={onCancel}
              accessibilityRole="button"
              accessibilityLabel={cancelLabel}
            >
              <Text style={[s.cancelText, { color: colors.text }]}>{cancelLabel}</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[s.btn, { backgroundColor: accentColor, opacity: loading ? 0.7 : 1 }]}
              disabled={loading}
              onPress={() => void onConfirm()}
              accessibilityRole="button"
              accessibilityLabel={confirmLabel}
            >
              {loading ? (
                <ActivityIndicator size="small" color="#FFFFFF" />
              ) : (
                <Text style={s.confirmText}>{confirmLabel}</Text>
              )}
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
};

const s = StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 24,
  },
  dialog: {
    width: '100%',
    maxWidth: 360,
    borderRadius: 18,
    borderWidth: 1,
    padding: 20,
    alignItems: 'center',
  },
  iconBadge: {
    width: 44,
    height: 44,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  title: {
    fontSize: 17,
    fontWeight: '700',
    textAlign: 'center',
    marginBottom: 6,
  },
  message: {
    fontSize: 13,
    lineHeight: 19,
    textAlign: 'center',
    marginBottom: 18,
  },
  actions: {
    width: '100%',
    flexDirection: 'row',
    gap: 10,
  },
  btn: {
    flex: 1,
    height: 44,
    borderRadius: RADII.button,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cancelBtn: {
    borderWidth: 1,
  },
  cancelText: {
    fontSize: 14,
    fontWeight: '600',
  },
  confirmText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700',
  },
});
