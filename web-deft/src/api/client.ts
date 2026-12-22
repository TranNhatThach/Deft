import axios, {
  AxiosError,
  type AxiosInstance,
  type InternalAxiosRequestConfig,
} from 'axios';
import { API_PATHS, type RefreshResponse } from '@shared/types';
import { getStoredRefreshToken, setStoredRefreshToken } from '@/utils/storage';

// ─── Token & Session Callbacks (In-Memory Access Token) ──
let accessToken: string | null = null;
let onAuthFailure: (() => void) | null = null;

export function getAccessToken(): string | null {
  return accessToken;
}

export function setAccessToken(token: string | null): void {
  accessToken = token;
}

export function setSessionTokens(access: string | null, refresh: string | null): void {
  accessToken = access;
  setStoredRefreshToken(refresh);
}

export function clearSessionTokens(): void {
  accessToken = null;
  setStoredRefreshToken(null);
}

export function registerAuthFailureHandler(handler: (() => void) | null): void {
  onAuthFailure = handler;
}

// ─── Base URL Resolution ─────────────────────────────────
function resolveBaseUrl(): string {
  const configured = import.meta.env.VITE_API_URL;
  if (typeof configured === 'string') {
    const trimmed = configured.trim().replace(/\/+$/, '');
    if (trimmed.length > 0) return trimmed;
  }
  return import.meta.env.DEV ? '/api' : '';
}

export const API_BASE_URL = resolveBaseUrl();

const AUTH_SKIP_REFRESH_PATHS = [
  API_PATHS.AUTH.LOGIN,
  API_PATHS.AUTH.REGISTER,
  API_PATHS.AUTH.REFRESH,
  API_PATHS.AUTH.LOGOUT,
  API_PATHS.AUTH.CHANGE_PASSWORD,
  API_PATHS.AUTH.FORGOT_PASSWORD,
  API_PATHS.AUTH.RESET_PASSWORD,
];

function shouldSkipRefresh(url?: string): boolean {
  if (!url) return false;
  return AUTH_SKIP_REFRESH_PATHS.some((path) => url.includes(path));
}

// ─── Axios Client Factory ────────────────────────────────
interface RetryableConfig extends InternalAxiosRequestConfig {
  _retry?: boolean;
}

interface QueueEntry {
  resolve: (token: string) => void;
  reject: (error: unknown) => void;
}

export function createApiClient(baseURL: string = API_BASE_URL): AxiosInstance {
  const instance = axios.create({
    baseURL,
    timeout: 15_000,
    headers: {
      'Content-Type': 'application/json',
    },
  });

  let isRefreshing = false;
  let pendingQueue: QueueEntry[] = [];

  const flushQueue = (error: unknown, newToken: string | null) => {
    const queue = pendingQueue;
    pendingQueue = [];
    for (const entry of queue) {
      if (error || !newToken) {
        entry.reject(error ?? new Error('Token refresh failed'));
      } else {
        entry.resolve(newToken);
      }
    }
  };

  instance.interceptors.request.use((config) => {
    const token = accessToken;
    if (token && !config.headers.Authorization) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  });

  instance.interceptors.response.use(
    (response) => response,
    async (error: AxiosError) => {
      const originalRequest = error.config as RetryableConfig | undefined;
      const status = error.response?.status;

      if (
        status !== 401 ||
        !originalRequest ||
        originalRequest._retry ||
        shouldSkipRefresh(originalRequest.url)
      ) {
        return Promise.reject(error);
      }

      const refreshToken = getStoredRefreshToken();
      if (!refreshToken) {
        clearSessionTokens();
        onAuthFailure?.();
        return Promise.reject(error);
      }

      if (isRefreshing) {
        return new Promise<string>((resolve, reject) => {
          pendingQueue.push({ resolve, reject });
        }).then((newToken) => {
          originalRequest._retry = true;
          originalRequest.headers.Authorization = `Bearer ${newToken}`;
          return instance(originalRequest);
        });
      }

      originalRequest._retry = true;
      isRefreshing = true;

      try {
        // Use a bare request on the same baseURL/adapter so interceptor cannot loop
        const refreshResponse = await axios.post<RefreshResponse>(
          `${baseURL}${API_PATHS.AUTH.REFRESH}`,
          { refresh_token: refreshToken },
          {
            adapter: instance.defaults.adapter,
            timeout: 15_000,
            headers: { 'Content-Type': 'application/json' },
          },
        );

        const nextAccess = refreshResponse.data.access_token;
        const nextRefresh = refreshResponse.data.refresh_token;
        if (!nextAccess || !nextRefresh) {
          throw new Error('Phản hồi làm mới phiên không hợp lệ.');
        }

        setSessionTokens(nextAccess, nextRefresh);
        flushQueue(null, nextAccess);

        originalRequest.headers.Authorization = `Bearer ${nextAccess}`;
        return instance(originalRequest);
      } catch (refreshError) {
        clearSessionTokens();
        flushQueue(refreshError, null);
        onAuthFailure?.();
        return Promise.reject(refreshError);
      } finally {
        isRefreshing = false;
      }
    },
  );

  return instance;
}

export const apiClient = createApiClient();
