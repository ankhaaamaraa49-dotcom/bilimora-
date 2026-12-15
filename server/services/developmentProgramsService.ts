import type {
  DevelopmentProgramState,
  ProgramDayMission,
  ProgramCheckpoint,
  ProgramTrack,
  ThinkingModalityId,
} from '../../src/types.ts';
import { readJsonStore, writeJsonStore } from '../utils/atomicStore.ts';
import { getUserThinkingModalityScores } from './universalThinkingEngine.ts';

const PROGRAMS_STORE_FILENAME = '.server_programs_store.json';

const PROGRAM_30_DAYS_MISSIONS: Array<{
  day: number;
  title: string;
  focusModality: ThinkingModalityId;
  goal: string;
  taskType: ProgramDayMission['taskType'];
  targetScenarioId?: string;
}> = [
  {
    day: 1,
    title: 'Входная диагностика когнитивного профиля',
    focusModality: 'logical',
    goal: 'Определение начального баланса 5 типов мышления и выявление слепых зон.',
    taskType: 'socratic_inquiry',
  },
  {
    day: 2,
    title: 'Декомпозиция условий и скрытые допущения',
    focusModality: 'critical',
    goal: 'Научиться отделять факты от неявных предположений в тексте задачи.',
    taskType: 'counterexample_hunt',
  },
  {
    day: 3,
    title: 'Поиск инвариантов и сохраняющихся величин',
    focusModality: 'abstract',
    goal: 'Выделение свойств системы, остающихся неизменными при любых преобразованиях.',
    taskType: 'mental_simulation',
    targetScenarioId: 'pendulum_period',
  },
  {
    day: 4,
    title: 'Пространственная проекция и 3D-сечения',
    focusModality: 'spatial',
    goal: 'Мысленное вращение тел и построение сечений многогранников плоскостями.',
    taskType: 'mental_simulation',
  },
  {
    day: 5,
    title: 'Анализ контуров обратной связи',
    focusModality: 'systems',
    goal: 'Обнаружение положительных и отрицательных обратных связей в динамических процессах.',
    taskType: 'mental_simulation',
    targetScenarioId: 'feedback_loop_stability',
  },
  {
    day: 6,
    title: 'Смысловой вывод суммы арифметического ряда',
    focusModality: 'abstract',
    goal: 'Самостоятельное открытие метода Гаусса через парное объединение слагаемых.',
    taskType: 'mental_simulation',
    targetScenarioId: 'gauss_summation',
  },
  {
    day: 7,
    title: 'Аудит логических ловушек и ложных следствий',
    focusModality: 'logical',
    goal: 'Различение необходимости и достаточности условий (modus ponens / tollens).',
    taskType: 'counterexample_hunt',
  },
  {
    day: 8,
    title: 'Инварианты алгоритмов: цикл и индукция',
    focusModality: 'logical',
    goal: 'Доказательство корректности алгоритмического шага через инвариант цикла.',
    taskType: 'algorithm_trace',
    targetScenarioId: 'binary_search_steps',
  },
  {
    day: 9,
    title: 'Пространственная развёртка и топологический перенос',
    focusModality: 'spatial',
    goal: 'Переход между 2D развёрткой и трёхмерной формой без зрительной опоры.',
    taskType: 'mental_simulation',
  },
  {
    day: 10,
    title: 'Первый контрольный срез (Checkpoint 1)',
    focusModality: 'critical',
    goal: 'Оценка первых изменений в самостоятельности рассуждений и проверка динамики.',
    taskType: 'metacognitive_reflection',
  },
  {
    day: 11,
    title: 'Вывод закона планетных орбит Кеплера',
    focusModality: 'abstract',
    goal: 'Анализ наблюдательных данных и вывод степенной пропорции T² ~ a³.',
    taskType: 'mental_simulation',
    targetScenarioId: 'kepler_third_law',
  },
  {
    day: 12,
    title: 'Контрпримеры в математических гипотезах',
    focusModality: 'critical',
    goal: 'Опровержение правдоподобных, но ошибочных обобщений минимальным контрпримером.',
    taskType: 'counterexample_hunt',
  },
  {
    day: 13,
    title: 'Многофакторный термодинамический баланс',
    focusModality: 'systems',
    goal: 'Связывание микропараметров молекул с макропараметрами P, V, T.',
    taskType: 'mental_simulation',
    targetScenarioId: 'ideal_gas_law',
  },
  {
    day: 14,
    title: 'Мысленная сборка сложных механизмов',
    focusModality: 'spatial',
    goal: 'Прослеживание кинематических передач и распределения сил в пространстве.',
    taskType: 'mental_simulation',
  },
  {
    day: 15,
    title: 'Экватор программы: промежуточная перекалибровка',
    focusModality: 'logical',
    goal: 'Сравнение текущих метрик с Day 1, разбор личной ДНК ошибок.',
    taskType: 'metacognitive_reflection',
  },
  {
    day: 16,
    title: 'Абстрактное моделирование: задача изоморфизма',
    focusModality: 'abstract',
    goal: 'Перенос алгоритмического графа на физическую схему коммуникаций.',
    taskType: 'mental_simulation',
  },
  {
    day: 17,
    title: 'Анализ задержек в сложных цепочках поставок',
    focusModality: 'systems',
    goal: 'Моделирование эффекта кнута (bullwhip effect) в распределённых системах.',
    taskType: 'mental_simulation',
  },
  {
    day: 18,
    title: 'Проверка математических доказательств от противного',
    focusModality: 'logical',
    goal: 'Построение строгого рассуждения reductio ad absurdum на примере иррациональности √2.',
    taskType: 'socratic_inquiry',
  },
  {
    day: 19,
    title: 'Пространственное сечение гиперкуба и 4D проекции',
    focusModality: 'spatial',
    goal: 'Тренировка многомерного воображения: аналогия перехода 2D -> 3D -> 4D.',
    taskType: 'mental_simulation',
  },
  {
    day: 20,
    title: 'Второй контрольный срез (Checkpoint 2)',
    focusModality: 'critical',
    goal: 'Оценка устойчивости к когнитивным искажениям и навыка верификации.',
    taskType: 'metacognitive_reflection',
  },
  {
    day: 21,
    title: 'Самостоятельное конструирование жадного алгоритма',
    focusModality: 'logical',
    goal: 'Доказательство оптимальности локального выбора (задача о рюкзаке с делимыми предметами).',
    taskType: 'algorithm_trace',
  },
  {
    day: 22,
    title: 'Сложные нелинейные зависимости и фазовые портреты',
    focusModality: 'systems',
    goal: 'Чтение фазового пространства: точки равновесия, аттракторы и седловые узлы.',
    taskType: 'mental_simulation',
  },
  {
    day: 23,
    title: 'Метод размерностей Рэлея в механике жидкости',
    focusModality: 'abstract',
    goal: 'Вывод формулы гидродинамического сопротивления только на основе единиц измерения (СИ).',
    taskType: 'mental_simulation',
  },
  {
    day: 24,
    title: 'Пространственная кристаллография и упаковка сфер',
    focusModality: 'spatial',
    goal: 'Вычисление коэффициента заполнения пространства для ГЦК и ОЦК решёток.',
    taskType: 'mental_simulation',
  },
  {
    day: 25,
    title: 'Аудит научных мифов и псевдообоснований',
    focusModality: 'critical',
    goal: 'Обнаружение подмены понятий, круговых доказательств и корреляции вместо каузальности.',
    taskType: 'counterexample_hunt',
  },
  {
    day: 26,
    title: 'Динамическое программирование: принцип Беллмана',
    focusModality: 'logical',
    goal: 'Оптимальность подструктуры и переход от рекурсии к табличному заполнению.',
    taskType: 'algorithm_trace',
  },
  {
    day: 27,
    title: 'Системный каскад: эффект домино и уязвимости сетей',
    focusModality: 'systems',
    goal: 'Определение критических узлов связности и предотвращение лавинообразных отказов.',
    taskType: 'mental_simulation',
  },
  {
    day: 28,
    title: 'Синтез формулы с несколькими граничными режимами',
    focusModality: 'abstract',
    goal: 'Интерполяция между асимптотиками малых и больших значений параметра.',
    taskType: 'mental_simulation',
  },
  {
    day: 29,
    title: 'Финальный исследовательский кейс: открытая проблема',
    focusModality: 'critical',
    goal: 'Решение комплексной междисциплинарной задачи без единого готового ответа.',
    taskType: 'socratic_inquiry',
  },
  {
    day: 30,
    title: 'Итоговая диагностика и сравнительный отчёт динамики',
    focusModality: 'logical',
    goal: 'Сопоставление метрик с Day 1: рост индекса самостоятельности и баланс 5 мышлений.',
    taskType: 'metacognitive_reflection',
  },
];

