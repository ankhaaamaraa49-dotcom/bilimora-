import crypto from 'node:crypto';
import { readJsonStore, runStoreTransaction } from '../utils/atomicStore.ts';

/**
 * BILIMORA Learning Equation v0.1 — Research Prototype (Hypothesis, NOT an established psychological law).
 *
 *   dK_j / dt = eta_j * (1 - K_j) * A_j * F_j * R_j * C_j - lambda_j * K_j
 *
 * Strictly separate 5-dimensional competency vector K = [K_k, K_r, K_t, K_i, K_m]:
 *   - K_k: Knowledge
 *   - K_r: Reasoning
 *   - K_t: Transfer
 *   - K_i: Independence (without AI)
 *   - K_m: Memory (retention over time)
 *
 * Do NOT use this prototype as a live grading engine or fabricate eta/lambda parameters before collecting
 * real empirical measurements.
 */

export const LEARNING_DYNAMICS_STORE = '.server_learning_dynamics_store.json';
export const INDEPENDENCE_EPSILON = 1e-3;
export const MIN_SAMPLES_FOR_ESTIMATE = 2;
export const MIN_TRANSITIONS_FOR_FIT = 6;

export type CompetencyDimension = 'knowledge' | 'reasoning' | 'transfer' | 'independence' | 'memory';
export const COMPETENCY_DIMENSIONS: CompetencyDimension[] = [
  'knowledge',
  'reasoning',
  'transfer',
  'independence',
  'memory',
];

export type StudyPhase = 'pre_test' | 'learning_step' | 'post_test' | 'transfer_test' | 'delayed_test';

export interface OperationalFactors {
  /** Active intellectual work by learner, normalized [0, 1]. */
  A: number;
  /** Feedback diagnostic quality, normalized [0, 1]. */
  F: number;
  /** Retrieval & spaced repetition effectiveness, normalized [0, 1]. */
  R: number;
  /** Challenge-level match (task difficulty vs learner state), normalized [0, 1]. */
  C: number;
}

export interface LearningMeasurement {
  id: string;
  recordedAt: string;
  timestampDays: number;
  phase: StudyPhase;
  dimension: CompetencyDimension;
  /** Measured performance normalized strictly to [0, 1]. */
  score: number;
  /** Optional operational factors recorded during a learning step. */
  factors?: OperationalFactors;
  /** Optional comparable task performance without AI assistance, [0, 1]. */
  pIndependent?: number;
  /** Optional comparable task performance with AI assistance, [0, 1]. */
  pAssisted?: number;
  /** Optional task difficulty tag [0, 1] used to check comparability between independent & assisted scores. */
  difficulty?: number;
  note?: string;
}

export interface DimensionEstimate {
  dimension: CompetencyDimension;
  symbol: 'K_k' | 'K_r' | 'K_t' | 'K_i' | 'K_m';
  sampleCount: number;
  status: 'insufficient_data' | 'exploratory_estimate';
  mean: number | null;
  standardError: number | null;
  ci95: [number, number] | null;
  latestScore: number | null;
  latestPhase: StudyPhase | null;
}

export interface IndependenceComparisonSummary {
  status: 'insufficient_data' | 'exploratory_estimate';
  comparablePairsCount: number;
  pIndependentMean: number | null;
  pAssistedMean: number | null;
  /** I = P_independent / (P_assisted + epsilon). Exposed alongside raw components, NEVER as sole score. */
  ratioI: number | null;
  epsilon: number;
  comparabilityWarning: string;
}

export interface LongitudinalGains {
  /** G_immediate = K_post - K_pre (mean across available paired knowledge/reasoning scores, or null). */
  gImmediate: number | null;
  /** G_retention = K_delayed - K_pre (7-30 day delayed unaided test minus pre-test). */
  gRetention: number | null;
  /** G_transfer = T_post - T_pre (unfamiliar transfer tasks post minus pre). */
  gTransfer: number | null;
  /** Change in unaided independence score from pre to delayed/post. */
  independenceDelta: number | null;
  status: 'insufficient_data' | 'exploratory_pilot';
  missingPhases: StudyPhase[];
}

