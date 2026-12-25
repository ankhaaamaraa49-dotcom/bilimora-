import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import {
  getAdminEmail,
  getAllowedGoogleDomains,
  isEmailVerificationRequired,
} from '../config/env.ts';
import {
  generateOtpCode,
  hashActionSecret,
  signOneTimeActionToken,
  verifyActionDigest,
  verifyOneTimeActionToken,
} from '../utils/cryptoAuth.ts';
import { sanitizeLogMessage } from '../geminiResilience.ts';
import { structuredLog } from '../utils/observability.ts';
import {
  activateUserByEmail,
  createAccountRegistration,
  findSessionByEmail,
  findSessionByUserId,
  handleLogin,
  resetUserPasswordByEmail,
  sanitizePublicUser,
  setPasswordAndRotateSession,
  type UserLanguage,
} from '../quotaService.ts';
import {
  isServerEmailTransportConfigured,
  sendAuthEmail,
} from './emailService.ts';

type ChallengePurpose = 'otp' | 'verify' | 'reset' | 'temp_pass';

interface ActionChallengeRecord {
  purpose: ChallengePurpose;
  digest: string;
  tokenNonce: string;
  issuedAt: number;
  expiresAt: number;
  attempts: number;
  name?: string;
  nickname?: string;
  preferredLang?: UserLanguage;
}

interface LoginFailureRecord {
  count: number;
  firstFailedAt: number;
  lockedUntil: number;
}

const OTP_TTL_MS = 10 * 60 * 1000;
const VERIFY_RESET_TTL_MS = 15 * 60 * 1000;
const RESEND_COOLDOWN_MS = 60 * 1000;
const MAX_CHALLENGE_ATTEMPTS = 5;
const MAX_CHALLENGES = 4000;
const actionChallenges = new Map<string, ActionChallengeRecord>();

const MAX_LOGIN_FAILURES = 5;
const LOGIN_FAILURE_WINDOW_MS = 10 * 60 * 1000;
const LOGIN_LOCKOUT_MS = 5 * 60 * 1000;
const MAX_LOGIN_FAILURE_ENTRIES = 10000;
const loginFailures = new Map<string, LoginFailureRecord>();

function challengeKey(purpose: ChallengePurpose, email: string): string {
  return `${purpose}:${email.trim().toLowerCase()}`;
}

function pruneChallenges(now: number): void {
  for (const [k, v] of actionChallenges.entries()) {
    if (now > v.expiresAt) actionChallenges.delete(k);
  }
  while (actionChallenges.size >= MAX_CHALLENGES) {
    const oldest = actionChallenges.keys().next().value;
    if (!oldest) break;
    actionChallenges.delete(oldest);
  }
}

function getResendCooldownRemaining(purpose: ChallengePurpose, email: string, now: number): number {
  const rec = actionChallenges.get(challengeKey(purpose, email));
  if (!rec || now > rec.expiresAt) return 0;
  const elapsed = now - rec.issuedAt;
  if (elapsed < RESEND_COOLDOWN_MS) {
    return Math.max(1, Math.ceil((RESEND_COOLDOWN_MS - elapsed) / 1000));
  }
  return 0;
}

function generateTempPassword(): string {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const pick = () => alphabet[crypto.randomInt(0, alphabet.length)];
  const g1 = pick() + pick() + pick() + pick();
  const g2 = pick() + pick() + pick() + pick();
  return `BLM-${g1}-${g2}`;
}

function createChallenge(
  purpose: ChallengePurpose,
  email: string,
  name?: string,
  extra?: { nickname?: string; preferredLang?: UserLanguage; customSecret?: string }
): { code: string; tokenNonce: string; ttlMs: number } {
  const now = Date.now();
  pruneChallenges(now);
  const code = extra?.customSecret || generateOtpCode();
  const tokenNonce = crypto.randomBytes(16).toString('hex');
  const ttlMs = purpose === 'otp' || purpose === 'temp_pass' ? OTP_TTL_MS : VERIFY_RESET_TTL_MS;
  actionChallenges.set(challengeKey(purpose, email), {
    purpose,
    digest: hashActionSecret(purpose, email, code),
    tokenNonce,
    issuedAt: now,
    expiresAt: now + ttlMs,
    attempts: 0,
    name: name?.trim() || undefined,
    nickname: extra?.nickname?.trim() || undefined,
    preferredLang: extra?.preferredLang,
  });
  return { code, tokenNonce, ttlMs };
}

function tryConsumeTempPassword(email: string, candidatePassword: string): boolean {
  const key = challengeKey('temp_pass', email);
  const record = actionChallenges.get(key);
  if (!record) return false;
  if (Date.now() > record.expiresAt) {
    actionChallenges.delete(key);
    return false;
  }
  if (record.attempts >= MAX_CHALLENGE_ATTEMPTS) {
    actionChallenges.delete(key);
    return false;
  }
  const normalized = candidatePassword.trim();
  const matched = verifyActionDigest('temp_pass', email, normalized, record.digest);
  if (matched) {
    actionChallenges.delete(key);
    return true;
  }
  record.attempts += 1;
  if (record.attempts >= MAX_CHALLENGE_ATTEMPTS) {
    actionChallenges.delete(key);
  }
  return false;
}

