import type { Language } from '../i18n/translations.ts';

export type FipiExamLevel = 'oge' | 'ege';
export type FipiSubjectId = 'math' | 'physics' | 'chemistry' | 'informatics' | 'biology';
export type FipiDifficulty = 'base' | 'advanced' | 'high';
export type FipiAnswerType = 'numeric' | 'choice' | 'sequence';

export interface LocalizedFipiText {
  ru: string;
  mn: string;
  en: string;
}

export interface FipiExamTask {
  id: string;
  exam: FipiExamLevel;
  subject: FipiSubjectId;
  kimNumber: number;
  fipiCode: string;
  fipiUrl: string;
  difficulty: FipiDifficulty;
  title: LocalizedFipiText;
  topic: LocalizedFipiText;
  statement: LocalizedFipiText;
  formulaHint: LocalizedFipiText;
  answerType: FipiAnswerType;
  choices?: Array<{
    id: string;
    label: LocalizedFipiText;
  }>;
  expectedAnswer: string;
  numericTolerance?: number;
  unit?: LocalizedFipiText;
  solutionSteps: Array<LocalizedFipiText>;
  explanation: LocalizedFipiText;
  relatedSectionId?: 'lab-3d' | 'simulation-labs' | 'whiteboard';
}

export const FIPI_SUBJECT_META: Record<
  FipiSubjectId,
  {
    label: LocalizedFipiText;
    ogeCatalogUrl: string;
    egeCatalogUrl: string;
  }
> = {
  math: {
    label: { ru: 'Математика', mn: 'Математик', en: 'Mathematics' },
    ogeCatalogUrl: 'https://oge.fipi.ru/bank/index.php?proj=DE0E276E497AB3784C3FC4CC20248DC0',
    egeCatalogUrl: 'https://ege.fipi.ru/bank/index.php?proj=AC437B34557F88EA4115D2F374B0A07B',
  },
  physics: {
    label: { ru: 'Физика', mn: 'Физик', en: 'Physics' },
    ogeCatalogUrl: 'https://oge.fipi.ru/bank/index.php?proj=B24AFED7DE6AB5B447D9B4509799E2D4',
    egeCatalogUrl: 'https://ege.fipi.ru/bank/index.php?proj=BA1F39653304A5B041B656915DC36B38',
  },
  chemistry: {
    label: { ru: 'Химия', mn: 'Хими', en: 'Chemistry' },
    ogeCatalogUrl: 'https://oge.fipi.ru/bank/index.php?proj=7C861E1970E4F9D74667B7B5C2F7286F',
    egeCatalogUrl: 'https://ege.fipi.ru/bank/index.php?proj=EA45D8517ABEB35140D0D83E76F14A41',
  },
  informatics: {
    label: { ru: 'Информатика', mn: 'Мэдээлэл зүй', en: 'Computer Science' },
    ogeCatalogUrl: 'https://oge.fipi.ru/bank/index.php?proj=74676951F093A0754D74F2D6E7955F0C',
    egeCatalogUrl: 'https://ege.fipi.ru/bank/index.php?proj=B9ACA5BBB2E19E434CD6BEC25284C67F',
  },
  biology: {
    label: { ru: 'Биология', mn: 'Биологи', en: 'Biology' },
    ogeCatalogUrl: 'https://oge.fipi.ru/bank/index.php?proj=0E167E02C04B4B4440620E675C3B6C1D',
    egeCatalogUrl: 'https://ege.fipi.ru/bank/index.php?proj=CA9D848A31849ED149D382C32A7A2BE4',
  },
};

export const FIPI_DIFFICULTY_META: Record<FipiDifficulty, LocalizedFipiText> = {
  base: { ru: 'Базовый (Часть 1)', mn: 'Суурь түвшин', en: 'Core (Part 1)' },
  advanced: { ru: 'Повышенный', mn: 'Ахисан түвшин', en: 'Intermediate' },
  high: { ru: 'Высокий (Часть 2)', mn: 'Өндөр түвшин', en: 'Advanced (Part 2)' },
};

