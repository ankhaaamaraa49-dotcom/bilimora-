# Security Summary

**Reviewed Files**: 28
**Issues Resolved**: 10

### Issues Resolved
| Area | File | Line | What Was Happening | Impact | Status | How It Was Fixed |
|---|---|---|---|---|---|---|
| Hardcoded Owner Credential Fallback | `server/quotaService.ts` | — | Legacy seeding allowed fallback owner credential checks without configured secrets. | Critical | Fixed | Removed hardcoded password seeding and variant bypass; owner/admin access requires configured `ADMIN_SECRET` or user registration hash. |
| Lockout Exemption on Admin Email | `server/services/authService.ts` | — | Specific owner email bypassed brute-force lockout counters on repeated failed logins. | High | Fixed | Removed account exemption so brute-force lockout applies uniformly after 5 failed attempts. |
| Missing Safety Core & Consent Gates | `server/routes/innovationRoutes.ts`, `server/routes/researchAndKnowledgeRoutes.ts` | — | Innovation and research routes lacked global Safety Core kill-switch and parental-consent middleware. | High | Fixed | Applied `enforceSafetyCoreActiveMiddleware` (`503 SAFETY_STOP_ACTIVE`) and `enforceMinorAndSchoolSafetyMiddleware` (`403 PARENTAL_CONSENT_REQUIRED`). |
| Unbounded Prompt PII & Injection Surface | `server/services/innovationService.ts`, `server/pedagogyService.ts`, `server/cognitiveService.ts`, `server/services/shivaEngine.ts` | — | Several AI builders interpolated learner prompts without PII scrubbing, delimiter fencing, or injection inspection. | High | Fixed | Applied `scrubPiiFromText`, `sanitizePromptText`, `wrapUntrustedStudentAttempt`, and `inspectPromptSafety` across all service builders. |
| Missing Server-Side Autonomy Mode Gate | `server/services/independenceEngine.ts`, `server/routes/aiRoutes.ts`, `server/routes/cognitiveRoutes.ts`, `server/services/agentOrchestrator.ts` | — | Strict independent learning mode (`MODE A`) could be bypassed by omitting mode flags or via model output leaks. | Medium | Fixed | Added persisted mode routes (`/api/cognitive/independence/mode`), server-side `403 MODE_A_INDEPENDENT_ACTIVE` gating on `/api/solve-problem`, and Unicode-aware output stripping via `enforceIndependenceOutputGuard`. |
| Vulnerable Dev Dependency | `package.json` | 40 | Vite 8.3.4 had a published advisory for network-exposed dev servers (`< 8.3.7`). | Critical | Fixed | Upgraded `vite` to `^8.3.7`. |
| Prompt Injection & Output Leakage | `server/utils/promptGuard.ts`, `server/geminiService.ts`, `server/utils/minorSafety.ts` | — | Untrusted learner prompts lacked zero-width/bidi stripping and RU/EN/MN injection filtering plus response secret scrubbing. | High | Fixed | Enforced multi-layer AI Shield across chat, streaming, and 3D experiment endpoints. |
| Unauthenticated AI Endpoint | `server/routes/aiRoutes.ts` | 701 | `/api/lab3d/experiment` previously allowed unauthenticated callers to trigger live AI calls. | High | Fixed | Restricted live Gemini experiment synthesis to authenticated sessions while serving deterministic presets offline. |
| Host-Header Link Poisoning | `server/routes/authRoutes.ts` | — | Verification/reset base URLs could trust unvalidated `Host`/`X-Forwarded-Proto` headers when `APP_URL` was unset. | Medium | Fixed | Validated derived origin strictly against `isOriginAllowed` and restricted scheme to `http`/`https`. |
| Image Proxy File Spoofing & Gmail Validation | `server/utils/ssrfGuard.ts`, `server/routes/mediaAndGmailRoutes.ts` | — | Remote servers could declare image MIME types on non-image payloads or target non-standard ports, and header tokens lacked strict formatting checks. | Medium | Fixed | Restricted proxy fetches to ports 80/443, verified raster magic bytes, and enforced strict Gmail token/header validation. |

### Safeguards Verified
| Area | File | How It's Protected |
|---|---|---|
| API Keys & Secrets | `server/geminiService.ts`, `server/utils/promptGuard.ts` | Private secrets stay on the server in `process.env`; outbound AI text is scrubbed before reaching clients. |
| Sessions, Passwords & Access Control | `server/utils/cryptoAuth.ts`, `server/middleware/auth.ts`, `server/routes/cognitiveRoutes.ts` | Salted `scrypt` password hashes with timing-safe checks, HMAC-SHA256 `HttpOnly` session cookies, strict user scoping (`resolveScopedCognitiveUser`), and uniform 5-attempt login lockout. |
| Safety Core & Minor Protection | `server/routes/aiRoutes.ts`, `server/routes/innovationRoutes.ts`, `server/routes/researchAndKnowledgeRoutes.ts` | Emergency kill-switch (`503`) and verified parental consent (`403`) guard chat, solver, SHIVA 3D, innovation, and research AI endpoints. |
| Autonomy & Pedagogical Guardrails | `server/services/independenceEngine.ts`, `server/services/agentOrchestrator.ts` | Server-enforced `MODE A` (`independent`) blocks direct solutions and strips leaked answers across streaming, non-streaming, offline fallback, and SHIVA conversations. |
| Response & Browser Isolation Headers | `server/middleware/security.ts`, `src/components/ScientificMarkdown.tsx` | Sets `Content-Security-Policy` (no inline script execution), `X-Content-Type-Options: nosniff`, `Referrer-Policy`, `Permissions-Policy`, and sandboxed HTML preview iframes. |
| Database Security Rules | `firestore.rules` | Isolates `/users/{userId}` and cognitive profile documents strictly to the authenticated owner with default deny. |
| Remaining Transitive Dependency Note | `package.json` | Two advisories remain in transitive `pptxgenjs > image-size@1.2.1` (JXL/HEIF/ICNS parsers); server image proxying rejects those formats and checks magic bytes for raster images only. |

