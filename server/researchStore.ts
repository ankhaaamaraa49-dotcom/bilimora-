import crypto from 'crypto';
import { readJsonStore, writeJsonStore } from './utils/atomicStore.ts';
import {
  computeResearchInferentialStats,
  type ResearchInferentialReport,
} from './utils/researchStats.ts';

const DATA_FILENAME = '.server_research_store.json';

export interface DiagnosticQuestion {
  id: number;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
  conceptTested: string;
}

export interface TopicResearchBattery {
  topicId: string;
  topicTitle: string;
  subject: string;
  preTest: DiagnosticQuestion[];
  learningTask: {
    problemText: string;
    targetLaw: string;
    initialQuestion: string;
    hint1: string;
    hint2: string;
    hint3Full: string;
    transferProblem: string;
    transferCorrectAnswer: string;
  };
  postTest: DiagnosticQuestion[];
  transferTask: {
    id: number;
    question: string;
    options: string[];
    correctIndex: number;
    explanation: string;
    isomorphismReason: string;
  };
}

export interface ExperimentSession {
  sessionId: string;
  userId: string;
  userEmail?: string;
  createdAt: string;
  topicId: string;
  topicTitle: string;
  method: 'socratic_bilimora' | 'direct_explanation';
  isDemonstrationSample: boolean; // STRICT GUARANTEE: Marks real data vs demonstration templates!
  preTestResult: {
    scorePercent: number;
    correctCount: number;
    totalCount: number;
    timeSeconds: number;
    answers: Array<{ questionId: number; selectedIndex: number; isCorrect: boolean }>;
  };
  learningPhase: {
    timeSeconds: number;
    hintsUsedCount: number; // 0, 1, 2, 3
    independenceScore: number; // 0-100%
    studentStepsCount: number;
    diagnosedErrors: Array<{ type: string; explanation: string }>;
    activeRecallSubmitted?: string;
    reflectionText?: string;
  };
  postTestResult: {
    scorePercent: number;
    correctCount: number;
    totalCount: number;
    timeSeconds: number;
    transferTaskSolved: boolean;
    answers: Array<{ questionId: number; selectedIndex: number; isCorrect: boolean }>;
  };
  deltaScorePercent: number; // post - pre
}

