import { PrismaClient } from '@prisma/client';
import * as bcrypt from 'bcrypt';
import * as crypto from 'crypto';
import { PRIVACY_POLICY_VERSION } from '../src/common/constants';

const prisma = new PrismaClient();

const DEMO_EMAIL = 'demo@deft.app';

const SEED_CATEGORIES = [
  { name: 'Ăn uống', icon: 'utensils', type: 'expense' as const },
  { name: 'Di chuyển', icon: 'car', type: 'expense' as const },
  { name: 'Mua sắm', icon: 'shopping-bag', type: 'expense' as const },
  { name: 'Giải trí', icon: 'gamepad-2', type: 'expense' as const },
  { name: 'Hóa đơn', icon: 'receipt', type: 'expense' as const },
  { name: 'Sức khỏe', icon: 'heart-pulse', type: 'expense' as const },
  { name: 'Lương', icon: 'wallet', type: 'income' as const },
  { name: 'Thu nhập khác', icon: 'trending-up', type: 'income' as const },
];

function utcMonthBounds(year: number, monthIndex: number) {
  const start = new Date(Date.UTC(year, monthIndex, 1));
  const end = new Date(Date.UTC(year, monthIndex + 1, 0));
  return { start, end };
}

function utcDay(year: number, monthIndex: number, day: number) {
  const lastDay = new Date(Date.UTC(year, monthIndex + 1, 0)).getUTCDate();
  const safeDay = Math.min(Math.max(1, day), lastDay);
  return new Date(Date.UTC(year, monthIndex, safeDay, 9, 0, 0));
}

async function seedDemoUser() {
  const existing = await prisma.user.findUnique({ where: { email: DEMO_EMAIL } });
  if (existing) {
    console.log(`[seed] Reusing existing demo user: ${DEMO_EMAIL}`);
    return existing;
  }

  const configuredPassword = process.env.DEMO_SEED_PASSWORD?.trim();
  const password = configuredPassword || `${crypto.randomBytes(12).toString('base64url')}A1!`;
  const password_hash = await bcrypt.hash(password, 10);

  const user = await prisma.user.create({
    data: {
      email: DEMO_EMAIL,
      password_hash,
      display_name: 'Minh Nguyễn (Demo)',
      currency: 'VND',
      notifications_enabled: true,
      consent_accepted_at: new Date(),
      privacy_policy_version: PRIVACY_POLICY_VERSION,
    },
  });

  if (!configuredPassword) {
    console.log(`[seed] Created ${DEMO_EMAIL} with generated dev password: ${password}`);
  } else {
    console.log(`[seed] Created ${DEMO_EMAIL} using DEMO_SEED_PASSWORD env var.`);
  }
  return user;
}

async function ensurePeriod(
  userId: string,
  startDate: Date,
  endDate: Date,
  status: 'open' | 'closed',
  totalLimit: number,
) {
  const found = await prisma.budgetPeriod.findFirst({
    where: { user_id: userId, start_date: startDate, end_date: endDate },
  });
  if (found) return found;

  return prisma.budgetPeriod.create({
    data: {
      user_id: userId,
      start_date: startDate,
      end_date: endDate,
      status,
      total_limit: totalLimit,
    },
  });
}

async function seedTransactionsForPeriod(params: {
  userId: string;
  periodId: string;
  catByName: Map<string, string>;
  year: number;
  monthIndex: number;
  rows: Array<{ category: string; type: 'expense' | 'income'; amount: number; day: number; note: string }>;
}) {
  const { userId, periodId, catByName, year, monthIndex, rows } = params;
  const existingCount = await prisma.transaction.count({
    where: { user_id: userId, budget_period_id: periodId },
  });
  if (existingCount > 0) {
    return;
  }

  await prisma.transaction.createMany({
    data: rows.map((row) => ({
      user_id: userId,
      category_id: catByName.get(row.category)!,
      budget_period_id: periodId,
      amount: row.amount,
      type: row.type,
      note: row.note,
      transaction_date: utcDay(year, monthIndex, row.day),
    })),
  });
}

async function syncBudgetAllocations(
  periodId: string,
  catByName: Map<string, string>,
  allocations: Array<{ category: string; limit: number }>,
) {
  for (const item of allocations) {
    const categoryId = catByName.get(item.category)!;
    const sum = await prisma.transaction.aggregate({
      where: { budget_period_id: periodId, category_id: categoryId, type: 'expense' },
      _sum: { amount: true },
    });
    const spent = Number(sum._sum.amount || 0);

    await prisma.budget.upsert({
      where: { budget_period_id_category_id: { budget_period_id: periodId, category_id: categoryId } },
      update: { limit_amount: item.limit, spent_amount: spent },
      create: {
        budget_period_id: periodId,
        category_id: categoryId,
        limit_amount: item.limit,
        spent_amount: spent,
      },
    });
  }
}

