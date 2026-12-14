import type {
  MentalSimulationScenario,
  MentalSimulationHypothesis,
  MentalSimulationEvaluation,
  SimulationDataPoint,
} from '../../src/types.ts';
import { ThinkingLevel } from '@google/genai';
import { generateContentWithTextFallback, getSharedAIClient, safeJsonParse } from './aiClient.ts';
import { executeGeminiWithResilience } from '../geminiResilience.ts';
import { ARCHI_IDENTITY_BLOCK } from '../geminiService.ts';

export const MENTAL_SIMULATION_SCENARIOS: MentalSimulationScenario[] = [
  {
    id: 'pendulum_period',
    title: 'Период математического маятника',
    domain: 'physics',
    description: 'Исследование факторов, влияющих на время одного полного колебания маятника.',
    coreQuestion: 'От каких параметров (длина L, масса m, ускорение g) зависит период T и какова точная математическая зависимость?',
    parameters: [
      { name: 'length', label: 'Длина нити (L)', unit: 'м', min: 0.25, max: 16, step: 0.25, defaultValue: 1.0 },
      { name: 'mass', label: 'Масса груза (m)', unit: 'кг', min: 0.1, max: 10, step: 0.5, defaultValue: 1.0 },
      { name: 'gravity', label: 'Ускорение свободного падения (g)', unit: 'м/с²', min: 1.62, max: 24.79, step: 0.1, defaultValue: 9.81 },
    ],
    sampleObservations: [
      { inputs: { length: 1, mass: 0.5, gravity: 9.81 }, outputs: { periodSeconds: 2.006 } },
      { inputs: { length: 1, mass: 5.0, gravity: 9.81 }, outputs: { periodSeconds: 2.006 } },
      { inputs: { length: 4, mass: 1.0, gravity: 9.81 }, outputs: { periodSeconds: 4.012 } },
      { inputs: { length: 9, mass: 1.0, gravity: 9.81 }, outputs: { periodSeconds: 6.019 } },
      { inputs: { length: 16, mass: 1.0, gravity: 9.81 }, outputs: { periodSeconds: 8.025 } },
    ],
    targetPatternHint: 'Обратите внимание: изменение массы не меняет период. При увеличении длины в 4 раза период увеличивается в 2 раза; при увеличении длины в 9 раз — в 3 раза.',
    canonicalFormula: 'T = 2\\pi \\sqrt{\\frac{L}{g}}',
    boundaryConditions: [
      'Модель справедлива для малых колебаний (θ₀ ≤ 15°), где sin(θ) ≈ θ',
      'При L -> 0 период T -> 0',
      'При g -> 0 (невесомость) период T -> infinity (маятник не колеблется)',
      'Масса m отсутствует в уравнении движения',
    ],
  },
  {
    id: 'kepler_third_law',
    title: 'Третий закон Кеплера: гармония планетных орбит',
    domain: 'physics',
    description: 'Определение математической связи между периодом обращения планеты и радиусом её орбиты (единицы: a в а.е., M в M☉, T в земных годах).',
    coreQuestion: 'Как период обращения T связан с большой полуосью орбиты a и массой звезды M, если орбиты близки к круговым?',
    parameters: [
      { name: 'semiMajorAxis', label: 'Большая полуось (a)', unit: 'а.е.', min: 0.2, max: 40, step: 0.1, defaultValue: 1.0 },
      { name: 'starMass', label: 'Масса звезды (M)', unit: 'M☉', min: 0.5, max: 3.0, step: 0.1, defaultValue: 1.0 },
    ],
    sampleObservations: [
      { inputs: { semiMajorAxis: 1.0, starMass: 1.0 }, outputs: { periodYears: 1.0, a_cubed: 1.0, T_squared: 1.0 } },
      { inputs: { semiMajorAxis: 4.0, starMass: 1.0 }, outputs: { periodYears: 8.0, a_cubed: 64.0, T_squared: 64.0 } },
      { inputs: { semiMajorAxis: 9.0, starMass: 1.0 }, outputs: { periodYears: 27.0, a_cubed: 729.0, T_squared: 729.0 } },
      { inputs: { semiMajorAxis: 4.0, starMass: 4.0 }, outputs: { periodYears: 4.0, a_cubed: 64.0, T_squared: 16.0 } },
      { inputs: { semiMajorAxis: 16.0, starMass: 1.0 }, outputs: { periodYears: 64.0, a_cubed: 4096.0, T_squared: 4096.0 } },
    ],
    targetPatternHint: 'Сравните значения T² и a³ при M = 1 M☉, а также посмотрите на строку с M = 4 M☉. Как масса звезды меняет отношение a³/T²?',
    canonicalFormula: '\\frac{T^2}{a^3} = \\frac{1}{M_{\\odot}\\text{ ед.}} \\;\\Longleftrightarrow\\; \\frac{T^2}{a^3} = \\frac{4\\pi^2}{G(M_1 + M_2)}',
    boundaryConditions: [
      'При a -> 0 период T -> 0',
      'В солнечных единицах (а.е., годы, M☉): T² = a³ / M; в системе СИ: T² / a³ = 4π² / (G(M₁ + M₂))',
    ],
  },
  {
    id: 'gauss_summation',
    title: 'Вывод формулы суммы первых n натуральных чисел',
    domain: 'mathematics',
    description: 'Самостоятельное открытие метода Гаусса для суммирования арифметической прогрессии.',
    coreQuestion: 'Какова формула для суммы 1 + 2 + 3 + ... + n без последовательного сложения каждого числа?',
    parameters: [
      { name: 'n', label: 'Количество слагаемых (n)', min: 1, max: 100, step: 1, defaultValue: 10 },
    ],
    sampleObservations: [
      { inputs: { n: 1 }, outputs: { sum: 1 } },
      { inputs: { n: 2 }, outputs: { sum: 3 } },
      { inputs: { n: 3 }, outputs: { sum: 6 } },
      { inputs: { n: 4 }, outputs: { sum: 10 } },
      { inputs: { n: 5 }, outputs: { sum: 15 } },
      { inputs: { n: 10 }, outputs: { sum: 55 } },
      { inputs: { n: 100 }, outputs: { sum: 5050 } },
    ],
    targetPatternHint: 'Попробуйте сгруппировать первое и последнее число: (1 + n). Затем второе и предпоследнее: (2 + n - 1). Чему равна каждая пара и сколько всего таких пар?',
    canonicalFormula: 'S_n = \\frac{n(n + 1)}{2}',
    boundaryConditions: [
      'Для n = 1: S_1 = 1(2)/2 = 1',
      'Для n = 0: S_0 = 0',
      'Индукционный переход: S_{n+1} = S_n + (n + 1)',
    ],
  },
  {
    id: 'ideal_gas_law',
    title: 'Закон идеального газа (Уравнение Менделеева — Клапейрона)',
    domain: 'physics',
    description: 'Исследование термодинамического состояния газа при изменении давления, объёма и температуры.',
    coreQuestion: 'Как связаны P, V, T и количество молей ню при тепловом равновесии?',
    parameters: [
      { name: 'volume', label: 'Объём (V)', unit: 'м³', min: 0.01, max: 2.0, step: 0.01, defaultValue: 0.1 },
      { name: 'temperature', label: 'Температура (T)', unit: 'К', min: 100, max: 1000, step: 10, defaultValue: 300 },
      { name: 'moles', label: 'Количество вещества (nu)', unit: 'моль', min: 1, max: 100, step: 1, defaultValue: 10 },
    ],
    sampleObservations: [
      { inputs: { volume: 0.1, temperature: 300, moles: 10 }, outputs: { pressure_kPa: 249.4 } },
      { inputs: { volume: 0.05, temperature: 300, moles: 10 }, outputs: { pressure_kPa: 498.8 } },
      { inputs: { volume: 0.1, temperature: 600, moles: 10 }, outputs: { pressure_kPa: 498.8 } },
    ],
    targetPatternHint: 'При постоянной температуре уменьшение объёма в 2 раза удваивает давление (PV = const). При увеличении температуры давление растёт прямо пропорционально.',
    canonicalFormula: 'P \\cdot V = \\nu \\cdot R \\cdot T',
    boundaryConditions: [
      'При T -> 0 К (абсолютный ноль) давление стремится к нулю (в рамках модели идеального газа без конденсации)',
      'При V -> 0 давление растёт обратно пропорционально объёму (P -> infinity)',
    ],
  },
  {
    id: 'binary_search_steps',
    title: 'Анализ сложности бинарного поиска',
    domain: 'algorithms',
    description: 'Поиск математической закономерности максимального числа шагов при делении отсортированного массива пополам.',
    coreQuestion: 'Сколько сравнений k в худшем случае требуется алгоритму бинарного поиска для нахождения элемента в массиве размера N?',
    parameters: [
      { name: 'arraySize', label: 'Размер массива (N)', min: 1, max: 1048576, step: 1, defaultValue: 16 },
    ],
    sampleObservations: [
      { inputs: { arraySize: 1 }, outputs: { maxSteps: 1 } },
      { inputs: { arraySize: 2 }, outputs: { maxSteps: 2 } },
      { inputs: { arraySize: 4 }, outputs: { maxSteps: 3 } },
      { inputs: { arraySize: 8 }, outputs: { maxSteps: 4 } },
      { inputs: { arraySize: 16 }, outputs: { maxSteps: 5 } },
      { inputs: { arraySize: 1024 }, outputs: { maxSteps: 11 } },
      { inputs: { arraySize: 1000000 }, outputs: { maxSteps: 20 } },
    ],
    targetPatternHint: 'Каждый шаг сокращает диапазон вдвое: N / 2^k <= 1. Какая математическая функция выражает k через N?',
    canonicalFormula: 'k = \\lfloor \\log_2(N) \\rfloor + 1',
    boundaryConditions: [
      'При N = 1 требуется ровно 1 проверка',
      'Удвоение размера N увеличивает количество шагов ровно на 1',
    ],
  },
  {
    id: 'feedback_loop_stability',
    title: 'Системная динамика: запаздывание в контуре обратной связи',
    domain: 'systems',
    description: 'Моделирование устойчивости системы с отрицательной обратной связью при наличии времени задержки реакции.',
    coreQuestion: 'Почему система начинает раскачиваться (колебаться), если время реакции регулятора превышает критический порог?',
    parameters: [
      { name: 'feedbackGain', label: 'Коэффициент усиления (K)', min: 0.1, max: 5.0, step: 0.1, defaultValue: 1.0 },
      { name: 'delayTime', label: 'Задержка обратной связи (tau)', unit: 'сек', min: 0.0, max: 4.0, step: 0.2, defaultValue: 0.5 },
    ],
    sampleObservations: [
      { inputs: { feedbackGain: 1.0, delayTime: 0.0 }, outputs: { systemBehavior: 'Монотонное затухание (устойчиво)', maxOvershootPercent: 0 } },
      { inputs: { feedbackGain: 1.0, delayTime: 0.5 }, outputs: { systemBehavior: 'Затухающие колебания (устойчиво)', maxOvershootPercent: 18 } },
      { inputs: { feedbackGain: 2.0, delayTime: 1.5 }, outputs: { systemBehavior: 'Незатухающие колебания (граница устойчивости)', maxOvershootPercent: 65 } },
      { inputs: { feedbackGain: 3.0, delayTime: 2.5 }, outputs: { systemBehavior: 'Расходящиеся автоколебания (неустойчиво)', maxOvershootPercent: 100 } },
    ],
    targetPatternHint: 'Задержка превращает отрицательную обратную связь в положительную, если сигнал коррекции приходит в противофазе к возмущению.',
    canonicalFormula: '\\text{Критерий устойчивости Найквиста / Рауса для контура первого порядка: } K \\cdot \\tau < \\frac{\\pi}{2}',
    boundaryConditions: [
      'При tau = 0 (мгновенная реакция) и K > 0 система первого порядка устойчива',
      'Увеличение произведения K · tau уменьшает запас устойчивости по фазе; критический порог π/2 ≈ 1.57',
    ],
  },
];

