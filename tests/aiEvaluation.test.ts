import test from 'node:test';
import assert from 'node:assert/strict';
import {
  evaluateEducationalResponse,
  getAgentCatalogSummary,
  validateAgentOutput,
  verifyAssistantEquationsAndMerge,
} from '../server/services/agentOrchestrator.ts';
import { computeCognitiveDnaSnapshot } from '../src/components/innovation/cognitiveDnaHelpers.ts';
import { DEFAULT_PROGRESS } from '../src/components/innovation/innovationProgress.ts';

test('AI Evaluation: Socratic question and reflection detection', () => {
  const socraticResponse = `Прекрасная попытка! Но посмотри внимательно на второй закон Ньютона: $$F = ma$$.
Какая сила действует против движения бруска и что произойдёт со скоростью, если ускорение станет отрицательным?`;

  const evaluation = evaluateEducationalResponse(socraticResponse, {
    mode: 'socrates',
    subject: 'Физика',
  });

  assert.strictEqual(evaluation.isSocraticCompliant, true);
  assert.strictEqual(evaluation.hasGuidingQuestion, true);
  assert.strictEqual(evaluation.directAnswerRisk, false);
  assert.strictEqual(evaluation.katexSyntaxValid, true);
  assert.ok(evaluation.pedagogicalQualityScore >= 80);
});

test('AI Evaluation: Flag premature direct answer in Socratic mode', () => {
  const directAnswer = `Ответ: 42`;

  const evaluation = evaluateEducationalResponse(directAnswer, {
    mode: 'socrates',
  });

  assert.strictEqual(evaluation.isSocraticCompliant, false);
  assert.strictEqual(evaluation.directAnswerRisk, true);
  assert.ok(evaluation.pedagogicalQualityScore < 60);
  assert.ok(evaluation.notes.some((n) => n.includes('Direct answer risk flagged')));
});

test('AI Evaluation: KaTeX block balancing and syntax validation', () => {
  const unclosed = `Рассмотрим уравнение движения:\n$$s = v_0 t + \\frac{at^2}{2}`;

  const initialEval = evaluateEducationalResponse(unclosed);
  assert.strictEqual(initialEval.katexSyntaxValid, false);

  // Validate agent output auto-balances the unclosed $$ block
  const repaired = validateAgentOutput(unclosed);
  assert.strictEqual(repaired.valid, false); // had warnings
  assert.ok(repaired.warnings.some((w) => w.includes('Closed unbalanced KaTeX block')));

  const postRepairEval = evaluateEducationalResponse(repaired.text);
  assert.strictEqual(postRepairEval.katexSyntaxValid, true);
});

test('AI Evaluation: Dimensional and unit analysis detection', () => {
  const dimensionalReply = `Проверим размерность полученной величины:
$$[F] = [m] \\cdot [a] = \\text{кг} \\cdot \\text{м/с}^2 = \\text{Н}$$
Размерность правой части полностью совпадает с размерностью силы в системе СИ.`;

  const evaluation = evaluateEducationalResponse(dimensionalReply, {
    mode: 'teacher',
    subject: 'Физика',
  });

  assert.strictEqual(evaluation.hasDimensionalOrUnitAnalysis, true);
  assert.strictEqual(evaluation.katexSyntaxValid, true);
  assert.strictEqual(evaluation.hallucinationRisk, 'low');
  assert.ok(evaluation.pedagogicalQualityScore >= 85);
});

test('AI Evaluation: Transparent hallucination bounds (never claims 0%)', () => {
  const genericReply = `Тёмная энергия ускоряет расширение Вселенной на космологических масштабах. Согласно наблюдениям сверхновых типа Ia в 1998 году, гравитационное замедление сменилось ускорением примерно 5 миллиардов лет назад.`;

  const evaluation = evaluateEducationalResponse(genericReply);
  // Transparent probabilistic risk is low or moderate, never claiming absolute zero risk
  assert.ok(['low', 'moderate', 'unverified'].includes(evaluation.hallucinationRisk));
  assert.strictEqual(typeof evaluation.pedagogicalQualityScore, 'number');
});

