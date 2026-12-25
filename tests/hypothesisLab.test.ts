import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  HYPOTHESIS_MISSIONS,
  auditProofLines,
  buildPresentationDraftFromSubmission,
  evaluateHypothesisSubmission,
} from '../src/math/hypothesisLab.ts';
import { buildDefenseDeckHtml } from '../src/utils/exportDefenseDeck.ts';

function getMission(id: string) {
  const m = HYPOTHESIS_MISSIONS.find((x) => x.id === id);
  assert.ok(m, `Missing mission ${id}`);
  return m;
}

describe('Hypothesis & Proof Lab — Discovery, Induction & Proof Auditing', () => {
  it('disc_freefall passes valid hypothesis, formula, holdouts, SI, proof steps, and falsification', () => {
    const report = evaluateHypothesisSubmission(getMission('disc_freefall'), {
      hypothesisText: 'Скорость падения в вакууме зависит как корень из произведения g и h.',
      formulaText: 'v = sqrt(2*g*h)',
      proofText: 'E = m*g*h\nE = m*v^2/2\nv = sqrt(2*g*h)',
      falsificationText: 'Гипотеза нарушается при наличии сопротивления воздуха или при v -> c (релятивизм).',
    });

    assert.equal(report.passed, true, report.summary);
    assert.equal(report.score, 100);
    assert.equal(report.brokenProofLines, 0);
    assert.ok(report.rowResults.some((r) => r.isHoldout && r.pass));
    assert.ok(report.reproChecksum.startsWith('HYP-'));
  });

  it('disc_freefall rejects wrong formula on holdouts and SI dimensions', () => {
    const report = evaluateHypothesisSubmission(getMission('disc_freefall'), {
      hypothesisText: 'Скорость линейно пропорциональна высоте h.',
      formulaText: 'v = g*h',
      proofText: 'Предположим линейную зависимость v = g*h.',
      falsificationText: 'Опровергается экспериментом в вакууме при h=20.',
    });

    assert.equal(report.passed, false);
    assert.ok(report.score < 100);
    const dataGate = report.criteria.find((c) => c.id === 'data_fit');
    const siGate = report.criteria.find((c) => c.id === 'si_or_induction');
    assert.equal(dataGate?.passed, false);
    assert.equal(siGate?.passed, false);
  });

  it('disc_gauss_sum verifies real base case AND symbolic induction step', () => {
    const valid = evaluateHypothesisSubmission(getMission('disc_gauss_sum'), {
      hypothesisText: 'Сумма первых n чисел равна произведению n на n+1 пополам.',
      formulaText: 'S = n*(n+1)/2',
      proofText: 'База n=1: 1*(1+1)/2 = 1\nШаг: n*(n+1)/2 + (n+1) = (n+1)*(n+2)/2',
      falsificationText: 'Не работает для отрицательных или дробных n; любое несовпадение при n>=1 опровергнет формулу.',
    });
    assert.equal(valid.passed, true, valid.summary);
    assert.equal(valid.inductionReport?.basePass, true);
    assert.equal(valid.inductionReport?.stepPass, true);

    // Wrong guess n^2 passes base n=1, MUST fail induction step and holdout!
    const invalid = evaluateHypothesisSubmission(getMission('disc_gauss_sum'), {
      hypothesisText: 'Сумма растет как квадрат n.',
      formulaText: 'S = n^2',
      proofText: 'База n=1: 1^2 = 1\nШаг проверки не сходится.',
      falsificationText: 'Если S(2) != 4, гипотеза опровергнута.',
    });
    assert.equal(invalid.passed, false);
    assert.equal(invalid.inductionReport?.basePass, true);
    assert.equal(invalid.inductionReport?.stepPass, false);
  });

  it('disc_squares_sum passes symbolic induction proof for n*(n+1)*(2*n+1)/6', () => {
    const report = evaluateHypothesisSubmission(getMission('disc_squares_sum'), {
      hypothesisText: 'Сумма квадратов растёт как кубический полином от n.',
      formulaText: 'Q = n*(n+1)*(2*n+1)/6',
      proofText: 'База n=1: 1*(1+1)*(2*1+1)/6 = 1\nШаг: n*(n+1)*(2*n+1)/6 + (n+1)^2 = (n+1)*(n+2)*(2*n+3)/6',
      falsificationText: 'Опровергается если Q(n+1) - Q(n) != (n+1)^2 при целом n >= 1.',
    });
    assert.equal(report.passed, true, report.summary);
    assert.equal(report.inductionReport?.stepPass, true);
  });

  it('auditProofLines catches broken intermediate algebra steps inside written proof', () => {
    const checks = auditProofLines(
      'Шаг 1: (x+1)^2 = x^2 + 2*x + 1\nШаг 2: (x+1)^2 = x^2 + 1\nШаг 3: d/dx(sin(x^2)) = 2*x*cos(x^2)'
    );
    assert.equal(checks.length, 3);
    assert.equal(checks[0].pass, true);
    assert.equal(checks[1].pass, false);
    assert.equal(checks[1].lineNumber, 2);
    assert.ok(checks[1].certificate.equivalence?.counterexample !== null);
    assert.equal(checks[2].pass, true);
  });

  it('free_custom passes valid custom research proof and rejects broken steps or missing falsification', () => {
    const good = evaluateHypothesisSubmission(getMission('free_custom'), {
      hypothesisText: 'If kinetic energy scales as speed squared, doubling speed quadruples energy.',
      formulaText: 'E = m*v^2/2',
      proofText: 'Step 1: (a + b)^2 = a^2 + 2*a*b + b^2\nStep 2: d/dx(x^3) = 3*x^2',
      falsificationText: 'Falsified when speed approaches c (relativistic limit v -> c).',
    });
    assert.equal(good.passed, true, good.summary);

    const badProof = evaluateHypothesisSubmission(getMission('free_custom'), {
      hypothesisText: 'If speed increases, kinetic energy increases quadratically.',
      formulaText: 'E = m*v^2/2',
      proofText: 'Step 1: (x + 1)^2 = x^2 + 1',
      falsificationText: 'Falsified at relativistic speeds.',
    });
    assert.equal(badProof.passed, false);
    assert.equal(badProof.brokenProofLines, 1);

    const noFals = evaluateHypothesisSubmission(getMission('free_custom'), {
      hypothesisText: 'Energy depends on mass and speed squared.',
      formulaText: 'E = m*v^2/2',
      proofText: 'Step 1: E = m*v^2/2',
      falsificationText: 'Always true.',
    });
    assert.equal(noFals.passed, false);
    assert.equal(noFals.criteria.find((c) => c.id === 'falsification')?.passed, false);
  });

  it('all hypothesis missions have complete RU/MN/EN localization', () => {
    assert.equal(HYPOTHESIS_MISSIONS.length, 6);
    for (const m of HYPOTHESIS_MISSIONS) {
      for (const field of [
        m.title,
        m.phenomenon,
        m.challengePrompt,
        m.proofPlaceholder,
        m.falsificationPlaceholder,
        m.hypothesisPlaceholder,
        m.hint,
        m.revealNote,
      ]) {
        assert.ok(field.ru.trim().length > 0, `${m.id} missing ru`);
        assert.ok(field.mn.trim().length > 0, `${m.id} missing mn`);
        assert.ok(field.en.trim().length > 0, `${m.id} missing en`);
      }
    }
  });

  it('requires and audits the 5-slide defense presentation including inline slide equations', () => {
    const mission = getMission('disc_freefall');
    const baseSub = {
      hypothesisText: 'Скорость падения в вакууме зависит как корень из произведения g и h.',
      formulaText: 'v = sqrt(2*g*h)',
      proofText: 'E = m*g*h\nE = m*v^2/2\nv = sqrt(2*g*h)',
      falsificationText: 'Опровергается сопротивлением воздуха при большой высоте.',
    };

    // Missing presentation must fail when requirePresentation is true
    const missingDeck = evaluateHypothesisSubmission(mission, baseSub, {
      requirePresentation: true,
    });
    assert.equal(missingDeck.passed, false);
    assert.equal(missingDeck.criteria.find((c) => c.id === 'presentation_deck')?.passed, false);

    // Built draft with valid student fields passes
    const draft = buildPresentationDraftFromSubmission(mission, baseSub, 'ru');
    const passedDeck = evaluateHypothesisSubmission(
      mission,
      {
        ...baseSub,
        presentationTitle: draft.title,
        presentationSlides: draft.slides,
      },
      { requirePresentation: true }
    );
    assert.equal(passedDeck.passed, true, passedDeck.summary);
    assert.equal(passedDeck.score, 100);

    // Injecting a broken equation inside a slide fails the deck check
    const brokenSlides = draft.slides.map((s, i) =>
      i === 3 ? { ...s, bullets: `${s.bullets}\n(x+1)^2 = x^2 + 1` } : s
    );
    const failedSlide = evaluateHypothesisSubmission(
      mission,
      {
        ...baseSub,
        presentationTitle: draft.title,
        presentationSlides: brokenSlides,
      },
      { requirePresentation: true }
    );
    assert.equal(failedSlide.passed, false);
    assert.equal(failedSlide.criteria.find((c) => c.id === 'presentation_deck')?.passed, false);
  });

  it('buildDefenseDeckHtml escapes HTML/XSS and includes all 5 slides', () => {
    const draft = buildPresentationDraftFromSubmission(
      getMission('disc_freefall'),
      {
        hypothesisText: '<script>alert(1)</script> speed scales as sqrt(h)',
        formulaText: 'v = sqrt(2*g*h)',
        proofText: 'E = m*g*h',
        falsificationText: 'Air drag breaks model',
      },
      'en'
    );
    const html = buildDefenseDeckHtml({
      title: 'Free Fall <b>Test</b>',
      checksum: 'HYP-12345678',
      slides: draft.slides,
    });
    assert.ok(html.includes('&lt;script&gt;alert(1)&lt;/script&gt;'));
    assert.equal(html.includes('<script>alert(1)</script>'), false);
    assert.ok(html.includes('HYP-12345678'));
    assert.equal((html.match(/class="slide/g) || []).length, 5);
  });
});
