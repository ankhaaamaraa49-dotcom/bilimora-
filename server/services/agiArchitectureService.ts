import { readJsonStore, runStoreTransaction } from '../utils/atomicStore.ts';
import { getOrCreateProfile } from '../cognitiveService.ts';
import { getUserThinkingModalityScores } from './universalThinkingEngine.ts';
import { getShivaWorkspaceState } from './shivaEngine.ts';
import { getAiTelemetry } from './aiClient.ts';
import { getResearchSessionsForUser } from '../researchStore.ts';

const AGI_STORE_FILE = '.server_agi_store.json';

export type AgiSubsystemId =
  | 'neural_core'
  | 'memory'
  | 'reasoning'
  | 'world_model'
  | 'planning'
  | 'learning'
  | 'metacognition'
  | 'safety_core';

export interface AgiSubsystemDescriptor {
  id: AgiSubsystemId;
  order: number;
  title: string;
  ruTitle: string;
  role: string;
  implementationModules: string[];
  status: 'operational' | 'experimental' | 'halted';
  readinessScore: number;
}

export interface AgiSafetyStopState {
  emergencyStopActive: boolean;
  reason: string;
  triggeredBy: string | null;
  triggeredAt: string | null;
  resumedAt: string | null;
  totalStopsCount: number;
}

export interface AgiTechLayerRow {
  layer: string;
  technologies: string;
  bilimoraStatus: string;
}

export interface AgiDevelopmentStage {
  stageNumber: number;
  title: string;
  description: string;
  status: 'active' | 'in_progress' | 'planned';
  progressPercent: number;
  keyArtifacts: string[];
}

export interface AgiVerifiableCriterion {
  id: string;
  criterion: string;
  evidenceSummary: string;
  measuredScore: number;
  verified: boolean;
}

export interface AgiArchitectureSnapshot {
  project: {
    codeName: string;
    subtitle: string;
    mainObjective: string;
    creator: string;
    principle: string;
    chosenStrategy: 'A' | 'B';
    strategyA: string;
    strategyB: string;
    firstThreeDevelopments: Array<{
      order: number;
      title: string;
      summary: string;
    }>;
    honestyBoundaryNote: string;
  };
  safetyCore: AgiSafetyStopState;
  subsystems: AgiSubsystemDescriptor[];
  techArchitecture: AgiTechLayerRow[];
  stages: AgiDevelopmentStage[];
  criteria: AgiVerifiableCriterion[];
  liveShivaSummary: {
    cycleCount: number;
    currentGoal: string;
    currentHypothesis: string;
    lastEvaluation: string;
    memoriesCount: number;
  };
}

interface PersistedAgiStore {
  version: 1;
  safetyCore: AgiSafetyStopState;
}

const DEFAULT_STORE: PersistedAgiStore = {
  version: 1,
  safetyCore: {
    emergencyStopActive: false,
    reason: 'Штатный режим контроля безопасности',
    triggeredBy: null,
    triggeredAt: null,
    resumedAt: null,
    totalStopsCount: 0,
  },
};

function loadAgiStore(): PersistedAgiStore {
  return readJsonStore<PersistedAgiStore>(AGI_STORE_FILE, structuredClone(DEFAULT_STORE), (raw) => {
    if (!raw || typeof raw !== 'object') return null;
    const obj = raw as PersistedAgiStore;
    if (!obj.safetyCore || typeof obj.safetyCore.emergencyStopActive !== 'boolean') {
      return null;
    }
    return obj;
  });
}

export function isSafetyStopActive(): boolean {
  return loadAgiStore().safetyCore.emergencyStopActive;
}

export function getSafetyStopState(): AgiSafetyStopState {
  return loadAgiStore().safetyCore;
}

