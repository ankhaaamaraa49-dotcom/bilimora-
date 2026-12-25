/**
 * Safe recursive-descent math AST parser, evaluator, symbolic differentiator,
 * algebraic simplifier, and equivalence checker.
 *
 * Security guarantees:
 * - Zero `eval` / `new Function` / dynamic code execution.
 * - Strict token limit, character allowlist, and recursion depth guard.
 * - Only whitelisted mathematical constants and pure scalar functions.
 */

export type MathAstNode =
  | { type: 'num'; value: number }
  | { type: 'var'; name: string }
  | { type: 'unary'; op: '+' | '-'; arg: MathAstNode }
  | { type: 'binary'; op: '+' | '-' | '*' | '/' | '^'; left: MathAstNode; right: MathAstNode }
  | { type: 'call'; fn: MathFunctionName; arg: MathAstNode };

export type MathFunctionName =
  | 'sin'
  | 'cos'
  | 'tan'
  | 'asin'
  | 'acos'
  | 'atan'
  | 'sinh'
  | 'cosh'
  | 'tanh'
  | 'exp'
  | 'ln'
  | 'log10'
  | 'log2'
  | 'sqrt'
  | 'abs';

const MAX_INPUT_LENGTH = 512;
const MAX_TOKENS = 256;
const MAX_AST_DEPTH = 40;

const ALLOWED_FUNCTIONS = new Set<string>([
  'sin',
  'cos',
  'tan',
  'asin',
  'acos',
  'atan',
  'sinh',
  'cosh',
  'tanh',
  'exp',
  'ln',
  'log',
  'log10',
  'log2',
  'sqrt',
  'abs',
]);

export const MATH_CONSTANTS: Record<string, number> = {
  pi: Math.PI,
  e: Math.E,
  tau: Math.PI * 2,
};

type Token =
  | { type: 'num'; value: number }
  | { type: 'id'; value: string }
  | { type: 'op'; value: '+' | '-' | '*' | '/' | '^' }
  | { type: 'lparen' }
  | { type: 'rparen' };

export interface ParseResult {
  ok: true;
  ast: MathAstNode;
  variables: string[];
  normalized: string;
}

export interface ParseError {
  ok: false;
  error: string;
}

function normalizeInput(raw: string): string {
  return raw
    .trim()
    .replace(/,/g, '.')
    .replace(/[−–—]/g, '-')
    .replace(/[×·⋅]/g, '*')
    .replace(/÷/g, '/')
    .replace(/π/g, 'pi')
    .replace(/√/g, 'sqrt')
    .replace(/²/g, '^2')
    .replace(/³/g, '^3');
}

