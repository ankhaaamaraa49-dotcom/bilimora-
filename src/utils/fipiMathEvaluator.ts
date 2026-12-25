type Token =
  | { type: 'num'; value: number }
  | { type: 'id'; value: string }
  | { type: 'op'; value: string }
  | { type: 'lparen' }
  | { type: 'rparen' };

function tokenizeExpression(input: string): Token[] | null {
  const tokens: Token[] = [];
  let i = 0;
  const normalized = input.replace(/,/g, '.').replace(/π/g, 'pi').replace(/√/g, 'sqrt');

  while (i < normalized.length) {
    const ch = normalized[i];
    if (/\s/.test(ch)) {
      i += 1;
      continue;
    }
    if (/[0-9.]/.test(ch)) {
      let numStr = '';
      let dotCount = 0;
      while (i < normalized.length && /[0-9.]/.test(normalized[i])) {
        if (normalized[i] === '.') dotCount += 1;
        if (dotCount > 1) return null;
        numStr += normalized[i];
        i += 1;
      }
      const val = Number(numStr);
      if (!Number.isFinite(val)) return null;
      tokens.push({ type: 'num', value: val });
      continue;
    }
    if (/[a-zA-Z_]/.test(ch)) {
      let id = '';
      while (i < normalized.length && /[a-zA-Z0-9_]/.test(normalized[i])) {
        id += normalized[i];
        i += 1;
      }
      tokens.push({ type: 'id', value: id.toLowerCase() });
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
    if ('+-*/^'.includes(ch)) {
      tokens.push({ type: 'op', value: ch });
      i += 1;
      continue;
    }
    return null;
  }
  return tokens;
}

export function evaluateSafeMath(expr: string, angleMode: 'deg' | 'rad' = 'deg'): number | null {
  const trimmed = expr.trim();
  if (!trimmed) return null;
  const tokens = tokenizeExpression(trimmed);
  if (!tokens || tokens.length === 0) return null;

  let pos = 0;
  const peek = () => tokens[pos];
  const consume = () => tokens[pos++];

  const toRad = (v: number) => (angleMode === 'deg' ? (v * Math.PI) / 180 : v);

  function parseExpr(): number | null {
    let left = parseTerm();
    if (left === null) return null;
    while (peek()?.type === 'op' && (peek() as { type: 'op'; value: string }).value.match(/^[+-]$/)) {
      const op = (consume() as { type: 'op'; value: string }).value;
      const right = parseTerm();
      if (right === null) return null;
      left = op === '+' ? left + right : left - right;
    }
    return left;
  }

  function parseTerm(): number | null {
    let left = parsePower();
    if (left === null) return null;
    while (peek()?.type === 'op' && (peek() as { type: 'op'; value: string }).value.match(/^[*/]$/)) {
      const op = (consume() as { type: 'op'; value: string }).value;
      const right = parsePower();
      if (right === null) return null;
      if (op === '/') {
        if (Math.abs(right) < 1e-15) return null;
        left /= right;
      } else {
        left *= right;
      }
    }
    return left;
  }

  function parsePower(): number | null {
    const base = parseUnary();
    if (base === null) return null;
    if (peek()?.type === 'op' && (peek() as { type: 'op'; value: string }).value === '^') {
      consume();
      const exp = parsePower();
      if (exp === null) return null;
      const res = Math.pow(base, exp);
      return Number.isFinite(res) ? res : null;
    }
    return base;
  }

  function parseUnary(): number | null {
    const t = peek();
    if (t?.type === 'op' && (t.value === '+' || t.value === '-')) {
      consume();
      const val = parseUnary();
      if (val === null) return null;
      return t.value === '-' ? -val : val;
    }
    return parsePrimary();
  }

  function parsePrimary(): number | null {
    const t = peek();
    if (!t) return null;
    if (t.type === 'num') {
      consume();
      return t.value;
    }
    if (t.type === 'lparen') {
      consume();
      const inner = parseExpr();
      if (inner === null || peek()?.type !== 'rparen') return null;
      consume();
      return inner;
    }
    if (t.type === 'id') {
      consume();
      if (t.value === 'pi') return Math.PI;
      if (t.value === 'e') return Math.E;
      if (peek()?.type !== 'lparen') return null;
      consume();
      const arg = parseExpr();
      if (arg === null || peek()?.type !== 'rparen') return null;
      consume();
      switch (t.value) {
        case 'sqrt':
          return arg >= 0 ? Math.sqrt(arg) : null;
        case 'abs':
          return Math.abs(arg);
        case 'sin':
          return Math.sin(toRad(arg));
        case 'cos':
          return Math.cos(toRad(arg));
        case 'tan':
          return Math.tan(toRad(arg));
        case 'ln':
          return arg > 0 ? Math.log(arg) : null;
        case 'log2':
          return arg > 0 ? Math.log2(arg) : null;
        case 'log10':
        case 'log':
          return arg > 0 ? Math.log10(arg) : null;
        default:
          return null;
      }
    }
    return null;
  }

  const out = parseExpr();
  if (out === null || pos !== tokens.length || !Number.isFinite(out)) return null;
  return out;
}
