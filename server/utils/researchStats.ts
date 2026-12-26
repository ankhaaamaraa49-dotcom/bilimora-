/**
 * Deterministic inferential statistics for Bilimora empirical education studies.
 * Pure TypeScript (zero external dependencies):
 * - Welch's two-sample t-test (unequal variances) + Welch-Satterthwaite df
 * - Approximate two-sided Student-t p-value via Lanczos log-gamma & regularized incomplete beta
 *   (uses Welch-Satterthwaite degrees-of-freedom approximation, not an exact permutation p-value)
 * - Student-t 95% confidence interval via bisection of the t CDF
 * - Hedges' g small-sample bias-corrected standardized effect size
 * - Wilson score 95% confidence interval for binary transfer success proportions
 * - Two-sample power analysis (required N per group) & Holm-Bonferroni correction
 */

export interface CohortStatsSummary {
  n: number;
  preMean: number | null;
  postMean: number | null;
  deltaMean: number | null;
  deltaSd: number | null;
  indepMean: number | null;
  transferCount: number;
  transferRatePct: number | null;
  transferWilsonCi95: { lowPct: number; highPct: number } | null;
}

export interface DeltaComparisonStats {
  meanDiff: number;
  seDiff: number | null;
  welchT: number | null;
  df: number | null;
  pValueTwoSided: number | null;
  ci95Low: number | null;
  ci95High: number | null;
  hedgesG: number | null;
}

export type HypothesisEvidenceStatus =
  | 'no_data'
  | 'insufficient_sample'
  | 'preliminary_pilot'
  | 'statistically_significant_preliminary'
  | 'statistically_significant'
  | 'not_supported';

export interface PowerAnalysisSummary {
  alpha: number;
  targetPower: number;
  requiredPerGroupSmallD02: number;
  requiredPerGroupMediumD05: number;
  requiredPerGroupLargeD08: number;
  currentMinGroupN: number;
  meetsMediumEffectPower: boolean;
}

export interface ResearchInferentialReport {
  experimental: CohortStatsSummary;
  control: CohortStatsSummary;
  deltaComparison: DeltaComparisonStats | null;
  transferRateDiffPct: number | null;
  transferPValueApprox: number | null;
  baselineBalanceSmd: number | null;
  adjustedPValuesHolm: { delta: number | null; transfer: number | null };
  powerAnalysis: PowerAnalysisSummary;
  hypothesisStatus: HypothesisEvidenceStatus;
  minimumPilotN: number;
  minimumConfirmatoryN: number;
  pValueMethodNote: string;
}

export function estimateRequiredSampleSizePerGroup(
  effectSizeD: number,
  targetPower: number = 0.8,
  alpha: number = 0.05
): number {
  if (!Number.isFinite(effectSizeD) || effectSizeD <= 0) return Infinity;
  // Standard normal quantiles for common alpha / power targets (Abramowitz & Stegun)
  const zAlpha = alpha <= 0.01 ? 2.575829 : alpha <= 0.05 ? 1.959964 : 1.644854;
  const zBeta = targetPower >= 0.9 ? 1.281552 : targetPower >= 0.8 ? 0.841621 : 0.524401;
  const raw = 2 * Math.pow((zAlpha + zBeta) / effectSizeD, 2);
  // Add small finite-df correction for two-sided t-test
  return Math.max(4, Math.ceil(raw + (zAlpha * zAlpha) / 4));
}

export function holmBonferroniAdjust(pValues: Array<number | null>): Array<number | null> {
  const indexed = pValues
    .map((p, idx) => ({ p, idx }))
    .filter((item): item is { p: number; idx: number } => item.p !== null && Number.isFinite(item.p));
  const m = indexed.length;
  const result: Array<number | null> = pValues.map(() => null);
  if (m === 0) return result;
  indexed.sort((a, b) => a.p - b.p);
  let runningMax = 0;
  for (let i = 0; i < m; i++) {
    const adjusted = Math.min(1, indexed[i].p * (m - i));
    runningMax = Math.max(runningMax, adjusted);
    result[indexed[i].idx] = Number(runningMax.toFixed(4));
  }
  return result;
}

function twoProportionPValueApprox(k1: number, n1: number, k2: number, n2: number): number | null {
  if (n1 < 2 || n2 < 2) return null;
  const pPool = (k1 + k2) / (n1 + n2);
  const se = Math.sqrt(pPool * (1 - pPool) * (1 / n1 + 1 / n2));
  if (se < 1e-12) return k1 / n1 === k2 / n2 ? 1 : 0;
  const z = Math.abs(k1 / n1 - k2 / n2) / se;
  // Two-sided normal tail approximation via regularized incomplete beta limit (high df t)
  return Number(studentTTwoSidedPValue(z, 10_000).toFixed(4));
}

