import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { getDataDir } from '../config/env.ts';

const DEFAULT_MAX_BACKUPS = 5;
const MAX_CACHE_ENTRIES = 64;
let backupSeq = 0;

interface CachedStoreEntry {
  mtimeMs: number;
  size: number;
  data: unknown;
}

interface PendingWriteEntry {
  filename: string;
  data: unknown;
  options?: WriteJsonStoreOptions;
}

export interface WriteJsonStoreOptions {
  maxBackups?: number;
  createBackup?: boolean;
  /** Minimum ms between automatic backup copies for high-frequency writes (0 = backup every overwrite). */
  throttleBackupMs?: number;
  /** Omit pretty-print whitespace to shrink payload and JSON.stringify CPU overhead. */
  compact?: boolean;
}

// Stat-validated per-file read cache (invalidates automatically when disk file mtime or size changes)
const storeReadCache = new Map<string, CachedStoreEntry>();
const lastBackupTimeByPath = new Map<string, number>();
const pendingWrites = new Map<string, PendingWriteEntry>();
let pendingFlushTimer: NodeJS.Timeout | null = null;

function ensureDir(dirPath: string): void {
  if (!fs.existsSync(dirPath)) {
    fs.mkdirSync(dirPath, { recursive: true, mode: 0o700 });
  }
}

export function getStoreFilePath(filename: string): string {
  const baseDir = path.resolve(getDataDir());
  const safeFilename = path.basename(filename);
  const resolved = path.resolve(baseDir, safeFilename);
  const baseWithSep = baseDir.endsWith(path.sep) ? baseDir : baseDir + path.sep;
  if (resolved !== baseDir && !resolved.startsWith(baseWithSep)) {
    throw new Error(`SECURITY_ERROR: Store path traversal attempt: ${filename}`);
  }
  return resolved;
}

export function getBackupsDir(): string {
  return path.join(getDataDir(), '.backups');
}

function trySetPrivatePermissions(filePath: string): void {
  try {
    fs.chmodSync(filePath, 0o600);
  } catch {
    // Ignore on filesystems that do not support POSIX chmod
  }
}

function setCachedStore(targetPath: string, mtimeMs: number, size: number, data: unknown): void {
  if (storeReadCache.size >= MAX_CACHE_ENTRIES && !storeReadCache.has(targetPath)) {
    const oldest = storeReadCache.keys().next().value;
    if (oldest) storeReadCache.delete(oldest);
  }
  storeReadCache.set(targetPath, {
    mtimeMs,
    size,
    data: structuredClone(data),
  });
}

function createBackupSnapshot(targetPath: string, filename: string, maxBackups: number): void {
  if (!fs.existsSync(targetPath)) return;
  try {
    const backupsDir = getBackupsDir();
    ensureDir(backupsDir);
    const stamp = new Date().toISOString().replace(/[:.]/g, '-');
    backupSeq = (backupSeq + 1) % 10000;
    const seqSuffix = String(backupSeq).padStart(4, '0');
    const backupName = `${filename}.${stamp}-${seqSuffix}.bak`;
    const backupPath = path.join(backupsDir, backupName);
    fs.copyFileSync(targetPath, backupPath);
    trySetPrivatePermissions(backupPath);
    lastBackupTimeByPath.set(targetPath, Date.now());

    // Prune oldest backups beyond maxBackups
    const prefix = `${filename}.`;
    const existing = fs
      .readdirSync(backupsDir)
      .filter((f) => f.startsWith(prefix) && f.endsWith('.bak'))
      .sort()
      .reverse();

    for (const stale of existing.slice(maxBackups)) {
      try {
        fs.unlinkSync(path.join(backupsDir, stale));
      } catch {
        // Ignore cleanup failure
      }
    }
  } catch (err) {
    console.warn(`[AtomicStore] Backup creation skipped for ${filename}:`, err);
  }
}

