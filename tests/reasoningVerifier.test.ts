import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { verifyStepByStepReasoning } from '../src/math/reasoningVerifier.ts';

describe('Priority Zero — Step-by-Step Reasoning Verification Engine', () => {
  it('verifies a valid step-by-step linear equation solving chain and dependency DAG', () => {
    const report = verifyStepByStepReasoning({
      problemStatement: 'Решите уравнение 2*x + 4 = 10',
      givenContext: 'x ∈ ℝ',
      solutionText: 'Дано: 2*x + 4 = 10\n2*x = 6\nОтвет: x = 3',
      statedConfidencePct: 90,
    });

    assert.equal(report.verdict, 'verified_chain');
    assert.equal(report.invalidStepsCount, 0);
    assert.equal(report.firstErrorStepNumber, null);
    assert.equal(report.conclusionValid, true);
    assert.ok(report.steps.length >= 3);
    assert.ok(report.dependencyGraph.length === report.steps.length);

    // Formal assistant layer MUST honestly remain unavailable locally (never faked)
    const leanLayer = report.verificationLayers.find((l) => l.layer === 'formal_assistant');
    assert.ok(leanLayer);
    assert.equal(leanLayer.status, 'unavailable');
    assert.equal(leanLayer.executed, false);
  });

  it('localizes the exact first error step and produces a counterexample on broken transitions', () => {
    const report = verifyStepByStepReasoning({
      problemStatement: 'Решите уравнение 2*x + 4 = 10',
      solutionText: 'Дано: 2*x + 4 = 10\n2*x = 6\nОтвет: x = 5',
      statedConfidencePct: 95,
    });

    assert.equal(report.verdict, 'contains_error');
    assert.equal(report.firstErrorStepNumber, 3);
    assert.equal(report.conclusionValid, false);
    assert.ok(report.invalidStepsCount >= 1);

    const brokenStep = report.steps.find((s) => s.stepNumber === 3);
    assert.ok(brokenStep);
    assert.equal(brokenStep.status, 'invalid');
    assert.equal(brokenStep.transitionStatus, 'broken_transition');
  });

  it('catches invalid algebraic identity (x+1)^2 = x^2 + 1 with concrete counterexample witness', () => {
    const report = verifyStepByStepReasoning({
      solutionText: '(x + 1)^2 = x^2 + 1',
      statedConfidencePct: 100,
    });

    assert.equal(report.verdict, 'contains_error');
    assert.equal(report.firstErrorStepNumber, 1);
    const step1 = report.steps[0];
    assert.ok(step1);
    assert.equal(step1.status, 'invalid');
    assert.ok(step1.counterexample !== null);
    assert.ok(report.confidenceCalibration.calibrationGap !== null);
  });

  it('detects unstated domain constraints (denominator != 0 and sqrt >= 0)', () => {
    const report = verifyStepByStepReasoning({
      solutionText: '1/x + sqrt(y) = 2\n1 = (2 - sqrt(y)) * x',
    });

    assert.ok(report.unstatedAssumptions.length >= 2);
    const conditions = report.unstatedAssumptions.map((a) => a.condition).join(' | ');
    assert.match(conditions, /≠ 0|!= 0/);
    assert.match(conditions, /≥ 0|>= 0/);
  });

  it('never marks unverified prose jumps as verified_chain (separates plausibility from proof)', () => {
    const report = verifyStepByStepReasoning({
      problemStatement: 'Докажите сходимость ряда',
      solutionText: 'Очевидно, что члены убывают.\nСледовательно, результат абсолютно верен.',
      statedConfidencePct: 80,
    });

    assert.notEqual(report.verdict, 'verified_chain');
    assert.ok(report.unverifiedStepsCount >= 1);
    assert.equal(report.conclusionValid, false);
    assert.ok(report.firstUnverifiedStepNumber !== null);
  });

  it('verifies valid SI physics equations through CAS/SI bridge', () => {
    const report = verifyStepByStepReasoning({
      problemStatement: 'Найдите силу',
      givenContext: 'm = 4 kg; a = 3 m/s^2',
      solutionText: 'F = m * a\nF = 12 N',
      statedConfidencePct: 90,
    });

    assert.equal(report.invalidStepsCount, 0);
    const dimLayer = report.verificationLayers.find((l) => l.layer === 'dimensional');
    assert.ok(dimLayer);
    assert.equal(dimLayer.status, 'passed');
  });
});