export const FIPI_EXAM_TASKS: FipiExamTask[] = [
  // ======================== ОГЭ · МАТЕМАТИКА ========================
  {
    id: 'oge-math-8-powers',
    exam: 'oge',
    subject: 'math',
    kimNumber: 8,
    fipiCode: 'ФИПИ ОГЭ-МАТ №8 · 4D1E92',
    fipiUrl: FIPI_SUBJECT_META.math.ogeCatalogUrl,
    difficulty: 'base',
    title: {
      ru: 'Степени и алгебраические преобразования',
      mn: 'Зэрэг ба алгебрийн хувиргалт',
      en: 'Exponents and Algebraic Simplification',
    },
    topic: {
      ru: 'Свойства степеней с целым показателем',
      mn: 'Бүхэл илтгэгчтэй зэргийн чанар',
      en: 'Laws of Integer Exponents',
    },
    statement: {
      ru: 'Найдите значение выражения $\\dfrac{a^{16} \\cdot a^{-3}}{a^{11}}$ при $a = 3$.',
      mn: '$a = 3$ үед $\\dfrac{a^{16} \\cdot a^{-3}}{a^{11}}$ илэрхийллийн утгыг ол.',
      en: 'Evaluate the expression $\\dfrac{a^{16} \\cdot a^{-3}}{a^{11}}$ at $a = 3$.',
    },
    formulaHint: {
      ru: '$a^m \\cdot a^n = a^{m+n}$ и $\\dfrac{a^m}{a^n} = a^{m-n}$.',
      mn: '$a^m \\cdot a^n = a^{m+n}$ ба $\\dfrac{a^m}{a^n} = a^{m-n}$.',
      en: '$a^m \\cdot a^n = a^{m+n}$ and $\\dfrac{a^m}{a^n} = a^{m-n}$.',
    },
    answerType: 'numeric',
    expectedAnswer: '9',
    numericTolerance: 0.001,
    solutionSteps: [
      {
        ru: 'Упростим числитель: $a^{16} \\cdot a^{-3} = a^{16 + (-3)} = a^{13}$.',
        mn: 'Хүртвэрийг хялбарчилъя: $a^{16} \\cdot a^{-3} = a^{16 + (-3)} = a^{13}$.',
        en: 'Simplify numerator: $a^{16} \\cdot a^{-3} = a^{16 - 3} = a^{13}$.',
      },
      {
        ru: 'Разделим на знаменатель: $\\dfrac{a^{13}}{a^{11}} = a^{13 - 11} = a^2$.',
        mn: 'Хуваарьт хуваая: $\\dfrac{a^{13}}{a^{11}} = a^{13 - 11} = a^2$.',
        en: 'Divide by denominator: $\\dfrac{a^{13}}{a^{11}} = a^{13 - 11} = a^2$.',
      },
      {
        ru: 'Подставим $a = 3$: $3^2 = 9$.',
        mn: '$a = 3$-ыг орлуулбал: $3^2 = 9$.',
        en: 'Substitute $a = 3$: $3^2 = 9$.',
      },
    ],
    explanation: {
      ru: 'В КИМ ОГЭ №8 всегда сначала сворачивают степени в символьном виде — подстановка числа в конце избавляет от вычислений вроде $3^{16}$.',
      mn: 'ОГЭ №8 даалгаварт эхлээд үсгэн хэлбэрээр зэргийг хураагаад хамгийн сүүлд тоогоо орлуулах нь илүү хурдан.',
      en: 'Always combine symbolic exponents before plugging in numbers to avoid computing large powers.',
    },
    relatedSectionId: 'whiteboard',
  },
  {
    id: 'oge-math-10-prob',
    exam: 'oge',
    subject: 'math',
    kimNumber: 10,
    fipiCode: 'ФИПИ ОГЭ-МАТ №10 · 8A03F1',
    fipiUrl: FIPI_SUBJECT_META.math.ogeCatalogUrl,
    difficulty: 'base',
    title: {
      ru: 'Классическая вероятность события',
      mn: 'Үзэгдлийн сонгодог магадлал',
      en: 'Classical Probability',
    },
    topic: {
      ru: 'Вероятность и статистика',
      mn: 'Магадлал ба статистик',
      en: 'Probability and Statistics',
    },
    statement: {
      ru: 'В фирме такси свободно 20 машин: 9 чёрных, 4 жёлтых и 7 зелёных. По вызову выехала одна из машин, случайно оказавшаяся ближе всего к заказчику. Найдите вероятность того, что к нему приедет жёлтое такси.',
      mn: 'Таксины компанид нийт 20 машин чөлөөтэй байна: 9 хар, 4 шар, 7 ногоон. Дуудлагад ойрхон 1 машин санамсаргүй гарлаа. Шар такси ирэх магадлалыг ол.',
      en: 'A taxi fleet has 20 available cars: 9 black, 4 yellow, and 7 green. One random nearby car accepts a ride. Find the probability that it is yellow.',
    },
    formulaHint: {
      ru: '$P(A) = \\dfrac{m}{n}$, ответ записывается в виде десятичной дроби.',
      mn: '$P(A) = \\dfrac{m}{n}$, хариуг аравтын бутархайгаар бичнэ.',
      en: '$P(A) = \\dfrac{m}{n}$, enter as a decimal.',
    },
    answerType: 'numeric',
    expectedAnswer: '0.2',
    numericTolerance: 0.001,
    solutionSteps: [
      {
        ru: 'Общее число равновозможных исходов $n = 9 + 4 + 7 = 20$.',
        mn: 'Нийт боломжит үр дүн $n = 9 + 4 + 7 = 20$.',
        en: 'Total equally likely outcomes $n = 9 + 4 + 7 = 20$.',
      },
      {
        ru: 'Число благоприятных исходов (жёлтых машин) $m = 4$.',
        mn: 'Тааламжтай үр дүн (шар машин) $m = 4$.',
        en: 'Favorable outcomes (yellow taxis) $m = 4$.',
      },
      {
        ru: '$P = \\dfrac{4}{20} = \\dfrac{1}{5} = 0.2$.',
        mn: '$P = \\dfrac{4}{20} = \\dfrac{1}{5} = 0.2$.',
        en: '$P = \\dfrac{4}{20} = \\dfrac{1}{5} = 0.2$.',
      },
    ],
    explanation: {
      ru: 'Вероятность в первой части ОГЭ и ЕГЭ всегда лежит в отрезке $[0; 1]$ и переводится в конечную десятичную дробь.',
      mn: 'Шалгалтын эхний хэсгийн магадлал үргэлж $[0; 1]$ завсарт оршиж төгсгөлөг аравтын бутархай болдог.',
      en: 'Exam Part 1 probabilities always lie in [0, 1] and convert to terminating decimals.',
    },
  },
  {
    id: 'oge-math-15-geom',
    exam: 'oge',
    subject: 'math',
    kimNumber: 15,
    fipiCode: 'ФИПИ ОГЭ-МАТ №15 · 2F90C4',
    fipiUrl: FIPI_SUBJECT_META.math.ogeCatalogUrl,
    difficulty: 'base',
    title: {
      ru: 'Площадь прямоугольного треугольника',
      mn: 'Тэгш өнцөгт гурвалжны талбай',
      en: 'Area of a Right Triangle',
    },
    topic: {
      ru: 'Геометрия · Теорема Пифагора и площадь',
      mn: 'Геометр · Пифагорын теорем ба талбай',
      en: 'Geometry · Pythagorean Theorem & Area',
    },
    statement: {
      ru: 'В прямоугольном треугольнике гипотенуза равна $13$, а один из катетов равен $5$. Найдите площадь этого треугольника.',
      mn: 'Тэгш өнцөгт гурвалжны гипотенуз нь $13$, нэг катет нь $5$ бол уг гурвалжны талбайг ол.',
      en: 'A right triangle has hypotenuse $13$ and one leg equal to $5$. Find its area.',
    },
    formulaHint: {
      ru: '$c^2 = a^2 + b^2$ и $S = \\dfrac{1}{2} a b$.',
      mn: '$c^2 = a^2 + b^2$ ба $S = \\dfrac{1}{2} a b$.',
      en: '$c^2 = a^2 + b^2$ and $S = \\dfrac{1}{2} a b$.',
    },
    answerType: 'numeric',
    expectedAnswer: '30',
    numericTolerance: 0.001,
    solutionSteps: [
      {
        ru: 'Найдём второй катет по теореме Пифагора: $b = \\sqrt{13^2 - 5^2} = \\sqrt{169 - 25} = \\sqrt{144} = 12$.',
        mn: 'Пифагорын теоремоор хоёр дахь катетыг олъё: $b = \\sqrt{13^2 - 5^2} = \\sqrt{144} = 12$.',
        en: 'Find the second leg via Pythagoras: $b = \\sqrt{13^2 - 5^2} = \\sqrt{144} = 12$.',
      },
      {
        ru: 'Площадь прямоугольного треугольника: $S = \\dfrac{1}{2} \\cdot 5 \\cdot 12 = 30$.',
        mn: 'Тэгш өнцөгт гурвалжны талбай: $S = \\dfrac{1}{2} \\cdot 5 \\cdot 12 = 30$.',
        en: 'Area of right triangle: $S = \\dfrac{1}{2} \\cdot 5 \\cdot 12 = 30$.',
      },
    ],
    explanation: {
      ru: 'Пифагорова тройка $(5, 12, 13)$ часто встречается в КИМ ФИПИ: не путайте катет с гипотенузой при подстановке в $S = \\frac{1}{2} ab$.',
      mn: '$(5, 12, 13)$ Пифагорын гурвал ФИПИ-д их таардаг; талбайд зөвхөн хоёр катетыг авна.',
      en: 'The (5, 12, 13) Pythagorean triple is classic; always multiply the two legs, never the hypotenuse.',
    },
  },
  {
    id: 'oge-math-20-eq',
    exam: 'oge',
    subject: 'math',
    kimNumber: 20,
    fipiCode: 'ФИПИ ОГЭ-МАТ №20 · 9B11A7',
    fipiUrl: FIPI_SUBJECT_META.math.ogeCatalogUrl,
    difficulty: 'high',
    title: {
      ru: 'Уравнение 4-й степени (Часть 2)',
      mn: '4-р зэргийн тэгшитгэл (2-р хэсэг)',
      en: 'Quartic Substitution Equation (Part 2)',
    },
    topic: {
      ru: 'Алгебраические уравнения повышенной сложности',
      mn: 'Ахисан түвшний алгебрийн тэгшитгэл',
      en: 'Higher-Order Algebraic Equations',
    },
    statement: {
      ru: 'Решите уравнение $(x - 2)^4 + 3(x - 2)^2 - 10 = 0$. Укажите сумму всех действительных корней.',
      mn: '$(x - 2)^4 + 3(x - 2)^2 - 10 = 0$ тэгшитгэлийг бодож, бүх бодит язгууруудын нийлбэрийг ол.',
      en: 'Solve $(x - 2)^4 + 3(x - 2)^2 - 10 = 0$. Find the sum of all real roots.',
    },
    formulaHint: {
      ru: 'Выполните замену $t = (x - 2)^2 \\ge 0$.',
      mn: '$t = (x - 2)^2 \\ge 0$ орлуулга хийгээрэй.',
      en: 'Let $t = (x - 2)^2 \\ge 0$.',
    },
    answerType: 'numeric',
    expectedAnswer: '4',
    numericTolerance: 0.001,
    solutionSteps: [
      {
        ru: 'Пусть $t = (x - 2)^2 \\ge 0$. Тогда $t^2 + 3t - 10 = 0$.',
        mn: '$t = (x - 2)^2 \\ge 0$ гэвэл $t^2 + 3t - 10 = 0$ болно.',
        en: 'Set $t = (x - 2)^2 \\ge 0$, giving $t^2 + 3t - 10 = 0$.',
      },
      {
        ru: 'По теореме Виета корни $t_1 = 2$, $t_2 = -5$. Отрицательный $t_2 = -5 < 0$ не подходит, так как квадрат числа не отрицателен.',
        mn: 'Виетийн теоремоор $t_1 = 2$, $t_2 = -5$. Квадрат сөрөг байхгүй тул $t = 2$ авна.',
        en: 'By Vieta, $t_1 = 2, t_2 = -5$. Since $t \\ge 0$, only $t = 2$ is valid.',
      },
      {
        ru: 'Обратная замена: $(x - 2)^2 = 2 \\Rightarrow x_{1,2} = 2 \\pm \\sqrt{2}$. Их сумма: $(2 + \\sqrt{2}) + (2 - \\sqrt{2}) = 4$.',
        mn: '$(x - 2)^2 = 2 \\Rightarrow x_{1,2} = 2 \\pm \\sqrt{2}$. Нийлбэр нь $(2 + \\sqrt{2}) + (2 - \\sqrt{2}) = 4$.',
        en: '$(x - 2)^2 = 2 \\Rightarrow x_{1,2} = 2 \\pm \\sqrt{2}$, whose sum is $4$.',
      },
    ],
    explanation: {
      ru: 'Симметрия параболы вокруг $x = 2$ сразу даёт сумму пары корней $2 + 2 = 4$, даже без раскрытия квадратного корня.',
      mn: '$x = 2$ тэнхлэгийн тэгш хэмээр хоёр язгуурын нийлбэр шууд $4$ гарна.',
      en: 'Symmetry around x = 2 immediately implies the two roots sum to 4.',
    },
  },

  // ======================== ЕГЭ · МАТЕМАТИКА ========================
  {
    id: 'ege-math-5-prob',
    exam: 'ege',
    subject: 'math',
    kimNumber: 5,
    fipiCode: 'ФИПИ ЕГЭ-МАТ №5 · C19E44',
    fipiUrl: FIPI_SUBJECT_META.math.egeCatalogUrl,
    difficulty: 'advanced',
    title: {
      ru: 'Вероятность поломки хотя бы одного узла',
      mn: 'Ядаж нэг элемент ажиллах магадлал',
      en: 'Compound Event Probability (At Least One)',
    },
    topic: {
      ru: 'Теоремы о вероятностях событий',
      mn: 'Нийлмэл үзэгдлийн магадлал',
      en: 'Independent Compound Probabilities',
    },
    statement: {
      ru: 'Чтобы пройти в следующий круг соревнований, футбольной команде нужно набрать хотя бы 4 очка в двух играх. Если команда выигрывает, она получает 3 очка, в случае ничьей — 1 очко, проигрывает — 0 очков. Вероятность выигрыша равна 0.4, проигрыша — 0.4, ничьей — 0.2. Найдите вероятность выхода в следующий круг.',
      mn: 'Хөл бөмбөгийн баг 2 тоглолтод дор хаяж 4 оноо авбал дараагийн шатанд шалгарна. Хожил 3, тэнцээ 1, хожигдол 0 оноо. Нэг тоглолтод хожих магадлал 0.4, хожигдох 0.4, тэнцэх 0.2 бол шалгарах магадлалыг ол.',
      en: 'A team needs at least 4 points across 2 matches (Win = 3, Draw = 1, Loss = 0). Win probability is 0.4, Loss 0.4, Draw 0.2. Find the probability of advancing.',
    },
    formulaHint: {
      ru: 'Не менее 4 очков за 2 матча дают только наборы: (3; 3), (3; 1) и (1; 3).',
      mn: '2 тоглолтод 4-өөс доошгүй оноог зөвхөн (3; 3), (3; 1), (1; 3) тохиолдлууд өгнө.',
      en: 'At least 4 points requires outcomes (3,3), (3,1), or (1,3).',
    },
    answerType: 'numeric',
    expectedAnswer: '0.32',
    numericTolerance: 0.001,
    solutionSteps: [
      {
        ru: 'Победа + Победа $(3+3=6 \\ge 4)$: $0.4 \\cdot 0.4 = 0.16$.',
        mn: 'Хожил + Хожил $(3+3=6 \\ge 4)$: $0.4 \\cdot 0.4 = 0.16$.',
        en: 'Win + Win $(3+3=6 \\ge 4)$: $0.4 \\cdot 0.4 = 0.16$.',
      },
      {
        ru: 'Победа + Ничья $(3+1=4 \\ge 4)$ или Ничья + Победа $(1+3=4 \\ge 4)$: $0.4 \\cdot 0.2 + 0.2 \\cdot 0.4 = 0.16$.',
        mn: 'Хожил + Тэнцээ болон Тэнцээ + Хожил: $0.4 \\cdot 0.2 + 0.2 \\cdot 0.4 = 0.16$.',
        en: 'Win + Draw or Draw + Win: $0.4 \\cdot 0.2 + 0.2 \\cdot 0.4 = 0.16$.',
      },
      {
        ru: 'Складываем несовместные события: $0.16 + 0.16 = 0.32$.',
        mn: 'Нийлүүлбэл: $0.16 + 0.16 = 0.32$.',
        en: 'Sum mutually exclusive outcomes: $0.16 + 0.16 = 0.32$.',
      },
    ],
    explanation: {
      ru: 'Главная ошибка на ЕГЭ №5 — забыть, что победа в 1-й игре + ничья во 2-й и ничья в 1-й + победа во 2-й — это два разных исхода!',
      mn: 'ЕГЭ №5-д хамгийн их гардаг алдаа бол (Хожил, Тэнцээ) ба (Тэнцээ, Хожил)-ийг хоёр тусдаа үзэгдэл гэж тооцохоо мартах явдал.',
      en: 'Do not forget both orders: (Win, Draw) and (Draw, Win) are distinct outcomes!',
    },
  },
  {
    id: 'ege-math-6-log',
    exam: 'ege',
    subject: 'math',
    kimNumber: 6,
    fipiCode: 'ФИПИ ЕГЭ-МАТ №6 · 7E22B0',
    fipiUrl: FIPI_SUBJECT_META.math.egeCatalogUrl,
    difficulty: 'base',
    title: {
      ru: 'Логарифмическое уравнение',
      mn: 'Логарифм тэгшитгэл',
      en: 'Logarithmic Equation',
    },
    topic: {
      ru: 'Уравнения · Профильный уровень',
      mn: 'Тэгшитгэл · Гүнзгийрүүлсэн түвшин',
      en: 'Equations · Profile Level',
    },
    statement: {
      ru: 'Решите уравнение $\\log_2(6 + x) = \\log_2(12 - x) + 1$.',
      mn: '$\\log_2(6 + x) = \\log_2(12 - x) + 1$ тэгшитгэлийг бод.',
      en: 'Solve $\\log_2(6 + x) = \\log_2(12 - x) + 1$.',
    },
    formulaHint: {
      ru: 'Представьте $1 = \\log_2 2$, затем проверьте ОДЗ: $6 + x > 0$ и $12 - x > 0$.',
      mn: '$1 = \\log_2 2$ болгоод $6 + x > 0$, $12 - x > 0$ нөхцөлийг шалга.',
      en: 'Rewrite $1 = \\log_2 2$, then check domain $6 + x > 0$ and $12 - x > 0$.',
    },
    answerType: 'numeric',
    expectedAnswer: '6',
    numericTolerance: 0.001,
    solutionSteps: [
      {
        ru: 'Правую часть преобразуем как $\\log_2(12 - x) + \\log_2 2 = \\log_2(2(12 - x))$.',
        mn: 'Баруун талыг $\\log_2(2(12 - x))$ болгон хувиргая.',
        en: 'Combine RHS into $\\log_2(2(12 - x))$.',
      },
      {
        ru: 'Приравниваем подлогарифмические выражения: $6 + x = 24 - 2x \\Rightarrow 3x = 18 \\Rightarrow x = 6$.',
        mn: '$6 + x = 24 - 2x \\Rightarrow 3x = 18 \\Rightarrow x = 6$.',
        en: 'Equate arguments: $6 + x = 24 - 2x \\Rightarrow 3x = 18 \\Rightarrow x = 6$.',
      },
      {
        ru: 'Проверка ОДЗ: $6 + 6 = 12 > 0$ и $12 - 6 = 6 > 0$ — оба положительны.',
        mn: 'Тодорхойлогдох муж: $6 + 6 = 12 > 0$ ба $12 - 6 = 6 > 0$ хоёулаа эерэг.',
        en: 'Domain check: $6 + 6 = 12 > 0$ and $12 - 6 = 6 > 0$, both positive.',
      },
    ],
    explanation: {
      ru: 'Не забывайте заносить константу внутрь логарифма ($1 = \\log_2 2$), а не прибавлять $2$ напрямую к $12 - x$.',
      mn: 'Тогтмол тоог заавал логарифмын үржвэр болгон оруулж тооцоорой ($1 = \\log_2 2$).',
      en: 'Always convert constants into logs with the same base before combining arguments.',
    },
  },
  {
    id: 'ege-math-8-deriv',
    exam: 'ege',
    subject: 'math',
    kimNumber: 8,
    fipiCode: 'ФИПИ ЕГЭ-МАТ №8 · A31D08',
    fipiUrl: FIPI_SUBJECT_META.math.egeCatalogUrl,
    difficulty: 'advanced',
    title: {
      ru: 'Геометрический смысл производной',
      mn: 'Уламжлалын геометр утга',
      en: 'Geometric Meaning of the Derivative',
    },
    topic: {
      ru: 'Производная и касательная',
      mn: 'Уламжлал ба шүргэгч шулуун',
      en: 'Derivative & Tangent Line',
    },
    statement: {
      ru: 'Прямая $y = 7x - 5$ параллельна касательной к графику функции $y = x^2 + 3x - 8$. Найдите абсциссу $x_0$ точки касания.',
      mn: '$y = 7x - 5$ шулуун нь $y = x^2 + 3x - 8$ функцийн графикийн шүргэгчтэй параллель бол шүргэлтийн цэгийн абсцисс $x_0$-ийг ол.',
      en: 'The line $y = 7x - 5$ is parallel to the tangent to $y = x^2 + 3x - 8$. Find the x-coordinate $x_0$ of the point of tangency.',
    },
    formulaHint: {
      ru: 'У параллельных прямых равны угловые коэффициенты: $f\'(x_0) = k = 7$.',
      mn: 'Параллель шулуунуудын өнцгийн коэффициент тэнцүү: $f\'(x_0) = k = 7$.',
      en: 'Parallel lines share the same slope: $f\'(x_0) = 7$.',
    },
    answerType: 'numeric',
    expectedAnswer: '2',
    numericTolerance: 0.001,
    solutionSteps: [
      {
        ru: 'Найдём производную функции: $y\' = (x^2 + 3x - 8)\' = 2x + 3$.',
        mn: 'Функцийн уламжлал: $y\' = 2x + 3$.',
        en: 'Compute derivative: $y\' = 2x + 3$.',
      },
      {
        ru: 'Так как касательная параллельна $y = 7x - 5$, её угловой коэффициент равен $7$: $2x_0 + 3 = 7$.',
        mn: 'Шүргэгчийн налалт $7$-той тэнцүү тул $2x_0 + 3 = 7$.',
        en: 'Set slope equal to 7: $2x_0 + 3 = 7$.',
      },
      {
        ru: 'Отсюда $2x_0 = 4 \\Rightarrow x_0 = 2$.',
        mn: '$2x_0 = 4 \\Rightarrow x_0 = 2$.',
        en: 'Hence $x_0 = 2$.',
      },
    ],
    explanation: {
      ru: 'Свободный член $-5$ в прямой $y = 7x - 5$ вообще не влияет на наклон — значение имеет только коэффициент при $x$.',
      mn: '$y = 7x - 5$ шулууны сул гишүүн $-5$ нь налалтад нөлөөлөхгүй, зөвхөн $x$-ийн коэффициент чухал.',
      en: 'The y-intercept (-5) does not affect parallelism; only the slope k = 7 matters.',
    },
  },
  {
    id: 'ege-math-12-extremum',
    exam: 'ege',
    subject: 'math',
    kimNumber: 12,
    fipiCode: 'ФИПИ ЕГЭ-МАТ №12 · 5B71F2',
    fipiUrl: FIPI_SUBJECT_META.math.egeCatalogUrl,
    difficulty: 'high',
    title: {
      ru: 'Наименьшее значение функции на отрезке',
      mn: 'Хэрчим дээрх функцийн хамгийн бага утга',
      en: 'Minimum Value of a Function on a Closed Interval',
    },
    topic: {
      ru: 'Исследование функций с помощью производной',
      mn: 'Уламжлалаар функц шинжлэх',
      en: 'Optimization via Derivatives',
    },
    statement: {
      ru: 'Найдите наименьшее значение функции $y = x^3 - 3x^2 - 9x + 31$ на отрезке $[-1; 4]$.',
      mn: '$[-1; 4]$ хэрчим дээр $y = x^3 - 3x^2 - 9x + 31$ функцийн хамгийн бага утгыг ол.',
      en: 'Find the minimum value of $y = x^3 - 3x^2 - 9x + 31$ on $[-1, 4]$.',
    },
    formulaHint: {
      ru: 'Найдите нули производной $y\' = 3x^2 - 6x - 9 = 0$ и сравните значения на концах и в критической точке.',
      mn: '$y\' = 3x^2 - 6x - 9 = 0$ критик цэгүүд болон хэрчмийн төгсгөлүүдийг харьцуул.',
      en: 'Solve $y\' = 3x^2 - 6x - 9 = 0$ and compare values at critical points and endpoints.',
    },
    answerType: 'numeric',
    expectedAnswer: '4',
    numericTolerance: 0.001,
    solutionSteps: [
      {
        ru: '$y\' = 3x^2 - 6x - 9 = 3(x - 3)(x + 1) = 0 \\Rightarrow x = 3$ (минимум, производная меняет знак с $-$ на $+$) и $x = -1$ (максимум).',
        mn: '$y\' = 3(x - 3)(x + 1) = 0 \\Rightarrow x = 3$ цэгт минимум, $x = -1$ цэгт максимум байна.',
        en: '$y\' = 3(x - 3)(x + 1) = 0$, giving a local minimum at $x = 3$ and local max at $x = -1$.',
      },
      {
        ru: 'Вычислим в точке минимума $x = 3$: $y(3) = 27 - 27 - 27 + 31 = 4$.',
        mn: '$x = 3$ үед: $y(3) = 27 - 27 - 27 + 31 = 4$.',
        en: 'Evaluate at $x = 3$: $y(3) = 27 - 27 - 27 + 31 = 4$.',
      },
      {
        ru: 'На концах отрезка: $y(-1) = 36$, $y(4) = 64 - 48 - 36 + 31 = 11$. Наименьшее значение равно $4$.',
        mn: 'Хэрчмийн захуудад $y(-1) = 36$, $y(4) = 11$. Хамгийн бага утга нь $4$.',
        en: 'At endpoints $y(-1) = 36$ and $y(4) = 11$. Minimum value is $4$.',
      },
    ],
    explanation: {
      ru: 'Всегда различайте «точку минимума» ($x = 3$) и «наименьшее значение функции» ($y = 4$) — на этом теряют баллы чаще всего.',
      mn: '«Минимумын цэг» ($x=3$) болон «хамгийн бага утга» ($y=4$)-ийг ялгаж анхаарна уу.',
      en: 'Distinguish between the point of minimum (x = 3) and the minimum value itself (y = 4).',
    },
  },

  // ======================== ОГЭ · ФИЗИКА ========================
  {
    id: 'oge-phys-hooke-dynamo',
    exam: 'oge',
    subject: 'physics',
    kimNumber: 6,
    fipiCode: 'ФИПИ ОГЭ-ФИЗ №6 · 3A09P1',
    fipiUrl: FIPI_SUBJECT_META.physics.ogeCatalogUrl,
    difficulty: 'base',
    title: {
      ru: 'Закон Гука и жёсткость пружины',
      mn: 'Гукийн хууль ба пүршний хөшүүн',
      en: 'Hooke’s Law and Spring Constant',
    },
    topic: {
      ru: 'Механические явления · Сила упругости',
      mn: 'Механик үзэгдэл · Уян харимхайн хүч',
      en: 'Mechanics · Elastic Restoring Force',
    },
    statement: {
      ru: 'К пружине динамометра подвесили груз массой $400\\text{ г}$, в результате чего пружина растянулась на $8\\text{ см}$. Определите жёсткость пружины в $\\text{Н/м}$ ($g = 10\\text{ м/с}^2$).',
      mn: 'Динамометрийн пүршинд $400\\text{ г}$ масстай туухай зүүхэд пүрш $8\\text{ см}$ сунав. Пүршний хөшүүнийг $\\text{Н/м}$-ээр ол ($g = 10\\text{ м/с}^2$).',
      en: 'A $400\\text{ g}$ weight stretches a spring dynamometer by $8\\text{ cm}$. Find the spring stiffness in $\\text{N/m}$ ($g = 10\\text{ m/s}^2$).',
    },
    formulaHint: {
      ru: 'Переведите единицы в СИ: $m = 0.4\\text{ кг}$, $\\Delta x = 0.08\\text{ м}$, $k = \\dfrac{mg}{\\Delta x}$.',
      mn: 'СИ нэгжид шилжүүл: $m = 0.4\\text{ кг}$, $\\Delta x = 0.08\\text{ м}$, $k = \\dfrac{mg}{\\Delta x}$.',
      en: 'Convert to SI: $m = 0.4\\text{ kg}$, $\\Delta x = 0.08\\text{ m}$, $k = \\dfrac{mg}{\\Delta x}$.',
    },
    answerType: 'numeric',
    expectedAnswer: '50',
    numericTolerance: 0.1,
    unit: { ru: 'Н/м', mn: 'Н/м', en: 'N/m' },
    solutionSteps: [
      {
        ru: 'Сила тяжести груза: $F = mg = 0.4\\text{ кг} \\cdot 10\\text{ м/с}^2 = 4\\text{ Н}$.',
        mn: 'Туухайн хүндийн хүч: $F = mg = 0.4 \\cdot 10 = 4\\text{ Н}$.',
        en: 'Gravitational force: $F = mg = 0.4 \\cdot 10 = 4\\text{ N}$.',
      },
      {
        ru: 'Удлинение в метрах: $\\Delta x = 8\\text{ см} = 0.08\\text{ м}$.',
        mn: 'Суналт метрээр: $\\Delta x = 0.08\\text{ м}$.',
        en: 'Extension in meters: $\\Delta x = 0.08\\text{ m}$.',
      },
      {
        ru: 'Жёсткость по закону Гука: $k = \\dfrac{F}{\\Delta x} = \\dfrac{4}{0.08} = 50\\text{ Н/м}$.',
        mn: 'Гукийн хуулиар: $k = \\dfrac{4}{0.08} = 50\\text{ Н/м}$.',
        en: 'By Hooke’s law: $k = \\dfrac{4}{0.08} = 50\\text{ N/m}$.',
      },
    ],
    explanation: {
      ru: 'Эту же пружину $k = 50\\text{ Н/м}$ можно потрогать и растянуть грузом $400\\text{ г}$ прямо на нашем 3D-стенде механики!',
      mn: 'Энэ $k = 50\\text{ Н/м}$ пүршийг та 3D лабораторид $400\\text{ г}$ туухайгаар шууд туршиж болно!',
      en: 'You can test this exact k = 50 N/m spring with a 400 g mass live in our 3D Lab!',
    },
    relatedSectionId: 'lab-3d',
  },
  {
    id: 'oge-phys-ohm-power',
    exam: 'oge',
    subject: 'physics',
    kimNumber: 12,
    fipiCode: 'ФИПИ ОГЭ-ФИЗ №12 · E721K9',
    fipiUrl: FIPI_SUBJECT_META.physics.ogeCatalogUrl,
    difficulty: 'base',
    title: {
      ru: 'Закон Ома и тепловая мощность лампы',
      mn: 'Омын хууль ба гэрлийн чадал',
      en: 'Ohm’s Law & Circuit Power',
    },
    topic: {
      ru: 'Электромагнитные явления · Закон Ома',
      mn: 'Цахилгаан үзэгдэл · Омын хууль',
      en: 'Electricity · Ohm’s Law & Power',
    },
    statement: {
      ru: 'Цепь на лабораторном стенде замкнута ключом. Напряжение на клеммах источника равно $12\\text{ В}$, а общее сопротивление нагрузки — $8\\text{ Ом}$. Найдите тепловую мощность, выделяемую на нагрузке, в Ваттах.',
      mn: 'Лабораторийн хэлхээ залгаатай байна. Тэжээлийн хүчдэл $12\\text{ В}$, эсэргүүцэл $8\\text{ Ом}$ бол ачаалал дээр ялгарах чадлыг Ваттаар ол.',
      en: 'A closed lab circuit has $12\\text{ V}$ across an $8\\text{ }\\Omega$ load. Find the dissipated power in Watts.',
    },
    formulaHint: {
      ru: '$I = \\dfrac{U}{R}$ и $P = U \\cdot I = \\dfrac{U^2}{R}$.',
      mn: '$I = \\dfrac{U}{R}$ ба $P = U \\cdot I = \\dfrac{U^2}{R}$.',
      en: '$I = \\dfrac{U}{R}$ and $P = U \\cdot I = \\dfrac{U^2}{R}$.',
    },
    answerType: 'numeric',
    expectedAnswer: '18',
    numericTolerance: 0.01,
    unit: { ru: 'Вт', mn: 'Вт', en: 'W' },
    solutionSteps: [
      {
        ru: 'Найдём силу тока: $I = \\dfrac{U}{R} = \\dfrac{12}{8} = 1.5\\text{ А}$.',
        mn: 'Гүйдлийн хүч: $I = \\dfrac{12}{8} = 1.5\\text{ А}$.',
        en: 'Current: $I = \\dfrac{12}{8} = 1.5\\text{ A}$.',
      },
      {
        ru: 'Мощность тока: $P = U \\cdot I = 12 \\cdot 1.5 = 18\\text{ Вт}$.',
        mn: 'Чадлыг тооцвол: $P = 12 \\cdot 1.5 = 18\\text{ Вт}$.',
        en: 'Power: $P = 12 \\cdot 1.5 = 18\\text{ W}$.',
      },
    ],
    explanation: {
      ru: 'Вы можете выставить $U = 12\\text{ В}$ и $R = 8\\text{ Ом}$ на 3D-станции электролиза и сразу увидеть $I = 1.50\\text{ A}$ и $P = 18.00\\text{ W}$ на экране блока питания!',
      mn: 'Та 3D лабораторийн электролизийн хэсэгт $U = 12\\text{ В}$, $R = 8\\text{ Ом}$ тохируулаад дэлгэц дээр шууд шалгаж болно!',
      en: 'Set U = 12 V and R = 8 Ω in the 3D lab DC supply to observe 1.50 A and 18.00 W directly on the OLED gauge!',
    },
    relatedSectionId: 'lab-3d',
  },

  // ======================== ЕГЭ · ФИЗИКА ========================
  {
    id: 'ege-phys-2-pendulum',
    exam: 'ege',
    subject: 'physics',
    kimNumber: 2,
    fipiCode: 'ФИПИ ЕГЭ-ФИЗ №2 · 11P88C',
    fipiUrl: FIPI_SUBJECT_META.physics.egeCatalogUrl,
    difficulty: 'base',
    title: {
      ru: 'Период математического маятника при изменении массы и длины',
      mn: 'Математик дүүжингийн үе масс ба уртаас хамаарах нь',
      en: 'Simple Pendulum Period Scaling',
    },
    topic: {
      ru: 'Механические колебания',
      mn: 'Механик хэлбэлзэл',
      en: 'Harmonic Oscillations',
    },
    statement: {
      ru: 'Математический маятник с периодом колебаний $T_1 = 2\\text{ с}$ укоротили в $4$ раза, а массу груза увеличили в $3$ раза. Чему стал равен новый период колебаний $T_2$ в секундах?',
      mn: 'Анхны үе нь $T_1 = 2\\text{ с}$ байсан математик дүүжингийн уртыг $4$ дахин богиносгож, ачааны массыг $3$ дахин ихэсгэв. Шинэ үе $T_2$ хэдэн секунд болох вэ?',
      en: 'A pendulum with period $T_1 = 2\\text{ s}$ has its length shortened by a factor of $4$ and its bob mass tripled. What is the new period $T_2$ in seconds?',
    },
    formulaHint: {
      ru: 'Формула Гюйгенса: $T = 2\\pi \\sqrt{\\dfrac{l}{g}}$. Зависит ли период от массы?',
      mn: 'Гюйгенсийн томьёо: $T = 2\\pi \\sqrt{\\dfrac{l}{g}}$. Үе масс-аас хамаардаг уу?',
      en: 'Formula: $T = 2\\pi \\sqrt{\\dfrac{l}{g}}$. Does period depend on mass?',
    },
    answerType: 'numeric',
    expectedAnswer: '1',
    numericTolerance: 0.001,
    unit: { ru: 'с', mn: 'с', en: 's' },
    solutionSteps: [
      {
        ru: 'Масса груза сокращается в уравнении малых колебаний ($m a = -mg\\theta$), поэтому увеличение массы в 3 раза на период $T$ НЕ влияет.',
        mn: 'Бага хэлбэлзлийн тэгшитгэлд масс $m$ хураагддаг тул массыг 3 дахин нэмэх нь үед нөлөөлөхгүй.',
        en: 'Mass cancels out in $ma = -mg\\theta$, so tripling the mass has zero effect on period.',
      },
      {
        ru: 'Так как $T \\propto \\sqrt{l}$, уменьшение длины $l$ в $4$ раза уменьшает период в $\\sqrt{4} = 2$ раза.',
        mn: '$T \\propto \\sqrt{l}$ учраас $l$-ийг 4 дахин багасгахад үе $\\sqrt{4} = 2$ дахин багасна.',
        en: 'Since $T \\propto \\sqrt{l}$, dividing length by 4 divides period by $\\sqrt{4} = 2$.',
      },
      {
        ru: '$T_2 = \\dfrac{2\\text{ с}}{2} = 1\\text{ с}$.',
        mn: '$T_2 = \\dfrac{2}{2} = 1\\text{ с}$.',
        en: '$T_2 = \\dfrac{2}{2} = 1\\text{ s}$.',
      },
    ],
    explanation: {
      ru: 'Упоминание массы в задаче №2 ЕГЭ — классическая проверка понимания принципа эквивалентности инертной и гравитационной масс.',
      mn: 'ЕГЭ-ийн №2 даалгаварт масс дурдах нь инерцийн ба гравитацын массын тэнцэтгэлийг ойлгосон эсэхийг шалгах занга юм.',
      en: 'Mentioning mass is a classic FIPI trap testing the equivalence principle.',
    },
    relatedSectionId: 'simulation-labs',
  },
  {
    id: 'ege-phys-9-mkt',
    exam: 'ege',
    subject: 'physics',
    kimNumber: 9,
    fipiCode: 'ФИПИ ЕГЭ-ФИЗ №9 · 5M40T2',
    fipiUrl: FIPI_SUBJECT_META.physics.egeCatalogUrl,
    difficulty: 'advanced',
    title: {
      ru: 'Изотермическое сжатие идеального газа (МКТ)',
      mn: 'Идеал хийн изотерм шахалт (МКТ)',
      en: 'Isothermal Compression of an Ideal Gas',
    },
    topic: {
      ru: 'Молекулярная физика · Уравнение Менделеева–Клапейрона',
      mn: 'Молекул физик · Менделеев–Клапейроны тэгшитгэл',
      en: 'Thermodynamics · Ideal Gas Law',
    },
    statement: {
      ru: 'В закрытом цилиндре под подвижным поршнем при постоянной температуре $T = 300\\text{ К}$ идеальный газ сжали так, что его объём уменьшился в $2.5$ раза. Во сколько раз увеличилось давление газа?',
      mn: 'Хөдөлгөөнт бүлүүр доорх идеал хийг тогтмол $T = 300\\text{ К}$ температурт эзэлхүүнийг нь $2.5$ дахин багасгаж шахав. Хийн даралт хэд дахин ихсэх вэ?',
      en: 'An ideal gas at constant temperature $T = 300\\text{ K}$ is compressed so its volume drops by a factor of $2.5$. By what factor does pressure increase?',
    },
    formulaHint: {
      ru: '$p V = \\nu R T$. При $\\nu = \\text{const}$ и $T = \\text{const}$ выполняется закон Бойля–Мариотта: $p_1 V_1 = p_2 V_2$.',
      mn: '$p V = \\nu R T$. Тогтмол $\\nu, T$ үед $p_1 V_1 = p_2 V_2$.',
      en: 'Ideal gas law at constant $T$: $p_1 V_1 = p_2 V_2$.',
    },
    answerType: 'numeric',
    expectedAnswer: '2.5',
    numericTolerance: 0.001,
    solutionSteps: [
      {
        ru: 'Из закона $p_1 V_1 = p_2 V_2$ следует $\\dfrac{p_2}{p_1} = \\dfrac{V_1}{V_2}$.',
        mn: '$p_1 V_1 = p_2 V_2$-оос $\\dfrac{p_2}{p_1} = \\dfrac{V_1}{V_2}$ болно.',
        en: 'From $p_1 V_1 = p_2 V_2$, $\\dfrac{p_2}{p_1} = \\dfrac{V_1}{V_2}$.',
      },
      {
        ru: 'Так как $V_1 / V_2 = 2.5$, давление выросло ровно в $2.5$ раза.',
        mn: '$V_1 / V_2 = 2.5$ тул даралт яг $2.5$ дахин өснө.',
        en: 'Since $V_1 / V_2 = 2.5$, pressure increases by a factor of $2.5$.',
      },
    ],
    explanation: {
      ru: 'Уменьшение объёма повышает концентрацию молекул $n = N/V$ в $2.5$ раза, поэтому при той же средней кинетической энергии ($T = \\text{const}$) число ударов о стенку и давление $p = nkT$ вырастают ровно в $2.5$ раза.',
      mn: 'Эзэлхүүн 2.5 дахин багасахад молекулын концентрац $n$ мөн 2.5 дахин өсөх ба температур тогтмол тул $p = nkT$ яг 2.5 дахин нэмэгдэнэ.',
      en: 'Compression raises number density n by 2.5x; at fixed T, p = nkT scales identically.',
    },
  },
  {
    id: 'ege-phys-15-optics',
    exam: 'ege',
    subject: 'physics',
    kimNumber: 15,
    fipiCode: 'ФИПИ ЕГЭ-ФИЗ №15 · 6L18N5',
    fipiUrl: FIPI_SUBJECT_META.physics.egeCatalogUrl,
    difficulty: 'advanced',
    title: {
      ru: 'Преломление света на границе воздух–стекло',
      mn: 'Агаар–шилний зааг дээрх гэрлийн хугарал',
      en: 'Snell’s Law Refraction',
    },
    topic: {
      ru: 'Оптика · Закон Снеллиуса',
      mn: 'Оптик · Снеллиусын хууль',
      en: 'Optics · Refraction Index',
    },
    statement: {
      ru: 'Световой луч падает из воздуха ($n_1 = 1$) на плоскую поверхность флинтгласа с показателем преломления $n_2 = 1.6$ так, что $\\sin \\alpha = 0.8$. Найдите синус угла преломления $\\sin \\beta$.',
      mn: 'Гэрлийн цацраг агаараас ($n_1 = 1$) $n_2 = 1.6$ хугарлын илтгэгчтэй шилэн рүү $\\sin \\alpha = 0.8$ өнцгөөр тусав. Хугарлын өнцгийн синус $\\sin \\beta$-г ол.',
      en: 'A light ray enters flint glass ($n_2 = 1.6$) from air ($n_1 = 1$) with $\\sin \\alpha = 0.8$. Compute $\\sin \\beta$.',
    },
    formulaHint: {
      ru: 'Закон Снеллиуса: $n_1 \\sin \\alpha = n_2 \\sin \\beta$.',
      mn: 'Снеллиусын хууль: $n_1 \\sin \\alpha = n_2 \\sin \\beta$.',
      en: 'Snell’s Law: $n_1 \\sin \\alpha = n_2 \\sin \\beta$.',
    },
    answerType: 'numeric',
    expectedAnswer: '0.5',
    numericTolerance: 0.001,
    solutionSteps: [
      {
        ru: 'Подставим значения в закон преломления: $1 \\cdot 0.8 = 1.6 \\cdot \\sin \\beta$.',
        mn: 'Хуульд орлуулбал: $1 \\cdot 0.8 = 1.6 \\cdot \\sin \\beta$.',
        en: 'Substitute into Snell’s law: $1 \\cdot 0.8 = 1.6 \\cdot \\sin \\beta$.',
      },
      {
        ru: '$\\sin \\beta = \\dfrac{0.8}{1.6} = 0.5$ (угол преломления $\\beta = 30^\\circ$).',
        mn: '$\\sin \\beta = \\dfrac{0.8}{1.6} = 0.5$ (хугарлын өнцөг $\\beta = 30^\\circ$).',
        en: '$\\sin \\beta = \\dfrac{0.8}{1.6} = 0.5$ ($\beta = 30^\\circ$).',
      },
    ],
    explanation: {
      ru: 'На оптическом стенде слева в 3D-лаборатории можно сравнивать преломление луча в воде, кронгласе, флинтгласе и алмазе!',
      mn: '3D лабораторийн зүүн талын оптик суурь дээр ус, шил, алмазын хугарлыг шууд харьцуулж үзээрэй!',
      en: 'Compare refraction across water, crown glass, flint glass, and diamond in Zone O of our 3D Lab!',
    },
    relatedSectionId: 'lab-3d',
  },
  {
    id: 'ege-phys-22-nuclear',
    exam: 'ege',
    subject: 'physics',
    kimNumber: 18,
    fipiCode: 'ФИПИ ЕГЭ-ФИЗ №18 · U238A4',
    fipiUrl: FIPI_SUBJECT_META.physics.egeCatalogUrl,
    difficulty: 'base',
    title: {
      ru: 'Закон радиоактивного распада',
      mn: 'Цацраг идэвхт задралын хууль',
      en: 'Radioactive Half-Life Decay',
    },
    topic: {
      ru: 'Квантовая и ядерная физика',
      mn: 'Квант ба цөмийн физик',
      en: 'Nuclear Physics · Half-Life',
    },
    statement: {
      ru: 'Период полураспада некоторого изотопа составляет $10\\text{ минут}$. Сколько процентов ядер от первоначального числа останется НЕраспавшимися через $30\\text{ минут}$?',
      mn: 'Нэг изотопын хагас задралын үе $10\\text{ минут}$. $30\\text{ минутын}$ дараа анхны цөмүүдийн хэдэн хувь нь задраагүй үлдэх вэ?',
      en: 'An isotope has a half-life of $10\\text{ minutes}$. What percentage of nuclei remain undecayed after $30\\text{ minutes}$?',
    },
    formulaHint: {
      ru: '$N(t) = N_0 \\cdot 2^{-t / T_{1/2}}$. Внимательно прочтите: просят ОСТАВШИЕСЯ ядра, а не распавшиеся!',
      mn: '$N(t) = N_0 \\cdot 2^{-t / T_{1/2}}$. Задраагүй ҮЛДСЭН хувийг асууж байгааг анхаар!',
      en: '$N(t) = N_0 \\cdot 2^{-t / T_{1/2}}$. Note it asks for REMAINING nuclei!',
    },
    answerType: 'numeric',
    expectedAnswer: '12.5',
    numericTolerance: 0.01,
    unit: { ru: '%', mn: '%', en: '%' },
    solutionSteps: [
      {
        ru: 'Число прошедших периодов полураспада: $n = \\dfrac{30}{10} = 3$.',
        mn: 'Өнгөрсөн хагас задралын тоо: $n = \\dfrac{30}{10} = 3$.',
        en: 'Number of half-lives elapsed: $n = 30 / 10 = 3$.',
      },
      {
        ru: 'Доля оставшихся ядер: $\\dfrac{N}{N_0} = \\left(\\dfrac{1}{2}\\right)^3 = \\dfrac{1}{8} = 0.125 = 12.5\\%$.',
        mn: 'Үлдсэн цөмийн хувь: $(1/2)^3 = 1/8 = 12.5\\%$.',
        en: 'Remaining fraction: $(1/2)^3 = 1/8 = 12.5\\%$.',
      },
    ],
    explanation: {
      ru: 'Активность и число импульсов счётчика Гейгера падают в 2 раза за каждый период полураспада — на новой 3D-установке можно проверить работу счётчика Гейгера с образцом руды!',
      mn: 'Гейгерийн тоолуурын импульс хагас задралын үе бүрд 2 дахин буурдаг — 3D лабораторид Гейгерийн тоолуур дээр дээж ойртуулан шалгаарай!',
      en: 'Geiger counts halve every half-life — test inverse-square radiation intensity on the new 3D Geiger counter!',
    },
    relatedSectionId: 'lab-3d',
  },

  // ======================== ОГЭ · ХИМИЯ ========================
  {
    id: 'oge-chem-18-mass-frac',
    exam: 'oge',
    subject: 'chemistry',
    kimNumber: 18,
    fipiCode: 'ФИПИ ОГЭ-ХИМ №18 · C881H2',
    fipiUrl: FIPI_SUBJECT_META.chemistry.ogeCatalogUrl,
    difficulty: 'base',
    title: {
      ru: 'Массовая доля элемента в соединении',
      mn: 'Нэгдэл дэх элементийн массын хувь',
      en: 'Mass Percentage of an Element',
    },
    topic: {
      ru: 'Расчёты по химической формуле',
      mn: 'Химийн томьёогоорх тооцоо',
      en: 'Stoichiometry & Mass Fraction',
    },
    statement: {
      ru: 'Вычислите в процентах массовую долю азота $\\text{N}$ в аммиачной селитре $\\text{NH}_4\\text{NO}_3$ ($A_r(\\text{N})=14, A_r(\\text{H})=1, A_r(\\text{O})=16$). Ответ дайте в процентах.',
      mn: 'Аммиакийн селитр $\\text{NH}_4\\text{NO}_3$ дахь азотын ($\\text{N}$) массын хувийг хувиар ол ($A_r(\\text{N})=14, A_r(\\text{H})=1, A_r(\\text{O})=16$).',
      en: 'Calculate the mass percentage of nitrogen $\\text{N}$ in ammonium nitrate $\\text{NH}_4\\text{NO}_3$ ($A_r(\\text{N})=14, A_r(\\text{H})=1, A_r(\\text{O})=16$).',
    },
    formulaHint: {
      ru: '$\\omega(\\text{N}) = \\dfrac{2 \\cdot A_r(\\text{N})}{M_r(\\text{NH}_4\\text{NO}_3)} \\cdot 100\\%$. В молекуле ДВА атома азота!',
      mn: 'Молекулд ХОЁР азотын атом байгааг анхаараарай!',
      en: 'Count BOTH nitrogen atoms in $\\text{NH}_4\\text{NO}_3$!',
    },
    answerType: 'numeric',
    expectedAnswer: '35',
    numericTolerance: 0.1,
    unit: { ru: '%', mn: '%', en: '%' },
    solutionSteps: [
      {
        ru: 'Молярная масса: $M_r(\\text{NH}_4\\text{NO}_3) = 14 + 4\\cdot 1 + 14 + 3\\cdot 16 = 80\\text{ г/моль}$.',
        mn: 'Молийн масс: $M_r = 14 + 4 + 14 + 48 = 80\\text{ г/моль}$.',
        en: 'Molar mass: $14 + 4 + 14 + 48 = 80\\text{ g/mol}$.',
      },
      {
        ru: 'Масса азота в формульной единице: $2 \\cdot 14 = 28$.',
        mn: 'Азотын нийт масс: $2 \\cdot 14 = 28$.',
        en: 'Nitrogen mass: $2 \\cdot 14 = 28$.',
      },
      {
        ru: '$\\omega(\\text{N}) = \\dfrac{28}{80} \\cdot 100\\% = 0.35 \\cdot 100\\% = 35\\%$.',
        mn: '$\\omega(\\text{N}) = \\dfrac{28}{80} \\cdot 100\\% = 35\\%$.',
        en: '$28 / 80 \\cdot 100\\% = 35\\%$.',
      },
    ],
    explanation: {
      ru: 'Ловушка ФИПИ №18 — посчитать только один атом $\\text{N}$, хотя в $\\text{NH}_4\\text{NO}_3$ азот входит и в катион аммония, и в нитрат-анион.',
      mn: 'ФИПИ-ийн занга: $\\text{NH}_4^+$ ба $\\text{NO}_3^-$ хоёуланд нь азот бий тул нийт 2 атом гэж тооцно.',
      en: 'Ammonium nitrate contains nitrogen in both the cation and the anion — 2 atoms total.',
    },
  },
  {
    id: 'oge-chem-19-solution',
    exam: 'oge',
    subject: 'chemistry',
    kimNumber: 22,
    fipiCode: 'ФИПИ ОГЭ-ХИМ №22 · S402K1',
    fipiUrl: FIPI_SUBJECT_META.chemistry.ogeCatalogUrl,
    difficulty: 'high',
    title: {
      ru: 'Вытеснение меди железом из раствора CuSO₄',
      mn: 'CuSO₄ уусмалаас төмрөөр зэсийг халах',
      en: 'Copper Displacement Stoichiometry (Fe + CuSO₄)',
    },
    topic: {
      ru: 'Расчёты по уравнениям реакций в растворах',
      mn: 'Уусмал дахь урвалын тооцоо',
      en: 'Solution Reaction Stoichiometry',
    },
    statement: {
      ru: 'К избытку раствора сульфата меди(II) $\\text{CuSO}_4$ добавили $11.2\\text{ г}$ железных опилок ($M(\\text{Fe})=56$, $M(\\text{Cu})=64\\text{ г/моль}$). Найдите массу выделившейся металлической меди в граммах.',
      mn: 'Илүүдэл зэсийн сульфатын $\\text{CuSO}_4$ уусмалд $11.2\\text{ г}$ төмрийн үртэс хийв ($M(\\text{Fe})=56, M(\\text{Cu})=64\\text{ г/моль}$). Ялгарсан цэвэр зэсийн массыг граммаар ол.',
      en: '$11.2\\text{ g}$ of iron filings react with excess $\\text{CuSO}_4$ solution ($M(\\text{Fe})=56, M(\\text{Cu})=64\\text{ g/mol}$). Find the mass of copper deposited in grams.',
    },
    formulaHint: {
      ru: '$\\text{Fe} + \\text{CuSO}_4 = \\text{FeSO}_4 + \\text{Cu}\\downarrow$. Коэффициенты 1 : 1.',
      mn: '$\\text{Fe} + \\text{CuSO}_4 = \\text{FeSO}_4 + \\text{Cu}\\downarrow$. Коэффициент 1 : 1.',
      en: '$\\text{Fe} + \\text{CuSO}_4 = \\text{FeSO}_4 + \\text{Cu}\\downarrow$ (1:1 molar ratio).',
    },
    answerType: 'numeric',
    expectedAnswer: '12.8',
    numericTolerance: 0.05,
    unit: { ru: 'г', mn: 'г', en: 'g' },
    solutionSteps: [
      {
        ru: 'Количество вещества железа: $n(\\text{Fe}) = \\dfrac{11.2}{56} = 0.2\\text{ моль}$.',
        mn: 'Төмрийн моль: $n(\\text{Fe}) = 11.2 / 56 = 0.2\\text{ моль}$.',
        en: 'Moles of iron: $n(\\text{Fe}) = 11.2 / 56 = 0.2\\text{ mol}$.',
      },
      {
        ru: 'По уравнению реакции $n(\\text{Cu}) = n(\\text{Fe}) = 0.2\\text{ моль}$.',
        mn: 'Тэгшитгэлээр $n(\\text{Cu}) = 0.2\\text{ моль}$.',
        en: 'From 1:1 stoichiometry, $n(\\text{Cu}) = 0.2\\text{ mol}$.',
      },
      {
        ru: 'Масса меди: $m(\\text{Cu}) = 0.2 \\cdot 64 = 12.8\\text{ г}$.',
        mn: 'Зэсийн масс: $m(\\text{Cu}) = 0.2 \\cdot 64 = 12.8\\text{ г}$.',
        en: 'Mass of copper: $m(\\text{Cu}) = 0.2 \\cdot 64 = 12.8\\text{ g}$.',
      },
    ],
    explanation: {
      ru: 'Бросьте элемент Fe в среду CuSO₄ в нашей 3D-лаборатории: раствор позеленеет, а на дно осядут медные кристаллы!',
      mn: '3D лабораторийн CuSO₄ орчинд Fe элементийг хийж уусмал ногоорч, зэс тунадас буухыг хараарай!',
      en: 'Drop Fe into CuSO₄ in our 3D Lab to see the solution shift green with red-brown copper precipitate!',
    },
    relatedSectionId: 'lab-3d',
  },

  // ======================== ЕГЭ · ХИМИЯ ========================
  {
    id: 'ege-chem-21-hydrolysis',
    exam: 'ege',
    subject: 'chemistry',
    kimNumber: 21,
    fipiCode: 'ФИПИ ЕГЭ-ХИМ №21 · H772P5',
    fipiUrl: FIPI_SUBJECT_META.chemistry.egeCatalogUrl,
    difficulty: 'advanced',
    title: {
      ru: 'Гидролиз солей и порядок возрастания pH',
      mn: 'Давсны гидролиз ба pH өсөх дараалал',
      en: 'Salt Hydrolysis & Increasing pH Order',
    },
    topic: {
      ru: 'Среда водных растворов · Гидролиз',
      mn: 'Уусмалын орчин · Гидролиз',
      en: 'Aqueous Acidity & Salt Hydrolysis',
    },
    statement: {
      ru: 'Для веществ (0.1 М растворы): 1) $\\text{HCl}$  2) $\\text{NaCl}$  3) $\\text{CH}_3\\text{COONa}$  4) $\\text{FeCl}_3$ — запишите номера в порядке ВОЗРАСТАНИЯ значения $\\text{pH}$ их водных растворов (слитно 4 цифры, например 1234).',
      mn: '0.1 М уусмалуудын хувьд: 1) $\\text{HCl}$  2) $\\text{NaCl}$  3) $\\text{CH}_3\\text{COONa}$  4) $\\text{FeCl}_3$ — $\\text{pH}$ ӨСӨХ дарааллаар 4 цифрийг нийлүүлж бич (жишээ нь 1234).',
      en: 'Order the 0.1 M solutions by INCREASING pH (enter 4 digits together): 1) $\\text{HCl}$, 2) $\\text{NaCl}$, 3) $\\text{CH}_3\\text{COONa}$, 4) $\\text{FeCl}_3$.',
    },
    formulaHint: {
      ru: 'Кислая среда (сильная кислота $\\to$ кислая соль) < нейтральная ($\\text{pH}=7$) < щелочная (гидролиз по аниону).',
      mn: 'Хүчиллэг (хүчтэй хүчил $\\to$ катионоор гидролиз) < саармаг ($7$) < шүлтлэг (анионоор гидролиз).',
      en: 'Strong acid < acidic cation hydrolysis < neutral salt (pH 7) < basic anion hydrolysis.',
    },
    answerType: 'sequence',
    expectedAnswer: '1423',
    solutionSteps: [
      {
        ru: '1) $\\text{HCl}$ — сильная кислота, $\\text{pH} \\approx 1.0$ (самый низкий).',
        mn: '1) $\\text{HCl}$ — хүчтэй хүчил, $\\text{pH} \\approx 1.0$ (хамгийн бага).',
        en: '1) $\\text{HCl}$ — strong acid, lowest $\\text{pH} \\approx 1.0$.',
      },
      {
        ru: '4) $\\text{FeCl}_3$ — соль слабого основания и сильной кислоты: гидролиз по катиону $\\text{Fe}^{3+}$, слабокислая среда ($\\text{pH} \\approx 2.5$).',
        mn: '4) $\\text{FeCl}_3$ — $\\text{Fe}^{3+}$ катионоор гидролизд орж сул хүчиллэг ($\\text{pH} \\approx 2.5$).',
        en: '4) $\\text{FeCl}_3$ — hydrolyzes via $\\text{Fe}^{3+}$ cation, weakly acidic.',
      },
      {
        ru: '2) $\\text{NaCl}$ — не гидролизуется, $\\text{pH} = 7.0$.  3) $\\text{CH}_3\\text{COONa}$ — гидролиз по аниону $\\text{CH}_3\\text{COO}^-$, слабощелочная среда ($\\text{pH} \\approx 8.9$). Итого: 1423.',
        mn: '2) $\\text{NaCl}$ — саармаг ($7.0$).  3) $\\text{CH}_3\\text{COONa}$ — анионоор гидролизд орж шүлтлэг ($\\approx 8.9$). Дараалал: 1423.',
        en: '2) $\\text{NaCl}$ neutral (pH 7.0); 3) $\\text{CH}_3\\text{COONa}$ basic via acetate hydrolysis. Sequence: 1423.',
      },
    ],
    explanation: {
      ru: 'Значение pH ацетата натрия $\\text{CH}_3\\text{COONa}$ можно прямо измерить цифровым 3D pH-метром при титровании уксусной кислоты!',
      mn: '$\\text{CH}_3\\text{COONa}$ давсны шүлтлэг орчныг 3D лабораторийн дижитал pH-метрээр шууд хэмжиж болно!',
      en: 'Measure the basic pH of acetate equivalence directly on the 3D digital pH meter!',
    },
    relatedSectionId: 'lab-3d',
  },
  {
    id: 'ege-chem-27-thermo',
    exam: 'ege',
    subject: 'chemistry',
    kimNumber: 27,
    fipiCode: 'ФИПИ ЕГЭ-ХИМ №27 · 9Q12T6',
    fipiUrl: FIPI_SUBJECT_META.chemistry.egeCatalogUrl,
    difficulty: 'base',
    title: {
      ru: 'Термохимический расчёт по уравнению',
      mn: 'Термохимийн урвалын дулааны тооцоо',
      en: 'Thermochemical Heat of Reaction',
    },
    topic: {
      ru: 'Тепловой эффект реакции',
      mn: 'Урвалын дулааны илрэл',
      en: 'Reaction Enthalpy Stoichiometry',
    },
    statement: {
      ru: 'Термохимическое уравнение сгорания метана: $\\text{CH}_4(\\text{г}) + 2\\text{O}_2(\\text{г}) = \\text{CO}_2(\\text{г}) + 2\\text{H}_2\\text{O}(\\text{г}) + 802\\text{ кДж}$. Какое количество теплоты (в кДж) выделится при сгорании $5.6\\text{ л}$ (н.у.) метана?',
      mn: 'Метаны шаталтын тэгшитгэл: $\\text{CH}_4 + 2\\text{O}_2 = \\text{CO}_2 + 2\\text{H}_2\\text{O} + 802\\text{ кЖ}$. Хэвийн нөхцөлд $5.6\\text{ л}$ метан шатахад хэдэн кЖ дулаан ялгарах вэ?',
      en: 'Combustion of methane: $\\text{CH}_4 + 2\\text{O}_2 = \\text{CO}_2 + 2\\text{H}_2\\text{O} + 802\\text{ kJ}$. How many kJ of heat are released when $5.6\\text{ L}$ (STP) of $\\text{CH}_4$ burns?',
    },
    formulaHint: {
      ru: 'Молярный объём газа при н.у. $V_m = 22.4\\text{ л/моль}$, $n = V / V_m$.',
      mn: 'Хэвийн нөхцөл дэх молийн эзэлхүүн $V_m = 22.4\\text{ л/моль}$.',
      en: 'STP molar volume $V_m = 22.4\\text{ L/mol}$.',
    },
    answerType: 'numeric',
    expectedAnswer: '200.5',
    numericTolerance: 0.1,
    unit: { ru: 'кДж', mn: 'кЖ', en: 'kJ' },
    solutionSteps: [
      {
        ru: 'Найдём число моль метана: $n(\\text{CH}_4) = \\dfrac{5.6}{22.4} = 0.25\\text{ моль}$.',
        mn: 'Метаны моль: $n = 5.6 / 22.4 = 0.25\\text{ моль}$.',
        en: 'Moles of methane: $n = 5.6 / 22.4 = 0.25\\text{ mol}$.',
      },
      {
        ru: 'При сгорании $1\\text{ моль}$ выделяется $802\\text{ кДж}$, значит при $0.25\\text{ моль}$: $Q = 0.25 \\cdot 802 = 200.5\\text{ кДж}$.',
        mn: '1 мольд 802 кЖ тул $0.25 \\cdot 802 = 200.5\\text{ кЖ}$.',
        en: 'Heat released: $0.25 \\cdot 802 = 200.5\\text{ kJ}$.',
      },
    ],
    explanation: {
      ru: 'Обязательно проверяйте коэффициент перед веществом в уравнении — здесь перед $\\text{CH}_4$ стоит $1$, поэтому теплоту умножают прямо на $n(\\text{CH}_4)$.',
      mn: 'Урвал дахь бодисын өмнөх коэффициентийг заавал шалгаарай — энд 1 тул шууд молиор нь үржинэ.',
      en: 'Always verify the stoichiometric coefficient in front of the fuel in the thermochemical equation.',
    },
  },

  // ======================== ОГЭ · ИНФОРМАТИКА ========================
  {
    id: 'oge-inf-1-encoding',
    exam: 'oge',
    subject: 'informatics',
    kimNumber: 1,
    fipiCode: 'ФИПИ ОГЭ-ИНФ №1 · 9K41D2',
    fipiUrl: FIPI_SUBJECT_META.informatics.ogeCatalogUrl,
    difficulty: 'base',
    title: {
      ru: 'Оценка информационного объёма текста',
      mn: 'Текстийн мэдээллийн багтаамж тооцоолох',
      en: 'Character Encoding Text Size',
    },
    topic: {
      ru: 'Кодирование текстовой информации',
      mn: 'Мэдээлэл кодлол',
      en: 'Information Theory & UTF-16',
    },
    statement: {
      ru: 'В кодировке UTF-16 каждый символ кодируется $16$ битами. Ученик вычеркнул из списка названий планет одно название, а также ставшие лишними запятую и пробел. Размер предложения уменьшился на $18$ байт. Сколько букв было в вычеркнутом названии планеты?',
      mn: 'UTF-16 кодлолд тэмдэгт бүр $16$ бит байна. Сурагч гаригуудын жагсаалтаас нэг гаригийн нэр болон илүү таслал, зайг арилгахад нийт хэмжээ $18$ байтаар багасав. Арилгасан гаригийн нэр хэдэн үсэгтэй байсан бэ?',
      en: 'In 16-bit UTF-16 encoding, deleting one planet name plus its comma and space reduces the text by $18$ bytes. How many letters were in that planet’s name?',
    },
    formulaHint: {
      ru: '$16\\text{ бит} = 2\\text{ байта}$ на 1 символ. Не забудьте вычесть 2 лишних символа («,» и « »).',
      mn: '1 тэмдэгт = $2$ байт. Илүү «,» болон « » гэсэн 2 тэмдэгтийг хасахаа бүү март!',
      en: '1 char = 2 bytes. Remember to subtract the 2 punctuation characters (comma + space)!',
    },
    answerType: 'numeric',
    expectedAnswer: '7',
    numericTolerance: 0.001,
    solutionSteps: [
      {
        ru: 'Всего удалено символов: $\\dfrac{18\\text{ байт}}{2\\text{ байта/символ}} = 9$ символов.',
        mn: 'Нийт хасагдсан тэмдэгт: $18 / 2 = 9$ тэмдэгт.',
        en: 'Total characters deleted: $18 / 2 = 9$ characters.',
      },
      {
        ru: 'Вычитаем запятую и пробел ($2$ символа): $9 - 2 = 7$ букв (например, «Меркурий» — 8, «Нептун» — 6, «Сатурн» — 6... здесь ровно 7 букв).',
        mn: 'Таслал ба зай (2 тэмдэгт)-г хасвал: $9 - 2 = 7$ үсэг.',
        en: 'Subtract comma and space (2 chars): $9 - 2 = 7$ letters.',
      },
    ],
    explanation: {
      ru: 'Задача №1 ОГЭ почти всегда содержит фразу «заодно вычеркнул запятую и пробел» — пропуск этих 2 символов даёт ответ $9$ вместо $7$.',
      mn: 'ОГЭ №1-д таслал ба хоосон зайг хасахгүй орхивол буруу 9 гэж гардаг тул анхаарна уу.',
      en: 'Watch closely for extra punctuation removed alongside the deleted word.',
    },
  },
  {
    id: 'oge-inf-9-paths',
    exam: 'oge',
    subject: 'informatics',
    kimNumber: 9,
    fipiCode: 'ФИПИ ОГЭ-ИНФ №9 · G510M8',
    fipiUrl: FIPI_SUBJECT_META.informatics.ogeCatalogUrl,
    difficulty: 'advanced',
    title: {
      ru: 'Подсчёт путей в ориентированном графе',
      mn: 'Чиглэлтэй граф дахь замын тоо',
      en: 'Counting Paths in a Directed Acyclic Graph',
    },
    topic: {
      ru: 'Графы и динамическое программирование',
      mn: 'Граф ба динамик програмчлал',
      en: 'DAG Path Counting',
    },
    statement: {
      ru: 'Сколько существует различных путей из города А в город Ж, проходящих через город Г, если дороги заданы стрелками: А→Б, А→В, Б→Г, В→Г, Г→Д, Г→Е, Д→Ж, Е→Ж, а также А→Д (но этот путь не проходит через Г)?',
      mn: 'Замууд: А→Б, А→В, Б→Г, В→Г, Г→Д, Г→Е, Д→Ж, Е→Ж ба А→Д. А хотоос Ж хот руу заавал Г хотоор дайран хүрэх ялгаатай зам хэд байх вэ?',
      en: 'Directed roads: A→B, A→V, B→G, V→G, G→D, G→E, D→Zh, E→Zh, plus A→D. How many distinct paths from A to Zh pass through G?',
    },
    formulaHint: {
      ru: 'Обнулите дороги, обходящие Г (удалите А→Д), и перемножьте пути $A \\to \\Gamma$ на $\\Gamma \\to \\text{Ж}$.',
      mn: 'Г-г тойрох А→Д замыг хасаад ($A \\to Г$) ба ($Г \\to Ж$) тоог үржүүлнэ.',
      en: 'Ignore edges bypassing G (like A→D), then multiply paths(A→G) × paths(G→Zh).',
    },
    answerType: 'numeric',
    expectedAnswer: '4',
    numericTolerance: 0.001,
    solutionSteps: [
      {
        ru: 'Пути от А до Г: А→Б→Г (1) и А→В→Г (1), итого $N(A \\to \\Gamma) = 2$. (Ребро А→Д отбрасываем, так как оно не заходит в Г.)',
        mn: 'А-аас Г хүртэл: А→Б→Г ба А→В→Г буюу $2$ зам. (А→Д зам Г-г тойрох тул тооцохгүй.)',
        en: 'Paths from A to G: A→B→G and A→V→G ($2$ ways). Edge A→D skips G and is discarded.',
      },
      {
        ru: 'Пути от Г до Ж: Г→Д→Ж (1) и Г→Е→Ж (1), итого $N(\\Gamma \\to \\text{Ж}) = 2$.',
        mn: 'Г-ээс Ж хүртэл: Г→Д→Ж ба Г→Е→Ж буюу $2$ зам.',
        en: 'Paths from G to Zh: G→D→Zh and G→E→Zh ($2$ ways).',
      },
      {
        ru: 'По правилу произведения: $2 \\cdot 2 = 4$ пути.',
        mn: 'Үржвэрийн зарчмаар: $2 \\cdot 2 = 4$ зам.',
        en: 'By multiplication principle: $2 \\cdot 2 = 4$ paths.',
      },
    ],
    explanation: {
      ru: 'Для задания №9 ОГЭ всегда сначала зачёркивайте на схеме все стрелки, которые позволяют проскочить обязательную вершину стороной.',
      mn: 'Заавал дайрах оройг тойрч гардаг бүх сумыг эхлээд зурагнаас хасах нь алдаагүй бодох баталгаа юм.',
      en: 'First cross out any edge that bypasses the required checkpoint node.',
    },
  },

  // ======================== ЕГЭ · ИНФОРМАТИКА ========================
  {
    id: 'ege-inf-8-comb',
    exam: 'ege',
    subject: 'informatics',
    kimNumber: 8,
    fipiCode: 'ФИПИ ЕГЭ-ИНФ №8 · C08E31',
    fipiUrl: FIPI_SUBJECT_META.informatics.egeCatalogUrl,
    difficulty: 'advanced',
    title: {
      ru: 'Комбинаторика 4-буквенных слов с ограничением',
      mn: 'Хязгаарлалттай 4 үсэгт үгийн комбинаторик',
      en: 'Constrained Combinatorics of Words',
    },
    topic: {
      ru: 'Комбинаторика и системы счисления',
      mn: 'Комбинаторик ба тооллын систем',
      en: 'Permutations & Counting Principles',
    },
    statement: {
      ru: 'Сколько различных 4-буквенных слов можно составить из букв А, Б, В, Г, Д (буквы могут повторяться), если буква А должна встречаться в слове РОВНО 1 раз?',
      mn: 'А, Б, В, Г, Д үсгүүдийг ашиглан (давтаж болно) А үсэг ЯГ 1 удаа орсон хэдэн ялгаатай 4 үсэгт үг зохиож болох вэ?',
      en: 'How many 4-letter words over the alphabet {A, B, C, D, E} (repeats allowed) contain the letter A EXACTLY once?',
    },
    formulaHint: {
      ru: 'Выберите $1$ из $4$ позиций для буквы А ($C_4^1 = 4$), а на остальные $3$ места ставьте любую из $4$ оставшихся букв.',
      mn: 'А үсгийн байрлах 4 байрлалаас нэгийг сонгоод, үлдсэн 3 байранд 4 үсэг бүрээс тавина.',
      en: 'Choose 1 of 4 slots for A, then fill the remaining 3 slots from the 4 other letters.',
    },
    answerType: 'numeric',
    expectedAnswer: '256',
    numericTolerance: 0.001,
    solutionSteps: [
      {
        ru: 'Позицию для единственной буквы А можно выбрать $4$ способами (1-я, 2-я, 3-я или 4-я позиция).',
        mn: 'Ганц А үсгийг 4 байрлалд (1, 2, 3, 4) тавих боломжтой.',
        en: 'There are $4$ positions where the single A can sit.',
      },
      {
        ru: 'Для каждого из остальных $3$ мест есть $4$ варианта (Б, В, Г, Д): $4^3 = 64$.',
        mn: 'Үлдсэн 3 байранд тус бүр 4 сонголт бий: $4^3 = 64$.',
        en: 'The remaining 3 slots have $4^3 = 64$ choices.',
      },
      {
        ru: 'Итого слов: $4 \\cdot 64 = 256$.',
        mn: 'Нийт үг: $4 \\cdot 64 = 256$.',
        en: 'Total words: $4 \\cdot 64 = 256$.',
      },
    ],
    explanation: {
      ru: 'Частая ошибка — забыть умножить на число позиций $4$ и записать просто $4^3 = 64$.',
      mn: 'Түгээмэл алдаа бол А үсгийн байрлалын 4 хувилбараар үржүүлэхгүйгээр 64 гэх явдал.',
      en: 'Don’t forget the factor of 4 for choosing which slot holds A!',
    },
  },
  {
    id: 'ege-inf-13-ip',
    exam: 'ege',
    subject: 'informatics',
    kimNumber: 13,
    fipiCode: 'ФИПИ ЕГЭ-ИНФ №13 · IP255M',
    fipiUrl: FIPI_SUBJECT_META.informatics.egeCatalogUrl,
    difficulty: 'high',
    title: {
      ru: 'Маски подсетей и адреса узлов IPv4',
      mn: 'IPv4 сүлжээний маск ба зангилааны тоо',
      en: 'IPv4 Subnet Mask & Host Capacity',
    },
    topic: {
      ru: 'Компьютерные сети · Адресация IPv4',
      mn: 'Компьютерийн сүлжээ · IPv4 хаяглалт',
      en: 'Networking · CIDR & Subnetting',
    },
    statement: {
      ru: 'Для некоторой подсети используется маска $255.255.255.224$. Сколько всего различных IP-адресов в этой подсети (включая адрес сети и широковещательный адрес), у которых в двоичной записи количество единиц в последнем октете ЧЁТНО? В ответ напишите общее число адресов в подсети (включая адрес сети и broadcast): сначала найдите $2^k$, чему оно равно?',
      mn: 'Дэд сүлжээнд $255.255.255.224$ маск ашигладаг. Энэ дэд сүлжээнд нийт хэдэн ширхэг IP хаяг багтах вэ ($2^k$, сүлжээ ба broadcast хаягийг оролцуулан)?',
      en: 'A subnet uses mask $255.255.255.224$. How many total IP addresses ($2^k$) belong to this subnet, including network and broadcast addresses?',
    },
    formulaHint: {
      ru: '$224_{10} = 11100000_2$: 3 бита под сеть, $k = 5$ бит под узел.',
      mn: '$224_{10} = 11100000_2$: зангилааны хэсэгт $k = 5$ бит оногдоно.',
      en: '$224_{10} = 11100000_2$, leaving $k = 5$ host bits.',
    },
    answerType: 'numeric',
    expectedAnswer: '32',
    numericTolerance: 0.001,
    solutionSteps: [
      {
        ru: 'Последний байт маски равен $224 = 128 + 64 + 32 = 11100000_2$, то есть нулей в маске ровно $k = 5$.',
        mn: 'Маскийн сүүлийн байт $224 = 11100000_2$ буюу төгсгөлд нь 5 ширхэг тэг байна.',
        en: '$224 = 11100000_2$ has $5$ trailing zero bits.',
      },
      {
        ru: 'Общее количество IP-адресов в подсети: $2^5 = 32$ (из них 30 можно назначить хостам).',
        mn: 'Дэд сүлжээний нийт хаягийн тоо: $2^5 = 32$.',
        en: 'Total IP addresses in subnet: $2^5 = 32$.',
      },
    ],
    explanation: {
      ru: 'С 2024 года задание №13 КИМ ЕГЭ проверяет битовую арифметику IP-сетей и масок: перевод последнего октета маски в двоичную систему решает задачу за 20 секунд.',
      mn: 'Сүүлийн байтыг хоёртын системд хөрвүүлснээр дэд сүлжээний хэмжээ шууд $2^k$ болж гардаг.',
      en: 'Converting the final mask octet to binary immediately reveals the host bit count k.',
    },
  },

  // ======================== ОГЭ & ЕГЭ · БИОЛОГИЯ ========================
  {
    id: 'oge-bio-mitosis',
    exam: 'oge',
    subject: 'biology',
    kimNumber: 12,
    fipiCode: 'ФИПИ ОГЭ-БИО №12 · B108C4',
    fipiUrl: FIPI_SUBJECT_META.biology.ogeCatalogUrl,
    difficulty: 'base',
    title: {
      ru: 'Хромосомный набор при митозе и гаметах',
      mn: 'Митоз ба бэлгийн эсийн хромосомын тоо',
      en: 'Chromosome Count in Somatic vs Gamete Cells',
    },
    topic: {
      ru: 'Цитология · Деление клетки',
      mn: 'Эсийн биологи · Эсийн хуваагдал',
      en: 'Cell Biology · Mitosis & Meiosis',
    },
    statement: {
      ru: 'В соматической клетке тела рыбы содержится $56$ хромосом. Сколько хромосом содержится в сперматозоиде этой рыбы?',
      mn: 'Загасны биеийн (соматик) эсэд $56$ хромосом байдаг. Уг загасны сперматозоид эс хэдэн хромосом агуулах вэ?',
      en: 'A fish somatic cell contains $56$ chromosomes. How many chromosomes are present in one sperm cell of this fish?',
    },
    formulaHint: {
      ru: 'Соматические клетки диплоидны ($2n$), а половые клетки (гаметы) гаплоидны ($n$).',
      mn: 'Биеийн эс диплоид ($2n$), бэлгийн эс гаплоид ($n$) байна.',
      en: 'Somatic cells are diploid ($2n$); gametes are haploid ($n$).',
    },
    answerType: 'numeric',
    expectedAnswer: '28',
    numericTolerance: 0.001,
    solutionSteps: [
      {
        ru: 'Диплоидный набор $2n = 56$.',
        mn: 'Диплоид бүрдэл $2n = 56$.',
        en: 'Diploid set $2n = 56$.',
      },
      {
        ru: 'В результате мейоза образуются гаметы с гаплоидным набором: $n = 56 / 2 = 28$ хромосом.',
        mn: 'Мейозын үр дүнд гаплоид бүрдэл үүснэ: $n = 56 / 2 = 28$.',
        en: 'Meiosis produces haploid gametes: $n = 56 / 2 = 28$ chromosomes.',
      },
    ],
    explanation: {
      ru: 'Половые клетки всех животных (яйцеклетки и сперматозоиды) всегда имеют вдвое меньший набор хромосом, чтобы при оплодотворении $n + n$ восстановился $2n$.',
      mn: 'Үр тогтолтоор $n + n = 2n$ сэргээгдэхийн тулд бэлгийн эс ямагт тал хромосомтой байна.',
      en: 'Gametes are haploid so that fertilization ($n + n$) restores the diploid $2n$ number.',
    },
  },
  {
    id: 'ege-bio-4-genetics',
    exam: 'ege',
    subject: 'biology',
    kimNumber: 4,
    fipiCode: 'ФИПИ ЕГЭ-БИО №4 · G412M1',
    fipiUrl: FIPI_SUBJECT_META.biology.egeCatalogUrl,
    difficulty: 'advanced',
    title: {
      ru: 'Моногибридное скрещивание (Второй закон Менделя)',
      mn: 'Моногибрид эрлийзжүүлэг (Менделийн 2-р хууль)',
      en: 'Monohybrid Cross Ratio',
    },
    topic: {
      ru: 'Генетика · Законы Г. Менделя',
      mn: 'Генетик · Менделийн хуулиуд',
      en: 'Genetics · Mendelian Inheritance',
    },
    statement: {
      ru: 'Сколько процентов потомков с РЕЦЕССИВНЫМ фенотипом ($aa$) ожидается при скрещивании двух гетерозиготных организмов ($Aa \\times Aa$) при полном доминировании?',
      mn: 'Бүрэн ноёлох нөхцөлд хоёр гетерозигот бодгалийг ($Aa \\times Aa$) эвцэлдүүлэхэд нийт үр төлүүдийн хэдэн хувь нь РЕЦЕССИВ шинж тэмдэгтэй ($aa$) төрөх вэ?',
      en: 'In a cross between two heterozygotes ($Aa \\times Aa$) with complete dominance, what percentage of offspring will show the RECESSIVE phenotype ($aa$)?',
    },
    formulaHint: {
      ru: 'Решётка Пеннета даёт генотипы $1 AA : 2 Aa : 1 aa$.',
      mn: 'Пеннетийн тор нь $1 AA : 2 Aa : 1 aa$ харьцаа өгнө.',
      en: 'Punnett square gives $1 AA : 2 Aa : 1 aa$.',
    },
    answerType: 'numeric',
    expectedAnswer: '25',
    numericTolerance: 0.01,
    unit: { ru: '%', mn: '%', en: '%' },
    solutionSteps: [
      {
        ru: 'Каждый родитель $Aa$ даёт гаметы $A$ (50%) и $a$ (50%).',
        mn: 'Эцэг эх тус бүр $A$ (50%) ба $a$ (50%) бэлгийн эс үүсгэнэ.',
        en: 'Each $Aa$ parent produces $50\\% A$ and $50\\% a$ gametes.',
      },
      {
        ru: 'Вероятность встретить две рецессивные гаметы $aa$: $0.5 \\cdot 0.5 = 0.25 = 25\\%$ (расщепление по фенотипу $3 : 1$).',
        mn: 'Хоёр рецессив $aa$ нийлэх магадлал $0.5 \\cdot 0.5 = 25\\%$ (фенотипийн харьцаа $3 : 1$).',
        en: 'Probability of $aa$: $0.5 \\cdot 0.5 = 25\\%$ ($3:1$ phenotypic ratio).',
      },
    ],
    explanation: {
      ru: 'По фенотипу при $Aa \\times Aa$ получается $75\\%$ доминантных ($AA + 2Aa$) и $25\\%$ рецессивных ($aa$).',
      mn: 'Фенотипээр $75\\%$ ноёлогч, $25\\%$ рецессив гарна.',
      en: 'Phenotypic split is 75% dominant to 25% recessive.',
    },
  },
  {
    id: 'ege-bio-3-atp',
    exam: 'ege',
    subject: 'biology',
    kimNumber: 3,
    fipiCode: 'ФИПИ ЕГЭ-БИО №3 · D220R9',
    fipiUrl: FIPI_SUBJECT_META.biology.egeCatalogUrl,
    difficulty: 'base',
    title: {
      ru: 'Правило Чаргаффа в молекуле ДНК',
      mn: 'ДНХ-ийн Чаргаффийн дүрэм',
      en: 'Chargaff’s Rule in DNA',
    },
    topic: {
      ru: 'Биохимия · Нуклеиновые кислоты',
      mn: 'Биохими · Нуклейн хүчил',
      en: 'Molecular Biology · DNA Base Pairing',
    },
    statement: {
      ru: 'В фрагменте двуцепочечной молекулы ДНК на долю нуклеотидов с гуанином (Г) приходится $22\\%$. Определите процентное содержание нуклеотидов с аденином (А) в этом фрагменте.',
      mn: 'Хоёр гинжит ДНХ-ийн хэсэгт гуанин (Г) нуклеотид $22\\%$ эзэлж байна. Энэ хэсэгт аденин (А) хэдэн хувь байгааг ол.',
      en: 'In a double-stranded DNA fragment, guanine (G) accounts for $22\\%$ of bases. Find the percentage of adenine (A).',
    },
    formulaHint: {
      ru: '$\\text{А} = \\text{Т}$, $\\text{Г} = \\text{Ц}$ и $\\text{А} + \\text{Т} + \\text{Г} + \\text{Ц} = 100\\%$, поэтому $\\text{А} + \\text{Г} = 50\\%$.',
      mn: '$\\text{А} = \\text{Т}$, $\\text{Г} = \\text{Ц}$ тул $\\text{А} + \\text{Г} = 50\\%$.',
      en: '$A = T$ and $G = C$, so $A + G = 50\\%$.',
    },
    answerType: 'numeric',
    expectedAnswer: '28',
    numericTolerance: 0.01,
    unit: { ru: '%', mn: '%', en: '%' },
    solutionSteps: [
      {
        ru: 'По принципу комплементарности $\\text{Ц} = \\text{Г} = 22\\%$, в сумме $\\text{Г} + \\text{Ц} = 44\\%$.',
        mn: 'Комплементар зарчмаар $\\text{Ц} = \\text{Г} = 22\\%$, нийлбэр $\\text{Г}+\\text{Ц} = 44\\%$.',
        en: 'By base pairing, $C = G = 22\\%$, so $G + C = 44\\%$.',
      },
      {
        ru: 'На долю $\\text{А} + \\text{Т}$ остаётся $100\\% - 44\\% = 56\\%$, значит $\\text{А} = 56\\% / 2 = 28\\%$.',
        mn: '$\\text{А} + \\text{Т} = 56\\%$ тул $\\text{А} = 56\\% / 2 = 28\\%$.',
        en: '$A + T = 100\\% - 44\\% = 56\\%$, giving $A = 28\\%$.',
      },
    ],
    explanation: {
      ru: 'Быстрая формула на экзамене: $A = 50\\% - G = 50 - 22 = 28\\%$.',
      mn: 'Шалгалтын хурдан томьёо: $A = 50\\% - G = 28\\%$.',
      en: 'Fast shortcut: in double-stranded DNA, A% = 50% − G%.',
    },
  },

  // ======================== ДОПОЛНИТЕЛЬНЫЕ 25 ЗАДАЧ (ДО 25 ОГЭ + 25 ЕГЭ = 50) ========================
  {
    id: 'oge-math-12-formula',
    exam: 'oge',
    subject: 'math',
    kimNumber: 12,
    fipiCode: 'ФИПИ ОГЭ-МАТ №12 · 6C42F1',
    fipiUrl: FIPI_SUBJECT_META.math.ogeCatalogUrl,
    difficulty: 'base',
    title: {
      ru: 'Расчёт центростремительного ускорения по формуле',
      mn: 'Төвд тэмүүлэх хурдатгалыг томьёогоор тооцох',
      en: 'Centripetal Acceleration Formula Evaluation',
    },
    topic: {
      ru: 'Расчёты по формулам',
      mn: 'Томьёогоор тооцоолох',
      en: 'Algebraic Formula Substitution',
    },
    statement: {
      ru: 'Центростремительное ускорение при движении по окружности вычисляется по формуле $a = \\omega^2 R$, где $\\omega$ — угловая скорость (в $\\text{с}^{-1}$), а $R$ — радиус окружности (в метрах). Пользуясь этой формулой, найдите $a$ (в $\\text{м/с}^2$), если $\\omega = 6\\text{ с}^{-1}$, а $R = 0.5\\text{ м}$.',
      mn: 'Тойргоор эргэх үеийн төвд тэмүүлэх хурдатгал $a = \\omega^2 R$ томьёогоор олдоно. Хэрэв $\\omega = 6\\text{ с}^{-1}$, $R = 0.5\\text{ м}$ бол $a$-г $\\text{м/с}^2$-аар ол.',
      en: 'Centripetal acceleration is given by $a = \\omega^2 R$. Find $a$ (in $\\text{m/s}^2$) when angular speed $\\omega = 6\\text{ s}^{-1}$ and radius $R = 0.5\\text{ m}$.',
    },
    formulaHint: {
      ru: 'Сначала возведите $\\omega$ в квадрат: $6^2 = 36$, затем умножьте на $R = 0.5$.',
      mn: 'Эхлээд $\\omega$-г квадрат зэрэг дэвшүүлээд $0.5$-аар үржүүлнэ.',
      en: 'Square $\\omega$ first ($6^2 = 36$), then multiply by $0.5$.',
    },
    answerType: 'numeric',
    expectedAnswer: '18',
    numericTolerance: 0.01,
    unit: { ru: 'м/с²', mn: 'м/с²', en: 'm/s²' },
    solutionSteps: [
      {
        ru: 'Вычислим квадрат угловой скорости: $\\omega^2 = 6^2 = 36\\text{ с}^{-2}$.',
        mn: 'Өнцгийн хурдны квадрат: $6^2 = 36$.',
        en: 'Square angular velocity: $6^2 = 36$.',
      },
      {
        ru: 'Подставим в формулу: $a = 36 \\cdot 0.5 = 18\\text{ м/с}^2$.',
        mn: 'Томьёонд орлуулбал: $a = 36 \\cdot 0.5 = 18\\text{ м/с}^2$.',
        en: 'Substitute: $a = 36 \\cdot 0.5 = 18\\text{ m/s}^2$.',
      },
    ],
    explanation: {
      ru: 'В задании №12 ОГЭ внимательно проверяйте, какая именно переменная дана: здесь нужно просто подставить $\\omega$ и $R$ и не забыть возвести $\\omega$ в квадрат.',
      mn: 'ОГЭ №12-д $\\omega$-г квадрат зэрэг дэвшүүлэхээ мартахгүй байх нь гол анхаарах зүйл.',
      en: 'Watch the exponent on $\\omega$ before multiplying by the radius $R$.',
    },
    relatedSectionId: 'simulation-labs',
  },
  {
    id: 'ege-math-10-boat',
    exam: 'ege',
    subject: 'math',
    kimNumber: 10,
    fipiCode: 'ФИПИ ЕГЭ-МАТ №10 · 8M19D3',
    fipiUrl: FIPI_SUBJECT_META.math.egeCatalogUrl,
    difficulty: 'advanced',
    title: {
      ru: 'Движение по реке (туда и обратно)',
      mn: 'Голын урсгал дагуу ба сөрөг хөдөлгөөн',
      en: 'Upstream & Downstream River Motion',
    },
    topic: {
      ru: 'Текстовые задачи на движение по воде',
      mn: 'Усан замын хөдөлгөөний бодлого',
      en: 'Rates & River Current Word Problems',
    },
    statement: {
      ru: 'Моторная лодка прошла $36\\text{ км}$ по течению реки и вернулась обратно. Найдите общее время движения в часах (без учёта стоянок), если собственная скорость лодки равна $15\\text{ км/ч}$, а скорость течения реки — $3\\text{ км/ч}$.',
      mn: 'Моторт завь голын урсгал дагуу $36\\text{ км}$ яваад буцаж ирэв. Завины өөрийн хурд $15\\text{ км/ц}$, урсгалын хурд $3\\text{ км/ц}$ бол нийт явсан хугацааг (цагаар) ол.',
      en: 'A motorboat travels $36\\text{ km}$ downstream and returns upstream. Its still-water speed is $15\\text{ km/h}$ and the river current is $3\\text{ km/h}$. Find the total round-trip travel time in hours.',
    },
    formulaHint: {
      ru: '$v_{\\text{по}} = 15 + 3 = 18\\text{ км/ч}$, $v_{\\text{пр}} = 15 - 3 = 12\\text{ км/ч}$, $t = \\dfrac{S}{v_{\\text{по}}} + \\dfrac{S}{v_{\\text{пр}}}$.',
      mn: '$v_{\\text{дагуу}} = 18$, $v_{\\text{сөрөг}} = 12$, $t = \\dfrac{36}{18} + \\dfrac{36}{12}$.',
      en: 'Downstream speed is $18\\text{ km/h}$, upstream speed is $12\\text{ km/h}$. Sum the two times.',
    },
    answerType: 'numeric',
    expectedAnswer: '5',
    numericTolerance: 0.001,
    unit: { ru: 'ч', mn: 'цаг', en: 'h' },
    solutionSteps: [
      {
        ru: 'Время по течению: $t_1 = \\dfrac{36}{15 + 3} = \\dfrac{36}{18} = 2\\text{ ч}$.',
        mn: 'Урсгал дагуу явсан хугацаа: $t_1 = 36 / 18 = 2\\text{ цаг}$.',
        en: 'Downstream time: $t_1 = 36 / 18 = 2\\text{ h}$.',
      },
      {
        ru: 'Время против течения: $t_2 = \\dfrac{36}{15 - 3} = \\dfrac{36}{12} = 3\\text{ ч}$. Итого: $2 + 3 = 5\\text{ ч}$.',
        mn: 'Урсгал сөрж явсан хугацаа: $t_2 = 36 / 12 = 3\\text{ цаг}$. Нийт: $2 + 3 = 5\\text{ цаг}$.',
        en: 'Upstream time: $t_2 = 36 / 12 = 3\\text{ h}$. Total: $2 + 3 = 5\\text{ h}$.',
      },
    ],
    explanation: {
      ru: 'Среднюю скорость нельзя считать как среднее арифметическое $(18 + 12)/2 = 15$ — время против течения всегда больше, поэтому полный путь занимает 5 ч, а не 4.8 ч.',
      mn: 'Дундаж хурдыг $(18+12)/2$ гэж бодож болохгүй, учир нь урсгал сөрөхөд илүү их хугацаа зарцуулдаг.',
      en: 'Never average the two speeds directly; compute each leg’s time separately.',
    },
    relatedSectionId: 'whiteboard',
  },
  {
    id: 'oge-phys-4-archimedes',
    exam: 'oge',
    subject: 'physics',
    kimNumber: 4,
    fipiCode: 'ФИПИ ОГЭ-ФИЗ №4 · A771M2',
    fipiUrl: FIPI_SUBJECT_META.physics.ogeCatalogUrl,
    difficulty: 'base',
    title: {
      ru: 'Выталкивающая сила Архимеда в воде',
      mn: 'Ус доторх Архимедын түлхэх хүч',
      en: 'Buoyant Force in Water (Archimedes)',
    },
    topic: {
      ru: 'Гидростатика · Закон Архимеда',
      mn: 'Гидростатик · Архимедын хууль',
      en: 'Fluid Statics · Buoyancy',
    },
    statement: {
      ru: 'Сплошной металлический куб объёмом $200\\text{ см}^3$ полностью погрузили в воду ($\\rho = 1000\\text{ кг/м}^3$, $g = 10\\text{ Н/кг}$). Найдите величину выталкивающей силы Архимеда в Ньютонах.',
      mn: '$200\\text{ см}^3$ эзэлхүүнтэй цул төмөр шоог усанд бүрэн дүрэв ($\\rho = 1000\\text{ кг/м}^3$, $g = 10\\text{ Н/кг}$). Архимедын хүчийг Ньютоноор ол.',
      en: 'A solid metal cube of volume $200\\text{ cm}^3$ is fully submerged in water ($\\rho = 1000\\text{ kg/m}^3$, $g = 10\\text{ N/kg}$). Find the buoyant force in Newtons.',
    },
    formulaHint: {
      ru: '$F_A = \\rho g V$. Внимательно переведите $200\\text{ см}^3$ в $\\text{м}^3$: $1\\text{ см}^3 = 10^{-6}\\text{ м}^3$.',
      mn: '$F_A = \\rho g V$. $200\\text{ см}^3 = 200 \\cdot 10^{-6}\\text{ м}^3 = 2 \\cdot 10^{-4}\\text{ м}^3$.',
      en: 'Convert $200\\text{ cm}^3 = 2 \\cdot 10^{-4}\\text{ m}^3$, then apply $F_A = \\rho g V$.',
    },
    answerType: 'numeric',
    expectedAnswer: '2',
    numericTolerance: 0.01,
    unit: { ru: 'Н', mn: 'Н', en: 'N' },
    solutionSteps: [
      {
        ru: 'Переведём объём в систему СИ: $V = 200 \\cdot 10^{-6}\\text{ м}^3 = 0.0002\\text{ м}^3$.',
        mn: 'Эзэлхүүнийг СИ системд: $V = 0.0002\\text{ м}^3$.',
        en: 'Convert volume to SI: $V = 0.0002\\text{ m}^3$.',
      },
      {
        ru: 'Вычислим силу Архимеда: $F_A = 1000 \\cdot 10 \\cdot 0.0002 = 2\\text{ Н}$.',
        mn: 'Архимедын хүч: $F_A = 1000 \\cdot 10 \\cdot 0.0002 = 2\\text{ Н}$.',
        en: 'Compute buoyancy: $F_A = 1000 \\cdot 10 \\cdot 0.0002 = 2\\text{ N}$.',
      },
    ],
    explanation: {
      ru: 'Главная ловушка — переводить сантиметры в метры делением на 100 вместо $100^3 = 1\\,000\\,000$ для кубических сантиметров.',
      mn: 'Шоо сантиметрийг метрт шилжүүлэхдээ $10^6$-д хуваах ёстойг бүү март.',
      en: 'Remember that $1\\text{ m}^3 = 10^6\\text{ cm}^3$, not $100\\text{ cm}^3$.',
    },
    relatedSectionId: 'lab-3d',
  },
  {
    id: 'oge-phys-8-heat',
    exam: 'oge',
    subject: 'physics',
    kimNumber: 8,
    fipiCode: 'ФИПИ ОГЭ-ФИЗ №8 · Q420T1',
    fipiUrl: FIPI_SUBJECT_META.physics.ogeCatalogUrl,
    difficulty: 'base',
    title: {
      ru: 'Количество теплоты при нагревании воды',
      mn: 'Усыг халаахад шаардагдах дулааны тоо хэмжээ',
      en: 'Thermal Energy for Heating Water',
    },
    topic: {
      ru: 'Тепловые явления · Удельная теплоёмкость',
      mn: 'Дулааны үзэгдэл · Хувийн дулаан багтаамж',
      en: 'Thermodynamics · Specific Heat Capacity',
    },
    statement: {
      ru: 'Какое количество теплоты (в кДж) необходимо затратить, чтобы нагреть $2\\text{ кг}$ воды от $20^\\circ\\text{C}$ до $70^\\circ\\text{C}$? Удельная теплоёмкость воды $c = 4200\\text{ Дж/(кг}\\cdot^\\circ\\text{C)}$.',
      mn: '$2\\text{ кг}$ усыг $20^\\circ\\text{C}$-аас $70^\\circ\\text{C}$ хүртэл халаахад хэдэн кЖ дулаан шаардлагатай вэ? Усны хувийн дулаан багтаамж $c = 4200\\text{ Ж/(кг}\\cdot^\\circ\\text{C)}$.',
      en: 'How many kilojoules (kJ) are required to heat $2\\text{ kg}$ of water from $20^\\circ\\text{C}$ to $70^\\circ\\text{C}$? Specific heat capacity $c = 4200\\text{ J/(kg}\\cdot^\\circ\\text{C)}$.',
    },
    formulaHint: {
      ru: '$Q = c m (t_2 - t_1)$. Не забудьте разделить Джоули на $1000$, чтобы получить кДж.',
      mn: '$Q = c m (t_2 - t_1)$. Хариуг кЖ болгохын тулд 1000-д хуваана.',
      en: 'Use $Q = c m \\Delta t$ and divide by $1000$ to convert J to kJ.',
    },
    answerType: 'numeric',
    expectedAnswer: '420',
    numericTolerance: 0.1,
    unit: { ru: 'кДж', mn: 'кЖ', en: 'kJ' },
    solutionSteps: [
      {
        ru: 'Изменение температуры: $\\Delta t = 70 - 20 = 50^\\circ\\text{C}$.',
        mn: 'Температурын өөрчлөлт: $\\Delta t = 70 - 20 = 50^\\circ\\text{C}$.',
        en: 'Temperature rise: $\\Delta t = 70 - 20 = 50^\\circ\\text{C}$.',
      },
      {
        ru: 'Количество теплоты: $Q = 4200 \\cdot 2 \\cdot 50 = 420\\,000\\text{ Дж} = 420\\text{ кДж}$.',
        mn: 'Дулааны тоо: $Q = 4200 \\cdot 2 \\cdot 50 = 420\\,000\\text{ Ж} = 420\\text{ кЖ}$.',
        en: 'Heat: $Q = 4200 \\cdot 2 \\cdot 50 = 420\\,000\\text{ J} = 420\\text{ kJ}$.',
      },
    ],
    explanation: {
      ru: 'В 3D-лаборатории можно перетащить колбу с раствором на спиртовку или электроплитку и наблюдать рост температуры по цифровому термометру.',
      mn: '3D лабораторид колботой уусмалыг плитка эсвэл спиртэн дээр тавиад термометрээр халалтыг хараарай.',
      en: 'Place a flask onto the 3D lab hotplate or spirit lamp to watch temperature climb on the digital thermometer.',
    },
    relatedSectionId: 'lab-3d',
  },
  {
    id: 'oge-phys-14-oersted',
    exam: 'oge',
    subject: 'physics',
    kimNumber: 14,
    fipiCode: 'ФИПИ ОГЭ-ФИЗ №14 · OER3D1',
    fipiUrl: FIPI_SUBJECT_META.physics.ogeCatalogUrl,
    difficulty: 'advanced',
    title: {
      ru: 'Опыт Эрстеда и магнитное поле тока',
      mn: 'Эрстедийн туршилт ба гүйдлийн соронзон орон',
      en: 'Ørsted Experiment & Current Magnetic Field',
    },
    topic: {
      ru: 'Электромагнетизм · Магнитное поле проводника',
      mn: 'Цахилгаан соронзон · Гүйдэлтэй дамжуулагчийн орон',
      en: 'Electromagnetism · Wire Magnetic Field',
    },
    statement: {
      ru: 'В опыте Эрстеда магнитная стрелка расположена рядом с прямолинейным проводом, подключённым к источнику тока. Напряжение в цепи увеличили в $2$ раза при том же сопротивлении, а саму стрелку НЕ перемещали. Как изменятся сила тока $I$ и угол отклонения магнитной стрелки к полю тока?',
      mn: 'Эрстедийн туршилтад соронзон зүүг шулуун дамжуулагч утасны хажууд байрлуулав. Эсэргүүцэл тогтмол үед хүчдэлийг $2$ дахин нэмбэл хэлхээний гүйдэл $I$ ба зүүний хазайлт хэрхэн өөрчлөгдөх вэ?',
      en: 'In Ørsted’s experiment, a magnetic compass sits beside a DC wire. If circuit voltage doubles at fixed resistance without moving the compass, how do current $I$ and needle deflection change?',
    },
    formulaHint: {
      ru: 'По закону Ома $I = U / R$, а модуль индукции поля прямого тока $B \\propto I / r$.',
      mn: 'Омын хуулиар $I = U / R$, харин соронзон индукц $B \\propto I / r$.',
      en: 'Ohm’s law gives $I = U / R$ and wire field $B \\propto I / r$.',
    },
    answerType: 'choice',
    choices: [
      {
        id: '1',
        label: {
          ru: 'Сила тока вырастет в 2 раза, индукция поля и отклонение стрелки увеличатся',
          mn: 'Гүйдэл 2 дахин өсөж, соронзон индукц ба зүүний хазайлт нэмэгдэнэ',
          en: 'Current doubles, strengthening the field and increasing needle deflection',
        },
      },
      {
        id: '2',
        label: {
          ru: 'Сила тока вырастет в 2 раза, но стрелка не реагирует на постоянный ток',
          mn: 'Гүйдэл 2 дахин өсөх боловч зүү тогтмол гүйдэлд хөдлөхгүй',
          en: 'Current doubles, but compasses do not react to steady DC current',
        },
      },
      {
        id: '3',
        label: {
          ru: 'Сила тока уменьшится вдвое, стрелка вернётся строго на север',
          mn: 'Гүйдэл 2 дахин буурч зүү хойд зүг рүү буцна',
          en: 'Current halves and the compass returns due north',
        },
      },
      {
        id: '4',
        label: {
          ru: 'Магнитное поле зависит только от расстояния r, но не от силы тока I',
          mn: 'Соронзон орон зөвхөн зайнаас хамаарна, гүйдлээс хамаарахгүй',
          en: 'Field strength depends only on distance r, not current I',
        },
      },
    ],
    expectedAnswer: '1',
    solutionSteps: [
      {
        ru: 'При росте напряжения в 2 раза и постоянном $R$ сила тока $I = U/R$ возрастает вдвое.',
        mn: 'Хүчдэл 2 дахин нэмэгдэхэд гүйдэл $I = U/R$ мөн 2 дахин өснө.',
        en: 'Doubling voltage at fixed $R$ doubles circuit current $I = U/R$.',
      },
      {
        ru: 'Чем больше ток $I$ и чем ближе компас (меньше $r$), тем сильнее поле $B$ по закону Био–Савара и тем заметнее поворачивается стрелка.',
        mn: 'Гүйдэл ихсэж зай ойртох тусам $B$ соронзон орон хүчтэй болж зүү илүү хазайна.',
        en: 'Higher current strengthens $B \\propto I / r$, increasing the compass deflection angle.',
      },
    ],
    explanation: {
      ru: 'Подхватите латунный компас Эрстеда в 3D-лаборатории, поднесите его ближе к замкнутому проводнику и меняйте напряжение $U$ — стрелка реагирует в реальном времени!',
      mn: '3D лабораторид Эрстедийн гуулин компасыг барьж гүйдэлтэй утас руу ойртуулан хүчдэл $U$-г өөрчилж шалгаарай!',
      en: 'Grab the brass Ørsted compass in the 3D Lab, drag it toward the DC wire, and vary voltage to watch the needle deflect live!',
    },
    relatedSectionId: 'lab-3d',
  },
  {
    id: 'ege-phys-20-photoeffect',
    exam: 'ege',
    subject: 'physics',
    kimNumber: 20,
    fipiCode: 'ФИПИ ЕГЭ-ФИЗ №20 · PH37E2',
    fipiUrl: FIPI_SUBJECT_META.physics.egeCatalogUrl,
    difficulty: 'base',
    title: {
      ru: 'Уравнение Эйнштейна для фотоэффекта',
      mn: 'Фотоэффектийн Эйнштейний тэгшитгэл',
      en: 'Einstein’s Photoelectric Equation',
    },
    topic: {
      ru: 'Квантовая физика · Фотоэффект',
      mn: 'Квант физик · Фотоэффект',
      en: 'Quantum Physics · Photoelectric Effect',
    },
    statement: {
      ru: 'На поверхность металла с работой выхода $A_{\\text{вых}} = 2.2\\text{ эВ}$ падают фотоны с энергией $E_{\\phi} = 3.7\\text{ эВ}$. Определите максимальную кинетическую энергию $E_{k\\max}$ вылетающих фотоэлектронов в электронвольтах (эВ).',
      mn: 'Гаралтын ажил нь $A_{\\text{вых}} = 2.2\\text{ эВ}$ металл гадарга дээр $E_{\\phi} = 3.7\\text{ эВ}$ энергитэй фотонууд тусна. Фотоэлектронуудын хамгийн их кинетик энергийг эВ-оор ол.',
      en: 'Photons of energy $3.7\\text{ eV}$ strike a metal whose work function is $2.2\\text{ eV}$. Find the maximum kinetic energy $E_{k\\max}$ of emitted photoelectrons in eV.',
    },
    formulaHint: {
      ru: 'Уравнение Эйнштейна: $h\\nu = A_{\\text{вых}} + E_{k\\max}$.',
      mn: 'Эйнштейний тэгшитгэл: $h\\nu = A_{\\text{вых}} + E_{k\\max}$.',
      en: 'Use $E_{\\text{photon}} = \\Phi + E_{k\\max}$.',
    },
    answerType: 'numeric',
    expectedAnswer: '1.5',
    numericTolerance: 0.01,
    unit: { ru: 'эВ', mn: 'эВ', en: 'eV' },
    solutionSteps: [
      {
        ru: 'Энергия падающего фотона расходуется на работу выхода и кинетическую энергию: $E_{k\\max} = h\\nu - A_{\\text{вых}}$.',
        mn: 'Кинетик энерги: $E_{k\\max} = h\\nu - A_{\\text{вых}}$.',
        en: 'Solve for $E_{k\\max} = E_{\\text{photon}} - \\Phi$.',
      },
      {
        ru: '$E_{k\\max} = 3.7 - 2.2 = 1.5\\text{ эВ}$.',
        mn: '$E_{k\\max} = 3.7 - 2.2 = 1.5\\text{ эВ}$.',
        en: '$E_{k\\max} = 3.7 - 2.2 = 1.5\\text{ eV}$.',
      },
    ],
    explanation: {
      ru: 'Оба числа уже даны в электронвольтах, поэтому переводить в Джоули для ответа в эВ не нужно.',
      mn: 'Хоёр өгөгдөл хоёулаа эВ нэгжтэй тул Жоуль руу шилжүүлэх шаардлагагүй.',
      en: 'Since both energies are already in eV, subtract directly without converting to Joules.',
    },
  },
  {
    id: 'oge-chem-4-oxidation',
    exam: 'oge',
    subject: 'chemistry',
    kimNumber: 4,
    fipiCode: 'ФИПИ ОГЭ-ХИМ №4 · OX3N14',
    fipiUrl: FIPI_SUBJECT_META.chemistry.ogeCatalogUrl,
    difficulty: 'base',
    title: {
      ru: 'Степень окисления азота в соединениях',
      mn: 'Нэгдэл дэх азотын исэлдэлтийн зэрэг',
      en: 'Oxidation State Matching for Nitrogen',
    },
    topic: {
      ru: 'Строение вещества · Степень окисления',
      mn: 'Бодисын бүтэц · Исэлдэлтийн зэрэг',
      en: 'Oxidation Numbers & Valency',
    },
    statement: {
      ru: 'Установите соответствие между формулой соединения и степенью окисления азота в нём: А) $\\text{NH}_3$  Б) $\\text{N}_2\\text{O}$  В) $\\text{HNO}_3$. Варианты: 1) $-3$  2) $+1$  3) $+3$  4) $+5$. Запишите 3 цифры без пробелов в порядке АБВ.',
      mn: 'Нэгдлийн томьёог азотын исэлдэлтийн зэрэгтэй харгалзуул: А) $\\text{NH}_3$  Б) $\\text{N}_2\\text{O}$  В) $\\text{HNO}_3$. Сонголт: 1) $-3$  2) $+1$  3) $+3$  4) $+5$. АБВ дарааллаар 3 цифрийг нийлүүлж бич.',
      en: 'Match each compound with nitrogen’s oxidation state (enter 3 digits for A-B-C): A) $\\text{NH}_3$, B) $\\text{N}_2\\text{O}$, C) $\\text{HNO}_3$. Options: 1) $-3$, 2) $+1$, 3) $+3$, 4) $+5$.',
    },
    formulaHint: {
      ru: 'Сумма степеней окисления в нейтральной молекуле равна $0$ ($\\text{H} = +1$, $\\text{O} = -2$).',
      mn: 'Саармаг молекулын исэлдэлтийн зэргийн нийлбэр $0$ ($\\text{H}=+1, \\text{O}=-2$).',
      en: 'Neutral molecules sum to $0$, with $\\text{H}=+1$ and $\\text{O}=-2$.',
    },
    answerType: 'sequence',
    expectedAnswer: '124',
    solutionSteps: [
      {
        ru: 'А) В $\\text{NH}_3$: $x + 3(+1) = 0 \\Rightarrow x = -3$ (цифра 1).',
        mn: 'А) $\\text{NH}_3$: $x + 3 = 0 \\Rightarrow -3$ (цифр 1).',
        en: 'A) $\\text{NH}_3$: $x + 3 = 0 \\Rightarrow -3$ (1).',
      },
      {
        ru: 'Б) В $\\text{N}_2\\text{O}$: $2x + (-2) = 0 \\Rightarrow x = +1$ (цифра 2).',
        mn: 'Б) $\\text{N}_2\\text{O}$: $2x - 2 = 0 \\Rightarrow +1$ (цифр 2).',
        en: 'B) $\\text{N}_2\\text{O}$: $2x - 2 = 0 \\Rightarrow +1$ (2).',
      },
      {
        ru: 'В) В $\\text{HNO}_3$: $+1 + x + 3(-2) = 0 \\Rightarrow x = +5$ (цифра 4). Ответ: 124.',
        mn: 'В) $\\text{HNO}_3$: $+1 + x - 6 = 0 \\Rightarrow +5$ (цифр 4). Хариу: 124.',
        en: 'C) $\\text{HNO}_3$: $+1 + x - 6 = 0 \\Rightarrow +5$ (4). Result: 124.',
      },
    ],
    explanation: {
      ru: 'Не забудьте делить на индекс 2 у азота в $\\text{N}_2\\text{O}$ — там два атома азота делят заряд $+2$.',
      mn: '$\\text{N}_2\\text{O}$ дээр хоёр азотын атом бий тул $+2$-ыг 2-т хуваана.',
      en: 'Remember to divide $+2$ by the subscript 2 in $\\text{N}_2\\text{O}$.',
    },
  },
  {
    id: 'oge-chem-12-qualitative',
    exam: 'oge',
    subject: 'chemistry',
    kimNumber: 17,
    fipiCode: 'ФИПИ ОГЭ-ХИМ №17 · BA4SO4',
    fipiUrl: FIPI_SUBJECT_META.chemistry.ogeCatalogUrl,
    difficulty: 'advanced',
    title: {
      ru: 'Качественная реакция на сульфат-ион SO₄²⁻',
      mn: 'Сульфат-ионы чанарын урвал (BaSO₄)',
      en: 'Qualitative Test for Sulfate Ions',
    },
    topic: {
      ru: 'Качественные реакции · Аналитическая химия',
      mn: 'Чанарын урвал · Аналитик хими',
      en: 'Qualitative Analysis · Precipitation',
    },
    statement: {
      ru: 'В двух пробирках без этикеток находятся прозрачные растворы $\\text{Na}_2\\text{SO}_4$ и $\\text{NaCl}$. Каким ОДНИМ реактивом из перечисленных можно достоверно различить их по выпадению белого осадка?',
      mn: 'Шошгогүй хоёр хуруу шилэнд $\\text{Na}_2\\text{SO}_4$ ба $\\text{NaCl}$ уусмал байна. Цагаан тунадас буулгах аль ГАНЦ урвалжаар эдгээрийг ялгах вэ?',
      en: 'Two unlabeled test tubes contain $\\text{Na}_2\\text{SO}_4$ and $\\text{NaCl}$ solutions. Which SINGLE reagent distinguishes them by forming a white precipitate?',
    },
    formulaHint: {
      ru: 'Ион $\\text{Ba}^{2+}$ образует с $\\text{SO}_4^{2-}$ нерастворимый даже в кислотах белый осадок $\\text{BaSO}_4\\downarrow$, тогда как $\\text{BaCl}_2$ растворим.',
      mn: '$\\text{Ba}^{2+}$ ион нь $\\text{SO}_4^{2-}$-той цагаан $\\text{BaSO}_4$ тунадас үүсгэнэ.',
      en: '$\\text{Ba}^{2+}$ forms insoluble white $\\text{BaSO}_4$ with sulfate, while chloride stays dissolved.',
    },
    answerType: 'choice',
    choices: [
      { id: '1', label: { ru: 'Раствор хлорида бария BaCl₂', mn: 'Барийн хлоридын уусмал BaCl₂', en: 'Barium chloride solution BaCl₂' } },
      { id: '2', label: { ru: 'Раствор гидроксида натрия NaOH', mn: 'Натрийн гидроксидын уусмал NaOH', en: 'Sodium hydroxide solution NaOH' } },
      { id: '3', label: { ru: 'Раствор нитрата калия KNO₃', mn: 'Калийн нитратын уусмал KNO₃', en: 'Potassium nitrate solution KNO₃' } },
      { id: '4', label: { ru: 'Соляная кислота HCl', mn: 'Давсны хүчил HCl', en: 'Hydrochloric acid HCl' } },
    ],
    expectedAnswer: '1',
    solutionSteps: [
      {
        ru: 'С сульфатом натрия идёт реакция обмена: $\\text{Na}_2\\text{SO}_4 + \\text{BaCl}_2 = \\text{BaSO}_4\\downarrow + 2\\text{NaCl}$ (плотный белый осадок).',
        mn: '$\\text{Na}_2\\text{SO}_4 + \\text{BaCl}_2 = \\text{BaSO}_4\\downarrow + 2\\text{NaCl}$ цагаан тунадас үүснэ.',
        en: 'Sulfate reacts to give white $\\text{BaSO}_4\\downarrow$.',
      },
      {
        ru: 'С хлоридом натрия $\\text{NaCl}$ у $\\text{BaCl}_2$ общий анион $\\text{Cl}^-$ — реакция не идёт, раствор остаётся прозрачным.',
        mn: '$\\text{NaCl}$-тэй $\\text{BaCl}_2$ урвалд орохгүй.',
        en: '$\\text{NaCl}$ shares the $\\text{Cl}^-$ ion and shows no reaction.',
      },
    ],
    explanation: {
      ru: 'Поднесите и наклоните флакон с хлоридом бария BaCl₂ над колбой со средой H₂SO₄/SO₄²⁻ в 3D-лаборатории — увидите белый молочный осадок BaSO₄!',
      mn: '3D лабораторид BaCl₂ савыг барьж колбо руу дусаан цагаан тунадас үүсэхийг ажиглаарай!',
      en: 'Pick up the BaCl₂ reagent bottle in the 3D Lab and tilt it over the Erlenmeyer flask to precipitate white BaSO₄!',
    },
    relatedSectionId: 'lab-3d',
  },
  {
    id: 'oge-chem-20-coeffs',
    exam: 'oge',
    subject: 'chemistry',
    kimNumber: 20,
    fipiCode: 'ФИПИ ОГЭ-ХИМ №20 · P4O5S1',
    fipiUrl: FIPI_SUBJECT_META.chemistry.ogeCatalogUrl,
    difficulty: 'base',
    title: {
      ru: 'Расстановка коэффициентов в уравнении реакции',
      mn: 'Химийн урвалын тэгшитгэл тэнцүүлэх',
      en: 'Balancing Chemical Equations',
    },
    topic: {
      ru: 'Закон сохранения массы · Уравнения реакций',
      mn: 'Масс хадгалагдах хууль · Тэгшитгэл',
      en: 'Stoichiometry · Coefficient Sum',
    },
    statement: {
      ru: 'Расставьте наименьшие целые коэффициенты в схеме окисления красного фосфора $\\text{P} + \\text{O}_2 \\to \\text{P}_2\\text{O}_5$ и найдите сумму ВСЕХ коэффициентов в уравнении (включая правую часть).',
      mn: '$\\text{P} + \\text{O}_2 \\to \\text{P}_2\\text{O}_5$ урвалыг хамгийн бага бүхэл коэффициентээр тэнцүүлж, БҮХ коэффициентийн нийлбэрийг ол.',
      en: 'Balance $\\text{P} + \\text{O}_2 \\to \\text{P}_2\\text{O}_5$ using the smallest whole integers and compute the sum of ALL coefficients (reactants + product).',
    },
    formulaHint: {
      ru: 'Уравняйте кислород через НОК$(2, 5) = 10$, затем подберите фосфор.',
      mn: 'Хүчилтөрөгчийг $2$ ба $5$-ын ХБЕХ $= 10$-аар тэнцүүл.',
      en: 'Balance oxygen via $\\text{LCM}(2, 5) = 10$ first, then balance phosphorus.',
    },
    answerType: 'numeric',
    expectedAnswer: '11',
    numericTolerance: 0.001,
    solutionSteps: [
      {
        ru: 'Для $10$ атомов кислорода ставим $5$ перед $\\text{O}_2$ и $2$ перед $\\text{P}_2\\text{O}_5$.',
        mn: 'Хүчилтөрөгчийг тэнцүүлэхийн тулд $\\text{O}_2$-ийн өмнө $5$, $\\text{P}_2\\text{O}_5$-ийн өмнө $2$ тавина.',
        en: 'Place $5$ before $\\text{O}_2$ and $2$ before $\\text{P}_2\\text{O}_5$ for $10$ oxygens.',
      },
      {
        ru: 'Тогда атомов фосфора $2 \\cdot 2 = 4$: $4\\text{P} + 5\\text{O}_2 = 2\\text{P}_2\\text{O}_5$. Сумма: $4 + 5 + 2 = 11$.',
        mn: 'Фосфор $4$ болж: $4\\text{P} + 5\\text{O}_2 = 2\\text{P}_2\\text{O}_5$. Нийлбэр: $4 + 5 + 2 = 11$.',
        en: 'Balance phosphorus with $4$: $4 + 5 + 2 = 11$.',
      },
    ],
    explanation: {
      ru: 'В ФИПИ важно дочитать вопрос: просят сумму коэффициентов в правой части, перед реагентами или ВСЕХ коэффициентов уравнения.',
      mn: 'Даалгаварт урвалжийн уу эсвэл бүх коэффициентийн нийлбэр асуусныг сайтар шалгаарай.',
      en: 'Always check whether the prompt asks for reactant coefficients only or all coefficients.',
    },
  },
  {
    id: 'ege-chem-1-orbitals',
    exam: 'ege',
    subject: 'chemistry',
    kimNumber: 1,
    fipiCode: 'ФИПИ ЕГЭ-ХИМ №1 · ORB1N3',
    fipiUrl: FIPI_SUBJECT_META.chemistry.egeCatalogUrl,
    difficulty: 'advanced',
    title: {
      ru: 'Неспаренные электроны на внешнем уровне',
      mn: 'Гадна давхаргын хослоогүй электрон',
      en: 'Valence Unpaired Electrons',
    },
    topic: {
      ru: 'Строение атома · Электронные конфигурации',
      mn: 'Атомын бүтэц · Электрон байгуулалт',
      en: 'Atomic Orbitals & Electron Shells',
    },
    statement: {
      ru: 'Из указанного ряда элементов выберите ДВА элемента (в порядке возрастания номеров, 2 цифры слитно), у которых в основном состоянии на внешнем энергетическом уровне находится РОВНО один неспаренный электрон: 1) $\\text{Na}$  2) $\\text{Mg}$  3) $\\text{Al}$  4) $\\text{S}$  5) $\\text{N}$.',
      mn: 'Үндсэн төлөвтөө гадна энергийн түвшиндээ ЯГ нэг хослоогүй электронтой ХОЁР элементийг өсөх дарааллаар (2 цифр) сонго: 1) $\\text{Na}$  2) $\\text{Mg}$  3) $\\text{Al}$  4) $\\text{S}$  5) $\\text{N}$.',
      en: 'Select the TWO elements whose ground-state valence shell has EXACTLY one unpaired electron (enter 2 digits ascending): 1) $\\text{Na}$, 2) $\\text{Mg}$, 3) $\\text{Al}$, 4) $\\text{S}$, 5) $\\text{N}$.',
    },
    formulaHint: {
      ru: 'Запишите конфигурации: $\\text{Na}: 3s^1$, $\\text{Mg}: 3s^2$, $\\text{Al}: 3s^2 3p^1$, $\\text{S}: 3s^2 3p^4$, $\\text{N}: 2s^2 2p^3$.',
      mn: 'Электрон байгуулалт: $\\text{Na}: 3s^1$, $\\text{Al}: 3s^2 3p^1$.',
      en: 'Write valence configs: $\\text{Na}: 3s^1$, $\\text{Mg}: 3s^2$, $\\text{Al}: 3s^2 3p^1$, $\\text{S}: 3s^2 3p^4$, $\\text{N}: 2s^2 2p^3$.',
    },
    answerType: 'sequence',
    expectedAnswer: '13',
    solutionSteps: [
      {
        ru: '1) $\\text{Na}$ ($Z=11$): $3s^1$ — 1 неспаренный электрон.  2) $\\text{Mg}$: $3s^2$ — 0 неспаренных.',
        mn: '1) $\\text{Na}$: $3s^1$ — 1 хослоогүй электрон.',
        en: '1) $\\text{Na}$: $3s^1$ has 1 unpaired electron; $\\text{Mg}$ has 0.',
      },
      {
        ru: '3) $\\text{Al}$ ($Z=13$): $3s^2 3p^1$ — 1 неспаренный на $3p$-орбитали. У $\\text{S}$ ($3p^4$) их 2, у $\\text{N}$ ($2p^3$) их 3. Ответ: 13.',
        mn: '3) $\\text{Al}$: $3s^2 3p^1$ — 1 хослоогүй. Хариу: 13.',
        en: '3) $\\text{Al}$: $3s^2 3p^1$ has 1 unpaired electron. Answer: 13.',
      },
    ],
    explanation: {
      ru: 'Задание №1 ЕГЭ всегда проверяет правило Хунда — не забывайте раскладывать $p$-электроны по трём орбиталям по одному, прежде чем спаривать.',
      mn: 'Хундын дүрмээр $p$-электронуудыг эхлээд гурван орбитальд ганц ганцаар байрлуулна.',
      en: 'Remember Hund’s rule when counting unpaired electrons in $p^3$ and $p^4$ configurations.',
    },
  },
  {
    id: 'ege-chem-23-equilibrium',
    exam: 'ege',
    subject: 'chemistry',
    kimNumber: 23,
    fipiCode: 'ФИПИ ЕГЭ-ХИМ №23 · NH3EQ2',
    fipiUrl: FIPI_SUBJECT_META.chemistry.egeCatalogUrl,
    difficulty: 'high',
    title: {
      ru: 'Равновесная концентрация при синтезе аммиака',
      mn: 'Аммиакийн синтезийн тэнцвэрийн концентрац',
      en: 'Chemical Equilibrium Concentration (Haber Process)',
    },
    topic: {
      ru: 'Химическое равновесие · Расчёт по таблице ICE',
      mn: 'Химийн тэнцвэр · Тэнцвэрийн тооцоо',
      en: 'Chemical Equilibrium · ICE Stoichiometry',
    },
    statement: {
      ru: 'В реактор постоянного объёма $2\\text{ л}$ поместили $0.8\\text{ моль}$ азота и $1.2\\text{ моль}$ водорода: $\\text{N}_2 + 3\\text{H}_2 \\rightleftharpoons 2\\text{NH}_3$. К моменту наступления равновесия концентрация аммиака $[\\text{NH}_3]$ составила $0.2\\text{ моль/л}$. Определите равновесную концентрацию азота $[\\text{N}_2]$ в $\\text{моль/л}$.',
      mn: '$2\\text{ л}$ саванд $0.8\\text{ моль}$ азот ба $1.2\\text{ моль}$ устөрөгч хийв: $\\text{N}_2 + 3\\text{H}_2 \\rightleftharpoons 2\\text{NH}_3$. Тэнцвэр тогтох үед $[\\text{NH}_3] = 0.2\\text{ моль/л}$ болсон бол азотын тэнцвэрийн концентрац $[\\text{N}_2]$-г $\\text{моль/л}$-ээр ол.',
      en: 'In a $2\\text{ L}$ reactor initially holding $0.8\\text{ mol}$ $\\text{N}_2$ and $1.2\\text{ mol}$ $\\text{H}_2$ ($\\text{N}_2 + 3\\text{H}_2 \\rightleftharpoons 2\\text{NH}_3$), equilibrium $[\\text{NH}_3] = 0.2\\text{ mol/L}$. Find equilibrium $[\\text{N}_2]$ in $\\text{mol/L}$.',
    },
    formulaHint: {
      ru: 'Сначала найдите исходную концентрацию $[\\text{N}_2]_0 = 0.8 / 2 = 0.4\\text{ моль/л}$, затем вычтите $0.5 \\cdot \\Delta[\\text{NH}_3]$.',
      mn: 'Эхний концентрац $[\\text{N}_2]_0 = 0.8 / 2 = 0.4\\text{ моль/л}$. 2 моль $\\text{NH}_3$ үүсэхэд 1 моль $\\text{N}_2$ зарцуулагдана.',
      en: 'Initial $[\\text{N}_2]_0 = 0.4\\text{ mol/L}$; forming $0.2\\text{ mol/L}$ $\\text{NH}_3$ consumes $0.1\\text{ mol/L}$ $\\text{N}_2$.',
    },
    answerType: 'numeric',
    expectedAnswer: '0.3',
    numericTolerance: 0.005,
    unit: { ru: 'моль/л', mn: 'моль/л', en: 'mol/L' },
    solutionSteps: [
      {
        ru: 'Исходная концентрация азота: $[\\text{N}_2]_0 = \\dfrac{0.8\\text{ моль}}{2\\text{ л}} = 0.4\\text{ моль/л}$.',
        mn: 'Азотын анхны концентрац: $0.8 / 2 = 0.4\\text{ моль/л}$.',
        en: 'Initial nitrogen concentration: $0.8 / 2 = 0.4\\text{ mol/L}$.',
      },
      {
        ru: 'По уравнению на образование $2\\text{ моль}$ $\\text{NH}_3$ тратится $1\\text{ моль}$ $\\text{N}_2$: $\\Delta[\\text{N}_2] = 0.2 / 2 = 0.1\\text{ моль/л}$.',
        mn: 'Урвалд орсон азот: $0.2 / 2 = 0.1\\text{ моль/л}$.',
        en: 'Nitrogen reacted: $0.2 / 2 = 0.1\\text{ mol/L}$.',
      },
      {
        ru: 'Равновесная концентрация: $[\\text{N}_2]_{\\text{равн}} = 0.4 - 0.1 = 0.3\\text{ моль/л}$.',
        mn: 'Тэнцвэрийн концентрац: $0.4 - 0.1 = 0.3\\text{ моль/л}$.',
        en: 'Equilibrium $[\\text{N}_2] = 0.4 - 0.1 = 0.3\\text{ mol/L}$.',
      },
    ],
    explanation: {
      ru: 'Не забудьте разделить моль на объём реактора $V = 2\\text{ л}$ — в ЕГЭ №23 почти всегда задают объём реактора отличен от 1 л!',
      mn: 'Молийн тоог реакторын эзэлхүүн $2\\text{ л}$-т хуваахаа бүү март.',
      en: 'Divide moles by reactor volume ($2\\text{ L}$) before subtracting.',
    },
    relatedSectionId: 'simulation-labs',
  },
  {
    id: 'ege-chem-26-dilution',
    exam: 'ege',
    subject: 'chemistry',
    kimNumber: 26,
    fipiCode: 'ФИПИ ЕГЭ-ХИМ №26 · SOL75P',
    fipiUrl: FIPI_SUBJECT_META.chemistry.egeCatalogUrl,
    difficulty: 'base',
    title: {
      ru: 'Разбавление водного раствора соли',
      mn: 'Давсны уусмалыг шингэлэх тооцоо',
      en: 'Aqueous Solution Dilution Percentage',
    },
    topic: {
      ru: 'Массовая доля растворённого вещества',
      mn: 'Ууссан бодисын массын хувь',
      en: 'Mass Percent Concentration',
    },
    statement: {
      ru: 'К $150\\text{ г}$ водного раствора хлорида натрия с массовой долей соли $10\\%$ добавили $50\\text{ г}$ дистиллированной воды. Вычислите массовую долю соли в полученном растворе в процентах.',
      mn: '$10\\%$ концентрацтай $150\\text{ г}$ давсны уусмалд $50\\text{ г}$ нэрмэл ус нэмэв. Шинэ уусмалын массын хувийг хувиар ол.',
      en: '$50\\text{ g}$ of distilled water are added to $150\\text{ g}$ of a $10\\%$ $\\text{NaCl}$ solution. Find the new mass percentage of salt.',
    },
    formulaHint: {
      ru: 'Масса самой соли при добавлении воды не меняется: $\\omega_2 = \\dfrac{m_{\\text{соли}}}{m_{\\text{р-ра}} + m_{\\text{воды}}} \\cdot 100\\%$.',
      mn: 'Давсны цэвэр масс өөрчлөгдөхгүй: $m_{\\text{соль}} = 150 \\cdot 0.1 = 15\\text{ г}$.',
      en: 'Solute mass stays $15\\text{ g}$; total solution mass becomes $200\\text{ g}$.',
    },
    answerType: 'numeric',
    expectedAnswer: '7.5',
    numericTolerance: 0.05,
    unit: { ru: '%', mn: '%', en: '%' },
    solutionSteps: [
      {
        ru: 'Масса соли в исходном растворе: $m(\\text{NaCl}) = 150 \\cdot 0.10 = 15\\text{ г}$.',
        mn: 'Уусмал дахь давс: $150 \\cdot 0.10 = 15\\text{ г}$.',
        en: 'Mass of salt: $150 \\cdot 0.10 = 15\\text{ g}$.',
      },
      {
        ru: 'Общая масса нового раствора: $150 + 50 = 200\\text{ г}$. Доля соли: $\\dfrac{15}{200} \\cdot 100\\% = 7.5\\%$.',
        mn: 'Нийт уусмалын масс: $200\\text{ г}$. Хувь: $(15 / 200) \\cdot 100\\% = 7.5\\%$.',
        en: 'New total mass: $200\\text{ g}$; fraction: $15 / 200 \\cdot 100\\% = 7.5\\%$.',
      },
    ],
    explanation: {
      ru: 'Удобный приём «стаканчиков» на черновике: нарисуйте два прямоугольника с массами, просуммируйте массу растворённого вещества сверху и массу раствора снизу.',
      mn: 'Бодисын цэвэр массыг дээр нь, уусмалын нийт массыг доор нь бичиж бодох нь алдаанаас сэргийлнэ.',
      en: 'Track solute mass in the numerator and total solution mass in the denominator.',
    },
  },
  {
    id: 'oge-inf-3-logic',
    exam: 'oge',
    subject: 'informatics',
    kimNumber: 3,
    fipiCode: 'ФИПИ ОГЭ-ИНФ №3 · L0G15X',
    fipiUrl: FIPI_SUBJECT_META.informatics.ogeCatalogUrl,
    difficulty: 'base',
    title: {
      ru: 'Истинность составного логического высказывания',
      mn: 'Нийлмэл логик илэрхийллийн үнэн утга',
      en: 'Boolean Logic & Divisibility Constraint',
    },
    topic: {
      ru: 'Алгебра логики · Инверсия и конъюнкция',
      mn: 'Логик алгебр · Инверс ба конъюнкц',
      en: 'Boolean Logic · Negation & Conjunction',
    },
    statement: {
      ru: 'Напишите НАИМЕНЬШЕЕ целое число $x$, для которого истинно высказывание: $\\text{НЕ }(x < 12) \\text{ И } (x \\text{ кратно } 5)$.',
      mn: '$\\text{БИШ }(x < 12) \\text{ БА } (x \\text{ тоо } 5\\text{-д хуваагддаг})$ гэсэн илэрхийлэл ҮНЭН байх ХАМГИЙН БАГА бүхэл тоо $x$-ийг бич.',
      en: 'Find the SMALLEST integer $x$ for which the statement $\\text{NOT }(x < 12) \\text{ AND } (x \\bmod 5 = 0)$ is TRUE.',
    },
    formulaHint: {
      ru: 'Отрицание строгого неравенства $\\text{НЕ }(x < 12)$ превращается в НЕстрогое неравенство $x \\ge 12$.',
      mn: '$\\text{БИШ }(x < 12)$ гэдэг нь $x \\ge 12$ гэсэн үг.',
      en: '$\\text{NOT }(x < 12)$ simplifies to $x \\ge 12$.',
    },
    answerType: 'numeric',
    expectedAnswer: '15',
    numericTolerance: 0.001,
    solutionSteps: [
      {
        ru: 'Уберём отрицание: $\\text{НЕ }(x < 12) \\iff x \\ge 12$.',
        mn: 'Үгүйсгэлийг задлавал $x \\ge 12$ болно.',
        en: 'Eliminate negation: $x \\ge 12$.',
      },
      {
        ru: 'Наименьшее число из $\\{12, 13, 14, 15, \\dots\\}$, делящееся на $5$ нацело — это $15$.',
        mn: '$12$-оос их буюу тэнцүү $5$-д хуваагдах хамгийн бага тоо нь $15$.',
        en: 'The smallest multiple of $5$ that is $\\ge 12$ is $15$.',
      },
    ],
    explanation: {
      ru: 'Классическая ошибка в задании №3 ОГЭ — превратить $\\text{НЕ }(x < 12)$ в $x > 12$ и потерять равенство $12$.',
      mn: 'Түгээмэл алдаа: $\\text{БИШ }(x < 12)$-г $x > 12$ гэж андуурч тэнцүүг орхих.',
      en: 'The negation of strict $<$ is non-strict $\\ge$, never $>$.',
    },
  },
  {
    id: 'oge-inf-5-executor',
    exam: 'oge',
    subject: 'informatics',
    kimNumber: 5,
    fipiCode: 'ФИПИ ОГЭ-ИНФ №5 · EX1211',
    fipiUrl: FIPI_SUBJECT_META.informatics.ogeCatalogUrl,
    difficulty: 'base',
    title: {
      ru: 'Поиск параметра в программе исполнителя',
      mn: 'Гүйцэтгэгчийн алгоритмын параметр олох',
      en: 'Linear Algorithm Reverse Engineering',
    },
    topic: {
      ru: 'Алгоритмы для исполнителей',
      mn: 'Алгоритм гүйцэтгэгч',
      en: 'Algorithm Tracing',
    },
    statement: {
      ru: 'У исполнителя две команды: 1) прибавь $2$; 2) умножь на $b$ ($b \\ge 2$ — натуральное число). Программа `1211` переводит число $3$ в число $29$. Определите значение $b$.',
      mn: 'Гүйцэтгэгчид 2 команд бий: 1) $2$-оор нэмэгдүүл; 2) $b$-ээр үржүүл ($b \\ge 2$). `1211` програм нь $3$ тоог $29$ болгодог бол $b$-г ол.',
      en: 'An executor has two commands: 1) add $2$; 2) multiply by $b$ ($b \\ge 2$). Program `1211` turns $3$ into $29$. Find $b$.',
    },
    formulaHint: {
      ru: 'Запишите цепочку действий шаг за шагом слева направо, начиная с числа $3$.',
      mn: '$3$-аас эхлэн `1, 2, 1, 1` алхмуудыг дарааллаар нь бичиж тэгшитгэл зохио.',
      en: 'Trace `1, 2, 1, 1` starting from $3$ to build a linear equation for $b$.',
    },
    answerType: 'numeric',
    expectedAnswer: '5',
    numericTolerance: 0.001,
    solutionSteps: [
      {
        ru: 'Команда 1: $3 + 2 = 5$. Команда 2: $5 \\cdot b = 5b$.',
        mn: '1-р алхам: $3 + 2 = 5$. 2-р алхам: $5b$.',
        en: 'Command 1: $5$. Command 2: $5b$.',
      },
      {
        ru: 'Команды 1, 1: $(5b + 2) + 2 = 5b + 4 = 29 \\Rightarrow 5b = 25 \\Rightarrow b = 5$.',
        mn: 'Дараагийн 1, 1 алхам: $5b + 4 = 29 \\Rightarrow 5b = 25 \\Rightarrow b = 5$.',
        en: 'Commands 1, 1: $5b + 4 = 29 \\Rightarrow b = 5$.',
      },
    ],
    explanation: {
      ru: 'Если квадратное уравнение не возникает, линейная подстановка решается за 15 секунд и гарантированно даёт единственное натуральное $b \\ge 2$.',
      mn: 'Алхмуудыг дарааллаар нь бичвэл шугаман тэгшитгэл шууд бодогдоно.',
      en: 'Direct forward tracing produces a simple linear equation.',
    },
  },
  {
    id: 'oge-inf-10-binary',
    exam: 'oge',
    subject: 'informatics',
    kimNumber: 10,
    fipiCode: 'ФИПИ ОГЭ-ИНФ №10 · BIN101',
    fipiUrl: FIPI_SUBJECT_META.informatics.ogeCatalogUrl,
    difficulty: 'base',
    title: {
      ru: 'Перевод двоичного числа в десятичную систему',
      mn: 'Хоёртын тоог аравтын системд шилжүүлэх',
      en: 'Binary-to-Decimal Conversion',
    },
    topic: {
      ru: 'Системы счисления',
      mn: 'Тооллын систем',
      en: 'Radix & Number Bases',
    },
    statement: {
      ru: 'Переведите двоичное число $101101_2$ в десятичную систему счисления. В ответе запишите только десятичное число.',
      mn: 'Хоёртын $101101_2$ тоог аравтын тооллын системд шилжүүл. Хариуд зөвхөн аравтын тоог бич.',
      en: 'Convert the binary number $101101_2$ to decimal.',
    },
    formulaHint: {
      ru: 'Сложите степени двойки на позициях единиц справа налево: $2^0, 2^1, 2^2, 2^3, 2^4, 2^5$.',
      mn: 'Баруун гар талаас $2$-ын зэргүүдийг ($1, 2, 4, 8, 16, 32$) нэг байгаа орнууд дээр нэмнэ.',
      en: 'Sum powers of 2 ($32, 16, 8, 4, 2, 1$) wherever a bit is 1.',
    },
    answerType: 'numeric',
    expectedAnswer: '45',
    numericTolerance: 0.001,
    solutionSteps: [
      {
        ru: 'Разложим по разрядам: $1\\cdot 2^5 + 0\\cdot 2^4 + 1\\cdot 2^3 + 1\\cdot 2^2 + 0\\cdot 2^1 + 1\\cdot 2^0$.',
        mn: 'Орноор задлавал: $32 + 0 + 8 + 4 + 0 + 1$.',
        en: 'Expand place values: $32 + 0 + 8 + 4 + 0 + 1$.',
      },
      {
        ru: 'Сумма: $32 + 8 + 4 + 1 = 45$.',
        mn: 'Нийлбэр: $32 + 8 + 4 + 1 = 45$.',
        en: 'Total: $45$.',
      },
    ],
    explanation: {
      ru: 'Быстрая самопроверка: нечётное десятичное число всегда заканчивается на $1$ в двоичной записи ($45$ заканчивается на $1$).',
      mn: 'Шалгах арга: сондгой тооны хоёртын бичлэгийн сүүлийн цифр заавал $1$ байна.',
      en: 'Sanity check: odd integers always end with bit 1 in binary.',
    },
  },
  {
    id: 'ege-inf-4-fano',
    exam: 'ege',
    subject: 'informatics',
    kimNumber: 4,
    fipiCode: 'ФИПИ ЕГЭ-ИНФ №4 · FANO04',
    fipiUrl: FIPI_SUBJECT_META.informatics.egeCatalogUrl,
    difficulty: 'advanced',
    title: {
      ru: 'Префиксное кодирование по условию Фано',
      mn: 'Фаногийн нөхцөлт префикс кодлол',
      en: 'Prefix-Free Coding (Fano Condition)',
    },
    topic: {
      ru: 'Кодирование и декодирование информации',
      mn: 'Мэдээлэл кодлол ба декодлол',
      en: 'Huffman & Binary Trees',
    },
    statement: {
      ru: 'Для кодирования букв А, Б, В, Г решили использовать неравномерный двоичный код, удовлетворяющий прямому условию Фано (ни одно кодовое слово не является началом другого). Известно, что А = `0`, Б = `10`, В = `110`. Укажите кратчайшее допустимое кодовое слово для буквы Г.',
      mn: 'А, Б, В, Г үсгүүдийг Фаногийн шууд нөхцөл хангах (аль ч код нөгөөгийн эхлэл болохгүй) хоёртын кодоор кодлов: А = `0`, Б = `10`, В = `110`. Г үсгийн хамгийн богино боломжит кодыг бич.',
      en: 'Letters A, B, C, D use a prefix-free binary code where no codeword is a prefix of another. Given A = `0`, B = `10`, C = `110`, find the shortest valid binary codeword for D.',
    },
    formulaHint: {
      ru: 'Постройте двоичное дерево из корня `0` и `1`: ветвь `0` уже занята, `10` занята, `110` занята — осталась единственная свободная вершина на глубине 3!',
      mn: 'Хоёртын модон дээр `0`, `10`, `110` навчууд эзлэгдсэн. Сул үлдсэн цорын ганц богино мөчрийг ол.',
      en: 'On the binary tree, `0`, `10`, and `110` are leaves; only one depth-3 leaf remains open.',
    },
    answerType: 'sequence',
    expectedAnswer: '111',
    solutionSteps: [
      {
        ru: 'Коды длины 1 (`0`, `1`): `0` занят буквой А; ветвь `1` занята префиксами Б и В.',
        mn: '`0` болон `10` эзлэгдсэн.',
        en: '`0` and `10` are already occupied or prefixes.',
      },
      {
        ru: 'Из ветви `11` слово `110` занято буквой В, поэтому кратчайший свободный лист — `111`.',
        mn: '`11` салаанаас `110` нь В үсэгт ногдсон тул үлдсэн хамгийн богино сул код нь `111`.',
        en: 'Since `110` is assigned to C, the only free leaf at depth 3 is `111`.',
      },
    ],
    explanation: {
      ru: 'Если бы потребовались ещё буквы, ветвь `111` пришлось бы дробить дальше, но для последней 4-й буквы Г оставляем сам узел `111` длиной 3 бита.',
      mn: 'Өөр үсэг нэмэх шаардлагагүй тул `111` навчийг бүхлээр нь авна.',
      en: 'Because D is the final letter in the alphabet, we take `111` itself without splitting.',
    },
  },
  {
    id: 'ege-inf-7-image',
    exam: 'ege',
    subject: 'informatics',
    kimNumber: 7,
    fipiCode: 'ФИПИ ЕГЭ-ИНФ №7 · IMG16K',
    fipiUrl: FIPI_SUBJECT_META.informatics.egeCatalogUrl,
    difficulty: 'base',
    title: {
      ru: 'Объём растрового изображения',
      mn: 'Растр зургийн файлын хэмжээ',
      en: 'Uncompressed Raster Image Size',
    },
    topic: {
      ru: 'Кодирование графической информации',
      mn: 'График мэдээллийн багтаамж',
      en: 'Bitmap Depth & Memory Size',
    },
    statement: {
      ru: 'Какой минимальный объём памяти (в Кбайт) нужно зарезервировать, чтобы можно было сохранить любое растровое изображение размером $1024 \\times 512$ пикселей при условии, что в изображении могут использоваться $65\\,536$ различных цветов (без сжатия)? ($1\\text{ Кбайт} = 1024\\text{ байта}$).',
      mn: '$1024 \\times 512$ цэгтэй, $65\\,536$ өнгөтэй растр зургийг шахалтгүй хадгалахад хамгийн багадаа хэдэн Кбайт санах ой шаардагдах вэ?',
      en: 'Find the minimum memory (in KB, where $1\\text{ KB} = 1024\\text{ B}$) needed to store an uncompressed $1024 \\times 512$ pixel image with $65\\,536$ colors.',
    },
    formulaHint: {
      ru: '$N = 2^i \\Rightarrow 65\\,536 = 2^{16} \\Rightarrow i = 16\\text{ бит} = 2\\text{ байта}$ на пиксель.',
      mn: '$65\\,536 = 2^{16}$ тул 1 пиксел = $16\\text{ бит} = 2\\text{ байт}$.',
      en: '$65\\,536 = 2^{16}$, so each pixel needs $16\\text{ bits} = 2\\text{ bytes}$.',
    },
    answerType: 'numeric',
    expectedAnswer: '1024',
    numericTolerance: 0.001,
    unit: { ru: 'Кбайт', mn: 'Кбайт', en: 'KB' },
    solutionSteps: [
      {
        ru: 'Глубина цвета: $65\\,536 = 2^{16} \\Rightarrow 16\\text{ бит} = 2\\text{ байта}$ на один пиксель.',
        mn: 'Нэг пикселийн хэмжээ: $16\\text{ бит} = 2\\text{ байт}$.',
        en: 'Color depth: $16\\text{ bits} = 2\\text{ bytes}$ per pixel.',
      },
      {
        ru: 'Объём в Кбайтах: $\\dfrac{1024 \\cdot 512 \\cdot 2\\text{ байт}}{1024} = 512 \\cdot 2 = 1024\\text{ Кбайт}$.',
        mn: 'Нийт хэмжээ: $\\dfrac{1024 \\cdot 512 \\cdot 2}{1024} = 1024\\text{ Кбайт}$.',
        en: 'Size in KB: $\\dfrac{1024 \\cdot 512 \\cdot 2}{1024} = 1024\\text{ KB}$.',
      },
    ],
    explanation: {
      ru: 'Удобнее сначала делить на 1024, а потом умножать оставшиеся множители — степени двойки сокращаются в уме.',
      mn: 'Эхлээд 1024-өөр хураавал тооцоо маш хялбар болно.',
      en: 'Cancel 1024 right away instead of multiplying huge numbers first.',
    },
  },
  {
    id: 'ege-inf-11-password',
    exam: 'ege',
    subject: 'informatics',
    kimNumber: 11,
    fipiCode: 'ФИПИ ЕГЭ-ИНФ №11 · PWD200',
    fipiUrl: FIPI_SUBJECT_META.informatics.egeCatalogUrl,
    difficulty: 'advanced',
    title: {
      ru: 'Объём памяти для хранения паролей',
      mn: 'Нууц үг хадгалах санах ойн хэмжээ',
      en: 'Password Record Storage Calculation',
    },
    topic: {
      ru: 'Вычисление информационного объёма',
      mn: 'Мэдээллийн эзэлхүүн тооцох',
      en: 'Bitwise Padding & Record Sizing',
    },
    statement: {
      ru: 'При регистрации в системе каждому пользователю выдаётся пароль из $12$ символов, составленный только из $32$-символьного алфавита. Каждый символ кодируется минимально возможным одинаковым числом бит, а каждый пароль целиком занимает минимальное возможное ЦЕЛОЕ число байт. Сколько байт потребуется для хранения паролей $25$ пользователей?',
      mn: 'Хэрэглэгч бүрийн нууц үг нь $32$ тэмдэгттэй цагаан толгойноос зохиосон $12$ тэмдэгтээс тогтоно. Нууц үг бүрийг хамгийн бага БҮХЭЛ тооны байтад хадгалдаг бол $25$ хэрэглэгчийн нууц үгэнд нийт хэдэн байт хэрэгтэй вэ?',
      en: 'Each user password is $12$ characters from a $32$-symbol alphabet, bit-packed into the minimum WHOLE number of bytes per password. How many bytes are needed to store $25$ passwords?',
    },
    formulaHint: {
      ru: '$32 = 2^5 \\Rightarrow 5$ бит на символ; $12 \\cdot 5 = 60$ бит — округлите вверх до целого числа байт ($\\lceil 60/8 \\rceil$).',
      mn: '$32 = 2^5 \\Rightarrow$ 1 тэмдэгт $5$ бит; $60\\text{ битийг}$ дээш бүхэл байт болгож тоймлоно ($8\\text{ байт}$).',
      en: '$32 = 2^5 \\Rightarrow 5$ bits/char; $60\\text{ bits}$ rounds up to $8\\text{ bytes}$ per password.',
    },
    answerType: 'numeric',
    expectedAnswer: '200',
    numericTolerance: 0.001,
    unit: { ru: 'байт', mn: 'байт', en: 'bytes' },
    solutionSteps: [
      {
        ru: 'На один символ нужно $\\log_2 32 = 5$ бит. На $12$ символов: $12 \\cdot 5 = 60$ бит.',
        mn: 'Нэг нууц үгэнд $12 \\cdot 5 = 60$ бит шаардлагатай.',
        en: 'Bits per password: $12 \\cdot 5 = 60$ bits.',
      },
      {
        ru: 'Так как $7$ байт $= 56$ бит (мало), берём $8$ байт $= 64$ бита на пароль. Для $25$ пользователей: $25 \\cdot 8 = 200$ байт.',
        mn: '$7$ байт ($56$ бит) хүрэхгүй тул $8$ байт авна. Нийт: $25 \\cdot 8 = 200$ байт.',
        en: '7 bytes (56 bits) is too small, so each password uses 8 bytes. $25 \\cdot 8 = 200$ bytes.',
      },
    ],
    explanation: {
      ru: 'Не округляйте 60 бит до 7.5 байт — по условию ФИПИ №11 байты всегда целые и округляются строго ВВЕРХ.',
      mn: 'Байтын тоог заавал дээш нь бүхэл болгож тоймлох ёстой.',
      en: 'Always round byte counts UP (ceiling), never down.',
    },
  },
  {
    id: 'oge-bio-2-mitochondria',
    exam: 'oge',
    subject: 'biology',
    kimNumber: 2,
    fipiCode: 'ФИПИ ОГЭ-БИО №2 · ATP2M9',
    fipiUrl: FIPI_SUBJECT_META.biology.ogeCatalogUrl,
    difficulty: 'base',
    title: {
      ru: 'Органоиды клетки и синтез АТФ',
      mn: 'Эсийн эрхтэнцэр ба АТФ-ийн нийлэгжил',
      en: 'Cellular Respiration & ATP Organelle',
    },
    topic: {
      ru: 'Цитология · Строение эукариотической клетки',
      mn: 'Эсийн биологи · Эукариот эсийн бүтэц',
      en: 'Cell Biology · Organelles',
    },
    statement: {
      ru: 'В каком органоиде эукариотической клетки происходит кислородный этап энергетического обмена с основным синтезом молекул АТФ?',
      mn: 'Эукариот эсийн аль эрхтэнцэрт хүчилтөрөгчтэй амьсгалын шат явагдаж, их хэмжээний АТФ нийлэгждэг вэ?',
      en: 'Which organelle in a eukaryotic cell performs aerobic cellular respiration and produces the bulk of cellular ATP?',
    },
    formulaHint: {
      ru: 'Двумембранный органоид с кристами на внутренней мембране.',
      mn: 'Дотор мембрандаа крист (хуниас) бүхий хоёр мембрант эрхтэнцэр.',
      en: 'A double-membrane organelle with folded inner cristae.',
    },
    answerType: 'choice',
    choices: [
      { id: '1', label: { ru: 'Митохондрия', mn: 'Митохондри', en: 'Mitochondrion' } },
      { id: '2', label: { ru: 'Рибосома', mn: 'Рибосом', en: 'Ribosome' } },
      { id: '3', label: { ru: 'Аппарат Гольджи', mn: 'Гольджийн аппарат', en: 'Golgi apparatus' } },
      { id: '4', label: { ru: 'Лизосома', mn: 'Лизосом', en: 'Lysosome' } },
    ],
    expectedAnswer: '1',
    solutionSteps: [
      {
        ru: 'Митохондрии окисляют пировиноградную кислоту в цикле Кребса и синтезируют 36 молекул АТФ на одну молекулу глюкозы.',
        mn: 'Митохондри нь хүчилтөрөгчтэй задралаар АТФ нийлэгжүүлдэг эсийн «энергийн станц» юм.',
        en: 'Mitochondria oxidize pyruvate via the Krebs cycle and electron transport to generate ATP.',
      },
      {
        ru: 'Рибосома собирает белки, аппарат Гольджи их упаковывает, а лизосома расщепляет органику.',
        mn: 'Рибосом уураг нийлэгжүүлж, лизосом эсийн доторх хоол боловсруулалтыг гүйцэтгэнэ.',
        en: 'Ribosomes synthesize proteins, Golgi packages them, and lysosomes digest macromolecules.',
      },
    ],
    explanation: {
      ru: 'В разделе клеточных симуляторов можно наблюдать живую работу митохондрий и АТФ в 3D!',
      mn: 'Биологийн 3D симулятороос митохондри ба АТФ-ийн ажиллагааг ажиглаарай.',
      en: 'Inspect live mitochondrial ATP synthesis inside our biology simulations.',
    },
    relatedSectionId: 'simulation-labs',
  },
  {
    id: 'oge-bio-15-heart',
    exam: 'oge',
    subject: 'biology',
    kimNumber: 15,
    fipiCode: 'ФИПИ ОГЭ-БИО №15 · LV2A0R',
    fipiUrl: FIPI_SUBJECT_META.biology.ogeCatalogUrl,
    difficulty: 'base',
    title: {
      ru: 'Большой круг кровообращения человека',
      mn: 'Хүний цусны их эргэлт',
      en: 'Human Systemic Circulation',
    },
    topic: {
      ru: 'Анатомия · Сердечно-сосудистая система',
      mn: 'Анатоми · Зүрх судасны тогтолцоо',
      en: 'Anatomy · Heart Chambers & Aorta',
    },
    statement: {
      ru: 'Из какой камеры сердца человека насыщенная кислородом артериальная кровь выбрасывается в аорту — начало большого круга кровообращения?',
      mn: 'Хүний зүрхний аль тасалгаанаас хүчилтөрөгчөөр баялаг артерийн цус аорт руу шахагдаж цусны их эргэлт эхэлдэг вэ?',
      en: 'From which chamber of the human heart is oxygenated arterial blood pumped into the aorta to begin systemic circulation?',
    },
    formulaHint: {
      ru: 'Артерии отходят от желудочков, а левая половина сердца несёт артериальную кровь.',
      mn: 'Артериуд ховдлоос гардаг бөгөөд зүрхний зүүн талд артерийн цус байдаг.',
      en: 'Ventricles pump blood out into arteries, and the left heart carries oxygenated blood.',
    },
    answerType: 'choice',
    choices: [
      { id: '1', label: { ru: 'Правое предсердие', mn: 'Баруун тосгуур', en: 'Right atrium' } },
      { id: '2', label: { ru: 'Левый желудочек', mn: 'Зүүн ховдол', en: 'Left ventricle' } },
      { id: '3', label: { ru: 'Правый желудочек', mn: 'Баруун ховдол', en: 'Right ventricle' } },
      { id: '4', label: { ru: 'Левое предсердие', mn: 'Зүүн тосгуур', en: 'Left atrium' } },
    ],
    expectedAnswer: '2',
    solutionSteps: [
      {
        ru: 'Большой круг кровообращения начинается в левом желудочке (самая толстая мышечная стенка) и выталкивает кровь в аорту.',
        mn: 'Цусны их эргэлт зүүн ховдлоос аорт руу гарах үед эхэлнэ.',
        en: 'Systemic circulation starts when the muscular left ventricle ejects blood into the aorta.',
      },
      {
        ru: 'Заканчивается большой круг в правом предсердии, куда возвращается венозная кровь по полым венам.',
        mn: 'Хөндий венээр венийн цус баруун тосгуурт ирснээр их эргэлт дуусана.',
        en: 'Deoxygenated blood returns via the venae cavae to the right atrium.',
      },
    ],
    explanation: {
      ru: 'Правый желудочек начинает малый (лёгочный) круг кровообращения, а левый желудочек — большой (системный).',
      mn: 'Баруун ховдлоос бага эргэлт, зүүн ховдлоос их эргэлт эхэлдгийг ялгаж тогтоогоорой.',
      en: 'Right ventricle drives the pulmonary circuit; left ventricle drives the systemic circuit.',
    },
  },
  {
    id: 'oge-bio-19-lindeman',
    exam: 'oge',
    subject: 'biology',
    kimNumber: 19,
    fipiCode: 'ФИПИ ОГЭ-БИО №19 · ECO10P',
    fipiUrl: FIPI_SUBJECT_META.biology.ogeCatalogUrl,
    difficulty: 'advanced',
    title: {
      ru: 'Экологическая пирамида и правило 10% Линдемана',
      mn: 'Экологийн суварга ба 10%-ийн дүрэм',
      en: 'Trophic Pyramid & Lindeman’s 10% Rule',
    },
    topic: {
      ru: 'Экология · Пищевые цепи',
      mn: 'Экологи · Идэш тэжээлийн хэлхээ',
      en: 'Ecology · Energy Transfer',
    },
    statement: {
      ru: 'В пищевой цепи: фитопланктон $\\to$ зоопланктон $\\to$ сельдь $\\to$ тюлень. На уровне фитопланктона накоплено $10\\,000\\text{ кДж}$ энергии. Сколько кДж энергии перейдёт на уровень тюленя по правилу $10\\%$ Линдемана?',
      mn: 'Идэш тэжээлийн хэлхээ: фитопланктон $\\to$ зоопланктон $\\to$ май загас $\\to$ далайн хав. Фитопланктонд $10\\,000\\text{ кЖ}$ энерги хуримтлагдсан бол $10\\%$-ийн дүрмээр далайн хавын түвшинд хэдэн кЖ энерги шилжих вэ?',
      en: 'In the food chain phytoplankton $\\to$ zooplankton $\\to$ herring $\\to$ seal, phytoplankton holds $10\\,000\\text{ kJ}$ of energy. By Lindeman’s $10\\%$ rule, how many kJ reach the seal?',
    },
    formulaHint: {
      ru: 'При переходе на КАЖДЫЙ следующий трофический уровень сохраняется $10\\%$ (деление на $10$).',
      mn: 'Дараагийн шат бүр рүү $10\\%$ (буюу $0.1$ дахин) шилжинэ.',
      en: 'Multiply by $0.1$ for each trophic step.',
    },
    answerType: 'numeric',
    expectedAnswer: '10',
    numericTolerance: 0.01,
    unit: { ru: 'кДж', mn: 'кЖ', en: 'kJ' },
    solutionSteps: [
      {
        ru: 'Фитопланктон ($10\\,000$) $\\to$ зоопланктон ($1000\\text{ кДж}$).',
        mn: 'Зоопланктонд: $10\\,000 \\cdot 0.1 = 1000\\text{ кЖ}$.',
        en: 'Zooplankton receives $1000\\text{ kJ}$.',
      },
      {
        ru: 'Сельдь ($100\\text{ кДж}$) $\\to$ тюлень ($100 \\cdot 0.1 = 10\\text{ кДж}$).',
        mn: 'Май загасанд $100\\text{ кЖ}$, далайн хавд $10\\text{ кЖ}$ очно.',
        en: 'Herring receives $100\\text{ kJ}$; seal receives $10\\text{ kJ}$.',
      },
    ],
    explanation: {
      ru: 'Частая ошибка — считать звенья неправильно (4 организма = 3 перехода между ними, поэтому делим на $10^3 = 1000$, а не на $10^4$).',
      mn: '4 амьтны хооронд 3 шилжилт бий тул $10^3 = 1000$-д хуваана.',
      en: 'Count energy transfers (arrows) rather than organisms: 4 organisms means 3 arrows ($0.1^3$).',
    },
  },
  {
    id: 'oge-bio-24-heartrate',
    exam: 'oge',
    subject: 'biology',
    kimNumber: 24,
    fipiCode: 'ФИПИ ОГЭ-БИО №24 · HR75PM',
    fipiUrl: FIPI_SUBJECT_META.biology.ogeCatalogUrl,
    difficulty: 'base',
    title: {
      ru: 'Сердечный цикл и частота пульса',
      mn: 'Зүрхний мөчлөг ба судасны цохилт',
      en: 'Cardiac Cycle & Heart Rate',
    },
    topic: {
      ru: 'Физиология человека · Сердечный цикл',
      mn: 'Хүний физиологи · Зүрхний мөчлөг',
      en: 'Human Physiology · Cardiac Cycle',
    },
    statement: {
      ru: 'В покое один сердечный цикл (систола предсердий $0.1\\text{ с}$, систола желудочков $0.3\\text{ с}$, общая диастола $0.4\\text{ с}$) длится $0.8\\text{ с}$. Сколько сокращений сделает сердце за $1\\text{ минуту}$?',
      mn: 'Зүрхний нэг мөчлөг (тосгуурын систол $0.1\\text{ с}$, ховдлын систол $0.3\\text{ с}$, ерөнхий амралт $0.4\\text{ с}$) нийт $0.8\\text{ с}$ үргэлжилнэ. $1\\text{ минутад}$ зүрх хэдэн удаа цохилох вэ?',
      en: 'One cardiac cycle (atrial systole $0.1\\text{ s}$, ventricular systole $0.3\\text{ s}$, diastole $0.4\\text{ s}$) lasts $0.8\\text{ s}$. How many beats occur in $1\\text{ minute}$?',
    },
    formulaHint: {
      ru: 'Переведите $1\\text{ минуту}$ в секунды ($60\\text{ с}$) и разделите на длительность одного цикла $0.8\\text{ с}$.',
      mn: '$60\\text{ секундийг}$ нэг мөчлөгийн хугацаа $0.8\\text{ с}$-д хуваана.',
      en: 'Divide $60\\text{ s}$ by the $0.8\\text{ s}$ cycle period.',
    },
    answerType: 'numeric',
    expectedAnswer: '75',
    numericTolerance: 0.1,
    unit: { ru: 'уд/мин', mn: 'цох/мин', en: 'bpm' },
    solutionSteps: [
      {
        ru: 'Продолжительность цикла: $0.1 + 0.3 + 0.4 = 0.8\\text{ с}$.',
        mn: 'Мөчлөгийн хугацаа: $0.8\\text{ с}$.',
        en: 'Cycle duration: $0.8\\text{ s}$.',
      },
      {
        ru: 'Частота сердечных сокращений: $\\text{ЧСС} = \\dfrac{60}{0.8} = 75\\text{ уд/мин}$.',
        mn: 'Цохилтын тоо: $60 / 0.8 = 75\\text{ удаа/мин}$.',
        en: 'Heart rate: $60 / 0.8 = 75\\text{ bpm}$.',
      },
    ],
    explanation: {
      ru: 'Если длительность цикла сократить (например при нагрузке до $0.5\\text{ с}$), пульс вырастает до $120\\text{ уд/мин}$.',
      mn: 'Ачааллын үед мөчлөгийн хугацаа богиносох тул судасны цохилт хурдасдаг.',
      en: 'During exercise, diastole shortens so heart rate increases.',
    },
  },
  {
    id: 'ege-bio-3-translation',
    exam: 'ege',
    subject: 'biology',
    kimNumber: 3,
    fipiCode: 'ФИПИ ЕГЭ-БИО №3 · RNA120',
    fipiUrl: FIPI_SUBJECT_META.biology.egeCatalogUrl,
    difficulty: 'base',
    title: {
      ru: 'Триплетность кода и длина полипептида',
      mn: 'Генетик кодын триплет шинж',
      en: 'mRNA Triplets & Amino Acid Count',
    },
    topic: {
      ru: 'Молекулярная биология · Биосинтез белка',
      mn: 'Молекул биологи · Уургийн бионийлэгжил',
      en: 'Translation · Triplet Genetic Code',
    },
    statement: {
      ru: 'Кодирующий участок молекулы иРНК состоит из $120$ нуклеотидов. Сколько аминокислот входит в синтезируемый с этого участка фрагмент белка (стоп-кодон не учитывать)?',
      mn: 'мРНХ молекулын кодлогч хэсэг $120$ нуклеотидээс тогтоно. Энэ хэсгээс нийлэгжих уургийн гинж хэдэн амин хүчлээс тогтох вэ?',
      en: 'A coding mRNA segment contains $120$ nucleotides. How many amino acids does it encode (ignoring stop codons)?',
    },
    formulaHint: {
      ru: 'Каждая аминокислота шифруется одним кодоном (триплетом) из $3$ нуклеотидов.',
      mn: 'Нэг амин хүчлийг $3$ нуклеотид буюу 1 кодон (триплет) кодлодог.',
      en: 'Each amino acid is encoded by 1 triplet codon of $3$ nucleotides.',
    },
    answerType: 'numeric',
    expectedAnswer: '40',
    numericTolerance: 0.001,
    solutionSteps: [
      {
        ru: 'По свойству триплетности генетического кода $1$ аминокислота $= 3$ нуклеотида иРНК.',
        mn: 'Триплет шинжээр 1 амин хүчил = 3 нуклеотид.',
        en: 'By the triplet genetic code, 1 amino acid = 3 mRNA nucleotides.',
      },
      {
        ru: 'Число аминокислот: $\\dfrac{120}{3} = 40$.',
        mn: 'Амин хүчлийн тоо: $120 / 3 = 40$.',
        en: 'Amino acid count: $120 / 3 = 40$.',
      },
    ],
    explanation: {
      ru: 'Внимательно смотрите, что дано в ЕГЭ №3: если дана ДВУЦЕПОЧЕЧНАЯ ДНК из 120 нуклеотидов, то в одной матричной цепи их 60, а аминокислот — 20.',
      mn: 'Хэрэв хоёр гинжит ДНХ өгөгдвөл эхлээд 2-т хувааж ганц гинжний нуклеотидийг олдог гэдгийг анхаараарай.',
      en: 'Note carefully whether the problem gives mRNA nucleotides (÷3) or total double-stranded DNA nucleotides (÷6).',
    },
  },
  {
    id: 'ege-bio-6-photosynth',
    exam: 'ege',
    subject: 'biology',
    kimNumber: 6,
    fipiCode: 'ФИПИ ЕГЭ-БИО №6 · ELO22D',
    fipiUrl: FIPI_SUBJECT_META.biology.egeCatalogUrl,
    difficulty: 'advanced',
    title: {
      ru: 'Эксперимент с элодеей: интенсивность фотосинтеза',
      mn: 'Элодей ургамлын туршилт: фотосинтезийн эрчим',
      en: 'Elodea Light Intensity Experiment',
    },
    topic: {
      ru: 'Физиология растений · Фотосинтез',
      mn: 'Ургамлын физиологи · Фотосинтез',
      en: 'Plant Physiology · Photosynthesis',
    },
    statement: {
      ru: 'Экспериментатор освещал аквариум с веткой элодеи настольной лампой, а затем отодвинул лампу ВДВОЕ дальше от сосуда. Как изменились: 1) интенсивность световой фазы фотосинтеза; 2) скорость выделения пузырьков кислорода $\\text{O}_2$? Выберите код для каждой величины (1 — увеличилась, 2 — уменьшилась, 3 — не изменилась) и запишите 2 цифры слитно.',
      mn: 'Туршигч элодей ургамалтай савнаас гэрлийг ХОЁР ДАХИН холдуулав. Дараах хэмжигдэхүүнүүд хэрхэн өөрчлөгдөх вэ: 1) гэрлийн шатны фотосинтезийн эрчим; 2) хүчилтөрөгчийн $\\text{O}_2$ ялгаралтын хурд? (1 — өснө, 2 — буурна, 3 — өөрчлөгдөхгүй, 2 цифрийг нийлүүлж бич.)',
      en: 'A researcher moves a lamp TWICE as far away from a submerged Elodea sprig. How do (1) light-dependent photosynthesis rate and (2) $\\text{O}_2$ bubble evolution change? (1 = increased, 2 = decreased, 3 = unchanged; enter 2 digits together.)',
    },
    formulaHint: {
      ru: 'Кислород является побочным продуктом фотолиза воды именно в СВЕТОВОЙ фазе фотосинтеза.',
      mn: 'Хүчилтөрөгч нь фотосинтезийн гэрлийн шатанд усны фотолизоор үүсдэг.',
      en: 'Oxygen comes from water photolysis during the light-dependent phase.',
    },
    answerType: 'sequence',
    expectedAnswer: '22',
    solutionSteps: [
      {
        ru: 'При удалении источника освещённость падает (обратно квадрату расстояния), поэтому интенсивность фотосинтеза уменьшается (цифра 2).',
        mn: 'Гэрэл холдоход гэрэлтүүлэг буурч фотосинтезийн эрчим багасна (2).',
        en: 'Moving the lamp away reduces irradiance, lowering photosynthesis rate (2).',
      },
      {
        ru: 'Фотолиз воды замедляется, значит и выделение кислорода $\\text{O}_2$ уменьшается (цифра 2). Ответ: 22.',
        mn: 'Усны фотолиз удааширч $\\text{O}_2$ ялгаралт мөн багасна (2). Хариу: 22.',
        en: 'Slower photolysis reduces $\\text{O}_2$ bubble release (2). Result: 22.',
      },
    ],
    explanation: {
      ru: 'В КИМ ЕГЭ №6/2 экспериментальные пары нужно оценивать строго по биологическому эксперименту при прочих равных условиях.',
      mn: 'Туршилтын бусад нөхцөлийг тогтмол гэж үзээд гэрлийн нөлөөг шууд тооцно.',
      en: 'Hold all other variables constant and evaluate the direct effect of light irradiance.',
    },
  },
  {
    id: 'ege-bio-15-pulmonary',
    exam: 'ege',
    subject: 'biology',
    kimNumber: 15,
    fipiCode: 'ФИПИ ЕГЭ-БИО №15 · PUL241',
    fipiUrl: FIPI_SUBJECT_META.biology.egeCatalogUrl,
    difficulty: 'high',
    title: {
      ru: 'Последовательность малого круга кровообращения',
      mn: 'Цусны бага эргэлтийн дараалал',
      en: 'Pulmonary Circulation Sequence',
    },
    topic: {
      ru: 'Анатомия · Малый круг кровообращения',
      mn: 'Анатоми · Цусны бага эргэлт',
      en: 'Anatomy · Pulmonary Circuit Order',
    },
    statement: {
      ru: 'Установите правильную последовательность движения крови по малому кругу кровообращения (запишите 5 цифр без пробелов): 1) капилляры альвеол лёгких  2) правый желудочек  3) лёгочные вены  4) лёгочный ствол (лёгочная артерия)  5) левое предсердие.',
      mn: 'Цусны бага эргэлтийн дарааллыг зөв тогтоо (5 цифрийг нийлүүлж бич): 1) уушгины цулцангийн хялгасан судас  2) баруун ховдол  3) уушгины вен  4) уушгины артери  5) зүүн тосгуур.',
      en: 'Order the path of blood through the pulmonary circuit (enter 5 digits together): 1) alveolar capillaries, 2) right ventricle, 3) pulmonary veins, 4) pulmonary artery, 5) left atrium.',
    },
    formulaHint: {
      ru: 'Начинается малый круг в правом желудочке (2), а заканчивается в левом предсердии (5).',
      mn: 'Баруун ховдлоос (2) эхэлж, зүүн тосгуурт (5) төгсөнө.',
      en: 'Starts at the right ventricle (2) and returns to the left atrium (5).',
    },
    answerType: 'sequence',
    expectedAnswer: '24135',
    solutionSteps: [
      {
        ru: '2) Правый желудочек выталкивает венозную кровь в 4) лёгочный ствол (лёгочную артерию).',
        mn: '2) Баруун ховдлоос венийн цус 4) уушгины артери руу орно.',
        en: '2) Right ventricle pumps deoxygenated blood into 4) pulmonary artery.',
      },
      {
        ru: 'В 1) капиллярах альвеол кровь насыщается кислородом и по 3) лёгочным венам возвращается в 5) левое предсердие. Последовательность: 24135.',
        mn: '1) Цулцангийн хялгасан судсанд хийн солилцоо болж, 3) уушгины венээр 5) зүүн тосгуурт ирнэ. Дараалал: 24135.',
        en: 'Gas exchange occurs in 1) alveolar capillaries, returning via 3) pulmonary veins to 5) left atrium: 24135.',
      },
    ],
    explanation: {
      ru: 'Помните исключение: лёгочная АРТЕРИЯ несёт венозную кровь, а лёгочные ВЕНЫ несут артериальную кровь!',
      mn: 'Уушгины АРТЕРИ венийн цус, уушгины ВЕН артерийн цус тээвэрлэдэг онцгой тохиолдлыг бүү март.',
      en: 'Remember the anatomical rule: arteries leave the heart, veins return to it, regardless of oxygenation.',
    },
  },
];

