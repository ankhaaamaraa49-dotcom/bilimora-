export type HarvardTrackId =
  | 'sat-rw'
  | 'sat-math'
  | 'act-science'
  | 'ap-stem'
  | 'harvard-logic';

export type HarvardDifficulty = 'standard' | 'hard' | 'olympiad';
export type HarvardAnswerType = 'choice' | 'numeric';

export interface LocalizedHarvardText {
  ru: string;
  mn: string;
  en: string;
}

export interface HarvardExamTask {
  id: string;
  track: HarvardTrackId;
  code: string;
  difficulty: HarvardDifficulty;
  title: LocalizedHarvardText;
  topic: LocalizedHarvardText;
  passage?: LocalizedHarvardText;
  statement: LocalizedHarvardText;
  hint: LocalizedHarvardText;
  answerType: HarvardAnswerType;
  choices?: Array<{
    id: string;
    label: LocalizedHarvardText;
  }>;
  expectedAnswer: string;
  numericTolerance?: number;
  unit?: LocalizedHarvardText;
  solutionSteps: Array<LocalizedHarvardText>;
  explanation: LocalizedHarvardText;
  officialUrl: string;
  sourceLabel: string;
}

export interface HarvardEssayPrompt {
  id: string;
  category: 'essay' | 'interview';
  wordLimit?: number;
  title: LocalizedHarvardText;
  prompt: LocalizedHarvardText;
  admissionsFocus: LocalizedHarvardText;
  checklist: Array<LocalizedHarvardText>;
}

export const HARVARD_OFFICIAL_LINKS = {
  admissions: 'https://college.harvard.edu/admissions/apply/first-year-applicants',
  testingPolicy: 'https://college.harvard.edu/admissions/apply/application-requirements',
  satPractice: 'https://satsuite.collegeboard.org/digital',
  apCentral: 'https://apcentral.collegeboard.org/',
  actPrep: 'https://www.act.org/content/act/en/products-and-services/the-act/test-preparation.html',
};

export const HARVARD_TRACK_META: Record<
  HarvardTrackId,
  {
    label: LocalizedHarvardText;
    shortLabel: LocalizedHarvardText;
    description: LocalizedHarvardText;
    targetBenchmark: LocalizedHarvardText;
    officialUrl: string;
  }
> = {
  'sat-rw': {
    label: {
      ru: 'Digital SAT · Reading & Writing',
      mn: 'Digital SAT · Унших ба бичих',
      en: 'Digital SAT · Reading & Writing',
    },
    shortLabel: {
      ru: 'SAT R&W',
      mn: 'SAT R&W',
      en: 'SAT R&W',
    },
    description: {
      ru: 'Анализ научных текстов, логические переходы, синтаксис и лексика в контексте.',
      mn: 'Шинжлэх ухааны эхийн задлан шинжилгээ, логик холбоос, хэлзүй, үгсийн сан.',
      en: 'Academic passage analysis, rhetorical transitions, syntax, and vocabulary in context.',
    },
    targetBenchmark: {
      ru: 'Ориентир Гарварда: 740–780 / 800',
      mn: 'Харвардын зорилт: 740–780 / 800',
      en: 'Harvard admitted range: 740–780 / 800',
    },
    officialUrl: HARVARD_OFFICIAL_LINKS.satPractice,
  },
  'sat-math': {
    label: {
      ru: 'Digital SAT · Math (Hard Module)',
      mn: 'Digital SAT · Математик (Хүнд түвшин)',
      en: 'Digital SAT · Math (Hard Module)',
    },
    shortLabel: {
      ru: 'SAT Math',
      mn: 'SAT Math',
      en: 'SAT Math',
    },
    description: {
      ru: 'Алгебра, функции, геометрия, вероятность и прикладные задачи адаптивного модуля.',
      mn: 'Алгебр, функц, геометр, магадлал ба хэрэглээний бодлогууд.',
      en: 'Algebra, functions, geometry, probability, and adaptive hard-module problem solving.',
    },
    targetBenchmark: {
      ru: 'Ориентир Гарварда: 760–800 / 800',
      mn: 'Харвардын зорилт: 760–800 / 800',
      en: 'Harvard admitted range: 760–800 / 800',
    },
    officialUrl: HARVARD_OFFICIAL_LINKS.satPractice,
  },
  'act-science': {
    label: {
      ru: 'ACT · Science & Data Reasoning',
      mn: 'ACT · Шинжлэх ухаан ба өгөгдөл',
      en: 'ACT · Science & Data Reasoning',
    },
    shortLabel: {
      ru: 'ACT Science',
      mn: 'ACT Science',
      en: 'ACT Science',
    },
    description: {
      ru: 'Интерпретация экспериментов, контроль переменных и сравнение научных гипотез.',
      mn: 'Туршилтын үр дүн тайлбарлах, хувьсагч хянах, таамаглал харьцуулах.',
      en: 'Experimental design, variable isolation, trend reading, and conflicting hypotheses.',
    },
    targetBenchmark: {
      ru: 'Ориентир Гарварда: 34–36 / 36',
      mn: 'Харвардын зорилт: 34–36 / 36',
      en: 'Harvard admitted range: 34–36 / 36',
    },
    officialUrl: HARVARD_OFFICIAL_LINKS.actPrep,
  },
  'ap-stem': {
    label: {
      ru: 'AP Exams · Calculus, Physics C, CS A',
      mn: 'AP шалгалт · Матанализ, Физик C, CS A',
      en: 'AP Exams · Calculus, Physics C, CS A',
    },
    shortLabel: {
      ru: 'AP STEM',
      mn: 'AP STEM',
      en: 'AP STEM',
    },
    description: {
      ru: 'Задачи университетского уровня для зачёта кредитов и подтверждения академической строгости.',
      mn: 'Их сургуулийн түвшний академик бэлтгэлийг батлах бодлогууд.',
      en: 'College-level Calculus BC, Physics C, and Computer Science A rigor problems.',
    },
    targetBenchmark: {
      ru: 'Целевой балл: 5 / 5',
      mn: 'Зорилтот үнэлгээ: 5 / 5',
      en: 'Target score: 5 / 5',
    },
    officialUrl: HARVARD_OFFICIAL_LINKS.apCentral,
  },
  'harvard-logic': {
    label: {
      ru: 'Гарвард · Логика, доказательства и интервью',
      mn: 'Харвард · Логик, баталгаа ба ярилцлага',
      en: 'Harvard · Logic, Proofs & Interview',
    },
    shortLabel: {
      ru: 'Логика / Proof',
      mn: 'Логик / Proof',
      en: 'Logic / Proof',
    },
    description: {
      ru: 'Парадокс Байеса, комбинаторика, матожидание и теория чисел в духе Math 55 / CS50.',
      mn: 'Байесийн парадокс, комбинаторик, математик дундаж, тооны онол.',
      en: 'Bayesian reasoning, combinatorics, expectation, and number theory in the spirit of Math 55 / CS50.',
    },
    targetBenchmark: {
      ru: 'Уровень Ivy League Honors',
      mn: 'Ivy League Honors түвшин',
      en: 'Ivy League Honors rigor',
    },
    officialUrl: HARVARD_OFFICIAL_LINKS.admissions,
  },
};

export const HARVARD_DIFFICULTY_META: Record<HarvardDifficulty, LocalizedHarvardText> = {
  standard: {
    ru: 'Стандарт (SAT 1350+)',
    mn: 'Стандарт (SAT 1350+)',
    en: 'Standard (SAT 1350+)',
  },
  hard: {
    ru: 'Сложный (SAT 1500+)',
    mn: 'Хүнд (SAT 1500+)',
    en: 'Hard (SAT 1500+)',
  },
  olympiad: {
    ru: 'Уровень Honors / Math 55',
    mn: 'Honors / Math 55 түвшин',
    en: 'Honors / Math 55 Rigor',
  },
};