export interface DynamicsFitEvaluation {
  status: 'insufficient_data' | 'exploratory_fit';
  dimension: CompetencyDimension;
  transitionsCount: number;
  trainCount: number;
  holdoutCount: number;
  fittedEta: number | null;
  fittedLambda: number | null;
  modelHoldoutRmse: number | null;
  persistenceBaselineRmse: number | null;
  meanBaselineRmse: number | null;
  beatsPersistenceBaseline: boolean | null;
  beatsMeanBaseline: boolean | null;
  disclaimer: string;
}

export interface LearningDynamicsState {
  userId: string;
  modelVersion: 'BILIMORA_LEARNING_EQUATION_v0.1';
  scientificStatus: 'hypothesis_research_prototype';
  equation: 'dK_j/dt = eta_j * (1 - K_j) * A_j * F_j * R_j * C_j - lambda_j * K_j';
  measurements: LearningMeasurement[];
  dimensions: Record<CompetencyDimension, DimensionEstimate>;
  independence: IndependenceComparisonSummary;
  gains: LongitudinalGains;
  disclaimer: string;
}

const DIMENSION_SYMBOLS: Record<CompetencyDimension, 'K_k' | 'K_r' | 'K_t' | 'K_i' | 'K_m'> = {
  knowledge: 'K_k',
  reasoning: 'K_r',
  transfer: 'K_t',
  independence: 'K_i',
  memory: 'K_m',
};

function clamp01(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.max(0, Math.min(1, value));
}

function round4(value: number): number {
  return Math.round(value * 10000) / 10000;
}

/**
 * Pure single-step dynamics equation for BILIMORA Learning Equation v0.1:
 *   dK/dt = eta * (1 - K) * A * F * R * C - lambda * K
 * Returns dK/dt and Euler-updated K_{t+dt} clamped to [0, 1].
 */
export function computeLearningDynamicsStep(params: {
  kCurrent: number;
  eta: number;
  lambda: number;
  factors: OperationalFactors;
  dtDays: number;
}): { dKdt: number; kNext: number } {
  const k = clamp01(params.kCurrent);
  const eta = Math.max(0, params.eta);
  const lambda = Math.max(0, params.lambda);
  const A = clamp01(params.factors.A);
  const F = clamp01(params.factors.F);
  const R = clamp01(params.factors.R);
  const C = clamp01(params.factors.C);
  const dt = Math.max(0, params.dtDays);

  const dKdt = eta * (1 - k) * A * F * R * C - lambda * k;
  const kNext = clamp01(k + dKdt * dt);
  return { dKdt, kNext };
}

/**
 * Computes comparable independence metric I = P_independent / (P_assisted + epsilon)
 * while always returning raw components separately so the ratio is never used blindly.
 */
export function computeIndependenceRatio(
  pIndependent: number,
  pAssisted: number,
  epsilon: number = INDEPENDENCE_EPSILON
): number {
  const pInd = clamp01(pIndependent);
  const pAss = clamp01(pAssisted);
  const eps = Math.max(1e-9, epsilon);
  return round4(pInd / (pAss + eps));
}

function mean(values: number[]): number {
  return values.reduce((acc, v) => acc + v, 0) / values.length;
}

function sampleStdErr(values: number[]): number {
  if (values.length < 2) return 0;
  const m = mean(values);
  const variance = values.reduce((acc, v) => acc + (v - m) ** 2, 0) / (values.length - 1);
  return Math.sqrt(variance / values.length);
}

function summarizeDimension(
  dimension: CompetencyDimension,
  all: LearningMeasurement[]
): DimensionEstimate {
  const items = all.filter((m) => m.dimension === dimension);
  const n = items.length;
  const latest = n > 0 ? items[n - 1] : null;

  if (n < MIN_SAMPLES_FOR_ESTIMATE) {
    return {
      dimension,
      symbol: DIMENSION_SYMBOLS[dimension],
      sampleCount: n,
      status: 'insufficient_data',
      mean: null,
      standardError: null,
      ci95: null,
      latestScore: latest ? round4(latest.score) : null,
      latestPhase: latest ? latest.phase : null,
    };
  }

  const scores = items.map((m) => m.score);
  const m = mean(scores);
  const se = sampleStdErr(scores);
  // Conservative exploratory 95% interval (normal approx, clipped to [0, 1])
  const half = 1.96 * se;
  return {
    dimension,
    symbol: DIMENSION_SYMBOLS[dimension],
    sampleCount: n,
    status: 'exploratory_estimate',
    mean: round4(m),
    standardError: round4(se),
    ci95: [round4(clamp01(m - half)), round4(clamp01(m + half))],
    latestScore: latest ? round4(latest.score) : null,
    latestPhase: latest ? latest.phase : null,
  };
}

