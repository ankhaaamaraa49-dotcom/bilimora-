import { lazy, type ComponentType } from 'react';

const RELOAD_STORAGE_KEY = 'bilimora_preload_reload_ts';
// Serialize dynamic imports with a short breather to prevent preview-proxy 429 bursts
const MAX_CONCURRENT_LAZY_IMPORTS = 1;
const RELEASE_BREATHER_MS = 95;

let activeImports = 0;
const importQueue: Array<() => void> = [];

function acquireImportSlot(): Promise<void> {
  if (activeImports < MAX_CONCURRENT_LAZY_IMPORTS) {
    activeImports += 1;
    return Promise.resolve();
  }
  return new Promise((resolve) => {
    importQueue.push(() => {
      activeImports += 1;
      resolve();
    });
  });
}

function releaseImportSlot(): void {
  activeImports = Math.max(0, activeImports - 1);
  const next = importQueue.shift();
  if (next) {
    window.setTimeout(next, RELEASE_BREATHER_MS);
  }
}

export function isRateLimitImportError(error: unknown): boolean {
  const msg = error instanceof Error ? error.message : String(error || '');
  return /Rate exceeded|429|Too Many Requests/i.test(msg);
}

export function isDynamicImportError(error: unknown): boolean {
  const msg = error instanceof Error ? error.message : String(error || '');
  return /Failed to fetch dynamically imported module|Importing a module script failed|error loading dynamically imported module|Outdated Optimize Dep|Loading chunk .* failed|NetworkError when attempting to fetch resource|Load failed|Rate exceeded|429|Too Many Requests/i.test(
    msg
  );
}

/**
 * Manual-only guarded reload helper (used only by explicit user action or after
 * a generous cooldown; never triggered automatically in a loop on HTTP 429).
 */
export function tryRecoverStaleChunks(cooldownMs: number = 120000): boolean {
  if (typeof window === 'undefined') return false;
  try {
    const last = Number(window.sessionStorage.getItem(RELOAD_STORAGE_KEY) || '0');
    if (Date.now() - last > cooldownMs) {
      window.sessionStorage.setItem(RELOAD_STORAGE_KEY, String(Date.now()));
      window.location.reload();
      return true;
    }
  } catch {
    // Ignore restricted sessionStorage errors
  }
  return false;
}

/**
 * Wraps React.lazy dynamic imports with a serialized queue, generous exponential
 * backoff retries (recovering naturally from transient proxy 429s), and clean
 * fallback to ErrorBoundary without causing automatic full-page reload storms.
 */
export function lazyWithRetry<T extends ComponentType<any>>(
  importer: () => Promise<{ default: T }>,
  maxRetries: number = 6
) {
  return lazy(async () => {
    await acquireImportSlot();
    try {
      let lastError: unknown;
      for (let attempt = 0; attempt <= maxRetries; attempt++) {
        try {
          return await importer();
        } catch (err) {
          lastError = err;
          if (!isDynamicImportError(err) || attempt === maxRetries) {
            break;
          }
          const isRate = isRateLimitImportError(err);
          const base = isRate ? 1100 : 650;
          const cap = isRate ? 6500 : 4500;
          const delayMs =
            Math.min(cap, base * Math.pow(2, attempt)) + Math.floor(Math.random() * 350);
          await new Promise((resolve) => setTimeout(resolve, delayMs));
        }
      }
      throw lastError;
    } finally {
      releaseImportSlot();
    }
  });
}
