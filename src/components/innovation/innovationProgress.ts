import { useCallback, useEffect, useState } from 'react';

export interface InnovationProgress {
  lawsDiscovered: string[];
  errorDrillsPassed: string[];
  galaxiesExplored: string[];
  councilDebates: number;
  realityDomainsUsed: string[];
  civBestYear: number;
  civWon: boolean;
  genomesDecoded: number;
  inventionsReviewed: number;
  timeNodesVisited: string[];
  humanVsAiCompleted: number;
  problemsGenerated: number;
  researchReviews: number;
}

const PROGRESS_KEY = 'bilimora_innovation_progress_v2';

export const DEFAULT_PROGRESS: InnovationProgress = {
  lawsDiscovered: [],
  errorDrillsPassed: [],
  galaxiesExplored: ['math'],
  councilDebates: 0,
  realityDomainsUsed: ['gravity'],
  civBestYear: 1,
  civWon: false,
  genomesDecoded: 0,
  inventionsReviewed: 0,
  timeNodesVisited: ['newton'],
  humanVsAiCompleted: 0,
  problemsGenerated: 0,
  researchReviews: 0,
};

export function loadInnovationProgress(): InnovationProgress {
  try {
    const raw = localStorage.getItem(PROGRESS_KEY);
    if (!raw) return { ...DEFAULT_PROGRESS };
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return { ...DEFAULT_PROGRESS };
    return {
      ...DEFAULT_PROGRESS,
      ...parsed,
      lawsDiscovered: Array.isArray(parsed.lawsDiscovered) ? parsed.lawsDiscovered : [],
      errorDrillsPassed: Array.isArray(parsed.errorDrillsPassed) ? parsed.errorDrillsPassed : [],
      galaxiesExplored: Array.isArray(parsed.galaxiesExplored) ? parsed.galaxiesExplored : ['math'],
      realityDomainsUsed: Array.isArray(parsed.realityDomainsUsed) ? parsed.realityDomainsUsed : ['gravity'],
      timeNodesVisited: Array.isArray(parsed.timeNodesVisited) ? parsed.timeNodesVisited : ['newton'],
    };
  } catch {
    return { ...DEFAULT_PROGRESS };
  }
}

export function saveInnovationProgress(next: InnovationProgress): void {
  try {
    localStorage.setItem(PROGRESS_KEY, JSON.stringify(next));
  } catch {}
}

export function computeMasteryPercent(p: InnovationProgress): number {
  const milestones = [
    Math.min(1, p.lawsDiscovered.length / 4),
    Math.min(1, p.errorDrillsPassed.length / 5),
    Math.min(1, p.galaxiesExplored.length / 6),
    Math.min(1, p.councilDebates / 2),
    Math.min(1, p.realityDomainsUsed.length / 6),
    p.civWon ? 1 : Math.min(0.8, p.civBestYear / 12),
    Math.min(1, p.genomesDecoded / 2),
    Math.min(1, p.inventionsReviewed / 1),
    Math.min(1, p.timeNodesVisited.length / 6),
    Math.min(1, p.humanVsAiCompleted / 1),
    Math.min(1, p.problemsGenerated / 1),
    Math.min(1, p.researchReviews / 1),
  ];
  const avg = milestones.reduce((a, b) => a + b, 0) / milestones.length;
  return Math.round(avg * 100);
}

export function useInnovationProgress() {
  const [progress, setProgress] = useState<InnovationProgress>(() => loadInnovationProgress());

  useEffect(() => {
    saveInnovationProgress(progress);
  }, [progress]);

  const markLawDiscovered = useCallback((lawId: string) => {
    setProgress((prev) =>
      prev.lawsDiscovered.includes(lawId)
        ? prev
        : { ...prev, lawsDiscovered: [...prev.lawsDiscovered, lawId] }
    );
  }, []);

  const markErrorPassed = useCallback((catId: string) => {
    setProgress((prev) =>
      prev.errorDrillsPassed.includes(catId)
        ? prev
        : { ...prev, errorDrillsPassed: [...prev.errorDrillsPassed, catId] }
    );
  }, []);

  const markGalaxyExplored = useCallback((id: string) => {
    setProgress((prev) =>
      prev.galaxiesExplored.includes(id)
        ? prev
        : { ...prev, galaxiesExplored: [...prev.galaxiesExplored, id] }
    );
  }, []);

  const markRealityDomain = useCallback((id: string) => {
    setProgress((prev) =>
      prev.realityDomainsUsed.includes(id)
        ? prev
        : { ...prev, realityDomainsUsed: [...prev.realityDomainsUsed, id] }
    );
  }, []);

  const markTimeNode = useCallback((id: string) => {
    setProgress((prev) =>
      prev.timeNodesVisited.includes(id)
        ? prev
        : { ...prev, timeNodesVisited: [...prev.timeNodesVisited, id] }
    );
  }, []);

  const bumpCounter = useCallback(
    (
      key:
        | 'councilDebates'
        | 'genomesDecoded'
        | 'inventionsReviewed'
        | 'humanVsAiCompleted'
        | 'problemsGenerated'
        | 'researchReviews'
    ) => {
      setProgress((prev) => ({ ...prev, [key]: prev[key] + 1 }));
    },
    []
  );

  const recordCivProgress = useCallback((year: number, won: boolean) => {
    setProgress((prev) => ({
      ...prev,
      civBestYear: Math.max(prev.civBestYear, year),
      civWon: prev.civWon || won,
    }));
  }, []);

  return {
    progress,
    masteryPct: computeMasteryPercent(progress),
    markLawDiscovered,
    markErrorPassed,
    markGalaxyExplored,
    markRealityDomain,
    markTimeNode,
    bumpCounter,
    recordCivProgress,
  };
}

export interface InnovationHandoff {
  hypothesis?: string;
  idea?: string;
  problem?: string;
  title?: string;
  domain?: string;
  token: number;
}
