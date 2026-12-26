import type {
  ThinkingModalityId,
  ThinkingModalityScore,
  CognitiveCapabilityId,
  CognitiveCapabilityMetric,
  MetacognitiveReflection,
  AmarLaboratorySpec,
} from '../../src/types.ts';
import { readJsonStore, writeJsonStore } from '../utils/atomicStore.ts';
import { recordLearningEvent, recordConfidenceCalibration } from '../cognitiveService.ts';
import { verifyStepByStepReasoning } from '../../src/math/reasoningVerifier.ts';

const THINKING_STORE_FILENAME = '.server_thinking_store.json';

export interface ThinkingModalityChallenge {
  id: string;
  modality: ThinkingModalityId;
  title: string;
  scenarioText: string;
  corePrompt: string;
  trapWarning: string;
  verificationQuestion: string;
}

export const MODALITY_CHALLENGES: ThinkingModalityChallenge[] = [
  {
    id: 'spatial_slice_cube',
    modality: 'spatial',
    title: 'Сечение куба плоскостью: максимальное число сторон',
    scenarioText: 'Представьте куб в трёхмерном пространстве. Плоскость пересекает его грани под некоторым углом.',
    corePrompt: 'Какое максимальное число сторон может иметь правильный или неправильный многоугольник, получаемый в сечении куба одной плоскостью? Обоснуйте пространственное расположение плоскости.',
    trapWarning: 'Интуитивная ловушка: считать, что раз у куба 4 вертикальные грани, сечение не может иметь больше 4 сторон.',
    verificationQuestion: 'Сколько граней куба (из 6 возможных) может пересечь одна плоскость одновременно?',
  },
  {
    id: 'spatial_tetrahedron_folding',
    modality: 'spatial',
    title: 'Мысленная сборка правильного тетраэдра из развёртки',
    scenarioText: 'Дана развёртка из четырёх равносторонних треугольников. Представьте мысленное складывание по общим рёбрам.',
    corePrompt: 'Каково взаимное расположение противоположных рёбер правильного тетраэдра (угол между скрещивающимися рёбрами)?',
    trapWarning: 'Ориентационная ловушка: путать угол между гранями (двугранный угол) и угол между скрещивающимися рёбрами.',
    verificationQuestion: 'Если спроецировать тетраэдр вдоль оси, соединяющей середины двух противоположных рёбер, какую фигуру вы увидите?',
  },
  {
    id: 'systems_predator_delay',
    modality: 'systems',
    title: 'Запаздывание в экологическом балансе (жертва-хищник)',
    scenarioText: 'Популяция зайцев резко выросла за один урожайный сезон. Популяция рысей реагирует с задержкой в 2 поколения (время взросления потомства).',
    corePrompt: 'Что произойдёт с популяцией зайцев к моменту, когда численность рысей достигнет максимума? Почему линейная экстраполяция здесь ошибочна?',
    trapWarning: 'Ловушка мгновенной реакции: ожидание, что численности хищников и жертв синхронны по фазе.',
    verificationQuestion: 'Каков фазовый сдвиг между пиком жертв и пиком хищников в классической модели Лотки-Вольтерры?',
  },
  {
    id: 'systems_rebound_effect',
    modality: 'systems',
    title: 'Парадокс Джевонса: системный эффект энергоэффективности',
    scenarioText: 'Инженеры создали паровой двигатель, потребляющий в 2 раза меньше угля на единицу работы.',
    corePrompt: 'Почему повышение эффективности потребления ресурса в открытой экономике привело к взрывному росту, а не снижению общего расхода угля?',
    trapWarning: 'Ловушка статического масштаба: неучёт того, что удешевление работы открывает новые отрасли потребления.',
    verificationQuestion: 'Какая положительная обратная связь компенсирует и превышает локальную экономию ресурса?',
  },
  {
    id: 'abstract_invariants_chessboard',
    modality: 'abstract',
    title: 'Инвариант шахматной доски с вырезанными углами',
    scenarioText: 'Из стандартной доски 8х8 вырезали два противоположных угловых поля (осталось 62 клетки). Даны 31 кость домино, каждая покрывает ровно 2 клетки.',
    corePrompt: 'Можно ли покрыть оставшиеся клетки костями домино? Обоснуйте через инвариант раскраски без перебора вариантов.',
    trapWarning: 'Ловушка количества: 31 * 2 = 62 клетки, поэтому кажется, что площади достаточно.',
    verificationQuestion: 'Какого цвета два противоположных угла доски при стандартной раскраске?',
  },
  {
    id: 'critical_selection_bias',
    modality: 'critical',
    title: 'Ошибка выжившего Абрахама Вальда',
    scenarioText: 'В 1943 году военные инженеры изучали пробоины на вернувшихся бомбардировщиках и предлагали укрепить бронёй фюзеляж и крылья, где дыр было больше всего.',
    corePrompt: 'Почему Вальд настоял на укреплении двигателей, где пробоин почти не было обнаружено? В чём заключалась критическая ошибка выборки?',
    trapWarning: 'Ловушка очевидности: укреплять то, что выглядит повреждённым.',
    verificationQuestion: 'Какова судьба самолётов, получивших повреждения двигателей?',
  },
  {
    id: 'logical_knights_knaves',
    modality: 'logical',
    title: 'Анализ утверждения о тождестве на острове рыцарей и лжецов',
    scenarioText: 'Житель А говорит: «По крайней мере один из нас (я или житель Б) — лжец».',
    corePrompt: 'Определите типы А и Б, проверив оба допущения (А — рыцарь / А — лжец) на непротиворечивость.',
    trapWarning: 'Ловушка невнимательности к связке «или» (дизъюнкция истинна, если истинен хотя бы один компонент).',
    verificationQuestion: 'Если бы А был лжецом, каким должно было быть высказывание «Хотя бы один из нас — лжец»?',
  },
  {
    id: 'analytical_dimensional_check',
    modality: 'analytical',
    title: 'Декомпозиция по размерностям без решения уравнений',
    scenarioText: 'Скорость распространения гравитационных волн на глубокой воде зависит только от ускорения свободного падения g (м/с²) и длины волны λ (м).',
    corePrompt: 'Используя только анализ размерностей, определите, пропорциональна ли скорость v величине sqrt(g·λ) или g·λ². Объясните разложение по базису длины и времени.',
    trapWarning: 'Ловушка подгонки: попытка сложить величины разной физической размерности.',
    verificationQuestion: 'Какая комбинация [м/с²] и [м] даёт итоговую размерность скорости [м/с]?',
  },
  {
    id: 'creative_two_fuses',
    modality: 'creative',
    title: 'Нестандартное измерение 45 минут с двумя неравномерными шнурами',
    scenarioText: 'Есть два верёвочных фитиля. Каждый полностью сгорает ровно за 60 минут, но горит неравномерно (нельзя просто разрезать пополам и считать половину длины за 30 минут).',
    corePrompt: 'Как с помощью зажигалки отмерить ровно 45 минут? Предложите неочевидный приём использования обоих концов фитиля.',
    trapWarning: 'Ловушка линейной симметрии: предположение, что половина длины сгорит за половину времени.',
    verificationQuestion: 'За сколько минут сгорит фитиль, если поджечь его одновременно с обоих концов?',
  },
  {
    id: 'scientific_control_experiment',
    modality: 'scientific',
    title: 'Проектирование контрольной группы в эксперименте',
    scenarioText: 'Ученик поливал цветок минеральной водой и держал его на южном окне; через 2 недели цветок вырос быстрее контрольного в тени.',
    corePrompt: 'Почему из этого эксперимента нельзя сделать вывод о пользе минеральной воды? Как перепроектировать эксперимент по принципу Ceteris Paribus?',
    trapWarning: 'Ловушка смешения переменных (Confounding): одновременное изменение воды и освещения.',
    verificationQuestion: 'Сколько независимых факторов должно отличаться между экспериментальной и контрольной группой?',
  },
  {
    id: 'metacognition_confidence_audit',
    modality: 'metacognition',
    title: 'Калибровка уверенности и проверка слепых зон',
    scenarioText: 'После решения сложной задачи на движение с переменной массой вы на 95% уверены в ответе, но не проверили размерность и предельный случай нулевой массы топлива.',
    corePrompt: 'Какие 2 обязательных вопроса к собственному решению вы встроите в свой чек-лист самопроверки, чтобы отлавливать сверхуверенность до сдачи работы?',
    trapWarning: 'Эффект Даннинга–Крюгера и иллюзия беглости: гладкость записи кажется доказательством правильности.',
    verificationQuestion: 'Что лучше выявляет скрытую ошибку: повторное перечитывание своих записей или подстановка предельного значения параметра?',
  },
];

