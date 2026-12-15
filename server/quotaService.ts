import crypto from 'crypto';
import { getAdminEmail, getDataDir } from './config/env.ts';
import { readJsonStore, scheduleJsonStoreWrite, writeJsonStore } from './utils/atomicStore.ts';
import {
  hashPassword,
  signSessionToken,
  verifyAdminEnvSecret,
  verifyPassword,
  verifySessionToken,
} from './utils/cryptoAuth.ts';

export type UserPlan = 'free' | 'pro' | 'ultra';

export type AuthProviderType = 'password' | 'google' | 'otp';

export interface UserSessionData {
  userId: string;
  email: string;
  name: string;
  role: 'admin' | 'user';
  plan: UserPlan;
  passwordHash?: string;
  tokenVersion: number;
  emailVerified: boolean;
  authProviders: AuthProviderType[];
  googleSub?: string;
  subscriptionExpiresAt: number | null; // epoch ms
  requestsToday: number;
  lastDateStr: string; // YYYY-MM-DD
  hasUsedTrial: boolean;
  createdAt: number;
  lastActiveAt: number;
  recentRequestTimes: number[]; // In-memory anti-bot burst limiter
}

export interface QuotaStatus {
  allowed: boolean;
  reason?: string;
  statusCode?: number;
  userPlan: UserPlan;
  requestsRemaining: number;
  maxRequests: number;
  requestsToday: number;
  isAdmin: boolean;
  hasUsedTrial: boolean;
  subscriptionExpiresAt?: string | null;
  canUseTrialProSlides?: boolean;
}

const STORE_FILENAME = '.server_user_store.json';

// Keyed by dataDir so tests switching BILIMORA_DATA_DIR stay strictly isolated from live data
const dirSessions = new Map<string, Map<string, UserSessionData>>();
const MAX_GUEST_SESSIONS = 5000;
const GUEST_SESSION_TTL_MS = 2 * 60 * 60 * 1000;

function pruneGuestSessions(map: Map<string, UserSessionData>, now: number): void {
  let guestCount = 0;
  for (const [id, session] of map.entries()) {
    if (!id.startsWith('g_')) continue;
    if (now - session.lastActiveAt > GUEST_SESSION_TTL_MS) {
      map.delete(id);
    } else {
      guestCount += 1;
    }
  }
  if (guestCount >= MAX_GUEST_SESSIONS) {
    // Evict oldest guest sessions until below cap
    for (const [id] of map.entries()) {
      if (!id.startsWith('g_')) continue;
      map.delete(id);
      guestCount -= 1;
      if (guestCount < Math.floor(MAX_GUEST_SESSIONS * 0.85)) break;
    }
  }
}

function getTodayStr(): string {
  return new Date().toISOString().slice(0, 10);
}

function getSessionMap(): Map<string, UserSessionData> {
  const dir = getDataDir();
  let map = dirSessions.get(dir);
  if (!map) {
    map = new Map<string, UserSessionData>();
    const stored = readJsonStore<unknown[]>(STORE_FILENAME, [], (raw) =>
      Array.isArray(raw) ? raw : null
    );
    for (const item of stored) {
      if (item && typeof item === 'object' && typeof (item as any).userId === 'string') {
        const record = item as UserSessionData;
        map.set(record.userId, {
          userId: record.userId,
          email: String(record.email || ''),
          name: String(record.name || 'Ученик'),
          role: record.role === 'admin' ? 'admin' : 'user',
          plan: record.plan === 'pro' || record.plan === 'ultra' ? record.plan : 'free',
          passwordHash: typeof record.passwordHash === 'string' ? record.passwordHash : undefined,
          tokenVersion:
            typeof record.tokenVersion === 'number' && record.tokenVersion >= 1
              ? record.tokenVersion
              : 1,
          emailVerified:
            typeof record.emailVerified === 'boolean' ? record.emailVerified : true,
          authProviders: Array.isArray(record.authProviders)
            ? record.authProviders.filter(
                (p): p is AuthProviderType => p === 'password' || p === 'google' || p === 'otp'
              )
            : typeof record.passwordHash === 'string'
            ? ['password']
            : [],
          googleSub: typeof record.googleSub === 'string' ? record.googleSub : undefined,
          subscriptionExpiresAt:
            typeof record.subscriptionExpiresAt === 'number' ? record.subscriptionExpiresAt : null,
          requestsToday: Number(record.requestsToday) || 0,
          lastDateStr: typeof record.lastDateStr === 'string' ? record.lastDateStr : getTodayStr(),
          hasUsedTrial: Boolean(record.hasUsedTrial),
          createdAt: Number(record.createdAt) || Date.now(),
          lastActiveAt: Number(record.lastActiveAt) || Date.now(),
          recentRequestTimes: [],
        });
      }
    }
    dirSessions.set(dir, map);
  }
  return map;
}

