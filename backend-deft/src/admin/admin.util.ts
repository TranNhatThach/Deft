import { ConfigService } from '@nestjs/config';

/**
 * Parses comma-separated ADMIN_EMAILS into a normalized lowercase Set.
 * Fail-closed: blank or missing config yields an empty Set (zero admins).
 */
export function parseAdminEmails(raw?: string | null): Set<string> {
  if (!raw || typeof raw !== 'string') return new Set<string>();
  const emails = raw
    .split(',')
    .map((entry) => entry.trim().toLowerCase())
    .filter((entry) => entry.length > 3 && entry.includes('@'));
  return new Set(emails);
}

export function isAdminEmail(email: string | null | undefined, configService: ConfigService): boolean {
  if (!email || typeof email !== 'string') return false;
  const allowlist = parseAdminEmails(configService.get<string>('ADMIN_EMAILS'));
  if (allowlist.size === 0) return false;
  return allowlist.has(email.trim().toLowerCase());
}

/**
 * Masks an email address for privacy-minimized operational views.
 * Example: "minhanh@deft.vn" -> "mi***@deft.vn", "a@b.co" -> "a***@b.co"
 */
export function maskEmail(email: string | null | undefined): string {
  if (!email || typeof email !== 'string') return '***';
  const trimmed = email.trim();
  const atIndex = trimmed.indexOf('@');
  if (atIndex <= 0) return '***';
  const local = trimmed.slice(0, atIndex);
  const domain = trimmed.slice(atIndex + 1);
  const visible = local.length <= 2 ? local.slice(0, 1) : local.slice(0, 2);
  return `${visible}***@${domain}`;
}