export interface UnifiedCognitiveLoopInput {
  userId: string;
  taskTitle: string;
  modality: ThinkingModalityId;
  studentReasoning: string;
  hintsUsed: number;
  isSelfSolved: boolean;
  reflection?: MetacognitiveReflection;
}

export interface UnifiedCognitiveLoopResult {
  userId: string;
  timestamp: string;
  modalityScores: Record<ThinkingModalityId, ThinkingModalityScore>;
  capabilities: Record<CognitiveCapabilityId, CognitiveCapabilityMetric>;
  identifiedBias?: string;
  recommendedNextModality: ThinkingModalityId;
  independenceRatio: number;
  pedagogicalFeedback: string;
  calibrationNote?: string;
}

export function getDefaultModalityScores(): Record<ThinkingModalityId, ThinkingModalityScore> {
  return {
    abstract: {
      id: 'abstract',
      nameRu: 'Абстрактное мышление',
      nameEn: 'Abstract Thinking',
      level: 0,
      tasksAttempted: 0,
      tasksMastered: 0,
      lastPracticedAt: null,
      keyStrategies: ['Выделение инвариантов', 'Параметризация условий', 'Изоморфизм моделей'],
    },
    critical: {
      id: 'critical',
      nameRu: 'Критическое мышление',
      nameEn: 'Critical Thinking',
      level: 0,
      tasksAttempted: 0,
      tasksMastered: 0,
      lastPracticedAt: null,
      keyStrategies: ['Поиск контрпримеров', 'Проверка граничных условий', 'Аудит допущений'],
    },
    logical: {
      id: 'logical',
      nameRu: 'Логическое мышление',
      nameEn: 'Logical Thinking',
      level: 0,
      tasksAttempted: 0,
      tasksMastered: 0,
      lastPracticedAt: null,
      keyStrategies: ['Дедуктивные цепочки', 'Доказательство от противного', 'Инвариант цикла'],
    },
    spatial: {
      id: 'spatial',
      nameRu: 'Пространственное мышление',
      nameEn: 'Spatial Thinking',
      level: 0,
      tasksAttempted: 0,
      tasksMastered: 0,
      lastPracticedAt: null,
      keyStrategies: ['3D проекции и сечения', 'Мысленное вращение', 'Топологические развёртки'],
    },
    systems: {
      id: 'systems',
      nameRu: 'Системное мышление',
      nameEn: 'Systems Thinking',
      level: 0,
      tasksAttempted: 0,
      tasksMastered: 0,
      lastPracticedAt: null,
      keyStrategies: ['Контуры обратной связи', 'Учёт запаздываний', 'Нелинейные эффекты'],
    },
    analytical: {
      id: 'analytical',
      nameRu: 'Аналитическое мышление',
      nameEn: 'Analytical Thinking',
      level: 0,
      tasksAttempted: 0,
      tasksMastered: 0,
      lastPracticedAt: null,
      keyStrategies: ['Декомпозиция факторов', 'Анализ размерностей', 'Разделение переменных'],
    },
    creative: {
      id: 'creative',
      nameRu: 'Креативное мышление',
      nameEn: 'Creative Thinking',
      level: 0,
      tasksAttempted: 0,
      tasksMastered: 0,
      lastPracticedAt: null,
      keyStrategies: ['Переформулировка задачи', 'Поиск второго метода', 'Нестандартная симметрия'],
    },
    scientific: {
      id: 'scientific',
      nameRu: 'Научное мышление',
      nameEn: 'Scientific Thinking',
      level: 0,
      tasksAttempted: 0,
      tasksMastered: 0,
      lastPracticedAt: null,
      keyStrategies: ['Фальсифицируемость', 'Контрольный эксперимент', 'Границы применимости'],
    },
    metacognition: {
      id: 'metacognition',
      nameRu: 'Метапознание',
      nameEn: 'Metacognition',
      level: 0,
      tasksAttempted: 0,
      tasksMastered: 0,
      lastPracticedAt: null,
      keyStrategies: ['Калибровка уверенности', 'Аудит слепых зон', 'Осознанный выбор стратегии'],
    },
  };
}

