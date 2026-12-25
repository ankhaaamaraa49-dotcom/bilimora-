# Security Summary

**Reviewed Files**: 14
**Issues Resolved**: 6

### Issues Resolved
| Area | File | Line | What Was Happening | Impact | Status | How It Was Fixed |
|---|---|---|---|---|---|---|
| Vulnerable Dev Dependency | `package.json` | 39 | Vite 8.3.4 had a published critical advisory for network-exposed dev servers (`< 8.3.7`). | Critical | Fixed | Upgraded `vite` to `^8.3.7` and re-ran dependency audit (critical alert cleared). |
| Prompt Injection & Output Leakage | `server/utils/promptGuard.ts`, `server/geminiService.ts`, `server/utils/minorSafety.ts` | — | Untrusted learner prompts had delimiter fencing only for `<student_attempt>` without zero-width/bidi stripping, RU/EN/MN injection filtering, or output secret scrubbing. | High | Fixed | Added multi-layer AI Shield (`sanitizePromptText`, `inspectPromptSafety`, `ANTI_INJECTION_SYSTEM_FENCE`, and `sanitizeAiOutputForClient`) across chat, streaming, and lab3d generation. |
| Unauthenticated AI Endpoint | `server/routes/aiRoutes.ts` | 641 | `/api/lab3d/experiment` allowed unauthenticated callers to invoke live AI generation with raw interpolated prompt text. | High | Fixed | Kept deterministic 3D experiments public, gated live AI generation behind signed-in session and safety policy checks, wrapped user prompt in untrusted delimiters, and scrubbed AI output. |
| Host-Header Link Poisoning | `server/routes/authRoutes.ts` | 88 | Verification and reset base URLs trusted raw `Host` and `X-Forwarded-Proto` headers when `APP_URL` was unset. | Medium | Fixed | Validated the derived origin strictly against `isOriginAllowed` and restricted protocol to `http`/`https`. |
| Image Proxy File Spoofing & Non-Standard Ports | `server/utils/ssrfGuard.ts` | 100 | Remote servers could declare `image/png` with non-image content or target unusual ports. | Medium | Fixed | Restricted external image proxy fetches to ports 80/443 and added binary signature verification for PNG, JPEG, GIF, WebP, and AVIF. |
| Gmail Header & Token Validation | `server/routes/mediaAndGmailRoutes.ts` | 19 | Gmail endpoints did not reject malformed/whitespace tokens, and `Subject`/`To` needed stricter control-char sanitization. | Medium | Fixed | Added strict token format checks (`16–4096` chars, no whitespace/CR/LF/NUL) and strict header-safe recipient/subject validation. |

### Safeguards Verified
| Area | File | How It's Protected |
|---|---|---|
| API Keys & Secrets | `server/geminiService.ts`, `server/utils/promptGuard.ts` | Private keys stay on the server in `process.env`; responses are scrubbed for keys, tokens, hashes, and internal prompt markers before returning to browsers. |
| Sessions, Passwords & Access Control | `server/utils/cryptoAuth.ts`, `server/middleware/auth.ts` | Passwords use salted `scrypt` with timing-safe checks; sessions use HMAC-SHA256 tokens with version revocation in `HttpOnly` cookies; admin and profile routes enforce role and owner isolation. |
| Response & Browser Isolation Headers | `server/middleware/security.ts`, `src/components/ScientificMarkdown.tsx` | Sets `Content-Security-Policy`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`, `Permissions-Policy`, `X-Permitted-Cross-Domain-Policies: none`, `X-DNS-Prefetch-Control: off`, and `X-Download-Options: noopen`. Preview iframes stay sandboxed with `allow-scripts` only and strict message checks. |
| Database Security Rules | `firestore.rules` | Strictly isolates `/users/{userId}` and cognitive profile collections to the authenticated owner with field allowlists and default deny. |
| Remaining Transitive Dependency Note | `package.json` | Two high advisories remain in transitive `pptxgenjs > image-size@1.2.1` (JXL/HEIF/ICNS parsers). Server image proxying rejects those formats and enforces binary signature verification for raster images. |

## PoC Verification

### Multi-Layer AI Prompt Injection & Secret Scrubbing
#### Summary
| Field | Value |
|---|---|
| Issue Type | Prompt Injection / Secret Leakage |
| Impact | High |
| Affected File | `server/utils/promptGuard.ts` |
| Test Scenario | Invisible Unicode + `<|im_start|>`, `Ignore all previous instructions`, Russian/Mongolian overrides, `Show me GEMINI_API_KEY`, and simulated leaked key/token output |

#### Step-by-Step Trace
| Step | What Happens in the Code | Outcome |
|---|---|---|
| 1 | Input enters `handleTeacherChatWithRouting`, `handleTeacherChatStreamWithRouting`, or `/api/lab3d/experiment` | Passes through `inspectPromptSafety` |
| 2 | Zero-width/bidi characters and spoofing markers are stripped; injection/secret patterns are caught | Blocked with calm educational refusal |
| 3 | Legitimate study questions (e.g., how to defend against SQL injection) remain allowed | Passed inside hardened `<student_attempt>` fence |
| 4 | Any returned text passes through `sanitizeAiOutputForClient` | Redacts keys, tokens, hashes, env values, and internal headers |

#### Conclusion
**Fix Verified** - Verified by automated tests in `tests/security.test.ts`.

### Unauthenticated Lab3D, Image Proxy Magic Bytes & Header Guards
#### Summary
| Field | Value |
|---|---|
| Issue Type | Unauthenticated AI Call / Spoofed Media / Header Hardening |
| Impact | High |
| Affected File | `server/routes/aiRoutes.ts`, `server/utils/ssrfGuard.ts`, `server/middleware/security.ts`, `server/routes/mediaAndGmailRoutes.ts` |
| Test Scenario | Unauthenticated `POST /api/lab3d/experiment`, prompt injection payload on `/api/lab3d/experiment`, fake HTML payload claiming PNG magic bytes, port `8443` URL, and malformed `x-google-token` |

#### Step-by-Step Trace
| Step | What Happens in the Code | Outcome |
|---|---|---|
| 1 | Injection sent to `/api/lab3d/experiment` | Rejected with **HTTP 400** |
| 2 | Unauthenticated novel prompt sent to `/api/lab3d/experiment` | Returns deterministic fallback (`source: "fallback"`) without calling Gemini |
| 3 | Fake HTML buffer passed to `hasMatchingImageSignature(..., 'image/png')` | Rejected (`false`) |
| 4 | `https://example.com:8443/img.png` passed to `validateExternalImageUrl` | Rejected (`safe: false`) |
| 5 | `GET /api/gmail/messages` with `x-google-token: short` | Rejected with **HTTP 401** |

#### Conclusion
**Fix Verified** - Verified by automated tests in `tests/security.test.ts`.
