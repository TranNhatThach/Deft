import { BadRequestException, Logger, NotFoundException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { PrismaService } from '../prisma/prisma.service';
import { UpsertPublishedThemeDto } from './dto/published-theme.dto';
import { ThemesService } from './themes.service';

describe('ThemesService (Global Theme Publishing & Security)', () => {
  let service: ThemesService;
  let prismaMock: any;

  beforeEach(async () => {
    prismaMock = {
      publishedTheme: {
        findMany: jest.fn(),
        findUnique: jest.fn(),
        upsert: jest.fn(),
        update: jest.fn(),
        delete: jest.fn(),
      },
    };
    const module: TestingModule = await Test.createTestingModule({
      providers: [ThemesService, { provide: PrismaService, useValue: prismaMock }],
    }).compile();
    service = module.get<ThemesService>(ThemesService);
  });

  it('publishes valid theme manifest and emits audit log (happy path)', async () => {
    const spy = jest.spyOn(Logger.prototype, 'log').mockImplementation(() => undefined);
    const now = new Date('2026-12-25T12:00:00Z');
    prismaMock.publishedTheme.upsert.mockResolvedValue({
      id: 'spring-mint',
      name: 'Spring Mint',
      status: 'published',
      manifest: { schemaVersion: 2, primaryHex: '#0e7468' },
      published_at: now,
      created_at: now,
      updated_at: now,
    });

    const res = await service.upsert('u-admin', {
      id: 'spring-mint',
      name: 'Spring Mint',
      status: 'published',
      manifest: { schemaVersion: 2, primaryHex: '#0e7468' },
    });

    expect(res.status).toBe('published');
    expect(spy).toHaveBeenCalledWith(expect.stringContaining('"action":"theme.upsert"'));
    spy.mockRestore();
  });

  it('rejects XSS/script payloads and prototype pollution keys in manifests', async () => {
    await expect(
      service.upsert('u-admin', {
        id: 'evil-theme',
        name: 'Evil',
        manifest: { description: 'javascript:alert(1)' },
      }),
    ).rejects.toThrow(BadRequestException);

    const polluted = JSON.parse('{"__proto__":{"polluted":true}}');
    await expect(
      service.upsert('u-admin', {
        id: 'evil-proto',
        name: 'Evil Proto',
        manifest: polluted,
      }),
    ).rejects.toThrow(BadRequestException);
  });

  it('rejects oversize manifests > 32 KB and invalid theme IDs in DTO', async () => {
    await expect(
      service.upsert('u-admin', {
        id: 'huge-theme',
        name: 'Huge',
        manifest: { blob: 'x'.repeat(33 * 1024) },
      }),
    ).rejects.toThrow(BadRequestException);

    const badDto = plainToInstance(UpsertPublishedThemeDto, {
      id: '../etc/passwd',
      name: 'A',
      status: 'hacked',
      manifest: {},
    });
    expect((await validate(badDto)).map((e) => e.property)).toEqual(
      expect.arrayContaining(['id', 'name', 'status']),
    );
  });

  it('throws NotFoundException when toggling status or deleting missing theme', async () => {
    prismaMock.publishedTheme.findUnique.mockResolvedValue(null);
    await expect(service.updateStatus('u-admin', 'missing-theme', { status: 'published' })).rejects.toThrow(
      NotFoundException,
    );
    await expect(service.remove('u-admin', 'missing-theme')).rejects.toThrow(NotFoundException);
  });
});