function summarizeIndependence(all: LearningMeasurement[]): IndependenceComparisonSummary {
  const pairs = all.filter(
    (m) => typeof m.pIndependent === 'number' && typeof m.pAssisted === 'number'
  );
  if (pairs.length < MIN_SAMPLES_FOR_ESTIMATE) {
    return {
      status: 'insufficient_data',
      comparablePairsCount: pairs.length,
      pIndependentMean: null,
      pAssistedMean: null,
      ratioI: null,
      epsilon: INDEPENDENCE_EPSILON,
      comparabilityWarning:
        'Недостаточно сопоставимых пар измерений (требуется минимум 2 пары заданий одинаковой сложности). Показатели не рассчитываются.',
    };
  }

  const pIndMean = mean(pairs.map((p) => clamp01(p.pIndependent!)));
  const pAssMean = mean(pairs.map((p) => clamp01(p.pAssisted!)));
  return {
    status: 'exploratory_estimate',
    comparablePairsCount: pairs.length,
    pIndependentMean: round4(pIndMean),
    pAssistedMean: round4(pAssMean),
    ratioI: computeIndependenceRatio(pIndMean, pAssMean, INDEPENDENCE_EPSILON),
    epsilon: INDEPENDENCE_EPSILON,
    comparabilityWarning:
      'Отношение I = P_independent / (P_assisted + ε) нельзя использовать как единственную оценку: всегда рассматривайте P_independent и P_assisted раздельно и проверяйте сопоставимость сложности.',
  };
}

function avgPhaseScore(
  all: LearningMeasurement[],
  phases: StudyPhase[],
  dims: CompetencyDimension[]
): number | null {
  const matched = all.filter((m) => phases.includes(m.phase) && dims.includes(m.dimension));
  if (matched.length === 0) return null;
  return round4(mean(matched.map((m) => m.score)));
}

function summarizeGains(all: LearningMeasurement[]): LongitudinalGains {
  const coreDims: CompetencyDimension[] = ['knowledge', 'reasoning'];
  const kPre = avgPhaseScore(all, ['pre_test'], coreDims);
  const kPost = avgPhaseScore(all, ['post_test'], coreDims);
  const kDelayed = avgPhaseScore(all, ['delayed_test'], ['memory', 'knowledge', 'reasoning']);
  const tPre = avgPhaseScore(all, ['pre_test'], ['transfer']);
  const tPost = avgPhaseScore(all, ['post_test', 'transfer_test'], ['transfer']);
  const iPre = avgPhaseScore(all, ['pre_test'], ['independence']);
  const iPost = avgPhaseScore(all, ['post_test', 'delayed_test'], ['independence']);

  const presentPhases = new Set(all.map((m) => m.phase));
  const missingPhases: StudyPhase[] = (
    ['pre_test', 'learning_step', 'post_test', 'transfer_test', 'delayed_test'] as StudyPhase[]
  ).filter((p) => !presentPhases.has(p));

  const gImmediate = kPre !== null && kPost !== null ? round4(kPost - kPre) : null;
  const gRetention = kPre !== null && kDelayed !== null ? round4(kDelayed - kPre) : null;
  const gTransfer = tPre !== null && tPost !== null ? round4(tPost - tPre) : null;
  const independenceDelta = iPre !== null && iPost !== null ? round4(iPost - iPre) : null;

  const hasAnyGain =
    gImmediate !== null || gRetention !== null || gTransfer !== null || independenceDelta !== null;

  return {
    gImmediate,
    gRetention,
    gTransfer,
    independenceDelta,
    status: hasAnyGain ? 'exploratory_pilot' : 'insufficient_data',
    missingPhases,
  };
}

