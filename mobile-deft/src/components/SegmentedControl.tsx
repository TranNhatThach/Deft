/**
 * SegmentedControl — Accessible, high-contrast pill toggle with optional Lucide icons.
 */
import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { RADII } from '../constants/theme';
import { useTheme } from '../context/ThemeContext';
import { Icon } from './Icon';

interface Option {
  label: string;
  value: string;
  icon?: string;
  activeColor?: string;
  activeTextColor?: string;
}

interface SegmentedControlProps {
  options: Option[];
  selectedValue: string;
  onChange: (value: string) => void;
  activeColor?: string;
  activeTextColor?: string;
}

function getContrastText(hex: string): string {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return '#FFFFFF';
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  if ([r, g, b].some((v) => Number.isNaN(v))) return '#FFFFFF';
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return luminance > 0.65 ? '#18181B' : '#FFFFFF';
}

export const SegmentedControl: React.FC<SegmentedControlProps> = ({
  options,
  selectedValue,
  onChange,
  activeColor,
  activeTextColor,
}) => {
  const { colors } = useTheme();

  return (
    <View style={[s.container, { backgroundColor: colors.subtle, borderColor: colors.border }]}>
      {options.map((opt) => {
        const active = opt.value === selectedValue;
        const resolvedBg = active
          ? opt.activeColor ||
            activeColor ||
            (opt.value === 'expense'
              ? colors.overBudget
              : opt.value === 'income'
                ? colors.safe
                : colors.primary)
          : 'transparent';
        const resolvedText = active
          ? opt.activeTextColor || activeTextColor || getContrastText(resolvedBg)
          : colors.textSecondary;

        return (
          <TouchableOpacity
            key={opt.value}
            activeOpacity={0.8}
            style={[s.segment, active && { backgroundColor: resolvedBg }]}
            onPress={() => onChange(opt.value)}
            accessibilityRole="tab"
            accessibilityState={{ selected: active }}
            accessibilityLabel={opt.label}
          >
            {opt.icon ? (
              <Icon name={opt.icon} size={15} color={resolvedText} strokeWidth={2} />
            ) : null}
            <Text style={[s.text, { color: resolvedText }]}>{opt.label}</Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );
};

const s = StyleSheet.create({
  container: {
    flexDirection: 'row',
    borderRadius: RADII.button,
    padding: 4,
    borderWidth: 1,
  },
  segment: {
    flex: 1,
    minHeight: 40,
    paddingVertical: 9,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    borderRadius: RADII.button - 3,
  },
  text: {
    fontSize: 13,
    fontWeight: '700',
  },
});
