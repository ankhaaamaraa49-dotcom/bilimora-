import type { NextFunction, Request, Response } from 'express';
import { verifySessionToken } from '../utils/cryptoAuth.ts';
import {
  createGuestSessionWithToken,
  findSessionByUserId,
  sanitizePublicUser,
} from '../quotaService.ts';
import { parseCookies, SESSION_COOKIE_NAME, setSessionCookie } from './security.ts';

export interface AuthContext {
  authenticated: boolean;
  isGuest: boolean;
  userId: string;
  role: 'admin' | 'user';
  email?: string;
  rawToken?: string;
}

declare module 'express-serve-static-core' {
  interface Request {
    auth?: AuthContext;
  }
}

export function extractBearerOrCookieToken(req: Request): string | undefined {
  const authHeader = req.headers.authorization;
  if (typeof authHeader === 'string' && authHeader.trim()) {
    return authHeader.replace(/^Bearer\s+/i, '').trim();
  }
  const headerToken = req.headers['x-auth-token'];
  if (typeof headerToken === 'string' && headerToken.trim()) {
    return headerToken.replace(/^Bearer\s+/i, '').trim();
  }
  const cookies = parseCookies(req.headers.cookie);
  if (cookies[SESSION_COOKIE_NAME]) {
    return cookies[SESSION_COOKIE_NAME];
  }
  return undefined;
}

/**
 * Populates req.auth ONLY from cryptographically signed session tokens.
 * Never trusts x-user-email, query params, or unsigned identifiers.
 */
export function attachAuthContext(req: Request, _res: Response, next: NextFunction): void {
  const rawToken = extractBearerOrCookieToken(req);
  const verified = verifySessionToken(rawToken);

  if (!verified) {
    req.auth = {
      authenticated: false,
      isGuest: true,
      userId: '',
      role: 'user',
    };
    next();
    return;
  }

  const stored = findSessionByUserId(verified.uid);
  const tokenVersionMismatch =
    Boolean(stored) && (verified.tv ?? 1) !== (stored!.tokenVersion ?? 1);
  if (tokenVersionMismatch) {
    req.auth = {
      authenticated: false,
      isGuest: true,
      userId: '',
      role: 'user',
    };
    next();
    return;
  }

  const isGuest = verified.uid.startsWith('g_') || !stored;
  req.auth = {
    authenticated: !isGuest,
    isGuest,
    userId: verified.uid,
    role: stored ? stored.role : verified.role,
    email: stored?.email,
    rawToken,
  };
  next();
}

export function requireAuthenticatedUser(req: Request, res: Response, next: NextFunction): void {
  if (!req.auth?.authenticated || !req.auth.userId) {
    res.status(401).json({
      error: 'Требуется вход в аккаунт для выполнения этого действия.',
      code: 'UNAUTHORIZED',
    });
    return;
  }
  next();
}

/**
 * Allows both signed-in accounts and unauthenticated visitors to use AI learning tools.
 * Visitors receive an isolated, cryptographically signed guest cookie with free-tier rate limits.
 * Account management, ownership-sensitive mutations, and admin endpoints stay behind requireAuthenticatedUser/requireAdminUser.
 */
export function ensureVisitorOrUserSession(req: Request, res: Response, next: NextFunction): void {
  if (req.auth?.userId) {
    next();
    return;
  }
  const { session, token } = createGuestSessionWithToken();
  setSessionCookie(req, res, token);
  req.auth = {
    authenticated: false,
    isGuest: true,
    userId: session.userId,
    role: 'user',
    rawToken: token,
  };
  next();
}

export function requireAdminUser(req: Request, res: Response, next: NextFunction): void {
  if (!req.auth?.authenticated) {
    res.status(401).json({
      error: 'Требуется аутентификация администратора.',
      code: 'UNAUTHORIZED',
    });
    return;
  }
  if (req.auth.role !== 'admin') {
    res.status(403).json({
      error: 'Недостаточно прав доступа (требуется роль администратора).',
      code: 'FORBIDDEN',
    });
    return;
  }
  next();
}

/**
 * Resolves the cognitive/learning profile key with strict IDOR protection:
 * - Authenticated users access ONLY their own profile (matched by email/uid) unless role === 'admin'.
 * - Requests explicitly specifying a different ?userId or body.userId without admin rights receive 403/401.
 * - Unauthenticated visitors without an explicit foreign target receive an isolated signed guest cookie.
 */
export function resolveScopedCognitiveUser(
  req: Request,
  res: Response,
  requestedUserId?: string
): { allowed: true; targetKey: string } | { allowed: false; status: number; error: string } {
  const requested = requestedUserId?.trim().toLowerCase();
  const auth = req.auth;

  // Unauthenticated caller with NO token
  if (!auth || !auth.userId) {
    if (requested) {
      return {
        allowed: false,
        status: 401,
        error: 'Доступ к чужому профилю без авторизации запрещён.',
      };
    }
    const { session, token } = createGuestSessionWithToken();
    setSessionCookie(req, res, token);
    req.auth = {
      authenticated: false,
      isGuest: true,
      userId: session.userId,
      role: 'user',
      rawToken: token,
    };
    return { allowed: true, targetKey: session.userId };
  }

  // Authenticated Admin can inspect or manage requested target or own email
  if (auth.authenticated && auth.role === 'admin') {
    return {
      allowed: true,
      targetKey: requested || auth.email?.toLowerCase() || auth.userId,
    };
  }

  // Own identifiers (either uid or verified session email)
  const ownKeys = new Set(
    [auth.userId.toLowerCase(), auth.email?.toLowerCase()].filter(Boolean) as string[]
  );

  if (requested && !ownKeys.has(requested)) {
    return {
      allowed: false,
      status: auth.authenticated ? 403 : 401,
      error: 'Доступ к профилю другого пользователя запрещён.',
    };
  }

  return {
    allowed: true,
    targetKey: (auth.authenticated && auth.email ? auth.email : auth.userId).toLowerCase(),
  };
}

export function getPublicSessionResponse(req: Request) {
  if (!req.auth?.authenticated || !req.auth.userId) {
    return { authenticated: false, user: null };
  }
  const stored = findSessionByUserId(req.auth.userId);
  if (!stored) {
    return { authenticated: false, user: null };
  }
  return {
    authenticated: true,
    user: sanitizePublicUser(stored),
  };
}
