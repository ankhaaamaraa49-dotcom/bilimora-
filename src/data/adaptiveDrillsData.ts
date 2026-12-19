export type AdaptiveDrillTrack = 'verbal_logic' | 'digit_span' | 'grid_span' | 'n_back';

export interface VerbalLogicItem {
  id: string;
  difficulty: 1 | 2 | 3;
  category:
    | 'syllogism'
    | 'contrapositive'
    | 'analogy'
    | 'necessary_sufficient'
    | 'negation'
    | 'assumption'
    | 'deduction'
    | 'fallacy';
  categoryLabel: string;
  prompt: string;
  options: [string, string, string, string];
  correctIndex: 0 | 1 | 2 | 3;
  explanation: string;
}

export interface AdaptiveSessionRecord {
  id: string;
  track: AdaptiveDrillTrack;
  timestamp: string;
  levelBefore: number;
  levelAfter: number;
  accuracyPct: number;
  detail: string;
}

export interface TrackAdaptiveMetrics {
  level: number;
  streakHit: number;
  streakMiss: number;
  sessionsCount: number;
  lastAccuracyPct: number | null;
  bestLevel: number;
}

export interface AdaptiveDrillState {
  version: 1;
  tracks: {
    verbal_logic: TrackAdaptiveMetrics; // level 1..3
    digit_span: TrackAdaptiveMetrics; // level 4..9
    grid_span: TrackAdaptiveMetrics; // level 3..7
    n_back: TrackAdaptiveMetrics; // level 1..3
  };
  history: AdaptiveSessionRecord[];
}

export const ADAPTIVE_DRILLS_STORAGE_KEY = 'bilimora_adaptive_drills_v1';

export const TRACK_LIMITS: Record<AdaptiveDrillTrack, { min: number; max: number; start: number }> = {
  verbal_logic: { min: 1, max: 3, start: 1 },
  digit_span: { min: 4, max: 9, start: 5 },
  grid_span: { min: 3, max: 7, start: 4 },
  n_back: { min: 1, max: 3, start: 2 },
};

export const TRACK_META: Record<
  AdaptiveDrillTrack,
  { title: string; shortLabel: string; targetArea: string; unitLabel: string; description: string }
> = {
  verbal_logic: {
    title: 'Вербально-логический тренажёр',
    shortLabel: 'Вербальная логика',
    targetArea: 'Пункт 14 · Вербально-логическое мышление',
    unitLabel: 'Уровень',
    description:
      'Силлогизмы, контрапозиции, отрицание кванторов, поиск скрытых допущений и логических ошибок с адаптивной сложностью.',
  },
  digit_span: {
    title: 'Обратный цифровой спан',
    shortLabel: 'Цифровой спан',
    targetArea: 'Пункт 16 · Рабочая память (вербальный буфер)',
    unitLabel: 'Длина',
    description:
      'Запомните последовательность цифр и введите её в обратном порядке. Длина адаптируется от 4 до 9 цифр.',
  },
  grid_span: {
    title: 'Пространственная матрица',
    shortLabel: 'Corsi матрица',
    targetArea: 'Пункт 16 · Зрительно-пространственная память',
    unitLabel: 'Шагов',
    description:
      'Повторите последовательность подсвеченных ячеек на сетке 3×3 (или 4×4 на высоких уровнях).',
  },
  n_back: {
    title: 'Поток N-Back',
    shortLabel: 'N-Back',
    targetArea: 'Пункт 16 · Обновление рабочей памяти и фокус',
    unitLabel: 'Шаг N',
    description:
      'Нажимайте «Совпадение» (или пробел), если текущий символ совпадает с символом N шагов назад.',
  },
};

