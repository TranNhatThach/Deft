/**
 * AddEditTransactionModalScreen — Safe-area, keyboard-safe transaction sheet
 * with high-contrast segmented control, strict numeric/date parsing, and null note clearing.
 */
import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { SegmentedControl } from '../components/SegmentedControl';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { Icon } from '../components/Icon';
import { Toast } from '../components/Toast';
import { RADII, SHADOWS, TABULAR_NUMS, getCurrencyUnitLabel } from '../constants/theme';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { useToast } from '../hooks/useToast';
import { listCategories } from '../api/services/categoryService';
import {
  createTransaction,
  updateTransaction,
  deleteTransaction,
} from '../api/services/transactionService';
import {
  extractApiErrorMessage,
  parseStrictAmount,
  parseValidIsoDate,
  todayIsoDate,
} from '../api/mappers';
import type { Category } from '../../../shared/types';
import type { TransactionListItem } from '../api/mappers';

export const AddEditTransactionModalScreen = ({ navigation, route }: any) => {
  const { user } = useAuth();
  const { colors, isDark } = useTheme();
  const insets = useSafeAreaInsets();
  const { toast, showToast } = useToast();
  const currency = user?.currency || 'VND';

  const existingTx = route.params?.transaction as TransactionListItem | undefined;
  const isEditing = !!existingTx;

  const [type, setType] = useState<'expense' | 'income'>(existingTx?.type || 'expense');
  const [amount, setAmount] = useState(
    existingTx ? String(Math.abs(existingTx.amount)) : '',
  );
  const [selectedCatId, setSelectedCatId] = useState(existingTx?.categoryId || '');
  const [date, setDate] = useState(
    existingTx?.date
      ? existingTx.date.split('-').reverse().join('/')
      : todayIsoDate().split('-').reverse().join('/'),
  );
  const [note, setNote] = useState(existingTx?.note || '');
  const [focusedField, setFocusedField] = useState<'date' | 'note' | null>(null);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loadingCats, setLoadingCats] = useState(true);
  const [saving, setSaving] = useState(false);

  const isZeroDecimal = currency === 'VND' || currency === 'JPY';
  const amountPresets = isZeroDecimal
    ? [
        { label: '50k', value: '50000' },
        { label: '100k', value: '100000' },
        { label: '200k', value: '200000' },
        { label: '500k', value: '500000' },
      ]
    : [
        { label: '10', value: '10' },
        { label: '25', value: '25' },
        { label: '50', value: '50' },
        { label: '100', value: '100' },
      ];

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const cats = await listCategories();
        if (!active) return;
        setCategories(cats);
        if (!existingTx?.categoryId && cats.length > 0) {
          const first = cats.find((c) => c.type === type) || cats[0];
          setSelectedCatId(first.id);
        }
      } catch (err) {
        if (active) {
          showToast(extractApiErrorMessage(err, 'Không tải được danh mục.'), 'error');
        }
      } finally {
        if (active) setLoadingCats(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const activeCats = categories.filter((c) => c.type === type);

  const handleSave = async () => {
    const parsedAmount = parseStrictAmount(amount, currency);
    if (parsedAmount === null) {
      showToast('Vui lòng nhập số tiền hợp lệ lớn hơn 0.', 'error');
      return;
    }

    const parsedDate = parseValidIsoDate(date);
    if (!parsedDate) {
      showToast('Ngày không hợp lệ. Vui lòng nhập định dạng DD/MM/YYYY.', 'error');
      return;
    }

    if (!selectedCatId) {
      showToast('Vui lòng chọn danh mục giao dịch.', 'error');
      return;
    }

    const trimmedNote = note.trim();
    const payload = {
      category_id: selectedCatId,
      amount: parsedAmount,
      type,
      note: trimmedNote === '' ? null : trimmedNote,
      transaction_date: parsedDate,
    };

    setSaving(true);
    try {
      if (isEditing) {
        await updateTransaction(existingTx!.id, payload);
      } else {
        await createTransaction(payload);
      }
      navigation.goBack();
    } catch (err) {
      showToast(extractApiErrorMessage(err, 'Lưu giao dịch thất bại.'), 'error');
    } finally {
      setSaving(false);
    }
  };

  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);

  const handleDelete = () => {
    if (!isEditing) return;
    setConfirmDeleteOpen(true);
  };

  const confirmDelete = async () => {
    if (!isEditing) return;
    const deletedSnapshot = {
      type: existingTx!.type,
      amount: Math.abs(Number(existingTx!.amount)),
      category_id: existingTx!.categoryId,
      note: existingTx!.note ?? null,
      transaction_date: existingTx!.transaction_date,
    };
    setSaving(true);
    try {
      await deleteTransaction(existingTx!.id);
      setConfirmDeleteOpen(false);
      navigation.navigate('MainTabs', {
        screen: 'TransactionsTab',
        params: { deletedTx: deletedSnapshot },
      });
    } catch (err) {
      showToast(extractApiErrorMessage(err, 'Xoá giao dịch thất bại.'), 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={s.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <Toast message={toast.message} type={toast.type} visible={toast.visible} />
      <TouchableOpacity
        style={[s.backdrop, { backgroundColor: colors.overlay }]}
        activeOpacity={1}
        onPress={() => navigation.goBack()}
        accessibilityRole="button"
        accessibilityLabel="Đóng cửa sổ giao dịch"
      />

      <View
        style={[
          s.sheet,
          {
            backgroundColor: colors.card,
            borderColor: colors.border,
            paddingBottom: Math.max(insets.bottom, 20),
          },
        ]}
      >
        <View style={[s.dragHandle, { backgroundColor: colors.border }]} />
        <View style={s.headerRow}>
          <View style={{ width: 32 }} />
          <Text style={[s.sheetTitle, { color: colors.text }]}>
            {isEditing ? 'Sửa giao dịch' : 'Thêm giao dịch'}
          </Text>
          <TouchableOpacity
            onPress={() => navigation.goBack()}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
            accessibilityRole="button"
            accessibilityLabel="Đóng"
          >
            <Icon name="x" size={20} color={colors.muted} />
          </TouchableOpacity>
        </View>

        <ScrollView
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={{ paddingBottom: 16 }}
        >
          <View style={{ marginBottom: 18 }}>
            <SegmentedControl
              options={[
                {
                  label: 'Chi tiêu',
                  value: 'expense',
                  icon: 'arrow-down-right',
                  activeColor: colors.overBudget,
                  activeTextColor: '#FFFFFF',
                },
                {
                  label: 'Thu nhập',
                  value: 'income',
                  icon: 'arrow-up-right',
                  activeColor: colors.safe,
                  activeTextColor: '#FFFFFF',
                },
              ]}
              selectedValue={type}
              onChange={(v) => {
                const nextType = v as 'expense' | 'income';
                setType(nextType);
                const matching = categories.filter((c) => c.type === nextType);
                setSelectedCatId(matching[0]?.id || '');
              }}
            />
          </View>

          <View
            style={[
              s.amountBox,
              { backgroundColor: colors.subtle, borderColor: colors.border },
            ]}
          >
            <TextInput
              style={[
                s.amountInput,
                TABULAR_NUMS,
                { color: type === 'expense' ? colors.overBudget : colors.safe },
              ]}
              value={amount}
              onChangeText={setAmount}
              keyboardType={currency === 'VND' || currency === 'JPY' ? 'number-pad' : 'decimal-pad'}
              placeholder="0"
              placeholderTextColor={colors.muted}
              accessibilityLabel="Số tiền giao dịch"
            />
            <Text
              style={[
                s.amountUnit,
                { color: type === 'expense' ? colors.overBudget : colors.safe },
              ]}
            >
              {getCurrencyUnitLabel(currency)}
            </Text>
          </View>

          <View style={s.presetRow}>
            {amountPresets.map((preset) => {
              const active = amount === preset.value;
              return (
                <TouchableOpacity
                  key={preset.value}
                  activeOpacity={0.8}
                  style={[
                    s.presetChip,
                    {
                      backgroundColor: active ? colors.primarySoftBg : colors.inputBg,
                      borderColor: active ? colors.primary : colors.border,
                    },
                  ]}
                  onPress={() => setAmount(preset.value)}
                  accessibilityRole="button"
                  accessibilityLabel={`Chọn nhanh ${preset.label}`}
                >
                  <Text
                    style={[
                      s.presetText,
                      TABULAR_NUMS,
                      { color: active ? colors.primaryText : colors.textSecondary },
                    ]}
                  >
                    {preset.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          <View style={s.catHeader}>
            <Text style={[s.sectionLabel, { color: colors.muted }]}>DANH MỤC</Text>
            <TouchableOpacity
              style={s.seeAllBtn}
              onPress={() => navigation.navigate('CategoryManagement')}
              accessibilityRole="button"
              accessibilityLabel="Quản lý danh mục"
            >
              <Text style={[s.seeAll, { color: colors.primaryText }]}>Quản lý</Text>
              <Icon name="chevron-right" size={14} color={colors.primaryText} />
            </TouchableOpacity>
          </View>

          {loadingCats ? (
            <ActivityIndicator color={colors.primary} style={{ marginVertical: 16 }} />
          ) : activeCats.length === 0 ? (
            <Text style={[s.emptyCat, { color: colors.muted }]}>
              Chưa có danh mục phù hợp. Hãy thêm danh mục trước.
            </Text>
          ) : (
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={{ gap: 14, marginBottom: 18 }}
            >
              {activeCats.map((cat) => {
                const active = cat.id === selectedCatId;
                return (
                  <TouchableOpacity
                    key={cat.id}
                    activeOpacity={0.8}
                    style={s.catItem}
                    onPress={() => setSelectedCatId(cat.id)}
                    accessibilityRole="button"
                    accessibilityState={{ selected: active }}
                    accessibilityLabel={`Danh mục ${cat.name}`}
                  >
                    <View
                      style={[
                        s.catIcon,
                        {
                          backgroundColor: active ? colors.primary : colors.primarySoftBg,
                        },
                      ]}
                    >
                      <Icon
                        name={cat.icon || 'tag'}
                        size={20}
                        color={active ? '#FFFFFF' : colors.primaryText}
                      />
                    </View>
                    <Text
                      style={[
                        s.catName,
                        {
                          color: active ? colors.primaryText : colors.textSecondary,
                          fontWeight: active ? '700' : '600',
                        },
                      ]}
                      numberOfLines={1}
                    >
                      {cat.name}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
          )}

          <View
            style={[
              s.fieldBox,
              {
                backgroundColor: colors.inputBg,
                borderColor: focusedField === 'date' ? colors.primary : colors.border,
              },
            ]}
          >
            <Icon
              name="calendar"
              size={18}
              color={focusedField === 'date' ? colors.primary : colors.muted}
            />
            <View style={{ flex: 1 }}>
              <Text style={[s.fieldLabel, { color: colors.muted }]}>
                Ngày giao dịch (DD/MM/YYYY)
              </Text>
              <TextInput
                style={[s.fieldInput, TABULAR_NUMS, { color: colors.text }]}
                value={date}
                onChangeText={setDate}
                onFocus={() => setFocusedField('date')}
                onBlur={() => setFocusedField(null)}
                placeholder="DD/MM/YYYY"
                placeholderTextColor={colors.muted}
                accessibilityLabel="Ngày giao dịch"
              />
            </View>
          </View>

          <View
            style={[
              s.fieldBox,
              {
                backgroundColor: colors.inputBg,
                borderColor: focusedField === 'note' ? colors.primary : colors.border,
              },
            ]}
          >
            <Icon
              name="align-left"
              size={18}
              color={focusedField === 'note' ? colors.primary : colors.muted}
            />
            <TextInput
              style={[s.fieldInputFull, { color: colors.text }]}
              value={note}
              onChangeText={setNote}
              onFocus={() => setFocusedField('note')}
              onBlur={() => setFocusedField(null)}
              placeholder="Thêm ghi chú (để trống để xoá ghi chú)"
              placeholderTextColor={colors.muted}
              accessibilityLabel="Ghi chú giao dịch"
            />
          </View>

          <TouchableOpacity
            style={[
              s.saveBtn,
              !isDark && SHADOWS.primaryButton,
              { backgroundColor: colors.primary },
              saving && s.disabled,
            ]}
            activeOpacity={0.85}
            disabled={saving}
            onPress={handleSave}
            accessibilityRole="button"
            accessibilityLabel="Lưu giao dịch"
          >
            {saving ? (
              <ActivityIndicator color="#FFFFFF" />
            ) : (
              <>
                <Text style={s.saveBtnText}>Lưu giao dịch</Text>
                <Icon name="check" size={18} color="#FFFFFF" />
              </>
            )}
          </TouchableOpacity>

          {isEditing ? (
            <TouchableOpacity
              style={s.deleteBtn}
              disabled={saving}
              onPress={handleDelete}
              accessibilityRole="button"
              accessibilityLabel="Xoá giao dịch"
            >
              <Icon name="trash-2" size={15} color={colors.overBudget} />
              <Text style={[s.deleteBtnText, { color: colors.overBudget }]}>
                Xoá giao dịch
              </Text>
            </TouchableOpacity>
          ) : null}
        </ScrollView>
      </View>

      <ConfirmDialog
        visible={confirmDeleteOpen}
        title="Xoá giao dịch"
        message="Bạn có chắc muốn xoá giao dịch này? Hành động này không thể hoàn tác."
        confirmLabel="Xoá"
        destructive
        loading={saving}
        onCancel={() => setConfirmDeleteOpen(false)}
        onConfirm={confirmDelete}
      />
    </KeyboardAvoidingView>
  );
};

const s = StyleSheet.create({
  container: { flex: 1, justifyContent: 'flex-end' },
  backdrop: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 },
  sheet: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    borderWidth: 1,
    paddingTop: 10,
    paddingHorizontal: 20,
    maxHeight: '92%',
  },
  dragHandle: { width: 42, height: 4, borderRadius: 2, alignSelf: 'center', marginBottom: 10 },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  sheetTitle: { fontSize: 17, fontWeight: '800', textAlign: 'center' },
  amountBox: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 10,
    borderWidth: 1,
    borderRadius: 16,
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  amountInput: {
    fontSize: 32,
    fontWeight: '800',
    textAlign: 'center',
    marginRight: 8,
    minWidth: 100,
  },
  amountUnit: { fontSize: 16, fontWeight: '700' },
  presetRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 18,
  },
  presetChip: {
    flex: 1,
    borderWidth: 1,
    borderRadius: 10,
    paddingVertical: 7,
    alignItems: 'center',
    justifyContent: 'center',
  },
  presetText: { fontSize: 12, fontWeight: '700' },
  catHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  sectionLabel: { fontSize: 11, fontWeight: '700', letterSpacing: 0.6 },
  seeAllBtn: { flexDirection: 'row', alignItems: 'center', gap: 2 },
  seeAll: { fontSize: 12, fontWeight: '600' },
  emptyCat: { fontSize: 13, marginBottom: 16 },
  catItem: { alignItems: 'center', width: 64 },
  catIcon: {
    width: 48,
    height: 48,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 6,
  },
  catName: { fontSize: 11, textAlign: 'center' },
  fieldBox: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: RADII.input,
    paddingHorizontal: 14,
    minHeight: 52,
    marginBottom: 12,
    gap: 10,
  },
  fieldLabel: { fontSize: 10, marginBottom: 1 },
  fieldInput: { fontSize: 14, fontWeight: '600', padding: 0 },
  fieldInputFull: { flex: 1, fontSize: 14, paddingVertical: 12 },
  saveBtn: {
    borderRadius: RADII.button,
    height: 48,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginTop: 10,
  },
  disabled: { opacity: 0.65 },
  saveBtnText: { color: '#FFFFFF', fontSize: 15, fontWeight: '700' },
  deleteBtn: {
    marginTop: 12,
    paddingVertical: 12,
    flexDirection: 'row',
    gap: 6,
    alignItems: 'center',
    justifyContent: 'center',
  },
  deleteBtnText: { fontWeight: '700', fontSize: 14 },
});
