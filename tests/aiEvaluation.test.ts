import test from 'node:test';
import assert from 'node:assert/strict';
import {
  evaluateEducationalResponse,
  validateAgentOutput,
} from '../server/services/agentOrchestrator.ts';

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