const EXTENDED_PHASE2_THEMES: Record<
  ThinkingModalityId,
  Array<{ title: string; goal: string; taskType: ProgramDayMission['taskType'] }>
> = {
  abstract: [
    {
      title: 'Изоморфизм физических и графовых моделей',
      goal: 'Найдите общую математическую структуру между электрической цепью и транспортной сетью.',
      taskType: 'mental_simulation',
    },
    {
      title: 'Параметрический скейлинг и безразмерные числа',
      goal: 'Сведите систему уравнений к минимальному набору безразмерных инвариантов.',
      taskType: 'mental_simulation',
    },
  ],
  critical: [
    {
      title: 'Скрытые предпосылки в статистических выводах',
      goal: 'Определите ошибку выборки и смешивающую переменную в предложенной гипотезе.',
      taskType: 'counterexample_hunt',
    },
    {
      title: 'Поиск контрпримера к эвристике',
      goal: 'Сконструируйте минимальный вход, на котором эвристическое правило нарушается.',
      taskType: 'counterexample_hunt',
    },
  ],
  logical: [
    {
      title: 'Строгая индукция и инвариант преобразования',
      goal: 'Докажите сохранение чётности или инварианта на каждом шаге алгоритма без перебора.',
      taskType: 'algorithm_trace',
    },
    {
      title: 'Доказательство достаточности и разделение случаев',
      goal: 'Постройте полную непротиворечивую цепочку выводов с проверкой граничных случаев.',
      taskType: 'socratic_inquiry',
    },
  ],
  spatial: [
    {
      title: 'Ортогональные проекции и обратная геометрия',
      goal: 'Восстановите объёмную форму тела по двум ортогональным проекциям.',
      taskType: 'mental_simulation',
    },
    {
      title: 'Кинематические цепи в 3D пространстве',
      goal: 'Оцените изменение степеней свободы и границ рабочей области манипулятора.',
      taskType: 'mental_simulation',
    },
  ],
  systems: [
    {
      title: 'Бифуркации и пороги потери устойчивости',
      goal: 'Определите критическое произведение усиления и запаздывания в нелинейном контуре.',
      taskType: 'mental_simulation',
    },
    {
      title: 'Каскадные отказы и буферизация связей',
      goal: 'Смоделируйте, как локальный сбой распространяется через положительную обратную связь.',
      taskType: 'socratic_inquiry',
    },
  ],
  analytical: [
    {
      title: 'Декомпозиция многофакторной задачи',
      goal: 'Разделите составное условие на независимые размерные параметры и выделите ведущий фактор.',
      taskType: 'socratic_inquiry',
    },
  ],
  creative: [
    {
      title: 'Поиск второго независимого доказательства',
      goal: 'Предложите геометрический или физический путь решения для алгебраической задачи.',
      taskType: 'socratic_inquiry',
    },
  ],
  scientific: [
    {
      title: 'План решающего эксперимента (Crucial Experiment)',
      goal: 'Спроектируйте измерение, способное однозначно опровергнуть альтернативную гипотезу.',
      taskType: 'mental_simulation',
    },
  ],
  metacognition: [
    {
      title: 'Калибровка уверенности и аудит ошибок',
      goal: 'Оцените, где ваша интуиция разошлась с фактической проверкой, и сформулируйте проверочный шаг.',
      taskType: 'metacognitive_reflection',
    },
  ],
};

