# Persistence & Data Stores

Bilimora persists application state using atomic local JSON stores with automatic backup rotation and Firebase configuration for client Google authentication.

## Atomic JSON Persistence (`server/utils/atomicStore.ts`)

All server JSON files are stored in `process.env.BILIMORA_DATA_DIR || process.cwd()`:

| Store File | Service Owner | Contents |
|---|---|---|
| `.server_user_store.json` | `server/quotaService.ts` | User accounts (`scrypt` password hashes, role, plan, daily quota counters, guest buckets) |
| `.server_cognitive_store.json` | `server/cognitiveService.ts` | 10-skill mastery map, 7 Error DNA categories, SM-2 Knowledge Decay queue, Cognitive Mirror history, Human First metrics |
| `.server_predictive_store.json` | `server/predictivePreGenEngine.ts` | Pre-generated knowledge units, semantic embedding vectors, hit counts, TTLs |
| `.server_research_sessions.json` | `server/researchStore.ts` | Experimental Pre-test / Learning / Post-test / Transfer research sessions |

### Durability, Locking & Security Guarantees
- **Atomic write sequence:**
  1. Write full JSON payload to a unique temporary file (`.<name>.tmp.<pid>.<rand>`, mode `0o600`).
  2. Call `fsyncSync(fd)` on the temporary file descriptor before closing.
  3. Atomically replace target via `fs.renameSync(tmpPath, targetPath)`.
  4. Call best-effort `fsyncDirectory(dirPath)` so the renamed directory entry is flushed on POSIX filesystems.
  5. Update `.store_integrity.json` SHA-256 checksum manifest (same atomic tmp → `fsync` → `rename` → dir `fsync` sequence).
- **Cross-process lock protocol (`runStoreTransaction`):**
  1. Acquire `<store>.lock` atomically via `fs.openSync(lockPath, 'wx', 0o600)` containing JSON `{ pid, token, createdAt }` flushed with `fsyncSync`.
  2. **Live-owner safety:** Stale-lock reclamation checks `isProcessAlive(record.pid)` via `process.kill(pid, 0)`. A lock held by a still-alive slow process is **never** stolen, even if older than 5 seconds.
  3. **Dead-lock reclaim:** Reclaims only if the owning PID is dead (`ESRCH`) or the lock record is unparseable and older than the grace window (`5 s`), verifying the token did not change between reads before unlinking.
  4. **Token-verified release:** `releaseFileLock` reads the current lock record and refuses to `unlink` unless `record.token === handle.token`, preventing a delayed writer from deleting another process's lock.
  5. Invalidate `storeReadCache` inside the lock before reading so the winning process observes the latest committed disk snapshot.
- **Rolling backups:** Before overwriting, copies the existing file into `<BILIMORA_DATA_DIR>/.backups/<filename>.<timestamp>.bak`, retaining up to 5 snapshots per store.
- **Automatic recovery:** If primary JSON parsing fails due to corruption, `readJsonStore()` recovers from the newest valid snapshot in `.backups/`.
- **Honest limit:** Userspace tests cover `SIGKILL` mid-write, dead-lock races, live slow PID protection, and 4-process writes; abrupt hardware power loss during OS kernel page-cache flush remains outside userspace simulation.
- **Test isolation:** Automated tests set `BILIMORA_DATA_DIR` to a temporary directory (`os.tmpdir()`) so production store files are never mutated during test runs.

## Firebase Client Config

- `firebase-applet-config.json` stores the public client Firebase Web SDK configuration (`projectId`, `authDomain`, `apiKey`, `firestoreDatabaseId`) used for Google Sign-In popup flows in `src/services/googleAuth.ts`.
