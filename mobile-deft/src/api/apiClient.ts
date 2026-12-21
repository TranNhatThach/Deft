import axios, { InternalAxiosRequestConfig } from 'axios';
import { API_PATHS } from '../../../shared/types';
import {
  ACCESS_TOKEN_KEY,
  REFRESH_TOKEN_KEY,
  clearAuthTokens,
  getSecureItem,
  setSecureItem,
} from '../utils/secureStorage';
import { extractApiErrorMessage, isAuthEndpoint } from './mappers';

export const API_BASE_URL = process.env.EXPO_PUBLIC_API_URL || 'http://localhost:3000';
const REQUEST_TIMEOUT_MS = 10000;

export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: REQUEST_TIMEOUT_MS,
  headers: {
    'Content-Type': 'application/json',
  },
});

export { extractApiErrorMessage, isAuthEndpoint };

type AuthFailureHandler = () => void;
let authFailureHandler: AuthFailureHandler | null = null;

export function setAuthFailureHandler(handler: AuthFailureHandler | null): void {
  authFailureHandler = handler;
}

export function clearAuthHeader(): void {
  delete apiClient.defaults.headers.common.Authorization;
}

// Request interceptor: Attach Access Token
apiClient.interceptors.request.use(
  async (config) => {
    const token = await getSecureItem(ACCESS_TOKEN_KEY);
    if (token && config.headers) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error),
);

interface RetryableRequestConfig extends InternalAxiosRequestConfig {
  _retry?: boolean;
}

// Response interceptor: Token Refresh Rotation on 401
let isRefreshing = false;
let failedQueue: Array<{
  resolve: (token: string) => void;
  reject: (reason?: unknown) => void;
}> = [];

const processQueue = (error: unknown, token: string | null = null) => {
  const queue = failedQueue;
  failedQueue = [];
  queue.forEach((prom) => {
    if (error || !token) {
      prom.reject(error || new Error('Token refresh failed'));
    } else {
      prom.resolve(token);
    }
  });
};

apiClient.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config as RetryableRequestConfig | undefined;

    if (
      !originalRequest ||
      error.response?.status !== 401 ||
      originalRequest._retry ||
      isAuthEndpoint(originalRequest.url)
    ) {
      return Promise.reject(error);
    }

    if (isRefreshing) {
      return new Promise<string>((resolve, reject) => {
        failedQueue.push({ resolve, reject });
      }).then((token) => {
        originalRequest.headers = originalRequest.headers ?? {};
        originalRequest.headers.Authorization = `Bearer ${token}`;
        return apiClient(originalRequest);
      });
    }

    originalRequest._retry = true;
    isRefreshing = true;

    try {
      const refreshToken = await getSecureItem(REFRESH_TOKEN_KEY);
      if (!refreshToken) {
        throw new Error('No refresh token');
      }

      const res = await axios.post(
        `${API_BASE_URL}${API_PATHS.AUTH.REFRESH}`,
        { refresh_token: refreshToken },
        {
          timeout: REQUEST_TIMEOUT_MS,
          headers: { 'Content-Type': 'application/json' },
        },
      );

      const accessToken = res.data?.access_token;
      const newRefreshToken = res.data?.refresh_token;

      if (typeof accessToken !== 'string' || !accessToken.trim()) {
        throw new Error('Invalid refresh response: missing access_token');
      }

      await setSecureItem(ACCESS_TOKEN_KEY, accessToken);
      if (typeof newRefreshToken === 'string' && newRefreshToken.trim()) {
        await setSecureItem(REFRESH_TOKEN_KEY, newRefreshToken);
      }

      apiClient.defaults.headers.common.Authorization = `Bearer ${accessToken}`;
      originalRequest.headers = originalRequest.headers ?? {};
      originalRequest.headers.Authorization = `Bearer ${accessToken}`;

      processQueue(null, accessToken);
      return apiClient(originalRequest);
    } catch (refreshErr) {
      processQueue(refreshErr, null);
      clearAuthHeader();
      await clearAuthTokens();
      authFailureHandler?.();
      return Promise.reject(refreshErr);
    } finally {
      isRefreshing = false;
    }
  },
);