export function evaluateFipiAnswer(
  task: FipiExamTask,
  rawInput: string
): { isCorrect: boolean; normalizedUser: string; normalizedExpected: string } {
  const clean = rawInput.trim().replace(/\s+/g, '');
  if (task.answerType === 'numeric') {
    const userNum = Number(clean.replace(',', '.'));
    const expNum = Number(task.expectedAnswer.replace(',', '.'));
    const tol = task.numericTolerance ?? 0.01;
    const isCorrect =
      clean.length > 0 && Number.isFinite(userNum) && Number.isFinite(expNum) && Math.abs(userNum - expNum) <= tol;
    return {
      isCorrect,
      normalizedUser: clean,
      normalizedExpected: task.expectedAnswer,
    };
  }
  const normalizedUser = clean.toUpperCase();
  const normalizedExpected = task.expectedAnswer.trim().replace(/\s+/g, '').toUpperCase();
  return {
    isCorrect: normalizedUser.length > 0 && normalizedUser === normalizedExpected,
    normalizedUser,
    normalizedExpected,
  };
}

export function getLocalizedFipiSubjectLabel(subject: FipiSubjectId, lang: Language): string {
  return FIPI_SUBJECT_META[subject].label[lang];
}

export interface FipiLab3dPreset {
  token: number;
  dockTab: 'physics' | 'chemistry' | 'optics_electro';
  cameraPreset: 'overview' | 'optics' | 'physics' | 'chemistry' | 'electro';
  massKg?: number;
  stiffness1?: number;
  gravityPlanet?: 'earth' | 'moon' | 'mars';
  voltageV?: number;
  resistanceOhms?: number;
  circuitClosed?: boolean;
  glassMaterial?: 'water' | 'crown' | 'flint' | 'diamond';
  chemExperiment?: 'titration' | 'carbonate_gas' | 'copper_complex';
  selectedMedium?: 'water' | 'hcl' | 'cuso4' | 'air_flame' | 'naoh';
  elementSymbol?: string;
  temperatureC?: number;
}

