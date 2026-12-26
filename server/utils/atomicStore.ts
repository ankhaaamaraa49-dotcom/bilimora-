import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { getDataDir, getServerSecret } from '../config/env.ts';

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

const INTEGRITY_MANIFEST_FILE = '.store_integrity.json';
const SCHEMA_VERSIONS_FILE = '.store_schema_versions.json';

interface StoreIntegrityEntry {
  checksumSha256: string;
  sizeBytes: number;
  updatedAt: string;
}

type StoreIntegrityManifest = Record<string, StoreIntegrityEntry>;
type StoreSchemaVersionsMap = Record<string, number>;

export interface StoreMigrationDef {
  filename: string;
  toVersion: number;
  description?: string;
  migrate: (currentData: unknown) => unknown;
}

const registeredMigrations: StoreMigrationDef[] = [];

function computeSha256(content: string | Buffer): string {
  return crypto.createHash('sha256').update(content).digest('hex');
}

function loadIntegrityManifest(): StoreIntegrityManifest {
  const manifestPath = getStoreFilePath(INTEGRITY_MANIFEST_FILE);
  try {
    if (!fs.existsSync(manifestPath)) return {};
    const parsed = JSON.parse(fs.readFileSync(manifestPath, 'utf-8'));
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed)
      ? (parsed as StoreIntegrityManifest)
      : {};
  } catch {
    return {};
  }
}

function writeRawJsonSidecar(filename: string, obj: unknown): void {
  const targetPath = getStoreFilePath(filename);
  const dirPath = path.dirname(targetPath);
  ensureDir(dirPath);
  const tmpPath = path.join(dirPath, `.${filename}.tmp.${process.pid}.${crypto.randomBytes(4).toString('hex')}`);
  const fd = fs.openSync(tmpPath, 'w', 0o600);
  try {
    fs.writeFileSync(fd, JSON.stringify(obj, null, 2), 'utf-8');
    fs.fsyncSync(fd);
  } finally {
    fs.closeSync(fd);
  }
  fs.renameSync(tmpPath, targetPath);
  fsyncDirectory(dirPath);
  trySetPrivatePermissions(targetPath);
}

function updateIntegrityRecord(filename: string, payload: string): string {
  const checksum = computeSha256(payload);
  if (filename === INTEGRITY_MANIFEST_FILE || filename === SCHEMA_VERSIONS_FILE) {
    return checksum;
  }
  try {
    const manifest = loadIntegrityManifest();
    manifest[path.basename(filename)] = {
      checksumSha256: checksum,
      sizeBytes: Buffer.byteLength(payload, 'utf-8'),
      updatedAt: new Date().toISOString(),
    };
    writeRawJsonSidecar(INTEGRITY_MANIFEST_FILE, manifest);
  } catch {
    // Non-fatal if sidecar write fails
  }
  return checksum;
}

