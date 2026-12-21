/**
 * NotificationBadgeContext — Shares unread notification count with bottom tab bar.
 */
import React, { createContext, useContext, useState, useCallback, useEffect } from 'react';
import { listNotifications } from '../api/services/notificationService';
import { useAuth } from './AuthContext';

interface NotificationBadgeContextValue {
  unreadCount: number;
  setUnreadCount: (count: number) => void;
  refreshUnreadCount: () => Promise<void>;
}

const NotificationBadgeContext = createContext<NotificationBadgeContextValue | undefined>(undefined);

export const NotificationBadgeProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user } = useAuth();
  const [unreadCount, setUnreadCountState] = useState(0);

  const setUnreadCount = useCallback((count: number) => {
    setUnreadCountState(Math.max(0, Number.isFinite(count) ? Math.floor(count) : 0));
  }, []);

  const refreshUnreadCount = useCallback(async () => {
    if (!user) {
      setUnreadCountState(0);
      return;
    }
    try {
      const res = await listNotifications({ limit: 1, page: 1 });
      setUnreadCount(res.unreadCount);
    } catch {
      /* keep previous count silently on background poll failure */
    }
  }, [user, setUnreadCount]);

  useEffect(() => {
    refreshUnreadCount();
  }, [refreshUnreadCount]);

  return (
    <NotificationBadgeContext.Provider value={{ unreadCount, setUnreadCount, refreshUnreadCount }}>
      {children}
    </NotificationBadgeContext.Provider>
  );
};

export function useNotificationBadge(): NotificationBadgeContextValue {
  const ctx = useContext(NotificationBadgeContext);
  if (!ctx) {
    throw new Error('useNotificationBadge must be used within a NotificationBadgeProvider');
  }
  return ctx;
}