export function getDefaultCapabilityMetrics(): Record<CognitiveCapabilityId, CognitiveCapabilityMetric> {
  return {
    memory: {
      id: 'memory',
      nameRu: 'Память и актуализация',
      nameEn: 'Working & Spaced Memory',
      score: 0,
      trend: 'stable',
      history: [],
      scientificNote: 'Точность воспроизведения формул и определений с интервальным повторением (SM-2 динамика).',
    },
    attention: {
      id: 'attention',
      nameRu: 'Внимание к деталям',
      nameEn: 'Selective Attention',
      score: 0,
      trend: 'stable',
      history: [],
      scientificNote: 'Способность замечать скрытые условия, размерности и граничные ограничения задачи.',
    },
    concentration: {
      id: 'concentration',
      nameRu: 'Концентрация и глубина',
      nameEn: 'Concentration Endurance',
      score: 0,
      trend: 'stable',
      history: [],
      scientificNote: 'Длина непрерывной цепочки доказательства и устойчивость к внешним отвлечениям.',
    },
    logic: {
      id: 'logic',
      nameRu: 'Логика вывода',
      nameEn: 'Logical Coherence',
      score: 0,
      trend: 'stable',
      history: [],
      scientificNote: 'Строгость переходов между шагами без недоказанных логических скачков.',
    },
    abstract_thinking: {
      id: 'abstract_thinking',
      nameRu: 'Абстрактное мышление',
      nameEn: 'Abstract Generalization',
      score: 0,
      trend: 'stable',
      history: [],
      scientificNote: 'Скорость перехода от частных примеров к общей буквенной модели.',
    },
    spatial_thinking: {
      id: 'spatial_thinking',
      nameRu: 'Пространственное воображение',
      nameEn: 'Spatial Rotation & Projection',
      score: 0,
      trend: 'stable',
      history: [],
      scientificNote: 'Точность мысленного моделирования 3D структур, сечений и ориентаций.',
    },
    critical_thinking: {
      id: 'critical_thinking',
      nameRu: 'Критическая верификация',
      nameEn: 'Critical Skepticism & Biases',
      score: 0,
      trend: 'stable',
      history: [],
      scientificNote: 'Устойчивость к ловушкам очевидности, поиск контрпримеров и проверка размерностей.',
    },
  };
}