## PoC Verification

### Credential Hardening, Uniform Lockout & Innovation Safety Gates
#### Summary
| Field | Value |
|---|---|
| Issue Type | Legacy Fallback Credential / Lockout Bypass / Missing Route Safety Gate |
| Impact | Critical / High |
| Affected File | `server/quotaService.ts`, `server/services/authService.ts`, `server/routes/innovationRoutes.ts` |
| Test Scenario | Repeated legacy password attempts against owner email, unconsented minor (`under_13`) request to `/api/innovation/council`, and request while Safety Core stop is active |

#### Step-by-Step Trace
| Step | What Happens in the Code | Outcome |
|---|---|---|
| 1 | Legacy owner password submitted 5 times to `POST /api/auth/login` | Attempts 1–4 fail with **HTTP 401**; attempt 5 locks account with **HTTP 429** |
| 2 | User sets `ageCategory: 'under_13'` via `POST /api/safety/consent` without verified parent consent, then calls `POST /api/innovation/council` | Rejected by `enforceMinorAndSchoolSafetyMiddleware` with **HTTP 403** (`PARENTAL_CONSENT_REQUIRED`) |
| 3 | Safety Core stop activated (`setSafetyStopState({ active: true })`), caller hits `POST /api/innovation/council` | Rejected by `enforceSafetyCoreActiveMiddleware` with **HTTP 503** (`SAFETY_STOP_ACTIVE`) |

#### Conclusion
**Fix Verified** — Verified by automated integration tests in `tests/auditHardening.test.ts` and `tests/security.test.ts`.

### Server-Side MODE A Autonomy Enforcement & Output Stripping
#### Summary
| Field | Value |
|---|---|
| Issue Type | Client-Side Only Pedagogical Constraint Bypass |
| Impact | Medium |
| Affected File | `server/routes/aiRoutes.ts`, `server/routes/cognitiveRoutes.ts`, `server/services/independenceEngine.ts` |
| Test Scenario | Persist `independent` via `PUT /api/cognitive/independence/mode`, call `POST /api/solve-problem` without `studentDraft`, call `POST /api/chat` on arithmetic without draft, and pass answer-leaking text to `enforceIndependenceOutputGuard` |

#### Step-by-Step Trace
| Step | What Happens in the Code | Outcome |
|---|---|---|
| 1 | `PUT /api/cognitive/independence/mode` stores `independent` in `.server_independence_modes.json` | Verified via `GET /api/cognitive/independence/mode` (`{ mode: "independent" }`) |
| 2 | `POST /api/solve-problem` omits `studentDraft` | Rejected with **HTTP 403** (`MODE_A_INDEPENDENT_ACTIVE`) |
| 3 | Offline/orchestrated reply attempts to output final answer (`Итоговый ответ: x = 2`, `Ответ: x = 3`) in `independent` or `socrates` | Stripped by Unicode-flagged `enforceIndependenceOutputGuard` and suppressed in offline fallback |

#### Conclusion
**Fix Verified** — Verified by automated regression tests in `tests/auditHardening.test.ts`.

### Multi-Layer AI Prompt Injection, Lab3D & Media Proxy Guards
#### Summary
| Field | Value |
|---|---|
| Issue Type | Prompt Injection / Unauthenticated AI Call / Spoofed Media |
| Impact | High |
| Affected File | `server/utils/promptGuard.ts`, `server/routes/aiRoutes.ts`, `server/utils/ssrfGuard.ts`, `server/routes/mediaAndGmailRoutes.ts` |
| Test Scenario | Zero-width override prompts, secret exfiltration probes, unauthenticated `/api/lab3d/experiment`, HTML buffer spoofed as PNG, port `8443` URL, and malformed `x-google-token` |

#### Step-by-Step Trace
| Step | What Happens in the Code | Outcome |
|---|---|---|
| 1 | Prompt override sent to chat or `/api/lab3d/experiment` | Blocked by `inspectPromptSafety` (`HTTP 400`) and secret redaction |
| 2 | Unauthenticated novel prompt sent to `/api/lab3d/experiment` | Degrades to deterministic simulation preset without Gemini call |
| 3 | Spoofed image bytes, non-standard port `8443`, or malformed Gmail token | Rejected by SSRF/header guards (`HTTP 401` / `HTTP 403`) |

#### Conclusion
**Fix Verified** — Verified by automated tests in `tests/security.test.ts`.