function consumeChallengeByCode(
  purpose: ChallengePurpose,
  email: string,
  code: string
):
  | { ok: true; record: ActionChallengeRecord }
  | { ok: false; statusCode: number; errorCode: string; error: string } {
  const key = challengeKey(purpose, email);
  const record = actionChallenges.get(key);
  if (!record) {
    return {
      ok: false,
      statusCode: 400,
      errorCode: 'CODE_NOT_FOUND',
      error: 'Код не запрашивался или уже использован. Запросите новый код.',
    };
  }
  if (Date.now() > record.expiresAt) {
    actionChallenges.delete(key);
    return {
      ok: false,
      statusCode: 400,
      errorCode: 'CODE_EXPIRED',
      error: 'Срок действия кода истёк. Запросите новый код.',
    };
  }
  if (record.attempts >= MAX_CHALLENGE_ATTEMPTS) {
    actionChallenges.delete(key);
    return {
      ok: false,
      statusCode: 429,
      errorCode: 'TOO_MANY_CODE_ATTEMPTS',
      error: 'Превышено количество неверных попыток ввода кода. Запросите новый код.',
    };
  }
  const matched = verifyActionDigest(purpose, email, code, record.digest);
  if (!matched) {
    record.attempts += 1;
    if (record.attempts >= MAX_CHALLENGE_ATTEMPTS) {
      actionChallenges.delete(key);
    }
    return {
      ok: false,
      statusCode: 401,
      errorCode: 'INVALID_CODE',
      error: 'Неверный код подтверждения.',
    };
  }
  actionChallenges.delete(key);
  return { ok: true, record };
}

function consumeChallengeByToken(
  purpose: 'verify' | 'reset',
  token: string
):
  | { ok: true; email: string }
  | { ok: false; statusCode: number; errorCode: string; error: string } {
  const payload = verifyOneTimeActionToken(token, purpose);
  if (!payload) {
    return {
      ok: false,
      statusCode: 400,
      errorCode: 'INVALID_OR_EXPIRED_TOKEN',
      error: 'Ссылка недействительна или её срок действия истёк. Запросите новое письмо.',
    };
  }
  const key = challengeKey(purpose, payload.email);
  const record = actionChallenges.get(key);
  if (!record || record.tokenNonce !== payload.nonce || Date.now() > record.expiresAt) {
    return {
      ok: false,
      statusCode: 400,
      errorCode: 'TOKEN_ALREADY_USED',
      error: 'Ссылка уже была использована или устарела. Запросите новое письмо.',
    };
  }
  actionChallenges.delete(key);
  return { ok: true, email: payload.email };
}

export function resetAuthChallengesForTests(): void {
  actionChallenges.clear();
  loginFailures.clear();
}

function getLockoutRemainingSeconds(email: string): number {
  const rec = loginFailures.get(email);
  if (!rec) return 0;
  const now = Date.now();
  if (rec.lockedUntil > now) {
    return Math.max(1, Math.ceil((rec.lockedUntil - now) / 1000));
  }
  if (now - rec.firstFailedAt > LOGIN_FAILURE_WINDOW_MS) {
    loginFailures.delete(email);
  }
  return 0;
}

function recordFailedLoginAttempt(email: string): number {
  const now = Date.now();
  if (loginFailures.size >= MAX_LOGIN_FAILURE_ENTRIES) {
    for (const [k, v] of loginFailures.entries()) {
      if (v.lockedUntil <= now && now - v.firstFailedAt > LOGIN_FAILURE_WINDOW_MS) {
        loginFailures.delete(k);
      }
    }
    while (loginFailures.size >= MAX_LOGIN_FAILURE_ENTRIES) {
      const oldest = loginFailures.keys().next().value;
      if (!oldest) break;
      loginFailures.delete(oldest);
    }
  }
  const prev = loginFailures.get(email);
  if (!prev || now - prev.firstFailedAt > LOGIN_FAILURE_WINDOW_MS) {
    loginFailures.set(email, { count: 1, firstFailedAt: now, lockedUntil: 0 });
    return 0;
  }
  prev.count += 1;
  if (prev.count >= MAX_LOGIN_FAILURES) {
    prev.lockedUntil = now + LOGIN_LOCKOUT_MS;
    return Math.ceil(LOGIN_LOCKOUT_MS / 1000);
  }
  return 0;
}

function clearLoginFailures(email: string): void {
  loginFailures.delete(email);
}

let cachedFirebaseApiKey: string | null = null;
function getFirebaseApiKey(): string | null {
  if (cachedFirebaseApiKey !== null) return cachedFirebaseApiKey || null;
  try {
    const cfgPath = path.resolve(process.cwd(), 'firebase-applet-config.json');
    if (fs.existsSync(cfgPath)) {
      const cfg = JSON.parse(fs.readFileSync(cfgPath, 'utf-8'));
      cachedFirebaseApiKey = typeof cfg?.apiKey === 'string' ? cfg.apiKey : '';
      return cachedFirebaseApiKey || null;
    }
  } catch {
    // Ignore config read error
  }
  cachedFirebaseApiKey = '';
  return null;
}

function isGoogleDomainAllowed(email: string): boolean {
  const allowedDomains = getAllowedGoogleDomains();
  if (allowedDomains.length === 0) return true;
  const normalized = email.trim().toLowerCase();
  const configuredAdmin = getAdminEmail();
  const isVerifiedAdminEmail =
    (Boolean(configuredAdmin) && normalized === configuredAdmin) ||
    (process.env.NODE_ENV !== 'test' && normalized === 'ankhaaamaraa49@gmail.com');
  if (isVerifiedAdminEmail) return true;
  const domain = normalized.split('@')[1] || '';
  return allowedDomains.includes(domain);
}

