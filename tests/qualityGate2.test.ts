import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import type { Server } from 'node:http';
import { createApiApp } from '../server/app.ts';
import { orchestrateArchiChatStream } from '../server/services/agentOrchestrator.ts';
import { verifyStepByStepReasoning } from '../src/math/reasoningVerifier.ts';
import {
  computeResearchInferentialStats,
  estimateRequiredSampleSizePerGroup,
  holmBonferroniAdjust,
} from '../server/utils/researchStats.ts';
import {
  getStoreFilePath,
  readJsonStore,
  runStoreTransaction,
  writeJsonStore,
} from '../server/utils/atomicStore.ts';

function extractCookieHeader(setCookies: string[]): string {
  return setCookies
    .map((c) => c.split(';')[0])
    .filter(Boolean)
    .join('; ');
}

/** Deterministic PRNG (Mulberry32) so any auditor gets the exact same benchmark corpus. */
function makeRng(seed: number): () => number {
  let t = seed >>> 0;
  return () => {
    t += 0x6d2b79f5;
    let r = Math.imul(t ^ (t >>> 15), 1 | t);
    r ^= r + Math.imul(r ^ (r >>> 7), 61 | r);
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };
}

function randInt(rng: () => number, min: number, max: number): number {
  return Math.floor(rng() * (max - min + 1)) + min;
}

