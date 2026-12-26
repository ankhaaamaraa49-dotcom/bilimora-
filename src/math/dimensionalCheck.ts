/**
 * SI Dimensional Analysis & Equation Compatibility Checker.
 *
 * Represents every physical quantity as a 7-component SI base exponent vector:
 * [M (kg), L (m), T (s), I (A), Theta (K), N (mol), J (cd)]
 *
 * Supports Cyrillic (RU/MN) and Latin (EN/SI) unit symbols and common physics symbols.
 */

import { parseMathAst, type MathAstNode } from './safeAst.ts';

export type SiVector = [number, number, number, number, number, number, number];

export const DIMENSIONLESS: SiVector = [0, 0, 0, 0, 0, 0, 0];

const SI_BASE_LABELS: Array<{ sym: string; expIdx: number }> = [
  { sym: 'kg', expIdx: 0 },
  { sym: 'm', expIdx: 1 },
  { sym: 's', expIdx: 2 },
  { sym: 'A', expIdx: 3 },
  { sym: 'K', expIdx: 4 },
  { sym: 'mol', expIdx: 5 },
  { sym: 'cd', expIdx: 6 },
];

export const NAMED_UNITS: Record<string, SiVector> = {
  // Base SI
  '1': [0, 0, 0, 0, 0, 0, 0],
  rad: [0, 0, 0, 0, 0, 0, 0],
  sr: [0, 0, 0, 0, 0, 0, 0],
  kg: [1, 0, 0, 0, 0, 0, 0],
  g: [1, 0, 0, 0, 0, 0, 0],
  m: [0, 1, 0, 0, 0, 0, 0],
  cm: [0, 1, 0, 0, 0, 0, 0],
  mm: [0, 1, 0, 0, 0, 0, 0],
  km: [0, 1, 0, 0, 0, 0, 0],
  s: [0, 0, 1, 0, 0, 0, 0],
  ms: [0, 0, 1, 0, 0, 0, 0],
  min: [0, 0, 1, 0, 0, 0, 0],
  h: [0, 0, 1, 0, 0, 0, 0],
  A: [0, 0, 0, 1, 0, 0, 0],
  mA: [0, 0, 0, 1, 0, 0, 0],
  K: [0, 0, 0, 0, 1, 0, 0],
  mol: [0, 0, 0, 0, 0, 1, 0],
  cd: [0, 0, 0, 0, 0, 0, 1],

  // Derived SI
  us: [0, 0, 1, 0, 0, 0, 0],
  kHz: [0, 0, -1, 0, 0, 0, 0],
  MHz: [0, 0, -1, 0, 0, 0, 0],
  kJ: [1, 2, -2, 0, 0, 0, 0],
  kPa: [1, -1, -2, 0, 0, 0, 0],
  mW: [1, 2, -3, 0, 0, 0, 0],
  kW: [1, 2, -3, 0, 0, 0, 0],
  Hz: [0, 0, -1, 0, 0, 0, 0],
  N: [1, 1, -2, 0, 0, 0, 0],
  Pa: [1, -1, -2, 0, 0, 0, 0],
  J: [1, 2, -2, 0, 0, 0, 0],
  W: [1, 2, -3, 0, 0, 0, 0],
  C: [0, 0, 1, 1, 0, 0, 0],
  V: [1, 2, -3, -1, 0, 0, 0],
  F: [-1, -2, 4, 2, 0, 0, 0],
  Ohm: [1, 2, -3, -2, 0, 0, 0],
  Ω: [1, 2, -3, -2, 0, 0, 0],
  S: [-1, -2, 3, 2, 0, 0, 0],
  Wb: [1, 2, -2, -1, 0, 0, 0],
  T: [1, 0, -2, -1, 0, 0, 0],
  H: [1, 2, -2, -2, 0, 0, 0],

  // Cyrillic aliases (RU / MN)
  кг: [1, 0, 0, 0, 0, 0, 0],
  г: [1, 0, 0, 0, 0, 0, 0],
  м: [0, 1, 0, 0, 0, 0, 0],
  см: [0, 1, 0, 0, 0, 0, 0],
  мм: [0, 1, 0, 0, 0, 0, 0],
  км: [0, 1, 0, 0, 0, 0, 0],
  с: [0, 0, 1, 0, 0, 0, 0],
  мин: [0, 0, 1, 0, 0, 0, 0],
  ч: [0, 0, 1, 0, 0, 0, 0],
  А: [0, 0, 0, 1, 0, 0, 0],
  К: [0, 0, 0, 0, 1, 0, 0],
  моль: [0, 0, 0, 0, 0, 1, 0],
  кд: [0, 0, 0, 0, 0, 0, 1],
  Гц: [0, 0, -1, 0, 0, 0, 0],
  Н: [1, 1, -2, 0, 0, 0, 0],
  Па: [1, -1, -2, 0, 0, 0, 0],
  Дж: [1, 2, -2, 0, 0, 0, 0],
  Вт: [1, 2, -3, 0, 0, 0, 0],
  Кл: [0, 0, 1, 1, 0, 0, 0],
  В: [1, 2, -3, -1, 0, 0, 0],
  Ф: [-1, -2, 4, 2, 0, 0, 0],
  Ом: [1, 2, -3, -2, 0, 0, 0],
  Вб: [1, 2, -2, -1, 0, 0, 0],
  Тл: [1, 0, -2, -1, 0, 0, 0],
  Гн: [1, 2, -2, -2, 0, 0, 0],
};

