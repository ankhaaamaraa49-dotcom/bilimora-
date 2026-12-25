import type { Language } from '../i18n/translations.ts';

export type Loc3 = Record<Language, string>;

export interface DiscoveryLawSpec {
  id: 'newton2' | 'ohm' | 'ideal_gas' | 'archimedes';
  title: Loc3;
  formulaLabel: string;
  formulaLatex: string;
  xLabel: Loc3;
  xUnit: string;
  yLabel: Loc3;
  yUnit: string;
  observation: Loc3;
  promptQuestion: Loc3;
  hypothesisOptions: Array<{
    id: string;
    label: Loc3;
    formulaHint: string;
    isCorrect: boolean;
    evalFn: (x: number, k: number) => number;
  }>;
  parameterName: Loc3;
  parameterUnit: string;
  defaultK: number;
  minK: number;
  maxK: number;
  stepK: number;
  xValues: number[];
  trueY: (x: number, k: number) => number;
  historicalYear: string;
  historicalScientist: Loc3;
  historicalStory: Loc3;
  keyInsight: Loc3;
}

export const DISCOVERY_LAWS: DiscoveryLawSpec[] = [
  {
    id: 'newton2',
    title: {
      ru: 'Второй закон Ньютона',
      mn: 'Ньютоны хоёрдугаар хууль',
      en: "Newton's Second Law",
    },
    formulaLabel: 'a = F / m',
    formulaLatex: 'a = F / m',
    xLabel: { ru: 'Сила F', mn: 'Хүч F', en: 'Force F' },
    xUnit: 'N',
    yLabel: { ru: 'Ускорение a', mn: 'Хурдатгал a', en: 'Acceleration a' },
    yUnit: 'm/s²',
    observation: {
      ru: 'Тележку фиксированной массы толкают с разной силой по гладкому рельсу без трения. Чем сильнее толчок, тем быстрее растёт скорость за каждую секунду.',
      mn: 'Тогтмол масстай тэргийг үрэлтгүй тэгш зам дээр өөр өөр хүчээр түлхэв. Хүч ихсэх тусам секунд бүрд хурд илүү хурдан өсөж байна.',
      en: 'A low-friction cart of fixed mass is pushed with varying force. Stronger pushes yield faster velocity gain every second.',
    },
    promptQuestion: {
      ru: 'Какая математическая зависимость связывает ускорение a с приложенной силой F при постоянной массе m?',
      mn: 'Тогтмол m масстай үед a хурдатгал ба F хүчний хооронд ямар математик хамаарал байна вэ?',
      en: 'Which mathematical relationship connects acceleration a and applied force F at constant mass m?',
    },
    hypothesisOptions: [
      {
        id: 'linear',
        label: { ru: 'Прямая пропорциональность: a = F / m', mn: 'Шууд пропорциональ: a = F / m', en: 'Direct proportion: a = F / m' },
        formulaHint: 'a ∝ F',
        isCorrect: true,
        evalFn: (f, m) => f / Math.max(0.5, m),
      },
      {
        id: 'quad',
        label: { ru: 'Квадратичная: a = F² / (4m)', mn: 'Квадрат: a = F² / (4m)', en: 'Quadratic: a = F² / (4m)' },
        formulaHint: 'a ∝ F²',
        isCorrect: false,
        evalFn: (f, m) => (f * f) / (4 * Math.max(0.5, m)),
      },
      {
        id: 'sqrt',
        label: { ru: 'Корневая: a = √(F / m)', mn: 'Язгуур: a = √(F / m)', en: 'Square root: a = √(F / m)' },
        formulaHint: 'a ∝ √F',
        isCorrect: false,
        evalFn: (f, m) => Math.sqrt(Math.max(0, f) / Math.max(0.5, m)),
      },
    ],
    parameterName: { ru: 'Масса тележки m', mn: 'Тэрэгний масс m', en: 'Cart mass m' },
    parameterUnit: 'kg',
    defaultK: 2,
    minK: 1,
    maxK: 8,
    stepK: 0.5,
    xValues: [2, 4, 6, 8, 10, 12],
    trueY: (f, m) => f / Math.max(0.5, m),
    historicalYear: '1687',
    historicalScientist: { ru: 'Исаак Ньютон', mn: 'Исаак Ньютон', en: 'Isaac Newton' },
    historicalStory: {
      ru: 'В «Математических началах натуральной философии» Ньютон сформулировал связь между изменением импульса и силой: F = dp/dt, что при постоянной массе сводится к F = m·a.',
      mn: 'Ньютон «Байгалийн философийн математик зарчмууд» бүтээлдээ хүч ба импульсийн өөрчлөлтийн холбоог тодорхойлсон бөгөөд тогтмол масстай үед F = m·a болдог.',
      en: 'In Principia Mathematica (1687), Newton linked force to rate of change of momentum (F = dp/dt), reducing to F = m·a for constant mass.',
    },
    keyInsight: {
      ru: 'Наклон прямой графика (a от F) равен 1/m — чем тяжелее тело, тем меньше его ускорение при той же силе.',
      mn: 'Графикийн налуу нь 1/m-тэй тэнцүү — биет хүнд байх тусам ижил хүчинд авах хурдатгал нь багасна.',
      en: 'The slope of a vs. F equals 1/m — greater inertia reduces acceleration under the same force.',
    },
  },
  {
    id: 'ohm',
    title: { ru: 'Закон Ома для участка цепи', mn: 'Хэлхээний хэсгийн Омын хууль', en: "Ohm's Law" },
    formulaLabel: 'I = U / R',
    formulaLatex: 'I = U / R',
    xLabel: { ru: 'Напряжение U', mn: 'Хүчдэл U', en: 'Voltage U' },
    xUnit: 'V',
    yLabel: { ru: 'Сила тока I', mn: 'Гүйдлийн хүч I', en: 'Current I' },
    yUnit: 'A',
    observation: {
      ru: 'На металлический резистор при постоянной температуре подают разное напряжение и измеряют ток амперметром.',
      mn: 'Тогтмол температуртай металл эсэргүүцэл дээр өөр өөр хүчдэл өгч амперметрээр гүйдлийг хэмжив.',
      en: 'A metallic resistor at constant temperature receives varying voltage while an ammeter logs the resulting current.',
    },
    promptQuestion: {
      ru: 'Как меняется ток I при росте напряжения U на резисторе сопротивлением R?',
      mn: 'R эсэргүүцэлтэй резистор дээр U хүчдэл өсөхөд I гүйдэл хэрхэн өөрчлөгдөх вэ?',
      en: 'How does current I scale with voltage U across a resistor of resistance R?',
    },
    hypothesisOptions: [
      {
        id: 'linear',
        label: { ru: 'Линейная зависимость: I = U / R', mn: 'Шугаман хамаарал: I = U / R', en: 'Linear law: I = U / R' },
        formulaHint: 'I ∝ U',
        isCorrect: true,
        evalFn: (u, r) => u / Math.max(1, r),
      },
      {
        id: 'inv',
        label: { ru: 'Насыщение: I = (U / R) · (1 − 0.03U)', mn: 'Ханасан: I = (U / R) · (1 − 0.03U)', en: 'Saturating: I = (U / R) · (1 − 0.03U)' },
        formulaHint: 'I < U/R',
        isCorrect: false,
        evalFn: (u, r) => (u / Math.max(1, r)) * (1 - 0.03 * u),
      },
      {
        id: 'exp',
        label: { ru: 'Ускоренный рост: I = U^1.4 / (4R)', mn: 'Хурдассан өсөлт: I = U^1.4 / (4R)', en: 'Super-linear: I = U^1.4 / (4R)' },
        formulaHint: 'I ∝ U^1.4',
        isCorrect: false,
        evalFn: (u, r) => Math.pow(Math.max(0, u), 1.4) / (4 * Math.max(1, r)),
      },
    ],
    parameterName: { ru: 'Сопротивление R', mn: 'Эсэргүүцэл R', en: 'Resistance R' },
    parameterUnit: 'Ω',
    defaultK: 5,
    minK: 2,
    maxK: 20,
    stepK: 1,
    xValues: [3, 6, 9, 12, 15, 18],
    trueY: (u, r) => u / Math.max(1, r),
    historicalYear: '1827',
    historicalScientist: { ru: 'Георг Ом', mn: 'Георг Ом', en: 'Georg Simon Ohm' },
    historicalStory: {
      ru: 'Используя крутильные весы и термопары, Ом измерил падение тока в проводах разной длины и вывел линейную пропорциональность I = U/R.',
      mn: 'Ом мушгих жин болон термопар ашиглан өөр урттай дамжуулагчийн гүйдлийг хэмжиж I = U/R шугаман хамаарлыг нээсэн.',
      en: 'Using thermocouples and a torsion galvanometer across varying wire lengths, Ohm established I = U/R in 1827.',
    },
    keyInsight: {
      ru: 'Сопротивление — это коэффициент пропорциональности между U и I. У ламп накаливания график загибается из-за нагрева нити.',
      mn: 'Эсэргүүцэл нь U ба I-ийн хоорондох пропорциональ коэффициент юм. Улайсах чийдэнгийн график нь халснаас болж муруйдаг.',
      en: 'Resistance is the proportionality factor between U and I. Non-ohmic devices bend because resistance changes with temperature or field.',
    },
  },
  {
    id: 'ideal_gas',
    title: { ru: 'Закон Бойля — Мариотта', mn: 'Бойль–Мариоттын хууль', en: "Boyle's Law (Ideal Gas)" },
    formulaLabel: 'P = k / V',
    formulaLatex: 'P = nRT / V',
    xLabel: { ru: 'Объём V', mn: 'Эзлэхүүн V', en: 'Volume V' },
    xUnit: 'L',
    yLabel: { ru: 'Давление P', mn: 'Даралт P', en: 'Pressure P' },
    yUnit: 'kPa',
    observation: {
      ru: 'Газ в цилиндре медленно сжимают поршнем при постоянной температуре. При уменьшении объёма вдвое частота ударов молекул о стенки удваивается.',
      mn: 'Тогтмол температурт цилиндр дэх хийг поршенгоор аажмаар шахахад эзлэхүүн хоёр дахин багасахад молекулын мөргөлт хоёр дахин ихэснэ.',
      en: 'Gas inside a cylinder is compressed slowly at constant temperature. Halving volume doubles molecular collision frequency against the walls.',
    },
    promptQuestion: {
      ru: 'Как давление P зависит от объёма V при неизменных n и T?',
      mn: 'n ба T тогтмол үед P даралт V эзлэхүүнээс хэрхэн хамаарах вэ?',
      en: 'How does pressure P depend on volume V when n and T stay constant?',
    },
    hypothesisOptions: [
      {
        id: 'inv',
        label: { ru: 'Обратная пропорциональность: P = c / V', mn: 'Урвуу пропорциональ: P = c / V', en: 'Inverse proportion: P = c / V' },
        formulaHint: 'P ∝ 1/V',
        isCorrect: true,
        evalFn: (v, c) => c / Math.max(0.5, v),
      },
      {
        id: 'inv2',
        label: { ru: 'Обратный квадрат: P = c / V²', mn: 'Урвуу квадрат: P = c / V²', en: 'Inverse square: P = c / V²' },
        formulaHint: 'P ∝ 1/V²',
        isCorrect: false,
        evalFn: (v, c) => c / Math.max(0.25, v * v),
      },
      {
        id: 'lin_dec',
        label: { ru: 'Линейное убывание: P = c·(1 − V/12)', mn: 'Шугаман бууралт: P = c·(1 − V/12)', en: 'Linear drop: P = c·(1 − V/12)' },
        formulaHint: 'P = a − bV',
        isCorrect: false,
        evalFn: (v, c) => Math.max(5, (c / 2) * (1 - v / 12)),
      },
    ],
    parameterName: { ru: 'Температурный фактор nRT', mn: 'Температурын коэффициент nRT', en: 'Thermal factor nRT' },
    parameterUnit: 'kPa·L',
    defaultK: 240,
    minK: 120,
    maxK: 480,
    stepK: 20,
    xValues: [1, 2, 3, 4, 5, 6],
    trueY: (v, c) => c / Math.max(0.5, v),
    historicalYear: '1662',
    historicalScientist: { ru: 'Роберт Бойль', mn: 'Роберт Бойль', en: 'Robert Boyle' },
    historicalStory: {
      ru: 'С помощью J-образной стеклянной трубки и ртути Бойль показал, что произведение P·V остаётся постоянным при фиксированной температуре.',
      mn: 'Бойль J хэлбэрийн шилэн хоолой ба мөнгөн ус ашиглан тогтмол температурт P·V үржвэр тогтмол болохыг баталжээ.',
      en: 'Using a J-shaped glass tube and mercury column, Boyle showed P·V remains constant at fixed temperature.',
    },
    keyInsight: {
      ru: 'Изотерма идеального газа — гипербола: удвоение объёма всегда делит давление пополам.',
      mn: 'Идеал хийн изотерм нь гипербол байна: эзлэхүүн хоёр дахин өсөхөд даралт хоёр дахин буурна.',
      en: 'An ideal-gas isotherm is a hyperbola: doubling volume always halves pressure.',
    },
  },
  {
    id: 'archimedes',
    title: { ru: 'Закон Архимеда', mn: 'Архимедийн хууль', en: "Archimedes' Principle" },
    formulaLabel: 'Fb = ρ · g · V',
    formulaLatex: 'F_b = \\rho g V',
    xLabel: { ru: 'Погружённый объём V', mn: 'Живсэн эзлэхүүн V', en: 'Submerged volume V' },
    xUnit: 'L',
    yLabel: { ru: 'Выталкивающая сила Fb', mn: 'Өргөх хүч Fb', en: 'Buoyant force Fb' },
    yUnit: 'N',
    observation: {
      ru: 'Тело медленно опускают в жидкость на динамометре. По мере погружения показание прибора линейно уменьшается.',
      mn: 'Биетийг динамометрт өлгөн шингэнд аажмаар дүрэхэд заалт шугаманаар буурч байна.',
      en: 'An object hanging from a spring scale is lowered into fluid. The apparent weight drops linearly with submerged volume.',
    },
    promptQuestion: {
      ru: 'Как выталкивающая сила Fb зависит от объёма вытесненной жидкости V?',
      mn: 'Өргөх хүч Fb нь түрэгдсэн шингэний V эзлэхүүнээс хэрхэн хамаарах вэ?',
      en: 'How does buoyant force Fb scale with displaced fluid volume V?',
    },
    hypothesisOptions: [
      {
        id: 'linear',
        label: { ru: 'Линейно от объёма: Fb = ρ·g·V', mn: 'Эзлэхүүнтэй шууд: Fb = ρ·g·V', en: 'Linear in volume: Fb = ρ·g·V' },
        formulaHint: 'Fb ∝ V',
        isCorrect: true,
        evalFn: (vL, rhoKgL) => rhoKgL * 9.81 * vL,
      },
      {
        id: 'pow',
        label: { ru: 'Степенно: Fb = ρ·g·V^1.5', mn: 'Зэрэгт: Fb = ρ·g·V^1.5', en: 'Super-linear: Fb = ρ·g·V^1.5' },
        formulaHint: 'Fb ∝ V^1.5',
        isCorrect: false,
        evalFn: (vL, rhoKgL) => rhoKgL * 9.81 * Math.pow(vL, 1.5),
      },
      {
        id: 'const',
        label: { ru: 'Почти постоянно: Fb = ρ·g·(1 + 0.15·V)', mn: 'Бараг тогтмол: Fb = ρ·g·(1 + 0.15·V)', en: 'Weakly linear: Fb = ρ·g·(1 + 0.15·V)' },
        formulaHint: 'Fb ≈ const',
        isCorrect: false,
        evalFn: (vL, rhoKgL) => rhoKgL * 9.81 * (1 + 0.15 * vL),
      },
    ],
    parameterName: { ru: 'Плотность жидкости ρ', mn: 'Шингэний нягт ρ', en: 'Fluid density ρ' },
    parameterUnit: 'kg/L',
    defaultK: 1.0,
    minK: 0.7,
    maxK: 1.4,
    stepK: 0.1,
    xValues: [0.5, 1.0, 1.5, 2.0, 2.5, 3.0],
    trueY: (vL, rhoKgL) => rhoKgL * 9.81 * vL,
    historicalYear: '~250 BCE',
    historicalScientist: { ru: 'Архимед', mn: 'Архимед', en: 'Archimedes' },
    historicalStory: {
      ru: 'Вытеснённый объём жидкости весит ровно столько, сколько теряет в весе погружённое тело. Формула Fb = ρ·g·V стала основой гидростатики.',
      mn: 'Түрэгдсэн шингэний жин нь биетийн жингийн алдагдалтай яг тэнцүү. Fb = ρ·g·V томьёо гидростатикийн үндэс болжээ.',
      en: 'The weight of displaced fluid equals the upward buoyant force, laying the foundation of hydrostatics.',
    },
    keyInsight: {
      ru: 'Выталкивающая сила зависит от плотности жидкости, а не от материала самого погружённого тела.',
      mn: 'Өргөх хүч нь живсэн биетийн материалаас бус, шингэний нягтаас хамаарна.',
      en: 'Buoyancy depends on the fluid density, never on the submerged object’s material.',
    },
  },
];

