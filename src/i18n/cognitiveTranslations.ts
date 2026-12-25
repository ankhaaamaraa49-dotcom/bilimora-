import type { Language } from './translations.ts';
import type { AdaptiveDrillTrack, VerbalLogicItem } from '../data/adaptiveDrillsData.ts';
import type { IqDomainId, IqQuestion } from '../data/iqTestData.ts';
import type {
  ThinkingModalityId,
  CognitiveCapabilityId,
  CognitiveSkillId,
  ErrorDnaCategory,
} from '../types.ts';

export const ADAPTIVE_TRACK_META_I18N: Record<
  AdaptiveDrillTrack,
  Record<
    Language,
    { title: string; shortLabel: string; targetArea: string; unitLabel: string; description: string }
  >
> = {
  verbal_logic: {
    ru: {
      title: 'Вербально-логический тренажёр',
      shortLabel: 'Вербальная логика',
      targetArea: 'Пункт 14 · Вербально-логическое мышление',
      unitLabel: 'Уровень',
      description:
        'Силлогизмы, контрапозиции, отрицание кванторов, поиск скрытых допущений и логических ошибок с адаптивной сложностью.',
    },
    mn: {
      title: 'Хэл яриа ба логикийн дасгалжуулагч',
      shortLabel: 'Хэл зүйн логик',
      targetArea: '14-р зүйл · Хэл яриа-логик сэтгэлгээ',
      unitLabel: 'Түвшин',
      description:
        'Силлогизм, контрапозиц, кванторын үгүйсгэл, далд урьдчилсан нөхцөл ба логик алдааг дасан зохицох хүндрэлээр олох.',
    },
    en: {
      title: 'Verbal-Logic Trainer',
      shortLabel: 'Verbal Logic',
      targetArea: 'Item 14 · Verbal-Logical Thinking',
      unitLabel: 'Level',
      description:
        'Syllogisms, contrapositives, quantifier negation, hidden assumptions, and logical fallacies with adaptive difficulty.',
    },
  },
  digit_span: {
    ru: {
      title: 'Обратный цифровой спан',
      shortLabel: 'Цифровой спан',
      targetArea: 'Пункт 16 · Рабочая память (вербальный буфер)',
      unitLabel: 'Длина',
      description:
        'Запомните последовательность цифр и введите её в обратном порядке. Длина адаптируется от 4 до 9 цифр.',
    },
    mn: {
      title: 'Урвуу тооны дараалал',
      shortLabel: 'Тооны ой тогтоолт',
      targetArea: '16-р зүйл · Ажлын санах ой (үгийн буфер)',
      unitLabel: 'Урт',
      description:
        'Тоонуудын дарааллыг цээжлээд урвуу дарааллаар оруулна уу. Урт нь 4-өөс 9 орон хүртэл дасан зохицно.',
    },
    en: {
      title: 'Backward Digit Span',
      shortLabel: 'Digit Span',
      targetArea: 'Item 16 · Working Memory (Verbal Buffer)',
      unitLabel: 'Length',
      description:
        'Memorize a sequence of digits and enter it in reverse order. Sequence length adapts between 4 and 9 digits.',
    },
  },
  grid_span: {
    ru: {
      title: 'Пространственная матрица',
      shortLabel: 'Corsi матрица',
      targetArea: 'Пункт 16 · Зрительно-пространственная память',
      unitLabel: 'Шагов',
      description:
        'Повторите последовательность подсвеченных ячеек на сетке 3×3 (или 4×4 на высоких уровнях).',
    },
    mn: {
      title: 'Орон зайн матриц',
      shortLabel: 'Corsi матриц',
      targetArea: '16-р зүйл · Хараа-орон зайн санах ой',
      unitLabel: 'Алхам',
      description:
        '3×3 (эсвэл өндөр түвшинд 4×4) торон дээр ассан нүднүүдийн дарааллыг давтаж дарна уу.',
    },
    en: {
      title: 'Spatial Grid Span',
      shortLabel: 'Corsi Matrix',
      targetArea: 'Item 16 · Visuospatial Working Memory',
      unitLabel: 'Steps',
      description:
        'Repeat the sequence of highlighted cells on a 3×3 grid (or 4×4 at higher levels).',
    },
  },
  n_back: {
    ru: {
      title: 'Поток N-Back',
      shortLabel: 'N-Back',
      targetArea: 'Пункт 16 · Обновление рабочей памяти и фокус',
      unitLabel: 'Шаг N',
      description:
        'Нажимайте «Совпадение» (или пробел), если текущий символ совпадает с символом N шагов назад.',
    },
    mn: {
      title: 'N-Back урсгал',
      shortLabel: 'N-Back',
      targetArea: '16-р зүйл · Ажлын санах ой шинэчлэл ба төвлөрөл',
      unitLabel: 'N алхам',
      description:
        'Одоогийн тэмдэгт N алхмын өмнөх тэмдэгттэй таарч байвал «Тохирлоо» (эсвэл зай авах товч) дарна уу.',
    },
    en: {
      title: 'N-Back Stream',
      shortLabel: 'N-Back',
      targetArea: 'Item 16 · Working Memory Updating & Focus',
      unitLabel: 'Step N',
      description:
        'Press "Match" (or Spacebar) whenever the current symbol matches the symbol shown N steps earlier.',
    },
  },
};

export interface VerbalLogicLocalizedFields {
  categoryLabel: string;
  prompt: string;
  options: [string, string, string, string];
  explanation: string;
}

