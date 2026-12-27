import type { ApiResult, ApiUser, AuthResult, Tokens } from './types';

export const API_BASE = (process.env.NEXT_PUBLIC_API_BASE_URL || 'http://localhost:5000/api/v1').replace(/\/$/, '');

export const API_ORIGIN = API_BASE.replace(/\/api\/v1\/?$/, '');

const STORAGE_KEY = 'hfs_admin_auth';
export const AUTH_CHANGED_EVENT = 'hfs-auth-changed';

export interface StoredAuth {
  user: ApiUser;
  tokens: Tokens;
}

export class ApiError extends Error {
  status: number;
  errors?: unknown;
  constructor(message: string, status: number, errors?: unknown) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.errors = errors;
  }
}

export function getStoredAuth(): StoredAuth | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as StoredAuth;
    if (!parsed?.tokens?.accessToken || !parsed?.user) return null;
    return parsed;
  } catch {
    return null;
  }
}

function dispatchAuthChanged() {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(AUTH_CHANGED_EVENT));
  }
}

export function setStoredAuth(auth: StoredAuth) {
  if (typeof window === 'undefined') return;
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(auth));
  dispatchAuthChanged();
}

export function clearStoredAuth() {
  if (typeof window === 'undefined') return;
  window.localStorage.removeItem(STORAGE_KEY);
  dispatchAuthChanged();
}

let refreshPromise: Promise<string | null> | null = null;

async function refreshOnce(): Promise<string | null> {
  if (refreshPromise) return refreshPromise;
  refreshPromise = (async () => {
    const stored = getStoredAuth();
    if (!stored?.tokens?.refreshToken) return null;
    try {
      const res = await fetch(`${API_BASE}/auth/refresh`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ refreshToken: stored.tokens.refreshToken }),
      });
      const payload = await res.json().catch(() => null);
      if (!res.ok || !payload?.success) {
        clearStoredAuth();
        return null;
      }
      const data = payload.data as AuthResult;
      setStoredAuth({ user: data.user, tokens: data.tokens });
      return data.tokens.accessToken;
    } catch {
      clearStoredAuth();
      return null;
    } finally {
      refreshPromise = null;
    }
  })();
  return refreshPromise;
}

type QueryValue = string | number | boolean | undefined | null;

interface RequestOptions {
  method?: 'GET' | 'POST' | 'PATCH' | 'PUT' | 'DELETE';
  body?: unknown;
  query?: Record<string, QueryValue>;
  auth?: boolean;
}

function buildUrl(path: string, query?: Record<string, QueryValue>) {
  const url = new URL(`${API_BASE}${path.startsWith('/') ? path : `/${path}`}`);
  if (query) {
    for (const [key, value] of Object.entries(query)) {
      if (value === undefined || value === null || value === '') continue;
      url.searchParams.set(key, String(value));
    }
  }
  return url.toString();
}

async function doRequest<T>(
  path: string,
  options: RequestOptions,
  tokenOverride?: string | null,
  retry = true,
): Promise<ApiResult<T>> {
  const auth = options.auth !== false;
  const stored = getStoredAuth();
  const token = tokenOverride ?? (auth ? stored?.tokens?.accessToken : undefined);

  let res: Response;
  try {
    res = await fetch(buildUrl(path, options.query), {
      method: options.method || 'GET',
      headers: {
        ...(options.body !== undefined ? { 'Content-Type': 'application/json' } : {}),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
    });
  } catch {
    throw new ApiError(`Could not reach the API at ${API_ORIGIN}. Is the backend running?`, 0);
  }

  const payload = await res.json().catch(() => null);

  if (res.status === 401 && auth && retry && stored?.tokens?.refreshToken && !path.includes('/auth/refresh')) {
    const newToken = await refreshOnce();
    if (newToken) {
      return doRequest<T>(path, options, newToken, false);
    }
    if (typeof window !== 'undefined' && window.location.pathname !== '/login') {
      window.location.href = '/login';
    }
  }

  if (!res.ok || !payload?.success) {
    throw new ApiError(
      payload?.message || `Request failed (${res.status})`,
      res.status,
      payload?.errors,
    );
  }

  return { data: payload.data as T, message: payload.message, meta: payload.meta };
}

export async function apiRequest<T>(path: string, options: RequestOptions = {}): Promise<ApiResult<T>> {
  return doRequest<T>(path, options);
}

export async function apiGet<T>(path: string, query?: Record<string, QueryValue>) {
  const res = await apiRequest<T>(path, { query });
  return res.data;
}

export async function apiPost<T>(path: string, body?: unknown) {
  const res = await apiRequest<T>(path, { method: 'POST', body });
  return res.data;
}

export async function apiPatch<T>(path: string, body?: unknown) {
  const res = await apiRequest<T>(path, { method: 'PATCH', body });
  return res.data;
}

export async function apiPut<T>(path: string, body?: unknown) {
  const res = await apiRequest<T>(path, { method: 'PUT', body });
  return res.data;
}

export async function apiDelete<T>(path: string) {
  const res = await apiRequest<T>(path, { method: 'DELETE' });
  return res.data;
}

export async function uploadImages(files: File[]): Promise<string[]> {
  const stored = getStoredAuth();
  const form = new FormData();
  for (const file of files) form.append('images', file);
  let res: Response;
  try {
    res = await fetch(`${API_BASE}/uploads`, {
      method: 'POST',
      headers: stored?.tokens?.accessToken
        ? { Authorization: `Bearer ${stored.tokens.accessToken}` }
        : undefined,
      body: form,
    });
  } catch {
    throw new ApiError(`Could not reach the API at ${API_ORIGIN}. Is the backend running?`, 0);
  }
  const payload = await res.json().catch(() => null);
  if (!res.ok || !payload?.success) {
    throw new ApiError(
      payload?.message || `Upload failed (${res.status}).`,
      res.status,
      payload?.errors,
    );
  }
  const filesData = payload?.data?.files;
  if (!Array.isArray(filesData)) return [];
  return filesData
    .map((f: Record<string, unknown>) => String(f.absolute_url || f.url || ''))
    .filter(Boolean);
}

export async function loginRequest(email: string, password: string) {
  const res = await apiRequest<AuthResult>('/auth/login', {
    method: 'POST',
    body: { email, password },
    auth: false,
  });
  return res.data;
}

export async function logoutRequest() {
  const stored = getStoredAuth();
  try {
    if (stored?.tokens?.refreshToken) {
      await apiRequest('/auth/logout', {
        method: 'POST',
        body: { refreshToken: stored.tokens.refreshToken },
      });
    }
  } catch {
    // Ignore network/logout errors; local session is cleared regardless.
  } finally {
    clearStoredAuth();
  }
}