export interface ErrorIntelCategory {
  id: 'misread' | 'formula' | 'logic_gap' | 'no_check' | 'bad_hypothesis';
  label: Loc3;
  description: Loc3;
  signal: Loc3;
  drillQuestion: Loc3;
  drillOptions: Array<{ id: string; text: Loc3; correct: boolean }>;
  remedy: Loc3;
}

export const ERROR_INTEL_CATEGORIES: ErrorIntelCategory[] = [
  {
    id: 'misread',
    label: { ru: 'Ошибка понимания условия', mn: 'Нөхцөл буруу ойлгох', en: 'Misread Condition' },
    description: {
      ru: 'Пропущены ограничения, единицы измерения или вопрос задачи понят неточно.',
      mn: 'Хязгаарлалт, нэгж эсвэл асуултын утгыг дутуу/буруу уншсан.',
      en: 'Constraints, units, or the actual target question were misread.',
    },
    signal: {
      ru: 'Подставляете числа до перечисления «Дано / Найти / Ограничения».',
      mn: '«Өгсөн нь / Олох нь / Хязгаар» жагсаахаас өмнө тоо орлуулах.',
      en: 'Plugging numbers in before listing Given / Find / Constraints.',
    },
    drillQuestion: {
      ru: 'Поезд едет 20 мин со скоростью 72 км/ч. Какое расстояние он пройдёт в метрах?',
      mn: 'Галт тэрэг 72 км/ц хурдтай 20 минут явсан бол хэдэн метр зам туулах вэ?',
      en: 'A train travels at 72 km/h for 20 minutes. How many meters does it cover?',
    },
    drillOptions: [
      { id: 'a', text: { ru: '1 440 м', mn: '1 440 м', en: '1,440 m' }, correct: false },
      { id: 'b', text: { ru: '24 000 м', mn: '24 000 м', en: '24,000 m' }, correct: true },
      { id: 'c', text: { ru: '24 м', mn: '24 м', en: '24 m' }, correct: false },
    ],
    remedy: {
      ru: 'Переводите все величины в СИ (72 км/ч = 20 м/с, 20 мин = 1200 с) до первого вычисления.',
      mn: 'Эхний тооцооноос өмнө бүх хэмжигдэхүүнийг СИ системд (72 км/ц = 20 м/с, 20 мин = 1200 с) шилжүүл.',
      en: 'Convert all values to SI (72 km/h = 20 m/s, 20 min = 1200 s) before multiplying.',
    },
  },
  {
    id: 'formula',
    label: { ru: 'Неверное применение формулы', mn: 'Томьёо буруу хэрэглэх', en: 'Wrong Formula Scope' },
    description: {
      ru: 'Формула верна в узком случае, но применена вне границ применимости.',
      mn: 'Томьёо зөвхөн тусгай нөхцөлд хүчинтэй байтал өөр нөхцөлд ашигласан.',
      en: 'A formula valid under specific assumptions was applied outside its scope.',
    },
    signal: {
      ru: 'Используете s = v·t при равноускоренном движении или R = U/I для нелинейной лампы.',
      mn: 'Хурдатгалтай хөдөлгөөнд s = v·t ашиглах эсвэл шугаман бус чийдэнд R = U/I тавих.',
      en: 'Using s = v·t during constant acceleration or ignoring friction/relativistic terms.',
    },
    drillQuestion: {
      ru: 'Тело падает с покоя 3 с (g ≈ 10 м/с²). Можно ли найти путь по формуле s = g·t²?',
      mn: 'Биет тайван байдлаас 3 с унана (g ≈ 10 м/с²). Замыг s = g·t² гэж олох уу?',
      en: 'An object falls from rest for 3 s (g ≈ 10 m/s²). Is s = g·t² valid?',
    },
    drillOptions: [
      { id: 'a', text: { ru: 'Да, путь 90 м', mn: 'Тийм, зам 90 м', en: 'Yes, 90 m' }, correct: false },
      { id: 'b', text: { ru: 'Нет, нужен множитель 1/2: путь 45 м', mn: 'Үгүй, 1/2 үржвэр хэрэгтэй: 45 м', en: 'No, need 1/2 factor: 45 m' }, correct: true },
      { id: 'c', text: { ru: 'Нет, путь равен 30 м', mn: 'Үгүй, зам 30 м', en: 'No, 30 m' }, correct: false },
    ],
    remedy: {
      ru: 'Перед подстановкой в формулу назовите 1 условие, при котором она перестаёт работать.',
      mn: 'Томьёо орлуулахаас өмнө тэр нь хүчингүй болох 1 нөхцөлийг нэрлэ.',
      en: 'Before using any formula, state one condition where it breaks.',
    },
  },
  {
    id: 'logic_gap',
    label: { ru: 'Пропущенный логический переход', mn: 'Логик алхам алгасах', en: 'Skipped Logical Step' },
    description: {
      ru: 'Вывод сделан скачком без проверки эквивалентности (например, деление на выражение, которое может быть 0).',
      mn: 'Шалгалт хийлгүйгээр дүгнэлт рүү үсрэх (жишээ нь 0 байж болох илэрхийлэлд хуваах).',
      en: 'Jumping straight to a conclusion without proving equivalence (e.g., dividing by zero).',
    },
    signal: {
      ru: 'Пишете «очевидно» или сокращаете переменную x с обеих сторон без проверки x = 0.',
      mn: 'x = 0 эсэхийг шалгалгүйгээр хоёр талаас x хураах эсвэл «ойлгомжтой» гэж бичих.',
      en: 'Cancelling x on both sides without checking x = 0, or writing "obviously".',
    },
    drillQuestion: {
      ru: 'Решая x² = 5x, ученик разделил обе части на x и получил x = 5. Что потеряно?',
      mn: 'x² = 5x тэгшитгэлийн хоёр талыг x-д хуваагаад x = 5 гаргав. Юу алдагдсан бэ?',
      en: 'Solving x² = 5x by dividing both sides by x yields x = 5. What was lost?',
    },
    drillOptions: [
      { id: 'a', text: { ru: 'Корень x = −5', mn: 'x = −5 язгуур', en: 'Root x = −5' }, correct: false },
      { id: 'b', text: { ru: 'Корень x = 0', mn: 'x = 0 язгуур', en: 'Root x = 0' }, correct: true },
      { id: 'c', text: { ru: 'Ничего не потеряно', mn: 'Юу ч алдагдаагүй', en: 'Nothing lost' }, correct: false },
    ],
    remedy: {
      ru: 'Переносите всё в одну сторону и раскладывайте на множители: x(x − 5) = 0.',
      mn: 'Бүгдийг нэг талд шилжүүлж үржигдэхүүнд задал: x(x − 5) = 0.',
      en: 'Move all terms to one side and factor: x(x − 5) = 0.',
    },
  },
  {
    id: 'no_check',
    label: { ru: 'Недостаточная проверка результата', mn: 'Үр дүнг дутуу шалгах', en: 'Insufficient Verification' },
    description: {
      ru: 'Ответ получен, но не проверен по порядку величины, размерности или подстановке.',
      mn: 'Хариу гарсан ч нэгж, эрэмбэ эсвэл орлуулгаар шалгаагүй.',
      en: 'An answer was produced without checking order of magnitude, units, or back-substitution.',
    },
    signal: {
      ru: 'Сдаёте числовой ответ, даже если он физически абсурден (скорость > c, вероятность > 1).',
      mn: 'Физик утгаар боломжгүй хариуг (магадлал > 1 г.м.) шалгалгүй илгээх.',
      en: 'Accepting impossible values (probability > 1, negative mass, wrong units).',
    },
    drillQuestion: {
      ru: 'Вероятность выпадения двух орлов при двух бросках честной монеты ученик записал как 1/2 + 1/2 = 1. Какая проверка сразу ловит ошибку?',
      mn: 'Хоёр удаа зоос шидэхэд хоёулаа сүлд буух магадлалыг 1/2 + 1/2 = 1 гэжээ. Ямар шалгалт алдааг шууд барих вэ?',
      en: 'A student adds P(HH) = 1/2 + 1/2 = 1. Which sanity check immediately catches this?',
    },
    drillOptions: [
      { id: 'a', text: { ru: 'Монета тогда всегда обязана падать двумя орлами, что противоречит исходу «решка–решка»', mn: 'Тийм бол сүлд–сүлд үргэлж буух ёстой, гэтэл тоо–тоо гэсэн үр дүн бий', en: 'P = 1 would make tails impossible, contradicting reality' }, correct: true },
      { id: 'b', text: { ru: 'Проверить массу монеты', mn: 'Зоосны массыг шалгах', en: 'Weigh the coin' }, correct: false },
      { id: 'c', text: { ru: 'Ошибка невозможна, 1/2 + 1/2 верно', mn: 'Алдаагүй, 1/2 + 1/2 зөв', en: 'No error exists' }, correct: false },
    ],
    remedy: {
      ru: 'Всегда тестируйте граничные значения (P = 0 или 1) и пересчитывайте другим способом.',
      mn: 'Хязгаарын утга (P = 0 эсвэл 1) дээр үргэлж шалгаж өөр аргаар давтан бод.',
      en: 'Always run extreme-case sanity checks and verify units/bounds.',
    },
  },
  {
    id: 'bad_hypothesis',
    label: { ru: 'Неверная исходная гипотеза', mn: 'Буруу анхны таамаглал', en: 'Wrong Initial Hypothesis' },
    description: {
      ru: 'Безупречная алгебра внутри, но неверная стартовая модель явления (например, корреляция принята за причину).',
      mn: 'Дотоод тооцоо нь зөв ч үзэгдлийн анхны загвар нь буруу байсан.',
      en: 'Algebra may be clean, yet the starting physical/causal model is flawed.',
    },
    signal: {
      ru: 'Упорно уточняете коэффициенты вместо проверки самой предпосылки.',
      mn: 'Үндсэн таамгаа шалгахын оронд коэффициентоо л дахин дахин засах.',
      en: 'Refining coefficients instead of questioning the core causal assumption.',
    },
    drillQuestion: {
      ru: 'Летом растут и продажи мороженого, и число ожогов. Ученик решил, что мороженое вызывает ожоги. В чём ошибка?',
      mn: 'Зун зайрмагны борлуулалт болон нарны түлэгдэлт хоёул өснө. Зайрмаг түлэгдэлт үүсгэнэ гэсэн алдаа юунд байна вэ?',
      en: 'Ice cream sales and sunburns both rise in summer. Inferring ice cream causes sunburns commits which flaw?',
    },
    drillOptions: [
      { id: 'a', text: { ru: 'Неучтённая общая причина (жаркое солнце) — корреляция не равна причинности', mn: 'Тооцогдоогүй нийтлэг шалтгаан (халуун нар) — хамаарал бол шалтгаан биш', en: 'Hidden confounding variable (sun/heat) — correlation ≠ causation' }, correct: true },
      { id: 'b', text: { ru: 'Ошибка в округлении продаж', mn: 'Борлуулалт тоймлох алдаа', en: 'Rounding error in sales data' }, correct: false },
      { id: 'c', text: { ru: 'Нет ошибки, связь прямая', mn: 'Алдаа алга, шууд шалтгаан', en: 'No flaw, direct cause' }, correct: false },
    ],
    remedy: {
      ru: 'Ищите третью переменную (конфаундер) и мысленный эксперимент с прямым вмешательством.',
      mn: 'Гуравдагч хувьсагч (далд шалтгаан) хайж шууд оролцох туршилт сэдээрэй.',
      en: 'Look for a confounding third variable and test with an intervention thought experiment.',
    },
  },
];

