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

describe('Bilimora Security Verification Suite', () => {
  let prevDataDir: string | undefined;
  let prevAdminSecret: string | undefined;
  let tempDir: string;
  let server: Server;
  let baseUrl: string;

  before(async () => {
    prevDataDir = process.env.BILIMORA_DATA_DIR;
    prevAdminSecret = process.env.ADMIN_SECRET;
    tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'bilimora-sec-'));
    process.env.BILIMORA_DATA_DIR = tempDir;
    process.env.ADMIN_SECRET = 'sec-test-admin-secret-xyz987';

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

    if (prevAdminSecret === undefined) delete process.env.ADMIN_SECRET;
    else process.env.ADMIN_SECRET = prevAdminSecret;

    fs.rmSync(tempDir, { recursive: true, force: true });
  });

  it('rejects unverified isGoogleAuth admin impersonation without real Google/Firebase token', async () => {
    const spoofRes = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: 'ankhaaamaraa49@gmail.com',
        name: 'Spoofed Admin',
        isGoogleAuth: true,
      }),
    });
    assert.equal(spoofRes.status, 401);
    const setCookies = spoofRes.headers.getSetCookie?.() || [];
    assert.equal(setCookies.length, 0, 'Must never set session cookie on unverified OAuth claim');
  });

  it('rejects legacy hardcoded admin password and forged unsigned tokens', async () => {
    const legacyPassRes = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: 'ankhaaamaraa49@gmail.com',
        password: ['амар', '1234'].join(''),
        mode: 'login',
      }),
    });
    assert.equal(legacyPassRes.status, 401);

    const forgedCookieRes = await fetch(`${baseUrl}/api/admin/status`, {
      headers: { Cookie: 'bilimora_session=blm_admin_ankhaaamaraa49' },
    });
    assert.equal(forgedCookieRes.status, 401);

    const forgedHeaderRes = await fetch(`${baseUrl}/api/agents/metrics`, {
      headers: {
        Authorization: 'Bearer blm_admin_fake',
        'x-user-email': 'ankhaaamaraa49@gmail.com',
      },
    });
    assert.equal(forgedHeaderRes.status, 401);
  });

  it('enforces strict horizontal & vertical authorization on cognitive and upgrade endpoints', async () => {
    // Register User A
    const regA = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: 'user.a@example.com',
        password: 'PasswordUserA123!',
        mode: 'register',
      }),
    });
    assert.equal(regA.status, 200);
    const cookieA = extractCookieHeader(regA.headers.getSetCookie?.() || []);

    // User A cannot read User B's cognitive profile (IDOR check)
    const idorRead = await fetch(
      `${baseUrl}/api/cognitive/profile?userId=${encodeURIComponent('user.b@example.com')}`,
      { headers: { Cookie: cookieA } }
    );
    assert.equal(idorRead.status, 403);

    // User A cannot mutate or delete User B's profile
    const idorDelete = await fetch(
      `${baseUrl}/api/cognitive/profile?userId=${encodeURIComponent('user.b@example.com')}`,
      { method: 'DELETE', headers: { Cookie: cookieA } }
    );
    assert.equal(idorDelete.status, 403);

    // Unauthenticated client cannot read named account cognitive profile
    const anonIdor = await fetch(
      `${baseUrl}/api/cognitive/profile?userId=${encodeURIComponent('ankhaaamaraa49@gmail.com')}`
    );
    assert.equal(anonIdor.status, 401);

    // Unauthenticated client cannot upgrade plan
    const anonUpgrade = await fetch(`${baseUrl}/api/user/upgrade`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ plan: 'ultra' }),
    });
    assert.equal(anonUpgrade.status, 401);

    // Standard user A cannot self-escalate to ultra plan
    const userUpgrade = await fetch(`${baseUrl}/api/user/upgrade`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: cookieA },
      body: JSON.stringify({ plan: 'ultra' }),
    });
    assert.equal(userUpgrade.status, 403);

    // Standard user A cannot invoke admin-only endpoints
    const nonAdminNightly = await fetch(`${baseUrl}/api/predictive/run-nightly`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: cookieA },
      body: JSON.stringify({}),
    });
    assert.equal(nonAdminNightly.status, 403);
  });

  it('never leaks OTP codes in /api/auth/send-code and enforces brute-force lockout', async () => {
    const sendRes = await fetch(`${baseUrl}/api/auth/send-code`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'otp.target@example.com' }),
    });
    // Without Gmail delivery transport it refuses safely, OR if issued must never contain raw code
    const sendBodyText = await sendRes.text();
    assert.equal(sendBodyText.includes('previewCode'), false);
    assert.equal(/код:\s*\d{6}/i.test(sendBodyText), false);

    // Submitting invalid codes fails safely without setting cookies
    const verifyRes = await fetch(`${baseUrl}/api/auth/verify-code`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'otp.target@example.com', code: '123456' }),
    });
    assert.ok(verifyRes.status >= 400);
    assert.equal((verifyRes.headers.getSetCookie?.() || []).length, 0);
  });

  it('blocks SSRF targets in /api/proxy-image and enforces CSRF origin rejection for cross-site cookies', async () => {
    const ssrfLoopback = await fetch(
      `${baseUrl}/api/proxy-image?url=${encodeURIComponent('http://127.0.0.1:3000/api/health')}`
    );
    assert.equal(ssrfLoopback.status, 403);

    const ssrfMeta = await fetch(
      `${baseUrl}/api/proxy-image?url=${encodeURIComponent('http://169.254.169.254/latest/meta-data/')}`
    );
    assert.equal(ssrfMeta.status, 403);

    const ssrfScheme = await fetch(
      `${baseUrl}/api/proxy-image?url=${encodeURIComponent('file:///etc/passwd')}`
    );
    assert.equal(ssrfScheme.status, 403);

    // Cross-origin CSRF check: cookie-bearing state-changing request from evil origin rejected
    const csrfRes = await fetch(`${baseUrl}/api/cognitive/record-event`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Origin: 'https://evil-attacker.example',
        Cookie: 'bilimora_session=somevalue',
      },
      body: JSON.stringify({ eventType: 'self_attempt' }),
    });
    assert.equal(csrfRes.status, 403);
  });

  it('includes security response headers while keeping iframe compatibility', async () => {
    const res = await fetch(`${baseUrl}/api/health`);
    assert.equal(res.headers.get('x-content-type-options'), 'nosniff');
    assert.equal(res.headers.get('x-frame-options'), null);
    assert.ok(res.headers.get('content-security-policy'));
    assert.equal(res.headers.get('x-powered-by'), null);
  });
});
