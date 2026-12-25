import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { createInitialGeniusState } from '../src/math/geniusEngine.ts';
import {
  HYPOTHESIS_MISSIONS,
  buildPresentationDraftFromSubmission,
  evaluateHypothesisSubmission,
} from '../src/math/hypothesisLab.ts';
import {
  appendArchivedHypothesis,
  buildIntelligenceReportHtml,
  removeArchivedHypothesis,
} from '../src/utils/researchArchiveStore.ts';

describe('Research Archive & Intelligence Report', () => {
  it('appends and removes archived hypothesis entries with exact metrics', () => {
    const mission = HYPOTHESIS_MISSIONS[0];
    const baseSub = {
      hypothesisText: 'Скорость падения зависит от корня из произведения g и h.',
      formulaText: 'v = sqrt(2*g*h)',
      proofText: 'E = m*g*h\nE = m*v^2/2\nv = sqrt(2*g*h)',
      falsificationText: 'Нарушается при сопротивлении воздуха.',
    };
    const draft = buildPresentationDraftFromSubmission(mission, baseSub, 'ru');
    const report = evaluateHypothesisSubmission(
      mission,
      { ...baseSub, presentationTitle: draft.title, presentationSlides: draft.slides },
      { requirePresentation: true }
    );

    const list = appendArchivedHypothesis([], {
      missionId: mission.id,
      missionTitle: mission.title.ru,
      hypothesisText: baseSub.hypothesisText,
      formulaText: baseSub.formulaText,
      proofText: baseSub.proofText,
      falsificationText: baseSub.falsificationText,
      presentationTitle: draft.title,
      slides: draft.slides,
      report,
      confidencePct: 80,
      brierTerm: 0.04,
      lang: 'ru',
    });

    assert.equal(list.length, 1);
    assert.equal(list[0].passed, true);
    assert.equal(list[0].score, 100);
    assert.equal(list[0].slidesFilled, 5);
    assert.ok(list[0].reproChecksum.startsWith('HYP-'));

    const afterDelete = removeArchivedHypothesis(list, list[0].id);
    assert.equal(afterDelete.length, 0);
  });

  it('buildIntelligenceReportHtml handles empty state honestly and escapes XSS payloads', () => {
    const emptyHtml = buildIntelligenceReportHtml({
      geniusState: createInitialGeniusState(),
      archive: [],
      lang: 'en',
    });
    assert.ok(emptyHtml.includes('Bilimora — Intelligence &amp; Research Report'));
    assert.ok(emptyHtml.includes('No saved hypothesis submissions yet.'));
    assert.ok(emptyHtml.includes('Zero fabricated IQ scores'));
    assert.ok(emptyHtml.includes('0 / 0'));

    const xssEntry = appendArchivedHypothesis([], {
      missionId: 'free_custom',
      missionTitle: '<img src=x onerror=alert(1)>',
      hypothesisText: '<script>evil()</script> claim',
      formulaText: 'E = m*v^2/2',
      proofText: 'E = m*v^2/2',
      falsificationText: 'Relativistic limit v -> c',
      presentationTitle: 'Deck',
      slides: [],
      report: {
        missionId: 'free_custom',
        mode: 'free',
        passed: false,
        score: 50,
        criteria: [],
        formulaCertificate: null,
        rowResults: [],
        inductionReport: null,
        proofLineChecks: [],
        brokenProofLines: 0,
        reproChecksum: 'HYP-DEADBEEF',
        summary: 'test',
      },
      confidencePct: 75,
      brierTerm: 0.5625,
      lang: 'ru',
    });

    const reportHtml = buildIntelligenceReportHtml({
      geniusState: createInitialGeniusState(),
      archive: xssEntry,
      lang: 'ru',
    });
    assert.equal(reportHtml.includes('<script>evil()</script>'), false);
    assert.equal(reportHtml.includes('<img src=x onerror=alert(1)>'), false);
    assert.ok(reportHtml.includes('&lt;script&gt;evil()&lt;/script&gt;'));
    assert.ok(reportHtml.includes('HYP-DEADBEEF'));
  });
});
