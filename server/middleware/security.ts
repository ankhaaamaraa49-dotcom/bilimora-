import type { NextFunction, Request, Response } from 'express';
import { getConfiguredCorsOrigins, isProductionEnv } from '../config/env.ts';
import { sanitizeLogMessage } from '../geminiResilience.ts';

export const SESSION_COOKIE_NAME = 'bilimora_session';

export interface CookieOptions {
  httpOnly?: boolean;
  secure?: boolean;
  sameSite?: 'lax' | 'strict' | 'none';
  maxAgeSeconds?: number;
  path?: string;
}

export function parseCookies(cookieHeader?: string): Record<string, string> {
  const result: Record<string, string> = {};
  if (!cookieHeader) return result;
  const pairs = cookieHeader.split(';');
  for (const pair of pairs) {
    const idx = pair.indexOf('=');
    if (idx <= 0) continue;
    const key = pair.slice(0, idx).trim();
    const val = pair.slice(idx + 1).trim();
    if (!key) continue;
    try {
      result[key] = decodeURIComponent(val);
    } catch {
      result[key] = val;
    }
  }
  return result;
}

function isRequestHttps(req: Request): boolean {
  const proto = String(req.headers['x-forwarded-proto'] || '').toLowerCase();
  if (proto.includes('https')) return true;
  if ((req as any).secure) return true;
  const host = String(req.headers.host || '').toLowerCase();
  return host.endsWith('.run.app');
}

export function appendSetCookie(res: Response, name: string, value: string, opts: CookieOptions = {}): void {
  const parts = [`${name}=${encodeURIComponent(value)}`, `Path=${opts.path || '/'}`];
  if (opts.httpOnly !== false) parts.push('HttpOnly');
  if (opts.maxAgeSeconds !== undefined) parts.push(`Max-Age=${Math.max(0, Math.floor(opts.maxAgeSeconds))}`);
  const sameSite = opts.sameSite || (opts.secure ? 'none' : 'lax');
  parts.push(`SameSite=${sameSite === 'none' ? 'None' : sameSite === 'strict' ? 'Strict' : 'Lax'}`);
  if (opts.secure) {
    parts.push('Secure');
    if (sameSite === 'none') {
      parts.push('Partitioned');
    }
  }

  const prev = res.getHeader('Set-Cookie');
  const serialized = parts.join('; ');
  if (!prev) {
    res.setHeader('Set-Cookie', serialized);
  } else if (Array.isArray(prev)) {
    res.setHeader('Set-Cookie', [...prev, serialized]);
  } else {
    res.setHeader('Set-Cookie', [String(prev), serialized]);
  }
}

export function setSessionCookie(req: Request, res: Response, token: string): void {
  const secure = isRequestHttps(req) || isProductionEnv();
  appendSetCookie(res, SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    secure,
    sameSite: secure ? 'none' : 'lax',
    maxAgeSeconds: 7 * 24 * 60 * 60,
    path: '/',
  });
}

export function clearSessionCookie(req: Request, res: Response): void {
  const secure = isRequestHttps(req) || isProductionEnv();
  appendSetCookie(res, SESSION_COOKIE_NAME, '', {
    httpOnly: true,
    secure,
    sameSite: secure ? 'none' : 'lax',
    maxAgeSeconds: 0,
    path: '/',
  });
}

export function isOriginAllowed(origin: string | undefined, hostHeader?: string): boolean {
  if (!origin) return true;
  let parsed: URL;
  try {
    parsed = new URL(origin);
  } catch {
    return false;
  }

  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    return false;
  }

  // Same host match
  if (hostHeader && parsed.host.toLowerCase() === hostHeader.toLowerCase()) {
    return true;
  }

  // Explicit configured allowlist
  const configured = getConfiguredCorsOrigins();
  if (configured.includes(origin) || configured.includes(parsed.origin)) {
    return true;
  }

  // Local dev hosts
  const hostname = parsed.hostname.toLowerCase();
  if (hostname === 'localhost' || hostname === '127.0.0.1' || hostname === '0.0.0.0') {
    return true;
  }

  // Cloud Run preview domains used by this applet
  if (parsed.protocol === 'https:' && hostname.endsWith('.run.app')) {
    return true;
  }

  return false;
}

export function securityHeadersMiddleware(req: Request, res: Response, next: NextFunction): void {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('X-XSS-Protection', '0');
  res.setHeader('Permissions-Policy', 'camera=(self), microphone=(self), geolocation=()');
  res.setHeader(
    'Content-Security-Policy',
    "default-src 'self' https: data: blob:; script-src 'self' 'unsafe-inline' 'unsafe-eval' https:; style-src 'self' 'unsafe-inline' https:; img-src 'self' data: blob: https:; font-src 'self' data: https:; connect-src 'self' https: wss:; frame-ancestors *;"
  );
  // Intentionally avoid X-Frame-Options: DENY so AI Studio preview iFrame renders cleanly.
  if (isRequestHttps(req)) {
    res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
  }
  next();
}