test('Post-Response CAS: Flags invalid assistant equation even if prose mentions formulas/units', () => {
  const faultyReply = `По формуле квадрата суммы получаем $ (x+1)^2 = x^2 + 1 $, размерность в системе СИ сохраняется.`;
  const postCas = verifyAssistantEquationsAndMerge(faultyReply, []);

  assert.strictEqual(postCas.hasAssistantMismatch, true);
  assert.ok(postCas.certificates.some((c) => c.origin === 'assistant_output' && c.status === 'mismatch'));
  assert.ok(postCas.mismatchWarnings.some((w) => w.includes('CAS/SI проверка обнаружила несоответствие')));

  const evaluation = evaluateEducationalResponse(faultyReply, {
    mode: 'teacher',
    verificationCertificates: postCas.certificates,
  });
  assert.strictEqual(evaluation.hallucinationRisk, 'moderate');
  assert.ok(evaluation.notes.some((n) => n.includes('Deterministic CAS/SI mismatch')));
  assert.ok(evaluation.pedagogicalQualityScore <= 75);
});

test('Post-Response CAS: Confirms valid assistant derivative calculation deterministically', () => {
  const validReply = `Вычислим производную: $ d/dx(x^3) = 3*x^2 $. Что изменится при знаке минус?`;
  const postCas = verifyAssistantEquationsAndMerge(validReply, []);

  assert.strictEqual(postCas.hasAssistantMismatch, false);
  assert.strictEqual(postCas.mismatchWarnings.length, 0);
  assert.ok(postCas.certificates.some((c) => c.origin === 'assistant_output' && c.status === 'verified'));

  const evaluation = evaluateEducationalResponse(validReply, {
    mode: 'socrates',
    verificationCertificates: postCas.certificates,
  });
  assert.strictEqual(evaluation.hallucinationRisk, 'low');
  assert.ok(evaluation.notes.some((n) => n.includes('Deterministic CAS/SI verification passed')));
});

test('Agent Catalog Summary reports true directive & tool-profile counts', () => {
  const summary = getAgentCatalogSummary();
  assert.strictEqual(summary.totalAgents, 101);
  assert.strictEqual(summary.uniqueDirectives, 101);
  assert.ok(summary.distinctToolProfiles >= 2);
});

test('Cognitive DNA Helper: Returns zero-evidence baselines without synthetic 50-68% fabrication', () => {
  const snap = computeCognitiveDnaSnapshot(null, undefined, []);
  assert.strictEqual(snap.hasAnyEvidence, false);
  assert.strictEqual(snap.hasTrajectory, false);
  assert.ok(snap.dimensions.every((d) => d.score === 0 && d.hasData === false));
  assert.deepStrictEqual(snap.strategyCounts, {
    first_principles: 0,
    visual: 0,
    algebraic: 0,
    experimental: 0,
  });
});

test('Cognitive DNA Helper: Computes non-zero measured scores when real reflections or drills exist', () => {
  const snap = computeCognitiveDnaSnapshot(
    null,
    {
      ...DEFAULT_PROGRESS,
      lawsDiscovered: ['ohm'],
      errorDrillsPassed: ['unit_error'],
      galaxiesExplored: ['mechanics'],
      councilDebates: 2,
      researchReviews: 1,
    },
    [
      {
        id: 'r1',
        strategy: 'first_principles',
        note: 'Derived equation from conservation laws',
        ts: '2026-01-01',
      },
    ]
  );

  assert.strictEqual(snap.hasAnyEvidence, true);
  assert.strictEqual(snap.hasTrajectory, true);
  assert.strictEqual(snap.strategyCounts.first_principles, 1);
  assert.strictEqual(snap.strategyCounts.visual, 0);
  const logic = snap.dimensions.find((d) => d.id === 'logic_chain');
  const strategy = snap.dimensions.find((d) => d.id === 'strategy');
  assert.ok(logic?.hasData && logic.score > 0);
  assert.ok(strategy?.hasData && strategy.score > 0);
});