/**
 * Default physical dimensions for standard textbook symbols when the user
 * does not explicitly override variable units.
 */
export const DEFAULT_SYMBOL_DIMENSIONS: Record<string, { dim: SiVector; label: string }> = {
  m: { dim: [1, 0, 0, 0, 0, 0, 0], label: 'mass (kg)' },
  M: { dim: [1, 0, 0, 0, 0, 0, 0], label: 'mass (kg)' },
  F: { dim: [1, 1, -2, 0, 0, 0, 0], label: 'force (N)' },
  W: { dim: [1, 2, -2, 0, 0, 0, 0], label: 'work / energy (J)' },
  E: { dim: [1, 2, -2, 0, 0, 0, 0], label: 'energy (J)' },
  K: { dim: [1, 2, -2, 0, 0, 0, 0], label: 'kinetic energy (J)' },
  U: { dim: [1, 2, -3, -1, 0, 0, 0], label: 'voltage (V)' },
  P: { dim: [1, 2, -3, 0, 0, 0, 0], label: 'power (W)' },
  p: { dim: [1, 1, -1, 0, 0, 0, 0], label: 'momentum (kg·m/s)' },
  a: { dim: [0, 1, -2, 0, 0, 0, 0], label: 'acceleration (m/s^2)' },
  g: { dim: [0, 1, -2, 0, 0, 0, 0], label: 'gravitational accel. (m/s^2)' },
  v: { dim: [0, 1, -1, 0, 0, 0, 0], label: 'velocity (m/s)' },
  c: { dim: [0, 1, -1, 0, 0, 0, 0], label: 'speed of light (m/s)' },
  x: { dim: [0, 1, 0, 0, 0, 0, 0], label: 'length / position (m)' },
  h: { dim: [0, 1, 0, 0, 0, 0, 0], label: 'height (m)' },
  L: { dim: [0, 1, 0, 0, 0, 0, 0], label: 'length (m)' },
  l: { dim: [0, 1, 0, 0, 0, 0, 0], label: 'length (m)' },
  r: { dim: [0, 1, 0, 0, 0, 0, 0], label: 'radius / distance (m)' },
  d: { dim: [0, 1, 0, 0, 0, 0, 0], label: 'distance (m)' },
  s: { dim: [0, 1, 0, 0, 0, 0, 0], label: 'displacement (m)' },
  A: { dim: [0, 2, 0, 0, 0, 0, 0], label: 'area (m^2)' },
  V: { dim: [0, 3, 0, 0, 0, 0, 0], label: 'volume (m^3)' },
  t: { dim: [0, 0, 1, 0, 0, 0, 0], label: 'time (s)' },
  T: { dim: [0, 0, 1, 0, 0, 0, 0], label: 'period (s)' },
  f: { dim: [0, 0, -1, 0, 0, 0, 0], label: 'frequency (Hz)' },
  k: { dim: [1, 0, -2, 0, 0, 0, 0], label: 'spring constant (N/m)' },
  q: { dim: [0, 0, 1, 1, 0, 0, 0], label: 'electric charge (C)' },
  Q: { dim: [1, 2, -2, 0, 0, 0, 0], label: 'heat (J)' },
  I: { dim: [0, 0, 0, 1, 0, 0, 0], label: 'electric current (A)' },
  R: { dim: [1, 2, -3, -2, 0, 0, 0], label: 'resistance (Ohm)' },
  B: { dim: [1, 0, -2, -1, 0, 0, 0], label: 'magnetic field (T)' },
  n: { dim: [0, 0, 0, 0, 0, 1, 0], label: 'amount of substance (mol)' },
  rho: { dim: [1, -3, 0, 0, 0, 0, 0], label: 'density (kg/m^3)' },
  ρ: { dim: [1, -3, 0, 0, 0, 0, 0], label: 'density (kg/m^3)' },
  omega: { dim: [0, 0, -1, 0, 0, 0, 0], label: 'angular frequency (rad/s)' },
  ω: { dim: [0, 0, -1, 0, 0, 0, 0], label: 'angular frequency (rad/s)' },
  G: { dim: [-1, 3, -2, 0, 0, 0, 0], label: 'grav. constant (m^3/(kg·s^2))' },
  dT: { dim: [0, 0, 0, 0, 1, 0, 0], label: 'temperature change (K)' },
  deltaT: { dim: [0, 0, 0, 0, 1, 0, 0], label: 'temperature change (K)' },
  kB: { dim: [1, 2, -2, 0, -1, 0, 0], label: 'Boltzmann constant (J/K)' },
  pi: { dim: [0, 0, 0, 0, 0, 0, 0], label: 'dimensionless' },
  e: { dim: [0, 0, 0, 0, 0, 0, 0], label: 'dimensionless' },
  tau: { dim: [0, 0, 0, 0, 0, 0, 0], label: 'dimensionless' },
};

