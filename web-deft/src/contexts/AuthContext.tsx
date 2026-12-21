import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import type { LoginDto, RegisterDto, User } from '@shared/types';
import {
  clearSessionTokens,
  registerAuthFailureHandler,
  setSessionTokens,
} from '@/api/client';
import { authApi, usersApi } from '@/api/services';
import { getStoredRefreshToken } from '@/utils/storage';

interface AuthContextValue {
  user: User | null;
  initializing: boolean;
  login: (dto: LoginDto) => Promise<void>;
  register: (dto: RegisterDto) => Promise<void>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<User | null>;
  setUser: (user: User | null) => void;
  deleteAccount: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [initializing, setInitializing] = useState<boolean>(true);

  const handleHardReset = useCallback(() => {
    clearSessionTokens();
    setUser(null);
  }, []);

  useEffect(() => {
    registerAuthFailureHandler(handleHardReset);
    return () => {
      registerAuthFailureHandler(null);
    };
  }, [handleHardReset]);

  useEffect(() => {
    let active = true;

    const bootstrapSession = async () => {
      const storedRefresh = getStoredRefreshToken();
      if (!storedRefresh) {
        if (active) setInitializing(false);
        return;
      }

      try {
        const tokens = await authApi.refresh(storedRefresh);
        setSessionTokens(tokens.access_token, tokens.refresh_token);
        const profile = await usersApi.getMe();
        if (active) setUser(profile);
      } catch {
        clearSessionTokens();
        if (active) setUser(null);
      } finally {
        if (active) setInitializing(false);
      }
    };

    void bootstrapSession();
    return () => {
      active = false;
    };
  }, []);

  const login = useCallback(async (dto: LoginDto) => {
    const res = await authApi.login(dto);
    setSessionTokens(res.access_token, res.refresh_token);
    setUser(res.user);
  }, []);

  const register = useCallback(async (dto: RegisterDto) => {
    const res = await authApi.register(dto);
    setSessionTokens(res.access_token, res.refresh_token);
    setUser(res.user);
  }, []);

  const logout = useCallback(async () => {
    const refreshToken = getStoredRefreshToken();
    try {
      if (refreshToken) {
        await authApi.logout(refreshToken);
      }
    } catch {
      // Ignore network failures on logout — always purge local session immediately.
    } finally {
      handleHardReset();
    }
  }, [handleHardReset]);

  const refreshUser = useCallback(async () => {
    try {
      const profile = await usersApi.getMe();
      setUser(profile);
      return profile;
    } catch {
      return null;
    }
  }, []);

  const deleteAccount = useCallback(async () => {
    await usersApi.deleteMe();
    handleHardReset();
  }, [handleHardReset]);

  return (
    <AuthContext.Provider
      value={{
        user,
        initializing,
        login,
        register,
        logout,
        refreshUser,
        setUser,
        deleteAccount,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
