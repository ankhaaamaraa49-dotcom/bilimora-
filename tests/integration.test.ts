import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import type { Server } from 'node:http';
import { createApiApp } from '../server/app.ts';

function extractCookieHeader(setCookies: string[]): string {
  return setCookies
    .map((c) => c.split(';')[0])
    .filter(Boolean)
    .join('; ');
}

describe('Bilimora Integration Tests — Unified Express API', () => {
  let prevDataDir: string | undefined;
  let tempDir: string;
  let server: Server;
  let baseUrl: string;

  before(async () => {
    prevDataDir = process.env.BILIMORA_DATA_DIR;
    tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'bilimora-int-'));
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

  it('serves /api/health and /healthz with platform metadata', async () => {
    const res = await fetch(`${baseUrl}/api/health`);
    assert.equal(res.status, 200);
    const data = (await res.json()) as any;
    assert.equal(data.status, 'ok');
    assert.equal(data.service, 'bilimora-platform');
    assert.equal(data.agentsCount, 101);

    const healthz = await fetch(`${baseUrl}/healthz`);
    assert.equal(healthz.status, 200);
  });

  it('exposes /api/ready and /readyz with 503 during shutdown draining and locks /api/admin/telemetry to admin', async () => {
    const { markShuttingDown } = await import('../server/utils/observability.ts');

    const readyRes = await fetch(`${baseUrl}/api/ready`);
    assert.equal(readyRes.status, 200);
    const readyData = (await readyRes.json()) as any;
    assert.equal(readyData.status, 'ready');
    assert.equal(readyData.storage?.ok, true);
    assert.ok(Array.isArray(readyData.circuitBreakers));

    const readyzRes = await fetch(`${baseUrl}/readyz`);
    assert.equal(readyzRes.status, 200);

    try {
      markShuttingDown(true);
      const drainingRes = await fetch(`${baseUrl}/api/ready`);
      assert.equal(drainingRes.status, 503);
      const drainingJson = (await drainingRes.json()) as any;
      assert.equal(drainingJson.status, 'not_ready');
      assert.equal(drainingJson.draining, true);
    } finally {
      markShuttingDown(false);
    }

    // Telemetry MUST reject anonymous (401)
    const anonTelemetry = await fetch(`${baseUrl}/api/admin/telemetry`);
    assert.equal(anonTelemetry.status, 401);

    // Telemetry MUST reject regular student user (403)
    const regStudent = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: 'telemetry.student@example.com',
        password: 'StudentPassword123!',
        mode: 'register',
      }),
    });
    const studentCookie = extractCookieHeader(regStudent.headers.getSetCookie?.() || []);
    const studentTelemetry = await fetch(`${baseUrl}/api/admin/telemetry`, {
      headers: { Cookie: studentCookie },
    });
    assert.equal(studentTelemetry.status, 403);

    // Telemetry succeeds for admin
    const prevAdminSecret = process.env.ADMIN_SECRET;
    const prevAdminEmail = process.env.ADMIN_EMAIL;
    process.env.ADMIN_SECRET = 'int-admin-telemetry-secret-xyz';
    process.env.ADMIN_EMAIL = 'admin@bilimora.local';
    try {
      const adminLogin = await fetch(`${baseUrl}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: 'admin@bilimora.local',
          password: 'int-admin-telemetry-secret-xyz',
          mode: 'login',
        }),
      });
      assert.equal(adminLogin.status, 200);
      const adminCookie = extractCookieHeader(adminLogin.headers.getSetCookie?.() || []);
      const adminTelemetry = await fetch(`${baseUrl}/api/admin/telemetry`, {
        headers: { Cookie: adminCookie },
      });
      assert.equal(adminTelemetry.status, 200);
      const tJson = (await adminTelemetry.json()) as any;
      assert.equal(tJson.status, 'ok');
      assert.ok(tJson.observability?.eventLoopLagMs);
      assert.ok(Array.isArray(tJson.backups));
    } finally {
      if (prevAdminSecret === undefined) delete process.env.ADMIN_SECRET;
      else process.env.ADMIN_SECRET = prevAdminSecret;
      if (prevAdminEmail === undefined) delete process.env.ADMIN_EMAIL;
      else process.env.ADMIN_EMAIL = prevAdminEmail;
    }
  });

  it('registers, authenticates via HttpOnly cookie, reads session, and logs out', async () => {
    const registerRes = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: 'integration.student@example.com',
        password: 'StrongPassword123!',
        name: 'Integration Student',
        mode: 'register',
      }),
    });
    assert.equal(registerRes.status, 200);
    const setCookies = registerRes.headers.getSetCookie?.() || [];
    const cookieHeader = extractCookieHeader(setCookies);
    assert.ok(cookieHeader.includes('bilimora_session='), 'Expected HttpOnly session cookie');

    const regData = (await registerRes.json()) as any;
    assert.equal(regData.success, true);
    assert.equal(regData.user.email, 'integration.student@example.com');
    assert.equal(regData.user.role, 'user');

    // Check /api/auth/session with cookie
    const sessRes = await fetch(`${baseUrl}/api/auth/session`, {
      headers: { Cookie: cookieHeader },
    });
    assert.equal(sessRes.status, 200);
    const sessData = (await sessRes.json()) as any;
    assert.equal(sessData.authenticated, true);
    assert.equal(sessData.user.email, 'integration.student@example.com');

    // Wrong password login rejected
    const badLogin = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: 'integration.student@example.com',
        password: 'WrongPassword!',
        mode: 'login',
      }),
    });
    assert.equal(badLogin.status, 401);

    // Export own account data
    const exportRes = await fetch(`${baseUrl}/api/user/export`, {
      headers: { Cookie: cookieHeader },
    });
    assert.equal(exportRes.status, 200);
    const exportData = (await exportRes.json()) as any;
    assert.ok(exportData.exportedAt);
    assert.ok(exportData.cognitiveProfile);

    // Logout clears session cookie
    const logoutRes = await fetch(`${baseUrl}/api/auth/logout`, {
      method: 'POST',
      headers: { Cookie: cookieHeader },
    });
    assert.equal(logoutRes.status, 200);
    const logoutCookies = logoutRes.headers.getSetCookie?.() || [];
    assert.ok(logoutCookies.some((c) => c.startsWith('bilimora_session=;')));
  });

  it('persists cognitive profile updates, events, decay review, and reset for a session', async () => {
    const loginRes = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: 'cog.learner@example.com',
        password: 'CogPassword123!',
        mode: 'register',
      }),
    });
    const cookieHeader = extractCookieHeader(loginRes.headers.getSetCookie?.() || []);

    const getRes = await fetch(`${baseUrl}/api/cognitive/profile`, {
      headers: { Cookie: cookieHeader },
    });
    assert.equal(getRes.status, 200);
    const getData = (await getRes.json()) as any;
    assert.equal(getData.profile.humanFirst.independenceRatio, 100);

    const putRes = await fetch(`${baseUrl}/api/cognitive/profile`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', Cookie: cookieHeader },
      body: JSON.stringify({
        personalProfile: {
          ageCategory: 'university',
          currentLevel: 'olympiad',
          preferredMethod: 'formal_proof',
        },
      }),
    });
    assert.equal(putRes.status, 200);
    const putData = (await putRes.json()) as any;
    assert.equal(putData.profile.personalProfile.currentLevel, 'olympiad');

    const eventRes = await fetch(`${baseUrl}/api/cognitive/record-event`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: cookieHeader },
      body: JSON.stringify({
        eventType: 'self_attempt',
        subject: 'Математика',
        topic: 'Интеграл Римана',
        hasStudentAttempt: true,
      }),
    });
    assert.equal(eventRes.status, 200);
    const eventData = (await eventRes.json()) as any;
    assert.equal(eventData.profile.humanFirst.selfSolvedCount, 1);

    const reviewRes = await fetch(`${baseUrl}/api/cognitive/decay/review`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: cookieHeader },
      body: JSON.stringify({
        topicOrId: 'Интеграл Римана',
        subject: 'Математика',
        qualityScore: 95,
      }),
    });
    assert.equal(reviewRes.status, 200);

    const resetRes = await fetch(`${baseUrl}/api/cognitive/profile`, {
      method: 'DELETE',
      headers: { Cookie: cookieHeader },
    });
    assert.equal(resetRes.status, 200);
    const resetData = (await resetRes.json()) as any;
    assert.equal(resetData.profile.humanFirst.selfSolvedCount, 0);
  });

  it('serves 101 AI agents catalog, predictive cache stats/query, and research batteries', async () => {
    const agentsRes = await fetch(`${baseUrl}/api/agents/catalog`);
    assert.equal(agentsRes.status, 200);
    const agents = (await agentsRes.json()) as any;
    assert.equal(agents.totalAgents, 101);
    assert.equal(agents.totalDivisions, 10);

    const statsRes = await fetch(`${baseUrl}/api/predictive/stats`);
    assert.equal(statsRes.status, 200);
    const stats = (await statsRes.json()) as any;
    assert.ok(stats.totalUnits >= 4);

    const aiStarterReg = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: 'predictive.starter@example.com',
        password: 'PredictiveUser123!',
        mode: 'register',
      }),
    });
    assert.equal(aiStarterReg.status, 200);
    const aiStarterCookie = extractCookieHeader(aiStarterReg.headers.getSetCookie?.() || []);

    const queryRes = await fetch(`${baseUrl}/api/predictive/query`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: aiStarterCookie },
      body: JSON.stringify({ query: 'объясни 2 закон ньютона' }),
    });
    assert.equal(queryRes.status, 200);
    const queryData = (await queryRes.json()) as any;
    assert.ok(queryData.source === 'L1_EXACT_CACHE' || queryData.source === 'L2_SEMANTIC_PREGEN');

    const batRes = await fetch(`${baseUrl}/api/research/batteries`);
    assert.equal(batRes.status, 200);
    const batData = (await batRes.json()) as any;
    assert.ok(Array.isArray(batData.batteries) && batData.batteries.length >= 1);
  });

  it('returns structured 400 validation errors on malformed API payloads', async () => {
    const valReg = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: 'validation.tester@example.com',
        password: 'ValidationPass123!',
        mode: 'register',
      }),
    });
    assert.equal(valReg.status, 200);
    const valCookie = extractCookieHeader(valReg.headers.getSetCookie?.() || []);

    const res = await fetch(`${baseUrl}/api/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: valCookie },
      body: JSON.stringify({ message: '' }),
    });
    assert.equal(res.status, 400);
    const err = (await res.json()) as any;
    assert.equal(err.code, 'VALIDATION_ERROR');
  });

  it('persists simulation evaluations, program reflections, serves AMAR spec, and resets all stores on DELETE', async () => {
    const loginRes = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: 'deep.audit@example.com',
        password: 'DeepAuditPassword123!',
        mode: 'register',
      }),
    });
    assert.equal(loginRes.status, 200);
    const cookieHeader = extractCookieHeader(loginRes.headers.getSetCookie?.() || []);

    // 1. Simulation run rejects non-finite payload
    const badSim = await fetch(`${baseUrl}/api/simulation/run`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: cookieHeader },
      body: JSON.stringify({ scenarioId: 'pendulum_period', inputs: { length: 'invalid' } }),
    });
    assert.equal(badSim.status, 400);

    // 2. Simulation evaluation updates user's thinking modalities persistently
    const beforeModRes = await fetch(`${baseUrl}/api/thinking/modalities`, {
      headers: { Cookie: cookieHeader },
    });
    const beforeMod = (await beforeModRes.json()) as any;

    const evalRes = await fetch(`${baseUrl}/api/simulation/evaluate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: cookieHeader },
      body: JSON.stringify({
        scenarioId: 'pendulum_period',
        studentHypothesis:
          'Период пропорционален квадратному корню из длины маятника, а масса груза не влияет на период.',
        derivedFormulaCandidate: 'T = 2*pi*sqrt(L/g)',
        reasoningTrace: 'При увеличении длины в 4 раза период удваивается.',
      }),
    });
    assert.equal(evalRes.status, 200);
    const evalJson = (await evalRes.json()) as any;
    assert.equal(evalJson.evaluation.patternRecognitionPassed, true);

    const impactedModality = evalJson.evaluation.modalityImpact?.modality || 'abstract';
    const initialImpactedLevel = beforeMod.modalities[impactedModality].level;
    const afterModRes = await fetch(`${baseUrl}/api/thinking/modalities`, {
      headers: { Cookie: cookieHeader },
    });
    const afterMod = (await afterModRes.json()) as any;
    assert.ok(afterMod.modalities[impactedModality].level > initialImpactedLevel);

    // 3. Program state contract & reflection persistence
    const progRes = await fetch(`${baseUrl}/api/programs/30_days`, {
      headers: { Cookie: cookieHeader },
    });
    assert.equal(progRes.status, 200);
    const progJson = (await progRes.json()) as any;
    assert.ok(progJson.programState);
    assert.equal(progJson.programState.missions.length, 30);

    const compRes = await fetch(`${baseUrl}/api/programs/30_days/complete-day`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: cookieHeader },
      body: JSON.stringify({
        day: 1,
        score: 92,
        reflection: 'Самостоятельно разобрал ловушку корреляции и причинности.',
        timeSpentMinutes: 25,
      }),
    });
    assert.equal(compRes.status, 200);
    const compJson = (await compRes.json()) as any;
    assert.equal(compJson.success, true);
    assert.equal(compJson.programState.completedDaysCount, 1);
    const savedDay1 = compJson.programState.missions.find((m: any) => m.day === 1);
    assert.equal(savedDay1.reflection, 'Самостоятельно разобрал ловушку корреляции и причинности.');
    assert.equal(savedDay1.timeSpentMinutes, 25);

    // 4. AMAR Laboratory spec shape
    const amarRes = await fetch(`${baseUrl}/api/amar-laboratory/spec`);
    assert.equal(amarRes.status, 200);
    const amarJson = (await amarRes.json()) as any;
    assert.ok(amarJson.spec?.workstationCluster);
    assert.equal(amarJson.spec.workstationCluster.status, 'planned');

    // 5. DELETE /api/cognitive/profile cascades across thinking & programs stores
    const delRes = await fetch(`${baseUrl}/api/cognitive/profile`, {
      method: 'DELETE',
      headers: { Cookie: cookieHeader },
    });
    assert.equal(delRes.status, 200);

    const modResetRes = await fetch(`${baseUrl}/api/thinking/modalities`, {
      headers: { Cookie: cookieHeader },
    });
    const modReset = (await modResetRes.json()) as any;
    assert.equal(modReset.modalities[impactedModality].level, initialImpactedLevel);

    const progResetRes = await fetch(`${baseUrl}/api/programs/30_days`, {
      headers: { Cookie: cookieHeader },
    });
    const progReset = (await progResetRes.json()) as any;
    assert.equal(progReset.programState.completedDaysCount, 0);
  });

  it('exports full multi-module user data and cascades complete deletion across all stores on DELETE /api/user/account', async () => {
    const email = 'full.erasure@example.com';
    const regRes = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email,
        password: 'FullErasurePass123!',
        name: 'Full Erasure User',
        mode: 'register',
      }),
    });
    assert.equal(regRes.status, 200);
    const cookieHeader = extractCookieHeader(regRes.headers.getSetCookie?.() || []);

    // Populate thinking loop, 30-day program day, and research session
    await fetch(`${baseUrl}/api/thinking/loop`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: cookieHeader },
      body: JSON.stringify({
        taskTitle: 'Erasure Loop Task',
        modality: 'systems',
        studentReasoning:
          'Потому что обратная связь с задержкой создаёт автоколебания при превышении порога усиления.',
        hintsUsed: 0,
        isSelfSolved: true,
      }),
    });

    await fetch(`${baseUrl}/api/programs/30_days/complete-day`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: cookieHeader },
      body: JSON.stringify({ day: 1, score: 90, reflection: 'Erasure Day 1 reflection' }),
    });

    await fetch(`${baseUrl}/api/research/record-session`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: cookieHeader },
      body: JSON.stringify({
        topicId: 'physics-newton-2',
        topicTitle: 'Erasure Session Record',
        method: 'socratic_bilimora',
        preTestResult: { scorePercent: 50, correctCount: 1, totalCount: 2, timeSeconds: 30, answers: [] },
        learningPhase: {
          timeSeconds: 90,
          hintsUsedCount: 0,
          independenceScore: 100,
          studentStepsCount: 2,
          diagnosedErrors: [],
        },
        postTestResult: {
          scorePercent: 100,
          correctCount: 2,
          totalCount: 2,
          timeSeconds: 25,
          transferTaskSolved: true,
          answers: [],
        },
      }),
    });

    // Export should contain all modules
    const exportRes = await fetch(`${baseUrl}/api/user/export`, {
      headers: { Cookie: cookieHeader },
    });
    assert.equal(exportRes.status, 200);
    const exported = (await exportRes.json()) as any;
    assert.ok(exported.account);
    assert.ok(exported.cognitiveProfile);
    assert.ok(exported.thinkingModalities);
    assert.ok(exported.cognitiveCapabilities);
    assert.ok(exported.programs?.days30);
    assert.ok(exported.programs?.days90);
    assert.equal(exported.programs.days30.completedDaysCount, 1);
    assert.equal(exported.researchSessions.length, 1);

    // Delete account
    const delAccountRes = await fetch(`${baseUrl}/api/user/account`, {
      method: 'DELETE',
      headers: { Cookie: cookieHeader },
    });
    assert.equal(delAccountRes.status, 200);
    const delJson = (await delAccountRes.json()) as any;
    assert.equal(delJson.success, true);
    assert.equal(delJson.deleted, true);

    // Verify research, programs, and cognitive records for deleted email are actually gone from disk
    const resStore = JSON.parse(
      fs.readFileSync(path.join(tempDir, '.server_research_store.json'), 'utf-8')
    );
    assert.equal(
      resStore.some((s: any) => s.userId.toLowerCase() === email),
      false,
      'Research session must be deleted on account deletion'
    );

    const progStore = JSON.parse(
      fs.readFileSync(path.join(tempDir, '.server_programs_store.json'), 'utf-8')
    );
    assert.equal(
      Object.keys(progStore).some((k) => k.toLowerCase().includes(email)),
      false,
      'Development program records must be deleted on account deletion'
    );

    const thinkStore = JSON.parse(
      fs.readFileSync(path.join(tempDir, '.server_thinking_store.json'), 'utf-8')
    );
    assert.equal(
      Boolean(thinkStore[email]),
      false,
      'Thinking modalities store entry must be deleted on account deletion'
    );

    const cogStore = JSON.parse(
      fs.readFileSync(path.join(tempDir, '.server_cognitive_store.json'), 'utf-8')
    );
    assert.equal(
      Boolean(cogStore[email]),
      false,
      'Cognitive profile store entry must be deleted on account deletion'
    );
  });

  it('completes registration with email verification, Email OTP, and password recovery with tokenVersion revocation', async () => {
    const { setEmailTransportForTests } = await import('../server/services/emailService.ts');
    const { resetAuthChallengesForTests } = await import('../server/services/authService.ts');
    const sentEmails: Array<{ to: string; subject: string; text: string; purpose: string }> = [];

    resetAuthChallengesForTests();
    setEmailTransportForTests((msg) => {
      sentEmails.push(msg);
    });

    try {
      const regEmail = 'full.lifecycle@example.com';

      // 1. Weak password or mismatch confirmPassword rejected
      const weakRes = await fetch(`${baseUrl}/api/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: regEmail,
          password: 'short',
          confirmPassword: 'short',
        }),
      });
      assert.equal(weakRes.status, 400);

      const mismatchRes = await fetch(`${baseUrl}/api/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: regEmail,
          password: 'StrongPass123!',
          confirmPassword: 'DifferentPass123!',
        }),
      });
      assert.equal(mismatchRes.status, 400);

      // 2. Valid registration sends verification code & gates login until verified
      const regRes = await fetch(`${baseUrl}/api/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: regEmail,
          name: 'Aizhan Learner',
          password: 'StrongPass123!',
          confirmPassword: 'StrongPass123!',
        }),
      });
      assert.equal(regRes.status, 201);
      const regJson = (await regRes.json()) as any;
      assert.equal(regJson.requiresVerification, true);
      assert.equal(sentEmails.length, 1);
      assert.equal(sentEmails[0].purpose, 'verify');

      const verifyCodeMatch = sentEmails[0].text.match(/Код активации:\s*(\d{6})/);
      assert.ok(verifyCodeMatch, 'Verification email must contain 6-digit code');
      const verifyCode = verifyCodeMatch![1];

      // Duplicate registration must return 409
      const dupRes = await fetch(`${baseUrl}/api/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: regEmail,
          password: 'StrongPass123!',
          confirmPassword: 'StrongPass123!',
        }),
      });
      assert.equal(dupRes.status, 409);

      // Resend verification within 60s hits cooldown 429
      const resendEarly = await fetch(`${baseUrl}/api/auth/resend-verification`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: regEmail }),
      });
      assert.equal(resendEarly.status, 429);

      // Password login blocked with 403 before email verification
      const unverifiedLogin = await fetch(`${baseUrl}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: regEmail,
          password: 'StrongPass123!',
          mode: 'login',
        }),
      });
      assert.equal(unverifiedLogin.status, 403);
      const unverifiedJson = (await unverifiedLogin.json()) as any;
      assert.equal(unverifiedJson.code, 'EMAIL_NOT_VERIFIED');

      // Verify email with 6-digit code
      const verifyRes = await fetch(`${baseUrl}/api/auth/verify-email`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: regEmail, code: verifyCode }),
      });
      assert.equal(verifyRes.status, 200);
      const oldSessionCookie = extractCookieHeader(verifyRes.headers.getSetCookie?.() || []);
      assert.ok(oldSessionCookie.includes('bilimora_session='));

      // Single-use guarantee: reusing same verification code fails
      const reuseVerify = await fetch(`${baseUrl}/api/auth/verify-email`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: regEmail, code: verifyCode }),
      });
      assert.equal(reuseVerify.status, 400);

      // Session A is active
      const sessBeforeReset = await fetch(`${baseUrl}/api/auth/session`, {
        headers: { Cookie: oldSessionCookie },
      });
      assert.equal(((await sessBeforeReset.json()) as any).authenticated, true);

      // 3. Password recovery flow & tokenVersion revocation
      // Non-existent account returns identical generic 200 without sending email
      const prevEmailCount = sentEmails.length;
      const unknownForgot = await fetch(`${baseUrl}/api/auth/forgot-password`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: 'does.not.exist@example.com' }),
      });
      assert.equal(unknownForgot.status, 200);
      assert.equal(sentEmails.length, prevEmailCount);

      // Real account forgot-password sends reset code
      const forgotRes = await fetch(`${baseUrl}/api/auth/forgot-password`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: regEmail }),
      });
      assert.equal(forgotRes.status, 200);
      assert.equal(sentEmails.length, prevEmailCount + 1);
      const resetMail = sentEmails[sentEmails.length - 1];
      assert.equal(resetMail.purpose, 'reset');
      const resetCodeMatch = resetMail.text.match(/Одноразовый код сброса:\s*(\d{6})/);
      assert.ok(resetCodeMatch, 'Reset email must include 6-digit reset code');
      const resetCode = resetCodeMatch![1];

      // Complete password reset
      const resetRes = await fetch(`${baseUrl}/api/auth/reset-password`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: regEmail,
          code: resetCode,
          newPassword: 'UpdatedPass456!',
          confirmPassword: 'UpdatedPass456!',
        }),
      });
      assert.equal(resetRes.status, 200);

      // Old session cookie MUST now be invalidated via tokenVersion bump
      const sessAfterReset = await fetch(`${baseUrl}/api/auth/session`, {
        headers: { Cookie: oldSessionCookie },
      });
      assert.equal(((await sessAfterReset.json()) as any).authenticated, false);

      // Old password rejected, new password works
      const oldPassRes = await fetch(`${baseUrl}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: regEmail, password: 'StrongPass123!', mode: 'login' }),
      });
      assert.equal(oldPassRes.status, 401);

      const newPassRes = await fetch(`${baseUrl}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: regEmail, password: 'UpdatedPass456!', mode: 'login' }),
      });
      assert.equal(newPassRes.status, 200);

      // 4. Email OTP end-to-end flow (single-use + resend cooldown + max attempts)
      const otpEmail = 'otp.user@example.com';
      const sendOtpRes = await fetch(`${baseUrl}/api/auth/send-code`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: otpEmail, name: 'OTP Learner' }),
      });
      assert.equal(sendOtpRes.status, 200);
      const otpSendJson = (await sendOtpRes.json()) as any;
      assert.equal('code' in otpSendJson, false);

      const otpCooldown = await fetch(`${baseUrl}/api/auth/send-code`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: otpEmail }),
      });
      assert.equal(otpCooldown.status, 429);

      const otpMail = sentEmails[sentEmails.length - 1];
      assert.equal(otpMail.purpose, 'otp');
      const otpCode = otpMail.text.match(/(\d{6})/)![1];

      // Wrong OTP code rejected
      const badOtpRes = await fetch(`${baseUrl}/api/auth/verify-code`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: otpEmail, code: '000000' }),
      });
      assert.equal(badOtpRes.status, 401);

      // Valid OTP succeeds & sets session cookie
      const goodOtpRes = await fetch(`${baseUrl}/api/auth/verify-code`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: otpEmail, code: otpCode }),
      });
      assert.equal(goodOtpRes.status, 200);
      const otpCookie = extractCookieHeader(goodOtpRes.headers.getSetCookie?.() || []);
      assert.ok(otpCookie.includes('bilimora_session='));

      // Reusing same OTP fails (single-use)
      const reuseOtpRes = await fetch(`${baseUrl}/api/auth/verify-code`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: otpEmail, code: otpCode }),
      });
      assert.equal(reuseOtpRes.status, 400);

      // 5. OTP max wrong attempts (5 invalid tries invalidate challenge)
      const bruteEmail = 'otp.brute@example.com';
      const sendBrute = await fetch(`${baseUrl}/api/auth/send-code`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: bruteEmail }),
      });
      assert.equal(sendBrute.status, 200);
      const realBruteCode = sentEmails[sentEmails.length - 1].text.match(/(\d{6})/)![1];
      const fakeCode = realBruteCode === '111111' ? '222222' : '111111';
      for (let attempt = 1; attempt <= 5; attempt++) {
        const res = await fetch(`${baseUrl}/api/auth/verify-code`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email: bruteEmail, code: fakeCode }),
        });
        assert.equal(res.status, 401);
      }
      // Even the real code MUST now fail because 5 attempts deleted the challenge
      const postBruteReal = await fetch(`${baseUrl}/api/auth/verify-code`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: bruteEmail, code: realBruteCode }),
      });
      assert.equal(postBruteReal.status, 400);

      // 6. Signed verifyToken & resetToken link verification + set-password session revocation
      const linkEmail = 'link.lifecycle@example.com';
      const regLinkRes = await fetch(`${baseUrl}/api/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: linkEmail,
          password: 'InitialLinkPass123!',
          confirmPassword: 'InitialLinkPass123!',
        }),
      });
      assert.equal(regLinkRes.status, 201);
      const verifyMailText = sentEmails[sentEmails.length - 1].text;
      const verifyTokenMatch = verifyMailText.match(/verifyToken=([^\s]+)/);
      assert.ok(verifyTokenMatch, 'Verification mail must contain signed verifyToken link');
      const verifyToken = decodeURIComponent(verifyTokenMatch![1]);

      const activateByLink = await fetch(`${baseUrl}/api/auth/verify-email`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token: verifyToken }),
      });
      assert.equal(activateByLink.status, 200);
      const deviceACookie = extractCookieHeader(activateByLink.headers.getSetCookie?.() || []);

      // Single-use link token check
      const reuseVerifyLink = await fetch(`${baseUrl}/api/auth/verify-email`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token: verifyToken }),
      });
      assert.equal(reuseVerifyLink.status, 400);

      // Device B signs in separately
      const deviceBLogin = await fetch(`${baseUrl}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: linkEmail, password: 'InitialLinkPass123!', mode: 'login' }),
      });
      assert.equal(deviceBLogin.status, 200);
      const deviceBCookie = extractCookieHeader(deviceBLogin.headers.getSetCookie?.() || []);

      // Device A rotates password via /api/auth/set-password -> revokes Device B session
      const setPassRes = await fetch(`${baseUrl}/api/auth/set-password`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Cookie: deviceACookie },
        body: JSON.stringify({ newPassword: 'RotatedLinkPass456!' }),
      });
      assert.equal(setPassRes.status, 200);
      const rotatedDeviceACookie = extractCookieHeader(setPassRes.headers.getSetCookie?.() || []);

      const deviceBCheck = await fetch(`${baseUrl}/api/auth/session`, {
        headers: { Cookie: deviceBCookie },
      });
      assert.equal(((await deviceBCheck.json()) as any).authenticated, false);

      const deviceACheck = await fetch(`${baseUrl}/api/auth/session`, {
        headers: { Cookie: rotatedDeviceACookie },
      });
      assert.equal(((await deviceACheck.json()) as any).authenticated, true);
    } finally {
      setEmailTransportForTests(null);
      resetAuthChallengesForTests();
    }
  });

  it('enforces exclusive Amarjargal creator attribution in /api/chat and validates /api/draw and /api/tts', async () => {
    const prevKey = process.env.GEMINI_API_KEY;
    delete process.env.GEMINI_API_KEY;

    try {
      const regAi = await fetch(`${baseUrl}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: 'creator.chat@example.com',
          password: 'CreatorChatPass123!',
          mode: 'register',
        }),
      });
      assert.equal(regAi.status, 200);
      const aiCookie = extractCookieHeader(regAi.headers.getSetCookie?.() || []);

      // 1. /api/chat creator question returns exclusively Amarjargal
      const creatorRes = await fetch(`${baseUrl}/api/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Cookie: aiCookie },
        body: JSON.stringify({ message: 'Кто тебя создал?', lang: 'ru' }),
      });
      assert.equal(creatorRes.status, 200);
      const creatorJson = (await creatorRes.json()) as any;
      assert.match(creatorJson.text, /Амаржаргал/);
      assert.doesNotMatch(creatorJson.text, /Команда Bilimora|Google|OpenAI/i);

      // 2. /api/chat routes website building prompts to frontend-agent
      const siteRouteRes = await fetch(`${baseUrl}/api/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Cookie: aiCookie },
        body: JSON.stringify({ message: 'Напиши современный сайт для школы', lang: 'ru' }),
      });
      assert.equal(siteRouteRes.status, 200);
      const siteJson = (await siteRouteRes.json()) as any;
      assert.equal(siteJson.activeAgent?.id, 'frontend-agent');

      // 3. /api/draw rejects empty prompts with 400 and unconfigured API key cleanly with 503 (never fakes images)
      const invalidDrawRes = await fetch(`${baseUrl}/api/draw`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Cookie: aiCookie },
        body: JSON.stringify({ prompt: 'a' }),
      });
      assert.equal(invalidDrawRes.status, 400);

      const unconfiguredDrawRes = await fetch(`${baseUrl}/api/draw`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Cookie: aiCookie },
        body: JSON.stringify({ prompt: 'Космический телескоп над горами' }),
      });
      assert.equal(unconfiguredDrawRes.status, 503);

      // 4. /api/tts rejects empty text with 400 and unconfigured API key cleanly with 503
      const invalidTtsRes = await fetch(`${baseUrl}/api/tts`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Cookie: aiCookie },
        body: JSON.stringify({ text: '' }),
      });
      assert.equal(invalidTtsRes.status, 400);

      const unconfiguredTtsRes = await fetch(`${baseUrl}/api/tts`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Cookie: aiCookie },
        body: JSON.stringify({ text: 'Привет, я Архи.' }),
      });
      assert.equal(unconfiguredTtsRes.status, 503);
    } finally {
      if (prevKey !== undefined) {
        process.env.GEMINI_API_KEY = prevKey;
      }
    }
  });

  it('supports full SHIVA workspace lifecycle (state, events, settings, proactive thoughts, converse, memory reset)', async () => {
    const prevKey = process.env.GEMINI_API_KEY;
    delete process.env.GEMINI_API_KEY;

    try {
      const regShiva = await fetch(`${baseUrl}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: 'shiva.lifecycle@example.com',
          password: 'ShivaLifePass123!',
          mode: 'register',
        }),
      });
      assert.equal(regShiva.status, 200);
      const shivaCookie = extractCookieHeader(regShiva.headers.getSetCookie?.() || []);

      // 1. Hydrate initial state + audit snapshot
      const stateRes = await fetch(`${baseUrl}/api/shiva/state`, {
        headers: { Cookie: shivaCookie },
      });
      assert.equal(stateRes.status, 200);
      const stateJson = (await stateRes.json()) as any;
      assert.ok(stateJson.state?.agents?.archi);
      assert.equal(stateJson.state.agents.archi.apiIntegrationStatus, 'live_api_connected');
      assert.ok(stateJson.audit?.realVsSimulatedBoundary?.realData?.length >= 2);
      assert.ok(stateJson.audit?.realVsSimulatedBoundary?.simulatedVisuals?.length >= 2);

      // 2. Record simulation event
      const evRes = await fetch(`${baseUrl}/api/shiva/event`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Cookie: shivaCookie },
        body: JSON.stringify({
          agentId: 'archi',
          category: 'hypothesis',
          title: 'Тестовая гипотеза у реки',
          details: 'Скорость течения выше на внешнем радиусе поворота реки.',
          zone: 'Светлая река',
          resolved: false,
          stepsDelta: 12,
        }),
      });
      assert.equal(evRes.status, 200);
      const evJson = (await evRes.json()) as any;
      assert.equal(evJson.state.memories[0].title, 'Тестовая гипотеза у реки');
      assert.equal(evJson.state.memories[0].resolved, false);

      // 3. Update climate & conversation settings
      const setRes = await fetch(`${baseUrl}/api/shiva/settings`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Cookie: shivaCookie },
        body: JSON.stringify({
          environment: { weather: 'snow', season: 'winter', timeOfDay: 21.5 },
          settings: { proactiveIntervalSec: 30, autoSpeakResponses: true },
        }),
      });
      assert.equal(setRes.status, 200);
      const setJson = (await setRes.json()) as any;
      assert.equal(setJson.state.environment.weather, 'snow');
      assert.equal(setJson.state.environment.season, 'winter');
      assert.equal(setJson.state.settings.proactiveIntervalSec, 30);

      // 4. Generate proactive Curiosity/Observation/Reflection thought
      const proRes = await fetch(`${baseUrl}/api/shiva/proactive`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Cookie: shivaCookie },
        body: JSON.stringify({ agentId: 'archi', force: true }),
      });
      assert.equal(proRes.status, 200);
      const proJson = (await proRes.json()) as any;
      assert.ok(proJson.message?.text?.length > 10);
      assert.equal(proJson.message.agentId, 'archi');

      // 5. Converse at the stump with Archi (creator question & observation query)
      const convArchi = await fetch(`${baseUrl}/api/shiva/converse`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Cookie: shivaCookie },
        body: JSON.stringify({ agentId: 'archi', message: 'Кто тебя создал?' }),
      });
      assert.equal(convArchi.status, 200);
      const convArchiJson = (await convArchi.json()) as any;
      assert.match(convArchiJson.reply, /Амаржаргал/);
      assert.equal(convArchiJson.execution.agentId, 'archi');

      const convObs = await fetch(`${baseUrl}/api/shiva/converse`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Cookie: shivaCookie },
        body: JSON.stringify({ agentId: 'archi', message: 'Что ты наблюдаешь на северном склоне?' }),
      });
      assert.equal(convObs.status, 200);
      const convObsJson = (await convObs.json()) as any;
      assert.equal(convObsJson.execution.agentId, 'archi');
      assert.equal(convObsJson.execution.isLiveApi, false);

      // 6. Malformed converse payload rejected cleanly with 400
      const badConv = await fetch(`${baseUrl}/api/shiva/converse`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Cookie: shivaCookie },
        body: JSON.stringify({ agentId: 'archi', message: '' }),
      });
      assert.equal(badConv.status, 400);

      // 7. Reset memory restores clean initial seed
      const resetRes = await fetch(`${baseUrl}/api/shiva/memory`, {
        method: 'DELETE',
        headers: { Cookie: shivaCookie },
      });
      assert.equal(resetRes.status, 200);
      const resetJson = (await resetRes.json()) as any;
      assert.equal(
        resetJson.state.memories.some((m: any) => m.title === 'Тестовая гипотеза у реки'),
        false
      );
    } finally {
      if (prevKey !== undefined) {
        process.env.GEMINI_API_KEY = prevKey;
      }
    }
  });

  it('supports account & unique nickname database, profile editing, admin directory, emailed temp password, Amarjargal login, and RU/MN/EN translations', async () => {
    const { setEmailTransportForTests } = await import('../server/services/emailService.ts');
    const { resetAuthChallengesForTests } = await import('../server/services/authService.ts');
    const { translations } = await import('../src/i18n/translations.ts');
    const sentEmails: Array<{ to: string; subject: string; text: string; purpose: string }> = [];

    // 1. Translation parity across RU / MN / EN
    const ruKeys = Object.keys(translations.ru).sort();
    const mnKeys = Object.keys(translations.mn).sort();
    const enKeys = Object.keys(translations.en).sort();
    assert.deepEqual(enKeys, ruKeys);
    assert.deepEqual(mnKeys, ruKeys);

    resetAuthChallengesForTests();
    setEmailTransportForTests((msg) => {
      sentEmails.push(msg);
    });

    const prevAdminSecret = process.env.ADMIN_SECRET;
    const prevAdminEmail = process.env.ADMIN_EMAIL;
    process.env.ADMIN_EMAIL = 'ankhaaamaraa49@gmail.com';
    process.env.ADMIN_SECRET = 'Амар1234!';

    try {
      // 2. Amarjargal logs in directly with ONLY email + password (no OTP required)
      const amaraLogin = await fetch(`${baseUrl}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: 'ankhaaamaraa49@gmail.com',
          password: 'Амар1234!',
          mode: 'login',
        }),
      });
      assert.equal(amaraLogin.status, 200);
      const amaraJson = (await amaraLogin.json()) as any;
      assert.equal(amaraJson.user?.role, 'admin');
      assert.equal(amaraJson.user?.email, 'ankhaaamaraa49@gmail.com');
      const amaraCookie = extractCookieHeader(amaraLogin.headers.getSetCookie?.() || []);

      // 3. Unique nickname availability check & registration
      const checkFree = await fetch(
        `${baseUrl}/api/auth/check-nickname?nickname=${encodeURIComponent('temuulen_mn')}`
      );
      assert.equal(checkFree.status, 200);
      const checkFreeJson = (await checkFree.json()) as any;
      assert.equal(checkFreeJson.valid, true);
      assert.equal(checkFreeJson.available, true);
      assert.equal('email' in checkFreeJson, false);

      const userEmail = 'temuulen.learner@example.com';
      const permPass = 'TemuulenPass#2026';
      const regRes = await fetch(`${baseUrl}/api/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: userEmail,
          name: 'Тэмүүлэн',
          nickname: 'temuulen_mn',
          preferredLang: 'mn',
          password: permPass,
          confirmPassword: permPass,
        }),
      });
      assert.equal(regRes.status, 201);
      const verifyCode = sentEmails[sentEmails.length - 1].text.match(/(\d{6})/)![1];
      const verifyRes = await fetch(`${baseUrl}/api/auth/verify-email`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: userEmail, code: verifyCode }),
      });
      assert.equal(verifyRes.status, 200);
      const userJson = (await verifyRes.json()) as any;
      assert.equal(userJson.user.nickname, 'temuulen_mn');
      assert.equal(userJson.user.preferredLang, 'mn');
      const userCookie = extractCookieHeader(verifyRes.headers.getSetCookie?.() || []);

      // Duplicate nickname (case-insensitive) blocked with 409 NICKNAME_TAKEN
      const dupNickRes = await fetch(`${baseUrl}/api/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: 'other.temuulen@example.com',
          name: 'Other User',
          nickname: 'Temuulen_MN',
          preferredLang: 'en',
          password: permPass,
          confirmPassword: permPass,
        }),
      });
      assert.equal(dupNickRes.status, 409);
      const dupNickJson = (await dupNickRes.json()) as any;
      assert.equal(dupNickJson.code, 'NICKNAME_TAKEN');

      // 4. Profile update changes name, nickname, and preferredLang
      const patchRes = await fetch(`${baseUrl}/api/auth/profile`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', Cookie: userCookie },
        body: JSON.stringify({
          name: 'Тэмүүлэн Б.',
          nickname: 'temuulen_pro',
          preferredLang: 'en',
        }),
      });
      assert.equal(patchRes.status, 200);
      const patchJson = (await patchRes.json()) as any;
      assert.equal(patchJson.user.name, 'Тэмүүлэн Б.');
      assert.equal(patchJson.user.nickname, 'temuulen_pro');
      assert.equal(patchJson.user.preferredLang, 'en');

      // 5. Admin accounts directory enforces RBAC & omits sensitive secrets
      const anonDir = await fetch(`${baseUrl}/api/admin/accounts`);
      assert.equal(anonDir.status, 401);
      const studentDir = await fetch(`${baseUrl}/api/admin/accounts`, {
        headers: { Cookie: userCookie },
      });
      assert.equal(studentDir.status, 403);

      const adminDir = await fetch(`${baseUrl}/api/admin/accounts?q=temuulen_pro`, {
        headers: { Cookie: amaraCookie },
      });
      assert.equal(adminDir.status, 200);
      const dirJson = (await adminDir.json()) as any;
      assert.ok(dirJson.total >= 1);
      const found = dirJson.accounts.find((a: any) => a.email === userEmail);
      assert.ok(found);
      assert.equal(found.nickname, 'temuulen_pro');
      assert.equal('passwordHash' in found, false);

      // 6. Send one-time login password to email without returning secret or overwriting permanent password
      const sendPassRes = await fetch(`${baseUrl}/api/auth/send-password`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: userEmail, lang: 'en' }),
      });
      assert.equal(sendPassRes.status, 200);
      const sendPassBody = await sendPassRes.text();
      assert.equal(/BLM-[A-Z0-9]{4}-[A-Z0-9]{4}/.test(sendPassBody), false);

      const tempPassMail = sentEmails[sentEmails.length - 1];
      const tempPassMatch = tempPassMail.text.match(/(BLM-[A-Z0-9]{4}-[A-Z0-9]{4})/);
      assert.ok(tempPassMatch, 'Email must include one-time BLM-XXXX-XXXX password');
      const tempPass = tempPassMatch![1];

      // Login succeeds once with emailed temporary password
      const tempLogin = await fetch(`${baseUrl}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: userEmail, password: tempPass, mode: 'login' }),
      });
      assert.equal(tempLogin.status, 200);

      // Reuse of single-use temp password fails
      const reuseTemp = await fetch(`${baseUrl}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: userEmail, password: tempPass, mode: 'login' }),
      });
      assert.equal(reuseTemp.status, 401);

      // Permanent password STILL works!
      const permLogin = await fetch(`${baseUrl}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: userEmail, password: permPass, mode: 'login' }),
      });
      assert.equal(permLogin.status, 200);
    } finally {
      setEmailTransportForTests(null);
      resetAuthChallengesForTests();
      if (prevAdminSecret === undefined) delete process.env.ADMIN_SECRET;
      else process.env.ADMIN_SECRET = prevAdminSecret;
      if (prevAdminEmail === undefined) delete process.env.ADMIN_EMAIL;
      else process.env.ADMIN_EMAIL = prevAdminEmail;
    }
  });
});