function loadLatestValidBackup<T>(
  filename: string,
  validator?: (raw: unknown) => T | null
): T | null {
  try {
    const backupsDir = getBackupsDir();
    if (!fs.existsSync(backupsDir)) return null;
    const prefix = `${filename}.`;
    const candidates = fs
      .readdirSync(backupsDir)
      .filter((f) => f.startsWith(prefix) && f.endsWith('.bak'))
      .sort()
      .reverse();

    for (const candidate of candidates) {
      try {
        const raw = fs.readFileSync(path.join(backupsDir, candidate), 'utf-8');
        const parsed = JSON.parse(raw);
        if (validator) {
          const validated = validator(parsed);
          if (validated !== null) return validated;
        } else {
          return parsed as T;
        }
      } catch {
        continue;
      }
    }
  } catch {
    // Ignore backup read errors
  }
  return null;
}

/**
 * Reads a JSON persistence file safely using a stat-validated in-memory cache.
 * Falls back to newest valid backup if the primary file is corrupted.
 */
export function readJsonStore<T>(
  filename: string,
  defaultValue: T,
  validator?: (raw: unknown) => T | null
): T {
  const targetPath = getStoreFilePath(filename);

  // If there is a pending deferred write for this file, return the freshest in-memory snapshot directly.
  const pending = pendingWrites.get(targetPath);
  if (pending) {
    const candidate = pending.data;
    if (validator) {
      const validated = validator(candidate);
      if (validated !== null) return structuredClone(validated);
    } else {
      return structuredClone(candidate as T);
    }
  }

  let stat: fs.Stats | null;
  try {
    stat = fs.statSync(targetPath);
  } catch {
    stat = null;
  }

  if (stat && stat.isFile()) {
    const cached = storeReadCache.get(targetPath);
    if (cached && cached.mtimeMs === stat.mtimeMs && cached.size === stat.size) {
      if (validator) {
        const validated = validator(cached.data);
        if (validated !== null) return structuredClone(validated);
      } else {
        return structuredClone(cached.data as T);
      }
    }

    try {
      const raw = fs.readFileSync(targetPath, 'utf-8');
      const parsed = JSON.parse(raw);
      if (validator) {
        const validated = validator(parsed);
        if (validated !== null) {
          setCachedStore(targetPath, stat.mtimeMs, stat.size, validated);
          return structuredClone(validated);
        }
        console.warn(`[AtomicStore] Primary store ${filename} failed schema validation, attempting backup recovery.`);
      } else {
        setCachedStore(targetPath, stat.mtimeMs, stat.size, parsed);
        return structuredClone(parsed as T);
      }
    } catch (err) {
      storeReadCache.delete(targetPath);
      console.warn(`[AtomicStore] Corrupted primary store ${filename}, attempting backup recovery:`, err);
    }

    const recovered = loadLatestValidBackup<T>(filename, validator);
    if (recovered !== null) {
      return recovered;
    }
  } else {
    storeReadCache.delete(targetPath);
  }

  return defaultValue;
}

/**
 * Atomically writes JSON data to disk (temp file -> fsync -> rename), rotating timestamped backups.
 */
export function writeJsonStore<T>(
  filename: string,
  data: T,
  options?: WriteJsonStoreOptions
): boolean {
  const maxBackups = options?.maxBackups ?? DEFAULT_MAX_BACKUPS;
  const shouldBackup = options?.createBackup ?? true;
  const throttleBackupMs = options?.throttleBackupMs ?? 0;
  const compact = options?.compact ?? false;
  const targetPath = getStoreFilePath(filename);
  const dirPath = path.dirname(targetPath);

  // Explicit synchronous write supersedes any deferred write for the same file
  pendingWrites.delete(targetPath);

  try {
    ensureDir(dirPath);
    if (shouldBackup && fs.existsSync(targetPath)) {
      const lastBak = lastBackupTimeByPath.get(targetPath) || 0;
      if (throttleBackupMs <= 0 || Date.now() - lastBak >= throttleBackupMs) {
        createBackupSnapshot(targetPath, filename, maxBackups);
      }
    }

    const tmpPath = path.join(
      dirPath,
      `.${filename}.tmp.${process.pid}.${crypto.randomBytes(4).toString('hex')}`
    );
    const payload = compact ? JSON.stringify(data) : JSON.stringify(data, null, 2);
    try {
      const fd = fs.openSync(tmpPath, 'w', 0o600);
      try {
        fs.writeFileSync(fd, payload, 'utf-8');
        fs.fsyncSync(fd);
      } finally {
        fs.closeSync(fd);
      }
      fs.renameSync(tmpPath, targetPath);
      trySetPrivatePermissions(targetPath);
      try {
        const st = fs.statSync(targetPath);
        setCachedStore(targetPath, st.mtimeMs, st.size, data);
      } catch {
        storeReadCache.delete(targetPath);
      }
      return true;
    } catch (writeErr) {
      storeReadCache.delete(targetPath);
      try {
        if (fs.existsSync(tmpPath)) fs.unlinkSync(tmpPath);
      } catch {
        // Ignore cleanup failure
      }
      throw writeErr;
    }
  } catch (err) {
    console.warn(`[AtomicStore] Failed atomic write for ${filename}:`, err);
    return false;
  }
}

