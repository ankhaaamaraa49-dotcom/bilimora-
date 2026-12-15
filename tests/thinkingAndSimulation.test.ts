import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const prevDataDir = process.env.BILIMORA_DATA_DIR;
const prevGeminiKey = process.env.GEMINI_API_KEY;
const isolatedDir = fs.mkdtempSync(path.join(os.tmpdir(), 'bilimora-think-sim-'));
process.env.BILIMORA_DATA_DIR = isolatedDir;
delete process.env.GEMINI_API_KEY;

import {
  executeSimulationScenarioRun,
  evaluateMentalSimulationHypothesis,
  evaluateOfflineSimulationHypothesis,
  getMentalSimulationScenario,
  MENTAL_SIMULATION_SCENARIOS,
} from '../server/services/mentalSimulationService.ts';
import {
  getOrInitProgramState,
  completeProgramMissionDay,
} from '../server/services/developmentProgramsService.ts';
import {
  getUserThinkingModalityScores,
  getUserCapabilityMetrics,
  processUnifiedCognitiveLoop,
  deleteThinkingAndCapabilitiesData,
  AMAR_LABORATORY_SPECIFICATION,
  MODALITY_CHALLENGES,
} from '../server/services/universalThinkingEngine.ts';
import {
  computeSixDofKinematics,
  computeGibbsFreeEnergy,
} from '../src/utils/amarLabMath.ts';
import { getOrCreateProfile } from '../server/cognitiveService.ts';

after(() => {
  if (prevDataDir === undefined) delete process.env.BILIMORA_DATA_DIR;
  else process.env.BILIMORA_DATA_DIR = prevDataDir;
  if (prevGeminiKey !== undefined) process.env.GEMINI_API_KEY = prevGeminiKey;
  fs.rmSync(isolatedDir, { recursive: true, force: true });
});

