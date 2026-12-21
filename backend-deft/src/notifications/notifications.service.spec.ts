import { Test, TestingModule } from '@nestjs/testing';
import { ForbiddenException, NotFoundException } from '@nestjs/common';
import { validate } from 'class-validator';
import { plainToInstance } from 'class-transformer';
import { NotificationsService } from './notifications.service';
import { PrismaService } from '../prisma/prisma.service';
import { QueryNotificationsDto } from './dto/query-notifications.dto';

describe('NotificationsService', () => {
  let service: NotificationsService;
  let prismaMock: any;

  beforeEach(async () => {
    prismaMock = {
      notification: {
        findMany: jest.fn(),
        findUnique: jest.fn(),
        count: jest.fn(),
        update: jest.fn(),
        updateMany: jest.fn(),
      },
    };
    const module: TestingModule = await Test.createTestingModule({
      providers: [NotificationsService, { provide: PrismaService, useValue: prismaMock }],
    }).compile();
    service = module.get<NotificationsService>(NotificationsService);
  });

  it('returns paginated notifications with unreadCount (happy path)', async () => {
    prismaMock.notification.findMany.mockResolvedValue([
      { id: 'n-1', user_id: 'u-1', title: 'Alert', message: 'Msg', is_read: false, created_at: new Date() },
    ]);
    prismaMock.notification.count.mockResolvedValueOnce(1).mockResolvedValueOnce(3);

    const res = await service.findAll('u-1', { page: 1, limit: 20, is_read: false });
    expect(res.total).toBe(1);
    expect(res.unreadCount).toBe(3);
    expect(res.data[0].id).toBe('n-1');
  });

  it('validates is_read strictly and caps limit at 100', async () => {
    const validTrue = plainToInstance(QueryNotificationsDto, { is_read: 'true', limit: '50' });
    expect((await validate(validTrue)).length).toBe(0);
    expect(validTrue.is_read).toBe(true);

    const validFalse = plainToInstance(QueryNotificationsDto, { is_read: 'false' });
    expect((await validate(validFalse)).length).toBe(0);
    expect(validFalse.is_read).toBe(false);

    const invalidBool = plainToInstance(QueryNotificationsDto, { is_read: 'maybe' });
    expect((await validate(invalidBool)).length).toBeGreaterThan(0);

    const overLimit = plainToInstance(QueryNotificationsDto, { limit: 500 });
    expect((await validate(overLimit)).length).toBeGreaterThan(0);
  });

  it('throws 404/403 when marking missing or other user notification as read', async () => {
    prismaMock.notification.findUnique.mockResolvedValue(null);
    await expect(service.markAsRead('u-1', 'missing')).rejects.toThrow(NotFoundException);

    prismaMock.notification.findUnique.mockResolvedValue({ id: 'n-1', user_id: 'other-user' });
    await expect(service.markAsRead('u-1', 'n-1')).rejects.toThrow(ForbiddenException);
  });

  it('marks all unread notifications as read scoped to user_id', async () => {
    prismaMock.notification.updateMany.mockResolvedValue({ count: 2 });
    const res = await service.markAllAsRead('u-1');
    expect(res).toEqual({ success: true });
    expect(prismaMock.notification.updateMany).toHaveBeenCalledWith({
      where: { user_id: 'u-1', is_read: false },
      data: { is_read: true },
    });
  });
});
