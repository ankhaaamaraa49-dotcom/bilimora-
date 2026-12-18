import crypto from 'crypto';
import path from 'path';

let ephemeralServerSecret: string | null = null;
let warnedAboutEphemeralSecret = false;
let warnedAboutWeakAdminSecret = false;

export function getPort(): number {
  const parsed = Number(process.env.PORT || 3000);
  return Number.isFinite(parsed) && parsed > 0 && parsed < 65536 ? parsed : 3000;
}

export function getAdminEmail(): string {
  return (process.env.ADMIN_EMAIL || '').trim().toLowerCase();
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
 * Never falls back to a public static string, and ignores weak/short values.
 * If SERVER_SECRET is unset or weak, generates a cryptographically random ephemeral 256-bit key for this process.
 */
export function getServerSecret(): string {
  const configured = process.env.SERVER_SECRET?.trim();
  const minLen = isProductionEnv() ? 32 : 16;
  if (configured && configured.length >= minLen && !isWeakSecretValue(configured)) {
    return configured;
  }
  if (!ephemeralServerSecret) {
    ephemeralServerSecret = crypto.randomBytes(32).toString('hex');
    if (!warnedAboutEphemeralSecret && process.env.NODE_ENV !== 'test') {
      warnedAboutEphemeralSecret = true;
      console.warn(
        '[Security Config] SERVER_SECRET is unset, too short, or weak. Using an ephemeral 256-bit secret for this process.'
      );
    }
  }
  return ephemeralServerSecret;
}

export function getAdminSecret(): string | null {
  const secret = process.env.ADMIN_SECRET?.trim();
  if (!secret) return null;
  if (isProductionEnv() && (secret.length < 16 || isWeakSecretValue(secret))) {
    if (!warnedAboutWeakAdminSecret) {
      warnedAboutWeakAdminSecret = true;
      console.warn(
        '[Security Config] ADMIN_SECRET is too short or weak (< 16 strong chars); ignoring insecure ADMIN_SECRET in production.'
      );
    }
    return null;
  }
  return secret;
}

export function getConfiguredCorsOrigins(): string[] {
  const raw = process.env.CORS_ORIGIN || '';
  return raw
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
}

export function isAllowCloudRunPreviewEnabled(): boolean {
  return process.env.ALLOW_CLOUD_RUN_PREVIEW === 'true';
}

export function getGeminiApiKey(): string {
  return process.env.GEMINI_API_KEY?.trim() || '';
}

export function getAllowedGoogleDomains(): string[] {
  const raw = process.env.GOOGLE_ALLOWED_DOMAINS || '';
  return raw
    .split(',')
    .map((d) => d.trim().toLowerCase())
    .filter(Boolean);
}

export function getAppBaseUrl(): string | null {
  const raw = process.env.APP_BASE_URL?.trim();
  if (!raw) return null;
  return raw.replace(/\/+$/, '');
}

export function isEmailVerificationRequired(): boolean {
  return process.env.REQUIRE_EMAIL_VERIFICATION === 'true';
}

const WEAK_SECRET_PATTERNS = [
  /^(?:test|dev|demo|changeme|secret|password|admin|default|bilimora)/i,
  /^unit-test/i,
  /^123456/,
  /^(.)\1+$/,
];

export function isWeakSecretValue(secret: string): boolean {
  const trimmed = secret.trim();
  if (trimmed.length < 16) return true;
  return WEAK_SECRET_PATTERNS.some((re) => re.test(trimmed));
}

export interface ProductionEnvValidationResult {
  valid: boolean;
  errors: string[];
  warnings: string[];
}

/**
 * Validates required environment variables and cryptographic secret strength for production startup.
 * Never throws in development/test unless strict=true is explicitly passed.
 */
export function validateProductionEnv(options?: { strict?: boolean }): ProductionEnvValidationResult {
  const strict = options?.strict ?? isProductionEnv();
  const errors: string[] = [];
  const warnings: string[] = [];

  if (!strict) {
    return { valid: true, errors, warnings };
  }

  const serverSecret = process.env.SERVER_SECRET?.trim() || '';
  if (!serverSecret) {
    errors.push('SERVER_SECRET is required in production (minimum 32 random characters).');
  } else if (serverSecret.length < 32 || isWeakSecretValue(serverSecret)) {
    errors.push('SERVER_SECRET is too short or uses a weak/test value in production.');
  }

  const adminSecret = process.env.ADMIN_SECRET?.trim() || '';
  if (!adminSecret) {
    warnings.push('ADMIN_SECRET is unset; password-based admin bootstrap login will stay disabled.');
  } else if (adminSecret.length < 16 || isWeakSecretValue(adminSecret)) {
    errors.push('ADMIN_SECRET must be at least 16 strong characters and never a test/default placeholder in production.');
  }

  const corsOrigins = getConfiguredCorsOrigins();
  if (corsOrigins.includes('*')) {
    errors.push('CORS_ORIGIN must never contain wildcard "*" in production.');
  } else if (corsOrigins.length === 0) {
    warnings.push('CORS_ORIGIN is unset; only same-host origin requests will be permitted in production.');
  } else {
    for (const origin of corsOrigins) {
      try {
        const parsed = new URL(origin);
        if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
          errors.push(`CORS_ORIGIN entry "${origin}" must use http or https.`);
        }
      } catch {
        errors.push(`CORS_ORIGIN entry "${origin}" is not a valid URL.`);
      }
    }
  }

  if (isAllowCloudRunPreviewEnabled()) {
    warnings.push('ALLOW_CLOUD_RUN_PREVIEW=true is enabled in production; disable for dedicated custom-domain deployments.');
  }

  if (!getGeminiApiKey()) {
    warnings.push('GEMINI_API_KEY is unset; AI endpoints will fall back to offline mode or return unavailable.');
  }

  return {
    valid: errors.length === 0,
    errors,
    warnings,
  };
}