function finiteOr(raw: unknown, fallback: number, min: number, max: number): number {
  const num = typeof raw === 'number' ? raw : Number(raw);
  if (!Number.isFinite(num)) return fallback;
  return Math.min(max, Math.max(min, num));
}

export function getMentalSimulationScenario(scenarioId: string): MentalSimulationScenario | undefined {
  return MENTAL_SIMULATION_SCENARIOS.find((s) => s.id === scenarioId);
}

export function executeSimulationScenarioRun(
  scenarioId: string,
  inputs: Record<string, number>
): SimulationDataPoint {
  const scenario = getMentalSimulationScenario(scenarioId);
  if (!scenario) {
    throw new Error(`Scenario not found: ${scenarioId}`);
  }

  const out: Record<string, number | string> = {};
  const normalizedInputs: Record<string, number> = {};

  if (scenarioId === 'pendulum_period') {
    const L = finiteOr(inputs.length, 1.0, 0.01, 10000);
    const m = finiteOr(inputs.mass, 1.0, 0.01, 10000);
    const g = finiteOr(inputs.gravity, 9.81, 0.1, 1000);
    normalizedInputs.length = L;
    normalizedInputs.mass = m;
    normalizedInputs.gravity = g;
    const period = 2 * Math.PI * Math.sqrt(L / g);
    out.periodSeconds = Math.round(period * 1000) / 1000;
  } else if (scenarioId === 'kepler_third_law') {
    const a = finiteOr(inputs.semiMajorAxis, 1.0, 0.01, 1000);
    const M = finiteOr(inputs.starMass, 1.0, 0.05, 100);
    normalizedInputs.semiMajorAxis = a;
    normalizedInputs.starMass = M;
    const T = Math.sqrt(Math.pow(a, 3) / M);
    out.periodYears = Math.round(T * 1000) / 1000;
    out.a_cubed = Math.round(Math.pow(a, 3) * 1000) / 1000;
    out.T_squared = Math.round(Math.pow(T, 2) * 1000) / 1000;
  } else if (scenarioId === 'gauss_summation') {
    const n = Math.floor(finiteOr(inputs.n, 10, 0, 1_000_000));
    normalizedInputs.n = n;
    out.sum = (n * (n + 1)) / 2;
  } else if (scenarioId === 'ideal_gas_law') {
    const V = finiteOr(inputs.volume, 0.1, 0.001, 1000);
    const T = finiteOr(inputs.temperature, 300, 1, 100000);
    const nu = finiteOr(inputs.moles, 10, 0.01, 100000);
    normalizedInputs.volume = V;
    normalizedInputs.temperature = T;
    normalizedInputs.moles = nu;
    const R = 8.314;
    const P = (nu * R * T) / V; // Pa
    out.pressure_kPa = Math.round((P / 1000) * 10) / 10;
  } else if (scenarioId === 'binary_search_steps') {
    const N = Math.floor(finiteOr(inputs.arraySize, 16, 1, 1_000_000_000));
    normalizedInputs.arraySize = N;
    out.maxSteps = Math.floor(Math.log2(N)) + 1;
  } else if (scenarioId === 'feedback_loop_stability') {
    const K = finiteOr(inputs.feedbackGain, 1.0, 0, 20);
    const tau = finiteOr(inputs.delayTime, 0.5, 0, 60);
    normalizedInputs.feedbackGain = K;
    normalizedInputs.delayTime = tau;
    const product = K * tau;
    if (product === 0) {
      out.systemBehavior = 'Апериодическое затухание без перерегулирования (устойчиво)';
      out.maxOvershootPercent = 0;
    } else if (product < 0.8) {
      out.systemBehavior = 'Монотонное затухание (устойчиво)';
      out.maxOvershootPercent = Math.round(product * 20);
    } else if (product < Math.PI / 2) {
      out.systemBehavior = 'Затухающие колебания (устойчиво)';
      out.maxOvershootPercent = Math.round(18 + (product - 0.8) * 50);
    } else if (product <= 1.8) {
      out.systemBehavior = 'Незатухающие колебания (граница устойчивости)';
      out.maxOvershootPercent = 70;
    } else {
      out.systemBehavior = 'Расходящиеся автоколебания (неустойчиво)';
      out.maxOvershootPercent = 100;
    }
  }

  return { inputs: normalizedInputs, outputs: out };
}

