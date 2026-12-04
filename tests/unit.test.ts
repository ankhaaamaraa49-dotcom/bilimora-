import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {
  generateOtpCode,
  hashOtpCode,
  hashPassword,
  signSessionToken,
  verifyAdminEnvSecret,
  verifyOtpDigest,
  verifyPassword,
  verifySessionToken,
} from '../server/utils/cryptoAuth.ts';
import { isPrivateOrReservedIp, validateExternalImageUrl } from '../server/utils/ssrfGuard.ts';
import {
  listStoreBackups,
  readJsonStore,
  writeJsonStore,
} from '../server/utils/atomicStore.ts';
import {
  getAgentContract,
  orchestrateArchiChat,
  validateAgentOutput,
} from '../server/services/agentOrchestrator.ts';

describe('Bilimora Unit Tests — Security Crypto, SSRF, AtomicStore, Orchestrator', () => {
  let prevDataDir: string | undefined;
  let prevAdminSecret: string | undefined;
  let tempDir: string;

  before(() => {
    prevDataDir = process.env.BILIMORA_DATA_DIR;
    prevAdminSecret = process.env.ADMIN_SECRET;
    tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'bilimora-unit-'));
    process.env.BILIMORA_DATA_DIR = tempDir;
    process.env.ADMIN_SECRET = 'unit-test-strong-admin-secret-987';
  });

  after(() => {
    if (prevDataDir === undefined) delete process.env.BILIMORA_DATA_DIR;
    else process.env.BILIMORA_DATA_DIR = prevDataDir;

    if (prevAdminSecret === undefined) delete process.env.ADMIN_SECRET;
    else process.env.ADMIN_SECRET = prevAdminSecret;

    fs.rmSync(tempDir, { recursive: true, force: true });
  });

  it('hashes and verifies passwords with scrypt and random salt', () => {
    const hash1 = hashPassword('CorrectHorseBattery!1');
    const hash2 = hashPassword('CorrectHorseBattery!1');

    assert.ok(hash1.startsWith('scrypt$'));
    assert.notEqual(hash1, hash2, 'Each hash must use a fresh random salt');
    assert.equal(verifyPassword('CorrectHorseBattery!1', hash1), true);
    assert.equal(verifyPassword('WrongPassword', hash1), false);
    assert.equal(verifyPassword('CorrectHorseBattery!1', 'plain$invalid'), false);
  });

  it('signs and strictly verifies HMAC session tokens while rejecting tampering and expiry', () => {
    const token = signSessionToken({ uid: 'user_abc', role: 'user', ttlMs: 60_000 });
    const parsed = verifySessionToken(token);
    assert.ok(parsed);
    assert.equal(parsed?.uid, 'user_abc');
    assert.equal(parsed?.role, 'user');
    assert.equal(parsed?.iss, 'bilimora');

    // Tampered payload rejected
    const parts = token.split('.');
    const forgedPayload = Buffer.from(
      JSON.stringify({ v: 1, iss: 'bilimora', uid: 'user_abc', role: 'admin', iat: Date.now(), exp: Date.now() + 60000 })
    )
      .toString('base64')
      .replace(/\+/g, '-')
      .replace(/\//g, '_')
      .replace(/=+$/g, '');
    assert.equal(verifySessionToken(`${parts[0]}.${forgedPayload}.${parts[2]}`), null);

    // Expired token rejected
    const expired = signSessionToken({ uid: 'user_abc', role: 'user', ttlMs: -1000 });
    assert.equal(verifySessionToken(expired), null);

    // Legacy unsigned tokens rejected
    assert.equal(verifySessionToken('blm_admin_ankhaa'), null);
    assert.equal(verifySessionToken('Bearer blm_usr_legacy'), null);
  });

  it('verifies OTP codes with CSPRNG 6 digits and HMAC digest', () => {
    const otp = generateOtpCode();
    assert.match(otp, /^\d{6}$/);
    const digest = hashOtpCode('Student@Example.com', otp);
    assert.equal(verifyOtpDigest('student@example.com', otp, digest), true);
    assert.equal(verifyOtpDigest('student@example.com', '000000', digest), false);
    assert.equal(verifyOtpDigest('other@example.com', otp, digest), false);
  });

  it('verifies ADMIN_SECRET strictly against configured env without hardcoded fallbacks', () => {
    assert.equal(verifyAdminEnvSecret('unit-test-strong-admin-secret-987'), true);
    assert.equal(verifyAdminEnvSecret('wrong-secret'), false);
    assert.equal(verifyAdminEnvSecret(''), false);
  });

  it('blocks private, loopback, link-local, metadata, and IPv4-mapped IPv6 addresses in SSRF guard', async () => {
    assert.equal(isPrivateOrReservedIp('127.0.0.1'), true);
    assert.equal(isPrivateOrReservedIp('10.20.30.40'), true);
    assert.equal(isPrivateOrReservedIp('172.16.0.1'), true);
    assert.equal(isPrivateOrReservedIp('192.168.1.50'), true);
    assert.equal(isPrivateOrReservedIp('169.254.169.254'), true);
    assert.equal(isPrivateOrReservedIp('::1'), true);
    assert.equal(isPrivateOrReservedIp('::ffff:127.0.0.1'), true);
    assert.equal(isPrivateOrReservedIp('fe80::1'), true);
    assert.equal(isPrivateOrReservedIp('fc00::1'), true);
    assert.equal(isPrivateOrReservedIp('8.8.8.8'), false);

    const localCheck = await validateExternalImageUrl('http://127.0.0.1:3000/secret.png');
    assert.equal(localCheck.safe, false);

    const metaCheck = await validateExternalImageUrl('http://169.254.169.254/latest/meta-data/');
    assert.equal(metaCheck.safe, false);

    const fileCheck = await validateExternalImageUrl('file:///etc/passwd');
    assert.equal(fileCheck.safe, false);

    const credsCheck = await validateExternalImageUrl('https://user:pass@8.8.8.8/image.png');
    assert.equal(credsCheck.safe, false);

    const publicIpCheck = await validateExternalImageUrl('https://8.8.8.8/logo.png');
    assert.equal(publicIpCheck.safe, true);
  });

  it('performs atomic writes with backup rotation and automatic corrupted-file recovery', () => {
    const storeFile = '.unit_test_store.json';
    assert.equal(writeJsonStore(storeFile, { version: 1, items: ['a'] }, { maxBackups: 3 }), true);
    assert.equal(writeJsonStore(storeFile, { version: 2, items: ['a', 'b'] }, { maxBackups: 3 }), true);

    const backups = listStoreBackups(storeFile);
    assert.ok(backups.length >= 1, 'Expected backup snapshot after overwrite');

    // Corrupt primary JSON file on disk
    fs.writeFileSync(path.join(tempDir, storeFile), '{ invalid json', 'utf-8');

    const recovered = readJsonStore<{ version: number; items: string[] }>(storeFile, {
      version: 0,
      items: [],
    });
    assert.equal(recovered.version, 1, 'Expected recovery from newest valid backup');
  });

  it('enforces ARCHI agent contracts, output $$ validation, and loop depth limits', async () => {
    const { contract, routedBy } = getAgentContract('auto', 'Помоги с доказательством теоремы', 'proof');
    assert.equal(routedBy, 'router');
    assert.equal(contract.maxSteps, 4);
    assert.equal(contract.maxDelegationDepth, 2);
    assert.ok(contract.allowedTools.includes('symbolic_formula_check'));

    const balanced = validateAgentOutput('Сила вычисляется по формуле:\n$$\nF = ma\n');
    assert.equal(balanced.valid, false);
    assert.match(balanced.text, /\$\$\nF = ma\n\$\$$/);

    await assert.rejects(
      () =>
        orchestrateArchiChat({
          message: 'Тест глубины делегирования',
          delegationDepth: 3,
        }),
      /AGENT_LOOP_GUARD/
    );
  });
});