function buildStateFromMeasurements(userId: string, measurements: LearningMeasurement[]): LearningDynamicsState {
  const dimensions = {} as Record<CompetencyDimension, DimensionEstimate>;
  for (const dim of COMPETENCY_DIMENSIONS) {
    dimensions[dim] = summarizeDimension(dim, measurements);
  }
  return {
    userId,
    modelVersion: 'BILIMORA_LEARNING_EQUATION_v0.1',
    scientificStatus: 'hypothesis_research_prototype',
    equation: 'dK_j/dt = eta_j * (1 - K_j) * A_j * F_j * R_j * C_j - lambda_j * K_j',
    measurements,
    dimensions,
    independence: summarizeIndependence(measurements),
    gains: summarizeGains(measurements),
    disclaimer:
      'Исследовательский прототип и проверяемая гипотеза, не доказанный закон психологии и не механизм выставления когнитивных оценок.',
  };
}

type StoreShape = Record<string, LearningMeasurement[]>;

export function getLearningDynamicsState(userId: string): LearningDynamicsState {
  const store = readJsonStore<StoreShape>(LEARNING_DYNAMICS_STORE, {});
  const items = Array.isArray(store[userId]) ? store[userId] : [];
  return buildStateFromMeasurements(userId, items);
}

export function recordLearningMeasurement(
  userId: string,
  input: Omit<LearningMeasurement, 'id' | 'recordedAt'>
): LearningDynamicsState {
  const entry: LearningMeasurement = {
    id: `ld_${crypto.randomBytes(6).toString('hex')}`,
    recordedAt: new Date().toISOString(),
    timestampDays: Number.isFinite(input.timestampDays) ? Math.max(0, input.timestampDays) : 0,
    phase: input.phase,
    dimension: input.dimension,
    score: clamp01(input.score),
    ...(input.factors
      ? {
          factors: {
            A: clamp01(input.factors.A),
            F: clamp01(input.factors.F),
            R: clamp01(input.factors.R),
            C: clamp01(input.factors.C),
          },
        }
      : {}),
    ...(typeof input.pIndependent === 'number' ? { pIndependent: clamp01(input.pIndependent) } : {}),
    ...(typeof input.pAssisted === 'number' ? { pAssisted: clamp01(input.pAssisted) } : {}),
    ...(typeof input.difficulty === 'number' ? { difficulty: clamp01(input.difficulty) } : {}),
    ...(input.note ? { note: String(input.note).slice(0, 300) } : {}),
  };

  const tx = runStoreTransaction<StoreShape>(LEARNING_DYNAMICS_STORE, {}, (cur) => {
    const existing = Array.isArray(cur[userId]) ? cur[userId] : [];
    const nextList = [...existing, entry].sort((a, b) => a.timestampDays - b.timestampDays);
    return {
      ...cur,
      [userId]: nextList,
    };
  });

  if (!tx.committed || !tx.data) {
    throw new Error(tx.error || 'LEARNING_DYNAMICS_PERSIST_FAILED');
  }

  return buildStateFromMeasurements(userId, tx.data[userId] || []);
}

function rmse(errors: number[]): number {
  if (errors.length === 0) return 0;
  return Math.sqrt(errors.reduce((acc, e) => acc + e * e, 0) / errors.length);
}

/**
 * Fits (eta_j, lambda_j) strictly on a chronological train split and evaluates out-of-sample holdout RMSE
 * against naive persistence (K_{t+1} = K_t) and mean baselines. Refuses to fit if fewer than 6 transitions exist.
 */