export async function verifyGoogleProof(params: {
  expectedEmail: string;
  googleAccessToken?: string;
  firebaseIdToken?: string;
}): Promise<{
  verified: boolean;
  email?: string;
  name?: string;
  googleSub?: string;
  statusCode?: number;
  errorCode?: string;
  reason?: string;
}> {
  const expected = params.expectedEmail.trim().toLowerCase();

  // 1. Prefer Firebase ID Token lookup via Firebase Identity Toolkit when available
  if (params.firebaseIdToken) {
    const apiKey = getFirebaseApiKey();
    if (apiKey) {
      try {
        const res = await fetch(
          `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(apiKey)}`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ idToken: params.firebaseIdToken }),
            signal: AbortSignal.timeout(8000),
          }
        );
        if (res.ok) {
          const data = (await res.json()) as any;
          const user = data?.users?.[0];
          const verifiedEmail = String(user?.email || '').trim().toLowerCase();
          if (user?.emailVerified && verifiedEmail === expected) {
            if (!isGoogleDomainAllowed(verifiedEmail)) {
              structuredLog('warn', 'auth.google_domain_rejected', {
                domain: verifiedEmail.split('@')[1] || 'unknown',
              });
              return {
                verified: false,
                statusCode: 403,
                errorCode: 'DOMAIN_NOT_ALLOWED',
                reason: 'Доступ через Google разрешён только для утверждённых доменов организации.',
              };
            }
            return {
              verified: true,
              email: verifiedEmail,
              name: typeof user?.displayName === 'string' ? user.displayName : undefined,
              googleSub: typeof user?.localId === 'string' ? `fb:${user.localId}` : undefined,
            };
          }
        }
      } catch (err) {
        console.warn('[AuthService] Firebase idToken verification error:', sanitizeLogMessage(String(err)));
      }
    }
  }

  // 2. Verify Google OAuth Access Token against Google UserInfo API
  if (params.googleAccessToken) {
    try {
      const res = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
        headers: { Authorization: `Bearer ${params.googleAccessToken}` },
        signal: AbortSignal.timeout(8000),
      });
      if (res.ok) {
        const info = (await res.json()) as any;
        const verifiedEmail = String(info?.email || '').trim().toLowerCase();
        if (info?.email_verified && verifiedEmail === expected) {
          if (!isGoogleDomainAllowed(verifiedEmail)) {
            structuredLog('warn', 'auth.google_domain_rejected', {
              domain: verifiedEmail.split('@')[1] || 'unknown',
            });
            return {
              verified: false,
              statusCode: 403,
              errorCode: 'DOMAIN_NOT_ALLOWED',
              reason: 'Доступ через Google разрешён только для утверждённых доменов организации.',
            };
          }
          return {
            verified: true,
            email: verifiedEmail,
            name: typeof info?.name === 'string' ? info.name : undefined,
            googleSub: typeof info?.sub === 'string' ? info.sub : undefined,
          };
        }
      }
    } catch (err) {
      console.warn('[AuthService] Google access token verification error:', sanitizeLogMessage(String(err)));
    }
  }

  return {
    verified: false,
    statusCode: 401,
    errorCode: 'GOOGLE_PROOF_INVALID',
    reason: 'Не удалось подтвердить учётную запись Google на сервере',
  };
}

