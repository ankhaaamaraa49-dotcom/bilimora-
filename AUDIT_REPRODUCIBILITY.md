# Bilimora — Independent Audit & Reproducibility Guide

This document lets any independent engineer reproduce every verified claim directly from source code, run adversarial checks, and see clearly what is **NOT** yet proven.

## 1. Exact Test Taxonomy (`31` test files, `239` tests, `27` suites)

Run the full suite:
```bash
npm test
```

- **HTTP Integration Tests (ephemeral Express server + real `fetch`):** **9 files**
  - `tests/integration.test.ts`
  - `tests/security.test.ts`
  - `tests/agi_and_hardening.test.ts`
  - `tests/auditHardening.test.ts`
  - `tests/adversarialVerification.test.ts` *(includes 20 parallel HTTP writes + full server shutdown/restart recovery + SSE streaming MODE A guard)*
  - `tests/qualityGate2.test.ts` *(SSE abort/cap stress + live HTTP `/api/chat/stream` MODE A guard, 120-case Mulberry32-seeded Math Verifier benchmark, power analysis/Holm–Bonferroni/SMD stats, corrupted JSON `.bak` recovery, 50 sequential tx counter mutations, and 30 simultaneous same-user HTTP writes)*
  - `tests/learningDynamics.test.ts` *(`BILIMORA Learning Equation v0.1` & coupled `v0.2` research prototype, separate 5-dim vector `K_k..K_m`, zero-leakage by-learner group holdout `train ∩ holdout = ∅`, 5-competency Pearson correlation discriminant matrix, comparable independence ratio `I`, longitudinal gains, admin RBAC on `/api/learning-dynamics/cohort-validation`, and stealth conversational reasoning habits)*
  - `tests/independenceAndTransfer.test.ts`
  - `tests/unit.test.ts` *(contains both unit and HTTP helpers)*
- **Unit, Deterministic Engine & OS-Process Tests:** **22 files**
  - `tests/qualityGate4.test.ts` *(live slow PID lock protection >5s, token-verified release, dead-PID reclaim & 2-process race, calculus operator regex precision & `knownEnv` substitution check, `Coverage` & `SelectiveRisk` selective prediction metrics)*
  - `tests/qualityGate3.test.ts` *(fail-closed SSE 200,000-char buffer overflow emitting zero truncated prefix chars, independent 40-case OOD math benchmark with honest abstentions + `Coverage`/`SelectiveRisk`, real child-process `SIGKILL` crash consistency & dead `.lock` recovery, and 4-process × 10 tx cross-process locking + disjoint-key multi-process writes)*
  - `server/cognitiveService.test.ts`, `tests/aiEvaluation.test.ts`, `tests/chessEngine.test.ts`, `tests/databaseSecurity.test.ts`, `tests/deepResearchMarathon.test.ts`, `tests/geniusEngine.test.ts`, `tests/harvardExamBank.test.ts`, `tests/hypothesisLab.test.ts`, `tests/i18n.test.ts`, `tests/innovation.test.ts`, `tests/liveDiscovery.test.ts`, `tests/markdownSafety.test.ts`, `tests/novelFormula.test.ts`, `tests/ogeMath.test.ts`, `tests/physicsRegression.test.ts`, `tests/reasoningVerifier.test.ts`, `tests/renderKernel.test.ts`, `tests/researchArchive.test.ts`, `tests/shiva_autonomous.test.ts`, `tests/thinkingAndSimulation.test.ts`.
- **Automated Browser E2E Tests (Playwright / Cypress / Puppeteer):** **0 files** *(verified absent in container: `NO_BROWSER_BIN`, `/root/.cache/ms-playwright` has no Chromium revision, `NO_E2E_DEP` in `package.json`; UI flows must be checked in a separate CI environment with Playwright/Chromium installed).*

## 2. Reproduce Key Adversarial & Quality Gate Checks Independently