export function fitAndEvaluateLearningDynamics(
  userId: string,
  dimension: CompetencyDimension
): DynamicsFitEvaluation {
  const state = getLearningDynamicsState(userId);
  const series = state.measurements
    .filter((m) => m.dimension === dimension)
    .sort((a, b) => a.timestampDays - b.timestampDays);

  interface Transition {
    kCurr: number;
    kNext: number;
    dtDays: number;
    factors: OperationalFactors;
  }
  const transitions: Transition[] = [];
  for (let i = 0; i < series.length - 1; i++) {
    const curr = series[i];
    const next = series[i + 1];
    const dt = next.timestampDays - curr.timestampDays;
    if (dt > 0 && next.factors) {
      transitions.push({
        kCurr: curr.score,
        kNext: next.score,
        dtDays: dt,
        factors: next.factors,
      });
    }
  }

  if (transitions.length < MIN_TRANSITIONS_FOR_FIT) {
    return {
      status: 'insufficient_data',
      dimension,
      transitionsCount: transitions.length,
      trainCount: 0,
      holdoutCount: 0,
      fittedEta: null,
      fittedLambda: null,
      modelHoldoutRmse: null,
      persistenceBaselineRmse: null,
      meanBaselineRmse: null,
      beatsPersistenceBaseline: null,
      beatsMeanBaseline: null,
      disclaimer: `Для оценки параметров (η, λ) на независимой выборке требуется минимум ${MIN_TRANSITIONS_FOR_FIT} переходов с факторами (A, F, R, C) и dt > 0.`,
    };
  }

  const splitIdx = Math.max(2, Math.min(transitions.length - 2, Math.floor(transitions.length * 0.7)));
  const train = transitions.slice(0, splitIdx);
  const holdout = transitions.slice(splitIdx);

  let bestEta = 0;
  let bestLambda = 0;
  let bestTrainRmse = Infinity;

  // Transparent deterministic grid search strictly over train split
  for (let eta = 0; eta <= 1.2; eta += 0.05) {
    for (let lambda = 0; lambda <= 0.4; lambda += 0.02) {
      const errs = train.map((t) => {
        const pred = computeLearningDynamicsStep({
          kCurrent: t.kCurr,
          eta,
          lambda,
          factors: t.factors,
          dtDays: t.dtDays,
        }).kNext;
        return pred - t.kNext;
      });
      const r = rmse(errs);
      if (r < bestTrainRmse) {
        bestTrainRmse = r;
        bestEta = round4(eta);
        bestLambda = round4(lambda);
      }
    }
  }

  const modelHoldoutRmse = rmse(
    holdout.map((t) => {
      const pred = computeLearningDynamicsStep({
        kCurrent: t.kCurr,
        eta: bestEta,
        lambda: bestLambda,
        factors: t.factors,
        dtDays: t.dtDays,
      }).kNext;
      return pred - t.kNext;
    })
  );
  const persistenceBaselineRmse = rmse(holdout.map((t) => t.kCurr - t.kNext));
  const trainTargetMean = mean(train.map((t) => t.kNext));
  const meanBaselineRmse = rmse(holdout.map((t) => trainTargetMean - t.kNext));

  return {
    status: 'exploratory_fit',
    dimension,
    transitionsCount: transitions.length,
    trainCount: train.length,
    holdoutCount: holdout.length,
    fittedEta: bestEta,
    fittedLambda: bestLambda,
    modelHoldoutRmse: round4(modelHoldoutRmse),
    persistenceBaselineRmse: round4(persistenceBaselineRmse),
    meanBaselineRmse: round4(meanBaselineRmse),
    beatsPersistenceBaseline: modelHoldoutRmse < persistenceBaselineRmse,
    beatsMeanBaseline: modelHoldoutRmse < meanBaselineRmse,
    disclaimer:
      'Оценка выполнена на малой исследовательской выборке. Превосходство над базовыми моделями требует подтверждения на независимой когорте учеников.',
  };
}

export const MIN_LEARNERS_FOR_GROUP_FIT = 4;
export const REDUNDANCY_CORRELATION_THRESHOLD = 0.85;

export interface CoupledDynamicsStepResult {
  dKdt: Record<CompetencyDimension, number>;
  kNext: Record<CompetencyDimension, number>;
}

/**
 * Research Prototype v0.2 — Coupled 5-dimensional learning dynamics:
 *   dK_j/dt = eta_j * (1 - K_j) * A_j*F_j*R_j*C_j
 *           + sum_{m != j} W_{jm} * K_m * (1 - K_j)
 *           - lambda_j * K_j
 *
 * Strictly reduces to decoupled v0.1 when all off-diagonal W_{jm} = 0.
 * Zero pre-fitted coupling weights are assumed; researchers must estimate W from empirical cohort data.
 */
