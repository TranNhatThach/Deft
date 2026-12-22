import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { parseSmartTransactionInput } from '@shared/smartInput';
import {
  DEFAULT_THEME_PACK_ID,
  SHARED_THEME_PACKS,
  resolveSharedThemePackId,
} from '@shared/themes';
import { BUILTIN_THEME_PACKS, DEFAULT_PACK_ID } from '@/themes/registry';
import { ToastProvider, useToast } from '@/contexts/ToastContext';

const sampleCategories = [
  { id: 'c-food', name: 'Ăn uống', type: 'expense' as const },
  { id: 'c-transport', name: 'Di chuyển', type: 'expense' as const },
  { id: 'c-bills', name: 'Hóa đơn', type: 'expense' as const },
  { id: 'c-salary', name: 'Lương', type: 'income' as const },
  { id: 'c-other-inc', name: 'Thu nhập khác', type: 'income' as const },
];

describe('Smart quick-add parser (shared/smartInput)', () => {
  const fixedNow = new Date(2026, 11, 22, 12, 0, 0); // 2026-12-22

  it('parses coffee expense shorthand with k suffix', () => {
    const res = parseSmartTransactionInput('cf 25k', sampleCategories, fixedNow);
    expect(res.type).toBe('expense');
    expect(res.amount).toBe(25000);
    expect(res.categoryId).toBe('c-food');
    expect(res.transactionDate).toBe('2026-12-22');
    expect(res.note).toBe('cf');
  });

  it('parses yesterday date and Vietnamese food keyword', () => {
    const res = parseSmartTransactionInput('ăn trưa 45k hôm qua', sampleCategories, fixedNow);
    expect(res.type).toBe('expense');
    expect(res.amount).toBe(45000);
    expect(res.categoryId).toBe('c-food');
    expect(res.transactionDate).toBe('2026-12-21');
  });

  it('parses explicit + income with tr unit', () => {
    const res = parseSmartTransactionInput('+2tr học bổng', sampleCategories, fixedNow);
    expect(res.type).toBe('income');
    expect(res.amount).toBe(2000000);
    expect(res.note).toBe('học bổng');
  });

  it('prefers unit amount over month number (lương tháng 12 8.5tr)', () => {
    const res = parseSmartTransactionInput('lương tháng 12 8.5tr', sampleCategories, fixedNow);
    expect(res.type).toBe('income');
    expect(res.amount).toBe(8500000);
    expect(res.categoryId).toBe('c-salary');
  });

  it('parses explicit DD/MM date and split tr format (2tr5)', () => {
    const res = parseSmartTransactionInput('tiền trọ 2tr5 15/12', sampleCategories, fixedNow);
    expect(res.type).toBe('expense');
    expect(res.amount).toBe(2500000);
    expect(res.categoryId).toBe('c-bills');
    expect(res.transactionDate).toBe('2026-12-15');
  });

  it('returns null amount for invalid/empty text safely', () => {
    const res = parseSmartTransactionInput('chỉ có chữ thôi', sampleCategories, fixedNow);
    expect(res.amount).toBeNull();
    expect(res.type).toBe('expense');
  });
});

describe('Shared theme registry parity', () => {
  it('keeps SHARED_THEME_PACKS tokens, defaults, and metadata aligned with web BUILTIN_THEME_PACKS', () => {
    expect(DEFAULT_PACK_ID).toBe(DEFAULT_THEME_PACK_ID);
    const sharedIds = SHARED_THEME_PACKS.map((p) => p.id).sort();
    const webIds = BUILTIN_THEME_PACKS.map((p) => p.id).sort();
    expect(sharedIds).toEqual(webIds);

    for (const shared of SHARED_THEME_PACKS) {
      const web = BUILTIN_THEME_PACKS.find((p) => p.id === shared.id);
      expect(web).toBeDefined();
      expect(web?.name).toBe(shared.name);
      expect(web?.category).toBe(shared.category);
      expect(web?.previewSwatches).toEqual(shared.previewSwatches);
      expect(web?.light.brandPrimary).toBe(shared.light.brandPrimary);
      expect(web?.dark.brandPrimary).toBe(shared.dark.brandPrimary);
      expect(web?.skin.surfaceStyle).toBe(shared.surfaceStyle);
      expect(web?.skin.radiusPreset).toBe(shared.radiusPreset);
      expect(web?.skin.greeting).toBe(shared.greeting);
    }

    expect(resolveSharedThemePackId('soft-blue')).toBe('soft-blue');
    expect(resolveSharedThemePackId('auto')).toBeNull();
    expect(resolveSharedThemePackId('custom-ai-pack-123')).toBeNull();
    expect(resolveSharedThemePackId(null)).toBeNull();
  });
});

describe('Toast Undo action', () => {
  it('renders action button and executes undo callback on click', () => {
    const onUndo = vi.fn();
    const Trigger: React.FC = () => {
      const { showToast } = useToast();
      return (
        <button
          type="button"
          onClick={() =>
            showToast({
              title: 'Đã xóa giao dịch',
              variant: 'success',
              action: { label: 'Hoàn tác', onClick: onUndo },
            })
          }
        >
          trigger
        </button>
      );
    };

    render(
      <ToastProvider>
        <Trigger />
      </ToastProvider>,
    );

    fireEvent.click(screen.getByText('trigger'));
    const undoBtn = screen.getByRole('button', { name: 'Hoàn tác' });
    fireEvent.click(undoBtn);
    expect(onUndo).toHaveBeenCalledTimes(1);
    expect(screen.queryByText('Đã xóa giao dịch')).not.toBeInTheDocument();
  });
});
