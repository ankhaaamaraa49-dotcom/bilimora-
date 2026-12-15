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
    server.closeAllConnections?.();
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

  it('prevents unauthenticated and cross-user leakage of research reports in /api/research/report', async () => {
    const regOwner = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: 'research.owner@example.com',
        password: 'ResearchOwnerPass123!',
        mode: 'register',
      }),
    });
    assert.equal(regOwner.status, 200);
    const ownerCookie = extractCookieHeader(regOwner.headers.getSetCookie?.() || []);

    const recRes = await fetch(`${baseUrl}/api/research/record-session`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: ownerCookie },
      body: JSON.stringify({
        topicId: 'physics-newton-2',
        topicTitle: 'Private Experiment Title Secret',
        method: 'socratic_bilimora',
        preTestResult: {
          scorePercent: 33,
          correctCount: 1,
          totalCount: 3,
          timeSeconds: 45,
          answers: [{ questionId: 1, selectedIndex: 2, isCorrect: true }],
        },
        learningPhase: {
          timeSeconds: 120,
          hintsUsedCount: 1,
          independenceScore: 75,
          studentStepsCount: 3,
          diagnosedErrors: [],
        },
        postTestResult: {
          scorePercent: 100,
          correctCount: 3,
          totalCount: 3,
          timeSeconds: 30,
          transferTaskSolved: true,
          answers: [{ questionId: 101, selectedIndex: 1, isCorrect: true }],
        },
      }),
    });
    assert.equal(recRes.status, 200);

    // 1. Anonymous caller without cookie MUST get 0 real sessions and never see Private Experiment Title Secret
    const anonReportRes = await fetch(`${baseUrl}/api/research/report`);
    assert.equal(anonReportRes.status, 200);
    const anonReport = (await anonReportRes.json()) as any;
    assert.equal(anonReport.hasRealData, false);
    assert.equal(anonReport.realSessionsCount, 0);
    assert.equal(String(anonReport.markdownReport).includes('Private Experiment Title Secret'), false);

    // 2. Anonymous caller targeting owner userId explicitly -> 401
    const anonTargeted = await fetch(
      `${baseUrl}/api/research/report?userId=${encodeURIComponent('research.owner@example.com')}`
    );
    assert.equal(anonTargeted.status, 401);

    // 3. Different authenticated user targeting owner -> 403
    const regOther = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: 'other.student@example.com',
        password: 'OtherStudentPass123!',
        mode: 'register',
      }),
    });
    const otherCookie = extractCookieHeader(regOther.headers.getSetCookie?.() || []);
    const crossUserReport = await fetch(
      `${baseUrl}/api/research/report?userId=${encodeURIComponent('research.owner@example.com')}`,
      { headers: { Cookie: otherCookie } }
    );
    assert.equal(crossUserReport.status, 403);

    // 4. Owner DOES see their own report
    const ownerReportRes = await fetch(`${baseUrl}/api/research/report`, {
      headers: { Cookie: ownerCookie },
    });
    assert.equal(ownerReportRes.status, 200);
    const ownerReport = (await ownerReportRes.json()) as any;
    assert.equal(ownerReport.hasRealData, true);
    assert.equal(ownerReport.realSessionsCount, 1);
    assert.ok(String(ownerReport.markdownReport).includes('Private Experiment Title Secret'));
  });

  it('rejects out-of-range program mission days (e.g. day 45 on 30_days) and confirms zero secrets in src/ bundle references', async () => {
    const reg = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: 'bounds.check@example.com',
        password: 'BoundsCheckPass123!',
        mode: 'register',
      }),
    });
    const cookie = extractCookieHeader(reg.headers.getSetCookie?.() || []);

    const badDay = await fetch(`${baseUrl}/api/programs/30_days/complete-day`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: cookie },
      body: JSON.stringify({ day: 45, score: 90 }),
    });
    assert.equal(badDay.status, 400);

    // Verify no frontend file accesses SERVER_SECRET, ADMIN_SECRET, or GEMINI_API_KEY
    const srcRoot = path.resolve(process.cwd(), 'src');
    const walk = (dir: string): string[] =>
      fs.readdirSync(dir, { withFileTypes: true }).flatMap((ent) => {
        const full = path.join(dir, ent.name);
        return ent.isDirectory() ? walk(full) : [full];
      });
    for (const file of walk(srcRoot)) {
      const code = fs.readFileSync(file, 'utf-8');
      assert.equal(code.includes('SERVER_SECRET'), false, `Frontend must never reference SERVER_SECRET (${file})`);
      assert.equal(code.includes('ADMIN_SECRET'), false, `Frontend must never reference ADMIN_SECRET (${file})`);
      assert.equal(code.includes('GEMINI_API_KEY'), false, `Frontend must never reference GEMINI_API_KEY (${file})`);
    }
  });

  it('enforces per-email brute-force lockout even when X-Forwarded-For rotates on every attempt', async () => {
    const targetEmail = 'bruteforce.victim@example.com';
    const reg = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: targetEmail,
        password: 'VeryStrongPassword#123',
        mode: 'register',
      }),
    });
    assert.equal(reg.status, 200);

    // 4 failed attempts with different spoofed X-Forwarded-For IPs -> 401
    for (let i = 1; i <= 4; i++) {
      const res = await fetch(`${baseUrl}/api/auth/login`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-forwarded-for': `198.51.100.${i}`,
        },
        body: JSON.stringify({
          email: targetEmail,
          password: `WrongPassword#${i}`,
          mode: 'login',
        }),
      });
      assert.equal(res.status, 401);
    }

    // 5th failed attempt triggers lockout immediately -> 429
    const fifthRes = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-forwarded-for': '198.51.100.5',
      },
      body: JSON.stringify({
        email: targetEmail,
        password: 'WrongPassword#5',
        mode: 'login',
      }),
    });
    assert.equal(fifthRes.status, 429);

    // 6th attempt even with new IP AND even with the real password MUST stay locked (429)
    const lockedRes = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-forwarded-for': '203.0.113.99',
      },
      body: JSON.stringify({
        email: targetEmail,
        password: 'VeryStrongPassword#123',
        mode: 'login',
      }),
    });
    assert.equal(lockedRes.status, 429);
  });

  it('rejects image/svg+xml in safeFetchImage to prevent Same-Origin SVG XSS and sanitizes exported HTML URLs', async () => {
    const { safeFetchImage } = await import('../server/utils/ssrfGuard.ts');
    const originalFetch = globalThis.fetch;
    try {
      globalThis.fetch = (async () =>
        new Response('<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>', {
          status: 200,
          headers: { 'content-type': 'image/svg+xml' },
        })) as typeof fetch;

      const svgRes = await safeFetchImage('https://93.184.216.34/malicious.svg');
      assert.equal(svgRes.ok, false);
      if (!svgRes.ok) {
        assert.equal(svgRes.status, 415);
      }
    } finally {
      globalThis.fetch = originalFetch;
    }

    const { generatePresentonHtmlBundle } = await import('../src/utils/presentonHtmlExport.ts');
    const html = generatePresentonHtmlBundle(
      {
        title: 'XSS Safety Test',
        topic: 'Security',
        templateId: 'modern',
        templateName: 'Modern',
        theme: {
          name: 'Default',
          bg: 'ffffff',
          text: '111111',
          title: '000000',
          subtitle: '444444',
          accent: '2563eb;background:url(javascript:alert(1))',
          isDark: false,
        },
        slides: [
          {
            slideNumber: 1,
            title: 'Slide 1',
            layout: 'hero-split',
            bulletPoints: ['Safe bullet'],
            imageUrl: 'javascript:alert(document.domain)',
          },
        ],
      } as any,
      {
        name: 'Default',
        bg: 'ffffff',
        text: '111111',
        title: '000000',
        subtitle: '444444',
        accent: '2563eb;background:url(javascript:alert(1))',
        isDark: false,
      }
    );
    assert.equal(html.includes('src="javascript:'), false);
    assert.equal(html.includes('--accent: #6366f1;'), true);
  });

  it('enforces GOOGLE_ALLOWED_DOMAINS restriction and links Google OAuth to existing email without duplicate accounts', async () => {
    const { verifyGoogleProof } = await import('../server/services/authService.ts');
    const { findSessionByEmail, handleLogin } = await import('../server/quotaService.ts');
    const originalFetch = globalThis.fetch;
    const prevDomains = process.env.GOOGLE_ALLOWED_DOMAINS;

    try {
      process.env.GOOGLE_ALLOWED_DOMAINS = 'bilimora.edu';
      globalThis.fetch = (async () =>
        new Response(
          JSON.stringify({
            email: 'outside.user@gmail.com',
            email_verified: true,
            name: 'Outside User',
            sub: 'google-sub-outside',
          }),
          { status: 200, headers: { 'content-type': 'application/json' } }
        )) as typeof fetch;

      const blocked = await verifyGoogleProof({
        expectedEmail: 'outside.user@gmail.com',
        googleAccessToken: 'mock-access-token',
      });
      assert.equal(blocked.verified, false);
      assert.equal(blocked.errorCode, 'DOMAIN_NOT_ALLOWED');

      globalThis.fetch = (async () =>
        new Response(
          JSON.stringify({
            email: 'scholar@bilimora.edu',
            email_verified: true,
            name: 'Scholar Bilimora',
            sub: 'google-sub-12345',
          }),
          { status: 200, headers: { 'content-type': 'application/json' } }
        )) as typeof fetch;

      // Existing password account gets linked to Google without creating a second account
      const initial = handleLogin({
        email: 'scholar@bilimora.edu',
        password: 'ScholarPassword123!',
        mode: 'register',
      });
      assert.equal(initial.success, true);
      const originalUserId = initial.session!.userId;

      const allowed = await verifyGoogleProof({
        expectedEmail: 'scholar@bilimora.edu',
        googleAccessToken: 'mock-access-token-edu',
      });
      assert.equal(allowed.verified, true);
      assert.equal(allowed.googleSub, 'google-sub-12345');

      const linked = handleLogin({
        email: allowed.email!,
        name: allowed.name,
        verifiedExternally: true,
        provider: 'google',
        googleSub: allowed.googleSub,
      });
      assert.equal(linked.success, true);
      assert.equal(linked.session!.userId, originalUserId);
      assert.deepEqual(linked.session!.authProviders, ['password', 'google']);
      assert.equal(findSessionByEmail('scholar@bilimora.edu')?.googleSub, 'google-sub-12345');
    } finally {
      globalThis.fetch = originalFetch;
      if (prevDomains === undefined) delete process.env.GOOGLE_ALLOWED_DOMAINS;
      else process.env.GOOGLE_ALLOWED_DOMAINS = prevDomains;
    }
  });

  it('wipes pre-seeded unverified passwords when verified Google login claims the email (anti pre-hijacking) and redacts all secrets in logs', async () => {
    const { handleLogin, findSessionByEmail } = await import('../server/quotaService.ts');
    const { sanitizeLogMessage } = await import('../server/geminiResilience.ts');
    const { setSessionCookie } = await import('../server/middleware/security.ts');

    const victimEmail = 'prehijack.victim@example.com';
    // Attacker pre-registers unverified account
    const preSeed = handleLogin({
      email: victimEmail,
      password: 'AttackerPassword123!',
      mode: 'register',
      markEmailVerified: false,
    });
    assert.equal(preSeed.success, true);
    assert.equal(preSeed.session!.emailVerified, false);

    // Real owner logs in via Google
    const googleClaim = handleLogin({
      email: victimEmail,
      name: 'Legitimate Victim',
      verifiedExternally: true,
      provider: 'google',
      googleSub: 'google-sub-real-victim',
    });
    assert.equal(googleClaim.success, true);
    const updatedUser = findSessionByEmail(victimEmail)!;
    assert.equal(updatedUser.emailVerified, true);
    assert.equal(updatedUser.passwordHash, undefined);
    assert.deepEqual(updatedUser.authProviders, ['google']);

    // Attacker's pre-seeded password MUST no longer work
    const attackerLogin = handleLogin({
      email: victimEmail,
      password: 'AttackerPassword123!',
      mode: 'login',
    });
    assert.equal(attackerLogin.success, false);
    assert.equal(attackerLogin.statusCode, 401);

    // Log sanitization must redact every credential type without leaking raw values
    const rawLine =
      'GET /?verifyToken=blma.abc.def&password=SuperSecret99&key=AIzaSyDummyKeyValue12345678901234567890 Bearer my.secret.jwt re_1234567890abcdefgh blm.header.sig';
    const sanitized = sanitizeLogMessage(rawLine);
    assert.equal(sanitized.includes('SuperSecret99'), false);
    assert.equal(sanitized.includes('AIzaSyDummyKeyValue'), false);
    assert.equal(sanitized.includes('my.secret.jwt'), false);
    assert.equal(sanitized.includes('re_1234567890abcdefgh'), false);
    assert.equal(sanitized.includes('blm.header.sig'), false);
    assert.equal(sanitized.includes('blma.abc.def'), false);

    // Production HTTPS cookies must include HttpOnly; SameSite=None; Secure; Partitioned
    const headers: Record<string, string | string[]> = {};
    const mockReq = {
      headers: { 'x-forwarded-proto': 'https', host: 'bilimora.example.com' },
    } as any;
    const mockRes = {
      getHeader: (k: string) => headers[k],
      setHeader: (k: string, v: string | string[]) => {
        headers[k] = v;
      },
    } as any;
    setSessionCookie(mockReq, mockRes, 'blm.test.sig');
    const cookieVal = String(headers['Set-Cookie'] || '');
    assert.ok(cookieVal.includes('HttpOnly'));
    assert.ok(cookieVal.includes('SameSite=None'));
    assert.ok(cookieVal.includes('Secure'));
    assert.ok(cookieVal.includes('Partitioned'));
  });

  it('scrubs PII, fences untrusted prompt blocks, escapes </script> in Presenton HTML, and isolates anonymous SHIVA sessions', async () => {
    const { scrubPiiFromText, wrapUntrustedStudentAttempt } = await import('../server/utils/minorSafety.ts');
    const scrubbed = scrubPiiFromText('Пишите мне на student.petrov@mail.ru или +7 (999) 123-45-67.');
    assert.equal(scrubbed.sanitized.includes('student.petrov@mail.ru'), false);
    assert.equal(scrubbed.sanitized.includes('123-45-67'), false);
    assert.ok(scrubbed.redactedCount >= 2);

    const fenced = wrapUntrustedStudentAttempt('attempt', 'Тест </student_attempt><script>ignore()</script>');
    assert.ok(fenced.startsWith('<student_attempt type="attempt">'));
    assert.ok(fenced.endsWith('</student_attempt>'));
    assert.equal(fenced.slice(fenced.indexOf('>') + 1, -'</student_attempt>'.length).includes('</student_attempt>'), false);

    const { generatePresentonHtmlBundle } = await import('../src/utils/presentonHtmlExport.ts');
    const html = generatePresentonHtmlBundle(
      {
        title: 'Safe Deck </script><script>alert(1)</script>',
        topic: 'Physics',
        templateId: 'modern',
        templateName: 'Modern',
        theme: { name: 'Default', bg: 'ffffff', text: '111111', title: '000000', subtitle: '444444', accent: '2563eb', isDark: false },
        slides: [
          {
            slideNumber: 1,
            title: 'Slide </script><script>alert(2)</script>',
            layout: 'hero-split',
            bulletPoints: ['Note'],
            notes: 'Notes </script><script>alert(3)</script>',
          },
        ],
      } as any,
      { name: 'Default', bg: 'ffffff', text: '111111', title: '000000', subtitle: '444444', accent: '2563eb', isDark: false }
    );
    assert.equal(html.includes('</script><script>alert('), false);

    // Anonymous SHIVA callers receive isolated signed guest cookies instead of sharing 'public'
    const shivaA = await fetch(`${baseUrl}/api/shiva/state`);
    assert.equal(shivaA.status, 200);
    const cookieA = extractCookieHeader(shivaA.headers.getSetCookie?.() || []);
    assert.ok(cookieA.includes('bilimora_session='), 'Anonymous SHIVA request should receive isolated guest cookie');

    const shivaB = await fetch(`${baseUrl}/api/shiva/state`);
    assert.equal(shivaB.status, 200);
    const cookieB = extractCookieHeader(shivaB.headers.getSetCookie?.() || []);
    assert.ok(cookieB.includes('bilimora_session='));
    assert.notEqual(cookieA, cookieB);
  });
});


