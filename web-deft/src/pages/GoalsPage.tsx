import React, { useCallback, useEffect, useState } from 'react';
import type { SavingsGoal } from '@shared/types';
import { savingsGoalsApi } from '@/api/services';
import { useAuth } from '@/contexts/AuthContext';
import { useOptionalTheme } from '@/contexts/ThemeContext';
import { useToast } from '@/contexts/ToastContext';
import { useWorkspace } from '@/contexts/WorkspaceContext';
import {
  extractApiError,
  formatCurrency,
  formatDate,
  formatPercent,
} from '@/utils/format';
import { Icon } from '@/components/Icon';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import { TopUpGoalModal } from '@/components/modals/TopUpGoalModal';
import { GoalStageArt } from '@/components/theme/ThemeMascots';
import { Skeleton } from '@/components/Skeleton';
import { EmptyState, ErrorBanner } from '@/components/StateViews';
import { Badge, BudgetProgressBar, Button, Card, MoneyAmount } from '@/components/ui';

const RING_SIZE = 56;
const RING_STROKE = 5;
const RING_RADIUS = (RING_SIZE - RING_STROKE) / 2;
const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS;

const SummaryProgressRing: React.FC<{ percent: number; completed: boolean }> = ({
  percent,
  completed,
}) => {
  const clamped = Math.min(100, Math.max(0, Number.isFinite(percent) ? percent : 0));
  const offset = RING_CIRCUMFERENCE * (1 - clamped / 100);
  const strokeColor = completed ? 'var(--color-safe)' : 'var(--brand-primary)';

  return (
    <div
      className="relative flex h-14 w-14 shrink-0 items-center justify-center"
      aria-label={`${formatPercent(clamped, 0)} hoàn thành`}
    >
      <svg
        width={RING_SIZE}
        height={RING_SIZE}
        viewBox={`0 0 ${RING_SIZE} ${RING_SIZE}`}
        className="-rotate-90"
        aria-hidden="true"
      >
        <circle
          cx={RING_SIZE / 2}
          cy={RING_SIZE / 2}
          r={RING_RADIUS}
          fill="none"
          stroke="var(--bg-subtle)"
          strokeWidth={RING_STROKE}
        />
        <circle
          cx={RING_SIZE / 2}
          cy={RING_SIZE / 2}
          r={RING_RADIUS}
          fill="none"
          stroke={strokeColor}
          strokeWidth={RING_STROKE}
          strokeLinecap="round"
          strokeDasharray={RING_CIRCUMFERENCE}
          strokeDashoffset={offset}
          className="transition-[stroke-dashoffset] duration-300"
        />
      </svg>
      <span
        className={`absolute text-xs font-bold tabular-nums ${
          completed ? 'text-safe' : 'text-brand-text'
        }`}
      >
        {formatPercent(clamped, 0)}
      </span>
    </div>
  );
};