export interface TimeNode {
  id: string;
  year: number;
  era: 'ancient' | 'classical' | 'modern' | 'ai';
  title: Loc3;
  thinker: Loc3;
  domain: Loc3;
  insight: Loc3;
  enabledNext: string[];
  dependsOn: string[];
}

export const TIME_MACHINE_NODES: TimeNode[] = [
  {
    id: 'euclid',
    year: -300,
    era: 'ancient',
    title: { ru: 'Аксиоматическая геометрия', mn: 'Аксиомат геометр', en: 'Axiomatic Geometry' },
    thinker: { ru: 'Евклид', mn: 'Евклид', en: 'Euclid' },
    domain: { ru: 'Математика', mn: 'Математик', en: 'Mathematics' },
    insight: {
      ru: 'Первое строгое дерево доказательств: из нескольких аксиом выводятся сотни теорем.',
      mn: 'Цөөн аксиомоос олон зуун теорем батлах анхны хатуу логик систем.',
      en: 'The first rigorous deductive system: deriving hundreds of theorems from a handful of axioms.',
    },
    dependsOn: [],
    enabledNext: ['alkhwarizmi', 'newton'],
  },
  {
    id: 'alkhwarizmi',
    year: 820,
    era: 'ancient',
    title: { ru: 'Алгебра и алгоритмы', mn: 'Алгебр ба алгоритм', en: 'Algebra & Algorithms' },
    thinker: { ru: 'Аль-Хорезми', mn: 'Аль-Хорезми', en: 'Al-Khwarizmi' },
    domain: { ru: 'Математика', mn: 'Математик', en: 'Mathematics' },
    insight: {
      ru: 'Символический подход к уравнениям и пошаговым процедурам вычисления.',
      mn: 'Тэгшитгэл болон алхамчилсан бодолтын процедурын бэлгэдэл хандлага.',
      en: 'Systematic equation-solving and step-by-step computational procedures.',
    },
    dependsOn: ['euclid'],
    enabledNext: ['newton', 'turing'],
  },
  {
    id: 'newton',
    year: 1687,
    era: 'classical',
    title: { ru: 'Механика и матанализ', mn: 'Механик ба анализ', en: 'Classical Mechanics & Calculus' },
    thinker: { ru: 'Ньютон · Лейбниц', mn: 'Ньютон · Лейбниц', en: 'Newton & Leibniz' },
    domain: { ru: 'Физика', mn: 'Физик', en: 'Physics' },
    insight: {
      ru: 'Единые дифференциальные уравнения описали и падение яблока, и орбиты планет.',
      mn: 'Алим унах болон гаригийн тойрог замыг нэг дифференциал тэгшитгэлээр тайлбарлав.',
      en: 'Unified differential equations described falling apples and planetary orbits alike.',
    },
    dependsOn: ['euclid', 'alkhwarizmi'],
    enabledNext: ['maxwell', 'boltzmann'],
  },
  {
    id: 'maxwell',
    year: 1865,
    era: 'classical',
    title: { ru: 'Электромагнетизм и свет', mn: 'Цахилгаан соронзон ба гэрэл', en: 'Electromagnetism & Light' },
    thinker: { ru: 'Джеймс Максвелл', mn: 'Жеймс Максвелл', en: 'James Clerk Maxwell' },
    domain: { ru: 'Физика', mn: 'Физик', en: 'Physics' },
    insight: {
      ru: 'Объединил электричество и магнетизм и показал, что свет — это электромагнитная волна.',
      mn: 'Цахилгаан ба соронзныг нэгтгэж гэрэл нь цахилгаан соронзон долгион гэдгийг харуулав.',
      en: 'Unified electricity and magnetism, revealing light as an electromagnetic wave.',
    },
    dependsOn: ['newton'],
    enabledNext: ['einstein', 'turing'],
  },
  {
    id: 'boltzmann',
    year: 1877,
    era: 'classical',
    title: { ru: 'Энтропия и статфизика', mn: 'Энтропи ба статистик физик', en: 'Entropy & Statistical Physics' },
    thinker: { ru: 'Людвиг Больцман', mn: 'Людвиг Больцман', en: 'Ludwig Boltzmann' },
    domain: { ru: 'Физика', mn: 'Физик', en: 'Physics' },
    insight: {
      ru: 'Связал микроскопический хаос молекул с макроскопическим временем и теплом (S = k·ln W).',
      mn: 'Молекулын микро эмх замбараагүй байдлыг дулаан ба цагтай холбов (S = k·ln W).',
      en: 'Linked microscopic molecular microstates to macroscopic heat and time (S = k·ln W).',
    },
    dependsOn: ['newton'],
    enabledNext: ['shannon', 'quantum'],
  },
  {
    id: 'einstein',
    year: 1905,
    era: 'modern',
    title: { ru: 'Теория относительности', mn: 'Харьцангуйн онол', en: 'Relativity' },
    thinker: { ru: 'Альберт Эйнштейн', mn: 'Альберт Эйнштейн', en: 'Albert Einstein' },
    domain: { ru: 'Физика', mn: 'Физик', en: 'Physics' },
    insight: {
      ru: 'Пространство и время оказались единой тканью, а масса — формой энергии (E = mc²).',
      mn: 'Орон зай ба цаг нэгдмэл бүтэцтэй, масс нь энергийн хэлбэр болохыг нээв.',
      en: 'Space and time fused into spacetime, and mass equated to energy (E = mc²).',
    },
    dependsOn: ['maxwell'],
    enabledNext: ['quantum'],
  },
  {
    id: 'quantum',
    year: 1926,
    era: 'modern',
    title: { ru: 'Квантовая механика', mn: 'Квантын механик', en: 'Quantum Mechanics' },
    thinker: { ru: 'Гейзенберг · Шрёдингер', mn: 'Гейзенберг · Шрёдингер', en: 'Heisenberg & Schrödinger' },
    domain: { ru: 'Физика', mn: 'Физик', en: 'Physics' },
    insight: {
      ru: 'Описала атомный мир вероятностными волновыми функциями, открыв путь полупроводникам и лазерам.',
      mn: 'Атомын ертөнцийг долгионы функцээр тайлбарлаж хагас дамжуулагч ба лазерийн эхлэлийг тавив.',
      en: 'Described atomic reality via wavefunctions, enabling transistors, lasers, and MRI.',
    },
    dependsOn: ['boltzmann', 'einstein'],
    enabledNext: ['transformers'],
  },
  {
    id: 'turing',
    year: 1936,
    era: 'modern',
    title: { ru: 'Универсальная вычислимость', mn: 'Түгээмэл тооцоолол', en: 'Universal Computation' },
    thinker: { ru: 'Алан Тьюринг', mn: 'Алан Тьюринг', en: 'Alan Turing' },
    domain: { ru: 'Информатика', mn: 'Мэдээлэл зүй', en: 'Computer Science' },
    insight: {
      ru: 'Доказал, что одна универсальная машина способна исполнить любой формальный алгоритм.',
      mn: 'Нэг түгээмэл машин ямар ч формаль алгоритмыг гүйцэтгэж чадахыг баталлаа.',
      en: 'Proved a single universal machine can simulate any formal algorithm.',
    },
    dependsOn: ['alkhwarizmi', 'maxwell'],
    enabledNext: ['shannon', 'transformers'],
  },
  {
    id: 'shannon',
    year: 1948,
    era: 'modern',
    title: { ru: 'Теория информации', mn: 'Мэдээллийн онол', en: 'Information Theory' },
    thinker: { ru: 'Клод Шеннон', mn: 'Клод Шеннон', en: 'Claude Shannon' },
    domain: { ru: 'Информатика', mn: 'Мэдээлэл зүй', en: 'Computer Science' },
    insight: {
      ru: 'Измерил информацию в битах и перенёс понятие энтропии в связь и сжатие данных.',
      mn: 'Мэдээллийг битээр хэмжиж энтропийн ойлголтыг харилцаа холбоо ба өгөгдөлд шилжүүлэв.',
      en: 'Quantified information in bits, uniting entropy with communication and compression.',
    },
    dependsOn: ['boltzmann', 'turing'],
    enabledNext: ['transformers'],
  },
  {
    id: 'transformers',
    year: 2017,
    era: 'ai',
    title: { ru: 'Глубокое внимание и научный ИИ', mn: 'Анхаарлын механизм ба шинжлэх ухааны AI', en: 'Attention & Scientific AI' },
    thinker: { ru: 'Современная наука', mn: 'Орчин үеийн шинжлэх ухаан', en: 'Modern Research' },
    domain: { ru: 'ИИ', mn: 'ХО', en: 'AI' },
    insight: {
      ru: 'Архитектуры с механизмом внимания объединяют вычисления, сворачивание белков и проверку гипотез.',
      mn: 'Анхаарлын механизм нь тооцоолол, уургийн бүтэц ба таамаглал шалгахыг нэгтгэв.',
      en: 'Attention architectures accelerate protein folding, simulation, and scientific discovery.',
    },
    dependsOn: ['quantum', 'turing', 'shannon'],
    enabledNext: [],
  },
];

