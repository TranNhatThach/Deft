/**
 * ProgressBar — Theme-aware horizontal bar colored by budget threshold.
 */
import React from 'react';
import { View, StyleSheet, ViewStyle } from 'react-native';
import { getBudgetColor } from '../constants/theme';
import { useTheme } from '../context/ThemeContext';

interface ProgressBarProps {
  percent: number;
  height?: number;
  backgroundColor?: string;
  fillColor?: string;
  style?: ViewStyle;
}

export const ProgressBar: React.FC<ProgressBarProps> = ({
  percent,
  height = 6,
  backgroundColor,
  fillColor,
  style,
}) => {
  const { colors } = useTheme();
  const safePercent = Number.isFinite(percent) ? percent : 0;
  const capped = Math.min(Math.max(safePercent, 0), 100);

  return (
    <View
      style={[
        s.track,
        {
          height,
          backgroundColor: backgroundColor ?? colors.subtle,
        },
        style,
      ]}
      accessibilityRole="progressbar"
      accessibilityValue={{ min: 0, max: 100, now: Math.round(capped) }}
    >
      <View
        style={[
          s.fill,
          {
            width: `${capped}%`,
            height,
            backgroundColor: fillColor ?? getBudgetColor(safePercent),
          },
        ]}
      />
    </View>
  );
};

const s = StyleSheet.create({
  track: { width: '100%', borderRadius: 9999, overflow: 'hidden' },
  fill: { borderRadius: 9999 },
});
