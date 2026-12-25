/**
 * Unified CAS & Dimensional Verification Engine for Bilimora.
 *
 * Produces deterministic, reproducible verification certificates separating
 * exact symbolic/numerical mathematics from LLM commentary.
 */

import {
  checkAstEquivalence,
  differentiateAst,
  formatAst,
  parseMathAst,
  simplifyAst,
} from './safeAst.ts';
import {
  checkEquationDimensions,
  type EquationDimensionReport,
} from './dimensionalCheck.ts';

export type VerificationStatus =
  | 'verified'
  | 'si_verified'
  | 'mismatch'
  | 'invalid_syntax'
  | 'incomplete';

export type VerificationMode = 'auto' | 'equivalence' | 'derivative' | 'dimensions';

export interface VerificationCertificate {
  status: VerificationStatus;
  mode: Exclude<VerificationMode, 'auto'>;
  input: string;
  lhsNormalized: string;
  rhsNormalized: string;
  symbolicResult?: string;
  dimensionReport?: EquationDimensionReport;
  equivalence?: {
    equivalent: boolean;
    method: string;
    samplesTested: number;
    validSamples: number;
    maxRelativeError: number;
    counterexample: { env: Record<string, number>; lhs: number; rhs: number } | null;
  };
  steps: string[];
  limitations: string[];
  reproChecksum: string;
}

function computeFnvChecksum(input: string): string {
  let hash = 0x811c9dc5;
  for (let i = 0; i < input.length; i++) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return `CAS-${(hash >>> 0).toString(16).toUpperCase().padStart(8, '0')}`;
}

