import React, { Suspense, lazy, useState } from 'react';
import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { useTheme } from '@/contexts/ThemeContext';
import { useWorkspace } from '@/contexts/WorkspaceContext';
import { getPeriodRangeLabel } from '@/utils/format';
import { getStoredSidebarCollapsed, setStoredSidebarCollapsed } from '@/utils/storage';
import { BrandMark } from './BrandMark';
import { Icon } from './Icon';
import { PeekDrawer } from './PeekDrawer';
import { CommandPalette } from './CommandPalette';
import { LegalModal } from './LegalModals';
import { FeedbackModal } from './FeedbackModal';
import { CookieNotice } from './CookieNotice';
import { ThemeBackdrop } from './ThemeBackdrop';
import { ThemePreviewBar } from './ThemePreviewBar';
import { Button } from './ui/Button';

const VinylPlayerWidget = lazy(() =>
  import('@/audio/VinylPlayerWidget').then((m) => ({ default: m.VinylPlayerWidget })),
);

interface NavItem {
  to: string;
  label: string;
  icon: string;
  badge?: number;
}

const ROUTE_TITLES: Record<string, string> = {
  '/': 'Tổng quan',
  '/transactions': 'Giao dịch',
  '/budgets': 'Ngân sách',
  '/analytics': 'Phân tích',
  '/goals': 'Mục tiêu',
  '/notifications': 'Hộp thư',
  '/themes': 'Cửa hàng Giao diện',
  '/settings': 'Hồ sơ & Cài đặt',
  '/admin': 'Quản trị',
};

