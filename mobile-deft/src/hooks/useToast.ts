/**
 * useToast — Centralized toast notification hook with optional action (e.g. Undo)
 * and automatic unmount timer cleanup.
 */
import { useState, useRef, useCallback, useEffect } from 'react';

export type ToastType = 'success' | 'error' | 'info';

export interface ToastActionOptions {
  actionLabel?: string;
  onAction?: () => void | Promise<void>;
}

export interface ToastState {
  message: string;
  type: ToastType;
  visible: boolean;
  actionLabel?: string;
  onAction?: () => void | Promise<void>;
}

export function useToast(defaultDurationMs = 3000) {
  const [toast, setToast] = useState<ToastState>({
    message: '',
    type: 'success',
    visible: false,
  });
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const clearTimer = useCallback(() => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  const hideToast = useCallback(() => {
    clearTimer();
    setToast({ message: '', type: 'success', visible: false });
  }, [clearTimer]);

  const showToast = useCallback(
    (
      message: string,
      type: ToastType = 'success',
      durationMs = defaultDurationMs,
      action?: ToastActionOptions,
    ) => {
      clearTimer();
      setToast({
        message,
        type,
        visible: true,
        actionLabel: action?.actionLabel,
        onAction: action?.onAction,
      });
      timerRef.current = setTimeout(() => {
        setToast({ message: '', type: 'success', visible: false });
        timerRef.current = null;
      }, durationMs);
    },
    [clearTimer, defaultDurationMs],
  );

  useEffect(() => {
    return () => clearTimer();
  }, [clearTimer]);

  return { toast, showToast, hideToast };
}