describe('Universal Thinking Engine — 5 Modalities & 7 Capabilities', () => {
  const testUserId = 'test_thinker_101';

  before(() => {
    deleteThinkingAndCapabilitiesData(testUserId);
  });

  it('should retrieve all 9 thinking modalities with initial healthy scores and preliminary evidence metadata', () => {
    const modalities = getUserThinkingModalityScores(testUserId);
    assert.ok(modalities);
    assert.strictEqual(Object.keys(modalities).length, 9);
    assert.ok(modalities.abstract);
    assert.ok(modalities.critical);
    assert.ok(modalities.logical);
    assert.ok(modalities.spatial);
    assert.ok(modalities.systems);
    assert.ok(modalities.analytical);
    assert.ok(modalities.creative);
    assert.ok(modalities.scientific);
    assert.ok(modalities.metacognition);

    assert.strictEqual(modalities.abstract.id, 'abstract');
    assert.ok(modalities.abstract.level > 0);
    assert.ok(modalities.spatial.level > 0);
    assert.ok(modalities.systems.level > 0);
    assert.strictEqual(modalities.scientific.isPreliminary, true);
  });

  it('should retrieve 7 cognitive capability metrics and track dynamic progress', () => {
    const capabilities = getUserCapabilityMetrics(testUserId);
    assert.ok(capabilities);
    const keys = Object.keys(capabilities);
    assert.strictEqual(keys.length, 7);

    assert.ok(capabilities.memory);
    assert.ok(capabilities.attention);
    assert.ok(capabilities.concentration);
    assert.ok(capabilities.logic);
    assert.ok(capabilities.abstract_thinking);
    assert.ok(capabilities.spatial_thinking);
    assert.ok(capabilities.critical_thinking);

    for (const key of keys) {
      const cap = capabilities[key as keyof typeof capabilities];
      assert.ok(cap.score >= 0 && cap.score <= 100);
      assert.ok(cap.scientificNote.length > 0);
    }
  });

  it('should compute accurate fresh independenceRatio and advance capability trends dynamically', () => {
    const ratioUser = 'test_ratio_dynamic_user';
    deleteThinkingAndCapabilitiesData(ratioUser);

    // 1. Assisted/non-self-solved attempt first -> independenceRatio must drop below 100
    const first = processUnifiedCognitiveLoop({
      userId: ratioUser,
      taskTitle: 'Логика без попытки',
      modality: 'logical',
      studentReasoning: 'Не уверен, хочу подсказку.',
      hintsUsed: 2,
      isSelfSolved: false,
    });
    const profileAfterFirst = getOrCreateProfile(ratioUser);
    assert.strictEqual(
      first.independenceRatio,
      profileAfterFirst.humanFirst.independenceRatio
    );
    assert.ok(first.independenceRatio < 100);

    // 2. Repeated substantive self-solved reasonings push capability trends to 'rising'
    for (let i = 0; i < 3; i++) {
      processUnifiedCognitiveLoop({
        userId: ratioUser,
        taskTitle: `Доказательство инварианта #${i + 1}`,
        modality: 'logical',
        studentReasoning:
          'Потому что диагональ квадрата соизмерима с инвариантом чётности вершин, следовательно при разбиении возникает противоречие в сумме степеней, например при n = 3.',
        hintsUsed: 0,
        isSelfSolved: true,
      });
    }

    const caps = getUserCapabilityMetrics(ratioUser);
    assert.strictEqual(caps.logic.trend, 'rising');
    assert.ok(caps.logic.history.length >= 4);
  });

  it('should process unified cognitive loop and reject low-substance reasoning from tasksMastered', () => {
    const challenge = MODALITY_CHALLENGES[0];
    assert.ok(challenge);

    const beforeMod = getUserThinkingModalityScores(testUserId)[challenge.modality];
    const beforeMastered = beforeMod.tasksMastered;

    // Low-substance answer must NOT increment tasksMastered
    const spamRes = processUnifiedCognitiveLoop({
      userId: testUserId,
      taskTitle: challenge.title,
      modality: challenge.modality,
      studentReasoning: 'да просто так вышло ок',
      hintsUsed: 0,
      isSelfSolved: true,
    });
    assert.strictEqual(spamRes.modalityScores[challenge.modality].tasksMastered, beforeMastered);
    assert.ok(spamRes.pedagogicalFeedback.includes('слишком краткая'));

    // Substantive proof MUST increment tasksMastered
    const result = processUnifiedCognitiveLoop({
      userId: testUserId,
      taskTitle: challenge.title,
      modality: challenge.modality,
      studentReasoning:
        'Если рассечь куб плоскостью, проходящей через три соседние вершины, сечением будет равносторонний треугольник, потому что стороны треугольника — это диагонали смежных граней куба с равной длиной d = a * sqrt(2).',
      hintsUsed: 0,
      isSelfSolved: true,
    });

    assert.ok(result);
    assert.strictEqual(result.userId, testUserId);
    assert.strictEqual(result.modalityScores[challenge.modality].tasksMastered, beforeMastered + 1);
    assert.ok(result.pedagogicalFeedback.includes('Отличная'));
  });

  it('should detect premature closure, correlation-causation, and overgeneralization biases', () => {
    const closure = processUnifiedCognitiveLoop({
      userId: testUserId,
      taskTitle: 'Аудит утверждений',
      modality: 'critical',
      studentReasoning: 'Это очевидно верно и и так ясно всем, поэтому не требует доказательств.',
      hintsUsed: 1,
      isSelfSolved: false,
    });
    assert.ok(closure.identifiedBias?.includes('очевидности'));

    const corr = processUnifiedCognitiveLoop({
      userId: testUserId,
      taskTitle: 'Причинность в данных',
      modality: 'critical',
      studentReasoning: 'Два графика растут вместе, значит первый вызывает второй напрямую.',
      hintsUsed: 0,
      isSelfSolved: true,
    });
    assert.ok(corr.identifiedBias?.includes('Подмена причинности'));

    const overgen = processUnifiedCognitiveLoop({
      userId: testUserId,
      taskTitle: 'Границы модели',
      modality: 'abstract',
      studentReasoning: 'Эта формула работает всегда и везде без каких-либо ограничений.',
      hintsUsed: 0,
      isSelfSolved: true,
    });
    assert.ok(overgen.identifiedBias?.includes('Сверхобобщение'));
  });
});

