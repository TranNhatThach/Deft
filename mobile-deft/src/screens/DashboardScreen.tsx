/**
 * DashboardScreen — Summary metrics, weekly bars preview, savings goals link, and categories.
 */
import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  ActivityIndicator,
  TouchableOpacity,
  RefreshControl,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { Header } from '../components/Header';
import { CategoryCard } from '../components/CategoryCard';
import { CategoryDonut } from '../components/CategoryDonut';
import { ProgressBar } from '../components/ProgressBar';
import { Icon } from '../components/Icon';
import { Toast } from '../components/Toast';
import { SmartQuickAddBar } from '../components/SmartQuickAddBar';
import {
  RADII,
  SHADOWS,
  TABULAR_NUMS,
  formatCurrency,
  formatNumberOnly,
  getBudgetColor,
  getCurrencyUnitLabel,
} from '../constants/theme';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { useToast } from '../hooks/useToast';
import {
  applyRecurring,
  createPeriod,
  getDashboardSummary,
  getWeeklyAnalytics,
  listCategories,
  listRecurring,
  listSavingsGoals,
  listTransactionsPaginated,
  upsertCategoryBudget,
} from '../api/services';
import { currentMonthPeriodDates, extractApiErrorMessage, todayIsoDate } from '../api/mappers';
import type { DashboardSummary, TransactionListItem } from '../api/mappers';
import type {
  BudgetPeriodWeeklyAnalyticsResponse,
  Category,
  RecurringTransaction,
  SavingsGoal,
} from '../../../shared/types';

const STUDENT_PRESETS = [
  { id: 'saver', label: 'Tiết kiệm', amount: 3_000_000, desc: 'Tối giản ký túc xá / nấu ăn' },
  { id: 'standard', label: 'Tiêu chuẩn', amount: 5_000_000, desc: 'Cân bằng sinh hoạt sinh viên' },
  { id: 'comfort', label: 'Thoải mái', amount: 8_000_000, desc: 'Học tập + ngoại khóa linh hoạt' },
] as const;

