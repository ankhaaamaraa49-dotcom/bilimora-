import type {
  ThinkingModalityScore,
  CognitiveCapabilityMetric,
  ErrorDnaRecord,
  SimulationDataPoint,
} from '../types.ts';

export type ReproSource = 'mental_simulation' | 'lab3d' | 'manual';
export type ReproVerificationStatus = 'verified' | 'partial' | 'needs_revision' | 'unverified';

export interface ReproExperimentRecord {
  id: string;
  createdAt: string;
  source: ReproSource;
  scenarioId: string;
  title: string;
  hypothesis: string;
  method: string;
  parameters: Record<string, string | number>;
  observationsCount: number;
  sampleObservations?: SimulationDataPoint[];
  formula?: string;
  resultSummary: string;
  verificationStatus: ReproVerificationStatus;
  checksum: string;
}

export type SevenMetricId =
  | 'logical'
  | 'abstract'
  | 'spatial'
  | 'working_memory'
  | 'attention'
  | 'critical'
  | 'systems';

export interface CognitiveBaselineSnapshot {
  id: string;
  createdAt: string;
  label: string;
  metrics: Record<SevenMetricId, number | null>;
  sampleNote: string;
}

export type EvolutionStage =
  | 'analysis'
  | 'detection'
  | 'hypothesis'
  | 'experiment'
  | 'evaluation'
  | 'adoption';

export interface EvolutionCycleItem {
  id: string;
  createdAt: string;
  stage: EvolutionStage;
  title: string;
  sourceSignal: string;
  hypothesis: string;
  benchmarkMetric: string;
  beforeScore: number | null;
  afterScore: number | null;
  humanApproved: boolean;
}

export type LoopStepId = 'study' | 'experiment' | 'reasoning' | 'knowledge' | 'verify' | 'progress';

export interface CognitiveLoopState {
  activeTopicId: 'newton_second_law' | 'pendulum_period' | 'kepler_third_law' | 'ideal_gas_law';
  completedByTopic: Record<string, LoopStepId[]>;
}

const REPRO_KEY = 'bilimora_repro_records_v1';
const BASELINE_KEY = 'bilimora_cognitive_baselines_v1';
const EVOLUTION_KEY = 'bilimora_evolution_cycles_v1';
const LOOP_KEY = 'bilimora_unified_loop_v1';

/**
 * Deterministic FNV-1a 32-bit checksum encoded in hex so every research record
 * carries a reproducible fingerprint over its inputs, method, formula, and result.
 */
export function computeReproChecksum(payload: {
  scenarioId: string;
  hypothesis: string;
  method: string;
  parameters: Record<string, string | number>;
  formula?: string;
  resultSummary: string;
}): string {
  const canonical = JSON.stringify({
    scenarioId: payload.scenarioId.trim(),
    hypothesis: payload.hypothesis.trim(),
    method: payload.method.trim(),
    parameters: Object.keys(payload.parameters)
      .sort()
      .reduce<Record<string, string | number>>((acc, k) => {
        acc[k] = payload.parameters[k];
        return acc;
      }, {}),
    formula: (payload.formula || '').trim(),
    resultSummary: payload.resultSummary.trim(),
  });

  let hash = 0x811c9dc5;
  for (let i = 0; i < canonical.length; i++) {
    hash ^= canonical.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return `FNV-${(hash >>> 0).toString(16).toUpperCase().padStart(8, '0')}`;
}

function safeReadJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function safeWriteJson(key: string, value: unknown): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Storage quota or private browsing mode
  }
}

export function loadReproRecords(): ReproExperimentRecord[] {
  const list = safeReadJson<ReproExperimentRecord[]>(REPRO_KEY, []);
  return Array.isArray(list) ? list : [];
}

