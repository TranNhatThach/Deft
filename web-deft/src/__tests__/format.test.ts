import { describe, expect, it } from 'vitest';
import {
  buildCsvContent,
  escapeCsvCell,
  evaluatePasswordRules,
  formatCurrency,
  formatDate,
  getDateGroupLabel,
  isPasswordStrong,
} from '@/utils/format';
import { computeSandboxForecast } from '@/utils/analytics';

describe('format utilities', () => {
  it('formats VND and USD amounts cleanly', () => {
    expect(formatCurrency(1500000, 'VND')).toBe('1.500.000 đ');
    expect(formatCurrency(1500000, 'VND')).not.toContain('₫');
    expect(formatCurrency(42.5, 'USD')).toBe('$42.50');
  });

  it('formats dates and groups Today / Yesterday / DD/MM/YYYY', () => {
    const today = new Date(2026, 11, 20);
    expect(formatDate('2026-12-20')).toBe('20/12/2026');
    expect(getDateGroupLabel('2026-12-20', today)).toBe('Hôm nay');
    expect(getDateGroupLabel('2026-12-19', today)).toBe('Hôm qua');
    expect(getDateGroupLabel('2026-12-10', today)).toBe('10/12/2026');
  });

  it('neutralizes CSV formula injection prefixes and escapes quotes/commas', () => {
    expect(escapeCsvCell('=SUM(A1:A2)')).toBe("'=SUM(A1:A2)");
    expect(escapeCsvCell('+1+1')).toBe("'+1+1");
    expect(escapeCsvCell('-cmd')).toBe("'-cmd");
    expect(escapeCsvCell('@evil')).toBe("'@evil");
    expect(escapeCsvCell('\tformula')).toBe("'\tformula");
    expect(escapeCsvCell('Ăn, "trưa"')).toBe('"Ăn, ""trưa"""');
    const csv = buildCsvContent(['Ghi chú'], [['=HYPERLINK("http://bad")']]);
    expect(csv.startsWith('\uFEFF')).toBe(true);
    expect(csv).toContain("\"'=HYPERLINK(\"\"http://bad\"\")\"");
  });

  it('enforces all 4 password strength rules', () => {
    expect(isPasswordStrong('weak')).toBe(false);
    expect(isPasswordStrong('LongLower1!')).toBe(true);
    expect(isPasswordStrong('NoSpecial1')).toBe(false);
    expect(isPasswordStrong('noupper1!')).toBe(false);
    expect(isPasswordStrong('NoDigit!!')).toBe(false);
    const partial = evaluatePasswordRules('Abcdefg');
    expect(partial.every((r) => !r.passed || r.id === 'upper')).toBe(true);
  });

  it('computes local forecast sandbox values accurately without mutating inputs', () => {
    const res = computeSandboxForecast(10_000_000, 4_000_000, 10, 30);
    expect(res.simulatedDailyRate).toBe(400_000);
    expect(res.projectedTotal).toBe(12_000_000);
    expect(res.projectedRemaining).toBe(-2_000_000);
    expect(res.daysUntilExhausted).toBe(15);
    expect(res.level).toBe('exceeded');
  });
});
