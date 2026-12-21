import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { MAX_FINANCIAL_AMOUNT } from '../../../shared/types';
import {
  currentMonthPeriodDates,
  extractApiErrorMessage,
  formatLocalIsoDate,
  getPasswordChecks,
  isAuthEndpoint,
  isValidCalendarDate,
  mapNotification,
  mapTransaction,
  parseStrictAmount,
  parseValidIsoDate,
  toIsoDate,
} from '../api/mappers';

describe('mappers date handling (local calendar, zero UTC shift)', () => {
  it('formats local calendar dates without toISOString UTC shift', () => {
    // Local 2026-12-20 00:30:00 (which in UTC+7 would be 2026-12-19 in UTC)
    const localEarlyMorning = new Date(2026, 11, 20, 0, 30, 0);
    assert.equal(formatLocalIsoDate(localEarlyMorning), '2026-12-20');

    const period = currentMonthPeriodDates(new Date(2026, 1, 15, 0, 15, 0));
    assert.deepEqual(period, { start_date: '2026-02-01', end_date: '2026-02-28' });
  });

  it('validates month/day ranges and leap years', () => {
    assert.equal(isValidCalendarDate(2024, 2, 29), true);
    assert.equal(isValidCalendarDate(2025, 2, 29), false);
    assert.equal(isValidCalendarDate(2026, 13, 1), false);
    assert.equal(isValidCalendarDate(2026, 4, 31), false);

    assert.equal(parseValidIsoDate('20/12/2026'), '2026-12-20');
    assert.equal(parseValidIsoDate('5/3/2026'), '2026-03-05');
    assert.equal(parseValidIsoDate('2026-12-20T00:10:00.000Z'), '2026-12-20');
    assert.equal(parseValidIsoDate('32/13/2026'), null);
    assert.equal(parseValidIsoDate('2026-02-30'), null);
    assert.equal(parseValidIsoDate('not-a-date'), null);
    assert.throws(() => toIsoDate('30/02/2026'));
  });

  it('preserves YYYY-MM-DD date strings in mapTransaction', () => {
    const tx = mapTransaction({
      id: 'tx-1',
      user_id: 'u-1',
      category_id: 'c-1',
      amount: 150000,
      type: 'expense',
      note: 'Bữa trưa',
      transaction_date: '2026-12-20T00:05:00.000Z',
      created_at: '2026-12-20T00:05:00.000Z',
      updated_at: '2026-12-20T00:05:00.000Z',
    });
    assert.equal(tx.date, '2026-12-20');
    assert.equal(tx.amount, -150000);
  });
});

describe('mappers.parseStrictAmount', () => {
  it('parses valid VND integer and grouped amounts', () => {
    assert.equal(parseStrictAmount('150000', 'VND'), 150000);
    assert.equal(parseStrictAmount('150.000', 'VND'), 150000);
    assert.equal(parseStrictAmount('1,500,000', 'VND'), 1500000);
    assert.equal(parseStrictAmount('0', 'VND', { allowZero: true }), 0);
  });

  it('parses valid decimal currency amounts', () => {
    assert.equal(parseStrictAmount('12.50', 'USD'), 12.5);
    assert.equal(parseStrictAmount('1,250.75', 'USD'), 1250.75);
    assert.equal(parseStrictAmount('1.250,50', 'EUR'), 1250.5);
  });

  it('rejects malformed, negative, zero (by default), and overflow inputs', () => {
    assert.equal(parseStrictAmount('100abc', 'VND'), null);
    assert.equal(parseStrictAmount('-50000', 'VND'), null);
    assert.equal(parseStrictAmount('0', 'VND'), null);
    assert.equal(parseStrictAmount('12..34', 'USD'), null);
    assert.equal(parseStrictAmount('12.34', 'VND'), null);
    assert.equal(parseStrictAmount('', 'VND'), null);
    assert.equal(parseStrictAmount(String(MAX_FINANCIAL_AMOUNT + 1), 'USD'), null);
  });
});

describe('mappers.mapNotification & period_reminder', () => {
  it('maps period_reminder explicitly and surfaces forecast metadata', () => {
    const mapped = mapNotification({
      id: 'n-1',
      user_id: 'u-1',
      type: 'period_reminder',
      title: 'Sắp hết kỳ ngân sách',
      message: 'Còn 3 ngày trong kỳ',
      is_read: false,
      metadata: {
        category_id: 'cat-food',
        category_name: 'Ăn uống',
        forecast_days_left: 5,
        period_days_left: 3,
        remaining: 500000,
        percent: 90,
      },
      created_at: new Date().toISOString(),
    });
    assert.equal(mapped.type, 'period_reminder');
    assert.equal(mapped.forecastDaysLeft, 5);
    assert.equal(mapped.periodDaysLeft, 3);
    assert.equal(mapped.remaining, 500000);
    assert.equal(mapped.categoryId, 'cat-food');
  });

  it('maps threshold alert levels correctly', () => {
    const base = {
      id: 'n-2',
      user_id: 'u-1',
      type: 'threshold_alert' as const,
      title: 'Cảnh báo',
      message: 'Ngưỡng',
      is_read: true,
      created_at: new Date().toISOString(),
    };
    assert.equal(mapNotification({ ...base, metadata: { threshold: 100 } }).type, 'over_budget');
    assert.equal(mapNotification({ ...base, metadata: { threshold: 80 } }).type, 'warning_80');
    assert.equal(mapNotification({ ...base, metadata: { threshold: 70 } }).type, 'warning_70');
    assert.equal(mapNotification({ ...base, metadata: { threshold: 50 } }).type, 'warning_50');
  });
});

describe('mappers.extractApiErrorMessage & auth helpers', () => {
  it('flattens NestJS string and string[] error responses', () => {
    assert.equal(
      extractApiErrorMessage({ response: { data: { message: 'Sai mật khẩu' } } }),
      'Sai mật khẩu',
    );
    assert.equal(
      extractApiErrorMessage({
        response: { data: { message: ['email must be an email', 'password is too short'] } },
      }),
      'email must be an email. password is too short',
    );
    assert.match(
      extractApiErrorMessage({ code: 'ECONNABORTED' }),
      /quá thời gian/,
    );
    assert.match(
      extractApiErrorMessage({ message: 'Network Error' }),
      /kết nối máy chủ/,
    );
    assert.equal(extractApiErrorMessage(null, 'Fallback'), 'Fallback');
  });

  it('detects auth endpoints excluded from 401 refresh retry', () => {
    assert.equal(isAuthEndpoint('/auth/login'), true);
    assert.equal(isAuthEndpoint('/auth/register?source=app'), true);
    assert.equal(isAuthEndpoint('/auth/refresh'), true);
    assert.equal(isAuthEndpoint('/auth/logout'), true);
    assert.equal(isAuthEndpoint('/auth/change-password'), true);
    assert.equal(isAuthEndpoint('/users/me'), false);
    assert.equal(isAuthEndpoint('/transactions'), false);
  });

  it('validates 4-rule strong password policy', () => {
    assert.equal(getPasswordChecks('weak').isStrong, false);
    assert.equal(getPasswordChecks('StrongPass1').isStrong, false); // missing special
    assert.equal(getPasswordChecks('StrongPass!').isStrong, false); // missing digit
    assert.equal(getPasswordChecks('strong1!').isStrong, false); // missing uppercase
    assert.equal(getPasswordChecks('Ab1!').isStrong, false); // too short
    assert.equal(getPasswordChecks('Strong1!').isStrong, true);
    assert.equal(getPasswordChecks('A1!' + 'a'.repeat(126)).isStrong, false); // > 128 chars
  });
});
