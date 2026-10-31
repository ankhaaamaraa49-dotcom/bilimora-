import fs from 'fs';
import path from 'path';
import crypto from 'crypto';

export type UserPlan = 'free' | 'pro' | 'ultra';

export interface UserSessionData {
  userId: string;
  email: string;
  name: string;
  role: 'admin' | 'user';
  plan: UserPlan;
  subscriptionExpiresAt: number | null; // epoch ms
  requestsToday: number;
  lastDateStr: string; // YYYY-MM-DD
  hasUsedTrial: boolean;
  createdAt: number;
  lastActiveAt: number;
  recentRequestTimes: number[]; // For anti-bot burst limiter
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

const STORE_FILE = path.resolve(process.cwd(), '.server_user_store.json');
const SERVER_SECRET = process.env.SERVER_SECRET || 'bilimora-secure-vault-key-2026';
const ADMIN_EMAIL = 'ankhaaamaraa49@gmail.com';
const ADMIN_DEFAULT_PASSWORD = 'амар1234';

// In-memory cache synced to disk
const sessions = new Map<string, UserSessionData>();

function getTodayStr(): string {
  return new Date().toISOString().slice(0, 10);
}

function loadStore(): void {
  try {
    if (fs.existsSync(STORE_FILE)) {
      const raw = fs.readFileSync(STORE_FILE, 'utf-8');
      const data = JSON.parse(raw);
      if (Array.isArray(data)) {
        for (const item of data) {
          if (item && item.userId) {
            sessions.set(item.userId, {
              ...item,
              recentRequestTimes: [],
            });
          }
        }
      }
    }
  } catch (err) {
    console.warn('Could not load .server_user_store.json, initializing empty store:', err);
  }
}

function persistStore(): void {
  try {
    const list = Array.from(sessions.values()).map((s) => ({
      userId: s.userId,
      email: s.email,
      name: s.name,
      role: s.role,
      plan: s.plan,
      subscriptionExpiresAt: s.subscriptionExpiresAt,
      requestsToday: s.requestsToday,
      lastDateStr: s.lastDateStr,
      hasUsedTrial: s.hasUsedTrial,
      createdAt: s.createdAt,
      lastActiveAt: s.lastActiveAt,
    }));
    fs.writeFileSync(STORE_FILE, JSON.stringify(list, null, 2), 'utf-8');
  } catch (err) {
    console.warn('Could not persist .server_user_store.json:', err);
  }
}

// Initial load
loadStore();

export function getMaxRequestsForPlan(plan: UserPlan, isAdmin: boolean): number {
  if (isAdmin) return 99999;
  switch (plan) {
    case 'ultra':
      return 1000;
    case 'pro':
      return 100;
    case 'free':
    default:
      return 15;
  }
}

export function getMaxSlidesForPlan(plan: UserPlan, isAdmin: boolean, hasUsedTrial: boolean): { maxSlides: number; isTrial: boolean } {
  if (isAdmin) return { maxSlides: 30, isTrial: false };
  if (plan === 'ultra') return { maxSlides: 24, isTrial: false };
  if (plan === 'pro') return { maxSlides: 14, isTrial: false };
  
  // Free plan has trial of up to 10 slides if not yet used!
  if (!hasUsedTrial) {
    return { maxSlides: 10, isTrial: true };
  }
  return { maxSlides: 6, isTrial: false };
}

export function generateSessionToken(userId: string): string {
  const hmac = crypto.createHmac('sha256', SERVER_SECRET);
  hmac.update(`${userId}:${Date.now().toString(36)}`);
  const signature = hmac.digest('hex').slice(0, 16);
  return `blm_${userId}_${signature}`;
}

export function extractUserIdFromToken(token?: string): string | null {
  if (!token) return null;
  const clean = token.replace('Bearer ', '').trim();
  if (clean.startsWith('blm_')) {
    const parts = clean.split('_');
    if (parts.length >= 3) {
      return parts[1];
    }
  }
  // Allow direct userId if fallback
  return clean || null;
}

export function getOrCreateSession(tokenOrUserId?: string, userEmail?: string, userName?: string): UserSessionData {
  let userId = extractUserIdFromToken(tokenOrUserId);
  const now = Date.now();
  const todayStr = getTodayStr();

  // If we have an existing session by userId
  if (userId && sessions.has(userId)) {
    const s = sessions.get(userId)!;
    // Reset daily requests if new day
    if (s.lastDateStr !== todayStr) {
      s.requestsToday = 0;
      s.lastDateStr = todayStr;
    }
    // Check subscription expiry
    if (s.subscriptionExpiresAt && s.subscriptionExpiresAt < now) {
      s.plan = 'free';
      s.subscriptionExpiresAt = null;
    }
    s.lastActiveAt = now;
    return s;
  }

  // Look up by email if provided
  if (userEmail) {
    const normalizedEmail = userEmail.trim().toLowerCase();
    for (const s of sessions.values()) {
      if (s.email.toLowerCase() === normalizedEmail) {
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
    }
  }

  // Create new session
  const newId = userId || 'u_' + crypto.randomBytes(6).toString('hex');
  const isTargetAdmin = (userEmail || '').trim().toLowerCase() === ADMIN_EMAIL.toLowerCase();

  const session: UserSessionData = {
    userId: newId,
    email: userEmail || `guest_${newId.slice(0, 6)}@bilimora.local`,
    name: userName || (isTargetAdmin ? 'Администратор' : 'Ученик'),
    role: isTargetAdmin ? 'admin' : 'user',
    plan: isTargetAdmin ? 'ultra' : 'free',
    subscriptionExpiresAt: null,
    requestsToday: 0,
    lastDateStr: todayStr,
    hasUsedTrial: false,
    createdAt: now,
    lastActiveAt: now,
    recentRequestTimes: [],
  };

  sessions.set(newId, session);
  persistStore();
  return session;
}

export function verifyAdminPassword(password: string): boolean {
  return password === ADMIN_DEFAULT_PASSWORD || password === (process.env.ADMIN_SECRET || 'амар1234');
}

export function handleLogin(
  email: string, 
  password?: string, 
  name?: string,
  isVerifiedByGoogleOrCode: boolean = false
): {
  success: boolean;
  token: string;
  session: UserSessionData;
  error?: string;
} {
  const normalized = email.trim().toLowerCase();
  const isAdminTarget = normalized === ADMIN_EMAIL.toLowerCase();

  if (isAdminTarget && !isVerifiedByGoogleOrCode) {
    if (!password || !verifyAdminPassword(password)) {
      return {
        success: false,
        token: '',
        session: null as any,
        error: 'Неверный администраторский пароль',
      };
    }
  }

  // Find or create session
  let targetSession: UserSessionData | undefined;
  for (const s of sessions.values()) {
    if (s.email.toLowerCase() === normalized) {
      targetSession = s;
      break;
    }
  }

  const now = Date.now();
  if (!targetSession) {
    const newId = 'u_' + crypto.randomBytes(6).toString('hex');
    targetSession = {
      userId: newId,
      email: normalized,
      name: name || (isAdminTarget ? 'Администратор' : normalized.split('@')[0]),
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
    sessions.set(newId, targetSession);
  } else {
    if (isAdminTarget) {
      targetSession.role = 'admin';
      targetSession.plan = 'ultra';
    }
    if (name) targetSession.name = name;
  }

  persistStore();
  const token = generateSessionToken(targetSession.userId);
  return {
    success: true,
    token,
    session: targetSession,
  };
}

export function handleUpgradeSubscription(userId: string, plan: UserPlan, durationDays: number = 30): {
  success: boolean;
  session: UserSessionData;
} {
  const session = getOrCreateSession(userId);
  session.plan = plan;
  session.subscriptionExpiresAt = Date.now() + durationDays * 24 * 60 * 60 * 1000;
  persistStore();
  return { success: true, session };
}

/**
 * Validates quota & enforces limits for an operation
 */
export function validateAndConsumeQuota(
  tokenOrUserId?: string,
  userEmail?: string,
  operation: 'chat' | 'presentation' | 'material' | 'solve' | 'quiz' | 'regenerate-slide' = 'chat',
  requestedSlidesCount?: number
): QuotaStatus {
  const session = getOrCreateSession(tokenOrUserId, userEmail);
  const now = Date.now();
  const isAdmin = session.role === 'admin';

  // 1. Anti-bot / burst protection: max 10 requests within 10 seconds (except admin)
  if (!isAdmin) {
    session.recentRequestTimes = session.recentRequestTimes.filter((t) => now - t < 10000);
    if (session.recentRequestTimes.length >= 10) {
      return {
        allowed: false,
        statusCode: 429,
        reason: 'Слишком частые запросы (защита от ботов). Пожалуйста, подождите 5 секунд.',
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

  // 2. Check daily request limit
  if (!isAdmin && remaining <= 0) {
    return {
      allowed: false,
      statusCode: 403,
      reason: `Дневной лимит исчерпан (${maxRequests} запросов для тарифа ${session.plan.toUpperCase()}). Перейдите на PRO (100) или УЛЬТРА (1000), либо дождитесь завтра.`,
      userPlan: session.plan,
      requestsRemaining: 0,
      maxRequests,
      requestsToday: session.requestsToday,
      isAdmin: false,
      hasUsedTrial: session.hasUsedTrial,
      subscriptionExpiresAt: session.subscriptionExpiresAt ? new Date(session.subscriptionExpiresAt).toISOString() : null,
    };
  }

  // 3. Check slide count limit for presentations
  if (operation === 'presentation' && requestedSlidesCount) {
    const { maxSlides, isTrial } = getMaxSlidesForPlan(session.plan, isAdmin, session.hasUsedTrial);
    if (requestedSlidesCount > maxSlides) {
      return {
        allowed: false,
        statusCode: 403,
        reason: `Вы запросили ${requestedSlidesCount} слайдов, но ваш текущий тариф ${session.plan.toUpperCase()} поддерживает до ${maxSlides} слайдов. Для презентаций до 14 слайдов выберите PRO, до 24 слайдов — УЛЬТРА.`,
        userPlan: session.plan,
        requestsRemaining: remaining,
        maxRequests,
        requestsToday: session.requestsToday,
        isAdmin,
        hasUsedTrial: session.hasUsedTrial,
        subscriptionExpiresAt: session.subscriptionExpiresAt ? new Date(session.subscriptionExpiresAt).toISOString() : null,
      };
    }

    // If free user used trial (requested > 6 slides)
    if (session.plan === 'free' && isTrial && requestedSlidesCount > 6) {
      session.hasUsedTrial = true;
    }
  }

  // 4. Consume request
  if (!isAdmin) {
    session.requestsToday += 1;
    persistStore();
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

export function getSessionQuotaInfo(tokenOrUserId?: string, userEmail?: string): QuotaStatus {
  const session = getOrCreateSession(tokenOrUserId, userEmail);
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