function tokenize(input: string): { ok: true; tokens: Token[] } | ParseError {
  if (!input) {
    return { ok: false, error: 'Empty expression' };
  }
  if (input.length > MAX_INPUT_LENGTH) {
    return { ok: false, error: `Expression exceeds maximum length (${MAX_INPUT_LENGTH})` };
  }

  const tokens: Token[] = [];
  let i = 0;

  while (i < input.length) {
    if (tokens.length >= MAX_TOKENS) {
      return { ok: false, error: `Expression exceeds maximum token limit (${MAX_TOKENS})` };
    }

    const ch = input[i];
    if (/\s/.test(ch)) {
      i += 1;
      continue;
    }

    // Numeric literal (supports scientific notation like 1.6e-19)
    if (/[0-9.]/.test(ch)) {
      let numStr = '';
      let dotCount = 0;
      while (i < input.length && /[0-9.]/.test(input[i])) {
        if (input[i] === '.') {
          dotCount += 1;
          if (dotCount > 1) {
            return { ok: false, error: `Malformed number near index ${i}` };
          }
        }
        numStr += input[i];
        i += 1;
      }

      if (i < input.length && (input[i] === 'e' || input[i] === 'E')) {
        const next = input[i + 1];
        const nextNext = input[i + 2];
        if (
          next !== undefined &&
          (/[0-9]/.test(next) || ((next === '+' || next === '-') && nextNext !== undefined && /[0-9]/.test(nextNext)))
        ) {
          numStr += input[i];
          i += 1;
          if (input[i] === '+' || input[i] === '-') {
            numStr += input[i];
            i += 1;
          }
          while (i < input.length && /[0-9]/.test(input[i])) {
            numStr += input[i];
            i += 1;
          }
        }
      }

      const val = Number(numStr);
      if (!Number.isFinite(val)) {
        return { ok: false, error: `Invalid numeric literal "${numStr}"` };
      }
      tokens.push({ type: 'num', value: val });
      continue;
    }

    // Identifiers (variables, constants, function names, Cyrillic SI units)
    if (/[a-zA-Z_α-ωΑ-Ωа-яА-ЯёЁ]/.test(ch)) {
      let id = '';
      while (i < input.length && /[a-zA-Z0-9_α-ωΑ-Ωа-яА-ЯёЁ]/.test(input[i])) {
        id += input[i];
        i += 1;
      }
      tokens.push({ type: 'id', value: id });
      continue;
    }

    if (ch === '(') {
      tokens.push({ type: 'lparen' });
      i += 1;
      continue;
    }

    if (ch === ')') {
      tokens.push({ type: 'rparen' });
      i += 1;
      continue;
    }

    if (ch === '+' || ch === '-' || ch === '*' || ch === '/' || ch === '^') {
      tokens.push({ type: 'op', value: ch });
      i += 1;
      continue;
    }

    return { ok: false, error: `Disallowed character "${ch}" at index ${i}` };
  }

  // Insert implicit multiplication tokens where unambiguous:
  // 2x -> 2*x, 2(x+1) -> 2*(x+1), (x+1)(x-1) -> (x+1)*(x-1), (x+1)2 -> (x+1)*2, x(y) only if x is NOT a function
  const expanded: Token[] = [];
  for (let idx = 0; idx < tokens.length; idx++) {
    const curr = tokens[idx];
    const prev = expanded[expanded.length - 1];
    if (prev) {
      const prevEndsValue =
        prev.type === 'num' ||
        prev.type === 'rparen' ||
        (prev.type === 'id' && !ALLOWED_FUNCTIONS.has(prev.value.toLowerCase()));
      const currStartsValue = curr.type === 'lparen' || curr.type === 'id' || curr.type === 'num';

      if (prevEndsValue && currStartsValue) {
        if (!(prev.type === 'id' && curr.type === 'num')) {
          expanded.push({ type: 'op', value: '*' });
        }
      }
    }
    expanded.push(curr);
  }

  return { ok: true, tokens: expanded };
}

function collectVariables(node: MathAstNode, out: Set<string>): void {
  switch (node.type) {
    case 'num':
      return;
    case 'var':
      if (!Object.prototype.hasOwnProperty.call(MATH_CONSTANTS, node.name.toLowerCase())) {
        out.add(node.name);
      }
      return;
    case 'unary':
    case 'call':
      collectVariables(node.arg, out);
      return;
    case 'binary':
      collectVariables(node.left, out);
      collectVariables(node.right, out);
      return;
  }
}

