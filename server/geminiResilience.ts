/**
 * Resilient Gemini API invocation layer for Bilimora
 * Handles rate limits (429 RESOURCE_EXHAUSTED), timeouts (TIMEOUT_EXCEEDED),
 * transient unavailability (503/504), and exponential backoff.
 */

export class GeminiQuotaExceededError extends Error {
  public readonly status = 429;
  public readonly code = 'AI_QUOTA_EXCEEDED';
  public readonly retryAfterSeconds?: number;

  constructor(message: string = 'Лимит ИИ временно исчерпан. Попробуйте позже.', retryAfterSeconds?: number) {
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
    .replace(/(?:key|token|secret|apiKey)=([^&\s]+)/gi, '$1=[REDACTED]')
    .replace(/(?:Bearer\s+)[A-Za-z0-9-_.]+/gi, 'Bearer [REDACTED_TOKEN]');
}

/**
 * Classifies an error into Quota Exceeded, Unavailable / Timeout, or Generic.
 */
export function classifyGeminiError(err: any): {
  isQuota: boolean;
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

  // Timeout detection
  const isTimeout =
    lowerMsg.includes('timeout') ||
    lowerMsg.includes('timed out') ||
    lowerMsg.includes('deadline_exceeded') ||
    lowerMsg.includes('etimedout');

  // Transient unavailability (503, 504, 502, network drops)
  const isUnavailable =
    status === 503 ||
    status === 504 ||
    status === 502 ||
    lowerMsg.includes('unavailable') ||
    lowerMsg.includes('econnreset') ||
    lowerMsg.includes('socket hang up') ||
    isTimeout;

  return {
    isQuota,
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

      if (attempt > maxRetries || (!classification.isUnavailable && !classification.isTimeout && !classification.isQuota)) {
        console.warn(
          `[Gemini Resilience] ${operationName} attempt ${attempt}/${maxRetries + 1} failed: ${classification.message}`
        );
      } else {
        console.info(
          `[Gemini Resilience] ${operationName} retry ${attempt}/${maxRetries + 1} scheduled (${classification.isTimeout ? 'slow response' : 'transient error'})`
        );
      }

      // 1. Quota Exceeded (429)
      if (classification.isQuota) {
        // If a very short Retry-After is specified (<= 3 seconds) and we haven't retried yet
        if (
          classification.retryAfterSeconds &&
          classification.retryAfterSeconds <= 3 &&
          attempt <= maxRetries
        ) {
          const waitTime = classification.retryAfterSeconds * 1000 + 200;
          console.info(`[Gemini Resilience] Quota burst delay: waiting ${waitTime}ms per Retry-After header...`);
          await sleep(waitTime);
          continue;
        }

        // Quota is exhausted - DO NOT waste attempts in a tight loop. Fail fast with clear user-facing error!
        throw new GeminiQuotaExceededError(
          'Лимит ИИ временно исчерпан. Пожалуйста, подождите или проверьте квоту аккаунта.',
          classification.retryAfterSeconds
        );
      }

      // 2. Transient unavailability or Timeout
      if (classification.isUnavailable || classification.isTimeout) {
        if (attempt <= maxRetries) {
          // Exponential backoff with random jitter (e.g. 1000ms, 2000ms + jitter)
          const backoff = Math.min(1000 * Math.pow(2, attempt - 1), 4000);
          const jitter = Math.floor(Math.random() * 350);
          const totalWait = backoff + jitter;
          console.info(`[Gemini Resilience] Transient error. Backoff retry in ${totalWait}ms...`);
          await sleep(totalWait);
          continue;
        }

        throw new GeminiUnavailableError(
          classification.isTimeout
            ? 'ИИ превысил время ожидания ответа. Попробуйте сформулировать запрос более конкретно.'
            : 'ИИ временно недоступен. Попробуйте повторить запрос через несколько секунд.'
        );
      }

      // Non-transient fatal error (e.g. invalid arguments, unrecoverable prompt error)
      throw rawError;
    }
  }

  throw new GeminiUnavailableError('ИИ временно не отвечает после нескольких попыток. Попробуйте позже.');
}
