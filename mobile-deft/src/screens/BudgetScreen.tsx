/**
 * BudgetScreen — Current period card, category picker, budget CRUD, and Goals link.
 */
import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  Modal,
  TextInput,
  Alert,
  RefreshControl,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { Header } from '../components/Header';
import { Icon } from '../components/Icon';
import { Badge } from '../components/Badge';
import { ProgressBar } from '../components/ProgressBar';
import { Toast } from '../components/Toast';
import {
  RADII,
  SHADOWS,
  TABULAR_NUMS,
  formatCurrency,
  formatNumberOnly,
  getCurrencyUnitLabel,
} from '../constants/theme';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { useToast } from '../hooks/useToast';
import {
  closePeriod,
  createPeriod,
  getBudgetScreenData,
  upsertCategoryBudget,
  deleteCategoryBudget,
  listCategories,
} from '../api/services';
import {
  currentMonthPeriodDates,
  extractApiErrorMessage,
  formatPeriodDateRange,
  parseStrictAmount,
} from '../api/mappers';
import type { DashboardCategoryBudget } from '../api/mappers';
import type { BudgetPeriod, Category } from '../../../shared/types';

export const BudgetScreen = ({ navigation }: any) => {
  const { user } = useAuth();
  const { colors } = useTheme();
  const { toast, showToast } = useToast();
  const currency = user?.currency || 'VND';

  const [period, setPeriod] = useState<BudgetPeriod | null>(null);
  const [budgets, setBudgets] = useState<DashboardCategoryBudget[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const [showCreate, setShowCreate] = useState(false);
  const [createLimit, setCreateLimit] = useState('15000000');
  const [saving, setSaving] = useState(false);
  const [editingBudget, setEditingBudget] = useState<DashboardCategoryBudget | null>(null);
  const [editLimit, setEditLimit] = useState('');
  const [pickerCats, setPickerCats] = useState<Category[]>([]);
  const [showPicker, setShowPicker] = useState(false);

  const loadData = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    else setLoading(true);
    setError('');
    try {
      const data = await getBudgetScreenData();
      setPeriod(data.period);
      setBudgets(data.budgets);
    } catch (err) {
      const msg = extractApiErrorMessage(err, 'Không tải được dữ liệu ngân sách.');
      setError(msg);
      showToast(msg, 'error');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [showToast]);

  useFocusEffect(
    useCallback(() => {
      loadData(false);
    }, [loadData]),
  );

  const totalLimit = period ? Number(period.total_limit) : 0;
  const allocated = budgets.reduce((sum, b) => sum + b.amount, 0);
  const remaining = totalLimit - allocated;
  const allocPercent = totalLimit > 0 ? Math.round((allocated / totalLimit) * 100) : 0;

  const handleCreatePeriod = async () => {
    const limit = parseStrictAmount(createLimit, currency);
    if (limit === null) {
      showToast('Nhập tổng hạn mức hợp lệ lớn hơn 0.', 'error');
      return;
    }

    setSaving(true);
    try {
      const dates = currentMonthPeriodDates();
      await createPeriod({ ...dates, total_limit: limit });
      setShowCreate(false);
      showToast('Đã tạo kỳ ngân sách mới.', 'success');
      await loadData(false);
    } catch (err) {
      showToast(extractApiErrorMessage(err, 'Tạo kỳ ngân sách thất bại.'), 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleClosePeriod = () => {
    if (!period?.id || period.status === 'closed') return;
    Alert.alert('Đóng kỳ ngân sách', 'Kỳ hiện tại sẽ được đóng. Bạn có chắc?', [
      { text: 'Huỷ', style: 'cancel' },
      {
        text: 'Đóng kỳ',
        style: 'destructive',
        onPress: async () => {
          try {
            await closePeriod(period.id);
            showToast('Đã đóng kỳ ngân sách.', 'success');
            await loadData(false);
          } catch (err) {
            showToast(extractApiErrorMessage(err, 'Đóng kỳ thất bại.'), 'error');
          }
        },
      },
    ]);
  };

  const handleSaveBudgetLimit = async () => {
    if (!period?.id || !editingBudget) return;
    const limit = parseStrictAmount(editLimit, currency, { allowZero: true });
    if (limit === null) {
      showToast('Hạn mức không hợp lệ.', 'error');
      return;
    }

    setSaving(true);
    try {
      await upsertCategoryBudget(period.id, {
        category_id: editingBudget.categoryId || editingBudget.id,
        limit_amount: limit,
      });
      setEditingBudget(null);
      showToast('Đã cập nhật hạn mức.', 'success');
      await loadData(false);
    } catch (err) {
      showToast(extractApiErrorMessage(err, 'Cập nhật hạn mức thất bại.'), 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteBudgetLimit = () => {
    if (!editingBudget?.isExisting || !editingBudget?.budgetId) return;
    const targetId = editingBudget.budgetId;
    Alert.alert(
      'Xoá hạn mức',
      `Bạn có chắc muốn xoá hạn mức cho danh mục "${editingBudget.categoryName}"?`,
      [
        { text: 'Huỷ', style: 'cancel' },
        {
          text: 'Xoá',
          style: 'destructive',
          onPress: async () => {
            setSaving(true);
            try {
              await deleteCategoryBudget(targetId);
              setEditingBudget(null);
              showToast('Đã xoá hạn mức danh mục.', 'success');
              await loadData(false);
            } catch (err) {
              showToast(extractApiErrorMessage(err, 'Xoá hạn mức thất bại.'), 'error');
            } finally {
              setSaving(false);
            }
          },
        },
      ],
    );
  };

  const handleOpenAddCategoryBudget = async () => {
    if (!period?.id) {
      showToast('Tạo kỳ ngân sách trước.', 'error');
      return;
    }
    try {
      const cats = await listCategories();
      const unassigned = cats.filter(
        (c) => c.type === 'expense' && !budgets.some((b) => b.categoryId === c.id),
      );
      if (unassigned.length === 0) {
        showToast('Tất cả danh mục chi đã có hạn mức.', 'info');
        return;
      }
      setPickerCats(unassigned);
      setShowPicker(true);
    } catch (err) {
      showToast(extractApiErrorMessage(err, 'Không tải được danh mục.'), 'error');
    }
  };

  const handlePickCategory = (cat: Category) => {
    setShowPicker(false);
    setEditingBudget({
      id: cat.id,
      categoryId: cat.id,
      categoryName: cat.name,
      categoryIcon: cat.icon || 'tag',
      amount: 0,
      spent: 0,
      percent: 0,
      isExisting: false,
    });
    setEditLimit('');
  };

  return (
    <View style={[s.container, { backgroundColor: colors.background }]}>
      <Toast message={toast.message} type={toast.type} visible={toast.visible} />
      <Header
        title="Ngân sách"
        showNotifications
        onNotificationsPress={() => navigation.navigate('Notifications')}
        rightActionText="Danh mục"
        onRightActionPress={() => navigation.navigate('CategoryManagement')}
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
        <Text style={[s.pageTitle, { color: colors.text }]}>Quản lý kỳ ngân sách</Text>
        <Text style={[s.pageSub, { color: colors.muted }]}>
          Thiết lập và điều chỉnh hạn mức chi tiêu theo kỳ.
        </Text>

        {error && !period ? (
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
            >
              <Text style={s.retryText}>Thử lại</Text>
            </TouchableOpacity>
          </View>
        ) : null}

        {loading && !period ? (
          <ActivityIndicator size="large" color={colors.primary} style={{ marginVertical: 24 }} />
        ) : !period ? (
          <View style={[s.emptyCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <Text style={[s.emptyTitle, { color: colors.text }]}>Chưa có kỳ đang mở</Text>
            <Text style={[s.emptySub, { color: colors.muted }]}>
              Tạo kỳ ngân sách cho tháng hiện tại để bắt đầu.
            </Text>
          </View>
        ) : (
          <PeriodCard
            period={period}
            currency={currency}
            totalLimit={totalLimit}
            allocated={allocated}
            remaining={remaining}
            percent={allocPercent}
            onClose={handleClosePeriod}
          />
        )}

        <TouchableOpacity
          style={[s.goalsLink, { backgroundColor: colors.card, borderColor: colors.border }]}
          onPress={() => navigation.navigate('Goals')}
          accessibilityRole="button"
          accessibilityLabel="Mở mục tiêu tiết kiệm"
        >
          <View style={[s.goalsLinkIcon, { backgroundColor: colors.incomeBg }]}>
            <Icon name="piggy-bank" size={18} color={colors.incomeText} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={[s.goalsLinkTitle, { color: colors.text }]}>Mục tiêu tiết kiệm</Text>
            <Text style={[s.goalsLinkSub, { color: colors.muted }]}>
              Theo dõi và nạp tiền cho các mục tiêu dài hạn
            </Text>
          </View>
          <Icon name="chevron-right" size={18} color={colors.muted} />
        </TouchableOpacity>

        {period ? (
          <>
            <View style={s.sectionRow}>
              <Text style={[s.sectionTitle, { color: colors.text }]}>Hạn mức theo danh mục</Text>
              <Text style={[s.sectionHint, { color: colors.muted }]}>Chạm để sửa</Text>
            </View>

            {budgets.length === 0 ? (
              <Text style={[s.emptySub, { color: colors.muted, marginBottom: 12 }]}>
                Chưa có hạn mức nào trong kỳ này.
              </Text>
            ) : (
              budgets.map((b) => (
                <BudgetLimitRow
                  key={b.id}
                  budget={b}
                  currency={currency}
                  onPress={() => {
                    setEditingBudget(b);
                    setEditLimit(String(b.amount));
                  }}
                />
              ))
            )}

            {period.status === 'open' ? (
              <TouchableOpacity
                style={[
                  s.secondaryBtn,
                  {
                    backgroundColor: colors.primarySoftBg,
                    borderColor: colors.primaryBorder,
                  },
                ]}
                onPress={handleOpenAddCategoryBudget}
                accessibilityRole="button"
                accessibilityLabel="Thêm hạn mức danh mục"
              >
                <Icon name="plus" size={18} color={colors.primaryText} />
                <Text style={[s.secondaryBtnText, { color: colors.primaryText }]}>
                  Thêm hạn mức danh mục
                </Text>
              </TouchableOpacity>
            ) : null}
          </>
        ) : null}

        <TouchableOpacity
          style={[s.createBtn, { backgroundColor: colors.primary }]}
          activeOpacity={0.85}
          onPress={() => setShowCreate(true)}
          accessibilityRole="button"
          accessibilityLabel="Tạo kỳ ngân sách mới"
        >
          <Icon name="plus" size={20} color="#FFFFFF" />
          <Text style={s.createBtnText}>Tạo kỳ ngân sách mới</Text>
        </TouchableOpacity>
      </ScrollView>

      {/* Create period modal */}
      <Modal
        visible={showCreate}
        transparent
        animationType="slide"
        onRequestClose={() => setShowCreate(false)}
      >
        <KeyboardAvoidingView
          style={[s.modalOverlay, { backgroundColor: colors.overlay }]}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
          <View style={[s.modalSheet, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <Text style={[s.modalTitle, { color: colors.text }]}>Tạo kỳ ngân sách mới</Text>
            <Text style={[s.modalHint, { color: colors.muted }]}>
              Khi tạo kỳ ngân sách mới, kỳ đang mở hiện tại (nếu có) sẽ được đóng tự động.
            </Text>
            <Text style={[s.fieldLabel, { color: colors.muted }]}>
              Tổng hạn mức ({getCurrencyUnitLabel(currency)})
            </Text>
            <TextInput
              style={[
                s.fieldInput,
                TABULAR_NUMS,
                { backgroundColor: colors.inputBg, borderColor: colors.border, color: colors.text },
              ]}
              value={createLimit}
              onChangeText={setCreateLimit}
              keyboardType={currency === 'VND' || currency === 'JPY' ? 'number-pad' : 'decimal-pad'}
              placeholder="15000000"
              placeholderTextColor={colors.muted}
            />
            <View style={s.modalActions}>
              <TouchableOpacity
                style={[s.cancelBtn, { borderColor: colors.border }]}
                onPress={() => setShowCreate(false)}
              >
                <Text style={[s.cancelBtnText, { color: colors.text }]}>Huỷ</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[s.saveBtn, { backgroundColor: colors.primary }]}
                disabled={saving}
                onPress={handleCreatePeriod}
              >
                {saving ? (
                  <ActivityIndicator color="#FFFFFF" />
                ) : (
                  <Text style={s.saveBtnText}>Tạo kỳ</Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* Unassigned Category Picker modal */}
      <Modal
        visible={showPicker}
        transparent
        animationType="slide"
        onRequestClose={() => setShowPicker(false)}
      >
        <View style={[s.modalOverlay, { backgroundColor: colors.overlay }]}>
          <View style={[s.modalSheet, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <View style={s.pickerHeader}>
              <Text style={[s.modalTitle, { color: colors.text, marginBottom: 0 }]}>
                Chọn danh mục chi tiêu
              </Text>
              <TouchableOpacity
                onPress={() => setShowPicker(false)}
                accessibilityRole="button"
                accessibilityLabel="Đóng chọn danh mục"
              >
                <Icon name="x" size={20} color={colors.muted} />
              </TouchableOpacity>
            </View>
            <ScrollView style={{ maxHeight: 300 }}>
              {pickerCats.map((cat) => (
                <TouchableOpacity
                  key={cat.id}
                  style={[s.pickerRow, { borderBottomColor: colors.border }]}
                  onPress={() => handlePickCategory(cat)}
                  accessibilityRole="button"
                  accessibilityLabel={`Chọn danh mục ${cat.name}`}
                >
                  <View style={[s.catIconCircle, { backgroundColor: colors.primarySoftBg }]}>
                    <Icon name={cat.icon || 'tag'} size={18} color={colors.primaryText} />
                  </View>
                  <Text style={[s.pickerName, { color: colors.text }]}>{cat.name}</Text>
                  <Icon name="chevron-right" size={16} color={colors.muted} />
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* Edit budget limit modal */}
      <Modal
        visible={!!editingBudget}
        transparent
        animationType="slide"
        onRequestClose={() => setEditingBudget(null)}
      >
        <KeyboardAvoidingView
          style={[s.modalOverlay, { backgroundColor: colors.overlay }]}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
          <View style={[s.modalSheet, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <Text style={[s.modalTitle, { color: colors.text }]}>
              {editingBudget?.categoryName}
            </Text>
            <Text style={[s.fieldLabel, { color: colors.muted }]}>
              Hạn mức ({getCurrencyUnitLabel(currency)})
            </Text>
            <TextInput
              style={[
                s.fieldInput,
                TABULAR_NUMS,
                { backgroundColor: colors.inputBg, borderColor: colors.border, color: colors.text },
              ]}
              value={editLimit}
              onChangeText={setEditLimit}
              keyboardType={currency === 'VND' || currency === 'JPY' ? 'number-pad' : 'decimal-pad'}
              placeholder="0"
              placeholderTextColor={colors.muted}
            />
            <View style={s.modalActions}>
              {editingBudget?.isExisting && editingBudget?.budgetId ? (
                <TouchableOpacity
                  style={[
                    s.deleteBtn,
                    { backgroundColor: colors.expenseBg, borderColor: colors.overBudget },
                  ]}
                  disabled={saving}
                  onPress={handleDeleteBudgetLimit}
                  accessibilityRole="button"
                  accessibilityLabel="Xoá hạn mức danh mục"
                >
                  <Text style={[s.deleteBtnText, { color: colors.overBudget }]}>Xoá</Text>
                </TouchableOpacity>
              ) : null}
              <TouchableOpacity
                style={[s.cancelBtn, { borderColor: colors.border }]}
                onPress={() => setEditingBudget(null)}
              >
                <Text style={[s.cancelBtnText, { color: colors.text }]}>Huỷ</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[s.saveBtn, { backgroundColor: colors.primary }]}
                disabled={saving}
                onPress={handleSaveBudgetLimit}
              >
                {saving ? (
                  <ActivityIndicator color="#FFFFFF" />
                ) : (
                  <Text style={s.saveBtnText}>Lưu</Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </View>
  );
};

function PeriodCard({
  period,
  currency,
  totalLimit,
  allocated,
  remaining,
  percent,
  onClose,
}: {
  period: BudgetPeriod;
  currency: string;
  totalLimit: number;
  allocated: number;
  remaining: number;
  percent: number;
  onClose: () => void;
}) {
  const { colors, isDark } = useTheme();
  const isClosed = period.status === 'closed';

  return (
    <View
      style={[
        s.periodCard,
        !isDark && SHADOWS.card,
        { backgroundColor: colors.card, borderColor: colors.border },
      ]}
    >
      <View style={s.periodTop}>
        <View>
          <View style={s.dotRow}>
            <View
              style={[
                s.statusDot,
                { backgroundColor: isClosed ? colors.muted : colors.safe },
              ]}
            />
            <Text style={[s.periodTag, { color: colors.muted }]}>
              {isClosed ? 'KỲ ĐÃ ĐÓNG' : 'KỲ HIỆN TẠI'}
            </Text>
          </View>
          <Text style={[s.periodDate, TABULAR_NUMS, { color: colors.text }]}>
            {formatPeriodDateRange(period.start_date, period.end_date)}
          </Text>
        </View>
        <Badge type={isClosed ? 'closed' : 'active'} />
      </View>

      <Text style={[s.limitLabel, { color: colors.muted }]}>Tổng hạn mức</Text>
      <Text style={[s.limitAmount, TABULAR_NUMS, { color: colors.text }]}>
        {formatNumberOnly(totalLimit, currency)}{' '}
        <Text style={[s.unit, { color: colors.muted }]}>
          {getCurrencyUnitLabel(currency)}
        </Text>
      </Text>
      <View style={{ marginBottom: 12 }}>
        <ProgressBar percent={percent} height={8} />
      </View>
      <View style={s.allocGrid}>
        <View style={[s.allocTile, { backgroundColor: colors.subtle, borderColor: colors.border }]}>
          <Text style={[s.allocLabel, { color: colors.muted }]}>Đã phân bổ</Text>
          <Text style={[s.allocVal, TABULAR_NUMS, { color: colors.primaryText }]}>
            {formatCurrency(allocated, currency)}
          </Text>
        </View>
        <View style={[s.allocTile, { backgroundColor: colors.subtle, borderColor: colors.border }]}>
          <Text style={[s.allocLabel, { color: colors.muted }]}>
            {remaining < 0 ? 'Vượt tổng kỳ' : 'Chưa phân bổ'}
          </Text>
          <Text
            style={[
              s.allocVal,
              TABULAR_NUMS,
              { color: remaining < 0 ? colors.overBudget : colors.text },
            ]}
          >
            {formatCurrency(Math.abs(remaining), currency)}
          </Text>
        </View>
      </View>

      {!isClosed ? (
        <TouchableOpacity
          style={[s.closeBtn, { borderColor: colors.border, backgroundColor: colors.subtle }]}
          onPress={onClose}
          accessibilityRole="button"
          accessibilityLabel="Đóng kỳ ngân sách"
        >
          <Icon name="lock" size={16} color={colors.textSecondary} />
          <Text style={[s.closeBtnText, { color: colors.text }]}>Đóng kỳ</Text>
        </TouchableOpacity>
      ) : null}
    </View>
  );
}

function BudgetLimitRow({
  budget,
  currency,
  onPress,
}: {
  budget: DashboardCategoryBudget;
  currency: string;
  onPress: () => void;
}) {
  const { colors, isDark } = useTheme();
  const over = budget.spent > budget.amount && budget.amount >= 0;
  return (
    <TouchableOpacity
      activeOpacity={0.8}
      style={[
        s.catRow,
        !isDark && SHADOWS.card,
        {
          backgroundColor: colors.card,
          borderColor: over ? colors.expenseBorder : colors.border,
        },
      ]}
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`Chỉnh sửa hạn mức ${budget.categoryName}`}
    >
      <View style={s.catTopRow}>
        <View style={s.catLeft}>
          <View
            style={[
              s.catIconCircle,
              { backgroundColor: over ? colors.expenseBg : colors.primarySoftBg },
            ]}
          >
            <Icon
              name={budget.categoryIcon || 'tag'}
              size={18}
              color={over ? colors.overBudget : colors.primaryText}
            />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={[s.catName, { color: colors.text }]} numberOfLines={1}>
              {budget.categoryName}
            </Text>
            <Text style={[s.catRatio, TABULAR_NUMS, { color: colors.muted }]}>
              Đã chi {formatCurrency(budget.spent, currency)} / {formatCurrency(budget.amount, currency)}
            </Text>
          </View>
        </View>
        <Badge percent={Math.round(budget.percent)} />
      </View>
      <View style={s.catProgressRow}>
        <View style={{ flex: 1 }}>
          <ProgressBar percent={budget.percent} height={5} />
        </View>
        <Text style={[s.catAmount, TABULAR_NUMS, { color: colors.text }]}>
          {formatCurrency(budget.amount, currency)}
        </Text>
      </View>
    </TouchableOpacity>
  );
}

const s = StyleSheet.create({
  container: { flex: 1 },
  scroll: { padding: 16, paddingBottom: 40 },
  pageTitle: { fontSize: 20, fontWeight: '800', marginBottom: 4 },
  pageSub: { fontSize: 13, marginBottom: 16 },
  errorBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
    borderRadius: RADII.button,
    padding: 12,
    marginBottom: 14,
  },
  errorText: { flex: 1, fontSize: 13 },
  retryBtn: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 8 },
  retryText: { color: '#FFFFFF', fontSize: 12, fontWeight: '700' },
  emptyCard: {
    borderRadius: RADII.card,
    borderWidth: 1,
    padding: 24,
    alignItems: 'center',
    marginBottom: 16,
  },
  emptyTitle: { fontSize: 16, fontWeight: '700', marginBottom: 6 },
  emptySub: { fontSize: 13, textAlign: 'center' },
  periodCard: {
    borderRadius: RADII.card,
    borderWidth: 1,
    padding: 18,
    marginBottom: 14,
  },
  periodTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 14,
  },
  dotRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 4 },
  statusDot: { width: 6, height: 6, borderRadius: 3, marginRight: 6 },
  periodTag: { fontSize: 11, fontWeight: '700', letterSpacing: 0.5 },
  periodDate: { fontSize: 18, fontWeight: '800' },
  limitLabel: { fontSize: 12, marginBottom: 2 },
  limitAmount: { fontSize: 26, fontWeight: '800', marginBottom: 12 },
  unit: { fontSize: 15, fontWeight: '500' },
  allocGrid: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 14,
  },
  allocTile: {
    flex: 1,
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  allocLabel: { fontSize: 11, marginBottom: 2 },
  allocVal: { fontSize: 13, fontWeight: '700' },
  closeBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderRadius: RADII.button,
    paddingVertical: 10,
    gap: 8,
  },
  closeBtnText: { fontSize: 14, fontWeight: '700' },
  goalsLink: {
    borderRadius: RADII.card,
    borderWidth: 1,
    padding: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 20,
  },
  goalsLinkIcon: {
    width: 38,
    height: 38,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
  goalsLinkTitle: { fontSize: 14, fontWeight: '700', marginBottom: 1 },
  goalsLinkSub: { fontSize: 12 },
  sectionRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  sectionTitle: { fontSize: 16, fontWeight: '700' },
  sectionHint: { fontSize: 12 },
  catRow: {
    borderRadius: RADII.card,
    borderWidth: 1,
    padding: 14,
    marginBottom: 10,
    gap: 10,
  },
  catTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  catProgressRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  catLeft: { flexDirection: 'row', alignItems: 'center', flex: 1 },
  catIconCircle: {
    width: 38,
    height: 38,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  catName: { fontSize: 15, fontWeight: '700', marginBottom: 2 },
  catRatio: { fontSize: 12 },
  catAmount: { fontSize: 13, fontWeight: '700' },
  secondaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 12,
    borderRadius: RADII.button,
    borderWidth: 1,
    marginBottom: 8,
  },
  secondaryBtnText: { fontWeight: '700', fontSize: 14 },
  createBtn: {
    borderRadius: RADII.button,
    paddingVertical: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginTop: 12,
  },
  createBtnText: { color: '#FFFFFF', fontSize: 15, fontWeight: '700' },
  modalOverlay: { flex: 1, justifyContent: 'flex-end' },
  modalSheet: {
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    borderWidth: 1,
    padding: 20,
    paddingBottom: 32,
  },
  modalTitle: { fontSize: 17, fontWeight: '800', marginBottom: 8 },
  modalHint: { fontSize: 13, lineHeight: 18, marginBottom: 14 },
  pickerHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  pickerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  pickerName: { flex: 1, fontSize: 15, fontWeight: '600' },
  fieldLabel: { fontSize: 12, fontWeight: '600', marginBottom: 6 },
  fieldInput: {
    borderWidth: 1,
    borderRadius: RADII.input,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 16,
    marginBottom: 18,
  },
  modalActions: { flexDirection: 'row', gap: 10 },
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
  deleteBtn: {
    paddingHorizontal: 16,
    borderWidth: 1,
    borderRadius: RADII.button,
    paddingVertical: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  deleteBtnText: { fontWeight: '700' },
});