export const VERBAL_LOGIC_I18N: Record<string, Partial<Record<Language, VerbalLogicLocalizedFields>>> = {
  vl_01: {
    mn: {
      categoryLabel: 'Силлогизм',
      prompt:
        'Бүх полимер нь макромолекул юм. Зарим хуванцар нь полимер юм. Эдгээр хоёр нөхцөлөөс ямар дүгнэлт гарцаагүй гарах вэ?',
      options: [
        'Бүх хуванцар нь макромолекул мөн',
        'Зарим хуванцар нь макромолекул мөн',
        'Бүх макромолекул нь хуванцар мөн',
        'Ямар ч хуванцар полимер байж чадахгүй',
      ],
      explanation:
        '«Хуванцар ∩ полимер» олонлог хоосон биш бөгөөд бүх полимер нь макромолекулд багтах тул ядаж зарим хуванцар макромолекул байх ёстой.',
    },
    en: {
      categoryLabel: 'Syllogism',
      prompt:
        'All polymers are macromolecules. Some plastics are polymers. Which conclusion strictly follows from these two premises?',
      options: [
        'All plastics are macromolecules',
        'Some plastics are macromolecules',
        'All macromolecules are plastics',
        'No plastic can be a polymer',
      ],
      explanation:
        'Since the intersection "plastics ∩ polymers" is non-empty and every polymer belongs to macromolecules, at least some plastics must be macromolecules.',
    },
  },
  vl_02: {
    mn: {
      categoryLabel: 'Контрапозиц',
      prompt:
        '«Хэрэв ширүүн бороо орвол зам нойтон байна» гэсэн өгүүлбэр үнэн. Одоо зам хуурай байна. Ямар дүгнэлт гарцаагүй гарах вэ?',
      options: [
        'Ширүүн бороо ороогүй байна',
        'Ширүүн бороо удахгүй зогсоно',
        'Энэ өгүүлбэр зөрчигдсөн',
        'Ямар ч дүгнэлт хийх боломжгүй',
      ],
      explanation:
        'Modus tollens дүрмээр (A → B) болон ¬B-ээс ¬A гарцаагүй гарна: үр дагавар «зам нойтон» худал тул шалтгаан «ширүүн бороо орж байна» мөн худал.',
    },
    en: {
      categoryLabel: 'Contrapositive',
      prompt:
        'The statement "If it rains heavily, the asphalt is wet" is true. Right now the asphalt is dry. What strictly follows?',
      options: [
        'It is not raining heavily',
        'Heavy rain will stop soon',
        'The statement is violated',
        'No conclusion can be drawn',
      ],
      explanation:
        'By modus tollens, from (A → B) and ¬B we strictly deduce ¬A: since "the asphalt is wet" is false, "it is raining heavily" must also be false.',
    },
  },
  vl_03: {
    mn: {
      categoryLabel: 'Үгийн аналог',
      prompt: '«Термометр : температур» гэсэн харьцааг хамгийн зөв илэрхийлэх хосыг сонгоно уу.',
      options: [
        'Шугам : металл',
        'Барометр : агаарын даралт',
        'Луужин : соронз',
        'Микроскоп : шил',
      ],
      explanation:
        'Термометр нь «температур» хэмээх хэмжигдэхүүнийг хэмждэг багаж. Яг үүнтэй адил барометр нь агаарын даралтыг хэмждэг. Бусад хос нь материал эсвэл эд ангийг заасан байна.',
    },
    en: {
      categoryLabel: 'Verbal Analogy',
      prompt: 'Choose the pair that best reproduces the relationship: "thermometer : temperature".',
      options: [
        'Ruler : metal',
        'Barometer : atmospheric pressure',
        'Compass : magnet',
        'Microscope : glass',
      ],
      explanation:
        'A thermometer is a measuring instrument for the quantity "temperature". Likewise, a barometer measures atmospheric pressure. Other pairs link a tool to a material or part.',
    },
  },
  vl_04: {
    mn: {
      categoryLabel: 'Зайлшгүй нөхцөл',
      prompt: 'Мод шатахад хүчилтөрөгч зайлшгүй шаардлагатай. Аль дүгнэлт логикийн хувьд яг зөв бэ?',
      options: [
        'Ойролцоо хүчилтөрөгч байвал мод заавал шатна',
        'Хүчилтөрөгчгүйгээр мод шатаж чадахгүй',
        'Хүчилтөрөгч өөрөө түлшийг орлоно',
        'Халаах үед хүчилтөрөгч хэрэггүй',
      ],
      explanation:
        'Зайлшгүй нөхцөл гэдэг нь: нөхцөл байхгүй бол үзэгдэл гарахгүй (¬O → ¬F). Энэ нь зөвхөн хүчилтөрөгч байснаар гал заавал асна гэсэн үг биш.',
    },
    en: {
      categoryLabel: 'Necessary Condition',
      prompt: 'Oxygen is necessary for wood to burn. Which conclusion is logically exact?',
      options: [
        'If oxygen is nearby, wood will definitely burn',
        'Without oxygen, wood cannot burn',
        'Oxygen alone replaces fuel',
        'Oxygen is not needed when heated',
      ],
      explanation:
        'A necessary condition means: without the condition, the phenomenon cannot occur (¬O → ¬F). It does not guarantee burning occurs with oxygen alone.',
    },
  },
  vl_05: {
    mn: {
      categoryLabel: 'Кванторын үгүйсгэл',
      prompt:
        '«Энэ багцын бүх алгоритм полиномиал хугацаанд дуусдаг» гэсэн өгүүлбэрийн яг зөв логик үгүйсгэл аль нь вэ?',
      options: [
        'Энэ багцын аль ч алгоритм полиномиал хугацаанд дуусахгүй',
        'Энэ багцад полиномиал хугацаанд дуусдаггүй ядаж нэг алгоритм оршин байна',
        'Ихэнх алгоритм удаан ажилладаг',
        'Багц доторх зөвхөн нэг алгоритм хурдан ажилладаг',
      ],
      explanation:
        'Кванторуудын де Морганы хуулиар: ¬(∀x P(x)) ⇔ ∃x ¬P(x). «Бүгд» гэдгийг няцаахад «аль нь ч биш» бус, ганц эсрэг жишээ хангалттай.',
    },
    en: {
      categoryLabel: 'Quantifier Negation',
      prompt:
        'Which statement is the exact logical negation of: "All algorithms in this suite terminate in polynomial time"?',
      options: [
        'No algorithm in this suite terminates in polynomial time',
        'There exists at least one algorithm in this suite that does not terminate in polynomial time',
        'Most algorithms run slowly',
        'Only one algorithm in the suite runs fast',
      ],
      explanation:
        'By De Morgan’s law for quantifiers: ¬(∀x P(x)) ⇔ ∃x ¬P(x). To refute "all", a single counterexample suffices rather than "none".',
    },
  },
  vl_06: {
    mn: {
      categoryLabel: 'Далд урьдчилсан нөхцөл',
      prompt:
        '«Хөргөлтийн системийг сольсны дараа серверийн гацалт 40% буурлаа. Тиймээс өмнөх бүх гацалтын шалтгаан нь зөвхөн хэт халалт байжээ». Энэ дүгнэлтийн логик алдаа юу вэ?',
      options: [
        'Дүгнэлт гацалт буурсан хувийг тооцоогүй байна',
        'Үлдсэн 60% гацалт болон дагалдах бусад өөрчлөлтийг үгүйсгээгүй байна',
        'Хэт халалт физикийн хувьд серверт нөлөөлж чадахгүй',
        'Аливаа тоног төхөөрөмжийн солилт ажлыг үргэлж муутгадаг',
      ],
      explanation:
        '40% буурснаас «бүх» болон «зөвхөн» гэсэн дүгнэлт гарахгүй. Мөн бусад хүчин зүйлсийг (програм хангамжийн шинэчлэл, ачааллын өөрчлөлт) хянахгүйгээр учир шалтгааныг бүрэн батлаагүй.',
    },
    en: {
      categoryLabel: 'Hidden Assumption',
      prompt:
        '"After replacing the cooling system, server crashes dropped by 40%. Therefore, overheating was the only cause of all past crashes." What is the logical flaw?',
      options: [
        'The conclusion ignores the percentage drop in crashes',
        'The remaining 60% of crashes and possible concurrent changes are not ruled out',
        'Overheating physically cannot affect servers',
        'Any hardware replacement always degrades performance',
      ],
      explanation:
        '"All" and "only" do not follow from a 40% drop. Moreover, without controlling for other changes (software updates, load changes), causality is not fully established.',
    },
  },
  vl_07: {
    mn: {
      categoryLabel: 'Зөвхөн нөхцөлд',
      prompt:
        '«Зөвхөн катализатор байгаа үед л урвал 25 °C-т хурдан явагддаг» гэсэн дүрэм үнэн. Хэмжилтээр 25 °C-т урвал хурдан явагдсан. Юу гарцаагүй мөрдөгдөх вэ?',
      options: [
        'Катализатор оролцсон байна',
        'Катализатор хурдад нөлөөлдөггүй',
        'Катализатор нэмбэл урвал үргэлж хурдан болно',
        'Температур 25 °C-аас дээш байна',
      ],
      explanation:
        '«Зөвхөн Q үед л P» гэдэг нь «P → Q» (Q нь P-ийн зайлшгүй нөхцөл). P үнэн (25 °C-т урвал хурдан) тул Q заавал үнэн (катализатор бий).',
    },
    en: {
      categoryLabel: 'Only-If Condition',
      prompt:
        'Rule: "Only when a catalyst is present does the reaction proceed rapidly at 25 °C." Measurements show the reaction proceeds rapidly at 25 °C. What strictly follows?',
      options: [
        'A catalyst is present',
        'The catalyst does not affect the rate',
        'Adding a catalyst always makes the reaction fast',
        'The temperature is above 25 °C',
      ],
      explanation:
        '"P only if Q" means "P → Q" (Q is necessary for P). Since P holds (the reaction is fast at 25 °C), Q must hold (a catalyst is present).',
    },
  },
  vl_08: {
    mn: {
      categoryLabel: 'Силлогизм',
      prompt:
        '2-оос их ямар ч анхны тоо тэгш биш. M олонлогийн бүх элемент нь 2-оос их анхны тоо юм. Юу гарцаагүй үнэн бэ?',
      options: [
        'M олонлогийн зарим элемент 2-т хуваагдана',
        'Бүх сондгой тоо M-д харьяалагдана',
        'M олонлогийн аль ч элемент тэгш биш',
        'M олонлог хоосон',
      ],
      explanation:
        'Энэ бол Celarent дүрс: (Q дунд P байхгүй) ба (бүх M нь P) нөхцөлөөс (Q дунд M байхгүй) гарна. M нь бүх сондгой тоог агуулах албагүй.',
    },
    en: {
      categoryLabel: 'Syllogism',
      prompt:
        'No prime number greater than 2 is even. Every element of set M is a prime number greater than 2. What strictly follows?',
      options: [
        'Some elements of M are divisible by 2',
        'Every odd number belongs to M',
        'No element of set M is even',
        'Set M is empty',
      ],
      explanation:
        'This is the Celarent syllogism: (no P is Q) and (all M are P) entails (no M is Q). Set M does not need to contain all odd numbers.',
    },
  },
  vl_09: {
    mn: {
      categoryLabel: 'Импликацийн үгүйсгэл',
      prompt:
        '«Хэрэв загвар хэт таарсан (overfit) бол сургалтын өгөгдөл дээр муу ажилладаг» гэсэн өгүүлбэрийн үгүйсгэлтэй логикийн хувьд тэнцүү өгүүлбэр аль нь вэ?',
      options: [
        'Хэрэв загвар хэт таараагүй бол сургалтын өгөгдөл дээр сайн ажилладаг',
        'Загвар хэт таарсан бөгөөд сургалтын өгөгдөл дээр муу ажилладаггүй',
        'Загвар хэт таараагүй эсвэл сургалтын өгөгдөл дээр муу ажилладаг',
        'Ямар ч загвар хэт таардаггүй',
      ],
      explanation:
        'Импликацийн үгүйсгэл ¬(A → B) нь үргэлж A ∧ ¬B конъюнкцтай тэнцүү: нөхцөл A үнэн бөгөөд үр дагавар B худал.',
    },
    en: {
      categoryLabel: 'Implication Negation',
      prompt:
        'Which statement is logically equivalent to the negation of: "If a model is overfitted, then it performs poorly on the training set"?',
      options: [
        'If a model is not overfitted, it performs well on the training set',
        'The model is overfitted and does not perform poorly on the training set',
        'The model is not overfitted or it performs poorly on the training set',
        'No model ever overfits',
      ],
      explanation:
        'The negation of an implication ¬(A → B) is always equivalent to the conjunction A ∧ ¬B: premise A is true while consequent B is false.',
    },
  },
  vl_10: {
    mn: {
      categoryLabel: 'Логик алдаа',
      prompt:
        '«Жагсаалтад байгаа хамгийн амжилттай арван технологийн компани гаражид эхэлсэн — тиймээс гаражид эхлэх нь амжилтын магадлалыг нэмэгдүүлдэг». Ямар алдаа гарсан бэ?',
      options: [
        'Амьд үлдэгчийн алдаа (Survivorship bias): гаражид эхлээд дампуурсан компаниудыг тооцоогүй',
        'Хурд ба хурдатгалын ойлголтыг андуурсан',
        'Жагсаалтаас иш татаагүй тойрог нотолгоо',
        'Зөрчилдөөний хуулийг зөрчсөн',
      ],
      explanation:
        'Зөвхөн P(гараж | амжилт)-ыг хараад P(амжилт | гараж) нөхцөлт магадлалыг үнэлж болохгүй. Гаражид эхэлсэн бүх компаниудын дундах бүтэлгүйтлийн хувийг мэдэх шаардлагатай.',
    },
    en: {
      categoryLabel: 'Logical Fallacy',
      prompt:
        '"The ten most successful tech companies on the list started in a garage—therefore starting in a garage raises your odds of success." What fallacy is committed?',
      options: [
        'Survivorship bias: failed companies that also started in a garage are omitted',
        'Confusing velocity and acceleration',
        'A circular argument without citing the list',
        'Violating the law of non-contradiction',
      ],
      explanation:
        'You cannot infer conditional probability P(success | garage) solely from P(garage | success). You must account for the failure rate among all garage-founded startups.',
    },
  },
  vl_11: {
    mn: {
      categoryLabel: 'Албан ёсны гаргалгаа',
      prompt:
        'Гурван нөхцөл өгөгдсөн: (1) Хэрэв A бол B эсвэл C. (2) Хэрэв B бол D. (3) D худал бөгөөд A үнэн болох нь мэдэгдэж байна. Юу заавал үнэн бэ?',
      options: ['B', 'A биш', 'C', 'C биш'],
      explanation:
        '(2) ба ¬D-ээс modus tollens-оор ¬B гарна. (1) ба A-аас (B ∨ C) гарна. B худал тул дизъюнкц үнэн байхын тулд C заавал үнэн байх ёстой.',
    },
    en: {
      categoryLabel: 'Formal Deduction',
      prompt:
        'Given three premises: (1) If A, then B or C. (2) If B, then D. (3) D is false and A is true. What must be true?',
      options: ['B', 'Not-A', 'C', 'Not-C'],
      explanation:
        'From (2) and ¬D, modus tollens yields ¬B. From (1) and A, we get (B ∨ C). Since B is false, C must be true for the disjunction to hold.',
    },
  },
  vl_12: {
    mn: {
      categoryLabel: 'Урвуу импликац',
      prompt:
        '«Функц x₀ цэгт зөвхөн x₀ цэгт тасралтгүй байх үед л дифференциалчлагдана» гэсэн өгүүлбэр үнэн. Үүнээс аль өгүүлбэр логикоор МӨРДӨГДӨХГҮЙ вэ?',
      options: [
        'Хэрэв функц x₀ цэгт тасралтгүй биш бол x₀ цэгт дифференциалчлагдахгүй',
        'x₀ цэгт тасралтгүй байх нь дифференциалчлагдах зайлшгүй нөхцөл',
        'Хэрэв функц x₀ цэгт тасралтгүй бол x₀ цэгт дифференциалчлагдана',
        'x₀ цэгт дифференциалчлагдах нь x₀ цэгт тасралтгүй байх хүрэлцээтэй нөхцөл',
      ],
      explanation:
        '(A → B)-ээс урвуу (B → A)-г гаргаж болохгүй. Жишээлбэл, f(x) = |x| функц тэг цэгт тасралтгүй боловч уг цэгт дифференциалчлагдахгүй.',
    },
    en: {
      categoryLabel: 'Converse Fallacy',
      prompt:
        'True statement: "A function is differentiable at x₀ only if it is continuous at x₀." Which statement does NOT logically follow?',
      options: [
        'If a function is not continuous at x₀, it is not differentiable at x₀',
        'Continuity at x₀ is a necessary condition for differentiability at x₀',
        'If a function is continuous at x₀, it is differentiable at x₀',
        'Differentiability at x₀ is a sufficient condition for continuity at x₀',
      ],
      explanation:
        'You cannot deduce the converse (B → A) from (A → B). For example, f(x) = |x| is continuous at zero, yet not differentiable there.',
    },
  },
};

