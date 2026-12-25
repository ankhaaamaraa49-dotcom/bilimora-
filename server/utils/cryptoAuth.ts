import crypto from 'crypto';
import { getAdminSecret, getServerSecret } from '../config/env.ts';

export interface SignedSessionPayload {
  v: 1;
  iss: 'bilimora';
  uid: string;
  role: 'admin' | 'user';
  tv?: number;
  iat: number;
  exp: number;
}

export interface SignedActionPayload {
  v: 1;
  iss: 'bilimora-action';
  purpose: 'verify' | 'reset';
  email: string;
  nonce: string;
  iat: number;
  exp: number;
}

const DEFAULT_SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000; // 7 days

function base64UrlEncode(input: string | Buffer): string {
  return Buffer.from(input)
    .toString('base64')
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/g, '');
}

function base64UrlDecode(input: string): string {
  const padded = input.replace(/-/g, '+').replace(/_/g, '/');
  const padLen = (4 - (padded.length % 4)) % 4;
  return Buffer.from(padded + '='.repeat(padLen), 'base64').toString('utf-8');
}

function timingSafeEqualStr(a: string, b: string): boolean {
  const bufA = Buffer.from(a, 'utf-8');
  const bufB = Buffer.from(b, 'utf-8');
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

/**
 * Hashes a user password with a random 16-byte salt using scrypt (N=16384, r=8, p=1).
 */
export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64, { N: 16384, r: 8, p: 1 }).toString('hex');
  return `scrypt$${salt}$${derived}`;
}

/**
 * Verifies a plaintext password against a stored scrypt hash using constant-time comparison.
 */
export function verifyPassword(password: string, storedHash: string): boolean {
  if (!password || !storedHash) return false;
  const parts = storedHash.split('$');
  if (parts.length !== 3 || parts[0] !== 'scrypt') return false;
  const [, salt, expectedHex] = parts;
  if (!salt || !expectedHex) return false;

  try {
    const derived = crypto.scryptSync(password, salt, 64, { N: 16384, r: 8, p: 1 });
    const expected = Buffer.from(expectedHex, 'hex');
    if (derived.length !== expected.length) return false;
    return crypto.timingSafeEqual(derived, expected);
  } catch {
    return false;
  }
}

/**
 * Verifies against process.env.ADMIN_SECRET using SHA-256 digest timing-safe comparison.
 * Never uses any hardcoded fallback password.
 */
export function verifyAdminEnvSecret(candidate: string): boolean {
  const configured = getAdminSecret();
  if (!configured || !candidate) return false;
  const candDigest = crypto.createHash('sha256').update(candidate).digest();
  const confDigest = crypto.createHash('sha256').update(configured).digest();
  return crypto.timingSafeEqual(candDigest, confDigest);
}

/**
 * Creates a stateless HMAC-SHA256 signed session token: blm.<payloadB64Url>.<sigB64Url>
 */
export function signSessionToken(params: {
  uid: string;
  role: 'admin' | 'user';
  tokenVersion?: number;
  ttlMs?: number;
}): string {
  const now = Date.now();
  const payload: SignedSessionPayload = {
    v: 1,
    iss: 'bilimora',
    uid: params.uid,
    role: params.role,
    tv: params.tokenVersion ?? 1,
    iat: now,
    exp: now + (params.ttlMs ?? DEFAULT_SESSION_TTL_MS),
  };

  const encodedPayload = base64UrlEncode(JSON.stringify(payload));
  const sig = crypto
    .createHmac('sha256', getServerSecret())
    .update(`blm.${encodedPayload}`)
    .digest();
  const encodedSig = base64UrlEncode(sig);
  return `blm.${encodedPayload}.${encodedSig}`;
}

/**
 * Strictly validates an HMAC-SHA256 signed session token and returns its payload or null.
 * Rejects forged tokens, expired tokens, and legacy unsigned IDs.
 */
