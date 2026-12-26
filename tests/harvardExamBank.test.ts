import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  estimateSatReadiness,
  evaluateHarvardAnswer,
  HARVARD_ESSAY_PROMPTS,
  HARVARD_EXAM_TASKS,
  HARVARD_TRACK_META,
} from '../src/data/harvardExamBank.ts';

describe('Harvard Exam Prep Bank & Scoring', () => {
  it('contains unique IDs and valid localized fields across all tasks', () => {
    const ids = new Set<string>();
    assert.ok(HARVARD_EXAM_TASKS.length >= 20, 'Expected at least 20 curated Harvard prep tasks');

    for (const task of HARVARD_EXAM_TASKS) {
      assert.ok(!ids.has(task.id), `Duplicate task id: ${task.id}`);
      ids.add(task.id);
      assert.ok(task.track in HARVARD_TRACK_META, `Invalid track on ${task.id}`);
      assert.ok(task.title.ru && task.title.mn && task.title.en, `Missing title i18n on ${task.id}`);
      assert.ok(task.statement.ru && task.statement.mn && task.statement.en, `Missing statement i18n on ${task.id}`);
      assert.ok(task.hint.ru && task.hint.mn && task.hint.en, `Missing hint i18n on ${task.id}`);
      assert.ok(task.solutionSteps.length >= 2, `Expected >=2 solution steps on ${task.id}`);
      if (task.answerType === 'choice') {
        assert.ok(task.choices && task.choices.length === 4, `Expected 4 choices on ${task.id}`);
        assert.ok(
          task.choices.some((c) => c.id === task.expectedAnswer),
          `Expected answer ${task.expectedAnswer} not in choices for ${task.id}`
        );
      } else {
        assert.ok(Number.isFinite(Number(task.expectedAnswer)), `Non-numeric expectedAnswer on ${task.id}`);
      }
    }
  });

  it('covers all five tracks and includes essay & interview prompts', () => {
    for (const trackId of Object.keys(HARVARD_TRACK_META)) {
      const count = HARVARD_EXAM_TASKS.filter((t) => t.track === trackId).length;
      assert.ok(count >= 2, `Track ${trackId} should have at least 2 tasks`);
    }
    assert.ok(HARVARD_ESSAY_PROMPTS.length >= 5);
    for (const p of HARVARD_ESSAY_PROMPTS) {
      assert.ok(p.title.ru && p.title.mn && p.title.en);
      assert.ok(p.checklist.length >= 2);
    }
  });

  it('evaluates numeric and choice answers accurately', () => {
    const numTask = HARVARD_EXAM_TASKS.find((t) => t.id === 'sat-math-2-system');
    assert.ok(numTask);
    assert.equal(evaluateHarvardAnswer(numTask, '-6').isCorrect, true);
    assert.equal(evaluateHarvardAnswer(numTask, ' -6,0 ').isCorrect, true);
    assert.equal(evaluateHarvardAnswer(numTask, '6').isCorrect, false);

    const choiceTask = HARVARD_EXAM_TASKS.find((t) => t.id === 'hv-logic-1-bayes');
    assert.ok(choiceTask);
    assert.equal(evaluateHarvardAnswer(choiceTask, '4').isCorrect, true);
    assert.equal(evaluateHarvardAnswer(choiceTask, '1').isCorrect, false);
  });

  it('projects SAT readiness within [400, 1600] and rewards accuracy', () => {
    const baseline = estimateSatReadiness(0, 0, HARVARD_EXAM_TASKS.length);
    const low = estimateSatReadiness(1, 9, HARVARD_EXAM_TASKS.length);
    const mid = estimateSatReadiness(8, 2, HARVARD_EXAM_TASKS.length);
    const full = estimateSatReadiness(HARVARD_EXAM_TASKS.length, 0, HARVARD_EXAM_TASKS.length);

    assert.equal(baseline.estimatedSat, 1000);
    assert.ok(low.estimatedSat >= 400 && low.estimatedSat < mid.estimatedSat);
    assert.ok(mid.estimatedSat < full.estimatedSat);
    assert.equal(full.estimatedSat, 1600);
  });
});
