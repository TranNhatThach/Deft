/**
 * Badge — Theme-aware pill showing budget status, percentage, or period status.
 */
import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { getBudgetColor, RADII, TABULAR_NUMS } from '../constants/theme';
import { useTheme } from '../context/ThemeContext';

export type BadgeType =
  | 'over_budget'
  | 'warning_80'
  | 'warning_70'
  | 'warning_50'
  | 'period_reminder'
  | 'transaction_alert'
  | 'active'
  | 'closed'
  | 'custom';

interface BadgeProps {
  percent?: number;
  label?: string;
  type?: BadgeType;
  color?: string;
  backgroundColor?: string;
}

export const Badge: React.FC<BadgeProps> = ({
  percent,
  type,
  label,
  color,
  backgroundColor,
}) => {
  const { colors, isDark } = useTheme();

  let bg = backgroundColor ?? colors.primary;
  let text = color ?? '#FFFFFF';
  let lbl = label ?? '';

  if (percent !== undefined) {
    bg = getBudgetColor(percent);
    text = '#FFFFFF';
    lbl = label || (percent >= 100 ? 'Vượt mức' : `${Math.round(percent)}%`);
  } else if (type) {
    const map: Record<string, { bg: string; text: string; label: string }> = {
      over_budget: { bg: colors.overBudget, text: '#FFFFFF', label: 'VƯỢT MỨC' },
      warning_80: { bg: colors.critical, text: '#FFFFFF', label: '80%' },
      warning_70: { bg: colors.warning, text: '#FFFFFF', label: '70%' },
      warning_50: { bg: colors.attention, text: '#FFFFFF', label: '50%' },
      period_reminder: {
        bg: colors.primarySoftBg,
        text: colors.primaryText,
        label: 'CHU KỲ',
      },
      transaction_alert: {
        bg: isDark ? 'rgba(99, 102, 241, 0.14)' : colors.primarySoftBg,
        text: colors.primaryText,
        label: 'BIẾN ĐỘNG',
      },
      active: { bg: colors.primary, text: '#FFFFFF', label: 'Đang chạy' },
      closed: {
        bg: colors.badgeNeutralBg,
        text: colors.badgeNeutralText,
        label: 'Đã đóng',
      },
    };
    const match = map[type];
    if (match) {
      bg = backgroundColor ?? match.bg;
      text = color ?? match.text;
      lbl = label || match.label;
    }
  }

  return (
    <View style={[s.container, { backgroundColor: bg }]}>
      <Text style={[s.text, TABULAR_NUMS, { color: text }]} numberOfLines={1}>
        {lbl}
      </Text>
    </View>
  );
};

const s = StyleSheet.create({
  container: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: RADII.pill,
    alignSelf: 'flex-start',
    justifyContent: 'center',
    alignItems: 'center',
  },
  text: {
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.3,
    textTransform: 'uppercase',
  },
});
