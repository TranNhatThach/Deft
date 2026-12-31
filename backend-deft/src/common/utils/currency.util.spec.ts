import { toNumber, formatCurrency, formatNumber, formatSignedCurrency } from './currency.util';

describe('currency.util', () => {
  it('formats VND and USD correctly (happy path)', () => {
    expect(formatCurrency(15000000, 'VND')).toBe('15.000.000 đ');
    expect(formatSignedCurrency(250000, 'income', 'VND')).toBe('+250.000 đ');
    expect(formatSignedCurrency(250000, 'expense', 'VND')).toBe('-250.000 đ');
    expect(formatCurrency(100, 'USD')).toContain('100');
  });

  it('handles null, undefined, NaN, and invalid numeric strings safely', () => {
    expect(toNumber(null)).toBe(0);
    expect(toNumber(undefined)).toBe(0);
    expect(toNumber(NaN)).toBe(0);
    expect(toNumber('not-a-number')).toBe(0);
    expect(formatNumber('1234.5')).toBeDefined();
  });

  it('falls back gracefully on invalid currency code', () => {
    expect(formatCurrency(1000, 'INVALID_CODE')).toContain('INVALID_CODE');
  });

  it('always uses absolute magnitude for signed currency', () => {
    expect(formatSignedCurrency(-50000, 'expense', 'VND')).toBe('-50.000 đ');
    expect(formatSignedCurrency(-50000, 'income', 'VND')).toBe('+50.000 đ');
  });
});