export function buildDefault30DayMissions(): ProgramDayMission[] {
  return PROGRAM_30_DAYS_MISSIONS.map((m) => ({
    ...m,
    completed: false,
  }));
}

export function buildDefault90DayMissions(): ProgramDayMission[] {
  const base30 = buildDefault30DayMissions();
  const full90: ProgramDayMission[] = [...base30];

  const modalities: ThinkingModalityId[] = ['abstract', 'critical', 'logical', 'spatial', 'systems'];

  for (let d = 31; d <= 90; d++) {
    const mod = modalities[(d - 31) % modalities.length];
    const phaseNumber = d <= 60 ? 2 : 3;
    const isCheckpoint = d === 45 || d === 60 || d === 75 || d === 90;
    const templates = EXTENDED_PHASE2_THEMES[mod];
    const tpl = templates[Math.floor((d - 31) / modalities.length) % templates.length];

    full90.push({
      day: d,
      title: isCheckpoint
        ? `Контрольный срез фазы ${phaseNumber} (День ${d})`
        : `${tpl.title} · Фаза ${phaseNumber}`,
      focusModality: mod,
      goal: isCheckpoint
        ? `Метакогнитивный аудит динамики с Дня 1 до Дня ${d}: проверка переноса навыков и устойчивости к ошибкам.`
        : `${tpl.goal} (Уровень сложности ${phaseNumber}/3, день ${d}).`,
      taskType: isCheckpoint ? 'metacognitive_reflection' : tpl.taskType,
      completed: false,
    });
  }

  return full90;
}

