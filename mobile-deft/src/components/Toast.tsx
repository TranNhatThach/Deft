/**
 * Toast — Safe-area-aware top notification banner with optional Undo/action button.
 */
import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Icon } from './Icon';
import { RADII } from '../constants/theme';
import { useTheme } from '../context/ThemeContext';
import type { ToastType } from '../hooks/useToast';

interface ToastProps {
  message: string;
  type?: ToastType;
  visible: boolean;
  actionLabel?: string;
  onAction?: () => void | Promise<void>;
  onDismiss?: () => void;
}

const ICON_MAP: Record<ToastType, string> = {
  error: 'alert-circle',
  info: 'info',
  success: 'check-circle-2',
};

export const Toast: React.FC<ToastProps> = ({
  message,
  type = 'success',
  visible,
  actionLabel,
  onAction,
  onDismiss,
}) => {
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();

  if (!visible || !message) return null;

  const bgMap: Record<ToastType, string> = {
    error: colors.overBudget,
    info: colors.primary,
    success: colors.safe,
  };

  return (
    <View
      style={[
        s.container,
        {
          top: insets.top + 8,
          backgroundColor: bgMap[type],
        },
      ]}
      accessibilityLiveRegion="polite"
      accessibilityRole="alert"
    >
      <Icon name={ICON_MAP[type]} size={18} color="#FFFFFF" />
      <Text style={s.text}>{message}</Text>
      {actionLabel && onAction ? (
        <TouchableOpacity
          style={s.actionBtn}
          onPress={() => {
            onDismiss?.();
            void onAction();
          }}
          accessibilityRole="button"
          accessibilityLabel={actionLabel}
        >
          <Text style={s.actionText}>{actionLabel}</Text>
        </TouchableOpacity>
      ) : null}
    </View>
  );
};

const s = StyleSheet.create({
  container: {
    position: 'absolute',
    left: 16,
    right: 16,
    borderRadius: RADII.button,
    paddingHorizontal: 14,
    paddingVertical: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    zIndex: 9999,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.18,
    shadowRadius: 10,
    elevation: 8,
  },
  text: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '600',
    flex: 1,
    lineHeight: 18,
  },
  actionBtn: {
    backgroundColor: 'rgba(255,255,255,0.22)',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
  },
  actionText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '800',
  },
});
