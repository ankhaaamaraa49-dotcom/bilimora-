/**
 * Safe Mathematical Formula Tokenizer, AST Parser & Counterexample Evaluator
 * Strictly avoids eval() and new Function() to eliminate arbitrary code execution.
 */

export type MathAstNode =
  | { type: 'number'; value: number }
  | { type: 'variable'; name: string }
  | { type: 'unary'; op: '-' | '+'; arg: MathAstNode }
  | { type: 'binary'; op: '+' | '-' | '*' | '/' | '^'; left: MathAstNode; right: MathAstNode }
  | { type: 'call'; fn: string; arg: MathAstNode };

export interface ParsedEquation {
  lhsVar: string | null;
  lhsAst: MathAstNode | null;
  rhsAst: MathAstNode;
  variables: string[];
}

export interface FormulaCounterexample {
  inputs: Record<string, number>;
  observed: number;
  predicted: number;
  relativeErrorPct: number;
}

export interface FormulaCheckResult {
  validSyntax: boolean;
  parseError?: string;
  variablesUsed: string[];
  matchesAllObservations: boolean;
  maxRelativeErrorPct: number;
  counterexample: FormulaCounterexample | null;
}

const MATH_CONSTANTS: Record<string, number> = {
  pi: Math.PI,
  π: Math.PI,
  e: Math.E,
};

const SUPPORTED_FUNCTIONS = new Set([
  'sqrt',
  'abs',
  'sin',
  'cos',
  'log2',
  'log10',
  'log',
  'ln',
  'floor',
  'ceil',
  'round',
]);

type Token =
  | { kind: 'number'; value: number }
  | { kind: 'ident'; name: string }
  | { kind: 'op'; op: '+' | '-' | '*' | '/' | '^' }
  | { kind: 'lparen' }
  | { kind: 'rparen' };