export const GoalsPage: React.FC = () => {
  const { user } = useAuth();
  const themeCtx = useOptionalTheme();
  const goalArtStyle =
    themeCtx?.decorationsEnabled !== false
      ? (themeCtx?.activePack.skin.goalArt ?? 'bar')
      : 'bar';
  const { workspaceRevision, bumpRevision, openDrawer } = useWorkspace();
  const { showToast } = useToast();
  const currency = user?.currency ?? 'VND';

  const [goals, setGoals] = useState<SavingsGoal[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string>('');
  const [topUpTarget, setTopUpTarget] = useState<SavingsGoal | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<SavingsGoal | null>(null);
  const [deleting, setDeleting] = useState<boolean>(false);

  const fetchGoals = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await savingsGoalsApi.list();
      setGoals(data);
    } catch (err) {
      setError(extractApiError(err, 'Không thể tải danh sách mục tiêu tiết kiệm.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchGoals();
  }, [fetchGoals, workspaceRevision]);

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await savingsGoalsApi.remove(deleteTarget.id);
      showToast({ variant: 'success', title: 'Đã xóa mục tiêu tiết kiệm' });
      setDeleteTarget(null);
      bumpRevision();
    } catch (err) {
      showToast({
        variant: 'error',
        title: 'Không thể xóa mục tiêu',
        description: extractApiError(err),
      });
    } finally {
      setDeleting(false);
    }
  };

  const totalSaved = goals.reduce((sum, g) => sum + g.saved_amount, 0);
  const totalTarget = goals.reduce((sum, g) => sum + g.target_amount, 0);
  const overallPercent = totalTarget > 0 ? (totalSaved / totalTarget) * 100 : 0;
  const completedCount = goals.filter((g) => g.progress_percent >= 100).length;
  const totalRemaining = Math.max(0, totalTarget - totalSaved);

  return (
    <div className="space-y-3.5 sm:space-y-5">
      {/* Compact 1-Row Header */}
      <div className="flex items-center justify-between gap-2">
        <div className="min-w-0">
          <h2 className="truncate text-base font-bold tracking-tight text-ink sm:text-lg">
            Mục tiêu tiết kiệm
          </h2>
          <p className="mt-0.5 hidden text-xs text-ink-muted sm:block">
            Tích lũy từng bước cho quỹ dự phòng, thiết bị học tập và các kế hoạch cá nhân.
          </p>
        </div>

        <Button
          variant="primary"
          size="sm"
          leftIcon="plus"
          className="shrink-0 whitespace-nowrap"
          onClick={() => openDrawer({ type: 'goal' })}
        >
          <span className="sm:hidden">Tạo mới</span>
          <span className="hidden sm:inline">Tạo mục tiêu</span>
        </Button>
      </div>

      {error && <ErrorBanner message={error} onRetry={() => void fetchGoals()} />}

      {/* Compact Bento Summary Card with SVG Progress Ring */}
      {!loading && goals.length > 0 && (
        <Card padding="sm" className="sm:p-5">
          <div className="flex items-center justify-between gap-3">
            <div className="min-w-0 flex-1">
              <p className="text-[11px] font-medium text-ink-muted sm:text-xs">Tổng tích lũy</p>
              <div className="mt-0.5 flex flex-wrap items-baseline gap-x-1.5 gap-y-0.5">
                <MoneyAmount
                  amount={totalSaved}
                  currency={currency}
                  className="text-xl font-bold sm:text-2xl"
                />
                <span className="text-xs font-medium text-ink-muted tabular-nums sm:text-sm">
                  / {formatCurrency(totalTarget, currency)}
                </span>
              </div>
              <div className="mt-2 flex flex-wrap items-center gap-1.5">
                <span className="inline-flex items-center gap-1 rounded-lg bg-subtle px-2 py-0.5 text-[11px] font-semibold text-ink-secondary tabular-nums">
                  <Icon name="check-circle-2" size={12} forceLucide className="text-safe" />
                  Đã xong {completedCount}/{goals.length}
                </span>
                <span className="inline-flex items-center rounded-lg bg-subtle px-2 py-0.5 text-[11px] font-medium text-ink-muted tabular-nums">
                  {totalRemaining === 0
                    ? 'Đạt 100% mục tiêu'
                    : `Còn cần ${formatCurrency(totalRemaining, currency)}`}
                </span>
              </div>
            </div>
            <SummaryProgressRing
              percent={overallPercent}
              completed={overallPercent >= 100}
            />
          </div>
        </Card>
      )}

      {loading ? (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3" aria-label="Đang tải mục tiêu">
          {[0, 1, 2].map((i) => (
            <Card key={i} padding="sm" className="space-y-3 sm:p-4">
              <Skeleton className="h-4 w-36" />
              <Skeleton className="h-2 w-full rounded-full" />
              <Skeleton className="h-6 w-28" />
            </Card>
          ))}
        </div>
      ) : goals.length === 0 && !error ? (
        <EmptyState
          icon="target"
          title="Chưa có mục tiêu tiết kiệm nào"
          description="Thiết lập mục tiêu như quỹ dự phòng, chuyến đi hoặc mua thiết bị để nạp tiền dần theo từng đợt."
          actionLabel="Tạo mục tiêu đầu tiên"
          onAction={() => openDrawer({ type: 'goal' })}
        />
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {goals.map((goal) => {
            const pct = Math.min(100, Math.max(0, goal.progress_percent));
            const completed = pct >= 100;
            return (
              <Card
                key={goal.id}
                padding="sm"
                className="flex flex-col transition-colors hover:border-brand-border sm:p-4"
              >
                {/* Top Row */}
                <div className="flex items-start justify-between gap-2">
                  <div className="flex min-w-0 items-center gap-2.5">
                    {goalArtStyle !== 'bar' ? (
                      <span className="shrink-0">
                        <GoalStageArt style={goalArtStyle} percent={pct} size={40} />
                      </span>
                    ) : (
                      <span
                        className={`skin-icon-box flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
                          completed ? 'bg-safe/10 text-safe' : 'bg-brand-soft text-brand-text'
                        }`}
                      >
                        <Icon name="target" size={16} />
                      </span>
                    )}
                    <div className="min-w-0">
                      <h3 className="truncate text-sm font-semibold text-ink">{goal.name}</h3>
                      <p className="mt-0.5 text-[11px] text-ink-muted tabular-nums">
                        {goal.deadline ? `Hạn: ${formatDate(goal.deadline)}` : 'Không đặt hạn'}
                      </p>
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-0.5">
                    <button
                      type="button"
                      aria-label={`Sửa mục tiêu ${goal.name}`}
                      onClick={() => openDrawer({ type: 'goal', goal })}
                      className="flex h-7 w-7 items-center justify-center rounded-lg text-ink-muted transition-colors hover:bg-brand-soft hover:text-brand-text"
                    >
                      <Icon name="pencil" size={13} />
                    </button>
                    <button
                      type="button"
                      aria-label={`Xóa mục tiêu ${goal.name}`}
                      onClick={() => setDeleteTarget(goal)}
                      className="flex h-7 w-7 items-center justify-center rounded-lg text-ink-muted transition-colors hover:bg-exceeded/10 hover:text-exceeded"
                    >
                      <Icon name="trash-2" size={13} />
                    </button>
                  </div>
                </div>

                {/* Middle Progress Block */}
                <div className="mt-3 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex min-w-0 flex-wrap items-baseline gap-x-1">
                      <MoneyAmount
                        amount={goal.saved_amount}
                        currency={currency}
                        className="text-base font-bold sm:text-lg"
                      />
                      <span className="text-[11px] text-ink-muted tabular-nums">
                        / {formatCurrency(goal.target_amount, currency)}
                      </span>
                    </div>
                    <Badge tone={completed ? 'safe' : 'brand'} className="shrink-0">
                      {formatPercent(goal.progress_percent, 0)}
                    </Badge>
                  </div>
                  <BudgetProgressBar
                    percent={goal.progress_percent}
                    tone={completed ? 'safe' : 'brand'}
                    height="sm"
                  />
                </div>

                {/* Compact Footer Row */}
                <div className="mt-3 flex items-center justify-between gap-2 border-t border-hairline pt-2.5">
                  <span
                    className={`min-w-0 truncate text-xs tabular-nums ${
                      completed ? 'font-semibold text-safe' : 'font-medium text-ink-secondary'
                    }`}
                  >
                    {completed
                      ? 'Đã đạt mục tiêu'
                      : `Còn ${formatCurrency(Math.max(0, goal.remaining_amount), currency)}`}
                  </span>
                  <Button
                    variant="soft"
                    size="sm"
                    leftIcon="arrow-right-left"
                    className="shrink-0 whitespace-nowrap"
                    onClick={() => setTopUpTarget(goal)}
                  >
                    Nạp / Rút
                  </Button>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      <TopUpGoalModal
        goal={topUpTarget}
        onClose={() => setTopUpTarget(null)}
        onSuccess={bumpRevision}
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title={`Xóa mục tiêu "${deleteTarget?.name ?? ''}"?`}
        description="Tiến độ tích lũy của mục tiêu này sẽ bị xóa vĩnh viễn."
        confirmLabel="Xóa mục tiêu"
        danger
        loading={deleting}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={() => void handleDelete()}
      />
    </div>
  );
};
