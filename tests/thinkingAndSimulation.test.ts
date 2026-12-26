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
import {
  computeOpticsState,
  computeElectrolysisState,
} from '../src/utils/lab3dPhysicsChem.ts';
import {
  buildDeterministicArchi3DExperiment,
  shouldRoutePromptToIllustration,
} from '../src/utils/archiLab3dEngine.ts';
import { sanitizeGeneratedSvg } from '../server/services/mediaAiService.ts';
import {
  FIPI_EXAM_TASKS,
  buildParametricVariantMap,
  evaluateFipiAnswer,
  generateFreshFipiTask,
  getFipiLab3dPreset,
  supportsParametricFipiVariant,
} from '../src/data/fipiExamBank.ts';
import {
  classifyCodingIntent,
  mergeCodeContinuation,
  needsCodeContinuation,
} from '../server/geminiService.ts';
import { resolveAiVersionRouting } from '../server/services/aiClient.ts';
import { auditProjectFiles } from '../src/utils/projectZip.ts';
import { evaluateSafeMath } from '../src/utils/fipiMathEvaluator.ts';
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
    assert.strictEqual(modalities.abstract.level, 0);
    assert.strictEqual(modalities.spatial.level, 0);
    assert.strictEqual(modalities.systems.level, 0);
    assert.strictEqual(modalities.abstract.evidenceCount, 0);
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

  it('should compute accurate Snell refraction, Cauchy dispersion, and Ohm 2:1 electrolysis stoichiometry', () => {
    const violet = computeOpticsState({ glassId: 'flint', wavelengthNm: 410, incidenceDeg: 48 });
    const red = computeOpticsState({ glassId: 'flint', wavelengthNm: 660, incidenceDeg: 48 });
    assert.ok(violet.refractiveIndex > red.refractiveIndex);
    assert.ok(violet.deviationDeg > red.deviationDeg);
    assert.ok(violet.dispersionSpreadDeg > 1.0);

    const open = computeElectrolysisState({ circuitClosed: false, voltageV: 8, resistanceOhms: 6 });
    assert.strictEqual(open.currentA, 0);
    assert.strictEqual(open.powerW, 0);
    assert.strictEqual(open.h2RateMlMin, 0);

    const closed = computeElectrolysisState({ circuitClosed: true, voltageV: 6, resistanceOhms: 6 });
    assert.strictEqual(closed.currentA, 1);
    assert.strictEqual(closed.powerW, 6);
    assert.ok(closed.h2RateMlMin > 0);
    assert.ok(Math.abs(closed.h2RateMlMin - closed.o2RateMlMin * 2) <= 0.02);
  });

  it('should verify FIPI OGE/EGE open bank tasks (25 OGE + 25 EGE = 50) and evaluate numeric/sequence/choice answers accurately', () => {
    assert.strictEqual(FIPI_EXAM_TASKS.length, 50);
    const ogeTasks = FIPI_EXAM_TASKS.filter((t) => t.exam === 'oge');
    const egeTasks = FIPI_EXAM_TASKS.filter((t) => t.exam === 'ege');
    assert.strictEqual(ogeTasks.length, 25);
    assert.strictEqual(egeTasks.length, 25);

    const uniqueIds = new Set(FIPI_EXAM_TASKS.map((t) => t.id));
    assert.strictEqual(uniqueIds.size, FIPI_EXAM_TASKS.length, 'Every FIPI task id must be unique');

    for (const task of FIPI_EXAM_TASKS) {
      assert.strictEqual(
        evaluateFipiAnswer(task, task.expectedAnswer).isCorrect,
        true,
        `Expected answer should pass for ${task.id}`,
      );
      assert.ok(task.solutionSteps.length >= 2, `${task.id} must have >= 2 solution steps`);
      if (task.answerType === 'choice') {
        assert.ok(task.choices && task.choices.length >= 2, `${task.id} choice task must define choices`);
        assert.ok(
          task.choices.some((c) => c.id === task.expectedAnswer),
          `${task.id} expectedAnswer must match one of its choices`,
        );
      }
    }

    const numericTask = FIPI_EXAM_TASKS.find((t) => t.answerType === 'numeric');
    assert.ok(numericTask);
    assert.strictEqual(evaluateFipiAnswer(numericTask, '   ').isCorrect, false);
    assert.strictEqual(evaluateFipiAnswer(numericTask, '999999').isCorrect, false);
  });

  it('should generate valid infinite parametric FIPI variants, 3D lab presets, and evaluate calculator math safely', () => {
    const parametricTasks = FIPI_EXAM_TASKS.filter((t) => supportsParametricFipiVariant(t.id));
    assert.ok(parametricTasks.length >= 25, 'Should support at least 25 parametric FIPI task templates');

    for (const baseTask of parametricTasks) {
      for (const seedVal of [0.05, 0.45, 0.92]) {
        const fresh = generateFreshFipiTask(baseTask, 3, () => seedVal);
        assert.ok(fresh.fipiCode.includes('Вар. #3'));
        assert.strictEqual(
          evaluateFipiAnswer(fresh, fresh.expectedAnswer).isCorrect,
          true,
          `Parametric variant for ${baseTask.id} (seed ${seedVal}) must validate its own expectedAnswer`
        );
        assert.ok(fresh.solutionSteps.length >= 1);
      }
    }

    const labTasks = FIPI_EXAM_TASKS.filter((t) => t.relatedSectionId === 'lab-3d');
    assert.ok(labTasks.length >= 5);
    for (const lt of labTasks) {
      const preset = getFipiLab3dPreset(lt);
      assert.ok(preset !== null && typeof preset.token === 'number');
    }

    assert.strictEqual(evaluateSafeMath('2 + 3 * 4'), 14);
    assert.strictEqual(evaluateSafeMath('sqrt(225) + 2^3'), 23);
    assert.ok(Math.abs((evaluateSafeMath('sin(30)', 'deg') ?? 0) - 0.5) < 1e-9);
    assert.strictEqual(evaluateSafeMath('log2(1024)'), 10);
    assert.strictEqual(evaluateSafeMath('10 / 0'), null);
    assert.strictEqual(evaluateSafeMath('2 + * 3'), null);
  });

  it('should support >= 40 parametric FIPI templates and buildParametricVariantMap across full variants', () => {
    const parametricTasks = FIPI_EXAM_TASKS.filter((t) => supportsParametricFipiVariant(t.id));
    assert.ok(parametricTasks.length >= 40, `Expected >= 40 parametric templates, got ${parametricTasks.length}`);

    for (const newlyAddedId of ['oge-math-20-eq', 'ege-chem-23-equilibrium', 'ege-inf-13-ip', 'ege-bio-4-genetics']) {
      assert.strictEqual(supportsParametricFipiVariant(newlyAddedId), true, `${newlyAddedId} must support parametric generation`);
    }

    const vMap = buildParametricVariantMap(parametricTasks.slice(0, 25), 7, () => 0.37);
    assert.strictEqual(Object.keys(vMap).length, 25);
    for (const entry of Object.values(vMap)) {
      assert.strictEqual(
        evaluateFipiAnswer(entry.task, entry.task.expectedAnswer).isCorrect,
        true,
        `Variant map entry ${entry.task.id} must self-validate`
      );
      assert.strictEqual(entry.variantNum, 7);
    }
  });

  it('should route Archi & Shiva complex game/chess coding to 65K deep architecture, auto-continue incomplete HTML, and audit inline scripts', () => {
    const chessIntent = classifyCodingIntent('Напиши целые шахматы без багов с ИИ и огромные коды');
    assert.strictEqual(chessIntent.isCodingRequest, true);
    assert.strictEqual(chessIntent.isLargeProjectRequest, true);

    const taggedIntent = classifyCodingIntent('[CODE_TASK:full_app,lang=html] Build Minesweeper');
    assert.strictEqual(taggedIntent.isCodingRequest, true);
    assert.strictEqual(taggedIntent.isLargeProjectRequest, true);

    const largeRoute = resolveAiVersionRouting('ultra-3.8', true, {
      isCoding: true,
      isLargeProject: true,
    });
    assert.strictEqual(largeRoute.maxOutputTokens, 65_536);

    const truncatedHtml = '```html\n<!DOCTYPE html><html><body><script>\nfunction move(a) {\n  return a + 1;\n';
    assert.strictEqual(needsCodeContinuation(truncatedHtml, 'STOP'), true);

    const merged = mergeCodeContinuation(truncatedHtml, '```html\n<!DOCTYPE html>\n  return a + 1;\n}\n</script></body></html>\n```');
    assert.strictEqual(needsCodeContinuation(merged, 'STOP'), false);
    assert.ok(merged.includes('</html>'));

    const badAudit = auditProjectFiles([
      {
        path: 'index.html',
        language: 'html',
        content: '<!DOCTYPE html><html><body><script>function broken() { if (true) { return 1; </script></body></html>',
      },
    ]);
    assert.strictEqual(badAudit.clean, false);
    assert.ok(badAudit.warnings.some((w) => w.includes('inline-script #1')));

    const goodAudit = auditProjectFiles([
      {
        path: 'index.html',
        language: 'html',
        content: '<!DOCTYPE html><html><body><script>function ok() { return 1; }</script></body></html>',
      },
    ]);
    assert.strictEqual(goodAudit.clean, true);
  });

  it('should compute deterministic reproducibility checksums and honest non-fabricated 7-metric deltas in Bilimora Core', async () => {
    const {
      computeReproChecksum,
      deriveSevenCognitiveMetrics,
      computeComparableDeltas,
      buildRealEvolutionWeakZoneHint,
    } = await import('../src/utils/bilimoraCoreStore.ts');

    const h1 = computeReproChecksum({
      scenarioId: 'newton_second_law',
      hypothesis: 'Acceleration scales linearly with force',
      method: 'Discovery Lab',
      parameters: { mass: 4, force: 12 },
      formula: 'a = F / m',
      resultSummary: 'strong',
    });
    const h2 = computeReproChecksum({
      scenarioId: 'newton_second_law',
      hypothesis: 'Acceleration scales linearly with force',
      method: 'Discovery Lab',
      parameters: { force: 12, mass: 4 },
      formula: 'a = F / m',
      resultSummary: 'strong',
    });
    const h3 = computeReproChecksum({
      scenarioId: 'newton_second_law',
      hypothesis: 'Acceleration scales linearly with force',
      method: 'Discovery Lab',
      parameters: { force: 20, mass: 4 },
      formula: 'a = F / m',
      resultSummary: 'strong',
    });
    assert.strictEqual(h1, h2);
    assert.notStrictEqual(h1, h3);
    assert.ok(h1.startsWith('FNV-'));

    // No evidence -> strictly null (never fake scores)
    const emptyMetrics = deriveSevenCognitiveMetrics(
      [
        {
          id: 'logical',
          nameRu: 'Логическое',
          nameEn: 'Logical',
          level: 50,
          tasksAttempted: 0,
          tasksMastered: 0,
          lastPracticedAt: null,
          keyStrategies: [],
          evidenceCount: 0,
        },
      ],
      [
        {
          id: 'memory',
          nameRu: 'Память',
          nameEn: 'Memory',
          score: 50,
          trend: 'stable',
          history: [],
          scientificNote: '',
        },
      ]
    );
    assert.strictEqual(emptyMetrics.logical, null);
    assert.strictEqual(emptyMetrics.working_memory, null);

    // Real evidence -> exact mapping + delta math
    const current = deriveSevenCognitiveMetrics(
      [
        {
          id: 'systems',
          nameRu: 'Системное',
          nameEn: 'Systems',
          level: 60,
          tasksAttempted: 3,
          tasksMastered: 2,
          lastPracticedAt: '2026-12-20',
          keyStrategies: [],
          evidenceCount: 3,
        },
      ],
      [
        {
          id: 'logic',
          nameRu: 'Логика',
          nameEn: 'Logic',
          score: 59,
          trend: 'rising',
          history: [{ date: '2026-12-20', score: 59, taskType: 'transfer' }],
          scientificNote: '',
        },
      ]
    );
    assert.strictEqual(current.logical, 59);
    assert.strictEqual(current.systems, 60);

    const deltas = computeComparableDeltas(
      {
        id: 'b1',
        createdAt: '2026-12-01',
        label: 'Pre',
        sampleNote: '',
        metrics: {
          logical: 50,
          abstract: null,
          spatial: null,
          working_memory: null,
          attention: null,
          critical: null,
          systems: 50,
        },
      },
      current
    );
    assert.strictEqual(deltas.logical, 18);
    assert.strictEqual(deltas.systems, 20);
    assert.strictEqual(deltas.abstract, null);

    const hint = buildRealEvolutionWeakZoneHint(
      [
        {
          id: 'spatial',
          nameRu: 'Пространственное',
          nameEn: 'Spatial',
          level: 42,
          tasksAttempted: 2,
          tasksMastered: 0,
          lastPracticedAt: '2026-12-20',
          keyStrategies: [],
          evidenceCount: 2,
        },
      ],
      undefined
    );
    assert.ok(hint?.sourceSignal.includes('spatial: 42/100'));
  });
});

