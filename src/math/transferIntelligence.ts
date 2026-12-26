/**
 * Bilimora Priority One — Transfer Intelligence Engine.
 *
 * Distinguishes mechanical memorization of familiar problem templates from
 * genuine principle transfer across novel wordings, new scientific domains,
 * added constraints, and incomplete-data traps.
 */

export type TransferVariantKind =
  | 'familiar_practice'
  | 'reworded_context'
  | 'cross_domain'
  | 'extra_constraint'
  | 'incomplete_data';

export type PrincipleId =
  | 'exponential_half_life'
  | 'invariant_momentum'
  | 'marginal_optimum'
  | 'graph_degree_parity';

export interface TransferChallengeItem {
  taskId: string;
  principleId: PrincipleId;
  principleTitle: string;
  domain: string;
  variantKind: TransferVariantKind;
  isTrueTransfer: boolean; // false for familiar_practice, true for real transfer conditions
  difficulty: 1 | 2 | 3;
  prompt: string;
  givenFacts: string[];
  question: string;
  expectedKind: 'numeric' | 'unidentifiable';
  expectedValue?: number;
  unit?: string;
  toleranceRel?: number;
  expectedExplanationCues: string[];
  hintConceptual: string;
  antiMemorizationNote: string;
}

export interface TransferAttemptRecord {
  id: string;
  timestamp: string;
  taskId: string;
  principleId: PrincipleId;
  domain: string;
  variantKind: TransferVariantKind;
  isTrueTransfer: boolean;
  difficulty: 1 | 2 | 3;
  correct: boolean;
  identifiedIncompleteData?: boolean;
  usedHint: boolean;
  explanationText?: string;
}

export interface KnowledgeApplicationNode {
  principleId: PrincipleId;
  principleTitle: string;
  familiarPassed: number;
  familiarTotal: number;
  transferDomainsMastered: string[];
  transferDomainsAttempted: string[];
  status: 'untested' | 'familiar_only' | 'emerging_transfer' | 'proven_transfer';
}

export interface TransferAnalyticsReport {
  hasSufficientData: boolean;
  totalAttempts: number;
  familiarAttempts: number;
  familiarAccuracyPct: number | null;
  trueTransferAttempts: number;
  trueTransferAccuracyPct: number | null;
  memorizationGapPct: number | null; // familiar - transfer
  memorizationWarning: string | null;
  calibratedDifficultyByPrinciple: Record<PrincipleId, 1 | 2 | 3>;
  applicationGraph: KnowledgeApplicationNode[];
  limitations: string[];
}

export const PRINCIPLE_METADATA: Record<
  PrincipleId,
  { titleRu: string; invariantFormula: string; familiarDomain: string; transferDomains: string[] }
> = {
  exponential_half_life: {
    titleRu: 'Экспоненциальное масштабирование с характерным периодом',
    invariantFormula: 'N(t) = N0 * 2^(-t / T)',
    familiarDomain: 'Ядерная физика (радиоактивный распад)',
    transferDomains: ['Фармакокинетика (выведение лекарства)', 'Теплофизика зонда (остывание)', 'Неполные данные'],
  },
  invariant_momentum: {
    titleRu: 'Закон сохранения векторного импульса в замкнутой системе',
    invariantFormula: 'm1 * v1 + m2 * v2 = const',
    familiarDomain: 'Механика (столкновение тележек)',
    transferDomains: ['Космонавтика (коррекция спутника)', 'Гидрореактивный импульс (добавлено трение/масса)'],
  },
  marginal_optimum: {
    titleRu: 'Экстремум квадратичной / логистической модели роста',
    invariantFormula: 'dF/dx = 0 -> x* = вершине параболы',
    familiarDomain: 'Геометрия / кинематика (максимум высоты)',
    transferDomains: ['Экология (максимальный прирост популяции)', 'Сетевая инженерия (пропускная способность)'],
  },
  graph_degree_parity: {
    titleRu: 'Инвариант чётности суммы степеней вершин графа',
    invariantFormula: 'sum(deg(v)) = 2 * |E|',
    familiarDomain: 'Теория графов (подсчёт рёбер)',
    transferDomains: ['Робототехника (связь роя дронов)', 'Условие невозможности сети'],
  },
};

