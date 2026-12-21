import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { User, LoginDto, RegisterDto, API_PATHS } from '../../../shared/types';
import { apiClient, clearAuthHeader, setAuthFailureHandler } from '../api/apiClient';
import { deleteMe, getMe } from '../api/services/userService';
import {
  ACCESS_TOKEN_KEY,
  REFRESH_TOKEN_KEY,
  clearAuthTokens,
  getSecureItem,
  setSecureItem,
} from '../utils/secureStorage';

interface AuthContextType {
  user: User | null;
  isBootstrapping: boolean;
  isSubmitting: boolean;
  login: (dto: LoginDto) => Promise<void>;
  register: (dto: RegisterDto) => Promise<void>;
  logout: () => Promise<void>;
  deleteAccount: () => Promise<void>;
  updateUser: (data: Partial<User>) => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [isBootstrapping, setIsBootstrapping] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const resetSessionLocal = useCallback(async () => {
    clearAuthHeader();
    await clearAuthTokens();
    setUser(null);
  }, []);

  useEffect(() => {
    setAuthFailureHandler(() => {
      clearAuthHeader();
      setUser(null);
    });
    return () => {
      setAuthFailureHandler(null);
    };
  }, []);

  useEffect(() => {
    let active = true;
    const bootstrapAuth = async () => {
      try {
        const token = await getSecureItem(ACCESS_TOKEN_KEY);
        if (!token) {
          if (active) setUser(null);
          return;
        }
        apiClient.defaults.headers.common.Authorization = `Bearer ${token}`;
        const freshUser = await getMe();
        if (!active) return;
        await AsyncStorage.setItem('user', JSON.stringify(freshUser));
        setUser(freshUser);
      } catch {
        if (active) {
          await resetSessionLocal();
        }
      } finally {
        if (active) {
          setIsBootstrapping(false);
        }
      }
    };
    bootstrapAuth();
    return () => {
      active = false;
    };
  }, [resetSessionLocal]);

  const login = async (dto: LoginDto) => {
    setIsSubmitting(true);
    try {
      const res = await apiClient.post(API_PATHS.AUTH.LOGIN, dto);
      const { access_token, refresh_token, user: userData } = res.data;
      await setSecureItem(ACCESS_TOKEN_KEY, access_token);
      await setSecureItem(REFRESH_TOKEN_KEY, refresh_token);
      await AsyncStorage.setItem('user', JSON.stringify(userData));
      apiClient.defaults.headers.common.Authorization = `Bearer ${access_token}`;
      setUser(userData);
    } finally {
      setIsSubmitting(false);
    }
  };

  const register = async (dto: RegisterDto) => {
    setIsSubmitting(true);
    try {
      const res = await apiClient.post(API_PATHS.AUTH.REGISTER, dto);
      const { access_token, refresh_token, user: userData } = res.data;
      await setSecureItem(ACCESS_TOKEN_KEY, access_token);
      await setSecureItem(REFRESH_TOKEN_KEY, refresh_token);
      await AsyncStorage.setItem('user', JSON.stringify(userData));
      apiClient.defaults.headers.common.Authorization = `Bearer ${access_token}`;
      setUser(userData);
    } finally {
      setIsSubmitting(false);
    }
  };

  const logout = async () => {
    setIsSubmitting(true);
    try {
      const refreshToken = await getSecureItem(REFRESH_TOKEN_KEY);
      if (refreshToken) {
        await apiClient.post(API_PATHS.AUTH.LOGOUT, { refresh_token: refreshToken }).catch(() => {});
      }
    } finally {
      await resetSessionLocal();
      setIsSubmitting(false);
    }
  };

  const deleteAccount = async () => {
    setIsSubmitting(true);
    try {
      await deleteMe();
      await resetSessionLocal();
    } finally {
      setIsSubmitting(false);
    }
  };

  const updateUser = useCallback((data: Partial<User>) => {
    setUser((prev) => {
      if (!prev) return prev;
      const updated = { ...prev, ...data };
      AsyncStorage.setItem('user', JSON.stringify(updated)).catch(() => {});
      return updated;
    });
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        isBootstrapping,
        isSubmitting,
        login,
        register,
        logout,
        deleteAccount,
        updateUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