function persistStore(coalesce: boolean = false): void {
  const map = getSessionMap();
  const list = Array.from(map.values())
    .filter((s) => !s.userId.startsWith('g_'))
    .map((s) => ({
      userId: s.userId,
      email: s.email,
      name: s.name,
      role: s.role,
      plan: s.plan,
      ...(s.passwordHash ? { passwordHash: s.passwordHash } : {}),
      tokenVersion: s.tokenVersion ?? 1,
      emailVerified: s.emailVerified ?? true,
      authProviders: s.authProviders ?? [],
      ...(s.googleSub ? { googleSub: s.googleSub } : {}),
      subscriptionExpiresAt: s.subscriptionExpiresAt,
      requestsToday: s.requestsToday,
      lastDateStr: s.lastDateStr,
      hasUsedTrial: s.hasUsedTrial,
      createdAt: s.createdAt,
      lastActiveAt: s.lastActiveAt,
    }));
  if (coalesce) {
    scheduleJsonStoreWrite(STORE_FILENAME, list, { throttleBackupMs: 15_000, compact: true }, 50);
  } else {
    writeJsonStore(STORE_FILENAME, list, { throttleBackupMs: 10_000, compact: true });
  }
}

export function resetQuotaMemoryCache(): void {
  dirSessions.clear();
}

export function getMaxRequestsForPlan(_plan: UserPlan, isAdmin: boolean): number {
  if (isAdmin) return 99999;
  return 100000;
}

export function getMaxSlidesForPlan(
  _plan: UserPlan,
  isAdmin: boolean,
  _hasUsedTrial: boolean
): { maxSlides: number; isTrial: boolean } {
  if (isAdmin) return { maxSlides: 50, isTrial: false };
  return { maxSlides: 30, isTrial: false };
}

export function generateSessionToken(
  userId: string,
  role: 'admin' | 'user' = 'user',
  tokenVersion: number = 1
): string {
  return signSessionToken({ uid: userId, role, tokenVersion });
}

/**
 * Extracts userId ONLY from cryptographically verified HMAC session tokens.
 * Rejects unsigned IDs and tampered tokens.
 */
export function extractUserIdFromToken(token?: string): string | null {
  const verified = verifySessionToken(token);
  return verified ? verified.uid : null;
}

export function findSessionByUserId(userId: string): UserSessionData | undefined {
  return getSessionMap().get(userId);
}

export function findSessionByEmail(email: string): UserSessionData | undefined {
  const normalized = email.trim().toLowerCase();
  for (const s of getSessionMap().values()) {
    if (s.email.toLowerCase() === normalized) {
      return s;
    }
  }
  return undefined;
}

export function sanitizePublicUser(s: UserSessionData) {
  return {
    userId: s.userId,
    email: s.email,
    name: s.name,
    role: s.role,
    plan: s.plan,
    hasPassword: Boolean(s.passwordHash),
    emailVerified: s.emailVerified !== false,
    authProviders: s.authProviders || [],
  };
}

function refreshSessionWindow(s: UserSessionData): UserSessionData {
  const now = Date.now();
  const todayStr = getTodayStr();
  if (s.lastDateStr !== todayStr) {
    s.requestsToday = 0;
    s.lastDateStr = todayStr;
  }
  if (s.subscriptionExpiresAt && s.subscriptionExpiresAt < now) {
    s.plan = 'free';
    s.subscriptionExpiresAt = null;
  }
  s.lastActiveAt = now;
  return s;
}