describe('BILIMORA Quality Gate 2 — SSE Stress, 120-Case Math Benchmark, Power Stats & Reliability', () => {
  let prevDataDir: string | undefined;
  let prevGeminiKey: string | undefined;
  let tempDir: string;
  let server: Server;
  let baseUrl: string;
  let userCookie: string;

  before(async () => {
    prevDataDir = process.env.BILIMORA_DATA_DIR;
    prevGeminiKey = process.env.GEMINI_API_KEY;
    tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'bilimora-qg2-'));
    process.env.BILIMORA_DATA_DIR = tempDir;
    delete process.env.GEMINI_API_KEY;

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

    const reg = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: 'qg2.tester@example.com',
        password: 'QualityGatePassword123!',
        mode: 'register',
      }),
    });
    assert.equal(reg.status, 200);
    userCookie = extractCookieHeader(reg.headers.getSetCookie?.() || []);
  });

  after(async () => {
    server.closeAllConnections?.();
    await new Promise<void>((resolve) => server.close(() => resolve()));
    if (prevDataDir === undefined) delete process.env.BILIMORA_DATA_DIR;
    else process.env.BILIMORA_DATA_DIR = prevDataDir;
    if (prevGeminiKey !== undefined) process.env.GEMINI_API_KEY = prevGeminiKey;
    fs.rmSync(tempDir, { recursive: true, force: true });
  });

  it('A. SSE Stress: emits zero tokens on aborted MODE A stream and guards live HTTP /api/chat/stream', async () => {
    // 1. Pre-aborted stream must emit ZERO partial tokens and reject cleanly
    const abortedController = new AbortController();
    abortedController.abort();
    const abortedTokens: string[] = [];
    await assert.rejects(
      () =>
        orchestrateArchiChatStream(
          {
            message: 'Сколько будет 99 * 99?',
            mode: 'teacher',
            independenceMode: 'independent',
            lang: 'ru',
            abortSignal: abortedController.signal,
          },
          (chunk) => abortedTokens.push(chunk)
        ),
      /STREAM_ABORTED|abort/i
    );
    assert.equal(abortedTokens.length, 0, 'Aborted MODE A stream must emit zero tokens');

    // 2. Persist MODE A and verify live HTTP SSE endpoint /api/chat/stream
    const putMode = await fetch(`${baseUrl}/api/cognitive/independence/mode`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', Cookie: userCookie },
      body: JSON.stringify({ mode: 'independent' }),
    });
    assert.equal(putMode.status, 200);

    const sseRes = await fetch(`${baseUrl}/api/chat/stream`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: userCookie },
      body: JSON.stringify({
        message: 'Сколько будет 17 * 19?',
        history: [],
        mode: 'teacher',
        lang: 'ru',
      }),
    });
    assert.equal(sseRes.status, 200);
    const sseText = await sseRes.text();
    assert.equal(/\b323\b/.test(sseText), false, 'HTTP SSE stream in persisted MODE A must never leak answer 323');
    assert.ok(sseText.includes('event: done'));
  });

  it('B. Expanded 120-Case Deterministic + Seeded-Random Math Verifier Benchmark (exact TP/TN/FP/FN)', () => {
    const rng = makeRng(20261226);
    const cases: Array<{ group: string; solutionText: string; expectedValid: boolean }> = [];

    // 25 linear chains (13 valid, 12 invalid off-by-one)
    for (let i = 0; i < 25; i++) {
      const a = randInt(rng, 2, 9);
      const r = randInt(rng, -8, 12);
      const b = randInt(rng, -10, 15);
      const c = a * r + b;
      const valid = i < 13;
      const claimed = valid ? r : r + (rng() < 0.5 ? 1 : -1);
      cases.push({
        group: 'linear',
        solutionText: `Дано: ${a}*x + ${b} = ${c}\n${a}*x = ${c - b}\nОтвет: x = ${claimed}`,
        expectedValid: valid,
      });
    }

    // 25 quadratic factorizations (13 valid, 12 invalid sign error)
    for (let i = 0; i < 25; i++) {
      const r1 = randInt(rng, 1, 8);
      const r2 = randInt(rng, 1, 8);
      const sum = r1 + r2;
      const prod = r1 * r2;
      const valid = i < 13;
      cases.push({
        group: 'factor',
        solutionText: valid
          ? `(x - ${r1})*(x - ${r2}) = x^2 - ${sum}*x + ${prod}`
          : `(x - ${r1})*(x - ${r2}) = x^2 + ${sum}*x + ${prod}`,
        expectedValid: valid,
      });
    }

    // 25 negative inequalities (13 valid flip, 12 invalid no flip)
    for (let i = 0; i < 25; i++) {
      const a = randInt(rng, 2, 9);
      const k = randInt(rng, -6, 6);
      const b = -a * k;
      const valid = i < 13;
      cases.push({
        group: 'inequality',
        solutionText: valid ? `-${a}*x < ${b}\nx > ${k}` : `-${a}*x < ${b}\nx < ${k}`,
        expectedValid: valid,
      });
    }

    // 25 root-loss / domain-restricted cases (13 valid with restriction or both roots, 12 invalid)
    for (let i = 0; i < 25; i++) {
      const k = randInt(rng, 2, 9);
      if (i % 2 === 0) {
        const valid = i < 13;
        cases.push({
          group: 'root_zero',
          solutionText: valid
            ? `Дано: x^2 = ${k}*x\nОграничение: x != 0\nОтвет: x = ${k}`
            : `Дано: x^2 = ${k}*x\nОтвет: x = ${k}`,
          expectedValid: valid,
        });
      } else {
        const valid = i < 13;
        cases.push({
          group: 'root_pm',
          solutionText: valid
            ? `Дано: x^2 = ${k * k}\nОтвет: x = ${k}, x = -${k}`
            : `Дано: x^2 = ${k * k}\nОтвет: x = ${k}`,
          expectedValid: valid,
        });
      }
    }

    // 20 edge / identity / domain / SI physics cases (10 valid, 10 invalid)
    const edgeCases: Array<{ group: string; solutionText: string; expectedValid: boolean }> = [
      { group: 'trig', solutionText: 'sin(x)^2 + cos(x)^2 = 1', expectedValid: true },
      { group: 'trig', solutionText: 'cos(2*x) = 1 - 2*sin(x)^2', expectedValid: true },
      { group: 'trig', solutionText: 'sin(2*x) = 2*sin(x)*cos(x)', expectedValid: true },
      { group: 'trig', solutionText: 'sin(x)^2 - cos(x)^2 = 1', expectedValid: false },
      { group: 'trig', solutionText: 'cos(2*x) = 1 + 2*sin(x)^2', expectedValid: false },
      { group: 'algebra', solutionText: '(x + 3)^2 = x^2 + 6*x + 9', expectedValid: true },
      { group: 'algebra', solutionText: '(x + 3)^2 = x^2 + 9', expectedValid: false },
      { group: 'algebra', solutionText: '-(x - 5) = 5 - x', expectedValid: true },
      { group: 'algebra', solutionText: '-(x - 5) = -x - 5', expectedValid: false },
      { group: 'domain', solutionText: 'Дано: (x^2 - 4)/(x - 2) = 0\nОтвет: x = 2', expectedValid: false },
      { group: 'domain', solutionText: 'Дано: (x^2 - 4)/(x - 2) = 0\nОграничение: x != 2\nОтвет: x = -2', expectedValid: true },
      { group: 'domain', solutionText: 'Дано: ln(x - 10) = 0\nОтвет: x = 5', expectedValid: false },
      { group: 'domain', solutionText: 'Дано: ln(x - 10) = 0\nОтвет: x = 11', expectedValid: true },
      { group: 'domain', solutionText: 'Дано: sqrt(x) = -5\nОтвет: x = 25', expectedValid: false },
      { group: 'domain', solutionText: 'Дано: sqrt(x) = 5\nОтвет: x = 25', expectedValid: true },
      { group: 'si', solutionText: 'Дано: m = 2 кг, v = 3 м/с\nE = m * v^2 / 2\nE = 9 Дж', expectedValid: true },
      { group: 'si', solutionText: 'Дано: m = 2 кг, a = 4 м/с^2\nF = m * a\nF = 8 Н', expectedValid: true },
      { group: 'si', solutionText: 'Дано: m = 2 кг, a = 4 м/с^2\nF = m * a\nF = 12 Н', expectedValid: false },
      { group: 'contradiction', solutionText: 'Дано: x + 2 = x + 7\nОтвет: x = 2', expectedValid: false },
      { group: 'ineq_edge', solutionText: '5 - x <= 2\nx <= -3', expectedValid: false },
    ];
    cases.push(...edgeCases);

    assert.equal(cases.length, 120);

    let tp = 0;
    let tn = 0;
    let fp = 0;
    let fn = 0;
    const errors: string[] = [];

    for (const c of cases) {
      const report = verifyStepByStepReasoning({ solutionText: c.solutionText });
      const flaggedInvalid = report.verdict === 'contains_error';
      if (!c.expectedValid && flaggedInvalid) tp += 1;
      else if (c.expectedValid && !flaggedInvalid) tn += 1;
      else if (c.expectedValid && flaggedInvalid) {
        fp += 1;
        errors.push(`FP [${c.group}] ${c.solutionText.replace(/\n/g, ' | ')} => ${report.steps.flatMap((s) => s.issues).join('; ')}`);
      } else {
        fn += 1;
        errors.push(`FN [${c.group}] ${c.solutionText.replace(/\n/g, ' | ')} => ${report.verdict}`);
      }
    }

    console.log(`# MathVerifier 120-case benchmark: TP=${tp}, TN=${tn}, FP=${fp}, FN=${fn} (total=${tp + tn + fp + fn})`);
    assert.equal(fp, 0, `Benchmark false positives (${fp}/120):\n${errors.join('\n')}`);
    assert.equal(fn, 0, `Benchmark false negatives (${fn}/120):\n${errors.join('\n')}`);
    assert.equal(tp + tn, 120);
  });

  it('C. Power Analysis, Holm-Bonferroni Adjustment, Baseline Balance SMD & Welch Approximation Labeling', () => {
    const nSmall = estimateRequiredSampleSizePerGroup(0.2, 0.8, 0.05);
    const nMed = estimateRequiredSampleSizePerGroup(0.5, 0.8, 0.05);
    const nLarge = estimateRequiredSampleSizePerGroup(0.8, 0.8, 0.05);
    assert.ok(nLarge >= 24 && nLarge <= 30, `Expected ~26/group for d=0.8, got ${nLarge}`);
    assert.ok(nMed >= 60 && nMed <= 68, `Expected ~64/group for d=0.5, got ${nMed}`);
    assert.ok(nSmall >= 380 && nSmall <= 410, `Expected ~394/group for d=0.2, got ${nSmall}`);

    const adj = holmBonferroniAdjust([0.01, 0.04, 0.03]);
    // sorted: 0.01*3=0.03, 0.03*2=0.06, 0.04*1=0.04 -> monotone 0.06
    assert.deepEqual(adj, [0.03, 0.06, 0.06]);

    // Check unbalanced pre-test baseline SMD detection
    const unbalanced = computeResearchInferentialStats([
      ...[80, 82, 78, 84, 76].map((pre) => ({
        method: 'socratic_bilimora' as const,
        pre,
        post: pre + 10,
        delta: 10,
        indep: 80,
        transferSolved: true,
      })),
      ...[40, 42, 38, 44, 36].map((pre) => ({
        method: 'direct_explanation' as const,
        pre,
        post: pre + 10,
        delta: 10,
        indep: 90,
        transferSolved: false,
      })),
    ]);
    assert.ok(unbalanced.baselineBalanceSmd !== null && unbalanced.baselineBalanceSmd > 5);
    assert.ok(unbalanced.pValueMethodNote.includes('Welch–Satterthwaite'));
    assert.equal(unbalanced.powerAnalysis.meetsMediumEffectPower, false);
  });

  it('D. Reliability: recovers cleanly from corrupted primary JSON via backup and preserves 50 concurrent same-user mutations', async () => {
    const filename = '.test_qg2_reliability.json';
    assert.equal(writeJsonStore(filename, { version: 1, counter: 10, tag: 'v1' }, { throttleBackupMs: 0 }), true);
    assert.equal(writeJsonStore(filename, { version: 1, counter: 20, tag: 'v2' }, { throttleBackupMs: 0 }), true);

    // Simulate torn/corrupted primary file write (as in mid-write power loss)
    const targetPath = getStoreFilePath(filename);
    fs.writeFileSync(targetPath, '{"version": 1, "counter": 99, "tag": "corrup', 'utf-8');

    const recovered = readJsonStore(filename, { version: 1, counter: 0, tag: 'default' });
    assert.equal(recovered.counter, 10, 'Corrupted primary store must recover cleanly from previous valid .bak snapshot');
    assert.equal(recovered.tag, 'v1');

    // Stress-test 50 rapid transactions mutating the EXACT same object counter
    const txFile = '.test_qg2_tx_counter.json';
    writeJsonStore(txFile, { count: 0 });
    for (let i = 0; i < 50; i++) {
      runStoreTransaction<{ count: number }>(txFile, { count: 0 }, (cur) => ({
        count: cur.count + 1,
      }));
    }
    assert.equal(readJsonStore(txFile, { count: 0 }).count, 50);

    // Fire 30 simultaneous HTTP cognitive event mutations against the EXACT same user
    const parallelEvents = Array.from({ length: 30 }, () =>
      fetch(`${baseUrl}/api/cognitive/record-event`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Cookie: userCookie },
        body: JSON.stringify({
          eventType: 'self_attempt',
          hasStudentAttempt: true,
          hintsUsed: 0,
        }),
      })
    );
    const eventResults = await Promise.all(parallelEvents);
    assert.ok(eventResults.every((r) => r.status === 200));

    const profileRes = await fetch(`${baseUrl}/api/cognitive/profile`, {
      headers: { Cookie: userCookie },
    });
    assert.equal(profileRes.status, 200);
    const prof = (await profileRes.json()) as {
      profile: { humanFirst: { selfSolvedCount: number } };
    };
    assert.equal(prof.profile.humanFirst.selfSolvedCount, 30, 'All 30 concurrent same-user events must be preserved');
  });
});
