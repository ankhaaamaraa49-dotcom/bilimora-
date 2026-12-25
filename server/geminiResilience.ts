import { CircuitBreaker, CircuitBreakerOpenError } from './utils/circuitBreaker.ts';

/**
 * Resilient Gemini API invocation layer for Bilimora
 * Handles rate limits (429 RESOURCE_EXHAUSTED), timeouts (TIMEOUT_EXCEEDED),
 * transient unavailability (503/504), circuit breaking, and exponential backoff.
 */
export const geminiCircuitBreaker = new CircuitBreaker({
  name: 'gemini-api',
  failureThreshold: 5,
  resetTimeoutMs: 30_000,
});

export class GeminiQuotaExceededError extends Error {
  public readonly status = 429;
  public readonly code = 'AI_QUOTA_EXCEEDED';
  public readonly retryAfterSeconds?: number;

  constructor(message: string = 'Сервер сейчас перегружен. Попробуйте повторить запрос чуть позже.', retryAfterSeconds?: number) {
    super(message);
    this.name = 'GeminiQuotaExceededError';
    this.retryAfterSeconds = retryAfterSeconds;
  }
}

export class GeminiUnavailableError extends Error {
  public readonly status = 503;
  public readonly code = 'AI_TEMPORARILY_UNAVAILABLE';

  constructor(message: string = 'ИИ временно не отвечает. Попробуйте ещё раз.') {
    super(message);
    this.name = 'GeminiUnavailableError';
  }
}

/**
 * Sanitizes strings for logging so no API keys, tokens, or credentials leak into logs.
 */
export function sanitizeLogMessage(input: string): string {
  if (!input) return '';
  return input
    .replace(/AIza[0-9A-Za-z-_]{35}/g, '[REDACTED_GEMINI_KEY]')
    .replace(/\bms_(?:live|test)_[A-Za-z0-9_-]{12,}\b/g, '[REDACTED_JUICE_KEY]')
    .replace(/\bre_[0-9A-Za-z_]{16,}\b/g, '[REDACTED_RESEND_KEY]')
    .replace(/\bblma?\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\b/g, '[REDACTED_SIGNED_TOKEN]')
    .replace(
      /(key|token|secret|apiKey|password|pass|verifyToken|resetToken|idToken|code)=([^&\s]+)/gi,
      '$1=[REDACTED]'
    )
    .replace(/(Bearer\s+)[A-Za-z0-9\-_.=]+/gi, '$1[REDACTED_TOKEN]');
}

/**
 * Classifies an error into Quota Exceeded, Unavailable / Timeout, or Generic.
 */
export function classifyGeminiError(err: any): {
  isQuota: boolean;
  isZeroLimitPaidModel: boolean;
  isUnavailable: boolean;
  isTimeout: boolean;
  retryAfterSeconds?: number;
  message: string;
} {
  const status = Number(err?.status || err?.statusCode || err?.error?.code || 0);
  const rawMsg = String(err?.message || err?.error?.message || err || '');
  const lowerMsg = rawMsg.toLowerCase();

  // Extract Retry-After if available in headers or error body
  let retryAfterSeconds: number | undefined;
  const retryHeader = err?.response?.headers?.get?.('retry-after') || err?.headers?.['retry-after'];
  if (retryHeader) {
    const parsed = parseInt(String(retryHeader), 10);
    if (!isNaN(parsed) && parsed > 0) {
      retryAfterSeconds = parsed;
    }
  }

  // Quota / Rate-limit detection
  const isQuota =
    status === 429 ||
    lowerMsg.includes('resource_exhausted') ||
    lowerMsg.includes('quota') ||
    lowerMsg.includes('rate limit') ||
    lowerMsg.includes('429');

  const isZeroLimitPaidModel =
    isQuota && (lowerMsg.includes('limit: 0') || lowerMsg.includes('freetier'));

  // Timeout detection
  const isTimeout =
    lowerMsg.includes('timeout') ||
    lowerMsg.includes('timed out') ||
    lowerMsg.includes('deadline_exceeded') ||
    lowerMsg.includes('etimedout');

  // Transient unavailability (503, 504, 502, network drops)
  const isUnavailable =
    !isQuota &&
    (status === 503 ||
      status === 504 ||
      status === 502 ||
      lowerMsg.includes('unavailable') ||
      lowerMsg.includes('econnreset') ||
      lowerMsg.includes('socket hang up') ||
      isTimeout);

  return {
    isQuota,
    isZeroLimitPaidModel,
    isUnavailable,
    isTimeout,
    retryAfterSeconds,
    message: sanitizeLogMessage(rawMsg),
  };
}

