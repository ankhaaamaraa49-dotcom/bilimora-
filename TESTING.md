# Testing Guide

Bilimora uses the native Node.js test runner executed via `tsx --test` with real assertions and ephemeral Express servers — zero mocked database assertions or no-op placeholders.

## Running Tests

```bash
npm test
```

Executes four suites across 27 tests:

1. `server/cognitiveService.test.ts` (9 tests)
   - Key normalization, 10 cognitive skills & 7 Error DNA initialization
   - `HumanFirstMetrics` autonomy ratio calculations
   - `self_attempt`, `reverse_learning`, `transfer_attempt`, and SM-2 Knowledge Decay progression
   - Knowledge Graph prerequisite/unlock referential integrity
   - ARCHI identity block and 101 AI agent division/router resolution

2. `tests/unit.test.ts` (7 tests)
   - `scrypt` randomized-salt hashing & verification
   - HMAC-SHA256 session token signing, tampering rejection, expiration rejection, legacy unsigned token rejection
   - CSPRNG 6-digit OTP generation & HMAC digest verification
   - `ADMIN_SECRET` timing-safe validation without hardcoded fallbacks
   - SSRF IPv4/IPv6 CIDR blocking (`localhost`, RFC1918, `169.254.169.254`, `::1`, `::ffff:127.0.0.1`, `file://`, URL credentials)
   - `atomicStore` backup rotation & corrupted JSON recovery
   - ARCHI agent contract bounds, unclosed `$$` KaTeX repair, and `AGENT_LOOP_GUARD` depth rejection

3. `tests/integration.test.ts` (5 tests)
   - Live Express HTTP lifecycle (`/api/health`, `/healthz`)
   - User registration, `HttpOnly` cookie session flow, `/api/auth/session`, `/api/user/export`, `/api/auth/logout`
   - Cognitive profile GET/PUT/record-event/decay-review/DELETE persistence
   - 101-agent catalog, predictive cache L1/L2 query, research batteries
   - Zod `400 VALIDATION_ERROR` responses

4. `tests/security.test.ts` (6 tests)
   - Unverified `isGoogleAuth` admin impersonation rejected (`401`, no cookies)
   - Forged unsigned cookies/headers and legacy credentials rejected (`401`)
   - Horizontal IDOR & vertical privilege escalation checks (`401`/`403`)
   - OTP code non-disclosure & invalid code rejection
   - SSRF endpoint rejection (`403`) & cross-origin CSRF rejection (`403`)
   - Response security headers (`X-Content-Type-Options`, `Content-Security-Policy`, iFrame compatibility)

## Store Isolation

Every test suite creates a unique temporary `BILIMORA_DATA_DIR` in `before()` and deletes it in `after()`, leaving root `.server_*.json` live stores completely untouched.