export function deleteProgramStatesForUser(userId: string): void {
  const allStates = readJsonStore<Record<string, Record<ProgramTrack, DevelopmentProgramState>>>(
    PROGRAMS_STORE_FILENAME,
    {}
  );
  if (allStates[userId]) {
    delete allStates[userId];
    writeJsonStore(PROGRAMS_STORE_FILENAME, allStates);
  }
}

export function getOrInitProgramState(
  userId: string,
  track: ProgramTrack = '30_days'
): DevelopmentProgramState {
  const allStates = readJsonStore<Record<string, Record<ProgramTrack, DevelopmentProgramState>>>(
    PROGRAMS_STORE_FILENAME,
    {}
  );

  const userStates = allStates[userId] || ({} as Record<ProgramTrack, DevelopmentProgramState>);

  if (!userStates[track]) {
    const is30 = track === '30_days';
    const missions = is30 ? buildDefault30DayMissions() : buildDefault90DayMissions();
    const currentModalities = getUserThinkingModalityScores(userId);
    const modKeys: ThinkingModalityId[] = ['abstract', 'critical', 'logical', 'spatial', 'systems'];
    const baselineComparison: Record<string, { baseline: number; current: number; delta: number }> = {};
    let baselineSum = 0;

    for (const k of modKeys) {
      const lvl = Math.round(currentModalities[k]?.level ?? 50);
      baselineSum += lvl;
      baselineComparison[k] = { baseline: lvl, current: lvl, delta: 0 };
    }
    const baselineAvg = Math.round(baselineSum / modKeys.length);

    const state: DevelopmentProgramState = {
      track,
      enrolled: true,
      startDate: new Date().toISOString(),
      currentDay: 1,
      completedDaysCount: 0,
      baselineScore: baselineAvg,
      currentScore: baselineAvg,
      missions,
      checkpoints: [
        {
          checkpointDay: 1,
          title: 'Входная диагностика',
          baselineComparison,
          summary: 'Программа начата. Зафиксирован исходный профиль 5 модальностей мышления.',
          recommendations: ['Выполняйте по 1 миссии в день для формирования устойчивой аналитической привычки.'],
        },
      ],
    };

    userStates[track] = state;
    allStates[userId] = userStates;
    writeJsonStore(PROGRAMS_STORE_FILENAME, allStates);
    return state;
  }

  return userStates[track];
}