function seededPick(seed: number, options: number[]): number {
  const idx = Math.abs(Math.floor(seed)) % options.length;
  return options[idx];
}

/**
 * Generates parametric familiar or genuine-transfer problems so learners cannot
 * pass by memorizing static numbers from prior turns.
 */
export function generateParametricTransferTask(params: {
  principleId: PrincipleId;
  variantKind: TransferVariantKind;
  difficulty?: 1 | 2 | 3;
  seed?: number;
}): TransferChallengeItem {
  const seed = Math.abs(Math.round(params.seed ?? Date.now()));
  const difficulty: 1 | 2 | 3 = params.difficulty ?? 2;
  const meta = PRINCIPLE_METADATA[params.principleId];

  if (params.principleId === 'exponential_half_life') {
    const n0 = seededPick(seed, [80, 120, 160, 240, 320]);
    const halfLife = seededPick(seed + 3, [2, 3, 4, 6]);
    const cycles = difficulty === 1 ? 2 : difficulty === 2 ? 3 : 4;
    const t = halfLife * cycles;
    const expected = n0 / Math.pow(2, cycles);

    if (params.variantKind === 'familiar_practice') {
      return {
        taskId: `tr_${params.principleId}_fam_${seed}`,
        principleId: params.principleId,
        principleTitle: meta.titleRu,
        domain: 'Ядерная физика',
        variantKind: 'familiar_practice',
        isTrueTransfer: false,
        difficulty,
        prompt: `Образец радиоактивного изотопа имеет начальную массу ${n0} г и период полураспада ${halfLife} ч.`,
        givenFacts: [`N0 = ${n0} г`, `T_1/2 = ${halfLife} ч`, `t = ${t} ч`],
        question: `Сколько граммов нераспавшегося изотопа останется через ${t} ч?`,
        expectedKind: 'numeric',
        expectedValue: expected,
        unit: 'г',
        toleranceRel: 0.02,
        expectedExplanationCues: ['число полураспадов', 'деление на 2', 't / T'],
        hintConceptual: 'Найдите, сколько раз интервал T_1/2 укладывается в общее время t.',
        antiMemorizationNote: 'Повторение в знакомой теме: засчитывается как практика, но НЕ как перенос знаний.',
      };
    }

    if (params.variantKind === 'incomplete_data') {
      return {
        taskId: `tr_${params.principleId}_inc_${seed}`,
        principleId: params.principleId,
        principleTitle: meta.titleRu,
        domain: 'Фармакокинетика (неполные данные)',
        variantKind: 'incomplete_data',
        isTrueTransfer: true,
        difficulty,
        prompt: `В кровь пациента введено ${n0} мг препарата. Известно, что за ${t} ч концентрация снизилась до ${expected} мг, но пациент через ${halfLife} ч получил неизвестную дополнительную инъекцию, а данные о скорости метаболизма печени отсутствуют.`,
        givenFacts: [`N0 = ${n0} мг`, `дополнительная инъекция неизвестной массы Δm`],
        question: `Можно ли однозначно вычислить период полувыведения T_1/2 только по этим данным? Если невозможно — введите слово «недостаточно».`,
        expectedKind: 'unidentifiable',
        expectedExplanationCues: ['неизвестна доза', 'нарушена замкнутость', 'недостаточно данных'],
        hintConceptual: 'Проверьте, выполняется ли базовое условие применимости закона убывания без внешнего притока вещества.',
        antiMemorizationNote: 'Тест на различение неполных данных и слепого подставления знакомой формулы.',
      };
    }

    return {
      taskId: `tr_${params.principleId}_${params.variantKind}_${seed}`,
      principleId: params.principleId,
      principleTitle: meta.titleRu,
      domain: params.variantKind === 'extra_constraint' ? 'Теплофизика зонда' : 'Фармакокинетика',
      variantKind: params.variantKind,
      isTrueTransfer: true,
      difficulty,
      prompt:
        params.variantKind === 'extra_constraint'
          ? `Избыточная температура ΔT космического радиатора снижается вдвое каждые ${halfLife} ч. Начальный перегрев составлял ΔT₀ = ${n0} °C, а минимальный безопасный порог работы электроники — ${expected} °C (фоновая температура среды постоянна).`
          : `После приёма препарата в плазме крови оказалось ${n0} мг активного вещества. Организм очищает половину текущей концентрации каждые ${halfLife} ч.`,
      givenFacts: [`начальная величина = ${n0}`, `период уменьшения вдвое = ${halfLife} ч`],
      question:
        params.variantKind === 'extra_constraint'
          ? `Через сколько часов перегрев ΔT опустится ровно до порога ${expected} °C?`
          : `Сколько мг препарата останется через ${t} ч?`,
      expectedKind: 'numeric',
      expectedValue: params.variantKind === 'extra_constraint' ? t : expected,
      unit: params.variantKind === 'extra_constraint' ? 'ч' : 'мг',
      toleranceRel: 0.02,
      expectedExplanationCues: ['экспоненциальный закон', 'инвариант половинного периода'],
      hintConceptual: 'Сведите биомедицинскую/тепловую задачу к той же модели деления на 2 за фиксированный период.',
      antiMemorizationNote: 'Межпредметный перенос того же математического инварианта в новую область.',
    };
  }

  if (params.principleId === 'invariant_momentum') {
    const m1 = seededPick(seed, [2, 3, 4, 5]);
    const v1 = seededPick(seed + 1, [6, 8, 10, 12]);
    const m2 = m1 * seededPick(seed + 2, [2, 3, 4]);
    const expectedV = (m1 * v1) / (m1 + m2);

    if (params.variantKind === 'familiar_practice') {
      return {
        taskId: `tr_${params.principleId}_fam_${seed}`,
        principleId: params.principleId,
        principleTitle: meta.titleRu,
        domain: 'Классическая механика',
        variantKind: 'familiar_practice',
        isTrueTransfer: false,
        difficulty,
        prompt: `Тележка массой ${m1} кг движется со скоростью ${v1} м/с и сцепляется с покоящейся тележкой массой ${m2} кг.`,
        givenFacts: [`m1 = ${m1} кг`, `v1 = ${v1} м/с`, `m2 = ${m2} кг`, `v2 = 0`],
        question: `Найдите общую скорость тележек после сцепки (м/с).`,
        expectedKind: 'numeric',
        expectedValue: Number(expectedV.toFixed(4)),
        unit: 'м/с',
        toleranceRel: 0.02,
        expectedExplanationCues: ['m1*v1 = (m1+m2)*u'],
        hintConceptual: 'Сравните суммарный импульс до и после сцепления.',
        antiMemorizationNote: 'Базовая задача из школьного учебника — не засчитывается как междоменный перенос.',
      };
    }

    if (params.variantKind === 'incomplete_data') {
      return {
        taskId: `tr_${params.principleId}_inc_${seed}`,
        principleId: params.principleId,
        principleTitle: meta.titleRu,
        domain: 'Космонавтика (неполные данные)',
        variantKind: 'incomplete_data',
        isTrueTransfer: true,
        difficulty,
        prompt: `Микроспутник захватил космический фрагмент, после чего их общая скорость составила ${expectedV.toFixed(2)} м/с. Известна только начальная скорость спутника ${v1} м/с; массы обоих объектов неизвестны.`,
        givenFacts: [`v_init = ${v1} м/с`, `u_after = ${expectedV.toFixed(2)} м/с`],
        question: `Можно ли однозначно найти массу спутника m1 (в кг)? Если нет — введите «недостаточно».`,
        expectedKind: 'unidentifiable',
        expectedExplanationCues: ['известно только отношение масс', 'недостаточно данных'],
        hintConceptual: 'Из уравнения импульса выражается лишь отношение m1/m2, но не абсолютная масса в килограммах.',
        antiMemorizationNote: 'Проверка понимания размерного и алгебраического ограничения инварианта.',
      };
    }

    return {
      taskId: `tr_${params.principleId}_${params.variantKind}_${seed}`,
      principleId: params.principleId,
      principleTitle: meta.titleRu,
      domain: 'Космонавтика',
      variantKind: params.variantKind,
      isTrueTransfer: true,
      difficulty,
      prompt: `Автоматический модуль массой ${m1} кг подлетает в невесомости со скоростью ${v1} м/с к неподвижному контейнеру массой ${m2} кг и жёстко стыкуется с ним (внешние силы пренебрежимо малы).`,
      givenFacts: [`m_модуля = ${m1} кг`, `v = ${v1} м/с`, `m_контейнера = ${m2} кг`],
      question: `Какую скорость приобретёт связка модуль + контейнер после стыковки (м/с)?`,
      expectedKind: 'numeric',
      expectedValue: Number(expectedV.toFixed(4)),
      unit: 'м/с',
      toleranceRel: 0.02,
      expectedExplanationCues: ['замкнутая система', 'сохранение импульса'],
      hintConceptual: 'Замкнутость системы в невесомости позволяет перенести формулу неупругого взаимодействия.',
      antiMemorizationNote: 'Перенос принципа сохранения в аэрокосмический контекст.',
    };
  }

  if (params.principleId === 'marginal_optimum') {
    const k = seededPick(seed, [20, 40, 60, 80, 100]);
    const opt = k / 2;

    if (params.variantKind === 'familiar_practice') {
      return {
        taskId: `tr_${params.principleId}_fam_${seed}`,
        principleId: params.principleId,
        principleTitle: meta.titleRu,
        domain: 'Алгебра / геометрия',
        variantKind: 'familiar_practice',
        isTrueTransfer: false,
        difficulty,
        prompt: `Сумма двух сторон прямоугольника равна ${k} м, площадь S(x) = x(${k} - x).`,
        givenFacts: [`S(x) = ${k}x - x^2`],
        question: `При каком значении x площадь максимальна?`,
        expectedKind: 'numeric',
        expectedValue: opt,
        unit: 'м',
        toleranceRel: 0.01,
        expectedExplanationCues: ['экстремум параболы', 'производная равна нулю'],
        hintConceptual: 'Найдите точку максимума квадратичной функции -x^2 + Kx.',
        antiMemorizationNote: 'Знакомый шаблон максимума параболы.',
      };
    }

    if (params.variantKind === 'incomplete_data') {
      return {
        taskId: `tr_${params.principleId}_inc_${seed}`,
        principleId: params.principleId,
        principleTitle: meta.titleRu,
        domain: 'Экономика производства (неполные данные)',
        variantKind: 'incomplete_data',
        isTrueTransfer: true,
        difficulty,
        prompt: `Известно, что выручка фирмы линейно падает с объёмом скидок, а издержки на единицу товара положительны, однако точный коэффициент эластичности и верхняя граница спроса в условии не заданы.`,
        givenFacts: [`Функция прибыли зависит от неизвестных параметров спроса`],
        question: `Можно ли однозначно назвать числовой оптимальный объём выпуска N? Если нет — введите «недостаточно».`,
        expectedKind: 'unidentifiable',
        expectedExplanationCues: ['не заданы параметры', 'недостаточно данных'],
        hintConceptual: 'Проверьте, можно ли вычислить точку обнуления производной без численных коэффициентов модели.',
        antiMemorizationNote: 'Ловушка неполноты параметров для оптимизационных задач.',
      };
    }

    return {
      taskId: `tr_${params.principleId}_${params.variantKind}_${seed}`,
      principleId: params.principleId,
      principleTitle: meta.titleRu,
      domain: params.variantKind === 'cross_domain' ? 'Экология популяций' : 'Сетевая инженерия',
      variantKind: params.variantKind,
      isTrueTransfer: true,
      difficulty,
      prompt:
        params.variantKind === 'cross_domain'
          ? `Скорость естественного прироста популяции в заповеднике описывается логистическим законом G(N) = 0.2 · N · (1 - N / ${k}), где ${k} — предельная ёмкость среды (особей).`
          : `Полезная пропускная способность радиоканала при N передатчиках падает из-за коллизий по закону T(N) = N · (${k} - N) Мбит/с.`,
      givenFacts: [
        params.variantKind === 'cross_domain'
          ? `G(N) = 0.2*N - (0.2/${k})*N^2`
          : `T(N) = ${k}*N - N^2`,
      ],
      question: `При каком значении N система достигает максимальной отдачи?`,
      expectedKind: 'numeric',
      expectedValue: opt,
      unit: params.variantKind === 'cross_domain' ? 'особей' : 'передатчиков',
      toleranceRel: 0.02,
      expectedExplanationCues: ['приравнять производную нулю', 'симметрия корней квадратичной функции'],
      hintConceptual: 'Несмотря на новую область (экология/сети), зависимость квадратична с отрицательным старшим коэффициентом.',
      antiMemorizationNote: 'Перенос оптимизации на логистическую/инженерную кривую.',
    };
  }

  // graph_degree_parity
  const nNodes = seededPick(seed, [5, 7, 9]);
  const oddDeg = seededPick(seed + 1, [3, 5]);
  if (params.variantKind === 'familiar_practice') {
    const edges = (6 * 4) / 2;
    return {
      taskId: `tr_${params.principleId}_fam_${seed}`,
      principleId: params.principleId,
      principleTitle: meta.titleRu,
      domain: 'Теория графов',
      variantKind: 'familiar_practice',
      isTrueTransfer: false,
      difficulty,
      prompt: `В неориентированном графе 6 вершин, и степень каждой вершины равна 4.`,
      givenFacts: [`|V| = 6`, `deg(v) = 4`],
      question: `Сколько рёбер в этом графе?`,
      expectedKind: 'numeric',
      expectedValue: edges,
      unit: 'рёбер',
      toleranceRel: 0.01,
      expectedExplanationCues: ['сумма степеней = 2E'],
      hintConceptual: 'Каждое ребро добавляет 2 к сумме степеней всех вершин.',
      antiMemorizationNote: 'Базовый расчёт леммы о рукопожатиях.',
    };
  }

  if (params.variantKind !== 'incomplete_data') {
    const servers = seededPick(seed, [6, 8, 10]);
    const degree = seededPick(seed + 2, [3, 4]);
    const channels = (servers * degree) / 2;
    return {
      taskId: `tr_${params.principleId}_${params.variantKind}_${seed}`,
      principleId: params.principleId,
      principleTitle: meta.titleRu,
      domain: params.variantKind === 'cross_domain' ? 'Распределённые микросервисы' : 'Молекулярные связи',
      variantKind: params.variantKind,
      isTrueTransfer: true,
      difficulty,
      prompt:
        params.variantKind === 'cross_domain'
          ? `Кластер состоит из ${servers} серверов, каждый из которых поддерживает ровно ${degree} двусторонних защищённых канала с соседними узлами.`
          : `Молекулярный каркас объединяет ${servers} атомов, каждый из которых образует ровно ${degree} ковалентных мостика с другими атомами кластера.`,
      givenFacts: [`Число узлов = ${servers}`, `связей на каждый узел = ${degree}`],
      question: `Сколько всего двусторонних связей (рёбер) необходимо проложить в системе?`,
      expectedKind: 'numeric',
      expectedValue: channels,
      unit: 'связей',
      toleranceRel: 0.01,
      expectedExplanationCues: ['каждая связь учитывается дважды', 'сумма степеней делится на 2'],
      hintConceptual: 'Каждое двустороннее соединение даёт вклад 1 в степень обоих своих концов.',
      antiMemorizationNote: 'Междоменный перенос леммы о рукопожатиях.',
    };
  }

  return {
    taskId: `tr_${params.principleId}_inc_${seed}`,
    principleId: params.principleId,
    principleTitle: meta.titleRu,
    domain: 'Робототехника (связь роя дронов)',
    variantKind: 'incomplete_data',
    isTrueTransfer: true,
    difficulty,
    prompt: `Инженер проектирует автономный рой из ${nNodes} дронов, где каждый дрон должен поддерживать ровно ${oddDeg} прямых двусторонних радиоканала с другими дронами.`,
    givenFacts: [`N = ${nNodes} (нечётное)`, `степень каждого дрона = ${oddDeg} (нечётная)`],
    question: `Можно ли построить такую схему связи (введите число каналов, или слово «невозможно» / «недостаточно», если инвариант запрещает существование)?`,
    expectedKind: 'unidentifiable',
    expectedExplanationCues: ['нечётная сумма степеней', 'невозможно', 'нарушена чётность 2E'],
    hintConceptual: 'Подсчитайте произведение N · k и проверьте, может ли сумма степеней быть нечётной.',
    antiMemorizationNote: 'Перенос инварианта чётности на инженерную осуществимость системы.',
  };
}