export function getLocalizedVerbalLogicItem(
  item: VerbalLogicItem,
  lang: Language
): VerbalLogicLocalizedFields {
  if (lang === 'ru') {
    return {
      categoryLabel: item.categoryLabel,
      prompt: item.prompt,
      options: item.options,
      explanation: item.explanation,
    };
  }
  const entry = VERBAL_LOGIC_I18N[item.id]?.[lang];
  if (entry) return entry;
  return {
    categoryLabel: item.categoryLabel,
    prompt: item.prompt,
    options: item.options,
    explanation: item.explanation,
  };
}

export const IQ_DOMAINS_I18N: Record<
  IqDomainId,
  Record<Language, { label: string; shortLabel: string }>
> = {
  logic: {
    ru: { label: 'Логика и дедукция', shortLabel: 'Логика' },
    mn: { label: 'Логик ба дедукц', shortLabel: 'Логик' },
    en: { label: 'Logic & Deduction', shortLabel: 'Logic' },
  },
  numerical: {
    ru: { label: 'Числовые последовательности', shortLabel: 'Ряды' },
    mn: { label: 'Тоон дараалал', shortLabel: 'Дараалал' },
    en: { label: 'Number Sequences', shortLabel: 'Sequences' },
  },
  spatial: {
    ru: { label: 'Пространственные матрицы', shortLabel: 'Матрицы' },
    mn: { label: 'Орон зайн матриц', shortLabel: 'Матриц' },
    en: { label: 'Spatial Matrices', shortLabel: 'Matrices' },
  },
  abstract: {
    ru: { label: 'Абстрактное мышление', shortLabel: 'Абстракция' },
    mn: { label: 'Хийсвэр сэтгэлгээ', shortLabel: 'Хийсвэр' },
    en: { label: 'Abstract Reasoning', shortLabel: 'Abstract' },
  },
};

export function getLocalizedIqTierLabel(iq: number, lang: Language): string {
  if (lang === 'mn') {
    if (iq >= 130) return 'Маш өндөр (ойролцоогоор ≥ 98 перцентиль)';
    if (iq >= 120) return 'Өндөр';
    if (iq >= 110) return 'Дунджаас дээгүүр';
    if (iq >= 90) return 'Дундаж түвшин';
    if (iq >= 80) return 'Дунджаас доогуур';
    return 'Суурь түвшин';
  }
  if (lang === 'en') {
    if (iq >= 130) return 'Very High (approx. ≥ 98th percentile)';
    if (iq >= 120) return 'High';
    if (iq >= 110) return 'Above Average';
    if (iq >= 90) return 'Average Range';
    if (iq >= 80) return 'Below Average';
    return 'Foundational Range';
  }
  if (iq >= 130) return 'Очень высокий (ориентировочно ≥ 98 перц.)';
  if (iq >= 120) return 'Высокий';
  if (iq >= 110) return 'Выше среднего';
  if (iq >= 90) return 'Средний диапазон';
  if (iq >= 80) return 'Ниже среднего';
  return 'Базовый диапазон';
}

export interface IqQuestionLocalizedFields {
  prompt: string;
  options: string[];
  explanation: string;
}

