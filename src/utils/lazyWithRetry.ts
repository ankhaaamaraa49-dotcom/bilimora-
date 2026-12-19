import { lazy, type ComponentType } from 'react';

const RELOAD_STORAGE_KEY = 'bilimora_preload_reload_ts';
const MAX_CONCURRENT_LAZY_IMPORTS = 3;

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
  if (next) next();
}

export function isDynamicImportError(error: unknown): boolean {
  const msg = error instanceof Error ? error.message : String(error || '');
  return /Failed to fetch dynamically imported module|Importing a module script failed|error loading dynamically imported module|Outdated Optimize Dep|Loading chunk .* failed|NetworkError when attempting to fetch resource|Load failed/i.test(
    msg
  );
}

export function tryRecoverStaleChunks(cooldownMs: number = 15000): boolean {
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
 * Wraps React.lazy dynamic imports with a concurrency queue (preventing HTTP proxy/Vite transform
 * saturation when many sections mount simultaneously), automatic jittered retries, and guarded
 * stale-chunk recovery if the dev server restarted or optimized deps rotated.
 */
export function lazyWithRetry<T extends ComponentType<any>>(
  importer: () => Promise<{ default: T }>,
  maxRetries: number = 3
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
          const delayMs = 300 * (attempt + 1) + Math.floor(Math.random() * 180);
          await new Promise((resolve) => setTimeout(resolve, delayMs));
        }
      }

      if (isDynamicImportError(lastError) && typeof window !== 'undefined') {
        try {
          const ping = await fetch('/api/health', { cache: 'no-store' });
          if (ping.ok && tryRecoverStaleChunks()) {
            return await new Promise<{ default: T }>(() => {});
          }
        } catch {
          // Let ErrorBoundary display actionable retry UI when offline
        }
      }

      throw lastError;
    } finally {
      releaseImportSlot();
    }
  });
}