export const VERBAL_LOGIC_BANK: VerbalLogicItem[] = [
  // Difficulty 1 (4 items)
  {
    id: 'vl_01',
    difficulty: 1,
    category: 'syllogism',
    categoryLabel: 'Силлогизм',
    prompt:
      'Все полимеры являются макромолекулами. Некоторые пластики являются полимерами. Что строго следует из этих двух посылок?',
    options: [
      'Все пластики являются макромолекулами',
      'Некоторые пластики являются макромолекулами',
      'Все макромолекулы являются пластиками',
      'Ни один пластик не может быть полимером',
    ],
    correctIndex: 1,
    explanation:
      'Если множество «пластики ∩ полимеры» непусто и все полимеры входят в множество макромолекул, то хотя бы некоторые пластики обязаны быть макромолекулами.',
  },
  {
    id: 'vl_02',
    difficulty: 1,
    category: 'contrapositive',
    categoryLabel: 'Контрапозиция',
    prompt:
      'Истинно утверждение: «Если идёт сильный дождь, то асфальт мокрый». Сейчас асфальт сухой. Что строго следует?',
    options: [
      'Сильного дождя нет',
      'Сильный дождь скоро закончится',
      'Утверждение нарушено',
      'Нельзя сделать никакого вывода',
    ],
    correctIndex: 0,
    explanation:
      'По правилу modus tollens из (A → B) и ¬B строго следует ¬A: раз следствие «асфальт мокрый» ложно, то и причина «идёт сильный дождь» ложна.',
  },
  {
    id: 'vl_03',
    difficulty: 1,
    category: 'analogy',
    categoryLabel: 'Вербальная аналогия',
    prompt: 'Выберите пару, которая точнее всего повторяет отношение: «термометр : температура».',
    options: [
      'Линейка : металл',
      'Барометр : атмосферное давление',
      'Компас : магнит',
      'Микроскоп : стекло',
    ],
    correctIndex: 1,
    explanation:
      'Термометр — измерительный прибор, определяющий величину «температура». Точно так же барометр измеряет атмосферное давление. Остальные пары связывают предмет с материалом или компонентом.',
  },
  {
    id: 'vl_04',
    difficulty: 1,
    category: 'necessary_sufficient',
    categoryLabel: 'Необходимое условие',
    prompt:
      'Для горения древесины необходим кислород. Какой вывод является логически точным?',
    options: [
      'Если рядом есть кислород, древесина обязательно горит',
      'Без кислорода древесина гореть не может',
      'Кислород сам по себе заменяет топливо',
      'При нагревании кислород не нужен',
    ],
    correctIndex: 1,
    explanation:
      'Необходимое условие означает: нет условия — нет явления (¬O → ¬F). Оно не гарантирует, что явление обязательно произойдёт при наличии одного только кислорода.',
  },

  // Difficulty 2 (4 items)
  {
    id: 'vl_05',
    difficulty: 2,
    category: 'negation',
    categoryLabel: 'Отрицание квантора',
    prompt:
      'Какое утверждение является точным логическим отрицанием фразы: «Все алгоритмы в этом наборе завершаются за полиномиальное время»?',
    options: [
      'Ни один алгоритм в этом наборе не завершается за полиномиальное время',
      'Существует хотя бы один алгоритм в этом наборе, который не завершается за полиномиальное время',
      'Большинство алгоритмов работают медленно',
      'Только один алгоритм в наборе работает быстро',
    ],
    correctIndex: 1,
    explanation:
      'По законам де Моргана для кванторов: ¬(∀x P(x)) ⇔ ∃x ¬P(x). Чтобы опровергнуть «все», достаточно одного контрпримера, а не «ни одного».',
  },
  {
    id: 'vl_06',
    difficulty: 2,
    category: 'assumption',
    categoryLabel: 'Скрытое допущение',
    prompt:
      '«После замены системы охлаждения число сбоев сервера упало на 40%. Значит, причиной всех прошлых сбоев был только перегрев». В чём логический дефект вывода?',
    options: [
      'В выводе игнорируется процент снижения сбоев',
      'Оставшиеся 60% сбоев и возможные сопутствующие изменения не исключены',
      'Перегрев физически не может влиять на серверы',
      'Любая замена оборудования всегда ухудшает работу',
    ],
    correctIndex: 1,
    explanation:
      'Слово «всех» и «только» не следуют из снижения на 40%. Кроме того, без контроля других изменений (обновление ПО, изменение нагрузки) причинно-следственная связь доказана неполностью.',
  },
  {
    id: 'vl_07',
    difficulty: 2,
    category: 'necessary_sufficient',
    categoryLabel: 'Только при условии',
    prompt:
      'Истинно правило: «Только при наличии катализатора реакция протекает быстро при 25 °C». Измерения показали, что реакция при 25 °C протекает быстро. Что строго следует?',
    options: [
      'Катализатор присутствует',
      'Катализатор не влияет на скорость',
      'Если добавить катализатор, реакция всегда станет быстрой',
      'Температура выше 25 °C',
    ],
    correctIndex: 0,
    explanation:
      'Конструкция «P только при Q» означает «P → Q» (Q — необходимое условие для P). Раз P истинно (реакция быстрая при 25 °C), то Q обязательно истинно (катализатор есть).',
  },
  {
    id: 'vl_08',
    difficulty: 2,
    category: 'syllogism',
    categoryLabel: 'Силлогизм',
    prompt:
      'Ни одно простое число, большее 2, не является чётным. Все элементы множества M — простые числа, большие 2. Что строго следует?',
    options: [
      'Некоторые элементы M делятся на 2',
      'Все нечётные числа принадлежат M',
      'Ни один элемент множества M не является чётным',
      'Множество M пусто',
    ],
    correctIndex: 2,
    explanation:
      'Это фигура Celarent: (нет P среди Q) и (все M суть P) влечёт (нет M среди Q). О множестве M не требуется, чтобы оно содержало все нечётные числа.',
  },

  // Difficulty 3 (4 items)
  {
    id: 'vl_09',
    difficulty: 3,
    category: 'negation',
    categoryLabel: 'Отрицание импликации',
    prompt:
      'Какое утверждение логически равносильно отрицанию фразы: «Если модель переобучена, то она плохо работает на обучающей выборке»?',
    options: [
      'Если модель не переобучена, она хорошо работает на обучающей выборке',
      'Модель переобучена и не работает плохо на обучающей выборке',
      'Модель не переобучена или плохо работает на обучающей выборке',
      'Ни одна модель не бывает переобученной',
    ],
    correctIndex: 1,
    explanation:
      'Отрицание импликации ¬(A → B) всегда эквивалентно конъюнкции A ∧ ¬B: посылка A истинна, а следствие B ложно.',
  },
  {
    id: 'vl_10',
    difficulty: 3,
    category: 'fallacy',
    categoryLabel: 'Логическая ошибка',
    prompt:
      '«Десять самых успешных технологических компаний из списка начинали в гараже — значит, старт в гараже повышает вероятность успеха». Какая ошибка допущена?',
    options: [
      'Ошибка выжившего: не учтены провалившиеся компании, также начинавшие в гараже',
      'Подмена понятия скорости и ускорения',
      'Круговой аргумент без ссылок на список',
      'Нарушение закона противоречия',
    ],
    correctIndex: 0,
    explanation:
      'Нельзя оценивать условную вероятность P(успех | гараж), глядя только на P(гараж | успех). Необходимо знать долю неудачных компаний среди всех, кто начинал в гараже.',
  },
  {
    id: 'vl_11',
    difficulty: 3,
    category: 'deduction',
    categoryLabel: 'Формальный вывод',
    prompt:
      'Приняты три посылки: (1) Если A, то B или C. (2) Если B, то D. (3) Известно, что D ложно и A истинно. Что обязательно истинно?',
    options: ['B', 'Не-A', 'C', 'Не-C'],
    correctIndex: 2,
    explanation:
      'Из (2) и ¬D по modus tollens следует ¬B. Из (1) и A следует (B ∨ C). Так как B ложно, чтобы дизъюнкция оставалась истинной, C обязано быть истинным.',
  },
  {
    id: 'vl_12',
    difficulty: 3,
    category: 'necessary_sufficient',
    categoryLabel: 'Обратная импликация',
    prompt:
      'Истинно утверждение: «Функция дифференцируема в точке x₀ только если она непрерывна в x₀». Какое утверждение НЕ следует из него логически?',
    options: [
      'Если функция не непрерывна в x₀, она не дифференцируема в x₀',
      'Непрерывность в x₀ — необходимое условие дифференцируемости в x₀',
      'Если функция непрерывна в x₀, она дифференцируема в x₀',
      'Дифференцируемость в x₀ — достаточное условие непрерывности в x₀',
    ],
    correctIndex: 2,
    explanation:
      'Из (A → B) нельзя вывести обратное (B → A). Например, функция f(x) = |x| непрерывна в нуле, но не дифференцируема в этой точке.',
  },
];