export const IQ_QUESTIONS_I18N: Record<string, Partial<Record<Language, IqQuestionLocalizedFields>>> = {
  num_1: {
    mn: {
      prompt: 'Дараах дарааллыг ямар тоо үргэлжлүүлэх вэ: 2, 6, 12, 20, 30, ?',
      options: ['38', '40', '42', '44'],
      explanation: 'Зөрүү нь 2-оор өсөж байна: +4, +6, +8, +10, тиймээс дараагийн алхам +12 → 30 + 12 = 42 (n=6 үед n(n+1)).',
    },
    en: {
      prompt: 'Which number continues the sequence: 2, 6, 12, 20, 30, ?',
      options: ['38', '40', '42', '44'],
      explanation: 'Differences grow by 2: +4, +6, +8, +10, so the next step is +12 → 30 + 12 = 42 (formula n(n+1) at n=6).',
    },
  },
  num_2: {
    mn: {
      prompt: 'Дарааллыг үргэлжлүүлнэ үү: 3, 5, 9, 17, 33, ?',
      options: ['49', '63', '65', '67'],
      explanation: 'Зөрүү нь хоёр дахин өсөж байна: +2, +4, +8, +16, +32. Тэгэхээр 33 + 32 = 65 (эсвэл xₙ₊₁ = 2xₙ − 1).',
    },
    en: {
      prompt: 'Continue the sequence: 3, 5, 9, 17, 33, ?',
      options: ['49', '63', '65', '67'],
      explanation: 'Differences double: +2, +4, +8, +16, +32. Thus 33 + 32 = 65 (or recurrence xₙ₊₁ = 2xₙ − 1).',
    },
  },
  num_3: {
    mn: {
      prompt: 'Дутуу тоог олно уу: 10, 12, 9, 15, 8, 18, 7, ?',
      options: ['19', '20', '21', '24'],
      explanation: 'Хоёр эгнээ сөөлжилж байна: сондгой байрлалууд буурч (10, 9, 8, 7), тэгш байрлалууд 3-аар өснө (12, 15, 18, 21).',
    },
    en: {
      prompt: 'Find the missing number: 10, 12, 9, 15, 8, 18, 7, ?',
      options: ['19', '20', '21', '24'],
      explanation: 'Two sequences alternate: odd positions decrease (10, 9, 8, 7), while even positions increase by 3 (12, 15, 18, 21).',
    },
  },
  num_4: {
    mn: {
      prompt: 'Асуултын тэмдгийн оронд ямар тоо байх ёстой вэ: 0, 6, 24, 60, 120, ?',
      options: ['180', '196', '210', '216'],
      explanation: 'Гишүүн бүр n = 1, 2, 3, 4, 5, 6 үед n³ − n-тэй тэнцүү. n = 6 үед: 6³ − 6 = 216 − 6 = 210.',
    },
    en: {
      prompt: 'What number belongs in place of the question mark: 0, 6, 24, 60, 120, ?',
      options: ['180', '196', '210', '216'],
      explanation: 'Each term equals n³ − n for n = 1, 2, 3, 4, 5, 6. At n = 6: 6³ − 6 = 216 − 6 = 210.',
    },
  },
  num_5: {
    mn: {
      prompt: 'Зүй тогтлыг олж дарааллыг үргэлжлүүлнэ үү: 2, 6, 15, 31, 56, ?',
      options: ['81', '88', '92', '96'],
      explanation: 'Нэмэгдэл нь дараалсан квадратууд: +4 (2²), +9 (3²), +16 (4²), +25 (5²), +36 (6²). 56 + 36 = 92 гарна.',
    },
    en: {
      prompt: 'Identify the pattern and continue the sequence: 2, 6, 15, 31, 56, ?',
      options: ['81', '88', '92', '96'],
      explanation: 'Increments are consecutive squares: +4 (2²), +9 (3²), +16 (4²), +25 (5²), +36 (6²). Hence 56 + 36 = 92.',
    },
  },
  log_1: {
    mn: {
      prompt: 'Өгөгдсөн нь: (1) Бүх эрдэмтэд сониуч байдаг. (2) Зарим сониуч хүмүүс хөгжимчид байдаг. Үүнээс юу гарцаагүй мөрдөгдөх вэ?',
      options: [
        'Бүх эрдэмтэд хөгжимчид мөн',
        'Зарим эрдэмтэд хөгжимчид мөн',
        'Ямар ч эрдэмтэн хөгжимчин биш',
        'Хөгжимчин-эрдэмтэн заавал байгаа гэж баталгаатай хэлэх боломжгүй',
      ],
      explanation: '«Эрдэмтэд» ба «хөгжимчид» олонлогууд хоёулаа «сониуч» олонлогтой огтлолцдог боловч хоорондоо огт огтлолцохгүй байж болно.',
    },
    en: {
      prompt: 'Given: (1) All scientists are curious. (2) Some curious people are musicians. What necessarily follows?',
      options: [
        'All scientists are musicians',
        'Some scientists are musicians',
        'No scientist is a musician',
        'It cannot be concluded with certainty that scientist-musicians exist',
      ],
      explanation: 'Both "scientists" and "musicians" overlap with "curious", yet they need not overlap with each other at all.',
    },
  },
  log_2: {
    mn: {
      prompt: 'Дараалалд 5 хүн байна: А нь Б-ийн өмнө боловч В-ийн дараа зогсож байна. Г нь В-ийн өмнө зогсож байна. Д нь Б-ийн яг ард зогсож байна. Хэн 3-р байранд зогсож байна вэ?',
      options: ['А', 'Б', 'В', 'Г'],
      explanation: 'Цорын ганц боломжит дараалал: Г → В → А → Б → Д. 3-р байранд А зогсож байна.',
    },
    en: {
      prompt: 'Five people stand in a line: A is ahead of B but behind C. D stands ahead of C. E stands right behind B. Who stands in 3rd place?',
      options: ['A', 'B', 'C', 'D'],
      explanation: 'Only one valid order fits: D → C → A → B → E. Person A stands in 3rd position.',
    },
  },
  log_3: {
    mn: {
      prompt: '«Хэрэв бороо орвол зам нойтон байна» гэсэн өгүүлбэр үнэн. Одоо зам хуурай байна. Логикийн хувьд яг зөв дүгнэлт аль нь вэ?',
      options: [
        'Бороо орж байгаа ч шиврүүхэн байна',
        'Бороо ороогүй байна',
        'Удахгүй бороо орно',
        'Энэ өгөгдлөөс юу ч гаргаж болохгүй',
      ],
      explanation: 'Контрапозицын дүрмээр (modus tollens): P ⇒ Q болон ¬Q-ээс ¬P гарна. Зам хуурай тул бороо ороогүй байна.',
    },
    en: {
      prompt: 'True: "If it is raining, the asphalt is wet." Right now the asphalt is dry. Which conclusion is strictly valid?',
      options: [
        'It is raining, only lightly',
        'It is not raining',
        'It will rain soon',
        'Nothing can be deduced from these facts',
      ],
      explanation: 'By contraposition (modus tollens): P ⇒ Q and ¬Q strictly entail ¬P. Since the asphalt is dry, it is not raining.',
    },
  },
  log_4: {
    mn: {
      prompt: 'Хөлөг баатрууд үргэлж үнэн ярьдаг, худалчид үргэлж худал ярьдаг. Гурван хүн (А, Б, В) ийн хэлэв:\nА: «Бид гурав бүгд худалчид».\nБ: «Бидний яг нэг нь л хөлөг баатар».\nХэн нь хэн бэ?',
      options: [
        'А — хөлөг баатар, Б — худалч, В — худалч',
        'А — худалч, Б — хөлөг баатар, В — худалч',
        'А — худалч, Б — худалч, В — хөлөг баатар',
        'Гуравлаа худалч',
      ],
      explanation: 'А нь хөлөг баатар байж чадахгүй (зөрчил), тиймээс А худалч ба Б, В хоёрын дотор ядаж нэг баатар бий. Хэрэв Б худалч бол В баатар болох ба тэгвэл Б-ийн үг үнэн болж зөрчилдөнө. Тиймээс А — худалч, Б — хөлөг баатар, В — худалч.',
    },
    en: {
      prompt: 'Knights always tell the truth; knaves always lie. Three people (A, B, C) say:\nA: "All three of us are knaves."\nB: "Exactly one of us is a knight."\nWho is who?',
      options: [
        'A is a knight, B is a knave, C is a knave',
        'A is a knave, B is a knight, C is a knave',
        'A is a knave, B is a knave, C is a knight',
        'All three are knaves',
      ],
      explanation: 'A cannot be a knight (contradiction), so A is a knave and at least one of B, C is a knight. If B were a knave, C would be a knight, making B’s statement true (contradiction). Thus A is a knave, B is a knight, C is a knave.',
    },
  },
  log_5: {
    mn: {
      prompt: 'Хайрцагт 3 улаан, 4 хөх, 5 ногоон бөмбөг бий. Харахгүйгээр БАТАЛГААТАЙ ижил өнгөтэй дор хаяж 2 бөмбөг МӨН өөр өнгөтэй дор хаяж 1 бөмбөг авахын тулд хамгийн багадаа хэдэн бөмбөг сугалах хэрэгтэй вэ?',
      options: ['4', '5', '6', '7'],
      explanation: 'Хамгийн муу тохиолдолд эхний 5 бөмбөг бүгд ногоон байна (хоёр дахь өнгө алга). 6 дахь бөмбөг заавал өөр өнгө байна (нэг өнгийн дээд тоо 5). Дирихлегийн зарчмаар 3 өнгийн 6 бөмбөгт ижил 2+ ба өөр 1+ заавал олдоно.',
    },
    en: {
      prompt: 'A box contains 3 red, 4 blue, and 5 green balls. Drawing blindly, what is the minimum number of balls needed to GUARANTEE at least 2 balls of one color AND at least 1 ball of another color?',
      options: ['4', '5', '6', '7'],
      explanation: 'Worst case: the first 5 balls are all green (only one color). The 6th ball must be a different color (max of one color is 5). By the pigeonhole principle, 6 balls across 3 colors guarantee ≥2 of one and ≥1 of another.',
    },
  },
  spa_1: {
    mn: {
      prompt: 'Матрицын зүй тогтлыг олж дутуу нүдийг (цэгийн тоо) сонгоно уу:',
      options: ['4 цэг', '5 цэг', '6 цэг', '3 цэг'],
      explanation: 'Мөр болон багана бүрээр цэгийн тоо алхам тутамд +1-ээр нэмэгдэж байна: 3 → 4 → 5.',
    },
    en: {
      prompt: 'Determine the matrix pattern and choose the missing cell (dot count):',
      options: ['4 dots', '5 dots', '6 dots', '3 dots'],
      explanation: 'Across both rows and columns, the number of dots increases by +1 per step: 3 → 4 → 5.',
    },
  },
  spa_2: {
    mn: {
      prompt: 'Матрицын баруун доод буланд ямар сум байх ёстой вэ?',
      options: ['Дээш (0°)', 'Баруун (90°)', 'Доош (180°)', 'Зүүн (270°)'],
      explanation: 'Баруун болон доош алхам бүрд сум цагийн зүүний дагуу +90° эргэнэ: 270° + 90° = 360° ≡ 0° (дээш).',
    },
    en: {
      prompt: 'Which arrow belongs in the bottom-right corner of the matrix?',
      options: ['Up (0°)', 'Right (90°)', 'Down (180°)', 'Left (270°)'],
      explanation: 'Each step right or down rotates the arrow clockwise by +90°: 270° + 90° = 360° ≡ 0° (up).',
    },
  },
  spa_3: {
    mn: {
      prompt: 'Мөр бүрийн 3 дахь нүд нь 1 ба 2 дахь нүдний хэрчмүүд дээр XOR дүрмээр бүтээгдэнэ (давхцсан хэрчмүүд арилж, давхцаагүй нь үлдэнэ). Зөв хувилбарыг сонгоно уу:',
      options: ['Дээд, баруун, доод', 'Дээд, зүүн, доод', 'Зүүн, баруун', 'Дээд, доод'],
      explanation: '3-р мөрөнд «баруун» хэрчим хоёр нүдэнд хоёуланд нь байгаа тул устана. Үлдэх өвөрмөц хэрчмүүд нь «дээд», «зүүн», «доод».',
    },
    en: {
      prompt: 'In each row, the 3rd cell combines the segments of the 1st and 2nd cells via XOR (matching segments cancel out, unique ones remain). Choose the correct cell:',
      options: ['Top, right, bottom', 'Top, left, bottom', 'Left, right', 'Top, bottom'],
      explanation: 'In row 3, the "right" segment appears in both cells and cancels out. Remaining unique segments are "top", "left", and "bottom".',
    },
  },
  spa_4: {
    mn: {
      prompt: 'Матрицад хоёр бие даасан дүрэм үйлчилж байна: дүрс болон будалт. Дутуу дүрсийг сонгоно уу:',
      options: ['Бүрэн будсан дөрвөлжин', 'Хоосон дөрвөлжин', 'Хоосон тойрог', 'Хоосон гурвалжин'],
      explanation: 'Мөр ба багана бүрд 3 дүрс (тойрог, дөрвөлжин, гурвалжин) ба 3 будалт (хоосон, хагас, бүрэн) бүгд орно. 3-р мөр ба 3-р баганад хоосон дөрвөлжин дутуу байна.',
    },
    en: {
      prompt: 'Two independent rules govern this matrix: shape and fill. Choose the missing figure:',
      options: ['Filled square', 'Empty square', 'Empty circle', 'Empty triangle'],
      explanation: 'Every row and column contains all 3 shapes (circle, square, triangle) and all 3 fills (empty, half, filled). Row 3, column 3 needs an empty square.',
    },
  },
  abs_1: {
    mn: {
      prompt: 'Нарийн аналоги олно уу: «Ном : номын сан = уран зураг : ?»',
      options: ['Зураач', 'Жааз', 'Галерей', 'Будаг'],
      explanation: 'Номыг номын санд хадгалж үзүүлдэг; үүнтэй адил уран зургийн олон нийтийн сан ба үзэсгэлэн нь галерей юм.',
    },
    en: {
      prompt: 'Select the exact analogy: "Book : library = painting : ?"',
      options: ['Painter', 'Frame', 'Gallery', 'Paint'],
      explanation: 'A book is archived and displayed in a library; the corresponding public repository and exhibition space for paintings is a gallery.',
    },
  },
  abs_2: {
    mn: {
      prompt: '«Термометр : температур = барометр : ?»',
      options: ['Чийгшил', 'Салхины хурд', 'Агаарын даралт', 'Хүчдэл'],
      explanation: '«Хэмжих багаж → хэмжигдэх физик хэмжигдэхүүн» харьцаа: барометр нь агаарын даралтыг хэмждэг.',
    },
    en: {
      prompt: '"Thermometer : temperature = barometer : ?"',
      options: ['Humidity', 'Wind speed', 'Atmospheric pressure', 'Voltage'],
      explanation: 'Instrument → measured physical quantity: a barometer measures atmospheric pressure.',
    },
  },
  abs_3: {
    mn: {
      prompt: 'Математик мөн чанараараа аль физик хэмжигдэхүүн энэ эгнээнээс илүү вэ?',
      options: ['Хурдатгал', 'Хурд', 'Импульс', 'Энтропи'],
      explanation: 'Хурдатгал, хурд, импульс нь механикийн вектор хэмжигдэхүүнүүд. Харин энтропи нь термодинамик ба статистик физикийн скаляр хэмжигдэхүүн.',
    },
    en: {
      prompt: 'Which physical quantity is the odd one out by its mathematical nature?',
      options: ['Acceleration', 'Velocity', 'Momentum', 'Entropy'],
      explanation: 'Acceleration, velocity, and momentum are vector quantities in mechanics. Entropy is a scalar quantity in thermodynamics and statistical physics.',
    },
  },
  abs_4: {
    mn: {
      prompt: 'Зуны улиралд хотод мөхөөлдөсний борлуулалт ба живсэн тохиолдол зэрэг өсдөг. Методологийн хувьд аль дүгнэлт зөв бэ?',
      options: [
        'Мөхөөлдөс живэх эрсдэлийг нэмэгдүүлдэг',
        'Мөхөөлдөс худалдаж авах нь усан дээрх болгоомжийг бууруулдаг',
        'Далд нийтлэг шалтгаанаас (халуун цаг агаар) үүдэлтэй корреляц ажиглагдаж байна',
        'Санамсаргүй байдал: эдгээр үзэгдэлд ямар ч холбоо байх боломжгүй',
      ],
      explanation: 'Корреляц нь учир шалтгаан биш: энд хоёр үзүүлэлтэд зэрэг нөлөөлдөг гуравдагч далд хувьсагч (агаарын температур) үйлчилж байна.',
    },
    en: {
      prompt: 'In summer, ice cream sales and drowning incidents rise together in a city. Which conclusion is methodologically sound?',
      options: [
        'Ice cream increases the risk of drowning',
        'Buying ice cream reduces caution near water',
        'There is a correlation likely caused by a hidden confounding factor (hot weather)',
        'Pure coincidence: these processes can have no connection whatsoever',
      ],
      explanation: 'Correlation does not imply causation: a hidden third variable (ambient temperature) drives both metrics simultaneously.',
    },
  },
};

export function getLocalizedIqQuestion(
  q: IqQuestion,
  lang: Language
): IqQuestionLocalizedFields {
  if (lang === 'ru') {
    return { prompt: q.prompt, options: q.options, explanation: q.explanation };
  }
  return IQ_QUESTIONS_I18N[q.id]?.[lang] || { prompt: q.prompt, options: q.options, explanation: q.explanation };
}

export const THINKING_MODALITIES_I18N: Record<
  ThinkingModalityId,
  Record<Language, { name: string; shortName: string; strategy: string }>
