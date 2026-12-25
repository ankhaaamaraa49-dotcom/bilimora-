import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  GENIUS_CHALLENGES,
  GENIUS_SKILLS_META,
  GENIUS_SKILL_ORDER,
  computeCalibrationMetrics,
  createInitialGeniusState,
  evaluateFormulaChallenge,
  recordGeniusAttempt,
  selectOptimalNextChallenge,
  updateBktMastery,
  type FormulaGeniusChallenge,
  type GeniusAttemptRecord,
} from '../src/math/geniusEngine.ts';

function makeAttempt(
  confidencePct: number,
  correct: boolean,
  index: number
): GeniusAttemptRecord {
  const p = confidencePct / 100;
  const y = correct ? 1 : 0;
  return {
    id: `test_${index}`,
    timestamp: new Date(Date.UTC(2026, 0, 1, 12, index)).toISOString(),
    challengeId: 'fals_momentum_force',
    skill: 'falsification',
    correct,
    confidencePct,
    brierTerm: Math.pow(p - y, 2),
    usedHint: false,
    pLBefore: 0.2,
    pLAfter: 0.4,
    submittedValue: 'a',
  };
}

describe('Genius Forge — BKT & Calibration', () => {
  it('updateBktMastery increases on correct, decreases on incorrect, and respects [0.01, 0.99] bounds', () => {
    const params = GENIUS_SKILLS_META.symbolic_rigor.bkt;
    const prior = 0.35;
    const afterCorrect = updateBktMastery(prior, true, params);
    const afterWrong = updateBktMastery(prior, false, params);

    assert.ok(afterCorrect > prior, `Expected ${afterCorrect} > ${prior}`);
    assert.ok(afterWrong < prior, `Expected ${afterWrong} < ${prior}`);

    const high = updateBktMastery(0.999, true, params);
    const low = updateBktMastery(0.001, false, { ...params, pT: 0 });
    assert.ok(high >= 0.01 && high <= 0.99);
    assert.ok(low >= 0.01 && low <= 0.99);

    // Higher guess probability (usedHint penalty) reduces mastery gain on a correct answer
    const hintParams = { ...params, pG: Math.min(0.65, params.pG + 0.25) };
    const afterHintCorrect = updateBktMastery(prior, true, hintParams);
    assert.ok(
      afterHintCorrect < afterCorrect,
      `Expected hinted posterior ${afterHintCorrect} < unhinted ${afterCorrect}`
    );
  });

  it('computeCalibrationMetrics returns insufficient_data and nulls when empty', () => {
    const metrics = computeCalibrationMetrics([]);
    assert.equal(metrics.sampleCount, 0);
    assert.equal(metrics.brierScore, null);
    assert.equal(metrics.meanConfidence, null);
    assert.equal(metrics.meanAccuracy, null);
    assert.equal(metrics.calibrationGap, null);
    assert.equal(metrics.status, 'insufficient_data');
    assert.equal(metrics.bins.length, 4);
    assert.ok(metrics.bins.every((b) => b.count === 0));
  });

  it('computeCalibrationMetrics computes exact Brier score, gap, bins, and calibration status', () => {
    // 4 overconfident wrong answers at 95% (brier term = 0.95^2 = 0.9025)
    const over = [0, 1, 2, 3].map((i) => makeAttempt(95, false, i));
    const overMetrics = computeCalibrationMetrics(over);
    assert.equal(overMetrics.sampleCount, 4);
    assert.ok(Math.abs((overMetrics.brierScore ?? -1) - 0.9025) < 1e-9);
    assert.ok(Math.abs((overMetrics.calibrationGap ?? -99) - 0.95) < 1e-9);
    assert.equal(overMetrics.status, 'overconfident');
    assert.equal(overMetrics.bins[3].count, 4);

    // 4 underconfident correct answers at 55%
    const under = [0, 1, 2, 3].map((i) => makeAttempt(55, true, i));
    const underMetrics = computeCalibrationMetrics(under);
    assert.equal(underMetrics.status, 'underconfident');
    assert.ok(Math.abs((underMetrics.calibrationGap ?? 99) - -0.45) < 1e-9);
    assert.equal(underMetrics.bins[0].count, 4);

    // 4 well-calibrated answers at 75% (3 correct, 1 wrong -> accuracy 0.75, gap 0)
    const balanced = [
      makeAttempt(75, true, 0),
      makeAttempt(75, true, 1),
      makeAttempt(75, true, 2),
      makeAttempt(75, false, 3),
    ];
    const balancedMetrics = computeCalibrationMetrics(balanced);
    assert.equal(balancedMetrics.status, 'well_calibrated');
    assert.ok(Math.abs(balancedMetrics.calibrationGap ?? 99) < 1e-9);
    assert.ok(Math.abs((balancedMetrics.brierScore ?? -1) - 0.1875) < 1e-9);
    assert.equal(balancedMetrics.bins[1].count, 4);
  });
});