function enrichModalityEvidence(
  raw: Record<string, ThinkingModalityScore> | undefined
): Record<ThinkingModalityId, ThinkingModalityScore> {
  const defaults = getDefaultModalityScores();
  const merged = {} as Record<ThinkingModalityId, ThinkingModalityScore>;
  for (const key of Object.keys(defaults) as ThinkingModalityId[]) {
    const existing = raw?.[key] || defaults[key];
    const evidenceCount = existing.tasksAttempted ?? 0;
    merged[key] = {
      ...defaults[key],
      ...existing,
      evidenceCount,
      isPreliminary: evidenceCount < 5,
    };
  }
  return merged;
}

export function getUserThinkingModalityScores(userId: string): Record<ThinkingModalityId, ThinkingModalityScore> {
  const all = readJsonStore<Record<string, Record<ThinkingModalityId, ThinkingModalityScore>>>(
    THINKING_STORE_FILENAME,
    {}
  );
  const merged = enrichModalityEvidence(all[userId]);
  if (!all[userId] || Object.keys(all[userId]).length < 9) {
    all[userId] = merged;
    writeJsonStore(THINKING_STORE_FILENAME, all);
  }
  return merged;
}

export function getUserCapabilityMetrics(userId: string): Record<CognitiveCapabilityId, CognitiveCapabilityMetric> {
  const capFilename = '.server_capabilities_store.json';
  const all = readJsonStore<Record<string, Record<CognitiveCapabilityId, CognitiveCapabilityMetric>>>(
    capFilename,
    {}
  );
  if (!all[userId]) {
    all[userId] = getDefaultCapabilityMetrics();
    writeJsonStore(capFilename, all);
  }
  return all[userId];
}