describe('Mental Simulation Engine — Math Accuracy, Edge Cases & Anti-Cheat Evaluation', () => {
  it('should list all 7 physical and mathematical simulation scenarios', () => {
    assert.strictEqual(MENTAL_SIMULATION_SCENARIOS.length, 7);
    const ids = MENTAL_SIMULATION_SCENARIOS.map((s) => s.id);
    assert.deepStrictEqual(ids, [
      'pendulum_period',
      'kepler_third_law',
      'gauss_summation',
      'ideal_gas_law',
      'binary_search_steps',
      'feedback_loop_stability',
      'newton_second_law',
    ]);
  });

  it('should verify exact mathematics across all 6 scenarios independently', () => {
    // 1. Pendulum: T = 2*pi*sqrt(L/g) independent of mass
    const p1 = executeSimulationScenarioRun('pendulum_period', { length: 4, mass: 0.5, gravity: 9.81 });
    const p2 = executeSimulationScenarioRun('pendulum_period', { length: 4, mass: 12, gravity: 9.81 });
    assert.strictEqual(p1.outputs.periodSeconds, p2.outputs.periodSeconds);
    assert.ok(Math.abs((p1.outputs.periodSeconds as number) - 4.013) < 0.01);

    // 2. Kepler: T = sqrt(a^3 / M)
    const kEarth = executeSimulationScenarioRun('kepler_third_law', { semiMajorAxis: 1, starMass: 1 });
    assert.ok(Math.abs((kEarth.outputs.periodYears as number) - 1.0) < 0.001);
    const kHeavyStar = executeSimulationScenarioRun('kepler_third_law', { semiMajorAxis: 4, starMass: 4 });
    // sqrt(64 / 4) = 4.000 years
    assert.ok(Math.abs((kHeavyStar.outputs.periodYears as number) - 4.0) < 0.001);

    // 3. Gauss sum: S = n*(n+1)/2
    const g100 = executeSimulationScenarioRun('gauss_summation', { n: 100 });
    assert.strictEqual(g100.outputs.sum, 5050);
    const g1 = executeSimulationScenarioRun('gauss_summation', { n: 1 });
    assert.strictEqual(g1.outputs.sum, 1);

    // 4. Ideal gas: P = nu*R*T/V (R = 8.314), reported in kPa
    const gas = executeSimulationScenarioRun('ideal_gas_law', { moles: 2, temperature: 300, volume: 0.05 });
    const expectedP_kPa = (2 * 8.314 * 300) / 0.05 / 1000;
    assert.ok(Math.abs((gas.outputs.pressure_kPa as number) - expectedP_kPa) < 0.2);

    // 5. Binary search worst-case comparisons = floor(log2(N)) + 1
    assert.strictEqual(executeSimulationScenarioRun('binary_search_steps', { arraySize: 1 }).outputs.maxSteps, 1);
    assert.strictEqual(executeSimulationScenarioRun('binary_search_steps', { arraySize: 15 }).outputs.maxSteps, 4);
    assert.strictEqual(executeSimulationScenarioRun('binary_search_steps', { arraySize: 16 }).outputs.maxSteps, 5);
    assert.strictEqual(executeSimulationScenarioRun('binary_search_steps', { arraySize: 1024 }).outputs.maxSteps, 11);
    assert.strictEqual(executeSimulationScenarioRun('binary_search_steps', { arraySize: 1000000 }).outputs.maxSteps, 20);

    // 6. Feedback stability boundary K * tau < pi / 2
    const stable = executeSimulationScenarioRun('feedback_loop_stability', { feedbackGain: 1.0, delayTime: 0.4 });
    assert.ok(String(stable.outputs.systemBehavior).includes('устойчиво'));
    const unstable = executeSimulationScenarioRun('feedback_loop_stability', { feedbackGain: 2.0, delayTime: 1.0 });
    assert.ok(String(unstable.outputs.systemBehavior).includes('неустойчиво'));
  });

  it('should sanitize NaN, Infinity, and negative physical inputs safely', () => {
    const safeFeedback = executeSimulationScenarioRun('feedback_loop_stability', {
      feedbackGain: -5,
      delayTime: Number.NaN,
    });
    assert.strictEqual(safeFeedback.outputs.maxOvershootPercent, 0);
    assert.strictEqual(safeFeedback.inputs.feedbackGain, 0);

    const safeGas = executeSimulationScenarioRun('ideal_gas_law', {
      moles: Number.POSITIVE_INFINITY,
      temperature: -100,
      volume: 0,
    });
    assert.ok(Number.isFinite(safeGas.outputs.pressure_kPa as number));
    assert.ok((safeGas.outputs.pressure_kPa as number) > 0);
  });

  it('should reject repeated-character gibberish and misconceptions across all simulation scenarios', () => {
    const spamText = 'aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa';

    for (const scenarioId of ['pendulum_period', 'ideal_gas_law', 'binary_search_steps', 'feedback_loop_stability']) {
      const scenario = getMentalSimulationScenario(scenarioId)!;
      const res = evaluateOfflineSimulationHypothesis(scenario, {
        scenarioId,
        studentHypothesis: spamText,
        reasoningTrace: spamText,
      });
      assert.strictEqual(res.patternRecognitionPassed, false, `Spam must fail on ${scenarioId}`);
      assert.strictEqual(res.formulaDerivationQuality, 'needs_revision');
      assert.ok(res.hypothesisSoundnessScore < 40);
    }

    // Wrong pendulum mass assumption
    const pendulumScenario = getMentalSimulationScenario('pendulum_period')!;
    const misconception = evaluateOfflineSimulationHypothesis(pendulumScenario, {
      scenarioId: 'pendulum_period',
      studentHypothesis: 'Чем тяжелее масса маятника, тем больше период колебаний: T = m * L.',
      derivedFormulaCandidate: 'T = m * L',
      reasoningTrace: 'Большая масса тянет сильнее вниз.',
    });
    assert.strictEqual(misconception.patternRecognitionPassed, false);
    assert.strictEqual(misconception.formulaDerivationQuality, 'needs_revision');
    assert.ok(misconception.feedback.some((f) => f.includes('масс')));
  });

  it('should accept valid derived formulas for pendulum, Kepler, and Gauss offline', async () => {
    const pendulumPass = await evaluateMentalSimulationHypothesis({
      scenarioId: 'pendulum_period',
      studentHypothesis:
        'Период колебаний маятника прямо пропорционален квадратному корню из его длины. Масса груза не влияет на период.',
      derivedFormulaCandidate: 'T = 2*pi*sqrt(L/g)',
      reasoningTrace:
        'При увеличении длины в 4 раза период удваивается. Масса груза не меняет частоту колебаний.',
    });
    assert.strictEqual(pendulumPass.patternRecognitionPassed, true);
    assert.ok(pendulumPass.hypothesisSoundnessScore >= 80);
    assert.strictEqual(pendulumPass.formulaDerivationQuality, 'exact');

    const keplerScenario = getMentalSimulationScenario('kepler_third_law')!;
    const keplerPass = evaluateOfflineSimulationHypothesis(keplerScenario, {
      scenarioId: 'kepler_third_law',
      studentHypothesis: 'Квадрат орбитального периода пропорционален кубу полуоси и обратно пропорционален массе звезды.',
      derivedFormulaCandidate: 'T^2 = a^3 / M',
      reasoningTrace: 'При a = 4 и M = 1 период равен 8 лет.',
    });
    assert.strictEqual(keplerPass.patternRecognitionPassed, true);
    assert.strictEqual(keplerPass.formulaDerivationQuality, 'exact');

    const gaussScenario = getMentalSimulationScenario('gauss_summation')!;
    const gaussPass = evaluateOfflineSimulationHypothesis(gaussScenario, {
      scenarioId: 'gauss_summation',
      studentHypothesis: 'Пары чисел с краёв дают одинаковую сумму n+1, всего таких пар n/2.',
      derivedFormulaCandidate: 'S = n*(n+1)/2',
      reasoningTrace: 'Для n = 100 сумма равна 5050.',
    });
    assert.strictEqual(gaussPass.patternRecognitionPassed, true);
    assert.strictEqual(gaussPass.formulaDerivationQuality, 'exact');
  });

  it('should evaluate Newton 2nd law math, noisySensors uncertainty, and AST formula falsification counterexamples', async () => {
    const { verifyFormulaAgainstObservations } = await import('../shared/formulaAst.ts');

    const exact = executeSimulationScenarioRun('newton_second_law', { force: 20, mass: 4 }, false);
    assert.strictEqual(exact.outputs.acceleration, 5);

    const noisy = executeSimulationScenarioRun('newton_second_law', { force: 20, mass: 4 }, true);
    assert.ok(Number.isFinite(noisy.outputs.acceleration as number));
    assert.ok(Math.abs((noisy.outputs.acceleration as number) - 5) <= 0.15);
    assert.ok(String(noisy.note).includes('погрешность'));

    const astObservations = [
      { env: { F: 10, m: 2, a: 5 }, expectedValue: 5 },
      { env: { F: 24, m: 6, a: 4 }, expectedValue: 4 },
    ];

    const falseCheck = verifyFormulaAgainstObservations({
      formulaText: 'a = F + m',
      observations: astObservations,
    });
    assert.strictEqual(falseCheck.validSyntax, true);
    assert.strictEqual(falseCheck.matchesAllObservations, false);
    assert.ok(falseCheck.counterexample);
    assert.strictEqual(falseCheck.counterexample?.observed, 5);
    assert.strictEqual(falseCheck.counterexample?.predicted, 12);

    const validCheck = verifyFormulaAgainstObservations({
      formulaText: 'a = F / m',
      observations: astObservations,
    });
    assert.strictEqual(validCheck.validSyntax, true);
    assert.strictEqual(validCheck.matchesAllObservations, true);

    const eqCheck = verifyFormulaAgainstObservations({
      formulaText: 'F = m * a',
      observations: astObservations,
    });
    assert.strictEqual(eqCheck.validSyntax, true);
    assert.strictEqual(eqCheck.matchesAllObservations, true);

    const observations = [
      { inputs: { force: 10, mass: 2 }, outputs: { acceleration: 5 } },
      { inputs: { force: 24, mass: 6 }, outputs: { acceleration: 4 } },
    ];

    const rejected = await evaluateMentalSimulationHypothesis({
      scenarioId: 'newton_second_law',
      studentHypothesis: 'Ускорение равно сумме силы и массы объекта.',
      derivedFormulaCandidate: 'a = F + m',
      reasoningTrace: 'Если увеличить силу, сумма растёт.',
      confidencePercent: 90,
      observations,
    });
    assert.strictEqual(rejected.patternRecognitionPassed, false);
    assert.strictEqual(rejected.formulaDerivationQuality, 'needs_revision');
    assert.ok(rejected.hypothesisSoundnessScore <= 38);
    assert.ok(rejected.verification?.formulaCheck?.counterexample);
    assert.ok(rejected.verification?.calibrationNote?.includes('Переоценка'));
  });
});

