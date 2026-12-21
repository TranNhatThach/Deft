import { Test, TestingModule } from '@nestjs/testing';
import { ConflictException, ForbiddenException, NotFoundException } from '@nestjs/common';
import { CategoriesService } from './categories.service';
import { PrismaService } from '../prisma/prisma.service';

describe('CategoriesService', () => {
  let service: CategoriesService;
  let prismaMock: any;

  const baseCat = {
    id: 'cat-1',
    user_id: 'user-1',
    name: 'Ăn uống',
    icon: 'utensils',
    type: 'expense' as const,
    created_at: new Date(),
    updated_at: new Date(),
  };

  beforeEach(async () => {
    prismaMock = {
      category: {
        findMany: jest.fn(),
        findUnique: jest.fn(),
        create: jest.fn(),
        update: jest.fn(),
        delete: jest.fn(),
      },
    };
    const module: TestingModule = await Test.createTestingModule({
      providers: [CategoriesService, { provide: PrismaService, useValue: prismaMock }],
    }).compile();
    service = module.get<CategoriesService>(CategoriesService);
  });

  it('creates and lists user categories scoped to user_id (happy path)', async () => {
    prismaMock.category.create.mockResolvedValue(baseCat);
    prismaMock.category.findMany.mockResolvedValue([baseCat]);
    const created = await service.create('user-1', { name: 'Ăn uống', type: 'expense', icon: 'utensils' });
    expect(created.name).toBe('Ăn uống');
    const list = await service.findAll('user-1');
    expect(list).toHaveLength(1);
    expect(prismaMock.category.findMany).toHaveBeenCalledWith({
      where: { user_id: 'user-1' },
      orderBy: { created_at: 'asc' },
    });
  });

  it('throws NotFoundException when updating or deleting missing category', async () => {
    prismaMock.category.findUnique.mockResolvedValue(null);
    await expect(service.update('user-1', 'missing', { name: 'X' })).rejects.toThrow(NotFoundException);
    await expect(service.remove('user-1', 'missing')).rejects.toThrow(NotFoundException);
  });

  it('throws ForbiddenException on cross-tenant IDOR update or delete', async () => {
    prismaMock.category.findUnique.mockResolvedValue({ ...baseCat, user_id: 'other-user', _count: { transactions: 0, budgets: 0 } });
    await expect(service.update('user-1', 'cat-1', { name: 'Hacked' })).rejects.toThrow(ForbiddenException);
    await expect(service.remove('user-1', 'cat-1')).rejects.toThrow(ForbiddenException);
  });

  it('throws ConflictException when deleting category with linked transactions or budgets', async () => {
    prismaMock.category.findUnique.mockResolvedValue({ ...baseCat, _count: { transactions: 2, budgets: 1 } });
    await expect(service.remove('user-1', 'cat-1')).rejects.toThrow(ConflictException);
    expect(prismaMock.category.delete).not.toHaveBeenCalled();
  });
});
