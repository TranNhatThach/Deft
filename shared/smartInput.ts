/**
 * DEFT Shared Natural-Language Transaction Quick-Add Parser
 * Pure, deterministic, offline (zero API call, zero data leakage).
 * Shared between web-deft and mobile-deft.
 *
 * Examples:
 * - "cf 25k" -> expense 25000, note "cf"
 * - "ăn trưa 45k hôm qua" -> expense 45000, date yesterday, category matching "Ăn uống"
 * - "+2tr học bổng" -> income 2000000, note "học bổng"
 * - "lương tháng 12 8.5tr" -> income 8500000
 * - "xăng 100k 15/12" -> expense 100000, date 2026-12-15
 */

export interface SmartCategoryRef {
  id: string;
  name: string;
  type: 'expense' | 'income';
}

export interface ParsedQuickTransaction {
  type: 'expense' | 'income';
  amount: number | null;
  categoryId: string | null;
  categoryName: string | null;
  transactionDate: string; // YYYY-MM-DD
  note: string;
}

const INCOME_KEYWORDS = [
  'lương', 'luong', 'thưởng', 'thuong', 'học bổng', 'hoc bong',
  'trợ cấp', 'tro cap', 'làm thêm', 'lam them', 'thu nhập', 'thu nhap',
  'nhận tiền', 'nhan tien', 'hoàn tiền', 'hoan tien', 'bán hàng', 'ban hang',
  'salary', 'bonus', 'freelance', 'stipend', 'income', 'refund',
];

const CATEGORY_KEYWORDS: ReadonlyArray<{ keywords: string[]; matchNames: string[] }> = [
  { keywords: ['cf', 'cafe', 'coffee', 'cà phê', 'trà sữa', 'tra sua', 'ăn', 'an', 'cơm', 'com', 'phở', 'pho', 'bún', 'bun', 'bánh', 'banh', 'lunch', 'dinner', 'food', 'nước', 'nuoc'], matchNames: ['ăn uống', 'cà phê', 'food'] },
  { keywords: ['xăng', 'xang', 'grab', 'be', 'taxi', 'bus', 'xe', 'gửi xe', 'gui xe', 'di chuyển', 'di chuyen', 'vé xe', 've xe'], matchNames: ['di chuyển', 'giao thông', 'transport'] },
  { keywords: ['mua', 'shopee', 'lazada', 'tiki', 'áo', 'ao', 'quần', 'quan', 'giày', 'giay', 'siêu thị', 'sieu thi', 'sách', 'sach', 'shopping'], matchNames: ['mua sắm', 'học tập', 'shopping'] },
  { keywords: ['phim', 'game', 'netflix', 'spotify', 'karaoke', 'chơi', 'choi', 'giải trí', 'giai tri', 'du lịch', 'du lich'], matchNames: ['giải trí', 'entertainment'] },
  { keywords: ['điện', 'dien', 'nước', 'trọ', 'tro', 'nhà', 'nha', 'mạng', 'mang', 'wifi', '4g', 'hóa đơn', 'hoa don', 'bill'], matchNames: ['hóa đơn', 'nhà ở', 'tiện ích', 'bills'] },
  { keywords: ['lương', 'luong', 'làm thêm', 'lam them', 'trợ cấp', 'tro cap', 'học bổng', 'hoc bong', 'salary'], matchNames: ['lương', 'trợ cấp', 'làm thêm', 'thu nhập'] },
  { keywords: ['thưởng', 'thuong', 'hoàn', 'hoan', 'khác', 'khac'], matchNames: ['thu nhập khác', 'khác'] },
];

