import { Injectable, Logger, NotFoundException, Optional } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../prisma/prisma.service';
import { maskEmail, parseAdminEmails } from './admin.util';
import { BroadcastAnnouncementDto } from './dto/broadcast-announcement.dto';
import { BulkUpdateFeedbackStatusDto } from './dto/bulk-update-feedback-status.dto';
import { QueryAdminFeedbackDto } from './dto/query-admin-feedback.dto';
import { QueryAdminUsersDto } from './dto/query-admin-users.dto';
import { QueryAdminActivityLogsDto } from './dto/query-admin-activity-logs.dto';
import { UpdateFeedbackStatusDto } from './dto/update-feedback-status.dto';
import { TtlCache } from '../common/utils/ttl-cache';
import { logAuditEvent } from '../common/utils/audit-logger.util';
import { ActivityLogService, DEFAULT_ACTIVITY_RETENTION_DAYS } from '../activity/activity-log.service';

function toDateKey(date: Date): string {
  return date.toISOString().slice(0, 10);
}

function isConfigured(configService: ConfigService, key: string): boolean {
  const val = configService.get<string>(key);
  return typeof val === 'string' && val.trim().length > 0;
}

const OVERVIEW_CACHE_TTL_MS = 30_000;

@Injectable()
export class AdminService {
  private readonly logger = new Logger(AdminService.name);
  private readonly overviewCache = new TtlCache<
    string,
    Awaited<ReturnType<AdminService['computeOverview']>>
  >({ ttlMs: OVERVIEW_CACHE_TTL_MS, maxEntries: 1 });

  constructor(
    private readonly prisma: PrismaService,
    private readonly configService: ConfigService,
    @Optional() private readonly activityLog?: ActivityLogService,
  ) {}

  invalidateOverviewCache(): void {
    this.overviewCache.invalidate('overview');
  }

  private logAudit(action: string, actorId: string, details: Record<string, unknown>) {
    logAuditEvent(this.logger, action, actorId, details);
  }

  async getOverview() {
    return this.overviewCache.getOrCompute('overview', () => this.computeOverview());
  }

