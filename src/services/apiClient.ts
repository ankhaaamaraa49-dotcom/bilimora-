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
const inFlightGetRequests = new Map<string, Promise<unknown>>();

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
  retries?: number;
}

function delayWithAbort(ms: number, signal?: AbortSignal | null): Promise<void> {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) {
      reject(new DOMException('Aborted', 'AbortError'));
      return;
    }
    const timer = window.setTimeout(() => {
      signal?.removeEventListener('abort', onAbort);
      resolve();
    }, ms);
    function onAbort() {
      window.clearTimeout(timer);
      reject(new DOMException('Aborted', 'AbortError'));
    }
    signal?.addEventListener('abort', onAbort, { once: true });
  });
}

function parseRetryAfterMs(res: Response, attempt: number): number {
  const header = res.headers.get('retry-after');
  if (header) {
    const numeric = Number(header);
    if (Number.isFinite(numeric) && numeric > 0) {
      return Math.min(6000, Math.max(400, numeric * 1000));
    }
  }
  return Math.min(5000, 900 * Math.pow(2, attempt)) + Math.floor(Math.random() * 250);
}

export async function apiFetch<T = any>(
  url: string,
  options: ApiRequestOptions = {}
): Promise<T> {
  const method = String(options.method || 'GET').toUpperCase();
  const isIdempotentRead = method === 'GET' || method === 'HEAD';
  const canDedupe = isIdempotentRead && !options.signal && !options.body;
  const dedupeKey = canDedupe ? `${method}:${url}:${volatileSessionToken ? 'auth' : 'anon'}` : null;

  if (dedupeKey && inFlightGetRequests.has(dedupeKey)) {
    return inFlightGetRequests.get(dedupeKey) as Promise<T>;
  }

  const execute = async (): Promise<T> => {
    const {
      body,
      timeoutMs = 45000,
      headers,
      signal,
      skipAuthPrompt,
      retries = isIdempotentRead ? 2 : 0,
      ...rest
    } = options;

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

    let lastErr: unknown;
    for (let attempt = 0; attempt <= retries; attempt++) {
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
        const res = await fetch(url, {
          ...rest,
          method,
          credentials: 'include',
          headers: mergedHeaders,
          body: body !== undefined ? JSON.stringify(body) : undefined,
          signal: controller.signal,
        });

        const contentType = res.headers.get('content-type') || '';
        const isJson = contentType.includes('application/json');
        const data = isJson ? await res.json() : await res.text();

        if (!res.ok) {
          const isTransientProxy =
            isIdempotentRead &&
            attempt < retries &&
            (res.status === 429 || res.status === 502 || res.status === 503 || res.status === 504);

          if (isTransientProxy) {
            await delayWithAbort(parseRetryAfterMs(res, attempt), signal);
            continue;
          }

          const errObj = typeof data === 'object' && data !== null ? (data as Record<string, any>) : {};
          const rawText = typeof data === 'string' ? data.trim() : '';
          const isRateLimit = res.status === 429 || /rate exceeded/i.test(rawText);
          const errMsg = isRateLimit && !errObj.message && !errObj.error
            ? pickClientMsg(
                'Прокси или сервер временно ограничил частоту запросов. Попробуйте через пару секунд.',
                'Хүсэлтийн давтамж түр хязгаарлагдлаа. Хэдэн секундийн дараа дахин оролдоно уу.',
                'Requests were temporarily rate-limited. Please retry in a few seconds.'
              )
            : String(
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
          throw new ApiClientError(
            res.status,
            errMsg,
            isRateLimit ? 'RATE_LIMIT_EXCEEDED' : String(errObj.code || 'HTTP_ERROR')
          );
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
        lastErr = err;
        if (isIdempotentRead && attempt < retries) {
          await delayWithAbort(900 * Math.pow(2, attempt), signal);
          continue;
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

    throw lastErr instanceof Error ? lastErr : new ApiClientError(0, 'Unknown network error', 'NETWORK_ERROR');
  };

  const promise = execute().finally(() => {
    if (dedupeKey) {
      inFlightGetRequests.delete(dedupeKey);
    }
  });

  if (dedupeKey) {
    inFlightGetRequests.set(dedupeKey, promise);
  }
  return promise;
}

export const AUTH_REQUEST_TIMEOUT_MS = 15000;
