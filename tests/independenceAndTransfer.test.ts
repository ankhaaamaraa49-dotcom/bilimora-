import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import type { Server } from 'node:http';
import { createApiApp } from '../server/app.ts';
import {
  buildIndependenceSummary,
  checkHintPolicyForMode,
  getUserIndependenceMetrics,
  recordIndependenceSession,
  resolveTeacherModeForIndependence,
} from '../server/services/independenceEngine.ts';
import {
  buildTransferAnalytics,
  evaluateTransferChallengeAnswer,
  generateParametricTransferTask,
} from '../src/math/transferIntelligence.ts';

function extractCookieHeader(setCookies: string[]): string {
  return setCookies
    .map((c) => c.split(';')[0])
    .filter(Boolean)
    .join('; ');
}

describe('Priority Zero & One — Human Independence Engine & Transfer Intelligence', () => {
  let prevDataDir: string | undefined;
  let tempDir: string;
  let server: Server;
  let baseUrl: string;

  before(async () => {
    prevDataDir = process.env.BILIMORA_DATA_DIR;
    tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'bilimora-ind-tr-'));
    process.env.BILIMORA_DATA_DIR = tempDir;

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
  });

  after(async () => {
    server.closeAllConnections?.();
    await new Promise<void>((resolve) => server.close(() => resolve()));
    if (prevDataDir === undefined) delete process.env.BILIMORA_DATA_DIR;
    else process.env.BILIMORA_DATA_DIR = prevDataDir;
    fs.rmSync(tempDir, { recursive: true, force: true });
  });

  it('enforces MODE A-D hint & solution policies without fake baseline scores', () => {
    const emptyMetrics = getUserIndependenceMetrics('fresh_learner_zero');
    const emptySummary = buildIndependenceSummary(emptyMetrics);
    assert.equal(emptySummary.hasSufficientData, false);
    assert.equal(emptySummary.autonomySharePct, null);
    assert.match(emptySummary.autonomyReadinessLabel, /Недостаточно данных/);

    // MODE A strictly blocks hints & solutions, allows attempt verification
    assert.equal(checkHintPolicyForMode('independent', 'ask_hint').allowed, false);
    assert.equal(checkHintPolicyForMode('independent', 'show_solution').allowed, false);
    assert.equal(checkHintPolicyForMode('independent', 'verify_attempt').allowed, true);
    assert.equal(resolveTeacherModeForIndependence('independent', 'teacher'), 'checker');

    // MODE B/C allow hints, block auto full-solution dump
    assert.equal(checkHintPolicyForMode('socrates', 'ask_hint').allowed, true);
    assert.equal(checkHintPolicyForMode('socrates', 'show_solution').allowed, false);
    assert.equal(checkHintPolicyForMode('demonstration', 'show_solution').allowed, true);

    // Non-punitive session recording computes real autonomy & transfer signals
    recordIndependenceSession('gradual_learner', {
      topic: 'Импульс',
      mode: 'guided',
      startedIndependently: true,
      hintsCount: 1,
      hintTypesUsed: ['conceptual'],
      continuedWithoutFurtherHelp: true,
      selfDetectedErrors: 1,
      selfCorrected: true,
      explanationQualityScore: 82,
      solvedUnfamiliarTask: true,
      transferredAcrossDomain: true,
      solvedSuccessfully: true,
    });
    const afterOne = buildIndependenceSummary(getUserIndependenceMetrics('gradual_learner'));
    assert.equal(afterOne.sessionsTotal, 1);
    assert.equal(afterOne.hasSufficientData, false);

    recordIndependenceSession('gradual_learner', {
      topic: 'Закон сохранения импульса (перенос)',
      mode: 'socrates',
      startedIndependently: true,
      hintsCount: 0,
      hintTypesUsed: [],
      continuedWithoutFurtherHelp: true,
      selfDetectedErrors: 0,
      selfCorrected: false,
      explanationQualityScore: 88,
      solvedUnfamiliarTask: true,
      transferredAcrossDomain: true,
      solvedSuccessfully: true,
    });
    const nextSummary = buildIndependenceSummary(getUserIndependenceMetrics('gradual_learner'));
    assert.equal(nextSummary.hasSufficientData, true);
    assert.equal(nextSummary.selfStartRatePct, 100);
    assert.equal(nextSummary.selfCorrectionRatePct, 50);
    assert.equal(nextSummary.transferSuccessRatePct, 100);
  });

  it('generates parametric non-static transfer tasks, catches incomplete data, and flags memorization gaps', () => {
    const taskA = generateParametricTransferTask({
      principleId: 'exponential_half_life',
      variantKind: 'cross_domain',
      difficulty: 2,
      seed: 101,
    });
    const taskB = generateParametricTransferTask({
      principleId: 'exponential_half_life',
      variantKind: 'cross_domain',
      difficulty: 2,
      seed: 102,
    });
    assert.notEqual(taskA.taskId, taskB.taskId);
    assert.equal(taskA.isTrueTransfer, true);

    const incompleteTask = generateParametricTransferTask({
      principleId: 'invariant_momentum',
      variantKind: 'incomplete_data',
      seed: 7,
    });
    assert.equal(incompleteTask.expectedKind, 'unidentifiable');
    assert.equal(evaluateTransferChallengeAnswer(incompleteTask, '12').correct, false);
    assert.equal(evaluateTransferChallengeAnswer(incompleteTask, 'недостаточно данных').correct, true);

    // Memorization gap >= 30% between familiar drills and true transfer must trigger warning
    const report = buildTransferAnalytics([
      {
        id: '1',
        timestamp: '2026-01-01T00:00:00Z',
        taskId: 'f1',
        principleId: 'exponential_half_life',
        domain: 'Ядерная физика',
        variantKind: 'familiar_practice',
        isTrueTransfer: false,
        difficulty: 1,
        correct: true,
        usedHint: false,
      },
      {
        id: '2',
        timestamp: '2026-01-01T00:01:00Z',
        taskId: 'f2',
        principleId: 'exponential_half_life',
        domain: 'Ядерная физика',
        variantKind: 'familiar_practice',
        isTrueTransfer: false,
        difficulty: 1,
        correct: true,
        usedHint: false,
      },
      {
        id: '3',
        timestamp: '2026-01-01T00:02:00Z',
        taskId: 't1',
        principleId: 'exponential_half_life',
        domain: 'Фармакокинетика',
        variantKind: 'cross_domain',
        isTrueTransfer: true,
        difficulty: 2,
        correct: false,
        usedHint: false,
      },
      {
        id: '4',
        timestamp: '2026-01-01T00:03:00Z',
        taskId: 't2',
        principleId: 'exponential_half_life',
        domain: 'Фармакокинетика',
        variantKind: 'incomplete_data',
        isTrueTransfer: true,
        difficulty: 2,
        correct: false,
        usedHint: false,
      },
    ]);

    assert.equal(report.familiarAccuracyPct, 100);
    assert.equal(report.trueTransferAccuracyPct, 0);
    assert.equal(report.memorizationGapPct, 100);
    assert.ok(report.memorizationWarning && report.memorizationWarning.includes('100%'));
  });

  it('integrates /api/cognitive/verify-reasoning, independence check-action, and transfer-lab endpoints end-to-end', async () => {
    const regRes = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: 'transfer.tester@example.com',
        password: 'TransferPassword123!',
        mode: 'register',
      }),
    });
    assert.equal(regRes.status, 200);
    const cookieHeader = extractCookieHeader(regRes.headers.getSetCookie?.() || []);
    const regJson = (await regRes.json()) as any;
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      ...(cookieHeader ? { Cookie: cookieHeader } : {}),
      ...(regJson.token ? { Authorization: `Bearer ${regJson.token}` } : {}),
    };

    // 1. Verify reasoning endpoint
    const verifyRes = await fetch(`${baseUrl}/api/cognitive/verify-reasoning`, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        problemStatement: '2*x + 4 = 10',
        solutionText: '2*x + 4 = 10\n2*x = 6\nОтвет: x = 3',
        statedConfidencePct: 85,
        recordCalibration: true,
      }),
    });
    assert.equal(verifyRes.status, 200);
    const verifyJson = (await verifyRes.json()) as any;
    assert.equal(verifyJson.report.verdict, 'verified_chain');
    assert.ok(verifyJson.profile);

    // 2. Independence action check endpoint
    const policyRes = await fetch(`${baseUrl}/api/cognitive/independence/check-action`, {
      method: 'POST',
      headers,
      body: JSON.stringify({ mode: 'independent', requestedAction: 'ask_hint' }),
    });
    assert.equal(policyRes.status, 200);
    const policyJson = (await policyRes.json()) as any;
    assert.equal(policyJson.allowed, false);
    assert.equal(policyJson.code, 'MODE A');

    // 3. Transfer Lab generate & submit (graph_degree_parity impossibility trap)
    const genRes = await fetch(`${baseUrl}/api/cognitive/transfer-lab/generate`, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        principleId: 'graph_degree_parity',
        variantKind: 'incomplete_data',
        seed: 42,
      }),
    });
    assert.equal(genRes.status, 200);
    const genJson = (await genRes.json()) as any;
    assert.ok(genJson.task?.taskId);
    assert.equal(genJson.task.expectedKind, 'unidentifiable');

    const subRes = await fetch(`${baseUrl}/api/cognitive/transfer-lab/submit`, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        taskId: genJson.task.taskId,
        answerText: 'невозможно',
        explanationText: 'Сумма степеней нечётного числа вершин с нечётной степенью нечётна и не может равняться 2E.',
        independenceMode: 'independent',
      }),
    });
    assert.equal(subRes.status, 200);
    const subJson = (await subRes.json()) as any;
    assert.equal(subJson.evaluation.correct, true);
    assert.equal(subJson.analytics.trueTransferAccuracyPct, 100);
    assert.equal(subJson.independenceSummary.sessionsTotal, 1);
    assert.equal(subJson.independenceSummary.hasSufficientData, false);
  });
});
