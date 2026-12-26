/**
 * Bilimora Priority Zero — Step-by-Step Reasoning Verification Engine.
 *
 * Breaks a learner's solution into structured reasoning steps, builds a
 * Proof Dependency Graph, validates explicit/implicit domain assumptions,
 * verifies inter-step algebraic and equation-solving transitions via AST/CAS,
 * searches for deterministic counterexamples, localizes the first faulty step,
 * calibrates user confidence, and separates 5 verification layers honestly
 * (numerical, symbolic, dimensional, logical, formal proof assistant).
 */

import {
  checkAstEquivalence,
  evaluateAst,
  parseMathAst,
  formatAst,
  type MathAstNode,
} from './safeAst.ts';
import { verifyFormulaOrEquation, type VerificationCertificate } from './casVerifier.ts';

export type ReasoningStepKind =
  | 'given'
  | 'definition'
  | 'assumption'
  | 'transformation'
  | 'calculation'
  | 'inference'
  | 'conclusion';

export type StepVerificationState =
  | 'verified'
  | 'si_verified'
  | 'unverified'
  | 'invalid'
  | 'incomplete';

export type ProofVerdict =
  | 'verified_chain'
  | 'incomplete_or_unverified'
  | 'contains_error'
  | 'cannot_verify_automatically';

export interface ImplicitAssumptionFinding {
  variableOrExpr: string;
  condition: string;
  statedExplicitly: boolean;
  severity: 'info' | 'warning';
  note: string;
}

export interface CounterexampleWitness {
  env: Record<string, number>;
  description: string;
}

export interface ParsedEquationClaim {
  raw: string;
  lhs: string;
  rhs: string;
  lhsAst?: MathAstNode;
  rhsAst?: MathAstNode;
  variables: string[];
  isNumericAssignment: boolean;
  assignedVar?: string;
  assignedValue?: number;
  unitSuffix?: string;
}

export interface ReasoningStepReport {
  stepNumber: number;
  rawText: string;
  kind: ReasoningStepKind;
  dependsOn: number[];
  extractedEquations: ParsedEquationClaim[];
  certificates: VerificationCertificate[];
  transitionStatus: 'grounded' | 'verified_transition' | 'broken_transition' | 'unverified_jump' | 'not_applicable';
  transitionNote: string;
  assumptionsDetected: ImplicitAssumptionFinding[];
  missingJustification: boolean;
  status: StepVerificationState;
  issues: string[];
  counterexample: CounterexampleWitness | null;
}

export interface ProofDependencyNode {
  stepNumber: number;
  kind: ReasoningStepKind;
  dependsOn: number[];
  grounded: boolean;
  status: StepVerificationState;
}

export interface VerificationLayerEntry {
  layer: 'numerical' | 'symbolic' | 'dimensional' | 'logical' | 'formal_assistant';
  label: string;
  executed: boolean;
  status: 'passed' | 'failed' | 'partial' | 'unavailable';
  method: string;
  detail: string;
}

export interface ConfidenceCalibrationReport {
  statedConfidencePct: number | null;
  verifiedCoveragePct: number;
  calibrationGap: number | null;
  verdictNote: string;
}

export interface ReasoningVerificationReport {
  verdict: ProofVerdict;
  verdictSummary: string;
  totalSteps: number;
  verifiedStepsCount: number;
  unverifiedStepsCount: number;
  invalidStepsCount: number;
  firstErrorStepNumber: number | null;
  firstUnverifiedStepNumber: number | null;
  conclusionValid: boolean;
  conclusionNote: string;
  steps: ReasoningStepReport[];
  dependencyGraph: ProofDependencyNode[];
  unstatedAssumptions: ImplicitAssumptionFinding[];
  verificationLayers: VerificationLayerEntry[];
  confidenceCalibration: ConfidenceCalibrationReport;
  limitations: string[];
  reproChecksum: string;
}

function computeFnvChecksum(input: string): string {
  let hash = 0x811c9dc5;
  for (let i = 0; i < input.length; i++) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return `RV-${(hash >>> 0).toString(16).toUpperCase().padStart(8, '0')}`;
}

function classifyStepKind(rawLine: string, idx: number, totalLines: number): ReasoningStepKind {
  const lower = rawLine.toLowerCase();
  if (/^(?:дано|given|пусть|исходные|let\b)/i.test(lower)) return 'given';
  if (/^(?:определение|definition|по определению|закон|теорема|theorem|law\b)/i.test(lower)) {
    return 'definition';
  }
  if (/^(?:предположим|допустим|при условии|ограничение|одз|domain|assume|assuming|suppose)/i.test(lower)) {
    return 'assumption';
  }
  if (
    idx === totalLines - 1 &&
    /(?:ответ|итог|следовательно|вывод|доказано|therefore|thus|hence|q\.?e\.?d\.?|conclusion|answer)/i.test(lower)
  ) {
    return 'conclusion';
  }
  if (/(?:ответ\s*[:=]|вывод\s*[:=]|ч\.?\s*т\.?\s*д\.?|qed|thus proved)/i.test(lower)) {
    return 'conclusion';
  }
  if (/(?:следовательно|значит|поэтому|тогда|отсюда|therefore|hence|implies|=>)/i.test(lower)) {
    return 'inference';
  }
  if (/\d/.test(lower) && /=/.test(lower) && !/[a-zA-Zа-яА-ЯёЁ].*=.*[a-zA-Z]/.test(lower)) {
    return 'calculation';
  }
  if (/=/.test(lower)) return 'transformation';
  return idx === 0 ? 'given' : 'inference';
}

function splitReasoningSteps(rawSolution: string, givenContext?: string): Array<{ text: string; isContextGiven: boolean }> {
  const out: Array<{ text: string; isContextGiven: boolean }> = [];

  if (givenContext && givenContext.trim()) {
    const ctxLines = givenContext
      .split(/\r?\n|;/)
      .map((s) => s.trim())
      .filter(Boolean);
    for (const line of ctxLines) {
      out.push({ text: /^дано|given/i.test(line) ? line : `Дано: ${line}`, isContextGiven: true });
    }
  }

  const lines = rawSolution
    .split(/\r?\n/)
    .map((line) => line.replace(/^\s*(?:Шаг\s*\d+\s*[:.)-]\s*|\d+[.)]\s+|[-*•]\s+)/i, '').trim())
    .filter((line) => line.length > 0);

  // If a single long line uses arrows `=>` or `;`, split cleanly
  for (const line of lines) {
    if (lines.length === 1 && (line.includes('=>') || line.includes(';'))) {
      const chunks = line
        .split(/\s*(?:=>|;)\s*/)
        .map((c) => c.trim())
        .filter(Boolean);
      for (const ch of chunks) {
        out.push({ text: ch, isContextGiven: false });
      }
    } else {
      out.push({ text: line, isContextGiven: false });
    }
  }

  return out.slice(0, 32);
}