export function parseMathAst(rawInput: string): ParseResult | ParseError {
  const normalized = normalizeInput(rawInput);
  const tokRes = tokenize(normalized);
  if (!tokRes.ok) return tokRes;

  const { tokens } = tokRes;
  let pos = 0;
  const peek = (): Token | undefined => tokens[pos];
  const consume = (): Token => tokens[pos++];

  function parseExpression(depth: number): { ok: true; node: MathAstNode } | ParseError {
    if (depth > MAX_AST_DEPTH) return { ok: false, error: 'Expression nesting too deep' };
    const leftRes = parseTerm(depth + 1);
    if (!leftRes.ok) return leftRes;
    let left = leftRes.node;

    while (true) {
      const t = peek();
      if (t?.type === 'op' && (t.value === '+' || t.value === '-')) {
        consume();
        const rightRes = parseTerm(depth + 1);
        if (!rightRes.ok) return rightRes;
        left = { type: 'binary', op: t.value, left, right: rightRes.node };
      } else {
        break;
      }
    }
    return { ok: true, node: left };
  }

  function parseTerm(depth: number): { ok: true; node: MathAstNode } | ParseError {
    if (depth > MAX_AST_DEPTH) return { ok: false, error: 'Expression nesting too deep' };
    const leftRes = parseUnary(depth + 1);
    if (!leftRes.ok) return leftRes;
    let left = leftRes.node;

    while (true) {
      const t = peek();
      if (t?.type === 'op' && (t.value === '*' || t.value === '/')) {
        consume();
        const rightRes = parseUnary(depth + 1);
        if (!rightRes.ok) return rightRes;
        left = { type: 'binary', op: t.value, left, right: rightRes.node };
      } else {
        break;
      }
    }
    return { ok: true, node: left };
  }

  function parseUnary(depth: number): { ok: true; node: MathAstNode } | ParseError {
    if (depth > MAX_AST_DEPTH) return { ok: false, error: 'Expression nesting too deep' };
    const t = peek();
    if (t?.type === 'op' && (t.value === '+' || t.value === '-')) {
      consume();
      const inner = parseUnary(depth + 1);
      if (!inner.ok) return inner;
      if (t.value === '+') return inner;
      return { ok: true, node: { type: 'unary', op: '-', arg: inner.node } };
    }
    return parsePower(depth + 1);
  }

  function parsePower(depth: number): { ok: true; node: MathAstNode } | ParseError {
    if (depth > MAX_AST_DEPTH) return { ok: false, error: 'Expression nesting too deep' };
    const baseRes = parsePrimary(depth + 1);
    if (!baseRes.ok) return baseRes;

    const t = peek();
    if (t?.type === 'op' && t.value === '^') {
      consume();
      // Right-associative power; allow unary sign in exponent (e.g. x^-2)
      const expRes = parseUnary(depth + 1);
      if (!expRes.ok) return expRes;
      return {
        ok: true,
        node: { type: 'binary', op: '^', left: baseRes.node, right: expRes.node },
      };
    }
    return baseRes;
  }

  function parsePrimary(depth: number): { ok: true; node: MathAstNode } | ParseError {
    if (depth > MAX_AST_DEPTH) return { ok: false, error: 'Expression nesting too deep' };
    const t = peek();
    if (!t) return { ok: false, error: 'Unexpected end of expression' };

    if (t.type === 'num') {
      consume();
      return { ok: true, node: { type: 'num', value: t.value } };
    }

    if (t.type === 'lparen') {
      consume();
      const inner = parseExpression(depth + 1);
      if (!inner.ok) return inner;
      if (peek()?.type !== 'rparen') {
        return { ok: false, error: 'Unbalanced parentheses: missing ")"' };
      }
      consume();
      return inner;
    }

    if (t.type === 'id') {
      consume();
      const lower = t.value.toLowerCase();
      if (ALLOWED_FUNCTIONS.has(lower) && peek()?.type === 'lparen') {
        consume();
        const argRes = parseExpression(depth + 1);
        if (!argRes.ok) return argRes;
        if (peek()?.type !== 'rparen') {
          return { ok: false, error: `Unbalanced parentheses after function "${t.value}"` };
        }
        consume();
        const fn: MathFunctionName = lower === 'log' ? 'log10' : (lower as MathFunctionName);
        return { ok: true, node: { type: 'call', fn, arg: argRes.node } };
      }
      return { ok: true, node: { type: 'var', name: t.value } };
    }

    return { ok: false, error: `Unexpected token "${t.type === 'op' ? t.value : t.type}"` };
  }

  const parsed = parseExpression(0);
  if (!parsed.ok) return parsed;
  if (pos !== tokens.length) {
    return { ok: false, error: 'Unexpected trailing tokens in expression' };
  }

  const varSet = new Set<string>();
  collectVariables(parsed.node, varSet);
  const variables = Array.from(varSet).sort();

  return {
    ok: true,
    ast: parsed.node,
    variables,
    normalized,
  };
}

