import test from 'node:test';
import assert from 'node:assert/strict';
import { ThinkingLevel } from '@google/genai';
import {
  buildTeacherChatSystemInstruction,
  classifyScientificIntent,
  classifyCodingIntent,
} from '../server/geminiService.ts';
import {
  buildSystem2ReasoningProtocol,
  classifyQueryComplexity,
} from '../server/services/cognitiveReasoningEngine.ts';
import { resolveAiVersionRouting } from '../server/services/aiClient.ts';

test('detects novel formula requests across RU (with typos), MN, and EN and elevates to deep XHIGH synthesis', () => {
  const queries = [
    'сделай ормулу которую никогда не сушествовало',
    'придумай гепотизу и докажи её и сделай формулу',
    'derive a novel formula combining thermodynamics and information',
    'шинэ томьёо гаргаж өгөөч',
  ];

  for (const q of queries) {
    const sci = classifyScientificIntent(q);
    assert.equal(sci.isNovelFormula, true, `Expected isNovelFormula=true for: ${q}`);
    assert.equal(sci.isTheory, true, `Expected isTheory=true for: ${q}`);

    const cmp = classifyQueryComplexity(q, {
      isTheory: sci.isTheory,
      isNovelFormula: sci.isNovelFormula,
    });
    assert.equal(cmp.level, 'deep', `Expected deep level for: ${q}`);
    assert.equal(cmp.isNovelFormula, true, `Expected complexity isNovelFormula=true for: ${q}`);
    assert.equal(cmp.isFrontierResearch, true, `Expected frontier flag for: ${q}`);

    const routing = resolveAiVersionRouting('ultra-3.8', false, {
      isTheory: sci.isTheory,
      isNovelFormula: sci.isNovelFormula,
      complexity: cmp.level,
    });
    assert.equal(routing.thinkingLevel, ThinkingLevel.XHIGH);
    assert.equal(routing.maxOutputTokens, 65_536);
    assert.equal(routing.label, 'ARCHI Deep Discovery');
    assert.ok(
      routing.primaryTimeoutMs >= 300_000,
      `Expected >= 300s timeout for novel formula, got ${routing.primaryTimeoutMs}`
    );

    const sys2 = buildSystem2ReasoningProtocol(cmp);
    assert.match(sys2, /СТРОГОГО НАУЧНОГО РЕЦЕНЗЕНТА/);
    assert.match(sys2, /\[Факт \/ теорема\]/);
    assert.match(sys2, /требует проверки/);

    const coding = classifyCodingIntent(q, { isScienceLab: false });
    const sysInst = buildTeacherChatSystemInstruction({
      mode: 'inventor',
      answerStyle: 'deep',
      effectiveSubject: 'Физика',
      normalizedLang: 'RU',
      deepReasoning: true,
      isShortCasualQuery: false,
      historyHasCode: false,
      scientificIntent: sci,
      codingIntent: coding,
      agentDirectiveBlock: '',
      isDefenseOrPlatformQuestion: false,
    });
    assert.match(sysInst, /СТРОГИЙ РЕЖИМ «УЧЁНЫЙ»/);
    assert.match(sysInst, /непроверяемый параметр/);
    assert.match(sysInst, /Список слабых мест/);
  }
});

test('gives proofs generous deep-thinking time and keeps greetings fast', () => {
  const proofRouting = resolveAiVersionRouting('ultra-3.8', true, {
    isProof: true,
    complexity: 'deep',
  });
  assert.equal(proofRouting.thinkingLevel, ThinkingLevel.XHIGH);
  assert.ok(proofRouting.primaryTimeoutMs >= 240_000);

  const sci = classifyScientificIntent('привет');
  assert.equal(sci.isNovelFormula, false);
  assert.equal(sci.isTheory, false);
  const cmp = classifyQueryComplexity('привет');
  assert.equal(cmp.level, 'trivial');
  assert.equal(cmp.isNovelFormula, false);

  const greetingRouting = resolveAiVersionRouting('ultra-3.8', false, {
    complexity: cmp.level,
  });
  assert.ok(greetingRouting.primaryTimeoutMs <= 15_000);
});
