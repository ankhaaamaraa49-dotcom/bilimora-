# Security Summary

Bilimora underwent a full-stack security and engineering upgrade across authentication, authorization, input validation, SSRF defense, CSRF/CORS boundaries, cryptographic storage, multi-agent orchestration, and frontend client hardening.

### Critical Risks Resolved
1. **Hardcoded Admin Secret & Weak Password Handling:** Removed all hardcoded admin credentials from code and `.env.example`. Replaced plaintext/weak handling with salted `scrypt` password hashing (`crypto.scryptSync` + `crypto.timingSafeEqual`) and environment-driven `ADMIN_SECRET` verification.
2. **Unverified OAuth Claims & Forged Tokens:** `POST /api/auth/login` now verifies Firebase `idToken` (`accounts:lookup`) and Google Workspace `x-google-token` (`oauth2/v3/userinfo`) server-side before trusting Google sign-in identity. Session tokens are stateless HMAC-SHA256 signed envelopes (`blm.<payload>.<signature>`) delivered primarily via `HttpOnly` `SameSite` cookies; legacy unsigned tokens (`blm_usr_*`, `blm_admin_*`) and spoofable `x-user-email` identity headers are rejected.
3. **Horizontal & Vertical Access Control (IDOR & Privilege Escalation):** Added strict ownership resolution (`resolveScopedCognitiveUser`) across all `/api/cognitive/*` and `/api/research/sessions` endpoints, isolating unauthenticated guests with signed per-browser guest identifiers (`g_<hex>`). Plan upgrades (`POST /api/user/upgrade`), `/api/admin/status`, `/api/agents/metrics`, and `/api/predictive/run-nightly` strictly require an authenticated `admin` session.
4. **OTP Exposure:** Verification codes use CSPRNG (`crypto.randomInt`) + HMAC digests with a 5-attempt lockout and are never returned in HTTP JSON responses.
5. **Server-Side Request Forgery (SSRF):** `/api/proxy-image` now validates schemes (`http`/`https`), strips credentials, blocks internal hostnames, performs pre-connection DNS resolution with IPv4/IPv6 private/loopback/CGNAT/link-local/metadata/IPv4-mapped checks, manually re-validates up to 3 redirects, enforces `image/*` MIME types, and caps payload size at 5 MB and 8 seconds.
6. **Backend Route Duplication & Error Leakage:** Consolidated Vite dev API middleware and production server routes onto one shared Express application (`createApiApp()` in `server/app.ts`) with Zod request validation, sliding-window rate limits, CSRF origin checks, security headers, and sanitized `globalErrorHandler`.
7. **Frontend Session & Stability Hardening:** Removed auth tokens and admin email shortcuts from `localStorage`, switched API requests to cookie-backed `credentials: 'include'` (`apiFetch`), added root `<ErrorBoundary>`, set KaTeX `trust: false`, and fixed React Hooks rule issues and cognitive auto-mirror fetch loops.

## PoC Verification

All checks below executed against the unified Express API (`createApiApp()`), isolated temporary stores (`BILIMORA_DATA_DIR`), and the live server on port `3000`:

| Check | Target | Verified Result |
|---|---|---|
| OAuth Admin Impersonation | `POST /api/auth/login` (`ankhaaamaraa49@gmail.com`, `isGoogleAuth: true`, no token) | Rejected with **HTTP 401**, zero cookies issued |
| Forged / Legacy Token Rejection | `GET /api/admin/status`, `GET /api/agents/metrics` with `blm_admin_fake` & `x-user-email` | Rejected with **HTTP 401** |
| Horizontal IDOR Guard | User A querying `GET /api/cognitive/profile?userId=user.b@example.com` | Rejected with **HTTP 403** (`401` when unauthenticated) |
| Vertical Privilege Escalation | Standard user calling `POST /api/user/upgrade` (`ultra`) or `/api/predictive/run-nightly` | Rejected with **HTTP 403** |
| SSRF Media Proxy Defense | `GET /api/proxy-image` targeting `127.0.0.1`, `169.254.169.254`, `file:///etc/passwd` | Blocked with **HTTP 403** |
| Cross-Origin CSRF Defense | Cookie-bearing `POST /api/cognitive/record-event` from untrusted `Origin` | Blocked with **HTTP 403** |
| Atomic Storage Recovery | Corrupted `.unit_test_store.json` on disk | Recovered automatically from `.backups/*.bak` |
| Orchestrator Loop Guard | `orchestrateArchiChat` with `delegationDepth: 3` | Rejected cleanly with `AGENT_LOOP_GUARD` |

## Architecture & Engineering Summary

- **Unified API Entrypoint:** `server/app.ts` exports `createApiApp()`, shared identically by `vite-api-plugin.ts` (dev) and `server.ts` (prod).
- **ARCHI Multi-Agent Orchestrator:** `server/services/agentOrchestrator.ts` enforces formal contracts (`MAX_EXECUTION_STEPS = 4`, `MAX_DELEGATION_DEPTH = 2`), cognitive context enrichment, grounded 700-discoveries lookup, KaTeX `$$` integrity balancing, and telemetry.
- **Automated Verification:** 27 tests across `server/cognitiveService.test.ts`, `tests/unit.test.ts`, `tests/integration.test.ts`, and `tests/security.test.ts`, backed by ESLint + strict `tsc --noEmit` + Vite production build + `.github/workflows/ci.yml`.