/**
 * Resolves a verified session or returns an isolated guest quota bucket.
 * NEVER grants admin role or existing account access from unverified headers/emails.
 */
export function getOrCreateSession(token?: string): UserSessionData {
  const map = getSessionMap();
  const verified = verifySessionToken(token);
  const now = Date.now();
  const todayStr = getTodayStr();

  if (verified) {
    const existing = map.get(verified.uid);
    if (existing) {
      if ((verified.tv ?? 1) === (existing.tokenVersion ?? 1)) {
        return refreshSessionWindow(existing);
      }
      // Revoked session token falls back to stateless guest
    } else if (verified.uid.startsWith('g_')) {
      pruneGuestSessions(map, now);
      const guestSession: UserSessionData = {
        userId: verified.uid,
        email: `guest_${verified.uid.slice(2, 8)}@bilimora.local`,
        name: 'Гость',
        role: 'user',
        plan: 'free',
        tokenVersion: 1,
        emailVerified: true,
        authProviders: [],
        subscriptionExpiresAt: null,
        requestsToday: 0,
        lastDateStr: todayStr,
        hasUsedTrial: false,
        createdAt: now,
        lastActiveAt: now,
        recentRequestTimes: [],
      };
      map.set(verified.uid, guestSession);
      return guestSession;
    }
  }

  // Stateless anonymous read/probe bucket: do NOT insert into map to prevent memory exhaustion on unauthenticated probes.
  return {
    userId: 'g_ephemeral',
    email: 'guest_ephemeral@bilimora.local',
    name: 'Гость',
    role: 'user',
    plan: 'free',
    tokenVersion: 1,
    emailVerified: true,
    authProviders: [],
    subscriptionExpiresAt: null,
    requestsToday: 0,
    lastDateStr: todayStr,
    hasUsedTrial: false,
    createdAt: now,
    lastActiveAt: now,
    recentRequestTimes: [],
  };
}

export function createGuestSessionWithToken(): { session: UserSessionData; token: string } {
  const map = getSessionMap();
  const now = Date.now();
  pruneGuestSessions(map, now);
  const guestId = `g_${crypto.randomBytes(8).toString('hex')}`;
  const guestSession: UserSessionData = {
    userId: guestId,
    email: `guest_${guestId.slice(2, 8)}@bilimora.local`,
    name: 'Гость',
    role: 'user',
    plan: 'free',
    tokenVersion: 1,
    emailVerified: true,
    authProviders: [],
    subscriptionExpiresAt: null,
    requestsToday: 0,
    lastDateStr: getTodayStr(),
    hasUsedTrial: false,
    createdAt: now,
    lastActiveAt: now,
    recentRequestTimes: [],
  };
  map.set(guestId, guestSession);
  const token = generateSessionToken(guestId, 'user', 1);
  return { session: guestSession, token };
}

export function verifyAdminPassword(password: string): boolean {
  const adminEmail = getAdminEmail();
  if (!adminEmail) return false;
  const existingAdmin = findSessionByEmail(adminEmail);
  if (existingAdmin?.passwordHash && verifyPassword(password, existingAdmin.passwordHash)) {
    return true;
  }
  return verifyAdminEnvSecret(password);
}

function ensureProviderLinked(session: UserSessionData, provider: AuthProviderType): void {
  if (!Array.isArray(session.authProviders)) {
    session.authProviders = session.passwordHash ? ['password'] : [];
  }
  if (!session.authProviders.includes(provider)) {
    session.authProviders.push(provider);
  }
}

/**
 * Authenticates or registers a user ONLY after password or cryptographic external proof verification.
 * Never accepts unverified boolean claims (e.g. req.body.isGoogleAuth without server verification).
 */
