import { BadRequestException, Injectable, Logger, NotFoundException, Optional } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import {
  SAFE_THEME_ID_RE,
  UpdatePublishedThemeStatusDto,
  UpsertPublishedThemeDto,
} from './dto/published-theme.dto';
import { TtlCache } from '../common/utils/ttl-cache';
import { logAuditEvent } from '../common/utils/audit-logger.util';
import { ActivityLogService } from '../activity/activity-log.service';

const MAX_MANIFEST_BYTES = 32 * 1024;
const PUBLIC_THEMES_CACHE_TTL_MS = 60_000;
const FORBIDDEN_KEYS = new Set(['__proto__', 'constructor', 'prototype']);
const UNSAFE_VALUE_RE = /(javascript:|data:text\/html|<script|on\w+\s*=)/i;

function assertSafeManifest(value: unknown, depth = 0): void {
  if (depth > 8) {
    throw new BadRequestException('Manifest theme lồng quá sâu');
  }
  if (typeof value === 'string') {
    if (UNSAFE_VALUE_RE.test(value)) {
      throw new BadRequestException('Manifest theme chứa nội dung không an toàn');
    }
    return;
  }
  if (Array.isArray(value)) {
    if (value.length > 64) {
      throw new BadRequestException('Manifest theme vượt quá giới hạn mảng cho phép');
    }
    for (const item of value) assertSafeManifest(item, depth + 1);
    return;
  }
  if (value && typeof value === 'object') {
    const entries = Object.entries(value as Record<string, unknown>);
    if (entries.length > 80) {
      throw new BadRequestException('Manifest theme vượt quá số lượng trường cho phép');
    }
    for (const [k, v] of entries) {
      if (FORBIDDEN_KEYS.has(k)) {
        throw new BadRequestException('Manifest theme chứa khóa không hợp lệ');
      }
      assertSafeManifest(v, depth + 1);
    }
  }
}

@Injectable()
export class ThemesService {
  private readonly logger = new Logger(ThemesService.name);
  private readonly publicCache = new TtlCache<
    string,
    { data: ReturnType<ThemesService['serialize']>[] }
  >({ ttlMs: PUBLIC_THEMES_CACHE_TTL_MS, maxEntries: 1 });

  constructor(
    private readonly prisma: PrismaService,
    @Optional() private readonly activityLog?: ActivityLogService,
  ) {}

  invalidatePublicCache(): void {
    this.publicCache.invalidate('public');
  }

  private serialize(row: {
    id: string;
    name: string;
    status: string;
    manifest: Prisma.JsonValue;
    published_at: Date | null;
    created_at: Date;
    updated_at: Date;
  }) {
    return {
      id: row.id,
      name: row.name,
      status: row.status === 'published' ? 'published' : 'draft',
      manifest:
        row.manifest && typeof row.manifest === 'object' && !Array.isArray(row.manifest)
          ? (row.manifest as Record<string, unknown>)
          : {},
      published_at: row.published_at ? row.published_at.toISOString() : null,
      created_at: row.created_at.toISOString(),
      updated_at: row.updated_at.toISOString(),
    };
  }

  private logAudit(action: string, actorId: string, details: Record<string, unknown>) {
    logAuditEvent(this.logger, action, actorId, details);
  }

  async listPublic() {
    return this.publicCache.getOrCompute('public', async () => {
      const rows = await this.prisma.publishedTheme.findMany({
        where: { status: 'published' },
        orderBy: { updated_at: 'desc' },
        take: 24,
      });
      return { data: rows.map((r) => this.serialize(r)) };
    });
  }

  async listAllAdmin() {
    const rows = await this.prisma.publishedTheme.findMany({
      orderBy: { updated_at: 'desc' },
      take: 50,
    });
    return { data: rows.map((r) => this.serialize(r)) };
  }

  async upsert(actorId: string, dto: UpsertPublishedThemeDto) {
    const serializedJson = JSON.stringify(dto.manifest);
    if (!serializedJson || serializedJson.length > MAX_MANIFEST_BYTES) {
      throw new BadRequestException('Manifest theme vượt quá giới hạn 32 KB');
    }
    assertSafeManifest(dto.manifest);

    const status = dto.status ?? 'draft';
    const safeManifest = {
      ...dto.manifest,
      id: dto.id,
      name: dto.name.trim(),
    } as Prisma.InputJsonValue;

    const now = new Date();
    const row = await this.prisma.publishedTheme.upsert({
      where: { id: dto.id },
      create: {
        id: dto.id,
        name: dto.name.trim(),
        status,
        manifest: safeManifest,
        published_at: status === 'published' ? now : null,
        created_by: actorId,
      },
      update: {
        name: dto.name.trim(),
        status,
        manifest: safeManifest,
        ...(status === 'published' ? { published_at: now } : {}),
      },
    });

    this.invalidatePublicCache();
    this.logAudit('theme.upsert', actorId, { target_id: dto.id, status });
    void this.activityLog?.record({
      userId: actorId,
      category: 'admin',
      action: 'admin.theme_upserted',
      metadata: { target_id: dto.id, status },
    });
    return this.serialize(row);
  }

  async updateStatus(actorId: string, id: string, dto: UpdatePublishedThemeStatusDto) {
    if (!SAFE_THEME_ID_RE.test(id)) {
      throw new BadRequestException('ID theme không hợp lệ');
    }
    const existing = await this.prisma.publishedTheme.findUnique({ where: { id } });
    if (!existing) {
      throw new NotFoundException('Không tìm thấy theme');
    }

    const updated = await this.prisma.publishedTheme.update({
      where: { id },
      data: {
        status: dto.status,
        published_at: dto.status === 'published' ? new Date() : existing.published_at,
      },
    });

    this.invalidatePublicCache();
    this.logAudit('theme.status_update', actorId, {
      target_id: id,
      from_status: existing.status,
      to_status: dto.status,
    });
    void this.activityLog?.record({
      userId: actorId,
      category: 'admin',
      action: 'admin.theme_status_updated',
      metadata: {
        target_id: id,
        from_status: existing.status,
        to_status: dto.status,
      },
    });
    return this.serialize(updated);
  }

  async remove(actorId: string, id: string) {
    if (!SAFE_THEME_ID_RE.test(id)) {
      throw new BadRequestException('ID theme không hợp lệ');
    }
    const existing = await this.prisma.publishedTheme.findUnique({ where: { id } });
    if (!existing) {
      throw new NotFoundException('Không tìm thấy theme');
    }

    await this.prisma.publishedTheme.delete({ where: { id } });
    this.invalidatePublicCache();
    this.logAudit('theme.delete', actorId, { target_id: id });
    void this.activityLog?.record({
      userId: actorId,
      category: 'admin',
      action: 'admin.theme_deleted',
      metadata: { target_id: id },
    });
    return { deleted: true, id };
  }
}
