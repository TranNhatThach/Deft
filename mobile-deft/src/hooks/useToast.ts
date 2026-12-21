/**
 * useToast — Centralized toast notification hook with unmount timer cleanup.
 */
import { useState, useRef, useCallback, useEffect } from 'react';

export type ToastType = 'success' | 'error' | 'info';

export interface ToastState {
  message: string;
  type: ToastType;
  visible: boolean;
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
    setToast((prev) => (prev.visible ? { ...prev, visible: false, message: '' } : prev));
  }, [clearTimer]);

  const showToast = useCallback(
    (message: string, type: ToastType = 'success', durationMs = defaultDurationMs) => {
      clearTimer();
      setToast({ message, type, visible: true });
      timerRef.current = setTimeout(() => {
        setToast((prev) => ({ ...prev, visible: false, message: '' }));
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