function parseDerivativeSyntax(input: string): {
  variable: string;
  targetExpr: string;
  expectedExpr?: string;
} | null {
  const header = /^d\s*\/\s*d([a-zA-Z])\s*\(/.exec(input);
  if (!header) return null;
  const variable = header[1];
  const openIdx = header[0].length - 1;
  let depth = 0;
  let closeIdx = -1;
  for (let i = openIdx; i < input.length; i++) {
    if (input[i] === '(') depth += 1;
    else if (input[i] === ')') {
      depth -= 1;
      if (depth === 0) {
        closeIdx = i;
        break;
      }
    }
  }
  if (closeIdx === -1) return null;
  const targetExpr = input.slice(openIdx + 1, closeIdx).trim();
  const rest = input.slice(closeIdx + 1).trim();
  if (!rest) {
    return { variable, targetExpr };
  }
  if (!rest.startsWith('=')) return null;
  const expectedExpr = rest.slice(1).trim();
  return { variable, targetExpr, expectedExpr };
}

/**
 * Verifies:
 * 1) Symbolic derivatives: "d/dx(sin(x^2)) = 2*x*cos(x^2)"
 * 2) Algebraic identities: "(x+1)^2 = x^2 + 2*x + 1"
 * 3) Physics equations via SI dimensional analysis: "F = m*a", "E = m*v^2/2", "T = 2*pi*sqrt(L/g)"
 * 4) Standalone differentiation: "d/dx(x^3 * sin(x))"
 */
export function verifyFormulaOrEquation(
  rawInput: string,
  options?: {
    mode?: VerificationMode;
    unitOverrides?: Record<string, string>;
    variable?: string;
  }
): VerificationCertificate {
  const input = rawInput.trim();
  const unitOverrides = options?.unitOverrides ?? {};
  const steps: string[] = [];
  const limitations: string[] = [];

  if (!input) {
    return {
      status: 'invalid_syntax',
      mode: 'equivalence',
      input: '',
      lhsNormalized: '',
      rhsNormalized: '',
      steps: ['Input expression is empty.'],
      limitations: [],
      reproChecksum: computeFnvChecksum('empty'),
    };
  }

  // Detect explicit derivative syntax: d/dx(expr) [= expected]
  const derivParsed = parseDerivativeSyntax(input);
  if (derivParsed && (options?.mode === undefined || options.mode === 'auto' || options.mode === 'derivative')) {
    const { variable, targetExpr, expectedExpr } = derivParsed;

    const parsedTarget = parseMathAst(targetExpr);
    if (!parsedTarget.ok) {
      return {
        status: 'invalid_syntax',
        mode: 'derivative',
        input,
        lhsNormalized: targetExpr,
        rhsNormalized: expectedExpr ?? '',
        steps: [`Parse error in target expression: ${parsedTarget.error}`],
        limitations: [],
        reproChecksum: computeFnvChecksum(`err:${input}`),
      };
    }

    const derived = simplifyAst(differentiateAst(parsedTarget.ast, variable));
    const derivedStr = formatAst(derived);
    steps.push(`Parsed f(${variable}) = ${formatAst(parsedTarget.ast)}`);
    steps.push(`Computed symbolic derivative d/d${variable}[f] = ${derivedStr}`);

    if (!expectedExpr) {
      const payload = `deriv:${variable}:${parsedTarget.normalized}:${derivedStr}`;
      return {
        status: 'verified',
        mode: 'derivative',
        input,
        lhsNormalized: `d/d${variable}(${formatAst(parsedTarget.ast)})`,
        rhsNormalized: derivedStr,
        symbolicResult: derivedStr,
        steps,
        limitations: ['Simplifier handles algebraic constants and identities; factoring/trig reduction is minimal.'],
        reproChecksum: computeFnvChecksum(payload),
      };
    }

    const parsedExpected = parseMathAst(expectedExpr);
    if (!parsedExpected.ok) {
      return {
        status: 'invalid_syntax',
        mode: 'derivative',
        input,
        lhsNormalized: derivedStr,
        rhsNormalized: expectedExpr,
        symbolicResult: derivedStr,
        steps: [...steps, `Parse error in RHS: ${parsedExpected.error}`],
        limitations: [],
        reproChecksum: computeFnvChecksum(`err:${input}`),
      };
    }

    const eq = checkAstEquivalence(derived, parsedExpected.ast);
    if (eq.equivalent) {
      steps.push(
        eq.method === 'exact_structural'
          ? 'Exact structural match between symbolic derivative and RHS.'
          : `Verified across ${eq.validSamples} deterministic test points (max rel. err = ${eq.maxRelativeError.toExponential(2)}).`
      );
    } else if (eq.counterexample) {
      const envStr = Object.entries(eq.counterexample.env)
        .map(([k, v]) => `${k}=${v.toFixed(3)}`)
        .join(', ');
      steps.push(
        `Counterexample found at (${envStr}): expected derivative ${eq.counterexample.lhs.toFixed(5)} ≠ RHS ${eq.counterexample.rhs.toFixed(5)}.`
      );
    }

    limitations.push(
      eq.method === 'deterministic_multipoint'
        ? 'Numerical multipoint check confirms agreement on sampled real domains, not a formal proof on singular points.'
        : 'Symbolic derivative computed exactly via AST rules.'
    );

    const payload = `deriv_eq:${variable}:${parsedTarget.normalized}:${parsedExpected.normalized}:${eq.equivalent}`;
    return {
      status: eq.equivalent ? 'verified' : 'mismatch',
      mode: 'derivative',
      input,
      lhsNormalized: derivedStr,
      rhsNormalized: formatAst(parsedExpected.ast),
      symbolicResult: derivedStr,
      equivalence: {
        equivalent: eq.equivalent,
        method: eq.method,
        samplesTested: eq.samplesTested,
        validSamples: eq.validSamples,
        maxRelativeError: eq.maxRelativeError,
        counterexample: eq.counterexample,
      },
      steps,
      limitations,
      reproChecksum: computeFnvChecksum(payload),
    };
  }

  // Split equation on single '='
  const eqParts = input.split('=');
  if (eqParts.length === 1) {
    const parsed = parseMathAst(input);
    if (!parsed.ok) {
      return {
        status: 'invalid_syntax',
        mode: 'derivative',
        input,
        lhsNormalized: input,
        rhsNormalized: '',
        steps: [`Parse error: ${parsed.error}`],
        limitations: [],
        reproChecksum: computeFnvChecksum(`err:${input}`),
      };
    }

    const simplified = simplifyAst(parsed.ast);
    const variable = options?.variable ?? parsed.variables[0] ?? 'x';
    const derived = simplifyAst(differentiateAst(simplified, variable));
    const simpStr = formatAst(simplified);
    const derivStr = formatAst(derived);
    steps.push(`Simplified expression: ${simpStr}`);
    steps.push(`Derivative d/d${variable}: ${derivStr}`);

    const dimReport = checkEquationDimensions(simplified, simplified, unitOverrides);
    const payload = `expr:${parsed.normalized}:${simpStr}:${derivStr}`;
    return {
      status: 'verified',
      mode: 'derivative',
      input,
      lhsNormalized: simpStr,
      rhsNormalized: derivStr,
      symbolicResult: derivStr,
      dimensionReport: dimReport,
      steps,
      limitations: ['Single expression analyzed (no "=" equality to test).'],
      reproChecksum: computeFnvChecksum(payload),
    };
  }

  if (eqParts.length > 2) {
    return {
      status: 'invalid_syntax',
      mode: 'equivalence',
      input,
      lhsNormalized: '',
      rhsNormalized: '',
      steps: ['Multiple "=" signs are not supported. Verify one equation at a time.'],
      limitations: [],
      reproChecksum: computeFnvChecksum(`err:${input}`),
    };
  }

  const lhsRaw = eqParts[0].trim();
  const rhsRaw = eqParts[1].trim();
  const parsedLhs = parseMathAst(lhsRaw);
  const parsedRhs = parseMathAst(rhsRaw);

  if (!parsedLhs.ok || !parsedRhs.ok) {
    const errMsg = !parsedLhs.ok
      ? `LHS parse error: ${parsedLhs.error}`
      : !parsedRhs.ok
      ? `RHS parse error: ${parsedRhs.error}`
      : 'Parse error';
    return {
      status: 'invalid_syntax',
      mode: 'equivalence',
      input,
      lhsNormalized: lhsRaw,
      rhsNormalized: rhsRaw,
      steps: [errMsg],
      limitations: [],
      reproChecksum: computeFnvChecksum(`err:${input}`),
    };
  }

  const lhsNorm = formatAst(parsedLhs.ast);
  const rhsNorm = formatAst(parsedRhs.ast);

  // Determine whether this is a pure math identity or a physics law with distinct LHS symbol
  const isPhysicsLawStyle =
    options?.mode === 'dimensions' ||
    (options?.mode !== 'equivalence' &&
      parsedLhs.ast.type === 'var' &&
      !parsedRhs.variables.includes(parsedLhs.ast.name));

  if (isPhysicsLawStyle) {
    const dimReport = checkEquationDimensions(parsedLhs.ast, parsedRhs.ast, unitOverrides);
    steps.push(`Parsed LHS = ${lhsNorm}, RHS = ${rhsNorm}`);
    steps.push(`LHS dimension: [${dimReport.lhsFormatted}]`);
    steps.push(`RHS dimension: [${dimReport.rhsFormatted}]`);
    steps.push(dimReport.summary);

    limitations.push(
      'Dimensional consistency is a necessary condition, not a proof of numerical constants (e.g., 1/2 or 2π).'
    );

    const status: VerificationStatus =
      dimReport.status === 'compatible'
        ? 'si_verified'
        : dimReport.status === 'mismatch'
        ? 'mismatch'
        : 'incomplete';

    const payload = `si:${lhsNorm}=${rhsNorm}:${JSON.stringify(unitOverrides)}:${dimReport.status}`;
    return {
      status,
      mode: 'dimensions',
      input,
      lhsNormalized: lhsNorm,
      rhsNormalized: rhsNorm,
      dimensionReport: dimReport,
      steps,
      limitations,
      reproChecksum: computeFnvChecksum(payload),
    };
  }

  // Algebraic equivalence check
  const eq = checkAstEquivalence(parsedLhs.ast, parsedRhs.ast);
  steps.push(`Parsed LHS = ${lhsNorm}`);
  steps.push(`Parsed RHS = ${rhsNorm}`);
  if (eq.equivalent) {
    steps.push(
      eq.method === 'exact_structural'
        ? 'Exact structural equivalence confirmed.'
        : `Algebraic equivalence confirmed across ${eq.validSamples} deterministic test points (max rel. err = ${eq.maxRelativeError.toExponential(2)}).`
    );
  } else if (eq.counterexample) {
    const envStr = Object.entries(eq.counterexample.env)
      .map(([k, v]) => `${k}=${v.toFixed(3)}`)
      .join(', ');
    steps.push(
      `Counterexample found at (${envStr}): LHS = ${eq.counterexample.lhs.toFixed(5)} ≠ RHS = ${eq.counterexample.rhs.toFixed(5)}.`
    );
  } else {
    steps.push('Insufficient valid real-domain points to confirm equivalence.');
  }

  const dimReport = checkEquationDimensions(parsedLhs.ast, parsedRhs.ast, unitOverrides);
  if (dimReport.status === 'mismatch') {
    steps.push(`Warning — SI check flagged: ${dimReport.summary}`);
  }

  limitations.push(
    eq.method === 'deterministic_multipoint'
      ? 'Deterministic multipoint check tests 32 reproducible real points; verify branch cuts or domain boundaries separately.'
      : 'Verified structurally after safe AST simplification.'
  );

  const payload = `eq:${lhsNorm}=${rhsNorm}:${eq.equivalent}:${eq.maxRelativeError.toExponential(2)}`;
  return {
    status: eq.equivalent ? 'verified' : eq.method === 'insufficient_domain' ? 'incomplete' : 'mismatch',
    mode: 'equivalence',
    input,
    lhsNormalized: lhsNorm,
    rhsNormalized: rhsNorm,
    dimensionReport: dimReport.status !== 'incomplete' ? dimReport : undefined,
    equivalence: {
      equivalent: eq.equivalent,
      method: eq.method,
      samplesTested: eq.samplesTested,
      validSamples: eq.validSamples,
      maxRelativeError: eq.maxRelativeError,
      counterexample: eq.counterexample,
    },
    steps,
    limitations,
    reproChecksum: computeFnvChecksum(payload),
  };
}

/**
 * Extracts explicit inline equations/derivatives from text (e.g. from a user prompt)
 * and runs deterministic CAS + SI checks so Archi AI receives verified facts before answering.
 */
export function extractAndVerifyEquationsFromText(text: string): VerificationCertificate[] {
  const candidates = new Set<string>();
  const cleaned = text.replace(/\$/g, ' ').replace(/\\cdot/g, '*').replace(/\\times/g, '*');

  // Match d/dx(...) = ... or d/dx(...)
  const derivRegex = /d\s*\/\s*d[a-zA-Z]\s*\([^)]{1,80}\)(?:\s*=\s*[-+*/^()a-zA-Z0-9._\s]{1,80})?/g;
  for (const m of cleaned.matchAll(derivRegex)) {
    candidates.add(m[0].trim());
  }

  // Match simple ASCII equations like F = m*a, E = m*v^2/2, (x+1)^2 = x^2 + 2*x + 1
  // Each side is built from math terms (no multi-word prose clauses glued onto RHS/LHS)
  const atom = '(?:[a-zA-Z0-9_.()]+(?:\\s*[+\\-*/^]\\s*[a-zA-Z0-9_.()]+)*)';
  const eqRegex = new RegExp(`(?:^|[\\s,;:(])(${atom}\\s*=\\s*${atom})(?=$|[\\s,;:.!?])`, 'g');
  for (const m of cleaned.matchAll(eqRegex)) {
    const candidate = m[1].trim().replace(/[.,;!?]+$/, '');
    if (candidate.length >= 5 && candidate.length <= 90 && /[+\-*/^()]/.test(candidate)) {
      candidates.add(candidate);
    }
  }

  const results: VerificationCertificate[] = [];
  for (const expr of Array.from(candidates).slice(0, 3)) {
    const cert = verifyFormulaOrEquation(expr);
    if (cert.status !== 'invalid_syntax' && cert.status !== 'incomplete') {
      results.push(cert);
    }
  }
  return results;
}