export function corsMiddleware(req: Request, res: Response, next: NextFunction): void {
  const origin = req.headers.origin;
  const host = req.headers.host;

  if (origin && isOriginAllowed(origin, host)) {
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Vary', 'Origin');
    res.setHeader('Access-Control-Allow-Credentials', 'true');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, PATCH, DELETE, OPTIONS');
    res.setHeader(
      'Access-Control-Allow-Headers',
      'Content-Type, Authorization, x-auth-token, x-google-token'
    );
  } else if (origin) {
    if (req.method === 'OPTIONS') {
      res.status(403).json({ error: 'Origin not allowed by CORS policy' });
      return;
    }
  }

  if (req.method === 'OPTIONS') {
    res.status(204).end();
    return;
  }
  next();
}

/**
 * Validates Origin/Referer and Sec-Fetch-Site on state-changing requests under /api/*.
 */
export function csrfProtectionMiddleware(req: Request, res: Response, next: NextFunction): void {
  if (req.method === 'GET' || req.method === 'HEAD' || req.method === 'OPTIONS') {
    next();
    return;
  }

  const origin = req.headers.origin;
  const host = req.headers.host;

  if (origin && !isOriginAllowed(origin, host)) {
    res.status(403).json({ error: 'Запрос отклонён политикой безопасности (Origin mismatch)' });
    return;
  }

  const referer = req.headers.referer;
  if (!origin && referer && !isOriginAllowed(referer, host)) {
    res.status(403).json({ error: 'Запрос отклонён политикой безопасности (Referer mismatch)' });
    return;
  }

  const secFetchSite = String(req.headers['sec-fetch-site'] || '').toLowerCase();
  const hasExplicitBearer = Boolean(req.headers.authorization || req.headers['x-auth-token']);
  const cookies = parseCookies(req.headers.cookie);
  if (cookies[SESSION_COOKIE_NAME] && !hasExplicitBearer && secFetchSite === 'cross-site') {
    res.status(403).json({ error: 'Межсайтовые изменяющие запросы запрещены (CSRF protection)' });
    return;
  }

  next();
}

interface RateBucket {
  timestamps: number[];
}

export function createRateLimiter(options: {
  windowMs: number;
  max: number;
  message?: string;
  keyGenerator?: (req: Request) => string;
}) {
  const buckets = new Map<string, RateBucket>();

  const cleanup = setInterval(() => {
    const cutoff = Date.now() - options.windowMs;
    for (const [key, bucket] of buckets.entries()) {
      bucket.timestamps = bucket.timestamps.filter((t) => t > cutoff);
      if (bucket.timestamps.length === 0) {
        buckets.delete(key);
      }
    }
  }, Math.max(options.windowMs, 60_000));
  cleanup.unref();

  return (req: Request, res: Response, next: NextFunction): void => {
    const key = options.keyGenerator
      ? options.keyGenerator(req)
      : req.ip || String(req.headers['x-forwarded-for'] || 'unknown');
    const now = Date.now();
    const cutoff = now - options.windowMs;

    const bucket = buckets.get(key) || { timestamps: [] };
    bucket.timestamps = bucket.timestamps.filter((t) => t > cutoff);

    if (bucket.timestamps.length >= options.max) {
      const oldest = bucket.timestamps[0] || now;
      const retryAfterSec = Math.max(1, Math.ceil((oldest + options.windowMs - now) / 1000));
      res.setHeader('Retry-After', String(retryAfterSec));
      res.setHeader('X-RateLimit-Remaining', '0');
      res.status(429).json({
        error: options.message || 'Слишком много запросов. Пожалуйста, подождите немного.',
        code: 'RATE_LIMIT_EXCEEDED',
        retryAfter: retryAfterSec,
      });
      return;
    }

    bucket.timestamps.push(now);
    buckets.set(key, bucket);
    res.setHeader('X-RateLimit-Remaining', String(Math.max(0, options.max - bucket.timestamps.length)));
    next();
  };
}

export class HttpError extends Error {
  public readonly status: number;
  public readonly code: string;
  public readonly details?: unknown;

  constructor(status: number, message: string, code: string = 'BAD_REQUEST', details?: unknown) {
    super(message);
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

export function globalErrorHandler(
  err: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction
): void {
  if (err instanceof HttpError) {
    res.status(err.status).json({
      error: err.message,
      code: err.code,
      ...(err.details ? { details: err.details } : {}),
    });
    return;
  }

  const rawMsg = err instanceof Error ? err.message : String(err || 'Internal Server Error');
  console.error('[API Error]', sanitizeLogMessage(rawMsg));

  if ((err as any)?.type === 'entity.too.large') {
    res.status(413).json({
      error: 'Размер тела запроса превышает допустимый лимит.',
      code: 'PAYLOAD_TOO_LARGE',
    });
    return;
  }

  if ((err as any)?.type === 'entity.parse.failed') {
    res.status(400).json({
      error: 'Некорректный JSON в теле запроса.',
      code: 'INVALID_JSON',
    });
    return;
  }

  res.status(500).json({
    error: 'Внутренняя ошибка сервера. Попробуйте ещё раз позже.',
    code: 'INTERNAL_ERROR',
  });
}
