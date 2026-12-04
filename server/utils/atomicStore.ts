import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { getDataDir } from '../config/env.ts';

const DEFAULT_MAX_BACKUPS = 5;

function ensureDir(dirPath: string): void {
  if (!fs.existsSync(dirPath)) {
    fs.mkdirSync(dirPath, { recursive: true, mode: 0o700 });
  }
}

export function getStoreFilePath(filename: string): string {
  return path.join(getDataDir(), filename);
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

function createBackupSnapshot(targetPath: string, filename: string, maxBackups: number): void {
  if (!fs.existsSync(targetPath)) return;
  try {
    const backupsDir = getBackupsDir();
    ensureDir(backupsDir);
    const stamp = new Date().toISOString().replace(/[:.]/g, '-');
    const backupName = `${filename}.${stamp}.bak`;
    const backupPath = path.join(backupsDir, backupName);
    fs.copyFileSync(targetPath, backupPath);
    trySetPrivatePermissions(backupPath);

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
 * Reads a JSON persistence file safely. Falls back to newest valid backup if the primary file is corrupted.
 */
export function readJsonStore<T>(
  filename: string,
  defaultValue: T,
  validator?: (raw: unknown) => T | null
): T {
  const targetPath = getStoreFilePath(filename);
  if (fs.existsSync(targetPath)) {
    try {
      const raw = fs.readFileSync(targetPath, 'utf-8');
      const parsed = JSON.parse(raw);
      if (validator) {
        const validated = validator(parsed);
        if (validated !== null) return validated;
      } else {
        return parsed as T;
      }
    } catch (err) {
      console.warn(`[AtomicStore] Corrupted primary store ${filename}, attempting backup recovery:`, err);
    }
    const recovered = loadLatestValidBackup<T>(filename, validator);
    if (recovered !== null) {
      return recovered;
    }
  }
  return defaultValue;
}

/**
 * Atomically writes JSON data to disk (temp file -> fsync -> rename), rotating timestamped backups.
 */
export function writeJsonStore<T>(
  filename: string,
  data: T,
  options?: { maxBackups?: number; createBackup?: boolean }
): boolean {
  const maxBackups = options?.maxBackups ?? DEFAULT_MAX_BACKUPS;
  const shouldBackup = options?.createBackup ?? true;
  const targetPath = getStoreFilePath(filename);
  const dirPath = path.dirname(targetPath);

  try {
    ensureDir(dirPath);
    if (shouldBackup && fs.existsSync(targetPath)) {
      createBackupSnapshot(targetPath, filename, maxBackups);
    }

    const tmpPath = path.join(
      dirPath,
      `.${filename}.tmp.${process.pid}.${crypto.randomBytes(4).toString('hex')}`
    );
    const payload = JSON.stringify(data, null, 2);
    const fd = fs.openSync(tmpPath, 'w', 0o600);
    try {
      fs.writeFileSync(fd, payload, 'utf-8');
      fs.fsyncSync(fd);
    } finally {
      fs.closeSync(fd);
    }
    fs.renameSync(tmpPath, targetPath);
    trySetPrivatePermissions(targetPath);
    return true;
  } catch (err) {
    console.warn(`[AtomicStore] Failed atomic write for ${filename}:`, err);
    return false;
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
