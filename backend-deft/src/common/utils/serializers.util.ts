import { ConfigService } from '@nestjs/config';
import { isAdminEmail } from '../../admin/admin.util';
import { formatSignedCurrency } from './currency.util';

export interface SerializableCategory {
  id: string;
  user_id: string;
  name: string;
  icon?: string | null;
  type: any;
  created_at?: Date;
  updated_at?: Date;
}

export interface SerializableUser {
  id: string;
  email: string;
  display_name: string;
  currency: string;
  notifications_enabled?: boolean;
  ui_preferences?: unknown;
  consent_accepted_at?: Date | null;
  privacy_policy_version?: string | null;
  created_at: Date;
  updated_at: Date;
}

export function serializeCategory(category: SerializableCategory) {
  return {
    ...category,
    created_at: category.created_at ? category.created_at.toISOString() : new Date().toISOString(),
    updated_at: category.updated_at ? category.updated_at.toISOString() : new Date().toISOString(),
  };
}

export function serializeUser(user: SerializableUser, configService: ConfigService) {
  return {
    id: user.id,
    email: user.email,
    display_name: user.display_name,
    currency: user.currency,
    notifications_enabled: user.notifications_enabled ?? true,
    is_admin: isAdminEmail(user.email, configService),
    ui_preferences: user.ui_preferences ?? null,
    consent_accepted_at: user.consent_accepted_at ? user.consent_accepted_at.toISOString() : null,
    privacy_policy_version: user.privacy_policy_version ?? null,
    created_at: user.created_at.toISOString(),
    updated_at: user.updated_at.toISOString(),
  };
}

export function serializeTransaction(
  t: any,
  currency: string,
  hasReceiptOverride?: boolean,
) {
  const numAmount = Number(t.amount);
  const hasReceipt =
    hasReceiptOverride !== undefined ? hasReceiptOverride : Boolean(t.receipt_image);
  return {
    ...t,
    amount: numAmount,
    has_receipt: hasReceipt,
    formatted_amount: formatSignedCurrency(numAmount, t.type, currency),
    currency,
    transaction_date: t.transaction_date.toISOString(),
    created_at: t.created_at ? t.created_at.toISOString() : new Date().toISOString(),
    updated_at: t.updated_at ? t.updated_at.toISOString() : new Date().toISOString(),
    category: t.category ? serializeCategory(t.category) : undefined,
  };
}
