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
    const { validateProductionEnv, getServerSecret, getAdminSecret } = await import('../server/config/env.ts');
    const { isOriginAllowed } = await import('../server/middleware/security.ts');

    const prevNodeEnv = process.env.NODE_ENV;
    const prevServerSecret = process.env.SERVER_SECRET;
    const prevCors = process.env.CORS_ORIGIN;
    const prevAdmin = process.env.ADMIN_SECRET;
    const prevPreview = process.env.ALLOW_CLOUD_RUN_PREVIEW;

    try {
      // Weak/missing secrets in strict mode MUST fail validation AND never be used at runtime
      process.env.NODE_ENV = 'production';
      process.env.SERVER_SECRET = 'test-secret-not-for-prod';
      process.env.ADMIN_SECRET = 'admin123';
      process.env.CORS_ORIGIN = '*';

      const badEnv = validateProductionEnv({ strict: true });
      assert.equal(badEnv.valid, false);
      assert.ok(badEnv.errors.length >= 3);

      const safeRuntimeServerSecret = getServerSecret();
      assert.notEqual(safeRuntimeServerSecret, 'test-secret-not-for-prod');
      assert.ok(safeRuntimeServerSecret.length >= 64);
      assert.equal(getAdminSecret(), null);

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
      assert.equal(getServerSecret(), process.env.SERVER_SECRET);
      assert.equal(getAdminSecret(), process.env.ADMIN_SECRET);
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

  it('routes coding and large projects to deep reasoning and packages multi-file workspaces cleanly', async () => {
    const { ThinkingLevel } = await import('@google/genai');
    const { resolveAiVersionRouting } = await import('../server/services/aiClient.ts');
    const { validateAgentOutput } = await import('../server/services/agentOrchestrator.ts');
    const { hasUnclosedCodeFence, mergeCodeContinuation } = await import('../server/geminiService.ts');
    const {
      auditProjectFiles,
      buildLivePreviewFromProjectFiles,
      createProjectZipBlob,
      extractProjectFilesFromMarkdown,
    } = await import('../src/utils/projectZip.ts');

    const codingRoute = resolveAiVersionRouting('ultra-3.8', false, { isCoding: true });
    assert.equal(codingRoute.thinkingLevel, ThinkingLevel.HIGH);
    assert.ok(codingRoute.primaryTimeoutMs >= 65_000);
    assert.equal(codingRoute.maxOutputTokens, 32_768);

    const projectRoute = resolveAiVersionRouting('ultra-3.8', false, {
      isCoding: true,
      isLargeProject: true,
    });
    assert.equal(projectRoute.thinkingLevel, ThinkingLevel.XHIGH);
    assert.ok(projectRoute.primaryTimeoutMs >= 90_000);
    assert.equal(projectRoute.maxOutputTokens, 65_536);

    // Code block containing $$ must not cause KaTeX delimiter balancing to append $$
    const codeReply = '```js file="app.js"\nconst el = $$(".card");\nconsole.log(el);\n```';
    const validated = validateAgentOutput(codeReply);
    assert.equal(validated.text, codeReply);

    // Unclosed fence recovery
    const truncated = '```ts file="src/engine.ts"\nexport function solve(x: number) {';
    assert.equal(hasUnclosedCodeFence(truncated), true);
    const stitched = mergeCodeContinuation(truncated, '```ts\nexport function solve(x: number) {\n  return x * 2;\n}\n```');
    assert.equal(hasUnclosedCodeFence(stitched), false);
    assert.ok(stitched.includes('return x * 2;'));
    const closedByValidator = validateAgentOutput(truncated);
    assert.equal(hasUnclosedCodeFence(closedByValidator.text), false);

    // Extract multi-file markdown including comment-header paths and run static audit
    const extracted = extractProjectFilesFromMarkdown(
      '```html file="index.html"\n<!DOCTYPE html><html><head><link rel="stylesheet" href="styles.css"></head><body><script src="src/app.js"></script><script src="missing.js"></script></body></html>\n```\n```css file="styles.css"\nbody { margin: 0; }\n```\n```js\n// file: src/app.js\nimport { state } from "./store.js";\nconsole.log("ready");\n```'
    );
    assert.equal(extracted.length, 3);
    assert.equal(extracted[2].path, 'src/app.js');

    const audit = auditProjectFiles(extracted);
    assert.equal(audit.clean, false);
    assert.ok(audit.warnings.some((w) => w.includes('missing.js')));

    // Multi-file HTML/CSS/JS live preview bundler + runtime error bridge
    const bundled = buildLivePreviewFromProjectFiles(
      [
        {
          path: 'index.html',
          language: 'html',
          content: '<!DOCTYPE html><html><head><link rel="stylesheet" href="styles.css"></head><body><h1>App</h1><script type="module" src="src/app.js"></script></body></html>',
        },
        { path: 'styles.css', language: 'css', content: 'body { color: #111; }' },
        { path: 'src/app.js', language: 'js', content: 'import { x } from "./store.js";\nconsole.log("ready");' },
      ],
      { previewId: 'test-ws' }
    );
    assert.ok(bundled && bundled.includes('body { color: #111; }'));
    assert.ok(bundled && bundled.includes('console.log("ready");'));
    assert.ok(bundled && !bundled.includes('import { x } from "./store.js"'));
    assert.ok(bundled && bundled.includes('archi-preview-runtime'));

    // PKZIP export structure verification
    const zipBlob = createProjectZipBlob([
      { path: 'index.html', language: 'html', content: '<h1>Hi</h1>' },
      { path: 'src/app.js', language: 'js', content: 'console.log(1);' },
    ]);
    const buf = new Uint8Array(await zipBlob.arrayBuffer());
    assert.equal(buf[0], 0x50); // 'P'
    assert.equal(buf[1], 0x4b); // 'K'
    assert.equal(buf[2], 0x03);
    assert.equal(buf[3], 0x04);
    const zipText = new TextDecoder().decode(buf);
    assert.ok(zipText.includes('index.html'));
    assert.ok(zipText.includes('src/app.js'));
  });

  it('classifies scientific labs & theory construction, routes XHIGH reasoning, and solves chemistry/physics/math lab models accurately', async () => {
    const { ThinkingLevel } = await import('@google/genai');
    const { resolveAiVersionRouting } = await import('../server/services/aiClient.ts');
    const { classifyScientificIntent } = await import('../server/geminiService.ts');
    const {
      computeFourierApproximationMetrics,
      computeLarmorRadiusMeters,
      getTitrationEquivalenceVolume,
      solveTitrationPh,
      stepLorentzRK4,
    } = await import('../src/utils/scienceLabsMath.ts');

    // 1. Intent classification & AI routing
    const taggedChem = classifyScientificIntent(
      '[SCIENCE_LAB:domain=chemistry,kind=both] Сделай лабораторию по титрованию и построй модель буфера'
    );
    assert.equal(taggedChem.domain, 'chemistry');
    assert.equal(taggedChem.isScienceLab, true);
    assert.equal(taggedChem.isTheory, true);

    const physLab = classifyScientificIntent('Создай интерактивную лабораторию по физике: эффект Доплера');
    assert.equal(physLab.domain, 'physics');
    assert.equal(physLab.isScienceLab, true);

    const theoryOnly = classifyScientificIntent('Построй математическую теорию нелинейных бифуркаций');
    assert.equal(theoryOnly.domain, 'math');
    assert.equal(theoryOnly.isTheory, true);

    const labRoute = resolveAiVersionRouting('ultra-3.8', false, { isScienceLab: true });
    assert.equal(labRoute.thinkingLevel, ThinkingLevel.XHIGH);
    assert.equal(labRoute.maxOutputTokens, 65_536);
    assert.ok(labRoute.primaryTimeoutMs >= 95_000);

    const theoryRoute = resolveAiVersionRouting('ultra-3.8', false, { isTheory: true });
    assert.equal(theoryRoute.thinkingLevel, ThinkingLevel.XHIGH);
    assert.equal(theoryRoute.maxOutputTokens, 32_768);
    assert.ok(theoryRoute.primaryTimeoutMs >= 70_000);

    // 2. Chemistry Titration Charge-Balance Solver
    const eqVol = getTitrationEquivalenceVolume(25, 0.1, 0.1);
    assert.equal(eqVol, 25);

    const halfEqPh = solveTitrationPh({
      acidType: 'acetic',
      acidVolMl: 25,
      acidConcM: 0.1,
      baseConcM: 0.1,
      addedBaseMl: 12.5,
    });
    // At half-equivalence, pH ≈ pKa = -log10(1.75e-5) ≈ 4.757
    assert.ok(Math.abs(halfEqPh - 4.757) < 0.05, `Expected half-eq pH ≈ 4.76, got ${halfEqPh}`);

    const weakEqPh = solveTitrationPh({
      acidType: 'acetic',
      acidVolMl: 25,
      acidConcM: 0.1,
      baseConcM: 0.1,
      addedBaseMl: 25,
    });
    assert.ok(weakEqPh > 8.2 && weakEqPh < 9.2, `Expected basic weak-acid eq pH, got ${weakEqPh}`);

    const strongEqPh = solveTitrationPh({
      acidType: 'hcl',
      acidVolMl: 25,
      acidConcM: 0.1,
      baseConcM: 0.1,
      addedBaseMl: 25,
    });
    assert.ok(Math.abs(strongEqPh - 7.0) < 0.01, `Expected HCl eq pH=7.00, got ${strongEqPh}`);

    // 3. Physics Lorentz Cyclotron Radius & RK4 Speed Conservation
    const rProton = computeLarmorRadiusMeters({ massU: 1, chargeZ: 1, speedKms: 120, bTesla: 0.5 });
    const rDeuteron = computeLarmorRadiusMeters({ massU: 2, chargeZ: 1, speedKms: 120, bTesla: 0.5 });
    assert.ok(Math.abs(rDeuteron / rProton - 2.0) < 1e-9);

    let st = { x: 0, y: 0, vx: 1.2, vy: 0, trail: [[0, 0]] as Array<[number, number]> };
    const initSpeed = Math.hypot(st.vx, st.vy);
    for (let i = 0; i < 100; i++) {
      const next = stepLorentzRK4(st, { chargeToMassRatio: 1.9, bTesla: 0.5, eScaled: 0 }, 0.02);
      st = { ...st, x: next.x, y: next.y, vx: next.vx, vy: next.vy };
    }
    const finalSpeed = Math.hypot(st.vx, st.vy);
    assert.ok(Math.abs(finalSpeed - initSpeed) < 1e-4, 'Magnetic force must conserve kinetic speed');

    // 4. Math Fourier Series Convergence & Gibbs Overshoot
    const m3 = computeFourierApproximationMetrics('square', 3);
    const m15 = computeFourierApproximationMetrics('square', 15);
    assert.ok(m15.rmsError < m3.rmsError, 'Higher harmonic count must reduce RMS error');
    assert.ok(m15.gibbsOvershootPct > 5 && m15.gibbsOvershootPct < 12, 'Square wave exhibits ~9% Gibbs phenomenon');
  });

  it('validates multimodal image data URLs and solve-problem payloads across all modes', async () => {
    const { parseImageDataUrl } = await import('../server/geminiService.ts');
    const { solveProblemSchema } = await import('../server/validators/schemas.ts');

    const pngUrl = 'data:image/png;base64,iVBORw0KGgo=';
    const jpgUrl = 'data:image/jpg;base64,/9j/4AAQSkZJRg==';
    const webpUrl = 'data:image/webp;base64,UklGRh4AAABXRUJQVlA4';

    assert.deepEqual(parseImageDataUrl(pngUrl), { mimeType: 'image/png', data: 'iVBORw0KGgo=' });
    assert.deepEqual(parseImageDataUrl(jpgUrl), { mimeType: 'image/jpeg', data: '/9j/4AAQSkZJRg==' });
    assert.deepEqual(parseImageDataUrl(webpUrl), { mimeType: 'image/webp', data: 'UklGRh4AAABXRUJQVlA4' });
    assert.equal(parseImageDataUrl('data:image/svg+xml;base64,PHN2Zz4='), null);
    assert.equal(parseImageDataUrl('not-a-data-url'), null);
    assert.equal(parseImageDataUrl(undefined), null);

    // Image-only payload is valid
    const imageOnly = solveProblemSchema.safeParse({
      imageDataUrl: pngUrl,
      subject: 'Физика',
      solveMode: 'theory_and_formula',
    });
    assert.equal(imageOnly.success, true);

    // Verify attempt mode with studentDraft and text
    const verifyMode = solveProblemSchema.safeParse({
      problemText: 'Найдите корни x^2 - 5x + 6 = 0',
      solveMode: 'verify_attempt',
      studentDraft: 'x1 = 2, x2 = 4',
    });
    assert.equal(verifyMode.success, true);
    if (verifyMode.success) {
      assert.equal(verifyMode.data.solveMode, 'verify_attempt');
      assert.equal(verifyMode.data.studentDraft, 'x1 = 2, x2 = 4');
    }

    // Empty payload without text or image fails
    const emptyPayload = solveProblemSchema.safeParse({ problemText: '   ' });
    assert.equal(emptyPayload.success, false);

    // Unsupported image mime fails
    const invalidMime = solveProblemSchema.safeParse({
      problemText: 'Задача',
      imageDataUrl: 'data:image/svg+xml;base64,PHN2Zz4=',
    });
    assert.equal(invalidMime.success, false);

    // Oversized image data URL fails
    const oversized = solveProblemSchema.safeParse({
      imageDataUrl: `data:image/jpeg;base64,${'A'.repeat(2_400_010)}`,
    });
    assert.equal(oversized.success, false);
  });

  it('builds structured offline PDF lesson specs and formats LaTeX math cleanly for print', async () => {
    const {
      formatMathForPrint,
      buildLessonPdfDocument,
      buildMaterialPdfDocument,
      buildDiscoveryPdfDocument,
      buildChatPdfDocument,
    } = await import('../src/utils/pdfExport.ts');
    const { SUBJECTS } = await import('../src/data/subjects.ts');
    const { DISCOVERIES } = await import('../src/data/discoveries.ts');

    // 1. LaTeX math formatting preserves Cyrillic and normalizes operators/fractions/scripts
    const formatted = formatMathForPrint(
      'Кинетическая энергия $$E_k = \\frac{m v^2}{2}$$ и $\\Delta G \\leq 0$, $H_2O$'
    );
    assert.ok(formatted.includes('Eₖ'));
    assert.ok(formatted.includes('(m v²)/(2)'));
    assert.ok(formatted.includes('Δ G ≤ 0'));
    assert.ok(formatted.includes('H₂O'));

    // 2. Lesson PDF spec contains theory, formula, example steps, and self-check key
    const physics = SUBJECTS.find((s) => s.sampleLessons.length > 0)!;
    const lesson = physics.sampleLessons[0];
    const lessonDoc = buildLessonPdfDocument(physics, lesson);
    assert.ok(lessonDoc.filename.endsWith('.pdf'));
    assert.ok(lessonDoc.kicker.includes(physics.name));
    assert.ok(lessonDoc.blocks.some((b) => b.type === 'heading' && b.text.includes('Теоретическая часть')));
    assert.ok(lessonDoc.blocks.some((b) => b.type === 'steps' && b.steps.length > 0));
    assert.ok(lessonDoc.blocks.some((b) => b.type === 'quiz'));
    assert.ok(lessonDoc.blocks.some((b) => b.type === 'callout' && b.title?.includes('Ключ и пояснение')));

    // 3. Generated materials (test, flashcards, presentation, lesson)
    const testDoc = buildMaterialPdfDocument('test', 'Кинематика', {
      testTitle: 'Тест по кинематике',
      questions: [
        { question: 'Единица ускорения?', options: ['м/с', 'м/с²', 'Н'], correctIndex: 1, explanation: 'a = Δv/Δt' },
      ],
    });
    assert.ok(testDoc.blocks.some((b) => b.type === 'quiz'));
    assert.ok(testDoc.blocks.some((b) => b.type === 'bullets' && b.items[0].includes('1. B)')));

    const cardsDoc = buildMaterialPdfDocument('flashcards', 'Термодинамика', {
      deckTitle: 'Карточки по термодинамике',
      cards: [{ front: 'Что такое энтропия?', back: 'Мера числа микросостояний', hint: 'Формула Больцмана' }],
    });
    assert.ok(cardsDoc.blocks.some((b) => b.type === 'card' && b.front.includes('энтропия')));

    const chatDoc = buildChatPdfDocument('Второй закон Ньютона', 'Сократ', '## Вывод\n\n$F = m \\cdot a$\n\n- Масса $m$');
    assert.ok(chatDoc.filename.endsWith('.pdf'));
    assert.ok(chatDoc.blocks.some((b) => b.type === 'heading' && b.text === 'Вывод'));
    assert.ok(chatDoc.blocks.some((b) => b.type === 'bullets' && b.items[0].includes('Масса')));

    const discDoc = buildDiscoveryPdfDocument(DISCOVERIES[0]);
    assert.ok(discDoc.filename.endsWith('.pdf'));
    assert.ok(discDoc.blocks.some((b) => b.type === 'heading' && b.text.includes('Суть открытия')));
  });

  it('matches arbitrary jury defense questions accurately and interpolates live session telemetry without fake scores', async () => {
    const { BILIMORA_DOSSIER_FACTS, matchJuryKnowledgeBase } = await import(
      '../src/data/juryKnowledgeBase.ts'
    );

    assert.ok(BILIMORA_DOSSIER_FACTS.includes('Амаржаргал'));
    assert.ok(BILIMORA_DOSSIER_FACTS.includes('AST'));

    const vsGpt = matchJuryKnowledgeBase('Почему бы просто не использовать ChatGPT вместо вашего проекта?');
    assert.equal(vsGpt.id, 'vs-chatgpt');
    assert.equal(vsGpt.source, 'knowledge_base');
    assert.equal(vsGpt.evidencePoints.length, 3);
    assert.equal(vsGpt.proofAction?.key, 'act2_naive');

    const offline = matchJuryKnowledgeBase('А что если в аудитории отключат Wi-Fi и API перестанет отвечать?');
    assert.equal(offline.id, 'offline-resilience');
    assert.equal(offline.proofAction?.key, 'lab_pendulum');

    const liveMetrics = matchJuryKnowledgeBase(
      'Откуда берутся цифры в профиле? Какие сейчас реальные показатели сессии?',
      'methodology',
      null,
      {
        totalSessions: 4,
        selfSolvedCount: 3,
        independenceRatio: 82,
        errorsFoundCount: 2,
        calibrationSamples: 1,
      }
    );
    assert.equal(liveMetrics.id, 'metrics-honesty');
    assert.ok(liveMetrics.evidencePoints.some((p) => p.includes('действий=4') && p.includes('индекс=82%')));

    const limitations = matchJuryKnowledgeBase('Какие есть недостатки и ограничения у текущей версии?');
    assert.equal(limitations.id, 'limitations-roadmap');
  });

  it('compresses long chat history into a bounded active window and structured summary without context overflow', async () => {
    const { compressHistoryWithSlidingWindow } = await import('../server/geminiService.ts');

    const longHistory: Array<{ role: 'user' | 'model'; parts: string }> = [];
    for (let i = 1; i <= 10; i++) {
      longHistory.push({ role: 'user', parts: `Вопрос ученика №${i}: объясни тему ${i}` });
      longHistory.push({ role: 'model', parts: `Ответ Архи №${i}: подробный разбор темы ${i}. ` + 'x'.repeat(200) });
    }

    const compressed = compressHistoryWithSlidingWindow(longHistory, 'Текущий вопрос №11', {
      activeWindowTurns: 6,
      maxTotalChars: 12_000,
    });

    assert.equal(compressed.archivedCount, 14);
    assert.ok(compressed.summaryText.includes('СЖАТАЯ СВОДКА РАННЕГО ДИАЛОГА'));
    // 6 active historical turns + 1 current turn = 7 turns max
    assert.ok(compressed.contents.length <= 7);
    assert.equal(compressed.contents[0].role, 'user');
    assert.ok(compressed.contents[0].parts[0].text.includes('СЖАТАЯ СВОДКА РАННЕГО ДИАЛОГА'));
    assert.equal(compressed.contents[compressed.contents.length - 1].parts[0].text, 'Текущий вопрос №11');

    // Enforce strict character budget on oversized historical messages
    const hugeTurnHistory = [
      { role: 'user' as const, parts: 'Первый вопрос ' + 'a'.repeat(6000) },
      { role: 'model' as const, parts: 'Огромный ответ ' + 'b'.repeat(6000) },
      { role: 'user' as const, parts: 'Второй вопрос' },
      { role: 'model' as const, parts: 'Короткий ответ' },
    ];
    const budgeted = compressHistoryWithSlidingWindow(hugeTurnHistory, 'Финал', {
      activeWindowTurns: 6,
      maxTurnChars: 1200,
      maxTotalChars: 4000,
    });
    const totalChars = budgeted.contents.reduce((acc, t) => acc + t.parts[0].text.length, 0);
    assert.ok(totalChars <= 4500, `Expected bounded context <= 4500 chars, got ${totalChars}`);
  });

  it('provides rich structured fallback from the 2,280-lesson curriculum and Knowledge Graph', async () => {
    const { lookupLocalKnowledgeReference } = await import('../server/services/localKnowledgeFallback.ts');

    const graphHit = lookupLocalKnowledgeReference('Расскажи про эффект Бора и отдачу кислорода');
    assert.ok(graphHit);
    assert.equal(graphHit?.sourceType, 'knowledge_graph');
    assert.ok(graphHit?.markdown.includes('Графа знаний Bilimora'));
    assert.ok(graphHit?.markdown.includes('Связи в графе знаний'));

    const lessonHit = lookupLocalKnowledgeReference('Как работает тектоника плит и субдукция?');
    assert.ok(lessonHit);
    assert.equal(lessonHit?.sourceType, 'curriculum_lesson');
    assert.ok(lessonHit?.markdown.includes('2 280 уроков') || lessonHit?.markdown.includes('2\u00a0280 уроков'));
    assert.ok(lessonHit?.markdown.includes('Разбор примера'));
  });

  it('streams chat tokens via Server-Sent Events (SSE) on POST /api/chat/stream', async () => {
    const express = (await import('express')).default;
    const http = await import('node:http');
    const { createAiRouter } = await import('../server/routes/aiRoutes.ts');

    const app = express();
    app.use(express.json());
    // Pass permissive test guard and temporarily bypass external API to verify deterministic SSE streaming
    const prevKey = process.env.GEMINI_API_KEY;
    delete process.env.GEMINI_API_KEY;

    app.use(
      createAiRouter([
        (_req, _res, next) => {
          next();
        },
      ])
    );

    const server = http.createServer(app);
    await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', () => resolve()));

    try {
      const addr = server.address() as { port: number };
      const resp = await fetch(`http://127.0.0.1:${addr.port}/api/chat/stream`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: 'Объясни эффект Бора',
          mode: 'teacher',
          lang: 'ru',
        }),
      });

      assert.equal(resp.status, 200);
      assert.ok(resp.headers.get('content-type')?.includes('text/event-stream'));

      const rawSse = await resp.text();
      assert.ok(rawSse.includes('event: meta'));
      assert.ok(rawSse.includes('event: delta'));
      assert.ok(rawSse.includes('event: done'));
      assert.ok(rawSse.includes('Эффект Бора'));
    } finally {
      if (prevKey !== undefined) process.env.GEMINI_API_KEY = prevKey;
      await new Promise<void>((resolve) => server.close(() => resolve()));
    }
  });
});