export interface ResilienceOptions {
  operationName?: string;
  timeoutMs?: number;
  maxRetries?: number;
}

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * Executes a Gemini API call with adaptive timeout, exponential backoff,
 * and intelligent rate-limit handling.
 */
export async function executeGeminiWithResilience<T>(
  apiCall: () => Promise<T>,
  options: ResilienceOptions = {}
): Promise<T> {
  try {
    return await geminiCircuitBreaker.execute(
      async () => {
        const {
          operationName = 'Gemini API Call',
          timeoutMs = 45000,
          maxRetries = 2,
        } = options;

        let attempt = 0;

        while (attempt <= maxRetries) {
          attempt++;
          let timerId: NodeJS.Timeout | null = null;

          try {
            const timeoutPromise = new Promise<never>((_, reject) => {
              timerId = setTimeout(() => {
                reject(new Error(`TIMEOUT_EXCEEDED: Operation ${operationName} exceeded ${timeoutMs}ms`));
              }, timeoutMs);
            });

            const result = await Promise.race([apiCall(), timeoutPromise]);
            if (timerId) clearTimeout(timerId);
            return result;
          } catch (rawError: any) {
            if (timerId) clearTimeout(timerId);

            const classification = classifyGeminiError(rawError);

            const willRetryQuota =
              classification.isQuota &&
              !classification.isZeroLimitPaidModel &&
              Boolean(
                classification.retryAfterSeconds &&
                  classification.retryAfterSeconds <= 3 &&
                  attempt <= maxRetries
              );
            const willRetryTransient =
              (classification.isUnavailable || classification.isTimeout) && attempt <= maxRetries;

            if (willRetryQuota || willRetryTransient) {
              console.info(
                `[Gemini Resilience] ${operationName} retry ${attempt}/${maxRetries + 1} scheduled (${
                  classification.isTimeout
                    ? 'slow upstream response'
                    : classification.isQuota
                    ? 'rate burst'
                    : 'upstream busy - recovering'
                })`
              );
            } else if (classification.isZeroLimitPaidModel) {
              console.info(
                `[Gemini Resilience] ${operationName} blocked by free-tier quota limit (limit: 0) — billing-enabled key required.`
              );
            } else {
              console.warn(
                `[Gemini Resilience] ${operationName} failed (attempt ${attempt}/${maxRetries + 1}): ${classification.message}`
              );
            }

            // 1. Quota Exceeded (429)
            if (classification.isQuota) {
              if (willRetryQuota && classification.retryAfterSeconds) {
                const waitTime = classification.retryAfterSeconds * 1000 + 200;
                console.info(`[Gemini Resilience] Quota burst delay: waiting ${waitTime}ms per Retry-After header...`);
                await sleep(waitTime);
                continue;
              }

              throw new GeminiQuotaExceededError(
                classification.isZeroLimitPaidModel
                  ? 'Для создания иллюстраций требуется подключённый платный API-ключ (биллинг Google AI Studio).'
                  : 'Сервер сейчас перегружен. Попробуйте повторить запрос чуть позже.',
                classification.retryAfterSeconds
              );
            }

            // 2. Transient unavailability or Timeout
            if (classification.isUnavailable || classification.isTimeout) {
              if (willRetryTransient) {
                const backoff = Math.min(1000 * Math.pow(2, attempt - 1), 4000);
                const jitter = Math.floor(Math.random() * 350);
                const totalWait = backoff + jitter;
                console.info(`[Gemini Resilience] Upstream temporarily busy. Backoff retry in ${totalWait}ms...`);
                await sleep(totalWait);
                continue;
              }

              throw new GeminiUnavailableError(
                classification.isTimeout
                  ? 'ИИ превысил время ожидания ответа. Попробуйте сформулировать запрос более конкретно.'
                  : 'ИИ временно недоступен. Попробуйте повторить запрос через несколько секунд.'
              );
            }

            throw rawError;
          }
        }

        throw new GeminiUnavailableError('ИИ временно не отвечает после нескольких попыток. Попробуйте позже.');
      },
      {
        shouldCountFailure: (err) => {
          if (err instanceof GeminiQuotaExceededError) return false;
          if (err instanceof GeminiUnavailableError) return true;
          const cls = classifyGeminiError(err);
          return cls.isUnavailable || cls.isTimeout;
        },
      }
    );
  } catch (err) {
    if (err instanceof CircuitBreakerOpenError) {
      throw new GeminiUnavailableError(
        `Сервис ИИ временно переведён в защитный режим восстановления. Повторите через ${err.retryAfterSeconds} сек.`
      );
    }
    throw err;
  }
}
