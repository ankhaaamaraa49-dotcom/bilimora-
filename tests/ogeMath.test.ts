import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeOgeGrade,
  evaluateOgeAnswer,
  generateOgeVariant,
  OGE_MATH_CHEAT_SHEET,
  OGE_MATH_TASKS,
} from '../src/data/ogeMathMastery.ts';

test('OGE Math bank covers all 25 official FIPI KIM numbers totaling exactly 31 points', () => {
  assert.equal(OGE_MATH_TASKS.length, 25);
  const nums = new Set(OGE_MATH_TASKS.map((t) => t.kimNumber));
  for (let n = 1; n <= 25; n++) {
    assert.ok(nums.has(n), `Missing OGE Math KIM #${n}`);
  }
  const totalPts = OGE_MATH_TASKS.reduce((acc, t) => acc + t.points, 0);
  assert.equal(totalPts, 31, `Expected exact 31 max primary points, got ${totalPts}`);

  const geoCount = OGE_MATH_TASKS.filter((t) => t.block === 'geometry').length;
  assert.equal(geoCount, 8); // #15-19 (5) + #23-25 (3)
});

test('all 25 OGE Math base tasks validate their own expectedAnswer and have solutions', () => {
  for (const task of OGE_MATH_TASKS) {
    assert.equal(
      evaluateOgeAnswer(task, task.expectedAnswer).isCorrect,
      true,
      `Task ${task.id} failed self-check for ${task.expectedAnswer}`
    );
    assert.equal(
      evaluateOgeAnswer(task, task.expectedAnswer.replace('.', ',')).isCorrect,
      true,
      `Task ${task.id} must accept comma decimals`
    );
    assert.ok(task.solutionSteps.length >= 1, `Task ${task.id} missing solution steps`);
    assert.ok(task.trapWarning.ru.length > 5, `Task ${task.id} missing trap warning`);
  }
});

test('parametric generator creates valid self-consistent variants across seeds', () => {
  const genTasks = OGE_MATH_TASKS.filter((t) => t.hasGenerator);
  assert.ok(genTasks.length >= 12);
  for (const base of genTasks) {
    for (const seed of [1, 3, 7, 15]) {
      const fresh = generateOgeVariant(base, seed);
      assert.equal(
        evaluateOgeAnswer(fresh, fresh.expectedAnswer).isCorrect,
        true,
        `Generated ${base.id} seed ${seed} failed self-check (${fresh.expectedAnswer})`
      );
      if (fresh.answerType === 'choice' && fresh.choices) {
        assert.ok(
          fresh.choices.some((c) => c.id === fresh.expectedAnswer),
          `Generated ${base.id} seed ${seed} expectedAnswer not in choices`
        );
      }
    }
  }
});

test('computeOgeGrade strictly enforces official FIPI cutoffs including mandatory 2 geometry points', () => {
  // 20 algebra + 1 geometry = 21 total, MUST be grade 2 because geometry < 2!
  const failGeo = computeOgeGrade(20, 1, 8);
  assert.equal(failGeo.geometryPassed, false);
  assert.equal(failGeo.grade, 2);

  // 17 algebra + 2 geometry = 19 total -> Grade 4
  const g4 = computeOgeGrade(17, 2, 0);
  assert.equal(g4.grade, 4);
  assert.equal(g4.pointsToFive, 3);

  // 18 algebra + 4 geometry = 22 total -> Grade 5!
  const g5 = computeOgeGrade(18, 4, 3);
  assert.equal(g5.grade, 5);
  assert.equal(g5.pointsToFive, 0);

  // 6 algebra + 2 geometry = 8 total -> Grade 3
  const g3 = computeOgeGrade(6, 2, 0);
  assert.equal(g3.grade, 3);

  assert.ok(OGE_MATH_CHEAT_SHEET.length >= 3);
});
