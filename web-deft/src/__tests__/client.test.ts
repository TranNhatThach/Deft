import axios, { type AxiosAdapter, type AxiosResponse, type InternalAxiosRequestConfig } from 'axios';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { API_PATHS } from '@shared/types';
import {
  clearSessionTokens,
  createApiClient,
  getAccessToken,
  registerAuthFailureHandler,
  setSessionTokens,
} from '@/api/client';
import { getStoredRefreshToken } from '@/utils/storage';

function makeResponse(
  config: InternalAxiosRequestConfig,
  status: number,
  data: unknown,
): AxiosResponse {
  return {
    data,
    status,
    statusText: status === 200 ? 'OK' : 'Error',
    headers: {},
    config,
  };
}

function makeHttpError(config: InternalAxiosRequestConfig, status: number, data: unknown = {}) {
  return new axios.AxiosError(
    `Request failed with status code ${status}`,
    'ERR_BAD_REQUEST',
    config,
    {},
    makeResponse(config, status, data),
  );
}

describe('API client 401 refresh interceptor', () => {
  beforeEach(() => {
    clearSessionTokens();
    registerAuthFailureHandler(null);
    window.sessionStorage.clear();
  });

  it('happy path: refreshes once on 401 and retries with the new Bearer token', async () => {
    setSessionTokens('expired-access', 'valid-refresh');
    let refreshCalls = 0;
    const seenAuthHeaders: string[] = [];

    const adapter: AxiosAdapter = async (config) => {
      if (config.url?.includes(API_PATHS.AUTH.REFRESH)) {
        refreshCalls += 1;
        return makeResponse(config, 200, {
          access_token: 'fresh-access',
          refresh_token: 'fresh-refresh',
        });
      }
      const auth = String(config.headers.Authorization ?? '');
      seenAuthHeaders.push(auth);
      if (auth === 'Bearer expired-access') {
        throw makeHttpError(config, 401);
      }
      return makeResponse(config, 200, { ok: true });
    };

    const client = createApiClient('');
    client.defaults.adapter = adapter;

    const res = await client.get<{ ok: boolean }>(API_PATHS.USERS.ME);
    expect(res.data).toEqual({ ok: true });
    expect(refreshCalls).toBe(1);
    expect(seenAuthHeaders).toEqual(['Bearer expired-access', 'Bearer fresh-access']);
    expect(getAccessToken()).toBe('fresh-access');
    expect(getStoredRefreshToken()).toBe('fresh-refresh');
  });

  it('negative: failed refresh clears tokens and triggers onAuthFailure once', async () => {
    setSessionTokens('expired-access', 'revoked-refresh');
    const onFailure = vi.fn();
    registerAuthFailureHandler(onFailure);

    const adapter: AxiosAdapter = async (config) => {
      if (config.url?.includes(API_PATHS.AUTH.REFRESH)) {
        throw makeHttpError(config, 401, { message: 'Refresh revoked' });
      }
      throw makeHttpError(config, 401);
    };

    const client = createApiClient('');
    client.defaults.adapter = adapter;

    await expect(client.get(API_PATHS.USERS.ME)).rejects.toThrow();
    expect(getAccessToken()).toBeNull();
    expect(getStoredRefreshToken()).toBeNull();
    expect(onFailure).toHaveBeenCalledTimes(1);
  });

  it('negative: 401 on /auth/login never triggers /auth/refresh', async () => {
    setSessionTokens(null, 'some-refresh');
    let refreshCalls = 0;

    const adapter: AxiosAdapter = async (config) => {
      if (config.url?.includes(API_PATHS.AUTH.REFRESH)) {
        refreshCalls += 1;
      }
      throw makeHttpError(config, 401, { message: 'Sai mật khẩu' });
    };

    const client = createApiClient('');
    client.defaults.adapter = adapter;

    await expect(
      client.post(API_PATHS.AUTH.LOGIN, { email: 'a@b.com', password: 'wrong' }),
    ).rejects.toThrow();
    expect(refreshCalls).toBe(0);
  });

  it('negative/boundary: concurrent 401s share a single refresh call and both retry', async () => {
    setSessionTokens('expired-access', 'valid-refresh');
    let refreshCalls = 0;

    const adapter: AxiosAdapter = async (config) => {
      if (config.url?.includes(API_PATHS.AUTH.REFRESH)) {
        refreshCalls += 1;
        await new Promise((resolve) => setTimeout(resolve, 20));
        return makeResponse(config, 200, {
          access_token: 'shared-access',
          refresh_token: 'shared-refresh',
        });
      }
      const auth = String(config.headers.Authorization ?? '');
      if (auth === 'Bearer expired-access') {
        throw makeHttpError(config, 401);
      }
      return makeResponse(config, 200, { url: config.url });
    };

    const client = createApiClient('');
    client.defaults.adapter = adapter;

    const [a, b] = await Promise.all([
      client.get<{ url: string }>(API_PATHS.USERS.ME),
      client.get<{ url: string }>(API_PATHS.CATEGORIES.BASE),
    ]);

    expect(refreshCalls).toBe(1);
    expect(a.data.url).toBe(API_PATHS.USERS.ME);
    expect(b.data.url).toBe(API_PATHS.CATEGORIES.BASE);
  });

  it('negative: 401 with no refresh token fails immediately without refresh request', async () => {
    const onFailure = vi.fn();
    registerAuthFailureHandler(onFailure);
    let refreshCalls = 0;

    const adapter: AxiosAdapter = async (config) => {
      if (config.url?.includes(API_PATHS.AUTH.REFRESH)) {
        refreshCalls += 1;
      }
      throw makeHttpError(config, 401);
    };

    const client = createApiClient('');
    client.defaults.adapter = adapter;

    await expect(client.get(API_PATHS.USERS.ME)).rejects.toThrow();
    expect(refreshCalls).toBe(0);
    expect(onFailure).toHaveBeenCalledTimes(1);
  });

  it('negative: 401 on /auth/change-password never triggers /auth/refresh or logout', async () => {
    setSessionTokens('valid-access', 'valid-refresh');
    const onFailure = vi.fn();
    registerAuthFailureHandler(onFailure);
    let refreshCalls = 0;

    const adapter: AxiosAdapter = async (config) => {
      if (config.url?.includes(API_PATHS.AUTH.REFRESH)) {
        refreshCalls += 1;
      }
      throw makeHttpError(config, 401, { message: 'Mật khẩu hiện tại không đúng' });
    };

    const client = createApiClient('');
    client.defaults.adapter = adapter;

    await expect(
      client.post(API_PATHS.AUTH.CHANGE_PASSWORD, {
        current_password: 'WrongPassword1!',
        new_password: 'NewStrongPassword2@',
      }),
    ).rejects.toThrow();
    expect(refreshCalls).toBe(0);
    expect(onFailure).not.toHaveBeenCalled();
  });

  it('negative: 401 on /auth/forgot-password and /auth/reset-password never triggers /auth/refresh', async () => {
    setSessionTokens(null, 'stale-refresh');
    const onFailure = vi.fn();
    registerAuthFailureHandler(onFailure);
    let refreshCalls = 0;

    const adapter: AxiosAdapter = async (config) => {
      if (config.url?.includes(API_PATHS.AUTH.REFRESH)) {
        refreshCalls += 1;
      }
      throw makeHttpError(config, 401, { message: 'Token đặt lại mật khẩu không hợp lệ' });
    };

    const client = createApiClient('');
    client.defaults.adapter = adapter;

    await expect(
      client.post(API_PATHS.AUTH.RESET_PASSWORD, { token: 'bad', new_password: 'NewStrong1!' }),
    ).rejects.toThrow();
    await expect(
      client.post(API_PATHS.AUTH.FORGOT_PASSWORD, { email: 'a@b.com' }),
    ).rejects.toThrow();
    expect(refreshCalls).toBe(0);
    expect(onFailure).not.toHaveBeenCalled();
  });
});