function normalizeMathUnicode(raw: string): string {
  return raw
    .replace(/[·×⋅]/g, '*')
    .replace(/[÷]/g, '/')
    .replace(/[−–—]/g, '-')
    .replace(/√\s*\(/g, 'sqrt(')
    .replace(/√\s*([a-zA-Z0-9_]+)/g, 'sqrt($1)')
    .replace(/²/g, '^2')
    .replace(/³/g, '^3')
    .replace(/π/g, 'pi')
    .replace(/τ/g, 'tau')
    .replace(/ν/g, 'nu')
    .replace(/\$/g, '')
    .trim();
}

export function tokenizeFormula(expr: string): Token[] {
  const s = normalizeMathUnicode(expr);
  const tokens: Token[] = [];
  let i = 0;

  while (i < s.length) {
    const ch = s[i];
    if (/\s/.test(ch)) {
      i += 1;
      continue;
    }

    if (/[0-9.]/.test(ch)) {
      let numStr = '';
      while (i < s.length && /[0-9.]/.test(s[i])) {
        numStr += s[i];
        i += 1;
      }
      const val = Number(numStr);
      if (!Number.isFinite(val)) {
        throw new Error(`Некорректное число «${numStr}»`);
      }
      tokens.push({ kind: 'number', value: val });
      continue;
    }

    if (/[a-zA-Z_]/.test(ch)) {
      let ident = '';
      while (i < s.length && /[a-zA-Z0-9_]/.test(s[i])) {
        ident += s[i];
        i += 1;
      }
      // Split implicit single-letter products like "ma" unless it's a known function/constant/known multi-char var
      const lower = ident.toLowerCase();
      if (
        SUPPORTED_FUNCTIONS.has(lower) ||
        lower in MATH_CONSTANTS ||
        ['nu', 'tau', 'pi'].includes(lower) ||
        ident.length === 1
      ) {
        tokens.push({ kind: 'ident', name: ident });
      } else if (ident.length <= 4 && !ident.includes('_')) {
        // E.g., "ma" -> m * a
        for (let k = 0; k < ident.length; k++) {
          if (k > 0) tokens.push({ kind: 'op', op: '*' });
          tokens.push({ kind: 'ident', name: ident[k] });
        }
      } else {
        tokens.push({ kind: 'ident', name: ident });
      }
      continue;
    }

    if (ch === '+' || ch === '-' || ch === '*' || ch === '/' || ch === '^') {
      tokens.push({ kind: 'op', op: ch });
      i += 1;
      continue;
    }

    if (ch === '(') {
      tokens.push({ kind: 'lparen' });
      i += 1;
      continue;
    }

    if (ch === ')') {
      tokens.push({ kind: 'rparen' });
      i += 1;
      continue;
    }

    throw new Error(`Недопустимый символ «${ch}» в формуле`);
  }

  // Insert implicit '*' between (number|ident|rparen) and (ident|lparen|number)
  const withImplicitMul: Token[] = [];
  for (let idx = 0; idx < tokens.length; idx++) {
    const cur = tokens[idx];
    const prev = withImplicitMul[withImplicitMul.length - 1];
    if (prev) {
      const prevEndsAtom =
        prev.kind === 'number' ||
        prev.kind === 'rparen' ||
        (prev.kind === 'ident' && !SUPPORTED_FUNCTIONS.has(prev.name.toLowerCase()));
      const curStartsAtom =
        cur.kind === 'lparen' || cur.kind === 'ident' || cur.kind === 'number';
      if (prevEndsAtom && curStartsAtom) {
        withImplicitMul.push({ kind: 'op', op: '*' });
      }
    }
    withImplicitMul.push(cur);
  }

  return withImplicitMul;
}

export function parseMathAst(expr: string): MathAstNode {
  const tokens = tokenizeFormula(expr);
  if (tokens.length === 0) {
    throw new Error('Пустое математическое выражение');
  }
  let pos = 0;

  const peek = (): Token | undefined => tokens[pos];
  const consume = (): Token => tokens[pos++];
  const peekOp = (): '+' | '-' | '*' | '/' | '^' | null => {
    const tok = peek();
    return tok?.kind === 'op' ? tok.op : null;
  };

  function parseExpression(): MathAstNode {
    let node = parseTerm();
    let op = peekOp();
    while (op === '+' || op === '-') {
      consume();
      const right = parseTerm();
      node = { type: 'binary', op, left: node, right };
      op = peekOp();
    }
    return node;
  }

  function parseTerm(): MathAstNode {
    let node = parsePower();
    let op = peekOp();
    while (op === '*' || op === '/') {
      consume();
      const right = parsePower();
      node = { type: 'binary', op, left: node, right };
      op = peekOp();
    }
    return node;
  }

  function parsePower(): MathAstNode {
    const base = parseUnary();
    if (peekOp() === '^') {
      consume();
      const exp = parsePower(); // right-associative
      return { type: 'binary', op: '^', left: base, right: exp };
    }
    return base;
  }

  function parseUnary(): MathAstNode {
    const op = peekOp();
    if (op === '-' || op === '+') {
      consume();
      return { type: 'unary', op, arg: parseUnary() };
    }
    return parsePrimary();
  }

  function parsePrimary(): MathAstNode {
    const tok = peek();
    if (!tok) {
      throw new Error('Неожиданный конец формулы');
    }
    if (tok.kind === 'number') {
      consume();
      return { type: 'number', value: tok.value };
    }
    if (tok.kind === 'lparen') {
      consume();
      const inner = parseExpression();
      if (peek()?.kind !== 'rparen') {
        throw new Error('Пропущена закрывающая скобка )');
      }
      consume();
      return inner;
    }
    if (tok.kind === 'ident') {
      consume();
      const lower = tok.name.toLowerCase();
      if (SUPPORTED_FUNCTIONS.has(lower) && peek()?.kind === 'lparen') {
        consume();
        const arg = parseExpression();
        if (peek()?.kind !== 'rparen') {
          throw new Error(`Пропущена закрывающая скобка после ${tok.name}(`);
        }
        consume();
        return { type: 'call', fn: lower, arg };
      }
      if (lower in MATH_CONSTANTS) {
        return { type: 'number', value: MATH_CONSTANTS[lower] };
      }
      return { type: 'variable', name: tok.name };
    }

    throw new Error('Неожиданный оператор в выражении');
  }

  const ast = parseExpression();
  if (pos < tokens.length) {
    throw new Error('Лишние символы в конце формулы');
  }
  return ast;
}

function collectVars(node: MathAstNode, acc: Set<string>): void {
  if (node.type === 'variable') acc.add(node.name);
  else if (node.type === 'unary' || node.type === 'call') collectVars(node.arg, acc);
  else if (node.type === 'binary') {
    collectVars(node.left, acc);
    collectVars(node.right, acc);
  }
}

export function evaluateMathAst(node: MathAstNode, env: Record<string, number>): number {
  switch (node.type) {
    case 'number':
      return node.value;
    case 'variable': {
      if (node.name in env) return env[node.name];
      const lowerKey = node.name.toLowerCase();
      for (const [k, v] of Object.entries(env)) {
        if (k.toLowerCase() === lowerKey) return v;
      }
      throw new Error(`Неизвестная переменная «${node.name}»`);
    }
    case 'unary':
      return node.op === '-' ? -evaluateMathAst(node.arg, env) : evaluateMathAst(node.arg, env);
    case 'binary': {
      const l = evaluateMathAst(node.left, env);
      const r = evaluateMathAst(node.right, env);
      if (node.op === '+') return l + r;
      if (node.op === '-') return l - r;
      if (node.op === '*') return l * r;
      if (node.op === '/') {
        if (Math.abs(r) < 1e-12) throw new Error('Деление на ноль');
        return l / r;
      }
      return Math.pow(l, r);
    }
    case 'call': {
      const val = evaluateMathAst(node.arg, env);
      switch (node.fn) {
        case 'sqrt':
          if (val < 0) throw new Error('Корень из отрицательного числа');
          return Math.sqrt(val);
        case 'abs':
          return Math.abs(val);
        case 'sin':
          return Math.sin(val);
        case 'cos':
          return Math.cos(val);
        case 'log2':
          return Math.log2(val);
        case 'log10':
          return Math.log10(val);
        case 'log':
        case 'ln':
          return Math.log(val);
        case 'floor':
          return Math.floor(val);
        case 'ceil':
          return Math.ceil(val);
        case 'round':
          return Math.round(val);
        default:
          throw new Error(`Неподдерживаемая функция ${node.fn}`);
      }
    }
  }
}

export function parseFormulaEquation(formulaText: string): ParsedEquation {
  const cleaned = normalizeMathUnicode(formulaText);
  const eqIdx = cleaned.indexOf('=');
  if (eqIdx === -1) {
    const rhsAst = parseMathAst(cleaned);
    const vars = new Set<string>();
    collectVars(rhsAst, vars);
    return {
      lhsVar: null,
      lhsAst: null,
      rhsAst,
      variables: Array.from(vars),
    };
  }

  const lhsStr = cleaned.slice(0, eqIdx).trim();
  const rhsStr = cleaned.slice(eqIdx + 1).trim();
  const lhsAst = parseMathAst(lhsStr);
  const rhsAst = parseMathAst(rhsStr);
  const vars = new Set<string>();
  collectVars(lhsAst, vars);
  collectVars(rhsAst, vars);

  return {
    lhsVar: lhsAst.type === 'variable' ? lhsAst.name : null,
    lhsAst,
    rhsAst,
    variables: Array.from(vars),
  };
}

/**
 * Evaluates a candidate formula against experimental observations (e.g., Newton's 2nd Law rows).
 * If any row violates the candidate equation beyond tolerance, returns an exact concrete counterexample!
 */
export function verifyFormulaAgainstObservations(params: {
  formulaText: string;
  observations: Array<{
    env: Record<string, number>;
    expectedTargetVar?: string;
    expectedValue?: number;
  }>;
  toleranceRelative?: number;
}): FormulaCheckResult {
  const tol = params.toleranceRelative ?? 0.06;
  let parsed: ParsedEquation;
  try {
    parsed = parseFormulaEquation(params.formulaText);
  } catch (err: unknown) {
    return {
      validSyntax: false,
      parseError: err instanceof Error ? err.message : 'Ошибка разбора формулы',
      variablesUsed: [],
      matchesAllObservations: false,
      maxRelativeErrorPct: 100,
      counterexample: null,
    };
  }

  let worstErr = 0;
  let counterexample: FormulaCounterexample | null = null;

  for (const obs of params.observations) {
    try {
      let predictedVal: number;
      let observedVal: number;

      if (parsed.lhsAst && parsed.lhsVar && !(parsed.lhsVar in obs.env) && typeof obs.expectedValue === 'number') {
        // Form: target = expr
        predictedVal = evaluateMathAst(parsed.rhsAst, obs.env);
        observedVal = obs.expectedValue;
      } else if (parsed.lhsAst) {
        // General identity check: LHS vs RHS (e.g. F = m * a, T^2 = a^3 / M, a = F / m)
        observedVal = evaluateMathAst(parsed.lhsAst, obs.env);
        predictedVal = evaluateMathAst(parsed.rhsAst, obs.env);
      } else if (typeof obs.expectedValue === 'number') {
        predictedVal = evaluateMathAst(parsed.rhsAst, obs.env);
        observedVal = obs.expectedValue;
      } else {
        continue;
      }

      if (!Number.isFinite(predictedVal) || !Number.isFinite(observedVal)) {
        throw new Error('Вычисление дало бесконечность или NaN');
      }

      const denom = Math.max(Math.abs(observedVal), 1e-6);
      const relErr = Math.abs(predictedVal - observedVal) / denom;
      const absErr = Math.abs(predictedVal - observedVal);
      if (relErr > worstErr) {
        worstErr = relErr;
      }

      if (relErr > tol && absErr > 0.05 && !counterexample) {
        counterexample = {
          inputs: obs.env,
          observed: Number(observedVal.toFixed(3)),
          predicted: Number(predictedVal.toFixed(3)),
          relativeErrorPct: Math.round(relErr * 1000) / 10,
        };
      }
    } catch (err: unknown) {
      return {
        validSyntax: true,
        parseError: err instanceof Error ? err.message : undefined,
        variablesUsed: parsed.variables,
        matchesAllObservations: false,
        maxRelativeErrorPct: 100,
        counterexample: {
          inputs: obs.env,
          observed: obs.expectedValue ?? 0,
          predicted: NaN,
          relativeErrorPct: 100,
        },
      };
    }
  }

  return {
    validSyntax: true,
    variablesUsed: parsed.variables,
    matchesAllObservations: counterexample === null,
    maxRelativeErrorPct: Math.round(worstErr * 1000) / 10,
    counterexample,
  };
}