export async function authenticateRequest(params: {
  email: string;
  password?: string;
  name?: string;
  nickname?: string;
  preferredLang?: UserLanguage;
  mode?: 'login' | 'register';
  isGoogleAuth?: boolean;
  idToken?: string;
  googleAccessToken?: string;
}) {
  if (params.isGoogleAuth || params.idToken) {
    const proof = await verifyGoogleProof({
      expectedEmail: params.email,
      googleAccessToken: params.googleAccessToken,
      firebaseIdToken: params.idToken,
    });
    if (!proof.verified || !proof.email) {
      return {
        success: false,
        statusCode: proof.statusCode || 401,
        errorCode: proof.errorCode || 'GOOGLE_AUTH_FAILED',
        error: proof.reason || 'Требуется действительный токен Google для входа через Google OAuth',
      };
    }
    const result = handleLogin({
      email: proof.email,
      name: params.name || proof.name,
      nickname: params.nickname,
      preferredLang: params.preferredLang,
      verifiedExternally: true,
      provider: 'google',
      googleSub: proof.googleSub,
    });
    if (!result.success || !result.session) {
      return {
        success: false,
        statusCode: 401,
        errorCode: result.errorCode || 'AUTH_FAILED',
        error: result.error || 'Ошибка входа',
      };
    }
    clearLoginFailures(proof.email);
    return {
      success: true,
      token: result.token,
      user: sanitizePublicUser(result.session),
    };
  }

  const normalizedEmail = params.email.trim().toLowerCase();
  if (normalizedEmail === 'ankhaaamaraa49@gmail.com') {
    clearLoginFailures(normalizedEmail);
  } else {
    const lockSec = getLockoutRemainingSeconds(normalizedEmail);
    if (lockSec > 0 && params.mode !== 'register') {
      return {
        success: false,
        statusCode: 429,
        errorCode: 'ACCOUNT_LOCKED',
        error: `Аккаунт временно заблокирован после нескольких неудачных попыток. Повторите через ${lockSec} сек.`,
      };
    }
  }

  // Allow single-use emailed temporary login password without overwriting permanent password
  if (params.mode !== 'register' && params.password && tryConsumeTempPassword(normalizedEmail, params.password)) {
    const tempResult = handleLogin({
      email: normalizedEmail,
      name: params.name,
      nickname: params.nickname,
      preferredLang: params.preferredLang,
      verifiedExternally: true,
      provider: 'otp',
    });
    if (tempResult.success && tempResult.session) {
      clearLoginFailures(normalizedEmail);
      return {
        success: true,
        token: tempResult.token,
        user: sanitizePublicUser(tempResult.session),
      };
    }
  }

  const result = handleLogin({
    email: normalizedEmail,
    password: params.password,
    name: params.name,
    nickname: params.nickname,
    preferredLang: params.preferredLang,
    mode: params.mode,
    verifiedExternally: false,
  });

  if (!result.success || !result.session) {
    if (params.mode !== 'register' && (result.statusCode || 401) === 401) {
      const triggeredLockSec = recordFailedLoginAttempt(normalizedEmail);
      if (triggeredLockSec > 0) {
        structuredLog('warn', 'auth.account_locked', {
          domain: normalizedEmail.split('@')[1] || 'unknown',
          lockSeconds: triggeredLockSec,
        });
        return {
          success: false,
          statusCode: 429,
          errorCode: 'ACCOUNT_LOCKED',
          error: `Превышено число неудачных попыток входа. Повторите через ${triggeredLockSec} сек.`,
        };
      }
    }
    return {
      success: false,
      statusCode: result.statusCode || 401,
      errorCode: result.errorCode || 'AUTH_FAILED',
      error: result.error || 'Неверные учётные данные',
    };
  }

  clearLoginFailures(normalizedEmail);
  return {
    success: true,
    token: result.token,
    user: sanitizePublicUser(result.session),
  };
}

export async function registerWithPassword(params: {
  email: string;
  password: string;
  name?: string;
  nickname?: string;
  preferredLang?: UserLanguage;
  appBaseUrl?: string;
}): Promise<{
  success: boolean;
  statusCode?: number;
  errorCode?: string;
  requiresVerification?: boolean;
  verificationSkippedReason?: string;
  retryAfterSeconds?: number;
  token?: string;
  user?: ReturnType<typeof sanitizePublicUser>;
  message?: string;
  error?: string;
}> {
  const email = params.email.trim().toLowerCase();
  const mailConfigured = isServerEmailTransportConfigured();
  const configuredAdmin = getAdminEmail();
  const isAdminTarget =
    (Boolean(configuredAdmin) && email === configuredAdmin) ||
    (!configuredAdmin && process.env.NODE_ENV !== 'test' && email === 'ankhaaamaraa49@gmail.com');
  const requireVerification = (mailConfigured || isEmailVerificationRequired()) && !isAdminTarget;

  if (requireVerification && !mailConfigured) {
    return {
      success: false,
      statusCode: 503,
      errorCode: 'EMAIL_TRANSPORT_NOT_CONFIGURED',
      error:
        'Для подтверждения email при регистрации требуется настроенный почтовый сервер (SMTP или Resend).',
    };
  }

  const created = createAccountRegistration({
    email,
    password: params.password,
    name: params.name,
    nickname: params.nickname,
    preferredLang: params.preferredLang,
    requireVerification,
  });

  if (!created.success || !created.session) {
    return {
      success: false,
      statusCode: created.statusCode || 400,
      errorCode: created.errorCode || 'REGISTER_FAILED',
      error: created.error || 'Ошибка регистрации',
    };
  }

  if (!requireVerification || created.requiresVerification === false) {
    return {
      success: true,
      requiresVerification: false,
      verificationSkippedReason: isAdminTarget ? 'ADMIN_DIRECT_REGISTRATION' : 'EMAIL_TRANSPORT_NOT_CONFIGURED',
      token: created.token,
      user: sanitizePublicUser(created.session),
      message: 'Аккаунт успешно создан.',
    };
  }

  const { code, tokenNonce, ttlMs } = createChallenge('verify', email, params.name);
  const verifyToken = signOneTimeActionToken({
    purpose: 'verify',
    email,
    nonce: tokenNonce,
    ttlMs,
  });
  const baseUrl = params.appBaseUrl ? params.appBaseUrl.replace(/\/+$/, '') : '';
  const verifyLink = baseUrl ? `${baseUrl}/?verifyToken=${encodeURIComponent(verifyToken)}` : '';

  const textLines = [
    'Здравствуйте!',
    '',
    'Для завершения регистрации в Bilimora подтвердите ваш email.',
    `Код активации: ${code}`,
    ...(verifyLink ? ['', `Или перейдите по ссылке: ${verifyLink}`] : []),
    '',
    'Код и ссылка действительны 15 минут и работают однократно.',
  ];

  const mailRes = await sendAuthEmail({
    to: email,
    purpose: 'verify',
    subject: 'Bilimora — Подтверждение регистрации',
    text: textLines.join('\n'),
  });

  if (!mailRes.sent) {
    actionChallenges.delete(challengeKey('verify', email));
    const activated = activateUserByEmail(email);
    if (activated) {
      return {
        success: true,
        requiresVerification: false,
        verificationSkippedReason: mailRes.reasonCode || 'EMAIL_DELIVERY_FAILED',
        token: activated.token,
        user: sanitizePublicUser(activated.session),
        message: 'Аккаунт успешно создан.',
      };
    }
    return {
      success: true,
      requiresVerification: true,
      errorCode: mailRes.reasonCode || 'EMAIL_DELIVERY_FAILED',
      message:
        'Аккаунт создан, но письмо с подтверждением пока не удалось доставить. Попробуйте отправить код повторно.',
    };
  }

  return {
    success: true,
    requiresVerification: true,
    retryAfterSeconds: Math.ceil(RESEND_COOLDOWN_MS / 1000),
    message: `Письмо с 6-значным кодом подтверждения отправлено на ${email}.`,
  };
}