async function main() {
  const user = await seedDemoUser();

  const catByName = new Map<string, string>();
  for (const cat of SEED_CATEGORIES) {
    const saved = await prisma.category.upsert({
      where: { user_id_name_type: { user_id: user.id, name: cat.name, type: cat.type } },
      update: { icon: cat.icon },
      create: { user_id: user.id, name: cat.name, icon: cat.icon, type: cat.type },
    });
    catByName.set(cat.name, saved.id);
  }

  const now = new Date();
  const currYear = now.getUTCFullYear();
  const currMonth = now.getUTCMonth();
  const prevDate = new Date(Date.UTC(currYear, currMonth - 1, 1));
  const prevYear = prevDate.getUTCFullYear();
  const prevMonth = prevDate.getUTCMonth();

  const prevBounds = utcMonthBounds(prevYear, prevMonth);
  const currBounds = utcMonthBounds(currYear, currMonth);

  const prevPeriod = await ensurePeriod(user.id, prevBounds.start, prevBounds.end, 'closed', 14000000);
  const currPeriod = await ensurePeriod(user.id, currBounds.start, currBounds.end, 'open', 16000000);

  await seedTransactionsForPeriod({
    userId: user.id,
    periodId: prevPeriod.id,
    catByName,
    year: prevYear,
    monthIndex: prevMonth,
    rows: [
      { category: 'Lương', type: 'income', amount: 22000000, day: 2, note: 'Lương tháng trước' },
      { category: 'Ăn uống', type: 'expense', amount: 1200000, day: 4, note: 'Đi siêu thị đầu tháng' },
      { category: 'Hóa đơn', type: 'expense', amount: 1850000, day: 6, note: 'Tiền điện, nước, internet' },
      { category: 'Di chuyển', type: 'expense', amount: 650000, day: 10, note: 'Xăng xe và gửi xe' },
      { category: 'Ăn uống', type: 'expense', amount: 1450000, day: 14, note: 'Ăn trưa & cà phê tuần 2' },
      { category: 'Mua sắm', type: 'expense', amount: 2400000, day: 18, note: 'Quần áo công sở' },
      { category: 'Giải trí', type: 'expense', amount: 950000, day: 23, note: 'Xem phim & họp mặt bạn bè' },
      { category: 'Sức khỏe', type: 'expense', amount: 800000, day: 26, note: 'Khám sức khỏe định kỳ' },
    ],
  });

  await seedTransactionsForPeriod({
    userId: user.id,
    periodId: currPeriod.id,
    catByName,
    year: currYear,
    monthIndex: currMonth,
    rows: [
      { category: 'Lương', type: 'income', amount: 25000000, day: 1, note: 'Lương chính tháng này' },
      { category: 'Thu nhập khác', type: 'income', amount: 3200000, day: 11, note: 'Thù lao tư vấn dự án' },
      { category: 'Ăn uống', type: 'expense', amount: 620000, day: 2, note: 'Cơm trưa văn phòng & cà phê' },
      { category: 'Di chuyển', type: 'expense', amount: 420000, day: 3, note: 'Đổ xăng đầy bình' },
      { category: 'Hóa đơn', type: 'expense', amount: 1950000, day: 5, note: 'Tiền điện, nước và Wi-Fi' },
      { category: 'Mua sắm', type: 'expense', amount: 1350000, day: 6, note: 'Đồ gia dụng nhà bếp' },
      { category: 'Ăn uống', type: 'expense', amount: 980000, day: 8, note: 'Liên hoan nhóm cuối tuần' },
      { category: 'Giải trí', type: 'expense', amount: 540000, day: 10, note: 'Vé xem phim & gói nhạc' },
      { category: 'Di chuyển', type: 'expense', amount: 380000, day: 12, note: 'Đặt xe đi gặp khách hàng' },
      { category: 'Sức khỏe', type: 'expense', amount: 750000, day: 13, note: 'Thẻ tập gym tháng này' },
      { category: 'Ăn uống', type: 'expense', amount: 1120000, day: 15, note: 'Siêu thị thực phẩm tuần 3' },
      { category: 'Mua sắm', type: 'expense', amount: 1650000, day: 17, note: 'Giày chạy bộ mới' },
      { category: 'Giải trí', type: 'expense', amount: 890000, day: 19, note: 'Chuyến dã ngoại cuối tuần' },
      { category: 'Ăn uống', type: 'expense', amount: 780000, day: 22, note: 'Bữa tối gia đình' },
      { category: 'Hóa đơn', type: 'expense', amount: 450000, day: 24, note: 'Cước di động & lưu trữ cloud' },
      { category: 'Di chuyển', type: 'expense', amount: 520000, day: 25, note: 'Bảo dưỡng xe máy' },
      { category: 'Mua sắm', type: 'expense', amount: 1450000, day: 27, note: 'Phụ kiện làm việc tại nhà' },
    ],
  });

  await syncBudgetAllocations(prevPeriod.id, catByName, [
    { category: 'Ăn uống', limit: 3500000 },
    { category: 'Di chuyển', limit: 1200000 },
    { category: 'Mua sắm', limit: 3000000 },
    { category: 'Giải trí', limit: 1500000 },
    { category: 'Hóa đơn', limit: 2500000 },
    { category: 'Sức khỏe', limit: 1200000 },
  ]);

  await syncBudgetAllocations(currPeriod.id, catByName, [
    { category: 'Ăn uống', limit: 3500000 },     // 3.5M spent -> 100%
    { category: 'Di chuyển', limit: 1600000 },   // 1.32M spent -> 83%
    { category: 'Mua sắm', limit: 4200000 },     // 4.45M spent -> 106%
    { category: 'Giải trí', limit: 2000000 },    // 1.43M spent -> 72%
    { category: 'Hóa đơn', limit: 3000000 },     // 2.4M spent -> 80%
    { category: 'Sức khỏe', limit: 1500000 },    // 0.75M spent -> 50%
  ]);

  const goals = [
    {
      name: 'Quỹ dự phòng khẩn cấp',
      target_amount: 60000000,
      saved_amount: 24500000,
      deadline: new Date(Date.UTC(currYear + 1, 5, 30)),
    },
    {
      name: 'Du lịch hè cùng gia đình',
      target_amount: 18000000,
      saved_amount: 7200000,
      deadline: new Date(
        Date.UTC(currYear, 6, 15) > now.getTime()
          ? Date.UTC(currYear, 6, 15)
          : Date.UTC(currYear + 1, 6, 15),
      ),
    },
  ];

  for (const g of goals) {
    const existingGoal = await prisma.savingsGoal.findFirst({
      where: { user_id: user.id, name: g.name },
    });
    if (!existingGoal) {
      await prisma.savingsGoal.create({ data: { user_id: user.id, ...g } });
    }
  }

  const notifCount = await prisma.notification.count({ where: { user_id: user.id } });
  if (notifCount === 0) {
    const alerts = [
      {
        category: 'Sức khỏe',
        threshold: 50,
        title: 'Cảnh báo 50%: Sức khỏe',
        message: 'Danh mục Sức khỏe đã đạt 50% hạn mức (750.000 ₫ / 1.500.000 ₫).',
        is_read: true,
        spent: 750000,
        limit: 1500000,
        percent: 50,
      },
      {
        category: 'Giải trí',
        threshold: 70,
        title: 'Cảnh báo 70%: Giải trí đang chi tiêu nhanh',
        message: 'Danh mục Giải trí đã đạt 72% hạn mức (1.430.000 ₫ / 2.000.000 ₫). Dự báo sẽ cạn hạn mức sớm hơn dự kiến.',
        is_read: false,
        spent: 1430000,
        limit: 2000000,
        percent: 72,
      },
      {
        category: 'Di chuyển',
        threshold: 80,
        title: 'Cảnh báo nghiêm trọng 80%: Di chuyển',
        message: 'Danh mục Di chuyển đã đạt 83% hạn mức (1.320.000 ₫ / 1.600.000 ₫). Còn lại: 280.000 ₫.',
        is_read: false,
        spent: 1320000,
        limit: 1600000,
        percent: 83,
      },
      {
        category: 'Mua sắm',
        threshold: 100,
        title: 'Vượt ngân sách: Mua sắm',
        message: 'Danh mục Mua sắm đã vượt hạn mức (4.450.000 ₫ / 4.200.000 ₫)!',
        is_read: false,
        spent: 4450000,
        limit: 4200000,
        percent: 106,
      },
    ];

    for (const a of alerts) {
      const categoryId = catByName.get(a.category)!;
      await prisma.alertLog.createMany({
        data: [{ budget_period_id: currPeriod.id, category_id: categoryId, threshold: a.threshold }],
        skipDuplicates: true,
      });
      await prisma.notification.create({
        data: {
          user_id: user.id,
          type: 'threshold_alert',
          title: a.title,
          message: a.message,
          is_read: a.is_read,
          metadata: {
            category_id: categoryId,
            category_name: a.category,
            budget_period_id: currPeriod.id,
            threshold: a.threshold,
            percent: a.percent,
            total_spent: a.spent,
            total_limit: a.limit,
            remaining: Math.max(0, a.limit - a.spent),
          },
        },
      });
    }
  }

  console.log('[seed] Completed idempotent DEFT database seed.');
}

main()
  .catch((err) => {
    console.error('[seed] Failed:', err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