export const HARVARD_EXAM_TASKS: HarvardExamTask[] = [
  // ===================== SAT READING & WRITING =====================
  {
    id: 'sat-rw-1-transition',
    track: 'sat-rw',
    code: 'SAT-RW · Rhetoric',
    difficulty: 'standard',
    title: {
      ru: 'Логический переход в научном абзаце',
      mn: 'Эрдмийн эхийн логик шилжилт',
      en: 'Logical Transition in an Academic Passage',
    },
    topic: {
      ru: 'Transitions & Discourse Structure',
      mn: 'Шилжилт ба өгүүлбэрийн бүтэц',
      en: 'Transitions & Discourse Structure',
    },
    passage: {
      ru: '«Early climate models treated oceanic phytoplankton primarily as passive absorbers of atmospheric carbon. ______ recent satellite fluorometry shows that iron-limited phytoplankton blooms actively alter surface albedo by releasing dimethyl sulfide, which seeds low-lying clouds.»',
      mn: '«Early climate models treated oceanic phytoplankton primarily as passive absorbers of atmospheric carbon. ______ recent satellite fluorometry shows that iron-limited phytoplankton blooms actively alter surface albedo by releasing dimethyl sulfide, which seeds low-lying clouds.»',
      en: '“Early climate models treated oceanic phytoplankton primarily as passive absorbers of atmospheric carbon. ______ recent satellite fluorometry shows that iron-limited phytoplankton blooms actively alter surface albedo by releasing dimethyl sulfide, which seeds low-lying clouds.”',
    },
    statement: {
      ru: 'Какое вводное слово или связка наиболее точно завершает переход между двумя предложениями?',
      mn: 'Хоёр өгүүлбэрийн хоорондох логик холбоог хамгийн зөв илэрхийлэх үгийг сонгоно уу.',
      en: 'Which choice completes the text with the most logical transition?',
    },
    hint: {
      ru: 'Сравните старую модель («пассивные поглотители») с новыми данными («активно меняют альбедо»). Это следствие или контраст?',
      mn: 'Хуучин загвар («идэвхгүй шингээгч») болон шинэ баримт («идэвхтэй өөрчилдөг») хоёрын харьцааг анхаар.',
      en: 'Compare the old view (“passive absorbers”) with the new evidence (“actively alter”). Is this contrast or continuation?',
    },
    answerType: 'choice',
    choices: [
      { id: '1', label: { ru: 'Consequently, (Следовательно)', mn: 'Consequently, (Тиймээс)', en: 'Consequently,' } },
      { id: '2', label: { ru: 'However, (Однако)', mn: 'However, (Гэвч)', en: 'However,' } },
      { id: '3', label: { ru: 'Similarly, (Аналогично)', mn: 'Similarly, (Үүний адилаар)', en: 'Similarly,' } },
      { id: '4', label: { ru: 'For instance, (Например)', mn: 'For instance, (Жишээлбэл)', en: 'For instance,' } },
    ],
    expectedAnswer: '2',
    solutionSteps: [
      {
        ru: 'Первое предложение описывает прежнее представление о фитопланктоне как о пассивном поглотителе углерода.',
        mn: 'Эхний өгүүлбэр фитопланктоныг нүүрстөрөгчийн идэвхгүй шингээгч гэсэн хуучин ойлголтыг өгүүлсэн.',
        en: 'Sentence 1 describes the older view of phytoplankton as passive carbon absorbers.',
      },
      {
        ru: 'Второе предложение вводит новые спутниковые данные, опровергающие пассивность: водоросли активно влияют на облачность и альбедо.',
        mn: 'Хоёр дахь өгүүлбэр үүл болон гэрэл ойлтод идэвхтэй нөлөөлдгийг баталсан шинэ судалгааг өгүүлнэ.',
        en: 'Sentence 2 introduces newer satellite findings showing an active climatic feedback mechanism.',
      },
      {
        ru: 'Отношение прямого контраста/пересмотра требует союза «However,».',
        mn: 'Шууд эсрэгцэл ба залруулгыг «However,» хамгийн зөв илэрхийлнэ.',
        en: 'Only “However,” signals this direct contrast between past assumption and new evidence.',
      },
    ],
    explanation: {
      ru: 'В Digital SAT на переходах всегда сначала определяйте логическую связь (контраст / причина / пример / добавление) и только затем выбирайте синоним.',
      mn: 'Digital SAT дээр эхлээд логик холбоог (эсрэгцэл / шалтгаан / жишээ) тодорхойлоод дараа нь сонголтоо хий.',
      en: 'On Digital SAT transition items, classify the semantic relation first before evaluating individual words.',
    },
    officialUrl: HARVARD_OFFICIAL_LINKS.satPractice,
    sourceLabel: 'Digital SAT Practice Style',
  },
  {
    id: 'sat-rw-2-vocab',
    track: 'sat-rw',
    code: 'SAT-RW · Craft',
    difficulty: 'hard',
    title: {
      ru: 'Точность академической лексики в контексте',
      mn: 'Академик үгсийн сан (Words in Context)',
      en: 'Precision Vocabulary in Context',
    },
    topic: {
      ru: 'Words in Context',
      mn: 'Хам сэдэв дэх үгийн утга',
      en: 'Words in Context',
    },
    passage: {
      ru: '«Although the historian’s early essays were criticized for relying on overly ______ archival fragments, her later monograph earned acclaim for uniting verified court ledgers, trade manifests, and parish records into a rigorous synthesis.»',
      mn: '«Although the historian’s early essays were criticized for relying on overly ______ archival fragments, her later monograph earned acclaim for uniting verified court ledgers, trade manifests, and parish records into a rigorous synthesis.»',
      en: '“Although the historian’s early essays were criticized for relying on overly ______ archival fragments, her later monograph earned acclaim for uniting verified court ledgers, trade manifests, and parish records into a rigorous synthesis.”',
    },
    statement: {
      ru: 'Какое слово наиболее точно передаёт контраст с «verified ... rigorous synthesis»?',
      mn: '«verified ... rigorous synthesis»-тай хамгийн оновчтой эсрэгцэх үгийг сонгоно уу.',
      en: 'Which choice most logically completes the sentence?',
    },
    hint: {
      ru: 'Слово «Although» задаёт антоним: поздняя книга — строгая и проверенная, значит ранние фрагменты были отрывочными или шаткими.',
      mn: '«Although» эсрэгцэл үүсгэнэ: сүүлчийн бүтээл нягт баталгаатай тул өмнөх нь тодорхой бус, эргэлзээтэй байсан байх ёстой.',
      en: '“Although” signals a contrast with “verified” and “rigorous synthesis.” Look for a word meaning weak or inconclusive.',
    },
    answerType: 'choice',
    choices: [
      { id: '1', label: { ru: 'exhaustive (исчерпывающий)', mn: 'exhaustive (бүрэн гүйцэд)', en: 'exhaustive' } },
      { id: '2', label: { ru: 'tenuous (шаткий, недостаточно обоснованный)', mn: 'tenuous (хэврэг, баримт муутай)', en: 'tenuous' } },
      { id: '3', label: { ru: 'lucid (ясный, прозрачный)', mn: 'lucid (ойлгомжтой, тодорхой)', en: 'lucid' } },
      { id: '4', label: { ru: 'corroborative (подтверждающий)', mn: 'corroborative (баталсан)', en: 'corroborative' } },
    ],
    expectedAnswer: '2',
    solutionSteps: [
      {
        ru: 'Конструкция «Although [ранние эссе критиковали за X], [поздняя монография получила признание за проверенный синтез]» требует негативной оценки X.',
        mn: '«Although» бүтэц нь эхний хэсэгт сул талыг, хоёр дахь хэсэгт давуу талыг заана.',
        en: 'The “Although” frame contrasts a criticized flaw in the early essays with the rigor of the later monograph.',
      },
      {
        ru: 'Варианты exhaustive, lucid и corroborative — положительные характеристики и противоречат критике.',
        mn: 'Exhaustive, lucid, corroborative нь бүгд эерэг утгатай тул шүүмжлэлтэй зөрчилдөнө.',
        en: 'Exhaustive, lucid, and corroborative are positive traits that clash with “criticized.”',
      },
      {
        ru: '«Tenuous» означает «тонкий, шаткий, слабо подтверждённый» — идеальное соответствие.',
        mn: '«Tenuous» буюу баримт сул, хэврэг гэх утга бүрэн тохирно.',
        en: '“Tenuous” (weak, slenderly supported) accurately matches the critique of flimsy archival fragments.',
      },
    ],
    explanation: {
      ru: 'Не подбирайте слова «по красоте» — на SAT и GRE ищите прямое текстовое доказательство полярности (+ / −).',
      mn: 'SAT дээр үгийг эерэг эсвэл сөрөг өнгө аясаар нь (+ / −) ялгаж шалгаарай.',
      en: 'Always anchor SAT vocabulary answers to explicit textual polarity clues rather than intuition.',
    },
    officialUrl: HARVARD_OFFICIAL_LINKS.satPractice,
    sourceLabel: 'Digital SAT Practice Style',
  },
  {
    id: 'sat-rw-3-syntax',
    track: 'sat-rw',
    code: 'SAT-RW · Conventions',
    difficulty: 'standard',
    title: {
      ru: 'Стандартный английский: границы предложений',
      mn: 'Англи хэлний дүрэм: өгүүлбэрийн зааг',
      en: 'Standard English Conventions: Sentence Boundaries',
    },
    topic: {
      ru: 'Punctuation & Clause Joining',
      mn: 'Цэг тэмдэг ба нийлмэл өгүүлбэр',
      en: 'Punctuation & Clause Joining',
    },
    passage: {
      ru: '«Bioluminescent fungi emit a faint green glow through an enzymatic oxidation reaction ______ researchers believe this light attracts nocturnal insects that disperse the fungi’s spores across the forest floor.»',
      mn: '«Bioluminescent fungi emit a faint green glow through an enzymatic oxidation reaction ______ researchers believe this light attracts nocturnal insects that disperse the fungi’s spores across the forest floor.»',
      en: '“Bioluminescent fungi emit a faint green glow through an enzymatic oxidation reaction ______ researchers believe this light attracts nocturnal insects that disperse the fungi’s spores across the forest floor.”',
    },
    statement: {
      ru: 'Выберите грамматически корректный знак препинания между двумя независимыми основами.',
      mn: 'Хоёр бие даасан өгүүлбэрийг дүрмийн дагуу зөв холбосон хувилбарыг сонгоно уу.',
      en: 'Which choice conforms to the conventions of Standard English?',
    },
    hint: {
      ru: 'Обе части до и после пропуска являются полными самостоятельными предложениями. Запятой без союза недостаточно (ошибка comma splice).',
      mn: 'Хоосон зайн өмнөх болон дараах хоёр хэсэг хоёулаа бие даасан бүтэн өгүүлбэр тул дан таслал буруу.',
      en: 'Both sides of the blank are independent clauses; a lone comma creates a comma splice.',
    },
    answerType: 'choice',
    choices: [
      { id: '1', label: { ru: 'reaction, researchers', mn: 'reaction, researchers', en: 'reaction, researchers' } },
      { id: '2', label: { ru: 'reaction; researchers', mn: 'reaction; researchers', en: 'reaction; researchers' } },
      { id: '3', label: { ru: 'reaction researchers', mn: 'reaction researchers', en: 'reaction researchers' } },
      { id: '4', label: { ru: 'reaction, and, researchers', mn: 'reaction, and, researchers', en: 'reaction, and, researchers' } },
    ],
    expectedAnswer: '2',
    solutionSteps: [
      {
        ru: 'Левая часть («Bioluminescent fungi emit...») — независимое предложение.',
        mn: 'Эхний хэсэг бүрэн утгатай бие даасан өгүүлбэр.',
        en: 'The first clause has a subject and finite verb (“fungi emit”) and stands alone.',
      },
      {
        ru: 'Правая часть («researchers believe...») — второе независимое предложение.',
        mn: 'Хоёр дахь хэсэг мөн бие даасан өгүүлбэр.',
        en: 'The second clause (“researchers believe...”) is also an independent clause.',
      },
      {
        ru: 'Точка с запятой (;) корректно соединяет два тесно связанных независимых предложения без союза.',
        mn: 'Цэгтэй таслал (;) нь холбоосгүй хоёр бие даасан өгүүлбэрийг зөв холбоно.',
        en: 'A semicolon cleanly links two closely related independent clauses without a coordinating conjunction.',
      },
    ],
    explanation: {
      ru: 'Избежать comma splice можно тремя способами: точка, точка с запятой или «, + FANBOYS» (for, and, nor, but, or, yet, so).',
      mn: 'Хоёр бүтэн өгүүлбэрийг холбох гурван зөв арга: цэг (.), цэгтэй таслал (;), эсвэл таслал + FANBOYS.',
      en: 'Join two independent clauses with a period, a semicolon, or a comma plus a coordinating conjunction (FANBOYS).',
    },
    officialUrl: HARVARD_OFFICIAL_LINKS.satPractice,
    sourceLabel: 'Digital SAT Practice Style',
  },
  {
    id: 'sat-rw-4-claim',
    track: 'sat-rw',
    code: 'SAT-RW · Reasoning',
    difficulty: 'hard',
    title: {
      ru: 'Поиск аргумента, ослабляющего гипотезу',
      mn: 'Таамаглалыг сулруулах баримт олох',
      en: 'Identifying Evidence That Weakens a Claim',
    },
    topic: {
      ru: 'Command of Evidence',
      mn: 'Баримт нотолгоонд тулгуурлах',
      en: 'Command of Evidence',
    },
    passage: {
      ru: '«Archaeologists hypothesized that a sharp decline in pottery output at Site X around 1200 BCE resulted exclusively from a prolonged regional drought that forced residents to abandon the settlement.»',
      mn: '«Archaeologists hypothesized that a sharp decline in pottery output at Site X around 1200 BCE resulted exclusively from a prolonged regional drought that forced residents to abandon the settlement.»',
      en: '“Archaeologists hypothesized that a sharp decline in pottery output at Site X around 1200 BCE resulted exclusively from a prolonged regional drought that forced residents to abandon the settlement.”',
    },
    statement: {
      ru: 'Какое новое открытие сильнее всего ослабит гипотезу археологов?',
      mn: 'Аль шинэ олдвор археологичдын таамаглалыг хамгийн хүчтэй няцаах вэ?',
      en: 'Which finding, if true, would most directly undermine the archaeologists’ hypothesis?',
    },
    hint: {
      ru: 'Обратите внимание на слово «exclusively» (исключительно) и утверждение, что жители «покинули поселение».',
      mn: '«exclusively» (зөвхөн) болон «оршин суугчид нүүсэн» гэсэн хоёр хатуу нөхцөлийг анхаар.',
      en: 'Focus on “exclusively” and the claim that residents abandoned the settlement due to drought.',
    },
    answerType: 'choice',
    choices: [
      { id: '1', label: { ru: 'Neighboring Site Y also showed lower pottery output around 1200 BCE.', mn: 'Хөрш Y суурингийн ваарны үйлдвэрлэл ч мөн буурсан.', en: 'Neighboring Site Y also showed lower pottery output around 1200 BCE.' } },
      { id: '2', label: { ru: 'Excavations at Site X reveal continuous grain storage, thriving metal workshops, and steady population levels alongside imports of foreign pottery after 1200 BCE.', mn: 'X сууринд үр тарианы нөөц, металлын дархан хэвээр үргэлжилж, гаднаас ваар импортолж байсан нь тогтоогдсон.', en: 'Excavations at Site X reveal continuous grain storage, thriving workshops, and steady population alongside imported foreign pottery after 1200 BCE.' } },
      { id: '3', label: { ru: 'Clay quarries near Site X were located five kilometers from the village center.', mn: 'X суурингийн шаврын орд төвөөсөө 5 км зайтай байв.', en: 'Clay quarries near Site X were located five kilometers from the village center.' } },
      { id: '4', label: { ru: 'Pollen cores show annual rainfall fluctuated by 4% over three centuries.', mn: 'Тоосны шинжилгээгээр хур тунадас гурван зуунд 4%-иар хэлбэлзсэн.', en: 'Pollen cores show annual rainfall fluctuated by 4% over three centuries.' } },
    ],
    expectedAnswer: '2',
    solutionSteps: [
      {
        ru: 'Гипотеза утверждает, что спад керамики вызван исключительно засухой, приведшей к оставлению поселения.',
        mn: 'Таамаглал нь ваар буурсныг зөвхөн ган гачгаас болж хүмүүс нүүсэнтэй холбодог.',
        en: 'The hypothesis relies on settlement abandonment caused exclusively by drought.',
      },
      {
        ru: 'Вариант 2 напрямую опровергает оставление поселения (население и ремёсла стабильны) и даёт альтернативное объяснение (импорт иностранной керамики).',
        mn: '2-р сонголт хүн ам хэвээр үлдсэнийг батлаад зогсохгүй гадаадаас ваар оруулж ирсэн өөр шалтгаан гаргаж ирнэ.',
        en: 'Choice 2 refutes abandonment (steady population/workshops) and offers an alternative cause (imported pottery).',
      },
    ],
    explanation: {
      ru: 'Чтобы разрушить причинную гипотезу со словом «exclusively», ищите либо отсутствие заявленного механизма, либо сильную альтернативную причину.',
      mn: '«Зөвхөн» гэсэн үгтэй шалтгаан-үр дагаврын таамаглалыг няцаахдаа өөр бодит шалтгаан олоорой.',
      en: 'To undermine an “exclusively X” claim, look for direct evidence against mechanism X plus a rival explanation.',
    },
    officialUrl: HARVARD_OFFICIAL_LINKS.satPractice,
    sourceLabel: 'Digital SAT Practice Style',
  },

  // ===================== SAT MATH (HARD MODULE) =====================
  {
    id: 'sat-math-1-vertex',
    track: 'sat-math',
    code: 'SAT-MATH · Quadratics',
    difficulty: 'standard',
    title: {
      ru: 'Минимальное значение квадратичной функции',
      mn: 'Квадрат функцийн хамгийн бага утга',
      en: 'Minimum Value of a Quadratic Function',
    },
    topic: {
      ru: 'Vertex Form & Optimization',
      mn: 'Оройн хэлбэр ба оновчлол',
      en: 'Vertex Form & Optimization',
    },
    statement: {
      ru: 'Найдите минимальное значение функции $f(x) = 2x^2 - 12x + 25$ на множестве всех действительных чисел.',
      mn: '$f(x) = 2x^2 - 12x + 25$ функцийн бүх бодит тоон дээрх хамгийн бага утгыг ол.',
      en: 'What is the minimum value of $f(x) = 2x^2 - 12x + 25$ for all real numbers $x$?',
    },
    hint: {
      ru: 'Абсцисса вершины параболы равна $x_v = -\\dfrac{b}{2a}$. Подставьте $x_v$ в $f(x)$.',
      mn: 'Параболын оройн координат $x_v = -\\dfrac{b}{2a}$. Уг утгыг $f(x)$-д орлуулаарай.',
      en: 'The vertex lies at $x_v = -\\dfrac{b}{2a}$. Evaluate $f(x_v)$.',
    },
    answerType: 'numeric',
    expectedAnswer: '7',
    numericTolerance: 0.001,
    solutionSteps: [
      {
        ru: 'Коэффициенты: $a = 2 > 0$, $b = -12$, $c = 25$. Ветви параболы направлены вверх, значит в вершине достигается минимум.',
        mn: '$a = 2 > 0$ тул параболын салаа дээшээ харж, оройдоо хамгийн бага утгаа авна.',
        en: 'Since $a = 2 > 0$, the parabola opens upward and achieves its minimum at the vertex.',
      },
      {
        ru: '$x_v = -\\dfrac{-12}{2 \\cdot 2} = \\dfrac{12}{4} = 3$.',
        mn: '$x_v = -\\dfrac{-12}{2 \\cdot 2} = 3$.',
        en: '$x_v = -\\dfrac{-12}{2 \\cdot 2} = 3$.',
      },
      {
        ru: 'Подставляем: $f(3) = 2(9) - 12(3) + 25 = 18 - 36 + 25 = 7$.',
        mn: 'Орлуулбал: $f(3) = 18 - 36 + 25 = 7$.',
        en: 'Substitute: $f(3) = 2(9) - 12(3) + 25 = 7$.',
      },
    ],
    explanation: {
      ru: 'Также можно выделить полный квадрат: $2(x-3)^2 + 7 \\ge 7$. Это классический скоростной приём на Digital SAT.',
      mn: 'Бүтэн квадрат ялгахад $2(x-3)^2 + 7 \\ge 7$ тул шууд 7 гэж харагдана.',
      en: 'Completing the square yields $2(x-3)^2 + 7$, making the minimum 7 immediately obvious.',
    },
    officialUrl: HARVARD_OFFICIAL_LINKS.satPractice,
    sourceLabel: 'Digital SAT Hard Module',
  },
  {
    id: 'sat-math-2-system',
    track: 'sat-math',
    code: 'SAT-MATH · Systems',
    difficulty: 'hard',
    title: {
      ru: 'Система уравнений без решений',
      mn: 'Шийдгүй шугаман тэгшитгэлийн систем',
      en: 'Linear System with No Solution',
    },
    topic: {
      ru: 'Parallel Lines & Parameters',
      mn: 'Параллель шулуун ба параметр',
      en: 'Parallel Lines & Parameters',
    },
    statement: {
      ru: 'При каком значении константы $k$ система уравнений\n$$3x + ky = 12$$\n$$5x - 10y = 25$$\nне имеет решений?',
      mn: 'Дараах систем шийдгүй байх $k$ тогтмолын утгыг ол:\n$$3x + ky = 12$$\n$$5x - 10y = 25$$',
      en: 'For what value of the constant $k$ does the system\n$$3x + ky = 12$$\n$$5x - 10y = 25$$\nhave no solution?',
    },
    hint: {
      ru: 'Прямые параллельны и не совпадают, когда $\\dfrac{a_1}{a_2} = \\dfrac{b_1}{b_2} \\ne \\dfrac{c_1}{c_2}$.',
      mn: 'Шулуунууд давхцахгүй параллель байх нөхцөл: $\\dfrac{a_1}{a_2} = \\dfrac{b_1}{b_2} \\ne \\dfrac{c_1}{c_2}$.',
      en: 'Two lines are parallel and distinct when $\\dfrac{a_1}{a_2} = \\dfrac{b_1}{b_2} \\ne \\dfrac{c_1}{c_2}$.',
    },
    answerType: 'numeric',
    expectedAnswer: '-6',
    numericTolerance: 0.001,
    solutionSteps: [
      {
        ru: 'Приравняем отношения коэффициентов при $x$ и $y$: $\\dfrac{3}{5} = \\dfrac{k}{-10}$.',
        mn: '$x$ ба $y$-ийн коэффициентуудын харьцааг тэнцүүлбэл: $\\dfrac{3}{5} = \\dfrac{k}{-10}$.',
        en: 'Match the slopes via coefficient ratios: $\\dfrac{3}{5} = \\dfrac{k}{-10}$.',
      },
      {
        ru: 'Отсюда $k = \\dfrac{3 \\cdot (-10)}{5} = -6$.',
        mn: 'Үүнээс $k = -6$.',
        en: 'Solving gives $k = -6$.',
      },
      {
        ru: 'Проверим свободные члены: $\\dfrac{12}{25} = 0.48 \\ne 0.6 = \\dfrac{3}{5}$, значит прямые различны и решений действительно нет.',
        mn: 'Сул гишүүдийн харьцаа $\\dfrac{12}{25} \\ne \\dfrac{3}{5}$ тул шулуунууд давхцахгүй, шийдгүй.',
        en: 'Check intercepts: $\\dfrac{12}{25} \\ne \\dfrac{3}{5}$, confirming the lines are distinct and parallel.',
      },
    ],
    explanation: {
      ru: 'Всегда проверяйте неравенство $\\dfrac{c_1}{c_2}$: если отношения совпадут, решений будет бесконечно много, а не ноль.',
      mn: 'Хэрэв сул гишүүдийн харьцаа тэнцүү бол төгсгөлгүй олон шийдтэй болохыг үргэлж шалгаарай.',
      en: 'Always verify the constant ratio differs; otherwise the system has infinitely many solutions.',
    },
    officialUrl: HARVARD_OFFICIAL_LINKS.satPractice,
    sourceLabel: 'Digital SAT Hard Module',
  },
  {
    id: 'sat-math-3-exp',
    track: 'sat-math',
    code: 'SAT-MATH · Growth',
    difficulty: 'standard',
    title: {
      ru: 'Экспоненциальный рост популяции',
      mn: 'Популяцийн экспоненциаль өсөлт',
      en: 'Exponential Population Growth',
    },
    topic: {
      ru: 'Exponential Modeling',
      mn: 'Экспоненциаль загварчлал',
      en: 'Exponential Modeling',
    },
    statement: {
      ru: 'Колония бактерий в биореакторе начинается с 400 клеток и **утраивается каждые 6 часов**. Сколько клеток будет в колонии ровно через 18 часов?',
      mn: 'Биореакторт 400 бактераар эхэлсэн колони **6 цаг тутамд гурав дахин өсдөг**. 18 цагийн дараа хэдэн бактер байх вэ?',
      en: 'A bacterial culture starts with 400 cells and **triples every 6 hours**. How many cells will be present after 18 hours?',
    },
    hint: {
      ru: 'Используйте формулу $N(t) = N_0 \\cdot 3^{t/6}$.',
      mn: '$N(t) = N_0 \\cdot 3^{t/6}$ томьёог ашиглаарай.',
      en: 'Use $N(t) = N_0 \\cdot 3^{t/6}$.',
    },
    answerType: 'numeric',
    expectedAnswer: '10800',
    numericTolerance: 0.5,
    solutionSteps: [
      {
        ru: 'За 18 часов пройдёт $\\dfrac{18}{6} = 3$ цикла утроения.',
        mn: '18 цагт $\\dfrac{18}{6} = 3$ удаа гурав дахин өснө.',
        en: 'Over 18 hours there are $\\dfrac{18}{6} = 3$ tripling periods.',
      },
      {
        ru: '$N(18) = 400 \\cdot 3^3 = 400 \\cdot 27 = 10\\,800$.',
        mn: '$N(18) = 400 \\cdot 3^3 = 400 \\cdot 27 = 10\\,800$.',
        en: '$N(18) = 400 \\cdot 3^3 = 400 \\cdot 27 = 10{,}800$.',
      },
    ],
    explanation: {
      ru: 'Внимательно делите общее время на период удвоения/утроения — самая частая ошибка на SAT состоит в подстановке $3^{18}$.',
      mn: 'Нийт хугацааг өсөлтийн үед нь хуваахаа бүү март.',
      en: 'Always divide elapsed time by the growth period before applying the exponent.',
    },
    officialUrl: HARVARD_OFFICIAL_LINKS.satPractice,
    sourceLabel: 'Digital SAT Math',
  },
  {
    id: 'sat-math-4-circle',
    track: 'sat-math',
    code: 'SAT-MATH · Geometry',
    difficulty: 'hard',
    title: {
      ru: 'Радиус окружности по общему уравнению',
      mn: 'Тойргийн ерөнхий тэгшитгэлээс радиус олох',
      en: 'Radius from General Circle Equation',
    },
    topic: {
      ru: 'Circle Equations & Completing the Square',
      mn: 'Тойргийн тэгшитгэл ба бүтэн квадрат',
      en: 'Circle Equations & Completing the Square',
    },
    statement: {
      ru: 'Окружность задана уравнением $x^2 + y^2 - 8x + 6y = 24$. Найдите её **радиус**.',
      mn: '$x^2 + y^2 - 8x + 6y = 24$ тэгшитгэлээр өгөгдсөн тойргийн **радиусыг** ол.',
      en: 'A circle is defined by $x^2 + y^2 - 8x + 6y = 24$. What is its **radius**?',
    },
    hint: {
      ru: 'Выделите полные квадраты по $x$ и $y$: добавьте $(-8/2)^2 = 16$ и $(6/2)^2 = 9$ к обеим частям.',
      mn: 'Хоёр талд $(-8/2)^2 = 16$ болон $(6/2)^2 = 9$-ийг нэмж бүтэн квадрат ялга.',
      en: 'Complete the square by adding $16$ and $9$ to both sides of the equation.',
    },
    answerType: 'numeric',
    expectedAnswer: '7',
    numericTolerance: 0.001,
    solutionSteps: [
      {
        ru: 'Сгруппируем: $(x^2 - 8x + 16) + (y^2 + 6y + 9) = 24 + 16 + 9$.',
        mn: 'Бүлэглэвэл: $(x^2 - 8x + 16) + (y^2 + 6y + 9) = 24 + 16 + 9$.',
        en: 'Group and add constants: $(x^2 - 8x + 16) + (y^2 + 6y + 9) = 24 + 16 + 9$.',
      },
      {
        ru: 'Свернём: $(x - 4)^2 + (y + 3)^2 = 49$.',
        mn: '$(x - 4)^2 + (y + 3)^2 = 49$.',
        en: 'Rewrite in standard form: $(x - 4)^2 + (y + 3)^2 = 49$.',
      },
      {
        ru: 'Так как $r^2 = 49$, радиус равен $r = \\sqrt{49} = 7$.',
        mn: '$r^2 = 49$ тул $r = 7$.',
        en: 'Since $r^2 = 49$, the radius is $r = 7$.',
      },
    ],
    explanation: {
      ru: 'Это одна из самых частых задач во 2-м (сложном) модуле Digital SAT Math. Не забудьте извлечь квадратный корень из $r^2$.',
      mn: '$r^2$-аас квадрат язгуур авахаа бүү март (49 биш, 7).',
      en: 'A staple of the SAT hard math module—never submit $r^2$ instead of $r$.',
    },
    officialUrl: HARVARD_OFFICIAL_LINKS.satPractice,
    sourceLabel: 'Digital SAT Hard Module',
  },
  {
    id: 'sat-math-5-condprob',
    track: 'sat-math',
    code: 'SAT-MATH · Probability',
    difficulty: 'standard',
    title: {
      ru: 'Условная вероятность из перекрытия множеств',
      mn: 'Огтлолцсон олонлогийн нөхцөлт магадлал',
      en: 'Conditional Probability from Overlapping Groups',
    },
    topic: {
      ru: 'Conditional Probability',
      mn: 'Нөхцөлт магадлал',
      en: 'Conditional Probability',
    },
    statement: {
      ru: 'Из 100 студентов 60 изучают испанский язык, 45 — информатику (CS), а 20 изучают **оба** предмета. Если случайно выбранный студент изучает CS, какова вероятность того, что он также изучает испанский?',
      mn: '100 оюутнаас 60 нь испани хэл, 45 нь компьютер (CS), 20 нь хоёуланг нь судалдаг. CS судалдаг оюутныг санамсаргүй сонговол тэр нь испани хэл судалдаг байх магадлалыг ол.',
      en: 'Out of 100 students, 60 study Spanish, 45 study Computer Science (CS), and 20 study **both**. Given that a randomly chosen student studies CS, what is the probability they also study Spanish?',
    },
    hint: {
      ru: 'Знаменатель — НЕ 100, а только те, кто изучает CS ($P(S\\mid C) = \\dfrac{|S \\cap C|}{|C|}$).',
      mn: 'Хуваарь нь 100 биш, зөвхөн CS судалдаг 45 оюутан байна.',
      en: 'Restrict the sample space to CS students only: $P(S\\mid C) = \\dfrac{|S \\cap C|}{|C|}$.',
    },
    answerType: 'choice',
    choices: [
      { id: '1', label: { ru: '1/5 (20%)', mn: '1/5 (20%)', en: '1/5 (20%)' } },
      { id: '2', label: { ru: '1/3 (33.3%)', mn: '1/3 (33.3%)', en: '1/3 (33.3%)' } },
      { id: '3', label: { ru: '4/9 (≈44.4%)', mn: '4/9 (≈44.4%)', en: '4/9 (≈44.4%)' } },
      { id: '4', label: { ru: '3/5 (60%)', mn: '3/5 (60%)', en: '3/5 (60%)' } },
    ],
    expectedAnswer: '3',
    solutionSteps: [
      {
        ru: 'Условие «студент изучает CS» сужает пространство исходов до 45 человек.',
        mn: 'Нөхцөл ёсоор нийт боломж 45 оюутнаар хязгаарлагдана.',
        en: 'The condition restricts the denominator to the 45 CS students.',
      },
      {
        ru: 'Из этих 45 студентов 20 также изучают испанский.',
        mn: 'Тэдгээр 45-аас 20 нь испани хэл судалдаг.',
        en: 'Of those 45 students, 20 also take Spanish.',
      },
      {
        ru: '$P(S \\mid C) = \\dfrac{20}{45} = \\dfrac{4}{9}$.',
        mn: '$P(S \\mid C) = \\dfrac{20}{45} = \\dfrac{4}{9}$.',
        en: '$P(S \\mid C) = \\dfrac{20}{45} = \\dfrac{4}{9}$.',
      },
    ],
    explanation: {
      ru: 'Умение правильно сужать знаменатель — ключ к задачам на двусторонние таблицы (two-way tables) и диаграммы Венна.',
      mn: 'Хүснэгт ба Веннийн диаграммын бодлогод нөхцөлд өгөгдсөн олонлогийг хуваарьт тавина.',
      en: 'Conditional probability always narrows the denominator to the “given” group.',
    },
    officialUrl: HARVARD_OFFICIAL_LINKS.satPractice,
    sourceLabel: 'Digital SAT Math',
  },
  {
    id: 'sat-math-6-mixture',
    track: 'sat-math',
    code: 'SAT-MATH · Dilution',
    difficulty: 'hard',
    title: {
      ru: 'Разбавление раствора до нужной концентрации',
      mn: 'Уусмалын концентрацийг шингэлэх',
      en: 'Diluting a Solution to Target Concentration',
    },
    topic: {
      ru: 'Percent & Algebraic Setup',
      mn: 'Хувь ба тэгшитгэл зохиох',
      en: 'Percent & Algebraic Setup',
    },
    statement: {
      ru: 'Имеется 300 мл 20%-го солевого раствора. Сколько мл чистой воды нужно добавить, чтобы получить 12%-й раствор?',
      mn: '300 мл 20%-ийн давсны уусмалд хэдэн мл цэвэр ус нэмбэл 12%-ийн уусмал гарах вэ?',
      en: 'How many milliliters of pure water must be added to 300 mL of a 20% salt solution to produce a 12% salt solution?',
    },
    hint: {
      ru: 'Количество соли не меняется: $0.20 \\cdot 300 = 0.12 \\cdot (300 + w)$.',
      mn: 'Давсны хэмжээ өөрчлөгдөхгүй: $0.20 \\cdot 300 = 0.12 \\cdot (300 + w)$.',
      en: 'Pure water adds no salt, so $0.20(300) = 0.12(300 + w)$.',
    },
    answerType: 'numeric',
    expectedAnswer: '200',
    numericTolerance: 0.1,
    unit: { ru: 'мл', mn: 'мл', en: 'mL' },
    solutionSteps: [
      {
        ru: 'Масса (объёмный эквивалент) соли: $0.20 \\times 300 = 60$.',
        mn: 'Давсны хэмжээ: $0.20 \\times 300 = 60$.',
        en: 'Amount of salt: $0.20 \\times 300 = 60$.',
      },
      {
        ru: 'После добавления $w$ мл воды: $\\dfrac{60}{300 + w} = 0.12 \\implies 300 + w = \\dfrac{60}{0.12} = 500$.',
        mn: '$300 + w = \\dfrac{60}{0.12} = 500$.',
        en: 'Set equal to 12%: $300 + w = \\dfrac{60}{0.12} = 500$.',
      },
      {
        ru: 'Следовательно, $w = 500 - 300 = 200$ мл.',
        mn: '$w = 500 - 300 = 200$ мл.',
        en: 'Therefore $w = 200$ mL.',
      },
    ],
    explanation: {
      ru: 'Закон сохранения растворённого вещества превращает текстовую задачу в одну строку.',
      mn: 'Давсны хэмжээ тогтмол гэх зарчим бодлогыг нэг мөрөөр бодогдуулна.',
      en: 'Tracking the conserved quantity (salt) avoids messy fraction juggling.',
    },
    officialUrl: HARVARD_OFFICIAL_LINKS.satPractice,
    sourceLabel: 'Digital SAT Hard Module',
  },

  // ===================== ACT SCIENCE & DATA REASONING =====================
  {
    id: 'act-sci-1-control',
    track: 'act-science',
    code: 'ACT-SCI · Design',
    difficulty: 'standard',
    title: {
      ru: 'Выделение независимой переменной и контроля',
      mn: 'Туршилтын хяналт ба хувьсагч',
      en: 'Experimental Control & Variable Isolation',
    },
    topic: {
      ru: 'Research Summaries',
      mn: 'Судалгааны дүгнэлт',
      en: 'Research Summaries',
    },
    passage: {
      ru: '«Исследователи измеряли скорость выделения $\\mathrm{O_2}$ растением Elodea при 20°C: Группа A (красный свет 660 нм, 0.4% $\\mathrm{NaHCO_3}$): 18 пузырьков/мин; Группа B (зелёный свет 530 нм, 0.4% $\\mathrm{NaHCO_3}$): 3 пузырька/мин; Группа C (темнота, 0.4% $\\mathrm{NaHCO_3}$): 0 пузырьков/мин; Группа D (красный свет 660 нм, 0.0% $\\mathrm{NaHCO_3}$): 2 пузырька/мин.»',
      mn: '«20°C температурт Elodea ургамлын $\\mathrm{O_2}$ ялгаруулах хурдыг хэмжсэн: A (улаан 660 нм, 0.4% $\\mathrm{NaHCO_3}$): 18/мин; B (ногоон 530 нм, 0.4% $\\mathrm{NaHCO_3}$): 3/мин; C (харанхуй, 0.4% $\\mathrm{NaHCO_3}$): 0/мин; D (улаан 660 нм, 0.0% $\\mathrm{NaHCO_3}$): 2/мин.»',
      en: '“Researchers measured $\\mathrm{O_2}$ release by Elodea at 20°C: Group A (red 660 nm, 0.4% $\\mathrm{NaHCO_3}$): 18 bubbles/min; Group B (green 530 nm, 0.4% $\\mathrm{NaHCO_3}$): 3/min; Group C (dark, 0.4% $\\mathrm{NaHCO_3}$): 0/min; Group D (red 660 nm, 0.0% $\\mathrm{NaHCO_3}$): 2/min.”',
    },
    statement: {
      ru: 'Сравнение каких двух групп лучше всего проверяет гипотезу о том, что доступность $\\mathrm{CO_2}$ (из $\\mathrm{NaHCO_3}$) ограничивает фотосинтез при красном свете?',
      mn: 'Улаан гэрэлд $\\mathrm{CO_2}$ ($\\mathrm{NaHCO_3}$)-ийн хүртээмж фотосинтезийг хязгаарлаж байгааг аль хоёр бүлгийн харьцуулалт хамгийн зөв шалгах вэ?',
      en: 'Comparing which two groups best tests whether $\\mathrm{CO_2}$ availability (from $\\mathrm{NaHCO_3}$) limits photosynthesis under red light?',
    },
    hint: {
      ru: 'Нужна пара групп, в которой все условия одинаковы (красный свет, 20°C), а меняется ТОЛЬКО концентрация $\\mathrm{NaHCO_3}$.',
      mn: 'Бусад бүх нөхцөл ижил, зөвхөн $\\mathrm{NaHCO_3}$-ийн концентрац ялгаатай хосыг ол.',
      en: 'Select the pair where temperature and wavelength are identical and only $\\mathrm{NaHCO_3}$ changes.',
    },
    answerType: 'choice',
    choices: [
      { id: '1', label: { ru: 'Группы A и B', mn: 'A ба B бүлэг', en: 'Groups A and B' } },
      { id: '2', label: { ru: 'Группы A и D', mn: 'A ба D бүлэг', en: 'Groups A and D' } },
      { id: '3', label: { ru: 'Группы B и C', mn: 'B ба C бүлэг', en: 'Groups B and C' } },
      { id: '4', label: { ru: 'Группы C и D', mn: 'C ба D бүлэг', en: 'Groups C and D' } },
    ],
    expectedAnswer: '2',
    solutionSteps: [
      {
        ru: 'A и B меняют длину волны света (проверяет спектр поглощения хлорофилла).',
        mn: 'A ба B нь гэрлийн долгионы уртыг харьцуулна.',
        en: 'A vs. B isolates wavelength (red vs. green).',
      },
      {
        ru: 'A и D имеют одинаковый красный свет (660 нм) и температуру (20°C), различается только $\\mathrm{NaHCO_3}$ (0.4% против 0.0%).',
        mn: 'A ба D нь улаан гэрэл ба температур ижил, зөвхөн $\\mathrm{NaHCO_3}$ ялгаатай.',
        en: 'A vs. D holds red light and temperature constant while changing only $\\mathrm{NaHCO_3}$.',
      },
    ],
    explanation: {
      ru: 'Золотое правило ACT Science: меняй строго одну переменную за раз (ceteris paribus).',
      mn: 'Шинжлэх ухааны туршилтад нэг удаад зөвхөн нэг хувьсагчийг өөрчилнө.',
      en: 'Controlled experiments isolate a single independent variable while holding everything else constant.',
    },
    officialUrl: HARVARD_OFFICIAL_LINKS.actPrep,
    sourceLabel: 'ACT Science Style',
  },
  {
    id: 'act-sci-2-half-life',
    track: 'act-science',
    code: 'ACT-SCI · Interpolation',
    difficulty: 'hard',
    title: {
      ru: 'Экстраполяция экспоненциального распада по данным',
      mn: 'Өгөгдлөөс хагас задралын үе тооцох',
      en: 'Extrapolating Exponential Decay Data',
    },
    topic: {
      ru: 'Data Representation',
      mn: 'Өгөгдлийн шинжилгээ',
      en: 'Data Representation',
    },
    passage: {
      ru: '«Измеренная масса изотопа X (мг): $t=0$ мин → $640$; $t=15$ мин → $320$; $t=30$ мин → $160$; $t=45$ мин → $80$.»',
      mn: '«X изотопын хэмжсэн масс (мг): $t=0$ мин → $640$; $t=15$ мин → $320$; $t=30$ мин → $160$; $t=45$ мин → $80$.»',
      en: '“Measured mass of isotope X (mg): $t=0$ min → $640$; $t=15$ min → $320$; $t=30$ min → $160$; $t=45$ min → $80$.”',
    },
    statement: {
      ru: 'Сколько мг изотопа X останется при $t = 90$ минут?',
      mn: '$t = 90$ минутын дараа хэдэн мг X изотоп үлдэх вэ?',
      en: 'How many milligrams of isotope X remain at $t = 90$ minutes?',
    },
    hint: {
      ru: 'Масса уменьшается вдвое каждые 15 минут. За 90 минут пройдёт 6 периодов полураспада.',
      mn: 'Масс 15 минут тутамд 2 дахин буурна. 90 минутад 6 хагас задралын үе өнгөрнө.',
      en: 'The mass halves every 15 minutes; 90 minutes equals 6 half-lives.',
    },
    answerType: 'numeric',
    expectedAnswer: '10',
    numericTolerance: 0.01,
    unit: { ru: 'мг', mn: 'мг', en: 'mg' },
    solutionSteps: [
      {
        ru: 'Период полураспада $T_{1/2} = 15$ мин.',
        mn: 'Хагас задралын үе $T_{1/2} = 15$ мин.',
        en: 'Half-life $T_{1/2} = 15$ minutes.',
      },
      {
        ru: 'Число периодов за 90 мин: $90 / 15 = 6$.',
        mn: '$90 / 15 = 6$ үе.',
        en: 'Number of half-lives: $90 / 15 = 6$.',
      },
      {
        ru: '$m(90) = 640 \\cdot (1/2)^6 = 640 / 64 = 10$ мг.',
        mn: '$m(90) = 640 / 64 = 10$ мг.',
        en: '$m(90) = 640 \\cdot (1/2)^6 = 640 / 64 = 10$ mg.',
      },
    ],
    explanation: {
      ru: 'В таблицах ACT Science всегда проверяйте, идёт ли спад линейно (постоянная разность) или геометрически (постоянное отношение).',
      mn: 'Хүснэгтэн өгөгдөлд зөрүү тогтмол уу (шугаман) эсвэл харьцаа тогтмол уу (экспоненциаль) гэдгийг шалга.',
      en: 'Check constant differences (linear) versus constant ratios (exponential) in scientific data tables.',
    },
    officialUrl: HARVARD_OFFICIAL_LINKS.actPrep,
    sourceLabel: 'ACT Science Style',
  },

  // ===================== AP EXAMS (STEM RIGOR) =====================
  {
    id: 'ap-calc-1-ibp',
    track: 'ap-stem',
    code: 'AP-CALC-BC · Integral',
    difficulty: 'hard',
    title: {
      ru: 'AP Calculus BC: интегрирование по частям',
      mn: 'AP Calculus BC: хэсэгчлэн интегралчлах',
      en: 'AP Calculus BC: Integration by Parts',
    },
    topic: {
      ru: 'Definite Integrals',
      mn: 'Тодорхой интеграл',
      en: 'Definite Integrals',
    },
    statement: {
      ru: 'Вычислите точное значение определённого интеграла:\n$$\\int_{0}^{1} x e^{x}\\,dx$$',
      mn: 'Тодорхой интегралын яг утгыг ол:\n$$\\int_{0}^{1} x e^{x}\\,dx$$',
      en: 'Evaluate the definite integral:\n$$\\int_{0}^{1} x e^{x}\\,dx$$',
    },
    hint: {
      ru: 'Положите $u = x$, $dv = e^x\\,dx$, затем примените $\\int u\\,dv = uv - \\int v\\,du$.',
      mn: '$u = x$, $dv = e^x\\,dx$ гэж орлуулаад хэсэгчлэн интегралчлах томьёог хэрэглэ.',
      en: 'Choose $u = x$ and $dv = e^x\\,dx$, then evaluate $[uv - \\int v\\,du]_0^1$.',
    },
    answerType: 'numeric',
    expectedAnswer: '1',
    numericTolerance: 0.001,
    solutionSteps: [
      {
        ru: '$u = x \\implies du = dx$; $dv = e^x\\,dx \\implies v = e^x$.',
        mn: '$u = x \\implies du = dx$; $dv = e^x\\,dx \\implies v = e^x$.',
        en: '$u = x \\implies du = dx$; $dv = e^x\\,dx \\implies v = e^x$.',
      },
      {
        ru: 'Первообразная: $x e^x - \\int e^x\\,dx = x e^x - e^x$.',
        mn: 'Эх функц: $x e^x - e^x$.',
        en: 'Antiderivative: $x e^x - e^x$.',
      },
      {
        ru: 'Подставим пределы от $0$ до $1$: $(1\\cdot e - e) - (0 - e^0) = 0 - (-1) = 1$.',
        mn: 'Хязгааруудыг орлуулбал: $(e - e) - (0 - 1) = 1$.',
        en: 'Evaluate bounds: $(1\\cdot e - e) - (0 - e^0) = 0 - (-1) = 1$.',
      },
    ],
    explanation: {
      ru: 'Элегантное сокращение $e$ даёт чистую единицу — отличный пример проверки пределов на AP Calculus BC без калькулятора.',
      mn: '$e$ тоо хураагдаж цэвэр $1$ гарна.',
      en: 'A classic no-calculator AP Calculus BC item where $e$ cancels cleanly.',
    },
    officialUrl: HARVARD_OFFICIAL_LINKS.apCentral,
    sourceLabel: 'AP Calculus BC',
  },
  {
    id: 'ap-calc-2-radius',
    track: 'ap-stem',
    code: 'AP-CALC-BC · Series',
    difficulty: 'olympiad',
    title: {
      ru: 'AP Calculus BC: радиус сходимости степенного ряда',
      mn: 'AP Calculus BC: зэрэгт цувааны нийлэлтийн радиус',
      en: 'AP Calculus BC: Radius of Convergence',
    },
    topic: {
      ru: 'Power Series & Ratio Test',
      mn: 'Зэрэгт цуваа ба Даламберийн шинжүүр',
      en: 'Power Series & Ratio Test',
    },
    statement: {
      ru: 'Найдите радиус сходимости $R$ степенного ряда:\n$$\\sum_{n=1}^{\\infty} \\frac{(x - 2)^n}{n \\cdot 3^n}$$',
      mn: 'Дараах зэрэгт цувааны нийлэлтийн радиус $R$-ийг ол:\n$$\\sum_{n=1}^{\\infty} \\frac{(x - 2)^n}{n \\cdot 3^n}$$',
      en: 'Find the radius of convergence $R$ of the power series:\n$$\\sum_{n=1}^{\\infty} \\frac{(x - 2)^n}{n \\cdot 3^n}$$',
    },
    hint: {
      ru: 'Примените признак Даламбера: $\\lim_{n \\to \\infty} \\left|\\dfrac{a_{n+1}}{a_n}\\right| < 1$.',
      mn: 'Даламберийн шинжүүр хэрэглэ: $\\lim_{n \\to \\infty} \\left|\\dfrac{a_{n+1}}{a_n}\\right| < 1$.',
      en: 'Apply the Ratio Test: $\\lim_{n \\to \\infty} \\left|\\dfrac{a_{n+1}}{a_n}\\right| < 1$.',
    },
    answerType: 'numeric',
    expectedAnswer: '3',
    numericTolerance: 0.001,
    solutionSteps: [
      {
        ru: '$\\left|\\dfrac{a_{n+1}}{a_n}\\right| = \\dfrac{|x-2|}{3} \\cdot \\dfrac{n}{n+1}$.',
        mn: '$\\left|\\dfrac{a_{n+1}}{a_n}\\right| = \\dfrac{|x-2|}{3} \\cdot \\dfrac{n}{n+1}$.',
        en: 'Ratio: $\\dfrac{|x-2|}{3} \\cdot \\dfrac{n}{n+1}$.',
      },
      {
        ru: 'При $n \\to \\infty$ дробь $\\dfrac{n}{n+1} \\to 1$, получаем условие $\\dfrac{|x-2|}{3} < 1$.',
        mn: '$n \\to \\infty$ үед $\\dfrac{|x-2|}{3} < 1$.',
        en: 'Taking the limit yields $\\dfrac{|x-2|}{3} < 1$, i.e. $|x-2| < 3$.',
      },
      {
        ru: 'Радиус сходимости $R = 3$ (интервал $(-1, 5)$ с учётом сходимости в $-1$ и расходимости в $5$).',
        mn: 'Нийлэлтийн радиус $R = 3$.',
        en: 'Thus the radius of convergence is $R = 3$ (centered at $x = 2$).',
      },
    ],
    explanation: {
      ru: 'Сходимость степенных рядов — обязательный фундамент университетского анализа в Гарварде (Math 1b / 21a).',
      mn: 'Зэрэгт цуваа нь их сургуулийн матанализийн үндсэн сэдэв юм.',
      en: 'Power series convergence is essential for Harvard Math 1b and AP Calculus BC.',
    },
    officialUrl: HARVARD_OFFICIAL_LINKS.apCentral,
    sourceLabel: 'AP Calculus BC',
  },
  {
    id: 'ap-phys-1-rolling',
    track: 'ap-stem',
    code: 'AP-PHYS-C · Rotation',
    difficulty: 'hard',
    title: {
      ru: 'AP Physics C: скатывание цилиндра без проскальзывания',
      mn: 'AP Physics C: цилиндрийн эргэлдэн өнхрөх хөдөлгөөн',
      en: 'AP Physics C: Solid Cylinder Rolling Down an Incline',
    },
    topic: {
      ru: 'Conservation of Rotational Energy',
      mn: 'Эргэлтийн энерги хадгалагдах хууль',
      en: 'Conservation of Rotational Energy',
    },
    statement: {
      ru: 'Сплошной однородный цилиндр ($I = \\frac{1}{2}mR^2$) скатывается без проскальзывания с высоты $h = 7.5\\text{ м}$ из состояния покоя. Приняв $g = 10\\text{ м/с}^2$, найдите линейную скорость его центра масс у основания (в м/с).',
      mn: 'Цул цилиндр ($I = \\frac{1}{2}mR^2$) $h = 7.5\\text{ м}$ өндрөөс тайван байдлаас гулсахгүйгээр өнхрөн бууна. $g = 10\\text{ м/с}^2$ үед ёроолд хүрэх шугаман хурдыг ол (м/с).',
      en: 'A solid uniform cylinder ($I = \\frac{1}{2}mR^2$) rolls without slipping from rest down height $h = 7.5\\text{ m}$. Using $g = 10\\text{ m/s}^2$, find the translational speed of its center of mass at the bottom (in m/s).',
    },
    hint: {
      ru: '$mgh = \\frac{1}{2}mv^2 + \\frac{1}{2}I\\omega^2$, где $\\omega = v/R$.',
      mn: '$mgh = \\frac{1}{2}mv^2 + \\frac{1}{2}I\\omega^2$, $\\omega = v/R$.',
      en: 'Combine translational and rotational kinetic energy using $\\omega = v/R$.',
    },
    answerType: 'numeric',
    expectedAnswer: '10',
    numericTolerance: 0.01,
    unit: { ru: 'м/с', mn: 'м/с', en: 'm/s' },
    solutionSteps: [
      {
        ru: 'Подставим $I = \\frac{1}{2}mR^2$ и $\\omega = v/R$: $\\frac{1}{2}I\\omega^2 = \\frac{1}{4}mv^2$.',
        mn: '$\\frac{1}{2}I\\omega^2 = \\frac{1}{4}mv^2$.',
        en: 'Rotational KE: $\\frac{1}{2}(\\frac{1}{2}mR^2)(v/R)^2 = \\frac{1}{4}mv^2$.',
      },
      {
        ru: 'Полная энергия: $mgh = \\frac{1}{2}mv^2 + \\frac{1}{4}mv^2 = \\frac{3}{4}mv^2$.',
        mn: '$mgh = \\frac{3}{4}mv^2$.',
        en: 'Energy balance: $mgh = \\frac{3}{4}mv^2$.',
      },
      {
        ru: '$v = \\sqrt{\\frac{4}{3}gh} = \\sqrt{\\frac{4}{3} \\cdot 10 \\cdot 7.5} = \\sqrt{100} = 10\\text{ м/с}$.',
        mn: '$v = \\sqrt{\\frac{4}{3} \\cdot 10 \\cdot 7.5} = \\sqrt{100} = 10\\text{ м/с}$.',
        en: '$v = \\sqrt{\\frac{4}{3}(10)(7.5)} = \\sqrt{100} = 10\\text{ m/s}$.',
      },
    ],
    explanation: {
      ru: 'Цилиндр медленнее скользящей без трения шайбы ($v = \\sqrt{2gh}$), потому что треть энергии уходит во вращение.',
      mn: 'Энергийн нэг хэсэг эргэлтэд зарцуулагддаг тул цилиндр гулсах биеэс удаан бууна.',
      en: 'One-third of the gravitational potential energy goes into rotation, so it is slower than a frictionless block.',
    },
    officialUrl: HARVARD_OFFICIAL_LINKS.apCentral,
    sourceLabel: 'AP Physics C: Mechanics',
  },
  {
    id: 'ap-cs-1-master',
    track: 'ap-stem',
    code: 'AP-CS / CS50 · Complexity',
    difficulty: 'standard',
    title: {
      ru: 'CS50 / AP CS: асимптотика рекурсии «разделяй и властвуй»',
      mn: 'CS50 / AP CS: рекурсийн хугацааны үнэлгээ',
      en: 'CS50 / AP CS: Divide-and-Conquer Time Complexity',
    },
    topic: {
      ru: 'Asymptotic Analysis & Merge Sort',
      mn: 'Асимптотик шинжилгээ ба Merge Sort',
      en: 'Asymptotic Analysis & Merge Sort',
    },
    statement: {
      ru: 'Алгоритм сортировки удовлетворяет рекуррентному соотношению $T(n) = 2T(n/2) + n$ с базовым случаем $T(1) = 1$. Какова его точная асимптотическая сложность?',
      mn: 'Эрэмбэлэх алгоритм $T(n) = 2T(n/2) + n$, $T(1) = 1$ рекуррент хамааралтай бол хугацааны үнэлгээ аль нь вэ?',
      en: 'A sorting algorithm satisfies $T(n) = 2T(n/2) + n$ with $T(1) = 1$. What is its tight asymptotic runtime?',
    },
    hint: {
      ru: 'На каждом уровне дерева рекурсии суммарная работа равна $n$. Сколько уровней имеет дерево при делении размера вдвое?',
      mn: 'Рекурсийн түвшин бүрт $n$ ажил хийгдэнэ. 2 дахин хуваахад хэдэн түвшин гарах вэ?',
      en: 'Total work per recursion level is $n$. How many levels exist when halving $n$ to $1$?',
    },
    answerType: 'choice',
    choices: [
      { id: '1', label: { ru: 'Θ(n)', mn: 'Θ(n)', en: 'Θ(n)' } },
      { id: '2', label: { ru: 'Θ(n log n)', mn: 'Θ(n log n)', en: 'Θ(n log n)' } },
      { id: '3', label: { ru: 'Θ(n²)', mn: 'Θ(n²)', en: 'Θ(n²)' } },
      { id: '4', label: { ru: 'Θ(2ⁿ)', mn: 'Θ(2ⁿ)', en: 'Θ(2ⁿ)' } },
    ],
    expectedAnswer: '2',
    solutionSteps: [
      {
        ru: 'Глубина дерева рекурсии составляет $\\log_2 n$ уровней.',
        mn: 'Рекурсийн модны гүн $\\log_2 n$ байна.',
        en: 'The recursion tree has depth $\\log_2 n$.',
      },
      {
        ru: 'На уровне $k$ имеется $2^k$ подзадач размером $n / 2^k$, дающих суммарную работу $2^k \\cdot (n/2^k) = n$.',
        mn: 'Түвшин бүрийн нийт ажил $n$.',
        en: 'Each level performs $2^k \\cdot (n/2^k) = n$ work.',
      },
      {
        ru: 'Итого $T(n) = \\Theta(n \\log n)$ — классическая оценка Merge Sort и случай 2 основной теоремы (Master Theorem).',
        mn: 'Нийт $T(n) = \\Theta(n \\log n)$ (Merge Sort).',
        en: 'Multiplying gives $T(n) = \\Theta(n \\log n)$ (Master Theorem Case 2).',
      },
    ],
    explanation: {
      ru: 'Это первая теорема, которую студенты разбирают в гарвардском курсе CS50 и алгоритмическом курсе CS 124.',
      mn: 'Энэ нь Харвардын CS50 ба CS 124 хичээлийн суурь үнэлгээ юм.',
      en: 'A foundational runtime bound taught in Harvard’s CS50 and CS 124.',
    },
    officialUrl: HARVARD_OFFICIAL_LINKS.apCentral,
    sourceLabel: 'CS50 / AP CS Principles',
  },

  // ===================== HARVARD LOGIC, PROOFS & INTERVIEW =====================
  {
    id: 'hv-logic-1-bayes',
    track: 'harvard-logic',
    code: 'HARVARD · Bayes',
    difficulty: 'hard',
    title: {
      ru: 'Парадокс медицинского теста (теорема Байеса)',
      mn: 'Эмнэлгийн шинжилгээний парадокс (Байесийн теорем)',
      en: 'Medical Screening Paradox (Bayes’ Theorem)',
    },
    topic: {
      ru: 'Bayesian Updating & Base-Rate Neglect',
      mn: 'Байесийн шинэчлэлт',
      en: 'Bayesian Updating & Base-Rate Neglect',
    },
    statement: {
      ru: 'Редкое заболевание встречается у **1%** населения. Тест имеет чувствительность **99%** (выявляет больного) и даёт **5%** ложноположительных результатов у здоровых. Случайный человек получил **положительный** тест. Какова реальная вероятность того, что он болен?',
      mn: 'Ховор өвчин хүн амын **1%**-д тохиолддог. Шинжилгээ өвчтэй хүнийг **99%** илрүүлдэг бөгөөд эрүүл хүнд **5%** худал эерэг хариу өгдөг. Санамсаргүй хүн **эерэг** хариу авсан бол үнэхээр өвчтэй байх магадлал хэд вэ?',
      en: 'A rare disease affects **1%** of a population. A test has **99%** sensitivity and a **5%** false-positive rate in healthy people. If a random person tests **positive**, what is the true probability they have the disease?',
    },
    hint: {
      ru: 'Рассмотрите 10 000 человек: сколько из них действительно больны (100) и сколько здоровы (9 900)? Посчитайте всех, кто получит «+».',
      mn: '10 000 хүн дээр тооцоол: хэд нь өвчтэй (100), хэд нь эрүүл (9 900)? Нийт эерэг хариутай хүнийг ол.',
      en: 'Imagine 10,000 people: 100 sick and 9,900 healthy. Count total true positives and false positives.',
    },
    answerType: 'choice',
    choices: [
      { id: '1', label: { ru: '99%', mn: '99%', en: '99%' } },
      { id: '2', label: { ru: '94%', mn: '94%', en: '94%' } },
      { id: '3', label: { ru: '50%', mn: '50%', en: '50%' } },
      { id: '4', label: { ru: '1/6 (≈ 16.7%)', mn: '1/6 (≈ 16.7%)', en: '1/6 (≈ 16.7%)' } },
    ],
    expectedAnswer: '4',
    solutionSteps: [
      {
        ru: 'Из 10 000 человек больны 100: из них тест положителен у $99$ (истинно положительные).',
        mn: '10 000 хүний 100 нь өвчтэй → $99$ үнэн эерэг.',
        en: 'Among 100 sick people, $99$ test positive (true positives).',
      },
      {
        ru: 'Здоровы 9 900 человек: из них $5\\%$ получают ложноположительный результат: $9900 \\times 0.05 = 495$.',
        mn: '9 900 эрүүл хүний $5\\%$ буюу $495$ нь худал эерэг.',
        en: 'Among 9,900 healthy people, $9900 \\times 0.05 = 495$ test positive (false positives).',
      },
      {
        ru: '$P(\\text{болен} \\mid +) = \\dfrac{99}{99 + 495} = \\dfrac{99}{594} = \\dfrac{1}{6} \\approx 16.7\\%$.',
        mn: '$P(\\text{өвчтэй} \\mid +) = \\dfrac{99}{594} = \\dfrac{1}{6} \\approx 16.7\\%$.',
        en: '$P(\\text{disease} \\mid +) = \\dfrac{99}{99 + 495} = \\dfrac{99}{594} = \\dfrac{1}{6} \\approx 16.7\\%$.',
      },
    ],
    explanation: {
      ru: 'Это знаменитая ошибка базовой ставки (base-rate fallacy) — любимый вопрос на собеседованиях в Гарварде, MIT и квантовых фондах.',
      mn: 'Суурь магадлалыг орхигдуулах алдаа нь Харвард, MIT-ийн ярилцлагын сонгодог асуулт юм.',
      en: 'Classic base-rate fallacy—one of the most frequently tested concepts in Ivy League interviews and Harvard Stat 110.',
    },
    officialUrl: HARVARD_OFFICIAL_LINKS.admissions,
    sourceLabel: 'Harvard Stat 110 / Interview',
  },
  {
    id: 'hv-logic-2-geom',
    track: 'harvard-logic',
    code: 'HARVARD · Expectation',
    difficulty: 'standard',
    title: {
      ru: 'Среднее число бросков кубика до первой шестёрки',
      mn: 'Анхны 6 буух хүртэлх дундаж хаялт',
      en: 'Expected Rolls Until the First Six',
    },
    topic: {
      ru: 'Geometric Distribution (Stat 110)',
      mn: 'Геометрийн тархалт',
      en: 'Geometric Distribution (Stat 110)',
    },
    statement: {
      ru: 'Честный шестигранный кубик бросают до тех пор, пока впервые не выпадет **6**. Чему равно математическое ожидание числа бросков (включая последний)?',
      mn: 'Шударга шоог анх удаа **6** буух хүртэл хаяна. Нийт хаялтын тооны математик дундаж хэд вэ?',
      en: 'A fair six-sided die is rolled repeatedly until a **6** appears. What is the expected total number of rolls?',
    },
    hint: {
      ru: 'По первому шагу: $E = 1 + \\frac{5}{6} E$, либо $E = 1/p$ для геометрической величины.',
      mn: 'Эхний алхмаар: $E = 1 + \\frac{5}{6} E$, эсвэл $E = 1/p$.',
      en: 'Use first-step analysis: $E = 1 + \\frac{5}{6} E$.',
    },
    answerType: 'numeric',
    expectedAnswer: '6',
    numericTolerance: 0.001,
    solutionSteps: [
      {
        ru: 'Мы делаем 1 бросок. С вероятностью $1/6$ игра окончена (0 доп. бросков).',
        mn: '1 удаа хаяхад $1/6$ магадлалаар дуусна.',
        en: 'Roll once: with probability $1/6$ we stop.',
      },
      {
        ru: 'С вероятностью $5/6$ процесс начинается заново, добавляя в среднем $E$ бросков.',
        mn: '$5/6$ магадлалаар процесс дахин эхэлж $E$ хаялт нэмэгдэнэ.',
        en: 'With probability $5/6$ we start over, needing $E$ more rolls on average.',
      },
      {
        ru: '$E = 1 + \\frac{5}{6}E \\implies \\frac{1}{6}E = 1 \\implies E = 6$.',
        mn: '$E = 1 + \\frac{5}{6}E \\implies E = 6$.',
        en: 'Solving $E = 1 + \\frac{5}{6}E$ gives $E = 6$.',
      },
    ],
    explanation: {
      ru: 'Метод «анализа первого шага» (first-step analysis) мгновенно решает целые семейства задач из гарвардского курса Stat 110.',
      mn: 'Эхний алхмын шинжилгээ нь магадлалын бодлогыг маш хурдан боддог.',
      en: 'First-step analysis is a signature shortcut from Harvard’s Stat 110 probability course.',
    },
    officialUrl: HARVARD_OFFICIAL_LINKS.admissions,
    sourceLabel: 'Harvard Stat 110 Style',
  },
  {
    id: 'hv-logic-3-pigeon',
    track: 'harvard-logic',
    code: 'HARVARD · Pigeonhole',
    difficulty: 'standard',
    title: {
      ru: 'Принцип Дирихле (Pigeonhole Principle)',
      mn: 'Дирихлейн зарчим',
      en: 'Generalized Pigeonhole Principle',
    },
    topic: {
      ru: 'Combinatorics & Worst-Case Bounds',
      mn: 'Комбинаторик ба баталгаа',
      en: 'Combinatorics & Worst-Case Bounds',
    },
    statement: {
      ru: 'Какое **наименьшее** число студентов должно быть в аудитории, чтобы **гарантированно** нашлись хотя бы **4 студента**, родившихся в одном и том же месяце года?',
      mn: 'Нэг ижил сард төрсөн ядаж **4 оюутан** заавал байхыг баталгаажуулахад танхимд **хамгийн багадаа** хэдэн оюутан байх ёстой вэ?',
      en: 'What is the **minimum** number of students needed in a lecture hall to **guarantee** that at least **4 students** were born in the same month?',
    },
    hint: {
      ru: 'Сначала постройте худший случай без четвёрки: по 3 студента в каждом из 12 месяцев.',
      mn: 'Эхлээд хамгийн муу тохиолдлыг тооц: 12 сар тус бүрт 3 оюутан.',
      en: 'Construct the worst case without a group of 4: 3 students in each of the 12 months.',
    },
    answerType: 'numeric',
    expectedAnswer: '37',
    numericTolerance: 0.001,
    solutionSteps: [
      {
        ru: 'В году 12 месяцев («клеток»). В худшем случае в каждом месяце рождается по 3 студента.',
        mn: '12 сар тус бүрт хамгийн ихдээ 3 оюутан төрвөл 4 болохгүй.',
        en: 'With 12 months, up to $3 \\times 12 = 36$ students can avoid having 4 in any month.',
      },
      {
        ru: '$3 \\times 12 = 36$ студентов ещё не гарантируют совпадения вчетвером.',
        mn: '$36$ оюутан нь баталгаа болоход хангалтгүй.',
        en: 'So 36 is not enough.',
      },
      {
        ru: 'Добавление 1 студента вынужденно даёт четвёртого в одном из месяцев: $36 + 1 = 37$.',
        mn: '37 дахь оюутан аль нэг сард заавал 4 дэх нь болно: $36 + 1 = 37$.',
        en: 'The 37th student forces at least one month to contain 4 students: $36 + 1 = 37$.',
      },
    ],
    explanation: {
      ru: 'Универсальная формула: $k$ объектов в $n$ ячейках требуют $(k-1)n + 1$ элементов.',
      mn: 'Ерөнхий томьёо: $(k - 1)n + 1$.',
      en: 'Generalized rule: $(k - 1)n + 1$ items guarantee at least $k$ in one of $n$ bins.',
    },
    officialUrl: HARVARD_OFFICIAL_LINKS.admissions,
    sourceLabel: 'Harvard Discrete Math / CS 20',
  },
  {
    id: 'hv-logic-4-mod',
    track: 'harvard-logic',
    code: 'HARVARD · Number Theory',
    difficulty: 'olympiad',
    title: {
      ru: 'Последние две цифры степени $7^{2026}$',
      mn: '$7^{2026}$ тооны сүүлийн хоёр цифр',
      en: 'Last Two Digits of $7^{2026}$',
    },
    topic: {
      ru: 'Modular Arithmetic (mod 100)',
      mn: 'Модуль арифметик (mod 100)',
      en: 'Modular Arithmetic (mod 100)',
    },
    statement: {
      ru: 'Найдите двузначное число, образованное **последними двумя цифрами** числа $7^{2026}$.',
      mn: '$7^{2026}$ тооны **сүүлийн хоёр цифрээс** бүтсэн хоёр оронтой тоог ол.',
      en: 'Find the two-digit number formed by the **last two digits** of $7^{2026}$.',
    },
    hint: {
      ru: 'Вычислите $7^1, 7^2, 7^3, 7^4 \\pmod{100}$ — заметите очень короткий цикл!',
      mn: '$7^1, 7^2, 7^3, 7^4 \\pmod{100}$-г бодвол богино үе харагдана.',
      en: 'Compute $7^1, 7^2, 7^3, 7^4 \\pmod{100}$ to discover a short cycle.',
    },
    answerType: 'numeric',
    expectedAnswer: '49',
    numericTolerance: 0.001,
    solutionSteps: [
      {
        ru: '$7^1 \\equiv 07$, $7^2 \\equiv 49$, $7^3 = 343 \\equiv 43$, $7^4 = 43 \\cdot 7 = 301 \\equiv 01 \\pmod{100}$.',
        mn: '$7^4 = 2401 \\equiv 1 \\pmod{100}$.',
        en: '$7^1 \\equiv 7$, $7^2 \\equiv 49$, $7^3 \\equiv 43$, $7^4 \\equiv 1 \\pmod{100}$.',
      },
      {
        ru: 'Разделим показатель на период 4: $2026 = 4 \\cdot 506 + 2$.',
        mn: '$2026 = 4 \\cdot 506 + 2$.',
        en: 'Divide exponent by cycle length 4: $2026 = 4(506) + 2$.',
      },
      {
        ru: '$7^{2026} = (7^4)^{506} \\cdot 7^2 \\equiv 1^{506} \\cdot 49 = 49 \\pmod{100}$.',
        mn: '$7^{2026} \\equiv 1^{506} \\cdot 49 = 49 \\pmod{100}$.',
        en: '$7^{2026} \\equiv 1^{506} \\cdot 49 = 49 \\pmod{100}$.',
      },
    ],
    explanation: {
      ru: 'Тот факт, что $7^4 = 2401 \\equiv 1 \\pmod{100}$, экономит 500 вычислений — классический трюк HMMT (Harvard–MIT Mathematics Tournament).',
      mn: 'Энэ бол Харвард–MIT-ийн математикийн тэмцээний (HMMT) сонгодог арга юм.',
      en: 'Finding $7^4 \\equiv 1 \\pmod{100}$ is a classic Harvard–MIT Math Tournament (HMMT) shortcut.',
    },
    officialUrl: HARVARD_OFFICIAL_LINKS.admissions,
    sourceLabel: 'HMMT / Harvard Math Style',
  },
];