export function siEqual(a: SiVector, b: SiVector): boolean {
  for (let i = 0; i < 7; i++) {
    if (Math.abs(a[i] - b[i]) > 1e-6) return false;
  }
  return true;
}

export function siAdd(a: SiVector, b: SiVector): SiVector {
  return [
    a[0] + b[0],
    a[1] + b[1],
    a[2] + b[2],
    a[3] + b[3],
    a[4] + b[4],
    a[5] + b[5],
    a[6] + b[6],
  ];
}

export function siSub(a: SiVector, b: SiVector): SiVector {
  return [
    a[0] - b[0],
    a[1] - b[1],
    a[2] - b[2],
    a[3] - b[3],
    a[4] - b[4],
    a[5] - b[5],
    a[6] - b[6],
  ];
}

export function siScale(a: SiVector, k: number): SiVector {
  return [a[0] * k, a[1] * k, a[2] * k, a[3] * k, a[4] * k, a[5] * k, a[6] * k];
}

export function formatSiVector(v: SiVector): string {
  const numParts: string[] = [];
  const denParts: string[] = [];

  for (const { sym, expIdx } of SI_BASE_LABELS) {
    const exp = Math.round(v[expIdx] * 100) / 100;
    if (Math.abs(exp) < 1e-6) continue;
    const absExp = Math.abs(exp);
    const label = absExp === 1 ? sym : `${sym}^${absExp}`;
    if (exp > 0) numParts.push(label);
    else denParts.push(label);
  }

  if (numParts.length === 0 && denParts.length === 0) return '1 (dimensionless)';
  if (denParts.length === 0) return numParts.join('·');
  if (numParts.length === 0) return `1 / (${denParts.join('·')})`;
  return `${numParts.join('·')} / ${denParts.length > 1 ? `(${denParts.join('·')})` : denParts[0]}`;
}

