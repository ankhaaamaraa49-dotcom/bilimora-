# Bilimora HTTP API Reference

All routes are mounted under `/api/*` via `createApiApp()` (`server/app.ts`) in both Vite dev and production Express servers. Validation errors return HTTP `400` with `{ error, code: "VALIDATION_ERROR", details }`.

## Health & Platform
- `GET /api/health` | `GET /healthz` — Service status, total AI agent count (`101`), and whether `GEMINI_API_KEY` is configured.

## Authentication & Account (`/api/auth/*`, `/api/user/*`)
- `GET /api/auth/session` — Returns `{ authenticated, isGuest, user, quota }`.
- `POST /api/auth/login` — Email/password login (`mode: "login" | "register"`) or verified Google/Firebase auth (`isGoogleAuth: true` + `idToken` or `x-google-token`). Sets `HttpOnly` `bilimora_session` cookie.
- `POST /api/auth/logout` — Clears session cookie.
- `POST /api/auth/set-password` *(auth required)* — Updates `scrypt` password for authenticated user.
- `POST /api/auth/send-code` — Issues 6-digit OTP challenge when valid `x-google-token` Gmail transport is supplied; never returns raw codes in JSON.
- `POST /api/auth/verify-code` — Verifies 6-digit OTP (max 5 attempts) and sets `HttpOnly` session cookie.
- `GET|POST /api/user/sync` — Synchronizes current session quota & sanitized public profile.
- `GET /api/user/export` *(auth required)* — Exports user account and cognitive profile JSON.
- `DELETE /api/user/account` *(auth required)* — Deletes account, deletes cognitive profile, and clears session cookie.
- `POST /api/user/upgrade` *(admin required)* — Updates account subscription tier.
- `GET /api/admin/status` *(admin required)* — Returns administrative session verification.

## AI Mentor & Material Generation (`/api/chat`, `/api/agents/*`, `/api/generate-*`)
- `POST /api/chat` — ARCHI orchestrated response (`{ text, reply, activeAgent, orchestration, quota }`).
- `GET /api/agents/catalog` — Summary of all 10 divisions, 101 AI agents, and sample execution contracts.
- `GET /api/agents/metrics` *(admin required)* — Orchestrator execution metrics, loop guard counts, and AI telemetry.
- `POST /api/generate-material` — Generates presentations/lessons/summaries/tests/flashcards (`{ material, quota }`).
- `POST /api/regenerate-slide` — Regenerates a single slide (`{ slide, quota }`).
- `POST /api/refine-slide` — Refines an existing slide according to instructions (`{ slide, quota }`).
- `POST /api/solve-problem` — Step-by-step physics/math/science analysis (`{ solution, quota }`).
- `POST /api/generate-quiz` — Generates interactive quiz questions (`{ questions, quota }`).

## Cognitive Engine (`/api/cognitive/*`)
*Strict ownership enforced (`resolveScopedCognitiveUser`).*
- `GET /api/cognitive/profile` — Fetches or initializes user cognitive profile (`skills`, `errorDna`, `humanFirst`, `knowledgeDecay`, `personalProfile`).
- `GET /api/cognitive/export` — Exports full cognitive profile JSON.
- `PUT /api/cognitive/profile` — Updates `personalProfile` learning preferences.
- `DELETE /api/cognitive/profile` — Resets user cognitive profile.
- `POST /api/cognitive/record-event` — Records learning events (`self_attempt`, `hint_used`, `direct_answer_request`, `reverse_learning`, `checker_audit`, `transfer_attempt`, `chat_turn`).
- `POST /api/cognitive/mirror` — Cognitive Mirror diagnostic analysis.
- `POST /api/cognitive/error-drill` — Error DNA targeted remediation drill.
- `POST /api/cognitive/decay/review` — SM-2 spaced repetition review update.
- `POST /api/cognitive/transfer/generate` — Generates isomorphic transfer challenge.
- `POST /api/cognitive/transfer/evaluate` — Evaluates student transfer attempt.
- `POST /api/cognitive/reverse/evaluate` — Evaluates student Reverse Learning explanation.

## Research, Pedagogy, Predictive Engine & Knowledge Graph
- `POST /api/pedagogy/socratic-step` — Evaluates step or provides tiered Socratic hint (`1`, `2`, `3`).
- `POST /api/pedagogy/compare` — Compares direct LLM answer vs. Bilimora Socratic dialog.
- `GET /api/research/batteries` — Lists calibrated Pre/Post/Transfer diagnostic batteries.
- `POST /api/research/record-session` — Persists experimental Pre/Learning/Post session.
- `GET /api/research/sessions` — Lists current user's experiment sessions (admins may filter across users).
- `GET /api/research/report` — Generates empirical research Markdown report.
- `GET /api/predictive/stats` — Returns predictive pre-generation L1/L2 cache metrics.
- `POST /api/predictive/query` — Resolves query via L1 exact, L2 semantic cosine, or L3 LLM fallback.
- `POST /api/predictive/run-nightly` *(admin required)* — Runs curriculum batch pre-generation.
- `POST /api/predictive/benchmark` — Benchmarks real-time LLM vs. exact cache vs. hybrid predictive cache (`{ metrics, results }`).
- `POST /api/knowledge/verify` — Verifies scientific claims and model applicability boundaries (`{ report }`).

## Media & Gmail Workspace
- `GET /api/proxy-image?url=...` — SSRF-protected external image proxy.
- `GET /api/search-images?q=...` — Searches Wikimedia/Wikipedia educational image archives (`{ results, images }`).
- `GET /api/gmail/messages` — Lists Gmail metadata via user-supplied `x-google-token`.
- `GET /api/gmail/message/:id` — Reads full Gmail message via user-supplied `x-google-token`.
- `POST /api/gmail/send` — Sends email via user-supplied `x-google-token`.