/**
 * Evaluates the student's independent hypothesis, pattern observation, and formula derivation.
 * Adheres strictly to HUMAN FIRST: never reveals canonical formula prematurely on failed attempts.
 */
export async function evaluateMentalSimulationHypothesis(
  hypothesis: MentalSimulationHypothesis
): Promise<MentalSimulationEvaluation> {
  const scenario = getMentalSimulationScenario(hypothesis.scenarioId);
  if (!scenario) {
    throw new Error(`Scenario not found: ${hypothesis.scenarioId}`);
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return evaluateOfflineSimulationHypothesis(scenario, hypothesis);
  }

  const ai = getSharedAIClient();
  const systemInstruction = `${ARCHI_IDENTITY_BLOCK}

РЕЖИМ: Оценка Ментального Моделирования и Самостоятельного Вывода Формул (Mental Simulation Engine).

ФИЛОСОФИЯ HUMAN FIRST. AI SECOND:
Ученик провёл мысленный эксперимент, собрал наблюдения и сформулировал собственную гипотезу и формулу.
Твоя задача — объективно оценить:
1. Понял ли ученик инвариант и физическую/математическую суть?
2. Насколько точна выведенная им формула?
3. Проверил ли он граничные условия?
4. КРИТИЧЕСКИ ВАЖНО: НИКОГДА не пиши правильную каноническую формулу в feedback или socraticNextPrompt, если patternRecognitionPassed=false или formulaDerivationQuality="needs_revision". Покажи конкретный контрпример из таблицы наблюдений и задай наводящий Сократовский вопрос!

Отвечай строго валидным JSON-объектом без лишних символов и без markdown-блоков:
{
  "hypothesisSoundnessScore": number (0..100),
  "patternRecognitionPassed": boolean,
  "formulaDerivationQuality": "exact" | "proportional_correct" | "heuristic" | "needs_revision",
  "boundaryChecksPassed": boolean,
  "feedback": string[],
  "socraticNextPrompt": string,
  "modalityImpact": { "modality": "abstract" | "critical" | "logical" | "spatial" | "systems", "delta": number }
}`;

  const prompt = `СЦЕНАРИЙ МОДЕЛИРОВАНИЯ:
Название: ${scenario.title}
Вопрос: ${scenario.coreQuestion}
Канонический закон (для твоей внутренней сверки, НЕ раскрывай при ошибке): ${scenario.canonicalFormula}
Граничные условия: ${scenario.boundaryConditions.join('; ')}

ОТВЕТ УЧЕНИКА:
Гипотеза ученика: "${hypothesis.studentHypothesis}"
Выведенная формула: "${hypothesis.derivedFormulaCandidate || 'Не указана'}"
Ход рассуждений: "${hypothesis.reasoningTrace}"

Проанализируй ответ ученика и сформируй структурированную оценку в формате JSON.`;

  try {
    const response = await executeGeminiWithResilience(
      () =>
        generateContentWithTextFallback({
          ai,
          contents: [{ role: 'user', parts: [{ text: prompt }] }],
          config: {
            systemInstruction,
            responseMimeType: 'application/json',
            thinkingConfig: {
              thinkingLevel: ThinkingLevel.LOW,
            },
          },
          primaryTimeoutMs: 14_000,
          operationName: 'EvaluateMentalSimulation',
        }),
      {
        operationName: 'EvaluateMentalSimulation',
        timeoutMs: 30000,
        maxRetries: 1,
      }
    );

    const parsed = safeJsonParse<any>(response.text || '');
    if (parsed && typeof parsed.hypothesisSoundnessScore === 'number') {
      const patternPassed = Boolean(parsed.patternRecognitionPassed);
      const validModalities = new Set(['abstract', 'critical', 'logical', 'spatial', 'systems']);
      const rawModality = String(parsed.modalityImpact?.modality || '').toLowerCase();
      const modality = (validModalities.has(rawModality) ? rawModality : 'abstract') as
        | 'abstract'
        | 'critical'
        | 'logical'
        | 'spatial'
        | 'systems';
      return {
        scenarioId: scenario.id,
        hypothesisSoundnessScore: Math.min(100, Math.max(0, Math.round(parsed.hypothesisSoundnessScore))),
        patternRecognitionPassed: patternPassed,
        formulaDerivationQuality: parsed.formulaDerivationQuality || (patternPassed ? 'heuristic' : 'needs_revision'),
        boundaryChecksPassed: Boolean(parsed.boundaryChecksPassed),
        feedback: Array.isArray(parsed.feedback) && parsed.feedback.length > 0
          ? parsed.feedback.map(String)
          : ['Гипотеза проанализирована.'],
        socraticNextPrompt: parsed.socraticNextPrompt || 'Проверьте граничный случай при изменении ведущего параметра в 4 раза.',
        modalityImpact: {
          modality,
          delta: Math.max(1, Math.min(10, Number(parsed.modalityImpact?.delta) || (patternPassed ? 6 : 2))),
        },
      };
    }
  } catch (err) {
    console.warn('[MentalSimulation] Gemini evaluation error, using offline heuristic:', err);
  }

  return evaluateOfflineSimulationHypothesis(scenario, hypothesis);
}

