import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import type { Server } from 'node:http';
import { createApiApp } from '../server/app.ts';
import {
  INDEPENDENCE_EPSILON,
  computeIndependenceRatio,
  computeLearningDynamicsStep,
  fitAndEvaluateLearningDynamics,
  recordLearningMeasurement,
} from '../server/services/learningDynamicsService.ts';
import { buildStealthAcademicHabitCue } from '../server/services/agentOrchestrator.ts';

function extractCookieHeader(setCookies: string[]): string {
  return setCookies
    .map((c) => c.split(';')[0])
    .filter(Boolean)
    .join('; ');
}

describe('BILIMORA Learning Equation v0.1 & Stealth Conversational Reasoning', () => {
  let prevDataDir: string | undefined;
  let tempDir: string;
  let server: Server;
  let baseUrl: string;
  let userACookie: string;
  let userBCookie: string;

  before(async () => {
    prevDataDir = process.env.BILIMORA_DATA_DIR;
    tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'bilimora-ld-'));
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

    const regA = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: 'ld.user.a@example.com',
        password: 'LearningDynamicsPassword123!',
        mode: 'register',
      }),
    });
    assert.equal(regA.status, 200);
    userACookie = extractCookieHeader(regA.headers.getSetCookie?.() || []);

    const regB = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: 'ld.user.b@example.com',
        password: 'LearningDynamicsPassword456!',
        mode: 'register',
      }),
    });
    assert.equal(regB.status, 200);
    userBCookie = extractCookieHeader(regB.headers.getSetCookie?.() || []);
  });

  after(async () => {
    server.closeAllConnections?.();
    await new Promise<void>((resolve) => server.close(() => resolve()));
    if (prevDataDir === undefined) delete process.env.BILIMORA_DATA_DIR;
    else process.env.BILIMORA_DATA_DIR = prevDataDir;
    fs.rmSync(tempDir, { recursive: true, force: true });
  });

  it('1. Differential step respects [0,1] bounds, diminishing returns (1-K), and decay when A=0', () => {
    const lowStart = computeLearningDynamicsStep({
      kCurrent: 0.2,
      eta: 0.5,
      lambda: 0.05,
      factors: { A: 0.9, F: 0.9, R: 0.8, C: 0.8 },
      dtDays: 1,
    });
    const highStart = computeLearningDynamicsStep({
      kCurrent: 0.85,
      eta: 0.5,
      lambda: 0.05,
      factors: { A: 0.9, F: 0.9, R: 0.8, C: 0.8 },
      dtDays: 1,
    });
    assert.ok(lowStart.dKdt > highStart.dKdt, 'Diminishing returns (1-K) must yield faster growth at lower K');
    assert.ok(lowStart.kNext > 0.2 && lowStart.kNext <= 1);

    const decayOnly = computeLearningDynamicsStep({
      kCurrent: 0.7,
      eta: 0.5,
      lambda: 0.1,
      factors: { A: 0, F: 1, R: 1, C: 1 },
      dtDays: 2,
    });
    assert.ok(decayOnly.dKdt < 0);
    assert.ok(Math.abs(decayOnly.kNext - 0.56) < 1e-9);

    // Epsilon protection against division by zero
    const ratioZero = computeIndependenceRatio(0.5, 0, INDEPENDENCE_EPSILON);
    assert.ok(Number.isFinite(ratioZero) && ratioZero > 0);
    const ratioEqual = computeIndependenceRatio(0.8, 0.8, INDEPENDENCE_EPSILON);
    assert.ok(Math.abs(ratioEqual - 0.8 / (0.8 + INDEPENDENCE_EPSILON)) < 1e-3);
  });

  it('2. HTTP API enforces zero fake priors, longitudinal gains, separate K_k..K_m, and session isolation', async () => {
    // Fresh user MUST have insufficient_data and null means (no fabricated baseline scores)
    const emptyRes = await fetch(`${baseUrl}/api/learning-dynamics/state`, {
      headers: { Cookie: userACookie },
    });
    assert.equal(emptyRes.status, 200);
    const emptyBody = (await emptyRes.json()) as {
      state: {
        scientificStatus: string;
        dimensions: Record<string, { status: string; mean: number | null; sampleCount: number }>;
        independence: { status: string; ratioI: number | null };
        gains: { status: string; gImmediate: number | null; gRetention: number | null; gTransfer: number | null };
      };
    };
    assert.equal(emptyBody.state.scientificStatus, 'hypothesis_research_prototype');
    for (const dim of ['knowledge', 'reasoning', 'transfer', 'independence', 'memory']) {
      assert.equal(emptyBody.state.dimensions[dim].status, 'insufficient_data');
      assert.equal(emptyBody.state.dimensions[dim].mean, null);
    }
    assert.equal(emptyBody.state.independence.status, 'insufficient_data');
    assert.equal(emptyBody.state.independence.ratioI, null);
    assert.equal(emptyBody.state.gains.status, 'insufficient_data');

    // Cross-user read MUST be rejected with 403
    const idorRes = await fetch(
      `${baseUrl}/api/learning-dynamics/state?userId=ld.user.a@example.com`,
      { headers: { Cookie: userBCookie } }
    );
    assert.equal(idorRes.status, 403);

    // Record Pre-test, Post-test, Transfer, and Delayed measurements + comparable independence pairs
    const records = [
      { timestampDays: 0, phase: 'pre_test', dimension: 'knowledge', score: 0.4, pIndependent: 0.4, pAssisted: 0.7 },
      { timestampDays: 0, phase: 'pre_test', dimension: 'transfer', score: 0.25 },
      { timestampDays: 0, phase: 'pre_test', dimension: 'independence', score: 0.4 },
      { timestampDays: 2, phase: 'post_test', dimension: 'knowledge', score: 0.75, pIndependent: 0.72, pAssisted: 0.8 },
      { timestampDays: 2, phase: 'transfer_test', dimension: 'transfer', score: 0.6 },
      { timestampDays: 16, phase: 'delayed_test', dimension: 'memory', score: 0.65 },
      { timestampDays: 16, phase: 'delayed_test', dimension: 'independence', score: 0.7 },
    ];

    let latestState: any = null;
    for (const r of records) {
      const mRes = await fetch(`${baseUrl}/api/learning-dynamics/measure`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Cookie: userACookie },
        body: JSON.stringify(r),
      });
      assert.equal(mRes.status, 200);
      latestState = (await mRes.json()).state;
    }

    assert.equal(latestState.dimensions.knowledge.status, 'exploratory_estimate');
    assert.ok(Math.abs(latestState.gains.gImmediate - 0.35) < 1e-4);
    assert.ok(Math.abs(latestState.gains.gRetention - 0.25) < 1e-4);
    assert.ok(Math.abs(latestState.gains.gTransfer - 0.35) < 1e-4);
    assert.ok(Math.abs(latestState.gains.independenceDelta - 0.3) < 1e-4);
    assert.equal(latestState.independence.status, 'exploratory_estimate');
    assert.ok(latestState.independence.pIndependentMean !== null);
    assert.ok(latestState.independence.pAssistedMean !== null);
    assert.ok(latestState.independence.ratioI !== null);
    assert.ok(latestState.independence.comparabilityWarning.includes('P_independent'));
  });

  it('3. Fit evaluation refuses insufficient transitions (<6) and compares holdout RMSE vs persistence & mean baselines', () => {
    const emptyFit = fitAndEvaluateLearningDynamics('ld-empty-user', 'reasoning');
    assert.equal(emptyFit.status, 'insufficient_data');
    assert.equal(emptyFit.fittedEta, null);
    assert.equal(emptyFit.fittedLambda, null);

    // Generate synthetic trajectory with known eta=0.6, lambda=0.04 and varying factors
    const synthUser = 'ld-synth-fit-user';
    const trueEta = 0.6;
    const trueLambda = 0.04;
    let k = 0.15;
    recordLearningMeasurement(synthUser, {
      timestampDays: 0,
      phase: 'pre_test',
      dimension: 'reasoning',
      score: k,
    });

    const factorSeq = [
      { A: 0.9, F: 0.85, R: 0.8, C: 0.8 },
      { A: 0.2, F: 0.5, R: 0.4, C: 0.5 },
      { A: 0.95, F: 0.9, R: 0.85, C: 0.85 },
      { A: 0.1, F: 0.3, R: 0.2, C: 0.4 },
      { A: 0.85, F: 0.9, R: 0.8, C: 0.8 },
      { A: 0.0, F: 0.5, R: 0.5, C: 0.5 },
      { A: 0.9, F: 0.85, R: 0.9, C: 0.85 },
      { A: 0.8, F: 0.8, R: 0.75, C: 0.75 },
      { A: 0.0, F: 0.4, R: 0.4, C: 0.4 },
      { A: 0.9, F: 0.9, R: 0.9, C: 0.9 },
    ];

    for (let i = 0; i < factorSeq.length; i++) {
      const next = computeLearningDynamicsStep({
        kCurrent: k,
        eta: trueEta,
        lambda: trueLambda,
        factors: factorSeq[i],
        dtDays: 1,
      });
      k = next.kNext;
      recordLearningMeasurement(synthUser, {
        timestampDays: i + 1,
        phase: 'learning_step',
        dimension: 'reasoning',
        score: k,
        factors: factorSeq[i],
      });
    }

    const fit = fitAndEvaluateLearningDynamics(synthUser, 'reasoning');
    assert.equal(fit.status, 'exploratory_fit');
    assert.equal(fit.transitionsCount, 10);
    assert.ok(fit.modelHoldoutRmse !== null && fit.persistenceBaselineRmse !== null && fit.meanBaselineRmse !== null);
    assert.equal(fit.beatsPersistenceBaseline, true);
    assert.equal(fit.beatsMeanBaseline, true);
    assert.ok(fit.modelHoldoutRmse < 0.02, `Expected tight synthetic holdout fit, got RMSE=${fit.modelHoldoutRmse}`);
  });

  it('4. Stealth conversational habit cue weaves university-level reasoning WITHOUT announcing Harvard or SAT exams', () => {
    const bayes = buildStealthAcademicHabitCue('Какова вероятность ложноположительного теста при редкой болезни?');
    assert.ok(bayes.includes('базовой доли'));
    assert.equal(/гарвард|harvard|sat|act\b|ap\b/i.test(bayes), false);

    const proof = buildStealthAcademicHabitCue('Докажи, что остаток всегда повторяется');
    assert.ok(proof.includes('инвариант') || proof.includes('Дирихле'));
    assert.equal(/гарвард|harvard|sat/i.test(proof), false);

    const causal = buildStealthAcademicHabitCue('Почему данные графика показывают корреляцию?');
    assert.ok(causal.includes('контрольной группе'));
    assert.equal(/гарвард|harvard|sat/i.test(causal), false);
  });

  it('5. Research Gate: zero-leakage by-learner holdout, 5-competency correlation matrix, coupled v0.2 equivalence & RBAC guard', async () => {
    const {
      computeCompetencyCorrelationMatrix,
      computeCoupledLearningStep,
      evaluateCohortByLearnerHoldout,
    } = await import('../server/services/learningDynamicsService.ts');

    // Non-admin learner MUST NOT access cross-learner cohort validation
    const forbidden = await fetch(`${baseUrl}/api/learning-dynamics/cohort-validation`, {
      headers: { Cookie: userACookie },
    });
    assert.ok(forbidden.status === 401 || forbidden.status === 403);

    // 1. Refuses group holdout when fewer than 4 distinct learners exist
    const tooFew = evaluateCohortByLearnerHoldout('reasoning', {
      u1: [],
      u2: [],
    });
    assert.equal(tooFew.status, 'insufficient_data');
    assert.equal(tooFew.zeroLearnerLeakageVerified, true);

    // 2. Build 6 synthetic learners (zero leakage split: 4 train, 2 holdout) with true eta=0.5, lambda=0.04
    const synthStore: Record<string, any[]> = {};
    const factorsCycle = [
      { A: 0.9, F: 0.85, R: 0.8, C: 0.8 },
      { A: 0.0, F: 0.5, R: 0.5, C: 0.5 },
      { A: 0.95, F: 0.9, R: 0.9, C: 0.85 },
      { A: 0.1, F: 0.4, R: 0.4, C: 0.4 },
    ];
    for (let li = 0; li < 6; li++) {
      const uid = `cohort_learner_${li}`;
      let k = 0.12 + li * 0.05;
      const items: any[] = [
        { id: `m_${li}_0`, recordedAt: new Date().toISOString(), timestampDays: 0, phase: 'pre_test', dimension: 'reasoning', score: k },
        // Populate coupled scores to test correlation matrix: knowledge ~ reasoning (high r), memory independent
        { id: `mk_${li}`, recordedAt: new Date().toISOString(), timestampDays: 0, phase: 'pre_test', dimension: 'knowledge', score: Math.min(1, 0.08 + li * 0.14) },
        { id: `mr_${li}`, recordedAt: new Date().toISOString(), timestampDays: 0, phase: 'pre_test', dimension: 'transfer', score: Math.min(1, 0.1 + li * 0.13) },
        { id: `mm_${li}`, recordedAt: new Date().toISOString(), timestampDays: 0, phase: 'pre_test', dimension: 'memory', score: li % 2 === 0 ? 0.85 : 0.2 },
      ];
      for (let t = 0; t < factorsCycle.length; t++) {
        const next = computeLearningDynamicsStep({
          kCurrent: k,
          eta: 0.5,
          lambda: 0.04,
          factors: factorsCycle[t],
          dtDays: 1,
        });
        k = next.kNext;
        items.push({
          id: `m_${li}_${t + 1}`,
          recordedAt: new Date().toISOString(),
          timestampDays: t + 1,
          phase: 'learning_step',
          dimension: 'reasoning',
          score: k,
          factors: factorsCycle[t],
        });
      }
      synthStore[uid] = items;
    }

    const groupFit = evaluateCohortByLearnerHoldout('reasoning', synthStore);
    assert.equal(groupFit.status, 'exploratory_group_holdout');
    assert.equal(groupFit.zeroLearnerLeakageVerified, true);
    assert.equal(groupFit.trainLearnerIds.length, 4);
    assert.equal(groupFit.holdoutLearnerIds.length, 2);
    assert.equal(
      groupFit.holdoutLearnerIds.some((id) => groupFit.trainLearnerIds.includes(id)),
      false
    );
    assert.equal(groupFit.beatsPersistenceBaseline, true);
    assert.equal(groupFit.beatsMeanBaseline, true);

    // 3. Discriminant correlation matrix must flag high knowledge-transfer correlation (|r| >= 0.85)
    const corr = computeCompetencyCorrelationMatrix(synthStore);
    assert.equal(corr.status, 'exploratory_matrix');
    assert.ok(corr.matrix.knowledge.transfer !== null && corr.matrix.knowledge.transfer >= 0.85);
    assert.ok(
      corr.potentialRedundancyWarnings.some(
        (w) => (w.dimA === 'knowledge' && w.dimB === 'transfer') || (w.dimA === 'transfer' && w.dimB === 'knowledge')
      )
    );

    // 4. Coupled v0.2 reduces identically to decoupled v0.1 when W = 0 and propagates coupling when W_{t,r} > 0
    const kVec = { knowledge: 0.4, reasoning: 0.8, transfer: 0.3, independence: 0.5, memory: 0.6 };
    const eta = { knowledge: 0.3, reasoning: 0.3, transfer: 0.3, independence: 0.3, memory: 0.3 };
    const lambda = { knowledge: 0.05, reasoning: 0.05, transfer: 0.05, independence: 0.05, memory: 0.05 };
    const f = { A: 0.7, F: 0.7, R: 0.7, C: 0.7 };
    const factorsByDim = { knowledge: f, reasoning: f, transfer: f, independence: f, memory: f };

    const zeroCoupled = computeCoupledLearningStep({
      kVector: kVec,
      eta,
      lambda,
      factorsByDim,
      dtDays: 1,
      couplingMatrixW: { transfer: { transfer: 99 } }, // diagonal MUST be ignored!
    });
    const decoupledTransfer = computeLearningDynamicsStep({
      kCurrent: kVec.transfer,
      eta: eta.transfer,
      lambda: lambda.transfer,
      factors: f,
      dtDays: 1,
    });
    assert.ok(Math.abs(zeroCoupled.kNext.transfer - decoupledTransfer.kNext) < 1e-12);

    const positiveCoupled = computeCoupledLearningStep({
      kVector: kVec,
      eta,
      lambda,
      factorsByDim,
      dtDays: 1,
      couplingMatrixW: { transfer: { reasoning: 0.25 } },
    });
    assert.ok(positiveCoupled.kNext.transfer > decoupledTransfer.kNext);
  });
});
