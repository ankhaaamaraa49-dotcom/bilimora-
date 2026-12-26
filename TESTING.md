# Testing Guide

Bilimora uses the native Node.js test runner executed via `tsx --test` with real assertions and ephemeral Express servers — zero mocked database assertions or no-op placeholders.

## Running Tests

```bash
npm test
```

Runs `tsx --test server/cognitiveService.test.ts tests/*.test.ts` across all **31 test files** (**239 tests**, **27 suites**, all passing — 9 HTTP integration files, 22 unit/engine/OS-process files, 0 browser E2E files; Playwright/Chromium not installed):

1. **Core Security, Auth & Infrastructure**
   - `tests/unit.test.ts` — `scrypt` hashing, HMAC-SHA256 session tokens, CSPRNG OTP, SSRF CIDR checks, `atomicStore` rotation & recovery, ARCHI contracts, deep XHIGH routing
   - `tests/security.test.ts` — OAuth/Firebase verification, forged token rejection, horizontal IDOR & vertical RBAC, SSRF/CSRF blocks, headers, AI prompt injection shield, raster magic bytes, Gmail header validation
   - `tests/databaseSecurity.test.ts` — Firestore rules structure, `BILIMORA_DATA_DIR` isolation, backup integrity
   - `tests/integration.test.ts` — Live Express HTTP lifecycle (`/api/health`, auth sessions, cognitive endpoints, research batteries, predictive L1/L2 cache, Zod validation)
   - `tests/agi_and_hardening.test.ts` — Strict CSP, SHIVA server authority, atomic transactions & schema migrations, PII scrubbing, AGI Safety Core stop & audit log
   - `tests/auditHardening.test.ts` — Regression suite for removed owner fallback password & uniform 5-attempt lockout, `/api/innovation/*` parental-consent & kill-switch enforcement, server-side MODE A enforcement & Unicode answer stripping, Cyrillic SI units & broken math/inequality proofs, zero unmeasured cognitive priors, cohort pilot gates, transfer anti-cheat, and measured benchmark metrics
   - `tests/adversarialVerification.test.ts` — Adversarial MODE A leak suite (RU/EN/MN, LaTeX, SSE streaming buffering), 16-case math verifier FP/FN corpus, Welch/Hedges/Wilson inferential statistics, 20 parallel HTTP writes, and full Express server restart recovery
   - `tests/qualityGate2.test.ts` — Quality Gate 2 suite: pre-aborted SSE emits zero tokens + live HTTP `/api/chat/stream` MODE A guard, 120-case deterministic Mulberry32-seeded Math Verifier benchmark (`TP=58, TN=62, FP=0, FN=0`), power analysis (`d=0.2/0.5/0.8`), Holm–Bonferroni correction, baseline SMD balance, Welch–Satterthwaite approximation note, corrupted JSON `.bak` recovery, 50 rapid store transactions, and 30 simultaneous same-user HTTP writes
   - `tests/qualityGate3.test.ts` — Quality Gate 3 suite: fail-closed SSE `200,000`-char overflow emitting zero truncated prefix chars, independent 40-case OOD math benchmark (`TP=15, TN=12, FP=0, FN=0, AbstainValid=11, AbstainInvalid=2 | Coverage=67.5%, SelectiveRisk=0.0%`), real child-process `SIGKILL` crash consistency & stale `.lock` recovery, and 4-process × 10 tx cross-process locking + disjoint-key multi-process writes
   - `tests/qualityGate4.test.ts` — Quality Gate 4 suite: live slow PID lock protection (>5s), token-verified lock release, dead-PID lock reclaim & 2-process reclaim race (`12/12`), calculus operator regex precision (ordinary `limit`/`sum`/`prod`/`interval` verified vs genuine calculus abstained) + `knownEnv` substitution check (fixing physics `E` vs Euler `e` collision), and exact `Coverage` / `SelectiveRisk` selective prediction metrics
   - `tests/learningDynamics.test.ts` — `BILIMORA Learning Equation v0.1` & coupled `v0.2` research prototype (`K_k..K_m`, differential step invariants, zero-leakage by-learner group holdout `train ∩ holdout = ∅`, 5-competency Pearson correlation discriminant check, comparable independence ratio `I`, longitudinal gains, admin RBAC on `/api/learning-dynamics/cohort-validation`, and stealth conversational reasoning habits)
   - `tests/markdownSafety.test.ts` — Client KaTeX & markdown/HTML sanitization (`trust: false`, XSS prevention)

2. **Mathematics, Reasoning Verifier & Scientific Labs**
   - `tests/reasoningVerifier.test.ts` — Step-by-step Proof Dependency Graph, implicit assumptions, counterexample witnesses, honest Lean 4 boundary, SI bridge
   - `tests/hypothesisLab.test.ts` & `tests/novelFormula.test.ts` — Empirical hypothesis falsification, AST formula verification, deep theorem synthesis
   - `tests/physicsRegression.test.ts` — Kinematics, electrodynamics, optics, and SI dimensional checks
   - `tests/ogeMath.test.ts` & `tests/harvardExamBank.test.ts` — FIPI OGE/EGE parametric generators, Harvard benchmark bank evaluation
   - `tests/liveDiscovery.test.ts` & `tests/deepResearchMarathon.test.ts` — Discovery sessions, checkpointed long-horizon research marathon

3. **Cognitive Science, Simulation & Agent Systems**
   - `server/cognitiveService.test.ts` — 10 cognitive skills, 7 Error DNA dimensions, SM-2 decay, Knowledge Graph, ARCHI 101-agent catalog
   - `tests/thinkingAndSimulation.test.ts` — 9 thinking modalities, 7 cognitive capabilities, 7 mental simulations, 6-DoF DH kinematics, Gibbs thermodynamics, Bilimora Core checksums, Archi 3D vs illustration routing
   - `tests/independenceAndTransfer.test.ts` — Modes A–D metrics, parametric isomorphic transfer & incomplete-data unidentifiability
   - `tests/aiEvaluation.test.ts` & `tests/geniusEngine.test.ts` — Pedagogical Socratic evaluation, agent quality diagnostics
   - `tests/innovation.test.ts` & `tests/researchArchive.test.ts` — AI Council, Idea Genome, invention/research reviews, cohort research archive
   - `tests/shiva_autonomous.test.ts`, `tests/chessEngine.test.ts`, `tests/renderKernel.test.ts`, `tests/i18n.test.ts` — Autonomous SHIVA world logic, chess rules, Safe 3D Render Kernel, RU/MN/EN localization

## Store Isolation

Every server-touching suite creates a unique temporary `BILIMORA_DATA_DIR` in `before()` and deletes it in `after()`, keeping runtime `.server_*.json` stores untouched.