export interface ResearchDataset {
  id: string;
  title: Loc3;
  domain: Loc3;
  sourceNote: Loc3;
  xLabel: string;
  yLabel: string;
  points: Array<{ x: number; y: number; label: string }>;
}

export const OPEN_RESEARCH_DATASETS: ResearchDataset[] = [
  {
    id: 'co2_temp',
    title: { ru: 'CO₂ и температурная аномалия (учебный ряд)', mn: 'CO₂ ба температурын хазайлт (сургалтын цуваа)', en: 'CO₂ vs. Temperature Anomaly (Curated Series)' },
    domain: { ru: 'Климатология', mn: 'Уур амьсгал', en: 'Climate Science' },
    sourceNote: {
      ru: 'Учебный агрегированный ряд по открытым трендам Mauna Loa / NASA GISS (декадные средние).',
      mn: 'Mauna Loa / NASA GISS нээлттэй хандлага дээр суурилсан арван жилийн дундаж цуваа.',
      en: 'Educational decadal averages patterned after open Mauna Loa / NASA GISS trends.',
    },
    xLabel: 'CO₂ (ppm)',
    yLabel: 'ΔT (°C)',
    points: [
      { x: 317, y: 0.03, label: '1960' },
      { x: 326, y: 0.04, label: '1970' },
      { x: 339, y: 0.26, label: '1980' },
      { x: 354, y: 0.45, label: '1990' },
      { x: 370, y: 0.42, label: '2000' },
      { x: 390, y: 0.72, label: '2010' },
      { x: 414, y: 1.02, label: '2020' },
      { x: 424, y: 1.18, label: '2024' },
    ],
  },
  {
    id: 'solar_temp',
    title: { ru: 'КПД кремниевой солнечной панели от температуры', mn: 'Температураас хамаарсан нарны хавтангийн АҮК', en: 'Silicon Solar Cell Efficiency vs. Temperature' },
    domain: { ru: 'Энергетика', mn: 'Эрчим хүч', en: 'Energy Systems' },
    sourceNote: {
      ru: 'Типовая кривая температурной деградации кристаллического кремния (~ −0.4% / °C).',
      mn: 'Кристалл цахиурын температурын бууралтын жишиг муруй (~ −0.4% / °C).',
      en: 'Reference thermal derating curve for crystalline silicon (~ −0.4% relative / °C).',
    },
    xLabel: 'T (°C)',
    yLabel: 'η (%)',
    points: [
      { x: 15, y: 21.8, label: '15°C' },
      { x: 25, y: 21.0, label: '25°C' },
      { x: 35, y: 20.1, label: '35°C' },
      { x: 45, y: 19.3, label: '45°C' },
      { x: 55, y: 18.4, label: '55°C' },
      { x: 65, y: 17.6, label: '65°C' },
      { x: 75, y: 16.8, label: '75°C' },
    ],
  },
  {
    id: 'exoplanet_kepler',
    title: { ru: 'Третий закон Кеплера: орбиты экзопланет', mn: 'Кеплерийн гуравдугаар хууль: экзогариг', en: "Kepler's Third Law: Exoplanet Orbits" },
    domain: { ru: 'Астрономия', mn: 'Одон орон', en: 'Astronomy' },
    sourceNote: {
      ru: 'Проверка линейности T² от a³ в солнечных единицах (AU и годы).',
      mn: 'Нарны нэгжээр (AU ба жил) T² ба a³ шугаман хамаарлын шалгалт.',
      en: 'Testing linearity of orbital period squared (T²) against semi-major axis cubed (a³).',
    },
    xLabel: 'a³ (AU³)',
    yLabel: 'T² (yr²)',
    points: [
      { x: 0.06, y: 0.06, label: 'Mercury' },
      { x: 0.38, y: 0.38, label: 'Venus' },
      { x: 1.0, y: 1.0, label: 'Earth' },
      { x: 3.54, y: 3.54, label: 'Mars' },
      { x: 12.17, y: 12.1, label: 'Ceres' },
      { x: 21.1, y: 21.2, label: 'Vesta' },
    ],
  },
  {
    id: 'sir_curve',
    title: { ru: 'Динамика SIR-модели (инфицированные, день)', mn: 'SIR загварын динамик (халдвартай, өдөр)', en: 'SIR Epidemic Curve (Infected Share)' },
    domain: { ru: 'Биология', mn: 'Биологи', en: 'Biology' },
    sourceNote: {
      ru: 'Численная траектория β = 0.35, γ = 0.12 (R₀ ≈ 2.92).',
      mn: 'β = 0.35, γ = 0.12 (R₀ ≈ 2.92) тоон загварын үр дүн.',
      en: 'Numerical trajectory for β = 0.35, γ = 0.12 (R₀ ≈ 2.92).',
    },
    xLabel: 'Day',
    yLabel: 'I (%)',
    points: [
      { x: 0, y: 1.0, label: 'D0' },
      { x: 10, y: 6.8, label: 'D10' },
      { x: 18, y: 22.4, label: 'D18' },
      { x: 24, y: 30.1, label: 'D24' },
      { x: 32, y: 21.5, label: 'D32' },
      { x: 42, y: 9.2, label: 'D42' },
      { x: 56, y: 2.3, label: 'D56' },
    ],
  },
];

