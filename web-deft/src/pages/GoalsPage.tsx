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
import { Badge, BudgetProgressBar, Button, Card } from '@/components/ui';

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

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-lg font-bold tracking-tight text-ink">Mục tiêu tiết kiệm</h2>
          <p className="mt-0.5 text-xs text-ink-muted">
            Tích lũy từng bước cho quỹ dự phòng, thiết bị học tập và các kế hoạch cá nhân.
          </p>
        </div>

        <Button
          variant="primary"
          size="sm"
          leftIcon="plus"
          onClick={() => openDrawer({ type: 'goal' })}
        >
          Tạo mục tiêu
        </Button>
      </div>

      {error && <ErrorBanner message={error} onRetry={() => void fetchGoals()} />}

      {/* Overall Savings Summary Card */}
      {!loading && goals.length > 0 && (
        <Card padding="md">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-xs font-medium text-ink-muted">Tổng tích lũy tất cả mục tiêu</p>
              <p className="mt-1 text-2xl font-bold tracking-tight text-ink tabular-nums">
                {formatCurrency(totalSaved, currency)}
                <span className="ml-2 text-sm font-medium text-ink-muted">
                  / {formatCurrency(totalTarget, currency)}
                </span>
              </p>
            </div>
            <Badge tone={overallPercent >= 100 ? 'safe' : 'brand'}>
              {formatPercent(overallPercent, 0)} hoàn thành
            </Badge>
          </div>
          <BudgetProgressBar
            percent={overallPercent}
            tone={overallPercent >= 100 ? 'safe' : 'brand'}
            className="mt-4"
          />
        </Card>
      )}

      {loading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3" aria-label="Đang tải mục tiêu">
          {[0, 1, 2].map((i) => (
            <Card key={i} padding="md" className="space-y-3">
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
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {goals.map((goal) => {
            const pct = Math.min(100, Math.max(0, goal.progress_percent));
            const completed = pct >= 100;
            return (
              <Card
                key={goal.id}
                padding="md"
                className="flex flex-col transition-colors hover:border-brand-border"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex min-w-0 items-center gap-3">
                    {goalArtStyle !== 'bar' ? (
                      <span className="shrink-0">
                        <GoalStageArt style={goalArtStyle} percent={pct} size={46} />
                      </span>
                    ) : (
                      <span
                        className={`skin-icon-box flex h-10 w-10 shrink-0 items-center justify-center ${
                          completed ? 'bg-safe/10 text-safe' : 'bg-brand-soft text-brand-text'
                        }`}
                      >
                        <Icon name="target" size={18} />
                      </span>
                    )}
                    <div className="min-w-0">
                      <h3 className="truncate text-sm font-semibold text-ink">{goal.name}</h3>
                      {goal.deadline ? (
                        <p className="mt-0.5 text-[11px] text-ink-muted tabular-nums">
                          Hạn: {formatDate(goal.deadline)}
                        </p>
                      ) : (
                        <p className="mt-0.5 text-[11px] text-ink-muted">Không đặt hạn</p>
                      )}
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-0.5">
                    <button
                      type="button"
                      aria-label={`Sửa mục tiêu ${goal.name}`}
                      onClick={() => openDrawer({ type: 'goal', goal })}
                      className="flex h-8 w-8 items-center justify-center rounded-xl text-ink-muted hover:bg-brand-soft hover:text-brand-text"
                    >
                      <Icon name="pencil" size={14} />
                    </button>
                    <button
                      type="button"
                      aria-label={`Xóa mục tiêu ${goal.name}`}
                      onClick={() => setDeleteTarget(goal)}
                      className="flex h-8 w-8 items-center justify-center rounded-xl text-ink-muted hover:bg-exceeded/10 hover:text-exceeded"
                    >
                      <Icon name="trash-2" size={14} />
                    </button>
                  </div>
                </div>

                <div className="mt-4 space-y-2.5">
                  <div className="flex items-baseline justify-between gap-2 tabular-nums">
                    <span className="text-lg font-bold text-ink">
                      {formatCurrency(goal.saved_amount, currency)}
                    </span>
                    <Badge tone={completed ? 'safe' : 'brand'}>
                      {formatPercent(goal.progress_percent, 0)}
                    </Badge>
                  </div>
                  <BudgetProgressBar
                    percent={goal.progress_percent}
                    tone={completed ? 'safe' : 'brand'}
                  />
                  <div className="flex items-center justify-between text-xs text-ink-muted tabular-nums">
                    <span>Mục tiêu: {formatCurrency(goal.target_amount, currency)}</span>
                    <span className="font-medium text-ink-secondary">
                      {completed
                        ? 'Đã đạt mục tiêu'
                        : `Còn ${formatCurrency(Math.max(0, goal.remaining_amount), currency)}`}
                    </span>
                  </div>
                </div>

                <div className="mt-4 border-t border-hairline pt-3.5">
                  <Button
                    variant="soft"
                    size="md"
                    leftIcon="arrow-right-left"
                    fullWidth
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
