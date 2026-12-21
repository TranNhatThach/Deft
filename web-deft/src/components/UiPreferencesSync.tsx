import React, { useEffect, useRef } from 'react';
import type { UserUiPreferences } from '@shared/types';
import { useAuth } from '@/contexts/AuthContext';
import { useTheme } from '@/contexts/ThemeContext';
import { useToast } from '@/contexts/ToastContext';
import { useVinylPlayer } from '@/audio';
import { usersApi } from '@/api/services';
import { getStoredReminderPrefs, setStoredReminderPrefs } from '@/utils/storage';

/**
 * Syncs non-sensitive UI preferences (theme pack, mode, vinyl player, daily reminder)
 * between local state and the authenticated user's cloud profile (`users.ui_preferences`).
 * Also triggers a gentle evening reminder once per day when the tab is open.
 */
export const UiPreferencesSync: React.FC = () => {
  const { user, setUser } = useAuth();
  const {
    theme,
    setTheme,
    packSelection,
    setPackSelection,
    backdropIntensity,
    setBackdropIntensity,
    ambientFxEnabled,
    setAmbientFxEnabled,
    decorationsEnabled,
    setDecorationsEnabled,
  } = useTheme();
  const {
    activeTrackId,
    selectTrack,
    volume,
    setVolume,
    crackleEnabled,
    setCrackleEnabled,
  } = useVinylPlayer();
  const { showToast } = useToast();

  const hydratedUserIdRef = useRef<string | null>(null);
  const lastSavedJsonRef = useRef<string>('');
  const syncTimerRef = useRef<number | null>(null);

  // Hydrate once per authenticated user login
  useEffect(() => {
    if (!user) {
      hydratedUserIdRef.current = null;
      lastSavedJsonRef.current = '';
      return;
    }
    if (hydratedUserIdRef.current === user.id) return;
    hydratedUserIdRef.current = user.id;

    const prefs = user.ui_preferences;
    if (!prefs) return;

    if (prefs.theme === 'light' || prefs.theme === 'dark') setTheme(prefs.theme);
    if (typeof prefs.packSelection === 'string' && prefs.packSelection.trim()) {
      setPackSelection(prefs.packSelection);
    }
    if (
      prefs.backdropIntensity === 'off' ||
      prefs.backdropIntensity === 'subtle' ||
      prefs.backdropIntensity === 'vivid'
    ) {
      setBackdropIntensity(prefs.backdropIntensity);
    }
    if (typeof prefs.ambientFxEnabled === 'boolean') setAmbientFxEnabled(prefs.ambientFxEnabled);
    if (typeof prefs.decorationsEnabled === 'boolean') {
      setDecorationsEnabled(prefs.decorationsEnabled);
    }
    if (typeof prefs.musicTrackId === 'string' && prefs.musicTrackId.trim()) {
      selectTrack(prefs.musicTrackId, false);
    }
    if (typeof prefs.musicVolume === 'number' && Number.isFinite(prefs.musicVolume)) {
      setVolume(prefs.musicVolume);
    }
    if (typeof prefs.crackleEnabled === 'boolean') setCrackleEnabled(prefs.crackleEnabled);
    if (typeof prefs.reminderEnabled === 'boolean' || typeof prefs.reminderTime === 'string') {
      const current = getStoredReminderPrefs();
      setStoredReminderPrefs({
        ...current,
        enabled: prefs.reminderEnabled ?? current.enabled,
        time:
          prefs.reminderTime && /^\d{2}:\d{2}$/.test(prefs.reminderTime)
            ? prefs.reminderTime
            : current.time,
      });
    }

    lastSavedJsonRef.current = JSON.stringify(prefs);
  }, [
    user,
    setTheme,
    setPackSelection,
    setBackdropIntensity,
    setAmbientFxEnabled,
    setDecorationsEnabled,
    selectTrack,
    setVolume,
    setCrackleEnabled,
  ]);

  // Debounced cloud save when UI prefs change
  useEffect(() => {
    if (!user || hydratedUserIdRef.current !== user.id) return;

    const reminder = getStoredReminderPrefs();
    const payload: UserUiPreferences = {
      theme,
      packSelection,
      backdropIntensity,
      ambientFxEnabled,
      decorationsEnabled,
      musicTrackId: activeTrackId,
      musicVolume: Math.round(volume * 100) / 100,
      crackleEnabled,
      reminderEnabled: reminder.enabled,
      reminderTime: reminder.time,
    };
    const serialized = JSON.stringify(payload);
    if (serialized === lastSavedJsonRef.current) return;

    if (syncTimerRef.current !== null) window.clearTimeout(syncTimerRef.current);
    syncTimerRef.current = window.setTimeout(() => {
      lastSavedJsonRef.current = serialized;
      void usersApi
        .updateMe({ ui_preferences: payload })
        .then((updated) => {
          setUser(updated);
        })
        .catch(() => {
          // Silently keep local preference if network fails
        });
    }, 1200);

    return () => {
      if (syncTimerRef.current !== null) {
        window.clearTimeout(syncTimerRef.current);
        syncTimerRef.current = null;
      }
    };
  }, [
    user,
    theme,
    packSelection,
    backdropIntensity,
    ambientFxEnabled,
    decorationsEnabled,
    activeTrackId,
    volume,
    crackleEnabled,
    setUser,
  ]);

  // Daily evening reminder check while tab is open
  useEffect(() => {
    if (!user) return;
    const checkReminder = () => {
      const prefs = getStoredReminderPrefs();
      if (!prefs.enabled) return;

      const now = new Date();
      const todayKey = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(
        now.getDate(),
      ).padStart(2, '0')}`;
      if (prefs.lastFiredDate === todayKey) return;

      const [hh, mm] = prefs.time.split(':').map(Number);
      if (!Number.isFinite(hh) || !Number.isFinite(mm)) return;
      const nowMins = now.getHours() * 60 + now.getMinutes();
      const targetMins = hh * 60 + mm;
      if (nowMins < targetMins || nowMins > targetMins + 120) return;

      setStoredReminderPrefs({ ...prefs, lastFiredDate: todayKey });
      showToast({
        title: 'Nhắc nhở ghi chi tiêu hôm nay',
        description: 'Dành 30 giây cập nhật giao dịch để ngân sách luôn chính xác nhé!',
        variant: 'info',
        durationMs: 7000,
      });

      if (
        typeof Notification !== 'undefined' &&
        Notification.permission === 'granted'
      ) {
        try {
          new Notification('DEFT · Nhắc ghi chi tiêu', {
            body: 'Đừng quên ghi lại các khoản thu chi hôm nay nhé!',
          });
        } catch {
          // Ignore notification permission edge cases
        }
      }
    };

    const timer = window.setInterval(checkReminder, 60_000);
    checkReminder();
    return () => window.clearInterval(timer);
  }, [user, showToast]);

  return null;
};
