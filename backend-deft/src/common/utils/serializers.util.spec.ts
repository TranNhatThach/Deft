import { ConfigService } from '@nestjs/config';
import {
  serializeCategory,
  serializeTransaction,
  serializeUser,
} from './serializers.util';

describe('serializers.util', () => {
  const now = new Date('2026-12-29T05:00:00.000Z');

  it('serializeCategory converts timestamps to ISO strings and handles missing dates', () => {
    const serialized = serializeCategory({
      id: 'c-1',
      user_id: 'u-1',
      name: 'Ăn uống',
      icon: 'utensils',
      type: 'expense',
      created_at: now,
      updated_at: now,
    });
    expect(serialized).toMatchObject({
      id: 'c-1',
      name: 'Ăn uống',
      created_at: now.toISOString(),
      updated_at: now.toISOString(),
    });

    const withoutDates = serializeCategory({
      id: 'c-2',
      user_id: 'u-1',
      name: 'Khác',
      type: 'expense',
    });
    expect(typeof withoutDates.created_at).toBe('string');
    expect(typeof withoutDates.updated_at).toBe('string');
  });

  it('serializeUser computes is_admin, normalizes nullable fields, and NEVER leaks password_hash', () => {
    const cfg = {
      get: jest.fn((key: string) => (key === 'ADMIN_EMAILS' ? 'admin@deft.app' : undefined)),
    } as unknown as ConfigService;

    const userWithSecret = {
      id: 'u-1',
      email: 'admin@deft.app',
      password_hash: 'super-secret-bcrypt-hash',
      display_name: 'Admin',
      currency: 'VND',
      created_at: now,
      updated_at: now,
    };

    const result = serializeUser(userWithSecret, cfg);
    expect(result).toEqual({
      id: 'u-1',
      email: 'admin@deft.app',
      display_name: 'Admin',
      currency: 'VND',
      notifications_enabled: true,
      is_admin: true,
      ui_preferences: null,
      consent_accepted_at: null,
      privacy_policy_version: null,
      created_at: now.toISOString(),
      updated_at: now.toISOString(),
    });
    expect((result as any).password_hash).toBeUndefined();
  });

  it('serializeTransaction formats signed currency, respects hasReceiptOverride, and serializes nested category', () => {
    const baseTx = {
      id: 'tx-1',
      user_id: 'u-1',
      category_id: 'c-1',
      amount: '150000',
      type: 'expense',
      note: 'Lunch',
      receipt_image: null,
      transaction_date: now,
      created_at: now,
      updated_at: now,
      category: {
        id: 'c-1',
        user_id: 'u-1',
        name: 'Ăn uống',
        icon: 'utensils',
        type: 'expense',
        created_at: now,
        updated_at: now,
      },
    };

    const withOverride = serializeTransaction(baseTx, 'VND', true);
    expect(withOverride.amount).toBe(150000);
    expect(withOverride.has_receipt).toBe(true);
    expect(withOverride.formatted_amount).toContain('-');
    expect(withOverride.currency).toBe('VND');
    expect(withOverride.category?.created_at).toBe(now.toISOString());

    const withImage = serializeTransaction(
      { ...baseTx, type: 'income', receipt_image: 'data:image/png;base64,abc' },
      'USD',
    );
    expect(withImage.has_receipt).toBe(true);
    expect(withImage.formatted_amount).toContain('+');
  });
});
