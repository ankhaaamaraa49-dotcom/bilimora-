# BILIMORA — Phase 3 Reliability, Scalability, Security & Authentication Report

**Philosophy Preserved:** *HUMAN FIRST — TEACH PEOPLE HOW TO THINK. AI SECOND.*  
**Verification Date:** 2026-12-11  
**Suite Status:** **65/65 tests passing** (`npm test`), **0 lint/type errors** (`npm run lint`), **production build clean** (`npm run build`).

---

## 1. Phase 3 — Architecture, Reliability, Scalability & Security

### 1.1 Reliability & Resilience
- **Health & Readiness Probes (`/api/health`, `/healthz`, `/api/ready`, `/readyz`)**: `/api/ready` evaluates writable storage health, backup integrity, and circuit breaker states, and returns HTTP `503` during graceful shutdown draining (`SIGTERM`/`SIGINT` via `server.ts`).
- **Circuit Breakers (`server/utils/circuitBreaker.ts`)**: `CLOSED` / `OPEN` / `HALF_OPEN` state machines protecting upstream Gemini (`server/geminiResilience.ts`) and Wikipedia/Wikimedia image search (`server/imageSearchService.ts`), preventing cascading hangs under external outages.
- **Graceful Shutdown & Coalesced Store Flushing (`server.ts`, `server/utils/atomicStore.ts`)**: Pending coalesced writes are flushed deterministically to disk with `.bak` rotation and crash-recovery checks before exit.
- **Structured Telemetry (`server/utils/observability.ts`, `/api/admin/telemetry`)**: Admin-protected observability endpoint reporting sanitized logs, HTTP latency percentiles (`p50`/`p95`), `monitorEventLoopDelay`, bounded error ring buffer (100 entries), and storage backup status.

### 1.2 Performance & Scalability Optimizations
- **`atomicStore.ts`**: Added `mtimeMs`/`size`-validated in-memory read cache, throttled backup rotation (`throttleBackupMs`), compact JSON serialization, and `scheduleJsonStoreWrite()` write coalescing with immediate pending-snapshot read visibility.
- **`cognitiveService.ts` & `universalThinkingEngine.ts`**: Eliminated 4 redundant synchronous store reads and disk rewrites inside `processUnifiedCognitiveLoop`.
- **Database Migration Architecture (`docs/DATABASE_MIGRATION_ARCHITECTURE.md`)**: Complete schema & operational specification for transitioning from single-instance `atomicStore` files to PostgreSQL (relational DDL + B-tree/GIN indexes) and Firestore subcollections with optimistic concurrency control, PITR backups, and GDPR export/cascade delete.

### 1.3 Additional Security Hardening
- **SVG Same-Origin XSS Prevention (`server/utils/ssrfGuard.ts`)**: Restricted `safeFetchImage` strictly to raster image MIME types (`png`, `jpeg`, `webp`, `gif`, `avif`), blocking `image/svg+xml`.
- **Gmail Sandbox & Timeout (`server/routes/mediaAndGmailRoutes.ts`)**: Strict sandbox CSP (`sandbox allow-same-origin` / `default-src 'none'`) and 8-second upstream timeout.
- **Unbounded Map Mitigation (`server/quotaService.ts`, `server/middleware/security.ts`, `server/imageSearchService.ts`)**: Excluded unauthenticated ephemeral probes from persisting in the user session map, capped guest buckets at 5,000, capped rate-limit buckets at 10,000, and bounded image cache at 500 entries.
- **Export Sanitization (`src/utils/presentonHtmlExport.ts`)**: Enforced safe URL schemes and CSS hex validation inside standalone HTML deck exports.

### 1.4 Real Benchmark & Load/Stress Results (`scripts/benchmarkPerformance.ts`)

Executed under Node `v22.23.5` (Linux x64, 2 CPU):

| Workload | Requests / Scale | Result | Throughput | Latency (`p50` / `p95` / `max`) |
|---|---:|---|---:|---|
| `/api/health` (`30` conc) | 120 req | **120/120 OK** | 198.9 req/s | 65.72 / 425.10 / 508.74 ms |
| `/api/simulation/run` (`30` conc) | 90 req | **90/90 OK** | 266.6 req/s | 85.41 / 178.23 / 180.64 ms |
| `/api/predictive/query` L1/L2 (`8` conc) | 24 req | **24/24 OK** | 190.4 req/s | 19.27 / 66.13 / 66.17 ms |
| `/api/auth/login` Scrypt (`N=16384`, `5` conc) | 20 req | **20/20 OK** | 11.6 req/s | 459.84 / 512.13 / 626.79 ms |
| `/api/thinking/loop` + `atomicStore` (`10` conc) | 20 req | **20/20 OK** | 65.1 req/s | 111.87 / 195.59 / 196.14 ms |
| Direct synchronous `atomicStore` writes | 40 writes | **40/40 OK** | 70.5 writes/s | 8.31 / 55.48 / 64.55 ms |
| Mixed API load (`100` concurrent) | 300 req | **300/300 OK**, 0 errors | 87.6 req/s | 404.29 / 2897.87 / 3076.54 ms |
| Stress spike (`250` concurrent) | 500 req | **500/500 OK**, 0 errors | 248.1 req/s | 756.27 / 1498.82 / 1606.33 ms |
| Overload rate limiter (`330` single-IP burst) | 330 req | **300 allowed, 30 `429`, 0 `5xx`** | — | Deterministic throttling |
| Circuit breaker fast-fail when `OPEN` | 50 calls | **50/50 blocked cleanly** | — | **1.21 ms total** |
| Soak test (`5 waves × 100 req`) | 500 req | **500/500 OK** | Stable | RSS delta: **+0.02 MB** (`226.23 → 226.25 MB`), Wave 5 `p95`: `75.54 ms` |