export function getFipiLab3dPreset(task: FipiExamTask): FipiLab3dPreset | null {
  if (task.relatedSectionId !== 'lab-3d') return null;
  const token = Date.now();
  switch (task.id) {
    case 'oge-phys-hooke-dynamo':
      return {
        token,
        dockTab: 'physics',
        cameraPreset: 'physics',
        massKg: 0.4,
        stiffness1: 50,
        gravityPlanet: 'earth',
      };
    case 'oge-phys-ohm-power':
    case 'oge-phys-14-oersted':
      return {
        token,
        dockTab: 'optics_electro',
        cameraPreset: 'electro',
        voltageV: 12,
        resistanceOhms: 8,
        circuitClosed: true,
      };
    case 'ege-phys-15-optics':
      return {
        token,
        dockTab: 'optics_electro',
        cameraPreset: 'optics',
        glassMaterial: 'flint',
      };
    case 'ege-phys-22-nuclear':
      return {
        token,
        dockTab: 'physics',
        cameraPreset: 'overview',
      };
    case 'oge-phys-4-archimedes':
      return {
        token,
        dockTab: 'physics',
        cameraPreset: 'physics',
        massKg: 0.5,
        stiffness1: 50,
      };
    case 'oge-phys-8-heat':
      return {
        token,
        dockTab: 'chemistry',
        cameraPreset: 'chemistry',
        temperatureC: 70,
      };
    case 'oge-chem-19-solution':
      return {
        token,
        dockTab: 'chemistry',
        cameraPreset: 'chemistry',
        chemExperiment: 'copper_complex',
        selectedMedium: 'cuso4',
        elementSymbol: 'Fe',
      };
    case 'oge-chem-12-qualitative':
      return {
        token,
        dockTab: 'chemistry',
        cameraPreset: 'chemistry',
        chemExperiment: 'carbonate_gas',
        selectedMedium: 'hcl',
      };
    case 'ege-chem-21-hydrolysis':
      return {
        token,
        dockTab: 'chemistry',
        cameraPreset: 'chemistry',
        chemExperiment: 'titration',
      };
    default:
      return {
        token,
        dockTab: 'physics',
        cameraPreset: 'overview',
      };
  }
}