export function computeCoupledLearningStep(params: {
  kVector: Record<CompetencyDimension, number>;
  eta: Record<CompetencyDimension, number>;
  lambda: Record<CompetencyDimension, number>;
  factorsByDim: Record<CompetencyDimension, OperationalFactors>;
  couplingMatrixW?: Partial<Record<CompetencyDimension, Partial<Record<CompetencyDimension, number>>>>;
  dtDays: number;
}): CoupledDynamicsStepResult {
  const dt = Math.max(0, params.dtDays);
  const dKdt = {} as Record<CompetencyDimension, number>;
  const kNext = {} as Record<CompetencyDimension, number>;

  for (const j of COMPETENCY_DIMENSIONS) {
    const kj = clamp01(params.kVector[j]);
    const base = computeLearningDynamicsStep({
      kCurrent: kj,
      eta: params.eta[j],
      lambda: params.lambda[j],
      factors: params.factorsByDim[j],
      dtDays: 0,
    }).dKdt;

    let couplingSum = 0;
    const row = params.couplingMatrixW?.[j];
    if (row) {
      for (const m of COMPETENCY_DIMENSIONS) {
        if (m === j) continue; // Diagonal forced to 0
        const w = row[m];
        if (typeof w === 'number' && Number.isFinite(w)) {
          couplingSum += w * clamp01(params.kVector[m]) * (1 - kj);
        }
      }
    }

    const totalRate = base + couplingSum;
    dKdt[j] = totalRate;
    kNext[j] = clamp01(kj + totalRate * dt);
  }

  return { dKdt, kNext };
}

export interface LearnerHoldoutEvaluation {
  status: 'insufficient_data' | 'exploratory_group_holdout';
  dimension: CompetencyDimension;
  totalLearners: number;
  trainLearnerIds: string[];
  holdoutLearnerIds: string[];
  trainTransitionsCount: number;
  holdoutTransitionsCount: number;
  zeroLearnerLeakageVerified: boolean;
  fittedEta: number | null;
  fittedLambda: number | null;
  modelHoldoutRmse: number | null;
  persistenceBaselineRmse: number | null;
  meanBaselineRmse: number | null;
  beatsPersistenceBaseline: boolean | null;
  beatsMeanBaseline: boolean | null;
  disclaimer: string;
}

/**
 * Evaluates Learning Equation v0.1 using a STRICT BY-LEARNER group holdout split
 * (trainLearners ∩ holdoutLearners = ∅) so one learner's attempts never leak across train and validation.
 */