- **Event Loop Lag** across the entire stress & load run: `min 19.46 ms`, `p50 54.95 ms`, `p95 288.88 ms`, `max 613.94 ms`.

---

## 2. Complete Authentication System Implementation

### 2.1 End-to-End Capabilities Built
1. **Google Authentication (Least-Privilege OIDC + Incremental Gmail)**:
   - Login (`src/services/googleAuth.ts`) now requests only minimal identity scopes (`openid`, `email`, `profile`, `prompt: 'select_account'`). Gmail Workspace scopes are isolated into `connectGoogleGmailAccess()` triggered strictly on demand in the Gmail tab.
   - Popup cancellation, popup blocking, unauthorized domains, and network errors map to explicit `GoogleAuthError` states without leaving stuck spinners.
   - Backend (`server/services/authService.ts`) verifies Google ID Tokens / access tokens server-side, stores stable `googleSub`, links Google onto existing email accounts without duplicate user records (`authProviders`), and enforces optional Workspace allowlist via `GOOGLE_ALLOWED_DOMAINS`.
2. **Email + Password Authentication**:
   - Password hashing via `scrypt` (`N=16384, r=8, p=1`) with per-user 16-byte random salt and constant-time comparison (`server/utils/cryptoAuth.ts`).
   - Account lockout after 5 failed attempts (`429`) across spoofed `X-Forwarded-For` headers, `403 EMAIL_NOT_VERIFIED` check for unactivated accounts, and `useRef` double-submit lock on frontend forms.
3. **Real Email OTP Authentication (`/api/auth/send-code`, `/api/auth/verify-code`)**:
   - CSPRNG 6-digit codes stored exclusively as HMAC-SHA256 digests (`ttl: 10 min`, single-use, max `5` wrong attempts, `60s` resend cooldown).
   - Real outbound mail transport (`server/services/emailService.ts`) supporting Resend HTTPS (`RESEND_API_KEY`) and SMTP (`nodemailer` via `SMTP_HOST`/`SMTP_PORT`/`SMTP_USER`/`SMTP_PASS`), with honest `503 EMAIL_TRANSPORT_NOT_CONFIGURED` reporting when no server mail transport is configured (zero mocked delivery or leaked OTP codes).
4. **Registration & Email Activation (`/api/auth/register`, `/api/auth/verify-email`, `/api/auth/resend-verification`)**:
   - Password strength policy (minimum 8 chars + letter + digit/symbol), mandatory server-and-client `confirmPassword` match, `409` duplicate email rejection, single-use activation code + signed `?verifyToken=` deep-link handling, and resend cooldown timer.
5. **Password Recovery («Забыли?», `/api/auth/forgot-password`, `/api/auth/reset-password`)**:
   - Multi-step recovery modal + URL `?resetToken=` link flow, non-enumerating `forgot-password` response, single-use reset codes/tokens, and **global session revocation via `tokenVersion += 1`** (`tv` checked in `attachAuthContext` and `getOrCreateSession`), immediately invalidating previously issued cookies/tokens across all sessions.

### 2.2 Changed Auth & Phase 3 Files
- Backend: `.env.example`, `server/config/env.ts`, `server/utils/cryptoAuth.ts`, `server/middleware/auth.ts`, `server/quotaService.ts`, `server/services/emailService.ts`, `server/services/authService.ts`, `server/validators/schemas.ts`, `server/routes/authRoutes.ts`, `server/utils/atomicStore.ts`, `server/services/universalThinkingEngine.ts`
- Frontend: `src/services/googleAuth.ts`, `src/services/apiClient.ts`, `src/components/GoogleAuthModal.tsx`, `src/App.tsx`
- Tests: `tests/integration.test.ts`, `tests/security.test.ts`

### 2.3 Required External Credentials & Environment Configuration
To enable real email delivery (OTP, email verification, password reset links) and domain-restricted Google OAuth in production/staging environments, configure the following environment variables (never commit secrets):
1. **Outbound Email Transport** (choose either SMTP or Resend):
   - **Option A — Resend:** `RESEND_API_KEY` + `EMAIL_FROM`
   - **Option B — SMTP:** `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASS`, `EMAIL_FROM`
   - Optional strict gate: `REQUIRE_EMAIL_VERIFICATION=true` (enforces activation even when registration runs)
   - Deep-link origin: `APP_BASE_URL` (e.g. your deployed domain)
2. **Firebase Console Authorized Domains**:
   - Ensure your active Run/custom domains are added under *Firebase Console → Authentication → Settings → Authorized domains* for Google popup sign-in.
3. **Optional Google Workspace Restriction**:
   - `GOOGLE_ALLOWED_DOMAINS` (comma-separated domains, e.g., `bilimora.edu,company.com`)
4. **Core Security Secrets**:
   - `SERVER_SECRET` (minimum 32 random characters in production)
   - `ADMIN_SECRET` (strong minimum 16-character secret if password-based admin bootstrap is enabled)