export const AppShell: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, logout } = useAuth();
  const { theme, toggleTheme, activePack } = useTheme();
  const isFloatingNav = activePack.skin.navStyle === 'floating';
  const {
    currentPeriod,
    selectedPeriod,
    unreadCount,
    openDrawer,
    setPaletteOpen,
    legalDoc,
    openLegalDoc,
    closeLegalDoc,
  } = useWorkspace();
  const location = useLocation();
  const navigate = useNavigate();

  const [collapsed, setCollapsed] = useState<boolean>(() => getStoredSidebarCollapsed());
  const [feedbackOpen, setFeedbackOpen] = useState<boolean>(false);

  const toggleCollapsed = () => {
    setCollapsed((prev) => {
      const next = !prev;
      setStoredSidebarCollapsed(next);
      return next;
    });
  };

  const navItems: NavItem[] = [
    { to: '/', label: 'Tổng quan', icon: 'navigation.overview' },
    { to: '/transactions', label: 'Giao dịch', icon: 'navigation.transactions' },
    { to: '/budgets', label: 'Ngân sách', icon: 'navigation.budgets' },
    { to: '/analytics', label: 'Phân tích', icon: 'navigation.analytics' },
    { to: '/goals', label: 'Mục tiêu', icon: 'navigation.goals' },
    { to: '/notifications', label: 'Hộp thư', icon: 'navigation.inbox', badge: unreadCount },
    { to: '/themes', label: 'Giao diện', icon: 'navigation.themes' },
    { to: '/settings', label: 'Hồ sơ & Cài đặt', icon: 'navigation.settings' },
    ...(user?.is_admin ? [{ to: '/admin', label: 'Quản trị', icon: 'navigation.admin' }] : []),
  ];

  const activePeriod = selectedPeriod ?? currentPeriod;
  const pageTitle = ROUTE_TITLES[location.pathname] ?? 'DEFT';
  const userInitial = (user?.display_name ?? user?.email ?? 'U').slice(0, 1).toUpperCase();

  const handleLogout = async () => {
    await logout();
    navigate('/login', { replace: true });
  };

  return (
    <div className="relative flex min-h-screen bg-canvas text-ink">
      <ThemeBackdrop />

      {/* Desktop Sidebar (lg+ only — replaced by Bottom Nav on Mobile/Tablet) */}
      <aside
        className={`relative z-10 hidden shrink-0 border-r border-hairline backdrop-blur-md transition-[width] duration-150 lg:sticky lg:top-0 lg:flex lg:h-screen lg:flex-col ${
          collapsed ? 'w-[68px]' : 'w-[244px]'
        }`}
        style={{ backgroundColor: 'var(--bg-sidebar-glass)' }}
      >
        {/* Brand + Collapse Toggle */}
        <div
          className={`flex h-14 items-center border-b border-hairline px-3.5 ${
            collapsed ? 'justify-center' : 'justify-between'
          }`}
        >
          <NavLink to="/" className="flex items-center gap-2.5 overflow-hidden text-ink">
            <BrandMark size={26} className="shrink-0" />
            {!collapsed && (
              <span className="text-sm font-bold tracking-tight">DEFT</span>
            )}
          </NavLink>
          {!collapsed && (
            <button
              type="button"
              onClick={toggleCollapsed}
              aria-label="Thu gọn thanh điều hướng"
              className="flex h-8 w-8 items-center justify-center rounded-xl text-ink-muted transition-colors hover:bg-subtle hover:text-ink"
            >
              <Icon name="panel-left-close" size={16} />
            </button>
          )}
        </div>

        {/* Active Period Pill */}
        {!collapsed && (
          <div className="px-3 pt-3.5">
            <button
              type="button"
              onClick={() => navigate('/budgets')}
              className="card-elevated flex w-full items-center justify-between gap-2 rounded-xl border border-hairline bg-surface px-3 py-2.5 text-left transition-colors hover:border-brand-border hover:bg-brand-soft/40"
            >
              <span className="flex min-w-0 items-center gap-2.5">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-brand-soft text-brand-text">
                  <Icon name="calendar-range" size={15} />
                </span>
                <span className="min-w-0">
                  <span className="block truncate text-xs font-semibold text-ink tabular-nums">
                    {activePeriod
                      ? getPeriodRangeLabel(activePeriod.start_date, activePeriod.end_date)
                      : 'Chưa có kỳ'}
                  </span>
                  <span className="mt-0.5 flex items-center gap-1.5 text-[11px] text-ink-muted">
                    <span
                      className={`h-1.5 w-1.5 rounded-full ${
                        activePeriod?.status === 'open' ? 'bg-safe' : 'bg-ink-muted'
                      }`}
                    />
                    {activePeriod
                      ? activePeriod.status === 'open'
                        ? 'Kỳ đang mở'
                        : 'Kỳ đã đóng'
                      : 'Tạo kỳ ngân sách'}
                  </span>
                </span>
              </span>
              <Icon name="chevron-right" size={14} className="shrink-0 text-ink-muted" />
            </button>
          </div>
        )}

        {/* Navigation Links */}
        <nav aria-label="Điều hướng chính" className="flex-1 space-y-1 overflow-y-auto px-3 py-3.5">
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === '/'}
              title={collapsed ? item.label : undefined}
              className={({ isActive }) =>
                `relative flex h-10 items-center rounded-xl px-3 text-[13px] transition-colors ${
                  collapsed ? 'justify-center px-0' : 'justify-between'
                } ${
                  isActive
                    ? 'bg-brand-soft font-semibold text-brand-text ring-1 ring-brand-border/70'
                    : 'font-medium text-ink-secondary hover:bg-subtle hover:text-ink'
                }`
              }
            >
              <span className="flex items-center gap-2.5">
                <Icon name={item.icon} size={17} />
                {!collapsed && <span>{item.label}</span>}
              </span>
              {item.badge !== undefined && item.badge > 0 && (
                <span
                  aria-label={`${item.badge} thông báo chưa đọc`}
                  className={`${
                    collapsed
                      ? 'absolute right-2 top-2 h-2 w-2 p-0 text-[0px]'
                      : 'px-1.5 py-0.5 text-[10px]'
                  } rounded-full bg-exceeded font-semibold text-white tabular-nums leading-none`}
                >
                  {item.badge > 99 ? '99+' : item.badge}
                </span>
              )}
            </NavLink>
          ))}
        </nav>

        {/* Expand button when compact */}
        {collapsed && (
          <div className="flex justify-center pb-2.5">
            <button
              type="button"
              onClick={toggleCollapsed}
              aria-label="Mở rộng thanh điều hướng"
              className="flex h-9 w-9 items-center justify-center rounded-xl text-ink-muted transition-colors hover:bg-subtle hover:text-ink"
            >
              <Icon name="panel-left-open" size={16} />
            </button>
          </div>
        )}

        {/* User Footer */}
        <div className="border-t border-hairline p-3">
          {collapsed ? (
            <button
              type="button"
              onClick={handleLogout}
              aria-label="Đăng xuất"
              title="Đăng xuất"
              className="flex h-9 w-full items-center justify-center rounded-xl text-ink-secondary transition-colors hover:bg-subtle hover:text-exceeded"
            >
              <Icon name="log-out" size={16} />
            </button>
          ) : (
            <div className="flex items-center justify-between gap-2 rounded-xl px-1.5 py-1">
              <button
                type="button"
                onClick={() => navigate('/settings')}
                className="flex min-w-0 flex-1 items-center gap-2.5 text-left"
              >
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-brand-border bg-brand-soft text-xs font-bold text-brand-text">
                  {userInitial}
                </div>
                <div className="min-w-0">
                  <p className="truncate text-xs font-semibold text-ink">
                    {user?.display_name ?? 'Người dùng'}
                  </p>
                  <p className="truncate text-[11px] text-ink-muted">{user?.email}</p>
                </div>
              </button>
              <button
                type="button"
                onClick={handleLogout}
                aria-label="Đăng xuất"
                title="Đăng xuất"
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl text-ink-muted transition-colors hover:bg-subtle hover:text-exceeded"
              >
                <Icon name="log-out" size={15} />
              </button>
            </div>
          )}
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="relative z-10 flex min-w-0 flex-1 flex-col">
        {/* Global Top Bar (56px) */}
        <header
          className="sticky top-0 z-30 flex h-14 items-center justify-between gap-2 border-b border-hairline px-4 backdrop-blur-md sm:px-6"
          style={{ backgroundColor: 'var(--bg-surface-glass)' }}
        >
          <div className="flex min-w-0 items-center gap-2.5">
            <NavLink to="/" className="flex shrink-0 items-center lg:hidden" aria-label="Trang chủ DEFT">
              <BrandMark size={26} />
            </NavLink>
            <div className="flex min-w-0 items-center gap-2">
              <h1 className="truncate text-sm font-bold tracking-tight text-ink sm:text-base">
                {pageTitle}
              </h1>
            </div>
            {activePeriod && (
              <span className="hidden items-center gap-1.5 rounded-xl border border-hairline bg-subtle px-2.5 py-1 text-[11px] font-medium text-ink-secondary tabular-nums md:inline-flex">
                <span
                  className={`h-1.5 w-1.5 rounded-full ${
                    activePeriod.status === 'open' ? 'bg-safe' : 'bg-ink-muted'
                  }`}
                />
                {getPeriodRangeLabel(activePeriod.start_date, activePeriod.end_date)}
              </span>
            )}
          </div>

          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            {/* Quick Mobile Goals link (1-tap access to Goals on mobile) */}
            <NavLink
              to="/goals"
              aria-label="Mục tiêu tiết kiệm"
              className={({ isActive }) =>
                `flex h-9 w-9 items-center justify-center rounded-xl border transition-colors lg:hidden ${
                  isActive
                    ? 'border-brand-border bg-brand-soft text-brand-text'
                    : 'border-hairline bg-surface text-ink-secondary hover:bg-subtle hover:text-ink'
                }`
              }
            >
              <Icon name="target" size={16} />
            </NavLink>

            {/* Global Search */}
            <button
              type="button"
              onClick={() => setPaletteOpen(true)}
              aria-label="Mở tìm kiếm toàn cục"
              className="inline-flex h-9 items-center gap-2 rounded-xl border border-hairline bg-subtle/70 px-2.5 text-xs text-ink-muted transition-colors hover:bg-subtle hover:text-ink"
            >
              <Icon name="search" size={15} />
              <span className="hidden md:inline">Tìm kiếm...</span>
              <kbd className="hidden rounded-md border border-hairline bg-surface px-1.5 py-0.5 text-[10px] font-medium text-ink-muted lg:inline">
                Ctrl+K
              </kbd>
            </button>

            {/* Theme toggle (tablet/desktop; on mobile also inside Settings) */}
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={theme === 'dark' ? 'Chuyển sang giao diện Sáng' : 'Chuyển sang giao diện Tối'}
              title={theme === 'dark' ? 'Chế độ Sáng' : 'Chế độ Tối'}
              className="hidden h-9 w-9 items-center justify-center rounded-xl border border-hairline bg-surface text-ink-secondary transition-colors hover:bg-subtle hover:text-ink sm:flex"
            >
              <Icon name={theme === 'dark' ? 'sun' : 'moon'} size={16} />
            </button>

            {/* Feedback / Bug Report Trigger */}
            <button
              type="button"
              onClick={() => setFeedbackOpen(true)}
              aria-label="Góp ý hoặc báo lỗi"
              title="Góp ý / Báo lỗi"
              className="flex h-9 w-9 items-center justify-center rounded-xl border border-hairline bg-surface text-ink-secondary transition-colors hover:border-brand-border hover:bg-brand-soft hover:text-brand-text"
            >
              <Icon name="message-square-plus" size={16} forceLucide />
            </button>

            {/* Notifications Bell */}
            <button
              type="button"
              onClick={() => navigate('/notifications')}
              aria-label={`Hộp thư cảnh báo${unreadCount > 0 ? `, ${unreadCount} chưa đọc` : ''}`}
              className={`relative flex h-9 w-9 items-center justify-center rounded-xl border transition-colors ${
                location.pathname === '/notifications'
                  ? 'border-brand-border bg-brand-soft text-brand-text'
                  : 'border-hairline bg-surface text-ink-secondary hover:bg-subtle hover:text-ink'
              }`}
            >
              <Icon name="bell" size={16} />
              {unreadCount > 0 && (
                <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-exceeded px-1 text-[10px] font-bold text-white tabular-nums">
                  {unreadCount > 9 ? '9+' : unreadCount}
                </span>
              )}
            </button>

            {/* Mobile Profile Avatar -> Settings */}
            <NavLink
              to="/settings"
              aria-label="Hồ sơ và cài đặt"
              className={({ isActive }) =>
                `flex h-9 w-9 items-center justify-center rounded-xl border text-xs font-bold transition-colors lg:hidden ${
                  isActive
                    ? 'border-brand bg-brand text-white'
                    : 'border-brand-border bg-brand-soft text-brand-text'
                }`
              }
            >
              {userInitial}
            </NavLink>

            {/* Desktop Primary CTA */}
            <div className="hidden lg:block">
              <Button
                variant="primary"
                size="sm"
                leftIcon="plus"
                onClick={() => openDrawer({ type: 'transaction', defaultType: 'expense' })}
              >
                Ghi giao dịch
              </Button>
            </div>
          </div>
        </header>

        <main className="mx-auto w-full max-w-[1360px] flex-1 px-4 py-5 pb-24 sm:px-6 lg:py-6 lg:pb-8">
          {children}
        </main>
      </div>

      {/* Mobile-First Fixed 5-Slot Bottom Navigation Dock (Docked vs Floating Pill Skin) */}
      <nav
        aria-label="Điều hướng di động"
        className={
          isFloatingNav
            ? 'card-elevated fixed bottom-[max(0.75rem,env(safe-area-inset-bottom))] left-3 right-3 z-30 mx-auto max-w-md border border-hairline px-2 py-1.5 backdrop-blur-md lg:hidden'
            : 'fixed bottom-0 left-0 right-0 z-30 border-t border-hairline bg-surface/95 px-2 pt-1.5 pb-[max(0.5rem,env(safe-area-inset-bottom))] backdrop-blur-md lg:hidden'
        }
        style={
          isFloatingNav
            ? { backgroundColor: 'var(--bg-surface-glass)', borderRadius: '26px' }
            : undefined
        }
      >
        <div className="mx-auto grid max-w-lg grid-cols-5 items-end">
          <NavLink
            to="/"
            end
            className={({ isActive }) =>
              `flex min-h-[44px] flex-col items-center justify-center gap-0.5 rounded-xl py-1 text-[11px] transition-colors ${
                isActive ? 'font-semibold text-brand-text' : 'font-medium text-ink-muted'
              }`
            }
          >
            <Icon name="layout-dashboard" size={19} />
            <span>Tổng quan</span>
          </NavLink>

          <NavLink
            to="/transactions"
            className={({ isActive }) =>
              `flex min-h-[44px] flex-col items-center justify-center gap-0.5 rounded-xl py-1 text-[11px] transition-colors ${
                isActive ? 'font-semibold text-brand-text' : 'font-medium text-ink-muted'
              }`
            }
          >
            <Icon name="arrow-right-left" size={19} />
            <span>Giao dịch</span>
          </NavLink>

          <div className="flex flex-col items-center justify-end">
            <button
              type="button"
              onClick={() => openDrawer({ type: 'transaction', defaultType: 'expense' })}
              aria-label="Ghi giao dịch nhanh"
              className="skin-btn-primary -mt-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-brand text-white shadow-md shadow-brand/30 transition-transform hover:bg-brand-hover active:scale-95"
            >
              <Icon name="plus" size={22} forceLucide />
            </button>
            <span className="mt-0.5 text-[11px] font-semibold text-brand-text">Ghi nhanh</span>
          </div>

          <NavLink
            to="/budgets"
            className={({ isActive }) =>
              `flex min-h-[44px] flex-col items-center justify-center gap-0.5 rounded-xl py-1 text-[11px] transition-colors ${
                isActive ? 'font-semibold text-brand-text' : 'font-medium text-ink-muted'
              }`
            }
          >
            <Icon name="pie-chart" size={19} />
            <span>Ngân sách</span>
          </NavLink>

          <NavLink
            to="/analytics"
            className={({ isActive }) =>
              `flex min-h-[44px] flex-col items-center justify-center gap-0.5 rounded-xl py-1 text-[11px] transition-colors ${
                isActive ? 'font-semibold text-brand-text' : 'font-medium text-ink-muted'
              }`
            }
          >
            <Icon name="bar-chart-3" size={19} />
            <span>Phân tích</span>
          </NavLink>
        </div>
      </nav>

      <PeekDrawer />
      <CommandPalette />
      <Suspense fallback={null}>
        <VinylPlayerWidget />
      </Suspense>
      <LegalModal doc={legalDoc} onClose={closeLegalDoc} />
      <FeedbackModal
        open={feedbackOpen}
        currentPath={location.pathname}
        onClose={() => setFeedbackOpen(false)}
      />
      <CookieNotice onOpenPrivacy={() => openLegalDoc('privacy')} />
      <ThemePreviewBar />
    </div>
  );
};