export function deleteThinkingAndCapabilitiesData(userId: string): void {
  const allModalities = readJsonStore<Record<string, Record<ThinkingModalityId, ThinkingModalityScore>>>(
    THINKING_STORE_FILENAME,
    {}
  );
  if (allModalities[userId]) {
    delete allModalities[userId];
    writeJsonStore(THINKING_STORE_FILENAME, allModalities);
  }

  const capFilename = '.server_capabilities_store.json';
  const allCaps = readJsonStore<Record<string, Record<CognitiveCapabilityId, CognitiveCapabilityMetric>>>(
    capFilename,
    {}
  );
  if (allCaps[userId]) {
    delete allCaps[userId];
    writeJsonStore(capFilename, allCaps);
  }
}

function modalityToCapability(modality: ThinkingModalityId): CognitiveCapabilityId {
  switch (modality) {
    case 'spatial':
      return 'spatial_thinking';
    case 'critical':
    case 'scientific':
      return 'critical_thinking';
    case 'abstract':
    case 'creative':
      return 'abstract_thinking';
    case 'logical':
      return 'logic';
    case 'analytical':
      return 'attention';
    case 'metacognition':
      return 'memory';
    default:
      return 'concentration';
  }
}

function computeCapabilityTrend(
  history: Array<{ date: string; score: number; taskType: string }>,
  currentScore: number
): CognitiveCapabilityMetric['trend'] {
  if (history.length === 0 && currentScore === 0) return 'stable';
  if (history.length < 2) return currentScore > 0 ? 'rising' : 'stable';
  const prev = history[history.length - 2].score;
  const diff = currentScore - prev;
  if (diff >= 2) return 'rising';
  if (diff < 0 || (history.length >= 3 && currentScore < 40)) return 'needs_practice';
  return 'stable';
}

function isSubstantiveReasoning(reasoning: string): boolean {
  const cleaned = reasoning.trim();
  if (/(.)\1{6,}/.test(cleaned)) return false;
  if (/[=<>/*^√]/.test(cleaned) && cleaned.length >= 12) return true;
  if (cleaned.length < 35) return false;
  const words = cleaned.split(/[\s,;:.!?()=*/+\-^]+/).filter((w) => w.length >= 2);
  const uniqueWords = new Set(words.map((w) => w.toLowerCase()));
  return uniqueWords.size >= 5;
}

