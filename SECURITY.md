# Security Policy & Hardening

## Threat Controls Implemented

### 1. Authentication & Cryptographic Sessions
- Passwords are stored exclusively as salted `scrypt` digests (`scrypt$<salt>$<hash>`) verified with constant-time comparison (`crypto.timingSafeEqual`).
- Admin authentication relies on `process.env.ADMIN_SECRET` compared via SHA-256 + `timingSafeEqual`. No hardcoded fallback credentials exist in the codebase.
- Session tokens are stateless HMAC-SHA256 signed envelopes (`blm.<base64urlPayload>.<base64urlSignature>`) carrying `v`, `iss: 'bilimora'`, `uid`, `role`, `iat`, and `exp`.
- Legacy unsigned tokens (`blm_usr_*`, `blm_admin_*`) and client-supplied identity headers (`x-user-email`) are ignored.
- Primary browser sessions use `HttpOnly` + `SameSite` cookies (`Secure; Partitioned` over HTTPS) via `/api/auth/session`. Sensitive tokens are no longer stored in `localStorage`.

### 2. Google & Firebase Verification
- Claims of `isGoogleAuth: true` at `POST /api/auth/login` are verified server-side against Firebase Identity Toolkit (`accounts:lookup`) using the Firebase `idToken` and/or Google OAuth (`oauth2/v3/userinfo`) using `x-google-token`. Unverified OAuth claims are rejected with `401`.

### 3. OTP Verification Safety
- Six-digit email codes are generated via `crypto.randomInt(100000, 1000000)` and stored only as HMAC digests with a 10-minute TTL and a 5-attempt lockout.
- Verification codes are never returned in HTTP JSON responses.

### 4. Authorization & IDOR Protection
- Cognitive profile (`GET|PUT|DELETE /api/cognitive/profile`, `/api/cognitive/export`, event recording, mirror/drill/transfer) and research session (`GET /api/research/sessions`) endpoints derive the target user from the verified session (`resolveScopedCognitiveUser`).
- Guests receive isolated per-browser signed guest identifiers (`g_<hex>`). Requesting or mutating another user's `userId` returns `401` (unauthenticated) or `403` (authenticated non-admin).
- Plan escalation (`POST /api/user/upgrade`), `/api/admin/status`, `/api/agents/metrics`, and `/api/predictive/run-nightly` require `admin` role (`requireAdminUser`).

### 5. SSRF & Media Proxy Protection
- `/api/proxy-image` validates schemes (`http`/`https` only), blocks embedded URL credentials, checks internal hostnames (`.local`, `.internal`, `localhost`, `169.254.169.254`), resolves DNS records before connecting, blocks loopback/RFC1918/CGNAT/link-local/ULA IPv4 & IPv6 ranges (including `::ffff:` IPv4-mapped IPv6), follows max 3 manually re-validated redirects, enforces `image/*` MIME types, caps bodies at 5 MB, and enforces an 8-second timeout.

### 6. CSRF, CORS, Rate Limiting & Headers
- State-changing requests with session cookies check `Origin`, `Referer`, and `Sec-Fetch-Site` against configured CORS allowlists.
- Sliding-window rate limiters protect `/api/*` globally plus tighter buckets for auth, OTP, AI inference, media proxy, and Gmail endpoints.
- Security headers (`X-Content-Type-Options: nosniff`, `Referrer-Policy`, `Permissions-Policy`, `Content-Security-Policy`, and `Strict-Transport-Security` on HTTPS) preserve AI Studio iFrame rendering compatibility.
- Client KaTeX rendering sets `trust: false`, `maxExpand: 1000`, and `maxSize: 10`.

## Reporting Vulnerabilities

Do not commit credentials or `.env` files. Rotate exposed secrets immediately and report issues to the Bilimora engineering maintainers.
