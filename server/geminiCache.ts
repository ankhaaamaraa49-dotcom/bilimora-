/**
 * In-memory TTL cache for Gemini and LLM service requests
 * Reduces token consumption and prevents 429 rate limit quota exhaustion on repeated or popular queries.
 */

interface CacheItem {
  value: any;
  expiresAt: number;
}

const responseCache = new Map<string, CacheItem>();
const MAX_CACHE_SIZE = 500;

export function getCachedResponse(key: string): any | null {
  const item = responseCache.get(key);
  if (!item) return null;
  if (Date.now() > item.expiresAt) {
    responseCache.delete(key);
    return null;
  }
  return item.value;
}

export function setCachedResponse(key: string, value: any, ttlMs: number = 1000 * 60 * 30): void {
  // Evict oldest if cache is too large
  if (responseCache.size >= MAX_CACHE_SIZE) {
    const firstKey = responseCache.keys().next().value;
    if (firstKey !== undefined) {
      responseCache.delete(firstKey);
    }
  }
  responseCache.set(key, {
    value,
    expiresAt: Date.now() + ttlMs,
  });
}

export function generateCacheKey(prefix: string, payload: any): string {
  try {
    const str = typeof payload === 'string' ? payload : JSON.stringify(payload);
    let hash = 0;
    for (let i = 0; i < str.length; i++) {
      const char = str.charCodeAt(i);
      hash = (hash << 5) - hash + char;
      hash |= 0;
    }
    return `${prefix}:${Math.abs(hash)}:${str.length}`;
  } catch {
    return `${prefix}:${Date.now()}`;
  }
}
