/**
 * UiPreferencesSync — Mirrors web-deft's UiPreferencesSync for mobile-deft.
 * 1) Hydrates theme mode & shared pack from user.ui_preferences on login WITHOUT writing back.
 * 2) Sends partial PATCH /users/me only when the user explicitly toggles mode or selects a pack,
 *    preserving web-only fields (musicTrackId, backdropIntensity, custom AI packs, reminders).
 */
import { useEffect, useRef } from 'react';
import { resolveSharedThemePackId } from '../../../shared/themes';
import { updateMe } from '../api/services/userService';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';

export const UiPreferencesSync = () => {
  const { user, updateUser } = useAuth();
  const { pendingSync, applyRemotePreferences } = useTheme();

  const hydratedUserIdRef = useRef<string | null>(null);
  const lastSyncedSeqRef = useRef<number>(0);

  // Hydrate once per authenticated user login (no write-back to backend)
  useEffect(() => {
    if (!user) {
      hydratedUserIdRef.current = null;
      return;
    }
    if (hydratedUserIdRef.current === user.id) return;
    hydratedUserIdRef.current = user.id;

    const prefs = user.ui_preferences;
    if (!prefs) return;

    const remoteMode =
      prefs.theme === 'light' || prefs.theme === 'dark' ? prefs.theme : undefined;
    const remotePackId = resolveSharedThemePackId(prefs.packSelection) ?? undefined;

    if (remoteMode || remotePackId) {
      void applyRemotePreferences({ mode: remoteMode, packId: remotePackId });
    }
  }, [user, applyRemotePreferences]);

  // Push only explicit user-triggered changes (partial merge on backend)
  useEffect(() => {
    if (!pendingSync || pendingSync.seq === lastSyncedSeqRef.current) return;
    lastSyncedSeqRef.current = pendingSync.seq;

    if (!user) return;

    let active = true;
    void updateMe({ ui_preferences: pendingSync.patch })
      .then((updated) => {
        if (active) updateUser(updated);
      })
      .catch(() => {
        // Keep local preference silently when offline
      });

    return () => {
      active = false;
    };
  }, [pendingSync, user, updateUser]);

  return null;
};
