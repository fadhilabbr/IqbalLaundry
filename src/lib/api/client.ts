import { ApiEnvelope, PaginationMeta } from '@/types';

const RAW_API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8080';
export const API_BASE_URL = `${RAW_API_URL.replace(/\/+$/, '')}/api/v1`;

export interface ApiErrorDetail {
  field: string;
  message: string;
}

export class ApiError extends Error {
  status: number;
  code: string;
  details?: ApiErrorDetail[];

  constructor(
    message: string,
    status = 500,
    code = 'INTERNAL_SERVER_ERROR',
    details?: ApiErrorDetail[]
  ) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

export interface ApiResult<T> {
  data: T;
  message: string;
  meta?: {
    pagination?: PaginationMeta;
  };
}

type UnauthorizedHandler = () => void;

let unauthorizedHandler: UnauthorizedHandler | null = null;
let refreshPromise: Promise<boolean> | null = null;

export function setUnauthorizedHandler(handler: UnauthorizedHandler | null): void {
  unauthorizedHandler = handler;
}

const SKIP_REFRESH_PATHS = new Set([
  '/auth/login',
  '/auth/register',
  '/auth/refresh',
  '/auth/logout',
]);

async function executeRefresh(): Promise<boolean> {
  if (!refreshPromise) {
    refreshPromise = (async () => {
      try {
        const res = await fetch(`${API_BASE_URL}/auth/refresh`, {
          method: 'POST',
          credentials: 'include',
          cache: 'no-store',
        });
        return res.ok;
      } catch {
        return false;
      } finally {
        refreshPromise = null;
      }
    })();
  }
  return refreshPromise;
}

export function buildQueryString(
  params: Record<string, string | number | boolean | undefined | null>
): string {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== null && value !== '') {
      search.set(key, String(value));
    }
  }
  const qs = search.toString();
  return qs ? `?${qs}` : '';
}

interface InternalFetchOptions extends RequestInit {
  _retried?: boolean;
  skipAuthRefresh?: boolean;
}

export async function apiFetch<T>(
  path: string,
  init: InternalFetchOptions = {}
): Promise<ApiResult<T>> {
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  const url = `${API_BASE_URL}${normalizedPath}`;
  const { _retried = false, skipAuthRefresh = false, headers: customHeaders, body, ...rest } = init;

  const headers = new Headers(customHeaders);
  const isFormData = typeof FormData !== 'undefined' && body instanceof FormData;
  if (!isFormData && body !== undefined && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  let response: Response;
  try {
    response = await fetch(url, {
      ...rest,
      body,
      headers,
      credentials: 'include',
      cache: 'no-store',
    });
  } catch {
    throw new ApiError(
      'Tidak dapat terhubung ke server backend. Pastikan server API sedang berjalan.',
      0,
      'NETWORK_ERROR'
    );
  }

  const basePathOnly = normalizedPath.split('?')[0];
  if (
    response.status === 401 &&
    !_retried &&
    !skipAuthRefresh &&
    !SKIP_REFRESH_PATHS.has(basePathOnly)
  ) {
    const refreshed = await executeRefresh();
    if (refreshed) {
      return apiFetch<T>(normalizedPath, {
        ...init,
        _retried: true,
      });
    }
    unauthorizedHandler?.();
  }

  let parsed: Partial<ApiEnvelope<T>> | null = null;
  const contentType = response.headers.get('content-type') || '';
  if (contentType.includes('application/json')) {
    try {
      parsed = (await response.json()) as Partial<ApiEnvelope<T>>;
    } catch {
      parsed = null;
    }
  }

  if (!response.ok || (parsed && parsed.success === false)) {
    const errorCode =
      parsed?.error?.code ||
      (response.status === 401
        ? 'UNAUTHORIZED'
        : response.status === 403
        ? 'FORBIDDEN'
        : response.status === 404
        ? 'NOT_FOUND'
        : response.status === 409
        ? 'CONFLICT'
        : 'INTERNAL_SERVER_ERROR');

    const errorMessage =
      parsed?.message ||
      (response.status === 401
        ? 'Sesi login tidak valid atau telah berakhir.'
        : response.status === 403
        ? 'Anda tidak memiliki hak akses untuk tindakan ini.'
        : response.status === 404
        ? 'Data yang diminta tidak ditemukan.'
        : `Permintaan gagal (HTTP ${response.status}).`);

    throw new ApiError(errorMessage, response.status, errorCode, parsed?.error?.details);
  }

  if (!parsed) {
    return {
      data: null as T,
      message: 'Operasi berhasil dieksekusi',
    };
  }

  return {
    data: (parsed.data ?? null) as T,
    message: parsed.message || 'Operasi berhasil dieksekusi',
    meta: parsed.meta,
  };
}