export function evaluateAst(
  node: MathAstNode,
  env: Record<string, number> = {},
  options?: { angleMode?: 'rad' | 'deg' }
): number | null {
  const angleMode = options?.angleMode ?? 'rad';
  const toRad = (v: number) => (angleMode === 'deg' ? (v * Math.PI) / 180 : v);
  const fromRad = (v: number) => (angleMode === 'deg' ? (v * 180) / Math.PI : v);

  let result: number;
  switch (node.type) {
    case 'num':
      result = node.value;
      break;
    case 'var': {
      if (Object.prototype.hasOwnProperty.call(env, node.name)) {
        result = env[node.name];
      } else if (Object.prototype.hasOwnProperty.call(MATH_CONSTANTS, node.name.toLowerCase())) {
        result = MATH_CONSTANTS[node.name.toLowerCase()];
      } else {
        return null;
      }
      break;
    }
    case 'unary': {
      const a = evaluateAst(node.arg, env, options);
      if (a === null) return null;
      result = node.op === '-' ? -a : a;
      break;
    }
    case 'binary': {
      const l = evaluateAst(node.left, env, options);
      const r = evaluateAst(node.right, env, options);
      if (l === null || r === null) return null;
      switch (node.op) {
        case '+':
          result = l + r;
          break;
        case '-':
          result = l - r;
          break;
        case '*':
          result = l * r;
          break;
        case '/':
          if (Math.abs(r) < 1e-15) return null;
          result = l / r;
          break;
        case '^':
          if (l < 0 && Math.abs(r - Math.round(r)) > 1e-12) return null;
          result = Math.pow(l, r);
          break;
      }
      break;
    }
    case 'call': {
      const a = evaluateAst(node.arg, env, options);
      if (a === null) return null;
      switch (node.fn) {
        case 'sin':
          result = Math.sin(toRad(a));
          break;
        case 'cos':
          result = Math.cos(toRad(a));
          break;
        case 'tan':
          result = Math.tan(toRad(a));
          break;
        case 'asin':
          if (a < -1 || a > 1) return null;
          result = fromRad(Math.asin(a));
          break;
        case 'acos':
          if (a < -1 || a > 1) return null;
          result = fromRad(Math.acos(a));
          break;
        case 'atan':
          result = fromRad(Math.atan(a));
          break;
        case 'sinh':
          result = Math.sinh(a);
          break;
        case 'cosh':
          result = Math.cosh(a);
          break;
        case 'tanh':
          result = Math.tanh(a);
          break;
        case 'exp':
          result = Math.exp(a);
          break;
        case 'ln':
          if (a <= 0) return null;
          result = Math.log(a);
          break;
        case 'log10':
          if (a <= 0) return null;
          result = Math.log10(a);
          break;
        case 'log2':
          if (a <= 0) return null;
          result = Math.log2(a);
          break;
        case 'sqrt':
          if (a < 0) return null;
          result = Math.sqrt(a);
          break;
        case 'abs':
          result = Math.abs(a);
          break;
      }
      break;
    }
  }

  return Number.isFinite(result) ? result : null;
}

const isNum = (n: MathAstNode, v: number): boolean => n.type === 'num' && Math.abs(n.value - v) < 1e-12;