function logGamma(z: number): number {
  const g = 7;
  const p = [
    0.99999999999980993, 676.5203681218851, -1259.1392167224028,
    771.32342877765313, -176.61502916214059, 12.507343278686905,
    -0.13857109526572012, 9.9843695780195716e-6, 1.5056327351493116e-7,
  ];
  if (z < 0.5) {
    return Math.log(Math.PI / Math.sin(Math.PI * z)) - logGamma(1 - z);
  }
  const zz = z - 1;
  let x = p[0];
  for (let i = 1; i < g + 2; i++) {
    x += p[i] / (zz + i);
  }
  const t = zz + g + 0.5;
  return 0.5 * Math.log(2 * Math.PI) + (zz + 0.5) * Math.log(t) - t + Math.log(x);
}

function betacf(a: number, b: number, x: number): number {
  const maxIter = 200;
  const eps = 3e-12;
  const fpMin = 1e-30;
  const qab = a + b;
  const qap = a + 1;
  const qam = a - 1;
  let c = 1;
  let d = 1 - (qab * x) / qap;
  if (Math.abs(d) < fpMin) d = fpMin;
  d = 1 / d;
  let h = d;

  for (let m = 1; m <= maxIter; m++) {
    const m2 = 2 * m;
    let aa = (m * (b - m) * x) / ((qam + m2) * (a + m2));
    d = 1 + aa * d;
    if (Math.abs(d) < fpMin) d = fpMin;
    c = 1 + aa / c;
    if (Math.abs(c) < fpMin) c = fpMin;
    d = 1 / d;
    h *= d * c;

    aa = (-(a + m) * (qab + m) * x) / ((a + m2) * (qap + m2));
    d = 1 + aa * d;
    if (Math.abs(d) < fpMin) d = fpMin;
    c = 1 + aa / c;
    if (Math.abs(c) < fpMin) c = fpMin;
    d = 1 / d;
    const del = d * c;
    h *= del;
    if (Math.abs(del - 1) < eps) break;
  }
  return h;
}

function regularizedIncompleteBeta(a: number, b: number, x: number): number {
  if (x <= 0) return 0;
  if (x >= 1) return 1;
  const bt = Math.exp(
    logGamma(a + b) - logGamma(a) - logGamma(b) + a * Math.log(x) + b * Math.log(1 - x)
  );
  if (x < (a + 1) / (a + b + 2)) {
    return (bt * betacf(a, b, x)) / a;
  }
  return 1 - (bt * betacf(b, a, 1 - x)) / b;
}

export function studentTTwoSidedPValue(tAbs: number, df: number): number {
  if (!Number.isFinite(tAbs) || !Number.isFinite(df) || df <= 0) return 1;
  if (tAbs === 0) return 1;
  const x = df / (df + tAbs * tAbs);
  const p = regularizedIncompleteBeta(0.5 * df, 0.5, x);
  return Math.max(0, Math.min(1, p));
}

export function studentTCritical95(df: number): number {
  if (!Number.isFinite(df) || df <= 0) return 1.96;
  let lo = 0;
  let hi = 20;
  for (let i = 0; i < 60; i++) {
    const mid = (lo + hi) * 0.5;
    const pTwo = studentTTwoSidedPValue(mid, df);
    if (pTwo > 0.05) lo = mid;
    else hi = mid;
  }
  return (lo + hi) * 0.5;
}

export function wilsonScoreCi95(
  successes: number,
  n: number
): { lowPct: number; highPct: number } | null {
  if (n <= 0) return null;
  const z = 1.959963984540054;
  const p = successes / n;
  const z2 = z * z;
  const denom = 1 + z2 / n;
  const center = (p + z2 / (2 * n)) / denom;
  const margin = (z * Math.sqrt((p * (1 - p) + z2 / (4 * n)) / n)) / denom;
  return {
    lowPct: Number((Math.max(0, center - margin) * 100).toFixed(1)),
    highPct: Number((Math.min(1, center + margin) * 100).toFixed(1)),
  };
}

function sampleMean(values: number[]): number | null {
  if (values.length === 0) return null;
  return values.reduce((a, b) => a + b, 0) / values.length;
}

function sampleVariance(values: number[]): number | null {
  if (values.length < 2) return null;
  const m = sampleMean(values)!;
  return values.reduce((acc, v) => acc + (v - m) * (v - m), 0) / (values.length - 1);
}