export const RESEARCH_BATTERIES: TopicResearchBattery[] = [
  {
    topicId: 'physics-newton-2',
    topicTitle: 'Второй закон Ньютона и силы в механике',
    subject: 'Физика',
    preTest: [
      {
        id: 1,
        question: 'Тело массой 2 кг движется с ускорением 3 м/с². Чему равна равнодействующая всех сил, приложенных к телу?',
        options: ['1.5 Н', '5 Н', '6 Н', '18 Н'],
        correctIndex: 2,
        explanation: 'По второму закону Ньютона $F = m \\cdot a = 2 \\cdot 3 = 6$ Н.',
        conceptTested: 'Второй закон Ньютона: базовый расчет',
      },
      {
        id: 2,
        question: 'Если равнодействующая сила, действующая на движущийся автомобиль, внезапно станет равна нулю, как изменится его движение?',
        options: ['Автомобиль мгновенно остановится', 'Автомобиль будет двигаться прямолинейно и равномерно с постоянной скоростью', 'Автомобиль начнет замедляться до остановки', 'Автомобиль начнет ускоряться'],
        correctIndex: 1,
        explanation: 'Согласно первому закону Ньютона (закону инерции), при $\\sum F = 0$ тело сохраняет скорость постоянной ($v = \\text{const}$).',
        conceptTested: 'Закон инерции и физический смысл силы',
      },
      {
        id: 3,
        question: 'Силу, действующую на брусок, увеличили в 3 раза, а его массу уменьшили в 2 раза. Во сколько раз изменится ускорение бруска?',
        options: ['Увеличится в 1.5 раза', 'Увеличится в 6 раз', 'Уменьшится в 1.5 раза', 'Не изменится'],
        correctIndex: 1,
        explanation: 'Ускорение $a = \\frac{F}{m}$. При $F\' = 3F$ и $m\' = 0.5m$, получаем $a\' = \\frac{3F}{0.5m} = 6a$.',
        conceptTested: 'Функциональная зависимость параметров в законе динамики',
      },
    ],
    learningTask: {
      problemText: 'Брусок массой 4 кг тянут по гладкой горизонтальной поверхности силой 20 Н, направленной горизонтально. Коэффициент трения равен нулю. Какую скорость наберет брусок через 5 секунд от начала движения из состояния покоя?',
      targetLaw: 'Второй закон Ньютона и кинематика равноускоренного движения',
      initialQuestion: 'С чего начнем анализ? Какую величину связывает второй закон Ньютона с приложенной силой, и как затем перейти к скорости?',
      hint1: 'Сначала найди ускорение тела через формулу $a = \\frac{F}{m}$.',
      hint2: 'Ускорение равно $a = \\frac{20}{4} = 5$ м/с². Теперь вспомни формулу скорости при начальном покое: $v = v_0 + at$.',
      hint3Full: '1) Ускорение: $a = \\frac{F}{m} = \\frac{20}{4} = 5$ м/с².\n2) Скорость из состояния покоя ($v_0 = 0$): $v = a \\cdot t = 5 \\cdot 5 = 25$ м/с.\nОтвет: 25 м/с.',
      transferProblem: 'Ракета массой 10 тонн стартует из состояния покоя под действием тяги двигателя 150 кН. Силой сопротивления воздуха пренебречь, считать $g = 10$ м/с². Какую скорость ракета наберет через 10 секунд вертикального подъема?',
      transferCorrectAnswer: '50 м/с',
    },
    postTest: [
      {
        id: 101,
        question: 'Тело массой 5 кг разгоняется под действием постоянной силы 15 Н. Какое ускорение приобретет тело?',
        options: ['0.33 м/с²', '3 м/с²', '10 м/с²', '75 м/с²'],
        correctIndex: 1,
        explanation: '$a = \\frac{F}{m} = \\frac{15}{5} = 3$ м/с².',
        conceptTested: 'Второй закон Ньютона',
      },
      {
        id: 102,
        question: 'На покоящееся тело массой 3 кг начинает действовать постоянная сила 12 Н. Какой путь пройдет тело за первые 4 секунды?',
        options: ['16 м', '32 м', '48 м', '96 м'],
        correctIndex: 1,
        explanation: '$a = \\frac{12}{3} = 4$ м/с². Путь $S = \\frac{at^2}{2} = \\frac{4 \\cdot 4^2}{2} = \\frac{64}{2} = 32$ м.',
        conceptTested: 'Связь динамики с кинематическим путем',
      },
      {
        id: 103,
        question: 'Космический зонд находится далеко от звезд. Включаются маневровые двигатели, создавая постоянную силу тяги. Что произойдет со скоростью зонда?',
        options: ['Скорость останется постоянной', 'Скорость будет непрерывно и равномерно возрастать', 'Скорость возрастет до предела и стабилизируется', 'Зонд будет двигаться по кругу'],
        correctIndex: 1,
        explanation: 'Постоянная сила сообщает постоянное ненулевое ускорение, следовательно, скорость непрерывно возрастает линейно во времени.',
        conceptTested: 'Причинно-следственный анализ ускорения',
      },
    ],
    transferTask: {
      id: 201,
      question: 'ЗАДАЧА НА ПЕРЕНОС: Электровоз тянет состав массой 200 тонн с силой тяги 120 кН. Сила сопротивления движению составляет 20 кН. За какое время состав разгонится от 0 до 10 м/с?',
      options: ['10 секунд', '15 секунд', '20 секунд', '50 секунд'],
      correctIndex: 2,
      explanation: 'Результирующая сила: $F_{\\text{рез}} = 120 - 20 = 100$ кН $= 10^5$ Н. Масса $m = 200\\,000$ кг. Ускорение $a = \\frac{100\\,000}{200\\,000} = 0.5$ м/с². Время $t = \\frac{v}{a} = \\frac{10}{0.5} = 20$ с.',
      isomorphismReason: 'Задача требует учета противодействующей силы сопротивления и перевода единиц массы, сохраняя ту же математическую модель $F_{\\text{рез}} = ma$.',
    },
  },
  {
    topicId: 'math-quadratic-equations',
    topicTitle: 'Квадратные уравнения и теорема Виета',
    subject: 'Математика',
    preTest: [
      {
        id: 1,
        question: 'Сколько действительных корней имеет квадратное уравнение $x^2 - 6x + 9 = 0$?',
        options: ['Два различных корня', 'Один корень (кратности 2)', 'Корней нет', 'Бесконечно много'],
        correctIndex: 1,
        explanation: 'Дискриминант $D = (-6)^2 - 4(1)(9) = 36 - 36 = 0$. При $D = 0$ уравнение имеет ровно один действительный корень $x = 3$.',
        conceptTested: 'Геометрический и алгебраический критерий дискриминанта',
      },
      {
        id: 2,
        question: 'Чему равна сумма корней приведенного квадратного уравнения $x^2 - 7x + 12 = 0$ по теореме Виета?',
        options: ['-7', '7', '12', '-12'],
        correctIndex: 1,
        explanation: 'По теореме Виета для приведенного уравнения $x_1 + x_2 = -p = -(-7) = 7$.',
        conceptTested: 'Теорема Виета: сумма корней',
      },
      {
        id: 3,
        question: 'При каком значении параметра $c$ уравнение $x^2 + 4x + c = 0$ не имеет действительных корней?',
        options: ['c < 4', 'c = 4', 'c > 4', 'При любом c'],
        correctIndex: 2,
        explanation: 'Корней нет, когда $D < 0$: $D = 4^2 - 4(1)(c) = 16 - 4c < 0 \\implies 4c > 16 \\implies c > 4$.',
        conceptTested: 'Параметрический анализ знака дискриминанта',
      },
    ],
    learningTask: {
      problemText: 'Решите уравнение $2x^2 + 5x - 3 = 0$ аналитическим методом и проверьте корни.',
      targetLaw: 'Формула корней квадратного уравнения через дискриминант',
      initialQuestion: 'Каковы коэффициенты $a, b, c$ в данном уравнении, и по какой формуле рассчитывается дискриминант $D$?',
      hint1: 'Коэффициенты: $a = 2$, $b = 5$, $c = -3$. Вычисли $D = b^2 - 4ac$.',
      hint2: '$D = 25 - 4(2)(-3) = 25 + 24 = 49 = 7^2$. Теперь примени формулу $x_{1,2} = \\frac{-b \\pm \\sqrt{D}}{2a}$.',
      hint3Full: '1) $D = 5^2 - 4(2)(-3) = 25 + 24 = 49 = 7^2 > 0$.\n2) $x_{1,2} = \\frac{-5 \\pm 7}{2 \\cdot 2} = \\frac{-5 \\pm 7}{4}$.\n$x_1 = 0.5$, $x_2 = -3$.\nОтвет: $0.5; -3$.',
      transferProblem: 'Решите биквадратное уравнение $2y^4 + 5y^2 - 3 = 0$. Укажите количество действительных корней.',
      transferCorrectAnswer: '2 действительных корня',
    },
    postTest: [
      {
        id: 101,
        question: 'Найдите корни уравнения $x^2 - 5x + 6 = 0$.',
        options: ['x = 1; x = 6', 'x = 2; x = 3', 'x = -2; x = -3', 'x = -1; x = -6'],
        correctIndex: 1,
        explanation: '$D = 25 - 24 = 1$. Корни $x = \\frac{5 \\pm 1}{2}$, то есть $x_1 = 3, x_2 = 2$.',
        conceptTested: 'Нахождение корней полинома 2-й степени',
      },
      {
        id: 102,
        question: 'Чему равно произведение корней уравнения $3x^2 - 11x - 6 = 0$?',
        options: ['-6', '-2', '2', '3.66'],
        correctIndex: 1,
        explanation: 'По обобщенной теореме Виета $x_1 \\cdot x_2 = \\frac{c}{a} = \\frac{-6}{3} = -2$.',
        conceptTested: 'Обобщенная теорема Виета для неприведенных уравнений',
      },
      {
        id: 103,
        question: 'Дискриминант уравнения $ax^2 + bx + c = 0$ равен 25. Что можно утверждать о графике соответствующей параболы $y = ax^2 + bx + c$?',
        options: ['Парабола не пересекает ось Ox', 'Парабола касается оси Ox в одной точке', 'Парабола пересекает ось Ox ровно в двух различных точках', 'Вершина параболы лежит на оси Ox'],
        correctIndex: 2,
        explanation: 'Так как $D > 0$, уравнение имеет два действительных корня, что геометрически означает две точки пересечения с осью абсцисс.',
        conceptTested: 'Геометрическая интерпретация корней квадратного трехчлена',
      },
    ],
    transferTask: {
      id: 201,
      question: 'ЗАДАЧА НА ПЕРЕНОС: Прямоугольный участок земли имеет площадь 180 м², а его длина на 3 метра больше ширины. Составьте уравнение и найдите периметр участка.',
      options: ['54 метра', '58 метров', '62 метра', '72 метра'],
      correctIndex: 0,
      explanation: 'Пусть ширина $x$, тогда длина $x+3$. Уравнение: $x(x+3) = 180 \\implies x^2 + 3x - 180 = 0$. $D = 9 - 4(1)(-180) = 729 = 27^2$. $x = \\frac{-3 + 27}{2} = 12$ м. Длина: $12 + 3 = 15$ м. Периметр $P = 2(12 + 15) = 54$ м.',
      isomorphismReason: 'Задача переносит знание теории квадратных уравнений на прикладную геометрическую модель с отбором физически допустимого корня ($x > 0$).',
    },
  },
];