export function identifyNamedDimension(v: SiVector): string | null {
  const table: Array<{ dim: SiVector; name: string }> = [
    { dim: [0, 0, 0, 0, 0, 0, 0], name: 'dimensionless' },
    { dim: [1, 1, -2, 0, 0, 0, 0], name: 'Force (N)' },
    { dim: [1, 2, -2, 0, 0, 0, 0], name: 'Energy / Work (J)' },
    { dim: [1, 2, -3, 0, 0, 0, 0], name: 'Power (W)' },
    { dim: [1, -1, -2, 0, 0, 0, 0], name: 'Pressure (Pa)' },
    { dim: [1, 1, -1, 0, 0, 0, 0], name: 'Momentum (kg·m/s)' },
    { dim: [0, 1, -1, 0, 0, 0, 0], name: 'Velocity (m/s)' },
    { dim: [0, 1, -2, 0, 0, 0, 0], name: 'Acceleration (m/s^2)' },
    { dim: [0, 0, -1, 0, 0, 0, 0], name: 'Frequency (Hz)' },
    { dim: [1, 0, -2, 0, 0, 0, 0], name: 'Stiffness (N/m)' },
    { dim: [1, 2, -3, -1, 0, 0, 0], name: 'Voltage (V)' },
    { dim: [1, 2, -3, -2, 0, 0, 0], name: 'Resistance (Ω)' },
    { dim: [0, 0, 1, 1, 0, 0, 0], name: 'Electric Charge (C)' },
    { dim: [1, 0, -2, -1, 0, 0, 0], name: 'Magnetic Field (T)' },
    { dim: [1, -3, 0, 0, 0, 0, 0], name: 'Density (kg/m^3)' },
  ];
  return table.find((row) => siEqual(row.dim, v))?.name ?? null;
}

/**
 * Parses a unit string like "kg*m/s^2", "Н/м", "m/s^2", "J/(mol*K)" into a SiVector.
 */
export function parseUnitString(rawUnit: string): { ok: true; dim: SiVector } | { ok: false; error: string } {
  const cleaned = rawUnit.trim();
  if (!cleaned || cleaned === '1' || cleaned === '-' || cleaned === '—') {
    return { ok: true, dim: [...DIMENSIONLESS] as SiVector };
  }
  const parsed = parseMathAst(cleaned);
  if (!parsed.ok) return { ok: false, error: parsed.error };

  const evalUnitNode = (node: MathAstNode): { ok: true; dim: SiVector } | { ok: false; error: string } => {
    switch (node.type) {
      case 'num':
        return { ok: true, dim: [...DIMENSIONLESS] as SiVector };
      case 'var': {
        const direct = NAMED_UNITS[node.name];
        if (direct) return { ok: true, dim: [...direct] as SiVector };
        return { ok: false, error: `Unknown SI unit symbol "${node.name}"` };
      }
      case 'unary':
        return evalUnitNode(node.arg);
      case 'binary': {
        if (node.op === '*' || node.op === '/') {
          const l = evalUnitNode(node.left);
          if (!l.ok) return l;
          const r = evalUnitNode(node.right);
          if (!r.ok) return r;
          return { ok: true, dim: node.op === '*' ? siAdd(l.dim, r.dim) : siSub(l.dim, r.dim) };
        }
        if (node.op === '^') {
          const l = evalUnitNode(node.left);
          if (!l.ok) return l;
          const exp =
            node.right.type === 'num'
              ? node.right.value
              : node.right.type === 'unary' && node.right.arg.type === 'num'
              ? node.right.op === '-'
                ? -node.right.arg.value
                : node.right.arg.value
              : null;
          if (exp === null) return { ok: false, error: 'Unit exponent must be a numeric literal' };
          return { ok: true, dim: siScale(l.dim, exp) };
        }
        return { ok: false, error: `Unsupported operator "${node.op}" in unit string` };
      }
      case 'call':
        return { ok: false, error: `Functions are not allowed in unit string (${node.fn})` };
    }
  };

  return evalUnitNode(parsed.ast);
}

export interface DimensionCheckResult {
  ok: boolean;
  dim: SiVector | null;
  formatted: string;
  namedQuantity: string | null;
  errors: string[];
  unknownSymbols: string[];
}