export const HARVARD_ESSAY_PROMPTS: HarvardEssayPrompt[] = [
  {
    id: 'hv-essay-background',
    category: 'essay',
    wordLimit: 150,
    title: {
      ru: 'Личный вклад и происхождение',
      mn: 'Хувь хүний өвөрмөц туршлага',
      en: 'Life Experiences & Contribution',
    },
    prompt: {
      ru: 'Harvard has long recognized the importance of enrolling a diverse student body. How will the life experiences that shape who you are today enable you to contribute to Harvard?',
      mn: 'Harvard has long recognized the importance of enrolling a diverse student body. How will the life experiences that shape who you are today enable you to contribute to Harvard?',
      en: 'Harvard has long recognized the importance of enrolling a diverse student body. How will the life experiences that shape who you are today enable you to contribute to Harvard?',
    },
    admissionsFocus: {
      ru: 'Конкретная история → чему вы научились → как именно вы усилите учебную среду Гарварда (семинары, лаборатории, клубы).',
      mn: 'Бодит түүх → олж авсан сургамж → Харвардын хамт олонд оруулах тодорхой хувь нэмэр.',
      en: 'Show a specific lived moment → reflection → concrete contribution to peers inside and outside class.',
    },
    checklist: [
      { ru: 'Есть конкретная сцена вместо общих фраз «я трудолюбивый».', mn: 'Ерөнхий магтаалаас зайлсхийж бодит үйл явдал бичсэн.', en: 'Opens with a concrete moment rather than generic adjectives.' },
      { ru: 'Объём до 150 слов — каждое предложение несёт смысл.', mn: '150 үгэнд багтсан, илүү үггүй.', en: 'Within 150 words; zero filler.' },
      { ru: 'Показан вклад именно в сообщество (диалог, проект, обмен взглядами).', mn: 'Бусдад өгөх үнэ цэнэ тодорхой.', en: 'Connects personal background to future community impact.' },
    ],
  },
  {
    id: 'hv-essay-intellect',
    category: 'essay',
    wordLimit: 150,
    title: {
      ru: 'Интеллектуальный опыт, изменивший мышление',
      mn: 'Сэтгэлгээг өөрчилсөн оюуны туршлага',
      en: 'Intellectual Experience',
    },
    prompt: {
      ru: 'Briefly describe an intellectual experience that was important to you.',
      mn: 'Briefly describe an intellectual experience that was important to you.',
      en: 'Briefly describe an intellectual experience that was important to you.',
    },
    admissionsFocus: {
      ru: 'Покажите, КАК вы думаете: какой вопрос не давал покоя, где вы ошиблись и как пересмотрели модель.',
      mn: 'Та ХЭРХЭН сэтгэдэгээ харуул: ямар асуулт сонирхол татаж, ямар алдаанаас суралцсанаа бич.',
      en: 'Admissions officers read for how you think: a genuine puzzle, false start, and conceptual shift.',
    },
    checklist: [
      { ru: 'Указана реальная идея, книга, доказательство или эксперимент.', mn: 'Тодорхой ном, теорем эсвэл туршилт дурдсан.', en: 'Names a specific idea, proof, reading, or experiment.' },
      { ru: 'Описан момент пересмотра собственного мнения или ошибки.', mn: 'Өмнөх бодлоо хэрхэн өөрчилсөн нь бий.', en: 'Shows a moment of intellectual revision or surprise.' },
      { ru: 'Тон честный и живой, без заученного «академического пафоса».', mn: 'Чин сэтгэлийн, ойлгомжтой өнгө аястай.', en: 'Authentic voice free of stiff thesaurus phrasing.' },
    ],
  },
  {
    id: 'hv-essay-disagreement',
    category: 'essay',
    wordLimit: 150,
    title: {
      ru: 'Несогласие с другим человеком',
      mn: 'Санал зөрөлдөөн ба харилцан хүндэтгэл',
      en: 'Engaging Across Disagreement',
    },
    prompt: {
      ru: 'Describe a time when you strongly disagreed with someone about an idea or issue. How did you communicate or engage with this person? What did you learn from this experience?',
      mn: 'Describe a time when you strongly disagreed with someone about an idea or issue. How did you communicate or engage with this person? What did you learn from this experience?',
      en: 'Describe a time when you strongly disagreed with someone about an idea or issue. How did you communicate or engage with this person? What did you learn from this experience?',
    },
    admissionsFocus: {
      ru: 'Интеллектуальная скромность, умение слушать без обесценивания оппонента и честный вывод.',
      mn: 'Өрсөлдөгчөө хүндлэн сонсох чадвар, оюуны даруу байдал ба дүгнэлт.',
      en: 'Demonstrate curiosity, steel-manning the other viewpoint, and emotional maturity.',
    },
    checklist: [
      { ru: 'Позиция оппонента изложена уважительно и честно (без карикатуры).', mn: 'Нөгөө талын байр суурийг шударгаар тайлбарласан.', en: 'Represents the other side fairly (no straw man).' },
      { ru: 'Фокус на диалоге, а не на том, как «я всех переспорил».', mn: 'Ялснаа биш, хэрхэн ярилцаж ойлголцсоноо бичсэн.', en: 'Focuses on listening and dialogue rather than “winning.”' },
      { ru: 'Есть конкретный урок, повлиявший на дальнейшие решения.', mn: 'Дараагийн үйлдэлд нөлөөлсөн тодорхой сургамж бий.', en: 'Ends with a concrete takeaway applied afterward.' },
    ],
  },
  {
    id: 'hv-interview-tick',
    category: 'interview',
    title: {
      ru: 'Интервью выпускника: «Расскажите о себе»',
      mn: 'Төгсөгчтэй хийх ярилцлага: Өөрийн тухай',
      en: 'Alumni Interview: “What Makes You Tick?”',
    },
    prompt: {
      ru: 'Tell me about yourself — not what is on your resume, but what genuinely drives your curiosity when nobody is grading you.',
      mn: 'Tell me about yourself — not what is on your resume, but what genuinely drives your curiosity when nobody is grading you.',
      en: 'Tell me about yourself — not what is on your resume, but what genuinely drives your curiosity when nobody is grading you.',
    },
    admissionsFocus: {
      ru: '2–3 минуты живого рассказа: свяжите 2–3 необычных интереса единой нитью любопытства.',
      mn: '2–3 минутын амьд яриа: 2–3 сонирхлоо нэг гол шугамаар холбо.',
      en: 'Aim for a 90–120 second story connecting genuine curiosity across 2–3 threads.',
    },
    checklist: [
      { ru: 'Ответ не дублирует сухой список оценок и олимпиад.', mn: 'Дүн, шагналын жагсаалтыг давтаагүй.', en: 'Avoids reciting a dry GPA/awards resume.' },
      { ru: 'Звучит как живой разговор с любопытным наставником.', mn: 'Амьд, сонирхолтой яриа шиг сонсогдоно.', en: 'Conversational tone with natural pacing.' },
      { ru: 'Оставляет «крючок» для следующего вопроса интервьюера.', mn: 'Дараагийн асуулт өдөөх сонирхолтой санаа үлдээсэн.', en: 'Leaves an intriguing thread for follow-up questions.' },
    ],
  },
  {
    id: 'hv-interview-roommate',
    category: 'interview',
    title: {
      ru: 'Интервью: вопрос о соседе по комнате',
      mn: 'Ярилцлага: Өрөөний хамтрагчийн асуулт',
      en: 'Interview: Future Roommate & Community',
    },
    prompt: {
      ru: 'What are three things your future freshman roommate should know about living and working around you?',
      mn: 'What are three things your future freshman roommate should know about living and working around you?',
      en: 'What are three things your future freshman roommate should know about living and working around you?',
    },
    admissionsFocus: {
      ru: 'Честность, чувство юмора, самосознание и готовность к совместной жизни в общежитии Harvard Yard.',
      mn: 'Үнэнч зан, хошин мэдрэмж, өөрийгөө таньсан байдал.',
      en: 'Honesty, self-awareness, and warmth matter far more than perfection.',
    },
    checklist: [
      { ru: 'Включена одна реальная лёгкая слабость/привычка (не клише).', mn: 'Нэг бодит жижиг дутагдал/зуршлаа шударгаар хэлсэн.', en: 'Includes one authentic quirk or habit.' },
      { ru: 'Показан способ поддержки друзей в трудные недели сессии.', mn: 'Хамт олныг дэмжих зан чанар харагддаг.', en: 'Shows how you support peers under stress.' },
      { ru: 'Кратко и конкретно — без «я перфекционист».', mn: 'Тодорхой, энгийн бөгөөд үнэмшилтэй.', en: 'Specific and genuine—zero “I’m a perfectionist” clichés.' },
    ],
  },
];