export const DashboardScreen = ({ navigation }: any) => {
  const { user } = useAuth();
  const { colors, isDark } = useTheme();
  const { toast, showToast } = useToast();
  const currency = user?.currency || 'VND';

  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [weekly, setWeekly] = useState<BudgetPeriodWeeklyAnalyticsResponse | null>(null);
  const [goals, setGoals] = useState<SavingsGoal[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [dueRecurring, setDueRecurring] = useState<RecurringTransaction[]>([]);
  const [applyingDueId, setApplyingDueId] = useState<string | null>(null);
  const [recentTxns, setRecentTxns] = useState<TransactionListItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [creatingPresetId, setCreatingPresetId] = useState<string | null>(null);
  const [error, setError] = useState('');

  const loadData = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    else setLoading(true);
    setError('');
    try {
      const [sum, goalsData, txPage, catsData, recData] = await Promise.all([
        getDashboardSummary(),
        listSavingsGoals().catch(() => [] as SavingsGoal[]),
        listTransactionsPaginated({ page: 1, limit: 5 }).catch(() => null),
        listCategories().catch(() => [] as Category[]),
        listRecurring().catch(() => [] as RecurringTransaction[]),
      ]);
      const today = todayIsoDate();
      setSummary(sum);
      setGoals(goalsData);
      setCategories(catsData);
      setDueRecurring(
        recData.filter((r) => r.is_active && r.next_due_date.split('T')[0] <= today),
      );
      setRecentTxns(txPage?.items ?? []);
      if (sum.periodId) {
        const weeklyData = await getWeeklyAnalytics(sum.periodId).catch(() => null);
        setWeekly(weeklyData);
      } else {
        setWeekly(null);
      }
    } catch (err) {
      setError(extractApiErrorMessage(err, 'Không tải được dữ liệu ngân sách.'));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  const handleApplyPreset = async (preset: (typeof STUDENT_PRESETS)[number]) => {
    setCreatingPresetId(preset.id);
    try {
      const dates = currentMonthPeriodDates();
      const createdPeriod = await createPeriod({
        ...dates,
        total_limit: preset.amount,
      });

      const expenseCats = categories.filter((c) => c.type === 'expense').slice(0, 6);
      if (expenseCats.length > 0) {
        const perCat = Math.floor(preset.amount / expenseCats.length / 1000) * 1000;
        const finalPerCat = perCat > 0 ? perCat : Math.floor(preset.amount / expenseCats.length);
        await Promise.all(
          expenseCats.map((cat) =>
            upsertCategoryBudget(createdPeriod.id, {
              category_id: cat.id,
              limit_amount: finalPerCat,
            }).catch(() => null),
          ),
        );
      }

      showToast(
        `Đã khởi tạo gói ${preset.label} (${formatCurrency(preset.amount, currency)}).`,
        'success',
      );
      await loadData(false);
    } catch (err) {
      showToast(extractApiErrorMessage(err, 'Không tạo được kỳ ngân sách nhanh.'), 'error');
    } finally {
      setCreatingPresetId(null);
    }
  };

  const handleApplyDueRecurring = async (item: RecurringTransaction) => {
    setApplyingDueId(item.id);
    try {
      await applyRecurring(item.id);
      showToast(`Đã ghi "${item.note || item.category?.name || 'giao dịch định kỳ'}".`, 'success');
      await loadData(true);
    } catch (err) {
      showToast(extractApiErrorMessage(err, 'Không ghi được giao dịch định kỳ.'), 'error');
    } finally {
      setApplyingDueId(null);
    }
  };

  useFocusEffect(
    useCallback(() => {
      loadData(false);
    }, [loadData]),
  );

  const hasPeriod = !!summary?.periodId;
  const budgets = summary?.categories ?? [];
  const totalSaved = goals.reduce((acc, g) => acc + Number(g.saved_amount || 0), 0);
  const totalGoalTarget = goals.reduce((acc, g) => acc + Number(g.target_amount || 0), 0);

  return (
    <View style={[s.container, { backgroundColor: colors.background }]}>
      <Toast message={toast.message} type={toast.type} visible={toast.visible} />
      <Header
        title="DEFT"
        showNotifications
        onNotificationsPress={() => navigation.navigate('Notifications')}
      />

      <ScrollView
        contentContainerStyle={s.scroll}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => loadData(true)}
            tintColor={colors.primary}
            colors={[colors.primary]}
          />
        }
      >
        {hasPeriod && categories.length > 0 ? (
          <SmartQuickAddBar
            categories={categories}
            currency={currency}
            onCreated={() => void loadData(true)}
            onNotify={showToast}
          />
        ) : null}

        {dueRecurring.length > 0 ? (
          <TouchableOpacity
            activeOpacity={0.88}
            onPress={() => navigation.navigate('BudgetTab')}
            style={[
              s.dueBanner,
              {
                backgroundColor: colors.warningBg,
                borderColor: colors.primaryBorder,
              },
            ]}
            accessibilityRole="button"
            accessibilityLabel="Xem các khoản định kỳ đến hạn"
          >
            <View style={[s.dueIcon, { backgroundColor: colors.card }]}>
              <Icon name="calendar" size={16} color={colors.warning} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[s.dueTitle, { color: colors.text }]} numberOfLines={1}>
                {dueRecurring.length === 1
                  ? '1 khoản định kỳ đến hạn'
                  : `${dueRecurring.length} khoản định kỳ đến hạn`}
              </Text>
              <Text style={[s.dueSub, TABULAR_NUMS, { color: colors.textSecondary }]} numberOfLines={1}>
                {dueRecurring[0].note || dueRecurring[0].category?.name || 'Giao dịch định kỳ'} •{' '}
                {formatCurrency(Number(dueRecurring[0].amount), currency)}
              </Text>
            </View>
            <TouchableOpacity
              style={[s.dueActionBtn, { backgroundColor: colors.primary }]}
              disabled={applyingDueId === dueRecurring[0].id}
              onPress={() => void handleApplyDueRecurring(dueRecurring[0])}
              accessibilityRole="button"
              accessibilityLabel="Ghi nhanh khoản định kỳ đến hạn"
            >
              {applyingDueId === dueRecurring[0].id ? (
                <ActivityIndicator size="small" color="#FFFFFF" />
              ) : (
                <Text style={s.dueActionText}>Ghi ngay</Text>
              )}
            </TouchableOpacity>
          </TouchableOpacity>
        ) : null}

        {error ? (
          <View
            style={[
              s.errorBox,
              { backgroundColor: colors.expenseBg, borderColor: colors.expenseBorder },
            ]}
          >
            <Icon name="alert-circle" size={18} color={colors.overBudget} />
            <Text style={[s.errorText, { color: colors.expenseText }]}>{error}</Text>
            <TouchableOpacity
              onPress={() => loadData(false)}
              style={[s.retryBtn, { backgroundColor: colors.overBudget }]}
              accessibilityRole="button"
              accessibilityLabel="Tải lại bảng điều khiển"
            >
              <Text style={s.retryText}>Thử lại</Text>
            </TouchableOpacity>
          </View>
        ) : null}

        {loading && !summary ? (
          <View style={[s.skeletonCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <ActivityIndicator size="large" color={colors.primary} />
            <Text style={[s.skeletonLabel, { color: colors.muted }]}>
              Đang tải tổng quan ngân sách...
            </Text>
          </View>
        ) : !hasPeriod ? (
          <View
            style={[
              s.wizardCard,
              !isDark && SHADOWS.card,
              { backgroundColor: colors.card, borderColor: colors.border },
            ]}
          >
            <View style={s.wizardHeader}>
              <View style={[s.emptyIcon, { backgroundColor: colors.primarySoftBg, marginBottom: 0 }]}>
                <Icon name="zap" size={22} color={colors.primaryText} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={[s.wizardBadge, { color: colors.primaryText }]}>
                  THIẾT LẬP 30 GIÂY
                </Text>
                <Text style={[s.emptyTitle, { color: colors.text, marginBottom: 2 }]}>
                  Chọn ngân sách tháng đầu tiên
                </Text>
              </View>
            </View>
            <Text style={[s.emptySub, { color: colors.muted, textAlign: 'left', marginBottom: 14 }]}>
              DEFT sẽ tạo kỳ tháng này và tự chia đều hạn mức cho tối đa 6 danh mục chi tiêu của bạn.
            </Text>

            <View style={s.presetList}>
              {STUDENT_PRESETS.map((preset) => {
                const busy = creatingPresetId === preset.id;
                return (
                  <TouchableOpacity
                    key={preset.id}
                    activeOpacity={0.85}
                    disabled={creatingPresetId !== null}
                    onPress={() => void handleApplyPreset(preset)}
                    style={[
                      s.presetCard,
                      {
                        backgroundColor: colors.subtle,
                        borderColor:
                          preset.id === 'standard' ? colors.primaryBorder : colors.border,
                      },
                    ]}
                    accessibilityRole="button"
                    accessibilityLabel={`Chọn gói ${preset.label} ${formatCurrency(preset.amount, currency)}`}
                  >
                    <View style={{ flex: 1 }}>
                      <View style={s.presetTitleRow}>
                        <Text style={[s.presetTitle, { color: colors.text }]}>{preset.label}</Text>
                        {preset.id === 'standard' ? (
                          <View style={[s.recBadge, { backgroundColor: colors.primarySoftBg }]}>
                            <Text style={[s.recBadgeText, { color: colors.primaryText }]}>
                              Phổ biến
                            </Text>
                          </View>
                        ) : null}
                      </View>
                      <Text style={[s.presetDesc, { color: colors.muted }]}>{preset.desc}</Text>
                    </View>
                    {busy ? (
                      <ActivityIndicator size="small" color={colors.primary} />
                    ) : (
                      <Text style={[s.presetAmt, TABULAR_NUMS, { color: colors.primaryText }]}>
                        {formatCurrency(preset.amount, currency)}
                      </Text>
                    )}
                  </TouchableOpacity>
                );
              })}
            </View>

            <TouchableOpacity
              style={[
                s.customPeriodBtn,
                { borderColor: colors.border, backgroundColor: colors.card },
              ]}
              onPress={() => navigation.navigate('BudgetTab')}
              accessibilityRole="button"
              accessibilityLabel="Tự tùy chỉnh kỳ ngân sách"
            >
              <Text style={[s.customPeriodText, { color: colors.textSecondary }]}>
                Hoặc tự nhập hạn mức riêng
              </Text>
              <Icon name="chevron-right" size={15} color={colors.muted} />
            </TouchableOpacity>
          </View>
        ) : (
          <>
            {/* DEFT Signature Deep-Navy Hero Card */}
            <View
              style={[
                s.heroCard,
                { backgroundColor: isDark ? '#142447' : '#0F1D3A' },
              ]}
            >
              <View style={s.summaryTop}>
                <Text style={s.heroLabel}>
                  {summary.totalRemaining < 0 ? 'Đã vượt hạn mức' : 'Ngân sách còn lại'}
                </Text>
                <View style={s.heroBadgeRow}>
                  {summary.daysLeft > 0 ? (
                    <View style={s.heroForecastPill}>
                      <Icon name="calendar" size={11} color="#E0F2FE" />
                      <Text style={[s.heroForecastText, TABULAR_NUMS]}>
                        Còn {summary.daysLeft} ngày
                      </Text>
                    </View>
                  ) : summary.forecastDaysLeft !== null ? (
                    <View style={s.heroForecastPill}>
                      <Icon name="calendar" size={11} color="#E0F2FE" />
                      <Text style={[s.heroForecastText, TABULAR_NUMS]}>
                        Dự kiến {summary.forecastDaysLeft} ngày
                      </Text>
                    </View>
                  ) : null}
                </View>
              </View>

              <View style={s.summaryAmountRow}>
                <Text style={[s.heroAmount, TABULAR_NUMS]}>
                  {summary.totalRemaining < 0 ? '-' : ''}
                  {formatNumberOnly(Math.abs(summary.totalRemaining), currency)}{' '}
                  <Text style={s.heroUnit}>{getCurrencyUnitLabel(currency)}</Text>
                </Text>
                <View style={s.heroPctPill}>
                  <Text style={[s.heroPctText, TABULAR_NUMS]}>
                    {Math.round(summary.spentPercent)}%
                  </Text>
                </View>
              </View>

              <View style={s.safeDailyBanner}>
                <Icon name="shield-check" size={14} color="#6EE7B7" />
                <Text style={[s.safeDailyText, TABULAR_NUMS]}>
                  {summary.totalRemaining > 0 && summary.safeToSpendPerDay > 0
                    ? `Được tiêu ~${formatCurrency(summary.safeToSpendPerDay, currency)}/ngày`
                    : summary.totalRemaining <= 0
                      ? 'Nên tạm dừng chi tiêu không thiết yếu'
                      : 'Chưa có đủ dữ liệu để tính mức chi/ngày'}
                </Text>
              </View>

              <View style={{ marginBottom: 6 }}>
                <ProgressBar
                  percent={summary.spentPercent}
                  height={8}
                  backgroundColor="rgba(255,255,255,0.18)"
                  fillColor={
                    summary.spentPercent < 50 ? '#34D399' : getBudgetColor(summary.spentPercent)
                  }
                />
              </View>

              <View style={s.heroMetaRow}>
                <Text style={[s.heroMetaText, TABULAR_NUMS]}>
                  Hạn mức: {formatCurrency(summary.totalLimit, currency)}
                </Text>
                <Text style={[s.heroMetaText, TABULAR_NUMS]}>
                  Đã chi {Math.round(summary.spentPercent)}%
                </Text>
              </View>

              <View style={s.heroStrip}>
                <View style={s.heroStripItem}>
                  <Text style={s.heroStripLabel}>Đã chi</Text>
                  <Text style={[s.heroStripVal, TABULAR_NUMS]} numberOfLines={1}>
                    {formatCurrency(summary.totalSpent, currency)}
                  </Text>
                </View>
                <View style={s.heroStripDivider} />
                <View style={s.heroStripItem}>
                  <Text style={s.heroStripLabel}>Thu nhập</Text>
                  <Text style={[s.heroStripVal, TABULAR_NUMS, { color: '#6EE7B7' }]} numberOfLines={1}>
                    +{formatCurrency(summary.totalIncome, currency)}
                  </Text>
                </View>
                <View style={s.heroStripDivider} />
                <View style={s.heroStripItem}>
                  <Text style={s.heroStripLabel}>Dòng tiền</Text>
                  <Text
                    style={[
                      s.heroStripVal,
                      TABULAR_NUMS,
                      { color: summary.cashRemaining < 0 ? '#FDA4AF' : '#FFFFFF' },
                    ]}
                    numberOfLines={1}
                  >
                    {formatCurrency(summary.cashRemaining, currency)}
                  </Text>
                </View>
              </View>
            </View>

            {/* Plain-Language Pacing Insight Banner */}
            <TouchableOpacity
              activeOpacity={0.85}
              onPress={() =>
                navigation.navigate(summary.spentPercent >= 80 ? 'BudgetTab' : 'TransactionsTab')
              }
              style={[
                s.insightBanner,
                {
                  backgroundColor:
                    summary.spentPercent >= 100
                      ? colors.expenseBg
                      : summary.spentPercent >= 70
                        ? colors.warningBg
                        : colors.primarySoftBg,
                  borderColor:
                    summary.spentPercent >= 100
                      ? colors.expenseBorder
                      : colors.primaryBorder,
                },
              ]}
            >
              <Icon
                name={
                  summary.spentPercent >= 100
                    ? 'alert-triangle'
                    : summary.spentPercent >= 70
                      ? 'trending-up'
                      : 'shield-check'
                }
                size={18}
                color={
                  summary.spentPercent >= 100
                    ? colors.overBudget
                    : summary.spentPercent >= 70
                      ? colors.warning
                      : colors.primaryText
                }
              />
              <Text style={[s.insightText, { color: colors.text }]}>
                {summary.spentPercent >= 100
                  ? `Bạn đã vượt hạn mức ${formatCurrency(Math.abs(summary.totalRemaining), currency)}. Chạm để điều chỉnh ngân sách.`
                  : summary.forecastDaysLeft !== null
                    ? `Đã dùng ${Math.round(summary.spentPercent)}% ngân sách kỳ. Với tốc độ hiện tại, còn khoảng ${summary.forecastDaysLeft} ngày.`
                    : `Đã dùng ${Math.round(summary.spentPercent)}% ngân sách kỳ hiện tại. Chạm để xem giao dịch.`}
              </Text>
              <Icon name="chevron-right" size={16} color={colors.muted} />
            </TouchableOpacity>

            <CategoryDonut
              categories={budgets}
              totalSpent={summary.totalSpent}
              currency={currency}
              onSelectCategory={(categoryId, categoryName) =>
                navigation.navigate('TransactionsTab', { categoryId, categoryName })
              }
            />

            {weekly && weekly.weeks.length > 0 ? (
              <WeeklyBarsCard weekly={weekly} currency={currency} />
            ) : null}
          </>
        )}

        <TouchableOpacity
          style={[s.goalsCard, { backgroundColor: colors.card, borderColor: colors.border }]}
          onPress={() => navigation.navigate('Goals')}
          activeOpacity={0.8}
          accessibilityRole="button"
          accessibilityLabel="Mở mục tiêu tiết kiệm"
        >
          <View style={[s.goalsIcon, { backgroundColor: colors.incomeBg }]}>
            <Icon name="piggy-bank" size={20} color={colors.incomeText} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={[s.goalsTitle, { color: colors.text }]}>Mục tiêu tiết kiệm</Text>
            <Text style={[s.goalsSub, TABULAR_NUMS, { color: colors.muted }]}>
              {goals.length === 0
                ? 'Tạo mục tiêu tích lũy đầu tiên'
                : `${goals.length} mục tiêu • ${formatCurrency(totalSaved, currency)} / ${formatCurrency(totalGoalTarget, currency)}`}
            </Text>
          </View>
          <Icon name="chevron-right" size={18} color={colors.muted} />
        </TouchableOpacity>

        {hasPeriod ? (
          <>
            <View style={s.sectionHeader}>
              <Text style={[s.sectionTitle, { color: colors.text }]}>Chi tiết danh mục</Text>
              <TouchableOpacity
                style={s.linkBtn}
                onPress={() => navigation.navigate('BudgetTab')}
                accessibilityRole="button"
              >
                <Text style={[s.linkText, { color: colors.primaryText }]}>Quản lý</Text>
                <Icon name="chevron-right" size={14} color={colors.primaryText} />
              </TouchableOpacity>
            </View>

            {budgets.length === 0 ? (
              <View style={[s.miniEmpty, { backgroundColor: colors.card, borderColor: colors.border }]}>
                <Text style={[s.emptySub, { color: colors.muted }]}>
                  Chưa đặt hạn mức danh mục. Vào tab Ngân sách để thiết lập.
                </Text>
              </View>
            ) : (
              budgets.map((b) => (
                <CategoryCard
                  key={b.id}
                  budget={b}
                  currency={currency}
                  onPress={() =>
                    navigation.navigate('TransactionsTab', {
                      categoryId: b.categoryId,
                      categoryName: b.categoryName,
                    })
                  }
                />
              ))
            )}
          </>
        ) : null}

        {/* Recent Transactions on Home */}
        <View style={[s.sectionHeader, { marginTop: 8 }]}>
          <Text style={[s.sectionTitle, { color: colors.text }]}>Giao dịch gần đây</Text>
          <TouchableOpacity
            style={s.linkBtn}
            onPress={() => navigation.navigate('TransactionsTab')}
            accessibilityRole="button"
          >
            <Text style={[s.linkText, { color: colors.primaryText }]}>Xem tất cả</Text>
            <Icon name="chevron-right" size={14} color={colors.primaryText} />
          </TouchableOpacity>
        </View>

        {recentTxns.length === 0 ? (
          <View style={[s.miniEmpty, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <Text style={[s.emptySub, { color: colors.muted }]}>
              Chưa có giao dịch gần đây. Nhấn nút + ở giữa thanh dưới để thêm ngay.
            </Text>
          </View>
        ) : (
          <View
            style={[
              s.recentCard,
              !isDark && SHADOWS.card,
              { backgroundColor: colors.card, borderColor: colors.border },
            ]}
          >
            {recentTxns.map((tx, idx) => (
              <TouchableOpacity
                key={tx.id}
                style={[
                  s.recentRow,
                  idx < recentTxns.length - 1 && {
                    borderBottomWidth: StyleSheet.hairlineWidth,
                    borderBottomColor: colors.border,
                  },
                ]}
                onPress={() => navigation.navigate('AddEditTransaction', { transaction: tx })}
                accessibilityRole="button"
              >
                <View
                  style={[
                    s.recentIcon,
                    {
                      backgroundColor:
                        tx.type === 'income' ? colors.incomeBg : colors.primarySoftBg,
                    },
                  ]}
                >
                  <Icon
                    name={tx.categoryIcon || 'tag'}
                    size={16}
                    color={tx.type === 'income' ? colors.incomeText : colors.primaryText}
                  />
                </View>
                <View style={{ flex: 1, marginRight: 8 }}>
                  <Text style={[s.recentTitle, { color: colors.text }]} numberOfLines={1}>
                    {tx.note || tx.categoryName}
                  </Text>
                  <Text style={[s.recentSub, { color: colors.muted }]} numberOfLines={1}>
                    {tx.categoryName} • {tx.date.split('-').reverse().join('/')}
                  </Text>
                </View>
                <Text
                  style={[
                    s.recentAmt,
                    TABULAR_NUMS,
                    { color: tx.type === 'expense' ? colors.overBudget : colors.incomeText },
                  ]}
                >
                  {formatCurrency(tx.amount, currency)}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        )}
      </ScrollView>
    </View>
  );
};

function WeeklyBarsCard({
  weekly,
  currency,
}: {
  weekly: BudgetPeriodWeeklyAnalyticsResponse;
  currency: string;
}) {
  const { colors, isDark } = useTheme();
  const maxVal = Math.max(
    1,
    ...weekly.weeks.map((w) => Math.max(Number(w.total_expense || 0), Number(w.total_income || 0))),
  );
  const maxExpense = Math.max(0, ...weekly.weeks.map((w) => Number(w.total_expense || 0)));

  return (
    <View
      style={[
        s.weeklyCard,
        !isDark && SHADOWS.card,
        { backgroundColor: colors.card, borderColor: colors.border },
      ]}
    >
      <View style={s.weeklyHeader}>
        <View style={s.weeklyTitleRow}>
          <Icon name="bar-chart-3" size={16} color={colors.primaryText} />
          <Text style={[s.weeklyTitle, { color: colors.text }]}>Chi tiêu theo tuần</Text>
        </View>
        <View style={s.legendRow}>
          <View style={s.legendItem}>
            <View style={[s.legendDot, { backgroundColor: colors.safe }]} />
            <Text style={[s.legendText, { color: colors.muted }]}>Thu</Text>
          </View>
          <View style={s.legendItem}>
            <View style={[s.legendDot, { backgroundColor: colors.overBudget }]} />
            <Text style={[s.legendText, { color: colors.muted }]}>Chi</Text>
          </View>
        </View>
      </View>

      <Text style={[s.weeklyAvg, TABULAR_NUMS, { color: colors.muted }]}>
        Trung bình tuần: {formatCurrency(weekly.average_weekly_expense, currency)}
      </Text>

      <View style={[s.barsRow, { borderBottomColor: colors.border }]}>
        {weekly.weeks.map((w) => {
          const expVal = Number(w.total_expense || 0);
          const incVal = Number(w.total_income || 0);
          const expH = Math.max(4, Math.round((expVal / maxVal) * 76));
          const incH = Math.max(4, Math.round((incVal / maxVal) * 76));
          const isPeak = maxExpense > 0 && expVal === maxExpense;
          return (
            <View
              key={w.week}
              style={[
                s.barCol,
                isPeak && {
                  backgroundColor: colors.primarySoftBg,
                  borderColor: colors.primaryBorder,
                  borderWidth: 1,
                },
              ]}
            >
              <View style={s.barTrack}>
                <View
                  style={[
                    s.barFill,
                    { height: incH, backgroundColor: colors.safe },
                  ]}
                />
                <View
                  style={[
                    s.barFill,
                    { height: expH, backgroundColor: colors.overBudget },
                  ]}
                />
              </View>
              <Text style={[s.barLabel, { color: isPeak ? colors.primaryText : colors.textSecondary }]}>
                {w.label}
              </Text>
              <Text style={[s.barRange, TABULAR_NUMS, { color: colors.muted }]} numberOfLines={1}>
                {formatNumberOnly(expVal, currency)}
              </Text>
            </View>
          );
        })}
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  container: { flex: 1 },
  scroll: { padding: 16, paddingBottom: 96 },
  errorBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
    borderRadius: RADII.button,
    padding: 12,
    marginBottom: 14,
  },
  errorText: { flex: 1, fontSize: 13, fontWeight: '500' },
  retryBtn: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 8 },
  retryText: { color: '#FFFFFF', fontSize: 12, fontWeight: '700' },
  skeletonCard: {
    borderRadius: RADII.card,
    borderWidth: 1,
    padding: 36,
    alignItems: 'center',
    gap: 10,
    marginBottom: 16,
  },
  skeletonLabel: { fontSize: 13 },
  heroCard: {
    borderRadius: 20,
    padding: 18,
    marginBottom: 12,
    shadowColor: '#0F1D3A',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.22,
    shadowRadius: 20,
    elevation: 6,
  },
  heroLabel: { color: '#DBEAFE', fontSize: 12, fontWeight: '600' },
  heroForecastPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: 'rgba(255,255,255,0.14)',
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: RADII.pill,
  },
  heroForecastText: { color: '#FFFFFF', fontSize: 10, fontWeight: '700' },
  heroAmount: { color: '#FFFFFF', fontSize: 28, fontWeight: '800', letterSpacing: -0.6 },
  heroUnit: { color: '#BFDBFE', fontSize: 15, fontWeight: '600' },
  heroPctPill: {
    backgroundColor: 'rgba(255,255,255,0.16)',
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: RADII.pill,
  },
  heroPctText: { color: '#FFFFFF', fontSize: 11, fontWeight: '800' },
  heroMetaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  heroMetaText: { color: '#DBEAFE', fontSize: 11, fontWeight: '500' },
  heroStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.10)',
    borderRadius: 14,
    paddingVertical: 10,
    paddingHorizontal: 10,
  },
  heroStripItem: { flex: 1, alignItems: 'center' },
  heroStripDivider: { width: 1, height: 26, backgroundColor: 'rgba(255,255,255,0.16)' },
  heroStripLabel: { color: '#BFDBFE', fontSize: 10, marginBottom: 2 },
  heroStripVal: { color: '#FFFFFF', fontSize: 12, fontWeight: '700' },
  insightBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderWidth: 1,
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 12,
    marginBottom: 14,
  },
  insightText: { flex: 1, fontSize: 12, lineHeight: 17, fontWeight: '500' },
  recentCard: {
    borderRadius: RADII.card,
    borderWidth: 1,
    paddingHorizontal: 14,
    marginBottom: 12,
  },
  recentRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 12 },
  recentIcon: {
    width: 36,
    height: 36,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 11,
  },
  recentTitle: { fontSize: 13, fontWeight: '700', marginBottom: 2 },
  recentSub: { fontSize: 11 },
  recentAmt: { fontSize: 13, fontWeight: '700' },
  summaryCard: {
    borderRadius: RADII.card,
    borderWidth: 1,
    padding: 18,
    marginBottom: 14,
  },
  summaryTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
    gap: 8,
  },
  summaryTitle: { fontSize: 13, fontWeight: '600' },
  forecastChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: RADII.pill,
    borderWidth: 1,
  },
  forecastText: { fontSize: 11, fontWeight: '700' },
  summaryAmountRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    marginBottom: 14,
  },
  summaryAmount: { fontSize: 28, fontWeight: '800', letterSpacing: -0.5 },
  currency: { fontSize: 15, fontWeight: '600' },
  metricsRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  subLabel: { fontSize: 11, marginBottom: 2 },
  subValue: { fontSize: 15, fontWeight: '700' },
  cashStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 14,
    paddingTop: 12,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  cashItem: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 9 },
  cashIconWrap: {
    width: 30,
    height: 30,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cashDivider: { width: StyleSheet.hairlineWidth, height: 34, marginHorizontal: 10 },
  cashLabel: { fontSize: 11 },
  cashValue: { fontSize: 13, fontWeight: '700' },
  weeklyCard: {
    borderRadius: RADII.card,
    borderWidth: 1,
    padding: 16,
    marginBottom: 14,
  },
  weeklyHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  weeklyTitleRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  weeklyTitle: { fontSize: 14, fontWeight: '700' },
  legendRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  legendDot: { width: 7, height: 7, borderRadius: 4 },
  legendText: { fontSize: 11, fontWeight: '500' },
  weeklyAvg: { fontSize: 11, marginBottom: 12 },
  barsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 6,
    paddingBottom: 6,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  barCol: {
    flex: 1,
    alignItems: 'center',
    borderRadius: 10,
    paddingVertical: 8,
    paddingHorizontal: 2,
  },
  barTrack: {
    height: 80,
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'center',
    gap: 4,
    marginBottom: 6,
  },
  barFill: { width: 11, borderRadius: 5 },
  barLabel: { fontSize: 11, fontWeight: '700' },
  barRange: { fontSize: 10, marginTop: 1 },
  goalsCard: {
    borderRadius: RADII.card,
    borderWidth: 1,
    padding: 14,
    marginBottom: 18,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  goalsIcon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  goalsTitle: { fontSize: 14, fontWeight: '700', marginBottom: 2 },
  goalsSub: { fontSize: 12 },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  sectionTitle: { fontSize: 16, fontWeight: '700' },
  linkBtn: { flexDirection: 'row', alignItems: 'center', gap: 2 },
  linkText: { fontSize: 13, fontWeight: '600' },
  emptyCard: {
    borderRadius: RADII.card,
    borderWidth: 1,
    padding: 24,
    alignItems: 'center',
    marginBottom: 16,
  },
  emptyIcon: {
    width: 52,
    height: 52,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  emptyTitle: { fontSize: 16, fontWeight: '700', marginBottom: 6 },
  emptySub: { fontSize: 13, textAlign: 'center', lineHeight: 19 },
  miniEmpty: {
    borderRadius: RADII.card,
    borderWidth: 1,
    padding: 20,
    alignItems: 'center',
  },
  emptyBtn: {
    marginTop: 16,
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: RADII.button,
  },
  emptyBtnText: { color: '#FFFFFF', fontWeight: '700', fontSize: 14 },
  heroBadgeRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  safeDailyBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(16, 185, 129, 0.16)',
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 6,
    marginBottom: 12,
  },
  safeDailyText: { color: '#D1FAE5', fontSize: 12, fontWeight: '700' },
  wizardCard: {
    borderRadius: RADII.card,
    borderWidth: 1,
    padding: 18,
    marginBottom: 16,
  },
  wizardHeader: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 10 },
  wizardBadge: { fontSize: 10, fontWeight: '800', letterSpacing: 0.6, marginBottom: 2 },
  presetList: { gap: 10, marginBottom: 12 },
  presetCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderWidth: 1,
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  presetTitleRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 2 },
  presetTitle: { fontSize: 14, fontWeight: '800' },
  recBadge: { paddingHorizontal: 7, paddingVertical: 2, borderRadius: RADII.pill },
  recBadgeText: { fontSize: 10, fontWeight: '700' },
  presetDesc: { fontSize: 11 },
  presetAmt: { fontSize: 13, fontWeight: '800' },
  customPeriodBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    borderWidth: 1,
    borderRadius: RADII.button,
    paddingVertical: 10,
  },
  customPeriodText: { fontSize: 12, fontWeight: '600' },
  dueBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderWidth: 1,
    borderRadius: 14,
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginBottom: 12,
  },
  dueIcon: {
    width: 34,
    height: 34,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dueTitle: { fontSize: 13, fontWeight: '700', marginBottom: 1 },
  dueSub: { fontSize: 11 },
  dueActionBtn: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 10,
    minWidth: 74,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dueActionText: { color: '#FFFFFF', fontSize: 12, fontWeight: '700' },
});