export function inferAstDimension(
  node: MathAstNode,
  symbolUnitMap: Record<string, SiVector> = {}
): DimensionCheckResult {
  const errors: string[] = [];
  const unknown = new Set<string>();

  const walk = (n: MathAstNode): SiVector | null => {
    switch (n.type) {
      case 'num':
        return [...DIMENSIONLESS] as SiVector;
      case 'var': {
        if (Object.prototype.hasOwnProperty.call(symbolUnitMap, n.name)) {
          return symbolUnitMap[n.name];
        }
        if (Object.prototype.hasOwnProperty.call(DEFAULT_SYMBOL_DIMENSIONS, n.name)) {
          return DEFAULT_SYMBOL_DIMENSIONS[n.name].dim;
        }
        unknown.add(n.name);
        return null;
      }
      case 'unary':
        return walk(n.arg);
      case 'binary': {
        const l = walk(n.left);
        const r = walk(n.right);
        if (!l || !r) return null;
        if (n.op === '+' || n.op === '-') {
          if (!siEqual(l, r)) {
            errors.push(
              `Incompatible addition/subtraction: [${formatSiVector(l)}] ${n.op} [${formatSiVector(r)}]`
            );
            return null;
          }
          return l;
        }
        if (n.op === '*') return siAdd(l, r);
        if (n.op === '/') return siSub(l, r);
        if (n.op === '^') {
          if (!siEqual(r, DIMENSIONLESS)) {
            errors.push(`Exponent must be dimensionless, got [${formatSiVector(r)}]`);
            return null;
          }
          const exp =
            n.right.type === 'num'
              ? n.right.value
              : n.right.type === 'unary' && n.right.arg.type === 'num'
              ? n.right.op === '-'
                ? -n.right.arg.value
                : n.right.arg.value
              : null;
          if (exp === null) {
            if (siEqual(l, DIMENSIONLESS)) return [...DIMENSIONLESS] as SiVector;
            errors.push(`Variable exponent applied to dimensional quantity [${formatSiVector(l)}]`);
            return null;
          }
          return siScale(l, exp);
        }
        return null;
      }
      case 'call': {
        const arg = walk(n.arg);
        if (!arg) return null;
        if (n.fn === 'sqrt') return siScale(arg, 0.5);
        if (n.fn === 'abs') return arg;
        // Transcendental functions require dimensionless arguments
        if (!siEqual(arg, DIMENSIONLESS)) {
          errors.push(`Function "${n.fn}(...)" requires dimensionless argument, got [${formatSiVector(arg)}]`);
          return null;
        }
        return [...DIMENSIONLESS] as SiVector;
      }
    }
  };

  const dim = walk(node);
  return {
    ok: dim !== null && errors.length === 0 && unknown.size === 0,
    dim,
    formatted: dim ? formatSiVector(dim) : 'unknown',
    namedQuantity: dim ? identifyNamedDimension(dim) : null,
    errors,
    unknownSymbols: Array.from(unknown).sort(),
  };
}

export interface EquationDimensionReport {
  status: 'compatible' | 'mismatch' | 'incomplete';
  lhsFormatted: string;
  rhsFormatted: string;
  lhsNamed: string | null;
  rhsNamed: string | null;
  deltaVector: SiVector | null;
  errors: string[];
  unknownSymbols: string[];
  summary: string;
}

function collectAstVariables(node: MathAstNode, out: Set<string>): void {
  if (node.type === 'var') {
    out.add(node.name);
  } else if (node.type === 'unary' || node.type === 'call') {
    collectAstVariables(node.arg, out);
  } else if (node.type === 'binary') {
    collectAstVariables(node.left, out);
    collectAstVariables(node.right, out);
  }
}