function detectCognitiveBiases(reasoning: string): string | undefined {
  const lower = reasoning.toLowerCase();
  if (
    lower.includes('очевидно') ||
    lower.includes('и так ясно') ||
    lower.includes('само собой') ||
    lower.includes('obviously')
  ) {
    return 'Ловушка ложной очевидности (Premature Closure)';
  }
  if (
    (lower.includes('всегда') || lower.includes('никогда') || lower.includes('always') || lower.includes('never')) &&
    !lower.includes('если') &&
    !lower.includes('при условии') &&
    !lower.includes('кроме') &&
    !lower.includes('границ')
  ) {
    return 'Сверхобобщение без проверки граничных условий';
  }
  if (
    (lower.includes('корреляц') || lower.includes('совпада') || lower.includes('после этого') || lower.includes('растут вместе')) &&
    (lower.includes('значит причин') || lower.includes('вызывает') || lower.includes('следовательно вызвал') || lower.includes('causes'))
  ) {
    return 'Подмена причинности корреляцией (Post hoc / Correlation vs Causation)';
  }
  if (
    lower.includes('потому что это так') ||
    lower.includes('следует из себя') ||
    lower.includes('по определению верно')
  ) {
    return 'Круговое обоснование (Circular Reasoning)';
  }
  return undefined;
}

export function recordSimulationModalityImpact(
  userId: string,
  modality: ThinkingModalityId,
  delta: number,
  passed: boolean,
  scenarioId: string
): void {
  const now = new Date().toISOString();
  const allModalities = readJsonStore<Record<string, Record<ThinkingModalityId, ThinkingModalityScore>>>(
    THINKING_STORE_FILENAME,
    {}
  );
  const modalities = enrichModalityEvidence(allModalities[userId]);
  const targetMod = modalities[modality] || getDefaultModalityScores()[modality];

  const safeDelta = Math.max(0, Math.min(12, Math.round(delta)));
  targetMod.level = Math.min(100, targetMod.level + safeDelta);
  targetMod.tasksAttempted += 1;
  if (passed) targetMod.tasksMastered += 1;
  targetMod.lastPracticedAt = now;
  targetMod.evidenceCount = targetMod.tasksAttempted;
  targetMod.isPreliminary = targetMod.tasksAttempted < 5;
  modalities[modality] = targetMod;

  allModalities[userId] = modalities;
  writeJsonStore(THINKING_STORE_FILENAME, allModalities, { throttleBackupMs: 15_000, compact: true });

  // Sync mapped capability metric and trend
  const capFilename = '.server_capabilities_store.json';
  const allCaps = readJsonStore<Record<string, Record<CognitiveCapabilityId, CognitiveCapabilityMetric>>>(
    capFilename,
    {}
  );
  const capabilities = allCaps[userId] || getDefaultCapabilityMetrics();
  const targetCapKey = modalityToCapability(modality);
  const cap = capabilities[targetCapKey];
  if (cap) {
    cap.score = Math.min(100, cap.score + safeDelta);
    cap.history.push({ date: now, score: cap.score, taskType: `simulation:${scenarioId}` });
    if (cap.history.length > 20) cap.history.shift();
    cap.trend = computeCapabilityTrend(cap.history, cap.score);
    capabilities[targetCapKey] = cap;
    allCaps[userId] = capabilities;
    writeJsonStore(capFilename, allCaps, { throttleBackupMs: 15_000, compact: true });
  }
}

/**
 * Executes the Unified Cognitive Loop (Module 8):
 * Task solved -> Thinking Engine analyzes approach -> Mental Simulation explores patterns
 * -> Metacognition reflects on reasoning -> Personal Adaptation adjusts path -> Cognitive Progress updates metrics.
 */