function formatYmd(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function normalizeVietnamese(text: string): string {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .trim();
}

export function parseSmartTransactionInput(
  rawInput: string,
  categories: readonly SmartCategoryRef[],
  now: Date = new Date(),
): ParsedQuickTransaction {
  let working = rawInput.trim();
  const todayStr = formatYmd(now);
  let transactionDate = todayStr;
  let explicitIncome = false;
  let explicitExpense = false;
  let amount: number | null = null;

  // 1. Leading sign (+/-)
  if (working.startsWith('+')) {
    explicitIncome = true;
    working = working.slice(1).trim();
  } else if (working.startsWith('-')) {
    explicitExpense = true;
    working = working.slice(1).trim();
  }

  // 2. Date extraction ("hôm qua", "hôm nay", "DD/MM", "DD/MM/YYYY")
  const yesterdayRe = /\b(hôm qua|hom qua|yesterday)\b/i;
  const todayRe = /\b(hôm nay|hom nay|today)\b/i;
  const dmyRe = /\b(\d{1,2})\/(\d{1,2})(?:\/(\d{4}))?\b/;

  if (yesterdayRe.test(working)) {
    const y = new Date(now);
    y.setDate(y.getDate() - 1);
    transactionDate = formatYmd(y);
    working = working.replace(yesterdayRe, ' ');
  } else if (todayRe.test(working)) {
    transactionDate = todayStr;
    working = working.replace(todayRe, ' ');
  } else {
    const dmMatch = dmyRe.exec(working);
    if (dmMatch) {
      const day = Number(dmMatch[1]);
      const month = Number(dmMatch[2]);
      const year = dmMatch[3] ? Number(dmMatch[3]) : now.getFullYear();
      const candidate = new Date(year, month - 1, day);
      if (
        !Number.isNaN(candidate.getTime()) &&
        candidate.getMonth() === month - 1 &&
        candidate.getDate() === day
      ) {
        transactionDate = formatYmd(candidate);
        working = working.replace(dmMatch[0], ' ');
      }
    }
  }

  // 3. Amount extraction (supports 25k, 1.5tr, 2tr5, 2m, 50000, 50.000, 50,000)
  const trSplitRe = /(?:^|\s)(\d+)\s*(?:tr|triệu|trieu)\s*(\d{1,2})(?=\s|$)/i;
  const amountRe = /(?:^|\s)(\d+(?:[.,]\d+)?)\s*(k|nghìn|nghin|tr|triệu|trieu|m|đ|d|vnd)?(?=\s|$)/gi;

  const trSplitMatch = trSplitRe.exec(working);
  if (trSplitMatch) {
    const major = Number(trSplitMatch[1]);
    const minorRaw = trSplitMatch[2];
    const minorScale = minorRaw.length === 1 ? 100_000 : 10_000;
    amount = major * 1_000_000 + Number(minorRaw) * minorScale;
    working = working.replace(trSplitMatch[0], ' ');
  } else {
    const matches = Array.from(working.matchAll(amountRe));
    // Prefer match with explicit unit; otherwise pick the largest standalone number (to avoid "tháng 12"!)
    let best: RegExpMatchArray | null = null;
    for (const m of matches) {
      const hasUnit = Boolean(m[2]);
      const prevHasUnit = Boolean(best?.[2]);
      if (!best) {
        best = m;
      } else if (hasUnit && !prevHasUnit) {
        best = m;
      } else if (hasUnit === prevHasUnit) {
        const val = Number(m[1].replace(/[.,]/g, ''));
        const bestVal = Number(best[1].replace(/[.,]/g, ''));
        if (val > bestVal) best = m;
      }
    }

    if (best) {
      const rawNum = best[1];
      const unit = (best[2] || '').toLowerCase();
      let multiplier = 1;
      if (unit === 'k' || unit === 'nghìn' || unit === 'nghin') {
        multiplier = 1_000;
      } else if (unit === 'tr' || unit === 'triệu' || unit === 'trieu' || unit === 'm') {
        multiplier = 1_000_000;
      }

      const normalizedNum =
        multiplier > 1
          ? Number(rawNum.replace(',', '.'))
          : Number(rawNum.replace(/\./g, '').replace(/,/g, ''));

      if (Number.isFinite(normalizedNum) && normalizedNum > 0) {
        amount = Math.round(normalizedNum * multiplier * 100) / 100;
        working = working.replace(best[0], ' ');
      }
    }
  }

  // 4. Clean note
  const note = working.replace(/\s+/g, ' ').trim();
  const normalizedNote = normalizeVietnamese(note);

  // 5. Type detection
  const hasIncomeKeyword = INCOME_KEYWORDS.some((kw) =>
    normalizedNote.includes(normalizeVietnamese(kw)),
  );
  const type: 'expense' | 'income' = explicitIncome
    ? 'income'
    : explicitExpense
      ? 'expense'
      : hasIncomeKeyword
        ? 'income'
        : 'expense';

  // 6. Category matching (same type first)
  const pool = categories.filter((c) => c.type === type);
  let matchedCat: SmartCategoryRef | null = null;

  // Direct name substring match
  if (normalizedNote) {
    matchedCat =
      pool.find((c) => normalizedNote.includes(normalizeVietnamese(c.name))) ?? null;
  }

  // Keyword dictionary fallback
  if (!matchedCat && normalizedNote) {
    for (const rule of CATEGORY_KEYWORDS) {
      const hitKw = rule.keywords.some((kw) => {
        const nkw = normalizeVietnamese(kw);
        const re = new RegExp(`(?:^|\\s)${nkw.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?:\\s|$)`);
        return re.test(normalizedNote) || (nkw.length >= 4 && normalizedNote.includes(nkw));
      });
      if (hitKw) {
        const candidate = pool.find((c) => {
          const nc = normalizeVietnamese(c.name);
          return rule.matchNames.some((mn) => nc.includes(normalizeVietnamese(mn)));
        });
        if (candidate) {
          matchedCat = candidate;
          break;
        }
      }
    }
  }

  if (!matchedCat && pool.length > 0) {
    matchedCat = pool[0];
  }

  return {
    type,
    amount,
    categoryId: matchedCat?.id ?? null,
    categoryName: matchedCat?.name ?? null,
    transactionDate,
    note,
  };
}
