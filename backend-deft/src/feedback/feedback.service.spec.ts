import { Test, TestingModule } from '@nestjs/testing';
import { validate } from 'class-validator';
import { plainToInstance } from 'class-transformer';
import { FeedbackService, sanitizePagePath } from './feedback.service';
import { CreateFeedbackDto } from './dto/create-feedback.dto';
import { QueryFeedbackDto } from './dto/query-feedback.dto';
import { PrismaService } from '../prisma/prisma.service';
import { MailService } from '../auth/mail.service';

describe('FeedbackService', () => {
  let service: FeedbackService;
  let prismaMock: any;
  let mailMock: any;

  const baseFeedback = {
    id: 'fb-1',
    user_id: 'u-1',
    category: 'bug' as const,
    message: 'Nút lưu giao dịch bị chậm trên mạng yếu',
    page_path: '/transactions',
    app_platform: 'web',
    status: 'open' as const,
    created_at: new Date('2026-12-25T10:00:00.000Z'),
    updated_at: new Date('2026-12-25T10:00:00.000Z'),
  };

  beforeEach(async () => {
    prismaMock = {
      feedback: {
        create: jest.fn().mockResolvedValue(baseFeedback),
        findMany: jest.fn().mockResolvedValue([baseFeedback]),
        count: jest.fn().mockResolvedValue(1),
      },
      user: {
        findUnique: jest.fn().mockResolvedValue({ email: 'beta@deft.app', display_name: 'Beta User' }),
      },
    };
    mailMock = {
      sendFeedbackAlertEmail: jest.fn().mockResolvedValue(true),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        FeedbackService,
        { provide: PrismaService, useValue: prismaMock },
        { provide: MailService, useValue: mailMock },
      ],
    }).compile();

    service = module.get<FeedbackService>(FeedbackService);
  });

  it('persists feedback, strips query/hash from page_path, and notifies via MailService (happy path)', async () => {
    const res = await service.create('u-1', {
      category: 'bug',
      message: '  Nút lưu giao dịch bị chậm trên mạng yếu  ',
      page_path: '/transactions?reset_token=secret123#section',
      app_platform: 'web',
    });

    expect(prismaMock.feedback.create).toHaveBeenCalledWith({
      data: expect.objectContaining({
        user_id: 'u-1',
        category: 'bug',
        message: 'Nút lưu giao dịch bị chậm trên mạng yếu',
        page_path: '/transactions',
        app_platform: 'web',
        status: 'open',
      }),
    });
    expect(mailMock.sendFeedbackAlertEmail).toHaveBeenCalledWith(
      expect.objectContaining({
        feedbackId: 'fb-1',
        pagePath: '/transactions',
        userEmail: 'beta@deft.app',
      }),
    );
    expect(res.notified).toBe(true);
    expect(res.feedback.created_at).toBe('2026-12-25T10:00:00.000Z');
  });

  it('still returns saved feedback when email notification is disabled/fails (fault tolerance)', async () => {
    mailMock.sendFeedbackAlertEmail.mockResolvedValueOnce(false);
    const res = await service.create('u-1', {
      category: 'ux',
      message: 'Cần nút xuất nhanh CSV trong trang tổng quan',
    });
    expect(res.notified).toBe(false);
    expect(res.feedback.id).toBe('fb-1');
  });

  it('scopes findMine strictly to JWT user_id and caps limit <= 50 (multi-tenant isolation)', async () => {
    const res = await service.findMine('u-1', { page: 1, limit: 100 });
    expect(prismaMock.feedback.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { user_id: 'u-1' },
        take: 50,
        skip: 0,
      }),
    );
    expect(res.total).toBe(1);
    expect(res.data[0].id).toBe('fb-1');
  });

  it('sanitizes route paths and rejects invalid DTO payloads (boundary & negative)', async () => {
    expect(sanitizePagePath('/settings?foo=bar#baz')).toBe('/settings');
    expect(sanitizePagePath('budgets?token=abc')).toBe('/budgets');
    expect(sanitizePagePath('   ')).toBeNull();
    expect(sanitizePagePath('/a\u0000b')).toBe('/ab');

    const bad = plainToInstance(CreateFeedbackDto, {
      category: 'spam',
      message: 'hi',
      app_platform: 'toaster',
    });
    const errors = await validate(bad);
    expect(errors.map((e) => e.property)).toEqual(
      expect.arrayContaining(['category', 'message', 'app_platform']),
    );

    const badQuery = plainToInstance(QueryFeedbackDto, { page: 0, limit: 500 });
    expect((await validate(badQuery)).length).toBe(2);
  });
});
