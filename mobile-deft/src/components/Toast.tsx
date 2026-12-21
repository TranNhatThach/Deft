/**
 * Toast — Safe-area-aware top notification banner for success/error/info messages.
 */
import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Icon } from './Icon';
import { RADII } from '../constants/theme';
import { useTheme } from '../context/ThemeContext';
import type { ToastType } from '../hooks/useToast';

interface ToastProps {
  message: string;
  type?: ToastType;
  visible: boolean;
}

const ICON_MAP: Record<ToastType, string> = {
  error: 'alert-circle',
  info: 'info',
  success: 'check-circle-2',
};

export const Toast: React.FC<ToastProps> = ({ message, type = 'success', visible }) => {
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
});
