/**
 * CategoryDonut — Pure react-native-svg donut ring showing spending share by category.
 */
import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import Svg, { Circle, G } from 'react-native-svg';
import { RADII, SHADOWS, TABULAR_NUMS, formatCurrency } from '../constants/theme';
import { useTheme } from '../context/ThemeContext';
import type { DashboardCategoryBudget } from '../api/mappers';

const SERIES_COLORS = [
  '#2563EB',
  '#0EA5E9',
  '#10B981',
  '#F59E0B',
  '#6366F1',
  '#EC4899',
  '#647899',
] as const;

interface CategoryDonutProps {
  categories: DashboardCategoryBudget[];
  totalSpent: number;
  currency: string;
  onSelectCategory?: (categoryId: string, categoryName: string) => void;
}

const SIZE = 148;
const STROKE = 18;
const RADIUS = (SIZE - STROKE) / 2;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

export const CategoryDonut: React.FC<CategoryDonutProps> = ({
  categories,
  totalSpent,
  currency,
  onSelectCategory,
}) => {
  const { colors, isDark } = useTheme();

  const positive = categories
    .filter((c) => Number(c.spent) > 0)
    .sort((a, b) => Number(b.spent) - Number(a.spent));

  if (positive.length === 0) return null;

  const effectiveTotal =
    totalSpent > 0 ? totalSpent : positive.reduce((sum, c) => sum + Number(c.spent), 0);

  const head = positive.slice(0, 5);
  const tail = positive.slice(5);
  const slices = head.map((cat, idx) => ({
    id: cat.categoryId || cat.id,
    name: cat.categoryName,
    amount: Number(cat.spent),
    share: effectiveTotal > 0 ? (Number(cat.spent) / effectiveTotal) * 100 : 0,
    color: SERIES_COLORS[idx % SERIES_COLORS.length],
    clickable: true,
  }));

  if (tail.length > 0) {
    const otherAmt = tail.reduce((sum, c) => sum + Number(c.spent), 0);
    slices.push({
      id: '__other__',
      name: 'Danh mục khác',
      amount: otherAmt,
      share: effectiveTotal > 0 ? (otherAmt / effectiveTotal) * 100 : 0,
      color: SERIES_COLORS[6],
      clickable: false,
    });
  }

  let runningOffset = 0;
  const topSlice = slices[0];

  return (
    <View
      style={[
        s.card,
        !isDark && SHADOWS.card,
        { backgroundColor: colors.card, borderColor: colors.border },
      ]}
    >
      <View style={s.headerRow}>
        <Text style={[s.title, { color: colors.text }]}>Tỷ trọng chi tiêu</Text>
        <Text style={[s.subtitle, { color: colors.muted }]}>Theo danh mục</Text>
      </View>

      <View style={s.bodyRow}>
        <View style={s.ringWrap}>
          <Svg width={SIZE} height={SIZE}>
            <Circle
              cx={SIZE / 2}
              cy={SIZE / 2}
              r={RADIUS}
              stroke={colors.subtle}
              strokeWidth={STROKE}
              fill="none"
            />
            <G rotation={-90} origin={`${SIZE / 2}, ${SIZE / 2}`}>
              {slices.map((slice) => {
                const segLen = Math.max(0, (slice.share / 100) * CIRCUMFERENCE - 2);
                const dashOffset = -runningOffset;
                runningOffset += (slice.share / 100) * CIRCUMFERENCE;
                return (
                  <Circle
                    key={slice.id}
                    cx={SIZE / 2}
                    cy={SIZE / 2}
                    r={RADIUS}
                    stroke={slice.color}
                    strokeWidth={STROKE}
                    fill="none"
                    strokeDasharray={`${segLen} ${CIRCUMFERENCE}`}
                    strokeDashoffset={dashOffset}
                    strokeLinecap="round"
                  />
                );
              })}
            </G>
          </Svg>
          <View style={s.centerOverlay} pointerEvents="none">
            <Text style={[s.centerLabel, { color: colors.muted }]}>Cao nhất</Text>
            <Text style={[s.centerPct, TABULAR_NUMS, { color: colors.text }]}>
              {Math.round(topSlice.share)}%
            </Text>
            <Text style={[s.centerName, { color: colors.textSecondary }]} numberOfLines={1}>
              {topSlice.name}
            </Text>
          </View>
        </View>

        <View style={s.legendCol}>
          {slices.map((slice) => {
            const rowContent = (
              <View style={s.legendRow}>
                <View style={[s.dot, { backgroundColor: slice.color }]} />
                <View style={{ flex: 1 }}>
                  <Text style={[s.legendName, { color: colors.text }]} numberOfLines={1}>
                    {slice.name}
                  </Text>
                  <Text style={[s.legendAmt, TABULAR_NUMS, { color: colors.muted }]} numberOfLines={1}>
                    {Math.round(slice.share)}% · {formatCurrency(slice.amount, currency)}
                  </Text>
                </View>
              </View>
            );

            if (slice.clickable && onSelectCategory) {
              return (
                <TouchableOpacity
                  key={slice.id}
                  activeOpacity={0.75}
                  onPress={() => onSelectCategory(slice.id, slice.name)}
                  accessibilityRole="button"
                  accessibilityLabel={`Xem giao dịch ${slice.name}`}
                >
                  {rowContent}
                </TouchableOpacity>
              );
            }
            return <View key={slice.id}>{rowContent}</View>;
          })}
        </View>
      </View>
    </View>
  );
};

const s = StyleSheet.create({
  card: {
    borderRadius: RADII.card,
    borderWidth: 1,
    padding: 16,
    marginBottom: 14,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  title: { fontSize: 14, fontWeight: '700' },
  subtitle: { fontSize: 11, fontWeight: '500' },
  bodyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  ringWrap: {
    width: SIZE,
    height: SIZE,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  centerOverlay: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
    width: SIZE - STROKE * 2 - 12,
  },
  centerLabel: { fontSize: 9, fontWeight: '700', textTransform: 'uppercase', letterSpacing: 0.4 },
  centerPct: { fontSize: 22, fontWeight: '800', letterSpacing: -0.5 },
  centerName: { fontSize: 10, fontWeight: '600', textAlign: 'center' },
  legendCol: { flex: 1, gap: 9 },
  legendRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  dot: { width: 8, height: 8, borderRadius: 4 },
  legendName: { fontSize: 12, fontWeight: '700' },
  legendAmt: { fontSize: 10, marginTop: 1 },
});
