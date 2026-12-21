import React from 'react';
import { useWorkspace } from '@/contexts/WorkspaceContext';
import { BottomSheet } from './ui/BottomSheet';
import { TransactionForm } from './drawers/TransactionForm';
import { BudgetForm } from './drawers/BudgetForm';
import { GoalForm } from './drawers/GoalForm';

export const PeekDrawer: React.FC = () => {
  const { drawer, closeDrawer } = useWorkspace();

  if (drawer.type === 'closed') return null;

  let title = '';
  let subtitle = '';
  if (drawer.type === 'transaction') {
    title = drawer.transaction ? 'Chỉnh sửa giao dịch' : 'Ghi giao dịch mới';
    subtitle = 'Cập nhật tức thì số dư và tiến độ ngân sách kỳ.';
  } else if (drawer.type === 'budget') {
    title = drawer.budget ? 'Điều chỉnh hạn mức danh mục' : 'Thêm ngân sách danh mục';
    subtitle = 'Theo dõi cảnh báo ngưỡng 50%, 70%, 80% và 100%.';
  } else if (drawer.type === 'goal') {
    title = drawer.goal ? 'Chỉnh sửa mục tiêu tiết kiệm' : 'Tạo mục tiêu tiết kiệm';
    subtitle = 'Theo dõi tiến độ tích lũy và nạp tiền theo từng đợt.';
  }

  return (
    <BottomSheet
      open={true}
      title={title}
      subtitle={subtitle}
      onClose={closeDrawer}
      titleId="peek-drawer-title"
    >
      {drawer.type === 'transaction' && (
        <TransactionForm
          key={drawer.transaction?.id ?? `new-${drawer.defaultType ?? 'expense'}`}
          transaction={drawer.transaction}
          defaultType={drawer.defaultType}
          onClose={closeDrawer}
        />
      )}
      {drawer.type === 'budget' && (
        <BudgetForm
          key={drawer.budget?.id ?? `new-${drawer.budgetPeriodId}`}
          budgetPeriodId={drawer.budgetPeriodId}
          budget={drawer.budget}
          existingCategoryIds={drawer.existingCategoryIds}
          onClose={closeDrawer}
        />
      )}
      {drawer.type === 'goal' && (
        <GoalForm
          key={drawer.goal?.id ?? 'new-goal'}
          goal={drawer.goal}
          onClose={closeDrawer}
        />
      )}
    </BottomSheet>
  );
};
