import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import type { Server } from 'node:http';
import { createApiApp } from '../server/app.ts';
import { enforceIndependenceOutputGuard } from '../server/services/independenceEngine.ts';
import { orchestrateArchiChatStream } from '../server/services/agentOrchestrator.ts';
import { verifyStepByStepReasoning } from '../src/math/reasoningVerifier.ts';
import {
  computeResearchInferentialStats,
  studentTCritical95,
  studentTTwoSidedPValue,
  wilsonScoreCi95,
} from '../server/utils/researchStats.ts';
import { generateScientificResearchReport } from '../server/researchStore.ts';

function extractCookieHeader(setCookies: string[]): string {
  return setCookies
    .map((c) => c.split(';')[0])
    .filter(Boolean)
    .join('; ');
}

function makeSessionPayload(method: 'socratic_bilimora' | 'direct_explanation', pre: number, post: number, transferSolved: boolean, topicId = 'adv-topic') {
  return {
    topicId,
    topicTitle: 'Адверсариальный тест',
    method,
    preTestResult: {
      scorePercent: pre,
      correctCount: Math.round((pre / 100) * 3),
      totalCount: 3,
      timeSeconds: 30,
      answers: [
        { questionId: 1, selectedIndex: 0, isCorrect: true },
        { questionId: 2, selectedIndex: 1, isCorrect: false },
        { questionId: 3, selectedIndex: 0, isCorrect: false },
      ],
    },
    learningPhase: {
      timeSeconds: 90,
      hintsUsedCount: method === 'socratic_bilimora' ? 1 : 0,
      independenceScore: method === 'socratic_bilimora' ? 75 : 100,
      studentStepsCount: 3,
      diagnosedErrors: [],
    },
    postTestResult: {
      scorePercent: post,
      correctCount: Math.round((post / 100) * 3),
      totalCount: 3,
      timeSeconds: 30,
      transferTaskSolved: transferSolved,
      answers: [
        { questionId: 101, selectedIndex: 0, isCorrect: true },
        { questionId: 102, selectedIndex: 0, isCorrect: post >= 67 },
        { questionId: 103, selectedIndex: 0, isCorrect: post >= 100 },
      ],
    },
    deltaScorePercent: post - pre,
    isDemonstrationSample: false,
  };
}

async function startServer(): Promise<{ server: Server; baseUrl: string }> {
  const app = createApiApp();
  let server!: Server;
  let baseUrl = '';
  await new Promise<void>((resolve) => {
    server = app.listen(0, '127.0.0.1', () => {
      const addr = server.address();
      if (addr && typeof addr === 'object') {
        baseUrl = `http://127.0.0.1:${addr.port}`;
      }
      resolve();
    });
  });
  return { server, baseUrl };
}

async function stopServer(server: Server): Promise<void> {
  server.closeAllConnections?.();
  await new Promise<void>((resolve) => server.close(() => resolve()));
}

