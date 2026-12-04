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

    const queryRes = await fetch(`${baseUrl}/api/predictive/query`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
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
    const res = await fetch(`${baseUrl}/api/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ message: '' }),
    });
    assert.equal(res.status, 400);
    const err = (await res.json()) as any;
    assert.equal(err.code, 'VALIDATION_ERROR');
  });
});
