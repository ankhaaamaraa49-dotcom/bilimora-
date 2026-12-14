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

  it('validates production environment secrets, rejects weak placeholders/wildcards, and locks down CORS in production', async () => {
    const { validateProductionEnv } = await import('../server/config/env.ts');
    const { isOriginAllowed } = await import('../server/middleware/security.ts');

    const prevNodeEnv = process.env.NODE_ENV;
    const prevServerSecret = process.env.SERVER_SECRET;
    const prevCors = process.env.CORS_ORIGIN;
    const prevAdmin = process.env.ADMIN_SECRET;
    const prevPreview = process.env.ALLOW_CLOUD_RUN_PREVIEW;

    try {
      // Weak/missing secrets in strict mode MUST fail
      process.env.NODE_ENV = 'production';
      process.env.SERVER_SECRET = 'test-secret-not-for-prod';
      process.env.ADMIN_SECRET = 'admin123';
      process.env.CORS_ORIGIN = '*';

      const badEnv = validateProductionEnv({ strict: true });
      assert.equal(badEnv.valid, false);
      assert.ok(badEnv.errors.length >= 3);

      // In production, wildcard .run.app and localhost MUST NOT be allowed implicitly
      process.env.CORS_ORIGIN = 'https://bilimora.edu';
      delete process.env.ALLOW_CLOUD_RUN_PREVIEW;
      assert.equal(isOriginAllowed('https://bilimora.edu', 'api.bilimora.edu'), true);
      assert.equal(isOriginAllowed('https://random-preview-123.asia-northeast1.run.app', 'api.bilimora.edu'), false);
      assert.equal(isOriginAllowed('http://localhost:3000', 'api.bilimora.edu'), false);
      // Same host remains permitted
      assert.equal(isOriginAllowed('https://api.bilimora.edu', 'api.bilimora.edu'), true);

      // Strong production configuration passes cleanly
      process.env.SERVER_SECRET = 'a9f4c2e8b1d073654e8a9c12b4f608d3a9f4c2e8b1d073654e8a9c12b4f608d3';
      process.env.ADMIN_SECRET = 'xK9#mP2$vL8@qR4!zW7^';
      const okEnv = validateProductionEnv({ strict: true });
      assert.equal(okEnv.valid, true);
      assert.equal(okEnv.errors.length, 0);
    } finally {
      if (prevNodeEnv === undefined) delete process.env.NODE_ENV;
      else process.env.NODE_ENV = prevNodeEnv;

      if (prevServerSecret === undefined) delete process.env.SERVER_SECRET;
      else process.env.SERVER_SECRET = prevServerSecret;

      if (prevCors === undefined) delete process.env.CORS_ORIGIN;
      else process.env.CORS_ORIGIN = prevCors;

      if (prevAdmin === undefined) delete process.env.ADMIN_SECRET;
      else process.env.ADMIN_SECRET = prevAdmin;

      if (prevPreview === undefined) delete process.env.ALLOW_CLOUD_RUN_PREVIEW;
      else process.env.ALLOW_CLOUD_RUN_PREVIEW = prevPreview;
    }
  });

  it('opens CircuitBreaker after threshold failures, fast-fails when OPEN, and closes after recovery', async () => {
    const { CircuitBreaker, CircuitBreakerOpenError } = await import('../server/utils/circuitBreaker.ts');
    const cb = new CircuitBreaker({
      name: 'unit-test-cb',
      failureThreshold: 2,
      resetTimeoutMs: 500,
    });

    assert.equal(cb.getState(), 'CLOSED');
    await assert.rejects(() =>
      cb.execute(async () => {
        throw new Error('upstream 503');
      })
    );
    assert.equal(cb.getState(), 'CLOSED');
    await assert.rejects(() =>
      cb.execute(async () => {
        throw new Error('upstream 503 again');
      })
    );
    assert.equal(cb.getState(), 'OPEN');

    // While OPEN, call must reject immediately without invoking fn
    let invoked = false;
    await assert.rejects(
      () =>
        cb.execute(async () => {
          invoked = true;
          return 'should-not-run';
        }),
      (err: unknown) => err instanceof CircuitBreakerOpenError
    );
    assert.equal(invoked, false);

    // Force half-open transition test via resetTimeout elapsed check or explicit recordSuccess
    cb.reset();
    const okResult = await cb.execute(async () => 'recovered');
    assert.equal(okResult, 'recovered');
    assert.equal(cb.getState(), 'CLOSED');
  });

  it('supports coalesced scheduleJsonStoreWrite with immediate read visibility, flushAllPendingStores, and backup verification', async () => {
    const {
      scheduleJsonStoreWrite,
      flushAllPendingStores,
      readJsonStore,
      writeJsonStore,
      verifyLatestBackupIntegrity,
    } = await import('../server/utils/atomicStore.ts');

    const file = '.unit_coalesced_store.json';
    // Ensure a baseline + backup exist
    writeJsonStore(file, { step: 1 }, { maxBackups: 3 });
    writeJsonStore(file, { step: 2 }, { maxBackups: 3 });

    const integrity = verifyLatestBackupIntegrity(file);
    assert.equal(integrity.primaryExists, true);
    assert.ok(integrity.backupCount >= 1);
    assert.equal(integrity.latestBackupValid, true);

    scheduleJsonStoreWrite(file, { step: 99, deferred: true }, {}, 500);
    // Must be immediately visible via readJsonStore before timer fires
    const inMemory = readJsonStore<{ step: number; deferred?: boolean }>(file, { step: 0 });
    assert.equal(inMemory.step, 99);

    const flushedCount = flushAllPendingStores();
    assert.ok(flushedCount >= 1);
    const onDisk = JSON.parse(fs.readFileSync(path.join(tempDir, file), 'utf-8'));
    assert.equal(onDisk.step, 99);
  });

  it('classifies free-tier limit:0 429 errors without transient retries and falls back cleanly on primary text model failures', async () => {
    const {
      classifyGeminiError,
      executeGeminiWithResilience,
      GeminiQuotaExceededError,
      geminiCircuitBreaker,
    } = await import('../server/geminiResilience.ts');
    const {
      FALLBACK_TEXT_MODEL,
      PRIMARY_TEXT_MODEL,
      generateContentWithTextFallback,
      getPreferredTextModel,
      resetPrimaryTextModelCooldownForTests,
    } = await import('../server/services/aiClient.ts');

    geminiCircuitBreaker.reset();
    resetPrimaryTextModelCooldownForTests();

    const zeroLimitErr = {
      status: 429,
      message: 'Quota exceeded for metric: generate_content_free_tier_requests, limit: 0',
    };
    const cls = classifyGeminiError(zeroLimitErr);
    assert.equal(cls.isQuota, true);
    assert.equal(cls.isZeroLimitPaidModel, true);
    assert.equal(cls.isUnavailable, false);

    // Must fail on attempt 1 without scheduling any retry or logging bogus retry scheduled warnings
    let calls = 0;
    const origInfo = console.info;
    const loggedMessages: string[] = [];
    console.info = (...args: any[]) => {
      loggedMessages.push(args.map(String).join(' '));
    };
    try {
      await assert.rejects(
        () =>
          executeGeminiWithResilience(
            async () => {
              calls += 1;
              throw zeroLimitErr;
            },
            { operationName: 'ArchiDrawingTest', timeoutMs: 5000, maxRetries: 1 }
          ),
        (err: unknown) => err instanceof GeminiQuotaExceededError
      );
      assert.equal(calls, 1);
      assert.equal(
        loggedMessages.some((m) => m.includes('retry 1/2 scheduled')),
        false,
        'Must not emit bogus retry scheduled log on non-retried 429 error'
      );
    } finally {
      console.info = origInfo;
    }

    // Fallback test: when PRIMARY_TEXT_MODEL throws 429, switches immediately to FALLBACK_TEXT_MODEL
    const seenModels: string[] = [];
    let sawThinkingOnFallback = false;
    const fakeAi = {
      models: {
        generateContent: async (req: any) => {
          seenModels.push(req.model);
          if (req.model === PRIMARY_TEXT_MODEL) {
            throw { status: 429, message: 'RESOURCE_EXHAUSTED' };
          }
          if (req.config?.thinkingConfig) {
            sawThinkingOnFallback = true;
          }
          return { text: 'Fallback OK' };
        },
      },
    } as any;

    const result = await generateContentWithTextFallback({
      ai: fakeAi,
      contents: 'Кто тебя создал?',
      config: { thinkingConfig: { thinkingLevel: 'LOW' } },
      operationName: 'UnitFallbackTest',
    });

    assert.equal(result.text, 'Fallback OK');
    assert.deepEqual(seenModels, [PRIMARY_TEXT_MODEL, FALLBACK_TEXT_MODEL]);
    assert.equal(sawThinkingOnFallback, false);
    assert.equal(getPreferredTextModel(), FALLBACK_TEXT_MODEL);

    resetPrimaryTextModelCooldownForTests();
  });
});

