import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import type { SavingsGoal, Transaction } from '@shared/types';
import { savingsGoalsApi, transactionsApi } from '@/api/services';
import { useAuth } from '@/contexts/AuthContext';
import { useTheme } from '@/contexts/ThemeContext';
import { useWorkspace } from '@/contexts/WorkspaceContext';
import { formatCurrency, formatDate } from '@/utils/format';
import { Icon } from './Icon';

interface PaletteItem {
  id: string;
  group: string;
  label: string;
  meta?: string;
  icon: string;
  onSelect: () => void;
}

export const CommandPalette: React.FC = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { theme, toggleTheme, allPacks, setPackSelection } = useTheme();
  const { categories, paletteOpen, setPaletteOpen, openDrawer } = useWorkspace();
  const currency = user?.currency ?? 'VND';

  const [query, setQuery] = useState<string>('');
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [goals, setGoals] = useState<SavingsGoal[]>([]);
  const [searching, setSearching] = useState<boolean>(false);
  const [activeIndex, setActiveIndex] = useState<number>(0);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    setActiveIndex(0);
  }, [query, paletteOpen]);

  useEffect(() => {
    if (!paletteOpen) {
      setQuery('');
      return;
    }
    const focusTimer = window.setTimeout(() => inputRef.current?.focus(), 20);
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setPaletteOpen(false);
    };
    window.addEventListener('keydown', handleKey);
    return () => {
      window.clearTimeout(focusTimer);
      window.removeEventListener('keydown', handleKey);
    };
  }, [paletteOpen, setPaletteOpen]);

  useEffect(() => {
    if (!paletteOpen) return;
    let active = true;
    const timer = window.setTimeout(async () => {
      setSearching(true);
      try {
        const [txnRes, goalRes] = await Promise.all([
          transactionsApi.list({ search: query.trim() || undefined, page: 1, limit: 5 }).catch(() => null),
          savingsGoalsApi.list().catch(() => [] as SavingsGoal[]),
        ]);
        if (!active) return;
        setTransactions(txnRes?.data ?? []);
        setGoals(goalRes);
      } finally {
        if (active) setSearching(false);
      }
    }, 180);

    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [paletteOpen, query]);

  const items = useMemo<PaletteItem[]>(() => {
    const q = query.trim().toLowerCase();
    const match = (text: string) => !q || text.toLowerCase().includes(q);
    const close = () => setPaletteOpen(false);

    const actions: PaletteItem[] = [
      {
        id: 'act-new-expense',
        group: 'Thao tác nhanh',
        label: 'Ghi chi tiêu mới',
        icon: 'plus',
        onSelect: () => {
          close();
          openDrawer({ type: 'transaction', defaultType: 'expense' });
        },
      },
      {
        id: 'act-new-income',
        group: 'Thao tác nhanh',
        label: 'Ghi thu nhập mới',
        icon: 'arrow-down-left',
        onSelect: () => {
          close();
          openDrawer({ type: 'transaction', defaultType: 'income' });
        },
      },
      {
        id: 'act-new-goal',
        group: 'Thao tác nhanh',
        label: 'Tạo mục tiêu tiết kiệm',
        icon: 'target',
        onSelect: () => {
          close();
          openDrawer({ type: 'goal' });
        },
      },
      {
        id: 'act-toggle-theme',
        group: 'Thao tác nhanh',
        label: theme === 'dark' ? 'Chuyển sang giao diện Sáng' : 'Chuyển sang giao diện Tối',
        icon: theme === 'dark' ? 'sun' : 'moon',
        onSelect: () => {
          toggleTheme();
          close();
        },
      },
      ...allPacks.map((pack) => ({
        id: `theme-pack-${pack.id}`,
        group: 'Gói giao diện',
        label: `Giao diện: ${pack.name}`,
        meta: pack.eventWindow?.badgeLabel ?? undefined,
        icon: pack.icon,
        onSelect: () => {
          setPackSelection(pack.id);
          close();
        },
      })),
    ].filter((item) => match(item.label));

    const nav: PaletteItem[] = [
      { id: 'nav-overview', group: 'Điều hướng', label: 'Tổng quan', icon: 'layout-dashboard', onSelect: () => { navigate('/'); close(); } },
      { id: 'nav-txns', group: 'Điều hướng', label: 'Giao dịch', icon: 'arrow-right-left', onSelect: () => { navigate('/transactions'); close(); } },
      { id: 'nav-budgets', group: 'Điều hướng', label: 'Ngân sách & Danh mục', icon: 'pie-chart', onSelect: () => { navigate('/budgets'); close(); } },
      { id: 'nav-analytics', group: 'Điều hướng', label: 'Phân tích chi tiêu', icon: 'bar-chart-3', onSelect: () => { navigate('/analytics'); close(); } },
      { id: 'nav-goals', group: 'Điều hướng', label: 'Mục tiêu tiết kiệm', icon: 'target', onSelect: () => { navigate('/goals'); close(); } },
      { id: 'nav-notifs', group: 'Điều hướng', label: 'Hộp thư cảnh báo', icon: 'inbox', onSelect: () => { navigate('/notifications'); close(); } },
      { id: 'nav-themes', group: 'Điều hướng', label: 'Cửa hàng Giao diện', icon: 'palette', onSelect: () => { navigate('/themes'); close(); } },
      { id: 'nav-settings', group: 'Điều hướng', label: 'Hồ sơ & Cài đặt', icon: 'settings', onSelect: () => { navigate('/settings'); close(); } },
    ].filter((item) => match(item.label));

    const catItems: PaletteItem[] = categories
      .filter((c) => match(c.name))
      .slice(0, 5)
      .map((c) => ({
        id: `cat-${c.id}`,
        group: 'Danh mục',
        label: c.name,
        meta: c.type === 'income' ? 'Thu nhập' : 'Chi tiêu',
        icon: c.icon ?? 'tag',
        onSelect: () => {
          navigate(`/transactions?category_id=${encodeURIComponent(c.id)}`);
          close();
        },
      }));

    const txnItems: PaletteItem[] = transactions.map((t) => ({
      id: `txn-${t.id}`,
      group: 'Giao dịch',
      label: t.note?.trim() || t.category?.name || 'Giao dịch',
      meta: `${formatDate(t.transaction_date)} · ${t.type === 'expense' ? '-' : '+'}${formatCurrency(t.amount, currency)}`,
      icon: t.category?.icon ?? 'receipt',
      onSelect: () => {
        close();
        openDrawer({ type: 'transaction', transaction: t });
      },
    }));

    const goalItems: PaletteItem[] = goals
      .filter((g) => match(g.name))
      .slice(0, 4)
      .map((g) => ({
        id: `goal-${g.id}`,
        group: 'Mục tiêu',
        label: g.name,
        meta: `${formatCurrency(g.saved_amount, currency)} / ${formatCurrency(g.target_amount, currency)}`,
        icon: 'target',
        onSelect: () => {
          navigate('/goals');
          close();
        },
      }));

    return [...actions, ...nav, ...catItems, ...txnItems, ...goalItems];
  }, [allPacks, categories, currency, goals, navigate, openDrawer, query, setPackSelection, setPaletteOpen, theme, toggleTheme, transactions]);

  if (!paletteOpen) return null;

  const grouped = items.reduce<Record<string, PaletteItem[]>>((acc, item) => {
    if (!acc[item.group]) acc[item.group] = [];
    acc[item.group].push(item);
    return acc;
  }, {});

  const safeActiveIndex = items.length > 0 ? activeIndex % items.length : 0;

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (items.length === 0) return;
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIndex((prev) => (prev + 1) % items.length);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIndex((prev) => (prev - 1 + items.length) % items.length);
    } else if (e.key === 'Enter') {
      const target = items[safeActiveIndex];
      if (target) {
        e.preventDefault();
        target.onSelect();
      }
    }
  };

  let runningIndex = -1;

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-slate-950/50 px-4 pt-[12vh] backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-label="Tìm kiếm toàn cục"
      onClick={() => setPaletteOpen(false)}
    >
      <div
        className="w-full max-w-lg animate-[deftFadeIn_140ms_ease-out] overflow-hidden rounded-2xl border border-hairline bg-surface shadow-2xl"
        onClick={(e) => e.stopPropagation()}
        onKeyDown={handleKeyDown}
      >
        <div className="flex items-center gap-2.5 border-b border-hairline px-4 py-3">
          <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-brand-soft text-brand-text">
            <Icon name="search" size={14} />
          </span>
          <label htmlFor="cmd-palette-input" className="sr-only">
            Tìm giao dịch, danh mục, mục tiêu hoặc thao tác
          </label>
          <input
            ref={inputRef}
            id="cmd-palette-input"
            type="text"
            maxLength={100}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Tìm giao dịch, danh mục, mục tiêu hoặc lệnh nhanh..."
            className="h-7 flex-1 bg-transparent text-sm text-ink placeholder:text-ink-muted focus:outline-none"
          />
          <button
            type="button"
            onClick={() => setPaletteOpen(false)}
            className="rounded-md border border-hairline bg-subtle px-1.5 py-0.5 text-[10px] font-medium text-ink-muted hover:text-ink"
          >
            Esc
          </button>
        </div>

        <div className="max-h-[55vh] overflow-y-auto p-2">
          {searching && (
            <p className="px-2.5 py-1.5 text-xs text-ink-muted">Đang tìm kiếm dữ liệu...</p>
          )}
          {!searching && items.length === 0 && (
            <p className="px-2.5 py-6 text-center text-xs text-ink-muted">
              Không tìm thấy kết quả phù hợp.
            </p>
          )}
          {Object.entries(grouped).map(([groupName, groupItems]) => (
            <div key={groupName} className="mb-2 last:mb-0">
              <p className="px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-ink-muted">
                {groupName}
              </p>
              {groupItems.map((item) => {
                runningIndex += 1;
                const itemIdx = runningIndex;
                const isActive = itemIdx === safeActiveIndex;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onMouseEnter={() => setActiveIndex(itemIdx)}
                    onClick={item.onSelect}
                    className={`flex w-full items-center justify-between gap-3 rounded-lg px-2.5 py-2 text-left text-xs transition-colors ${
                      isActive
                        ? 'bg-brand-soft text-brand-text'
                        : 'text-ink hover:bg-subtle'
                    }`}
                  >
                    <span className="flex min-w-0 items-center gap-2.5">
                      <span
                        className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-md ${
                          isActive
                            ? 'bg-brand text-white'
                            : 'bg-subtle text-ink-secondary'
                        }`}
                      >
                        <Icon name={item.icon} size={13} />
                      </span>
                      <span className="truncate font-medium">{item.label}</span>
                    </span>
                    {item.meta && (
                      <span
                        className={`shrink-0 text-[11px] tabular-nums ${
                          isActive ? 'text-brand-text/80' : 'text-ink-muted'
                        }`}
                      >
                        {item.meta}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          ))}
        </div>

        <div className="flex items-center justify-between border-t border-hairline bg-subtle/50 px-4 py-2 text-[10px] text-ink-muted">
          <span>↑↓ di chuyển · Enter chọn · Esc đóng</span>
          <span className="tabular-nums">{items.length} kết quả</span>
        </div>
      </div>
    </div>
  );
};