describe('Genius Forge — Formula CAS & SI Evaluation', () => {
  const byId = (id: string): FormulaGeniusChallenge => {
    const ch = GENIUS_CHALLENGES.find((c) => c.id === id);
    assert.ok(ch && ch.kind === 'formula', `Expected formula challenge ${id}`);
    return ch;
  };

  it('verifies si_pendulum_scaling for full equation and RHS shorthand, rejects wrong scaling', () => {
    const ch = byId('si_pendulum_scaling');
    assert.equal(evaluateFormulaChallenge(ch, 'T = 2*pi*sqrt(L/g)').correct, true);
    assert.equal(evaluateFormulaChallenge(ch, '2*pi*sqrt(L/g)').correct, true);
    assert.equal(evaluateFormulaChallenge(ch, 'T = L/g').correct, false);
  });

  it('verifies cas_chain_rule and catches missing inner derivative factor', () => {
    const ch = byId('cas_chain_rule');
    assert.equal(evaluateFormulaChallenge(ch, '2*x*cos(x^2)').correct, true);
    assert.equal(evaluateFormulaChallenge(ch, 'd/dx(sin(x^2)) = 2*x*cos(x^2)').correct, true);
    assert.equal(evaluateFormulaChallenge(ch, 'cos(x^2)').correct, false);
  });

  it('verifies cas_binomial_identity and catches middle-sign error', () => {
    const ch = byId('cas_binomial_identity');
    assert.equal(evaluateFormulaChallenge(ch, '(x - 1)*(x^2 + x + 1)').correct, true);
    assert.equal(evaluateFormulaChallenge(ch, '(x - 1)*(x^2 - x + 1)').correct, false);
  });

  it('verifies every formula challenge accepts its own exampleAnswer', () => {
    for (const ch of GENIUS_CHALLENGES) {
      if (ch.kind === 'formula') {
        const res = evaluateFormulaChallenge(ch, ch.exampleAnswer);
        assert.equal(
          res.correct,
          true,
          `Challenge ${ch.id} failed its own exampleAnswer "${ch.exampleAnswer}": ${res.feedback}`
        );
      }
    }
  });
});

describe('Genius Forge — Scheduling & Challenge Integrity', () => {
  it('advances streak and interval on correct answers and resets on wrong answer', () => {
    const ch = GENIUS_CHALLENGES[0];
    const t0 = '2026-01-01T10:00:00.000Z';
    let state = createInitialGeniusState();

    state = recordGeniusAttempt(state, {
      challenge: ch,
      correct: true,
      confidencePct: 80,
      usedHint: false,
      submittedValue: 'T = 2*pi*sqrt(L/g)',
      nowIso: t0,
    });
    assert.equal(state.schedule[ch.id].streak, 1);
    assert.equal(state.schedule[ch.id].intervalHours, 24);
    assert.equal(state.attempts.length, 1);
    assert.ok(state.skills[ch.skill].pL > GENIUS_SKILLS_META[ch.skill].bkt.pL0);

    state = recordGeniusAttempt(state, {
      challenge: ch,
      correct: true,
      confidencePct: 85,
      usedHint: false,
      submittedValue: 'T = 2*pi*sqrt(L/g)',
      nowIso: '2026-01-02T10:00:00.000Z',
    });
    assert.equal(state.schedule[ch.id].streak, 2);
    assert.equal(state.schedule[ch.id].intervalHours, 72);

    state = recordGeniusAttempt(state, {
      challenge: ch,
      correct: false,
      confidencePct: 90,
      usedHint: false,
      submittedValue: 'T = L/g',
      nowIso: '2026-01-05T10:00:00.000Z',
    });
    assert.equal(state.schedule[ch.id].streak, 0);
    assert.equal(state.schedule[ch.id].intervalHours, 1);
    assert.equal(state.attempts.length, 3);
  });

  it('selectOptimalNextChallenge prioritizes unattempted items in the weakest BKT skill', () => {
    const state = createInitialGeniusState();
    // Make every skill high except cross_domain_transfer
    for (const id of GENIUS_SKILL_ORDER) {
      state.skills[id].pL = id === 'cross_domain_transfer' ? 0.1 : 0.92;
    }
    const next = selectOptimalNextChallenge(state);
    assert.equal(next.skill, 'cross_domain_transfer');
  });

  it('all challenges have complete RU/MN/EN localization and choice items have exactly one correct option', () => {
    assert.equal(GENIUS_CHALLENGES.length, 10);
    const ids = new Set<string>();
    for (const ch of GENIUS_CHALLENGES) {
      assert.equal(ids.has(ch.id), false, `Duplicate challenge id: ${ch.id}`);
      ids.add(ch.id);
      for (const field of [ch.title, ch.prompt, ch.firstPrinciplesHint, ch.explanation, ch.modelLimitNote]) {
        assert.ok(field.ru.trim().length > 0, `${ch.id} missing ru text`);
        assert.ok(field.mn.trim().length > 0, `${ch.id} missing mn text`);
        assert.ok(field.en.trim().length > 0, `${ch.id} missing en text`);
      }
      if (ch.kind === 'choice') {
        const correctCount = ch.options.filter((o) => o.isCorrect).length;
        assert.equal(correctCount, 1, `${ch.id} should have exactly 1 correct option`);
        for (const opt of ch.options) {
          assert.ok(opt.label.ru.trim() && opt.label.mn.trim() && opt.label.en.trim());
          assert.ok(opt.trapDiagnosis.ru.trim() && opt.trapDiagnosis.mn.trim() && opt.trapDiagnosis.en.trim());
        }
      }
    }
  });
});