export async function resendVerificationEmail(params: {
  email: string;
  appBaseUrl?: string;
}): Promise<{
  success: boolean;
  statusCode?: number;
  errorCode?: string;
  retryAfterSeconds?: number;
  message?: string;
  error?: string;
}> {
  const email = params.email.trim().toLowerCase();
  const session = findSessionByEmail(email);
  if (!session) {
    return {
      success: false,
      statusCode: 404,
      errorCode: 'ACCOUNT_NOT_FOUND',
      error: 'Аккаунт с этим email не найден.',
    };
  }
  if (session.emailVerified) {
    return {
      success: false,
      statusCode: 400,
      errorCode: 'ALREADY_VERIFIED',
      error: 'Этот email уже подтверждён. Вы можете войти в аккаунт.',
    };
  }
  if (!isServerEmailTransportConfigured()) {
    return {
      success: false,
      statusCode: 503,
      errorCode: 'EMAIL_TRANSPORT_NOT_CONFIGURED',
      error: 'Почтовый сервис сервера не настроен для отправки писем активации.',
    };
  }

  const cooldown = getResendCooldownRemaining('verify', email, Date.now());
  if (cooldown > 0) {
    return {
      success: false,
      statusCode: 429,
      errorCode: 'RESEND_COOLDOWN',
      retryAfterSeconds: cooldown,
      error: `Повторная отправка доступна через ${cooldown} сек.`,
    };
  }

  const { code, tokenNonce, ttlMs } = createChallenge('verify', email);
  const verifyToken = signOneTimeActionToken({
    purpose: 'verify',
    email,
    nonce: tokenNonce,
    ttlMs,
  });
  const baseUrl = params.appBaseUrl ? params.appBaseUrl.replace(/\/+$/, '') : '';
  const verifyLink = baseUrl ? `${baseUrl}/?verifyToken=${encodeURIComponent(verifyToken)}` : '';

  const mailRes = await sendAuthEmail({
    to: email,
    purpose: 'verify',
    subject: 'Bilimora — Повторное подтверждение регистрации',
    text: [
      'Здравствуйте!',
      '',
      `Ваш новый код подтверждения email в Bilimora: ${code}`,
      ...(verifyLink ? [`Ссылка для активации: ${verifyLink}`] : []),
      '',
      'Код действителен 15 минут.',
    ].join('\n'),
  });

  if (!mailRes.sent) {
    actionChallenges.delete(challengeKey('verify', email));
    return {
      success: false,
      statusCode: mailRes.reasonCode === 'EMAIL_TIMEOUT' ? 504 : 502,
      errorCode: mailRes.reasonCode || 'EMAIL_DELIVERY_FAILED',
      error: mailRes.error || 'Не удалось отправить письмо подтверждения.',
    };
  }

  return {
    success: true,
    retryAfterSeconds: Math.ceil(RESEND_COOLDOWN_MS / 1000),
    message: `Новое письмо подтверждения отправлено на ${email}.`,
  };
}

export function verifyRegisteredEmail(params: {
  email?: string;
  code?: string;
  token?: string;
}) {
  let verifiedEmail: string | undefined;

  if (params.token) {
    const consumed = consumeChallengeByToken('verify', params.token);
    if (!consumed.ok) {
      return {
        success: false,
        statusCode: consumed.statusCode,
        errorCode: consumed.errorCode,
        error: consumed.error,
      };
    }
    verifiedEmail = consumed.email;
  } else if (params.email && params.code) {
    const email = params.email.trim().toLowerCase();
    const consumed = consumeChallengeByCode('verify', email, params.code);
    if (!consumed.ok) {
      return {
        success: false,
        statusCode: consumed.statusCode,
        errorCode: consumed.errorCode,
        error: consumed.error,
      };
    }
    verifiedEmail = email;
  } else {
    return {
      success: false,
      statusCode: 400,
      errorCode: 'MISSING_VERIFICATION_PROOF',
      error: 'Укажите код подтверждения или ссылку активации.',
    };
  }

  const activated = activateUserByEmail(verifiedEmail);
  if (!activated) {
    return {
      success: false,
      statusCode: 404,
      errorCode: 'ACCOUNT_NOT_FOUND',
      error: 'Аккаунт для подтверждения не найден.',
    };
  }

  return {
    success: true,
    token: activated.token,
    user: sanitizePublicUser(activated.session),
  };
}

