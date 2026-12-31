import { Injectable, Optional } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { MailService } from '../auth/mail.service';
import { CreateFeedbackDto } from './dto/create-feedback.dto';
import { QueryFeedbackDto } from './dto/query-feedback.dto';
import { ActivityLogService } from '../activity/activity-log.service';

/**
 * Strips query strings, fragments, and control characters from client route paths
 * so tokens or PII never leak into feedback logs or alert emails.
 */
export function sanitizePagePath(raw?: string | null): string | null {
  if (!raw || typeof raw !== 'string') return null;
  const cleaned = raw
    .trim()
    .split(/[?#]/)[0]
    .replace(/[\u0000-\u001F\u007F]/g, '')
    .slice(0, 200);
  if (!cleaned) return null;
  return cleaned.startsWith('/') ? cleaned : `/${cleaned}`;
}

@Injectable()
export class FeedbackService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly mailService: MailService,
    @Optional() private readonly activityLog?: ActivityLogService,
  ) {}

  private serialize(item: {
    id: string;
    user_id: string;
    category: 'bug' | 'ux' | 'feature' | 'other';
    message: string;
    page_path: string | null;
    app_platform: string;
    status: 'open' | 'triaged' | 'resolved' | 'dismissed';
    created_at: Date;
    updated_at: Date;
  }) {
    return {
      ...item,
      created_at: item.created_at.toISOString(),
      updated_at: item.updated_at.toISOString(),
    };
  }

  async create(userId: string, dto: CreateFeedbackDto) {
    const pagePath = sanitizePagePath(dto.page_path);
    const platform = dto.app_platform ?? 'web';
    const message = dto.message.trim();

    const [created, user] = await Promise.all([
      this.prisma.feedback.create({
        data: {
          user_id: userId,
          category: dto.category,
          message,
          page_path: pagePath,
          app_platform: platform,
          status: 'open',
        },
      }),
      this.prisma.user.findUnique({
        where: { id: userId },
        select: { email: true, display_name: true },
      }),
    ]);

    const notified = await this.mailService.sendFeedbackAlertEmail({
      feedbackId: created.id,
      category: created.category,
      message: created.message,
      pagePath: created.page_path,
      platform: created.app_platform,
      userEmail: user?.email ?? null,
      userName: user?.display_name ?? null,
    });

    void this.activityLog?.record({
      userId,
      category: 'feature',
      action: 'feedback.submitted',
      platform,
      metadata: { category: dto.category, platform },
    });

    return {
      feedback: this.serialize(created),
      notified,
    };
  }

  async findMine(userId: string, query: QueryFeedbackDto) {
    const page = query.page || 1;
    const limit = Math.min(query.limit || 10, 50);
    const skip = (page - 1) * limit;

    const [items, total] = await Promise.all([
      this.prisma.feedback.findMany({
        where: { user_id: userId },
        orderBy: { created_at: 'desc' },
        skip,
        take: limit,
      }),
      this.prisma.feedback.count({ where: { user_id: userId } }),
    ]);

    return {
      data: items.map((item) => this.serialize(item)),
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }
}
