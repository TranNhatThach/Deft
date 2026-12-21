/**
 * CategoryCard — Theme-aware dashboard card showing category budget progress and metrics.
 */
import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Icon } from './Icon';
import { ProgressBar } from './ProgressBar';
import { Badge } from './Badge';
import { RADII, SHADOWS, TABULAR_NUMS, formatNumberOnly } from '../constants/theme';
import { useTheme } from '../context/ThemeContext';

interface Budget {
  id: string;
  categoryName: string;
  categoryIcon: string;
  amount: number;
  spent: number;
  percent: number;
}

interface CategoryCardProps {
  budget: Budget;
  currency?: string;
  onPress?: () => void;
}

export const CategoryCard: React.FC<CategoryCardProps> = ({
  budget,
  currency = 'VND',
  onPress,
}) => {
  const { colors, isDark } = useTheme();
  const over = budget.spent > budget.amount && budget.amount >= 0;
  const diff = over ? budget.spent - budget.amount : budget.amount - budget.spent;

  const iconBg = over
    ? colors.expenseBg
    : budget.percent >= 80
      ? colors.warningBg
      : colors.primarySoftBg;
  const iconColor = over
    ? colors.overBudget
    : budget.percent >= 80
      ? colors.warning
      : colors.primaryText;

  return (
    <TouchableOpacity
      activeOpacity={0.8}
      onPress={onPress}
      style={[
        s.card,
        !isDark && SHADOWS.card,
        {
          backgroundColor: colors.card,
          borderColor: over ? colors.expenseBorder : colors.border,
          borderLeftWidth: over ? 3 : 1,
          borderLeftColor: over ? colors.overBudget : colors.border,
        },
      ]}
      accessibilityRole="button"
      accessibilityLabel={`Danh mục ${budget.categoryName}, đã chi ${formatNumberOnly(budget.spent, currency)} trên ${formatNumberOnly(budget.amount, currency)}`}
    >
      <View style={s.headerRow}>
        <View style={s.leftHeader}>
          <View style={[s.iconCircle, { backgroundColor: iconBg }]}>
            <Icon name={budget.categoryIcon || 'tag'} size={18} color={iconColor} />
          </View>
          <Text style={[s.title, { color: colors.text }]} numberOfLines={1}>
            {budget.categoryName}
          </Text>
        </View>
        {over ? (
          <Badge label="Vượt mức" percent={100} />
        ) : (
          <Badge percent={Math.round(budget.percent)} />
        )}
      </View>

      <View style={s.progressWrap}>
        <ProgressBar percent={budget.percent} height={6} />
      </View>

      <View style={[s.metricsRow, { backgroundColor: colors.subtle }]}>
        <View style={s.metric}>
          <Text style={[s.metricLabel, { color: colors.muted }]}>Đã chi</Text>
          <Text
            style={[
              s.metricVal,
              TABULAR_NUMS,
              { color: over ? colors.overBudget : colors.text },
            ]}
          >
            {formatNumberOnly(budget.spent, currency)}
          </Text>
        </View>
        <View style={[s.metricDivider, { backgroundColor: colors.border }]} />
        <View style={[s.metric, { alignItems: 'center' }]}>
          <Text style={[s.metricLabel, { color: colors.muted }]}>
            {over ? 'Vượt quá' : 'Còn lại'}
          </Text>
          <Text
            style={[
              s.metricVal,
              TABULAR_NUMS,
              { color: over ? colors.overBudget : colors.text },
            ]}
          >
            {over
              ? `-${formatNumberOnly(diff, currency)}`
              : formatNumberOnly(diff, currency)}
          </Text>
        </View>
        <View style={[s.metricDivider, { backgroundColor: colors.border }]} />
        <View style={s.metricRight}>
          <Text style={[s.metricLabel, { color: colors.muted }]}>Hạn mức</Text>
          <Text style={[s.metricVal, TABULAR_NUMS, { color: colors.text }]}>
            {formatNumberOnly(budget.amount, currency)}
          </Text>
        </View>
      </View>
    </TouchableOpacity>
  );
};

const s = StyleSheet.create({
  card: {
    borderRadius: RADII.card,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
    gap: 8,
  },
  leftHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  iconCircle: {
    width: 38,
    height: 38,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  title: {
    fontSize: 15,
    fontWeight: '700',
    flex: 1,
  },
  progressWrap: {
    marginBottom: 12,
  },
  metricsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  metricDivider: {
    width: StyleSheet.hairlineWidth,
    height: 24,
    marginHorizontal: 6,
  },
  metric: {
    flex: 1,
  },
  metricRight: {
    flex: 1,
    alignItems: 'flex-end',
  },
  metricLabel: {
    fontSize: 11,
    marginBottom: 2,
  },
  metricVal: {
    fontSize: 13,
    fontWeight: '600',
  },
});
