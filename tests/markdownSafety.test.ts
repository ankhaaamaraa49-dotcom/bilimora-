import test from 'node:test';
import assert from 'node:assert/strict';
import {
  tokenizeCodeLineLinear,
  tokenizeInlineMarkdownLinear,
  tokenizeMathLinear,
} from '../src/utils/markdownSafety.ts';

test('tokenizeMathLinear handles valid inline and block math accurately', () => {
  const input = 'Given $E = mc^2$ and $$\\int_0^1 x^2\\,dx = \\frac{1}{3}$$ plus \\(a+b\\) and \\[c=d\\].';
  const tokens = tokenizeMathLinear(input);
  const mathTokens = tokens.filter((t) => t.type !== 'text');
  assert.deepEqual(
    mathTokens.map((t) => [t.type, t.content]),
    [
      ['inline-math', 'E = mc^2'],
      ['block-math', '\\int_0^1 x^2\\,dx = \\frac{1}{3}'],
      ['inline-math', 'a+b'],
      ['block-math', 'c=d'],
    ]
  );
});

test('tokenizeMathLinear does not treat currency values as inline math', () => {
  const tokens = tokenizeMathLinear('The price is $100 today and $250 tomorrow.');
  assert.equal(tokens.every((t) => t.type === 'text'), true);
});

test('tokenizeMathLinear processes 50KB unclosed delimiters in under 50ms', () => {
  const malicious = `${'$a '.repeat(8000)}${'$$'.repeat(3000)}${'\\['.repeat(2000)}`;
  const start = performance.now();
  const tokens = tokenizeMathLinear(malicious);
  const elapsedMs = performance.now() - start;
  assert.ok(tokens.length > 0);
  assert.ok(elapsedMs < 50, `Expected < 50ms, got ${elapsedMs.toFixed(1)}ms`);
});

test('tokenizeInlineMarkdownLinear parses code, bold, italic and resists unclosed markers', () => {
  const tokens = tokenizeInlineMarkdownLinear('Use `foo_bar` with **strong** and *em* and _sub_.');
  assert.deepEqual(
    tokens.filter((t) => t.type !== 'text').map((t) => [t.type, t.content]),
    [
      ['code', 'foo_bar'],
      ['bold', 'strong'],
      ['italic', 'em'],
      ['italic', 'sub'],
    ]
  );

  const malicious = `${'**a'.repeat(12000)}${'_b'.repeat(6000)}${'`c'.repeat(5000)}`;
  const start = performance.now();
  const stressTokens = tokenizeInlineMarkdownLinear(malicious);
  const elapsedMs = performance.now() - start;
  assert.ok(stressTokens.length > 0);
  assert.ok(elapsedMs < 50, `Expected < 50ms, got ${elapsedMs.toFixed(1)}ms`);
});

test('tokenizeCodeLineLinear highlights tokens and skips excessively long lines safely', () => {
  const tokens = tokenizeCodeLineLinear('const x = 42; // answer "ok"', 'ts');
  assert.ok(tokens.some((t) => t.kind === 'ident' && t.value === 'const'));
  assert.ok(tokens.some((t) => t.kind === 'number' && t.value === '42'));
  assert.ok(tokens.some((t) => t.kind === 'comment'));

  const hugeLine = `"${'a\\'.repeat(20000)}`;
  const start = performance.now();
  const hugeTokens = tokenizeCodeLineLinear(hugeLine, 'js');
  const elapsedMs = performance.now() - start;
  assert.equal(hugeTokens.length, 1);
  assert.equal(hugeTokens[0].kind, 'plain');
  assert.ok(elapsedMs < 20, `Expected < 20ms, got ${elapsedMs.toFixed(1)}ms`);
});