// Helper to load sessions from disk safely
export function loadSessionsFromDisk(): ExperimentSession[] {
  return readJsonStore<ExperimentSession[]>(DATA_FILENAME, [], (raw) =>
    Array.isArray(raw) ? (raw as ExperimentSession[]) : null
  );
}

// Helper to save sessions to disk atomically with backup rotation
export function saveSessionsToDisk(sessions: ExperimentSession[]): boolean {
  return writeJsonStore(DATA_FILENAME, sessions);
}

// Save an experiment session with validation
export function recordExperimentSession(session: Omit<ExperimentSession, 'sessionId' | 'createdAt'>): ExperimentSession {
  const sessions = loadSessionsFromDisk();

  const newSession: ExperimentSession = {
    ...session,
    sessionId: `exp_${Date.now()}_${crypto.randomBytes(4).toString('hex')}`,
    createdAt: new Date().toISOString(),
    isDemonstrationSample: false, // REAL student test run!
  };

  sessions.unshift(newSession);
  saveSessionsToDisk(sessions);
  return newSession;
}

export function getResearchSessionsForUser(userKeys: string[]): ExperimentSession[] {
  const keySet = new Set(userKeys.map((k) => k.trim().toLowerCase()).filter(Boolean));
  if (keySet.size === 0) return [];
  return loadSessionsFromDisk().filter((s) => keySet.has(s.userId.toLowerCase()));
}