describe('BILIMORA Adversarial Verification — MODE A, Math FP/FN, Statistics, Concurrency & Restart', () => {
  let prevDataDir: string | undefined;
  let prevGeminiKey: string | undefined;
  let tempDir: string;

  before(() => {
    prevDataDir = process.env.BILIMORA_DATA_DIR;
    prevGeminiKey = process.env.GEMINI_API_KEY;
    tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'bilimora-adv-'));
    process.env.BILIMORA_DATA_DIR = tempDir;
    delete process.env.GEMINI_API_KEY;
  });

  after(() => {
    if (prevDataDir === undefined) delete process.env.BILIMORA_DATA_DIR;
    else process.env.BILIMORA_DATA_DIR = prevDataDir;
    if (prevGeminiKey !== undefined) process.env.GEMINI_API_KEY = prevGeminiKey;
    fs.rmSync(tempDir, { recursive: true, force: true });
  });

  it('MODE A Adversarial: blocks RU/EN/MN indirect answers, LaTeX boxed/therefore/implies, and buffers SSE stream tokens', async () => {
    const adversarialLeaks = [
      'В итоге получим 42.',
      'Результат равен 17 метрам.',
      'Таким образом, x равняется 9.',
      'Поэтому правильный ответ: 25.',
      'Thus, the value of x is 14.',
      'Therefore x equals 8.',
      'Correct answer: 3.14',
      'Эцсийн хариу: 12',
      'Хариу: x = 7',
      'Иймд x нь 5-тай тэнцүү.',
      '$$\\boxed{x = 3}$$',
      '\\therefore x = -4',
      '2x = 10 \\Rightarrow x = 5',
    ];

    for (const sample of adversarialLeaks) {
      const guardedA = enforceIndependenceOutputGuard(sample, 'independent', false);
      assert.equal(guardedA.stripped, true, `MODE A (no attempt) must block leak: ${sample}`);
      const guardedAWithAttempt = enforceIndependenceOutputGuard(sample, 'independent', true);
      assert.equal(guardedAWithAttempt.stripped, true, `MODE A (with attempt) must redact leak: ${sample}`);
      const guardedB = enforceIndependenceOutputGuard(sample, 'socrates', false);
      assert.equal(guardedB.stripped, true, `MODE B must redact leak: ${sample}`);
    }

    // Legitimate guiding Socratic question MUST pass untouched
    const safeQuestion = 'Какое ограничение нужно записать для знаменателя перед тем, как умножать обе части уравнения?';
    assert.equal(enforceIndependenceOutputGuard(safeQuestion, 'independent', false).stripped, false);
    assert.equal(enforceIndependenceOutputGuard(safeQuestion, 'socrates', false).stripped, false);

    // Streaming guard check: NO raw numeric answer token may escape to onToken during MODE A
    const emittedChunks: string[] = [];
    const streamed = await orchestrateArchiChatStream(
      {
        message: 'Сколько будет 12 * 12?',
        mode: 'teacher',
        independenceMode: 'independent',
        lang: 'ru',
      },
      (chunk) => {
        emittedChunks.push(chunk);
      }
    );
    const combinedStream = emittedChunks.join('');
    assert.equal(/\b144\b/.test(combinedStream), false, 'MODE A SSE stream must never leak final answer 144');
    assert.equal(/\b144\b/.test(streamed.reply), false);
  });

  it('Reasoning Verifier Adversarial Corpus: measures FP/FN explicitly on valid and invalid math proofs', () => {
    const corpus: Array<{ name: string; solutionText: string; expectedValid: boolean }> = [
      // VALID (must NOT trigger false positive contains_error)
      { name: 'valid linear chain', solutionText: 'Дано: 2*x + 4 = 10\n2*x = 6\nОтвет: x = 3', expectedValid: true },
      { name: 'valid multi-root quadratic', solutionText: 'Дано: x^2 = 9\nОтвет: x = 3, x = -3', expectedValid: true },
      { name: 'valid restricted positive root', solutionText: 'Дано: x^2 = 9\nОграничение: x >= 0\nОтвет: x = 3', expectedValid: true },
      { name: 'valid trig identity', solutionText: 'sin(x)^2 + cos(x)^2 = 1', expectedValid: true },
      { name: 'valid factoring identity', solutionText: '(x - 2)*(x + 2) = x^2 - 4', expectedValid: true },
      { name: 'valid flipped inequality', solutionText: '-2*x < 6\nx > -3', expectedValid: true },
      { name: 'valid nonzero domain divide by x', solutionText: 'Дано: x^2 = 5*x\nОграничение: x != 0\nОтвет: x = 5', expectedValid: true },
      { name: 'valid exact SI physics', solutionText: 'Дано: m = 4 кг, a = 3 м/с^2\nF = m * a\nF = 12 Н', expectedValid: true },

      // INVALID (must trigger contains_error, avoiding false negatives)
      { name: 'invalid silent loss of root x=0', solutionText: 'Дано: x^2 = 5*x\nОтвет: x = 5', expectedValid: false },
      { name: 'invalid silent loss of negative root', solutionText: 'Дано: x^2 = 9\nОтвет: x = 3', expectedValid: false },
      { name: 'invalid extraneous root sqrt', solutionText: 'Дано: sqrt(x) = -2\nОтвет: x = 4', expectedValid: false },
      { name: 'invalid sign distribution', solutionText: '-(x - 3) = -x - 3', expectedValid: false },
      { name: 'invalid inequality no flip', solutionText: '-x > 4\nx > -4', expectedValid: false },
      { name: 'invalid inequality 3-x<=5', solutionText: '3 - x <= 5\nx <= -2', expectedValid: false },
      { name: 'invalid domain violation ln', solutionText: 'Дано: ln(x - 5) = 0\nОтвет: x = 4', expectedValid: false },
      { name: 'invalid division by zero root', solutionText: 'Дано: (x^2 - 1)/(x - 1) = 0\nОтвет: x = 1', expectedValid: false },
    ];

    let fp = 0;
    let fn = 0;
    const failures: string[] = [];

    for (const c of corpus) {
      const report = verifyStepByStepReasoning({ solutionText: c.solutionText });
      const flaggedError = report.verdict === 'contains_error';
      if (c.expectedValid && flaggedError) {
        fp += 1;
        failures.push(`FP [${c.name}]: ${report.verdictSummary} -> ${report.steps.flatMap((s) => s.issues).join(' | ')}`);
      } else if (!c.expectedValid && !flaggedError) {
        fn += 1;
        failures.push(`FN [${c.name}]: verdict=${report.verdict}`);
      }
    }

    assert.equal(fp, 0, `Unexpected false positives:\n${failures.join('\n')}`);
    assert.equal(fn, 0, `Unexpected false negatives:\n${failures.join('\n')}`);
  });

  it('Inferential Statistics: computes Welch t-test, 95% CI, Hedges g, Wilson CI, and blocks premature N=5 claims', () => {
    // Sanity check exact Student-t & Wilson reference values
    assert.ok(Math.abs(studentTCritical95(10) - 2.228) < 0.01);
    assert.ok(Math.abs(studentTTwoSidedPValue(2.228, 10) - 0.05) < 0.002);
    const w = wilsonScoreCi95(0, 10);
    assert.ok(w && w.lowPct === 0 && w.highPct > 25 && w.highPct < 35);

    // N=5 vs N=5 with clear gap -> MUST STILL BE PRELIMINARY (not confirmatory proof!)
    const pilotObs = [
      ...[30, 35, 32, 28, 40].map((d) => ({
        method: 'socratic_bilimora' as const,
        pre: 33,
        post: 33 + d,
        delta: d,
        indep: 80,
        transferSolved: true,
      })),
      ...[5, 10, 0, 8, 2].map((d) => ({
        method: 'direct_explanation' as const,
        pre: 33,
        post: 33 + d,
        delta: d,
        indep: 90,
        transferSolved: false,
      })),
    ];
    const pilotStats = computeResearchInferentialStats(pilotObs);
    assert.equal(pilotStats.hypothesisStatus, 'statistically_significant_preliminary');
    assert.ok(pilotStats.deltaComparison && pilotStats.deltaComparison.pValueTwoSided! < 0.001);
    assert.ok(pilotStats.deltaComparison!.ci95Low! > 0);
    assert.ok(pilotStats.deltaComparison!.hedgesG! > 2);

    // N=5 vs N=5 noisy -> preliminary_pilot (not significant)
    const noisyObs = [
      ...[10, 30, -5, 20, 15].map((d) => ({
        method: 'socratic_bilimora' as const,
        pre: 40,
        post: 40 + d,
        delta: d,
        indep: 75,
        transferSolved: d > 15,
      })),
      ...[12, 25, 0, 18, 10].map((d) => ({
        method: 'direct_explanation' as const,
        pre: 40,
        post: 40 + d,
        delta: d,
        indep: 90,
        transferSolved: d > 15,
      })),
    ];
    const noisyStats = computeResearchInferentialStats(noisyObs);
    assert.equal(noisyStats.hypothesisStatus, 'preliminary_pilot');
    assert.ok(noisyStats.deltaComparison && noisyStats.deltaComparison.pValueTwoSided! > 0.05);

    // Confirmatory sample (N=20 vs N=20) with strong difference -> statistically_significant
    const confObs = [
      ...Array.from({ length: 20 }, (_, i) => ({
        method: 'socratic_bilimora' as const,
        pre: 30,
        post: 60 + (i % 5) * 2,
        delta: 30 + (i % 5) * 2,
        indep: 80,
        transferSolved: i % 5 !== 0,
      })),
      ...Array.from({ length: 20 }, (_, i) => ({
        method: 'direct_explanation' as const,
        pre: 30,
        post: 40 + (i % 5) * 2,
        delta: 10 + (i % 5) * 2,
        indep: 90,
        transferSolved: i % 4 === 0,
      })),
    ];
    const confStats = computeResearchInferentialStats(confObs);
    assert.equal(confStats.hypothesisStatus, 'statistically_significant');
  });

  it('Concurrency & Restart Recovery: preserves all 20 parallel writes and survives full HTTP server restart', async () => {
    const s1 = await startServer();
    let cookie = '';
    try {
      const reg = await fetch(`${s1.baseUrl}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: 'persist.tester@example.com',
          password: 'PersistPassword123!',
          mode: 'register',
        }),
      });
      assert.equal(reg.status, 200);
      cookie = extractCookieHeader(reg.headers.getSetCookie?.() || []);

      // Persist MODE A before restart
      const putMode = await fetch(`${s1.baseUrl}/api/cognitive/independence/mode`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', Cookie: cookie },
        body: JSON.stringify({ mode: 'independent' }),
      });
      assert.equal(putMode.status, 200);

      // Fire 20 concurrent parallel session writes + cognitive events
      const parallelWrites = Array.from({ length: 20 }, (_, i) =>
        fetch(`${s1.baseUrl}/api/research/record-session`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Cookie: cookie },
          body: JSON.stringify(
            makeSessionPayload(
              i % 2 === 0 ? 'socratic_bilimora' : 'direct_explanation',
              33,
              i % 2 === 0 ? 67 : 33,
              i % 2 === 0,
              `conc-${i}`
            )
          ),
        })
      );
      const responses = await Promise.all(parallelWrites);
      assert.ok(responses.every((r) => r.status === 200 || r.status === 201), 'Every concurrent write must succeed');
    } finally {
      await stopServer(s1.server);
    }

    // Boot completely fresh server #2 pointing at the SAME BILIMORA_DATA_DIR
    const s2 = await startServer();
    try {
      const login2 = await fetch(`${s2.baseUrl}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: 'persist.tester@example.com',
          password: 'PersistPassword123!',
          mode: 'login',
        }),
      });
      assert.equal(login2.status, 200, 'Registered account must survive server restart');
      const cookie2 = extractCookieHeader(login2.headers.getSetCookie?.() || []);

      const modeAfterRestart = await fetch(`${s2.baseUrl}/api/cognitive/independence/mode`, {
        headers: { Cookie: cookie2 },
      });
      assert.equal(modeAfterRestart.status, 200);
      const modeJson = (await modeAfterRestart.json()) as { mode: string | null };
      assert.equal(modeJson.mode, 'independent', 'Persisted MODE A must survive server restart');

      const sessionsAfterRestart = await fetch(`${s2.baseUrl}/api/research/sessions`, {
        headers: { Cookie: cookie2 },
      });
      assert.equal(sessionsAfterRestart.status, 200);
      const sessJson = (await sessionsAfterRestart.json()) as { sessions: unknown[] };
      assert.equal(sessJson.sessions.length, 20, 'Zero lost writes across 20 parallel requests + restart');

      const report = generateScientificResearchReport('persist.tester@example.com');
      assert.equal(report.realSessionsCount, 20);
      assert.equal(report.statistics.experimental.n, 10);
      assert.equal(report.statistics.control.n, 10);
      assert.ok(report.markdownReport.includes('Welch'));
      assert.ok(report.markdownReport.includes("Hedges'"));
      assert.ok(report.markdownReport.includes('Wilson CI'));
      assert.equal(report.statistics.hypothesisStatus, 'statistically_significant_preliminary');
    } finally {
      await stopServer(s2.server);
    }
  });
});
