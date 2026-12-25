import crypto from 'crypto';
import fs from 'fs';
import os from 'os';
import path from 'path';

let ephemeralServerSecret: string | null = null;
let warnedAboutEphemeralSecret = false;
let warnedAboutWeakAdminSecret = false;

export function getPort(): number {
  const parsed = Number(process.env.PORT || 3000);
  return Number.isFinite(parsed) && parsed > 0 && parsed < 65536 ? parsed : 3000;
}

const writableDirCache = new Map<string, string>();
const warnedUnwritableDirs = new Set<string>();

function stripWrappingQuotes(value: string): string {
  return value.trim().replace(/^["']+|["']+$/g, '').trim();
}

function isDirWritable(dirPath: string): boolean {
  try {
    if (!fs.existsSync(dirPath)) {
      fs.mkdirSync(dirPath, { recursive: true, mode: 0o700 });
    }
    fs.accessSync(dirPath, fs.constants.R_OK | fs.constants.W_OK);
    return true;
  } catch {
    return false;
  }
}

export function getAdminEmail(): string {
  return stripWrappingQuotes(process.env.ADMIN_EMAIL || '').toLowerCase();
}

export function isProductionEnv(): boolean {
  return process.env.NODE_ENV === 'production';
}

export function getDataDir(): string {
  const rawCustom = stripWrappingQuotes(process.env.BILIMORA_DATA_DIR || '');
  if (!rawCustom) {
    return process.cwd();
  }
  const preferred = path.resolve(rawCustom);
  const cached = writableDirCache.get(preferred);
  if (cached) {
    return cached;
  }
  if (isDirWritable(preferred)) {
    writableDirCache.set(preferred, preferred);
    return preferred;
  }

  const candidates = [process.cwd(), path.join(os.tmpdir(), 'bilimora-data')];
  for (const candidate of candidates) {
    const resolvedCandidate = path.resolve(candidate);
    if (resolvedCandidate !== preferred && isDirWritable(resolvedCandidate)) {
      writableDirCache.set(preferred, resolvedCandidate);
      if (!warnedUnwritableDirs.has(preferred) && process.env.NODE_ENV !== 'test') {
        warnedUnwritableDirs.add(preferred);
        console.warn(
          `[Storage Config] BILIMORA_DATA_DIR "${preferred}" is not writable. Falling back to "${resolvedCandidate}".`
        );
      }
      return resolvedCandidate;
    }
  }
  return preferred;
}

function isTmpDataDir(dir: string): boolean {
  const tmpRoot = path.resolve(os.tmpdir());
  const resolved = path.resolve(dir);
  return resolved === tmpRoot || resolved.startsWith(tmpRoot + path.sep);
}

/**
 * Returns the HMAC signing key for session tokens and OTP digests.
 * Never falls back to a public static string, and ignores weak/short values.
 * In local development (when SERVER_SECRET is unset), persists a random 256-bit key in .server_dev_secret.json
 * so dev server restarts keep existing browser sessions intact.
 */
export function getServerSecret(): string {
  const configured = process.env.SERVER_SECRET?.trim();
  const minLen = isProductionEnv() ? 32 : 16;
  if (configured && configured.length >= minLen && !isWeakSecretValue(configured)) {
    return configured;
  }

  const dataDir = getDataDir();
  if (!isProductionEnv() && process.env.NODE_ENV !== 'test' && !configured && !isTmpDataDir(dataDir)) {
    const devSecretPath = path.join(dataDir, '.server_dev_secret.json');
    try {
      if (fs.existsSync(devSecretPath)) {
        const parsed = JSON.parse(fs.readFileSync(devSecretPath, 'utf8')) as { secret?: unknown };
        if (typeof parsed?.secret === 'string' && parsed.secret.length >= 64 && !isWeakSecretValue(parsed.secret)) {
          ephemeralServerSecret = parsed.secret;
          return ephemeralServerSecret;
        }
      }
    } catch {
      // Fall through to generating a fresh secret
    }
    if (!ephemeralServerSecret) {
      ephemeralServerSecret = crypto.randomBytes(32).toString('hex');
      try {
        fs.writeFileSync(devSecretPath, JSON.stringify({ secret: ephemeralServerSecret }), { mode: 0o600 });
      } catch {
        // Non-fatal if filesystem is read-only
      }
    }
    return ephemeralServerSecret;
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
  const raw = stripWrappingQuotes(process.env.GOOGLE_ALLOWED_DOMAINS || '');
  return raw
    .split(',')
    .map((d) => stripWrappingQuotes(d).toLowerCase())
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

