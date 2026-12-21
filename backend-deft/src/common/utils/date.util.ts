import { BadRequestException } from '@nestjs/common';

const DATE_ONLY_REGEX = /^\d{4}-\d{2}-\d{2}$/;
const MS_PER_DAY = 1000 * 60 * 60 * 24;

function parseStrictDateOnly(value: string, endOfDay: boolean, fieldName: string): Date {
  const [y, m, d] = value.split('-').map(Number);
  const parsed = endOfDay
    ? new Date(Date.UTC(y, m - 1, d, 23, 59, 59, 999))
    : new Date(Date.UTC(y, m - 1, d, 0, 0, 0, 0));

  if (
    Number.isNaN(parsed.getTime()) ||
    parsed.getUTCFullYear() !== y ||
    parsed.getUTCMonth() !== m - 1 ||
    parsed.getUTCDate() !== d
  ) {
    throw new BadRequestException(`${fieldName} không phải là ngày hợp lệ`);
  }
  return parsed;
}

export function parseUtcDate(value: string, fieldName = 'date'): Date {
  if (DATE_ONLY_REGEX.test(value)) {
    return parseStrictDateOnly(value, false, fieldName);
  }
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) {
    throw new BadRequestException(`${fieldName} không phải là ngày hợp lệ`);
  }
  return parsed;
}

export function parseUtcDateEnd(value: string, fieldName = 'date'): Date {
  if (DATE_ONLY_REGEX.test(value)) {
    return parseStrictDateOnly(value, true, fieldName);
  }
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) {
    throw new BadRequestException(`${fieldName} không phải là ngày hợp lệ`);
  }
  return parsed;
}

export function toUtcDateOnly(date: Date): Date {
  return new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
}

export function formatDateOnly(date: Date): string {
  return date.toISOString().split('T')[0];
}

export interface PeriodBurnMetrics {
  daysPassed: number;
  remainingDaysInPeriod: number;
  burnRatePerDay: number;
  forecastDaysLeft: number | null;
}

export function computePeriodBurnMetrics(
  startDate: Date,
  endDate: Date,
  totalSpent: number,
  totalLimit: number,
  referenceDate: Date = new Date(),
): PeriodBurnMetrics {
  const startDay = toUtcDateOnly(startDate).getTime();
  const endDay = toUtcDateOnly(endDate).getTime();
  const refDay = toUtcDateOnly(referenceDate).getTime();
  const clampedDay = Math.min(Math.max(refDay, startDay), endDay);

  const daysPassed = Math.max(1, Math.floor((clampedDay - startDay) / MS_PER_DAY) + 1);
  const remainingDaysInPeriod = Math.max(0, Math.ceil((endDay - clampedDay) / MS_PER_DAY));
  const rawBurnRate = totalSpent / daysPassed;
  const burnRatePerDay = Math.round(rawBurnRate * 100) / 100;
  const remaining = Math.max(0, totalLimit - totalSpent);

  let forecastDaysLeft: number | null = null;
  if (totalSpent > 0 && rawBurnRate > 0) {
    forecastDaysLeft = remaining <= 0 ? 0 : Math.round(remaining / rawBurnRate);
  }

  return {
    daysPassed,
    remainingDaysInPeriod,
    burnRatePerDay,
    forecastDaysLeft,
  };
}