export function evaluateCohortByLearnerHoldout(
  dimension: CompetencyDimension,
  storeOverride?: StoreShape
): LearnerHoldoutEvaluation {
  const store = storeOverride ?? readJsonStore<StoreShape>(LEARNING_DYNAMICS_STORE, {});

  interface Transition {
    userId: string;
    kCurr: number;
    kNext: number;
    dtDays: number;
    factors: OperationalFactors;
  }

  const transitionsByLearner = new Map<string, Transition[]>();
  for (const [userId, rawList] of Object.entries(store)) {
    if (!Array.isArray(rawList)) continue;
    const series = rawList
      .filter((m) => m.dimension === dimension)
      .sort((a, b) => a.timestampDays - b.timestampDays);
    const list: Transition[] = [];
    for (let i = 0; i < series.length - 1; i++) {
      const curr = series[i];
      const next = series[i + 1];
      const dt = next.timestampDays - curr.timestampDays;
      if (dt > 0 && next.factors) {
        list.push({
          userId,
          kCurr: curr.score,
          kNext: next.score,
          dtDays: dt,
          factors: next.factors,
        });
      }
    }
    if (list.length > 0) {
      transitionsByLearner.set(userId, list);
    }
  }

  const eligibleLearners = Array.from(transitionsByLearner.keys()).sort();
  if (eligibleLearners.length < MIN_LEARNERS_FOR_GROUP_FIT) {
    return {
      status: 'insufficient_data',
      dimension,
      totalLearners: eligibleLearners.length,
      trainLearnerIds: [],
      holdoutLearnerIds: [],
      trainTransitionsCount: 0,
      holdoutTransitionsCount: 0,
      zeroLearnerLeakageVerified: true,
      fittedEta: null,
      fittedLambda: null,
      modelHoldoutRmse: null,
      persistenceBaselineRmse: null,
      meanBaselineRmse: null,
      beatsPersistenceBaseline: null,
      beatsMeanBaseline: null,
      disclaimer: `Для проверки без утечки между учениками требуется минимум ${MIN_LEARNERS_FOR_GROUP_FIT} независимых учеников с переходами (сейчас: ${eligibleLearners.length}).`,
    };
  }

  const splitIdx = Math.max(2, Math.min(eligibleLearners.length - 2, Math.floor(eligibleLearners.length * 0.7)));
  const trainLearnerIds = eligibleLearners.slice(0, splitIdx);
  const holdoutLearnerIds = eligibleLearners.slice(splitIdx);
  const trainSet = new Set(trainLearnerIds);
  const zeroLeakage = holdoutLearnerIds.every((id) => !trainSet.has(id));

  const train = trainLearnerIds.flatMap((id) => transitionsByLearner.get(id) || []);
  const holdout = holdoutLearnerIds.flatMap((id) => transitionsByLearner.get(id) || []);

  let bestEta = 0;
  let bestLambda = 0;
  let bestTrainRmse = Infinity;

  for (let eta = 0; eta <= 1.2; eta += 0.05) {
    for (let lambda = 0; lambda <= 0.4; lambda += 0.02) {
      const errs = train.map((t) => {
        const pred = computeLearningDynamicsStep({
          kCurrent: t.kCurr,
          eta,
          lambda,
          factors: t.factors,
          dtDays: t.dtDays,
        }).kNext;
        return pred - t.kNext;
      });
      const r = rmse(errs);
      if (r < bestTrainRmse) {
        bestTrainRmse = r;
        bestEta = round4(eta);
        bestLambda = round4(lambda);
      }
    }
  }

  const modelHoldoutRmse = rmse(
    holdout.map((t) => {
      const pred = computeLearningDynamicsStep({
        kCurrent: t.kCurr,
        eta: bestEta,
        lambda: bestLambda,
        factors: t.factors,
        dtDays: t.dtDays,
      }).kNext;
      return pred - t.kNext;
    })
  );
  const persistenceBaselineRmse = rmse(holdout.map((t) => t.kCurr - t.kNext));
  const trainMean = mean(train.map((t) => t.kNext));
  const meanBaselineRmse = rmse(holdout.map((t) => trainMean - t.kNext));

  return {
    status: 'exploratory_group_holdout',
    dimension,
    totalLearners: eligibleLearners.length,
    trainLearnerIds,
    holdoutLearnerIds,
    trainTransitionsCount: train.length,
    holdoutTransitionsCount: holdout.length,
    zeroLearnerLeakageVerified: zeroLeakage,
    fittedEta: bestEta,
    fittedLambda: bestLambda,
    modelHoldoutRmse: round4(modelHoldoutRmse),
    persistenceBaselineRmse: round4(persistenceBaselineRmse),
    meanBaselineRmse: round4(meanBaselineRmse),
    beatsPersistenceBaseline: modelHoldoutRmse < persistenceBaselineRmse,
    beatsMeanBaseline: modelHoldoutRmse < meanBaselineRmse,
    disclaimer:
      'Групповое разбиение выполнено строго по ученикам (train ∩ holdout = ∅). Результат остаётся исследовательской оценкой до проверки на репрезентативной когорте.',
  };
}

function pearsonCorrelation(xs: number[], ys: number[]): number | null {
  if (xs.length !== ys.length || xs.length < MIN_LEARNERS_FOR_GROUP_FIT) return null;
  const mx = mean(xs);
  const my = mean(ys);
  let num = 0;
  let dx2 = 0;
  let dy2 = 0;
  for (let i = 0; i < xs.length; i++) {
    const dx = xs[i] - mx;
    const dy = ys[i] - my;
    num += dx * dy;
    dx2 += dx * dx;
    dy2 += dy * dy;
  }
  const denom = Math.sqrt(dx2 * dy2);
  if (denom <= 1e-12) return null;
  return round4(Math.max(-1, Math.min(1, num / denom)));
}

