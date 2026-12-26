# Security Policy & Hardening

## Threat Controls Implemented

### 1. Authentication, Lockout & Cryptographic Sessions
- Passwords are stored exclusively as salted `scrypt` digests (`scrypt$<salt>$<hash>`) verified with constant-time comparison (`crypto.timingSafeEqual`).
- Admin authentication relies on `process.env.ADMIN_SECRET` compared via SHA-256 + `timingSafeEqual` (or explicit one-time bootstrap claim when `ADMIN_SECRET` is unset). No hardcoded fallback owner/admin passwords exist in the codebase.
- Brute-force login protection enforces account lockout after 5 failed attempts uniformly across all accounts without exemptions.
- Session tokens are stateless HMAC-SHA256 signed envelopes (`blm.<base64urlPayload>.<base64urlSignature>`) carrying `v`, `iss: 'bilimora'`, `uid`, `role`, `iat`, and `exp`.
- Legacy unsigned tokens (`blm_usr_*`, `blm_admin_*`) and spoofed identity headers (`x-user-email`) are ignored.
- Primary browser sessions use `HttpOnly` + `SameSite` cookies (`Secure; Partitioned` over HTTPS) via `/api/auth/session`.

### 2. Google & Firebase Verification
- Claims of `isGoogleAuth: true` at `POST /api/auth/login` are verified server-side against Firebase Identity Toolkit (`accounts:lookup`) using the Firebase `idToken` and/or Google OAuth (`oauth2/v3/userinfo`) using `x-google-token`. Unverified OAuth claims are rejected with `401`.
- Verification and password-reset base URLs validate derived origins strictly against `isOriginAllowed`.

### 3. OTP Verification Safety
- Six-digit email codes are generated via `crypto.randomInt(100000, 1000000)` and stored only as HMAC digests with a 10-minute TTL and a 5-attempt lockout.
- Verification codes are never returned in HTTP JSON responses.

### 4. Authorization, Safety Core & Minor Protection
- Cognitive profile, independence mode, thinking modalities, SHIVA state, and research session endpoints derive the target user from the verified session (`resolveScopedCognitiveUser`).
- Guests receive isolated per-browser signed guest identifiers (`g_<hex>`). Requesting or mutating another user's `userId` returns `401` (unauthenticated) or `403` (authenticated non-admin).
- AI, Innovation Hub (`/api/innovation/*`), Research/Pedagogy/Knowledge (`/api/research/*`, `/api/pedagogy/*`, `/api/knowledge/*`), and SHIVA endpoints enforce `enforceSafetyCoreActiveMiddleware` (`503 SAFETY_STOP_ACTIVE`) and `enforceMinorAndSchoolSafetyMiddleware` (`403 PARENTAL_CONSENT_REQUIRED` for `under_13` accounts without verified parental consent).
- Server-enforced pedagogical autonomy (`MODE A / independent`) persists via `/api/cognitive/independence/mode`, blocks unattempted solutions on `POST /api/solve-problem` (`403 MODE_A_INDEPENDENT_ACTIVE`), and strips leaked final answers via `enforceIndependenceOutputGuard`.
- Plan escalation (`POST /api/user/upgrade`), `/api/admin/*`, `/api/agents/metrics`, and `/api/predictive/run-nightly` require `admin` role (`requireAdminUser`).

### 5. Prompt Injection Defense & PII Scrubbing
- Learner-supplied prompts across `/api/chat`, `/api/chat/stream`, `/api/lab3d/experiment`, `innovationService`, `pedagogyService`, `cognitiveService`, and `shivaEngine` pass through `scrubPiiFromText`, `sanitizePromptText`, `inspectPromptSafety`, and `<student_attempt>` isolation fences; outbound responses pass through `sanitizeAiOutputForClient`.

### 6. SSRF, CSRF, CORS, Rate Limiting & Headers
- `/api/proxy-image` validates schemes (`http`/`https` only) and ports (`80`/`443`), blocks embedded credentials and internal hostnames/CIDRs (loopback, RFC1918, CGNAT, link-local, ULA IPv4/IPv6 including `::ffff:`), validates binary raster magic bytes (PNG/JPEG/GIF/WebP/AVIF), caps bodies at 5 MB, and enforces an 8-second timeout.
- State-changing requests with session cookies check `Origin`, `Referer`, and `Sec-Fetch-Site` against configured CORS allowlists.
- Security headers (`X-Content-Type-Options: nosniff`, `Referrer-Policy`, `Permissions-Policy`, `Content-Security-Policy` without inline `<script>` execution, and `Strict-Transport-Security` on HTTPS) preserve iFrame rendering compatibility.
- Client KaTeX rendering sets `trust: false`, `maxExpand: 1000`, and `maxSize: 10`.

## Reporting Vulnerabilities

Do not commit credentials or `.env` files. Rotate exposed secrets immediately and report issues to the Bilimora engineering maintainers.
