import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';
import {
  acquireFileLock,
  getStoreFilePath,
  isProcessAlive,
  readJsonStore,
  releaseFileLock,
  writeJsonStore,
} from '../server/utils/atomicStore.ts';
import {
  computeSelectivePredictionMetrics,
  verifyStepByStepReasoning,
} from '../src/math/reasoningVerifier.ts';

function runChildTsx(
  code: string,
  env: Record<string, string>
): Promise<{ code: number | null; stdout: string; stderr: string }> {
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
    child.on('close', (exitCode) => resolve({ code: exitCode, stdout, stderr }));
  });
}

describe('BILIMORA Quality Gate 4 — Lock Ownership, Dead-Lock Races, Operator Precision & Selective Metrics', () => {
  let prevDataDir: string | undefined;
  let tempDir: string;

  before(() => {
    prevDataDir = process.env.BILIMORA_DATA_DIR;
    tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'bilimora-qg4-'));
    process.env.BILIMORA_DATA_DIR = tempDir;
  });

  after(() => {
    if (prevDataDir === undefined) delete process.env.BILIMORA_DATA_DIR;
    else process.env.BILIMORA_DATA_DIR = prevDataDir;
    fs.rmSync(tempDir, { recursive: true, force: true });
  });

  it('1. Lock Protocol: NEVER steals lock from live slow PID (>5s old), verifies token before unlink, and reclaims dead PID lock safely', async () => {
    const targetPath = getStoreFilePath('.test_qg4_lock.json');
    const lockPath = `${targetPath}.lock`;

    // Acquire lock owned by THIS live process and backdate its mtime by 15s (simulating slow live tx > 5s)
    const ownerHandle = acquireFileLock(targetPath, { waitTimeoutMs: 500, staleMs: 50 });
    assert.equal(ownerHandle.acquired, true);
    const oldTime = new Date(Date.now() - 15_000);
    fs.utimesSync(lockPath, oldTime, oldTime);

    // A second contender MUST NOT steal a lock held by a still-alive PID even though mtime > staleMs
    const contender = acquireFileLock(targetPath, { waitTimeoutMs: 120, staleMs: 50 });
    assert.equal(contender.acquired, false, 'Live slow process lock MUST NOT be stolen');

    // A forged/stale handle with a mismatched token MUST NOT unlink the live owner's lock
    const releasedWrongToken = releaseFileLock({
      lockPath,
      token: 'stale-wrong-token-123',
      acquired: true,
    });
    assert.equal(releasedWrongToken, false);
    assert.equal(fs.existsSync(lockPath), true, 'Mismatched token must not delete active lock');

    // Real owner releases cleanly
    assert.equal(releaseFileLock(ownerHandle), true);
    assert.equal(fs.existsSync(lockPath), false);

    // Simulate a child process that acquires a lock and exits abruptly without releasing (dead PID)
    const deadChild = await runChildTsx(
      `
        import { acquireFileLock } from './server/utils/atomicStore.ts';
        const h = acquireFileLock(${JSON.stringify(targetPath)}, { waitTimeoutMs: 500 });
        if (!h.acquired) process.exit(2);
        console.log('LOCKED_PID=' + process.pid);
        process.exit(0);
      `,
      { BILIMORA_DATA_DIR: tempDir }
    );
    assert.equal(deadChild.code, 0, deadChild.stderr);
    const pidMatch = /LOCKED_PID=(\d+)/.exec(deadChild.stdout);
    assert.ok(pidMatch);
    const deadPid = Number(pidMatch[1]);
    assert.equal(isProcessAlive(deadPid), false, 'Exited child PID must be reported dead');
    assert.equal(fs.existsSync(lockPath), true, 'Orphan lock from exited child should still be present');

    // Two concurrent OS processes race to reclaim the dead lock and commit increments
    const storeFile = '.test_qg4_reclaim_race.json';
    const raceTarget = getStoreFilePath(storeFile);
    writeJsonStore(storeFile, { count: 0 });
    // Leave a dead-PID lock on the store file
    fs.writeFileSync(
      `${raceTarget}.lock`,
      JSON.stringify({ pid: deadPid, token: 'dead-token', createdAt: Date.now() - 10_000 }),
      'utf-8'
    );

    const workerCode = `
      import { runStoreTransaction } from './server/utils/atomicStore.ts';
      for (let i = 0; i < 6; i++) {
        const res = runStoreTransaction(${JSON.stringify(storeFile)}, { count: 0 }, (c) => ({ count: c.count + 1 }), { throttleBackupMs: 5000 });
        if (!res.committed) throw new Error('race tx failed: ' + res.error);
      }
      console.log('OK');
    `;
    const racers = await Promise.all([
      runChildTsx(workerCode, { BILIMORA_DATA_DIR: tempDir }),
      runChildTsx(workerCode, { BILIMORA_DATA_DIR: tempDir }),
    ]);
    for (const r of racers) {
      assert.equal(r.code, 0, r.stderr);
      assert.ok(r.stdout.includes('OK'));
    }
    assert.equal(readJsonStore(storeFile, { count: 0 }).count, 12, 'Both racers must preserve all 12 increments after dead-lock reclaim');
  });

  it('2. Math Operator Filter Precision: abstains on genuine calculus operators while still verifying ordinary variables like limit, sum, prod', () => {
    // Ordinary algebraic variables whose names share prefixes with calculus operators MUST NOT be dropped
    const ordinaryValid = verifyStepByStepReasoning({
      solutionText: 'Дано: limit = 5, offset = 3\nlimit + offset = 8',
    });
    assert.equal(ordinaryValid.verdict, 'verified_chain', 'Variables named limit/offset must still be verified');

    const ordinaryInvalid = verifyStepByStepReasoning({
      solutionText: 'Дано: sum = 10, prod = 4\nsum + prod = 19',
    });
    assert.equal(ordinaryInvalid.verdict, 'contains_error', 'Errors using variables named sum/prod must still be caught');

    const ordinaryInterval = verifyStepByStepReasoning({
      solutionText: 'Дано: interval = 7\n2*interval = 14',
    });
    assert.equal(ordinaryInterval.verdict, 'verified_chain', 'Variable named interval must not trigger calculus abstention');

    // Genuine calculus operators MUST still honestly abstain (never emit false counterexamples)
    const calculusSamples = [
      'lim_{x -> 0} sin(x)/x = 1',
      '\\lim_{x \\to 0} sin(x)/x = 1',
      'int_0^1 x^2 dx = 1/3',
      '\\sum_{k=1}^n k = n*(n+1)/2',
      'd/dx (x^3) = 3*x^2',
      '\\prod_{k=1}^n k = n',
    ];
    for (const expr of calculusSamples) {
      const rep = verifyStepByStepReasoning({ solutionText: expr });
      assert.notEqual(rep.verdict, 'contains_error', `Calculus operator must abstain, not raise FP: ${expr}`);
      assert.notEqual(rep.verdict, 'verified_chain', `Calculus operator must abstain, not claim verified: ${expr}`);
    }
  });

  it('3. Selective Prediction Metrics: computes exact Coverage, SelectiveRisk, and AbstentionRate', () => {
    const oodMetrics = computeSelectivePredictionMetrics({
      tp: 15,
      tn: 12,
      fp: 0,
      fn: 0,
      abstainValid: 11,
      abstainInvalid: 2,
    });
    assert.equal(oodMetrics.total, 40);
    assert.equal(oodMetrics.decidedCount, 27);
    assert.equal(oodMetrics.abstainCount, 13);
    assert.ok(Math.abs(oodMetrics.coverage - 27 / 40) < 1e-12);
    assert.equal(oodMetrics.selectiveRisk, 0);
    assert.ok(Math.abs(oodMetrics.abstentionRate - 13 / 40) < 1e-12);

    // Check non-zero risk calculation & zero-verdict edge case
    const risky = computeSelectivePredictionMetrics({
      tp: 8,
      tn: 10,
      fp: 1,
      fn: 1,
      abstainValid: 5,
      abstainInvalid: 5,
    });
    assert.ok(Math.abs(risky.coverage - 20 / 30) < 1e-12);
    assert.ok(risky.selectiveRisk !== null && Math.abs(risky.selectiveRisk - 2 / 20) < 1e-12);

    const allAbstain = computeSelectivePredictionMetrics({
      tp: 0,
      tn: 0,
      fp: 0,
      fn: 0,
      abstainValid: 3,
      abstainInvalid: 2,
    });
    assert.equal(allAbstain.coverage, 0);
    assert.equal(allAbstain.selectiveRisk, null);
    assert.equal(allAbstain.abstentionRate, 1);
  });
});