export function verifySessionToken(rawToken?: string | null): SignedSessionPayload | null {
  if (!rawToken || typeof rawToken !== 'string') return null;
  const cleaned = rawToken.replace(/^Bearer\s+/i, '').trim();
  const parts = cleaned.split('.');
  if (parts.length !== 3 || parts[0] !== 'blm') return null;

  const [, encodedPayload, providedSig] = parts;
  if (!encodedPayload || !providedSig) return null;

  const expectedSig = base64UrlEncode(
    crypto.createHmac('sha256', getServerSecret()).update(`blm.${encodedPayload}`).digest()
  );

  if (!timingSafeEqualStr(providedSig, expectedSig)) {
    return null;
  }

  try {
    const parsed = JSON.parse(base64UrlDecode(encodedPayload)) as SignedSessionPayload;
    if (
      parsed.v !== 1 ||
      parsed.iss !== 'bilimora' ||
      typeof parsed.uid !== 'string' ||
      !parsed.uid ||
      (parsed.role !== 'admin' && parsed.role !== 'user') ||
      typeof parsed.exp !== 'number' ||
      parsed.exp <= Date.now()
    ) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function generateOtpCode(): string {
  return String(crypto.randomInt(100000, 1000000));
}

export function hashActionSecret(
  purpose: 'otp' | 'verify' | 'reset' | 'temp_pass',
  email: string,
  secretValue: string
): string {
  return crypto
    .createHmac('sha256', getServerSecret())
    .update(`${purpose}:${email.trim().toLowerCase()}:${secretValue.trim()}`)
    .digest('hex');
}

export function verifyActionDigest(
  purpose: 'otp' | 'verify' | 'reset' | 'temp_pass',
  email: string,
  secretValue: string,
  expectedDigest: string
): boolean {
  const actual = hashActionSecret(purpose, email, secretValue);
  return timingSafeEqualStr(actual, expectedDigest);
}

export function hashOtpCode(email: string, code: string): string {
  return hashActionSecret('otp', email, code);
}

export function verifyOtpDigest(email: string, code: string, expectedDigest: string): boolean {
  return verifyActionDigest('otp', email, code, expectedDigest);
}

export function signOneTimeActionToken(params: {
  purpose: 'verify' | 'reset';
  email: string;
  nonce: string;
  ttlMs: number;
}): string {
  const now = Date.now();
  const payload: SignedActionPayload = {
    v: 1,
    iss: 'bilimora-action',
    purpose: params.purpose,
    email: params.email.trim().toLowerCase(),
    nonce: params.nonce,
    iat: now,
    exp: now + params.ttlMs,
  };
  const encodedPayload = base64UrlEncode(JSON.stringify(payload));
  const sig = crypto
    .createHmac('sha256', getServerSecret())
    .update(`blma.${encodedPayload}`)
    .digest();
  return `blma.${encodedPayload}.${base64UrlEncode(sig)}`;
}

export function verifyOneTimeActionToken(
  token: string,
  expectedPurpose: 'verify' | 'reset'
): SignedActionPayload | null {
  if (!token || typeof token !== 'string') return null;
  const parts = token.trim().split('.');
  if (parts.length !== 3 || parts[0] !== 'blma') return null;

  const [, encodedPayload, providedSig] = parts;
  if (!encodedPayload || !providedSig) return null;

  const expectedSig = base64UrlEncode(
    crypto.createHmac('sha256', getServerSecret()).update(`blma.${encodedPayload}`).digest()
  );
  if (!timingSafeEqualStr(providedSig, expectedSig)) return null;

  try {
    const parsed = JSON.parse(base64UrlDecode(encodedPayload)) as SignedActionPayload;
    if (
      parsed.v !== 1 ||
      parsed.iss !== 'bilimora-action' ||
      parsed.purpose !== expectedPurpose ||
      typeof parsed.email !== 'string' ||
      typeof parsed.nonce !== 'string' ||
      typeof parsed.exp !== 'number' ||
      parsed.exp <= Date.now()
    ) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}