export function handleLogin(params: {
  email: string;
  password?: string;
  name?: string;
  mode?: 'login' | 'register';
  verifiedExternally?: boolean;
  provider?: AuthProviderType;
  googleSub?: string;
  markEmailVerified?: boolean;
}): {
  success: boolean;
  statusCode?: number;
  errorCode?: string;
  token: string;
  session: UserSessionData | null;
  error?: string;
} {
  const normalized = params.email.trim().toLowerCase();
  const adminEmail = getAdminEmail();
  const isAdminTarget = Boolean(adminEmail) && normalized === adminEmail;
  const map = getSessionMap();
  const existing = findSessionByEmail(normalized);

  if (params.verifiedExternally) {
    // External identity verified by Google/Firebase API or OTP hash check
    const now = Date.now();
    const provider: AuthProviderType = params.provider || 'google';
    let target = existing;
    if (!target) {
      const newId = 'u_' + crypto.randomBytes(8).toString('hex');
      target = {
        userId: newId,
        email: normalized,
        name: params.name?.trim() || (isAdminTarget ? 'Администратор' : normalized.split('@')[0]),
        role: isAdminTarget ? 'admin' : 'user',
        plan: isAdminTarget ? 'ultra' : 'free',
        tokenVersion: 1,
        emailVerified: true,
        authProviders: [provider],
        googleSub: params.googleSub,
        subscriptionExpiresAt: null,
        requestsToday: 0,
        lastDateStr: getTodayStr(),
        hasUsedTrial: false,
        createdAt: now,
        lastActiveAt: now,
        recentRequestTimes: [],
      };
      map.set(newId, target);
    } else {
      if (target.emailVerified === false) {
        // Guard against pre-hijacking: wipe unverified attacker-seeded password before linking verified OAuth/OTP
        delete target.passwordHash;
        target.authProviders = (target.authProviders || []).filter((p) => p !== 'password');
        target.tokenVersion = (target.tokenVersion ?? 1) + 1;
      }
      if (isAdminTarget) {
        target.role = 'admin';
        target.plan = 'ultra';
      }
      if (params.name?.trim() && (!target.name || target.name === normalized.split('@')[0])) {
        target.name = params.name.trim();
      }
      target.emailVerified = true;
      ensureProviderLinked(target, provider);
      if (params.googleSub && !target.googleSub) {
        target.googleSub = params.googleSub;
      }
      refreshSessionWindow(target);
    }
    persistStore();
    const token = generateSessionToken(target.userId, target.role, target.tokenVersion ?? 1);
    return { success: true, token, session: target };
  }

  // Password-based login or registration
  const password = params.password || '';
  if (!password || password.length < 6) {
    return {
      success: false,
      statusCode: 400,
      errorCode: 'WEAK_PASSWORD',
      token: '',
      session: null,
      error: 'Пароль должен содержать минимум 6 символов',
    };
  }

  if (params.mode === 'register') {
    if (isAdminTarget && !verifyAdminEnvSecret(password)) {
      return {
        success: false,
        statusCode: 403,
        errorCode: 'ADMIN_REGISTRATION_RESTRICTED',
        token: '',
        session: null,
        error: 'Регистрация администраторского email требует входа через Google или подтверждённого секрета среды',
      };
    }
    if (existing) {
      return {
        success: false,
        statusCode: 409,
        errorCode: existing.emailVerified === false ? 'ACCOUNT_EXISTS_UNVERIFIED' : 'ACCOUNT_EXISTS',
        token: '',
        session: null,
        error: 'Аккаунт с этим email уже существует. Выполните вход.',
      };
    }
    const newId = 'u_' + crypto.randomBytes(8).toString('hex');
    const now = Date.now();
    const created: UserSessionData = {
      userId: newId,
      email: normalized,
      name: params.name?.trim() || normalized.split('@')[0],
      role: 'user',
      plan: 'free',
      passwordHash: hashPassword(password),
      tokenVersion: 1,
      emailVerified: params.markEmailVerified ?? true,
      authProviders: ['password'],
      subscriptionExpiresAt: null,
      requestsToday: 0,
      lastDateStr: getTodayStr(),
      hasUsedTrial: false,
      createdAt: now,
      lastActiveAt: now,
      recentRequestTimes: [],
    };
    map.set(newId, created);
    persistStore();
    const token = generateSessionToken(created.userId, created.role, created.tokenVersion);
    return { success: true, token, session: created };
  }

  // Login mode
  if (isAdminTarget) {
    if (!verifyAdminPassword(password)) {
      return {
        success: false,
        statusCode: 401,
        errorCode: 'INVALID_CREDENTIALS',
        token: '',
        session: null,
        error: 'Неверные учётные данные администратора. Для первого входа используйте Google OAuth или ADMIN_SECRET.',
      };
    }
  } else {
    if (!existing) {
      return {
        success: false,
        statusCode: 401,
        errorCode: 'INVALID_CREDENTIALS',
        token: '',
        session: null,
        error: 'Неверный email или пароль',
      };
    }
    if (!existing.passwordHash) {
      return {
        success: false,
        statusCode: 401,
        errorCode: 'PASSWORD_NOT_SET',
        token: '',
        session: null,
        error: 'Для этого аккаунта пароль ещё не задан. Войдите через Google, по коду на Email или воспользуйтесь восстановлением («Забыли?»).',
      };
    }
    if (!verifyPassword(password, existing.passwordHash)) {
      return {
        success: false,
        statusCode: 401,
        errorCode: 'INVALID_CREDENTIALS',
        token: '',
        session: null,
        error: 'Неверный email или пароль',
      };
    }
    if (existing.emailVerified === false) {
      return {
        success: false,
        statusCode: 403,
        errorCode: 'EMAIL_NOT_VERIFIED',
        token: '',
        session: null,
        error: 'Подтвердите ваш email адрес перед входом. Проверьте почту или отправьте письмо повторно.',
      };
    }
  }

  let target = existing;
  if (!target && isAdminTarget) {
    const newId = 'u_' + crypto.randomBytes(8).toString('hex');
    const now = Date.now();
    target = {
      userId: newId,
      email: normalized,
      name: params.name?.trim() || 'Администратор',
      role: 'admin',
      plan: 'ultra',
      passwordHash: hashPassword(password),
      tokenVersion: 1,
      emailVerified: true,
      authProviders: ['password'],
      subscriptionExpiresAt: null,
      requestsToday: 0,
      lastDateStr: getTodayStr(),
      hasUsedTrial: false,
      createdAt: now,
      lastActiveAt: now,
      recentRequestTimes: [],
    };
    map.set(newId, target);
  } else if (target) {
    if (isAdminTarget) {
      target.role = 'admin';
      target.plan = 'ultra';
      target.emailVerified = true;
    }
    ensureProviderLinked(target, 'password');
    refreshSessionWindow(target);
  }

  if (!target) {
    return {
      success: false,
      statusCode: 401,
      errorCode: 'AUTH_FAILED',
      token: '',
      session: null,
      error: 'Ошибка входа',
    };
  }

  persistStore();
  const token = generateSessionToken(target.userId, target.role, target.tokenVersion ?? 1);
  return { success: true, token, session: target };
}