const PARAMETRIC_TASK_IDS = new Set([
  'oge-math-8-powers',
  'oge-math-10-prob',
  'oge-math-12-formula',
  'oge-math-15-geom',
  'oge-math-20-eq',
  'ege-math-5-prob',
  'ege-math-6-log',
  'ege-math-8-deriv',
  'ege-math-10-boat',
  'ege-math-12-extremum',
  'oge-phys-hooke-dynamo',
  'oge-phys-ohm-power',
  'oge-phys-4-archimedes',
  'oge-phys-8-heat',
  'ege-phys-2-pendulum',
  'ege-phys-9-mkt',
  'ege-phys-15-optics',
  'ege-phys-20-photoeffect',
  'ege-phys-22-nuclear',
  'oge-chem-18-mass-frac',
  'oge-chem-19-solution',
  'oge-chem-20-coeffs',
  'ege-chem-23-equilibrium',
  'ege-chem-26-dilution',
  'ege-chem-27-thermo',
  'oge-inf-1-encoding',
  'oge-inf-3-logic',
  'oge-inf-5-executor',
  'oge-inf-9-paths',
  'oge-inf-10-binary',
  'ege-inf-7-image',
  'ege-inf-8-comb',
  'ege-inf-11-password',
  'ege-inf-13-ip',
  'oge-bio-mitosis',
  'oge-bio-19-lindeman',
  'oge-bio-24-heartrate',
  'ege-bio-3-atp',
  'ege-bio-3-translation',
  'ege-bio-4-genetics',
]);