function extractInlineEquations(line: string): ParsedEquationClaim[] {
  const cleaned = line
    .replace(/\$/g, ' ')
    .replace(/\\cdot/g, '*')
    .replace(/\\times/g, '*')
    .replace(/\\frac\{([^{}]+)\}\{([^{}]+)\}/g, '(($1)/($2))');

  const results: ParsedEquationClaim[] = [];
  const seen = new Set<string>();

  // Match equality expressions (allowing prose prefixes before ':' or spaces)
  const segments = cleaned.split(/[,;]+|\b(?:и|and|где|where|при|for)\b/i);
  for (const seg of segments) {
    // Strip leading prose labels like "Дано:" or "Тогда "
    const colonIdx = seg.lastIndexOf(':');
    const candidateSource = (colonIdx >= 0 ? seg.slice(colonIdx + 1) : seg).trim();
    // Skip genuine calculus / bound-operator expressions (limits, integrals, sums, products, derivatives):
    // pointwise algebraic sampling cannot verify them and stripping operator prefixes causes false positives.
    // Avoid matching ordinary variable names such as `limit = 5`, `sum = a + b`, `prod = x * y`, `interval = 2`.
    if (
      /(?:\\(?:lim|i{1,2}nt|sum|prod|partial)\b|\blim\s*(?:_|\{)|\blim\s+[a-zA-Z]\s*->|\bi{1,2}nt\s*(?:_|\{)|\b(?:sum|prod)\s*_|\bd\/d[a-zA-Z]\b|\(\(d\)\/\(d[a-zA-Z]\)\)|\s+d[xyztu]\s*=)/i.test(
        candidateSource
      )
    ) {
      continue;
    }
    const eqParts = candidateSource.split('=');
    if (eqParts.length !== 2) continue;

    // Take trailing math token group of LHS and leading math token group of RHS
    const lhsMatch = /([a-zA-Z0-9_.()+\-*/^\s]+)$/.exec(eqParts[0].trim());
    const rhsMatch = /^([a-zA-Z0-9_.()+\-*/^\s]+)/.exec(eqParts[1].trim());
    if (!lhsMatch || !rhsMatch) continue;

    // Trim prose words around LHS/RHS if prose leaked in
    const stripLeadingProse = (s: string) => {
      const parts = s.trim().split(/\s+/);
      // Keep contiguous trailing tokens that look like math
      const kept: string[] = [];
      for (let i = parts.length - 1; i >= 0; i--) {
        if (/^[a-zA-Z0-9_.()+\-*/^]+$/.test(parts[i])) {
          kept.unshift(parts[i]);
        } else {
          break;
        }
      }
      return kept.join(' ').trim();
    };
    const stripTrailingProse = (s: string) => {
      const parts = s.trim().split(/\s+/);
      const kept: string[] = [];
      for (let i = 0; i < parts.length; i++) {
        if (/^[a-zA-Z0-9_.()+\-*/^]+$/.test(parts[i])) {
          kept.push(parts[i]);
        } else {
          break;
        }
      }
      return kept.join(' ').trim();
    };

    const lhs = stripLeadingProse(lhsMatch[1]).replace(/[.,;:!?]+$/, '');
    let rhs = stripTrailingProse(rhsMatch[1]).replace(/[.,;:!?]+$/, '');
    if (!lhs || !rhs) continue;

    // Extract SI value + unit pattern such as "4 kg", "3 m/s^2", "12 N", "15 см", "50 мс"
    let unitSuffix: string | undefined;
    const unitTailMatch = /^(-?\d+(?:\.\d+)?)\s+([a-zA-Zа-яА-ЯёЁµμΩ°][a-zA-Zа-яА-ЯёЁ0-9/*^._-]*)$/.exec(rhs);
    if (unitTailMatch) {
      rhs = unitTailMatch[1];
      const cyrillicUnitMap: Record<string, string> = {
        моль: 'mol',
        мин: 'min',
        мкс: 'us',
        см: 'cm',
        мм: 'mm',
        км: 'km',
        мс: 'ms',
        мвт: 'mW',
        квт: 'kW',
        мгц: 'MHz',
        кгц: 'kHz',
        кдж: 'kJ',
        кпа: 'kPa',
        кг: 'kg',
        дж: 'J',
        па: 'Pa',
        вт: 'W',
        кл: 'C',
        ом: 'Ohm',
        гц: 'Hz',
        вб: 'Wb',
        тл: 'T',
        гн: 'H',
        ма: 'mA',
        м: 'm',
        с: 's',
        ч: 'h',
        н: 'N',
        в: 'V',
        а: 'A',
        к: 'K',
        г: 'g',
      };
      unitSuffix = unitTailMatch[2]
        .replace(/[.,;:!?]+$/, '')
        .replace(
          /(?:моль|мин|мкс|см|мм|км|мс|мвт|квт|мгц|кгц|кдж|кпа|кг|дж|па|вт|кл|ом|гц|вб|тл|гн|ма|м|с|ч|н|в|а|к|г)/gi,
          (tok) => cyrillicUnitMap[tok.toLowerCase()] || tok
        );
    }

    const raw = `${lhs} = ${rhs}`;
    if (seen.has(raw)) continue;
    seen.add(raw);

    const parsedLhs = parseMathAst(lhs);
    const parsedRhs = parseMathAst(rhs);
    if (!parsedLhs.ok || !parsedRhs.ok) {
      results.push({
        raw,
        lhs,
        rhs,
        variables: [],
        isNumericAssignment: false,
        unitSuffix,
      });
      continue;
    }

    const vars = Array.from(new Set([...parsedLhs.variables, ...parsedRhs.variables]));
    const isNumericAssignment =
      parsedLhs.ast.type === 'var' && parsedRhs.variables.length === 0;
    let assignedValue: number | undefined;
    if (isNumericAssignment) {
      const val = evaluateAst(parsedRhs.ast, {});
      if (val !== null && Number.isFinite(val)) {
        assignedValue = val;
      }
    }

    results.push({
      raw,
      lhs,
      rhs,
      lhsAst: parsedLhs.ast,
      rhsAst: parsedRhs.ast,
      variables: vars,
      isNumericAssignment,
      assignedVar: parsedLhs.ast.type === 'var' ? parsedLhs.ast.name : undefined,
      assignedValue,
      unitSuffix,
    });
  }

  return results;
}

function collectAstDomainConstraints(
  node: MathAstNode | undefined,
  priorText: string
): ImplicitAssumptionFinding[] {
  if (!node) return [];
  const findings: ImplicitAssumptionFinding[] = [];
  const seen = new Set<string>();
  const lowerContext = priorText.toLowerCase();

  const walk = (n: MathAstNode) => {
    if (n.type === 'binary' && n.op === '/') {
      const denomText = formatAst(n.right);
      const hasVar = /[a-zA-Z]/.test(denomText);
      if (hasVar) {
        const key = `div:${denomText}`;
        if (!seen.has(key)) {
          seen.add(key);
          const escaped = denomText.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
          const stated = new RegExp(`${escaped}\\s*(?:!=|≠|<>|>|<)\\s*0`, 'i').test(lowerContext);
          findings.push({
            variableOrExpr: denomText,
            condition: `${denomText} ≠ 0`,
            statedExplicitly: stated,
            severity: stated ? 'info' : 'warning',
            note: stated
              ? `Ограничение знаменателя (${denomText} ≠ 0) явно зафиксировано.`
              : `Неоговорённое допущение: деление на «${denomText}» требует проверки ${denomText} ≠ 0.`,
          });
        }
      }
    } else if (n.type === 'call' && n.fn === 'sqrt') {
      const argText = formatAst(n.arg);
      if (/[a-zA-Z]/.test(argText)) {
        const key = `sqrt:${argText}`;
        if (!seen.has(key)) {
          seen.add(key);
          const escaped = argText.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
          const stated = new RegExp(`${escaped}\\s*(?:>=|≥|>)\\s*0`, 'i').test(lowerContext);
          findings.push({
            variableOrExpr: argText,
            condition: `${argText} ≥ 0`,
            statedExplicitly: stated,
            severity: stated ? 'info' : 'warning',
            note: stated
              ? `Условие подкоренного выражения (${argText} ≥ 0) указано.`
              : `Скрытое условие: действительный корень √(${argText}) требует ${argText} ≥ 0.`,
          });
        }
      }
    } else if (n.type === 'call' && (n.fn === 'ln' || n.fn === 'log10' || n.fn === 'log2')) {
      const argText = formatAst(n.arg);
      if (/[a-zA-Z]/.test(argText)) {
        const key = `log:${argText}`;
        if (!seen.has(key)) {
          seen.add(key);
          const escaped = argText.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
          const stated = new RegExp(`${escaped}\\s*>\\s*0`, 'i').test(lowerContext);
          findings.push({
            variableOrExpr: argText,
            condition: `${argText} > 0`,
            statedExplicitly: stated,
            severity: stated ? 'info' : 'warning',
            note: stated
              ? `Область определения логарифма (${argText} > 0) зафиксирована.`
              : `Неоговорённое допущение: логарифм ${n.fn}(${argText}) определён только при ${argText} > 0.`,
          });
        }
      }
    }

    if (n.type === 'unary' || n.type === 'call') walk(n.arg);
    if (n.type === 'binary') {
      walk(n.left);
      walk(n.right);
    }
  };

  walk(node);
  return findings;
}

interface ParsedInequalityClaim {
  raw: string;
  op: '<' | '>' | '<=' | '>=';
  lhsAst: MathAstNode;
  rhsAst: MathAstNode;
  variables: string[];
}

function extractInlineInequality(line: string): ParsedInequalityClaim | null {
  if (line.includes('=') && !/<=|>=|≤|≥/.test(line)) return null;
  const cleaned = line
    .replace(/\$/g, ' ')
    .replace(/\\leq/g, '<=')
    .replace(/\\geq/g, '>=')
    .replace(/≤/g, '<=')
    .replace(/≥/g, '>=');
  const colonIdx = cleaned.lastIndexOf(':');
  const body = (colonIdx >= 0 ? cleaned.slice(colonIdx + 1) : cleaned).trim();
  const match = /^([a-zA-Z0-9_.()+\-*/^\s]+?)\s*(<=|>=|<|>)\s*([a-zA-Z0-9_.()+\-*/^\s]+)$/.exec(body);
  if (!match) return null;
  const op = match[2] as '<' | '>' | '<=' | '>=';
  const parsedLhs = parseMathAst(match[1].trim());
  const parsedRhs = parseMathAst(match[3].trim());
  if (!parsedLhs.ok || !parsedRhs.ok) return null;
  return {
    raw: body,
    op,
    lhsAst: parsedLhs.ast,
    rhsAst: parsedRhs.ast,
    variables: Array.from(new Set([...parsedLhs.variables, ...parsedRhs.variables])),
  };
}

function evalInequalityTruth(ineq: ParsedInequalityClaim, env: Record<string, number>): boolean | null {
  const l = evaluateAst(ineq.lhsAst, env);
  const r = evaluateAst(ineq.rhsAst, env);
  if (l === null || r === null) return null;
  switch (ineq.op) {
    case '<':
      return l < r - 1e-9;
    case '>':
      return l > r + 1e-9;
    case '<=':
      return l <= r + 1e-9;
    case '>=':
      return l >= r - 1e-9;
  }
}

function checkInequalityTransition(
  prevIneq: ParsedInequalityClaim,
  currIneq: ParsedInequalityClaim,
  knownEnv: Record<string, number>
): {
  status: 'verified_transition' | 'broken_transition' | 'unverified_jump';
  note: string;
  counterexample: CounterexampleWitness | null;
} {
  const vars = Array.from(new Set([...prevIneq.variables, ...currIneq.variables]));
  if (vars.length !== 1) {
    return {
      status: 'unverified_jump',
      note: 'Неравенство с несколькими переменными требует явного обоснования переходов.',
      counterexample: null,
    };
  }
  const v = vars[0];
  const samples = [-10, -5, -3.5, -2.1, -1.2, -0.5, 0, 0.5, 1.2, 2.1, 3.5, 5, 10];
  let checked = 0;
  for (const s of samples) {
    const env = { ...knownEnv, [v]: s };
    const pt = evalInequalityTruth(prevIneq, env);
    const ct = evalInequalityTruth(currIneq, env);
    if (pt === null || ct === null) continue;
    checked += 1;
    if (pt !== ct) {
      return {
        status: 'broken_transition',
        note: `Ошибка преобразования неравенства: при ${v} = ${s} «${prevIneq.raw}» (${pt ? 'истинно' : 'ложно'}) не совпадает с «${currIneq.raw}» (${ct ? 'истинно' : 'ложно'}) — проверьте знак при делении/умножении на отрицательное число.`,
        counterexample: {
          env,
          description: `Контрпример ${v}=${s}: ${prevIneq.raw} => ${pt}, но ${currIneq.raw} => ${ct}.`,
        },
      };
    }
  }
  if (checked >= 6) {
    return {
      status: 'verified_transition',
      note: `Эквивалентность неравенств проверена на ${checked} контрольных точках.`,
      counterexample: null,
    };
  }
  return {
    status: 'unverified_jump',
    note: 'Недостаточно точек в области определения для проверки неравенства.',
    counterexample: null,
  };
}

/**
 * Checks whether transitioning from equation P (prevLhs = prevRhs) to equation C (currLhs = currRhs)
 * preserves solutions or follows from known variable substitutions.
 */
function checkEquationTransition(
  prevEq: ParsedEquationClaim,
  currEq: ParsedEquationClaim,
  knownEnv: Record<string, number>,
  constraintContextText: string = '',
  siblingAssignedValues: Set<number> = new Set()
): {
  status: 'verified_transition' | 'broken_transition' | 'unverified_jump';
  note: string;
  counterexample: CounterexampleWitness | null;
} {
  if (!prevEq.lhsAst || !prevEq.rhsAst || !currEq.lhsAst || !currEq.rhsAst) {
    return {
      status: 'unverified_jump',
      note: 'Не удалось разобрать алгебраическое дерево обоих шагов для проверки перехода.',
      counterexample: null,
    };
  }

  // Case A: Same LHS symbol, transformed RHS expression: e.g., y = (x+1)^2 -> y = x^2 + 2*x + 1
  if (
    prevEq.lhsAst.type === 'var' &&
    currEq.lhsAst.type === 'var' &&
    prevEq.lhsAst.name === currEq.lhsAst.name
  ) {
    const rhsEq = checkAstEquivalence(prevEq.rhsAst, currEq.rhsAst);
    if (rhsEq.equivalent) {
      return {
        status: 'verified_transition',
        note: `Тождественное преобразование правой части (${prevEq.rhs} = ${currEq.rhs}).`,
        counterexample: null,
      };
    }

    // Check if known numerical assignments explain the evaluation step (e.g. F = m*a -> F = 6)
    const rhsValPrev = evaluateAst(prevEq.rhsAst, knownEnv);
    const rhsValCurr = evaluateAst(currEq.rhsAst, knownEnv);
    if (rhsValPrev !== null && rhsValCurr !== null) {
      const diff = Math.abs(rhsValPrev - rhsValCurr);
      const tol = 1e-6 * Math.max(1, Math.abs(rhsValPrev), Math.abs(rhsValCurr));
      if (diff <= tol) {
        return {
          status: 'verified_transition',
          note: `Подстановка известных величин подтверждена численно (${currEq.lhs} = ${rhsValCurr}).`,
          counterexample: null,
        };
      }
      return {
        status: 'broken_transition',
        note: `Ошибка при подстановке/вычислении: из «${prevEq.raw}» следует ${rhsValPrev.toFixed(4)}, а указано ${rhsValCurr.toFixed(4)}.`,
        counterexample: {
          env: { ...knownEnv },
          description: `При ${JSON.stringify(knownEnv)} ожидается ${rhsValPrev.toFixed(4)}, получено ${rhsValCurr.toFixed(4)}.`,
        },
      };
    }
  }

  // Case B: Equation-solving chain (2*x + 4 = 10 -> 2*x = 6 -> x = 3)
  // Check root preservation on shared univariate / multivariate points
  const prevDiffAst: MathAstNode = {
    type: 'binary',
    op: '-',
    left: prevEq.lhsAst,
    right: prevEq.rhsAst,
  };
  const currDiffAst: MathAstNode = {
    type: 'binary',
    op: '-',
    left: currEq.lhsAst,
    right: currEq.rhsAst,
  };

  // If current equation fixes numeric solution (e.g. x = 3 or x = 4), test directly in previous equation!
  if (currEq.isNumericAssignment && currEq.assignedVar && currEq.assignedValue !== undefined) {
    const v = currEq.assignedVar;
    const val = currEq.assignedValue;
    const testEnv = { ...knownEnv, [v]: val };
    const residual = evaluateAst(prevDiffAst, testEnv);
    if (residual === null) {
      return {
        status: 'broken_transition',
        note: `Нарушение ОДЗ: значение ${v} = ${val} вызывает деление на ноль или выход за область определения в «${prevEq.raw}».`,
        counterexample: {
          env: testEnv,
          description: `Точка ${v}=${val} не входит в область определения предыдущего уравнения «${prevEq.raw}».`,
        },
      };
    }

    if (Math.abs(residual) <= 1e-6) {
      // Detect silent root loss (e.g. x^2 = 9 -> x = 3 OR x^2 = 5*x -> x = 5 losing x = 0)
      if (prevEq.variables.length === 1) {
        const hasPosRestriction =
          new RegExp(`\\b${v}\\s*(?:>=|≥|>)\\s*0`, 'i').test(constraintContextText) ||
          /(?:±|\\pm|положител|неотрицател|positive|non-negative)/i.test(constraintContextText);
        const hasNonZeroRestriction =
          new RegExp(`\\b${v}\\s*(?:!=|≠|<>)\\s*0`, 'i').test(constraintContextText) ||
          new RegExp(`\\b${v}\\s*>\\s*0`, 'i').test(constraintContextText) ||
          /(?:ненулев|отличн\p{L}*\s+от\s+нуля|nonzero)/iu.test(constraintContextText);

        const candidates = Array.from(new Set([-val, 0, 1, -1, 2, -2]));
        for (const cand of candidates) {
          if (Math.abs(cand - val) <= 1e-6) continue;
          // Do not flag roots that are explicitly listed alongside val in the same step (e.g. "x = 3, x = -3")
          let listedInStep = false;
          for (const sv of siblingAssignedValues) {
            if (Math.abs(sv - cand) <= 1e-6) {
              listedInStep = true;
              break;
            }
          }
          if (listedInStep) continue;
          if (cand === 0 && hasNonZeroRestriction) continue;
          if (cand < 0 && hasPosRestriction) continue;

          const candEnv = { ...knownEnv, [v]: cand };
          const candResidual = evaluateAst(prevDiffAst, candEnv);
          if (candResidual !== null && Math.abs(candResidual) <= 1e-6) {
            return {
              status: 'broken_transition',
              note: `Потеря корня: уравнению «${prevEq.raw}» удовлетворяет также ${v} = ${cand}, но ограничение области определения для ${v} не указано.`,
              counterexample: {
                env: candEnv,
                description: `Потерянный корень ${v}=${cand} также обращает «${prevEq.raw}» в верное равенство.`,
              },
            };
          }
        }
      }

      return {
        status: 'verified_transition',
        note: `Подстановка ${v} = ${val} удовлетворяет предыдущему уравнению (${prevEq.raw}).`,
        counterexample: null,
      };
    }

    const lhsVal = evaluateAst(prevEq.lhsAst, testEnv);
    const rhsVal = evaluateAst(prevEq.rhsAst, testEnv);
    return {
      status: 'broken_transition',
      note: `Логический/вычислительный сбой: значение ${v} = ${val} не удовлетворяет предыдущему шагу (${prevEq.raw}).`,
      counterexample: {
        env: testEnv,
        description: `При ${v}=${val}: LHS=${lhsVal?.toFixed(4) ?? '?'} ≠ RHS=${rhsVal?.toFixed(4) ?? '?'}.`,
      },
    };
  }

  // Compare scaled ratio F_prev / F_curr across deterministic points to verify linear/equivalent equation transform
  const sharedVars = Array.from(new Set([...prevEq.variables, ...currEq.variables]));
  if (sharedVars.length > 0 && sharedVars.length <= 3) {
    const samples = [-3.1, -1.7, 0.85, 1.5, 2.3, 4.7, 6.2];
    const ratios: number[] = [];
    for (const val of samples) {
      const env: Record<string, number> = { ...knownEnv };
      sharedVars.forEach((v, idx) => {
        if (env[v] === undefined) env[v] = val + idx * 0.37;
      });
      const pVal = evaluateAst(prevDiffAst, env);
      const cVal = evaluateAst(currDiffAst, env);
      if (pVal !== null && cVal !== null && Math.abs(cVal) > 1e-7) {
        ratios.push(pVal / cVal);
      }
    }
    if (ratios.length >= 3) {
      const baseRatio = ratios[0];
      const maxDev = Math.max(...ratios.map((r) => Math.abs(r - baseRatio)));
      if (maxDev <= 1e-4 * Math.max(1, Math.abs(baseRatio)) && Math.abs(baseRatio) > 1e-7) {
        return {
          status: 'verified_transition',
          note: `Эквивалентное преобразование уравнения подтверждено (инвариантное отношение шагов ≈ ${baseRatio.toPrecision(4)}).`,
          counterexample: null,
        };
      }
      return {
        status: 'broken_transition',
        note: `Преобразование от «${prevEq.raw}» к «${currEq.raw}» не сохраняет множество решений.`,
        counterexample: {
          env: Object.fromEntries(sharedVars.map((v, idx) => [v, samples[2] + idx * 0.37])),
          description: `Отношение невязок непостоянно (разброс ${maxDev.toExponential(2)}), уравнения не эквивалентны.`,
        },
      };
    }
  }

  return {
    status: 'unverified_jump',
    note: 'Переход содержит переменные, не связанные прямым алгебраическим тождеством или подстановкой.',
    counterexample: null,
  };
}

/**
 * Runs complete step-by-step verification on a written solution.
 */
export function verifyStepByStepReasoning(params: {
  problemStatement?: string;
  solutionText: string;
  givenContext?: string;
  statedConfidencePct?: number;
  unitOverrides?: Record<string, string>;
}): ReasoningVerificationReport {
  const safeProblem = params.problemStatement || '';
  const activeUnitOverrides: Record<string, string> = { ...(params.unitOverrides ?? {}) };
  const rawSteps = splitReasoningSteps(params.solutionText, params.givenContext);

  const steps: ReasoningStepReport[] = [];
  const knownEnv: Record<string, number> = {};
  const groundedVariables = new Set<string>();
  const lastVerifiedEquationByStep: Array<{ stepNumber: number; eq: ParsedEquationClaim }> = [];
  let lastVerifiedInequality: { stepNumber: number; ineq: ParsedInequalityClaim } | null = null;
  const allUnstatedAssumptions: ImplicitAssumptionFinding[] = [];

  const normalizedProblem = safeProblem.replace(/\s+/g, '').toLowerCase();
  const isSolvingTaskPrompt =
    /(?:реш|найд|вычисл|уравнен|неравенств|solve|find|equation|inequalit)/i.test(safeProblem) ||
    (rawSteps.length >= 2 &&
      /(?:ответ|x\s*[=<>]|y\s*[=<>]|t\s*[=<>]|answer)/i.test(rawSteps[rawSteps.length - 1].text));

  let priorContextText = `${safeProblem}\n${params.givenContext || ''}`;
  let numericalExecuted = false;
  let numericalFailed = false;
  let symbolicExecuted = false;
  let symbolicFailed = false;
  let dimensionalExecuted = false;
  let dimensionalFailed = false;

  for (let i = 0; i < rawSteps.length; i++) {
    const stepNum = i + 1;
    const item = rawSteps[i];
    const kind: ReasoningStepKind = item.isContextGiven
      ? 'given'
      : classifyStepKind(item.text, i, rawSteps.length);

    const equations = extractInlineEquations(item.text);
    const inequality = equations.length === 0 ? extractInlineInequality(item.text) : null;
    const certificates: VerificationCertificate[] = [];
    const assumptionsDetected: ImplicitAssumptionFinding[] = [];
    const issues: string[] = [];
    const dependsOn: number[] = [];
    let counterexample: CounterexampleWitness | null = null;

    // 1. Assumption detection on ASTs
    for (const eq of equations) {
      for (const a of collectAstDomainConstraints(eq.lhsAst, priorContextText)) {
        assumptionsDetected.push(a);
        if (!a.statedExplicitly) allUnstatedAssumptions.push(a);
      }
      for (const a of collectAstDomainConstraints(eq.rhsAst, priorContextText)) {
        assumptionsDetected.push(a);
        if (!a.statedExplicitly) allUnstatedAssumptions.push(a);
      }
    }

    // 2. CAS/SI check & transition resolution per equation
    let hasInvalidEq = false;
    let hasVerifiedEq = false;
    let hasSiVerifiedEq = false;
    const priorEqEntry = lastVerifiedEquationByStep[lastVerifiedEquationByStep.length - 1];

    if (inequality) {
      if (lastVerifiedInequality) {
        const ineqTrans = checkInequalityTransition(lastVerifiedInequality.ineq, inequality, knownEnv);
        numericalExecuted = true;
        dependsOn.push(lastVerifiedInequality.stepNumber);
        if (ineqTrans.status === 'verified_transition') {
          hasVerifiedEq = true;
        } else if (ineqTrans.status === 'broken_transition') {
          hasInvalidEq = true;
          numericalFailed = true;
          issues.push(ineqTrans.note);
          if (!counterexample && ineqTrans.counterexample) {
            counterexample = ineqTrans.counterexample;
          }
        }
      } else if (kind === 'given' || kind === 'assumption' || stepNum === 1) {
        hasVerifiedEq = true;
      }
    }

    for (const eq of equations) {
      if (eq.unitSuffix && eq.assignedVar && !activeUnitOverrides[eq.assignedVar]) {
        activeUnitOverrides[eq.assignedVar] = eq.unitSuffix;
      }

      const eqNorm = eq.raw.replace(/\s+/g, '').toLowerCase();
      const isPremiseEquation =
        (kind === 'given' || kind === 'assumption') ||
        (stepNum === 1 &&
          rawSteps.length > 1 &&
          eq.variables.length > 0 &&
          !eq.unitSuffix &&
          (normalizedProblem.includes(eqNorm) || isSolvingTaskPrompt));

      // Numeric assignment in a GIVEN / ASSUMPTION step sets environment and optional SI unit
      if (
        eq.isNumericAssignment &&
        eq.assignedVar &&
        eq.assignedValue !== undefined &&
        (kind === 'given' || kind === 'assumption')
      ) {
        knownEnv[eq.assignedVar] = eq.assignedValue;
        groundedVariables.add(eq.assignedVar);
        hasVerifiedEq = true;
        if (eq.unitSuffix) {
          dimensionalExecuted = true;
          hasSiVerifiedEq = true;
        }
        continue;
      }

      // Premise conditional equation (e.g. "Дано: 2*x + 4 = 10" or starting equation in a multi-step solve)
      if (isPremiseEquation && eq.lhsAst && eq.rhsAst) {
        const hasVars = eq.variables.length > 0;
        if (hasVars) {
          // Reject impossible contradictory single-variable premises like x + 1 = x + 2 (constant non-zero residual)
          if (eq.variables.length === 1) {
            const v = eq.variables[0];
            const diffAst: MathAstNode = { type: 'binary', op: '-', left: eq.lhsAst, right: eq.rhsAst };
            const pts = [-2.3, -0.7, 1.1, 3.4, 5.8];
            const vals = pts
              .map((p) => evaluateAst(diffAst, { ...knownEnv, [v]: p }))
              .filter((x): x is number => x !== null && Number.isFinite(x));
            if (vals.length >= 4) {
              const r0 = vals[0];
              const maxDev = Math.max(...vals.map((val) => Math.abs(val - r0)));
              if (Math.abs(r0) > 1e-6 && maxDev <= 1e-6 * Math.max(1, Math.abs(r0))) {
                hasInvalidEq = true;
                numericalExecuted = true;
                numericalFailed = true;
                issues.push(
                  `Противоречивое условие: равенство «${eq.raw}» не выполняется ни при каких значениях ${v} (невязка константна: ${r0.toFixed(4)}).`
                );
                counterexample = {
                  env: { [v]: pts[2] },
                  description: `При ${v}=${pts[2]} разность левой и правой частей равна ${r0.toFixed(4)} ≠ 0.`,
                };
                continue;
              }
            }
          }
          hasVerifiedEq = true;
          continue;
        }
      }

      if (eq.lhsAst && eq.rhsAst) {
        // Check if this step is a direct algebraic/root transition from the previous equation step
        if (priorEqEntry) {
          const siblingVals = new Set<number>();
          for (const otherEq of equations) {
            if (otherEq.isNumericAssignment && otherEq.assignedVar === eq.assignedVar && otherEq.assignedValue !== undefined) {
              siblingVals.add(otherEq.assignedValue);
            }
          }
          const preTrans = checkEquationTransition(
            priorEqEntry.eq,
            eq,
            knownEnv,
            `${priorContextText}\n${item.text}`,
            siblingVals
          );
          if (preTrans.status === 'verified_transition') {
            hasVerifiedEq = true;
            numericalExecuted = true;
            if (eq.unitSuffix && eq.assignedVar) {
              // Verify unit dimension consistency when SI units are attached (e.g. F = 12 N after F = m * a)
              const prevSym = `${priorEqEntry.eq.lhs} = ${priorEqEntry.eq.rhs}`;
              const dimCert = verifyFormulaOrEquation(prevSym, { unitOverrides: activeUnitOverrides });
              if (dimCert.mode === 'dimensions') {
                dimensionalExecuted = true;
                certificates.push(dimCert);
                if (dimCert.status === 'mismatch') {
                  dimensionalFailed = true;
                  hasInvalidEq = true;
                  issues.push(`Несоответствие размерности СИ: ${dimCert.steps[dimCert.steps.length - 1]}`);
                } else if (dimCert.status === 'si_verified') {
                  hasSiVerifiedEq = true;
                }
              }
            }
            if (!hasInvalidEq && eq.isNumericAssignment && eq.assignedVar && eq.assignedValue !== undefined) {
              knownEnv[eq.assignedVar] = eq.assignedValue;
              groundedVariables.add(eq.assignedVar);
            }
            continue;
          }
          if (preTrans.status === 'broken_transition') {
            hasInvalidEq = true;
            numericalExecuted = true;
            numericalFailed = true;
            issues.push(preTrans.note);
            if (!counterexample && preTrans.counterexample) {
              counterexample = preTrans.counterexample;
            }
            continue;
          }
        }

        // Do not run SI dimension guesses on standalone unitless numeric assignments like "при n = 3"
        if (!priorEqEntry && eq.isNumericAssignment && !eq.unitSuffix && eq.assignedVar && eq.assignedValue !== undefined) {
          if (knownEnv[eq.assignedVar] !== undefined) {
            numericalExecuted = true;
            const expected = knownEnv[eq.assignedVar];
            if (Math.abs(expected - eq.assignedValue) <= 1e-6 * Math.max(1, Math.abs(expected))) {
              hasVerifiedEq = true;
            } else {
              numericalFailed = true;
              hasInvalidEq = true;
              issues.push(
                `Вычислительная ошибка: ${eq.assignedVar} ранее определено как ${expected}, но указано ${eq.assignedValue}.`
              );
              counterexample = {
                env: { ...knownEnv },
                description: `Ожидалось ${eq.assignedVar}=${expected}, получено ${eq.assignedValue}.`,
              };
            }
          }
          continue;
        }

        const rhsCheckWithEnv = evaluateAst(eq.rhsAst, knownEnv);
        // When every variable in the equation is already bound from Given / prior steps,
        // verify the concrete numeric equality under knownEnv instead of sampling random values!
        // Skip single-variable LHS definitions (e.g., physics `E = m*v^2/2` where `E` is energy, not Euler's `e`)
        // unless that variable was already explicitly assigned in knownEnv.
        const lhsIsTestableWithEnv =
          eq.lhsAst.type !== 'var' || knownEnv[eq.lhsAst.name] !== undefined;
        if (
          lhsIsTestableWithEnv &&
          eq.variables.length > 0 &&
          !eq.unitSuffix &&
          eq.variables.every((v) => knownEnv[v] !== undefined)
        ) {
          const lhsWithEnv = evaluateAst(eq.lhsAst, knownEnv);
          if (
            lhsWithEnv !== null &&
            Number.isFinite(lhsWithEnv) &&
            rhsCheckWithEnv !== null &&
            Number.isFinite(rhsCheckWithEnv)
          ) {
            numericalExecuted = true;
            symbolicExecuted = true;
            const tol = 1e-6 * Math.max(1, Math.abs(lhsWithEnv), Math.abs(rhsCheckWithEnv));
            if (Math.abs(lhsWithEnv - rhsCheckWithEnv) <= tol) {
              hasVerifiedEq = true;
            } else {
              numericalFailed = true;
              hasInvalidEq = true;
              const envStr = eq.variables.map((v) => `${v}=${knownEnv[v]}`).join(', ');
              issues.push(
                `Вычислительная ошибка в «${eq.raw}»: при (${envStr}) левая часть = ${lhsWithEnv}, правая часть = ${rhsCheckWithEnv}.`
              );
              counterexample = {
                env: Object.fromEntries(eq.variables.map((v) => [v, knownEnv[v]])),
                description: `При (${envStr}): LHS = ${lhsWithEnv} ≠ RHS = ${rhsCheckWithEnv}.`,
              };
            }
            continue;
          }
        }

        const cert = verifyFormulaOrEquation(eq.raw, { unitOverrides: activeUnitOverrides });
        certificates.push(cert);

        if (cert.mode === 'dimensions') {
          dimensionalExecuted = true;
          if (cert.status === 'mismatch') {
            dimensionalFailed = true;
            hasInvalidEq = true;
            issues.push(`Нарушение размерности СИ в «${eq.raw}»: ${cert.steps[cert.steps.length - 1]}`);
          } else if (cert.status === 'si_verified') {
            hasSiVerifiedEq = true;
            if (eq.lhsAst.type === 'var') groundedVariables.add(eq.lhsAst.name);
          }
        } else {
          symbolicExecuted = true;
          if (cert.equivalence) numericalExecuted = true;
          if (cert.status === 'mismatch') {
            if (
              eq.lhsAst.type === 'var' &&
              knownEnv[eq.lhsAst.name] !== undefined &&
              rhsCheckWithEnv !== null
            ) {
              numericalExecuted = true;
              const expected = knownEnv[eq.lhsAst.name];
              if (Math.abs(expected - rhsCheckWithEnv) <= 1e-6 * Math.max(1, Math.abs(expected))) {
                hasVerifiedEq = true;
              } else {
                numericalFailed = true;
                hasInvalidEq = true;
                issues.push(
                  `Вычислительная ошибка: ${eq.lhsAst.name} ранее определено как ${expected}, но получено ${rhsCheckWithEnv}.`
                );
                counterexample = {
                  env: { ...knownEnv },
                  description: `Ожидалось ${eq.lhsAst.name}=${expected}, вычислено ${rhsCheckWithEnv}.`,
                };
              }
            } else {
              symbolicFailed = true;
              numericalFailed = true;
              hasInvalidEq = true;
              issues.push(`Алгебраическая ошибка в «${eq.raw}»: ${cert.steps[cert.steps.length - 1]}`);
              if (cert.equivalence?.counterexample) {
                counterexample = {
                  env: cert.equivalence.counterexample.env,
                  description: cert.steps[cert.steps.length - 1],
                };
              }
            }
          } else if (cert.status === 'verified') {
            hasVerifiedEq = true;
          } else if (cert.status === 'invalid_syntax') {
            hasInvalidEq = true;
            issues.push(`Синтаксическая ошибка в выражении «${eq.raw}».`);
          }
        }

        if (!hasInvalidEq && eq.isNumericAssignment && eq.assignedVar && eq.assignedValue !== undefined) {
          knownEnv[eq.assignedVar] = eq.assignedValue;
          groundedVariables.add(eq.assignedVar);
        } else if (!hasInvalidEq && eq.lhsAst.type === 'var' && rhsCheckWithEnv !== null) {
          knownEnv[eq.lhsAst.name] = rhsCheckWithEnv;
          groundedVariables.add(eq.lhsAst.name);
        }
      } else {
        hasInvalidEq = true;
        issues.push(`Не удалось корректно разобрать формулу «${eq.raw}».`);
      }
    }

    // 3. Proof Dependency Graph & Transition label from prior grounded steps
    let transitionStatus: ReasoningStepReport['transitionStatus'];
    let transitionNote: string;

    if (kind === 'given' || kind === 'definition' || kind === 'assumption') {
      transitionStatus = hasInvalidEq ? 'broken_transition' : 'grounded';
      transitionNote = hasInvalidEq
        ? issues[0] || 'Противоречие в исходных данных.'
        : kind === 'given'
        ? 'Исходные данные задачи (аксиоматическая опора).'
        : kind === 'definition'
        ? 'Определение / известный закон (требует корректного применения в границах модели).'
        : 'Явно сформулированное предположение.';
    } else {
      if (priorEqEntry) {
        dependsOn.push(priorEqEntry.stepNumber);
      } else if (steps.length > 0) {
        dependsOn.push(steps[steps.length - 1].stepNumber);
      }

      if (equations.length > 0 && priorEqEntry) {
        const siblingVals = new Set<number>();
        for (const otherEq of equations) {
          if (otherEq.isNumericAssignment && otherEq.assignedVar === equations[0].assignedVar && otherEq.assignedValue !== undefined) {
            siblingVals.add(otherEq.assignedValue);
          }
        }
        const trans = checkEquationTransition(
          priorEqEntry.eq,
          equations[0],
          knownEnv,
          `${priorContextText}\n${item.text}`,
          siblingVals
        );
        if (trans.status === 'verified_transition') {
          transitionStatus = hasInvalidEq ? 'broken_transition' : 'verified_transition';
          transitionNote = hasInvalidEq ? issues[0] || trans.note : trans.note;
          numericalExecuted = true;
          symbolicExecuted = true;
        } else if (trans.status === 'broken_transition') {
          transitionStatus = 'broken_transition';
          transitionNote = trans.note;
          hasInvalidEq = true;
          numericalExecuted = true;
          numericalFailed = true;
          if (!issues.includes(trans.note)) issues.push(trans.note);
          if (!counterexample && trans.counterexample) {
            counterexample = trans.counterexample;
          }
        } else if (hasVerifiedEq || hasSiVerifiedEq) {
          transitionStatus = 'verified_transition';
          transitionNote = 'Равенство проверено; явная преемственность с предыдущим шагом не обнаружена.';
        } else {
          transitionStatus = 'unverified_jump';
          transitionNote = trans.note;
        }
      } else if (inequality) {
        transitionStatus = hasInvalidEq
          ? 'broken_transition'
          : hasVerifiedEq
          ? lastVerifiedInequality
            ? 'verified_transition'
            : 'grounded'
          : 'unverified_jump';
        transitionNote = hasInvalidEq
          ? issues[0] || 'Ошибка преобразования неравенства.'
          : hasVerifiedEq
          ? 'Неравенство и его преобразование проверены на контрольных точках.'
          : 'Недостаточно опоры на предыдущий шаг неравенства.';
      } else if (equations.length === 0) {
        transitionStatus = 'unverified_jump';
        transitionNote =
          'Словесный логический шаг без формализуемого равенства — не может считаться математически доказанным автоматически.';
      } else {
        transitionStatus = hasInvalidEq
          ? 'broken_transition'
          : hasVerifiedEq || hasSiVerifiedEq
          ? 'grounded'
          : 'unverified_jump';
        transitionNote = hasInvalidEq
          ? issues[0] || 'Ошибка в первом формальном соотношении.'
          : hasVerifiedEq || hasSiVerifiedEq
          ? 'Первое формальное соотношение в цепочке проверено.'
          : 'Недостаточно опоры на предыдущие шаги.';
      }
    }

    const isScalarGivenOnly =
      (kind === 'given' || kind === 'assumption') && equations.every((e) => e.isNumericAssignment);
    if (!hasInvalidEq && equations.length > 0 && !isScalarGivenOnly) {
      lastVerifiedEquationByStep.push({ stepNumber: stepNum, eq: equations[equations.length - 1] });
    }
    if (!hasInvalidEq && inequality) {
      lastVerifiedInequality = { stepNumber: stepNum, ineq: inequality };
    }

    // Check explicit justification cues on inferences without formula
    const hasJustificationCue =
      /(?:так как|поскольку|потому что|из закона|по определению|подставим|because|since|by definition|from step|substitute|simplify|по шагу)/i.test(
        item.text
      );
    const missingJustification =
      (kind === 'inference' || kind === 'conclusion') &&
      equations.length === 0 &&
      !hasJustificationCue;

    if (missingJustification) {
      issues.push('Шаг делает вывод без ссылки на закон, определение или предыдущее равенство.');
    }

    // Unstated domain assumption flags incomplete/warning on step
    const unstatedWarnings = assumptionsDetected.filter((a) => !a.statedExplicitly);
    if (unstatedWarnings.length > 0) {
      issues.push(unstatedWarnings.map((u) => u.note).join(' '));
    }

    // Final step status (never equate plausibility with proof!)
    let status: StepVerificationState;
    if (hasInvalidEq) {
      status = 'invalid';
    } else if (
      kind === 'given' ||
      kind === 'definition' ||
      kind === 'assumption'
    ) {
      status = 'verified';
    } else if (
      (transitionStatus === 'verified_transition' || transitionStatus === 'grounded') &&
      !missingJustification &&
      unstatedWarnings.length === 0
    ) {
      status = hasSiVerifiedEq && !hasVerifiedEq ? 'si_verified' : 'verified';
    } else if (unstatedWarnings.length > 0 && (hasVerifiedEq || hasSiVerifiedEq)) {
      status = 'incomplete';
    } else {
      status = 'unverified';
    }

    steps.push({
      stepNumber: stepNum,
      rawText: item.text,
      kind,
      dependsOn,
      extractedEquations: equations,
      certificates,
      transitionStatus,
      transitionNote,
      assumptionsDetected,
      missingJustification,
      status,
      issues,
      counterexample,
    });

    priorContextText += `\n${item.text}`;
  }

  // Final Conclusion Validator
  const lastStep = steps[steps.length - 1];
  const invalidStepsCount = steps.filter((s) => s.status === 'invalid').length;
  const unverifiedStepsCount = steps.filter((s) => s.status === 'unverified' || s.status === 'incomplete').length;
  const verifiedStepsCount = steps.filter((s) => s.status === 'verified' || s.status === 'si_verified').length;

  const firstErrorStep = steps.find((s) => s.status === 'invalid');
  const firstUnverifiedStep = steps.find((s) => s.status === 'unverified' || s.status === 'incomplete');

  const conclusionValid = Boolean(
    steps.length > 0 &&
      invalidStepsCount === 0 &&
      unverifiedStepsCount === 0 &&
      lastStep &&
      (lastStep.status === 'verified' || lastStep.status === 'si_verified')
  );

  let conclusionNote: string;
  if (steps.length === 0) {
    conclusionNote = 'Решение пустое: нечего проверять.';
  } else if (firstErrorStep) {
    conclusionNote = `Заключение не может считаться верным: ошибка локализована на шаге ${firstErrorStep.stepNumber}.`;
  } else if (unverifiedStepsCount > 0) {
    conclusionNote = `Заключение не доказано полностью: ${unverifiedStepsCount} шаг(а/ов) без формального подтверждения (первый — шаг ${firstUnverifiedStep?.stepNumber}).`;
  } else {
    conclusionNote =
      'Цепочка формул и переходов подтверждена символьно/численно в границах CAS; формальный прувер (Lean 4) не применялся.';
  }

  let verdict: ProofVerdict;
  let verdictSummary: string;
  if (steps.length === 0) {
    verdict = 'cannot_verify_automatically';
    verdictSummary = 'Решение отсутствует — автоматическая проверка невозможна.';
  } else if (invalidStepsCount > 0) {
    verdict = 'contains_error';
    verdictSummary = `Обнаружена ошибка на шаге ${firstErrorStep?.stepNumber} из ${steps.length}.`;
  } else if (unverifiedStepsCount > 0) {
    verdict = 'incomplete_or_unverified';
    verdictSummary = `Проверено ${verifiedStepsCount} из ${steps.length} шагов; ${unverifiedStepsCount} шаг(а) требуют обоснования или проверки условий.`;
  } else if (!symbolicExecuted && !dimensionalExecuted) {
    verdict = 'cannot_verify_automatically';
    verdictSummary = 'Все шаги чисто текстовые без формальных выражений — автоматическое доказательство невозможно.';
  } else {
    verdict = 'verified_chain';
    verdictSummary = `Все ${steps.length} шагов прошли детерминированную проверку переходов и размерностей CAS.`;
  }

  const dependencyGraph: ProofDependencyNode[] = steps.map((s) => ({
    stepNumber: s.stepNumber,
    kind: s.kind,
    dependsOn: s.dependsOn,
    grounded: s.status === 'verified' || s.status === 'si_verified',
    status: s.status,
  }));

  const verifiedCoveragePct =
    steps.length > 0 ? Math.round((verifiedStepsCount / steps.length) * 100) : 0;

  const statedConf =
    typeof params.statedConfidencePct === 'number' && Number.isFinite(params.statedConfidencePct)
      ? Math.max(0, Math.min(100, Math.round(params.statedConfidencePct)))
      : null;

  const calibrationGap = statedConf !== null ? statedConf - verifiedCoveragePct : null;
  let verdictNote: string;
  if (statedConf === null) {
    verdictNote = `Подтверждено детерминированной проверкой ${verifiedCoveragePct}% шагов.`;
  } else if (invalidStepsCount > 0 && statedConf >= 75) {
    verdictNote = `Переоценка уверенности (${statedConf}% при наличии ошибки на шаге ${firstErrorStep?.stepNumber}): правдоподобность текста не равна корректности вывода.`;
  } else if (unverifiedStepsCount > 0 && statedConf > verifiedCoveragePct + 25) {
    verdictNote = `Уверенность ${statedConf}% опережает доказательную базу (${verifiedCoveragePct}% шагов проверено автоматически).`;
  } else {
    verdictNote = `Калибровка соразмерна (${statedConf}% уверенность при ${verifiedCoveragePct}% подтверждённых шагов).`;
  }

  const verificationLayers: VerificationLayerEntry[] = [
    {
      layer: 'numerical',
      label: 'Численная проверка и поиск контрпримеров',
      executed: numericalExecuted,
      status: !numericalExecuted ? 'unavailable' : numericalFailed ? 'failed' : 'passed',
      method: 'Deterministic multipoint sampling + exact substitution (safeAst)',
      detail: !numericalExecuted
        ? 'В шагах не найдены вычисляемые равенства с переменными/числами.'
        : numericalFailed
        ? 'Найдены точки/подстановки, опровергающие равенство или переход.'
        : 'Вычисления и корни уравнений согласованы на всех протестированных точках.',
    },
    {
      layer: 'symbolic',
      label: 'Символьная проверка AST',
      executed: symbolicExecuted,
      status: !symbolicExecuted ? 'unavailable' : symbolicFailed ? 'failed' : 'passed',
      method: 'Recursive-descent AST simplifier & structural equivalence',
      detail: !symbolicExecuted
        ? 'Символьных тождеств не обнаружено.'
        : symbolicFailed
        ? 'Зафиксировано нарушение алгебраической структуры или синтаксиса.'
        : 'Алгебраическая структура и переходы между выражениями корректны.',
    },
    {
      layer: 'dimensional',
      label: 'Проверка размерностей СИ [M,L,T,I,Θ,N,J]',
      executed: dimensionalExecuted,
      status: !dimensionalExecuted ? 'unavailable' : dimensionalFailed ? 'failed' : 'passed',
      method: 'SI base-exponent vector comparison',
      detail: !dimensionalExecuted
        ? 'Физические законы с распознанными величинами СИ не встречались.'
        : dimensionalFailed
        ? 'Размерности левой и правой частей формулы не совпадают.'
        : 'Физические размерности согласованы в системе СИ.',
    },
    {
      layer: 'logical',
      label: 'Логическая связность и скрытые допущения',
      executed: steps.length > 0,
      status:
        steps.length === 0
          ? 'unavailable'
          : invalidStepsCount > 0 || allUnstatedAssumptions.length > 0 || unverifiedStepsCount > 0
          ? 'partial'
          : 'passed',
      method: 'Proof Dependency DAG + denominator/root/log domain audit',
      detail:
        allUnstatedAssumptions.length > 0
          ? `Обнаружены неоговорённые допущения (${allUnstatedAssumptions.length}); неполные шаги помечены как непроверенные.`
          : unverifiedStepsCount > 0
          ? `${unverifiedStepsCount} шаг(а) не имеют формального перехода и не засчитаны как доказанные.`
          : 'Зависимости шагов последовательны, скрытых пропусков ОДЗ не обнаружено.',
    },
    {
      layer: 'formal_assistant',
      label: 'Формальная верификация (Lean 4 / Coq)',
      executed: false,
      status: 'unavailable',
      method: 'Local runtime boundary (no Lean 4 kernel binary attached)',
      detail:
        'Машинно-проверенное доказательство в Lean 4 недоступно в текущей среде: используется честная комбинация AST + численного контрпримера + СИ-проверки.',
    },
  ];

  const payload = `${params.problemStatement}|${steps.map((s) => `${s.stepNumber}:${s.status}`).join(',')}`;

  return {
    verdict,
    verdictSummary,
    totalSteps: steps.length,
    verifiedStepsCount,
    unverifiedStepsCount,
    invalidStepsCount,
    firstErrorStepNumber: firstErrorStep?.stepNumber ?? null,
    firstUnverifiedStepNumber: firstUnverifiedStep?.stepNumber ?? null,
    conclusionValid,
    conclusionNote,
    steps,
    dependencyGraph,
    unstatedAssumptions: allUnstatedAssumptions,
    verificationLayers,
    confidenceCalibration: {
      statedConfidencePct: statedConf,
      verifiedCoveragePct,
      calibrationGap,
      verdictNote,
    },
    limitations: [
      'Словесные логические утверждения без формализованных равенств помечаются как непроверенные, а не доказанные.',
      'Синтаксис тригонометрических и дифференциальных переходов проверяется через safeAst и CAS-дифференцирование без Lean 4 ядра.',
    ],
    reproChecksum: computeFnvChecksum(payload),
  };
}

export interface SelectivePredictionConfusion {
  tp: number;
  tn: number;
  fp: number;
  fn: number;
  abstainValid: number;
  abstainInvalid: number;
}

export interface SelectivePredictionMetrics {
  total: number;
  decidedCount: number;
  abstainCount: number;
  errorsAmongDecided: number;
  /** Fraction of all tasks receiving an automatic verdict: N_decided / N_total. */
  coverage: number;
  /** Error rate among issued automatic verdicts: (FP + FN) / N_decided (null if no verdicts issued). */
  selectiveRisk: number | null;
  /** Fraction of all tasks withheld via honest abstention: N_abstain / N_total. */
  abstentionRate: number;
}

/**
 * Computes selective prediction metrics (Coverage & SelectiveRisk) so verifier accuracy
 * is always evaluated alongside the cost of abstention.
 */
export function computeSelectivePredictionMetrics(
  confusion: SelectivePredictionConfusion
): SelectivePredictionMetrics {
  const decidedCount = confusion.tp + confusion.tn + confusion.fp + confusion.fn;
  const abstainCount = confusion.abstainValid + confusion.abstainInvalid;
  const total = decidedCount + abstainCount;
  const errorsAmongDecided = confusion.fp + confusion.fn;
  return {
    total,
    decidedCount,
    abstainCount,
    errorsAmongDecided,
    coverage: total > 0 ? decidedCount / total : 0,
    selectiveRisk: decidedCount > 0 ? errorsAmongDecided / decidedCount : null,
    abstentionRate: total > 0 ? abstainCount / total : 0,
  };
}