> = {
  abstract: {
    ru: { name: 'Абстрактное мышление', shortName: 'Абстрактное', strategy: 'Выделение инвариантов' },
    mn: { name: 'Хийсвэр сэтгэлгээ', shortName: 'Хийсвэр', strategy: 'Инвариант ялгах' },
    en: { name: 'Abstract Thinking', shortName: 'Abstract', strategy: 'Invariant extraction' },
  },
  critical: {
    ru: { name: 'Критическое мышление', shortName: 'Критическое', strategy: 'Поиск контрпримеров' },
    mn: { name: 'Шүүмжлэлт сэтгэлгээ', shortName: 'Шүүмжлэлт', strategy: 'Эсрэг жишээ хайх' },
    en: { name: 'Critical Thinking', shortName: 'Critical', strategy: 'Counterexample search' },
  },
  logical: {
    ru: { name: 'Логическое мышление', shortName: 'Логическое', strategy: 'Дедуктивные цепочки' },
    mn: { name: 'Логик сэтгэлгээ', shortName: 'Логик', strategy: 'Дедуктив гинжин хэлхээ' },
    en: { name: 'Logical Thinking', shortName: 'Logical', strategy: 'Deductive chains' },
  },
  spatial: {
    ru: { name: 'Пространственное мышление', shortName: 'Пространственное', strategy: '3D проекции и сечения' },
    mn: { name: 'Орон зайн сэтгэлгээ', shortName: 'Орон зайн', strategy: '3D тусгал ба огтлол' },
    en: { name: 'Spatial Thinking', shortName: 'Spatial', strategy: '3D projections & slices' },
  },
  systems: {
    ru: { name: 'Системное мышление', shortName: 'Системное', strategy: 'Контуры обратной связи' },
    mn: { name: 'Системтэй сэтгэлгээ', shortName: 'Системтэй', strategy: 'Эргэх холбооны хүрээ' },
    en: { name: 'Systems Thinking', shortName: 'Systems', strategy: 'Feedback loops' },
  },
  analytical: {
    ru: { name: 'Аналитическое мышление', shortName: 'Аналитическое', strategy: 'Декомпозиция факторов' },
    mn: { name: 'Аналитик сэтгэлгээ', shortName: 'Аналитик', strategy: 'Хүчин зүйлийг задлах' },
    en: { name: 'Analytical Thinking', shortName: 'Analytical', strategy: 'Factor decomposition' },
  },
  creative: {
    ru: { name: 'Креативное мышление', shortName: 'Креативное', strategy: 'Переформулировка задачи' },
    mn: { name: 'Бүтээлч сэтгэлгээ', shortName: 'Бүтээлч', strategy: 'Бодлогыг дахин томьёолох' },
    en: { name: 'Creative Thinking', shortName: 'Creative', strategy: 'Problem reframing' },
  },
  scientific: {
    ru: { name: 'Научное мышление', shortName: 'Научное', strategy: 'Фальсифицируемость' },
    mn: { name: 'Шинжлэх ухаанч сэтгэлгээ', shortName: 'Шинжлэх ухаанч', strategy: 'Няцаагдах чадвар' },
    en: { name: 'Scientific Thinking', shortName: 'Scientific', strategy: 'Falsifiability' },
  },
  metacognition: {
    ru: { name: 'Метапознание', shortName: 'Метапознание', strategy: 'Калибровка уверенности' },
    mn: { name: 'Мета танин мэдэхүй', shortName: 'Мета танин', strategy: 'Итгэлийн шалгалт' },
    en: { name: 'Metacognition', shortName: 'Metacognition', strategy: 'Confidence calibration' },
  },
};

export const CAPABILITIES_I18N: Record<
  CognitiveCapabilityId,
  Record<Language, { name: string; note: string }>
> = {
  memory: {
    ru: {
      name: 'Память и актуализация',
      note: 'Точность воспроизведения формул и определений с интервальным повторением (SM-2 динамика).',
    },
    mn: {
      name: 'Санах ой ба сэргээлт',
      note: 'Интервалт давталтаар (SM-2 динамик) томьёо, тодорхойлолтыг сэргээх нарийвчлал.',
    },
    en: {
      name: 'Working & Spaced Memory',
      note: 'Recall accuracy for formulas and definitions via spaced repetition (SM-2 dynamics).',
    },
  },
  attention: {
    ru: {
      name: 'Внимание к деталям',
      note: 'Способность замечать скрытые условия, размерности и граничные ограничения задачи.',
    },
    mn: {
      name: 'Нарийн ширийн анхаарал',
      note: 'Далд нөхцөл, нэгж хэмжээс болон бодлогын хязгаарыг анзаарах чадвар.',
    },
    en: {
      name: 'Selective Attention',
      note: 'Ability to catch hidden constraints, dimensional units, and boundary conditions.',
    },
  },
  concentration: {
    ru: {
      name: 'Концентрация и глубина',
      note: 'Длина непрерывной цепочки доказательства и устойчивость к внешним отвлечениям.',
    },
    mn: {
      name: 'Төвлөрөл ба гүнзгийрэл',
      note: 'Тасралтгүй нотолгооны гинжний урт ба гаднын сатаарлаас хамгаалах тогтвортой байдал.',
    },
    en: {
      name: 'Concentration Endurance',
      note: 'Length of continuous proof chains and resistance to external distractions.',
    },
  },
  logic: {
    ru: {
      name: 'Логика вывода',
      note: 'Строгость переходов между шагами без недоказанных логических скачков.',
    },
    mn: {
      name: 'Дүгнэлтийн логик',
      note: 'Нотолсон үндэслэлгүй үсрэлтгүйгээр алхам хооронд шилжих нягт чанар.',
    },
    en: {
      name: 'Logical Coherence',
      note: 'Rigor of step-by-step transitions without unjustified logical leaps.',
    },
  },
  abstract_thinking: {
    ru: {
      name: 'Абстрактное мышление',
      note: 'Скорость перехода от частных примеров к общей буквенной модели.',
    },
    mn: {
      name: 'Хийсвэр сэтгэлгээ',
      note: 'Тодорхой жишээнээс ерөнхий үсгэн загварт шилжих хурд.',
    },
    en: {
      name: 'Abstract Generalization',
      note: 'Speed of generalizing from specific cases to symbolic models.',
    },
  },
  spatial_thinking: {
    ru: {
      name: 'Пространственное воображение',
      note: 'Точность мысленного моделирования 3D структур, сечений и ориентаций.',
    },
    mn: {
      name: 'Орон зайн төсөөлөл',
      note: '3D бүтэц, огтлол ба чиглэлийг оюун санаанд загварчлах нарийвчлал.',
    },
    en: {
      name: 'Spatial Rotation & Projection',
      note: 'Accuracy of mentally modeling 3D structures, cross-sections, and orientations.',
    },
  },
  critical_thinking: {
    ru: {
      name: 'Критическая верификация',
      note: 'Устойчивость к ловушкам очевидности, поиск контрпримеров и проверка размерностей.',
    },
    mn: {
      name: 'Шүүмжлэлт баталгаажуулалт',
      note: 'Өнгөц итгэл үнэмшилд автахгүй байх, эсрэг жишээ болон хэмжээс шалгах.',
    },
    en: {
      name: 'Critical Skepticism & Biases',
      note: 'Resistance to intuition traps, counterexample hunting, and dimensional checks.',
    },
  },
};

export const THINKING_CHALLENGES_I18N: Record<
  string,
  Partial<
    Record<
      Language,
      { title: string; scenarioText: string; corePrompt: string; trapWarning: string }
    >
  >