export function createAccountRegistration(params: {
  email: string;
  password: string;
  name?: string;
  requireVerification: boolean;
}): {
  success: boolean;
  statusCode?: number;
  errorCode?: string;
  requiresVerification?: boolean;
  token?: string;
  session?: UserSessionData;
  error?: string;
} {
  const normalized = params.email.trim().toLowerCase();
  const adminEmail = getAdminEmail();
  if (adminEmail && normalized === adminEmail && !verifyAdminEnvSecret(params.password)) {
    return {
      success: false,
      statusCode: 403,
      errorCode: 'ADMIN_REGISTRATION_RESTRICTED',
      error: 'Регистрация администраторского email требует входа через Google или подтверждённого секрета среды',
    };
  }

  const existing = findSessionByEmail(normalized);
  if (existing) {
    return {
      success: false,
      statusCode: 409,
      errorCode: existing.emailVerified === false ? 'ACCOUNT_EXISTS_UNVERIFIED' : 'ACCOUNT_EXISTS',
      error:
        existing.emailVerified === false
          ? 'Аккаунт с этим email уже зарегистрирован, но email ещё не подтверждён. Запросите повторную отправку кода.'
          : 'Аккаунт с таким email уже существует. Выполните вход.',
    };
  }

  const map = getSessionMap();
  const newId = 'u_' + crypto.randomBytes(8).toString('hex');
  const now = Date.now();
  const created: UserSessionData = {
    userId: newId,
    email: normalized,
    name: params.name?.trim() || normalized.split('@')[0],
    role: 'user',
    plan: 'free',
    passwordHash: hashPassword(params.password),
    tokenVersion: 1,
    emailVerified: !params.requireVerification,
    authProviders: ['password'],
    subscriptionExpiresAt: null,
    requestsToday: 0,
    lastDateStr: getTodayStr(),
    hasUsedTrial: false,
    createdAt: now,
    lastActiveAt: now,
    recentRequestTimes: [],
  };
  map.set(newId, created);
  persistStore();

  if (params.requireVerification) {
    return {
      success: true,
      requiresVerification: true,
      session: created,
    };
  }

  const token = generateSessionToken(created.userId, created.role, created.tokenVersion);
  return {
    success: true,
    requiresVerification: false,
    token,
    session: created,
  };
}

