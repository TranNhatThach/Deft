/**
 * SmartQuickAddBar — Offline Vietnamese natural-language transaction quick-add.
 * Uses shared/smartInput.ts ("cf 25k", "ăn trưa 45k hôm qua", "+2tr học bổng").
 */
import React, { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { parseSmartTransactionInput } from '../../../shared/smartInput';
import type { Category } from '../../../shared/types';
import { createTransaction } from '../api/services/transactionService';
import { extractApiErrorMessage } from '../api/mappers';
import { RADII, SHADOWS, TABULAR_NUMS, formatCurrency } from '../constants/theme';
import { useTheme } from '../context/ThemeContext';
import { Icon } from './Icon';

interface SmartQuickAddBarProps {
  categories: Category[];
  currency: string;
  onCreated: () => void;
  onNotify?: (msg: string, type: 'success' | 'error' | 'info') => void;
}

export const SmartQuickAddBar: React.FC<SmartQuickAddBarProps> = ({
  categories,
  currency,
  onCreated,
  onNotify,
}) => {
  const { colors, isDark } = useTheme();
  const [value, setValue] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const parsed = useMemo(() => {
    if (!value.trim()) return null;
    return parseSmartTransactionInput(value, categories);
  }, [value, categories]);

  const canSubmit = Boolean(parsed && parsed.amount && parsed.amount > 0 && parsed.categoryId);

  const handleSubmit = async () => {
    if (!parsed || !canSubmit || !parsed.amount || !parsed.categoryId) {
      onNotify?.('Ví dụ: "cf 25k", "cơm trưa 45k hôm qua", "+2tr học bổng"', 'info');
      return;
    }

    setSubmitting(true);
    try {
      await createTransaction({
        type: parsed.type,
        amount: parsed.amount,
        category_id: parsed.categoryId,
        note: parsed.note || null,
        transaction_date: parsed.transactionDate,
      });
      setValue('');
      onNotify?.(
        `Đã ghi ${parsed.type === 'expense' ? 'chi' : 'thu'} ${formatCurrency(parsed.amount, currency)}`,
        'success',
      );
      onCreated();
    } catch (err) {
      onNotify?.(extractApiErrorMessage(err, 'Không ghi nhanh được giao dịch.'), 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <View
      style={[
        s.container,
        !isDark && SHADOWS.card,
        { backgroundColor: colors.card, borderColor: colors.border },
      ]}
    >
      <View style={s.row}>
        <View style={[s.iconBox, { backgroundColor: colors.primarySoftBg }]}>
          <Icon name="zap" size={16} color={colors.primaryText} />
        </View>
        <TextInput
          style={[s.input, { color: colors.text }]}
          value={value}
          onChangeText={setValue}
          onSubmitEditing={() => void handleSubmit()}
          returnKeyType="done"
          placeholder='Ghi nhanh: "cf 25k", "+2tr học bổng"...'
          placeholderTextColor={colors.muted}
          accessibilityLabel="Ô ghi nhanh giao dịch thông minh"
        />
        <TouchableOpacity
          style={[
            s.submitBtn,
            { backgroundColor: canSubmit ? colors.primary : colors.subtle },
          ]}
          disabled={!canSubmit || submitting}
          onPress={() => void handleSubmit()}
          accessibilityRole="button"
          accessibilityLabel="Ghi nhanh ngay"
        >
          {submitting ? (
            <ActivityIndicator size="small" color="#FFFFFF" />
          ) : (
            <Icon
              name="arrow-right"
              size={16}
              color={canSubmit ? '#FFFFFF' : colors.muted}
            />
          )}
        </TouchableOpacity>
      </View>

      {parsed ? (
        <View style={[s.previewRow, { borderTopColor: colors.border }]}>
          <View
            style={[
              s.chip,
              {
                backgroundColor:
                  parsed.type === 'expense' ? colors.expenseBg : colors.incomeBg,
              },
            ]}
          >
            <Text
              style={[
                s.chipText,
                {
                  color:
                    parsed.type === 'expense'
                      ? colors.expenseText
                      : colors.incomeText,
                },
              ]}
            >
              {parsed.type === 'expense' ? 'Chi tiêu' : 'Thu nhập'}
            </Text>
          </View>
          <View style={[s.chip, { backgroundColor: colors.subtle }]}>
            <Text style={[s.chipText, TABULAR_NUMS, { color: colors.text }]}>
              {parsed.amount ? formatCurrency(parsed.amount, currency) : 'Thiếu số tiền'}
            </Text>
          </View>
          {parsed.categoryName ? (
            <View style={[s.chip, { backgroundColor: colors.primarySoftBg }]}>
              <Text style={[s.chipText, { color: colors.primaryText }]}>
                {parsed.categoryName}
              </Text>
            </View>
          ) : null}
          <View style={[s.chip, { backgroundColor: colors.subtle }]}>
            <Text style={[s.chipText, TABULAR_NUMS, { color: colors.textSecondary }]}>
              {parsed.transactionDate.split('-').reverse().join('/')}
            </Text>
          </View>
        </View>
      ) : null}
    </View>
  );
};

const s = StyleSheet.create({
  container: {
    borderRadius: RADII.card,
    borderWidth: 1,
    paddingHorizontal: 10,
    paddingVertical: 8,
    marginBottom: 12,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  iconBox: {
    width: 34,
    height: 34,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
  input: {
    flex: 1,
    fontSize: 13,
    paddingVertical: 6,
  },
  submitBtn: {
    width: 34,
    height: 34,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
  previewRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 8,
    paddingTop: 8,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  chip: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
  },
  chipText: {
    fontSize: 11,
    fontWeight: '700',
  },
});
