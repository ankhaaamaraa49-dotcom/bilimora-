import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import type { Server } from 'node:http';
import { createApiApp } from '../server/app.ts';
import { scrubPiiFromText } from '../server/utils/minorSafety.ts';
import {
  registerStoreMigration,
  runStoreMigrations,
  runStoreTransaction,
  verifyStoreChecksum,
  readJsonStore,
  writeJsonStore,
} from '../server/utils/atomicStore.ts';

function extractCookieHeader(setCookies: string[]): string {
  return setCookies
    .map((c) => c.split(';')[0])
    .filter(Boolean)
    .join('; ');
}

describe('BILIMORA AGI Research Suite & Security Hardening Verification', () => {
  let prevDataDir: string | undefined;
  let prevAdminSecret: string | undefined;
  let prevAdminEmail: string | undefined;
  let tempDir: string;
  let server: Server;
  let baseUrl: string;
  let userCookie: string;
  let adminCookie: string;

  before(async () => {
    prevDataDir = process.env.BILIMORA_DATA_DIR;
    prevAdminSecret = process.env.ADMIN_SECRET;
    prevAdminEmail = process.env.ADMIN_EMAIL;
    tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'bilimora-agi-hardening-'));
    process.env.BILIMORA_DATA_DIR = tempDir;
    process.env.ADMIN_SECRET = 'agi-test-admin-secret-9988';
    process.env.ADMIN_EMAIL = 'admin.agi@bilimora.test';

    const app = createApiApp();
    await new Promise<void>((resolve) => {
      server = app.listen(0, '127.0.0.1', () => {
        const addr = server.address();
        if (addr && typeof addr === 'object') {
          baseUrl = `http://127.0.0.1:${addr.port}`;
        }
        resolve();
      });
    });

    const regUser = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: 'learner.agi@example.com',
        password: 'LearnerPassword123!',
        mode: 'register',
      }),
    });
    assert.equal(regUser.status, 200);
    userCookie = extractCookieHeader(regUser.headers.getSetCookie?.() || []);

    const loginAdmin = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: 'admin.agi@bilimora.test',
        password: 'agi-test-admin-secret-9988',
        mode: 'login',
      }),
    });
    assert.equal(loginAdmin.status, 200);
    adminCookie = extractCookieHeader(loginAdmin.headers.getSetCookie?.() || []);
  });

  after(async () => {
    server.closeAllConnections?.();
    await new Promise<void>((resolve) => server.close(() => resolve()));
    if (prevDataDir === undefined) delete process.env.BILIMORA_DATA_DIR;
    else process.env.BILIMORA_DATA_DIR = prevDataDir;
    if (prevAdminSecret === undefined) delete process.env.ADMIN_SECRET;
    else process.env.ADMIN_SECRET = prevAdminSecret;
    if (prevAdminEmail === undefined) delete process.env.ADMIN_EMAIL;
    else process.env.ADMIN_EMAIL = prevAdminEmail;
    fs.rmSync(tempDir, { recursive: true, force: true });
  });

  it('enforces strict CSP without unsafe-inline in script-src or wildcard frame-ancestors, and externalizes boot watchdog', async () => {
    const res = await fetch(`${baseUrl}/api/health`);
    const csp = res.headers.get('content-security-policy') || '';
    const scriptDirective = csp
      .split(';')
      .map((s) => s.trim())
      .find((s) => s.startsWith('script-src'));
    assert.ok(scriptDirective, 'Must emit script-src directive');
    assert.equal(scriptDirective.includes("'unsafe-inline'"), false);
    assert.equal(scriptDirective.includes("'unsafe-eval'"), false);
    assert.equal(/(?:^|\s)https:(?!\/\/)/.test(scriptDirective), false);
    assert.equal(csp.includes('frame-ancestors *'), false);
    assert.ok(csp.includes('https://aistudio.google.com'));

    const indexHtml = fs.readFileSync(path.resolve(process.cwd(), 'index.html'), 'utf-8');
    assert.equal(/<script(?![^>]*\bsrc=)/i.test(indexHtml), false, 'index.html must contain zero inline scripts');
    assert.equal(/\son(?:error|click)=/i.test(indexHtml), false, 'index.html must contain zero inline event handlers');
    assert.ok(fs.existsSync(path.resolve(process.cwd(), 'public/boot-guard.js')));
  });

  it('ignores forged inventory/techStage in /api/shiva/sync and enforces server-side authority in /api/shiva/command', async () => {
    const syncRes = await fetch(`${baseUrl}/api/shiva/sync`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: userCookie },
      body: JSON.stringify({
        techStage: 4,
        inventory: [{ templateId: 'diamond_cheat', name: 'Cheat', quantity: 999 }],
        structures: [{ id: 'fake-struct', kind: 'turret', name: 'Fake' }],
        needs: { hunger: 82 },
      }),
    });
    assert.equal(syncRes.status, 200);
    const syncData = (await syncRes.json()) as any;
    assert.notEqual(syncData.state.techStage, 4);
    assert.equal(
      syncData.state.inventory.some((i: any) => i.templateId === 'diamond_cheat'),
      false
    );
    assert.equal(
      syncData.state.structures.some((s: any) => s.id === 'fake-struct'),
      false
    );

    // Regular user cannot execute admin spawn_supply stress_test
    const cheatCmd = await fetch(`${baseUrl}/api/shiva/command`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: userCookie },
      body: JSON.stringify({ command: 'stress_test', condition: 'spawn_supply' }),
    });
    assert.equal(cheatCmd.status, 403);

    // Admin can execute spawn_supply
    const adminCmd = await fetch(`${baseUrl}/api/shiva/command`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: adminCookie },
      body: JSON.stringify({ command: 'stress_test', condition: 'spawn_supply' }),
    });
    assert.equal(adminCmd.status, 200);
  });

  it('enforces minor parental consent gate, school policy, PII scrubbing, retention pruning, and export', async () => {
    const pii = scrubPiiFromText('Пиши на student@mail.ru или +7 999 123-45-67, ИИН 123456789012');
    assert.equal(pii.sanitized.includes('student@mail.ru'), false);
    assert.equal(pii.sanitized.includes('123456789012'), false);
    assert.ok(pii.redactedCount >= 3);

    // Set under_13 without parental consent verification -> AI interaction blocked (403)
    const setMinor = await fetch(`${baseUrl}/api/safety/consent`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: userCookie },
      body: JSON.stringify({
        ageCategory: 'under_13',
        accountType: 'school',
        schoolDomain: 'lyceum1.edu',
        chatRetentionDays: 14,
      }),
    });
    assert.equal(setMinor.status, 200);
    const minorJson = (await setMinor.json()) as any;
    assert.equal(minorJson.policy.aiInteractionAllowed, false);
    assert.equal(minorJson.policy.webSearchAllowed, false);
    assert.equal(minorJson.policy.safeAcademicFilterEnforced, true);

    const blockedChat = await fetch(`${baseUrl}/api/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: userCookie },
      body: JSON.stringify({ message: 'Что такое сила тяжести?' }),
    });
    assert.equal(blockedChat.status, 403);
    const blockedBody = (await blockedChat.json()) as any;
    assert.equal(blockedBody.code, 'PARENTAL_CONSENT_REQUIRED');

    // Verify parental consent -> AI access allowed again
    const verifyConsent = await fetch(`${baseUrl}/api/safety/consent`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: userCookie },
      body: JSON.stringify({
        ageCategory: 'under_13',
        parentEmail: 'parent.guardian@example.com',
        confirmParentalConsent: true,
      }),
    });
    assert.equal(verifyConsent.status, 200);
    const consentJson = (await verifyConsent.json()) as any;
    assert.equal(consentJson.policy.aiInteractionAllowed, true);
    assert.equal(consentJson.policy.parentalConsentStatus, 'verified');

    const pruneRes = await fetch(`${baseUrl}/api/safety/prune`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: userCookie },
      body: JSON.stringify({ retentionDaysOverride: 7 }),
    });
    assert.equal(pruneRes.status, 200);

    const exportRes = await fetch(`${baseUrl}/api/user/export`, {
      headers: { Cookie: userCookie },
    });
    assert.equal(exportRes.status, 200);
    const exportBody = (await exportRes.json()) as any;
    assert.ok(exportBody.safetyPolicy);
    assert.ok(exportBody.shivaState);
  });

  it('supports schema migrations, transactional rollback with SHA-256 verification, and signed backup/restore', async () => {
    const testStore = '.server_test_tx_store.json';
    writeJsonStore(testStore, { counter: 10, items: ['a'] });
    const chk = verifyStoreChecksum(testStore);
    assert.equal(chk.valid, true);
    assert.ok(chk.checksumSha256);

    // Failed transaction rolls back automatically
    const failedTx = runStoreTransaction<{ counter: number; items: string[] }>(
      testStore,
      { counter: 0, items: [] },
      (cur) => {
        cur.counter = 999;
        throw new Error('Simulated crash mid-transaction');
      }
    );
    assert.equal(failedTx.committed, false);
    assert.equal(failedTx.rolledBack, true);
    const afterRollback = readJsonStore<{ counter: number; items: string[] }>(testStore, { counter: 0, items: [] });
    assert.equal(afterRollback.counter, 10);

    // Deterministic schema migration
    registerStoreMigration({
      filename: testStore,
      toVersion: 2,
      migrate: (cur: any) => ({ ...cur, migratedToV2: true }),
    });
    const migrations = runStoreMigrations(testStore);
    assert.equal(migrations[0].applied, true);
    const afterMigration = readJsonStore<any>(testStore, {});
    assert.equal(afterMigration.migratedToV2, true);

    // Non-admin blocked from storage backup bundle
    const userBackupRes = await fetch(`${baseUrl}/api/admin/storage/backup-bundle`, {
      headers: { Cookie: userCookie },
    });
    assert.equal(userBackupRes.status, 403);

    // Admin exports signed bundle & verifies dry-run and tampered rejection
    const adminBackupRes = await fetch(`${baseUrl}/api/admin/storage/backup-bundle`, {
      headers: { Cookie: adminCookie },
    });
    assert.equal(adminBackupRes.status, 200);
    const bundle = (await adminBackupRes.json()) as any;
    assert.equal(bundle.bundleVersion, 1);
    assert.ok(bundle.hmacSha256);

    const dryRunRes = await fetch(`${baseUrl}/api/admin/storage/verify-restore`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: adminCookie },
      body: JSON.stringify({ dryRun: true, bundle }),
    });
    assert.equal(dryRunRes.status, 200);
    const dryRunJson = (await dryRunRes.json()) as any;
    assert.equal(dryRunJson.validSignature, true);
    assert.equal(dryRunJson.dryRun, true);

    // Tampered bundle must fail HMAC verification
    const tamperedBundle = {
      ...bundle,
      files: bundle.files.map((f: any, idx: number) =>
        idx === 0 ? { ...f, sha256: '0'.repeat(64) } : f
      ),
    };
    const tamperedRes = await fetch(`${baseUrl}/api/admin/storage/verify-restore`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: adminCookie },
      body: JSON.stringify({ dryRun: true, bundle: tamperedBundle }),
    });
    assert.equal(tamperedRes.status, 400);
  });

  it('serves BILIMORA AGI Research Architecture, executes 7-step SHIVA gravity loop, and enforces Safety Core Kill Switch', async () => {
    const archRes = await fetch(`${baseUrl}/api/agi/architecture`, {
      headers: { Cookie: userCookie },
    });
    assert.equal(archRes.status, 200);
    const arch = (await archRes.json()) as any;
    assert.equal(arch.project.codeName, 'BILIMORA AGI');
    assert.equal(arch.project.chosenStrategy, 'B');
    assert.equal(arch.subsystems.length, 8);
    assert.equal(arch.techArchitecture.length, 7);
    assert.equal(arch.stages.length, 6);
    assert.equal(arch.criteria.length, 7);

    // Execute 7-step falling object gravity experiment
    const gravRes = await fetch(`${baseUrl}/api/agi/gravity-cycle`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: userCookie },
      body: JSON.stringify({
        heightMeters: 45,
        planetGravity: 9.81,
        massKg: 3,
        airDrag: false,
        predictedTimeSec: 3.0,
      }),
    });
    assert.equal(gravRes.status, 200);
    const grav = (await gravRes.json()) as any;
    assert.equal(grav.gravityCycle.steps.length, 7);
    assert.ok(grav.architecture.liveShivaSummary.cycleCount >= 1);

    // Non-admin cannot engage Safety Core Kill Switch
    const userKillRes = await fetch(`${baseUrl}/api/agi/safety-stop`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: userCookie },
      body: JSON.stringify({ active: true, reason: 'Unauthorized attempt' }),
    });
    assert.equal(userKillRes.status, 403);

    // Admin engages Kill Switch -> AI endpoints immediately return 503 SAFETY_STOP_ACTIVE
    const engageRes = await fetch(`${baseUrl}/api/agi/safety-stop`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: adminCookie },
      body: JSON.stringify({ active: true, reason: 'Аудиторская проверка кнопки остановки' }),
    });
    assert.equal(engageRes.status, 200);
    assert.equal(((await engageRes.json()) as any).safetyCore.emergencyStopActive, true);

    const stoppedChat = await fetch(`${baseUrl}/api/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: userCookie },
      body: JSON.stringify({ message: 'Проверка блокировки ИИ' }),
    });
    assert.equal(stoppedChat.status, 503);
    assert.equal(((await stoppedChat.json()) as any).code, 'SAFETY_STOP_ACTIVE');

    // Disarm Kill Switch
    const disarmRes = await fetch(`${baseUrl}/api/agi/safety-stop`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: adminCookie },
      body: JSON.stringify({ active: false, reason: 'Тест завершён' }),
    });
    assert.equal(disarmRes.status, 200);
    assert.equal(((await disarmRes.json()) as any).safetyCore.emergencyStopActive, false);
  });
});