> = {
  spatial_slice_cube: {
    mn: {
      title: 'Хавтгайгаар кубыг огтлох: хамгийн их талын тоо',
      scenarioText: 'Гурван хэмжээст орон зайд кубыг төсөөл. Нэг хавтгай түүний талсуудыг тодорхой өнцгөөр огтолж байна.',
      corePrompt: 'Кубыг нэг хавтгайгаар огтлоход үүсэх зөв эсвэл буруу олон өнцөгт хамгийн ихдээ хэдэн талтай байж болох вэ? Хавтгайн байрлалыг үндэслэнэ үү.',
      trapWarning: 'Урьдчилан сэргийлэх урхи: куб нь 4 босоо талстай учраас огтлол 4-өөс олон талтай байж чадахгүй гэж бодох.',
    },
    en: {
      title: 'Slicing a Cube with a Plane: Maximum Sides',
      scenarioText: 'Imagine a cube in 3D space. A single plane intersects its faces at an angle.',
      corePrompt: 'What is the maximum number of sides a regular or irregular polygon cross-section can have when slicing a cube with one plane? Justify the orientation.',
      trapWarning: 'Intuitive trap: assuming a cube’s 4 vertical faces limit any cross-section to at most 4 sides.',
    },
  },
  spatial_tetrahedron_folding: {
    mn: {
      title: 'Дэлгээснээс зөв тетраэдр эвлүүлэх',
      scenarioText: 'Дөрвөн тэгш өнцөгт биш, адил талт гурвалжнаас тогтсон дэлгээс өгөгдсөн. Ерөнхий ирмэгүүдээр оюун санаандаа нугалж төсөөл.',
      corePrompt: 'Зөв тетраэдрийн эсрэг орших ирмэгүүдийн харилцан байрлал (солбисон ирмэгүүдийн хоорондох өнцөг) ямар байх вэ?',
      trapWarning: 'Чиглэлийн урхи: хоёр талсын хоорондох өнцгийг солбисон ирмэгүүдийн өнцөгтэй андуурах.',
    },
    en: {
      title: 'Mental Folding of a Regular Tetrahedron',
      scenarioText: 'You have a net of four equilateral triangles. Mentally fold it along shared edges.',
      corePrompt: 'What is the relative orientation (angle between skew lines) of opposite edges of a regular tetrahedron?',
      trapWarning: 'Orientation trap: confusing the dihedral angle between faces with the angle between opposite skew edges.',
    },
  },
  systems_predator_delay: {
    mn: {
      title: 'Экологийн тэнцвэрийн хоцролт (олз-махчин)',
      scenarioText: 'Ургац сайтай улиралд туулайн тоо толгой огцом өсөв. Шилүүсний тоо толгой 2 үеийн хоцролттой (үр төл өсөх хугацаа) хариу үзүүлнэ.',
      corePrompt: 'Шилүүсний тоо дээд цэгтээ хүрэх үед туулайн тоо ямар байх вэ? Яагаад шугаман таамаглал энд буруу вэ?',
      trapWarning: 'Шуурхай хариу урвалын урхи: махчин ба олзны тоо ижил фазтай байна гэж хүлээх.',
    },
    en: {
      title: 'Ecological Balance Delay (Predator-Prey)',
      scenarioText: 'A hare population surges after an abundant harvest. The lynx population responds with a 2-generation maturation delay.',
      corePrompt: 'What happens to the hare population when lynx numbers peak? Why does linear extrapolation fail here?',
      trapWarning: 'Instant-response trap: expecting predator and prey counts to move in sync.',
    },
  },
  systems_rebound_effect: {
    mn: {
      title: 'Жевонсын парадокс: эрчим хүчний хэмнэлтийн нөлөө',
      scenarioText: 'Инженерүүд нэгж ажилд 2 дахин бага нүүрс зарцуулдаг уурын хөдөлгүүр бүтээжээ.',
      corePrompt: 'Нээлттэй эдийн засагт нөөцийн үр ашгийг нэмэгдүүлэхэд нийт нүүрсний хэрэглээ буурахын оронд яагаад огцом өссөн бэ?',
      trapWarning: 'Статик цар хүрээний урхи: ажил хямдрах тусам шинэ хэрэглээний салбарууд нээгддэгийг тооцохгүй байх.',
    },
    en: {
      title: 'Jevons Paradox: Systemic Energy Efficiency',
      scenarioText: 'Engineers built a steam engine that uses half as much coal per unit of work.',
      corePrompt: 'Why did higher fuel efficiency in an open economy trigger an explosive rise—not a drop—in total coal consumption?',
      trapWarning: 'Static-scale trap: ignoring how cheaper work unlocks new industrial demand.',
    },
  },
  abstract_invariants_chessboard: {
    mn: {
      title: 'Булан нь хайчлагдсан шатрын хөлгийн инвариант',
      scenarioText: 'Стандарт 8×8 хөлөгнөөс эсрэг хоёр булангийн нүдийг хайчилж хаяв (62 нүд үлдэнэ). Тэгш өнцөгт 2 нүд бүрхдэг 31 домино бий.',
      corePrompt: 'Үлдсэн нүднүүдийг доминогоор бүрэн хучиж болох уу? Бүх хувилбарыг шалгахгүйгээр будгийн инвариантаар батал.',
      trapWarning: 'Тооны урхи: 31 × 2 = 62 тул талбай хангалттай мэт санагдах.',
    },
    en: {
      title: 'Mutilated Chessboard Invariant',
      scenarioText: 'Two opposite corners are removed from a standard 8×8 board (leaving 62 squares). You have 31 dominoes covering 2 adjacent squares each.',
      corePrompt: 'Can the remaining squares be tiled by the dominoes? Prove your answer using a coloring invariant without brute force.',
      trapWarning: 'Area trap: 31 × 2 = 62 squares makes tiling seem possible.',
    },
  },
  critical_selection_bias: {
    mn: {
      title: 'Абрахам Вальдын амьд үлдэгчийн алдаа',
      scenarioText: '1943 онд цэргийн инженерүүд эргэж ирсэн бөмбөгдөгч онгоцны нүхнүүдийг судлаад хамгийн их оногдсон их бие, далавчийг хуяглахыг санал болгов.',
      corePrompt: 'Яагаад Вальд бараг нүх харагдаагүй хөдөлгүүрийг хуяглахыг шаардсан бэ? Түүврийн гол алдаа юу байв?',
      trapWarning: 'Илэрхий байдлын урхи: гэмтсэн харагдах хэсгийг л бэхжүүлэх.',
    },
    en: {
      title: 'Abraham Wald’s Survivorship Bias',
      scenarioText: 'In 1943, engineers studied bullet holes on returning bombers and proposed adding armor to the fuselage and wings where hits were densest.',
      corePrompt: 'Why did Wald insist on armoring the engines where almost no holes were seen? What was the critical sampling bias?',
      trapWarning: 'Obviousness trap: reinforcing only what looks damaged.',
    },
  },
  logical_knights_knaves: {
    mn: {
      title: 'Хөлөг баатар ба худалчдын арал дээрх дизъюнкц',
      scenarioText: 'Оршин суугч А ингэж хэлэв: «Бидний ядаж нэг нь (би эсвэл оршин суугч Б) худалч».',
      corePrompt: 'А — баатар ба А — худалч гэсэн хоёр таамаглалыг зөрчилгүй байдлаар шалгаж А, Б хоёрын төрлийг тодорхойлно уу.',
      trapWarning: '«Эсвэл» холбоосын анхаарлын урхи (дор хаяж нэг хэсэг нь үнэн бол дизъюнкц үнэн).',
    },
    en: {
      title: 'Disjunction on the Island of Knights and Knaves',
      scenarioText: 'Resident A says: "At least one of us (myself or resident B) is a knave."',
      corePrompt: 'Determine the types of A and B by testing both assumptions (A is knight / A is knave) for consistency.',
      trapWarning: 'Disjunction trap: remembering that "or" is true if at least one clause is true.',
    },
  },
  analytical_dimensional_check: {
    mn: {
      title: 'Тэгшитгэл бодолгүй нэгж хэмжээсээр задлах',
      scenarioText: 'Гүн усан дахь гравитацийн долгионы тархах хурд нь зөвхөн чөлөөт уналтын хурдатгал g (м/с²) ба долгионы урт λ (м)-аас хамаарна.',
      corePrompt: 'Зөвхөн хэмжээсийн шинжилгээ ашиглан хурд v нь sqrt(g·λ)-тай пропорциональ уу эсвэл g·λ²-тай юу гэдгийг тогтоо.',
      trapWarning: 'Тааруулах урхи: өөр физик хэмжээстэй хэмжигдэхүүнүүдийг нэмэх оролдлого.',
    },
    en: {
      title: 'Dimensional Analysis Without Solving Equations',
      scenarioText: 'Deep-water gravity wave speed depends only on gravitational acceleration g (m/s²) and wavelength λ (m).',
      corePrompt: 'Using dimensional analysis alone, determine whether speed v is proportional to sqrt(g·λ) or g·λ². Explain via length and time bases.',
      trapWarning: 'Curve-fitting trap: mixing quantities of incompatible dimensions.',
    },
  },
  creative_two_fuses: {
    mn: {
      title: 'Жигд бус шатдаг хоёр утасаар 45 минут хэмжих',
      scenarioText: 'Хоёр ширхэг утас бий. Тус бүр нь бүтнээрээ яг 60 минутад шатаж дуусна, гэхдээ жигд бус шатдаг (таллаж хайчлаад 30 минут гэх боломжгүй).',
      corePrompt: 'Асаагуур ашиглан яг 45 минутыг хэрхэн хэмжих вэ? Хоёр үзүүрийг ашиглах бүтээлч аргыг санал болгоно уу.',
      trapWarning: 'Шугаман тэгш хэмийн урхи: уртын хагас нь хугацааны хагаст шатна гэж бодох.',
    },
    en: {
      title: 'Measuring 45 Minutes with Two Uneven Fuses',
      scenarioText: 'You have two ropes. Each takes exactly 60 minutes to burn completely, but burns unevenly (cutting in half does not guarantee 30 minutes).',
      corePrompt: 'How do you measure exactly 45 minutes using a lighter? Use lighting both ends creatively.',
      trapWarning: 'Linear-symmetry trap: assuming half the length burns in half the time.',
    },
  },
  scientific_control_experiment: {
    mn: {
      title: 'Туршилтад хяналтын бүлэг төлөвлөх',
      scenarioText: 'Сурагч цэцгийг эрдэстэй усаар усалж өмнөд цонхон дээр тавьсан; 2 долоо хоногийн дараа сүүдэрт байсан хяналтын цэцгээс хурдан ургажээ.',
      corePrompt: 'Яагаад энэ туршилтаас эрдэстэй ус ашигтай гэж дүгнэж болохгүй вэ? Ceteris Paribus зарчмаар туршилтыг хэрхэн засах вэ?',
      trapWarning: 'Хувьсагч холилдох урхи (Confounding): ус ба гэрлийг зэрэг өөрчилсөн.',
    },
    en: {
      title: 'Designing a Controlled Experiment',
      scenarioText: 'A student watered a plant with mineral water on a sunny south window; after 2 weeks it outgrew a control plant kept in the shade.',
      corePrompt: 'Why can’t you conclude that mineral water boosted growth? Redesign the experiment using Ceteris Paribus.',
      trapWarning: 'Confounding-variables trap: changing water and sunlight at the same time.',
    },
  },
  metacognition_confidence_audit: {
    mn: {
      title: 'Итгэлийн шалгалт ба сохор цэгийг илрүүлэх',
      scenarioText: 'Хувьсах масстай хөдөлгөөний хүнд бодлого бодсоны дараа та хариундаа 95% итгэлтэй боловч нэгж хэмжээс болон тэг түлшний хязгаарын тохиолдлыг шалгаагүй.',
      corePrompt: 'Ажлаа өгөхийн өмнө хэт итгэлтэй байдлыг барих өөрийн шалгах хуудсанд ямар 2 заавал асуух асуултыг оруулах вэ?',
      trapWarning: 'Даннинг–Крюгерийн нөлөө ба хурдан бичгийн хуурамч итгэл.',
    },
    en: {
      title: 'Confidence Calibration & Blind-Spot Audit',
      scenarioText: 'After solving a hard variable-mass mechanics problem, you feel 95% confident but haven’t checked units or the zero-fuel limiting case.',
      corePrompt: 'Which 2 mandatory self-check questions will you add to your checklist to catch overconfidence before submitting?',
      trapWarning: 'Dunning–Kruger & fluency illusion: smooth algebra feels like proof.',
    },
  },
};

export const QUALITATIVE_ROWS_I18N: Record<
  number,
  Partial<Record<Language, { thinkingType: string; assessment: string }>>
> = {
  1: {
    mn: { thinkingType: 'Хийсвэр', assessment: 'Тод илэрсэн' },
    en: { thinkingType: 'Abstract', assessment: 'Strong' },
  },
  2: {
    mn: { thinkingType: 'Шүүмжлэлт', assessment: 'Тод илэрсэн' },
    en: { thinkingType: 'Critical', assessment: 'Strong' },
  },
  3: {
    mn: { thinkingType: 'Логик', assessment: 'Сайн шинж тэмдэгтэй' },
    en: { thinkingType: 'Logical', assessment: 'Good indicators' },
  },
  4: {
    mn: { thinkingType: 'Орон зайн', assessment: 'Тод илэрсэн' },
    en: { thinkingType: 'Spatial', assessment: 'Strong' },
  },
  5: {
    mn: { thinkingType: 'Системтэй', assessment: 'Тод илэрсэн' },
    en: { thinkingType: 'Systems', assessment: 'Strong' },
  },
  6: {
    mn: { thinkingType: 'Аналитик', assessment: 'Тод илэрсэн' },
    en: { thinkingType: 'Analytical', assessment: 'Strong' },
  },
  7: {
    mn: { thinkingType: 'Бүтээлч', assessment: 'Тод илэрсэн' },
    en: { thinkingType: 'Creative', assessment: 'Strong' },
  },
  8: {
    mn: { thinkingType: 'Шинжлэх ухаанч', assessment: 'Ирээдүйтэй, тод шинжтэй' },
    en: { thinkingType: 'Scientific', assessment: 'Promising, clear indicators' },
  },
  9: {
    mn: { thinkingType: 'Мета танин мэдэхүй', assessment: 'Тод илэрсэн' },
    en: { thinkingType: 'Metacognitive', assessment: 'Strong' },
  },
  10: {
    mn: { thinkingType: 'Шалтгаан-үр дагавар', assessment: 'Тод илэрсэн' },
    en: { thinkingType: 'Causal-Effect', assessment: 'Strong' },
  },
  11: {
    mn: { thinkingType: 'Стратегийн', assessment: 'Төлөвлөлтөд тод илэрсэн' },
    en: { thinkingType: 'Strategic', assessment: 'Strong in planning' },
  },
  12: {
    mn: { thinkingType: 'Математик', assessment: 'Баталгаажсан амжилттай' },
    en: { thinkingType: 'Mathematical', assessment: 'Verified achievements' },
  },
  13: {
    mn: { thinkingType: 'Инженер-бүтээц', assessment: 'Тод илэрсэн' },
    en: { thinkingType: 'Engineering-Design', assessment: 'Strong' },
  },
  14: {
    mn: { thinkingType: 'Хэл яриа-логик', assessment: 'Бусдаасаа харьцангуй сул' },
    en: { thinkingType: 'Verbal-Logical', assessment: 'Relatively weaker than others' },
  },
  15: {
    mn: { thinkingType: 'Аналоги', assessment: 'Тод илэрсэн' },
    en: { thinkingType: 'Analogical', assessment: 'Strong' },
  },
  16: {
    mn: { thinkingType: 'Санах ой ба ажлын санах ой', assessment: 'Ажлын санах ой — 7/10; ерөнхий ой тогтоолт буурсан' },
    en: { thinkingType: 'Memory & Working Memory', assessment: 'Working memory ~7/10; general recall declined' },
  },
};

