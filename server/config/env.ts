import crypto from 'crypto';
import path from 'path';

let ephemeralServerSecret: string | null = null;
let warnedAboutEphemeralSecret = false;

export const DEFAULT_ADMIN_EMAIL = 'ankhaaamaraa49@gmail.com';

export function getPort(): number {
  const parsed = Number(process.env.PORT || 3000);
  return Number.isFinite(parsed) && parsed > 0 && parsed < 65536 ? parsed : 3000;
}

export function getAdminEmail(): string {
  return (process.env.ADMIN_EMAIL || DEFAULT_ADMIN_EMAIL).trim().toLowerCase();
}

export function isProductionEnv(): boolean {
  return process.env.NODE_ENV === 'production';
}

export function getDataDir(): string {
  const custom = process.env.BILIMORA_DATA_DIR?.trim();
  return custom ? path.resolve(custom) : process.cwd();
}

/**
 * Returns the HMAC signing key for session tokens and OTP digests.
 * Never falls back to a public static string. If SERVER_SECRET is unset,
 * generates a cryptographically random ephemeral 256-bit key for this process.
 */
export function getServerSecret(): string {
  const configured = process.env.SERVER_SECRET?.trim();
  if (configured && configured.length >= 16) {
    return configured;
  }
  if (!ephemeralServerSecret) {
    ephemeralServerSecret = crypto.randomBytes(32).toString('hex');
    if (!warnedAboutEphemeralSecret && process.env.NODE_ENV !== 'test') {
      warnedAboutEphemeralSecret = true;
      console.warn(
        '[Security Config] SERVER_SECRET is not set or too short. Using an ephemeral 256-bit secret for this process.'
      );
    }
  }
  return ephemeralServerSecret;
}

export function getAdminSecret(): string | null {
  const secret = process.env.ADMIN_SECRET?.trim();
  return secret && secret.length > 0 ? secret : null;
}

export function getConfiguredCorsOrigins(): string[] {
  const raw = process.env.CORS_ORIGIN || '';
  return raw
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
}

export function getGeminiApiKey(): string {
  return process.env.GEMINI_API_KEY?.trim() || '';
}
