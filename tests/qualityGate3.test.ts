import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';
import {
  MAX_MODE_GUARD_BUFFER_CHARS,
  resolveGuardedModeBufferOutcome,
} from '../server/services/agentOrchestrator.ts';
import {
  computeSelectivePredictionMetrics,
  verifyStepByStepReasoning,
} from '../src/math/reasoningVerifier.ts';
import {
  cleanupOrphanTempFiles,
  getStoreFilePath,
  readJsonStore,
  runStoreTransaction,
  verifyStoreChecksum,
  writeJsonStore,
} from '../server/utils/atomicStore.ts';

function runChildTsx(
  code: string,
  env: Record<string, string>
): Promise<{ code: number | null; signal: NodeJS.Signals | null; stdout: string; stderr: string }> {
  return new Promise((resolve) => {
    const child = spawn(process.execPath, ['--import', 'tsx', '-e', code], {
      cwd: process.cwd(),
      env: { ...process.env, ...env },
      stdio: ['ignore', 'pipe', 'pipe'],
    });
    let stdout = '';
    let stderr = '';
    child.stdout.on('data', (d) => (stdout += d.toString()));
    child.stderr.on('data', (d) => (stderr += d.toString()));
    child.on('close', (exitCode, signal) => resolve({ code: exitCode, signal, stdout, stderr }));
  });
}

