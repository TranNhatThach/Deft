import React from 'react';
import { Icon } from './Icon';
import { Button } from './ui/Button';
import { Dialog } from './ui/Dialog';

interface ConfirmDialogProps {
  open: boolean;
  title: string;
  description: string;
  confirmLabel?: string;
  cancelLabel?: string;
  danger?: boolean;
  loading?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export const ConfirmDialog: React.FC<ConfirmDialogProps> = ({
  open,
  title,
  description,
  confirmLabel = 'Xác nhận',
  cancelLabel = 'Hủy',
  danger = false,
  loading = false,
  onConfirm,
  onCancel,
}) => (
  <Dialog
    open={open}
    title={title}
    onClose={onCancel}
    closeDisabled={loading}
    maxWidthClass="max-w-sm"
    titleId="confirm-dialog-title"
  >
    <div className="flex items-start gap-3">
      <div
        className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
          danger ? 'bg-exceeded/10 text-exceeded' : 'bg-brand-soft text-brand-text'
        }`}
      >
        <Icon name={danger ? 'alert-triangle' : 'info'} size={18} />
      </div>
      <p className="text-xs leading-relaxed text-ink-secondary">{description}</p>
    </div>

    <div className="mt-5 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
      <Button variant="secondary" size="md" disabled={loading} onClick={onCancel} className="w-full sm:w-auto">
        {cancelLabel}
      </Button>
      <Button
        variant={danger ? 'danger' : 'primary'}
        size="md"
        loading={loading}
        onClick={onConfirm}
        className="w-full sm:w-auto"
      >
        {loading ? 'Đang xử lý...' : confirmLabel}
      </Button>
    </div>
  </Dialog>
);
