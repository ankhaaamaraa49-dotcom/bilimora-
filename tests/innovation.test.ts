import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DISCOVERY_LAWS,
  ERROR_INTEL_CATEGORIES,
  OPEN_RESEARCH_DATASETS,
  TIME_MACHINE_NODES,
  computeLinearRegression,
  createInitialCivState,
  stepCivState,
} from '../src/data/innovationData.ts';
import {
  runAiCouncil,
  generateIdeaGenome,
  generateUniversalProblem,
  compareHumanVsAi,
  reviewInventionAsConsultant,
  reviewResearchProject,
} from '../server/services/innovationService.ts';
import {
  DEFAULT_PROGRESS,
  computeMasteryPercent,
} from '../src/components/innovation/innovationProgress.ts';

test('Discovery Engine has 4 laws with trilingual labels and valid correct model fits', () => {
  assert.equal(DISCOVERY_LAWS.length, 4);
  for (const law of DISCOVERY_LAWS) {
    assert.ok(law.title.ru && law.title.mn && law.title.en);
    const correct = law.hypothesisOptions.find((h) => h.isCorrect);
    assert.ok(correct, `Missing correct option for ${law.id}`);
    for (const x of law.xValues) {
      const pred = correct.evalFn(x, law.defaultK);
      const actual = law.trueY(x, law.defaultK);
      assert.ok(Math.abs(pred - actual) < 1e-6, `Mismatch for ${law.id} at x=${x}`);
    }
  }
});

test('Error Intelligence defines 5 distinct diagnostic categories with 1 correct drill option each', () => {
  assert.equal(ERROR_INTEL_CATEGORIES.length, 5);
  for (const cat of ERROR_INTEL_CATEGORIES) {
    assert.ok(cat.label.ru && cat.label.mn && cat.label.en);
    const correctCount = cat.drillOptions.filter((o) => o.correct).length;
    assert.equal(correctCount, 1, `Expected 1 correct option in ${cat.id}`);
  }
});

test('Time Machine of Knowledge links point to valid nodes', () => {
  const ids = new Set(TIME_MACHINE_NODES.map((n) => n.id));
  for (const node of TIME_MACHINE_NODES) {
    for (const dep of node.dependsOn) assert.ok(ids.has(dep), `Bad dep ${dep}`);
    for (const nxt of node.enabledNext) assert.ok(ids.has(nxt), `Bad next ${nxt}`);
  }
});

test('Linear regression computes accurate slope and R² on Kepler dataset', () => {
  const kepler = OPEN_RESEARCH_DATASETS.find((d) => d.id === 'exoplanet_kepler')!;
  const stats = computeLinearRegression(kepler.points);
  assert.equal(stats.n, kepler.points.length);
  assert.ok(stats.slope > 0.95 && stats.slope < 1.05);
  assert.ok(stats.rSquared > 0.99);
});

test('Civilization Simulator updates coupled resources and bounds values to [0,100]', () => {
  let state = createInitialCivState();
  for (let i = 0; i < 6; i++) {
    state = stepCivState(state, i % 2 === 0 ? 'solar_grid' : 'research_hub').state;
  }
  assert.equal(state.year, 7);
  assert.ok(state.energy >= 0 && state.energy <= 100);
  assert.ok(state.ecology >= 0 && state.ecology <= 100);
  assert.ok(state.science > 22);
});

test('Innovation service deterministic fallbacks return complete structured payloads in all 3 languages', async () => {
  for (const lang of ['ru', 'mn', 'en'] as const) {
    const council = await runAiCouncil('Test scientific hypothesis about energy conservation', 'physics', lang, false);
    assert.equal(council.members.length, 6);
    assert.ok(council.disclaimer.length > 10);

    const genome = await generateIdeaGenome('Space elevator', undefined, lang, false);
    assert.ok(genome.principles.length >= 3);
    assert.ok(genome.unsolvedProblems.length >= 2);

    const prob = await generateUniversalProblem(['Math', 'Physics', 'Biology'], 'intermediate', 'Mars base', lang, false);
    assert.ok(prob.constraints.length >= 3);

    const hva = await compareHumanVsAi('Estimate Mars water budget', '10 people * 20 L * 30 days * 0.15', '20 L/day', lang, false);
    assert.ok(hva.comparisonRows.length >= 3);

    const inv = await reviewInventionAsConsultant(
      { title: 'Solar Condenser', problem: 'Water scarcity', concept: 'Radiative cooling fins', constraints: { massKg: 10, powerW: 50, efficiencyPct: 96 } },
      lang,
      false
    );
    assert.ok(inv.mathChecks.some((m) => m.status === 'warning'));

    const rev = await reviewResearchProject(
      { title: 'Solar temp test', hypothesis: 'Efficiency drops linearly with T', methodology: 'OLS regression on 7 points', datasetSummary: 'Solar panel dataset: n=7, slope=-0.083, R2=0.99' },
      lang,
      false
    );
    assert.equal(rev.readinessStatus, 'ready_for_experiment');
  }
});

test('computeMasteryPercent returns bounded 0-100 progress across all 12 systems', () => {
  const basePct = computeMasteryPercent(DEFAULT_PROGRESS);
  assert.ok(basePct >= 0 && basePct < 20, `Expected low initial mastery, got ${basePct}`);

  const fullPct = computeMasteryPercent({
    lawsDiscovered: ['a', 'b', 'c', 'd'],
    errorDrillsPassed: ['1', '2', '3', '4', '5'],
    galaxiesExplored: ['math', 'physics', 'cs', 'chem', 'econ', 'eng'],
    councilDebates: 3,
    realityDomainsUsed: ['gravity', 'electricity', 'optics', 'mechanics', 'chemistry', 'astronomy'],
    civBestYear: 12,
    civWon: true,
    genomesDecoded: 2,
    inventionsReviewed: 1,
    timeNodesVisited: ['a', 'b', 'c', 'd', 'e', 'f'],
    humanVsAiCompleted: 1,
    problemsGenerated: 1,
    researchReviews: 1,
  });
  assert.equal(fullPct, 100);
});