export const COGNITIVE_SKILLS_I18N: Record<
  CognitiveSkillId,
  Partial<Record<Language, { name: string; description: string; exercise: string }>>
> = {
  logical_reasoning: {
    mn: {
      name: 'Логик үндэслэл',
      description: 'Зөрчилгүй дедуктив гинжин хэлхээ байгуулж үр дагаврыг шалгах.',
      exercise: 'Урвуу ба эсрэг өгүүлбэртэй бодлогууд, далд нөхцөлийг олох',
    },
    en: {
      name: 'Logical Reasoning',
      description: 'Building consistent deductive chains and verifying consequences.',
      exercise: 'Converse/contrapositive problems and uncovering hidden assumptions',
    },
  },
  analytical_thinking: {
    mn: {
      name: 'Аналитик сэтгэлгээ',
      description: 'Хүнд бодлогыг бие даасан параметр ба хязгаарын нөхцөлд задлах.',
      exercise: 'Механикийн бодлогод инвариант ялгах, алгоритмыг дэд бодлогод хуваах',
    },
    en: {
      name: 'Analytical Thinking',
      description: 'Decomposing complex problems into independent parameters and boundary conditions.',
      exercise: 'Isolating invariants in mechanics and splitting algorithms into subproblems',
    },
  },
  critical_thinking: {
    mn: {
      name: 'Шүүмжлэлт сэтгэлгээ',
      description: 'Таамаглал шалгах, алдаа, эсрэг жишээ болон хуурамч корреляц илрүүлэх.',
      exercise: 'Шүүмжлэгчийн горим: тэмдгийн алдаатай бодолтыг шалгах',
    },
    en: {
      name: 'Critical Thinking',
      description: 'Testing hypotheses, spotting sign errors, counterexamples, and spurious correlations.',
      exercise: 'Reviewer mode: auditing a solution with an intentional sign error',
    },
  },
  abstract_thinking: {
    mn: {
      name: 'Хийсвэр сэтгэлгээ',
      description: 'Тодорхой тоон жишээнээс ерөнхий математик загвар руу шилжих.',
      exercise: 'Тоо орлуулахгүйгээр үсгэн хэлбэрээр бодох, салбар хооронд арга шилжүүлэх',
    },
    en: {
      name: 'Abstract Thinking',
      description: 'Moving from specific numerical cases to generalized mathematical models.',
      exercise: 'Solving symbolically without plugging numbers and transferring methods across domains',
    },
  },
  mathematical_reasoning: {
    mn: {
      name: 'Математик үндэслэл',
      description: 'Тооцооны нягт байдал, тэгшитгэл, тэнцэтгэл биш ба нотолгоотой ажиллах.',
      exercise: 'Нотолгооны горим: тодорхойлох муж ба хязгаарын тохиолдлыг шалгах',
    },
    en: {
      name: 'Mathematical Reasoning',
      description: 'Rigorous derivations across equations, inequalities, and formal proofs.',
      exercise: 'Proof mode: deriving formulas with domain and limiting-case checks',
    },
  },
  problem_solving: {
    mn: {
      name: 'Асуудал шийдвэрлэх',
      description: 'Стратеги сонгож танихгүй бодлогыг бие даан эцсийн хариу хүртэл бодох.',
      exercise: 'Сократын горимд 2–3 дахь түвшний сэжүүргүйгээр 1 бодлого бодох',
    },
    en: {
      name: 'Problem Solving',
      description: 'Selecting a strategy and carrying an unfamiliar problem to completion independently.',
      exercise: 'Solve 1 problem in Socratic mode without level 2–3 hints',
    },
  },
  scientific_reasoning: {
    mn: {
      name: 'Шинжлэх ухаанч үндэслэл',
      description: 'Байгалийн хуулиудад тулгуурлах, нэгж хэмжээс болон загварын хязгаарыг шалгах.',
      exercise: 'Омын хууль / идеал хийн хэрэглэгдэх хүрээ ба туршилтын нөхцөлийг тогтоох',
    },
    en: {
      name: 'Scientific Reasoning',
      description: 'Grounding reasoning in natural laws, dimensional analysis, and model validity bounds.',
      exercise: 'Determining validity limits for Ohm’s law or the ideal gas model',
    },
  },
  creative_thinking: {
    mn: {
      name: 'Бүтээлч сэтгэлгээ',
      description: 'Стандарт бус хандлага болон хоёр дахь бие даасан бодох арга хайх.',
      exercise: 'Бодсон бодлогодоо хоёр дахь бие даасан арга олох',
    },
    en: {
      name: 'Creative Thinking',
      description: 'Discovering non-standard approaches and alternative solution paths.',
      exercise: 'Finding a second independent way to solve an already solved problem',
    },
  },
  metacognition: {
    mn: {
      name: 'Мета танин мэдэхүй',
      description: 'Өөрийн бодох явц, алдааны шалтгааныг ухамсарлаж тайлбарлах чадвар.',
      exercise: 'Урвуу сургалт: сэдвийг Архи-д өөрийн үгээр тайлбарлах',
    },
    en: {
      name: 'Metacognition',
      description: 'Awareness of your own thought process, error sources, and clarity of explanation.',
      exercise: 'Reverse learning session: explain a topic to Archi in your own words',
    },
  },
  systems_thinking: {
    mn: {
      name: 'Системтэй сэтгэлгээ',
      description: 'Системийн элементүүдийн уялдаа, эргэх холбоо болон каскад нөлөөг ойлгох.',
      exercise: 'Архитектор горим: нарийн зангилаатай модуль зохион бүтээх',
    },
    en: {
      name: 'Systems Thinking',
      description: 'Understanding element interconnections, feedback loops, and cascading effects.',
      exercise: 'Architect mode: designing a module with bottleneck analysis',
    },
  },
};

export const ERROR_DNA_I18N: Record<
  ErrorDnaCategory,
  Partial<Record<Language, { label: string; tip: string }>>
> = {
  arithmetic: {
    mn: {
      label: 'Арифметикийн алдаа',
      tip: 'Завсрын илэрхийллийг тусад нь дахин тооцож, нарийн бодохын өмнө хэмжигдэхүүний эрэмбийг үнэл.',
    },
    en: {
      label: 'Arithmetic Errors',
      tip: 'Recompute intermediate expressions separately and estimate order of magnitude first.',
    },
  },
  algebraic: {
    mn: {
      label: 'Алгебрын алдаа',
      tip: 'Хаалт задлах ба гишүүн шилжүүлэх үед тэмдгийг шалга; хувьсагчтай илэрхийлэлд хуваахдаа тэг биш эсэхийг нягтал.',
    },
    en: {
      label: 'Algebraic Errors',
      tip: 'Verify signs when expanding parentheses or transposing terms; never divide by variables without checking for zero.',
    },
  },
  logic: {
    mn: {
      label: 'Логикийн алдаа',
      tip: 'Хүрэлцээтэй нөхцөлийг зайлшгүй нөхцөлөөс ялгаж, алхам бүрийг «учир нь... тиймээс...» гэж шалга.',
    },
    en: {
      label: 'Logic Errors',
      tip: 'Separate sufficient from necessary conditions and verify each transition with explicit justification.',
    },
  },
  condition_understanding: {
    mn: {
      label: 'Өгүүлбэр/нөхцөл ойлгох алдаа',
      tip: 'Томьёо бичихийн өмнө «Өгөгдсөн нь», «Олох нь» болон далд хязгаарлалтыг (үрэлт, ОДЗ, анхны хурд) бич.',
    },
    en: {
      label: 'Condition Comprehension Errors',
      tip: 'Write down "Given", "Find", and implicit constraints (friction, domain, initial velocity) before any formula.',
    },
  },
  formula_application: {
    mn: {
      label: 'Томьёо хэрэглэх алдаа',
      tip: 'Нэгж хэмжээсийг (СИ) заавал шалгаж, томьёо үйлчлэх хязгаарыг нягтал.',
    },
    en: {
      label: 'Formula Application Errors',
      tip: 'Always perform a dimensional check (SI units) and confirm the formula’s validity domain.',
    },
  },
  argumentation: {
    mn: {
      label: 'Үндэслэлийн алдаа',
      tip: 'Бодолтын дүгнэлт бүрийг тодорхой хууль, аксиом эсвэл өмнө нь баталсан алхамд тулгуурла.',
    },
    en: {
      label: 'Argumentation Errors',
      tip: 'Anchor every claim in a specific physical law, axiom, or already proven step.',
    },
  },
  scientific_assumption: {
    mn: {
      label: 'Шинжлэх ухааны таамаглалын алдаа',
      tip: 'Загварын хийсвэрлэлийг (үрэлтгүй, цэгэн биет, бага өнцөг) ил тод тэмдэглэ.',
    },
    en: {
      label: 'Scientific Assumption Errors',
      tip: 'Explicitly state model idealizations (frictionless, point mass, small-angle limit).',
    },
  },
};

export interface SimScenarioLocalizedFields {
  title: string;
  domain: string;
  description: string;
  coreQuestion: string;
  targetPatternHint: string;
  paramLabels: Record<string, { label: string; unit?: string }>;
}

