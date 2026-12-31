import { ActivityLogService, sanitizeActivityMetadata } from './activity-log.service';

describe('ActivityLogService & sanitizeActivityMetadata', () => {
  const makePrisma = () => ({
    activityLog: {
      create: jest.fn().mockResolvedValue({ id: 'log-1' }),
      deleteMany: jest.fn().mockResolvedValue({ count: 4 }),
    },
  });

  it('strips sensitive financial and PII keys while retaining allowlisted safe metadata', () => {
    const clean = sanitizeActivityMetadata({
      type: 'expense',
      pack_id: '  winter-frost  ',
      has_deadline: true,
      sent_count: 12,
      amount: 500000,
      note: 'Trà sữa với bạn gái',
      receipt_image: 'data:image/png;base64,secret',
      email: 'user@deft.vn',
      password: 'SecretPassword123!',
      token: 'jwt-secret-token',
      message: 'Private content',
    });

    expect(clean).toEqual({
      type: 'expense',
      pack_id: 'winter-frost',
      has_deadline: true,
      sent_count: 12,
    });
    expect(sanitizeActivityMetadata({ amount: 100, note: 'hidden' })).toBeUndefined();
    expect(sanitizeActivityMetadata(null)).toBeUndefined();
  });

  it('records sanitized events safely and triggers opportunistic auto-prune', async () => {
    const prisma = makePrisma();
    const service = new ActivityLogService(prisma as any);

    await service.record({
      userId: 'u-1',
      category: 'feature',
      action: 'transaction.created',
      metadata: { type: 'expense', amount: 250000, note: 'secret note' },
    });

    expect(prisma.activityLog.create).toHaveBeenCalledWith({
      data: {
        user_id: 'u-1',
        category: 'feature',
        action: 'transaction.created',
        platform: null,
        metadata: { type: 'expense' },
      },
    });
    expect(prisma.activityLog.deleteMany).toHaveBeenCalledTimes(1);
  });

  it('swallows DB write errors so user flows are never disrupted', async () => {
    const prisma = makePrisma();
    prisma.activityLog.create.mockRejectedValueOnce(new Error('DB temporarily down'));
    const service = new ActivityLogService(prisma as any);

    await expect(
      service.record({ userId: 'u-1', category: 'auth', action: 'auth.login' }),
    ).resolves.toBeUndefined();
    expect(prisma.activityLog.deleteMany).not.toHaveBeenCalled();
  });

  it('clamps retention_days between 7 and 365 during pruneOlderThan', async () => {
    const prisma = makePrisma();
    const service = new ActivityLogService(prisma as any);

    const tooLow = await service.pruneOlderThan(1);
    expect(tooLow.retention_days).toBe(7);
    expect(tooLow.deleted_count).toBe(4);

    const tooHigh = await service.pruneOlderThan(999);
    expect(tooHigh.retention_days).toBe(365);

    const valid = await service.pruneOlderThan(90);
    expect(valid.retention_days).toBe(90);
  });
});
