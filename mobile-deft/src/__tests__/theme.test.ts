import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  COLORS,
  DARK_COLORS,
  LIGHT_COLORS,
  formatCurrency,
  formatNumberOnly,
  getBudgetColor,
  getCurrencyDisplayName,
} from '../constants/theme';

describe('theme.getBudgetColor threshold boundaries', () => {
  it('maps every documented boundary cleanly', () => {
    const cases: Array<[number, string]> = [
      [0, COLORS.safe],
      [49, COLORS.safe],
      [50, COLORS.attention],
      [69, COLORS.attention],
      [70, COLORS.warning],
      [79, COLORS.warning],
      [80, COLORS.critical],
      [99, COLORS.critical],
      [100, COLORS.overBudget],
      [150, COLORS.overBudget],
    ];
    for (const [percent, expected] of cases) {
      assert.equal(getBudgetColor(percent), expected, `Expected ${percent}% -> ${expected}`);
    }
  });

  it('handles negative and non-finite inputs safely', () => {
    assert.equal(getBudgetColor(-10), COLORS.safe);
    assert.equal(getBudgetColor(Number.NaN), COLORS.safe);
    assert.equal(getBudgetColor(Number.POSITIVE_INFINITY), COLORS.safe);
  });
});

describe('theme.formatCurrency & formatNumberOnly', () => {
  it('formats VND amounts including negative and zero', () => {
    assert.equal(formatCurrency(150000), '150.000 đ');
    assert.equal(formatCurrency(-50000), '-50.000 đ');
    assert.equal(formatCurrency(0), '0 đ');
    assert.equal(formatCurrency(-0), '0 đ');
    assert.equal(formatNumberOnly(1000000), '1.000.000');
  });

  it('formats non-VND supported currencies properly', () => {
    assert.equal(formatCurrency(1234.5, 'USD'), '1,234.50 USD');
    assert.equal(formatCurrency(-99.95, 'EUR'), '-99.95 EUR');
    assert.equal(formatCurrency(5000, 'JPY'), '5,000 JPY');
    assert.equal(formatCurrency(42, 'GBP'), '42.00 GBP');
    assert.equal(formatCurrency(10.2, 'SGD'), '10.20 SGD');
  });

  it('guards against NaN and Infinity', () => {
    assert.equal(formatCurrency(Number.NaN, 'VND'), '0 đ');
    assert.equal(formatCurrency(Number.POSITIVE_INFINITY, 'USD'), '0.00 USD');
    assert.equal(formatNumberOnly(Number.NaN), '0');
  });

  it('keeps distinct Light/Dark surface hierarchy and readable currency labels', () => {
    assert.notEqual(LIGHT_COLORS.background, DARK_COLORS.background);
    assert.notEqual(LIGHT_COLORS.card, DARK_COLORS.card);
    assert.match(getCurrencyDisplayName('VND'), /VND/);
    assert.match(getCurrencyDisplayName('USD'), /USD/);
  });
});
