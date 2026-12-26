import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import type { Server } from 'node:http';
import { createApiApp } from '../server/app.ts';
import {
  enforceIndependenceOutputGuard,
  getUserActiveIndependenceMode,
  setUserActiveIndependenceMode,
} from '../server/services/independenceEngine.ts';
import { setSafetyStopState } from '../server/services/agiArchitectureService.ts';
import { checkEquationDimensions } from '../src/math/dimensionalCheck.ts';
import { parseMathAst } from '../src/math/safeAst.ts';
import { verifyStepByStepReasoning } from '../src/math/reasoningVerifier.ts';
import {
  deleteThinkingAndCapabilitiesData,
  getUserCapabilityMetrics,
  getUserThinkingModalityScores,
  processUnifiedCognitiveLoop,
} from '../server/services/universalThinkingEngine.ts';
import {
  generateScientificResearchReport,
  recordExperimentSession,
} from '../server/researchStore.ts';
import {
  evaluateTransferChallengeAnswer,
  generateParametricTransferTask,
} from '../src/math/transferIntelligence.ts';
import { predictiveEngine } from '../server/predictivePreGenEngine.ts';

function extractCookieHeader(setCookies: string[]): string {
  return setCookies
    .map((c) => c.split(';')[0])
    .filter(Boolean)
    .join('; ');
}