export function evaluateTransferChallengeAnswer(
  task: TransferChallengeItem,
  rawAnswer: string,
  _explanationText: string = ''
): { correct: boolean; feedback: string } {
  const cleaned = rawAnswer.trim().toLowerCase().replace(',', '.');
  if (!cleaned) {
    return { correct: false, feedback: 'Введите ответ перед проверкой.' };
  }

  if (task.expectedKind === 'unidentifiable') {
    const matched = /(?:недостаточ|невозмож|нельзя|не существует|insufficient|impossible|cannot)/i.test(
      cleaned
    );
    return {
      correct: matched,
      feedback: matched
        ? 'Верно: вы распознали нарушение условия применимости / неполноту данных вместо слепой подстановки чисел.'
        : 'Ответ неверен: обратите внимание на условие применимости принципа — числовой ответ здесь либо не определён однозначно, либо противоречит инварианту.',
    };
  }

  const numMatch = /-?\d+(?:\.\d+)?/.exec(cleaned);
  if (!numMatch || task.expectedValue === undefined) {
    return { correct: false, feedback: 'Укажите численный ответ (например, 12 или 4.5).' };
  }
  const actual = Number(numMatch[0]);
  const tol = (task.toleranceRel ?? 0.02) * Math.max(1, Math.abs(task.expectedValue));
  const correct = Math.abs(actual - task.expectedValue) <= tol;
  return {
    correct,
    feedback: correct
      ? `Точно (${actual}${task.unit ? ` ${task.unit}` : ''}). Принцип применён корректно.`
      : `Получено ${actual}${task.unit ? ` ${task.unit}` : ''}, но инвариант даёт ${task.expectedValue}${task.unit ? ` ${task.unit}` : ''}. Проверьте шаги переноса.`,
  };
}

