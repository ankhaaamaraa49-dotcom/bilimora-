/**
 * Linear-time O(N), backtracking-free tokenizers and safety limits for ScientificMarkdown.
 * Prevents catastrophic regex backtracking (ReDoS), O(N²) substring slicing, and DOM explosions
 * when Archi produces large mathematical proofs, reports, or multi-hundred-line code blocks.
 */

export const MAX_RENDERED_MARKDOWN_LINES = 1800;
export const MAX_HIGHLIGHTED_CODE_LINES = 420;
export const MAX_HIGHLIGHTED_LINE_CHARS = 360;
export const MAX_KATEX_TEX_CHARS = 1200;
export const MAX_INLINE_MATH_SCAN_CHARS = 120_000;
export const MAX_FORMULA_BLOCK_CHARS = 2000;

export interface MathToken {
  type: 'text' | 'inline-math' | 'block-math';
  content: string;
}

function isWordOrDollar(ch: string | undefined): boolean {
  if (!ch) return false;
  if (ch === '$') return true;
  const code = ch.charCodeAt(0);
  return (
    (code >= 48 && code <= 57) || // 0-9
    (code >= 65 && code <= 90) || // A-Z
    (code >= 97 && code <= 122) || // a-z
    code === 95 // _
  );
}

function isWhitespace(ch: string | undefined): boolean {
  return ch === ' ' || ch === '\t' || ch === '\n' || ch === '\r';
}

function isCurrencyNumber(text: string, start: number, end: number): boolean {
  if (end <= start) return false;
  let seenDigit = false;
  for (let k = start; k < end; k++) {
    const ch = text[k];
    if (ch >= '0' && ch <= '9') {
      seenDigit = true;
    } else if (ch === '.' || ch === ',') {
      if (!seenDigit || k === end - 1) return false;
    } else {
      return false;
    }
  }
  return seenDigit;
}

/**
 * Single-pass O(N) math delimiter tokenizer.
 * Handles $$, \[...\], \(...\), and single $...$ without regex backtracking or slice loops.
 */
export function tokenizeMathLinear(text: string): MathToken[] {
  if (!text) return [];
  if (text.length > MAX_INLINE_MATH_SCAN_CHARS) {
    return [{ type: 'text', content: text }];
  }

  const tokens: MathToken[] = [];
  const len = text.length;
  let i = 0;
  let textStart = 0;
  let noMoreDoubleDollar = false;
  let noMoreBracketClose = false;
  let noMoreParenClose = false;

  const flushText = (end: number) => {
    if (end > textStart) {
      tokens.push({ type: 'text', content: text.slice(textStart, end) });
    }
  };

  while (i < len) {
    const ch = text[i];

    // Escaped dollar \$ stays as plain text
    if (ch === '\\' && i + 1 < len) {
      const next = text[i + 1];

      // Block math \[ ... \]
      if (next === '[' && !noMoreBracketClose) {
        const closeIdx = text.indexOf('\\]', i + 2);
        if (closeIdx === -1) {
          noMoreBracketClose = true;
        } else if (closeIdx - (i + 2) <= MAX_FORMULA_BLOCK_CHARS) {
          flushText(i);
          tokens.push({ type: 'block-math', content: text.slice(i + 2, closeIdx) });
          i = closeIdx + 2;
          textStart = i;
          continue;
        }
      }

      // Inline math \( ... \)
      if (next === '(' && !noMoreParenClose) {
        const closeIdx = text.indexOf('\\)', i + 2);
        if (closeIdx === -1) {
          noMoreParenClose = true;
        } else if (closeIdx - (i + 2) <= MAX_KATEX_TEX_CHARS) {
          flushText(i);
          tokens.push({ type: 'inline-math', content: text.slice(i + 2, closeIdx) });
          i = closeIdx + 2;
          textStart = i;
          continue;
        }
      }

      if (next === '$') {
        i += 2;
        continue;
      }
    }

    if (ch === '$') {
      // Block math $$ ... $$
      if (i + 1 < len && text[i + 1] === '$') {
        if (!noMoreDoubleDollar) {
          const closeIdx = text.indexOf('$$', i + 2);
          if (closeIdx === -1) {
            noMoreDoubleDollar = true;
          } else if (closeIdx - (i + 2) <= MAX_FORMULA_BLOCK_CHARS) {
            flushText(i);
            tokens.push({ type: 'block-math', content: text.slice(i + 2, closeIdx) });
            i = closeIdx + 2;
            textStart = i;
            continue;
          }
        }
        i += 2;
        continue;
      }

      // Inline math $ ... $ (mirrors old heuristics safely in O(1) per char)
      const prev = i > 0 ? text[i - 1] : undefined;
      const next = i + 1 < len ? text[i + 1] : undefined;
      if (!isWordOrDollar(prev) && !isWhitespace(next) && next !== undefined && next !== '$') {
        // Scan forward up to newline or MAX_KATEX_TEX_CHARS for unescaped closing $
        const limit = Math.min(len, i + 1 + MAX_KATEX_TEX_CHARS);
        let j = i + 1;
        let closeIdx = -1;
        while (j < limit) {
          const cj = text[j];
          if (cj === '\n') break;
          if (cj === '\\' && j + 1 < limit) {
            j += 2;
            continue;
          }
          if (cj === '$') {
            const beforeClose = text[j - 1];
            const afterClose = j + 1 < len ? text[j + 1] : undefined;
            if (!isWhitespace(beforeClose) && beforeClose !== '$' && afterClose !== '$') {
              closeIdx = j;
              break;
            }
            break;
          }
          j++;
        }

        if (closeIdx !== -1) {
          // Guard against currency like "$100 and $200"
          let firstWordEnd = i + 1;
          while (firstWordEnd < closeIdx && !isWhitespace(text[firstWordEnd])) {
            firstWordEnd++;
          }
          const startsWithCurrencyNumber =
            firstWordEnd < closeIdx && isCurrencyNumber(text, i + 1, firstWordEnd);
          if (!startsWithCurrencyNumber) {
            flushText(i);
            tokens.push({ type: 'inline-math', content: text.slice(i + 1, closeIdx) });
            i = closeIdx + 1;
            textStart = i;
            continue;
          }
        }
      }
    }

    i++;
  }

  flushText(len);
  return tokens;
}