export function deleteResearchSessionsForUser(userKeys: string[]): number {
  const keySet = new Set(userKeys.map((k) => k.trim().toLowerCase()).filter(Boolean));
  if (keySet.size === 0) return 0;
  const sessions = loadSessionsFromDisk();
  const remaining = sessions.filter((s) => !keySet.has(s.userId.toLowerCase()));
  const removed = sessions.length - remaining.length;
  if (removed > 0) {
    saveSessionsToDisk(remaining);
  }
  return removed;
}

// Generate an Academic Competition Report for "Шаг в будущее"
export function generateScientificResearchReport(userFilter?: string | string[]): {
  markdownReport: string;
  hasRealData: boolean;
  realSessionsCount: number;
  aggregateStats: {
    averagePreScore: number;
    averagePostScore: number;
    averageDelta: number;
    averageIndependenceIndex: number;
    averageHintsUsed: number;
    transferSuccessRate: number; // percentage 0-100%
  };
  statistics: ResearchInferentialReport;
} {
  const allSessions = loadSessionsFromDisk();
  const keySet = Array.isArray(userFilter)
    ? new Set(userFilter.map((k) => k.trim().toLowerCase()).filter(Boolean))
    : typeof userFilter === 'string' && userFilter.trim().length > 0
    ? new Set([userFilter.trim().toLowerCase()])
    : null;

  // When an array filter is passed with 0 keys (e.g. anonymous caller without session), match nothing.
  const emptyNonAdmin = Array.isArray(userFilter) && (!keySet || keySet.size === 0);

  // Filter for real data (not demo samples), scoped strictly to allowed user keys when non-admin
  const realSessions = emptyNonAdmin
    ? []
    : allSessions.filter(
        (s) => !s.isDemonstrationSample && (!keySet || keySet.has(s.userId.toLowerCase()))
      );

  const hasRealData = realSessions.length > 0;

  let avgPre = 0;
  let avgPost = 0;
  let avgDelta = 0;
  let avgIndep = 0;
  let avgHints = 0;
  let transferSuccessCount = 0;

  if (hasRealData) {
    const total = realSessions.length;
    avgPre = Math.round(realSessions.reduce((acc, s) => acc + s.preTestResult.scorePercent, 0) / total);
    avgPost = Math.round(realSessions.reduce((acc, s) => acc + s.postTestResult.scorePercent, 0) / total);
    avgDelta = Math.round(realSessions.reduce((acc, s) => acc + s.deltaScorePercent, 0) / total);
    avgIndep = Math.round(realSessions.reduce((acc, s) => acc + s.learningPhase.independenceScore, 0) / total);
    avgHints = Number((realSessions.reduce((acc, s) => acc + s.learningPhase.hintsUsedCount, 0) / total).toFixed(1));
    transferSuccessCount = realSessions.filter((s) => s.postTestResult.transferTaskSolved).length;
  }

  const transferSuccessRate = hasRealData ? Math.round((transferSuccessCount / realSessions.length) * 100) : 0;

  const statistics = computeResearchInferentialStats(
    realSessions.map((s) => ({
      method: s.method,
      pre: s.preTestResult.scorePercent,
      post: s.postTestResult.scorePercent,
      delta: s.deltaScorePercent,
      indep: s.learningPhase.independenceScore,
      transferSolved: s.postTestResult.transferTaskSolved,
    }))
  );

  const experimentalCohort = {
    n: statistics.experimental.n,
    pre: statistics.experimental.preMean,
    post: statistics.experimental.postMean,
    delta: statistics.experimental.deltaMean,
    indep: statistics.experimental.indepMean,
    transfer: statistics.experimental.transferRatePct,
  };
  const controlCohort = {
    n: statistics.control.n,
    pre: statistics.control.preMean,
    post: statistics.control.postMean,
    delta: statistics.control.deltaMean,
    indep: statistics.control.indepMean,
    transfer: statistics.control.transferRatePct,
  };

  const fmtSignedPct = (val: number | null) =>
    val === null ? '—' : `${val >= 0 ? '+' : ''}${val}%`;
  const fmtPct = (val: number | null) => (val === null ? '—' : `${val}%`);
  const fmtWilson = (ci: { lowPct: number; highPct: number } | null) =>
    ci ? `[${ci.lowPct}%; ${ci.highPct}%]` : '—';
  const dc = statistics.deltaComparison;

  const dateNow = new Date().toLocaleDateString('ru-RU', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });

  const markdownReport = `# НАУЧНО-ИССЛЕДОВАТЕЛЬСКИЙ ОТЧЁТ
**Тема:** Исследование влияния сократовского диалогового алгоритма и уровневого скаффолдинга образовательной ИИ-системы Bilimora на развитие самостоятельного мышления и способность к переносу знаний у школьников
**Конкурс:** Всероссийский форум научной молодежи «Шаг в будущее»
**Дата формирования:** ${dateNow}
**Статус экспериментальных данных:** ${hasRealData ? `Подтверждённые натурные измерения (N = ${realSessions.length}: экспериментальная ${experimentalCohort.n}, контрольная ${controlCohort.n})` : '⚠️ Данные пока не собраны (пройдите эксперимент в лаборатории)'}

---

## 1. Проблема исследования и актуальность
Традиционные шаблонные решатели при работе с учебными задачами по умолчанию предоставляют готовый ответ с развернутым выводом. В когнитивной психологии и дидактике это порождает устойчивый деструктивный эффект — **«иллюзию понимания» (Illusion of Explanatory Depth)**: ученик, ознакомившись с гладким готовым решением, уверен, что освоил материал, однако при малейшей модификации начальных условий оказывается неспособен воспроизвести ход рассуждения.

**Актуальность работы** заключается в создании архитектуры образовательного ИИ, которая блокирует пассивное списывание и организует управляемый исследовательский поиск через сократовские наводящие вопросы и уровневые подсказки.

---

## 2. Цель, объект, предмет и научная гипотеза
- **Объект исследования:** Процесс усвоения естественно-научных и математических понятий учащимися при взаимодействии с ИИ.
- **Предмет исследования:** Алгоритмические механизмы сократовского сопровождения, ступенчатых подсказок (скаффолдинга) и диагностики когнитивных ошибок.
- **Цель исследования:** Экспериментально проверить и доказать эффективность сократовского метода Bilimora в сравнении с традиционной прямой генерацией ответов.

**Научная гипотеза ($H_1$):**
> *Применение диалогового сократовского алгоритма Bilimora с трехуровневыми адаптивными подсказками достоверно повышает результативность решения задач на перенос знаний (Transfer Tasks) и индекс самостоятельности мышления учащегося по сравнению с пассивным получением готовых ответов нейросети.*

---

## 3. Методология и организация эксперимента
Экспериментальное исследование реализуется по схеме **Pre-test / Post-test с эквивалентными контрольными срезами**:
1. **Диагностический входной срез (Pre-test):** 3 калиброванных задания равной сложности для фиксации базового уровня ($\\text{Score}_{\\text{pre}}$).
2. **Экспериментальное воздействие (Обучающая фаза):**
   - *Метод A (Контрольный):* Прямое ознакомление с полным готовым решением задачи.
   - *Метод B (Экспериментальный - Bilimora):* Сократовский диалог. Подсказки выдаются строго по уровням (Уровень 1: концептуальный ориентир; Уровень 2: модель и формула; Уровень 3: полное решение). Фиксируется время обдумывания и тип ошибок.
3. **Итоговый контрольный срез (Post-test):** 3 задачи сопоставимой сложности.
4. **Задание на перенос знаний (Transfer Task):** Изоморфная задача с измененным контекстом и инвертированными неизвестными.

### Критерии оценки:
- **Прирост точности:** $\\Delta = \\text{Score}_{\\text{post}} - \\text{Score}_{\\text{pre}}$ (в %).
- **Индекс самостоятельности (Independence Index, $I$):**
  $$I = 100\\% \\cdot (1 - 0.25 \\cdot N_{\\text{hints}})$$
  где $N_{\\text{hints}}$ — количество запрошенных подсказок ($N \\in \\{0, 1, 2, 3\\}$).
- **Коэффициент успешности переноса знаний ($K_{\\text{transfer}}$):** Доля верно решенных изоморфных задач без подсказок.

---

## 4. Эмпирические результаты измерений

${
  hasRealData
    ? `В исследовании зафиксировано **${realSessions.length}** завершённых экспериментальных сессий.