export interface CompetencyCorrelationReport {
  status: 'insufficient_data' | 'exploratory_matrix';
  thresholdAbsR: number;
  matrix: Record<CompetencyDimension, Record<CompetencyDimension, number | null>>;
  pairSampleCounts: Record<CompetencyDimension, Record<CompetencyDimension, number>>;
  potentialRedundancyWarnings: Array<{
    dimA: CompetencyDimension;
    dimB: CompetencyDimension;
    r: number;
    n: number;
    note: string;
  }>;
  disclaimer: string;
}

/**
 * Computes pairwise Pearson correlation across learners' dimension means
 * to test discriminant validity of [K_k, K_r, K_t, K_i, K_m].
 */
export function computeCompetencyCorrelationMatrix(
  storeOverride?: StoreShape
): CompetencyCorrelationReport {
  const store = storeOverride ?? readJsonStore<StoreShape>(LEARNING_DYNAMICS_STORE, {});
  const learnerMeans = new Map<string, Partial<Record<CompetencyDimension, number>>>();

  for (const [userId, items] of Object.entries(store)) {
    if (!Array.isArray(items) || items.length === 0) continue;
    const byDim: Partial<Record<CompetencyDimension, number>> = {};
    for (const dim of COMPETENCY_DIMENSIONS) {
      const scores = items.filter((m) => m.dimension === dim).map((m) => m.score);
      if (scores.length > 0) {
        byDim[dim] = mean(scores);
      }
    }
    learnerMeans.set(userId, byDim);
  }

  const matrix = {} as Record<CompetencyDimension, Record<CompetencyDimension, number | null>>;
  const pairSampleCounts = {} as Record<CompetencyDimension, Record<CompetencyDimension, number>>;
  const potentialRedundancyWarnings: CompetencyCorrelationReport['potentialRedundancyWarnings'] = [];
  let hasAnyPair = false;

  for (let i = 0; i < COMPETENCY_DIMENSIONS.length; i++) {
    const a = COMPETENCY_DIMENSIONS[i];
    matrix[a] = {} as Record<CompetencyDimension, number | null>;
    pairSampleCounts[a] = {} as Record<CompetencyDimension, number>;
    for (let j = 0; j < COMPETENCY_DIMENSIONS.length; j++) {
      const b = COMPETENCY_DIMENSIONS[j];
      const xs: number[] = [];
      const ys: number[] = [];
      for (const m of learnerMeans.values()) {
        if (typeof m[a] === 'number' && typeof m[b] === 'number') {
          xs.push(m[a]!);
          ys.push(m[b]!);
        }
      }
      pairSampleCounts[a][b] = xs.length;
      if (a === b) {
        matrix[a][b] = xs.length >= MIN_LEARNERS_FOR_GROUP_FIT ? 1 : null;
        continue;
      }
      const r = pearsonCorrelation(xs, ys);
      matrix[a][b] = r;
      if (r !== null) {
        hasAnyPair = true;
        if (i < j && Math.abs(r) >= REDUNDANCY_CORRELATION_THRESHOLD) {
          potentialRedundancyWarnings.push({
            dimA: a,
            dimB: b,
            r,
            n: xs.length,
            note: `Высокая корреляция (|r|=${Math.abs(r).toFixed(2)} ≥ ${REDUNDANCY_CORRELATION_THRESHOLD}): проверьте, не измеряют ли ${a} и ${b} один общий фактор.`,
          });
        }
      }
    }
  }

  return {
    status: hasAnyPair ? 'exploratory_matrix' : 'insufficient_data',
    thresholdAbsR: REDUNDANCY_CORRELATION_THRESHOLD,
    matrix,
    pairSampleCounts,
    potentialRedundancyWarnings,
    disclaimer:
      'Корреляция проверяет возможную избыточность компетенций, но сама по себе не доказывает причинность или скрытую факторную структуру.',
  };
}