export function completeProgramMissionDay(
  userId: string,
  track: ProgramTrack,
  day: number,
  score: number = 85,
  reflection?: string,
  timeSpentMinutes?: number
): { state: DevelopmentProgramState; newlyReachedCheckpoint?: ProgramCheckpoint } {
  const allStates = readJsonStore<Record<string, Record<ProgramTrack, DevelopmentProgramState>>>(
    PROGRAMS_STORE_FILENAME,
    {}
  );

  const userStates = allStates[userId] || ({} as Record<ProgramTrack, DevelopmentProgramState>);
  const state = userStates[track] || getOrInitProgramState(userId, track);

  if (day < 1 || day > state.missions.length) {
    throw new Error(`Mission day ${day} out of range for track ${track} (1..${state.missions.length})`);
  }

  const mission = state.missions.find((m) => m.day === day);
  let newlyReachedCheckpoint: ProgramCheckpoint | undefined;

  if (mission) {
    const cleanReflection = reflection?.trim();
    const computedScore =
      cleanReflection && cleanReflection.length < 15
        ? Math.min(score, 65)
        : Math.max(0, Math.min(100, Math.round(score)));

    mission.completed = true;
    mission.score = computedScore;
    mission.completedAt = mission.completedAt || new Date().toISOString();
    if (cleanReflection) {
      mission.reflection = cleanReflection;
    }
    if (typeof timeSpentMinutes === 'number' && Number.isFinite(timeSpentMinutes)) {
      mission.timeSpentMinutes = Math.max(1, Math.min(480, Math.round(timeSpentMinutes)));
    }

    state.completedDaysCount = state.missions.filter((m) => m.completed).length;

    if (day >= state.currentDay && day < state.missions.length) {
      state.currentDay = day + 1;
    }

    // Dynamic progression scoring across completed missions + current real modalities
    const modKeys: ThinkingModalityId[] = ['abstract', 'critical', 'logical', 'spatial', 'systems'];
    const currentModalities = getUserThinkingModalityScores(userId);
    const modAvg = Math.round(
      modKeys.reduce((acc, k) => acc + (currentModalities[k]?.level ?? 50), 0) / modKeys.length
    );

    const completedScores = state.missions
      .filter((m) => m.completed && typeof m.score === 'number')
      .map((m) => m.score!);
    const missionAvg =
      completedScores.length > 0
        ? Math.round(completedScores.reduce((a, b) => a + b, 0) / completedScores.length)
        : modAvg;
    state.currentScore = Math.round((missionAvg + modAvg) / 2);

    // Checkpoint triggers: Day 10, 20, 30 in 30-Day; Day 30, 60, 90 in 90-Day
    const is30 = track === '30_days';
    const checkpointDays = is30 ? [10, 20, 30] : [30, 60, 90];

    if (checkpointDays.includes(day)) {
      const existingCp = state.checkpoints.find((c) => c.checkpointDay === day);
      if (!existingCp) {
        const baselineSnap = state.checkpoints[0]?.baselineComparison || {};
        const baselineComparison: Record<string, { baseline: number; current: number; delta: number }> = {};

        for (const k of modKeys) {
          const baseVal = Math.round(baselineSnap[k]?.baseline ?? state.baselineScore ?? 50);
          const curVal = Math.round(currentModalities[k]?.level ?? baseVal);
          baselineComparison[k] = {
            baseline: baseVal,
            current: curVal,
            delta: curVal - baseVal,
          };
        }

        const totalDelta = state.currentScore - state.baselineScore;
        const deltaStr = totalDelta >= 0 ? `+${totalDelta}` : `${totalDelta}`;
        const lowestMod = modKeys
          .slice()
          .sort((a, b) => (currentModalities[a]?.level ?? 50) - (currentModalities[b]?.level ?? 50))[0];

        const cp: ProgramCheckpoint = {
          checkpointDay: day,
          title: `Рубежный срез: День ${day}`,
          baselineComparison,
          summary: `День ${day} завершён (${state.completedDaysCount}/${state.missions.length} миссий). Интегральная динамика от исходного профиля: ${deltaStr} пунктов.`,
          recommendations: [
            `Сделайте фокус на наименее нагруженной модальности (${lowestMod}) в ближайших миссиях.`,
            'Перед фиксацией решения всегда проверяйте хотя бы один предельный случай и размерности.',
          ],
        };
        state.checkpoints.push(cp);
        newlyReachedCheckpoint = cp;
      }
    }

    userStates[track] = state;
    allStates[userId] = userStates;
    writeJsonStore(PROGRAMS_STORE_FILENAME, allStates);
  }

  return { state, newlyReachedCheckpoint };
}