export interface InlineMarkdownToken {
  type: 'text' | 'code' | 'bold' | 'italic';
  content: string;
}

/**
 * Single-pass O(N) inline markdown tokenizer for `code`, **bold**, __bold__, *italic*, _italic_.
 * Never backtracks even on thousands of unclosed asterisks or underscores.
 */
export function tokenizeInlineMarkdownLinear(text: string): InlineMarkdownToken[] {
  if (!text) return [];
  const tokens: InlineMarkdownToken[] = [];
  const len = text.length;
  let i = 0;
  let textStart = 0;
  let noMoreBacktick = false;
  let noMoreDoubleStar = false;
  let noMoreDoubleUnderscore = false;

  const flushText = (end: number) => {
    if (end > textStart) {
      tokens.push({ type: 'text', content: text.slice(textStart, end) });
    }
  };

  while (i < len) {
    const ch = text[i];

    // Inline code `...`
    if (ch === '`') {
      if (!noMoreBacktick) {
        const closeIdx = text.indexOf('`', i + 1);
        if (closeIdx === -1) {
          noMoreBacktick = true;
        } else if (closeIdx - (i + 1) <= 600 && !text.slice(i + 1, closeIdx).includes('\n')) {
          flushText(i);
          tokens.push({ type: 'code', content: text.slice(i + 1, closeIdx) });
          i = closeIdx + 1;
          textStart = i;
          continue;
        }
      }
      i++;
      continue;
    }

    // Bold **...** or __...__
    if ((ch === '*' || ch === '_') && i + 1 < len && text[i + 1] === ch) {
      const exhausted = ch === '*' ? noMoreDoubleStar : noMoreDoubleUnderscore;
      if (!exhausted) {
        const marker = ch + ch;
        const closeIdx = text.indexOf(marker, i + 2);
        if (closeIdx === -1) {
          if (ch === '*') noMoreDoubleStar = true;
          else noMoreDoubleUnderscore = true;
        } else if (
          closeIdx > i + 2 &&
          closeIdx - (i + 2) <= 1000 &&
          !text.slice(i + 2, closeIdx).includes('\n')
        ) {
          flushText(i);
          tokens.push({ type: 'bold', content: text.slice(i + 2, closeIdx) });
          i = closeIdx + 2;
          textStart = i;
          continue;
        }
      }
      i += 2;
      continue;
    }

    // Italic *...* or _..._
    if (ch === '*' || ch === '_') {
      const prev = i > 0 ? text[i - 1] : undefined;
      if (ch === '_' && isWordOrDollar(prev)) {
        i++;
        continue;
      }
      const maxEnd = Math.min(len, i + 1 + 600);
      let j = i + 1;
      let closeIdx = -1;
      while (j < maxEnd) {
        const cj = text[j];
        if (cj === '\n') break;
        if (cj === ch) {
          const after = j + 1 < len ? text[j + 1] : undefined;
          if (j > i + 1 && (ch !== '_' || !isWordOrDollar(after))) {
            closeIdx = j;
          }
          break;
        }
        j++;
      }
      if (closeIdx !== -1) {
        flushText(i);
        tokens.push({ type: 'italic', content: text.slice(i + 1, closeIdx) });
        i = closeIdx + 1;
        textStart = i;
        continue;
      }
    }

    i++;
  }

  flushText(len);
  return tokens;
}

