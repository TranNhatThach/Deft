import { Injectable, Logger } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';

export type ActivityCategory = 'auth' | 'feature' | 'admin';

export const DEFAULT_ACTIVITY_RETENTION_DAYS = 90;
const AUTO_PRUNE_INTERVAL_MS = 24 * 60 * 60 * 1000;

const ALLOWED_METADATA_KEYS = new Set<string>([
  'type',
  'status',
  'from_status',
  'to_status',
  'target_id',
  'target_count',
  'audience',
  'sent_count',
  'pack_id',
  'theme',
  'category',
  'platform',
  'frequency',
  'variant',
  'source',
  'retention_days',
  'deleted_count',
  'has_deadline',
]);

/**
 * Strict allowlist sanitizer ensuring zero PII or sensitive financial values
 * (amounts, notes, receipts, emails, passwords, tokens, messages) enter activity_logs.
 */
export function sanitizeActivityMetadata(
  raw?: Record<string, unknown> | null,
): Record<string, string | number | boolean> | undefined {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return undefined;
  }

  const out: Record<string, string | number | boolean> = {};
  for (const [key, value] of Object.entries(raw)) {
    if (!ALLOWED_METADATA_KEYS.has(key)) continue;
    if (typeof value === 'boolean') {
      out[key] = value;
    } else if (typeof value === 'number' && Number.isFinite(value)) {
      out[key] = value;
    } else if (typeof value === 'string') {
      const cleaned = value.trim().slice(0, 80);
      if (cleaned.length > 0) {
        out[key] = cleaned;
      }
    }
  }

  return Object.keys(out).length > 0 ? out : undefined;
}

export interface RecordActivityInput {
  userId?: string | null;
  category: ActivityCategory;
  action: string;
  platform?: string | null;
  metadata?: Record<string, unknown> | null;
}

@Injectable()
export class ActivityLogService {
  private readonly logger = new Logger(ActivityLogService.name);
  private lastAutoPruneAt = 0;

  constructor(private readonly prisma: PrismaService) {}

  async record(input: RecordActivityInput): Promise<void> {
    const action = typeof input.action === 'string' ? input.action.trim().slice(0, 80) : '';
    if (action.length < 2) return;

    const platform =
      typeof input.platform === 'string' && input.platform.trim().length > 0
        ? input.platform.trim().slice(0, 20)
        : null;
    const safeMeta = sanitizeActivityMetadata(input.metadata);

    try {
      await this.prisma.activityLog.create({
        data: {
          user_id: input.userId ?? null,
          category: input.category,
          action,
          platform,
          ...(safeMeta ? { metadata: safeMeta as Prisma.InputJsonValue } : {}),
        },
      });
    } catch (err) {
      this.logger.warn(
        `Failed to record activity "${action}": ${err instanceof Error ? err.message : String(err)}`,
      );
      return;
    }

    const now = Date.now();
    if (now - this.lastAutoPruneAt >= AUTO_PRUNE_INTERVAL_MS) {
      this.lastAutoPruneAt = now;
      void this.pruneOlderThan(DEFAULT_ACTIVITY_RETENTION_DAYS).catch((err) => {
        this.logger.warn(
          `Auto-prune activity_logs failed: ${err instanceof Error ? err.message : String(err)}`,
        );
      });
    }
  }

  async pruneOlderThan(retentionDays: number = DEFAULT_ACTIVITY_RETENTION_DAYS) {
    const parsed = Number.isFinite(retentionDays) ? Math.floor(retentionDays) : DEFAULT_ACTIVITY_RETENTION_DAYS;
    const clamped = Math.min(365, Math.max(7, parsed));
    const cutoff = new Date(Date.now() - clamped * 86_400_000);

    const result = await this.prisma.activityLog.deleteMany({
      where: { created_at: { lt: cutoff } },
    });

    return {
      deleted_count: result.count,
      retention_days: clamped,
      cutoff_date: cutoff.toISOString(),
    };
  }
}
