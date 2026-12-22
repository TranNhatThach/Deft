/**
 * GoalsScreen — Full CRUD and top-up savings goals backed by /savings-goals API.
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
  RefreshControl,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { Header } from '../components/Header';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { Icon } from '../components/Icon';
import { Badge } from '../components/Badge';
import { ProgressBar } from '../components/ProgressBar';
import { Toast } from '../components/Toast';
import {
  RADII,
  SHADOWS,
  TABULAR_NUMS,
  formatCurrency,
  getCurrencyUnitLabel,
} from '../constants/theme';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { useToast } from '../hooks/useToast';
import {
  listSavingsGoals,
  createSavingsGoal,
  updateSavingsGoal,
  deleteSavingsGoal,
  topUpSavingsGoal,
  withdrawSavingsGoal,
} from '../api/services/savingsGoalService';
import { listCategories } from '../api/services/categoryService';
import {
  extractApiErrorMessage,
  parseStrictAmount,
  parseValidIsoDate,
} from '../api/mappers';
import type { Category, SavingsGoal } from '../../../shared/types';

export const GoalsScreen = ({ navigation }: any) => {
  const { user } = useAuth();
  const { colors, isDark } = useTheme();
  const { toast, showToast } = useToast();
  const currency = user?.currency || 'VND';

  const [goals, setGoals] = useState<SavingsGoal[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  // Create/Edit modal
  const [showForm, setShowForm] = useState(false);
  const [editingGoal, setEditingGoal] = useState<SavingsGoal | null>(null);
  const [name, setName] = useState('');
  const [target, setTarget] = useState('');
  const [deadline, setDeadline] = useState('');

  // Top-up / Withdraw modal
  const [topUpGoal, setTopUpGoal] = useState<SavingsGoal | null>(null);
  const [cashMode, setCashMode] = useState<'topup' | 'withdraw'>('topup');
  const [topUpAmount, setTopUpAmount] = useState('');
  const [recordTx, setRecordTx] = useState(false);
  const [selectedTxCatId, setSelectedTxCatId] = useState('');

  const loadData = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    else setLoading(true);
    setError('');
    try {
      const [goalsData, catsData] = await Promise.all([
        listSavingsGoals(),
        listCategories().catch(() => [] as Category[]),
      ]);
      setGoals(goalsData);
      setCategories(catsData);
    } catch (err) {
      setError(extractApiErrorMessage(err, 'Không tải được mục tiêu tiết kiệm.'));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadData(false);
    }, [loadData]),
  );

  const openCreate = () => {
    setEditingGoal(null);
    setName('');
    setTarget('');
    setDeadline('');
    setShowForm(true);
  };

  const openEdit = (goal: SavingsGoal) => {
    setEditingGoal(goal);
    setName(goal.name);
    setTarget(String(goal.target_amount));
    setDeadline(goal.deadline ? goal.deadline.split('T')[0].split('-').reverse().join('/') : '');
    setShowForm(true);
  };

  const handleSaveGoal = async () => {
    const trimmedName = name.trim();
    if (!trimmedName) {
      showToast('Vui lòng nhập tên mục tiêu.', 'error');
      return;
    }
    const parsedTarget = parseStrictAmount(target, currency);
    if (parsedTarget === null) {
      showToast('Vui lòng nhập số tiền mục tiêu hợp lệ.', 'error');
      return;
    }
    let parsedDeadline: string | null = null;
    if (deadline.trim()) {
      parsedDeadline = parseValidIsoDate(deadline);
      if (!parsedDeadline) {
        showToast('Hạn chót không hợp lệ (DD/MM/YYYY).', 'error');
        return;
      }
    }

    setSaving(true);
    try {
      if (editingGoal) {
        await updateSavingsGoal(editingGoal.id, {
          name: trimmedName,
          target_amount: parsedTarget,
          deadline: parsedDeadline,
        });
        showToast('Đã cập nhật mục tiêu tiết kiệm.', 'success');
      } else {
        await createSavingsGoal({
          name: trimmedName,
          target_amount: parsedTarget,
          deadline: parsedDeadline,
        });
        showToast('Đã tạo mục tiêu tiết kiệm mới.', 'success');
      }
      setShowForm(false);
      await loadData(false);
    } catch (err) {
      showToast(extractApiErrorMessage(err, 'Không lưu được mục tiêu.'), 'error');
    } finally {
      setSaving(false);
    }
  };

  const [deleteTarget, setDeleteTarget] = useState<SavingsGoal | null>(null);
  const [deleting, setDeleting] = useState(false);

  const handleDeleteGoal = (goal: SavingsGoal) => {
    setDeleteTarget(goal);
  };

  const confirmDeleteGoal = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await deleteSavingsGoal(deleteTarget.id);
      setDeleteTarget(null);
      showToast('Đã xoá mục tiêu.', 'success');
      await loadData(false);
    } catch (err) {
      showToast(extractApiErrorMessage(err, 'Xoá mục tiêu thất bại.'), 'error');
    } finally {
      setDeleting(false);
    }
  };

  const openCashModal = (goal: SavingsGoal, mode: 'topup' | 'withdraw') => {
    setTopUpGoal(goal);
    setCashMode(mode);
    setTopUpAmount('');
    setRecordTx(false);
    const desiredType = mode === 'topup' ? 'expense' : 'income';
    const first = categories.find((c) => c.type === desiredType);
    setSelectedTxCatId(first?.id ?? '');
  };

  const handleCashSubmit = async () => {
    if (!topUpGoal) return;
    const parsed = parseStrictAmount(topUpAmount, currency);
    if (parsed === null) {
      showToast('Vui lòng nhập số tiền hợp lệ.', 'error');
      return;
    }
    if (cashMode === 'withdraw' && parsed > Number(topUpGoal.saved_amount || 0)) {
      showToast('Số tiền rút vượt quá số dư đã tiết kiệm.', 'error');
      return;
    }
    if (recordTx && !selectedTxCatId) {
      showToast('Vui lòng chọn danh mục để ghi giao dịch.', 'error');
      return;
    }

    setSaving(true);
    try {
      const payload = {
        amount: parsed,
        ...(recordTx ? { record_transaction: true, category_id: selectedTxCatId } : {}),
      };
      if (cashMode === 'topup') {
        await topUpSavingsGoal(topUpGoal.id, payload);
        showToast('Đã nạp tiền vào mục tiêu!', 'success');
      } else {
        await withdrawSavingsGoal(topUpGoal.id, payload);
        showToast('Đã rút tiền từ mục tiêu!', 'success');
      }
      setTopUpGoal(null);
      setTopUpAmount('');
      setRecordTx(false);
      await loadData(false);
    } catch (err) {
      showToast(
        extractApiErrorMessage(
          err,
          cashMode === 'topup' ? 'Nạp tiền thất bại.' : 'Rút tiền thất bại.',
        ),
        'error',
      );
    } finally {
      setSaving(false);
    }
  };

  const eligibleTxCats = categories.filter((c) =>
    cashMode === 'topup' ? c.type === 'expense' : c.type === 'income',
  );

  return (
    <View style={[s.container, { backgroundColor: colors.background }]}>
      <Toast message={toast.message} type={toast.type} visible={toast.visible} />
      <Header
        title="Mục tiêu tiết kiệm"
        showBack
        onBackPress={() => navigation.goBack()}
        rightActionText="Tạo mới"
        onRightActionPress={openCreate}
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
            >
              <Text style={s.retryText}>Thử lại</Text>
            </TouchableOpacity>
          </View>
        ) : null}

        {loading && goals.length === 0 ? (
          <ActivityIndicator size="large" color={colors.primary} style={{ marginTop: 32 }} />
        ) : goals.length === 0 ? (
          <View style={[s.emptyCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <View style={[s.emptyIcon, { backgroundColor: colors.incomeBg }]}>
              <Icon name="piggy-bank" size={28} color={colors.incomeText} />
            </View>
            <Text style={[s.emptyTitle, { color: colors.text }]}>Chưa có mục tiêu nào</Text>
            <Text style={[s.emptySub, { color: colors.muted }]}>
              Đặt mục tiêu tiết kiệm cho quỹ dự phòng, du lịch hoặc mua sắm lớn.
            </Text>
            <TouchableOpacity
              style={[s.primaryBtn, { backgroundColor: colors.primary }]}
              onPress={openCreate}
              accessibilityRole="button"
            >
              <Icon name="plus" size={18} color="#FFFFFF" />
              <Text style={s.primaryBtnText}>Tạo mục tiêu</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <>
            {(() => {
              const totalSaved = goals.reduce((acc, g) => acc + Number(g.saved_amount || 0), 0);
              const totalTarget = goals.reduce((acc, g) => acc + Number(g.target_amount || 0), 0);
              const overallPct =
                totalTarget > 0 ? Math.min(100, Math.round((totalSaved / totalTarget) * 100)) : 0;
              return (
                <View
                  style={[
                    s.overviewCard,
                    !isDark && SHADOWS.card,
                    { backgroundColor: colors.card, borderColor: colors.border },
                  ]}
                >
                  <View style={s.overviewTop}>
                    <View style={{ flex: 1 }}>
                      <Text style={[s.overviewLabel, { color: colors.muted }]}>
                        Tổng tích lũy ({goals.length} mục tiêu)
                      </Text>
                      <Text style={[s.overviewAmount, TABULAR_NUMS, { color: colors.text }]}>
                        {formatCurrency(totalSaved, currency)}
                      </Text>
                    </View>
                    <Badge
                      label={`${overallPct}%`}
                      backgroundColor={overallPct >= 100 ? colors.safe : colors.primarySoftBg}
                      color={overallPct >= 100 ? '#FFFFFF' : colors.primaryText}
                    />
                  </View>
                  <ProgressBar
                    percent={overallPct}
                    height={8}
                    fillColor={overallPct >= 100 ? colors.safe : colors.primary}
                  />
                  <Text style={[s.overviewSub, TABULAR_NUMS, { color: colors.muted }]}>
                    Mục tiêu: {formatCurrency(totalTarget, currency)}
                  </Text>
                </View>
              );
            })()}
            {goals.map((g) => {
            const pct = Math.min(100, Math.round(Number(g.progress_percent ?? 0)));
            const done = Number(g.saved_amount) >= Number(g.target_amount);
            return (
              <View
                key={g.id}
                style={[
                  s.card,
                  !isDark && SHADOWS.card,
                  {
                    backgroundColor: colors.card,
                    borderColor: done ? colors.safe : colors.border,
                  },
                ]}
              >
                <View style={s.cardTop}>
                  <View
                    style={[
                      s.goalIcon,
                      { backgroundColor: done ? colors.incomeBg : colors.primarySoftBg },
                    ]}
                  >
                    <Icon
                      name={done ? 'check-circle-2' : 'piggy-bank'}
                      size={20}
                      color={done ? colors.incomeText : colors.primaryText}
                    />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={[s.goalName, { color: colors.text }]}>{g.name}</Text>
                    <Text style={[s.goalDeadline, { color: colors.muted }]}>
                      {g.deadline
                        ? `Hạn: ${g.deadline.split('T')[0].split('-').reverse().join('/')}`
                        : 'Không giới hạn ngày'}
                    </Text>
                  </View>
                  <View style={s.iconActions}>
                    <TouchableOpacity
                      style={[s.smallIconBtn, { backgroundColor: colors.subtle }]}
                      onPress={() => openEdit(g)}
                      hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                      accessibilityRole="button"
                      accessibilityLabel={`Sửa mục tiêu ${g.name}`}
                    >
                      <Icon name="pencil" size={15} color={colors.textSecondary} />
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={[s.smallIconBtn, { backgroundColor: colors.expenseBg }]}
                      onPress={() => handleDeleteGoal(g)}
                      hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                      accessibilityRole="button"
                      accessibilityLabel={`Xoá mục tiêu ${g.name}`}
                    >
                      <Icon name="trash-2" size={15} color={colors.overBudget} />
                    </TouchableOpacity>
                  </View>
                </View>

                <ProgressBar
                  percent={pct}
                  height={8}
                  fillColor={done ? colors.safe : colors.primary}
                />

                <View style={[s.metricsRow, { backgroundColor: colors.subtle }]}>
                  <View style={s.metricCol}>
                    <Text style={[s.metricLabel, { color: colors.muted }]}>Đã tiết kiệm</Text>
                    <Text style={[s.metricVal, TABULAR_NUMS, { color: colors.incomeText }]}>
                      {formatCurrency(Number(g.saved_amount), currency)}
                    </Text>
                  </View>
                  <View style={[s.metricCol, { alignItems: 'center' }]}>
                    <Text style={[s.metricLabel, { color: colors.muted }]}>Tiến độ</Text>
                    <Text style={[s.metricVal, TABULAR_NUMS, { color: colors.text }]}>{pct}%</Text>
                  </View>
                  <View style={[s.metricCol, { alignItems: 'flex-end' }]}>
                    <Text style={[s.metricLabel, { color: colors.muted }]}>Mục tiêu</Text>
                    <Text style={[s.metricVal, TABULAR_NUMS, { color: colors.text }]}>
                      {formatCurrency(Number(g.target_amount), currency)}
                    </Text>
                  </View>
                </View>

                <View style={s.goalActionRow}>
                  <TouchableOpacity
                    style={[
                      s.topUpBtn,
                      {
                        flex: 1,
                        backgroundColor: colors.primarySoftBg,
                        borderColor: colors.primaryBorder,
                        borderWidth: 1,
                      },
                    ]}
                    onPress={() => openCashModal(g, 'topup')}
                    accessibilityRole="button"
                    accessibilityLabel={`Nạp tiền vào ${g.name}`}
                  >
                    <Icon name="plus" size={16} color={colors.primaryText} />
                    <Text style={[s.topUpText, { color: colors.primaryText }]}>
                      Nạp tiền
                    </Text>
                  </TouchableOpacity>
                  {Number(g.saved_amount) > 0 ? (
                    <TouchableOpacity
                      style={[
                        s.topUpBtn,
                        {
                          flex: 1,
                          backgroundColor: colors.subtle,
                          borderColor: colors.border,
                          borderWidth: 1,
                        },
                      ]}
                      onPress={() => openCashModal(g, 'withdraw')}
                      accessibilityRole="button"
                      accessibilityLabel={`Rút tiền từ ${g.name}`}
                    >
                      <Icon name="arrow-up-right" size={16} color={colors.textSecondary} />
                      <Text style={[s.topUpText, { color: colors.text }]}>
                        Rút tiền
                      </Text>
                    </TouchableOpacity>
                  ) : null}
                </View>
              </View>
            );
          })}
          </>
        )}
      </ScrollView>

      {/* Create / Edit modal */}
      <Modal visible={showForm} transparent animationType="slide" onRequestClose={() => setShowForm(false)}>
        <KeyboardAvoidingView
          style={[s.overlay, { backgroundColor: colors.overlay }]}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
          <View style={[s.sheet, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <Text style={[s.modalTitle, { color: colors.text }]}>
              {editingGoal ? 'Sửa mục tiêu' : 'Tạo mục tiêu mới'}
            </Text>

            <Text style={[s.fieldLabel, { color: colors.muted }]}>Tên mục tiêu</Text>
            <TextInput
              style={[
                s.fieldInput,
                { backgroundColor: colors.inputBg, borderColor: colors.border, color: colors.text },
              ]}
              value={name}
              onChangeText={setName}
              placeholder="Ví dụ: Quỹ khẩn cấp"
              placeholderTextColor={colors.muted}
            />

            <Text style={[s.fieldLabel, { color: colors.muted }]}>
              Số tiền mục tiêu ({getCurrencyUnitLabel(currency)})
            </Text>
            <TextInput
              style={[
                s.fieldInput,
                TABULAR_NUMS,
                { backgroundColor: colors.inputBg, borderColor: colors.border, color: colors.text },
              ]}
              value={target}
              onChangeText={setTarget}
              keyboardType={currency === 'VND' || currency === 'JPY' ? 'number-pad' : 'decimal-pad'}
              placeholder="10000000"
              placeholderTextColor={colors.muted}
            />

            <Text style={[s.fieldLabel, { color: colors.muted }]}>
              Hạn chót (tuỳ chọn, DD/MM/YYYY)
            </Text>
            <TextInput
              style={[
                s.fieldInput,
                TABULAR_NUMS,
                { backgroundColor: colors.inputBg, borderColor: colors.border, color: colors.text },
              ]}
              value={deadline}
              onChangeText={setDeadline}
              placeholder="31/12/2026"
              placeholderTextColor={colors.muted}
            />

            <View style={s.modalActions}>
              <TouchableOpacity
                style={[s.cancelBtn, { borderColor: colors.border }]}
                onPress={() => setShowForm(false)}
              >
                <Text style={[s.cancelBtnText, { color: colors.text }]}>Huỷ</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[s.saveBtn, { backgroundColor: colors.primary }]}
                disabled={saving}
                onPress={handleSaveGoal}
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

      {/* Top-up / Withdraw modal */}
      <Modal visible={!!topUpGoal} transparent animationType="slide" onRequestClose={() => setTopUpGoal(null)}>
        <KeyboardAvoidingView
          style={[s.overlay, { backgroundColor: colors.overlay }]}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
          <View style={[s.sheet, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <Text style={[s.modalTitle, { color: colors.text }]}>
              {cashMode === 'topup' ? 'Nạp tiền' : 'Rút tiền'}: {topUpGoal?.name}
            </Text>

            <View style={[s.modeSwitch, { backgroundColor: colors.subtle }]}>
              {(['topup', 'withdraw'] as const).map((m) => {
                const active = cashMode === m;
                return (
                  <TouchableOpacity
                    key={m}
                    onPress={() => {
                      setCashMode(m);
                      const desiredType = m === 'topup' ? 'expense' : 'income';
                      const first = categories.find((c) => c.type === desiredType);
                      setSelectedTxCatId(first?.id ?? '');
                    }}
                    style={[s.modeBtn, active && { backgroundColor: colors.card }]}
                    accessibilityRole="button"
                    accessibilityState={{ selected: active }}
                  >
                    <Text
                      style={[
                        s.modeBtnText,
                        { color: active ? colors.primaryText : colors.muted },
                      ]}
                    >
                      {m === 'topup' ? 'Nạp tiền' : 'Rút tiền'}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            <Text style={[s.fieldLabel, { color: colors.muted }]}>
              Số tiền ({getCurrencyUnitLabel(currency)})
              {cashMode === 'withdraw' && topUpGoal
                ? ` • Tối đa ${formatCurrency(Number(topUpGoal.saved_amount), currency)}`
                : ''}
            </Text>
            <TextInput
              style={[
                s.fieldInput,
                TABULAR_NUMS,
                { backgroundColor: colors.inputBg, borderColor: colors.border, color: colors.text },
              ]}
              value={topUpAmount}
              onChangeText={setTopUpAmount}
              keyboardType={currency === 'VND' || currency === 'JPY' ? 'number-pad' : 'decimal-pad'}
              placeholder="500000"
              placeholderTextColor={colors.muted}
            />

            <TouchableOpacity
              style={[
                s.toggleTxRow,
                {
                  backgroundColor: recordTx ? colors.primarySoftBg : colors.subtle,
                  borderColor: recordTx ? colors.primaryBorder : colors.border,
                },
              ]}
              onPress={() => setRecordTx((v) => !v)}
              accessibilityRole="checkbox"
              accessibilityState={{ checked: recordTx }}
            >
              <Icon
                name={recordTx ? 'check-circle-2' : 'circle'}
                size={18}
                color={recordTx ? colors.primaryText : colors.muted}
              />
              <Text style={[s.toggleTxText, { color: colors.text }]}>
                {cashMode === 'topup'
                  ? 'Đồng thời ghi giao dịch chi tiêu'
                  : 'Đồng thời ghi giao dịch thu nhập'}
              </Text>
            </TouchableOpacity>

            {recordTx && eligibleTxCats.length > 0 ? (
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={{ gap: 8, marginBottom: 14 }}
              >
                {eligibleTxCats.map((cat) => {
                  const active = selectedTxCatId === cat.id;
                  return (
                    <TouchableOpacity
                      key={cat.id}
                      onPress={() => setSelectedTxCatId(cat.id)}
                      style={[
                        s.catChip,
                        {
                          backgroundColor: active ? colors.primary : colors.subtle,
                          borderColor: active ? colors.primary : colors.border,
                        },
                      ]}
                    >
                      <Text
                        style={[
                          s.catChipText,
                          { color: active ? '#FFFFFF' : colors.textSecondary },
                        ]}
                      >
                        {cat.name}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </ScrollView>
            ) : null}

            <View style={s.modalActions}>
              <TouchableOpacity
                style={[s.cancelBtn, { borderColor: colors.border }]}
                onPress={() => setTopUpGoal(null)}
              >
                <Text style={[s.cancelBtnText, { color: colors.text }]}>Huỷ</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[
                  s.saveBtn,
                  { backgroundColor: cashMode === 'topup' ? colors.safe : colors.primary },
                ]}
                disabled={saving}
                onPress={() => void handleCashSubmit()}
              >
                {saving ? (
                  <ActivityIndicator color="#FFFFFF" />
                ) : (
                  <Text style={s.saveBtnText}>
                    {cashMode === 'topup' ? 'Xác nhận nạp' : 'Xác nhận rút'}
                  </Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      <ConfirmDialog
        visible={!!deleteTarget}
        title="Xoá mục tiêu"
        message={`Bạn có chắc muốn xoá "${deleteTarget?.name ?? ''}"?`}
        confirmLabel="Xoá"
        destructive
        loading={deleting}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={confirmDeleteGoal}
      />
    </View>
  );
};

const s = StyleSheet.create({
  container: { flex: 1 },
  scroll: { padding: 16, paddingBottom: 40 },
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
    padding: 28,
    alignItems: 'center',
  },
  emptyIcon: {
    width: 56,
    height: 56,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  emptyTitle: { fontSize: 16, fontWeight: '700', marginBottom: 6 },
  emptySub: { fontSize: 13, textAlign: 'center', lineHeight: 19, marginBottom: 18 },
  primaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: RADII.button,
  },
  primaryBtnText: { color: '#FFFFFF', fontSize: 14, fontWeight: '700' },
  overviewCard: {
    borderRadius: RADII.card,
    borderWidth: 1,
    padding: 16,
    marginBottom: 14,
  },
  overviewTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    marginBottom: 10,
  },
  overviewLabel: { fontSize: 12, fontWeight: '600', marginBottom: 2 },
  overviewAmount: { fontSize: 24, fontWeight: '800', letterSpacing: -0.4 },
  overviewSub: { fontSize: 12, marginTop: 8 },
  card: {
    borderRadius: RADII.card,
    borderWidth: 1,
    padding: 16,
    marginBottom: 12,
  },
  cardTop: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 14 },
  goalIcon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  goalName: { fontSize: 15, fontWeight: '700', marginBottom: 2 },
  goalDeadline: { fontSize: 12 },
  iconActions: { flexDirection: 'row', gap: 6 },
  smallIconBtn: {
    width: 32,
    height: 32,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
  },
  metricsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 12,
    marginBottom: 12,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  metricCol: { flex: 1 },
  metricLabel: { fontSize: 11, marginBottom: 2 },
  metricVal: { fontSize: 13, fontWeight: '700' },
  topUpBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
    borderRadius: RADII.button - 2,
  },
  topUpText: { fontSize: 13, fontWeight: '700' },
  overlay: { flex: 1, justifyContent: 'flex-end' },
  sheet: {
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    borderWidth: 1,
    padding: 20,
    paddingBottom: 30,
  },
  modalTitle: { fontSize: 17, fontWeight: '800', marginBottom: 14 },
  fieldLabel: { fontSize: 12, fontWeight: '600', marginBottom: 6 },
  fieldInput: {
    borderWidth: 1,
    borderRadius: RADII.input,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 15,
    marginBottom: 14,
  },
  modalActions: { flexDirection: 'row', gap: 12, marginTop: 4 },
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
  goalActionRow: { flexDirection: 'row', gap: 8 },
  modeSwitch: {
    flexDirection: 'row',
    borderRadius: 10,
    padding: 3,
    gap: 4,
    marginBottom: 14,
  },
  modeBtn: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: 8,
    alignItems: 'center',
  },
  modeBtnText: { fontSize: 13, fontWeight: '700' },
  toggleTxRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginBottom: 12,
  },
  toggleTxText: { fontSize: 13, fontWeight: '600', flex: 1 },
  catChip: {
    borderWidth: 1,
    borderRadius: RADII.pill,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  catChipText: { fontSize: 12, fontWeight: '600' },
});