export function evaluateHarvardAnswer(
  task: HarvardExamTask,
  rawInput: string
): { isCorrect: boolean; normalizedExpected: string } {
  const cleaned = rawInput.trim().replace(',', '.').replace(/\s+/g, '');
  if (!cleaned) {
    return { isCorrect: false, normalizedExpected: task.expectedAnswer };
  }
  if (task.answerType === 'choice') {
    return {
      isCorrect: cleaned === task.expectedAnswer,
      normalizedExpected: task.expectedAnswer,
    };
  }
  const userNum = Number(cleaned);
  const expectedNum = Number(task.expectedAnswer.replace(',', '.'));
  const tol = task.numericTolerance ?? 0.001;
  if (!Number.isFinite(userNum) || !Number.isFinite(expectedNum)) {
    return {
      isCorrect: cleaned.toLowerCase() === task.expectedAnswer.toLowerCase(),
      normalizedExpected: task.expectedAnswer,
    };
  }
  return {
    isCorrect: Math.abs(userNum - expectedNum) <= tol,
    normalizedExpected: task.expectedAnswer,
  };
}

export function estimateSatReadiness(
  solvedCount: number,
  wrongCount: number,
  totalTasks: number
): { estimatedSat: number; bandLabel: LocalizedHarvardText; percentSolved: number } {
  const attempts = solvedCount + wrongCount;
  const accuracy = attempts > 0 ? solvedCount / attempts : 0;
  const coverage = totalTasks > 0 ? solvedCount / totalTasks : 0;
  // Conservative realistic projection anchored to the 400–1600 SAT scale
  const projected =
    attempts === 0
      ? 1000
      : Math.round(980 + accuracy * 460 + coverage * 160);
  const estimatedSat = Math.max(400, Math.min(1600, Math.round(projected / 10) * 10));

  let bandLabel: LocalizedHarvardText;
  if (estimatedSat >= 1520) {
    bandLabel = {
      ru: 'Уровень Harvard Middle 50% (1520+)',
      mn: 'Харвардын өрсөлдөхүйц түвшин (1520+)',
      en: 'Harvard Middle-50% Target (1520+)',
    };
  } else if (estimatedSat >= 1420) {
    bandLabel = {
      ru: 'Сильный академический уровень (1420+)',
      mn: 'Хүчирхэг академик түвшин (1420+)',
      en: 'Strong Competitive Band (1420+)',
    };
  } else if (estimatedSat >= 1250) {
    bandLabel = {
      ru: 'Растущая база — продолжайте практику',
      mn: 'Өсөж буй суурь — дадлагаа үргэлжлүүл',
      en: 'Building Momentum — Keep Drilling',
    };
  } else {
    bandLabel = {
      ru: 'Стартовый уровень диагностики',
      mn: 'Анхан шатны оношилгоо',
      en: 'Diagnostic Baseline',
    };
  }

  return {
    estimatedSat,
    bandLabel,
    percentSolved: Math.round(coverage * 100),
  };
}