export interface RegressionStats {
  n: number;
  meanX: number;
  meanY: number;
  slope: number;
  intercept: number;
  rSquared: number;
  correlation: number;
}

export function computeLinearRegression(points: Array<{ x: number; y: number }>): RegressionStats {
  const n = points.length;
  if (n < 2) {
    return { n, meanX: points[0]?.x ?? 0, meanY: points[0]?.y ?? 0, slope: 0, intercept: 0, rSquared: 0, correlation: 0 };
  }
  const sumX = points.reduce((s, p) => s + p.x, 0);
  const sumY = points.reduce((s, p) => s + p.y, 0);
  const meanX = sumX / n;
  const meanY = sumY / n;

  let sxx = 0;
  let syy = 0;
  let sxy = 0;
  for (const p of points) {
    const dx = p.x - meanX;
    const dy = p.y - meanY;
    sxx += dx * dx;
    syy += dy * dy;
    sxy += dx * dy;
  }
  const slope = sxx > 0 ? sxy / sxx : 0;
  const intercept = meanY - slope * meanX;
  const correlation = sxx > 0 && syy > 0 ? sxy / Math.sqrt(sxx * syy) : 0;
  const rSquared = correlation * correlation;
  return { n, meanX, meanY, slope, intercept, rSquared, correlation };
}