```bash
# Quality Gate 4: PID/token lock ownership, dead-lock reclaim race, operator filter precision, Coverage/SelectiveRisk
npx tsx --test tests/qualityGate4.test.ts

# Quality Gate 3: fail-closed SSE overflow, 40-case OOD math benchmark, real SIGKILL crash consistency, 4-process locking
npx tsx --test tests/qualityGate3.test.ts

# Quality Gate 2: SSE abort/buffer cap, 120-case seeded Math Verifier benchmark, power/Holm-Bonferroni stats, backup recovery & 30x same-user concurrency
npx tsx --test tests/qualityGate2.test.ts

# Adversarial MODE A (RU/EN/MN/LaTeX/SSE), 16-case Math FP/FN corpus, Welch/Hedges/Wilson stats, concurrency & restart
npx tsx --test tests/adversarialVerification.test.ts

# Batches A-D regression hardening
npx tsx --test tests/auditHardening.test.ts

# Strict lint + TypeScript typecheck
npm run lint

# Production bundle build
npm run build
```

## 3. Known Limitations & Honest Non-Claims

1. **No Browser E2E Suite Yet:** Container has no browser binary, no Playwright Chromium revision, and no E2E dependency (`NO_BROWSER_BIN`, `NO_E2E_DEP`). HTTP integration tests hit Express routes directly; React UI interaction flows require a dedicated CI runner with Playwright + Chromium.
2. **Heuristic Layer in `MODE A` Output Guard (Fail-Closed on Overflow):** `enforceIndependenceOutputGuard` buffers SSE tokens in `independent`/`socrates` modes with a hard `200,000`-character memory cap. On overflow, the buffer is cleared immediately and **0 truncated prefix characters** are emitted (only a safe Russian refusal notice with `finishReason: 'MODE_GUARD_BUFFER_CAP_REACHED'`, `truncated: true`, `validationPassed: false`). While blocking known RU/EN/MN/LaTeX/indirect answer patterns, a determined adversarial LLM could still express an answer cryptically. It is a strong guardrail, not an information-theoretic bound.
3. **Math Verifier Scope, `Coverage` & `SelectiveRisk` (No Lean 4 Kernel):** On the internal 120-case seeded benchmark, `reasoningVerifier.ts` achieved `TP=58, TN=62, FP=0, FN=0`. On the independent 40-case OOD benchmark, `TP=15, TN=12, FP=0, FN=0, AbstainValid=11, AbstainInvalid=2`, giving **`Coverage = 67.5% (27/40)`**, **`SelectiveRisk = 0.0% (0/27)`**, and **`AbstentionRate = 32.5% (13/40)`**. The calculus operator regex avoids false abstentions on ordinary variables (`limit`, `sum`, `prod`, `interval`) while still abstaining on genuine `\lim`, `\int`, `\sum`, `\prod`, `\partial`, `d/dx`, and trailing `dx =` notation. `knownEnv` substitution now verifies bound algebraic equations directly and skips single-variable LHS definitions (fixing the physics `E = m*v^2/2` vs Euler `e` collision). Lean 4 remains explicitly marked `unavailable`.
4. **Statistical Validation Pending Real Human Trial:** `server/utils/researchStats.ts` computes Welch's $t$-test using the **Welch–Satterthwaite `t`-approximation** (explicitly labeled approximate, not exact), 95% CI, Hedges' $g$, Wilson 95% CI, two-proportion transfer test, baseline Pre-test balance SMD, Holm–Bonferroni step-down adjusted `p`-values, and 80%-power required sample size per group (`d=0.2/0.5/0.8`). Confirmatory proof that Bilimora improves unaided human problem-solving requires a randomized real-learner pilot with equal time limits, confounding control, sufficient power, and 7–30 day delayed post-tests.
5. **Multi-Process Lock Protocol & Crash Testing (Documented in `DATABASE.md`):** `runStoreTransaction` uses atomic `O_CREAT|O_EXCL` `.lock` files storing `{ pid, token, createdAt }` + `fsyncSync` on temp file + `rename` + best-effort directory `fsync`. Locks owned by a still-alive PID are never stolen (even if older than 5s); `releaseFileLock` verifies token ownership before unlinking; dead-PID locks are reclaimed safely across racing processes. Hardware-level power loss during OS kernel page-cache flush remains outside userspace test simulation.
6. **Line Count Is Not Quality:** Code volume is reported purely as inventory; maintainability depends on module boundaries, test coverage, and defect removal.