export function processUnifiedCognitiveLoop(input: UnifiedCognitiveLoopInput): UnifiedCognitiveLoopResult {
  const { userId, modality, studentReasoning, hintsUsed, isSelfSolved, reflection } = input;
  const now = new Date().toISOString();

  // Check substantive engagement, bias, AND formal mathematical correctness BEFORE awarding mastery
  const substantive = isSubstantiveReasoning(studentReasoning);
  const detectedBias = reflection?.identifiedBias || detectCognitiveBiases(studentReasoning);

  let formalMathErrorNote: string | undefined;
  if (/[=<>]/.test(studentReasoning)) {
    const mathReport = verifyStepByStepReasoning({
      problemStatement: input.taskTitle,
      solutionText: studentReasoning,
    });
    const hasExplicitSiUnits = /\b(?:kg|m\/s|N|J|Pa|W|Hz|mol|Ohm|кг|м\/с|Н|Дж|Па|Вт|Гц|моль)\b/i.test(
      `${input.taskTitle} ${studentReasoning}`
    );
    const faultyStep = mathReport.steps.find((s) => {
      if (s.status !== 'invalid') return false;
      const onlyDimensionIssues =
        s.issues.length > 0 &&
        s.issues.every((iss) => /размерност[иья]\s+СИ|SI mismatch/i.test(iss));
      if (onlyDimensionIssues && !hasExplicitSiUnits) {
        return false;
      }
      if (s.transitionStatus === 'broken_transition') return true;
      const nonDimError = s.certificates.some((c) => c.mode !== 'dimensions' && c.status === 'mismatch');
      const dimError = hasExplicitSiUnits && s.certificates.some((c) => c.mode === 'dimensions' && c.status === 'mismatch');
      return nonDimError || dimError || s.certificates.length === 0;
    });
    if (faultyStep) {
      formalMathErrorNote = `Шаг ${faultyStep.stepNumber}: ${faultyStep.issues[0] || mathReport.verdictSummary}`;
    }
  }

  const effectiveSelfMastery = isSelfSolved && substantive && !detectedBias && !formalMathErrorNote;

  // 1. Single read + single atomic write for Modalities
  const allModalities = readJsonStore<Record<string, Record<ThinkingModalityId, ThinkingModalityScore>>>(
    THINKING_STORE_FILENAME,
    {}
  );
  const modalities = enrichModalityEvidence(allModalities[userId]);
  const currentMod = modalities[modality] || getDefaultModalityScores()[modality];
  currentMod.tasksAttempted += 1;
  currentMod.lastPracticedAt = now;

  let delta = 0;
  if (!formalMathErrorNote) {
    delta = 1;
    if (substantive) {
      delta = effectiveSelfMastery ? 4 : isSelfSolved ? 3 : 2;
      if (hintsUsed === 0 && substantive) delta += 2;
      if (studentReasoning.trim().length > 80) delta += 2;
    }
  }

  currentMod.level = Math.min(100, currentMod.level + delta);
  if (effectiveSelfMastery) currentMod.tasksMastered += 1;
  currentMod.evidenceCount = currentMod.tasksAttempted;
  currentMod.isPreliminary = currentMod.tasksAttempted < 5;
  modalities[modality] = currentMod;
  allModalities[userId] = modalities;
  writeJsonStore(THINKING_STORE_FILENAME, allModalities, { throttleBackupMs: 15_000, compact: true });

  // 2. Single read + single atomic write for Capabilities
  const capFilename = '.server_capabilities_store.json';
  const allCaps = readJsonStore<Record<string, Record<CognitiveCapabilityId, CognitiveCapabilityMetric>>>(
    capFilename,
    {}
  );
  const capabilities = allCaps[userId] || getDefaultCapabilityMetrics();
  const targetCapKey = modalityToCapability(modality);
  const cap = capabilities[targetCapKey];
  cap.score = Math.min(100, cap.score + delta);
  cap.history.push({
    date: now,
    score: cap.score,
    taskType: input.taskTitle,
  });
  if (cap.history.length > 20) cap.history.shift();
  cap.trend = computeCapabilityTrend(cap.history, cap.score);
  capabilities[targetCapKey] = cap;
  allCaps[userId] = capabilities;
  writeJsonStore(capFilename, allCaps, { throttleBackupMs: 15_000, compact: true });

  // 3. Sync directly with primary cognitiveService profile
  let updatedProfile = recordLearningEvent({
    userId,
    eventType: effectiveSelfMastery ? 'self_attempt' : 'hint_used',
    hasStudentAttempt: substantive,
    hintsUsed: Math.max(0, hintsUsed),
  });

  let calibrationNote: string | undefined;
  if (reflection && typeof reflection.confidenceScore === 'number') {
    const actualQuality = formalMathErrorNote
      ? 30
      : !substantive
      ? 30
      : detectedBias
      ? 55
      : isSelfSolved
      ? 90
      : 72;
    const cal = recordConfidenceCalibration(userId, reflection.confidenceScore, actualQuality);
    updatedProfile = cal.profile;
    calibrationNote = cal.calibrationNote;
  }

  // 4. Personal Adaptation recommendation: pick lowest level modality
  const sortedModalities = Object.values(modalities).sort((a, b) => a.level - b.level);
  const recommendedNextModality = sortedModalities[0]?.id || 'abstract';

  let feedback: string;
  if (formalMathErrorNote) {
    feedback = `Обнаружена ошибка в формальном выводе по теме «${input.taskTitle}» (${formalMathErrorNote}). Повышение балла заблокировано (+0) — перепроверьте переход самостоятельно.`;
  } else if (!substantive) {
    feedback = `Попытка по теме «${input.taskTitle}» слишком краткая для подтверждения вывода. Зафиксируйте хотя бы 2 логических шага или обнаруженный инвариант (+${delta} за попытку).`;
  } else if (detectedBias) {
    feedback = `Рассуждение по задаче «${input.taskTitle}» принято к анализу (+${delta}), однако обнаружена потенциальная когнитивная ловушка: ${detectedBias}. Проверьте граничный случай.`;
  } else if (isSelfSolved) {
    feedback = `Отличная самостоятельная декомпозиция задачи «${input.taskTitle}». Навык ${currentMod.nameRu} вырос на +${delta} пунктов.`;
  } else {
    feedback = `Задача разобрана (+${delta}). Для укрепления самостоятельности попробуйте следующую миссию без обращения к прямым подсказкам.`;
  }

  return {
    userId,
    timestamp: now,
    modalityScores: modalities,
    capabilities,
    identifiedBias: detectedBias,
    recommendedNextModality,
    independenceRatio: updatedProfile.humanFirst.independenceRatio,
    pedagogicalFeedback: feedback,
    calibrationNote,
  };
}

/**
 * AMAR LABORATORY — Architecture & Compatibility Specification (Module 9).
 * Defines integration contracts for high-performance workstation inference,
 * VR chemistry simulations, and robotics API bridges.
 */
export const AMAR_LABORATORY_SPECIFICATION: AmarLaboratorySpec = {
  workstationCluster: {
    nodeId: 'amar-lab-primary-workstation-01',
    status: 'planned',
    inferenceEndpoint: 'http://amar-node-local.internal:8000/v1',
    localModels: [
      'archi-math-reasoner-32b',
      'archi-core-science-70b',
      'bilimora-socratic-specialized-14b',
    ],
  },
  vrChemistryLab: {
    enabled: true,
    features: [
      '3d_atomic_lattice_simulation',
      'reaction_enthalpy_and_activation_energy_slider',
      'stereochemistry_chiral_center_manipulator',
      'molecular_docking_affinity_heatmap',
    ],
  },
  roboticsInterface: {
    protocolVersion: 'amar.robotics.v1.alpha',
    supportedKinematics: [
      '6_dof_robotic_arm_forward_inverse_kinematics',
      'pid_feedback_motor_controller',
      'real_time_telemetry_stream_50hz',
    ],
  },
};