export const SIM_SCENARIOS_I18N: Record<string, Partial<Record<Language, SimScenarioLocalizedFields>>> = {
  pendulum_period: {
    mn: {
      title: 'Математик дүүжингийн үе',
      domain: 'физик',
      description: 'Дүүжингийн нэг бүтэн хэлбэлзлийн хугацаанд нөлөөлөх хүчин зүйлсийг судлах.',
      coreQuestion: 'Үе T нь ямар параметрүүдээс (урт L, масс m, хурдатгал g) хамаарах ба яг ямар математик хамааралтай вэ?',
      targetPatternHint: 'Масс өөрчлөхөд үе өөрчлөгдөхгүй байгааг анзаар. Уртыг 4 дахин нэмэхэд үе 2 дахин; 9 дахин нэмэхэд 3 дахин өснө.',
      paramLabels: {
        length: { label: 'Утасны урт (L)', unit: 'м' },
        mass: { label: 'Ачааны масс (m)', unit: 'кг' },
        gravity: { label: 'Чөлөөт уналтын хурдатгал (g)', unit: 'м/с²' },
      },
    },
    en: {
      title: 'Simple Pendulum Period',
      domain: 'physics',
      description: 'Investigating the factors that govern the time of one full oscillation of a pendulum.',
      coreQuestion: 'Which parameters (length L, mass m, gravity g) determine period T, and what is the exact law?',
      targetPatternHint: 'Notice that changing mass does not affect the period. Quadrupling length doubles T; multiplying length by 9 triples T.',
      paramLabels: {
        length: { label: 'String length (L)', unit: 'm' },
        mass: { label: 'Bob mass (m)', unit: 'kg' },
        gravity: { label: 'Gravity (g)', unit: 'm/s²' },
      },
    },
  },
  kepler_third_law: {
    mn: {
      title: 'Кеплерийн гуравдугаар хууль: гаригийн тойрог замын зохицол',
      domain: 'физик',
      description: 'Гаригийн эргэлтийн үе болон тойрог замын радиусын хоорондох математик хамаарлыг олох (a нь о.н., M нь M☉, T нь жил).',
      coreQuestion: 'Бараг тойрог замтай үед эргэлтийн үе T нь их хагас тэнхлэг a ба одны масс M-тэй хэрхэн холбогдох вэ?',
      targetPatternHint: 'M = 1 M☉ үед T² ба a³ утгуудыг харьцуулж, M = 4 M☉ мөрийг ажигла. Одны масс a³/T² харьцааг хэрхэн өөрчилж байна вэ?',
      paramLabels: {
        semiMajorAxis: { label: 'Их хагас тэнхлэг (a)', unit: 'о.н.' },
        starMass: { label: 'Одны масс (M)', unit: 'M☉' },
      },
    },
    en: {
      title: 'Kepler’s Third Law: Planetary Orbit Harmony',
      domain: 'physics',
      description: 'Discovering the mathematical law linking orbital period and semi-major axis (units: a in AU, M in M☉, T in years).',
      coreQuestion: 'How does orbital period T relate to semi-major axis a and stellar mass M for near-circular orbits?',
      targetPatternHint: 'Compare T² and a³ at M = 1 M☉, and inspect the M = 4 M☉ row. How does stellar mass alter a³/T²?',
      paramLabels: {
        semiMajorAxis: { label: 'Semi-major axis (a)', unit: 'AU' },
        starMass: { label: 'Star mass (M)', unit: 'M☉' },
      },
    },
  },
  gauss_summation: {
    mn: {
      title: 'Эхний n натурал тооны нийлбэрийн томьёог гаргах',
      domain: 'математик',
      description: 'Арифметик прогрессыг нийлбэрлэх Гауссын аргыг бие даан нээх.',
      coreQuestion: '1 + 2 + 3 + ... + n нийлбэрийг тоо бүрийг дараалж нэмэхгүйгээр олох томьёо юу вэ?',
      targetPatternHint: 'Эхний ба сүүлийн тоог бүлэглэн үз: (1 + n). Дараа нь хоёр дахь ба өмнөхийг: (2 + n - 1). Хос бүрийн нийлбэр ба нийт хосын тоо хэд вэ?',
      paramLabels: {
        n: { label: 'Гишүүдийн тоо (n)' },
      },
    },
    en: {
      title: 'Deriving the Sum of the First n Natural Numbers',
      domain: 'mathematics',
      description: 'Independently discovering Gauss’s pairing method for summing an arithmetic progression.',
      coreQuestion: 'What is the closed-form formula for 1 + 2 + 3 + ... + n without adding term by term?',
      targetPatternHint: 'Pair the first and last terms: (1 + n), then (2 + n − 1). What is each pair’s sum and how many pairs are there?',
      paramLabels: {
        n: { label: 'Number of terms (n)' },
      },
    },
  },
  ideal_gas_law: {
    mn: {
      title: 'Идеал хийн хууль (Менделеев–Клапейроны тэгшитгэл)',
      domain: 'физик',
      description: 'Даралт, эзлэхүүн, температур өөрчлөгдөхөд хийн термодинамик төлөвийг судлах.',
      coreQuestion: 'Дулааны тэнцвэрийн үед P, V, T ба бодисын тоо хэмжээ nu хэрхэн холбогддог вэ?',
      targetPatternHint: 'Тогтмол температурт эзлэхүүнийг 2 дахин багасгахад даралт 2 дахин өснө (PV = const). Температур өсөхөд даралт шууд пропорциональ өснө.',
      paramLabels: {
        volume: { label: 'Эзлэхүүн (V)', unit: 'м³' },
        temperature: { label: 'Температур (T)', unit: 'К' },
        moles: { label: 'Бодисын хэмжээ (nu)', unit: 'моль' },
      },
    },
    en: {
      title: 'Ideal Gas Law (PV = nRT)',
      domain: 'physics',
      description: 'Exploring gas thermodynamic state as pressure, volume, and temperature vary.',
      coreQuestion: 'How are P, V, T, and moles n related at thermal equilibrium?',
      targetPatternHint: 'At constant temperature, halving volume doubles pressure (PV = const). Rising temperature increases pressure linearly.',
      paramLabels: {
        volume: { label: 'Volume (V)', unit: 'm³' },
        temperature: { label: 'Temperature (T)', unit: 'K' },
        moles: { label: 'Amount of substance (nu)', unit: 'mol' },
      },
    },
  },
  binary_search_steps: {
    mn: {
      title: 'Хоёртын хайлтын нарийн төвөгтэй байдал',
      domain: 'алгоритм',
      description: 'Эрэмбэлэгдсэн массивыг хоёр хуваах үеийн хамгийн их алхмын тооны зүй тогтлыг олох.',
      coreQuestion: 'N хэмжээтэй массивт элемент олоход хоёртын хайлт хамгийн муудаа хэдэн харьцуулалт k хийх вэ?',
      targetPatternHint: 'Алхам бүр мужийг хоёр дахин хумина: N / 2^k <= 1. Аль математик функц k-г N-ээр илэрхийлэх вэ?',
      paramLabels: {
        arraySize: { label: 'Массивын хэмжээ (N)' },
      },
    },
    en: {
      title: 'Binary Search Complexity Analysis',
      domain: 'algorithms',
      description: 'Finding the mathematical law for worst-case steps when halving a sorted array.',
      coreQuestion: 'How many worst-case comparisons k does binary search need on an array of size N?',
      targetPatternHint: 'Each step halves the range: N / 2^k <= 1. Which function expresses k in terms of N?',
      paramLabels: {
        arraySize: { label: 'Array size (N)' },
      },
    },
  },
  feedback_loop_stability: {
    mn: {
      title: 'Системийн динамик: эргэх холбооны хоцролт',
      domain: 'систем',
      description: 'Хариу урвалын сааталтай сөрөг эргэх холбооны системийн тогтвортой байдлыг загварчлах.',
      coreQuestion: 'Тохируулагчийн хариу хугацаа эгзэгтэй босгоос хэтэрвэл систем яагаад савлаж эхэлдэг вэ?',
      targetPatternHint: 'Залруулах дохио эсрэг фазд ирвэл хоцролт нь сөрөг эргэх холбоог эерэг болгож хувиргадаг.',
      paramLabels: {
        feedbackGain: { label: 'Өсгөлтийн коэффициент (K)' },
        delayTime: { label: 'Эргэх холбооны саатал (tau)', unit: 'сек' },
      },
    },
    en: {
      title: 'System Dynamics: Feedback Loop Delay',
      domain: 'systems',
      description: 'Modeling stability of a negative-feedback system with controller response lag.',
      coreQuestion: 'Why does a system start oscillating when controller delay exceeds a critical threshold?',
      targetPatternHint: 'Delay turns negative feedback into positive feedback when corrections arrive out of phase.',
      paramLabels: {
        feedbackGain: { label: 'Feedback gain (K)' },
        delayTime: { label: 'Feedback delay (tau)', unit: 'sec' },
      },
    },
  },
  newton_second_law: {
    mn: {
      title: 'Роверын динамик: Ньютоны хоёрдугаар хууль',
      domain: 'физик',
      description: 'Түлхэх хүч F болон масс m өөрчлөгдөхөд автоном марс роверын хурдатгалыг судлах.',
      coreQuestion: 'Нийлбэр хүч F, масс m ба үүсэх хурдатгал a хэрхэн холбогдох вэ? Динамикийн математик хуулийг гаргана уу.',
      targetPatternHint: '1 ба 2-р мөрийг (масс тогтмол m=2 кг, хүч хоёр дахин өссөн), дараа нь 2 ба 3-р мөрийг (хүч тогтмол F=20 Н, масс хоёр дахин өссөн) харьцуул.',
      paramLabels: {
        force: { label: 'Түлхэх хүч (F)', unit: 'Н' },
        mass: { label: 'Роверын масс (m)', unit: 'кг' },
      },
    },
    en: {
      title: 'Rover Dynamics: Newton’s Second Law',
      domain: 'physics',
      description: 'Studying acceleration of an autonomous Mars rover as thrust F and mass m change.',
      coreQuestion: 'How do net force F, mass m, and acceleration a relate? Derive the mathematical law of dynamics.',
      targetPatternHint: 'Compare rows 1 and 2 (mass fixed at m=2 kg, force doubled), then rows 2 and 3 (force fixed at F=20 N, mass doubled).',
      paramLabels: {
        force: { label: 'Thrust force (F)', unit: 'N' },
        mass: { label: 'Rover mass (m)', unit: 'kg' },
      },
    },
  },
};

export const PROGRAM_TASK_TYPE_I18N: Record<string, Record<Language, string>> = {
  socratic_inquiry: {
    ru: 'Сократовский разбор',
    mn: 'Сократын задлан шинжилгээ',
    en: 'Socratic Inquiry',
  },
  counterexample_hunt: {
    ru: 'Поиск контрпримера',
    mn: 'Эсрэг жишээ олох',
    en: 'Counterexample Hunt',
  },
  mental_simulation: {
    ru: 'Ментальная симуляция',
    mn: 'Оюун санааны загварчлал',
    en: 'Mental Simulation',
  },
  algorithm_trace: {
    ru: 'Трассировка алгоритма',
    mn: 'Алгоритмын мөшгилт',
    en: 'Algorithm Trace',
  },
  metacognitive_reflection: {
    ru: 'Метакогнитивная рефлексия',
    mn: 'Мета танин мэдэхүйн эргэцүүлэл',
    en: 'Metacognitive Reflection',
  },
};

export const SINGULARITY_REASON_I18N: Record<
  'wrist_singularity' | 'shoulder_singularity' | 'elbow_singularity',
  Record<Language, string>
> = {
  wrist_singularity: {
    ru: 'Сингулярность кисти (θ₅ ≈ 0° или ±180°): оси θ₄ и θ₆ вырождаются в одну линию (Gimbal Lock).',
    mn: 'Бугуйн сингулярчлал (θ₅ ≈ 0° буюу ±180°): θ₄ ба θ₆ тэнхлэгүүд нэг шулуунд давхцана (Gimbal Lock).',
    en: 'Wrist singularity (θ₅ ≈ 0° or ±180°): axes θ₄ and θ₆ align collinearly (Gimbal Lock).',
  },
  shoulder_singularity: {
    ru: 'Плечевая сингулярность: центр кисти над вертикальной осью базы θ₁.',
    mn: 'Мөрний сингулярчлал: бугуйн төв суурийн босоо θ₁ тэнхлэгийн яг дээр ирсэн байна.',
    en: 'Shoulder singularity: wrist center lies directly above base vertical axis θ₁.',
  },
  elbow_singularity: {
    ru: 'Локтевая сингулярность: манипулятор полностью вытянут, падение индекса манипулируемости.',
    mn: 'Тохойн сингулярчлал: манипулятор бүрэн сунаж, удирдах чадварын индекс унав.',
    en: 'Elbow singularity: arm fully extended, causing manipulability index collapse.',
  },
};