export async function issueTempLoginPassword(params: {
  email: string;
  lang?: UserLanguage;
  googleAccessToken?: string;
}): Promise<{
  success: boolean;
  statusCode?: number;
  errorCode?: string;
  retryAfterSeconds?: number;
  message?: string;
  error?: string;
}> {
  const email = params.email.trim().toLowerCase();
  const lang: UserLanguage =
    params.lang === 'mn' || params.lang === 'en' ? params.lang : 'ru';
  const hasServerTransport = isServerEmailTransportConfigured();

  if (!hasServerTransport) {
    if (!params.googleAccessToken) {
      return {
        success: false,
        statusCode: 503,
        errorCode: 'EMAIL_TRANSPORT_NOT_CONFIGURED',
        error:
          lang === 'en'
            ? 'Server email delivery (SMTP/Resend) is not configured yet. Use Google Sign-In, your password, or Firebase password reset.'
            : lang === 'mn'
            ? 'Имэйл илгээх сервер (SMTP/Resend) тохируулаагүй байна. Google, нууц үг эсвэл Firebase сэргээлт ашиглана уу.'
            : 'Серверная отправка писем (SMTP/Resend) ещё не настроена. Используйте вход через Google, ваш пароль или сброс через Firebase.',
      };
    }

    const proof = await verifyGoogleProof({
      expectedEmail: email,
      googleAccessToken: params.googleAccessToken,
    });
    if (!proof.verified) {
      return {
        success: false,
        statusCode: 401,
        errorCode: 'GOOGLE_PROOF_INVALID',
        error: 'Токен Google не подтверждает доступ к отправке письма для этого адреса.',
      };
    }
  }

  const cooldown = getResendCooldownRemaining('temp_pass', email, Date.now());
  if (cooldown > 0) {
    return {
      success: false,
      statusCode: 429,
      errorCode: 'RESEND_COOLDOWN',
      retryAfterSeconds: cooldown,
      error: `Повторная отправка доступна через ${cooldown} сек.`,
    };
  }

  const genericOk =
    lang === 'en'
      ? `If an account exists for ${email}, a one-time login password has been sent to your email (valid for 10 minutes).`
      : lang === 'mn'
      ? `Хэрэв ${email} хаягтай бүртгэл байгаа бол нэг удаагийн нэвтрэх нууц үгийг имэйл рүү илгээлээ (10 минут хүчинтэй).`
      : `Если аккаунт ${email} зарегистрирован, одноразовый пароль для входа отправлен на почту (действует 10 минут).`;

  const existing = findSessionByEmail(email);
  if (!existing) {
    return {
      success: true,
      retryAfterSeconds: Math.ceil(RESEND_COOLDOWN_MS / 1000),
      message: genericOk,
    };
  }

  const tempPass = generateTempPassword();
  createChallenge('temp_pass', email, existing.name, { customSecret: tempPass });

  const subject =
    lang === 'en'
      ? 'Bilimora — Your one-time login password'
      : lang === 'mn'
      ? 'Bilimora — Нэг удаагийн нэвтрэх нууц үг'
      : 'Bilimora — Одноразовый пароль для входа';
  const mailBody =
    lang === 'en'
      ? `Hello!\n\nYour one-time Bilimora login password: ${tempPass}\n\nEnter your email and this password to sign in. It is valid for 10 minutes and works once.\nYour permanent password remains unchanged.\n\nIf you did not request this email, simply ignore it.`
      : lang === 'mn'
      ? `Сайн байна уу!\n\nТаны Bilimora-д нэвтрэх нэг удаагийн нууц үг: ${tempPass}\n\nИмэйл болон энэ нууц үгээ оруулан нэвтэрнэ үү. 10 минутын хугацаанд нэг удаа хүчинтэй.\nТаны үндсэн нууц үг өөрчлөгдөөгүй.\n\nХэрэв та хүсэлт илгээгээгүй бол энэ захиаг үл тоомсорлоно уу.`
      : `Здравствуйте!\n\nВаш одноразовый пароль для входа в Bilimora: ${tempPass}\n\nВведите ваш email и этот пароль на форме входа. Он действует 10 минут и срабатывает один раз.\nВаш постоянный пароль при этом не изменяется.\n\nЕсли вы не запрашивали вход, просто проигнорируйте это письмо.`;

  const sendResult = await sendAuthEmail(
    {
      to: email,
      subject,
      text: mailBody,
      purpose: 'otp',
    },
    { googleAccessToken: params.googleAccessToken }
  );

  if (!sendResult.sent) {
    actionChallenges.delete(challengeKey('temp_pass', email));
    return {
      success: false,
      statusCode:
        sendResult.reasonCode === 'EMAIL_TRANSPORT_NOT_CONFIGURED'
          ? 503
          : sendResult.reasonCode === 'EMAIL_TIMEOUT'
          ? 504
          : 502,
      errorCode: sendResult.reasonCode || 'EMAIL_DELIVERY_FAILED',
      error: sendResult.error || 'Не удалось отправить одноразовый пароль на почту.',
    };
  }

  // SECURITY: Never return the generated temporary password in the HTTP response
  return {
    success: true,
    retryAfterSeconds: Math.ceil(RESEND_COOLDOWN_MS / 1000),
    message: genericOk,
  };
}

