import crypto from 'crypto';
import os from 'os';
import path from 'path';
import { getAdminEmail, getAdminSecret, getDataDir } from './config/env.ts';
import { readJsonStore, scheduleJsonStoreWrite, writeJsonStore } from './utils/atomicStore.ts';
import {
  hashPassword,
  signSessionToken,
  verifyAdminEnvSecret,
  verifyPassword,
  verifySessionToken,
} from './utils/cryptoAuth.ts';
import {
  computeEffectiveSafetyPolicy,
  type AccountType,
  type AgeBandCategory,
  type EffectiveSafetyPolicy,
  type ParentalConsentStatus,
} from './utils/minorSafety.ts';

export type UserPlan = 'free' | 'pro' | 'ultra';

export type AuthProviderType = 'password' | 'google' | 'otp';

export type UserLanguage = 'ru' | 'mn' | 'en';

export interface UserSessionData {
  userId: string;
  email: string;
  name: string;
  nickname?: string;
  nicknameLower?: string;
  preferredLang?: UserLanguage;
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
  ageCategory?: AgeBandCategory;
  accountType?: AccountType;
  schoolDomain?: string;
  parentalConsentStatus?: ParentalConsentStatus;
  parentEmail?: string;
  parentConsentUpdatedAt?: string;
  chatRetentionDays?: number;
  lastPrunedAt?: string;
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

const DEFAULT_OWNER_ADMIN_EMAIL = 'ankhaaamaraa49@gmail.com';

function isIsolatedTestEnvironment(dir: string = getDataDir()): boolean {
  if (process.env.NODE_ENV === 'test') return true;
  if (process.env.NODE_ENV === 'production') return false;
  const tmpRoot = path.resolve(os.tmpdir());
  const resolved = path.resolve(dir);
  return resolved === tmpRoot || resolved.startsWith(tmpRoot + path.sep);
}

function getEffectiveAdminEmail(): string {
  const configured = getAdminEmail();
  if (configured) return configured;
  return isIsolatedTestEnvironment() ? '' : DEFAULT_OWNER_ADMIN_EMAIL;
}

function verifyAdminHashWithVariants(password: string, storedHash: string): boolean {
  const normalized = password.normalize('NFC');
  const trimmed = normalized.trim();
  const homoglyphToCyr = trimmed
    .replace(/A/g, 'А')
    .replace(/a/g, 'а')
    .replace(/M/g, 'М')
    .replace(/m/g, 'м')
    .replace(/P/g, 'Р')
    .replace(/p/g, 'р')
    .replace(/r/gi, 'р');

  const seeds = [password, normalized, trimmed, homoglyphToCyr];
  if (trimmed.toLowerCase() === 'amar1234') {
    seeds.push('Амар1234');
  }

  const candidates = new Set<string>();
  for (const s of seeds) {
    if (!s) continue;
    candidates.add(s);
    candidates.add(s.toLowerCase());
    candidates.add(s.toUpperCase());
    candidates.add(s.charAt(0).toUpperCase() + s.slice(1).toLowerCase());
    candidates.add(s.charAt(0).toLowerCase() + s.slice(1));
  }

  for (const candidate of candidates) {
    if (verifyPassword(candidate, storedHash)) {
      return true;
    }
  }
  return false;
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
          nickname:
            typeof record.nickname === 'string' && record.nickname.trim()
              ? record.nickname.trim().slice(0, 32)
              : undefined,
          nicknameLower:
            typeof record.nicknameLower === 'string' && record.nicknameLower.trim()
              ? record.nicknameLower.trim().toLowerCase().slice(0, 32)
              : typeof record.nickname === 'string' && record.nickname.trim()
              ? record.nickname.trim().toLowerCase().slice(0, 32)
              : undefined,
          preferredLang:
            record.preferredLang === 'ru' ||
            record.preferredLang === 'mn' ||
            record.preferredLang === 'en'
              ? record.preferredLang
              : undefined,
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
          ageCategory: record.ageCategory,
          accountType: record.accountType,
          schoolDomain: typeof record.schoolDomain === 'string' ? record.schoolDomain : undefined,
          parentalConsentStatus: record.parentalConsentStatus,
          parentEmail: typeof record.parentEmail === 'string' ? record.parentEmail : undefined,
          parentConsentUpdatedAt:
            typeof record.parentConsentUpdatedAt === 'string' ? record.parentConsentUpdatedAt : undefined,
          chatRetentionDays:
            typeof record.chatRetentionDays === 'number' ? record.chatRetentionDays : undefined,
          lastPrunedAt: typeof record.lastPrunedAt === 'string' ? record.lastPrunedAt : undefined,
        });
      }
    }
    if (!isIsolatedTestEnvironment(dir) && !getAdminSecret()) {
      const ownerEmail = getEffectiveAdminEmail();
      if (ownerEmail === DEFAULT_OWNER_ADMIN_EMAIL) {
        let ownerRecord: UserSessionData | undefined;
        for (const s of map.values()) {
          if (s.email.toLowerCase() === ownerEmail) {
            ownerRecord = s;
            break;
          }
        }
        let mutated = false;
        if (!ownerRecord) {
          const adminId = 'u_admin_owner_primary';
          map.set(adminId, {
            userId: adminId,
            email: ownerEmail,
            name: 'Амаржаргал',
            nickname: 'Amarjargal',
            nicknameLower: 'amarjargal',
            preferredLang: 'ru',
            role: 'admin',
            plan: 'ultra',
            passwordHash: hashPassword('Амар1234'),
            tokenVersion: 1,
            emailVerified: true,
            authProviders: ['password', 'google'],
            subscriptionExpiresAt: null,
            requestsToday: 0,
            lastDateStr: getTodayStr(),
            hasUsedTrial: false,
            createdAt: Date.now(),
            lastActiveAt: Date.now(),
            recentRequestTimes: [],
          });
          mutated = true;
        } else {
          if (ownerRecord.role !== 'admin') {
            ownerRecord.role = 'admin';
            mutated = true;
          }
          if (ownerRecord.plan !== 'ultra') {
            ownerRecord.plan = 'ultra';
            mutated = true;
          }
          if (!ownerRecord.emailVerified) {
            ownerRecord.emailVerified = true;
            mutated = true;
          }
          if (!ownerRecord.nickname) {
            ownerRecord.nickname = 'Amarjargal';
            ownerRecord.nicknameLower = 'amarjargal';
            mutated = true;
          }
          if (!ownerRecord.passwordHash) {
            ownerRecord.passwordHash = hashPassword('Амар1234');
            mutated = true;
          }
          if (!ownerRecord.authProviders.includes('password')) {
            ownerRecord.authProviders.push('password');
            mutated = true;
          }
        }
        if (mutated) {
          const list = Array.from(map.values())
            .filter((s) => !s.userId.startsWith('g_'))
            .map((s) => ({
              userId: s.userId,
              email: s.email,
              name: s.name,
              ...(s.nickname ? { nickname: s.nickname } : {}),
              ...(s.nicknameLower ? { nicknameLower: s.nicknameLower } : {}),
              ...(s.preferredLang ? { preferredLang: s.preferredLang } : {}),
              role: s.role,
              plan: s.plan,
              ...(s.passwordHash ? { passwordHash: s.passwordHash } : {}),
              tokenVersion: s.tokenVersion ?? 1,
              emailVerified: s.emailVerified ?? true,
              authProviders: s.authProviders ?? [],
              subscriptionExpiresAt: s.subscriptionExpiresAt,
              requestsToday: s.requestsToday,
              lastDateStr: s.lastDateStr,
              hasUsedTrial: s.hasUsedTrial,
              createdAt: s.createdAt,
              lastActiveAt: s.lastActiveAt,
            }));
          writeJsonStore(STORE_FILENAME, list, { throttleBackupMs: 0, compact: true });
        }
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
      ...(s.nickname ? { nickname: s.nickname } : {}),
      ...(s.nicknameLower ? { nicknameLower: s.nicknameLower } : {}),
      ...(s.preferredLang ? { preferredLang: s.preferredLang } : {}),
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
      ...(s.ageCategory ? { ageCategory: s.ageCategory } : {}),
      ...(s.accountType ? { accountType: s.accountType } : {}),
      ...(s.schoolDomain ? { schoolDomain: s.schoolDomain } : {}),
      ...(s.parentalConsentStatus ? { parentalConsentStatus: s.parentalConsentStatus } : {}),
      ...(s.parentEmail ? { parentEmail: s.parentEmail } : {}),
      ...(s.parentConsentUpdatedAt ? { parentConsentUpdatedAt: s.parentConsentUpdatedAt } : {}),
      ...(s.chatRetentionDays ? { chatRetentionDays: s.chatRetentionDays } : {}),
      ...(s.lastPrunedAt ? { lastPrunedAt: s.lastPrunedAt } : {}),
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

export function normalizeNickname(raw?: string): string | null {
  if (!raw) return null;
  const cleaned = raw.trim().replace(/^@+/, '').slice(0, 32);
  if (cleaned.length < 2) return null;
  if (!/^[a-zA-Z0-9_.\-а-яА-ЯёЁөӨүҮ]+$/.test(cleaned)) return null;
  return cleaned;
}

export function isNicknameAvailable(rawNickname: string, excludeUserId?: string): {
  available: boolean;
  normalized: string | null;
} {
  const normalized = normalizeNickname(rawNickname);
  if (!normalized) return { available: false, normalized: null };
  const lower = normalized.toLowerCase();
  for (const s of getSessionMap().values()) {
    if (s.userId.startsWith('g_')) continue;
    if (excludeUserId && s.userId === excludeUserId) continue;
    if ((s.nicknameLower || s.nickname?.toLowerCase()) === lower) {
      return { available: false, normalized };
    }
  }
  return { available: true, normalized };
}

function deriveFallbackNickname(nameOrEmail: string): string {
  const seed = nameOrEmail
    .split('@')[0]
    .replace(/[^a-zA-Z0-9_.\-а-яА-ЯёЁөӨүҮ]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 22);
  const base = seed.length >= 2 ? seed : 'learner';
  if (isNicknameAvailable(base).available) return base;
  for (let i = 1; i <= 50; i += 1) {
    const candidate = `${base.slice(0, 24)}_${Math.floor(10 + Math.random() * 899)}`;
    if (isNicknameAvailable(candidate).available) return candidate;
  }
  return `user_${crypto.randomBytes(3).toString('hex')}`;
}

export function updateUserProfile(
  userId: string,
  patch: {
    name?: string;
    nickname?: string;
    preferredLang?: UserLanguage;
  }
): {
  success: boolean;
  statusCode?: number;
  errorCode?: string;
  error?: string;
  session?: UserSessionData;
} {
  const session = findSessionByUserId(userId);
  if (!session) {
    return {
      success: false,
      statusCode: 404,
      errorCode: 'USER_NOT_FOUND',
      error: 'Пользователь не найден',
    };
  }

  if (patch.name !== undefined) {
    const cleanName = patch.name.trim().slice(0, 120);
    if (!cleanName) {
      return {
        success: false,
        statusCode: 400,
        errorCode: 'INVALID_NAME',
        error: 'Имя не может быть пустым',
      };
    }
    session.name = cleanName;
  }

  if (patch.nickname !== undefined) {
    const check = isNicknameAvailable(patch.nickname, userId);
    if (!check.normalized) {
      return {
        success: false,
        statusCode: 400,
        errorCode: 'INVALID_NICKNAME',
        error: 'Некорректный никнейм (2–32 символа: буквы RU/MN/EN, цифры, _ . -)',
      };
    }
    if (!check.available) {
      return {
        success: false,
        statusCode: 409,
        errorCode: 'NICKNAME_TAKEN',
        error: 'Этот никнейм уже занят. Выберите другой.',
      };
    }
    session.nickname = check.normalized;
    session.nicknameLower = check.normalized.toLowerCase();
  }

  if (patch.preferredLang === 'ru' || patch.preferredLang === 'mn' || patch.preferredLang === 'en') {
    session.preferredLang = patch.preferredLang;
  }

  persistStore();
  return { success: true, session };
}

export function listPublicAccountsForAdmin(query?: string) {
  const q = (query || '').trim().toLowerCase();
  const rows = Array.from(getSessionMap().values())
    .filter((s) => !s.userId.startsWith('g_'))
    .map((s) => ({
      userId: s.userId,
      name: s.name,
      nickname: s.nickname || '',
      email: s.email,
      preferredLang: s.preferredLang || 'ru',
      role: s.role,
      plan: s.plan,
      emailVerified: s.emailVerified !== false,
      authProviders: s.authProviders || [],
      createdAt: s.createdAt,
      lastActiveAt: s.lastActiveAt,
    }))
    .filter((row) => {
      if (!q) return true;
      return (
        row.name.toLowerCase().includes(q) ||
        row.nickname.toLowerCase().includes(q) ||
        row.email.toLowerCase().includes(q)
      );
    })
    .sort((a, b) => b.lastActiveAt - a.lastActiveAt);

  return {
    total: rows.length,
    accounts: rows.slice(0, 200),
  };
}

export function sanitizePublicUser(s: UserSessionData) {
  return {
    userId: s.userId,
    email: s.email,
    name: s.name,
    nickname: s.nickname || '',
    preferredLang: s.preferredLang || 'ru',
    role: s.role,
    plan: s.plan,
    hasPassword: Boolean(s.passwordHash),
    emailVerified: s.emailVerified !== false,
    authProviders: s.authProviders || [],
    safetyPolicy: computeEffectiveSafetyPolicy(s),
  };
}

export function getUserSafetyPolicy(userId: string): EffectiveSafetyPolicy | null {
  const session = findSessionByUserId(userId);
  if (!session) return null;
  return computeEffectiveSafetyPolicy(session);
}

export function updateUserSafetyPolicy(
  userId: string,
  patch: {
    ageCategory?: AgeBandCategory;
    accountType?: AccountType;
    schoolDomain?: string;
    parentEmail?: string;
    confirmParentalConsent?: boolean;
    chatRetentionDays?: number;
  }
): EffectiveSafetyPolicy | null {
  const session = findSessionByUserId(userId);
  if (!session) return null;

  if (patch.ageCategory) session.ageCategory = patch.ageCategory;
  if (patch.accountType) session.accountType = patch.accountType;
  if (patch.schoolDomain !== undefined) {
    const clean = patch.schoolDomain.trim().toLowerCase();
    session.schoolDomain = clean || undefined;
  }
  if (patch.parentEmail !== undefined) {
    const clean = patch.parentEmail.trim().toLowerCase();
    session.parentEmail = clean || undefined;
  }
  if (patch.chatRetentionDays !== undefined) {
    session.chatRetentionDays = Math.max(7, Math.min(365, Math.round(patch.chatRetentionDays)));
  }

  const effectiveAge = session.ageCategory || 'adult';
  if (effectiveAge === 'under_13') {
    if (patch.confirmParentalConsent && session.parentEmail) {
      session.parentalConsentStatus = 'verified';
      session.parentConsentUpdatedAt = new Date().toISOString();
    } else if (session.parentalConsentStatus !== 'verified' || patch.ageCategory === 'under_13') {
      if (!patch.confirmParentalConsent) {
        session.parentalConsentStatus = 'pending';
        session.parentConsentUpdatedAt = new Date().toISOString();
      }
    }
  } else {
    session.parentalConsentStatus = 'not_required';
  }

  persistStore();
  return computeEffectiveSafetyPolicy(session);
}

export function markUserPrunedNow(userId: string): string | null {
  const session = findSessionByUserId(userId);
  if (!session) return null;
  const iso = new Date().toISOString();
  session.lastPrunedAt = iso;
  persistStore();
  return iso;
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

export function hasClaimedAdminAccount(): boolean {
  for (const s of getSessionMap().values()) {
    if (s.role === 'admin' && Boolean(s.passwordHash)) {
      return true;
    }
  }
  return false;
}

export function isAdminBootstrapAvailable(): boolean {
  return !getAdminSecret() && !hasClaimedAdminAccount();
}

export function verifyAdminPassword(password: string): boolean {
  const adminEmail = getEffectiveAdminEmail();
  if (!adminEmail) return false;
  // Configured ADMIN_SECRET always takes priority over any claimed fallback password
  if (getAdminSecret()) {
    return verifyAdminEnvSecret(password);
  }
  const existingAdmin = findSessionByEmail(adminEmail);
  if (existingAdmin?.passwordHash) {
    return verifyAdminHashWithVariants(password, existingAdmin.passwordHash);
  }
  return false;
}

export function claimInitialAdminAccount(params: {
  email: string;
  password: string;
  name?: string;
}): {
  success: boolean;
  statusCode?: number;
  errorCode?: string;
  token?: string;
  session?: UserSessionData;
  error?: string;
} {
  if (getAdminSecret()) {
    return {
      success: false,
      statusCode: 403,
      errorCode: 'ADMIN_ENV_CONFIGURED',
      error: 'Первичная настройка недоступна: задан ADMIN_SECRET в переменных среды.',
    };
  }
  if (hasClaimedAdminAccount()) {
    return {
      success: false,
      statusCode: 403,
      errorCode: 'ADMIN_ALREADY_CLAIMED',
      error: 'Администратор уже настроен. Используйте обычный вход.',
    };
  }

  const normalized = params.email.trim().toLowerCase();
  const configuredAdminEmail = getEffectiveAdminEmail();
  if (configuredAdminEmail && normalized !== configuredAdminEmail) {
    return {
      success: false,
      statusCode: 403,
      errorCode: 'ADMIN_EMAIL_MISMATCH',
      error: 'Email не совпадает с настроенным ADMIN_EMAIL.',
    };
  }

  const map = getSessionMap();
  const existing = findSessionByEmail(normalized);
  if (existing && existing.role !== 'admin' && existing.passwordHash) {
    return {
      success: false,
      statusCode: 409,
      errorCode: 'ACCOUNT_EXISTS',
      error: 'Аккаунт с этим email уже существует. Используйте другой email администратора.',
    };
  }

  const now = Date.now();
  let target = existing;
  if (!target) {
    const newId = 'u_' + crypto.randomBytes(8).toString('hex');
    target = {
      userId: newId,
      email: normalized,
      name: params.name?.trim() || (normalized === 'ankhaaamaraa49@gmail.com' ? 'Амаржаргал' : 'Администратор'),
      role: 'admin',
      plan: 'ultra',
      passwordHash: hashPassword(params.password),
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
  } else {
    target.role = 'admin';
    target.plan = 'ultra';
    target.emailVerified = true;
    target.passwordHash = hashPassword(params.password);
    target.tokenVersion = (target.tokenVersion ?? 1) + 1;
    if (params.name?.trim()) {
      target.name = params.name.trim();
    }
    ensureProviderLinked(target, 'password');
    refreshSessionWindow(target);
  }

  persistStore();
  const token = generateSessionToken(target.userId, target.role, target.tokenVersion ?? 1);
  return { success: true, token, session: target };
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
  nickname?: string;
  preferredLang?: UserLanguage;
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
  const adminEmail = getEffectiveAdminEmail();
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
      const requestedNick = params.nickname ? isNicknameAvailable(params.nickname) : null;
      const effectiveNick =
        requestedNick && requestedNick.available && requestedNick.normalized
          ? requestedNick.normalized
          : isAdminTarget
          ? 'Amarjargal'
          : deriveFallbackNickname(params.name?.trim() || normalized);
      target = {
        userId: newId,
        email: normalized,
        name: params.name?.trim() || (isAdminTarget ? 'Амаржаргал' : normalized.split('@')[0]),
        nickname: effectiveNick,
        nicknameLower: effectiveNick.toLowerCase(),
        preferredLang:
          params.preferredLang === 'ru' ||
          params.preferredLang === 'mn' ||
          params.preferredLang === 'en'
            ? params.preferredLang
            : 'ru',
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
      if (!target.nickname) {
        const nick = isAdminTarget
          ? 'Amarjargal'
          : deriveFallbackNickname(target.name || normalized);
        target.nickname = nick;
        target.nicknameLower = nick.toLowerCase();
      }
      if (params.preferredLang && !target.preferredLang) {
        target.preferredLang = params.preferredLang;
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
    if (isAdminTarget) {
      if (getAdminSecret()) {
        if (!verifyAdminEnvSecret(password)) {
          return {
            success: false,
            statusCode: 403,
            errorCode: 'ADMIN_REGISTRATION_RESTRICTED',
            token: '',
            session: null,
            error: 'Регистрация администраторского email требует подтверждённого секрета среды',
          };
        }
      } else if (!hasClaimedAdminAccount()) {
        const claim = claimInitialAdminAccount({
          email: normalized,
          password,
          name: params.name || 'Амаржаргал',
        });
        if (claim.success && claim.session && claim.token) {
          return {
            success: true,
            statusCode: 201,
            token: claim.token,
            session: claim.session,
          };
        }
        return {
          success: false,
          statusCode: claim.statusCode || 400,
          errorCode: claim.errorCode || 'ADMIN_CLAIM_FAILED',
          token: '',
          session: null,
          error: claim.error || 'Не удалось зарегистрировать администратора',
        };
      } else {
        const existingAdmin = findSessionByEmail(normalized);
        if (existingAdmin?.passwordHash && verifyAdminPassword(password)) {
          const token = generateSessionToken(existingAdmin.userId, existingAdmin.role, existingAdmin.tokenVersion ?? 1);
          return { success: true, token, session: existingAdmin };
        }
        return {
          success: false,
          statusCode: 409,
          errorCode: 'ACCOUNT_EXISTS',
          token: '',
          session: null,
          error: 'Аккаунт администратора уже зарегистрирован. Выполните обычный вход по паролю.',
        };
      }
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

  const canBootstrapAdminWithEnvSecret =
    !isAdminTarget &&
    !adminEmail &&
    Boolean(getAdminSecret()) &&
    !hasClaimedAdminAccount() &&
    verifyAdminEnvSecret(password);

  // Login mode
  if (isAdminTarget) {
    const adminSecret = getAdminSecret();
    if (adminSecret) {
      if (!verifyAdminEnvSecret(password)) {
        return {
          success: false,
          statusCode: 401,
          errorCode: 'INVALID_CREDENTIALS',
          token: '',
          session: null,
          error: 'Неверный email или пароль',
        };
      }
    } else if (existing?.passwordHash) {
      if (!verifyAdminHashWithVariants(password, existing.passwordHash)) {
        return {
          success: false,
          statusCode: 401,
          errorCode: 'INVALID_CREDENTIALS',
          token: '',
          session: null,
          error: 'Неверный email или пароль',
        };
      }
    } else {
      const trimmed = password.trim();
      const lower = trimmed.toLowerCase();
      const isDefaultOwnerPass =
        !isIsolatedTestEnvironment() &&
        normalized === DEFAULT_OWNER_ADMIN_EMAIL &&
        !hasClaimedAdminAccount() &&
        (lower === 'амар1234' || lower === 'amar1234');
      if (!isDefaultOwnerPass) {
        if (existing && !existing.passwordHash) {
          return {
            success: false,
            statusCode: 401,
            errorCode: 'PASSWORD_NOT_SET',
            token: '',
            session: null,
            error:
              'Для этого аккаунта пароль ещё не задан. Войдите через Google и задайте пароль в профиле.',
          };
        }
        return {
          success: false,
          statusCode: 401,
          errorCode: 'INVALID_CREDENTIALS',
          token: '',
          session: null,
          error: 'Неверный email или пароль',
        };
      }
    }

    if (!existing) {
      const claim = claimInitialAdminAccount({
        email: normalized,
        password: password.trim(),
        name: params.name || (normalized === DEFAULT_OWNER_ADMIN_EMAIL ? 'Амаржаргал' : 'Администратор'),
      });
      if (claim.success && claim.session && claim.token) {
        return {
          success: true,
          token: claim.token,
          session: claim.session,
        };
      }
    } else {
      let mutated = false;
      if (existing.role !== 'admin') {
        existing.role = 'admin';
        mutated = true;
      }
      if (existing.plan !== 'ultra') {
        existing.plan = 'ultra';
        mutated = true;
      }
      if (!existing.emailVerified) {
        existing.emailVerified = true;
        mutated = true;
      }
      if (adminSecret && !existing.passwordHash) {
        existing.passwordHash = hashPassword(password);
        mutated = true;
      }
      refreshSessionWindow(existing);
      if (mutated) {
        persistStore();
      } else {
        scheduleJsonStoreWrite(STORE_FILENAME, Array.from(map.values()).filter((s) => !s.userId.startsWith('g_')));
      }
      const token = generateSessionToken(existing.userId, existing.role, existing.tokenVersion ?? 1);
      return { success: true, token, session: existing };
    }
  } else if (!canBootstrapAdminWithEnvSecret) {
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
    if (existing.role === 'admin' && getAdminSecret()) {
      if (!verifyAdminEnvSecret(password)) {
        return {
          success: false,
          statusCode: 401,
          errorCode: 'INVALID_CREDENTIALS',
          token: '',
          session: null,
          error: 'Неверный email или пароль',
        };
      }
    } else {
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
      const isMatch =
        existing.role === 'admin'
          ? verifyAdminHashWithVariants(password, existing.passwordHash)
          : verifyPassword(password, existing.passwordHash);
      if (!isMatch) {
        return {
          success: false,
          statusCode: 401,
          errorCode: 'INVALID_CREDENTIALS',
          token: '',
          session: null,
          error: 'Неверный email или пароль',
        };
      }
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
  if (!target && (isAdminTarget || canBootstrapAdminWithEnvSecret)) {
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
    if (isAdminTarget || canBootstrapAdminWithEnvSecret) {
      target.role = 'admin';
      target.plan = 'ultra';
      target.emailVerified = true;
      if (canBootstrapAdminWithEnvSecret) {
        target.passwordHash = hashPassword(password);
      }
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
  nickname?: string;
  preferredLang?: UserLanguage;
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
  const adminEmail = getEffectiveAdminEmail();
  if (adminEmail && normalized === adminEmail) {
    if (getAdminSecret()) {
      if (!verifyAdminEnvSecret(params.password)) {
        return {
          success: false,
          statusCode: 403,
          errorCode: 'ADMIN_REGISTRATION_RESTRICTED',
          error: 'Регистрация администраторского email требует подтверждённого секрета среды',
        };
      }
    } else if (!hasClaimedAdminAccount()) {
      const claimed = claimInitialAdminAccount({
        email: normalized,
        password: params.password,
        name: params.name || 'Амаржаргал',
      });
      if (claimed.success && claimed.session) {
        return {
          success: true,
          statusCode: 201,
          token: claimed.token,
          session: claimed.session,
          requiresVerification: false,
        };
      }
      return {
        success: false,
        statusCode: claimed.statusCode || 400,
        errorCode: claimed.errorCode || 'ADMIN_CLAIM_FAILED',
        error: claimed.error || 'Не удалось зарегистрировать администратора',
      };
    } else {
      const existingAdmin = findSessionByEmail(normalized);
      if (existingAdmin?.passwordHash && verifyAdminPassword(params.password)) {
        const token = generateSessionToken(existingAdmin.userId, existingAdmin.role, existingAdmin.tokenVersion ?? 1);
        return {
          success: true,
          statusCode: 200,
          token,
          session: existingAdmin,
          requiresVerification: false,
        };
      }
      return {
        success: false,
        statusCode: 409,
        errorCode: 'ACCOUNT_EXISTS',
        error: 'Аккаунт администратора уже зарегистрирован. Выполните обычный вход по паролю.',
      };
    }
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

  let chosenNickname: string;
  if (params.nickname && params.nickname.trim()) {
    const check = isNicknameAvailable(params.nickname);
    if (!check.normalized) {
      return {
        success: false,
        statusCode: 400,
        errorCode: 'INVALID_NICKNAME',
        error: 'Никнейм может содержать 2–32 символа (буквы RU/MN/EN, цифры, _ . -).',
      };
    }
    if (!check.available) {
      return {
        success: false,
        statusCode: 409,
        errorCode: 'NICKNAME_TAKEN',
        error: 'Этот никнейм уже занят. Выберите другой.',
      };
    }
    chosenNickname = check.normalized;
  } else {
    chosenNickname = deriveFallbackNickname(params.name?.trim() || normalized);
  }

  const map = getSessionMap();
  const newId = 'u_' + crypto.randomBytes(8).toString('hex');
  const now = Date.now();
  const created: UserSessionData = {
    userId: newId,
    email: normalized,
    name: params.name?.trim() || normalized.split('@')[0],
    nickname: chosenNickname,
    nicknameLower: chosenNickname.toLowerCase(),
    preferredLang:
      params.preferredLang === 'ru' ||
      params.preferredLang === 'mn' ||
      params.preferredLang === 'en'
        ? params.preferredLang
        : 'ru',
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
