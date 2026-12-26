import type { UserCognitiveProfile } from '../../types.ts';
import type { InnovationProgress } from './innovationProgress.ts';

export type DnaStrategyKey = 'visual' | 'algebraic' | 'experimental' | 'first_principles';

export interface DnaReflection {
  id: string;
  strategy: DnaStrategyKey;
  note: string;
  ts: string;
}

export interface DnaDimensionSnapshot {
  id: 'logic_chain' | 'perception' | 'strategy' | 'abstraction' | 'error_awareness';
  score: number;
  hasData: boolean;
}

export interface CognitiveDnaSnapshot {
  hasAnyEvidence: boolean;
  dimensions: DnaDimensionSnapshot[];
  weakestId: DnaDimensionSnapshot['id'];
  strategyCounts: Record<DnaStrategyKey, number>;
  sparkPoints: number[];
  hasTrajectory: boolean;
}

/**
 * Computes honest, evidence-backed Cognitive DNA scores without inventing
 * baseline percentages or synthetic growth curves when no practice exists.
 */
export function computeCognitiveDnaSnapshot(
  profile: UserCognitiveProfile | null,
  progress: InnovationProgress | undefined,
  reflections: DnaReflection[]
): CognitiveDnaSnapshot {
  const hf = profile?.humanFirst;
  const lawsCount = progress?.lawsDiscovered.length ?? 0;
  const errorsPassed = progress?.errorDrillsPassed.length ?? 0;
  const rawGalaxies = progress?.galaxiesExplored.length ?? 0;
  // Ignore default starting galaxy 1 unless user actually explored 2+ or did other activities
  const exploredBeyondStart = Math.max(0, rawGalaxies - 1);
  const debatesCount = progress?.councilDebates ?? 0;
  const researchCount = progress?.researchReviews ?? 0;

  const selfCount = hf?.selfSolvedCount ?? 0;
  const assistedCount = hf?.assistedSolvedCount ?? 0;
  const reverseCount = hf?.reverseLearningSessions ?? 0;
  const transferAttempted = hf?.transferTasksAttempted ?? 0;
  const transferSolved = hf?.transferTasksSolved ?? 0;
  const totalDecisions = selfCount + assistedCount + reverseCount + (hf?.directAnswerRequests ?? 0);

  const errRecords = profile?.errorDna ? Object.values(profile.errorDna) : [];
  const errEntries = errRecords.reduce((acc, rec) => acc + (rec?.count || 0), 0);

  const skillEntries = profile?.skills ? Object.values(profile.skills) : [];
  const completedSkillTasks = skillEntries.reduce((acc, s) => acc + (s?.tasksCompleted || 0), 0);

  const strategyCounts: Record<DnaStrategyKey, number> = {
    first_principles: 0,
    visual: 0,
    algebraic: 0,
    experimental: 0,
  };
  for (const r of reflections) {
    if (r && r.strategy in strategyCounts) {
      strategyCounts[r.strategy] += 1;
    }
  }

  const hasLogicData =
    debatesCount > 0 ||
    researchCount > 0 ||
    totalDecisions > 0 ||
    (hf?.argumentationScore ?? 0) > 0;
  const logicScore = hasLogicData
    ? Math.max(
        5,
        Math.min(
          98,
          Math.round(
            (hf?.argumentationScore ?? 0) * 0.5 +
              (totalDecisions > 0 ? (hf?.independenceRatio ?? 0) * 0.3 : 0) +
              debatesCount * 10 +
              researchCount * 12
          )
        )
      )
    : 0;

  const hasPerceptionData =
    (hf?.explanationScore ?? 0) > 0 || reverseCount > 0 || exploredBeyondStart > 0 || completedSkillTasks > 0;
  const perceptionScore = hasPerceptionData
    ? Math.max(
        5,
        Math.min(
          98,
          Math.round(
            (hf?.explanationScore ?? 0) * 0.65 +
              exploredBeyondStart * 14 +
              Math.min(25, completedSkillTasks * 4)
          )
        )
      )
    : 0;

  const distinctStrategiesUsed = Object.values(strategyCounts).filter((c) => c > 0).length;
  const hasStrategyData = reflections.length > 0 || selfCount > 0 || lawsCount > 0;
  const strategyScore = hasStrategyData
    ? Math.max(
        5,
        Math.min(
          98,
          Math.round(
            distinctStrategiesUsed * 15 +
              Math.min(25, reflections.length * 5) +
              Math.min(25, selfCount * 5) +
              lawsCount * 10
          )
        )
      )
    : 0;

  const hasAbstractionData = transferAttempted > 0 || lawsCount > 0 || exploredBeyondStart > 0;
  const transferRatio =
    transferAttempted > 0 ? Math.round((transferSolved / transferAttempted) * 100) : 0;
  const abstractionScore = hasAbstractionData
    ? Math.max(
        5,
        Math.min(98, Math.round(transferRatio * 0.7 + lawsCount * 15 + exploredBeyondStart * 8))
      )
    : 0;

  const hasErrorData = errorsPassed > 0 || errEntries > 0 || selfCount > 0;
  const errorScore = hasErrorData
    ? Math.max(
        5,
        Math.min(
          98,
          Math.round(
            Math.min(50, errorsPassed * 16) +
              Math.min(35, selfCount * 6) +
              Math.min(15, (hf?.errorsFoundCount ?? 0) * 5) -
              Math.min(20, errEntries * 2)
          )
        )
      )
    : 0;

  const dimensions: DnaDimensionSnapshot[] = [
    { id: 'logic_chain', score: logicScore, hasData: hasLogicData },
    { id: 'perception', score: perceptionScore, hasData: hasPerceptionData },
    { id: 'strategy', score: strategyScore, hasData: hasStrategyData },
    { id: 'abstraction', score: abstractionScore, hasData: hasAbstractionData },
    { id: 'error_awareness', score: errorScore, hasData: hasErrorData },
  ];

  const hasAnyEvidence = dimensions.some((d) => d.hasData);
  const measured = dimensions.filter((d) => d.hasData);
  const weakest =
    (measured.length > 0 ? [...measured] : [...dimensions]).sort((a, b) => a.score - b.score)[0];

  // Collect real trajectory from logged skill history deltas or activity milestones; never invent sine waves
  const historyPoints: number[] = [];
  for (const skill of skillEntries) {
    if (Array.isArray(skill?.history)) {
      for (const h of skill.history) {
        if (typeof h?.level === 'number' && Number.isFinite(h.level)) {
          historyPoints.push(Math.max(0, Math.min(100, Math.round(h.level))));
        }
      }
    }
  }

  let sparkPoints: number[] = [];
  if (historyPoints.length >= 2) {
    sparkPoints = historyPoints.slice(-8);
  } else if (hasAnyEvidence) {
    const activeScores = dimensions.filter((d) => d.hasData).map((d) => d.score);
    const currentMean = Math.round(
      activeScores.reduce((sum, val) => sum + val, 0) / Math.max(1, activeScores.length)
    );
    sparkPoints = [0, currentMean];
  }

  return {
    hasAnyEvidence,
    dimensions,
    weakestId: weakest.id,
    strategyCounts,
    sparkPoints,
    hasTrajectory: sparkPoints.length >= 2,
  };
}