/**
 * Coalesces rapid in-memory state updates (e.g., per-request quota ticks) and flushes atomically in batches.
 * Updated data is immediately visible to readJsonStore() in the same process.
 */
export function scheduleJsonStoreWrite<T>(
  filename: string,
  data: T,
  options?: WriteJsonStoreOptions,
  delayMs: number = 50
): void {
  const targetPath = getStoreFilePath(filename);
  pendingWrites.set(targetPath, {
    filename,
    data: structuredClone(data),
    options: { throttleBackupMs: 15_000, compact: true, ...options },
  });

  if (!pendingFlushTimer) {
    pendingFlushTimer = setTimeout(() => {
      pendingFlushTimer = null;
      flushAllPendingStores();
    }, delayMs);
    pendingFlushTimer.unref();
  }
}

export function flushAllPendingStores(): number {
  if (pendingFlushTimer) {
    clearTimeout(pendingFlushTimer);
    pendingFlushTimer = null;
  }
  const entries = Array.from(pendingWrites.values());
  pendingWrites.clear();
  let flushed = 0;
  for (const entry of entries) {
    if (writeJsonStore(entry.filename, entry.data, entry.options)) {
      flushed += 1;
    }
  }
  return flushed;
}

export function clearStoreReadCache(): void {
  storeReadCache.clear();
}

export function cleanupOrphanTempFiles(filename?: string): number {
  try {
    const baseDir = path.resolve(getDataDir());
    if (!fs.existsSync(baseDir)) return 0;
    const prefix = filename ? `.${path.basename(filename)}.tmp.` : '.';
    let removed = 0;
    for (const entry of fs.readdirSync(baseDir)) {
      if (entry.startsWith(prefix) && entry.includes('.tmp.')) {
        try {
          fs.unlinkSync(path.join(baseDir, entry));
          removed += 1;
        } catch {
          // Ignore locked/transient temp files
        }
      }
    }
    return removed;
  } catch {
    return 0;
  }
}

export function listStoreBackups(filename?: string): string[] {
  try {
    const backupsDir = getBackupsDir();
    if (!fs.existsSync(backupsDir)) return [];
    return fs
      .readdirSync(backupsDir)
      .filter((f) => (!filename || f.startsWith(`${filename}.`)) && f.endsWith('.bak'))
      .sort()
      .reverse();
  } catch {
    return [];
  }
}

/**
 * Verifies that at least one backup exists (or primary store is healthy) and can be parsed cleanly.
 */
export function verifyLatestBackupIntegrity(filename: string): {
  filename: string;
  primaryExists: boolean;
  backupCount: number;
  latestBackup: string | null;
  latestBackupValid: boolean;
} {
  const targetPath = getStoreFilePath(filename);
  const primaryExists = fs.existsSync(targetPath);
  const backups = listStoreBackups(filename);
  const latestBackup = backups[0] || null;
  let latestBackupValid = false;

  if (latestBackup) {
    try {
      const raw = fs.readFileSync(path.join(getBackupsDir(), latestBackup), 'utf-8');
      JSON.parse(raw);
      latestBackupValid = true;
    } catch {
      latestBackupValid = false;
    }
  }

  return {
    filename,
    primaryExists,
    backupCount: backups.length,
    latestBackup,
    latestBackupValid,
  };
}