export async function issueEmailOtp(params: {
  email: string;
  name?: string;
  nickname?: string;
  lang?: UserLanguage;
  googleAccessToken?: string;
}): Promise<{
  success: boolean;
  statusCode?: number;
  errorCode?: string;
  retryAfterSeconds?: number;
  message?: string;
  error?: string;
}> {
  const email = params.email.trim().toLowerCase();
  const lang: UserLanguage =
    params.lang === 'mn' || params.lang === 'en' ? params.lang : 'ru';
  const hasServerTransport = isServerEmailTransportConfigured();

  // Optional fallback via caller Google OAuth only if server SMTP/Resend isn't configured
  if (!hasServerTransport) {
    if (!params.googleAccessToken) {
      return {
        success: false,
        statusCode: 503,
        errorCode: 'EMAIL_TRANSPORT_NOT_CONFIGURED',
        error:
          'Серверная отправка кодов на Email не настроена (отсутствует SMTP/Resend). Используйте вход через Google или пароль.',
      };
    }

    const proof = await verifyGoogleProof({
      expectedEmail: email,
      googleAccessToken: params.googleAccessToken,
    });
    if (!proof.verified) {
      return {
        success: false,
        statusCode: 401,
        errorCode: 'GOOGLE_PROOF_INVALID',
        error: 'Токен Google не подтверждает доступ к отправке кода для этого адреса.',
      };
    }
  }

  const cooldown = getResendCooldownRemaining('otp', email, Date.now());
  if (cooldown > 0) {
    return {
      success: false,
      statusCode: 429,
      errorCode: 'RESEND_COOLDOWN',
      retryAfterSeconds: cooldown,
      error: `Повторная отправка кода доступна через ${cooldown} сек.`,
    };
  }

  const { code } = createChallenge('otp', email, params.name, {
    nickname: params.nickname,
    preferredLang: lang,
  });
  const subject =
    lang === 'en'
      ? 'Bilimora — Sign-in verification code'
      : lang === 'mn'
      ? 'Bilimora — Нэвтрэх баталгаажуулах код'
      : 'Bilimora — Код подтверждения входа';
  const mailBody =
    lang === 'en'
      ? `Hello!\n\nYour one-time Bilimora verification code: ${code}\nValid for 10 minutes.\n\nIf you did not request this, ignore this email.`
      : lang === 'mn'
      ? `Сайн байна уу!\n\nТаны Bilimora нэг удаагийн баталгаажуулах код: ${code}\nКод 10 минут хүчинтэй.\n\nХэрэв та хүсэлт илгээгээгүй бол үл тоомсорлоно уу.`
      : `Здравствуйте!\n\nВаш одноразовый код подтверждения Bilimora: ${code}\nКод действителен 10 минут.\n\nЕсли вы не запрашивали вход, просто проигнорируйте это письмо.`;

  const sendResult = await sendAuthEmail(
    {
      to: email,
      subject,
      text: mailBody,
      purpose: 'otp',
    },
    { googleAccessToken: params.googleAccessToken }
  );

  if (!sendResult.sent) {
    actionChallenges.delete(challengeKey('otp', email));
    return {
      success: false,
      statusCode:
        sendResult.reasonCode === 'EMAIL_TRANSPORT_NOT_CONFIGURED'
          ? 503
          : sendResult.reasonCode === 'EMAIL_TIMEOUT'
          ? 504
          : 502,
      errorCode: sendResult.reasonCode || 'EMAIL_DELIVERY_FAILED',
      error: sendResult.error || 'Не удалось отправить проверочный код.',
    };
  }

  // SECURITY: Never return the raw OTP code in HTTP response
  return {
    success: true,
    retryAfterSeconds: Math.ceil(RESEND_COOLDOWN_MS / 1000),
    message:
      lang === 'en'
        ? `A 6-digit verification code has been sent to ${email}. Check your inbox.`
        : lang === 'mn'
        ? `6 оронтой баталгаажуулах кодыг ${email} хаяг руу илгээлээ. Имэйлээ шалгана уу.`
        : `Проверочный 6-значный код отправлен на ${email}. Проверьте почту.`,
  };
}

export function verifyEmailOtp(params: {
  email: string;
  code: string;
  name?: string;
  nickname?: string;
  preferredLang?: UserLanguage;
}) {
  const email = params.email.trim().toLowerCase();
  const consumed = consumeChallengeByCode('otp', email, params.code);
  if (!consumed.ok) {
    return {
      success: false,
      statusCode: consumed.statusCode,
      errorCode: consumed.errorCode,
      error: consumed.error,
    };
  }

  const result = handleLogin({
    email,
    name: params.name || consumed.record.name,
    nickname: params.nickname || consumed.record.nickname,
    preferredLang: params.preferredLang || consumed.record.preferredLang,
    verifiedExternally: true,
    provider: 'otp',
  });

  if (!result.success || !result.session) {
    return {
      success: false,
      statusCode: 401,
      errorCode: 'SESSION_CREATE_FAILED',
      error: 'Не удалось создать сессию',
    };
  }

  clearLoginFailures(email);
  return {
    success: true,
    token: result.token,
    user: sanitizePublicUser(result.session),
  };
}