export function simplifyAst(node: MathAstNode): MathAstNode {
  if (node.type === 'num' || node.type === 'var') return node;

  if (node.type === 'unary') {
    const arg = simplifyAst(node.arg);
    if (arg.type === 'num') {
      return { type: 'num', value: node.op === '-' ? -arg.value : arg.value };
    }
    if (node.op === '+') return arg;
    if (arg.type === 'unary' && arg.op === '-') return arg.arg;
    return { type: 'unary', op: '-', arg };
  }

  if (node.type === 'call') {
    const arg = simplifyAst(node.arg);
    if (arg.type === 'num') {
      const val = evaluateAst({ type: 'call', fn: node.fn, arg });
      if (val !== null && Math.abs(val) < 1e12) {
        // Keep exact integer/clean values only so pi expressions stay readable
        if (Math.abs(val - Math.round(val)) < 1e-12) {
          return { type: 'num', value: Math.round(val) };
        }
      }
    }
    return { type: 'call', fn: node.fn, arg };
  }

  // Binary node
  const left = simplifyAst(node.left);
  const right = simplifyAst(node.right);

  if (left.type === 'num' && right.type === 'num') {
    const folded = evaluateAst({ type: 'binary', op: node.op, left, right });
    if (folded !== null) return { type: 'num', value: folded };
  }

  switch (node.op) {
    case '+':
      if (isNum(left, 0)) return right;
      if (isNum(right, 0)) return left;
      break;
    case '-':
      if (isNum(right, 0)) return left;
      if (isNum(left, 0)) return { type: 'unary', op: '-', arg: right };
      if (formatAst(left) === formatAst(right)) return { type: 'num', value: 0 };
      break;
    case '*':
      if (isNum(left, 0) || isNum(right, 0)) return { type: 'num', value: 0 };
      if (isNum(left, 1)) return right;
      if (isNum(right, 1)) return left;
      if (isNum(left, -1)) return simplifyAst({ type: 'unary', op: '-', arg: right });
      if (isNum(right, -1)) return simplifyAst({ type: 'unary', op: '-', arg: left });
      break;
    case '/':
      if (isNum(left, 0)) return { type: 'num', value: 0 };
      if (isNum(right, 1)) return left;
      break;
    case '^':
      if (isNum(right, 0)) return { type: 'num', value: 1 };
      if (isNum(right, 1)) return left;
      if (isNum(left, 0)) return { type: 'num', value: 0 };
      if (isNum(left, 1)) return { type: 'num', value: 1 };
      break;
  }

  return { type: 'binary', op: node.op, left, right };
}

/**
 * Exact symbolic differentiation of a MathAstNode with respect to `variable`.
 */