export function createDefaultAdaptiveState(): AdaptiveDrillState {
  return {
    version: 1,
    tracks: {
      verbal_logic: {
        level: TRACK_LIMITS.verbal_logic.start,
        streakHit: 0,
        streakMiss: 0,
        sessionsCount: 0,
        lastAccuracyPct: null,
        bestLevel: TRACK_LIMITS.verbal_logic.start,
      },
      digit_span: {
        level: TRACK_LIMITS.digit_span.start,
        streakHit: 0,
        streakMiss: 0,
        sessionsCount: 0,
        lastAccuracyPct: null,
        bestLevel: TRACK_LIMITS.digit_span.start,
      },
      grid_span: {
        level: TRACK_LIMITS.grid_span.start,
        streakHit: 0,
        streakMiss: 0,
        sessionsCount: 0,
        lastAccuracyPct: null,
        bestLevel: TRACK_LIMITS.grid_span.start,
      },
      n_back: {
        level: TRACK_LIMITS.n_back.start,
        streakHit: 0,
        streakMiss: 0,
        sessionsCount: 0,
        lastAccuracyPct: null,
        bestLevel: TRACK_LIMITS.n_back.start,
      },
    },
    history: [],
  };
}

export function computeNextDifficulty(
  current: number,
  accuracyPct: number,
  min: number,
  max: number,
  streakHit: number,
  streakMiss: number
): { nextLevel: number; nextStreakHit: number; nextStreakMiss: number; direction: 'up' | 'down' | 'hold' } {
  const clamped = Math.max(min, Math.min(max, current));
  if (accuracyPct === 100 || (accuracyPct >= 85 && streakHit >= 1)) {
    const up = Math.min(max, clamped + 1);
    return {
      nextLevel: up,
      nextStreakHit: 0,
      nextStreakMiss: 0,
      direction: up > clamped ? 'up' : 'hold',
    };
  }
  if (accuracyPct >= 80) {
    return { nextLevel: clamped, nextStreakHit: streakHit + 1, nextStreakMiss: 0, direction: 'hold' };
  }
  if (accuracyPct < 40 || (accuracyPct < 55 && streakMiss >= 1)) {
    const down = Math.max(min, clamped - 1);
    return {
      nextLevel: down,
      nextStreakHit: 0,
      nextStreakMiss: 0,
      direction: down < clamped ? 'down' : 'hold',
    };
  }
  if (accuracyPct < 60) {
    return { nextLevel: clamped, nextStreakHit: 0, nextStreakMiss: streakMiss + 1, direction: 'hold' };
  }
  return { nextLevel: clamped, nextStreakHit: 0, nextStreakMiss: 0, direction: 'hold' };
}

