# Bilimora HTTP API Reference

All routes are mounted under `/api/*` via `createApiApp()` (`server/app.ts`) in both Vite dev and production Express servers. Validation errors return HTTP `400` with `{ error, code: "VALIDATION_ERROR", details }`.

## Health & Platform
- `GET /api/health` | `GET /healthz` — Service status, Safety Core status, AI agent count (`101`), and whether `GEMINI_API_KEY` is configured.

## Authentication, Safety & Account (`/api/auth/*`, `/api/safety/*`, `/api/user/*`, `/api/admin/*`)
- `GET /api/auth/session` — Returns `{ authenticated, isGuest, user, quota }`.
- `POST /api/auth/admin-claim` — One-time admin password claim when `ADMIN_SECRET` is not preconfigured.
- `POST /api/auth/login` | `POST /api/auth/register` — Account login/registration (`scrypt`), uniform 5-attempt lockout, or verified Google/Firebase auth (`idToken` / `x-google-token`). Sets `HttpOnly` `bilimora_session` cookie.
- `POST /api/auth/logout` — Clears session cookie.
- `POST /api/auth/set-password` | `POST /api/auth/forgot-password` | `POST /api/auth/reset-password` | `POST /api/auth/verify-email` | `POST /api/auth/send-password` — Credential lifecycle & verification routes.
- `POST /api/auth/send-code` | `POST /api/auth/verify-code` — CSPRNG 6-digit OTP challenge (never exposed in JSON) and verification.
- `GET /api/safety/policy` | `POST /api/safety/consent` | `POST /api/safety/prune` *(auth required)* — Age-band policy, minor parental consent, and chat retention pruning.
- `GET|POST /api/user/sync` — Synchronizes current session quota & sanitized public profile.
- `GET /api/user/export` | `DELETE /api/user/account` *(auth required)* — Full JSON export and permanent account deletion.
- `POST /api/user/upgrade` *(admin required)* — Updates account subscription tier.
- `GET /api/admin/status` | `GET /api/admin/accounts` | `GET /api/admin/storage/backup-bundle` *(admin required)* — Administrative diagnostics and backup export.

## AI Mentor, Solver & Material Generation (`/api/chat*`, `/api/agents/*`, `/api/generate-*`)
*Protected by `enforceSafetyCoreActiveMiddleware` (`503`), `enforceMinorAndSchoolSafetyMiddleware` (`403`), and rate limiters.*
- `POST /api/chat` | `POST /api/chat/stream` — ARCHI orchestrated response / SSE stream honoring persisted `independenceMode` and running post-generation CAS/SI verification.
- `POST /api/solve-problem` — Step-by-step analysis; blocked (`403 MODE_A_INDEPENDENT_ACTIVE`) in MODE A without `studentDraft`, and forces `verify_attempt` when a draft is submitted in MODE A.
- `POST /api/generate-material` | `POST /api/regenerate-slide` | `POST /api/refine-slide` — Presentation, lesson, summary, test, and flashcard authoring.
- `POST /api/generate-quiz` | `POST /api/draw` | `POST /api/tts` | `POST /api/jury/answer` — Quiz, vector illustration, TTS, and contest jury endpoints.
- `POST /api/lab3d/experiment` — Deterministic 3D physics/chem presets publicly; live Gemini scene synthesis gated to authenticated sessions.
- `GET /api/agents/catalog` — Summary of all 10 divisions and 101 AI agents.
- `GET /api/agents/metrics` *(admin required)* — Orchestrator metrics, loop guard counts, and telemetry.

## Cognitive Engine, Reasoning Verifier, Simulation & Programs
*User state scoped strictly via `resolveScopedCognitiveUser`.*
- `GET|PUT|DELETE /api/cognitive/profile` & `GET /api/cognitive/export` — Core cognitive profile management.
- `POST /api/cognitive/record-event` | `POST /api/cognitive/mirror` | `POST /api/cognitive/error-drill` | `POST /api/cognitive/decay/review` — Cognitive telemetry, Error DNA drills, SM-2 decay.
- `POST /api/cognitive/transfer/generate` | `POST /api/cognitive/transfer/evaluate` | `POST /api/cognitive/reverse/evaluate` — Transfer & reverse-learning flows.
- `POST /api/cognitive/verify-reasoning` — Deterministic step-by-step proof DAG, domain assumption, inequality, and CAS/SI verifier.
- `GET /api/cognitive/independence` | `POST /api/cognitive/independence/session` | `POST /api/cognitive/independence/check-action` — Modes A–D metrics & action policy.
- `GET|PUT /api/cognitive/independence/mode` — Server-side persistence of active learning independence mode (`independent`, `socrates`, `guided`, `demonstration`).
- `GET /api/cognitive/transfer-lab/analytics` | `POST /api/cognitive/transfer-lab/generate` | `POST /api/cognitive/transfer-lab/submit` — Isomorphic parametric transfer lab & analytics.
- `GET /api/thinking/modalities` | `GET /api/thinking/capabilities` | `GET /api/thinking/challenges` | `POST /api/thinking/loop` — 9 modalities (initialized at 0), 7 capabilities, and unified cognitive loop with formal math verification.
- `GET /api/simulation/scenarios` | `POST /api/simulation/run` | `POST /api/simulation/evaluate` — Mental simulation engine & hypothesis evaluation.
- `GET /api/programs/:track` | `POST /api/programs/:track/complete-day` — 30-day & 90-day structured development programs.
- `GET /api/amar-laboratory/spec` — Hardware/robotics compatibility architecture specification.

## Research, Innovation, SHIVA 3D, AGI & Predictive Engine
- `POST /api/pedagogy/socratic-step` | `POST /api/pedagogy/compare` — Tiered Socratic scaffolding (`1`–`3`) and comparison.
- `GET /api/research/batteries` | `POST /api/research/record-session` | `GET /api/research/sessions` | `GET /api/research/report` — Pre/Post/Transfer diagnostic sessions and experimental vs. control empirical reports.
- `POST /api/knowledge/verify` — Scientific claim & applicability-boundary verification.
- `GET /api/predictive/stats` | `POST /api/predictive/query` | `POST /api/predictive/benchmark` | `POST /api/predictive/run-nightly` *(admin)* — L1/L2/L3 cache & benchmark harness.
- `POST /api/innovation/council` | `idea-genome` | `universal-problem` | `human-vs-ai` | `invention-review` | `research-review` — Protected by Safety Core & minor consent middlewares.
- `GET /api/shiva/state` | `POST /api/shiva/sync` | `command` | `event` | `settings` | `proactive` | `experiment` | `converse` | `GET|POST /api/shiva/backups*` | `DELETE /api/shiva/memory` — Server-authoritative autonomous 3D companion world.
- `GET /api/agi/architecture` | `POST /api/agi/safety-stop` *(admin)* — Runtime architecture snapshot and Safety Core kill switch.

## Media & Gmail Workspace
- `GET /api/proxy-image?url=...` — SSRF-protected external image proxy with magic-byte validation.
- `GET /api/search-images?q=...` — Wikimedia/Wikipedia educational image search.
- `GET /api/gmail/messages` | `GET /api/gmail/message/:id` | `POST /api/gmail/send` — Gmail Workspace endpoints via caller-supplied `x-google-token`.
