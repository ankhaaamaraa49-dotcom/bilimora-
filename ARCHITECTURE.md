# Architecture Overview

## Entry Points & Runtime Unification

Both development and production mount the identical Express API application exported by `createApiApp()` in `server/app.ts`:

- **Development (`npm run dev`):** `vite.config.ts` loads `vite-api-plugin.ts`, which creates `createApiApp()` once and attaches it to Vite's Connect server (`server.middlewares.use(apiApp)`).
- **Production (`npm start`):** `server.ts` mounts `createApiApp()`, serves static assets from `dist/`, and falls back to `dist/index.html` for SPA routing.

There is no duplicated route handling between development and production.

## Backend Layers (`/server`)

- `server/config/env.ts` — Environment configuration (`PORT`, `GEMINI_API_KEY`, `SERVER_SECRET` with ephemeral 256-bit fallback, `ADMIN_SECRET`, `BILIMORA_DATA_DIR`, `CORS_ORIGIN`).
- `server/middleware/security.ts` — Security response headers (`X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy`, `Content-Security-Policy`, HTTPS `Strict-Transport-Security`), CORS allowlist, Origin/Referer/Sec-Fetch-Site CSRF check, sliding-window rate limiters, cookie helpers, and sanitized `globalErrorHandler`.
- `server/middleware/auth.ts` — `attachAuthContext` parses `Authorization: Bearer` / `x-auth-token` / `HttpOnly` `bilimora_session` cookies (`verifySessionToken`), distinguishes signed guest tokens (`g_<hex>`) from authenticated accounts, and enforces `requireAuthenticatedUser`, `requireAdminUser`, and `resolveScopedCognitiveUser`.
- `server/validators/schemas.ts` — Zod validation schemas (`validateInput`) across auth, AI chat, material/slide generation, pedagogy labs, predictive engine, knowledge claim verification, Gmail proxy, and cognitive routes.
- `server/routes/*` — Modular Express routers:
  - `authRoutes.ts`
  - `aiRoutes.ts`
  - `mediaAndGmailRoutes.ts`
  - `researchAndKnowledgeRoutes.ts`
  - `cognitiveRoutes.ts`
- `server/services/*` — Core domain & AI orchestration:
  - `aiClient.ts` — Shared `@google/genai` client (`gemini-4-hydrogen`), `safeJsonParse`, and AI latency/call telemetry.
  - `authService.ts` — Password (`scrypt`) registration/login, Firebase ID token lookup & Google OAuth `userinfo` verification, and 6-digit OTP email challenges via user-supplied Gmail access token.
  - `agentOrchestrator.ts` — Bounded ARCHI multi-agent pipeline (`MAX_EXECUTION_STEPS = 4`, `MAX_DELEGATION_DEPTH = 2`), agent contracts (`getAgentContract`), cognitive context enrichment, grounded 700-discoveries lookup, KaTeX `$$` balance repair (`validateAgentOutput`), and orchestrator telemetry.
- `server/utils/*` — Low-level primitives:
  - `cryptoAuth.ts` — `scrypt` password hashing, `timingSafeEqual` secret comparison, stateless HMAC-SHA256 `blm.<payload>.<sig>` tokens, and CSPRNG OTP hashing.
  - `ssrfGuard.ts` — Scheme, URL-credential, internal-hostname, DNS IPv4/IPv6 CIDR validation, manual redirect verification (max 3 hops), `image/*` enforcement, and 5 MB / 8 s streaming cap.
  - `atomicStore.ts` — Temp file + `fsync` + `0o600` POSIX mode + timestamped `.backups/` rotation (max 5) + atomic rename + automatic recovery from newest valid backup.

## Frontend Architecture (`/src`)

- `src/services/apiClient.ts` — Shared fetch client with `credentials: 'include'`, timeouts, `AbortSignal`, structured `ApiClientError`, and `purgeLegacyAuthStorage()`.
- `src/services/googleAuth.ts` — Firebase popup OAuth returning both Google Workspace `accessToken` and Firebase `idToken`.
- `src/components/ErrorBoundary.tsx` — Root `<main>` crash boundary with safe recovery UI.
- `src/components/ScientificMarkdown.tsx` — Hardened KaTeX renderer (`trust: false`, macro/size caps).
- Modular educational sections: `AiTeacherSection`, `CognitiveEngineSection`, `ResearchLabSection`, `PredictivePreGenLab`, `KnowledgeGraphSection`, `MaterialGeneratorSection`, `SimulationLabsSection`, `DiscoveriesSection`, `SubjectsSection`.