export function differentiateAst(node: MathAstNode, variable: string): MathAstNode {
  const d = (n: MathAstNode): MathAstNode => {
    switch (n.type) {
      case 'num':
        return { type: 'num', value: 0 };
      case 'var':
        return { type: 'num', value: n.name === variable ? 1 : 0 };
      case 'unary':
        return { type: 'unary', op: n.op, arg: d(n.arg) };
      case 'binary': {
        const u = n.left;
        const v = n.right;
        const du = d(u);
        const dv = d(v);
        switch (n.op) {
          case '+':
          case '-':
            return { type: 'binary', op: n.op, left: du, right: dv };
          case '*':
            return {
              type: 'binary',
              op: '+',
              left: { type: 'binary', op: '*', left: du, right: v },
              right: { type: 'binary', op: '*', left: u, right: dv },
            };
          case '/':
            return {
              type: 'binary',
              op: '/',
              left: {
                type: 'binary',
                op: '-',
                left: { type: 'binary', op: '*', left: du, right: v },
                right: { type: 'binary', op: '*', left: u, right: dv },
              },
              right: { type: 'binary', op: '^', left: v, right: { type: 'num', value: 2 } },
            };
          case '^': {
            const vHasVar = hasVariable(v, variable);
            const uHasVar = hasVariable(u, variable);
            if (!uHasVar && !vHasVar) {
              return { type: 'num', value: 0 };
            }
            if (!vHasVar) {
              // Power rule: v * u^(v - 1) * u'
              return {
                type: 'binary',
                op: '*',
                left: {
                  type: 'binary',
                  op: '*',
                  left: v,
                  right: {
                    type: 'binary',
                    op: '^',
                    left: u,
                    right: { type: 'binary', op: '-', left: v, right: { type: 'num', value: 1 } },
                  },
                },
                right: du,
              };
            }
            // Generalized exponential rule: u^v * (v' * ln(u) + v * u' / u)
            return {
              type: 'binary',
              op: '*',
              left: n,
              right: {
                type: 'binary',
                op: '+',
                left: {
                  type: 'binary',
                  op: '*',
                  left: dv,
                  right: { type: 'call', fn: 'ln', arg: u },
                },
                right: {
                  type: 'binary',
                  op: '/',
                  left: { type: 'binary', op: '*', left: v, right: du },
                  right: u,
                },
              },
            };
          }
        }
        break;
      }
      case 'call': {
        const u = n.arg;
        const du = d(u);
        let outer: MathAstNode;
        switch (n.fn) {
          case 'sin':
            outer = { type: 'call', fn: 'cos', arg: u };
            break;
          case 'cos':
            outer = { type: 'unary', op: '-', arg: { type: 'call', fn: 'sin', arg: u } };
            break;
          case 'tan':
            outer = {
              type: 'binary',
              op: '/',
              left: { type: 'num', value: 1 },
              right: {
                type: 'binary',
                op: '^',
                left: { type: 'call', fn: 'cos', arg: u },
                right: { type: 'num', value: 2 },
              },
            };
            break;
          case 'asin':
            outer = {
              type: 'binary',
              op: '/',
              left: { type: 'num', value: 1 },
              right: {
                type: 'call',
                fn: 'sqrt',
                arg: {
                  type: 'binary',
                  op: '-',
                  left: { type: 'num', value: 1 },
                  right: { type: 'binary', op: '^', left: u, right: { type: 'num', value: 2 } },
                },
              },
            };
            break;
          case 'acos':
            outer = {
              type: 'unary',
              op: '-',
              arg: {
                type: 'binary',
                op: '/',
                left: { type: 'num', value: 1 },
                right: {
                  type: 'call',
                  fn: 'sqrt',
                  arg: {
                    type: 'binary',
                    op: '-',
                    left: { type: 'num', value: 1 },
                    right: { type: 'binary', op: '^', left: u, right: { type: 'num', value: 2 } },
                  },
                },
              },
            };
            break;
          case 'atan':
            outer = {
              type: 'binary',
              op: '/',
              left: { type: 'num', value: 1 },
              right: {
                type: 'binary',
                op: '+',
                left: { type: 'num', value: 1 },
                right: { type: 'binary', op: '^', left: u, right: { type: 'num', value: 2 } },
              },
            };
            break;
          case 'sinh':
            outer = { type: 'call', fn: 'cosh', arg: u };
            break;
          case 'cosh':
            outer = { type: 'call', fn: 'sinh', arg: u };
            break;
          case 'tanh':
            outer = {
              type: 'binary',
              op: '-',
              left: { type: 'num', value: 1 },
              right: {
                type: 'binary',
                op: '^',
                left: { type: 'call', fn: 'tanh', arg: u },
                right: { type: 'num', value: 2 },
              },
            };
            break;
          case 'exp':
            outer = { type: 'call', fn: 'exp', arg: u };
            break;
          case 'ln':
            outer = { type: 'binary', op: '/', left: { type: 'num', value: 1 }, right: u };
            break;
          case 'log10':
            outer = {
              type: 'binary',
              op: '/',
              left: { type: 'num', value: 1 },
              right: { type: 'binary', op: '*', left: u, right: { type: 'num', value: Math.LN10 } },
            };
            break;
          case 'log2':
            outer = {
              type: 'binary',
              op: '/',
              left: { type: 'num', value: 1 },
              right: { type: 'binary', op: '*', left: u, right: { type: 'num', value: Math.LN2 } },
            };
            break;
          case 'sqrt':
            outer = {
              type: 'binary',
              op: '/',
              left: { type: 'num', value: 1 },
              right: { type: 'binary', op: '*', left: { type: 'num', value: 2 }, right: n },
            };
            break;
          case 'abs':
            outer = { type: 'binary', op: '/', left: u, right: n };
            break;
        }
        return { type: 'binary', op: '*', left: outer, right: du };
      }
    }
  };

  return simplifyAst(d(node));
}

function hasVariable(node: MathAstNode, variable: string): boolean {
  switch (node.type) {
    case 'num':
      return false;
    case 'var':
      return node.name === variable;
    case 'unary':
    case 'call':
      return hasVariable(node.arg, variable);
    case 'binary':
      return hasVariable(node.left, variable) || hasVariable(node.right, variable);
  }
}

const OP_PRECEDENCE: Record<string, number> = {
  '+': 1,
  '-': 1,
  '*': 2,
  '/': 2,
  '^': 3,
};

