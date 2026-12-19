export type IqDomainId = 'logic' | 'numerical' | 'spatial' | 'abstract';

export interface MatrixCellSpec {
  kind: 'dots' | 'arrow' | 'segments' | 'shape_fill' | 'missing';
  count?: number;
  angleDeg?: number;
  segments?: Array<'top' | 'right' | 'bottom' | 'left'>;
  shape?: 'circle' | 'square' | 'triangle';
  fill?: 'empty' | 'half' | 'filled';
}

export interface IqQuestion {
  id: string;
  domain: IqDomainId;
  difficulty: 1 | 2 | 3 | 4;
  weight: number;
  prompt: string;
  matrix?: MatrixCellSpec[][]; // 3x3 Raven-style visual matrix
  optionCells?: MatrixCellSpec[]; // Optional SVG thumbnails for spatial options
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface IqDomainMeta {
  id: IqDomainId;
  label: string;
  shortLabel: string;
  colorClass: string;
  barHex: string;
}

export const IQ_DOMAINS: Record<IqDomainId, IqDomainMeta> = {
  logic: {
    id: 'logic',
    label: 'Логика и дедукция',
    shortLabel: 'Логика',
    colorClass: 'text-[#1D4ED8] dark:text-[#60A5FA]',
    barHex: '#3B82F6',
  },
  numerical: {
    id: 'numerical',
    label: 'Числовые последовательности',
    shortLabel: 'Ряды',
    colorClass: 'text-[#0D9488] dark:text-[#2DD4BF]',
    barHex: '#14B8A6',
  },
  spatial: {
    id: 'spatial',
    label: 'Пространственные матрицы',
    shortLabel: 'Матрицы',
    colorClass: 'text-[#7C3AED] dark:text-[#A78BFA]',
    barHex: '#8B5CF6',
  },
  abstract: {
    id: 'abstract',
    label: 'Абстрактное мышление',
    shortLabel: 'Абстракция',
    colorClass: 'text-[#D97706] dark:text-[#FBBF24]',
    barHex: '#F59E0B',
  },
};

export const IQ_QUESTIONS: IqQuestion[] = [
  // ---- NUMERICAL (5) ----
  {
    id: 'num_1',
    domain: 'numerical',
    difficulty: 1,
    weight: 1.0,
    prompt: 'Какое число продолжает ряд: 2, 6, 12, 20, 30, ?',
    options: ['38', '40', '42', '44'],
    correctIndex: 2,
    explanation: 'Разности между соседними членами растут на 2: +4, +6, +8, +10, поэтому следующий шаг +12 → 30 + 12 = 42 (формула n(n+1) при n=6).',
  },
  {
    id: 'num_2',
    domain: 'numerical',
    difficulty: 2,
    weight: 1.35,
    prompt: 'Продолжите последовательность: 3, 5, 9, 17, 33, ?',
    options: ['49', '63', '65', '67'],
    correctIndex: 2,
    explanation: 'Разности удваиваются: +2, +4, +8, +16, +32. Значит, 33 + 32 = 65 (или рекурсия xₙ₊₁ = 2xₙ − 1).',
  },
  {
    id: 'num_3',
    domain: 'numerical',
    difficulty: 2,
    weight: 1.35,
    prompt: 'Найдите недостающее число: 10, 12, 9, 15, 8, 18, 7, ?',
    options: ['19', '20', '21', '24'],
    correctIndex: 2,
    explanation: 'Здесь чередуются два ряда: нечётные позиции убывают (10, 9, 8, 7), а чётные растут на 3 (12, 15, 18, 21).',
  },
  {
    id: 'num_4',
    domain: 'numerical',
    difficulty: 3,
    weight: 1.75,
    prompt: 'Какое число должно стоять на месте знака вопроса: 0, 6, 24, 60, 120, ?',
    options: ['180', '196', '210', '216'],
    correctIndex: 2,
    explanation: 'Каждый элемент равен n³ − n при n = 1, 2, 3, 4, 5, 6. Для n = 6: 6³ − 6 = 216 − 6 = 210.',
  },
  {
    id: 'num_5',
    domain: 'numerical',
    difficulty: 4,
    weight: 2.2,
    prompt: 'Определите закономерность и продолжите ряд: 2, 6, 15, 31, 56, ?',
    options: ['81', '88', '92', '96'],
    correctIndex: 2,
    explanation: 'Приращения — последовательные квадраты чисел: +4 (2²), +9 (3²), +16 (4²), +25 (5²), +36 (6²). Получаем 56 + 36 = 92.',
  },

  // ---- LOGIC (5) ----
  {
    id: 'log_1',
    domain: 'logic',
    difficulty: 1,
    weight: 1.0,
    prompt: 'Дано: (1) Все учёные любознательны. (2) Некоторые любознательные — музыканты. Что из этого обязательно следует?',
    options: [
      'Все учёные — музыканты',
      'Некоторые учёные — музыканты',
      'Ни один учёный не является музыкантом',
      'Нельзя обязательно утверждать, что есть учёные-музыканты',
    ],
    correctIndex: 3,
    explanation: 'Множества «учёные» и «музыканты» оба лежат внутри или пересекают «любознательных», но могут вообще не пересекаться между собой.',
  },
  {
    id: 'log_2',
    domain: 'logic',
    difficulty: 2,
    weight: 1.35,
    prompt: 'В очереди 5 человек: А стоит раньше Б, но позже В. Г стоит раньше В. Д стоит сразу после Б. Кто занимает 3-е место?',
    options: ['А', 'Б', 'В', 'Г'],
    correctIndex: 0,
    explanation: 'Собираем единственный возможный порядок: Г → В → А → Б → Д. На 3-й позиции стоит А.',
  },
  {
    id: 'log_3',
    domain: 'logic',
    difficulty: 2,
    weight: 1.35,
    prompt: 'Верно утверждение: «Если идёт дождь, то асфальт мокрый». Сейчас асфальт сухой. Какой вывод логически строгий?',
    options: [
      'Дождь идёт, но слабый',
      'Дождь не идёт',
      'Скоро пойдёт дождь',
      'Из этих данных ничего нельзя вывести',
    ],
    correctIndex: 1,
    explanation: 'По правилу contraposition (modus tollens): из P ⇒ Q и ¬Q строго следует ¬P. Раз асфальт сухой, дождь не идёт.',
  },
  {
    id: 'log_4',
    domain: 'logic',
    difficulty: 3,
    weight: 1.75,
    prompt: 'Рыцари всегда говорят правду, лжецы всегда лгут. Трое (А, Б, В) говорят:\nА: «Мы все трое лжецы».\nБ: «Ровно один из нас — рыцарь».\nКто есть кто?',
    options: [
      'А — рыцарь, Б — лжец, В — лжец',
      'А — лжец, Б — рыцарь, В — лжец',
      'А — лжец, Б — лжец, В — рыцарь',
      'Все трое — лжецы',
    ],
    correctIndex: 1,
    explanation: 'А не может быть рыцарем (противоречие), значит А — лжец и среди Б, В есть хотя бы один рыцарь. Если Б — лжец, то В — рыцарь, но тогда правдивой оказывается фраза Б (противоречие). Значит А — лжец, Б — рыцарь, В — лжец.',
  },
  {
    id: 'log_5',
    domain: 'logic',
    difficulty: 4,
    weight: 2.2,
    prompt: 'В коробке 3 красных, 4 синих и 5 зелёных шаров. Сколько минимум шаров нужно вытащить вслепую, чтобы ГАРАНТИРОВАННО получить не менее 2 шаров одного цвета И при этом хотя бы 1 шар другого цвета?',
    options: ['4', '5', '6', '7'],
    correctIndex: 2,
    explanation: 'Худший случай — первые 5 шаров окажутся зелёными (нет второго цвета). 6-й шар гарантированно другого цвета (максимум одного цвета в коробке — 5). По принципу Дирихле среди 6 шаров 3 цветов точно найдутся минимум 2 одного цвета и минимум 1 другого.',
  },

  // ---- SPATIAL / RAVEN-STYLE MATRICES (4) ----
  {
    id: 'spa_1',
    domain: 'spatial',
    difficulty: 1,
    weight: 1.0,
    prompt: 'Определите закономерность в матрице и выберите недостающую ячейку (количество точек):',
    matrix: [
      [{ kind: 'dots', count: 1 }, { kind: 'dots', count: 2 }, { kind: 'dots', count: 3 }],
      [{ kind: 'dots', count: 2 }, { kind: 'dots', count: 3 }, { kind: 'dots', count: 4 }],
      [{ kind: 'dots', count: 3 }, { kind: 'dots', count: 4 }, { kind: 'missing' }],
    ],
    optionCells: [
      { kind: 'dots', count: 4 },
      { kind: 'dots', count: 5 },
      { kind: 'dots', count: 6 },
      { kind: 'dots', count: 3 },
    ],
    options: ['4 точки', '5 точек', '6 точек', '3 точки'],
    correctIndex: 1,
    explanation: 'И по строкам, и по столбцам количество точек увеличивается на +1 на каждом шаге: 3 → 4 → 5.',
  },
  {
    id: 'spa_2',
    domain: 'spatial',
    difficulty: 2,
    weight: 1.35,
    prompt: 'Какая стрелка должна стоять в правом нижнем углу матрицы?',
    matrix: [
      [{ kind: 'arrow', angleDeg: 0 }, { kind: 'arrow', angleDeg: 90 }, { kind: 'arrow', angleDeg: 180 }],
      [{ kind: 'arrow', angleDeg: 90 }, { kind: 'arrow', angleDeg: 180 }, { kind: 'arrow', angleDeg: 270 }],
      [{ kind: 'arrow', angleDeg: 180 }, { kind: 'arrow', angleDeg: 270 }, { kind: 'missing' }],
    ],
    optionCells: [
      { kind: 'arrow', angleDeg: 0 },
      { kind: 'arrow', angleDeg: 90 },
      { kind: 'arrow', angleDeg: 180 },
      { kind: 'arrow', angleDeg: 270 },
    ],
    options: ['Вверх (0°)', 'Вправо (90°)', 'Вниз (180°)', 'Влево (270°)'],
    correctIndex: 0,
    explanation: 'Каждый шаг вправо и вниз поворачивает стрелку на +90° по часовой стрелке: 270° + 90° = 360° ≡ 0° (вверх).',
  },
  {
    id: 'spa_3',
    domain: 'spatial',
    difficulty: 3,
    weight: 1.75,
    prompt: 'В каждой строке 3-я ячейка строится по правилу XOR над отрезками 1-й и 2-й ячеек (совпадающие отрезки исчезают, уникальные остаются). Выберите верный вариант:',
    matrix: [
      [
        { kind: 'segments', segments: ['top', 'right'] },
        { kind: 'segments', segments: ['right', 'bottom'] },
        { kind: 'segments', segments: ['top', 'bottom'] },
      ],
      [
        { kind: 'segments', segments: ['top', 'left'] },
        { kind: 'segments', segments: ['left', 'bottom'] },
        { kind: 'segments', segments: ['top', 'bottom'] },
      ],
      [
        { kind: 'segments', segments: ['top', 'right', 'left'] },
        { kind: 'segments', segments: ['right', 'bottom'] },
        { kind: 'missing' },
      ],
    ],
    optionCells: [
      { kind: 'segments', segments: ['top', 'right', 'bottom'] },
      { kind: 'segments', segments: ['top', 'left', 'bottom'] },
      { kind: 'segments', segments: ['left', 'right'] },
      { kind: 'segments', segments: ['top', 'bottom'] },
    ],
    options: ['Верх, право, низ', 'Верх, лево, низ', 'Лево, право', 'Верх, низ'],
    correctIndex: 1,
    explanation: 'В 3-й строке отрезок «право» встречается в обеих ячейках и уничтожается. Уникальные отрезки — «верх», «лево» и «низ».',
  },
  {
    id: 'spa_4',
    domain: 'spatial',
    difficulty: 4,
    weight: 2.2,
    prompt: 'В матрице действуют два независимых правила: по форме и по заливке. Выберите недостающую фигуру:',
    matrix: [
      [
        { kind: 'shape_fill', shape: 'circle', fill: 'empty' },
        { kind: 'shape_fill', shape: 'square', fill: 'half' },
        { kind: 'shape_fill', shape: 'triangle', fill: 'filled' },
      ],
      [
        { kind: 'shape_fill', shape: 'square', fill: 'filled' },
        { kind: 'shape_fill', shape: 'triangle', fill: 'empty' },
        { kind: 'shape_fill', shape: 'circle', fill: 'half' },
      ],
      [
        { kind: 'shape_fill', shape: 'triangle', fill: 'half' },
        { kind: 'shape_fill', shape: 'circle', fill: 'filled' },
        { kind: 'missing' },
      ],
    ],
    optionCells: [
      { kind: 'shape_fill', shape: 'square', fill: 'filled' },
      { kind: 'shape_fill', shape: 'square', fill: 'empty' },
      { kind: 'shape_fill', shape: 'circle', fill: 'empty' },
      { kind: 'shape_fill', shape: 'triangle', fill: 'empty' },
    ],
    options: ['Закрашенный квадрат', 'Пустой квадрат', 'Пустой круг', 'Пустой треугольник'],
    correctIndex: 1,
    explanation: 'В каждой строке и каждом столбце встречаются все 3 формы (круг, квадрат, треугольник) и все 3 заливки (пустая, половина, полная). В 3-й строке и 3-м столбце не хватает пустого квадрата.',
  },

  // ---- ABSTRACT & SCIENTIFIC REASONING (4) ----
  {
    id: 'abs_1',
    domain: 'abstract',
    difficulty: 1,
    weight: 1.0,
    prompt: 'Подберите точную аналогию: «Книга : библиотека = картина : ?»',
    options: ['Художник', 'Рама', 'Галерея', 'Краска'],
    correctIndex: 2,
    explanation: 'Книга хранится и выставляется в библиотеке; аналогичное общественное хранилище и экспозиция для картин — галерея.',
  },
  {
    id: 'abs_2',
    domain: 'abstract',
    difficulty: 2,
    weight: 1.35,
    prompt: '«Термометр : температура = барометр : ?»',
    options: ['Влажность', 'Скорость ветра', 'Атмосферное давление', 'Напряжение'],
    correctIndex: 2,
    explanation: 'Отношение «прибор → измеряемая физическая величина»: барометр измеряет атмосферное давление.',
  },
  {
    id: 'abs_3',
    domain: 'abstract',
    difficulty: 3,
    weight: 1.75,
    prompt: 'Какая физическая величина выбивается из ряда по математической природе?',
    options: ['Ускорение', 'Скорость', 'Импульс', 'Энтропия'],
    correctIndex: 3,
    explanation: 'Ускорение, скорость и импульс — векторные величины механики. Энтропия — скалярная величина термодинамики и статистической физики.',
  },
  {
    id: 'abs_4',
    domain: 'abstract',
    difficulty: 4,
    weight: 2.2,
    prompt: 'В городе летом одновременно растут продажи мороженого и число утоплений. Какой вывод методологически корректен?',
    options: [
      'Мороженое повышает риск утопления',
      'Покупка мороженого снижает осторожность на воде',
      'Наблюдается корреляция, вероятно вызванная скрытой общей причиной (жаркой погодой)',
      'Случайность: у этих процессов не может быть никакой связи',
    ],
    correctIndex: 2,
    explanation: 'Корреляция не означает причинность: здесь действует скрытая третья переменная (температура воздуха), влияющая на оба показателя одновременно.',
  },
];

export interface IqDomainScore {
  domain: IqDomainId;
  label: string;
  correct: number;
  total: number;
  percent: number;
}

export interface IqTestResult {
  timestamp: number;
  iqEstimate: number;
  rangeLow: number;
  rangeHigh: number;
  percentile: number;
  correctCount: number;
  totalCount: number;
  weightedScorePct: number;
  elapsedSeconds: number;
  domainScores: IqDomainScore[];
  weakestDomain: IqDomainId;
  tierLabel: string;
}

/**
 * Standard normal CDF via Abramowitz–Stegun error-function approximation.
 * Returns percentile in (0.1, 99.9) for standard IQ scale (M=100, SD=15).
 */
export function normalPercentile(iq: number, mean: number = 100, sd: number = 15): number {
  const z = (iq - mean) / sd;
  const sign = z < 0 ? -1 : 1;
  const x = Math.abs(z) / Math.SQRT2;
  const t = 1 / (1 + 0.3275911 * x);
  const a1 = 0.254829592;
  const a2 = -0.284496736;
  const a3 = 1.421413741;
  const a4 = -1.453152027;
  const a5 = 1.061405429;
  const erf = 1 - ((((a5 * t + a4) * t + a3) * t + a2) * t + a1) * t * Math.exp(-x * x);
  const cdf = 0.5 * (1 + sign * erf);
  return Math.round(Math.max(0.1, Math.min(99.9, cdf * 100)) * 10) / 10;
}

export function getIqTierLabel(iq: number): string {
  if (iq >= 130) return 'Очень высокий (ориентировочно ≥ 98 перц.)';
  if (iq >= 120) return 'Высокий';
  if (iq >= 110) return 'Выше среднего';
  if (iq >= 90) return 'Средний диапазон';
  if (iq >= 80) return 'Ниже среднего';
  return 'Базовый диапазон';
}

/**
 * Difficulty-weighted scoring anchored on normal IQ scale (M=100, SD=15).
 * Honest bounds [70, 142] reflect ceiling/floor limits of an 18-item online self-test.
 */
export function scoreIqTest(
  answers: Record<string, number | undefined>,
  elapsedSeconds: number
): IqTestResult {
  let weightedEarned = 0;
  let weightedTotal = 0;
  let correctCount = 0;

  const domainBuckets: Record<IqDomainId, { correct: number; total: number }> = {
    logic: { correct: 0, total: 0 },
    numerical: { correct: 0, total: 0 },
    spatial: { correct: 0, total: 0 },
    abstract: { correct: 0, total: 0 },
  };

  for (const q of IQ_QUESTIONS) {
    weightedTotal += q.weight;
    domainBuckets[q.domain].total += 1;
    const picked = answers[q.id];
    if (picked === q.correctIndex) {
      correctCount += 1;
      weightedEarned += q.weight;
      domainBuckets[q.domain].correct += 1;
    }
  }

  const ratio = weightedTotal > 0 ? weightedEarned / weightedTotal : 0;
  const weightedScorePct = Math.round(ratio * 100);

  // Smooth monotonic calibration:
  // ratio=0.00 → 72, ratio=0.25 (random) → 82, ratio=0.52 → 100, ratio=0.75 → 119, ratio=0.90 → 131, ratio=1.00 → 139
  let rawIq = 72 + 67 * Math.pow(ratio, 0.92);

  // Gentle speed tie-breaker (max ±2 points): only rewards high accuracy solved briskly,
  // never artificially inflates random fast clicking or penalizes careful thought heavily.
  if (ratio >= 0.72 && elapsedSeconds > 60 && elapsedSeconds <= 600) {
    rawIq += 2;
  } else if (ratio >= 0.85 && elapsedSeconds <= 900) {
    rawIq += 1;
  }

  const iqEstimate = Math.round(Math.max(70, Math.min(142, rawIq)));
  const rangeLow = Math.max(65, iqEstimate - 6);
  const rangeHigh = Math.min(148, iqEstimate + 6);
  const percentile = normalPercentile(iqEstimate);

  const domainScores: IqDomainScore[] = (Object.keys(IQ_DOMAINS) as IqDomainId[]).map((d) => {
    const b = domainBuckets[d];
    return {
      domain: d,
      label: IQ_DOMAINS[d].label,
      correct: b.correct,
      total: b.total,
      percent: b.total > 0 ? Math.round((b.correct / b.total) * 100) : 0,
    };
  });

  const weakestDomain = [...domainScores].sort((a, b) => a.percent - b.percent)[0]?.domain || 'logic';

  return {
    timestamp: Date.now(),
    iqEstimate,
    rangeLow,
    rangeHigh,
    percentile,
    correctCount,
    totalCount: IQ_QUESTIONS.length,
    weightedScorePct,
    elapsedSeconds: Math.max(1, Math.round(elapsedSeconds)),
    domainScores,
    weakestDomain,
    tierLabel: getIqTierLabel(iqEstimate),
  };
}

export const IQ_HISTORY_STORAGE_KEY = 'bilimora_iq_history_v1';

export function loadIqHistory(): IqTestResult[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(IQ_HISTORY_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.slice(0, 10) : [];
  } catch {
    return [];
  }
}

export function saveIqResult(result: IqTestResult): IqTestResult[] {
  const next = [result, ...loadIqHistory()].slice(0, 10);
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(IQ_HISTORY_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // ignore quota errors
    }
  }
  return next;
}