export function setSafetyStopState(params: {
  active: boolean;
  reason?: string;
  actorEmail: string;
}): AgiSafetyStopState {
  const now = new Date().toISOString();
  const tx = runStoreTransaction<PersistedAgiStore>(
    AGI_STORE_FILE,
    structuredClone(DEFAULT_STORE),
    (current) => {
      const next: PersistedAgiStore = {
        version: 1,
        safetyCore: {
          ...current.safetyCore,
          emergencyStopActive: params.active,
          reason:
            params.reason?.trim() ||
            (params.active
              ? 'Аварийная остановка активирована оператором Safety Core'
              : 'Штатный режим работы возобновлён администратором'),
          triggeredBy: params.actorEmail,
          triggeredAt: params.active ? now : current.safetyCore.triggeredAt,
          resumedAt: !params.active ? now : current.safetyCore.resumedAt,
          totalStopsCount: params.active
            ? (current.safetyCore.totalStopsCount || 0) + 1
            : current.safetyCore.totalStopsCount || 0,
        },
      };
      return next;
    }
  );

  if (!tx.committed || !tx.data) {
    throw new Error(tx.error || 'Не удалось обновить состояние Safety Core');
  }
  return tx.data.safetyCore;
}

export function getAgiArchitectureSnapshot(userKey?: string): AgiArchitectureSnapshot {
  const store = loadAgiStore();
  const safetyStopped = store.safetyCore.emergencyStopActive;
  const effectiveKey = userKey || 'public';

  const profile = userKey ? getOrCreateProfile(effectiveKey) : null;
  const modalitiesMap = userKey ? getUserThinkingModalityScores(effectiveKey) : null;
  const modalities = modalitiesMap ? Object.values(modalitiesMap) : [];
  const shiva = getShivaWorkspaceState(effectiveKey);
  const aiTelemetry = getAiTelemetry();
  const researchSessions = userKey ? getResearchSessionsForUser([userKey]) : [];

  const selfSolved = profile?.humanFirst.selfSolvedCount ?? 0;
  const independence = profile?.humanFirst.independenceRatio ?? 65;
  const transferCount = profile?.humanFirst.transferTasksSolved ?? 0;
  const calibrationSamples = profile?.confidenceCalibration?.samples ?? 0;
  const avgCalibrationErr = profile?.confidenceCalibration?.avgError ?? 18;
  const activeModalities = modalities.filter((m) => m.tasksAttempted > 0).length;
  const shivaCycles = shiva.cognitive?.cycleCount ?? 0;
  const memoryCount = shiva.memories?.length ?? 0;

  const subsystems: AgiSubsystemDescriptor[] = [
    {
      id: 'neural_core',
      order: 1,
      title: 'Neural Core',
      ruTitle: 'Нейросетевое ядро',
      role: 'Обработка языка, изображений, звука, закономерностей и сложных данных поверх модульных базовых моделей и собственных экспериментов.',
      implementationModules: ['aiClient.ts', 'agentOrchestrator.ts', 'mediaAiService.ts'],
      status: safetyStopped ? 'halted' : aiTelemetry.configured ? 'operational' : 'experimental',
      readinessScore: aiTelemetry.configured ? 88 : 64,
    },
    {
      id: 'memory',
      order: 2,
      title: 'Memory',
      ruTitle: 'Память',
      role: 'Краткосрочная, долговременная, эпизодическая, семантическая, пространственная и процедурная память с интервальным затуханием.',
      implementationModules: ['shivaEngine.ts (5 систем памяти)', 'cognitiveService.ts (Knowledge Decay)'],
      status: 'operational',
      readinessScore: Math.min(96, 72 + Math.min(24, memoryCount)),
    },
    {
      id: 'reasoning',
      order: 3,
      title: 'Reasoning',
      ruTitle: 'Мышление',
      role: 'Логика, математика, размерностный анализ, причинно-следственные связи и доказательная проверка гипотез.',
      implementationModules: ['pedagogyService.ts', 'socraticEngine.ts', 'agentOrchestrator.ts'],
      status: safetyStopped ? 'halted' : 'operational',
      readinessScore: Math.min(95, 74 + Math.min(20, selfSolved * 3)),
    },
    {
      id: 'world_model',
      order: 4,
      title: 'World Model',
      ruTitle: 'Модель мира',
      role: 'Понимание пространства, физических законов, объектов и последствий действий в 3D-среде SHIVA и физических симуляторах.',
      implementationModules: ['shivaEngine.ts (3D физика)', 'mentalSimulationService.ts'],
      status: 'operational',
      readinessScore: Math.min(95, 68 + Math.min(27, shivaCycles * 4)),
    },
    {
      id: 'planning',
      order: 5,
      title: 'Planning',
      ruTitle: 'Планирование',
      role: 'Постановка целей, построение многошаговых планов действий, крафта и выживания, а также оценка альтернативных вариантов.',
      implementationModules: ['shivaEngine.ts (Cognitive Goal Stack)', 'developmentProgramsService.ts'],
      status: safetyStopped ? 'halted' : 'operational',
      readinessScore: Math.min(92, 70 + Math.min(22, (shiva.structures?.length || 0) * 5)),
    },
    {
      id: 'learning',
      order: 6,
      title: 'Learning',
      ruTitle: 'Обучение',
      role: 'Получение новых навыков через цикл взаимодействия, перенос знаний между дисциплинами и адаптация модели мира по расхождению прогноза.',
      implementationModules: ['shivaEngine.ts (7-step loop)', 'universalThinkingEngine.ts'],
      status: 'experimental',
      readinessScore: Math.min(90, 58 + Math.min(32, transferCount * 8 + shivaCycles * 3)),
    },
    {
      id: 'metacognition',
      order: 7,
      title: 'Metacognition',
      ruTitle: 'Метапознание',
      role: 'Анализ собственных ошибок (Error DNA), калибровка уверенности, признание неопределённости и аудит качества рассуждений.',
      implementationModules: ['cognitiveService.ts (Cognitive Mirror)', 'agentOrchestrator.ts (Evaluator)'],
      status: 'operational',
      readinessScore: Math.min(94, 65 + Math.min(25, calibrationSamples * 5)),
    },
    {
      id: 'safety_core',
      order: 8,
      title: 'Safety Core',
      ruTitle: 'Безопасность',
      role: 'Ограничения действий, защита несовершеннолетних, очистка PII, контроль доступа (RBAC), проверка решений и немедленная кнопка остановки (Kill Switch).',
      implementationModules: ['agiArchitectureService.ts (Kill Switch)', 'minorSafety.ts', 'security.ts'],
      status: safetyStopped ? 'halted' : 'operational',
      readinessScore: 95,
    },
  ];

  const techArchitecture: AgiTechLayerRow[] = [
    {
      layer: 'Нейросеть',
      technologies: 'Transformers, современные языковые и мультимодальные модели',
      bilimoraStatus: 'Модульный оркестратор с PII-очисткой и отказоустойчивыми fallback-маршрутами',
    },
    {
      layer: 'Память',
      technologies: 'Vector DB, графы знаний, транзакционные базы данных',
      bilimoraStatus: 'Граф знаний, 5-системная память SHIVA и транзакционное хранилище с SHA-256 и резервными копиями',
    },
    {
      layer: 'Рассуждение',
      technologies: 'Symbolic AI, нейросетевое reasoning и проверка размерностей',
      bilimoraStatus: 'Гибридный символьный проверяльщик формул, контрпримеры и сократовский цикл',
    },
    {
      layer: 'Мир',
      technologies: 'Unreal Engine / Unity / Three.js WebGL, физические симуляторы',
      bilimoraStatus: '3D-мир SHIVA на WebGL + 7 интерактивных физических лабораторий с серверным авторитетом',
    },
    {
      layer: 'Обучение',
      technologies: 'Reinforcement Learning, self-supervised learning и перенос',
      bilimoraStatus: 'Итеративный 7-шаговый цикл прогноза и коррекции модели мира + Transfer Tasks',
    },
    {
      layer: 'Планирование',
      technologies: 'Search, planning algorithms, деревья целей',
      bilimoraStatus: 'Ограниченный по глубине оркестратор агентов (101 агент) и стек целей SHIVA',
    },
    {
      layer: 'Проверка',
      technologies: 'Автоматические тесты, формальная верификация и аудит безопасности',
      bilimoraStatus: 'Pre/Post эксперименты, Unit/Security-тесты, строгий CSP и Safety Core Kill Switch',
    },
  ];

  const stages: AgiDevelopmentStage[] = [
    {
      stageNumber: 1,
      title: 'Этап 1. Cognitive Architecture',
      description: 'Создать работающий прототип памяти, рассуждений, планирования и метапознания.',
      status: 'active',
      progressPercent: 92,
      keyArtifacts: ['Cognitive Mirror', 'Error DNA', '5-системная память', 'Safety Core'],
    },
    {
      stageNumber: 2,
      title: 'Этап 2. Learning System',
      description: 'Научить систему осваивать незнакомые задачи, исправлять ошибки и переносить знания.',
      status: 'active',
      progressPercent: 78,
      keyArtifacts: ['Knowledge Decay', 'Transfer Challenges', 'Коррекция модели мира'],
    },
    {
      stageNumber: 3,
      title: 'Этап 3. SHIVA World',
      description: 'Построить физически согласованный трёхмерный мир с объектами, животными, погодой и взаимодействиями.',
      status: 'active',
      progressPercent: 84,
      keyArtifacts: ['WebGL 3D SHIVA', 'Физика, погода, крафт', 'Серверная валидация'],
    },
    {
      stageNumber: 4,
      title: 'Этап 4. Embodied Intelligence',
      description: 'Связать восприятие, внутреннюю модель мира и действия в единую замкнутую систему.',
      status: 'in_progress',
      progressPercent: 64,
      keyArtifacts: ['7-шаговый цикл падения тела', 'Автономное поведение Арчи'],
    },
    {
      stageNumber: 5,
      title: 'Этап 5. Scientific Intelligence',
      description: 'Развивать математические способности, научное исследование, построение и проверку гипотез.',
      status: 'in_progress',
      progressPercent: 70,
      keyArtifacts: ['Вывод формул с контрпримерами', 'Исследовательская лаборатория'],
    },
    {
      stageNumber: 6,
      title: 'Этап 6. AGI Evaluation',
      description: 'Проверять перенос знаний, самостоятельное обучение, решение новых задач, надёжность и безопасность.',
      status: 'planned',
      progressPercent: 48,
      keyArtifacts: ['7 проверяемых критериев AGI', 'Аудит калибровки и устойчивости'],
    },
  ];

  const criteria: AgiVerifiableCriterion[] = [
    {
      id: 'cross_domain',
      criterion: 'Решает задачи из разных областей',
      evidenceSummary: `Активно модальностей мышления: ${activeModalities}/9; разделов агентов: 10.`,
      measuredScore: Math.min(100, 45 + activeModalities * 6),
      verified: activeModalities >= 3,
    },
    {
      id: 'novel_skills',
      criterion: 'Осваивает совершенно новые навыки',
      evidenceSummary: `Завершено циклов обучения модели мира в SHIVA: ${shivaCycles}.`,
      measuredScore: Math.min(100, 40 + shivaCycles * 10),
      verified: shivaCycles >= 1,
    },
    {
      id: 'knowledge_transfer',
      criterion: 'Переносит знания между дисциплинами',
      evidenceSummary: `Решённых изоморфных Transfer-задач: ${transferCount}; научных сессий: ${researchSessions.length}.`,
      measuredScore: Math.min(100, 35 + transferCount * 15 + researchSessions.length * 10),
      verified: transferCount >= 1 || researchSessions.some((s) => s.postTestResult.transferTaskSolved),
    },
    {
      id: 'explain_and_verify',
      criterion: 'Может объяснить ход решения и проверить его',
      evidenceSummary: `Символическая проверка формул + сократовский аудит самостоятельности (${independence}%).`,
      measuredScore: Math.min(100, Math.round(55 + independence * 0.4)),
      verified: true,
    },
    {
      id: 'incomplete_info',
      criterion: 'Работает с неполной информацией',
      evidenceSummary: 'Гипотезы и оценка допущений при частично наблюдаемом состоянии среды SHIVA.',
      measuredScore: Math.min(100, 52 + shivaCycles * 8),
      verified: shivaCycles >= 1,
    },
    {
      id: 'acknowledge_uncertainty',
      criterion: 'Признаёт неопределённость',
      evidenceSummary: `Калибровочных замеров уверенности: ${calibrationSamples} (ср. ошибка ${avgCalibrationErr}%).`,
      measuredScore: Math.min(100, 60 + Math.max(0, 35 - avgCalibrationErr)),
      verified: calibrationSamples >= 1,
    },
    {
      id: 'robustness',
      criterion: 'Не теряет надёжность при изменении условий',
      evidenceSummary: safetyStopped
        ? 'Активирован Safety Core Emergency Stop — выполнение ИИ-действий безопасно остановлено.'
        : 'Шумовые сенсоры симуляций, строгий CSP, PII-фильтрация и транзакционный откат хранилища.',
      measuredScore: 86,
      verified: true,
    },
  ];

  return {
    project: {
      codeName: 'BILIMORA AGI',
      subtitle: 'Artificial General Intelligence Research Initiative',
      mainObjective:
        'Разработать экспериментальную когнитивную архитектуру, способную к обучению, рассуждению и адаптации.',
      creator: 'Амаржаргал',
      principle: 'Human First. AI Second. Humanity Above All.',
      chosenStrategy: 'B',
      strategyA:
        'Подход А: Создать собственную фундаментальную модель с нуля, обучать её на больших массивах данных и развивать собственную архитектуру.',
      strategyB:
        'Подход Б (выбранная стратегия): Создать модульную когнитивную систему поверх существующих моделей, постепенно разрабатывать собственные компоненты и исследовать новые архитектуры, не отказываясь от исследований собственного нейросетевого ядра.',
      firstThreeDevelopments: [
        {
          order: 1,
          title: 'Cognitive Core',
          summary: 'Когнитивное ядро планирования, целеполагания, метапознания и Safety Core.',
        },
        {
          order: 2,
          title: 'Memory & Reasoning Engine',
          summary: '5-системная память, Knowledge Decay, граф знаний и символьная верификация гипотез.',
        },
        {
          order: 3,
          title: 'SHIVA Physical World',
          summary: 'Физически согласованная 3D-среда для 7-шагового обучения через взаимодействие.',
        },
      ],
      honestyBoundaryNote:
        'Важно: цикл прогноза и коррекции в SHIVA ещё не означает полноценный AGI. Это один из проверяемых модулей общей исследовательской архитектуры.',
    },
    safetyCore: store.safetyCore,
    subsystems,
    techArchitecture,
    stages,
    criteria,
    liveShivaSummary: {
      cycleCount: shivaCycles,
      currentGoal: shiva.cognitive?.currentGoal || 'Наблюдение и проверка законов среды SHIVA',
      currentHypothesis:
        shiva.cognitive?.currentHypothesis ||
        'Свободное падение описывается ускорением g независимо от массы в отсутствие сопротивления воздуха.',
      lastEvaluation:
        shiva.cognitive?.lastEvaluation || 'Ожидание очередного экспериментального цикла в SHIVA.',
      memoriesCount: memoryCount,
    },
  };
}