export function activateUserByEmail(email: string): {
  session: UserSessionData;
  token: string;
} | null {
  const session = findSessionByEmail(email);
  if (!session) return null;
  session.emailVerified = true;
  refreshSessionWindow(session);
  persistStore();
  const token = generateSessionToken(session.userId, session.role, session.tokenVersion ?? 1);
  return { session, token };
}

export function resetUserPasswordByEmail(
  email: string,
  newPassword: string
): {
  session: UserSessionData;
  token: string;
} | null {
  const session = findSessionByEmail(email);
  if (!session) return null;
  session.passwordHash = hashPassword(newPassword);
  session.tokenVersion = (session.tokenVersion ?? 1) + 1;
  session.emailVerified = true;
  ensureProviderLinked(session, 'password');
  refreshSessionWindow(session);
  persistStore();
  const token = generateSessionToken(session.userId, session.role, session.tokenVersion);
  return { session, token };
}

export function setPasswordAndRotateSession(
  userId: string,
  newPassword: string
): { success: boolean; token?: string; session?: UserSessionData } {
  const session = findSessionByUserId(userId);
  if (!session) return { success: false };
  session.passwordHash = hashPassword(newPassword);
  session.tokenVersion = (session.tokenVersion ?? 1) + 1;
  ensureProviderLinked(session, 'password');
  persistStore();
  const token = generateSessionToken(session.userId, session.role, session.tokenVersion);
  return { success: true, token, session };
}

export function setPasswordForVerifiedUser(userId: string, newPassword: string): boolean {
  return setPasswordAndRotateSession(userId, newPassword).success;
}

export function handleUpgradeSubscription(
  targetUserId: string,
  plan: UserPlan,
  durationDays: number = 30
): {
  success: boolean;
  session: UserSessionData | null;
} {
  const session = findSessionByUserId(targetUserId);
  if (!session) return { success: false, session: null };
  session.plan = plan;
  session.subscriptionExpiresAt = Date.now() + durationDays * 24 * 60 * 60 * 1000;
  persistStore();
  return { success: true, session };
}

export function deleteUserAccount(userId: string): boolean {
  const map = getSessionMap();
  const existed = map.delete(userId);
  if (existed) persistStore();
  return existed;
}

export function exportUserAccountData(userId: string): Omit<UserSessionData, 'passwordHash' | 'recentRequestTimes'> | null {
  const session = findSessionByUserId(userId);
  if (!session) return null;
  const { passwordHash: _ph, recentRequestTimes: _rt, ...safeData } = session;
  return safeData;
}

