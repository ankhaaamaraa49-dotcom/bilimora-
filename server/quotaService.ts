import crypto from 'crypto';
import { getAdminEmail, getDataDir } from './config/env.ts';
import { readJsonStore, writeJsonStore } from './utils/atomicStore.ts';
import {
  hashPassword,
  signSessionToken,
  verifyAdminEnvSecret,
  verifyPassword,
  verifySessionToken,
} from './utils/cryptoAuth.ts';

export type UserPlan = 'free' | 'pro' | 'ultra';

export interface UserSessionData {
  userId: string;
  email: string;
  name: string;
  role: 'admin' | 'user';
  plan: UserPlan;
  passwordHash?: string;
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

function persistStore(): void {
  const map = getSessionMap();
  const list = Array.from(map.values()).map((s) => ({
    userId: s.userId,
    email: s.email,
    name: s.name,
    role: s.role,
    plan: s.plan,
    ...(s.passwordHash ? { passwordHash: s.passwordHash } : {}),
    subscriptionExpiresAt: s.subscriptionExpiresAt,
    requestsToday: s.requestsToday,
    lastDateStr: s.lastDateStr,
    hasUsedTrial: s.hasUsedTrial,
    createdAt: s.createdAt,
    lastActiveAt: s.lastActiveAt,
  }));
  writeJsonStore(STORE_FILENAME, list);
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

export function generateSessionToken(userId: string, role: 'admin' | 'user' = 'user'): string {
  return signSessionToken({ uid: userId, role });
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
      return refreshSessionWindow(existing);
    }
    // Ephemeral guest session tied strictly to signed token uid
    if (verified.uid.startsWith('g_')) {
      const guestSession: UserSessionData = {
        userId: verified.uid,
        email: `guest_${verified.uid.slice(2, 8)}@bilimora.local`,
        name: 'Гость',
        role: 'user',
        plan: 'free',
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

  // Ephemeral non-persistent anonymous bucket (never touches real user accounts or admin privileges)
  const guestId = `g_${crypto.randomBytes(8).toString('hex')}`;
  const anonymousSession: UserSessionData = {
    userId: guestId,
    email: `guest_${guestId.slice(2, 8)}@bilimora.local`,
    name: 'Гость',
    role: 'user',
    plan: 'free',
    subscriptionExpiresAt: null,
    requestsToday: 0,
    lastDateStr: todayStr,
    hasUsedTrial: false,
    createdAt: now,
    lastActiveAt: now,
    recentRequestTimes: [],
  };
  map.set(guestId, anonymousSession);
  return anonymousSession;
}

export function createGuestSessionWithToken(): { session: UserSessionData; token: string } {
  const guestId = `g_${crypto.randomBytes(8).toString('hex')}`;
  const now = Date.now();
  const guestSession: UserSessionData = {
    userId: guestId,
    email: `guest_${guestId.slice(2, 8)}@bilimora.local`,
    name: 'Гость',
    role: 'user',
    plan: 'free',
    subscriptionExpiresAt: null,
    requestsToday: 0,
    lastDateStr: getTodayStr(),
    hasUsedTrial: false,
    createdAt: now,
    lastActiveAt: now,
    recentRequestTimes: [],
  };
  getSessionMap().set(guestId, guestSession);
  const token = generateSessionToken(guestId, 'user');
  return { session: guestSession, token };
}

export function verifyAdminPassword(password: string): boolean {
  const adminEmail = getAdminEmail();
  const existingAdmin = findSessionByEmail(adminEmail);
  if (existingAdmin?.passwordHash && verifyPassword(password, existingAdmin.passwordHash)) {
    return true;
  }
  return verifyAdminEnvSecret(password);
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
}): {
  success: boolean;
  statusCode?: number;
  token: string;
  session: UserSessionData | null;
  error?: string;
} {
  const normalized = params.email.trim().toLowerCase();
  const adminEmail = getAdminEmail();
  const isAdminTarget = normalized === adminEmail;
  const map = getSessionMap();
  const existing = findSessionByEmail(normalized);

  if (params.verifiedExternally) {
    // External identity verified by Google/Firebase API or OTP hash check
    const now = Date.now();
    let target = existing;
    if (!target) {
      const newId = 'u_' + crypto.randomBytes(8).toString('hex');
      target = {
        userId: newId,
        email: normalized,
        name: params.name?.trim() || (isAdminTarget ? 'Администратор' : normalized.split('@')[0]),
        role: isAdminTarget ? 'admin' : 'user',
        plan: isAdminTarget ? 'ultra' : 'free',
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
      if (isAdminTarget) {
        target.role = 'admin';
        target.plan = 'ultra';
      }
      if (params.name?.trim()) target.name = params.name.trim();
      refreshSessionWindow(target);
    }
    persistStore();
    const token = generateSessionToken(target.userId, target.role);
    return { success: true, token, session: target };
  }

  // Password-based login or registration
  const password = params.password || '';
  if (!password || password.length < 6) {
    return {
      success: false,
      statusCode: 400,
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
        token: '',
        session: null,
        error: 'Регистрация администраторского email требует входа через Google или подтверждённого секрета среды',
      };
    }
    if (existing) {
      return {
        success: false,
        statusCode: 409,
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
    const token = generateSessionToken(created.userId, created.role);
    return { success: true, token, session: created };
  }

  // Login mode
  if (isAdminTarget) {
    if (!verifyAdminPassword(password)) {
      return {
        success: false,
        statusCode: 401,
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
        token: '',
        session: null,
        error: 'Неверный email или пароль',
      };
    }
    if (!existing.passwordHash) {
      return {
        success: false,
        statusCode: 401,
        token: '',
        session: null,
        error: 'Для этого аккаунта пароль ещё не задан. Войдите через Google и установите пароль в профиле.',
      };
    }
    if (!verifyPassword(password, existing.passwordHash)) {
      return {
        success: false,
        statusCode: 401,
        token: '',
        session: null,
        error: 'Неверный email или пароль',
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
    }
    refreshSessionWindow(target);
  }

  if (!target) {
    return {
      success: false,
      statusCode: 401,
      token: '',
      session: null,
      error: 'Ошибка входа',
    };
  }

  persistStore();
  const token = generateSessionToken(target.userId, target.role);
  return { success: true, token, session: target };
}

export function setPasswordForVerifiedUser(userId: string, newPassword: string): boolean {
  const session = findSessionByUserId(userId);
  if (!session) return false;
  session.passwordHash = hashPassword(newPassword);
  persistStore();
  return true;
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
  operation: 'chat' | 'presentation' | 'material' | 'solve' | 'quiz' | 'regenerate-slide' = 'chat',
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

  if (!isAdmin && remaining <= 0) {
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

  if (!isAdmin) {
    session.requestsToday += 1;
    // Persist registered users to disk; ephemeral guests remain in memory
    if (!session.userId.startsWith('g_')) {
      persistStore();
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