export function calibrateNextDifficulty(
  history: TransferAttemptRecord[],
  principleId: PrincipleId
): 1 | 2 | 3 {
  const relevant = history.filter((h) => h.principleId === principleId).slice(0, 6);
  if (relevant.length === 0) return 1;
  const recentCorrect = relevant.slice(0, 3).filter((r) => r.correct && !r.usedHint).length;
  const currentMax = Math.max(...relevant.map((r) => r.difficulty)) as 1 | 2 | 3;
  if (recentCorrect >= 2 && currentMax < 3) return (currentMax + 1) as 1 | 2 | 3;
  const recentFail = relevant.slice(0, 2).filter((r) => !r.correct).length;
  if (recentFail >= 2 && currentMax > 1) return (currentMax - 1) as 1 | 2 | 3;
  return currentMax;
}

export function buildTransferAnalytics(records: TransferAttemptRecord[]): TransferAnalyticsReport {
  const familiar = records.filter((r) => !r.isTrueTransfer);
  const transfer = records.filter((r) => r.isTrueTransfer);

  const familiarAccuracyPct =
    familiar.length > 0
      ? Math.round((familiar.filter((r) => r.correct).length / familiar.length) * 100)
      : null;
  const trueTransferAccuracyPct =
    transfer.length > 0
      ? Math.round((transfer.filter((r) => r.correct).length / transfer.length) * 100)
      : null;

  const memorizationGapPct =
    familiarAccuracyPct !== null && trueTransferAccuracyPct !== null
      ? familiarAccuracyPct - trueTransferAccuracyPct
      : null;

  let memorizationWarning: string | null = null;
  if (
    familiar.length >= 2 &&
    transfer.length >= 2 &&
    familiarAccuracyPct !== null &&
    trueTransferAccuracyPct !== null &&
    memorizationGapPct !== null &&
    memorizationGapPct >= 30
  ) {
    memorizationWarning = `Разрыв ${memorizationGapPct}% между знакомой практикой (${familiarAccuracyPct}%) и переносом (${trueTransferAccuracyPct}%): высокий риск запоминания шаблона без понимания инварианта.`;
  }

  const principleIds: PrincipleId[] = [
    'exponential_half_life',
    'invariant_momentum',
    'marginal_optimum',
    'graph_degree_parity',
  ];

  const calibratedDifficultyByPrinciple = {} as Record<PrincipleId, 1 | 2 | 3>;
  const applicationGraph: KnowledgeApplicationNode[] = principleIds.map((pid) => {
    calibratedDifficultyByPrinciple[pid] = calibrateNextDifficulty(records, pid);
    const pRecords = records.filter((r) => r.principleId === pid);
    const pFam = pRecords.filter((r) => !r.isTrueTransfer);
    const pTr = pRecords.filter((r) => r.isTrueTransfer);
    const attemptedDomains = Array.from(new Set(pTr.map((r) => r.domain)));
    const masteredDomains = Array.from(new Set(pTr.filter((r) => r.correct).map((r) => r.domain)));

    let status: KnowledgeApplicationNode['status'] = 'untested';
    if (masteredDomains.length >= 2) status = 'proven_transfer';
    else if (masteredDomains.length === 1) status = 'emerging_transfer';
    else if (pFam.some((r) => r.correct)) status = 'familiar_only';

    return {
      principleId: pid,
      principleTitle: PRINCIPLE_METADATA[pid].titleRu,
      familiarPassed: pFam.filter((r) => r.correct).length,
      familiarTotal: pFam.length,
      transferDomainsMastered: masteredDomains,
      transferDomainsAttempted: attemptedDomains,
      status,
    };
  });

  const hasSufficientData = transfer.length >= 2;

  return {
    hasSufficientData,
    totalAttempts: records.length,
    familiarAttempts: familiar.length,
    familiarAccuracyPct,
    trueTransferAttempts: transfer.length,
    trueTransferAccuracyPct,
    memorizationGapPct,
    memorizationWarning,
    calibratedDifficultyByPrinciple,
    applicationGraph,
    limitations: [
      hasSufficientData
        ? `Аналитика опирается на ${transfer.length} задач(и) переноса и ${familiar.length} знакомых практических задач.`
        : 'Недостаточно данных для достоверного вывода о переносе знаний (нужно минимум 2 попытки в новых контекстах).',
      'Повторное решение привычных шаблонов учитывается отдельно и не повышает коэффициент переноса.',
    ],
  };
}