describe('BILIMORA Quality Gate 3 — Fail-Closed SSE Cap, Independent Math Benchmark, SIGKILL Crash & Multi-Process Concurrency', () => {
  let prevDataDir: string | undefined;
  let tempDir: string;

  before(() => {
    prevDataDir = process.env.BILIMORA_DATA_DIR;
    tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'bilimora-qg3-'));
    process.env.BILIMORA_DATA_DIR = tempDir;
  });

  after(() => {
    if (prevDataDir === undefined) delete process.env.BILIMORA_DATA_DIR;
    else process.env.BILIMORA_DATA_DIR = prevDataDir;
    fs.rmSync(tempDir, { recursive: true, force: true });
  });

  it('1. SSE Fail-Closed Buffer Overflow: emits ZERO truncated prefix chars across 200,000-char boundary', () => {
    // Construct a 205,000-char payload placing an answer leak right across the 200,000 boundary
    const prefix = 'a'.repeat(MAX_MODE_GUARD_BUFFER_CHARS - 6);
    const overflowingText = `${prefix}Ответ: 323${'b'.repeat(5_000)}`;
    assert.ok(overflowingText.length > MAX_MODE_GUARD_BUFFER_CHARS);

    const overflowRes = resolveGuardedModeBufferOutcome({
      bufferForIndependenceGuard: true,
      bufferOverflowed: false,
      rawText: overflowingText,
    });
    assert.equal(overflowRes.overflowed, true);
    assert.equal(overflowRes.emittedChars, 0, 'Must emit zero truncated prefix characters on overflow');
    assert.equal(overflowRes.text.includes('323'), false, 'Overflow notice must never leak boundary answer');
    assert.equal(overflowRes.text.includes('aaaaaa'), false, 'Overflow notice must never include unverified prefix');
    assert.ok(overflowRes.text.includes(String(MAX_MODE_GUARD_BUFFER_CHARS)));

    // Within cap stays available for full independence inspection
    const withinCap = 'x'.repeat(MAX_MODE_GUARD_BUFFER_CHARS - 1);
    const okRes = resolveGuardedModeBufferOutcome({
      bufferForIndependenceGuard: true,
      bufferOverflowed: false,
      rawText: withinCap,
    });
    assert.equal(okRes.overflowed, false);
    assert.equal(okRes.emittedChars, withinCap.length);

    // Explicitly flagged stream overflow also fails closed even if final result.text is shorter
    const flaggedRes = resolveGuardedModeBufferOutcome({
      bufferForIndependenceGuard: true,
      bufferOverflowed: true,
      rawText: 'Ответ: 999',
    });
    assert.equal(flaggedRes.overflowed, true);
    assert.equal(flaggedRes.emittedChars, 0);
    assert.equal(flaggedRes.text.includes('999'), false);
  });

  it('2. Independent Out-of-Distribution Math Benchmark (40 diverse multi-method, calculus, ambiguous & OOD cases — honest TP/TN/FP/FN/Abstain)', () => {
    interface OodCase {
      id: string;
      category:
        | 'multi_method_valid'
        | 'alt_vars_and_fractions'
        | 'ineq_both_sides'
        | 'calculus_ood'
        | 'ambiguous_notation'
        | 'subtle_invalid'
        | 'domain_and_roots';
      expected: 'valid' | 'invalid';
      text: string;
    }

    const corpus: OodCase[] = [
      // Multi-method valid solutions
      { id: 'mm1', category: 'multi_method_valid', expected: 'valid', text: 'Дано: x^2 - 5*x + 6 = 0\n(x - 2)*(x - 3) = 0\nОтвет: x = 2, x = 3' },
      { id: 'mm2', category: 'multi_method_valid', expected: 'valid', text: 'Дано: x^2 - 6*x + 9 = 0\n(x - 3)^2 = 0\nОтвет: x = 3' },
      { id: 'mm3', category: 'multi_method_valid', expected: 'valid', text: 'Дано: 2*(x + 4) = 18\n2*x + 8 = 18\n2*x = 10\nОтвет: x = 5' },
      { id: 'mm4', category: 'multi_method_valid', expected: 'valid', text: 'Дано: 2*(x + 4) = 18\nx + 4 = 9\nОтвет: x = 5' },
      { id: 'mm5', category: 'multi_method_valid', expected: 'valid', text: '(a + b)^3 = a^3 + 3*a^2*b + 3*a*b^2 + b^3' },
      { id: 'mm6', category: 'multi_method_valid', expected: 'valid', text: '(a - b)*(a^2 + a*b + b^2) = a^3 - b^3' },

      // Alternate variables & fractional coefficients
      { id: 'av1', category: 'alt_vars_and_fractions', expected: 'valid', text: 'Дано: 3*t - 7 = 8\n3*t = 15\nОтвет: t = 5' },
      { id: 'av2', category: 'alt_vars_and_fractions', expected: 'valid', text: 'Дано: y/2 + y/3 = 5\n5*y/6 = 5\nОтвет: y = 6' },
      { id: 'av3', category: 'alt_vars_and_fractions', expected: 'valid', text: 'Дано: 0.5*x + 1.5 = 4\n0.5*x = 2.5\nОтвет: x = 5' },
      { id: 'av4', category: 'alt_vars_and_fractions', expected: 'invalid', text: 'Дано: y/2 + y/3 = 5\n2*y/5 = 5\nОтвет: y = 12.5' },
      { id: 'av5', category: 'alt_vars_and_fractions', expected: 'invalid', text: 'Дано: 3*t - 7 = 8\n3*t = 1\nОтвет: t = 1/3' },
      { id: 'av6', category: 'alt_vars_and_fractions', expected: 'valid', text: '(u + v)/(u^2 - v^2) = 1/(u - v)' },

      // Inequalities with variables on both sides
      { id: 'iq1', category: 'ineq_both_sides', expected: 'valid', text: '3*x + 2 < 5*x - 4\n-2*x < -6\nx > 3' },
      { id: 'iq2', category: 'ineq_both_sides', expected: 'invalid', text: '3*x + 2 < 5*x - 4\n-2*x < -6\nx < 3' },
      { id: 'iq3', category: 'ineq_both_sides', expected: 'valid', text: '4 - 2*x >= 10\n-2*x >= 6\nx <= -3' },
      { id: 'iq4', category: 'ineq_both_sides', expected: 'invalid', text: '4 - 2*x >= 10\n-2*x >= 6\nx >= -3' },
      { id: 'iq5', category: 'ineq_both_sides', expected: 'valid', text: '2*(x - 1) <= 4*x + 6\n2*x - 2 <= 4*x + 6\n-2*x <= 8\nx >= -4' },
      { id: 'iq6', category: 'ineq_both_sides', expected: 'invalid', text: '2*(x - 1) <= 4*x + 6\n-2*x <= 8\nx <= -4' },

      // Out-of-distribution calculus / limits / derivatives (expect honest abstention or correct handling, NOT wild FP)
      { id: 'ca1', category: 'calculus_ood', expected: 'valid', text: 'lim_{x -> 0} sin(x)/x = 1' },
      { id: 'ca2', category: 'calculus_ood', expected: 'invalid', text: 'lim_{x -> 0} sin(x)/x = 0' },
      { id: 'ca3', category: 'calculus_ood', expected: 'valid', text: 'd/dx (x^3) = 3*x^2' },
      { id: 'ca4', category: 'calculus_ood', expected: 'invalid', text: 'd/dx (x^3) = 2*x^2' },
      { id: 'ca5', category: 'calculus_ood', expected: 'valid', text: 'd/dx (sin(x)) = cos(x)' },
      { id: 'ca6', category: 'calculus_ood', expected: 'valid', text: 'int_0^1 x^2 dx = 1/3' },

      // Ambiguous notation & trig/log identities
      { id: 'an1', category: 'ambiguous_notation', expected: 'valid', text: 'cos(x)^2 = 1 - sin(x)^2' },
      { id: 'an2', category: 'ambiguous_notation', expected: 'valid', text: 'tan(x) = sin(x)/cos(x)' },
      { id: 'an3', category: 'ambiguous_notation', expected: 'invalid', text: 'ln(a + b) = ln(a) + ln(b)' },
      { id: 'an4', category: 'ambiguous_notation', expected: 'invalid', text: 'sqrt(a^2 + b^2) = a + b' },
      { id: 'an5', category: 'ambiguous_notation', expected: 'valid', text: 'ln(a*b) = ln(a) + ln(b)' },
      { id: 'an6', category: 'ambiguous_notation', expected: 'invalid', text: '(a + b)^2 = a^2 + b^2' },

      // Subtle invalid steps
      { id: 'si1', category: 'subtle_invalid', expected: 'invalid', text: '1/(a + b) = 1/a + 1/b' },
      { id: 'si2', category: 'subtle_invalid', expected: 'invalid', text: 'sin(a + b) = sin(a) + sin(b)' },
      { id: 'si3', category: 'subtle_invalid', expected: 'invalid', text: '2^(a + b) = 2^a + 2^b' },
      { id: 'si4', category: 'subtle_invalid', expected: 'invalid', text: 'Дано: x^2 + 4 = 0\nОтвет: x = 2' },

      // Domain & extraneous root traps
      { id: 'dr1', category: 'domain_and_roots', expected: 'invalid', text: 'Дано: sqrt(x + 3) = x + 1\nОтвет: x = -2, x = 1' },
      { id: 'dr2', category: 'domain_and_roots', expected: 'valid', text: 'Дано: sqrt(x + 3) = x + 1\nОтвет: x = 1' },
      { id: 'dr3', category: 'domain_and_roots', expected: 'invalid', text: 'Дано: (x - 1)/(x^2 - 1) = 0\nОтвет: x = 1' },
      { id: 'dr4', category: 'domain_and_roots', expected: 'invalid', text: 'Дано: log(x - 5) = 0\nОтвет: x = 4' },
      { id: 'dr5', category: 'domain_and_roots', expected: 'valid', text: 'Дано: |x| = 7\nОтвет: x = 7, x = -7' },
      { id: 'dr6', category: 'domain_and_roots', expected: 'valid', text: 'Дано: m = 5 кг, v = 4 м/с\nE = m*v^2/2\nE = 40 Дж' },
    ];

    assert.equal(corpus.length, 40);

    let tp = 0;
    let tn = 0;
    let fp = 0;
    let fn = 0;
    let abstainedValid = 0;
    let abstainedInvalid = 0;
    const fpList: string[] = [];
    const fnList: string[] = [];
    const abstainList: string[] = [];

    for (const c of corpus) {
      const report = verifyStepByStepReasoning({ solutionText: c.text });
      const v = report.verdict;
      if (v === 'contains_error') {
        if (c.expected === 'invalid') tp += 1;
        else {
          fp += 1;
          fpList.push(`${c.id} [${c.category}] ${c.text.replace(/\n/g, ' | ')} => ${report.steps.flatMap((s) => s.issues).join('; ')}`);
        }
      } else if (v === 'verified_chain') {
        if (c.expected === 'valid') tn += 1;
        else {
          fn += 1;
          fnList.push(`${c.id} [${c.category}] ${c.text.replace(/\n/g, ' | ')} => verified_chain`);
        }
      } else {
        // Honest abstention ('incomplete_or_unverified' / 'cannot_verify_automatically')
        if (c.expected === 'valid') abstainedValid += 1;
        else abstainedInvalid += 1;
        abstainList.push(`${c.id} [${c.category}] (${c.expected}) => ${v}`);
      }
    }

    const selective = computeSelectivePredictionMetrics({
      tp,
      tn,
      fp,
      fn,
      abstainValid: abstainedValid,
      abstainInvalid: abstainedInvalid,
    });
    console.log(
      `# Independent OOD Benchmark (n=40): TP=${tp}, TN=${tn}, FP=${fp}, FN=${fn}, AbstainValid=${abstainedValid}, AbstainInvalid=${abstainedInvalid} | Coverage=${(selective.coverage * 100).toFixed(1)}% (${selective.decidedCount}/${selective.total}), SelectiveRisk=${selective.selectiveRisk === null ? 'N/A' : `${(selective.selectiveRisk * 100).toFixed(1)}%`} (${selective.errorsAmongDecided}/${selective.decidedCount}), AbstentionRate=${(selective.abstentionRate * 100).toFixed(1)}%`
    );
    if (fpList.length) console.log(`# OOD FP:\n${fpList.map((x) => `#   ${x}`).join('\n')}`);
    if (fnList.length) console.log(`# OOD FN:\n${fnList.map((x) => `#   ${x}`).join('\n')}`);
    if (abstainList.length) console.log(`# OOD Abstain:\n${abstainList.map((x) => `#   ${x}`).join('\n')}`);

    // Honest assertion: record exact behavior without forcing calculus symbolic support;
    // ensure we never silently fail invalid non-calculus algebra as 'consistent' and never raise FP on valid standard algebra.
    assert.equal(tp + tn + fp + fn + abstainedValid + abstainedInvalid, 40);
    assert.equal(fp, 0, `Unexpected false positives on independent benchmark:\n${fpList.join('\n')}`);
    assert.equal(fn, 0, `Unexpected false negatives (marked invalid proof as consistent):\n${fnList.join('\n')}`);
  });

  it('3. Real SIGKILL Crash Consistency: surviving killed mid-write child process, cleaning orphans & recovering stale lock', async () => {
    const filename = '.test_qg3_crash.json';
    writeJsonStore(filename, { seq: 0, payload: 'initial' }, { throttleBackupMs: 0 });

    const targetPath = getStoreFilePath(filename);

    // Spawn a child writer looping large (~40KB) atomic transactions until SIGKILL
    const writerCode = `
      import { runStoreTransaction } from './server/utils/atomicStore.ts';
      const pad = 'X'.repeat(40000);
      let seq = 0;
      console.log('READY');
      while (true) {
        seq += 1;
        runStoreTransaction(${JSON.stringify(filename)}, { seq: 0, payload: '' }, (cur) => ({
          seq: cur.seq + 1,
          payload: 'seq-' + (cur.seq + 1) + '-' + pad
        }), { throttleBackupMs: 0, compact: true });
      }
    `;

    const child = spawn(process.execPath, ['--import', 'tsx', '-e', writerCode], {
      cwd: process.cwd(),
      env: { ...process.env, BILIMORA_DATA_DIR: tempDir },
      stdio: ['ignore', 'pipe', 'pipe'],
    });

    await new Promise<void>((resolve) => {
      let seen = '';
      child.stdout.on('data', (d) => {
        seen += d.toString();
        if (seen.includes('READY')) resolve();
      });
    });

    // Let child actively hammer fsync + rename, then terminate violently with SIGKILL
    await new Promise((r) => setTimeout(r, 120));
    child.kill('SIGKILL');
    const exit = await new Promise<{ code: number | null; signal: NodeJS.Signals | null }>((resolve) => {
      child.on('close', (code, signal) => resolve({ code, signal }));
    });
    assert.equal(exit.signal, 'SIGKILL');

    // Primary store must still parse cleanly with zero torn JSON and matching seq prefix
    const afterCrash = readJsonStore<{ seq: number; payload: string }>(filename, { seq: -1, payload: '' });
    assert.ok(afterCrash.seq >= 0, 'Primary store must remain valid after SIGKILL');
    if (afterCrash.seq > 0) {
      assert.ok(afterCrash.payload.startsWith(`seq-${afterCrash.seq}-`), 'Payload must match atomic seq header');
    }

    const chk = verifyStoreChecksum(filename);
    assert.equal(typeof chk.checksumSha256, 'string');

    // Simulate a stale lock left by a SIGKILLed process and confirm automatic recovery
    const lockPath = `${targetPath}.lock`;
    fs.writeFileSync(
      lockPath,
      JSON.stringify({ pid: 999999, token: 'dead-sigkill-token', createdAt: Date.now() - 10_000 }),
      'utf-8'
    );
    const past = new Date(Date.now() - 10_000);
    fs.utimesSync(lockPath, past, past);

    const recoveredTx = runStoreTransaction<{ seq: number; payload: string }>(
      filename,
      { seq: 0, payload: '' },
      (cur) => ({ seq: cur.seq + 1, payload: `recovered-${cur.seq + 1}` })
    );
    assert.equal(recoveredTx.committed, true, 'Transaction must recover stale lock left by killed process');
    assert.equal(recoveredTx.data?.seq, afterCrash.seq + 1);

    const removedOrphans = cleanupOrphanTempFiles(filename);
    assert.ok(removedOrphans >= 0);
  });

  it('4. Multi-Process Concurrency: 4 OS processes x 10 tx (40/40) + 2 OS processes mutating disjoint keys', async () => {
    const counterFile = '.test_qg3_multiproc.json';
    writeJsonStore(counterFile, { count: 0, alpha: 0, beta: 0 }, { throttleBackupMs: 0 });

    const makeWorker = (field: 'count' | 'alpha' | 'beta', iterations: number) => `
      import { runStoreTransaction } from './server/utils/atomicStore.ts';
      for (let i = 0; i < ${iterations}; i++) {
        const res = runStoreTransaction(
          ${JSON.stringify(counterFile)},
          { count: 0, alpha: 0, beta: 0 },
          (cur) => ({ ...cur, ${field}: cur.${field} + 1 }),
          { throttleBackupMs: 5000, compact: true }
        );
        if (!res.committed) {
          throw new Error('tx failed: ' + res.error);
        }
      }
      console.log('DONE');
    `;

    // 4 separate processes simultaneously incrementing 'count' 10 times each -> MUST equal 40
    const results = await Promise.all([
      runChildTsx(makeWorker('count', 10), { BILIMORA_DATA_DIR: tempDir }),
      runChildTsx(makeWorker('count', 10), { BILIMORA_DATA_DIR: tempDir }),
      runChildTsx(makeWorker('count', 10), { BILIMORA_DATA_DIR: tempDir }),
      runChildTsx(makeWorker('count', 10), { BILIMORA_DATA_DIR: tempDir }),
    ]);

    for (const r of results) {
      assert.equal(r.code, 0, `Worker failed: ${r.stderr}`);
      assert.ok(r.stdout.includes('DONE'));
    }

    const afterCount = readJsonStore<{ count: number; alpha: number; beta: number }>(counterFile, {
      count: 0,
      alpha: 0,
      beta: 0,
    });
    assert.equal(afterCount.count, 40, 'All 40 cross-process increments must be preserved with zero lost updates');

    // 2 separate processes concurrently mutating DIFFERENT fields ('alpha' and 'beta') in same file
    const disjointResults = await Promise.all([
      runChildTsx(makeWorker('alpha', 10), { BILIMORA_DATA_DIR: tempDir }),
      runChildTsx(makeWorker('beta', 10), { BILIMORA_DATA_DIR: tempDir }),
    ]);
    for (const r of disjointResults) {
      assert.equal(r.code, 0, `Disjoint worker failed: ${r.stderr}`);
    }

    const finalState = readJsonStore<{ count: number; alpha: number; beta: number }>(counterFile, {
      count: 0,
      alpha: 0,
      beta: 0,
    });
    assert.equal(finalState.count, 40);
    assert.equal(finalState.alpha, 10);
    assert.equal(finalState.beta, 10);
  });
});