function isLowSubstanceOrGibberish(text: string): boolean {
  const cleaned = text.trim();
  if (cleaned.length < 10) return true;
  // Detect repeated character spam like "aaaaaaaaaaaaaaa"
  if (/(.)\1{6,}/.test(cleaned)) return true;
  // Require at least 2 distinct words or a mathematical expression with operator
  const tokens = cleaned.split(/[\s,;:.!?()=*/+\-^]+/).filter((t) => t.length >= 2);
  const uniqueTokens = new Set(tokens);
  if (uniqueTokens.size < 2 && !/[=/*^√]/.test(cleaned)) return true;
  return false;
}

export function evaluateOfflineSimulationHypothesis(
  scenario: MentalSimulationScenario,
  hypothesis: MentalSimulationHypothesis
): MentalSimulationEvaluation {
  const combined = `${hypothesis.studentHypothesis} ${hypothesis.derivedFormulaCandidate || ''} ${hypothesis.reasoningTrace}`.trim();
  const hypLower = combined.toLowerCase();
  const formulaLower = (hypothesis.derivedFormulaCandidate || hypothesis.studentHypothesis).toLowerCase().replace(/\s+/g, '');

  const feedback: string[] = [];
  let score = 20; // Baseline credit strictly for submitting an attempt, NOT a passing grade
  let patternPassed = false;
  let formulaQuality: 'exact' | 'proportional_correct' | 'heuristic' | 'needs_revision' = 'needs_revision';
  let boundaryPassed = false;
  let nextPrompt = 'Сравните две строки в таблице наблюдений, где меняется ровно один параметр. Как именно меняется результат?';

  if (isLowSubstanceOrGibberish(combined)) {
    return {
      scenarioId: scenario.id,
      hypothesisSoundnessScore: 15,
      patternRecognitionPassed: false,
      formulaDerivationQuality: 'needs_revision',
      boundaryChecksPassed: false,
      feedback: [
        'Формулировка слишком короткая или не содержит проверяемой зависимости между параметрами.',
        'Опишите, какой параметр вы изменяли в таблице наблюдений и во сколько раз изменился результат.',
      ],
      socraticNextPrompt: nextPrompt,
      modalityImpact: {
        modality: scenario.domain === 'systems' ? 'systems' : scenario.domain === 'algorithms' ? 'logical' : 'abstract',
        delta: 1,
      },
    };
  }

  if (scenario.id === 'pendulum_period') {
    const notedMassIndependent =
      hypLower.includes('масс') &&
      (hypLower.includes('не влия') || hypLower.includes('не завис') || hypLower.includes('не меня') || hypLower.includes('не играет роли'));
    const falselyClaimsMassDependent =
      hypLower.includes('масс') && !notedMassIndependent &&
      (hypLower.includes('зависит от масс') || hypLower.includes('увеличив') || formulaLower.includes('*m') || formulaLower.includes('m*'));
    const notedRoot =
      hypLower.includes('корен') ||
      hypLower.includes('sqrt') ||
      hypLower.includes('^(1/2)') ||
      hypLower.includes('^0.5') ||
      (hypLower.includes('в 4') && hypLower.includes('в 2'));
    const notedGravityInverse = hypLower.includes('g') && (hypLower.includes('/g') || hypLower.includes('обратн'));
    const exactFormula =
      (formulaLower.includes('2pi') || formulaLower.includes('2*pi') || formulaLower.includes('2\\pi')) &&
      (formulaLower.includes('sqrt(l/g)') || formulaLower.includes('\\sqrt{\\frac{l}{g}}') || formulaLower.includes('(l/g)'));

    if (falselyClaimsMassDependent) {
      score = 25;
      patternPassed = false;
      formulaQuality = 'needs_revision';
      feedback.push('Обнаружено противоречие с данными таблицы: вы предположили зависимость периода от массы m.');
      feedback.push('Сравните первые две строки таблицы наблюдений (m = 0.5 кг и m = 5.0 кг при L = 1 м): период остался 2.006 с.');
      nextPrompt = 'Почему при увеличении массы груза в 10 раз период не изменился? Какая величина сокращается во втором законе Ньютона (mg vs ma)?';
    } else {
      if (notedMassIndependent) {
        feedback.push('Верно подмечено: масса груза не влияет на период колебаний математического маятника.');
        score += 20;
      }
      if (notedRoot) {
        feedback.push('Верно определена корневая зависимость периода от длины нити (T пропорционально sqrt(L)).');
        patternPassed = true;
        score += 30;
        formulaQuality = notedGravityInverse ? 'proportional_correct' : 'heuristic';
      }
      if (exactFormula) {
        feedback.push('Точная формула с коэффициентом 2π и отношением L/g выведена корректно.');
        formulaQuality = 'exact';
        patternPassed = true;
        score += 20;
      }
      boundaryPassed = hypLower.includes('0') || hypLower.includes('нол') || hypLower.includes('невесом') || hypLower.includes('малы');
      if (boundaryPassed) score += 10;
      if (!patternPassed) {
        feedback.push('Зависимость периода от длины L пока не выявлена: сравните строки L=1, L=4 и L=9.');
        nextPrompt = 'Длина выросла в 4 раза (с 1 до 4 м), а период вырос с 2.006 с до 4.012 с — во сколько раз это? Какая математическая функция превращает 4 в 2, а 9 в 3?';
      } else {
        nextPrompt = 'Что произойдёт с периодом маятника на Луне, где ускорение свободного падения g в 6 раз меньше земного?';
      }
    }
  } else if (scenario.id === 'kepler_third_law') {
    const notedSquareCube =
      (hypLower.includes('квадрат') && hypLower.includes('куб')) ||
      formulaLower.includes('t^2') ||
      formulaLower.includes('a^3') ||
      formulaLower.includes('a^(3/2)');
    const notedMassRelation = hypLower.includes('масс') && (hypLower.includes('обратн') || formulaLower.includes('/m'));
    if (notedSquareCube) {
      feedback.push('Верно выявлено степенное соотношение: квадрат периода пропорционален кубу большой полуоси (T² ~ a³).');
      patternPassed = true;
      score += 45;
      formulaQuality = notedMassRelation || formulaLower.includes('t^2=a^3') ? 'exact' : 'proportional_correct';
      if (notedMassRelation) score += 20;
    } else {
      feedback.push('Зависимость T от a пока не доведена до степенного закона. Возведите T в квадрат и a в куб для a = 4 и a = 9.');
    }
    boundaryPassed = hypLower.includes('0') || hypLower.includes('масс') || hypLower.includes('инвариант');
    if (boundaryPassed) score += 15;
    nextPrompt = patternPassed
      ? 'Если масса звезды вырастет в 4 раза при том же радиусе орбиты, как изменится период обращения?'
      : 'Посмотрите на столбец T_squared и a_cubed при M = 1: почему числа совпадают при a = 1, 4, 9, 16?';
  } else if (scenario.id === 'gauss_summation') {
    const notedPairs = hypLower.includes('пар') || hypLower.includes('групп') || hypLower.includes('конц') || hypLower.includes('симметр');
    const notedFormula = formulaLower.includes('n*(n+1)/2') || formulaLower.includes('n(n+1)/2') || formulaLower.includes('(n^2+n)/2');
    if (notedPairs) {
      feedback.push('Отлично: вы использовали метод парного объединения противоположных слагаемых (1 + n).');
      score += 30;
      patternPassed = true;
      formulaQuality = 'proportional_correct';
    }
    if (notedFormula) {
      feedback.push('Точная замкнутая формула Гаусса n(n+1)/2 подтверждена.');
      formulaQuality = 'exact';
      patternPassed = true;
      score += 35;
    }
    if (!patternPassed) {
      feedback.push('Попробуйте сложить сумму S с самой собой в обратном порядке: (1 + n) + (2 + n - 1) + ...');
    }
    boundaryPassed = hypLower.includes('n=1') || hypLower.includes('индукц') || hypLower.includes('чёт');
    if (boundaryPassed) score += 15;
    nextPrompt = patternPassed
      ? 'Как применить этот же приём пар к сумме нечётных чисел: 1 + 3 + 5 + ... + (2n - 1)?'
      : 'Сколько слагаемых в паре (1 + n) и сколько таких пар получается из n чисел?';
  } else if (scenario.id === 'ideal_gas_law') {
    const notedPV =
      (hypLower.includes('обратн') && hypLower.includes('объём')) ||
      (hypLower.includes('уменьш') && hypLower.includes('удв')) ||
      formulaLower.includes('p*v') ||
      formulaLower.includes('pv');
    const notedT = hypLower.includes('температур') && (hypLower.includes('прямо') || hypLower.includes('пропорц') || formulaLower.includes('*t') || formulaLower.includes('rt'));
    const hasEquation = formulaLower.includes('pv=') && formulaLower.includes('t');
    if (notedPV) {
      feedback.push('Верно: при постоянной температуре давление обратно пропорционально объёму (PV = const).');
      score += 25;
      patternPassed = true;
      formulaQuality = 'proportional_correct';
    }
    if (notedT) {
      feedback.push('Верно: давление растёт прямо пропорционально абсолютной температуре T.');
      score += 25;
      patternPassed = true;
    }
    if (hasEquation) {
      feedback.push('Уравнение состояния P·V = ν·R·T сформулировано корректно.');
      formulaQuality = 'exact';
      score += 20;
    }
    if (!patternPassed) {
      feedback.push('Сравните 1-ю и 2-ю строки таблицы (объём уменьшился вдвое — как изменилось давление?) и 1-ю с 3-й (температура выросла вдвое).');
    }
    boundaryPassed = hypLower.includes('абсолют') || hypLower.includes('ноль') || hypLower.includes('0') || hypLower.includes('бесконеч');
    if (boundaryPassed) score += 10;
    nextPrompt = patternPassed
      ? 'Почему в уравнении используется температура в кельвинах (К), а не в градусах Цельсия?'
      : 'Что осталось неизменным в первых двух экспериментах, если перемножить P и V?';
  } else if (scenario.id === 'binary_search_steps') {
    const notedHalving = hypLower.includes('пополам') || hypLower.includes('вдвое') || hypLower.includes('2^k') || hypLower.includes('степен');
    const notedLog = hypLower.includes('log') || hypLower.includes('логарифм');
    if (notedHalving) {
      feedback.push('Верное наблюдение: на каждом шаге область поиска сокращается вдвое, поэтому при удвоении N добавляется ровно 1 шаг.');
      score += 30;
      patternPassed = true;
      formulaQuality = 'proportional_correct';
    }
    if (notedLog) {
      feedback.push('Корректно определена логарифмическая зависимость числа сравнений от размера массива.');
      score += 35;
      patternPassed = true;
      formulaQuality = formulaLower.includes('log2') || formulaLower.includes('log_2') ? 'exact' : 'proportional_correct';
    }
    if (!patternPassed) {
      feedback.push('Посмотрите на таблицу: при N = 16 шагов 5, а при N = 1024 = 2¹⁰ шагов 11. Какая функция превращает 2¹⁰ в 10?');
    }
    boundaryPassed = hypLower.includes('n=1') || hypLower.includes('округл') || hypLower.includes('floor') || hypLower.includes('цел');
    if (boundaryPassed) score += 15;
    nextPrompt = patternPassed
      ? 'Почему при N = 1024 число шагов равно 11, а не 10? Где теряется или добавляется последняя проверка?'
      : 'Во сколько раз вырос массив между N=8 и N=16, и на сколько единиц увеличилось число шагов?';
  } else if (scenario.id === 'feedback_loop_stability') {
    const notedDelayPhase =
      (hypLower.includes('задерж') || hypLower.includes('запазд') || hypLower.includes('tau')) &&
      (hypLower.includes('фаз') || hypLower.includes('противофаз') || hypLower.includes('положительн') || hypLower.includes('раскач'));
    const notedProduct = formulaLower.includes('k*tau') || formulaLower.includes('k·tau') || hypLower.includes('усилен');
    if (notedDelayPhase) {
      feedback.push('Точно подмечен физический механизм: запаздывание меняет фазу корректирующего сигнала, превращая отрицательную обратную связь в положительную.');
      score += 35;
      patternPassed = true;
      formulaQuality = 'proportional_correct';
    }
    if (notedProduct) {
      feedback.push('Учтена совместная роль усиления K и задержки τ в потере запаса устойчивости.');
      score += 25;
      if (formulaLower.includes('pi/2') || formulaLower.includes('1.57')) {
        formulaQuality = 'exact';
        score += 10;
      }
    }
    if (!patternPassed) {
      feedback.push('Обратите внимание на строку с tau = 0.0 и строку с K = 3.0, tau = 2.5: почему регулятор «промахивается» мимо цели?');
    }
    boundaryPassed = hypLower.includes('tau=0') || hypLower.includes('мгновен') || hypLower.includes('критическ') || hypLower.includes('порог');
    if (boundaryPassed) score += 10;
    nextPrompt = patternPassed
      ? 'Как в реальном термостате или экономике уменьшить раскачку контура, если физически устранить задержку τ невозможно?'
      : 'Если сигнал об ошибке приходит с опозданием на полпериода колебаний, усиливает он отклонение или гасит его?';
  }

  return {
    scenarioId: scenario.id,
    hypothesisSoundnessScore: Math.min(100, Math.max(0, score)),
    patternRecognitionPassed: patternPassed,
    formulaDerivationQuality: formulaQuality,
    boundaryChecksPassed: boundaryPassed,
    feedback,
    socraticNextPrompt: nextPrompt,
    modalityImpact: {
      modality: scenario.domain === 'systems' ? 'systems' : scenario.domain === 'algorithms' ? 'logical' : 'abstract',
      delta: patternPassed ? Math.max(4, Math.round(score / 12)) : 2,
    },
  };
}