export interface CodeHighlightToken {
  kind: 'plain' | 'comment' | 'string' | 'number' | 'tag' | 'ident';
  value: string;
}

/**
 * Single-pass linear-time lexer for code line syntax highlighting.
 * Replaces backtracking regexes with deterministic O(L) scanning and hard length cap.
 */
export function tokenizeCodeLineLinear(line: string, lang: string): CodeHighlightToken[] {
  if (!line || line.length > MAX_HIGHLIGHTED_LINE_CHARS) {
    return [{ kind: 'plain', value: line }];
  }
  const normalizedLang = (lang || '').toLowerCase();
  if (normalizedLang === 'text' || normalizedLang === 'txt' || normalizedLang === 'md' || normalizedLang === 'markdown') {
    return [{ kind: 'plain', value: line }];
  }

  const out: CodeHighlightToken[] = [];
  const len = line.length;
  let i = 0;
  let plainStart = 0;

  const flushPlain = (end: number) => {
    if (end > plainStart) {
      out.push({ kind: 'plain', value: line.slice(plainStart, end) });
    }
  };

  while (i < len) {
    const ch = line[i];
    const next = i + 1 < len ? line[i + 1] : '';

    // Line comments // or #
    if ((ch === '/' && next === '/') || (ch === '#' && !normalizedLang.includes('css'))) {
      flushPlain(i);
      out.push({ kind: 'comment', value: line.slice(i) });
      return out;
    }

    // Block comment /* ... */
    if (ch === '/' && next === '*') {
      const end = line.indexOf('*/', i + 2);
      const sliceEnd = end === -1 ? len : end + 2;
      flushPlain(i);
      out.push({ kind: 'comment', value: line.slice(i, sliceEnd) });
      i = sliceEnd;
      plainStart = i;
      continue;
    }

    // HTML comment <!-- ... -->
    if (ch === '<' && line.startsWith('<!--', i)) {
      const end = line.indexOf('-->', i + 4);
      const sliceEnd = end === -1 ? len : end + 3;
      flushPlain(i);
      out.push({ kind: 'comment', value: line.slice(i, sliceEnd) });
      i = sliceEnd;
      plainStart = i;
      continue;
    }

    // Strings "...", '...', `...`
    if (ch === '"' || ch === "'" || ch === '`') {
      let j = i + 1;
      while (j < len) {
        if (line[j] === '\\' && j + 1 < len) {
          j += 2;
          continue;
        }
        if (line[j] === ch) {
          j++;
          break;
        }
        j++;
      }
      flushPlain(i);
      out.push({ kind: 'string', value: line.slice(i, j) });
      i = j;
      plainStart = i;
      continue;
    }

    // HTML/JSX tag opener <Tag or </Tag
    if (ch === '<' && ((next >= 'A' && next <= 'Z') || (next >= 'a' && next <= 'z') || next === '/')) {
      let j = next === '/' ? i + 2 : i + 1;
      if (j < len && ((line[j] >= 'A' && line[j] <= 'Z') || (line[j] >= 'a' && line[j] <= 'z'))) {
        while (j < len && /[A-Za-z0-9-]/.test(line[j])) j++;
        flushPlain(i);
        out.push({ kind: 'tag', value: line.slice(i, j) });
        i = j;
        plainStart = i;
        continue;
      }
    }

    // Numbers
    if (ch >= '0' && ch <= '9') {
      let j = i + 1;
      while (j < len && /[0-9.]/.test(line[j])) j++;
      if (j < len && (line[j] === 'e' || line[j] === 'E')) {
        let k = j + 1;
        if (k < len && (line[k] === '+' || line[k] === '-')) k++;
        if (k < len && line[k] >= '0' && line[k] <= '9') {
          while (k < len && line[k] >= '0' && line[k] <= '9') k++;
          j = k;
        }
      }
      flushPlain(i);
      out.push({ kind: 'number', value: line.slice(i, j) });
      i = j;
      plainStart = i;
      continue;
    }

    // Identifiers / keywords
    if ((ch >= 'A' && ch <= 'Z') || (ch >= 'a' && ch <= 'z') || ch === '_') {
      let j = i + 1;
      while (j < len && /[A-Za-z0-9_]/.test(line[j])) j++;
      flushPlain(i);
      out.push({ kind: 'ident', value: line.slice(i, j) });
      i = j;
      plainStart = i;
      continue;
    }

    i++;
  }

  flushPlain(len);
  return out;
}
