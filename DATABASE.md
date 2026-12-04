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

### Durability & Security Guarantees
- **Atomic writes:** Writes payload to a temporary PID+random file with mode `0o600`, executes `fsyncSync`, and atomically renames over the target path.
- **Rolling backups:** Before overwriting, copies the existing file into `<BILIMORA_DATA_DIR>/.backups/<filename>.<timestamp>.bak`, retaining up to 5 snapshots per store.
- **Automatic recovery:** If primary JSON parsing fails due to unexpected crash corruption, `readJsonStore()` automatically recovers from the newest valid snapshot in `.backups/`.
- **Test isolation:** Automated tests set `BILIMORA_DATA_DIR` to a temporary directory (`os.tmpdir()`) so production store files are never mutated during test runs.

## Firebase Client Config

- `firebase-applet-config.json` stores the public client Firebase Web SDK configuration (`projectId`, `authDomain`, `apiKey`, `firestoreDatabaseId`) used for Google Sign-In popup flows in `src/services/googleAuth.ts`.