export function supportsParametricFipiVariant(taskId: string): boolean {
  return PARAMETRIC_TASK_IDS.has(taskId);
}

function pickFrom<T>(arr: readonly T[], rng: () => number, currentVal?: T): T {
  if (arr.length <= 1) return arr[0];
  let chosen = arr[Math.floor(rng() * arr.length)];
  if (currentVal !== undefined && arr.length > 1 && chosen === currentVal) {
    const idx = arr.indexOf(chosen);
    chosen = arr[(idx + 1 + Math.floor(rng() * (arr.length - 1))) % arr.length];
  }
  return chosen;
}

export function generateFreshFipiTask(
  baseTask: FipiExamTask,
  variantNumber = 2,
  rng: () => number = Math.random
): FipiExamTask {
  const cleanCode = baseTask.fipiCode.replace(/\s*·\s*Вар\.\s*#\d+$/, '');
  const taggedCode = `${cleanCode} · Вар. #${variantNumber}`;
  const clone = (patch: Partial<FipiExamTask>): FipiExamTask => ({
    ...baseTask,
    fipiCode: taggedCode,
    ...patch,
  });

  switch (baseTask.id) {
    case 'oge-math-8-powers': {
      const a = pickFrom([2, 3, 4, 5, 6] as const, rng);
      const exp = pickFrom([2, 3] as const, rng);
      const p = 12 + Math.floor(rng() * 8);
      const qNeg = 2 + Math.floor(rng() * 4);
      const top = p - qNeg;
      const denom = top - exp;
      const ans = a ** exp;
      return clone({
        statement: {
          ru: `Найдите значение выражения $\\dfrac{a^{${p}} \\cdot a^{-${qNeg}}}{a^{${denom}}}$ при $a = ${a}$.`,
          mn: `$a = ${a}$ үед $\\dfrac{a^{${p}} \\cdot a^{-${qNeg}}}{a^{${denom}}}$ илэрхийллийн утгыг ол.`,
          en: `Evaluate $\\dfrac{a^{${p}} \\cdot a^{-${qNeg}}}{a^{${denom}}}$ at $a = ${a}$.`,
        },
        expectedAnswer: String(ans),
        solutionSteps: [
          {
            ru: `Упростим числитель: $a^{${p}} \\cdot a^{-${qNeg}} = a^{${top}}$.`,
            mn: `Хүртвэрийг хялбарчилъя: $a^{${p}} \\cdot a^{-${qNeg}} = a^{${top}}$.`,
            en: `Combine numerator powers: $a^{${p} - ${qNeg}} = a^{${top}}$.`,
          },
          {
            ru: `Разделим на знаменатель: $\\dfrac{a^{${top}}}{a^{${denom}}} = a^{${exp}}$.`,
            mn: `Хуваая: $\\dfrac{a^{${top}}}{a^{${denom}}} = a^{${exp}}$.`,
            en: `Divide by denominator: $a^{${top} - ${denom}} = a^{${exp}}$.`,
          },
          {
            ru: `Подставим $a = ${a}$: $${a}^{${exp}} = ${ans}$.`,
            mn: '$a$-г орлуулбал: ' + `$${a}^{${exp}} = ${ans}$.`,
            en: `Substitute $a = ${a}$: $${a}^{${exp}} = ${ans}$.`,
          },
        ],
      });
    }

    case 'oge-math-10-prob': {
      const cfg = pickFrom(
        [
          { total: 20, b: 7, y: 6, g: 7, ans: '0.3' },
          { total: 25, b: 10, y: 5, g: 10, ans: '0.2' },
          { total: 25, b: 9, y: 6, g: 10, ans: '0.24' },
          { total: 40, b: 18, y: 6, g: 16, ans: '0.15' },
          { total: 50, b: 22, y: 9, g: 19, ans: '0.18' },
        ] as const,
        rng
      );
      return clone({
        statement: {
          ru: `В фирме такси свободно ${cfg.total} машин: ${cfg.b} чёрных, ${cfg.y} жёлтых и ${cfg.g} зелёных. По вызову выехала одна случайная машина. Найдите вероятность того, что к заказчику приедет жёлтое такси.`,
          mn: `Таксины компанид ${cfg.total} машин чөлөөтэй байна: ${cfg.b} хар, ${cfg.y} шар, ${cfg.g} ногоон. Санамсаргүй 1 машин гарлаа. Шар такси ирэх магадлалыг ол.`,
          en: `A fleet has ${cfg.total} available taxis: ${cfg.b} black, ${cfg.y} yellow, and ${cfg.g} green. One random car takes the order. Find the probability it is yellow.`,
        },
        expectedAnswer: cfg.ans,
        solutionSteps: [
          {
            ru: `Всего машин $n = ${cfg.b} + ${cfg.y} + ${cfg.g} = ${cfg.total}$.`,
            mn: `Нийт машин $n = ${cfg.total}$.`,
            en: `Total outcomes $n = ${cfg.total}$.`,
          },
          {
            ru: `Жёлтых машин $m = ${cfg.y}$, значит $P = \\dfrac{${cfg.y}}{${cfg.total}} = ${cfg.ans}$.`,
            mn: `Шар машин $m = ${cfg.y}$, тиймээс $P = \\dfrac{${cfg.y}}{${cfg.total}} = ${cfg.ans}$.`,
            en: `Favorable yellow cars $m = ${cfg.y}$, so $P = \\dfrac{${cfg.y}}{${cfg.total}} = ${cfg.ans}$.`,
          },
        ],
      });
    }

    case 'oge-math-12-formula': {
      const cfg = pickFrom(
        [
          { w: 4, r: 1.5, ans: '24' },
          { w: 5, r: 0.4, ans: '10' },
          { w: 6, r: 0.5, ans: '18' },
          { w: 8, r: 0.25, ans: '16' },
          { w: 10, r: 0.35, ans: '35' },
        ] as const,
        rng
      );
      return clone({
        statement: {
          ru: `Центростремительное ускорение вычисляется по формуле $a = \\omega^2 R$. Найдите $a$ (в $\\text{м/с}^2$), если угловая скорость $\\omega = ${cfg.w}\\text{ с}^{-1}$, а радиус $R = ${cfg.r}\\text{ м}$.`,
          mn: `Төвд тэмүүлэх хурдатгал $a = \\omega^2 R$ томьёогоор олдоно. $\\omega = ${cfg.w}\\text{ с}^{-1}$, $R = ${cfg.r}\\text{ м}$ бол $a$-г $\\text{м/с}^2$-аар ол.`,
          en: `Find centripetal acceleration $a = \\omega^2 R$ (in $\\text{m/s}^2$) when $\\omega = ${cfg.w}\\text{ s}^{-1}$ and $R = ${cfg.r}\\text{ m}$.`,
        },
        formulaHint: {
          ru: `Возведите $\\omega = ${cfg.w}$ в квадрат и умножьте на $R = ${cfg.r}$.`,
          mn: `$\\omega = ${cfg.w}$-г квадрат зэрэг дэвшүүлээд $R = ${cfg.r}$-ээр үржүүл.`,
          en: `Compute $${cfg.w}^2$ first, then multiply by $${cfg.r}$.`,
        },
        expectedAnswer: cfg.ans,
        solutionSteps: [
          {
            ru: `$\\omega^2 = ${cfg.w}^2 = ${cfg.w * cfg.w}\\text{ с}^{-2}$.`,
            mn: `$\\omega^2 = ${cfg.w}^2 = ${cfg.w * cfg.w}$.`,
            en: `$\\omega^2 = ${cfg.w}^2 = ${cfg.w * cfg.w}$.`,
          },
          {
            ru: `$a = ${cfg.w * cfg.w} \\cdot ${cfg.r} = ${cfg.ans}\\text{ м/с}^2$.`,
            mn: `$a = ${cfg.w * cfg.w} \\cdot ${cfg.r} = ${cfg.ans}\\text{ м/с}^2$.`,
            en: `$a = ${cfg.w * cfg.w} \\cdot ${cfg.r} = ${cfg.ans}\\text{ m/s}^2$.`,
          },
        ],
      });
    }

    case 'oge-math-15-geom': {
      const triple = pickFrom(
        [
          { a: 3, b: 4, c: 5 },
          { a: 6, b: 8, c: 10 },
          { a: 8, b: 15, c: 17 },
          { a: 9, b: 12, c: 15 },
          { a: 12, b: 16, c: 20 },
        ] as const,
        rng
      );
      const area = (triple.a * triple.b) / 2;
      return clone({
        statement: {
          ru: `В прямоугольном треугольнике гипотенуза равна $${triple.c}$, а один из катетов равен $${triple.a}$. Найдите площадь этого треугольника.`,
          mn: `Тэгш өнцөгт гурвалжны гипотенуз нь $${triple.c}$, нэг катет нь $${triple.a}$ бол талбайг ол.`,
          en: `A right triangle has hypotenuse $${triple.c}$ and one leg equal to $${triple.a}$. Find its area.`,
        },
        expectedAnswer: String(area),
        solutionSteps: [
          {
            ru: `Второй катет по теореме Пифагора: $b = \\sqrt{${triple.c}^2 - ${triple.a}^2} = \\sqrt{${triple.c * triple.c - triple.a * triple.a}} = ${triple.b}$.`,
            mn: `Пифагорын теоремоор $b = \\sqrt{${triple.c}^2 - ${triple.a}^2} = ${triple.b}$.`,
            en: `Second leg: $b = \\sqrt{${triple.c}^2 - ${triple.a}^2} = ${triple.b}$.`,
          },
          {
            ru: `Площадь: $S = \\dfrac{1}{2} \\cdot ${triple.a} \\cdot ${triple.b} = ${area}$.`,
            mn: `Талбай: $S = \\dfrac{1}{2} \\cdot ${triple.a} \\cdot ${triple.b} = ${area}$.`,
            en: `Area: $S = \\dfrac{1}{2} \\cdot ${triple.a} \\cdot ${triple.b} = ${area}$.`,
          },
        ],
      });
    }

    case 'ege-math-6-log': {
      const cfg = pickFrom(
        [
          { a: 4, b: 11, x: 6 },
          { a: 8, b: 10, x: 4 },
          { a: 2, b: 13, x: 8 },
          { a: 5, b: 16, x: 9 },
        ] as const,
        rng
      );
      return clone({
        statement: {
          ru: `Решите уравнение $\\log_2(${cfg.a} + x) = \\log_2(${cfg.b} - x) + 1$.`,
          mn: `$\\log_2(${cfg.a} + x) = \\log_2(${cfg.b} - x) + 1$ тэгшитгэлийг бод.`,
          en: `Solve $\\log_2(${cfg.a} + x) = \\log_2(${cfg.b} - x) + 1$.`,
        },
        formulaHint: {
          ru: `Замените $1 = \\log_2 2$ и объедините логарифмы справа, затем проверьте ОДЗ.`,
          mn: `$1 = \\log_2 2$ болгон хувиргаад тодорхойлогдох мужийг шалга.`,
          en: `Use $1 = \\log_2 2$, equate arguments, and check positivity.`,
        },
        expectedAnswer: String(cfg.x),
        solutionSteps: [
          {
            ru: `Правая часть равна $\\log_2(2(${cfg.b} - x))$, откуда $${cfg.a} + x = ${2 * cfg.b} - 2x$.`,
            mn: `$${cfg.a} + x = 2(${cfg.b} - x) = ${2 * cfg.b} - 2x$.`,
            en: `Equate arguments: $${cfg.a} + x = ${2 * cfg.b} - 2x$.`,
          },
          {
            ru: `$3x = ${2 * cfg.b - cfg.a} \\Rightarrow x = ${cfg.x}$. Проверка ОДЗ: $${cfg.a + cfg.x} > 0$ и $${cfg.b - cfg.x} > 0$.`,
            mn: `$3x = ${2 * cfg.b - cfg.a} \\Rightarrow x = ${cfg.x}$.`,
            en: `$3x = ${2 * cfg.b - cfg.a} \\Rightarrow x = ${cfg.x}$ (domain valid).`,
          },
        ],
      });
    }

    case 'ege-math-8-deriv': {
      const p = pickFrom([3, 5, -1, 7] as const, rng);
      const x0 = pickFrom([1, 2, 3, 4] as const, rng);
      const k = 2 * x0 + p;
      const c = 4 + Math.floor(rng() * 7);
      const pTerm = p >= 0 ? `+ ${p}x` : `- ${Math.abs(p)}x`;
      return clone({
        statement: {
          ru: `Прямая $y = ${k}x - ${c}$ параллельна касательной к графику функции $y = x^2 ${pTerm} - 8$. Найдите абсциссу $x_0$ точки касания.`,
          mn: `$y = ${k}x - ${c}$ шулуун нь $y = x^2 ${pTerm} - 8$ графикийн шүргэгчтэй параллель бол $x_0$-ийг ол.`,
          en: `Line $y = ${k}x - ${c}$ is parallel to the tangent of $y = x^2 ${pTerm} - 8$. Find the tangency x-coordinate $x_0$.`,
        },
        formulaHint: {
          ru: `Приравняйте производную к угловому коэффициенту: $f'(x_0) = ${k}$.`,
          mn: `$f'(x_0) = ${k}$ тэгшитгэл зохио.`,
          en: `Set derivative equal to slope $k = ${k}$.`,
        },
        expectedAnswer: String(x0),
        solutionSteps: [
          {
            ru: `Производная: $y' = 2x ${p >= 0 ? '+' : '-'} ${Math.abs(p)}$.`,
            mn: `Уламжлал: $y' = 2x ${p >= 0 ? '+' : '-'} ${Math.abs(p)}$.`,
            en: `Derivative: $y' = 2x ${p >= 0 ? '+' : '-'} ${Math.abs(p)}$.`,
          },
          {
            ru: `$2x_0 ${p >= 0 ? '+' : '-'} ${Math.abs(p)} = ${k} \\Rightarrow 2x_0 = ${2 * x0} \\Rightarrow x_0 = ${x0}$.`,
            mn: `$2x_0 = ${2 * x0} \\Rightarrow x_0 = ${x0}$.`,
            en: `Solving gives $x_0 = ${x0}$.`,
          },
        ],
      });
    }

    case 'oge-phys-hooke-dynamo': {
      const cfg = pickFrom(
        [
          { mG: 300, cm: 5, k: 60 },
          { mG: 500, cm: 10, k: 50 },
          { mG: 600, cm: 4, k: 150 },
          { mG: 800, cm: 8, k: 100 },
          { mG: 200, cm: 4, k: 50 },
        ] as const,
        rng
      );
      const mKg = cfg.mG / 1000;
      const xM = cfg.cm / 100;
      return clone({
        statement: {
          ru: `К пружине динамометра подвесили груз массой $${cfg.mG}\\text{ г}$, и пружина растянулась на $${cfg.cm}\\text{ см}$. Найдите жёсткость пружины в $\\text{Н/м}$ ($g = 10\\text{ м/с}^2$).`,
          mn: `Динамометрт $${cfg.mG}\\text{ г}$ туухай зүүхэд пүрш $${cfg.cm}\\text{ см}$ сунав. Хөшүүнийг $\\text{Н/м}$-ээр ол ($g = 10\\text{ м/с}^2$).`,
          en: `A $${cfg.mG}\\text{ g}$ mass stretches a spring by $${cfg.cm}\\text{ cm}$. Find its stiffness in $\\text{N/m}$ ($g = 10\\text{ m/s}^2$).`,
        },
        formulaHint: {
          ru: `$m = ${mKg}\\text{ кг}$, $\\Delta x = ${xM}\\text{ м}$, $k = \\dfrac{mg}{\\Delta x}$.`,
          mn: `$m = ${mKg}\\text{ кг}$, $\\Delta x = ${xM}\\text{ м}$, $k = \\dfrac{mg}{\\Delta x}$.`,
          en: `Convert to SI: $m = ${mKg}\\text{ kg}$, $\\Delta x = ${xM}\\text{ m}$.`,
        },
        expectedAnswer: String(cfg.k),
        solutionSteps: [
          {
            ru: `Сила тяжести: $F = ${mKg} \\cdot 10 = ${(mKg * 10).toFixed(1)}\\text{ Н}$.`,
            mn: `Хүндийн хүч: $F = ${(mKg * 10).toFixed(1)}\\text{ Н}$.`,
            en: `Weight: $F = ${(mKg * 10).toFixed(1)}\\text{ N}$.`,
          },
          {
            ru: `$k = \\dfrac{${(mKg * 10).toFixed(1)}}{${xM}} = ${cfg.k}\\text{ Н/м}$.`,
            mn: `$k = \\dfrac{${(mKg * 10).toFixed(1)}}{${xM}} = ${cfg.k}\\text{ Н/м}$.`,
            en: `$k = ${cfg.k}\\text{ N/m}$.`,
          },
        ],
      });
    }

    case 'oge-phys-ohm-power': {
      const cfg = pickFrom(
        [
          { u: 12, r: 6, i: 2, p: 24 },
          { u: 9, r: 3, i: 3, p: 27 },
          { u: 18, r: 6, i: 3, p: 54 },
          { u: 24, r: 12, i: 2, p: 48 },
          { u: 15, r: 5, i: 3, p: 45 },
        ] as const,
        rng
      );
      return clone({
        statement: {
          ru: `Цепь на лабораторном стенде замкнута ключом. Напряжение равно $${cfg.u}\\text{ В}$, а сопротивление нагрузки — $${cfg.r}\\text{ Ом}$. Найдите тепловую мощность на нагрузке в Ваттах.`,
          mn: `Хэлхээний хүчдэл $${cfg.u}\\text{ В}$, эсэргүүцэл $${cfg.r}\\text{ Ом}$ бол ачаалал дээрх чадлыг Ваттаар ол.`,
          en: `A closed circuit has $${cfg.u}\\text{ V}$ across an $${cfg.r}\\text{ }\\Omega$ load. Find the dissipated power in Watts.`,
        },
        expectedAnswer: String(cfg.p),
        solutionSteps: [
          {
            ru: `Сила тока: $I = \\dfrac{${cfg.u}}{${cfg.r}} = ${cfg.i}\\text{ А}$.`,
            mn: `Гүйдэл: $I = ${cfg.i}\\text{ А}$.`,
            en: `Current: $I = ${cfg.i}\\text{ A}$.`,
          },
          {
            ru: `Мощность: $P = ${cfg.u} \\cdot ${cfg.i} = ${cfg.p}\\text{ Вт}$.`,
            mn: `Чадал: $P = ${cfg.u} \\cdot ${cfg.i} = ${cfg.p}\\text{ Вт}$.`,
            en: `Power: $P = ${cfg.u} \\cdot ${cfg.i} = ${cfg.p}\\text{ W}$.`,
          },
        ],
      });
    }

    case 'oge-phys-4-archimedes': {
      const cfg = pickFrom(
        [
          { vol: 150, fa: '1.5' },
          { vol: 250, fa: '2.5' },
          { vol: 400, fa: '4' },
          { vol: 500, fa: '5' },
          { vol: 750, fa: '7.5' },
        ] as const,
        rng
      );
      return clone({
        statement: {
          ru: `Металлический куб объёмом $${cfg.vol}\\text{ см}^3$ полностью погрузили в воду ($\\rho = 1000\\text{ кг/м}^3$, $g = 10\\text{ Н/кг}$). Найдите силу Архимеда в Ньютонах.`,
          mn: `$${cfg.vol}\\text{ см}^3$ эзэлхүүнтэй кубыг усанд бүрэн дүрэв. Архимедын хүчийг Ньютоноор ол ($\\rho = 1000$, $g = 10$).`,
          en: `A $${cfg.vol}\\text{ cm}^3$ cube is fully submerged in water ($\\rho = 1000\\text{ kg/m}^3, g = 10\\text{ N/kg}$). Find the buoyant force in N.`,
        },
        formulaHint: {
          ru: `Переведите $${cfg.vol}\\text{ см}^3 = ${(cfg.vol * 1e-6).toFixed(6)}\\text{ м}^3$ и подставьте в $F_A = \\rho g V$.`,
          mn: `$V = ${cfg.vol} \\cdot 10^{-6}\\text{ м}^3$ гэж СИ-д шилжүүл.`,
          en: `Convert $V = ${cfg.vol} \\cdot 10^{-6}\\text{ m}^3$ and compute $F_A = \\rho g V$.`,
        },
        expectedAnswer: cfg.fa,
        solutionSteps: [
          {
            ru: `$V = ${cfg.vol} \\cdot 10^{-6}\\text{ м}^3$.`,
            mn: `$V = ${cfg.vol} \\cdot 10^{-6}\\text{ м}^3$.`,
            en: `$V = ${cfg.vol} \\cdot 10^{-6}\\text{ m}^3$.`,
          },
          {
            ru: `$F_A = 1000 \\cdot 10 \\cdot ${cfg.vol} \\cdot 10^{-6} = ${cfg.fa}\\text{ Н}$.`,
            mn: `$F_A = ${cfg.fa}\\text{ Н}$.`,
            en: `$F_A = ${cfg.fa}\\text{ N}$.`,
          },
        ],
      });
    }

    case 'oge-phys-8-heat': {
      const m = pickFrom([1, 2, 3, 4] as const, rng);
      const t1 = pickFrom([10, 15, 20, 25] as const, rng);
      const dt = pickFrom([30, 40, 50, 60] as const, rng);
      const t2 = t1 + dt;
      const qKj = Math.round(4.2 * m * dt);
      return clone({
        statement: {
          ru: `Какое количество теплоты (в кДж) нужно, чтобы нагреть $${m}\\text{ кг}$ воды от $${t1}^\\circ\\text{C}$ до $${t2}^\\circ\\text{C}$ ($c = 4200\\text{ Дж/(кг}\\cdot^\\circ\\text{C)}$)?`,
          mn: `$${m}\\text{ кг}$ усыг $${t1}^\\circ\\text{C}$-аас $${t2}^\\circ\\text{C}$ хүртэл халаахад хэдэн кЖ дулаан хэрэгтэй вэ?`,
          en: `How many kJ are needed to heat $${m}\\text{ kg}$ of water from $${t1}^\\circ\\text{C}$ to $${t2}^\\circ\\text{C}$ ($c = 4200\\text{ J/(kg}\\cdot^\\circ\\text{C)}$)?`,
        },
        expectedAnswer: String(qKj),
        solutionSteps: [
          {
            ru: `$\\Delta t = ${t2} - ${t1} = ${dt}^\\circ\\text{C}$.`,
            mn: `$\\Delta t = ${dt}^\\circ\\text{C}$.`,
            en: `$\\Delta t = ${dt}^\\circ\\text{C}$.`,
          },
          {
            ru: `$Q = 4200 \\cdot ${m} \\cdot ${dt} = ${(qKj * 1000).toLocaleString('en-US')}\\text{ Дж} = ${qKj}\\text{ кДж}$.`,
            mn: `$Q = ${qKj}\\text{ кДж}$ = ${qKj} кЖ.`,
            en: `$Q = ${qKj}\\text{ kJ}$.`,
          },
        ],
      });
    }

    case 'ege-phys-2-pendulum': {
      const cfg = pickFrom(
        [
          { t1: 4, lenFactor: 4, massFactor: 5, t2: 2 },
          { t1: 6, lenFactor: 9, massFactor: 2, t2: 2 },
          { t1: 3, lenFactor: 9, massFactor: 4, t2: 1 },
          { t1: 5, lenFactor: 25, massFactor: 3, t2: 1 },
        ] as const,
        rng
      );
      return clone({
        statement: {
          ru: `Математический маятник с периодом колебаний $T_1 = ${cfg.t1}\\text{ с}$ укоротили в $${cfg.lenFactor}$ раз, а массу груза увеличили в $${cfg.massFactor}$ раз. Чему стал равен новый период колебаний $T_2$ (в с)?`,
          mn: `Үе нь $T_1 = ${cfg.t1}\\text{ с}$ математик дүүжингийн уртыг $${cfg.lenFactor}$ дахин богиносгож, массыг $${cfg.massFactor}$ дахин өсгөв. Шинэ үе $T_2$ хэдэн секунд болох вэ?`,
          en: `A pendulum with $T_1 = ${cfg.t1}\\text{ s}$ has its length divided by $${cfg.lenFactor}$ and its bob mass multiplied by $${cfg.massFactor}$. Find the new period $T_2$ in seconds.`,
        },
        expectedAnswer: String(cfg.t2),
        solutionSteps: [
          {
            ru: `Период $T = 2\\pi\\sqrt{l/g}$ от массы не зависит.`,
            mn: `Үе $T$ нь масс-аас хамаарахгүй.`,
            en: `Period does not depend on bob mass.`,
          },
          {
            ru: `При уменьшении длины в $${cfg.lenFactor}$ раз период уменьшается в $\\sqrt{${cfg.lenFactor}} = ${Math.sqrt(cfg.lenFactor)}$ раза: $T_2 = ${cfg.t1} / ${Math.sqrt(cfg.lenFactor)} = ${cfg.t2}\\text{ с}$.`,
            mn: `$T_2 = ${cfg.t1} / \\sqrt{${cfg.lenFactor}} = ${cfg.t2}\\text{ с}$.`,
            en: `$T_2 = ${cfg.t1} / \\sqrt{${cfg.lenFactor}} = ${cfg.t2}\\text{ s}$.`,
          },
        ],
      });
    }

    case 'ege-phys-15-optics': {
      const cfg = pickFrom(
        [
          { n2: '1.5', sinA: '0.6', sinB: '0.4' },
          { n2: '2.0', sinA: '0.7', sinB: '0.35' },
          { n2: '1.25', sinA: '0.5', sinB: '0.4' },
          { n2: '1.6', sinA: '0.64', sinB: '0.4' },
        ] as const,
        rng
      );
      return clone({
        statement: {
          ru: `Световой луч падает из воздуха ($n_1 = 1$) на стекло с показателем преломления $n_2 = ${cfg.n2}$ так, что $\\sin \\alpha = ${cfg.sinA}$. Найдите $\\sin \\beta$.`,
          mn: `Агаараас ($n_1 = 1$) $n_2 = ${cfg.n2}$ шилэн рүү $\\sin \\alpha = ${cfg.sinA}$ өнцгөөр тусав. $\\sin \\beta$-г ол.`,
          en: `Light goes from air ($n_1 = 1$) into glass ($n_2 = ${cfg.n2}$) with $\\sin \\alpha = ${cfg.sinA}$. Find $\\sin \\beta$.`,
        },
        expectedAnswer: cfg.sinB,
        solutionSteps: [
          {
            ru: `$1 \\cdot ${cfg.sinA} = ${cfg.n2} \\cdot \\sin \\beta$.`,
            mn: `$1 \\cdot ${cfg.sinA} = ${cfg.n2} \\cdot \\sin \\beta$.`,
            en: `$1 \\cdot ${cfg.sinA} = ${cfg.n2} \\cdot \\sin \\beta$.`,
          },
          {
            ru: `$\\sin \\beta = \\dfrac{${cfg.sinA}}{${cfg.n2}} = ${cfg.sinB}$.`,
            mn: `$\\sin \\beta = ${cfg.sinB}$.`,
            en: `$\\sin \\beta = ${cfg.sinB}$.`,
          },
        ],
      });
    }

    case 'ege-phys-20-photoeffect': {
      const cfg = pickFrom(
        [
          { work: 1.8, eph: 3.1, ek: '1.3' },
          { work: 2.0, eph: 3.6, ek: '1.6' },
          { work: 2.4, eph: 4.1, ek: '1.7' },
          { work: 2.5, eph: 4.4, ek: '1.9' },
        ] as const,
        rng
      );
      return clone({
        statement: {
          ru: `На металл с работой выхода $A_{\\text{вых}} = ${cfg.work}\\text{ эВ}$ падают фотоны с энергией $E_{\\phi} = ${cfg.eph}\\text{ эВ}$. Найдите $E_{k\\max}$ фотоэлектронов (в эВ).`,
          mn: `Гаралтын ажил $A = ${cfg.work}\\text{ эВ}$ металл дээр $E_{\\phi} = ${cfg.eph}\\text{ эВ}$ фотон тусав. $E_{k\\max}$-г эВ-оор ол.`,
          en: `Photons of $${cfg.eph}\\text{ eV}$ hit a metal with work function $${cfg.work}\\text{ eV}$. Find $E_{k\\max}$ in eV.`,
        },
        expectedAnswer: cfg.ek,
        solutionSteps: [
          {
            ru: `$E_{k\\max} = E_{\\phi} - A_{\\text{вых}} = ${cfg.eph} - ${cfg.work} = ${cfg.ek}\\text{ эВ}$.`,
            mn: `$E_{k\\max} = ${cfg.eph} - ${cfg.work} = ${cfg.ek}\\text{ эВ}$.`,
            en: `$E_{k\\max} = ${cfg.eph} - ${cfg.work} = ${cfg.ek}\\text{ eV}$.`,
          },
        ],
      });
    }

    case 'ege-phys-22-nuclear': {
      const cfg = pickFrom(
        [
          { th: 8, cycles: 2, pct: '25' },
          { th: 12, cycles: 3, pct: '12.5' },
          { th: 5, cycles: 4, pct: '6.25' },
          { th: 15, cycles: 2, pct: '25' },
        ] as const,
        rng
      );
      const t = cfg.th * cfg.cycles;
      return clone({
        statement: {
          ru: `Период полураспада изотопа составляет $${cfg.th}\\text{ минут}$. Сколько процентов ядер останется НЕраспавшимися через $${t}\\text{ минут}$?`,
          mn: `Изотопын хагас задралын үе $${cfg.th}\\text{ мин}$. $${t}\\text{ минутын}$ дараа хэдэн хувь нь задраагүй үлдэх вэ?`,
          en: `Half-life is $${cfg.th}\\text{ min}$. What percentage of nuclei remain undecayed after $${t}\\text{ min}$?`,
        },
        expectedAnswer: cfg.pct,
        solutionSteps: [
          {
            ru: `Число периодов полураспада: $n = ${t} / ${cfg.th} = ${cfg.cycles}$.`,
            mn: `Үеийн тоо: $n = ${t} / ${cfg.th} = ${cfg.cycles}$.`,
            en: `Elapsed half-lives: $n = ${cfg.cycles}$.`,
          },
          {
            ru: `Останется $\\left(\\dfrac{1}{2}\\right)^{${cfg.cycles}} \\cdot 100\\% = ${cfg.pct}\\%$.`,
            mn: `Үлдэх хувь: $(1/2)^{${cfg.cycles}} \\cdot 100\\% = ${cfg.pct}\\%$.`,
            en: `Remaining percentage: ${cfg.pct}\\%.`,
          },
        ],
      });
    }

    case 'oge-chem-19-solution': {
      const moles = pickFrom([0.1, 0.15, 0.25, 0.3, 0.4] as const, rng);
      const mFe = Number((moles * 56).toFixed(1));
      const mCu = Number((moles * 64).toFixed(1));
      return clone({
        statement: {
          ru: `К избытку раствора $\\text{CuSO}_4$ добавили $${mFe}\\text{ г}$ железных опилок ($M(\\text{Fe})=56, M(\\text{Cu})=64$). Найдите массу выделившейся меди (в г).`,
          mn: `Илүүдэл $\\text{CuSO}_4$ уусмалд $${mFe}\\text{ г}$ төмөр хийв. Ялгарсан зэсийн массыг (г) ол.`,
          en: `$${mFe}\\text{ g}$ of iron filings react with excess $\\text{CuSO}_4$. Find the mass of copper deposited in grams.`,
        },
        expectedAnswer: String(mCu),
        solutionSteps: [
          {
            ru: `$n(\\text{Fe}) = \\dfrac{${mFe}}{56} = ${moles}\\text{ моль}$.`,
            mn: `$n(\\text{Fe}) = ${moles}\\text{ моль}$.`,
            en: `$n(\\text{Fe}) = ${moles}\\text{ mol}$.`,
          },
          {
            ru: `$m(\\text{Cu}) = ${moles} \\cdot 64 = ${mCu}\\text{ г}$.`,
            mn: `$m(\\text{Cu}) = ${mCu}\\text{ г}$.`,
            en: `$m(\\text{Cu}) = ${mCu}\\text{ g}$.`,
          },
        ],
      });
    }

    case 'ege-chem-26-dilution': {
      const cfg = pickFrom(
        [
          { m1: 100, p1: 12, w: 50, ans: '8' },
          { m1: 120, p1: 20, w: 80, ans: '12' },
          { m1: 160, p1: 15, w: 80, ans: '10' },
          { m1: 200, p1: 15, w: 100, ans: '10' },
        ] as const,
        rng
      );
      const salt = Math.round((cfg.m1 * cfg.p1) / 100);
      return clone({
        statement: {
          ru: `К $${cfg.m1}\\text{ г}$ водного раствора соли с массовой долей $${cfg.p1}\\%$ добавили $${cfg.w}\\text{ г}$ воды. Найдите массовую долю соли в новом растворе (в %).`,
          mn: `$${cfg.p1}\\%$ концентрацтай $${cfg.m1}\\text{ г}$ уусмалд $${cfg.w}\\text{ г}$ ус нэмэв. Шинэ массын хувийг (%) ол.`,
          en: `$${cfg.w}\\text{ g}$ of water are added to $${cfg.m1}\\text{ g}$ of a $${cfg.p1}\\%$ salt solution. Find the new percentage.`,
        },
        expectedAnswer: cfg.ans,
        solutionSteps: [
          {
            ru: `Масса соли: $${cfg.m1} \\cdot ${(cfg.p1 / 100).toFixed(2)} = ${salt}\\text{ г}$.`,
            mn: `Давсны масс: $${salt}\\text{ г}$.`,
            en: `Salt mass: $${salt}\\text{ g}$.`,
          },
          {
            ru: `Масса нового раствора $${cfg.m1 + cfg.w}\\text{ г}$, доля: $\\dfrac{${salt}}{${cfg.m1 + cfg.w}} \\cdot 100\\% = ${cfg.ans}\\%$.`,
            mn: `Шинэ хувь: $\\dfrac{${salt}}{${cfg.m1 + cfg.w}} \\cdot 100\\% = ${cfg.ans}\\%$.`,
            en: `New percentage: $\\dfrac{${salt}}{${cfg.m1 + cfg.w}} \\cdot 100\\% = ${cfg.ans}\\%$.`,
          },
        ],
      });
    }

    case 'ege-chem-27-thermo': {
      const cfg = pickFrom(
        [
          { mol: 0.5, vol: '11.2', q: '401' },
          { mol: 0.75, vol: '16.8', q: '601.5' },
          { mol: 1.5, vol: '33.6', q: '1203' },
          { mol: 2, vol: '44.8', q: '1604' },
        ] as const,
        rng
      );
      return clone({
        statement: {
          ru: `По уравнению $\\text{CH}_4 + 2\\text{O}_2 = \\text{CO}_2 + 2\\text{H}_2\\text{O} + 802\\text{ кДж}$ найдите количество теплоты (в кДж) при сгорании $${cfg.vol}\\text{ л}$ (н.у.) метана.`,
          mn: `$\\text{CH}_4 + 2\\text{O}_2 = \\text{CO}_2 + 2\\text{H}_2\\text{O} + 802\\text{ кЖ}$ урвалаар $${cfg.vol}\\text{ л}$ метан шатахад хэдэн кЖ дулаан ялгарах вэ?`,
          en: `Using $\\text{CH}_4 + 2\\text{O}_2 = \\text{CO}_2 + 2\\text{H}_2\\text{O} + 802\\text{ kJ}$, find kJ released by $${cfg.vol}\\text{ L}$ (STP) of methane.`,
        },
        expectedAnswer: cfg.q,
        solutionSteps: [
          {
            ru: `$n(\\text{CH}_4) = ${cfg.vol} / 22.4 = ${cfg.mol}\\text{ моль}$.`,
            mn: `$n = ${cfg.mol}\\text{ моль}$.`,
            en: `$n = ${cfg.mol}\\text{ mol}$.`,
          },
          {
            ru: `$Q = ${cfg.mol} \\cdot 802 = ${cfg.q}\\text{ кДж}$.`,
            mn: `$Q = ${cfg.q}\\text{ кЖ}$.`,
            en: `$Q = ${cfg.q}\\text{ kJ}$.`,
          },
        ],
      });
    }

    case 'oge-inf-1-encoding': {
      const letters = pickFrom([5, 6, 8, 9, 10] as const, rng);
      const bytesDropped = (letters + 2) * 2;
      return clone({
        statement: {
          ru: `В кодировке UTF-16 каждый символ кодируется $16$ битами. Ученик вычеркнул слово, а также лишние запятую и пробел — размер уменьшился на $${bytesDropped}$ байт. Сколько букв было в слове?`,
          mn: `UTF-16-д 1 тэмдэгт $16$ бит. Нэг үг болон таслал, зайг устгахад $${bytesDropped}$ байтаар багасав. Устгасан үг хэдэн үсэгтэй байсан бэ?`,
          en: `In 16-bit UTF-16, removing one word plus its comma and space shrinks the file by $${bytesDropped}$ bytes. How many letters were in the word?`,
        },
        expectedAnswer: String(letters),
        solutionSteps: [
          {
            ru: `Удалено символов: $${bytesDropped} / 2 = ${letters + 2}$.`,
            mn: `Устгасан тэмдэгт: $${letters + 2}$.`,
            en: `Characters removed: $${letters + 2}$.`,
          },
          {
            ru: `Вычитаем 2 знака (запятая и пробел): $${letters + 2} - 2 = ${letters}$ букв.`,
            mn: `Таслал, зайг хасвал $${letters}$ үсэг.`,
            en: `Subtract 2 punctuation symbols: $${letters}$ letters.`,
          },
        ],
      });
    }

    case 'oge-inf-3-logic': {
      const k = pickFrom([10, 11, 13, 14, 17, 19] as const, rng);
      const d = pickFrom([3, 4, 5, 6] as const, rng);
      const ans = Math.ceil(k / d) * d;
      return clone({
        statement: {
          ru: `Напишите НАИМЕНЬШЕЕ целое число $x$, для которого истинно высказывание: $\\text{НЕ }(x < ${k}) \\text{ И } (x \\text{ кратно } ${d})$.`,
          mn: `$\\text{БИШ }(x < ${k}) \\text{ БА } (x \\text{ тоо } ${d}\\text{-д хуваагддаг})$ үнэн байх хамгийн бага бүхэл $x$-ийг бич.`,
          en: `Find the SMALLEST integer $x$ where $\\text{NOT }(x < ${k}) \\text{ AND } (x \\bmod ${d} = 0)$ is TRUE.`,
        },
        formulaHint: {
          ru: `$\\text{НЕ }(x < ${k}) \\iff x \\ge ${k}$. Ищите первое число от $${k}$, кратное $${d}$.`,
          mn: `$x \\ge ${k}$ ба $${d}$-д хуваагдах хамгийн бага тоог ол.`,
          en: `Evaluate $x \\ge ${k}$ divisible by $${d}$.`,
        },
        expectedAnswer: String(ans),
        solutionSteps: [
          {
            ru: `После снятия отрицания получаем $x \\ge ${k}$.`,
            mn: `$x \\ge ${k}$ нөхцөл гарна.`,
            en: `Negation becomes $x \\ge ${k}$.`,
          },
          {
            ru: `Ближайшее кратное $${d}$ начиная с $${k}$ — это $${ans}$.`,
            mn: `Хамгийн ойрын $${d}$-д хуваагдах тоо нь $${ans}$.`,
            en: `Smallest multiple of $${d}$ $\\ge ${k}$ is $${ans}$.`,
          },
        ],
      });
    }

    case 'oge-inf-10-binary': {
      const n = 35 + Math.floor(rng() * 28);
      const bin = n.toString(2);
      return clone({
        statement: {
          ru: `Переведите двоичное число $${bin}_2$ в десятичную систему счисления.`,
          mn: `Хоёртын $${bin}_2$ тоог аравтын системд шилжүүл.`,
          en: `Convert binary $${bin}_2$ to decimal.`,
        },
        expectedAnswer: String(n),
        solutionSteps: [
          {
            ru: `Запишем двоичные разряды числа $${bin}_2$ справа налево как степени двойки ($1, 2, 4, 8, 16, 32$).`,
            mn: `Орон бүрийн 2-ын зэргийг нэмнэ ($1, 2, 4, 8, 16, 32$).`,
            en: `Sum powers of 2 ($32, 16, 8, 4, 2, 1$) for each set bit in $${bin}_2$.`,
          },
          {
            ru: `Получаем десятичное число $${n}$.`,
            mn: `Аравтын утга нь $${n}$.`,
            en: `Decimal result is $${n}$.`,
          },
        ],
      });
    }

    case 'ege-inf-7-image': {
      const cfg = pickFrom(
        [
          { w: 512, h: 512, colors: 65536, bits: 16, kb: 512 },
          { w: 1024, h: 1024, colors: 256, bits: 8, kb: 1024 },
          { w: 2048, h: 512, colors: 65536, bits: 16, kb: 2048 },
          { w: 1024, h: 256, colors: 65536, bits: 16, kb: 512 },
        ] as const,
        rng
      );
      return clone({
        statement: {
          ru: `Найдите минимальный объём памяти (в Кбайт) для несжатого изображения $${cfg.w} \\times ${cfg.h}$ пикселей с палитрой из $${cfg.colors.toLocaleString('en-US')}$ цветов ($1\\text{ Кбайт} = 1024\\text{ байт}$).`,
          mn: `$${cfg.w} \\times ${cfg.h}$ цэгтэй, $${cfg.colors}$ өнгөтэй шахалтгүй зургийн хэмжээг Кбайтаар ол.`,
          en: `Minimum memory (in KB, $1\\text{ KB}=1024\\text{ B}$) for an uncompressed $${cfg.w}\\times${cfg.h}$ image with $${cfg.colors}$ colors.`,
        },
        expectedAnswer: String(cfg.kb),
        solutionSteps: [
          {
            ru: `$${cfg.colors} = 2^{${cfg.bits}} \\Rightarrow ${cfg.bits}\\text{ бит} = ${cfg.bits / 8}\\text{ байт}$ на пиксель.`,
            mn: `1 пиксел = $${cfg.bits / 8}\\text{ байт}$.`,
            en: `Depth = $${cfg.bits}\\text{ bits} = ${cfg.bits / 8}\\text{ byte(s)}$ per pixel.`,
          },
          {
            ru: `Объём: $\\dfrac{${cfg.w} \\cdot ${cfg.h} \\cdot ${cfg.bits / 8}}{1024} = ${cfg.kb}\\text{ Кбайт}$.`,
            mn: `Нийт хэмжээ: $${cfg.kb}\\text{ Кбайт}$.`,
            en: `Size: $${cfg.kb}\\text{ KB}$.`,
          },
        ],
      });
    }

    case 'ege-inf-8-comb': {
      const cfg = pickFrom(
        [
          { len: 4, alpha: 4, ans: 108 },
          { len: 5, alpha: 4, ans: 405 },
          { len: 3, alpha: 5, ans: 48 },
          { len: 4, alpha: 6, ans: 500 },
        ] as const,
        rng
      );
      const others = cfg.alpha - 1;
      const lettersLabel = ['А, Б, В, Г', 'А, Б, В, Г, Д', 'А, Б, В, Г, Д, Е'][cfg.alpha - 4];
      return clone({
        statement: {
          ru: `Сколько $${cfg.len}$-буквенных слов можно составить из алфавита {${lettersLabel}}, если буква А встречается РОВНО 1 раз?`,
          mn: `{${lettersLabel}} цагаан толгойноос А үсэг ЯГ 1 удаа орсон хэдэн $${cfg.len}$ үсэгт үг зохиох вэ?`,
          en: `How many $${cfg.len}$-letter words over a $${cfg.alpha}$-letter alphabet contain A EXACTLY once?`,
        },
        expectedAnswer: String(cfg.ans),
        solutionSteps: [
          {
            ru: `Для буквы А есть $${cfg.len}$ позиций, на остальные $${cfg.len - 1}$ места ставим любую из $${others}$ других букв.`,
            mn: `А үсгийг $${cfg.len}$ байранд тавина, үлдсэн $${cfg.len - 1}$ байранд $${others}$ сонголттой.`,
            en: `$${cfg.len}$ positions for A; remaining $${cfg.len - 1}$ slots each have $${others}$ choices.`,
          },
          {
            ru: `Итого: $${cfg.len} \\cdot ${others}^{${cfg.len - 1}} = ${cfg.ans}$.`,
            mn: `Нийт: $${cfg.len} \\cdot ${others}^{${cfg.len - 1}} = ${cfg.ans}$.`,
            en: `Total: $${cfg.len} \\cdot ${others}^{${cfg.len - 1}} = ${cfg.ans}$.`,
          },
        ],
      });
    }

    case 'oge-bio-mitosis': {
      const cfg = pickFrom(
        [
          { animalRu: 'кошки', animalMn: 'муурын', animalEn: 'cat', n2: 38, n: 19 },
          { animalRu: 'собаки', animalMn: 'нохойн', animalEn: 'dog', n2: 78, n: 39 },
          { animalRu: 'лягушки', animalMn: 'мэлхийн', animalEn: 'frog', n2: 26, n: 13 },
          { animalRu: 'пшеницы', animalMn: 'буудайн', animalEn: 'wheat', n2: 42, n: 21 },
        ] as const,
        rng
      );
      return clone({
        statement: {
          ru: `В соматической клетке ${cfg.animalRu} содержится $${cfg.n2}$ хромосом. Сколько хромосом содержится в гамете (половой клетке) этого вида?`,
          mn: `${cfg.animalMn} биеийн эсэд $${cfg.n2}$ хромосом бий. Бэлгийн эсэд нь хэдэн хромосом байх вэ?`,
          en: `A somatic cell of a ${cfg.animalEn} has $${cfg.n2}$ chromosomes. How many chromosomes are in its gamete?`,
        },
        expectedAnswer: String(cfg.n),
        solutionSteps: [
          {
            ru: `Соматическая клетка диплоидна ($2n = ${cfg.n2}$), гамета гаплоидна ($n = 2n / 2$).`,
            mn: `Биеийн эс $2n = ${cfg.n2}$, бэлгийн эс гаплоид $n$.`,
            en: `Somatic is diploid ($2n = ${cfg.n2}$); gamete is haploid ($n$).`,
          },
          {
            ru: `$n = ${cfg.n2} / 2 = ${cfg.n}$ хромосом.`,
            mn: `$n = ${cfg.n2} / 2 = ${cfg.n}$.`,
            en: `$n = ${cfg.n2} / 2 = ${cfg.n}$.`,
          },
        ],
      });
    }

    case 'oge-bio-19-lindeman': {
      const startE = pickFrom([5000, 20000, 30000, 50000, 80000] as const, rng);
      const sealE = startE / 1000;
      return clone({
        statement: {
          ru: `В цепи питания фитопланктон $\\to$ зоопланктон $\\to$ сельдь $\\to$ тюлень на первом уровне накоплено $${startE.toLocaleString('en-US')}\\text{ кДж}$ энергии. Сколько кДж перейдёт к тюленю по правилу $10\\%$?`,
          mn: `Фитопланктон $\\to$ зоопланктон $\\to$ май $\\to$ далайн хав гинжинд эхний түвшинд $${startE}\\text{ кЖ}$ байвал далайн хавд хэдэн кЖ очих вэ?`,
          en: `In phytoplankton $\\to$ zooplankton $\\to$ herring $\\to$ seal, producers store $${startE}\\text{ kJ}$. How many kJ reach the seal under the $10\\%$ rule?`,
        },
        expectedAnswer: String(sealE),
        solutionSteps: [
          {
            ru: `За 3 перехода энергия снижается в $10^3 = 1000$ раз.`,
            mn: `3 шилжилтээр энерги $1000$ дахин буурна.`,
            en: `Across 3 trophic transfers, energy scales by $0.1^3 = 0.001$.`,
          },
          {
            ru: `$${startE} \\cdot 0.001 = ${sealE}\\text{ кДж}$.`,
            mn: `$${startE} / 1000 = ${sealE}\\text{ кЖ}$.`,
            en: `$${sealE}\\text{ kJ}$.`,
          },
        ],
      });
    }

    case 'oge-bio-24-heartrate': {
      const cfg = pickFrom(
        [
          { cycle: '0.6', hr: '100' },
          { cycle: '0.75', hr: '80' },
          { cycle: '1.0', hr: '60' },
          { cycle: '1.2', hr: '50' },
        ] as const,
        rng
      );
      return clone({
        statement: {
          ru: `Продолжительность одного сердечного цикла равна $${cfg.cycle}\\text{ с}$. Сколько ударов сделает сердце за $1$ минуту?`,
          mn: `Зүрхний нэг мөчлөг $${cfg.cycle}\\text{ с}$ үргэлжилнэ. $1$ минутад зүрх хэдэн удаа цохилох вэ?`,
          en: `One cardiac cycle lasts $${cfg.cycle}\\text{ s}$. How many beats occur in $1$ minute?`,
        },
        expectedAnswer: cfg.hr,
        solutionSteps: [
          {
            ru: `Разделим $60\\text{ с}$ на длительность цикла: $\\dfrac{60}{${cfg.cycle}} = ${cfg.hr}\\text{ уд/мин}$.`,
            mn: `$60 / ${cfg.cycle} = ${cfg.hr}\\text{ цох/мин}$.`,
            en: `$60 / ${cfg.cycle} = ${cfg.hr}\\text{ bpm}$.`,
          },
        ],
      });
    }

    case 'ege-bio-3-atp': {
      const gPct = pickFrom([14, 18, 20, 24, 26, 32, 34] as const, rng);
      const aPct = 50 - gPct;
      return clone({
        statement: {
          ru: `В фрагменте двуцепочечной ДНК на долю гуанина (Г) приходится $${gPct}\\%$. Определите процентное содержание аденина (А).`,
          mn: `Хоёр гинжит ДНХ-д гуанин (Г) $${gPct}\\%$ эзэлж байна. Аденин (А) хэдэн хувь байх вэ?`,
          en: `In double-stranded DNA, guanine (G) is $${gPct}\\%$. Find the percentage of adenine (A).`,
        },
        expectedAnswer: String(aPct),
        solutionSteps: [
          {
            ru: `По правилу Чаргаффа $\\text{А} + \\text{Г} = 50\\%$.`,
            mn: `Чаргаффийн дүрмээр $\\text{А} + \\text{Г} = 50\\%$.`,
            en: `By Chargaff’s rule, $A + G = 50\\%$.`,
          },
          {
            ru: `$\\text{А} = 50\\% - ${gPct}\\% = ${aPct}\\%$.`,
            mn: `$\\text{А} = 50 - ${gPct} = ${aPct}\\%$.`,
            en: `$A = 50 - ${gPct} = ${aPct}\\%$.`,
          },
        ],
      });
    }

    case 'ege-bio-3-translation': {
      const aa = pickFrom([25, 30, 35, 45, 50, 60, 75] as const, rng);
      const nuc = aa * 3;
      return clone({
        statement: {
          ru: `Кодирующий участок молекулы иРНК состоит из $${nuc}$ нуклеотидов. Сколько аминокислот закодировано в этом участке (стоп-кодон не учитывать)?`,
          mn: `мРНХ-ийн кодлогч хэсэг $${nuc}$ нуклеотидээс тогтоно. Хэдэн амин хүчил кодлогдох вэ?`,
          en: `A coding mRNA fragment has $${nuc}$ nucleotides. How many amino acids does it encode?`,
        },
        expectedAnswer: String(aa),
        solutionSteps: [
          {
            ru: `Каждая аминокислота кодируется триплетом из $3$ нуклеотидов.`,
            mn: `1 амин хүчил = 3 нуклеотид (кодон).`,
            en: `1 amino acid = 1 triplet of 3 nucleotides.`,
          },
          {
            ru: `$${nuc} / 3 = ${aa}$ аминокислот.`,
            mn: `$${nuc} / 3 = ${aa}$ амин хүчил.`,
            en: `$${nuc} / 3 = ${aa}$ amino acids.`,
          },
        ],
      });
    }

    case 'oge-math-20-eq': {
      const cfg = pickFrom(
        [
          { shift: 3, sumCoeff: 1, prodCoeff: -12, posRoot: 3, negRoot: -4 },
          { shift: 4, sumCoeff: 2, prodCoeff: -8, posRoot: 2, negRoot: -4 },
          { shift: 5, sumCoeff: 1, prodCoeff: -6, posRoot: 2, negRoot: -3 },
          { shift: -2, sumCoeff: 3, prodCoeff: -10, posRoot: 2, negRoot: -5 },
        ] as const,
        rng
      );
      const ans = 2 * cfg.shift;
      const shiftExpr = cfg.shift >= 0 ? `x - ${cfg.shift}` : `x + ${Math.abs(cfg.shift)}`;
      return clone({
        statement: {
          ru: `Решите уравнение $(${shiftExpr})^4 + ${cfg.sumCoeff}(${shiftExpr})^2 ${cfg.prodCoeff} = 0$. Укажите сумму всех действительных корней.`,
          mn: `$(${shiftExpr})^4 + ${cfg.sumCoeff}(${shiftExpr})^2 ${cfg.prodCoeff} = 0$ тэгшитгэлийг бодож, бүх бодит язгууруудын нийлбэрийг ол.`,
          en: `Solve $(${shiftExpr})^4 + ${cfg.sumCoeff}(${shiftExpr})^2 ${cfg.prodCoeff} = 0$. Find the sum of all real roots.`,
        },
        formulaHint: {
          ru: `Выполните замену $t = (${shiftExpr})^2 \\ge 0$.`,
          mn: `$t = (${shiftExpr})^2 \\ge 0$ орлуулга хийгээрэй.`,
          en: `Substitute $t = (${shiftExpr})^2 \\ge 0$.`,
        },
        expectedAnswer: String(ans),
        solutionSteps: [
          {
            ru: `После замены $t^2 + ${cfg.sumCoeff}t ${cfg.prodCoeff} = 0$ корни: $t_1 = ${cfg.posRoot}$, $t_2 = ${cfg.negRoot} < 0$.`,
            mn: `Орлуулгаар $t_1 = ${cfg.posRoot}$, $t_2 = ${cfg.negRoot} < 0$ гарна.`,
            en: `Roots for $t$: $t_1 = ${cfg.posRoot}$ and $t_2 = ${cfg.negRoot} < 0$ (rejected).`,
          },
          {
            ru: `$(${shiftExpr})^2 = ${cfg.posRoot} \\Rightarrow x_{1,2} = ${cfg.shift} \\pm \\sqrt{${cfg.posRoot}}$, сумма корней равна $${ans}$.`,
            mn: `Язгууруудын нийлбэр: $2 \\cdot (${cfg.shift}) = ${ans}$.`,
            en: `Real roots sum cleanly to $${ans}$.`,
          },
        ],
      });
    }

    case 'ege-math-5-prob': {
      const cfg = pickFrom(
        [
          { w: '0.3', l: '0.5', d: '0.2', ans: '0.21' },
          { w: '0.4', l: '0.3', d: '0.3', ans: '0.4' },
          { w: '0.5', l: '0.3', d: '0.2', ans: '0.45' },
          { w: '0.2', l: '0.5', d: '0.3', ans: '0.16' },
        ] as const,
        rng
      );
      const ww = Number(cfg.w) * Number(cfg.w);
      const wd = 2 * Number(cfg.w) * Number(cfg.d);
      return clone({
        statement: {
          ru: `Чтобы пройти в следующий круг соревнований, футбольной команде нужно набрать хотя бы $4$ очка в двух играх (победа — $3$, ничья — $1$, поражение — $0$). Вероятность победы равна $${cfg.w}$, поражения — $${cfg.l}$, ничьей — $${cfg.d}$. Найдите вероятность выхода в следующий круг.`,
          mn: `Баг 2 тоглолтод дор хаяж $4$ оноо авбал шалгарна (хожил $3$, тэнцээ $1$, хожигдол $0$). Хожих магадлал $${cfg.w}$, хожигдох $${cfg.l}$, тэнцэх $${cfg.d}$ бол шалгарах магадлалыг ол.`,
          en: `A team needs $\\ge 4$ points across 2 games (Win=3, Draw=1, Loss=0). Probabilities: Win=$${cfg.w}$, Loss=$${cfg.l}$, Draw=$${cfg.d}$. Find the probability of advancing.`,
        },
        expectedAnswer: cfg.ans,
        solutionSteps: [
          {
            ru: `Подходят исходы $(3;3)$, $(3;1)$, $(1;3)$: $P = ${cfg.w}^2 + 2 \\cdot ${cfg.w} \\cdot ${cfg.d}$.`,
            mn: `Боломжит хувилбарууд: $${cfg.w}^2 + 2 \\cdot ${cfg.w} \\cdot ${cfg.d}$.`,
            en: `Valid pairs $(3,3), (3,1), (1,3)$ give $${cfg.w}^2 + 2\\cdot${cfg.w}\\cdot${cfg.d}$.`,
          },
          {
            ru: `Итого: $${ww.toFixed(2)} + ${wd.toFixed(2)} = ${cfg.ans}$.`,
            mn: `Нийлбэр: $${cfg.ans}$.`,
            en: `Total probability: $${cfg.ans}$.`,
          },
        ],
      });
    }

    case 'ege-math-10-boat': {
      const cfg = pickFrom(
        [
          { dist: 45, speed: 12, flow: 3, t1: 3, t2: 5, ans: 8 },
          { dist: 60, speed: 15, flow: 5, t1: 3, t2: 6, ans: 9 },
          { dist: 48, speed: 14, flow: 2, t1: 3, t2: 4, ans: 7 },
          { dist: 72, speed: 15, flow: 3, t1: 4, t2: 6, ans: 10 },
        ] as const,
        rng
      );
      return clone({
        statement: {
          ru: `Моторная лодка прошла $${cfg.dist}\\text{ км}$ по течению реки и вернулась обратно. Найдите общее время движения в часах, если собственная скорость лодки равна $${cfg.speed}\\text{ км/ч}$, а скорость течения реки — $${cfg.flow}\\text{ км/ч}$.`,
          mn: `Моторт завь $${cfg.dist}\\text{ км}$ урсгал дагуу яваад буцаж ирэв. Өөрийн хурд $${cfg.speed}\\text{ км/ц}$, урсгал $${cfg.flow}\\text{ км/ц}$ бол нийт хугацааг ол.`,
          en: `A boat goes $${cfg.dist}\\text{ km}$ downstream and returns upstream. Still-water speed is $${cfg.speed}\\text{ km/h}$ and current is $${cfg.flow}\\text{ km/h}$. Find total travel time in hours.`,
        },
        expectedAnswer: String(cfg.ans),
        solutionSteps: [
          {
            ru: `По течению: $t_1 = \\dfrac{${cfg.dist}}{${cfg.speed + cfg.flow}} = ${cfg.t1}\\text{ ч}$.`,
            mn: `Урсгал дагуу: $t_1 = ${cfg.dist} / ${cfg.speed + cfg.flow} = ${cfg.t1}\\text{ цаг}$.`,
            en: `Downstream: $t_1 = ${cfg.t1}\\text{ h}$.`,
          },
          {
            ru: `Против течения: $t_2 = \\dfrac{${cfg.dist}}{${cfg.speed - cfg.flow}} = ${cfg.t2}\\text{ ч}$. Всего $${cfg.t1} + ${cfg.t2} = ${cfg.ans}\\text{ ч}$.`,
            mn: `Урсгал сөрөг: $t_2 = ${cfg.t2}\\text{ цаг}$. Нийт: $${cfg.ans}\\text{ цаг}$.`,
            en: `Upstream: $t_2 = ${cfg.t2}\\text{ h}$. Total: $${cfg.ans}\\text{ h}$.`,
          },
        ],
      });
    }

    case 'ege-math-12-extremum': {
      const cfg = pickFrom(
        [
          { shift: 15, ans: -12 },
          { shift: 24, ans: -3 },
          { shift: 35, ans: 8 },
          { shift: 40, ans: 13 },
        ] as const,
        rng
      );
      return clone({
        statement: {
          ru: `Найдите наименьшее значение функции $y = x^3 - 3x^2 - 9x + ${cfg.shift}$ на отрезке $[-1; 4]$.`,
          mn: `$[-1; 4]$ хэрчим дээр $y = x^3 - 3x^2 - 9x + ${cfg.shift}$ функцийн хамгийн бага утгыг ол.`,
          en: `Find the minimum value of $y = x^3 - 3x^2 - 9x + ${cfg.shift}$ on $[-1, 4]$.`,
        },
        expectedAnswer: String(cfg.ans),
        solutionSteps: [
          {
            ru: `Точка минимума на $[-1; 4]$: $y'(x) = 3(x-3)(x+1) = 0 \\Rightarrow x_{\\min} = 3$.`,
            mn: `Минимумын цэг: $x = 3$.`,
            en: `Local minimum occurs at $x = 3$.`,
          },
          {
            ru: `Значение $y(3) = 27 - 27 - 27 + ${cfg.shift} = ${cfg.ans}$.`,
            mn: `$y(3) = -27 + ${cfg.shift} = ${cfg.ans}$.`,
            en: `$y(3) = -27 + ${cfg.shift} = ${cfg.ans}$.`,
          },
        ],
      });
    }

    case 'ege-phys-9-mkt': {
      const factor = pickFrom(['1.5', '2', '3', '3.5', '4'] as const, rng);
      const tKelv = pickFrom([280, 300, 320, 350] as const, rng);
      return clone({
        statement: {
          ru: `В закрытом цилиндре при постоянной температуре $T = ${tKelv}\\text{ К}$ идеальный газ сжали так, что его объём уменьшился в $${factor}$ раза. Во сколько раз увеличилось давление газа?`,
          mn: `Тогтмол $T = ${tKelv}\\text{ К}$ температурт идеал хийн эзэлхүүнийг $${factor}$ дахин багасгав. Даралт хэд дахин ихсэх вэ?`,
          en: `At constant temperature $T = ${tKelv}\\text{ K}$, an ideal gas is compressed so its volume drops by a factor of $${factor}$. By what factor does pressure increase?`,
        },
        expectedAnswer: factor,
        solutionSteps: [
          {
            ru: `При $T = \\text{const}$ выполняется закон Бойля–Мариотта $p_1 V_1 = p_2 V_2$.`,
            mn: `Бойль–Мариоттын хуулиар $p_1 V_1 = p_2 V_2$.`,
            en: `By Boyle’s Law, $p_1 V_1 = p_2 V_2$.`,
          },
          {
            ru: `Следовательно, $\\dfrac{p_2}{p_1} = \\dfrac{V_1}{V_2} = ${factor}$.`,
            mn: `Тиймээс даралт яг $${factor}$ дахин өснө.`,
            en: `Pressure increases by the exact factor $${factor}$.`,
          },
        ],
      });
    }

    case 'oge-chem-18-mass-frac': {
      const cfg = pickFrom(
        [
          { formula: '\\text{CaCO}_3', nameRu: 'карбоната кальция', nameMn: 'кальцийн карбонат', nameEn: 'calcium carbonate', elem: 'Ca', mr: 100, mEl: 40, pct: 40 },
          { formula: '\\text{MgO}', nameRu: 'оксида магния', nameMn: 'магнийн оксид', nameEn: 'magnesium oxide', elem: 'Mg', mr: 40, mEl: 24, pct: 60 },
          { formula: '\\text{SO}_2', nameRu: 'оксида серы(IV)', nameMn: 'хүхрийн(IV) оксид', nameEn: 'sulfur dioxide', elem: 'S', mr: 64, mEl: 32, pct: 50 },
          { formula: '\\text{CH}_4', nameRu: 'метана', nameMn: 'метан', nameEn: 'methane', elem: 'C', mr: 16, mEl: 12, pct: 75 },
        ] as const,
        rng
      );
      return clone({
        statement: {
          ru: `Вычислите в процентах массовую долю элемента $\\text{${cfg.elem}}$ в соединении ${cfg.nameRu} ($${cfg.formula}$). Ответ дайте в процентах.`,
          mn: `${cfg.nameMn} ($${cfg.formula}$) дахь $\\text{${cfg.elem}}$ элементийн массын хувийг (%) ол.`,
          en: `Calculate the mass percentage of $\\text{${cfg.elem}}$ in ${cfg.nameEn} ($${cfg.formula}$).`,
        },
        expectedAnswer: String(cfg.pct),
        solutionSteps: [
          {
            ru: `Молярная масса: $M_r(${cfg.formula}) = ${cfg.mr}\\text{ г/моль}$, масса элемента $\\text{${cfg.elem}} = ${cfg.mEl}$.`,
            mn: `Молийн масс $M_r = ${cfg.mr}$, элемент $${cfg.mEl}$.`,
            en: `Molar mass $M_r = ${cfg.mr}$, element mass $= ${cfg.mEl}$.`,
          },
          {
            ru: `$\\omega(\\text{${cfg.elem}}) = \\dfrac{${cfg.mEl}}{${cfg.mr}} \\cdot 100\\% = ${cfg.pct}\\%$.`,
            mn: `$\\omega = ${cfg.mEl}/${cfg.mr} \\cdot 100\\% = ${cfg.pct}\\%$.`,
            en: `Mass fraction $= ${cfg.pct}\\%$.`,
          },
        ],
      });
    }

    case 'oge-chem-20-coeffs': {
      const cfg = pickFrom(
        [
          { scheme: '\\text{Fe} + \\text{Cl}_2 \\to \\text{FeCl}_3', eq: '2\\text{Fe} + 3\\text{Cl}_2 = 2\\text{FeCl}_3', sum: 7 },
          { scheme: '\\text{Al} + \\text{O}_2 \\to \\text{Al}_2\\text{O}_3', eq: '4\\text{Al} + 3\\text{O}_2 = 2\\text{Al}_2\\text{O}_3', sum: 9 },
          { scheme: '\\text{Fe} + \\text{O}_2 \\to \\text{Fe}_3\\text{O}_4', eq: '3\\text{Fe} + 2\\text{O}_2 = \\text{Fe}_3\\text{O}_4', sum: 6 },
          { scheme: '\\text{NH}_3 + \\text{O}_2 \\to \\text{NO} + \\text{H}_2\\text{O}', eq: '4\\text{NH}_3 + 5\\text{O}_2 = 4\\text{NO} + 6\\text{H}_2\\text{O}', sum: 19 },
        ] as const,
        rng
      );
      return clone({
        statement: {
          ru: `Расставьте наименьшие целые коэффициенты в схеме реакции $${cfg.scheme}$ и найдите сумму ВСЕХ коэффициентов уравнения.`,
          mn: `$${cfg.scheme}$ урвалыг хамгийн бага бүхэл коэффициентээр тэнцүүлж, БҮХ коэффициентийн нийлбэрийг ол.`,
          en: `Balance $${cfg.scheme}$ with the smallest whole integers and find the sum of ALL coefficients.`,
        },
        expectedAnswer: String(cfg.sum),
        solutionSteps: [
          {
            ru: `Уравненная реакция: $${cfg.eq}$ (коэффициент $1$ не пишется, но учитывается в сумме).`,
            mn: `Тэнцүүлсэн урвал: $${cfg.eq}$.`,
            en: `Balanced equation: $${cfg.eq}$.`,
          },
          {
            ru: `Сумма всех коэффициентов равна $${cfg.sum}$.`,
            mn: `Нийлбэр нь $${cfg.sum}$.`,
            en: `Total coefficient sum $= ${cfg.sum}$.`,
          },
        ],
      });
    }

    case 'ege-chem-23-equilibrium': {
      const cfg = pickFrom(
        [
          { vol: 2, n2Mol: 1.0, h2Mol: 1.5, nh3Eq: '0.3', n2Eq: '0.35' },
          { vol: 2, n2Mol: 1.2, h2Mol: 1.6, nh3Eq: '0.4', n2Eq: '0.4' },
          { vol: 4, n2Mol: 2.0, h2Mol: 2.4, nh3Eq: '0.2', n2Eq: '0.4' },
          { vol: 5, n2Mol: 2.5, h2Mol: 3.0, nh3Eq: '0.2', n2Eq: '0.4' },
        ] as const,
        rng
      );
      const initConc = Number((cfg.n2Mol / cfg.vol).toFixed(2));
      const reacted = Number(cfg.nh3Eq) / 2;
      return clone({
        statement: {
          ru: `В реактор объёмом $${cfg.vol}\\text{ л}$ поместили $${cfg.n2Mol}\\text{ моль}$ азота и $${cfg.h2Mol}\\text{ моль}$ водорода: $\\text{N}_2 + 3\\text{H}_2 \\rightleftharpoons 2\\text{NH}_3$. В равновесии $[\\text{NH}_3] = ${cfg.nh3Eq}\\text{ моль/л}$. Определите равновесную концентрацию $[\\text{N}_2]$ в $\\text{моль/л}$.`,
          mn: `$${cfg.vol}\\text{ л}$ саванд $${cfg.n2Mol}\\text{ моль}$ азот ба $${cfg.h2Mol}\\text{ моль}$ устөрөгч хийв. Тэнцвэрт $[\\text{NH}_3] = ${cfg.nh3Eq}\\text{ моль/л}$ бол $[\\text{N}_2]$-г ол.`,
          en: `A $${cfg.vol}\\text{ L}$ reactor initially holds $${cfg.n2Mol}\\text{ mol}$ $\\text{N}_2$ and $${cfg.h2Mol}\\text{ mol}$ $\\text{H}_2$. At equilibrium $[\\text{NH}_3] = ${cfg.nh3Eq}\\text{ mol/L}$. Find equilibrium $[\\text{N}_2]$ in $\\text{mol/L}$.`,
        },
        expectedAnswer: cfg.n2Eq,
        solutionSteps: [
          {
            ru: `Исходная концентрация: $[\\text{N}_2]_0 = ${cfg.n2Mol} / ${cfg.vol} = ${initConc}\\text{ моль/л}$.`,
            mn: `Эхний концентрац: $[\\text{N}_2]_0 = ${initConc}\\text{ моль/л}$.`,
            en: `Initial $[\\text{N}_2]_0 = ${initConc}\\text{ mol/L}$.`,
          },
          {
            ru: `Прореагировало азота $0.5 \\cdot ${cfg.nh3Eq} = ${reacted}\\text{ моль/л}$, осталось $[\\text{N}_2] = ${initConc} - ${reacted} = ${cfg.n2Eq}\\text{ моль/л}$.`,
            mn: `Үлдсэн азот: $${initConc} - ${reacted} = ${cfg.n2Eq}\\text{ моль/л}$.`,
            en: `Equilibrium $[\\text{N}_2] = ${initConc} - ${reacted} = ${cfg.n2Eq}\\text{ mol/L}$.`,
          },
        ],
      });
    }

    case 'oge-inf-5-executor': {
      const addVal = pickFrom([2, 3, 4] as const, rng);
      const start = pickFrom([2, 3, 4] as const, rng);
      const b = pickFrom([3, 4, 5, 6] as const, rng);
      const target = (start + addVal) * b + addVal * 2;
      return clone({
        statement: {
          ru: `У исполнителя две команды: 1) прибавь $${addVal}$; 2) умножь на $b$ ($b \\ge 2$). Программа \`1211\` переводит число $${start}$ в число $${target}$. Найдите значение $b$.`,
          mn: `Гүйцэтгэгч: 1) $+${addVal}$; 2) $\\times b$ ($b \\ge 2$). \`1211\` програм $${start}$-ыг $${target}$ болгодог бол $b$-г ол.`,
          en: `Commands: 1) add $${addVal}$; 2) multiply by $b$ ($b \\ge 2$). Program \`1211\` turns $${start}$ into $${target}$. Find $b$.`,
        },
        expectedAnswer: String(b),
        solutionSteps: [
          {
            ru: `По шагам \`1211\`: $(((${start} + ${addVal}) \\cdot b) + ${addVal}) + ${addVal} = ${start + addVal}b + ${addVal * 2} = ${target}$.`,
            mn: `Алхмаар: $${start + addVal}b + ${addVal * 2} = ${target}$.`,
            en: `Tracing gives $${start + addVal}b + ${addVal * 2} = ${target}$.`,
          },
          {
            ru: `$${start + addVal}b = ${target - addVal * 2} \\Rightarrow b = ${b}$.`,
            mn: `$b = ${b}$.`,
            en: `$b = ${b}$.`,
          },
        ],
      });
    }

    case 'oge-inf-9-paths': {
      const cfg = pickFrom(
        [
          { left: 3, right: 2, total: 6 },
          { left: 3, right: 3, total: 9 },
          { left: 2, right: 3, total: 6 },
          { left: 4, right: 2, total: 8 },
        ] as const,
        rng
      );
      return clone({
        statement: {
          ru: `В ориентированном ациклическом графе от города А до города Г ведут ровно $${cfg.left}$ различных пути, от города Г до города Ж ведут $${cfg.right}$ различных пути, а также есть $1$ прямая дорога А→Ж (не проходящая через Г). Сколько существует путей из А в Ж, обязательно проходящих через Г?`,
          mn: `Графт А-аас Г хүртэл $${cfg.left}$ зам, Г-ээс Ж хүртэл $${cfg.right}$ зам, мөн Г-г тойрсон $1$ А→Ж зам бий. Заавал Г-ээр дайрах зам хэд вэ?`,
          en: `A DAG has $${cfg.left}$ paths from A to G, $${cfg.right}$ paths from G to Zh, plus 1 direct bypass edge A→Zh. How many paths from A to Zh must pass through G?`,
        },
        expectedAnswer: String(cfg.total),
        solutionSteps: [
          {
            ru: `Отбрасываем прямой обход А→Ж, не заходящий в Г.`,
            mn: `Г-ээр дайрахгүй А→Ж замыг хасна.`,
            en: `Discard the direct bypass A→Zh.`,
          },
          {
            ru: `По правилу произведения: $${cfg.left} \\cdot ${cfg.right} = ${cfg.total}$.`,
            mn: `Нийт зам: $${cfg.left} \\cdot ${cfg.right} = ${cfg.total}$.`,
            en: `By multiplication: $${cfg.left} \\cdot ${cfg.right} = ${cfg.total}$.`,
          },
        ],
      });
    }

    case 'ege-inf-11-password': {
      const cfg = pickFrom(
        [
          { len: 10, alpha: 64, bits: 6, bytes: 8, users: 30, ans: 240 },
          { len: 15, alpha: 32, bits: 5, bytes: 10, users: 40, ans: 400 },
          { len: 14, alpha: 16, bits: 4, bytes: 7, users: 50, ans: 350 },
          { len: 11, alpha: 64, bits: 6, bytes: 9, users: 20, ans: 180 },
        ] as const,
        rng
      );
      return clone({
        statement: {
          ru: `Каждый пароль состоит из $${cfg.len}$ символов, выбранных из $${cfg.alpha}$-символьного алфавита. Пароль кодируется минимальным целым числом байт (с одинаковым битовым кодированием каждого символа). Сколько байт нужно для $${cfg.users}$ пользователей?`,
          mn: `Нууц үг нь $${cfg.alpha}$ тэмдэгттэй цагаан толгойгоос $${cfg.len}$ тэмдэгтээс тогтоно (бүхэл байтаар хадгална). $${cfg.users}$ хэрэглэгчид хэдэн байт шаардлагатай вэ?`,
          en: `Each password is $${cfg.len}$ chars from a $${cfg.alpha}$-symbol alphabet, padded to the minimum whole byte count. How many bytes are required for $${cfg.users}$ users?`,
        },
        expectedAnswer: String(cfg.ans),
        solutionSteps: [
          {
            ru: `$${cfg.alpha} = 2^{${cfg.bits}}$, значит на пароль нужно $${cfg.len} \\cdot ${cfg.bits} = ${cfg.len * cfg.bits}$ бит $= \\lceil ${((cfg.len * cfg.bits) / 8).toFixed(2)} \\rceil = ${cfg.bytes}$ байт.`,
            mn: `1 нууц үг = $${cfg.len * cfg.bits}$ бит $\\to ${cfg.bytes}$ байт.`,
            en: `${cfg.len * cfg.bits} bits $\\to$ ceiling to $${cfg.bytes}$ bytes.`,
          },
          {
            ru: `Для $${cfg.users}$ пользователей: $${cfg.users} \\cdot ${cfg.bytes} = ${cfg.ans}$ байт.`,
            mn: `Нийт: $${cfg.users} \\cdot ${cfg.bytes} = ${cfg.ans}$ байт.`,
            en: `Total: $${cfg.users} \\cdot ${cfg.bytes} = ${cfg.ans}$ bytes.`,
          },
        ],
      });
    }

    case 'ege-inf-13-ip': {
      const cfg = pickFrom(
        [
          { maskEnd: 192, zeros: 6, hosts: 64 },
          { maskEnd: 240, zeros: 4, hosts: 16 },
          { maskEnd: 248, zeros: 3, hosts: 8 },
          { maskEnd: 224, zeros: 5, hosts: 32 },
        ] as const,
        rng
      );
      return clone({
        statement: {
          ru: `Для подсети задана маска $255.255.255.${cfg.maskEnd}$. Найдите общее число IP-адресов ($2^k$) в этой подсети (включая адрес сети и широковещательный адрес).`,
          mn: `Дэд сүлжээний маск $255.255.255.${cfg.maskEnd}$. Энэ сүлжээнд нийт хэдэн IP хаяг ($2^k$) байх вэ?`,
          en: `A subnet has mask $255.255.255.${cfg.maskEnd}$. Find the total count of IP addresses ($2^k$) in this subnet.`,
        },
        expectedAnswer: String(cfg.hosts),
        solutionSteps: [
          {
            ru: `$${cfg.maskEnd}_{10}$ в двоичной записи имеет $${cfg.zeros}$ нулевых бит справа ($k = ${cfg.zeros}$).`,
            mn: `Сүүлийн байтад $k = ${cfg.zeros}$ тэг байна.`,
            en: `The final octet leaves $k = ${cfg.zeros}$ trailing zero bits.`,
          },
          {
            ru: `Общее число адресов: $2^{${cfg.zeros}} = ${cfg.hosts}$.`,
            mn: `Нийт хаяг: $2^{${cfg.zeros}} = ${cfg.hosts}$.`,
            en: `Total addresses: $2^{${cfg.zeros}} = ${cfg.hosts}$.`,
          },
        ],
      });
    }

    case 'ege-bio-4-genetics': {
      const cfg = pickFrom(
        [
          { targetRu: 'ДОМИНАНТНЫМ фенотипом ($AA$ или $Aa$)', targetMn: 'НОЁЛОГЧ шинж тэмдэгтэй ($AA, Aa$)', targetEn: 'DOMINANT phenotype ($AA$ or $Aa$)', pct: '75' },
          { targetRu: 'ГЕТЕРОЗИГОТНЫМ генотипом ($Aa$)', targetMn: 'ГЕТЕРОЗИГОТ ($Aa$)', targetEn: 'HETEROZYGOUS genotype ($Aa$)', pct: '50' },
          { targetRu: 'РЕЦЕССИВНЫМ фенотипом ($aa$)', targetMn: 'РЕЦЕССИВ шинж тэмдэгтэй ($aa$)', targetEn: 'RECESSIVE phenotype ($aa$)', pct: '25' },
        ] as const,
        rng
      );
      return clone({
        statement: {
          ru: `Сколько процентов потомков с ${cfg.targetRu} ожидается при скрещивании двух гетерозигот ($Aa \\times Aa$) при полном доминировании?`,
          mn: `Хоёр гетерозигот ($Aa \\times Aa$) эвцэлдүүлэхэд үр төлийн хэдэн хувь нь ${cfg.targetMn} байх вэ?`,
          en: `In a monohybrid cross $Aa \\times Aa$ with complete dominance, what percentage of offspring exhibit ${cfg.targetEn}?`,
        },
        expectedAnswer: cfg.pct,
        solutionSteps: [
          {
            ru: `По решётке Пеннета расщепление генотипов составляет $25\\% AA : 50\\% Aa : 25\\% aa$.`,
            mn: `Пеннетийн тороор $25\\% AA : 50\\% Aa : 25\\% aa$.`,
            en: `Punnett ratio: $25\\% AA : 50\\% Aa : 25\\% aa$.`,
          },
          {
            ru: `Искомая доля равна $${cfg.pct}\\%$.`,
            mn: `Хариу: $${cfg.pct}\\%$.`,
            en: `Expected share: $${cfg.pct}\\%$.`,
          },
        ],
      });
    }

    default:
      return baseTask;
  }
}

export function buildParametricVariantMap(
  tasks: FipiExamTask[],
  variantNumber: number,
  rng: () => number = Math.random
): Record<string, { task: FipiExamTask; variantNum: number }> {
  const nextMap: Record<string, { task: FipiExamTask; variantNum: number }> = {};
  for (const task of tasks) {
    if (supportsParametricFipiVariant(task.id)) {
      nextMap[task.id] = {
        task: generateFreshFipiTask(task, variantNumber, rng),
        variantNum: variantNumber,
      };
    }
  }
  return nextMap;
}