describe('Development Programs — 30 & 90 Days Curricula and Persistence', () => {
  const testUserId = 'test_learner_42';

  it('should initialize 30-day and 90-day programs with varied missions across all 90 days', () => {
    const state30 = getOrInitProgramState(testUserId, '30_days');
    assert.strictEqual(state30.missions.length, 30);

    const state90 = getOrInitProgramState(testUserId, '90_days');
    assert.strictEqual(state90.missions.length, 90);

    const day31 = state90.missions.find((m) => m.day === 31)!;
    const day61 = state90.missions.find((m) => m.day === 61)!;
    assert.notStrictEqual(day31.title, day61.title);
    assert.ok(day61.title.includes('Фаза 3'));
  });

  it('should persist reflection, timeSpentMinutes, and true modality comparison at Day 10 checkpoint', () => {
    const { state } = completeProgramMissionDay(
      testUserId,
      '30_days',
      1,
      90,
      'Зафиксировал ошибку подтверждения на трёх примерах.',
      35
    );

    const day1 = state.missions.find((m) => m.day === 1)!;
    assert.strictEqual(day1.completed, true);
    assert.strictEqual(day1.score, 90);
    assert.strictEqual(day1.reflection, 'Зафиксировал ошибку подтверждения на трёх примерах.');
    assert.strictEqual(day1.timeSpentMinutes, 35);
    assert.strictEqual(state.completedDaysCount, 1);

    const { state: after10, newlyReachedCheckpoint } = completeProgramMissionDay(
      testUserId,
      '30_days',
      10,
      88,
      'Проверил границы применимости.'
    );

    assert.ok(newlyReachedCheckpoint);
    assert.strictEqual(newlyReachedCheckpoint.checkpointDay, 10);
    assert.strictEqual(after10.completedDaysCount, 2);
    // Real delta reflects current vs baseline rather than synthetic constant
    const mods = getUserThinkingModalityScores(testUserId);
    assert.strictEqual(
      newlyReachedCheckpoint.baselineComparison.abstract.current,
      mods.abstract.level
    );
  });
});