export function checkEquationDimensions(
  lhsAst: MathAstNode,
  rhsAst: MathAstNode,
  overrides: Record<string, string> = {}
): EquationDimensionReport {
  const symbolUnitMap: Record<string, SiVector> = {};
  const errors: string[] = [];

  const allVars = new Set<string>();
  collectAstVariables(lhsAst, allVars);
  collectAstVariables(rhsAst, allVars);

  const hasPeriodMarkers = allVars.has('L') || allVars.has('l') || allVars.has('g') || allVars.has('f') || allVars.has('omega') || allVars.has('ω');
  const hasElectricMarkers = allVars.has('U') || allVars.has('I') || allVars.has('q');
  const isIdealGasEquation =
    allVars.has('V') &&
    allVars.has('n') &&
    allVars.has('T') &&
    (allVars.has('P') || allVars.has('p')) &&
    !hasElectricMarkers;
  const isCalorimetryEquation =
    allVars.has('Q') &&
    allVars.has('m') &&
    allVars.has('c') &&
    (allVars.has('dT') || allVars.has('deltaT') || (allVars.has('T') && !hasPeriodMarkers));

  if (isIdealGasEquation) {
    if (allVars.has('P')) symbolUnitMap.P = [1, -1, -2, 0, 0, 0, 0]; // Pressure (Pa)
    if (allVars.has('p')) symbolUnitMap.p = [1, -1, -2, 0, 0, 0, 0]; // Pressure (Pa)
    if (allVars.has('T')) symbolUnitMap.T = [0, 0, 0, 0, 1, 0, 0]; // Temperature (K)
    if (allVars.has('R')) symbolUnitMap.R = [1, 2, -2, 0, -1, -1, 0]; // Gas constant J/(mol*K)
  } else if (isCalorimetryEquation) {
    symbolUnitMap.c = [0, 2, -2, 0, -1, 0, 0]; // Specific heat J/(kg*K)
    if (allVars.has('T')) symbolUnitMap.T = [0, 0, 0, 0, 1, 0, 0]; // Temperature (K)
  } else if ((allVars.has('Q') || allVars.has('kB') || allVars.has('n')) && allVars.has('T') && !hasPeriodMarkers && !hasElectricMarkers) {
    symbolUnitMap.T = [0, 0, 0, 0, 1, 0, 0];
  }

  for (const [sym, unitStr] of Object.entries(overrides)) {
    const parsed = parseUnitString(unitStr);
    if (!parsed.ok) {
      errors.push(`${sym}: ${parsed.error}`);
    } else {
      symbolUnitMap[sym] = parsed.dim;
    }
  }

  const lhs = inferAstDimension(lhsAst, symbolUnitMap);
  const rhs = inferAstDimension(rhsAst, symbolUnitMap);
  const allErrors = [...errors, ...lhs.errors, ...rhs.errors];
  const unknownSymbols = Array.from(new Set([...lhs.unknownSymbols, ...rhs.unknownSymbols])).sort();

  if (!lhs.dim || !rhs.dim || allErrors.length > 0 || unknownSymbols.length > 0) {
    return {
      status: allErrors.length > 0 ? 'mismatch' : 'incomplete',
      lhsFormatted: lhs.formatted,
      rhsFormatted: rhs.formatted,
      lhsNamed: lhs.namedQuantity,
      rhsNamed: rhs.namedQuantity,
      deltaVector: null,
      errors: allErrors,
      unknownSymbols,
      summary:
        allErrors[0] ??
        `Missing SI units for symbols: ${unknownSymbols.join(', ')}`,
    };
  }

  const compatible = siEqual(lhs.dim, rhs.dim);
  const deltaVector = siSub(lhs.dim, rhs.dim);

  return {
    status: compatible ? 'compatible' : 'mismatch',
    lhsFormatted: lhs.formatted,
    rhsFormatted: rhs.formatted,
    lhsNamed: lhs.namedQuantity,
    rhsNamed: rhs.namedQuantity,
    deltaVector,
    errors: compatible
      ? []
      : [
          `Dimensional mismatch: LHS is [${lhs.formatted}], RHS is [${rhs.formatted}]`,
        ],
    unknownSymbols: [],
    summary: compatible
      ? `SI compatible: [${lhs.formatted}]${lhs.namedQuantity ? ` (${lhs.namedQuantity})` : ''}`
      : `SI mismatch: [${lhs.formatted}] ≠ [${rhs.formatted}]`,
  };
}