  private async computeOverview() {
    const startedAt = Date.now();
    const now = new Date();
    const sevenDaysAgo = new Date(now);
    sevenDaysAgo.setUTCHours(0, 0, 0, 0);
    sevenDaysAgo.setUTCDate(sevenDaysAgo.getUTCDate() - 6);

    const fourteenDaysAgo = new Date(now);
    fourteenDaysAgo.setUTCHours(0, 0, 0, 0);
    fourteenDaysAgo.setUTCDate(fourteenDaysAgo.getUTCDate() - 13);

    const [
      usersCount,
      transactionsCount,
      budgetPeriodsCount,
      savingsGoalsCount,
      recurringCount,
      notifOnCount,
      usersWithPeriodCount,
      usersWithTxCount,
      usersWithGoalCount,
      usersWithRecurringCount,
      feedbackGroups,
      recentSignups,
      recentTxRows,
      userPrefsList,
    ] = await Promise.all([
      this.prisma.user.count(),
      this.prisma.transaction.count(),
      this.prisma.budgetPeriod.count(),
      this.prisma.savingsGoal.count(),
      this.prisma.recurringTransaction.count(),
      this.prisma.user.count({ where: { notifications_enabled: true } }),
      this.prisma.user.count({ where: { budget_periods: { some: {} } } }),
      this.prisma.user.count({ where: { transactions: { some: {} } } }),
      this.prisma.user.count({ where: { savings_goals: { some: {} } } }),
      this.prisma.user.count({ where: { recurring_transactions: { some: {} } } }),
      this.prisma.feedback.groupBy({ by: ['status', 'category'], _count: { _all: true } }),
      this.prisma.user.findMany({
        where: { created_at: { gte: fourteenDaysAgo } },
        select: { created_at: true },
      }),
      this.prisma.transaction.findMany({
        where: { created_at: { gte: fourteenDaysAgo } },
        select: { created_at: true, user_id: true },
      }),
      this.prisma.user.findMany({
        select: { ui_preferences: true },
      }),
    ]);

    const dbLatencyMs = Math.max(0, Date.now() - startedAt);

    const statusCounts: Record<'open' | 'triaged' | 'resolved' | 'dismissed', number> = {
      open: 0,
      triaged: 0,
      resolved: 0,
      dismissed: 0,
    };
    const categoryCounts: Record<'bug' | 'ux' | 'feature' | 'other', number> = {
      bug: 0,
      ux: 0,
      feature: 0,
      other: 0,
    };
    let feedbackTotal = 0;
    let openBugsCount = 0;
    for (const group of feedbackGroups) {
      const count = group._count._all;
      feedbackTotal += count;
      if (group.status in statusCounts) {
        statusCounts[group.status] += count;
      }
      if (group.category in categoryCounts) {
        categoryCounts[group.category] += count;
      }
      if (group.status === 'open' && group.category === 'bug') {
        openBugsCount += count;
      }
    }

    const themeMap = new Map<string, number>();
    const modeCounts = { light: 0, dark: 0, unset: 0 };
    for (const row of userPrefsList) {
      const prefs =
        row.ui_preferences && typeof row.ui_preferences === 'object' && !Array.isArray(row.ui_preferences)
          ? (row.ui_preferences as Record<string, unknown>)
          : null;
      const rawPack = typeof prefs?.packSelection === 'string' ? prefs.packSelection.trim() : '';
      const packKey = rawPack.length > 0 ? rawPack.slice(0, 48) : 'default';
      themeMap.set(packKey, (themeMap.get(packKey) ?? 0) + 1);

      if (prefs?.theme === 'dark') {
        modeCounts.dark += 1;
      } else if (prefs?.theme === 'light') {
        modeCounts.light += 1;
      } else {
        modeCounts.unset += 1;
      }
    }

    const themeDistribution = Array.from(themeMap.entries())
      .map(([pack_id, count]) => ({ pack_id, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 10);

    const days14: string[] = [];
    const signupsByDay = new Map<string, number>();
    const txByDay = new Map<string, number>();
    for (let i = 0; i < 14; i += 1) {
      const d = new Date(fourteenDaysAgo);
      d.setUTCDate(fourteenDaysAgo.getUTCDate() + i);
      const key = toDateKey(d);
      days14.push(key);
      signupsByDay.set(key, 0);
      txByDay.set(key, 0);
    }

    let newUsers7d = 0;
    const sevenDaysKey = toDateKey(sevenDaysAgo);
    for (const row of recentSignups) {
      const key = toDateKey(row.created_at);
      if (signupsByDay.has(key)) {
        signupsByDay.set(key, (signupsByDay.get(key) ?? 0) + 1);
      }
      if (key >= sevenDaysKey) {
        newUsers7d += 1;
      }
    }
    const activeUserIds7d = new Set<string>();
    const sevenDaysMs = sevenDaysAgo.getTime();
    for (const row of recentTxRows) {
      const key = toDateKey(row.created_at);
      if (txByDay.has(key)) {
        txByDay.set(key, (txByDay.get(key) ?? 0) + 1);
      }
      if (row.created_at.getTime() >= sevenDaysMs) {
        activeUserIds7d.add(row.user_id);
      }
    }

    const days7 = days14.slice(-7);
    const adminCount = parseAdminEmails(this.configService.get<string>('ADMIN_EMAILS')).size;

    return {
      totals: {
        users: usersCount,
        new_users_7d: newUsers7d,
        active_users_7d: activeUserIds7d.size,
        transactions: transactionsCount,
        budget_periods: budgetPeriodsCount,
        savings_goals: savingsGoalsCount,
        recurring_transactions: recurringCount,
        feedback_total: feedbackTotal,
        feedback_open: statusCounts.open,
        feedback_open_bugs: openBugsCount,
        feedback_triaged: statusCounts.triaged,
        feedback_resolved: statusCounts.resolved,
        feedback_dismissed: statusCounts.dismissed,
      },
      adoption: {
        users_with_period: usersWithPeriodCount,
        users_with_transaction: usersWithTxCount,
        users_with_goal: usersWithGoalCount,
        users_with_recurring: usersWithRecurringCount,
        users_with_notifications: notifOnCount,
      },
      feedback_by_category: categoryCounts,
      theme_distribution: themeDistribution,
      mode_distribution: modeCounts,
      runtime: {
        environment: String(this.configService.get<string>('NODE_ENV') || 'development'),
        db_latency_ms: dbLatencyMs,
        mail_configured: isConfigured(this.configService, 'RESEND_API_KEY'),
        feedback_notify_configured: isConfigured(this.configService, 'FEEDBACK_NOTIFY_EMAIL'),
        turnstile_configured: isConfigured(this.configService, 'TURNSTILE_SECRET_KEY'),
        admin_count: adminCount,
      },
      signups_last_7_days: days7.map((date) => ({
        date,
        count: signupsByDay.get(date) ?? 0,
      })),
      activity_last_14_days: days14.map((date) => ({
        date,
        signups: signupsByDay.get(date) ?? 0,
        transactions: txByDay.get(date) ?? 0,
      })),
    };
  }

  async listUsers(query: QueryAdminUsersDto) {
    const page = query.page || 1;
    const limit = Math.min(query.limit || 20, 50);
    const skip = (page - 1) * limit;
    const search = query.search?.trim();

    const sevenDaysAgo = new Date();
    sevenDaysAgo.setUTCHours(0, 0, 0, 0);
    sevenDaysAgo.setUTCDate(sevenDaysAgo.getUTCDate() - 6);

    const where: Record<string, unknown> = {};
    if (search) {
      where.display_name = { contains: search, mode: 'insensitive' as const };
    }
    if (query.activity === 'active_7d') {
      where.transactions = { some: { created_at: { gte: sevenDaysAgo } } };
    } else if (query.activity === 'inactive') {
      where.transactions = { none: { created_at: { gte: sevenDaysAgo } } };
    }

    const orderBy =
      query.sort === 'most_transactions'
        ? { transactions: { _count: 'desc' as const } }
        : { created_at: 'desc' as const };

    const [users, total] = await Promise.all([
      this.prisma.user.findMany({
        where,
        orderBy,
        skip,
        take: limit,
        select: {
          id: true,
          email: true,
          display_name: true,
          currency: true,
          notifications_enabled: true,
          created_at: true,
          _count: {
            select: {
              transactions: true,
              budget_periods: true,
              savings_goals: true,
              recurring_transactions: true,
              feedbacks: true,
            },
          },
          transactions: {
            orderBy: { created_at: 'desc' },
            take: 1,
            select: { created_at: true },
          },
        },
      }),
      this.prisma.user.count({ where }),
    ]);

    const latestActivityByUser = new Map<string, Date>();
    if (users.length > 0 && typeof (this.prisma as any).activityLog?.groupBy === 'function') {
      const grouped = await (this.prisma as any).activityLog.groupBy({
        by: ['user_id'],
        where: { user_id: { in: users.map((u) => u.id) } },
        _max: { created_at: true },
      });
      for (const row of grouped) {
        if (row.user_id && row._max?.created_at) {
          latestActivityByUser.set(row.user_id, new Date(row._max.created_at));
        }
      }
    }

    return {
      data: users.map((u) => {
        const latestTx = u.transactions[0]?.created_at ?? null;
        const latestEvent = latestActivityByUser.get(u.id) ?? null;
        const lastActive =
          latestTx && latestEvent
            ? latestTx.getTime() >= latestEvent.getTime()
              ? latestTx
              : latestEvent
            : (latestTx ?? latestEvent);

        return {
          id: u.id,
          display_name: u.display_name,
          masked_email: maskEmail(u.email),
          currency: u.currency,
          notifications_enabled: u.notifications_enabled,
          last_active_at: lastActive ? lastActive.toISOString() : null,
          created_at: u.created_at.toISOString(),
          counts: {
            transactions: u._count.transactions,
            budget_periods: u._count.budget_periods,
            savings_goals: u._count.savings_goals,
            recurring_transactions: u._count.recurring_transactions,
            feedbacks: u._count.feedbacks,
          },
        };
      }),
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }

  async listFeedback(query: QueryAdminFeedbackDto) {
    const page = query.page || 1;
    const limit = Math.min(query.limit || 20, 50);
    const skip = (page - 1) * limit;
    const search = query.search?.trim();

    const where = {
      ...(query.status ? { status: query.status } : {}),
      ...(query.category ? { category: query.category } : {}),
      ...(search
        ? {
            OR: [
              { message: { contains: search, mode: 'insensitive' as const } },
              { page_path: { contains: search, mode: 'insensitive' as const } },
            ],
          }
        : {}),
    };

    const [items, total] = await Promise.all([
      this.prisma.feedback.findMany({
        where,
        orderBy: { created_at: 'desc' },
        skip,
        take: limit,
        include: {
          user: {
            select: {
              display_name: true,
              email: true,
            },
          },
        },
      }),
      this.prisma.feedback.count({ where }),
    ]);

    return {
      data: items.map((item) => ({
        id: item.id,
        user_id: item.user_id,
        category: item.category,
        message: item.message,
        page_path: item.page_path,
        app_platform: item.app_platform,
        status: item.status,
        created_at: item.created_at.toISOString(),
        updated_at: item.updated_at.toISOString(),
        reporter: item.user
          ? {
              display_name: item.user.display_name,
              masked_email: maskEmail(item.user.email),
            }
          : null,
      })),
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }

  async updateFeedbackStatus(actorId: string, id: string, dto: UpdateFeedbackStatusDto) {
    const existing = await this.prisma.feedback.findUnique({
      where: { id },
      select: { id: true, status: true },
    });
    if (!existing) {
      throw new NotFoundException('Không tìm thấy góp ý');
    }

    const updated = await this.prisma.feedback.update({
      where: { id },
      data: { status: dto.status },
      include: {
        user: {
          select: {
            display_name: true,
            email: true,
          },
        },
      },
    });

    this.invalidateOverviewCache();
    this.logAudit('feedback.status_update', actorId, {
      target_id: id,
      from_status: existing.status,
      to_status: dto.status,
    });
    void this.activityLog?.record({
      userId: actorId,
      category: 'admin',
      action: 'admin.feedback_status_updated',
      metadata: {
        target_id: id,
        from_status: existing.status,
        to_status: dto.status,
      },
    });

    return {
      id: updated.id,
      user_id: updated.user_id,
      category: updated.category,
      message: updated.message,
      page_path: updated.page_path,
      app_platform: updated.app_platform,
      status: updated.status,
      created_at: updated.created_at.toISOString(),
      updated_at: updated.updated_at.toISOString(),
      reporter: updated.user
        ? {
            display_name: updated.user.display_name,
            masked_email: maskEmail(updated.user.email),
          }
        : null,
    };
  }

  async bulkUpdateFeedbackStatus(actorId: string, dto: BulkUpdateFeedbackStatusDto) {
    const uniqueIds = Array.from(new Set(dto.ids));
    const result = await this.prisma.feedback.updateMany({
      where: { id: { in: uniqueIds } },
      data: { status: dto.status },
    });

    this.invalidateOverviewCache();
    this.logAudit('feedback.bulk_status_update', actorId, {
      target_count: result.count,
      target_ids: uniqueIds,
      to_status: dto.status,
    });
    void this.activityLog?.record({
      userId: actorId,
      category: 'admin',
      action: 'admin.feedback_bulk_updated',
      metadata: {
        target_count: result.count,
        to_status: dto.status,
      },
    });

    return {
      updated_count: result.count,
      status: dto.status,
    };
  }

  async broadcastAnnouncement(actorId: string, dto: BroadcastAnnouncementDto) {
    const title = dto.title.trim();
    const message = dto.message.trim();

    const sevenDaysAgo = new Date();
    sevenDaysAgo.setUTCHours(0, 0, 0, 0);
    sevenDaysAgo.setUTCDate(sevenDaysAgo.getUTCDate() - 6);

    const where =
      dto.audience === 'active_7d'
        ? { transactions: { some: { created_at: { gte: sevenDaysAgo } } } }
        : dto.audience === 'notifications_on'
          ? { notifications_enabled: true }
          : {};

    const recipients = await this.prisma.user.findMany({
      where,
      select: { id: true },
    });

    if (recipients.length === 0) {
      return { sent_count: 0, audience: dto.audience };
    }

    const result = await this.prisma.notification.createMany({
      data: recipients.map((r) => ({
        user_id: r.id,
        type: 'period_reminder' as const,
        title,
        message,
        is_read: false,
        metadata: {
          source: 'admin_broadcast',
          audience: dto.audience,
        },
      })),
    });

    this.invalidateOverviewCache();
    this.logAudit('announcement.broadcast', actorId, {
      audience: dto.audience,
      sent_count: result.count,
      title,
    });
    void this.activityLog?.record({
      userId: actorId,
      category: 'admin',
      action: 'admin.broadcast_sent',
      metadata: {
        audience: dto.audience,
        sent_count: result.count,
      },
    });

    return {
      sent_count: result.count,
      audience: dto.audience,
    };
  }

  async listActivityLogs(query: QueryAdminActivityLogsDto) {
    const page = query.page || 1;
    const limit = Math.min(query.limit || 20, 50);
    const skip = (page - 1) * limit;
    const days = Math.min(90, Math.max(1, query.days || 30));
    const cutoff = new Date(Date.now() - days * 86_400_000);
    const search = query.search?.trim();
    const actionFilter = query.action?.trim();

    const where: Record<string, unknown> = {
      created_at: { gte: cutoff },
      ...(query.category ? { category: query.category } : {}),
      ...(actionFilter ? { action: { contains: actionFilter, mode: 'insensitive' as const } } : {}),
      ...(search
        ? {
            OR: [
              { action: { contains: search, mode: 'insensitive' as const } },
              { user: { display_name: { contains: search, mode: 'insensitive' as const } } },
            ],
          }
        : {}),
    };

    const [items, total] = await Promise.all([
      this.prisma.activityLog.findMany({
        where,
        orderBy: { created_at: 'desc' },
        skip,
        take: limit,
        include: {
          user: {
            select: {
              display_name: true,
              email: true,
            },
          },
        },
      }),
      this.prisma.activityLog.count({ where }),
    ]);

    return {
      data: items.map((item) => ({
        id: item.id,
        user_id: item.user_id,
        category: item.category,
        action: item.action,
        platform: item.platform,
        metadata:
          item.metadata && typeof item.metadata === 'object' && !Array.isArray(item.metadata)
            ? (item.metadata as Record<string, unknown>)
            : null,
        created_at: item.created_at.toISOString(),
        actor: item.user
          ? {
              display_name: item.user.display_name,
              masked_email: maskEmail(item.user.email),
            }
          : null,
      })),
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }

  async pruneActivityLogs(actorId: string, retentionDays: number = DEFAULT_ACTIVITY_RETENTION_DAYS) {
    const parsed = Number.isFinite(retentionDays) ? Math.floor(retentionDays) : DEFAULT_ACTIVITY_RETENTION_DAYS;
    const clamped = Math.min(365, Math.max(7, parsed));
    const cutoff = new Date(Date.now() - clamped * 86_400_000);

    const result = this.activityLog
      ? await this.activityLog.pruneOlderThan(clamped)
      : {
          deleted_count: (
            await this.prisma.activityLog.deleteMany({
              where: { created_at: { lt: cutoff } },
            })
          ).count,
          retention_days: clamped,
          cutoff_date: cutoff.toISOString(),
        };

    this.logAudit('activity.prune', actorId, {
      retention_days: result.retention_days,
      deleted_count: result.deleted_count,
    });
    void this.activityLog?.record({
      userId: actorId,
      category: 'admin',
      action: 'admin.activity_pruned',
      metadata: {
        retention_days: result.retention_days,
        deleted_count: result.deleted_count,
      },
    });

    return result;
  }
}