describe('AMAR LABORATORY — 6-DoF DH Kinematics, Jacobian & Gibbs Thermodynamics', () => {
  it('should verify AMAR LABORATORY architectural specification', () => {
    const spec = AMAR_LABORATORY_SPECIFICATION;
    assert.strictEqual(spec.workstationCluster.status, 'planned');
    assert.ok(spec.workstationCluster.localModels.length >= 3);
    assert.strictEqual(spec.vrChemistryLab.enabled, true);
    assert.strictEqual(spec.roboticsInterface.protocolVersion, 'amar.robotics.v1.alpha');
  });

  it('should compute 3D forward kinematics responsive to all 6 DH joints theta_1..theta_6', () => {
    const base = computeSixDofKinematics([0, 30, -45, 0, 60, 0]);
    const rotatedJ1 = computeSixDofKinematics([90, 30, -45, 0, 60, 0]);
    const rotatedJ4 = computeSixDofKinematics([0, 30, -45, 90, 60, 0]);
    const rotatedJ6 = computeSixDofKinematics([0, 30, -45, 0, 60, 90]);

    // Joint 1 rotates X, Y cleanly
    assert.ok(Math.hypot(base.endEffector.x - rotatedJ1.endEffector.x, base.endEffector.y - rotatedJ1.endEffector.y) > 0.2);
    // Joint 4 & Joint 6 change 3D tool tip position (asymmetric flange a6 = 0.04m)
    assert.ok(Math.hypot(base.endEffector.x - rotatedJ4.endEffector.x, base.endEffector.y - rotatedJ4.endEffector.y) > 0.05);
    assert.ok(Math.hypot(base.endEffector.x - rotatedJ6.endEffector.x, base.endEffector.y - rotatedJ6.endEffector.y) > 0.02);
    assert.strictEqual(base.isSingularity, false);
    assert.ok(base.manipulabilityIndex > 0.05);
  });

  it('should detect wrist gimbal-lock singularity when theta5 = 0 and shoulder singularity overhead', () => {
    const wristSingular = computeSixDofKinematics([0, 30, -45, 0, 0, 0]);
    assert.strictEqual(wristSingular.isSingularity, true);
    assert.strictEqual(wristSingular.jacobianCondition, 'wrist_singularity');

    // Overhead shoulder singularity (wrist center directly above Z axis: theta2 = 10, theta3 = -45)
    const shoulderSingular = computeSixDofKinematics([0, 10, -45, 0, 45, 0]);
    assert.strictEqual(shoulderSingular.isSingularity, true);
    assert.strictEqual(shoulderSingular.jacobianCondition, 'shoulder_singularity');
  });

  it('should evaluate Gibbs free energy thermodynamics and spontaneity flip in Haber process', () => {
    // N2 + 3H2 -> 2NH3: deltaH = -92.4 kJ/mol, deltaS = -0.198 kJ/(mol*K)
    const cold = computeGibbsFreeEnergy(-92.4, -0.198, 298);
    assert.strictEqual(cold.isExothermic, true);
    assert.strictEqual(cold.isSpontaneous, true);
    assert.ok(cold.deltaG < 0);

    const hot = computeGibbsFreeEnergy(-92.4, -0.198, 800);
    assert.strictEqual(hot.isExothermic, true);
    assert.strictEqual(hot.isSpontaneous, false);
    assert.ok(hot.deltaG > 0);

    const endothermic = computeGibbsFreeEnergy(178.3, 0.16, 298);
    assert.strictEqual(endothermic.isExothermic, false);
  });
});