export interface StudyObservation {
  method: 'socratic_bilimora' | 'direct_explanation';
  pre: number;
  post: number;
  delta: number;
  indep: number;
  transferSolved: boolean;
}

function summarizeCohortObs(obs: StudyObservation[]): CohortStatsSummary {
  const n = obs.length;
  if (n === 0) {
    return {
      n: 0,
      preMean: null,
      postMean: null,
      deltaMean: null,
      deltaSd: null,
      indepMean: null,
      transferCount: 0,
      transferRatePct: null,
      transferWilsonCi95: null,
    };
  }
  const deltas = obs.map((o) => o.delta);
  const dVar = sampleVariance(deltas);
  const transferCount = obs.filter((o) => o.transferSolved).length;
  return {
    n,
    preMean: Number(sampleMean(obs.map((o) => o.pre))!.toFixed(1)),
    postMean: Number(sampleMean(obs.map((o) => o.post))!.toFixed(1)),
    deltaMean: Number(sampleMean(deltas)!.toFixed(1)),
    deltaSd: dVar !== null ? Number(Math.sqrt(dVar).toFixed(2)) : null,
    indepMean: Number(sampleMean(obs.map((o) => o.indep))!.toFixed(1)),
    transferCount,
    transferRatePct: Math.round((transferCount / n) * 100),
    transferWilsonCi95: wilsonScoreCi95(transferCount, n),
  };
}