export function recommendWeakestDrill(state: AdaptiveDrillState): AdaptiveDrillTrack {
  const order: AdaptiveDrillTrack[] = ['verbal_logic', 'digit_span', 'grid_span', 'n_back'];
  const untouched = order.find((t) => state.tracks[t].sessionsCount === 0);
  if (untouched) return untouched;

  let weakest: AdaptiveDrillTrack = 'verbal_logic';
  let lowestScore = Number.POSITIVE_INFINITY;
  for (const track of order) {
    const acc = state.tracks[track].lastAccuracyPct ?? 0;
    if (acc < lowestScore) {
      lowestScore = acc;
      weakest = track;
    }
  }
  return weakest;
}

export function loadAdaptiveDrillState(): AdaptiveDrillState {
  if (typeof window === 'undefined') return createDefaultAdaptiveState();
  try {
    const raw = window.localStorage.getItem(ADAPTIVE_DRILLS_STORAGE_KEY);
    if (!raw) return createDefaultAdaptiveState();
    const parsed = JSON.parse(raw) as Partial<AdaptiveDrillState>;
    if (!parsed || parsed.version !== 1 || !parsed.tracks) {
      return createDefaultAdaptiveState();
    }
    const base = createDefaultAdaptiveState();
    (['verbal_logic', 'digit_span', 'grid_span', 'n_back'] as AdaptiveDrillTrack[]).forEach((t) => {
      const saved = parsed.tracks?.[t];
      if (saved && typeof saved.level === 'number') {
        const lim = TRACK_LIMITS[t];
        const safeLevel = Math.max(lim.min, Math.min(lim.max, Math.round(saved.level)));
        base.tracks[t] = {
          level: safeLevel,
          streakHit: typeof saved.streakHit === 'number' ? Math.max(0, saved.streakHit) : 0,
          streakMiss: typeof saved.streakMiss === 'number' ? Math.max(0, saved.streakMiss) : 0,
          sessionsCount: typeof saved.sessionsCount === 'number' ? Math.max(0, saved.sessionsCount) : 0,
          lastAccuracyPct: typeof saved.lastAccuracyPct === 'number' ? saved.lastAccuracyPct : null,
          bestLevel: typeof saved.bestLevel === 'number' ? Math.max(safeLevel, saved.bestLevel) : safeLevel,
        };
      }
    });
    if (Array.isArray(parsed.history)) {
      base.history = parsed.history.slice(0, 15);
    }
    return base;
  } catch {
    return createDefaultAdaptiveState();
  }
}

export function saveAdaptiveDrillState(state: AdaptiveDrillState): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(ADAPTIVE_DRILLS_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors
  }
}

export function pickVerbalLogicRound(level: number, count = 4): VerbalLogicItem[] {
  const safeLevel = Math.max(1, Math.min(3, Math.round(level)));
  const sameLevel = VERBAL_LOGIC_BANK.filter((q) => q.difficulty === safeLevel);
  const neighbors = VERBAL_LOGIC_BANK.filter((q) => Math.abs(q.difficulty - safeLevel) === 1);
  const pool = [...sameLevel, ...neighbors];
  // Shuffle deterministically within session using Fisher-Yates
  const target = sameLevel.slice();
  for (let i = target.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [target[i], target[j]] = [target[j], target[i]];
  }
  const result = target.slice(0, count);
  for (const item of pool) {
    if (result.length >= count) break;
    if (!result.some((x) => x.id === item.id)) {
      result.push(item);
    }
  }
  return result;
}
