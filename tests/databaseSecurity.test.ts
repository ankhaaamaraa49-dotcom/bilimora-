import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'fs';
import os from 'os';
import path from 'path';

// Force isolated temporary directory for test execution
const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'bilimora-db-sec-test-'));
process.env.BILIMORA_DATA_DIR = tempDir;

import {
  writeJsonStore,
  readJsonStore,
  getStoreFilePath,
  listStoreBackups,
} from '../server/utils/atomicStore.ts';

test('Database Security: Traversal prevention in store path resolution', () => {
  const filePath = getStoreFilePath('../../etc/passwd');
  assert.strictEqual(path.basename(filePath), 'passwd');
  assert.ok(filePath.startsWith(path.resolve(tempDir)));
});

test('Database Security: Atomic file permissions and integrity', () => {
  const testStoreName = 'sec_test_store.json';
  const initialData = { testKey: 'secure_value_123', count: 42 };

  const success = writeJsonStore(testStoreName, initialData);
  assert.strictEqual(success, true);

  const targetPath = getStoreFilePath(testStoreName);
  assert.ok(fs.existsSync(targetPath));

  const stats = fs.statSync(targetPath);
  // Verify permissions (mode & 0o777) on POSIX: should be 0o600 (owner rw only)
  if (process.platform !== 'win32') {
    const fileMode = stats.mode & 0o777;
    assert.strictEqual(fileMode, 0o600);
  }

  const readData = readJsonStore(testStoreName, null);
  assert.deepStrictEqual(readData, initialData);
});

test('Database Security: Backup rotation limit enforcement', () => {
  const rotationStore = 'sec_rotation_store.json';
  const maxBackups = 3;

  for (let i = 0; i < 6; i++) {
    writeJsonStore(rotationStore, { iteration: i }, { maxBackups });
  }

  const backups = listStoreBackups(rotationStore);
  assert.ok(backups.length <= maxBackups);
  assert.ok(backups.length > 0);
});

test('Database Security: Firestore security rules audit', () => {
  const rulesPath = path.resolve(process.cwd(), 'firestore.rules');
  assert.ok(fs.existsSync(rulesPath), 'firestore.rules must exist');

  const content = fs.readFileSync(rulesPath, 'utf-8');

  // Verify ownership checks
  assert.ok(content.includes('function isOwner(userId)'), 'Must define isOwner helper');
  assert.ok(content.includes('request.auth.uid == userId'), 'Must verify request.auth.uid');

  // Verify user and cognitive document restrictions
  assert.ok(content.includes('match /users/{userId}'), 'Must match /users/{userId}');
  assert.ok(content.includes('match /cognitive_profiles/{userId}'), 'Must match /cognitive_profiles/{userId}');

  // Verify default deny
  assert.ok(content.includes('match /{document=**}'), 'Must have root catch-all match');
  assert.ok(content.includes('allow read, write: if false;'), 'Must have default deny rule');
});

import { cleanupOrphanTempFiles } from '../server/utils/atomicStore.ts';

test('Data Integrity: Burst writes within 1ms preserve distinct backups and schema-invalid JSON recovers cleanly', () => {
  const burstStore = '.burst_integrity_store.json';
  const expectedGood = { version: 3, records: ['keep-me'] };

  assert.equal(writeJsonStore(burstStore, { version: 1, records: ['v1'] }, { maxBackups: 5 }), true);
  assert.equal(writeJsonStore(burstStore, { version: 2, records: ['v2'] }, { maxBackups: 5 }), true);
  assert.equal(writeJsonStore(burstStore, expectedGood, { maxBackups: 5 }), true);

  // Trigger another write so expectedGood is snapshotted into .backups, then corrupt primary with valid JSON of wrong schema
  assert.equal(writeJsonStore(burstStore, { version: 4, records: ['v4'] }, { maxBackups: 5 }), true);

  const backups = listStoreBackups(burstStore);
  assert.ok(backups.length >= 3, `Expected at least 3 unique backups from burst writes, got ${backups.length}`);

  const targetPath = getStoreFilePath(burstStore);
  // Corrupt primary with syntactically valid JSON that fails schema validator (wrong structure)
  fs.writeFileSync(targetPath, JSON.stringify({ corruptedSchema: true }), 'utf-8');

  const recovered = readJsonStore<{ version: number; records: string[] }>(
    burstStore,
    { version: 0, records: [] },
    (raw) => {
      if (
        raw &&
        typeof raw === 'object' &&
        !Array.isArray(raw) &&
        typeof (raw as any).version === 'number' &&
        Array.isArray((raw as any).records)
      ) {
        return raw as { version: number; records: string[] };
      }
      return null;
    }
  );
  assert.equal(recovered.version, 3);
  assert.deepStrictEqual(recovered.records, ['keep-me']);

  // Simulate interrupted SIGKILL temp file on disk; primary read stays intact & cleanup removes orphan
  const orphanTmp = path.join(path.dirname(targetPath), `.${burstStore}.tmp.99999.deadbeef`);
  fs.writeFileSync(orphanTmp, '{"partial": ', 'utf-8');
  assert.ok(fs.existsSync(orphanTmp));
  const cleaned = cleanupOrphanTempFiles(burstStore);
  assert.equal(cleaned, 1);
  assert.equal(fs.existsSync(orphanTmp), false);
});

