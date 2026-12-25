export class ApiClientError extends Error {
  public readonly status: number;
  public readonly code: string;

  constructor(status: number, message: string, code: string = 'API_ERROR') {
    super(message);
    this.name = 'ApiClientError';
    this.status = status;
    this.code = code;
  }
}

const LEGACY_TOKEN_KEYS = ['ai_session_token', 'ai_google_token', 'ai_user_email'];

let volatileSessionToken: string | null = null;

export function setVolatileSessionToken(token: string | null): void {
  volatileSessionToken = token && token.trim() ? token.trim() : null;
}

export function getVolatileSessionToken(): string | null {
  return volatileSessionToken;
}

/**
 * Removes legacy session/OAuth secrets from localStorage so tokens live in HttpOnly cookies or volatile memory.
 */
export function purgeLegacyAuthStorage(): void {
  if (typeof window === 'undefined') return;
  try {
    for (const key of LEGACY_TOKEN_KEYS) {
      window.localStorage.removeItem(key);
    }
  } catch {
    // Ignore storage access errors in restricted contexts
  }
}

export const AUTH_REQUIRED_EVENT = 'bilimora:auth-required';

function getClientLang(): 'ru' | 'mn' | 'en' {
  try {
    const saved = typeof window !== 'undefined' ? window.localStorage.getItem('app_language') : null;
    if (saved === 'mn' || saved === 'en' || saved === 'ru') return saved;
  } catch {
    // Ignore storage read errors
  }
  return 'ru';
}

function pickClientMsg(ru: string, mn: string, en: string): string {
  const l = getClientLang();
  return l === 'mn' ? mn : l === 'en' ? en : ru;
}

export function notifyAuthRequired(message?: string): void {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(
    new CustomEvent(AUTH_REQUIRED_EVENT, {
      detail: {
        message:
          message ||
          pickClientMsg(
            'Войдите в аккаунт, чтобы использовать ИИ-инструменты Bilimora.',
            'Bilimora AI хэрэгслийг ашиглахын тулд бүртгэлээрээ нэвтэрнэ үү.',
            'Sign in to your account to use Bilimora AI tools.'
          ),
      },
    })
  );
}

export interface ApiRequestOptions extends Omit<RequestInit, 'body'> {
  body?: unknown;
  timeoutMs?: number;
  skipAuthPrompt?: boolean;
}

export async function apiFetch<T = any>(
  url: string,
  options: ApiRequestOptions = {}
): Promise<T> {
  const { body, timeoutMs = 45000, headers, signal, skipAuthPrompt, ...rest } = options;
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), timeoutMs);

  const onExternalAbort = () => controller.abort();
  if (signal) {
    if (signal.aborted) {
      controller.abort();
    } else {
      signal.addEventListener('abort', onExternalAbort, { once: true });
    }
  }

  try {
    const mergedHeaders: Record<string, string> = {};
    if (body !== undefined) {
      mergedHeaders['Content-Type'] = 'application/json';
    }
    if (headers) {
      if (headers instanceof Headers) {
        headers.forEach((v, k) => {
          mergedHeaders[k] = v;
        });
      } else if (Array.isArray(headers)) {
        for (const [k, v] of headers) {
          mergedHeaders[k] = v;
        }
      } else {
        Object.assign(mergedHeaders, headers);
      }
    }
    if (
      volatileSessionToken &&
      !mergedHeaders.Authorization &&
      !mergedHeaders.authorization &&
      !mergedHeaders['x-auth-token']
    ) {
      mergedHeaders.Authorization = `Bearer ${volatileSessionToken}`;
    }

    const res = await fetch(url, {
      ...rest,
      credentials: 'include',
      headers: mergedHeaders,
      body: body !== undefined ? JSON.stringify(body) : undefined,
      signal: controller.signal,
    });

    const contentType = res.headers.get('content-type') || '';
    const isJson = contentType.includes('application/json');
    const data = isJson ? await res.json() : await res.text();

    if (!res.ok) {
      const errObj = typeof data === 'object' && data !== null ? (data as Record<string, any>) : {};
      const errMsg = String(
        errObj.message ||
          errObj.error ||
          pickClientMsg(
            `Ошибка сервера (${res.status})`,
            `Серверийн алдаа (${res.status})`,
            `Server error (${res.status})`
          )
      );
      if (res.status === 401) {
        volatileSessionToken = null;
        if (!skipAuthPrompt) {
          notifyAuthRequired(errMsg);
        }
      }
      throw new ApiClientError(res.status, errMsg, String(errObj.code || 'HTTP_ERROR'));
    }

    return data as T;
  } catch (err: any) {
    if (err instanceof ApiClientError) {
      throw err;
    }
    if (err?.name === 'AbortError') {
      throw new ApiClientError(
        408,
        pickClientMsg(
          'Превышено время ожидания ответа от сервера.',
          'Серверээс хариу хүлээх хугацаа дууслаа.',
          'Server request timed out.'
        ),
        'TIMEOUT'
      );
    }
    throw new ApiClientError(
      0,
      pickClientMsg(
        'Нет соединения с сервером. Проверьте подключение и попробуйте снова.',
        'Сервертэй холбогдож чадсангүй. Холболтоо шалгаад дахин оролдоно уу.',
        'Unable to connect to server. Please check your connection and try again.'
      ),
      'NETWORK_ERROR'
    );
  } finally {
    window.clearTimeout(timer);
    if (signal) {
      signal.removeEventListener('abort', onExternalAbort);
    }
  }
}

export const AUTH_REQUEST_TIMEOUT_MS = 15000;