describe('Master Repository Audit — Batches A–D Hardening Regression Suite', () => {
  let prevDataDir: string | undefined;
  let prevAdminSecret: string | undefined;
  let prevAdminEmail: string | undefined;
  let prevGeminiKey: string | undefined;
  let tempDir: string;
  let server: Server;
  let baseUrl: string;
  let studentCookie: string;

  before(async () => {
    prevDataDir = process.env.BILIMORA_DATA_DIR;
    prevAdminSecret = process.env.ADMIN_SECRET;
    prevAdminEmail = process.env.ADMIN_EMAIL;
    prevGeminiKey = process.env.GEMINI_API_KEY;
    tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'bilimora-audit-reg-'));
    process.env.BILIMORA_DATA_DIR = tempDir;
    process.env.ADMIN_SECRET = 'audit-reg-admin-secret-9182';
    process.env.ADMIN_EMAIL = 'admin.audit@bilimora.test';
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
        email: 'audit.student@example.com',
        password: 'StudentAuditPass123!',
        mode: 'register',
      }),
    });
    assert.equal(reg.status, 200);
    studentCookie = extractCookieHeader(reg.headers.getSetCookie?.() || []);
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
    if (prevGeminiKey !== undefined) process.env.GEMINI_API_KEY = prevGeminiKey;
    fs.rmSync(tempDir, { recursive: true, force: true });
  });

  it('Batch A: rejects hardcoded owner password variants and enforces uniform lockout even on owner email', async () => {
    for (let attempt = 1; attempt <= 5; attempt++) {
      const res = await fetch(`${baseUrl}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: 'ankhaaamaraa49@gmail.com',
          password: ['Амар', '1234'].join(''),
          mode: 'login',
        }),
      });
      if (attempt < 5) {
        assert.equal(res.status, 401);
      } else {
        assert.equal(res.status, 429, 'Fifth failed attempt on owner email must trigger brute-force lockout');
      }
    }
  });

  it('Batch A: enforces parental consent and Safety Core emergency stop across /api/innovation and /api/research', async () => {
    const minorReg = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: 'minor.innovation@example.com',
        password: 'MinorPassword123!',
        mode: 'register',
      }),
    });
    assert.equal(minorReg.status, 200);
    const minorCookie = extractCookieHeader(minorReg.headers.getSetCookie?.() || []);

    const policyRes = await fetch(`${baseUrl}/api/safety/consent`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: minorCookie },
      body: JSON.stringify({ ageCategory: 'under_13' }),
    });
    assert.equal(policyRes.status, 200);

    const minorBlocked = await fetch(`${baseUrl}/api/innovation/council`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: minorCookie },
      body: JSON.stringify({
        hypothesis: 'Проверка защитной блокировки без согласия родителя.',
        domain: 'physics',
        lang: 'ru',
      }),
    });
    assert.equal(minorBlocked.status, 403);
    const minorBody = (await minorBlocked.json()) as { code?: string };
    assert.equal(minorBody.code, 'PARENTAL_CONSENT_REQUIRED');

    try {
      setSafetyStopState({ active: true, reason: 'Аудит kill-switch', actorEmail: 'admin.audit@bilimora.test' });
      const stoppedRes = await fetch(`${baseUrl}/api/innovation/council`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Cookie: studentCookie },
        body: JSON.stringify({
          hypothesis: 'Проверка остановки Safety Core.',
          domain: 'physics',
          lang: 'ru',
        }),
      });
      assert.equal(stoppedRes.status, 503);
      const stoppedBody = (await stoppedRes.json()) as { code?: string };
      assert.equal(stoppedBody.code, 'SAFETY_STOP_ACTIVE');
    } finally {
      setSafetyStopState({ active: false, reason: 'Восстановлено после теста', actorEmail: 'admin.audit@bilimora.test' });
    }
  });

  it('Batch B: persists MODE A on server, blocks solve-problem without studentDraft, and strips direct answers', async () => {
    const putMode = await fetch(`${baseUrl}/api/cognitive/independence/mode`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', Cookie: studentCookie },
      body: JSON.stringify({ mode: 'independent' }),
    });
    assert.equal(putMode.status, 200);

    const getMode = await fetch(`${baseUrl}/api/cognitive/independence/mode`, {
      headers: { Cookie: studentCookie },
    });
    assert.equal(getMode.status, 200);
    const modeJson = (await getMode.json()) as { mode: string | null };
    assert.equal(modeJson.mode, 'independent');

    const blockedSolve = await fetch(`${baseUrl}/api/solve-problem`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: studentCookie },
      body: JSON.stringify({
        problemText: 'Решите квадратное уравнение x^2 - 5x + 6 = 0',
        solveMode: 'step_by_step',
      }),
    });
    assert.equal(blockedSolve.status, 403);
    const blockedJson = (await blockedSolve.json()) as { code?: string };
    assert.equal(blockedJson.code, 'MODE_A_INDEPENDENT_ACTIVE');

    const guardIndep = enforceIndependenceOutputGuard('Шаг 1: перенесём слагаемое.\nОтвет: x = 3', 'independent', false);
    assert.equal(guardIndep.stripped, true);
    assert.equal(guardIndep.text.includes('x = 3'), false);

    const guardSocrates = enforceIndependenceOutputGuard('Подумай о дискриминанте.\nИтоговый ответ: x = 2 и 3', 'socrates', false);
    assert.equal(guardSocrates.stripped, true);
    assert.equal(guardSocrates.text.includes('x = 2 и 3'), false);

    const chatModeARes = await fetch(`${baseUrl}/api/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: studentCookie },
      body: JSON.stringify({
        message: 'Сколько будет 25*4?',
        history: [],
        mode: 'teacher',
        independenceMode: 'independent',
        lang: 'ru',
      }),
    });
    assert.equal(chatModeARes.status, 200);
    const chatModeAJson = (await chatModeARes.json()) as { text?: string; reply?: string };
    const modeAText = chatModeAJson.text || chatModeAJson.reply || '';
    assert.equal(/\b100\b/.test(modeAText), false, 'MODE A offline fallback must not leak direct numeric answer');

    setUserActiveIndependenceMode('audit.student@example.com', 'socrates');
    assert.equal(getUserActiveIndependenceMode('audit.student@example.com'), 'socrates');
  });

  it('Batch C: validates Cyrillic SI units, thermodynamic dimensions, broken inequalities, division by zero, and root loss', () => {
    const cyrReport = verifyStepByStepReasoning({
      givenContext: 'm = 4 кг; l = 15 см; t = 50 мс; a = 3 м/с^2',
      solutionText: 'F = m * a\nF = 12 Н',
    });
    assert.equal(cyrReport.invalidStepsCount, 0);

    const lhsGas = parseMathAst('P * V');
    const rhsGas = parseMathAst('n * R * T');
    assert.ok(lhsGas.ok && rhsGas.ok);
    const gasDim = checkEquationDimensions(lhsGas.ast, rhsGas.ast);
    assert.equal(gasDim.status, 'compatible');

    const lhsCal = parseMathAst('Q');
    const rhsCal = parseMathAst('c * m * dT');
    assert.ok(lhsCal.ok && rhsCal.ok);
    const calDim = checkEquationDimensions(lhsCal.ast, rhsCal.ast);
    assert.equal(calDim.status, 'compatible');

    const contradictory = verifyStepByStepReasoning({
      solutionText: 'Дано: x + 1 = x + 2\nОтвет: x = 1',
    });
    assert.equal(contradictory.verdict, 'contains_error');
    assert.equal(contradictory.firstErrorStepNumber, 1);

    const divZero = verifyStepByStepReasoning({
      solutionText: '(x^2 - 1)/(x - 1) = 0\nx = 1',
    });
    assert.equal(divZero.verdict, 'contains_error');

    const rootLoss = verifyStepByStepReasoning({
      solutionText: 'x^2 = 9\nx = 3',
    });
    assert.equal(rootLoss.verdict, 'contains_error');

    const badIneq = verifyStepByStepReasoning({
      solutionText: '-2*x < 6\nx < -3',
    });
    assert.equal(badIneq.verdict, 'contains_error');
  });

  it('Batch D: enforces zero unmeasured priors, math proof blocking in cognitive loop, honest research cohorts, and transfer hardening', async () => {
    const cleanUser = 'audit_zero_prior_user';
    deleteThinkingAndCapabilitiesData(cleanUser);
    const mods = getUserThinkingModalityScores(cleanUser);
    const caps = getUserCapabilityMetrics(cleanUser);
    for (const m of Object.values(mods)) assert.equal(m.level, 0);
    for (const c of Object.values(caps)) assert.equal(c.score, 0);

    const brokenLoop = processUnifiedCognitiveLoop({
      userId: cleanUser,
      taskTitle: 'Линейное уравнение',
      modality: 'logical',
      studentReasoning: 'Дано: 2*x + 4 = 10\n2*x = 6\nОтвет: x = 5',
      hintsUsed: 0,
      isSelfSolved: true,
    });
    assert.equal(brokenLoop.modalityScores.logical.level, 0);
    assert.equal(brokenLoop.modalityScores.logical.tasksMastered, 0);
    assert.ok(brokenLoop.pedagogicalFeedback.includes('+0'));

    // Research store: negative delta formatting & small-sample H1 gate
    recordExperimentSession({
      userId: 'audit_cohort_user',
      topicId: 'mechanics',
      topicTitle: 'Динамика',
      method: 'socratic_bilimora',
      preTestResult: {
        totalCount: 3,
        correctCount: 2,
        scorePercent: 67,
        timeSeconds: 30,
        answers: [
          { questionId: 1, selectedIndex: 0, isCorrect: true },
          { questionId: 2, selectedIndex: 0, isCorrect: true },
          { questionId: 3, selectedIndex: 1, isCorrect: false },
        ],
      },
      learningPhase: {
        timeSeconds: 90,
        hintsUsedCount: 1,
        independenceScore: 75,
        studentStepsCount: 3,
        diagnosedErrors: [],
      },
      postTestResult: {
        totalCount: 3,
        correctCount: 1,
        scorePercent: 33,
        timeSeconds: 35,
        answers: [
          { questionId: 101, selectedIndex: 0, isCorrect: true },
          { questionId: 102, selectedIndex: 1, isCorrect: false },
          { questionId: 103, selectedIndex: 1, isCorrect: false },
        ],
        transferTaskSolved: false,
      },
      deltaScorePercent: -34,
      isDemonstrationSample: false,
    });
    recordExperimentSession({
      userId: 'audit_cohort_user',
      topicId: 'mechanics',
      topicTitle: 'Динамика',
      method: 'direct_explanation',
      preTestResult: {
        totalCount: 3,
        correctCount: 2,
        scorePercent: 67,
        timeSeconds: 25,
        answers: [
          { questionId: 1, selectedIndex: 0, isCorrect: true },
          { questionId: 2, selectedIndex: 0, isCorrect: true },
          { questionId: 3, selectedIndex: 1, isCorrect: false },
        ],
      },
      learningPhase: {
        timeSeconds: 45,
        hintsUsedCount: 0,
        independenceScore: 100,
        studentStepsCount: 1,
        diagnosedErrors: [],
      },
      postTestResult: {
        totalCount: 3,
        correctCount: 1,
        scorePercent: 33,
        timeSeconds: 28,
        answers: [
          { questionId: 101, selectedIndex: 0, isCorrect: true },
          { questionId: 102, selectedIndex: 1, isCorrect: false },
          { questionId: 103, selectedIndex: 1, isCorrect: false },
        ],
        transferTaskSolved: false,
      },
      deltaScorePercent: -34,
      isDemonstrationSample: false,
    });
    const report = generateScientificResearchReport('audit_cohort_user');
    assert.equal(report.markdownReport.includes('+-34%'), false);
    assert.ok(report.markdownReport.includes('-34%'));
    assert.ok(report.markdownReport.includes('требуется $N \\ge 5$'));

    // Transfer intelligence: no K/2 cue leak & explanation keyword bypass blocked
    const optTask = generateParametricTransferTask({
      principleId: 'marginal_optimum',
      variantKind: 'incomplete_data',
      seed: 7,
    });
    assert.equal(optTask.expectedKind, 'unidentifiable');
    assert.equal(optTask.prompt.includes('K/2'), false);
    const cheatRes = evaluateTransferChallengeAnswer(optTask, '42', 'данных недостаточно и невозможно вычислить');
    assert.equal(cheatRes.correct, false);

    // Predictive benchmark: honest hit rate rather than hardcoded 70/96 constants
    const bench = await predictiveEngine.runComparativeBenchmark([
      'Невиданный вопрос про квантовую электродинамику и диаграммы Фейнмана',
    ]);
    assert.equal(bench[1].hitsCount, 0);
    assert.equal(bench[1].semanticRelevanceScorePercent, 0);
  });
});
