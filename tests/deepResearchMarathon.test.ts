import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ALLOWED_DURATIONS_MIN,
  RESEARCH_LENSES,
  estimateMaxRounds,
  formatMarathonAsMarkdown,
  getDeepResearchSessionForUser,
  deleteDeepResearchSession,
} from '../server/services/deepResearchMarathon.ts';

test('supports multi-hour horizons up to 12 hours and cycles through all 8 strict scientific lenses', () => {
  assert.ok(ALLOWED_DURATIONS_MIN.includes(60));
  assert.ok(ALLOWED_DURATIONS_MIN.includes(240));
  assert.ok(ALLOWED_DURATIONS_MIN.includes(720));

  assert.equal(RESEARCH_LENSES.length, 8);
  const lensIds = RESEARCH_LENSES.map((l) => l.id);
  assert.ok(lensIds.includes('dimensions'));
  assert.ok(lensIds.includes('limits'));
  assert.ok(lensIds.includes('reviewer_attack'));
  assert.ok(lensIds.includes('novelty'));
  assert.ok(lensIds.includes('experiment'));

  assert.ok(estimateMaxRounds(15) >= 4);
  assert.ok(estimateMaxRounds(60) >= 15);
  assert.ok(estimateMaxRounds(360) >= 100);
  assert.ok(estimateMaxRounds(720) <= 120);
});

test('formats marathon sessions to markdown and protects unknown/other-user sessions', () => {
  assert.equal(getDeepResearchSessionForUser('user_a', 'dr_nonexistent'), null);
  assert.equal(deleteDeepResearchSession('user_a', 'dr_nonexistent'), false);

  const md = formatMarathonAsMarkdown({
    id: 'dr_test',
    title: 'Термодинамика памяти',
    prompt: 'Вывести формулу',
    lang: 'ru',
    targetDurationMinutes: 120,
    elapsedActiveMs: 600_000,
    status: 'completed',
    roundCount: 1,
    maxRounds: 40,
    createdAt: '2026-12-25T00:00:00.000Z',
    updatedAt: '2026-12-25T00:10:00.000Z',
    currentFormula: 'Q \\ge k_B T \\ln(2) I',
    finalReport: 'Честный сводный отчёт.',
    rounds: [
      {
        roundNumber: 1,
        lensId: 'frame',
        lensTitle: 'Рамки, СИ и постановка гипотезы',
        startedAt: '2026-12-25T00:00:00.000Z',
        completedAt: '2026-12-25T00:02:00.000Z',
        durationMs: 120_000,
        summary: 'Зафиксированы единицы СИ.',
        content: 'Разбор единиц СИ и границ применимости.',
      },
    ],
  });

  assert.match(md, /Термодинамика памяти/);
  assert.match(md, /Q \\ge k_B T \\ln\(2\) I/);
  assert.match(md, /Честный сводный отчёт/);
  assert.match(md, /Раунд 1/);
});