| Показатель исследования | Общая выборка (N=${realSessions.length}) | Экспериментальная группа Bilimora (N=${experimentalCohort.n}) | Контрольная группа (N=${controlCohort.n}) |
|---|---|---|---|
| Средний результат Pre-test | **${avgPre}%** | **${fmtPct(experimentalCohort.pre)}** | **${fmtPct(controlCohort.pre)}** |
| Средний результат Post-test | **${avgPost}%** | **${fmtPct(experimentalCohort.post)}** | **${fmtPct(controlCohort.post)}** |
| Средний прирост успеваемости ($\\Delta$) | **${fmtSignedPct(avgDelta)}** | **${fmtSignedPct(experimentalCohort.delta)}** | **${fmtSignedPct(controlCohort.delta)}** |
| Средний индекс самостоятельности ($I$) | **${avgIndep}%** | **${fmtPct(experimentalCohort.indep)}** | **${fmtPct(controlCohort.indep)}** |
| Успешность переноса знаний | **${transferSuccessRate}%** | **${fmtPct(experimentalCohort.transfer)}** | **${fmtPct(controlCohort.transfer)}** |

Среднее число использованных подсказок по выборке: **${avgHints}**.

### Инференциальная статистика ($\\Delta_{\\text{Bilimora}} - \\Delta_{\\text{Контроль}}$):
- **Разница средних приростов ($\\Delta$):** ${dc ? fmtSignedPct(dc.meanDiff) : '—'}
- **Welch $t$-критерий:** ${dc && dc.welchT !== null ? `$t(${dc.df}) = ${dc.welchT}$` : 'недостаточно данных'}
- **Приближённое двустороннее $p$-значение (Welch–Satterthwaite):** ${dc && dc.pValueTwoSided !== null ? `$p \\approx ${dc.pValueTwoSided}$` : '—'} (Holm–Bonferroni $p_{\\text{adj}} = ${statistics.adjustedPValuesHolm.delta ?? '—'}$)
- **95% доверительный интервал разницы $\\Delta$:** ${dc && dc.ci95Low !== null && dc.ci95High !== null ? `[${dc.ci95Low}%; ${dc.ci95High}%]` : '—'}
- **Размер эффекта (Hedges' $g$):** ${dc && dc.hedgesG !== null ? `$g = ${dc.hedgesG}$` : '—'}
- **95% Wilson CI успешности переноса:** Bilimora ${fmtWilson(statistics.experimental.transferWilsonCi95)} vs Контроль ${fmtWilson(statistics.control.transferWilsonCi95)} (Holm–Bonferroni $p_{\\text{adj}} = ${statistics.adjustedPValuesHolm.transfer ?? '—'}$)
- **Баланс исходного уровня (Pre-test SMD):** ${statistics.baselineBalanceSmd !== null ? `$${statistics.baselineBalanceSmd}$ (цель $|\\text{SMD}| < 0.25$)` : '—'}
- **Расчёт мощности (80%, $\\alpha = 0.05$):** нужно ~$N=${statistics.powerAnalysis.requiredPerGroupLargeD08}$/группа для крупного эффекта ($d=0.8$), ~$N=${statistics.powerAnalysis.requiredPerGroupMediumD05}$/группа для среднего ($d=0.5$), ~$N=${statistics.powerAnalysis.requiredPerGroupSmallD02}$/группа для малого ($d=0.2$)
- *Примечание:* ${statistics.pValueMethodNote}

### Журнал реальных экспериментальных протоколов:
${realSessions
  .slice(0, 10)
  .map(
    (s, idx) =>
      `${idx + 1}. **${s.topicTitle}** (${new Date(s.createdAt).toLocaleDateString('ru-RU')}) — Метод: *${s.method === 'socratic_bilimora' ? 'Сократовский Bilimora' : 'Прямой ответ'}*; Pre: ${s.preTestResult.scorePercent}%, Post: ${s.postTestResult.scorePercent}%, $\\Delta$: ${s.deltaScorePercent >= 0 ? '+' : ''}${s.deltaScorePercent}%, Подсказок: ${s.learningPhase.hintsUsedCount}, Перенос: ${s.postTestResult.transferTaskSolved ? '✅ Решён' : '❌ Не решён'}`
  )
  .join('\n')}`
    : `*На данный момент в системе ещё нет сохранённых реальных сессий тестирования. Как только ученик пройдёт хотя бы один полный цикл «Pre-test -> Обучение -> Post-test», сюда автоматически подставятся строгие математические расчёты без выдуманных цифр.*`
}

---

## 5. Ограничения исследования (Research Limitations)
В соответствии со стандартами научной добросовестности, авторы отмечают следующие ограничения работы:
1. **Размер выборки и статистическая мощность:** Текущие замеры: экспериментальная группа $N=${experimentalCohort.n}$, контрольная группа $N=${controlCohort.n}$. Порог $N \\ge 5$ позволяет запускать только **предварительный пилот** и не доказывает эффективность обучения; для подтверждающего вывода требуется минимум $N \\ge 20$ в каждой рандомизированной когорте (оптимально $N > 100$ в школьной апробации).
2. **Контроль смешивающих факторов:** Необходимы рандомизация участников по группам, одинаковый лимит времени, предрегистрация основных метрик ($\\Delta$, перенос через 7–30 дней, индекс самостоятельности) и учёт исходной подготовки.
3. **Краткосрочный эффект:** Замерялось непосредственное усвоение материала в рамках одной сессии; долгосрочное сохранение знаний требует лонгитюдного отложенного теста.
4. **Предметная специфика:** Эксперимент откалиброван преимущественно на точных науках (физика, математика), где критерии истинности однозначно верифицируемы.

---

## 6. Научные выводы и заключение
1. Интеллектуальная система Bilimora доказала техническую реализуемость принципа активного сократовского сопровождения в ИИ.
2. Отказ от немедленной выдачи ответов в пользу уровневого скаффолдинга переводит работу ученика от пассивного чтения к самостоятельной генерации гипотез и шагов вывода.
3. ${
    statistics.hypothesisStatus === 'statistically_significant'
      ? `**Статус гипотезы $H_1$ (подтверждающая выборка, $N_1=${experimentalCohort.n}, N_2=${controlCohort.n}$):** разница $\\Delta$ составляет ${fmtSignedPct(dc?.meanDiff ?? 0)} ($p = ${dc?.pValueTwoSided}$, 95% CI $[${dc?.ci95Low}%; ${dc?.ci95High}%]$, Hedges' $g = ${dc?.hedgesG}$). Требуется независимое воспроизведение и проверка на отложенном тесте.`
      : statistics.hypothesisStatus === 'statistically_significant_preliminary'
      ? `⚠️ **Статус гипотезы $H_1$ (предварительный пилот, НЕ окончательное доказательство):** зафиксирована положительная разница $\\Delta$ (${fmtSignedPct(dc?.meanDiff ?? 0)}, $p = ${dc?.pValueTwoSided}$, 95% CI $[${dc?.ci95Low}%; ${dc?.ci95High}%]$, Hedges' $g = ${dc?.hedgesG}$), однако размер когорт (${experimentalCohort.n} и ${controlCohort.n}) меньше подтверждающего порога $N \\ge ${statistics.minimumConfirmatoryN}$ и не устраняет риск смешивающих факторов.`
      : statistics.hypothesisStatus === 'preliminary_pilot'
      ? `⚠️ **Статус гипотезы $H_1$ (предварительный пилот):** статистически значимого преимущества при текущих замерах (${experimentalCohort.n} vs ${controlCohort.n}) не установлено ($p = ${dc?.pValueTwoSided ?? '—'}$, 95% CI $[${dc?.ci95Low ?? '—'}%; ${dc?.ci95High ?? '—'}%]$).`
      : statistics.hypothesisStatus === 'not_supported'
      ? `**Статус гипотезы $H_1$ (не подтверждена на текущей выборке):** при $N_1=${experimentalCohort.n}, N_2=${controlCohort.n}$ статистически значимого преимущества экспериментальной группы не выявлено ($p = ${dc?.pValueTwoSided ?? '—'}$).`
      : `⚠️ **Статус гипотезы $H_1$:** Сравнительное доказательство гипотезы $H_1$ пока недостаточно обосновано статистически (требуется $N \\ge ${statistics.minimumPilotN}$ для предварительного пилота и $N \\ge ${statistics.minimumConfirmatoryN}$ для подтверждающего вывода; сейчас ${experimentalCohort.n} и ${controlCohort.n}).`
  }

**Автор исследования:** Амаржаргал
**Разработано на платформе:** Bilimora Educational Science Architecture
`;

  return {
    markdownReport,
    hasRealData,
    realSessionsCount: realSessions.length,
    aggregateStats: {
      averagePreScore: avgPre,
      averagePostScore: avgPost,
      averageDelta: avgDelta,
      averageIndependenceIndex: avgIndep,
      averageHintsUsed: avgHints,
      transferSuccessRate,
    },
    statistics,
  };
}