export interface CivState {
  year: number;
  population: number;
  energy: number;
  water: number;
  food: number;
  ecology: number;
  economy: number;
  science: number;
  status: 'active' | 'collapsed' | 'thriving';
  history: Array<{ year: number; energy: number; ecology: number; economy: number; food: number }>;
}

export type CivActionId = 'solar_grid' | 'desalination' | 'agri_tech' | 'research_hub' | 'heavy_industry' | 'reforest';

export function createInitialCivState(): CivState {
  return {
    year: 1,
    population: 120,
    energy: 68,
    water: 72,
    food: 70,
    ecology: 78,
    economy: 60,
    science: 22,
    status: 'active',
    history: [{ year: 1, energy: 68, ecology: 78, economy: 60, food: 70 }],
  };
}

function clamp100(v: number): number {
  return Math.max(0, Math.min(100, Math.round(v * 10) / 10));
}

export function stepCivState(state: CivState, action: CivActionId): { state: CivState; eventKey: string } {
  if (state.status !== 'active') return { state, eventKey: 'already_ended' };

  let { population, energy, water, food, ecology, economy, science } = state;

  // Natural consumption drift per year scaled lightly by population
  const load = 0.8 + population / 400;
  energy -= 4.5 * load;
  water -= 4.2 * load;
  food -= 4.8 * load;
  ecology -= 2.0 * load;
  population += Math.round(8 + (food > 60 && water > 60 ? 12 : -15));
  population = Math.max(20, population);

  switch (action) {
    case 'solar_grid':
      energy += 22;
      ecology += 4;
      economy -= 8;
      science += 4;
      break;
    case 'desalination':
      water += 24;
      energy -= 9;
      economy -= 6;
      ecology -= 2;
      break;
    case 'agri_tech':
      food += 25;
      water -= 7;
      ecology += 1;
      science += 3;
      break;
    case 'research_hub':
      science += 18;
      economy -= 7;
      energy -= 5;
      break;
    case 'heavy_industry':
      economy += 24;
      energy += 8;
      ecology -= 14;
      water -= 5;
      break;
    case 'reforest':
      ecology += 20;
      water += 6;
      economy -= 5;
      food += 4;
      break;
  }

  // Science dividend reduces resource drift
  if (science > 55) {
    energy += 4;
    water += 3;
    ecology += 3;
  }

  const nextYear = state.year + 1;
  let eventKey = 'steady';
  if (nextYear % 4 === 0) {
    // Periodic drought / climate shock
    water -= 10;
    food -= 7;
    eventKey = 'drought';
  } else if (nextYear % 5 === 0) {
    // Breakthrough dividend
    science += 8;
    economy += 8;
    eventKey = 'breakthrough';
  } else if (ecology < 35) {
    food -= 8;
    economy -= 6;
    eventKey = 'eco_stress';
  }

  energy = clamp100(energy);
  water = clamp100(water);
  food = clamp100(food);
  ecology = clamp100(ecology);
  economy = clamp100(economy);
  science = clamp100(science);

  let status: CivState['status'] = 'active';
  if (energy <= 0 || water <= 0 || food <= 0 || ecology <= 0) {
    status = 'collapsed';
  } else if (science >= 95 && ecology >= 60 && economy >= 60 && water >= 50 && food >= 50) {
    status = 'thriving';
  }

  const nextState: CivState = {
    year: nextYear,
    population,
    energy,
    water,
    food,
    ecology,
    economy,
    science,
    status,
    history: [...state.history.slice(-19), { year: nextYear, energy, ecology, economy, food }],
  };

  return { state: nextState, eventKey };
}