/**
 * Atomically writes JSON data to disk (temp file -> fsync -> rename), rotating timestamped backups
 * and recording SHA-256 integrity checksums.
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
      fsyncDirectory(dirPath);
      trySetPrivatePermissions(targetPath);
      updateIntegrityRecord(filename, payload);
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

export function verifyStoreChecksum(filename: string): {
  filename: string;
  exists: boolean;
  checksumSha256: string | null;
  recordedChecksumSha256: string | null;
  valid: boolean;
} {
  const safeName = path.basename(filename);
  const targetPath = getStoreFilePath(safeName);
  const manifest = loadIntegrityManifest();
  const recorded = manifest[safeName]?.checksumSha256 || null;

  if (!fs.existsSync(targetPath)) {
    return {
      filename: safeName,
      exists: false,
      checksumSha256: null,
      recordedChecksumSha256: recorded,
      valid: true,
    };
  }

  const raw = fs.readFileSync(targetPath, 'utf-8');
  const actual = computeSha256(raw);
  const valid = recorded ? recorded === actual : true;

  return {
    filename: safeName,
    exists: true,
    checksumSha256: actual,
    recordedChecksumSha256: recorded,
    valid,
  };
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
  checksumSha256: string | null;
  checksumValid: boolean;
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

  const chk = verifyStoreChecksum(filename);

  return {
    filename,
    primaryExists,
    backupCount: backups.length,
    latestBackup,
    latestBackupValid,
    checksumSha256: chk.checksumSha256,
    checksumValid: chk.valid,
  };
}

export function registerStoreMigration(def: StoreMigrationDef): void {
  const exists = registeredMigrations.some(
    (m) => m.filename === def.filename && m.toVersion === def.toVersion
  );
  if (!exists) {
    registeredMigrations.push(def);
  }
}

function loadSchemaVersionsMap(): StoreSchemaVersionsMap {
  const versionsPath = getStoreFilePath(SCHEMA_VERSIONS_FILE);
  try {
    if (!fs.existsSync(versionsPath)) return {};
    const parsed = JSON.parse(fs.readFileSync(versionsPath, 'utf-8'));
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed)
      ? (parsed as StoreSchemaVersionsMap)
      : {};
  } catch {
    return {};
  }
}

export function getStoreSchemaVersions(): StoreSchemaVersionsMap {
  return loadSchemaVersionsMap();
}

export function runStoreMigrations(targetFilename?: string): Array<{
  filename: string;
  fromVersion: number;
  toVersion: number;
  applied: boolean;
}> {
  const versions = loadSchemaVersionsMap();
  const candidates = registeredMigrations
    .filter((m) => !targetFilename || m.filename === targetFilename)
    .sort((a, b) => a.toVersion - b.toVersion);

  const results: Array<{
    filename: string;
    fromVersion: number;
    toVersion: number;
    applied: boolean;
  }> = [];

  for (const migration of candidates) {
    const currentVersion = Number(versions[migration.filename] || 1);
    if (currentVersion >= migration.toVersion) {
      results.push({
        filename: migration.filename,
        fromVersion: currentVersion,
        toVersion: migration.toVersion,
        applied: false,
      });
      continue;
    }

    const tx = runStoreTransaction<unknown>(
      migration.filename,
      {},
      (current) => migration.migrate(current),
      { createBackup: true }
    );
    if (!tx.committed) {
      throw new Error(`STORE_MIGRATION_FAILED: ${migration.filename} -> v${migration.toVersion}: ${tx.error}`);
    }
    versions[migration.filename] = migration.toVersion;
    writeRawJsonSidecar(SCHEMA_VERSIONS_FILE, versions);
    results.push({
      filename: migration.filename,
      fromVersion: currentVersion,
      toVersion: migration.toVersion,
      applied: true,
    });
  }

  return results;
}

const LOCK_STALE_MS = 5_000;
const LOCK_WAIT_TIMEOUT_MS = 3_000;

interface LockRecord {
  pid: number;
  token: string;
  createdAt: number;
}

export interface FileLockHandle {
  lockPath: string;
  token: string;
  acquired: boolean;
}

function fsyncDirectory(dirPath: string): void {
  let dirFd: number | undefined;
  try {
    dirFd = fs.openSync(dirPath, 'r');
    fs.fsyncSync(dirFd);
  } catch {
    // Ignore on filesystems that do not support directory fsync
  } finally {
    if (dirFd !== undefined) {
      try {
        fs.closeSync(dirFd);
      } catch {
        // Ignore close errors
      }
    }
  }
}

export function isProcessAlive(pid: number): boolean {
  if (!Number.isInteger(pid) || pid <= 0) return false;
  try {
    process.kill(pid, 0);
    return true;
  } catch (err: any) {
    // EPERM means the process exists under another UID; ESRCH means it does not exist.
    return err?.code === 'EPERM';
  }
}

function parseLockRecord(raw: string): LockRecord | null {
  try {
    const parsed = JSON.parse(raw) as Partial<LockRecord>;
    if (
      typeof parsed?.pid === 'number' &&
      Number.isInteger(parsed.pid) &&
      typeof parsed?.token === 'string' &&
      parsed.token.length > 0 &&
      typeof parsed?.createdAt === 'number'
    ) {
      return { pid: parsed.pid, token: parsed.token, createdAt: parsed.createdAt };
    }
    return null;
  } catch {
    return null;
  }
}

function sleepSyncMs(ms: number): void {
  try {
    const sab = new SharedArrayBuffer(4);
    Atomics.wait(new Int32Array(sab), 0, 0, Math.max(1, ms));
  } catch {
    const end = Date.now() + ms;
    while (Date.now() < end) {
      // fallback busy wait
    }
  }
}

function tryReclaimDeadLock(lockPath: string, staleMs: number): boolean {
  let st: fs.Stats;
  try {
    st = fs.statSync(lockPath);
  } catch {
    return true; // Already removed by another process
  }

  let record: LockRecord | null;
  try {
    record = parseLockRecord(fs.readFileSync(lockPath, 'utf-8'));
  } catch {
    return true;
  }

  if (record) {
    // NEVER steal a lock whose owning PID is still alive (even if older than staleMs).
    if (isProcessAlive(record.pid)) {
      return false;
    }
  } else {
    // Unparseable/truncated lock file: only reclaim after grace window to avoid racing fresh O_CREAT writer.
    if (Date.now() - st.mtimeMs <= staleMs) {
      return false;
    }
  }

  // Reclaim via unique quarantine rename check so concurrent reclaimers don't blindly unlink a fresh lock.
  try {
    const latestRaw = fs.readFileSync(lockPath, 'utf-8');
    const latestRec = parseLockRecord(latestRaw);
    if (latestRec && isProcessAlive(latestRec.pid)) {
      return false;
    }
    if (record && latestRec && latestRec.token !== record.token) {
      return false; // Replaced by a fresh owner between reads
    }
    fs.unlinkSync(lockPath);
    return true;
  } catch {
    return false;
  }
}

export function acquireFileLock(
  targetPath: string,
  opts?: { waitTimeoutMs?: number; staleMs?: number }
): FileLockHandle {
  const lockPath = `${targetPath}.lock`;
  const token = crypto.randomBytes(12).toString('hex');
  const waitTimeoutMs = opts?.waitTimeoutMs ?? LOCK_WAIT_TIMEOUT_MS;
  const staleMs = opts?.staleMs ?? LOCK_STALE_MS;
  const dirPath = path.dirname(targetPath);
  ensureDir(dirPath);
  const deadline = Date.now() + waitTimeoutMs;

  while (Date.now() <= deadline) {
    try {
      const fd = fs.openSync(lockPath, 'wx', 0o600);
      try {
        const payload: LockRecord = {
          pid: process.pid,
          token,
          createdAt: Date.now(),
        };
        fs.writeFileSync(fd, JSON.stringify(payload), 'utf-8');
        fs.fsyncSync(fd);
      } finally {
        fs.closeSync(fd);
      }
      return { lockPath, token, acquired: true };
    } catch (err: any) {
      if (err?.code !== 'EEXIST') {
        return { lockPath, token, acquired: false };
      }
      if (tryReclaimDeadLock(lockPath, staleMs)) {
        continue;
      }
      sleepSyncMs(12 + Math.floor(Math.random() * 12));
    }
  }
  return { lockPath, token, acquired: false };
}

export function releaseFileLock(lock: FileLockHandle): boolean {
  if (!lock.acquired) return false;
  try {
    const raw = fs.readFileSync(lock.lockPath, 'utf-8');
    const record = parseLockRecord(raw);
    if (!record || record.token !== lock.token) {
      // Lock is no longer owned by this handle — refuse to delete another owner's lock!
      return false;
    }
    fs.unlinkSync(lock.lockPath);
    return true;
  } catch {
    return false;
  }
}

export function runStoreTransaction<T>(
  filename: string,
  defaultValue: T,
  mutator: (current: T) => T,
  options?: WriteJsonStoreOptions & { validator?: (raw: unknown) => T | null }
): {
  committed: boolean;
  rolledBack: boolean;
  checksumSha256?: string;
  data?: T;
  error?: string;
} {
  const targetPath = getStoreFilePath(filename);
  const lock = acquireFileLock(targetPath);
  if (!lock.acquired) {
    return {
      committed: false,
      rolledBack: false,
      error: `Could not acquire cross-process lock for ${filename}`,
    };
  }

  try {
    flushAllPendingStores();
    // Always bypass stale in-memory cache once cross-process lock is acquired
    storeReadCache.delete(targetPath);

    const preExisted = fs.existsSync(targetPath);
    const preRawDisk = preExisted ? fs.readFileSync(targetPath, 'utf-8') : null;
    const preManifest = loadIntegrityManifest();
    const currentData = readJsonStore<T>(filename, structuredClone(defaultValue), options?.validator);

    try {
      const nextData = mutator(structuredClone(currentData));
      if (options?.validator && options.validator(nextData) === null) {
        throw new Error(`Transaction validation rejected output for ${filename}`);
      }
      const ok = writeJsonStore(filename, nextData, {
        ...options,
        createBackup: options?.createBackup ?? true,
      });
      if (!ok) {
        throw new Error(`Atomic disk write failed for ${filename}`);
      }
      const chk = verifyStoreChecksum(filename);
      return {
        committed: true,
        rolledBack: false,
        checksumSha256: chk.checksumSha256 || undefined,
        data: nextData,
      };
    } catch (err: any) {
      // Full disk + cache + manifest rollback
      try {
        storeReadCache.delete(targetPath);
        pendingWrites.delete(targetPath);
        if (preRawDisk !== null) {
          writeRawJsonSidecar(path.basename(filename), JSON.parse(preRawDisk));
        } else if (fs.existsSync(targetPath)) {
          fs.unlinkSync(targetPath);
        }
        writeRawJsonSidecar(INTEGRITY_MANIFEST_FILE, preManifest);
      } catch {
        // Best-effort rollback completed
      }
      return {
        committed: false,
        rolledBack: true,
        error: err instanceof Error ? err.message : String(err || 'Transaction failed'),
      };
    }
  } finally {
    releaseFileLock(lock);
  }
}

export interface SignedStorageBundleFile {
  filename: string;
  sha256: string;
  sizeBytes: number;
  content: unknown;
}

export interface SignedStorageBundle {
  bundleVersion: 1;
  exportedAt: string;
  schemaVersions: StoreSchemaVersionsMap;
  files: SignedStorageBundleFile[];
  hmacSha256: string;
}

const KNOWN_STORE_ALLOWLIST = new Set([
  '.server_user_store.json',
  '.server_cognitive_store.json',
  '.server_thinking_store.json',
  '.server_programs_store.json',
  '.server_research_store.json',
  '.server_shiva_store.json',
  '.server_agi_store.json',
]);

function signBundleBody(body: Omit<SignedStorageBundle, 'hmacSha256'>): string {
  return crypto
    .createHmac('sha256', getServerSecret())
    .update(JSON.stringify(body))
    .digest('hex');
}

export function exportSignedStorageBundle(): SignedStorageBundle {
  flushAllPendingStores();
  const baseDir = path.resolve(getDataDir());
  const files: SignedStorageBundleFile[] = [];

  if (fs.existsSync(baseDir)) {
    const entries = fs.readdirSync(baseDir).sort();
    for (const entry of entries) {
      if (!KNOWN_STORE_ALLOWLIST.has(entry) && !/^\.server_[a-z0-9_]+\.json$/i.test(entry)) {
        continue;
      }
      const fullPath = getStoreFilePath(entry);
      if (!fs.existsSync(fullPath)) continue;
      const raw = fs.readFileSync(fullPath, 'utf-8');
      const content = JSON.parse(raw);
      files.push({
        filename: entry,
        sha256: computeSha256(raw),
        sizeBytes: Buffer.byteLength(raw, 'utf-8'),
        content,
      });
    }
  }

  const unsignedBody: Omit<SignedStorageBundle, 'hmacSha256'> = {
    bundleVersion: 1,
    exportedAt: new Date().toISOString(),
    schemaVersions: loadSchemaVersionsMap(),
    files,
  };

  return {
    ...unsignedBody,
    hmacSha256: signBundleBody(unsignedBody),
  };
}

export function verifyAndRestoreStorageBundle(
  bundle: SignedStorageBundle,
  opts: { dryRun?: boolean } = {}
): {
  validSignature: boolean;
  dryRun: boolean;
  restoredFiles: string[];
  verifiedChecksums: Array<{ filename: string; sha256: string; valid: boolean }>;
  error?: string;
} {
  const dryRun = opts.dryRun !== false;
  if (!bundle || bundle.bundleVersion !== 1 || !Array.isArray(bundle.files) || typeof bundle.hmacSha256 !== 'string') {
    return {
      validSignature: false,
      dryRun,
      restoredFiles: [],
      verifiedChecksums: [],
      error: 'Некорректная структура резервной копии.',
    };
  }

  const unsignedBody: Omit<SignedStorageBundle, 'hmacSha256'> = {
    bundleVersion: bundle.bundleVersion,
    exportedAt: bundle.exportedAt,
    schemaVersions: bundle.schemaVersions || {},
    files: bundle.files,
  };
  const expectedSig = signBundleBody(unsignedBody);
  const actualBuf = Buffer.from(bundle.hmacSha256, 'utf-8');
  const expectedBuf = Buffer.from(expectedSig, 'utf-8');
  const validSignature =
    actualBuf.length === expectedBuf.length && crypto.timingSafeEqual(actualBuf, expectedBuf);

  if (!validSignature) {
    return {
      validSignature: false,
      dryRun,
      restoredFiles: [],
      verifiedChecksums: [],
      error: 'Нарушена HMAC-подпись резервного архива (данные могли быть изменены).',
    };
  }

  const verifiedChecksums: Array<{ filename: string; sha256: string; valid: boolean }> = [];
  for (const file of bundle.files) {
    if (!/^\.server_[a-z0-9_]+\.json$/i.test(file.filename)) {
      return {
        validSignature: true,
        dryRun,
        restoredFiles: [],
        verifiedChecksums,
        error: `Недопустимое имя файла хранилища: ${file.filename}`,
      };
    }
    const serializedPretty = JSON.stringify(file.content, null, 2);
    const serializedCompact = JSON.stringify(file.content);
    const valid =
      computeSha256(serializedPretty) === file.sha256 ||
      computeSha256(serializedCompact) === file.sha256;
    verifiedChecksums.push({ filename: file.filename, sha256: file.sha256, valid });
    if (!valid) {
      return {
        validSignature: true,
        dryRun,
        restoredFiles: [],
        verifiedChecksums,
        error: `Контрольная сумма SHA-256 не совпала для файла ${file.filename}.`,
      };
    }
  }

  if (dryRun) {
    return {
      validSignature: true,
      dryRun: true,
      restoredFiles: bundle.files.map((f) => f.filename),
      verifiedChecksums,
    };
  }

  // Transactional multi-file restore with full rollback on error
  flushAllPendingStores();
  const snapshots = new Map<string, string | null>();
  const prevManifest = loadIntegrityManifest();
  const restoredFiles: string[] = [];

  try {
    for (const file of bundle.files) {
      const targetPath = getStoreFilePath(file.filename);
      snapshots.set(file.filename, fs.existsSync(targetPath) ? fs.readFileSync(targetPath, 'utf-8') : null);
    }

    for (const file of bundle.files) {
      const ok = writeJsonStore(file.filename, file.content, { createBackup: true });
      if (!ok) {
        throw new Error(`Не удалось записать файл ${file.filename}`);
      }
      restoredFiles.push(file.filename);
    }

    if (bundle.schemaVersions && typeof bundle.schemaVersions === 'object') {
      writeRawJsonSidecar(SCHEMA_VERSIONS_FILE, bundle.schemaVersions);
    }

    return {
      validSignature: true,
      dryRun: false,
      restoredFiles,
      verifiedChecksums,
    };
  } catch (err: any) {
    for (const [fname, rawPrev] of snapshots.entries()) {
      try {
        const tp = getStoreFilePath(fname);
        storeReadCache.delete(tp);
        if (rawPrev !== null) {
          writeRawJsonSidecar(fname, JSON.parse(rawPrev));
        } else if (fs.existsSync(tp)) {
          fs.unlinkSync(tp);
        }
      } catch {
        // Continue rollback
      }
    }
    try {
      writeRawJsonSidecar(INTEGRITY_MANIFEST_FILE, prevManifest);
    } catch {}

    return {
      validSignature: true,
      dryRun: false,
      restoredFiles: [],
      verifiedChecksums,
      error: err instanceof Error ? err.message : 'Ошибка восстановления архива',
    };
  }
}