describe('Archi 3D vs Text-to-Illustration Intent Routing', () => {
  it('routes narrative/illustration requests like Newton apple to illustration instead of 3D drop towers', () => {
    assert.strictEqual(
      shouldRoutePromptToIllustration('ПОКАЖИ КАК НА НЬЮТОНА УПАЛО ЯБЛОКО', 'ru'),
      true
    );
    assert.strictEqual(
      buildDeterministicArchi3DExperiment('ПОКАЖИ КАК НА НЬЮТОНА УПАЛО ЯБЛОКО', 'ru'),
      null
    );
    assert.strictEqual(
      shouldRoutePromptToIllustration('Нарисуй призму и радугу', 'ru'),
      true
    );
    assert.strictEqual(
      shouldRoutePromptToIllustration('Иллюстрация вулкана в разрезе', 'ru'),
      true
    );
    assert.strictEqual(
      shouldRoutePromptToIllustration('Draw Newton under an apple tree', 'en'),
      true
    );
  });

  it('keeps quantitative physics, astronomy, optics, and chemistry prompts on 3D simulations', () => {
    assert.strictEqual(
      shouldRoutePromptToIllustration('Насколько далеко Солнце от Земли?', 'ru'),
      false
    );
    assert.strictEqual(
      shouldRoutePromptToIllustration('Покажи 3D модель атома золота (Au)', 'ru'),
      false
    );
    assert.strictEqual(
      shouldRoutePromptToIllustration('Свободное падение на Луне и на Земле с 20 метров', 'ru'),
      false
    );
    assert.ok(
      buildDeterministicArchi3DExperiment('Свободное падение на Луне и на Земле с 20 метров', 'ru')
    );
  });

  it('sanitizes generated SVG illustrations safely while injecting default xmlns and viewBox', () => {
    const dirty = '```svg\n<svg><script>alert(1)</script><rect width="100" height="100" onclick="evil()" fill="#10b981"/><circle cx="50" cy="50" r="30" fill="#ef4444"/><path d="M10 10 L90 90"/></svg>\n```';
    const clean = sanitizeGeneratedSvg(dirty, 1280, 720);
    assert.ok(clean);
    assert.ok(clean.includes('xmlns="http://www.w3.org/2000/svg"'));
    assert.ok(clean.includes('viewBox="0 0 1280 720"'));
    assert.ok(!clean.includes('<script'));
    assert.ok(!clean.includes('onclick'));
  });
});