export function formatAst(node: MathAstNode, parentPrec = 0): string {
  switch (node.type) {
    case 'num': {
      if (Math.abs(node.value - Math.round(node.value)) < 1e-12) {
        return String(Math.round(node.value));
      }
      return Number(node.value.toPrecision(6)).toString();
    }
    case 'var':
      return node.name;
    case 'unary': {
      const inner = formatAst(node.arg, 4);
      const out = `${node.op}${inner}`;
      return parentPrec > 3 ? `(${out})` : out;
    }
    case 'call':
      return `${node.fn}(${formatAst(node.arg, 0)})`;
    case 'binary': {
      const prec = OP_PRECEDENCE[node.op];
      const leftStr = formatAst(node.left, node.op === '^' ? prec + 1 : prec);
      const rightStr = formatAst(
        node.right,
        node.op === '-' || node.op === '/' || node.op === '^' ? prec + 1 : prec
      );
      const out =
        node.op === '^'
          ? `${leftStr}^${rightStr}`
          : `${leftStr} ${node.op} ${rightStr}`;
      return prec < parentPrec ? `(${out})` : out;
    }
  }
}

/**
 * Deterministic pseudo-random generator (Mulberry32) so equivalence checks are
 * 100% reproducible across browser, Node, and jury verification runs.
 */
function createDeterministicRng(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export interface EquivalenceResult {
  equivalent: boolean;
  samplesTested: number;
  validSamples: number;
  maxRelativeError: number;
  counterexample: { env: Record<string, number>; lhs: number; rhs: number } | null;
  variables: string[];
  method: 'exact_structural' | 'deterministic_multipoint' | 'insufficient_domain';
}

export function checkAstEquivalence(
  lhs: MathAstNode,
  rhs: MathAstNode,
  options?: { samples?: number; relTolerance?: number; absTolerance?: number; seed?: number }
): EquivalenceResult {
  const vars = new Set<string>();
  collectVariables(lhs, vars);
  collectVariables(rhs, vars);
  const variables = Array.from(vars).sort();

  // Fast exact structural check after simplification
  if (formatAst(simplifyAst(lhs)) === formatAst(simplifyAst(rhs))) {
    return {
      equivalent: true,
      samplesTested: 0,
      validSamples: 0,
      maxRelativeError: 0,
      counterexample: null,
      variables,
      method: 'exact_structural',
    };
  }

  const samples = options?.samples ?? 32;
  const relTol = options?.relTolerance ?? 1e-7;
  const absTol = options?.absTolerance ?? 1e-9;
  const rng = createDeterministicRng(options?.seed ?? 20260412);

  let validSamples = 0;
  let maxRelErr = 0;

  // Test across positive & negative ranges (with safe positive bias so ln/sqrt domains succeed)
  const ranges: Array<[number, number]> = [
    [0.15, 3.5],
    [-2.5, 2.5],
    [0.05, 0.95],
    [1.1, 8.0],
  ];

  for (let i = 0; i < samples; i++) {
    const [lo, hi] = ranges[i % ranges.length];
    const env: Record<string, number> = {};
    for (const v of variables) {
      let val = lo + rng() * (hi - lo);
      if (Math.abs(val) < 0.03) val = 0.27;
      env[v] = val;
    }

    const lv = evaluateAst(lhs, env);
    const rv = evaluateAst(rhs, env);
    if (lv === null || rv === null) continue;

    validSamples += 1;
    const diff = Math.abs(lv - rv);
    const scale = Math.max(1, Math.abs(lv), Math.abs(rv));
    const relErr = diff / scale;
    if (relErr > maxRelErr) maxRelErr = relErr;

    if (diff > absTol && relErr > relTol) {
      return {
        equivalent: false,
        samplesTested: i + 1,
        validSamples,
        maxRelativeError: relErr,
        counterexample: { env, lhs: lv, rhs: rv },
        variables,
        method: 'deterministic_multipoint',
      };
    }
  }

  if (validSamples === 0) {
    return {
      equivalent: false,
      samplesTested: samples,
      validSamples: 0,
      maxRelativeError: Number.NaN,
      counterexample: null,
      variables,
      method: 'insufficient_domain',
    };
  }

  return {
    equivalent: true,
    samplesTested: samples,
    validSamples,
    maxRelativeError: maxRelErr,
    counterexample: null,
    variables,
    method: 'deterministic_multipoint',
  };
}