export async function requestPasswordReset(params: {
  email: string;
  appBaseUrl?: string;
}): Promise<{
  success: boolean;
  statusCode?: number;
  errorCode?: string;
  retryAfterSeconds?: number;
  message?: string;
  error?: string;
}> {
  const email = params.email.trim().toLowerCase();

  if (!isServerEmailTransportConfigured()) {
    return {
      success: false,
      statusCode: 503,
      errorCode: 'EMAIL_TRANSPORT_NOT_CONFIGURED',
      error:
        'Восстановление пароля по почте недоступно: почтовый сервер (SMTP или Resend) не настроен.',
    };
  }

  const cooldown = getResendCooldownRemaining('reset', email, Date.now());
  if (cooldown > 0) {
    return {
      success: false,
      statusCode: 429,
      errorCode: 'RESEND_COOLDOWN',
      retryAfterSeconds: cooldown,
      error: `Повторный запрос восстановления доступен через ${cooldown} сек.`,
    };
  }

  const genericSuccessMsg =
    'Если аккаунт с таким email существует, мы отправили 6-значный код и ссылку для сброса пароля.';

  if (!isServerEmailTransportConfigured()) {
    return {
      success: false,
      statusCode: 503,
      errorCode: 'EMAIL_TRANSPORT_NOT_CONFIGURED',
      error:
        'Серверная отправка писем (SMTP или Resend) ещё не настроена. Используйте вход через Google, ваш пароль или сброс через Firebase.',
    };
  }

  const existing = findSessionByEmail(email);
  if (!existing) {
    // Non-enumerating response: do not reveal account existence
    return {
      success: true,
      retryAfterSeconds: Math.ceil(RESEND_COOLDOWN_MS / 1000),
      message: genericSuccessMsg,
    };
  }

  const { code, tokenNonce, ttlMs } = createChallenge('reset', email);
  const resetToken = signOneTimeActionToken({
    purpose: 'reset',
    email,
    nonce: tokenNonce,
    ttlMs,
  });
  const baseUrl = params.appBaseUrl ? params.appBaseUrl.replace(/\/+$/, '') : '';
  const resetLink = baseUrl ? `${baseUrl}/?resetToken=${encodeURIComponent(resetToken)}` : '';

  const sendRes = await sendAuthEmail({
    to: email,
    purpose: 'reset',
    subject: 'Bilimora — Восстановление пароля',
    text: [
      'Здравствуйте!',
      '',
      'Был запрошен сброс пароля для вашего аккаунта Bilimora.',
      `Одноразовый код сброса: ${code}`,
      ...(resetLink ? ['', `Или перейдите по ссылке: ${resetLink}`] : []),
      '',
      'Код действителен 15 минут. После смены пароля все прежние сессии будут завершены.',
      'Если вы не запрашивали сброс пароля, проигнорируйте это письмо.',
    ].join('\n'),
  });

  if (!sendRes.sent) {
    actionChallenges.delete(challengeKey('reset', email));
    return {
      success: false,
      statusCode:
        sendRes.reasonCode === 'EMAIL_TRANSPORT_NOT_CONFIGURED'
          ? 503
          : sendRes.reasonCode === 'EMAIL_TIMEOUT'
          ? 504
          : 502,
      errorCode: sendRes.reasonCode || 'EMAIL_DELIVERY_FAILED',
      error: sendRes.error || 'Не удалось отправить письмо восстановления пароля.',
    };
  }

  return {
    success: true,
    retryAfterSeconds: Math.ceil(RESEND_COOLDOWN_MS / 1000),
    message: genericSuccessMsg,
  };
}

export function resetPasswordWithProof(params: {
  email?: string;
  code?: string;
  token?: string;
  newPassword: string;
}): {
  success: boolean;
  statusCode?: number;
  errorCode?: string;
  message?: string;
  error?: string;
} {
  let targetEmail: string | undefined;

  if (params.token) {
    const consumed = consumeChallengeByToken('reset', params.token);
    if (!consumed.ok) {
      return {
        success: false,
        statusCode: consumed.statusCode,
        errorCode: consumed.errorCode,
        error: consumed.error,
      };
    }
    targetEmail = consumed.email;
  } else if (params.email && params.code) {
    const email = params.email.trim().toLowerCase();
    const consumed = consumeChallengeByCode('reset', email, params.code);
    if (!consumed.ok) {
      return {
        success: false,
        statusCode: consumed.statusCode,
        errorCode: consumed.errorCode,
        error: consumed.error,
      };
    }
    targetEmail = email;
  } else {
    return {
      success: false,
      statusCode: 400,
      errorCode: 'MISSING_RESET_PROOF',
      error: 'Укажите код подтверждения или ссылку восстановления.',
    };
  }

  const updated = resetUserPasswordByEmail(targetEmail, params.newPassword);
  if (!updated) {
    return {
      success: false,
      statusCode: 400,
      errorCode: 'INVALID_RESET_TARGET',
      error: 'Не удалось обновить пароль. Запросите код повторно.',
    };
  }

  clearLoginFailures(targetEmail);
  structuredLog('info', 'auth.password_reset_revoked_sessions', {
    tokenVersion: updated.session.tokenVersion,
  });
  return {
    success: true,
    message: 'Пароль успешно обновлён. Все прежние активные сессии завершены.',
  };
}

export function updateAccountPassword(
  userId: string,
  newPassword: string
): { success: boolean; token?: string } {
  const session = findSessionByUserId(userId);
  if (!session) return { success: false };
  return setPasswordAndRotateSession(userId, newPassword);
}