export function saveReproRecord(
  input: Omit<ReproExperimentRecord, 'id' | 'createdAt' | 'checksum'>
): ReproExperimentRecord {
  const checksum = computeReproChecksum({
    scenarioId: input.scenarioId,
    hypothesis: input.hypothesis,
    method: input.method,
    parameters: input.parameters,
    formula: input.formula,
    resultSummary: input.resultSummary,
  });
  const record: ReproExperimentRecord = {
    ...input,
    id: `repro_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    createdAt: new Date().toISOString(),
    checksum,
  };
  const prev = loadReproRecords();
  // Deduplicate identical consecutive runs by checksum
  const next = [record, ...prev.filter((r) => r.checksum !== checksum)].slice(0, 40);
  safeWriteJson(REPRO_KEY, next);
  return record;
}

export function deleteReproRecord(id: string): ReproExperimentRecord[] {
  const next = loadReproRecords().filter((r) => r.id !== id);
  safeWriteJson(REPRO_KEY, next);
  return next;
}

export function exportReproJson(records: ReproExperimentRecord[]): string {
  return JSON.stringify(
    {
      schema: 'bilimora-reproducible-science-lab/v1',
      exportedAt: new Date().toISOString(),
      recordCount: records.length,
      records,
    },
    null,
    2
  );
}

/**
 * Strictly maps real platform metrics into the 7 requested cognitive dimensions.
 * Returns null whenever there is no genuine evidence yet (never invents fake scores or IQ).
 */
export function deriveSevenCognitiveMetrics(
  modalities: ThinkingModalityScore[],
  capabilities: CognitiveCapabilityMetric[]
): Record<SevenMetricId, number | null> {
  const modLevel = (ids: string[]): number | null => {
    const matched = modalities.filter(
      (m) =>
        ids.includes(m.id) &&
        Number.isFinite(m.level) &&
        ((m.evidenceCount || 0) > 0 || (m.tasksAttempted || 0) > 0)
    );
    if (matched.length === 0) return null;
    return Math.round(matched.reduce((s, m) => s + m.level, 0) / matched.length);
  };

  const capScore = (ids: string[]): number | null => {
    const matched = capabilities.filter(
      (c) => ids.includes(c.id) && Number.isFinite(c.score) && c.history.length > 0
    );
    if (matched.length === 0) return null;
    return Math.round(matched.reduce((s, c) => s + c.score, 0) / matched.length);
  };

  return {
    logical: capScore(['logic']) ?? modLevel(['logical', 'analytical']),
    abstract: capScore(['abstract_thinking']) ?? modLevel(['abstract']),
    spatial: capScore(['spatial_thinking']) ?? modLevel(['spatial']),
    working_memory: capScore(['memory']),
    attention: capScore(['attention', 'concentration']),
    critical: capScore(['critical_thinking']) ?? modLevel(['critical', 'scientific']),
    systems: modLevel(['systems']),
  };
}

export function loadBaselines(): CognitiveBaselineSnapshot[] {
  const list = safeReadJson<CognitiveBaselineSnapshot[]>(BASELINE_KEY, []);
  return Array.isArray(list) ? list : [];
}

export function saveBaselineSnapshot(
  metrics: Record<SevenMetricId, number | null>,
  label: string,
  sampleNote: string
): CognitiveBaselineSnapshot[] {
  const snap: CognitiveBaselineSnapshot = {
    id: `base_${Date.now()}`,
    createdAt: new Date().toISOString(),
    label: label.trim() || 'Baseline',
    metrics,
    sampleNote,
  };
  const next = [snap, ...loadBaselines()].slice(0, 12);
  safeWriteJson(BASELINE_KEY, next);
  return next;
}

export function computeComparableDeltas(
  baseline: CognitiveBaselineSnapshot | null,
  current: Record<SevenMetricId, number | null>
): Record<SevenMetricId, number | null> {
  const keys: SevenMetricId[] = [
    'logical',
    'abstract',
    'spatial',
    'working_memory',
    'attention',
    'critical',
    'systems',
  ];
  const out = {} as Record<SevenMetricId, number | null>;
  for (const k of keys) {
    const b = baseline?.metrics[k];
    const c = current[k];
    if (typeof b === 'number' && typeof c === 'number' && b > 0) {
      out[k] = Math.round(((c - b) / b) * 100);
    } else {
      out[k] = null;
    }
  }
  return out;
}

export function loadEvolutionCycles(): EvolutionCycleItem[] {
  const list = safeReadJson<EvolutionCycleItem[]>(EVOLUTION_KEY, []);
  return Array.isArray(list) ? list : [];
}

export function saveEvolutionCycles(items: EvolutionCycleItem[]): void {
  safeWriteJson(EVOLUTION_KEY, items.slice(0, 30));
}

export function buildRealEvolutionWeakZoneHint(
  modalities: ThinkingModalityScore[],
  errorDna: ErrorDnaRecord[] | undefined
): { sourceSignal: string; suggestion: string } | null {
  const withEvidence = modalities.filter((m) => (m.evidenceCount || 0) > 0 || (m.tasksAttempted || 0) > 0);
  if (withEvidence.length > 0) {
    const weakest = [...withEvidence].sort((a, b) => a.level - b.level)[0];
    const n = weakest.evidenceCount || weakest.tasksAttempted || 0;
    return {
      sourceSignal: `${weakest.id}: ${Math.round(weakest.level)}/100 (n=${n})`,
      suggestion: weakest.id,
    };
  }
  if (errorDna && errorDna.length > 0) {
    const topErr = [...errorDna].sort((a, b) => b.count - a.count)[0];
    if (topErr && topErr.count > 0) {
      return {
        sourceSignal: `${topErr.category}: ${topErr.count}`,
        suggestion: topErr.category,
      };
    }
  }
  return null;
}

export function loadLoopState(): CognitiveLoopState {
  const def: CognitiveLoopState = {
    activeTopicId: 'newton_second_law',
    completedByTopic: {},
  };
  const stored = safeReadJson<Partial<CognitiveLoopState>>(LOOP_KEY, def);
  return {
    activeTopicId: stored.activeTopicId || def.activeTopicId,
    completedByTopic: stored.completedByTopic || {},
  };
}

export function saveLoopState(state: CognitiveLoopState): void {
  safeWriteJson(LOOP_KEY, state);
}
