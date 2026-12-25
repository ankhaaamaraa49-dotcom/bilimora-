/**
 * Live Formula Fit Diagnostics (visible observation rows ONLY — never leaks holdouts).
 *
 * Evaluates a learner's formula as they type, computing exact R², RMSE, max relative
 * error, and SI dimensional compatibility so they experience true scientific discovery.
 */

import { evaluateAst, parseMathAst } from './safeAst.ts';
import { verifyFormulaOrEquation, type VerificationCertificate } from './casVerifier.ts';
import type { HypothesisMission } from './hypothesisLab.ts';

export interface LiveFitPoint {
  index: number;
  expected: number;
  predicted: number;
  relError: number;
  pass: boolean;
}

export interface LiveFormulaFit {
  parseOk: boolean;
  parseError?: string;
  points: LiveFitPoint[];
  r2: number | null;
  rmse: number | null;
  maxRelError: number | null;
  matchedCount: number;
  totalCount: number;
  siCertificate: VerificationCertificate | null;
}

function extractRhs(raw: string): string {
  const idx = raw.indexOf('=');
  if (idx === -1) return raw.trim();
  return raw.slice(idx + 1).trim();
}

export function computeLiveFormulaFit(
  mission: HypothesisMission,
  formulaRaw: string
): LiveFormulaFit | null {
  const trimmed = formulaRaw.trim();
  if (!trimmed) return null;

  const rhs = extractRhs(trimmed);
  if (!rhs) return null;

  const parsed = parseMathAst(rhs);
  if (!parsed.ok) {
    return {
      parseOk: false,
      parseError: parsed.error,
      points: [],
      r2: null,
      rmse: null,
      maxRelError: null,
      matchedCount: 0,
      totalCount: mission.visibleData?.length ?? 0,
      siCertificate: null,
    };
  }

  const eq = trimmed.includes('=')
    ? trimmed
    : mission.outputSymbol
    ? `${mission.outputSymbol} = ${trimmed}`
    : trimmed;
  const siCertificate: VerificationCertificate = verifyFormulaOrEquation(eq, {
    mode: mission.mode === 'dataset_physics' ? 'dimensions' : 'auto',
    unitOverrides: mission.mode === 'dataset_physics' || mission.mode === 'free' ? mission.unitOverrides : undefined,
  });

  const rows = mission.visibleData ?? [];
  if (rows.length === 0) {
    return {
      parseOk: true,
      points: [],
      r2: null,
      rmse: null,
      maxRelError: null,
      matchedCount: 0,
      totalCount: 0,
      siCertificate,
    };
  }

  const tol = mission.relativeTolerance ?? 0.02;
  const points: LiveFitPoint[] = [];
  let sumSqErr = 0;
  let maxRelError = 0;
  let matchedCount = 0;

  for (let i = 0; i < rows.length; i++) {
    const row = rows[i];
    const pred = evaluateAst(parsed.ast, row.inputs);
    if (pred === null || !Number.isFinite(pred)) continue;
    const err = pred - row.output;
    const relError = Math.abs(err) / Math.max(Math.abs(row.output), 1e-6);
    const pass = relError <= tol;
    if (pass) matchedCount += 1;
    sumSqErr += err * err;
    if (relError > maxRelError) maxRelError = relError;
    points.push({
      index: i + 1,
      expected: row.output,
      predicted: pred,
      relError,
      pass,
    });
  }

  let r2: number | null = null;
  let rmse: number | null = null;
  if (points.length === rows.length && points.length > 0) {
    rmse = Math.sqrt(sumSqErr / points.length);
    const meanY = points.reduce((s, p) => s + p.expected, 0) / points.length;
    const ssTot = points.reduce((s, p) => s + Math.pow(p.expected - meanY, 2), 0);
    r2 = ssTot > 1e-12 ? Math.max(-9.99, Math.min(1, 1 - sumSqErr / ssTot)) : sumSqErr < 1e-10 ? 1 : 0;
  }

  return {
    parseOk: true,
    points,
    r2,
    rmse,
    maxRelError: points.length > 0 ? maxRelError : null,
    matchedCount,
    totalCount: rows.length,
    siCertificate,
  };
}