export function computeResearchInferentialStats(
  observations: StudyObservation[],
  options?: { minimumPilotN?: number; minimumConfirmatoryN?: number }
): ResearchInferentialReport {
  const minimumPilotN = options?.minimumPilotN ?? 5;
  const minimumConfirmatoryN = options?.minimumConfirmatoryN ?? 20;

  const expObs = observations.filter((o) => o.method === 'socratic_bilimora');
  const ctrlObs = observations.filter((o) => o.method === 'direct_explanation');
  const experimental = summarizeCohortObs(expObs);
  const control = summarizeCohortObs(ctrlObs);

  const powerAnalysis: PowerAnalysisSummary = {
    alpha: 0.05,
    targetPower: 0.8,
    requiredPerGroupSmallD02: estimateRequiredSampleSizePerGroup(0.2, 0.8, 0.05),
    requiredPerGroupMediumD05: estimateRequiredSampleSizePerGroup(0.5, 0.8, 0.05),
    requiredPerGroupLargeD08: estimateRequiredSampleSizePerGroup(0.8, 0.8, 0.05),
    currentMinGroupN: 0,
    meetsMediumEffectPower: false,
  };
  const pValueMethodNote =
    'Welch–Satterthwaite t-approximation (приближённое p-значение в модели неравных дисперсий; не является точным перестановочным тестом).';

  if (observations.length === 0) {
    return {
      experimental,
      control,
      deltaComparison: null,
      transferRateDiffPct: null,
      transferPValueApprox: null,
      baselineBalanceSmd: null,
      adjustedPValuesHolm: { delta: null, transfer: null },
      powerAnalysis,
      hypothesisStatus: 'no_data',
      minimumPilotN,
      minimumConfirmatoryN,
      pValueMethodNote,
    };
  }

  let deltaComparison: DeltaComparisonStats | null = null;
  if (expObs.length >= 1 && ctrlObs.length >= 1) {
    const expD = expObs.map((o) => o.delta);
    const ctrlD = ctrlObs.map((o) => o.delta);
    const mean1 = sampleMean(expD)!;
    const mean2 = sampleMean(ctrlD)!;
    const meanDiff = Number((mean1 - mean2).toFixed(2));
    const v1 = sampleVariance(expD);
    const v2 = sampleVariance(ctrlD);

    if (expObs.length >= 2 && ctrlObs.length >= 2 && v1 !== null && v2 !== null) {
      const n1 = expObs.length;
      const n2 = ctrlObs.length;
      const seSq1 = v1 / n1;
      const seSq2 = v2 / n2;
      const seDiffRaw = Math.sqrt(seSq1 + seSq2);

      const pooledVar = ((n1 - 1) * v1 + (n2 - 1) * v2) / (n1 + n2 - 2);
      const pooledSd = Math.sqrt(pooledVar);
      const correction = 1 - 3 / (4 * (n1 + n2 - 2) - 1);
      const hedgesG =
        pooledSd > 1e-9
          ? Number((((mean1 - mean2) / pooledSd) * correction).toFixed(3))
          : 0;

      if (seDiffRaw < 1e-9) {
        const pVal = Math.abs(mean1 - mean2) < 1e-9 ? 1 : 0;
        deltaComparison = {
          meanDiff,
          seDiff: 0,
          welchT: Math.abs(mean1 - mean2) < 1e-9 ? 0 : mean1 > mean2 ? Infinity : -Infinity,
          df: n1 + n2 - 2,
          pValueTwoSided: pVal,
          ci95Low: meanDiff,
          ci95High: meanDiff,
          hedgesG,
        };
      } else {
        const welchTRaw = (mean1 - mean2) / seDiffRaw;
        const dfNum = (seSq1 + seSq2) * (seSq1 + seSq2);
        const dfDen =
          (seSq1 * seSq1) / (n1 - 1) + (seSq2 * seSq2) / (n2 - 1);
        const dfRaw = dfDen > 0 ? dfNum / dfDen : n1 + n2 - 2;
        const tCrit = studentTCritical95(dfRaw);
        const pVal = studentTTwoSidedPValue(Math.abs(welchTRaw), dfRaw);

        deltaComparison = {
          meanDiff,
          seDiff: Number(seDiffRaw.toFixed(2)),
          welchT: Number(welchTRaw.toFixed(3)),
          df: Number(dfRaw.toFixed(1)),
          pValueTwoSided: Number(pVal.toFixed(4)),
          ci95Low: Number(((mean1 - mean2) - tCrit * seDiffRaw).toFixed(2)),
          ci95High: Number(((mean1 - mean2) + tCrit * seDiffRaw).toFixed(2)),
          hedgesG,
        };
      }
    } else {
      deltaComparison = {
        meanDiff,
        seDiff: null,
        welchT: null,
        df: null,
        pValueTwoSided: null,
        ci95Low: null,
        ci95High: null,
        hedgesG: null,
      };
    }
  }

  const transferRateDiffPct =
    experimental.transferRatePct !== null && control.transferRatePct !== null
      ? experimental.transferRatePct - control.transferRatePct
      : null;

  const transferPValueApprox = twoProportionPValueApprox(
    experimental.transferCount,
    experimental.n,
    control.transferCount,
    control.n
  );

  // Standardized mean difference on baseline Pre-test scores (randomization balance check)
  let baselineBalanceSmd: number | null = null;
  if (expObs.length >= 2 && ctrlObs.length >= 2) {
    const pre1 = expObs.map((o) => o.pre);
    const pre2 = ctrlObs.map((o) => o.pre);
    const pm1 = sampleMean(pre1)!;
    const pm2 = sampleMean(pre2)!;
    const pv1 = sampleVariance(pre1)!;
    const pv2 = sampleVariance(pre2)!;
    const pSd = Math.sqrt((pv1 + pv2) * 0.5);
    baselineBalanceSmd = pSd > 1e-9 ? Number(((pm1 - pm2) / pSd).toFixed(3)) : 0;
  }

  const [adjDeltaP, adjTransferP] = holmBonferroniAdjust([
    deltaComparison?.pValueTwoSided ?? null,
    transferPValueApprox,
  ]);

  const minN = Math.min(experimental.n, control.n);
  powerAnalysis.currentMinGroupN = minN;
  powerAnalysis.meetsMediumEffectPower = minN >= powerAnalysis.requiredPerGroupMediumD05;

  let hypothesisStatus: HypothesisEvidenceStatus;
  if (minN < minimumPilotN) {
    hypothesisStatus = 'insufficient_sample';
  } else {
    const isSigPositive =
      deltaComparison !== null &&
      adjDeltaP !== null &&
      deltaComparison.ci95Low !== null &&
      adjDeltaP < 0.05 &&
      deltaComparison.ci95Low > 0 &&
      deltaComparison.meanDiff > 0;

    if (minN >= minimumConfirmatoryN) {
      hypothesisStatus = isSigPositive ? 'statistically_significant' : 'not_supported';
    } else {
      hypothesisStatus = isSigPositive
        ? 'statistically_significant_preliminary'
        : 'preliminary_pilot';
    }
  }

  return {
    experimental,
    control,
    deltaComparison,
    transferRateDiffPct,
    transferPValueApprox,
    baselineBalanceSmd,
    adjustedPValuesHolm: { delta: adjDeltaP, transfer: adjTransferP },
    powerAnalysis,
    hypothesisStatus,
    minimumPilotN,
    minimumConfirmatoryN,
    pValueMethodNote,
  };
}