export function validateAndConsumeQuota(
  token?: string,
  operation: 'chat' | 'presentation' | 'material' | 'solve' | 'quiz' | 'regenerate-slide' | 'draw' | 'tts' = 'chat',
  requestedSlidesCount?: number
): QuotaStatus {
  const session = getOrCreateSession(token);
  const now = Date.now();
  const isAdmin = session.role === 'admin';

  if (!isAdmin) {
    session.recentRequestTimes = session.recentRequestTimes.filter((t) => now - t < 10000);
    if (session.recentRequestTimes.length >= 10) {
      return {
        allowed: false,
        statusCode: 429,
        reason: 'Слишком частые запросы (защита от ботов). Пожалуйста, подождите несколько секунд.',
        userPlan: session.plan,
        requestsRemaining: Math.max(0, getMaxRequestsForPlan(session.plan, false) - session.requestsToday),
        maxRequests: getMaxRequestsForPlan(session.plan, false),
        requestsToday: session.requestsToday,
        isAdmin: false,
        hasUsedTrial: session.hasUsedTrial,
      };
    }
    session.recentRequestTimes.push(now);
  }

  const maxRequests = getMaxRequestsForPlan(session.plan, isAdmin);
  const remaining = isAdmin ? 99999 : Math.max(0, maxRequests - session.requestsToday);

  if (!isAdmin && operation !== 'tts' && remaining <= 0) {
    return {
      allowed: false,
      statusCode: 403,
      reason: `Дневной лимит (${maxRequests} запросов в день) исчерпан.`,
      userPlan: session.plan,
      requestsRemaining: 0,
      maxRequests,
      requestsToday: session.requestsToday,
      isAdmin: false,
      hasUsedTrial: session.hasUsedTrial,
      subscriptionExpiresAt: session.subscriptionExpiresAt ? new Date(session.subscriptionExpiresAt).toISOString() : null,
    };
  }

  if (operation === 'presentation' && requestedSlidesCount) {
    const { maxSlides, isTrial } = getMaxSlidesForPlan(session.plan, isAdmin, session.hasUsedTrial);
    if (requestedSlidesCount > maxSlides) {
      return {
        allowed: false,
        statusCode: 403,
        reason: `Вы запросили ${requestedSlidesCount} слайдов, максимальное количество за одну генерацию — ${maxSlides} слайдов.`,
        userPlan: session.plan,
        requestsRemaining: remaining,
        maxRequests,
        requestsToday: session.requestsToday,
        isAdmin,
        hasUsedTrial: session.hasUsedTrial,
        subscriptionExpiresAt: session.subscriptionExpiresAt ? new Date(session.subscriptionExpiresAt).toISOString() : null,
      };
    }

    if (session.plan === 'free' && isTrial && requestedSlidesCount > 6) {
      session.hasUsedTrial = true;
    }
  }

  if (!isAdmin && operation !== 'tts') {
    session.requestsToday += 1;
    // Coalesce registered user counter persistence; ephemeral guests remain in memory
    if (!session.userId.startsWith('g_')) {
      persistStore(true);
    }
  }

  const newRemaining = isAdmin ? 99999 : Math.max(0, maxRequests - session.requestsToday);

  return {
    allowed: true,
    userPlan: session.plan,
    requestsRemaining: newRemaining,
    maxRequests,
    requestsToday: session.requestsToday,
    isAdmin,
    hasUsedTrial: session.hasUsedTrial,
    subscriptionExpiresAt: session.subscriptionExpiresAt ? new Date(session.subscriptionExpiresAt).toISOString() : null,
    canUseTrialProSlides: session.plan === 'free' && !session.hasUsedTrial,
  };
}

export function getSessionQuotaInfo(token?: string): QuotaStatus {
  const session = getOrCreateSession(token);
  const isAdmin = session.role === 'admin';
  const maxRequests = getMaxRequestsForPlan(session.plan, isAdmin);
  const remaining = isAdmin ? 99999 : Math.max(0, maxRequests - session.requestsToday);

  return {
    allowed: remaining > 0 || isAdmin,
    userPlan: session.plan,
    requestsRemaining: remaining,
    maxRequests,
    requestsToday: session.requestsToday,
    isAdmin,
    hasUsedTrial: session.hasUsedTrial,
    subscriptionExpiresAt: session.subscriptionExpiresAt ? new Date(session.subscriptionExpiresAt).toISOString() : null,
    canUseTrialProSlides: session.plan === 'free' && !session.hasUsedTrial,
  };
}
