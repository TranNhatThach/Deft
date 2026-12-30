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

  describe('listPublic caching', () => {
    const sampleRow = (id: string) => {
      const now = new Date('2026-12-25T12:00:00Z');
      return {
        id,
        name: `Theme ${id}`,
        status: 'published',
        manifest: { schemaVersion: 2 },
        published_at: now,
        created_at: now,
        updated_at: now,
      };
    };

    it('caches listPublic within 60s TTL and refetches after expiration', async () => {
      let fakeNow = 1_700_000_000_000;
      const nowSpy = jest.spyOn(Date, 'now').mockImplementation(() => fakeNow);
      prismaMock.publishedTheme.findMany.mockResolvedValue([sampleRow('t1')]);

      const first = await service.listPublic();
      fakeNow += 30_000;
      const second = await service.listPublic();
      expect(second).toBe(first);
      expect(prismaMock.publishedTheme.findMany).toHaveBeenCalledTimes(1);

      fakeNow += 35_000; // total 65s > 60s TTL
      prismaMock.publishedTheme.findMany.mockResolvedValue([sampleRow('t2')]);
      const third = await service.listPublic();
      expect(third.data[0].id).toBe('t2');
      expect(prismaMock.publishedTheme.findMany).toHaveBeenCalledTimes(2);
      nowSpy.mockRestore();
    });

    it('invalidates public cache after upsert, updateStatus, and remove', async () => {
      const spy = jest.spyOn(Logger.prototype, 'log').mockImplementation(() => undefined);
      prismaMock.publishedTheme.findMany.mockResolvedValue([sampleRow('t1')]);
      await service.listPublic();
      expect(prismaMock.publishedTheme.findMany).toHaveBeenCalledTimes(1);

      prismaMock.publishedTheme.upsert.mockResolvedValue(sampleRow('t1'));
      await service.upsert('u-admin', {
        id: 't1',
        name: 'Theme t1',
        status: 'published',
        manifest: { schemaVersion: 2 },
      });
      await service.listPublic();
      expect(prismaMock.publishedTheme.findMany).toHaveBeenCalledTimes(2);

      prismaMock.publishedTheme.findUnique.mockResolvedValue(sampleRow('t1'));
      prismaMock.publishedTheme.update.mockResolvedValue(sampleRow('t1'));
      await service.updateStatus('u-admin', 't1', { status: 'draft' });
      await service.listPublic();
      expect(prismaMock.publishedTheme.findMany).toHaveBeenCalledTimes(3);

      prismaMock.publishedTheme.delete.mockResolvedValue(sampleRow('t1'));
      await service.remove('u-admin', 't1');
      await service.listPublic();
      expect(prismaMock.publishedTheme.findMany).toHaveBeenCalledTimes(4);
      spy.mockRestore();
    });

    it('coalesces concurrent listPublic calls and does not cache DB errors', async () => {
      prismaMock.publishedTheme.findMany.mockResolvedValueOnce([sampleRow('t1')]);
      const [a, b] = await Promise.all([service.listPublic(), service.listPublic()]);
      expect(a).toEqual(b);
      expect(prismaMock.publishedTheme.findMany).toHaveBeenCalledTimes(1);

      service.invalidatePublicCache();
      prismaMock.publishedTheme.findMany.mockRejectedValueOnce(new Error('DB down'));
      await expect(service.listPublic()).rejects.toThrow('DB down');

      prismaMock.publishedTheme.findMany.mockResolvedValueOnce([sampleRow('recovered')]);
      const recovered = await service.listPublic();
      expect(recovered.data[0].id).toBe('recovered');
    });
  });
});
