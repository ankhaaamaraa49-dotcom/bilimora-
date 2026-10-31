export type Language = 'ru' | 'mn';

export interface Translations {
  // Brand & Author
  brandTitle: string;
  brandAuthor: string;
  brandTagline: string;
  authorLabel: string;
  authorSignature: string;

  // Navigation
  navDiscoveries: string;
  navCategories: string;
  navSubjects: string;
  navAiTeacher: string;
  navGenerator: string;
  navFeatures: string;
  navAbout: string;
  navSearch: string;
  navCamera: string;
  navQuiz: string;
  navBookmarks: string;
  navLogin: string;
  navLogout: string;
  navAdmin: string;
  navUpgrade: string;
  navSchoolPpts: string;
  remainingQuota: string;

  // Hero Section
  heroTopBadge: string;
  heroTitleMain: string;
  heroTitleHighlight: string;
  heroSubtitle: string;
  heroCtaStart: string;
  heroCtaTeacher: string;
  heroBadgeDiscoveries: string;
  heroBadgeCategories: string;
  heroBadgeAssistant: string;
  heroTabGlobe: string;
  heroTabAi: string;
  heroInteractiveBadge: string;
  heroGlobeTitle: string;
  heroGlobeDesc: string;
  heroAiPlaceholder: string;
  heroAiSend: string;
  heroAiTip: string;

  // Discoveries Section
  discoveriesTitle: string;
  discoveriesSubtitle: string;
  discoveriesSearchPlaceholder: string;
  discoveriesAllEras: string;
  discoveriesAncient: string;
  discoveriesMiddle: string;
  discoveriesModern: string;
  discoveriesContemporary: string;
  discoveriesDetailsBtn: string;
  discoveriesDiscussAiBtn: string;
  discoveriesFound: string;

  // Categories Section
  categoriesTitle: string;
  categoriesSubtitle: string;
  categoriesViewAll: string;

  // Subjects Section
  subjectsTitle: string;
  subjectsSubtitle: string;
  subjectsLessonsCount: string;
  subjectsStartLesson: string;

  // AI Teacher
  teacherTitle: string;
  teacherSubtitle: string;
  teacherAuthorBadge: string;
  teacherDeepReasoning: string;
  teacherDeepReasoningDesc: string;
  teacherStyleSimple: string;
  teacherStyleAcademic: string;
  teacherStyleDeep: string;
  teacherInputPlaceholder: string;
  teacherSendBtn: string;
  teacherQuickPrompt1: string;
  teacherQuickPrompt2: string;
  teacherQuickPrompt3: string;
  teacherQuickPrompt4: string;
  teacherQuickPrompt5: string;
  teacherExportNote: string;
  teacherCopy: string;
  teacherCopied: string;
  teacherListen: string;
  teacherClear: string;
  teacherModeTeacher: string;
  teacherModeSocrates: string;
  teacherModeExam: string;
  teacherModeAnalogy: string;
  teacherModeFormula: string;

  // Material Generator
  genTitle: string;
  genSubtitle: string;
  genTopicPlaceholder: string;
  genFormatPpt: string;
  genFormatLesson: string;
  genFormatTest: string;
  genFormatSummary: string;
  genFormatCards: string;
  genAudienceSchool: string;
  genAudienceStudent: string;
  genAudienceGeneral: string;
  genCreateBtn: string;
  genCreating: string;
  genDownloadPptx: string;

  // Footer & About
  footerAboutPlatform: string;
  footerRights: string;
  footerCreatedBy: string;
  aboutTitle: string;
  aboutSubtitle: string;
  aboutAuthorBio: string;
  aboutClose: string;

  // Mascot & Assistant
  mascotName: string;
  mascotGreeting: string;
  mascotAskMe: string;
  mascotQuote: string;
}

export const translations: Record<Language, Translations> = {
  ru: {
    brandTitle: 'Энциклопедия знаний',
    brandAuthor: 'автор: Амаржаргал',
    brandTagline: 'Создано Амаржаргалом · 700+ открытий · ИИ-наставник',
    authorLabel: 'Создатель и разработчик платформы: Амаржаргал',
    authorSignature: 'Платформа разработана и обучена Амаржаргалом',

    navDiscoveries: 'Открытия',
    navCategories: 'Категории',
    navSubjects: 'Предметы',
    navAiTeacher: 'Репетитор',
    navGenerator: 'Генератор',
    navFeatures: 'Возможности',
    navAbout: 'О проекте',
    navSearch: 'Поиск',
    navCamera: 'Фото-решатель',
    navQuiz: 'Викторина',
    navBookmarks: 'Закладки',
    navLogin: 'Войти',
    navLogout: 'Выйти',
    navAdmin: 'Администратор',
    navUpgrade: 'Тарифы',
    navSchoolPpts: 'Школьные презентации',
    remainingQuota: 'Запросов осталось',

    heroTopBadge: 'Создано Амаржаргалом · Интеллектуальная система знаний нового поколения',
    heroTitleMain: 'Энциклопедия',
    heroTitleHighlight: 'знаний и открытий',
    heroSubtitle: 'Интерактивная энциклопедия фундаментальных наук, 700 мировых открытий и сверхточный ИИ-наставник. Разработано Амаржаргалом для глубокого и вдохновляющего изучения науки.',
    heroCtaStart: 'Начать изучение',
    heroCtaTeacher: 'Репетитор 24/7',
    heroBadgeDiscoveries: '700+ научных открытий',
    heroBadgeCategories: '12 категорий знаний',
    heroBadgeAssistant: 'Помощник в учёбе 24/7',
    heroTabGlobe: '3D Интерактив',
    heroTabAi: 'ИИ-Наставник',
    heroInteractiveBadge: 'Интерактивная 3D-модель',
    heroGlobeTitle: 'Исследуйте мир науки в 3D',
    heroGlobeDesc: 'Вращайте глобус и открывайте научные центры мира, колыбели величайших теорий и географию человеческого гения.',
    heroAiPlaceholder: 'Задайте любой вопрос по физике, математике или науке...',
    heroAiSend: 'Спросить',
    heroAiTip: 'ИИ Архи обучен Амаржаргалом: математический вывод KaTeX, олимпиадные разборы и пошаговые доказательства.',

    discoveriesTitle: '700 величайших открытий науки',
    discoveriesSubtitle: 'Хроника человеческого разума от первых орудий труда и колеса до квантовых компьютеров и редактирования генома CRISPR.',
    discoveriesSearchPlaceholder: 'Поиск открытия, учёного, года или области...',
    discoveriesAllEras: 'Все эпохи',
    discoveriesAncient: 'Древний мир',
    discoveriesMiddle: 'Средневековье & Возрождение',
    discoveriesModern: 'Новое время',
    discoveriesContemporary: 'Современность',
    discoveriesDetailsBtn: 'Подробнее',
    discoveriesDiscussAiBtn: 'Разобрать с ИИ',
    discoveriesFound: 'Найдено открытий',

    categoriesTitle: 'Категории и направления',
    categoriesSubtitle: 'Систематизированный охват всех фундаментальных областей естествознания и технологий.',
    categoriesViewAll: 'Все темы категории',

    subjectsTitle: 'Академические предметы',
    subjectsSubtitle: '2 280 структурированных уроков по 18 фундаментальным школьным и университетским дисциплинам.',
    subjectsLessonsCount: 'уроков',
    subjectsStartLesson: 'Открыть уроки',

    teacherTitle: 'ИИ-Наставник Архи',
    teacherSubtitle: 'Персональный ментор с глубоким математическим аппаратом KaTeX, алгоритмами Сократа и решением сложных задач.',
    teacherAuthorBadge: 'Обучен создателем платформы Амаржаргалом',
    teacherDeepReasoning: '🧠 Глубокое рассуждение (Chain-of-Thought)',
    teacherDeepReasoningDesc: 'Пошаговый математический вывод формул, строгие доказательства и анализ контрпримеров',
    teacherStyleSimple: 'Просто (для школьника)',
    teacherStyleAcademic: 'Академический (университет)',
    teacherStyleDeep: 'Углублённый (исследование)',
    teacherInputPlaceholder: 'Задайте вопрос, введите формулу или задачу для разбора...',
    teacherSendBtn: 'Отправить',
    teacherQuickPrompt1: 'Реши квадратное уравнение 2x² + 5x - 3 = 0',
    teacherQuickPrompt2: 'Выведи законы движения Ньютона и пределы их применимости',
    teacherQuickPrompt3: 'Объясни общую теорию относительности Эйнштейна',
    teacherQuickPrompt4: 'Уравни реакцию горения метана CH₄ + O₂',
    teacherQuickPrompt5: 'Кто создал и разработал эту платформу?',
    teacherExportNote: 'Скачать конспект (.md)',
    teacherCopy: 'Копировать',
    teacherCopied: 'Скопировано!',
    teacherListen: 'Озвучить',
    teacherClear: 'Очистить чат',
    teacherModeTeacher: 'Учитель',
    teacherModeSocrates: 'Метод Сократа',
    teacherModeExam: 'Экзаменатор',
    teacherModeAnalogy: 'Через аналогии',
    teacherModeFormula: 'Вывод формул',

    genTitle: 'Интеллектуальный конструктор материалов',
    genSubtitle: 'Мгновенное создание академических школьных презентаций (.pptx), тестов, конспектов и карточек.',
    genTopicPlaceholder: 'Например: Законы термодинамики, Строение атома Бора, Фотосинтез...',
    genFormatPpt: 'Школьная презентация (.pptx)',
    genFormatLesson: 'Структурированный конспект урока',
    genFormatTest: 'Тест с ответами и пояснениями',
    genFormatSummary: 'Краткая шпаргалка',
    genFormatCards: 'Обучающие флэш-карточки',
    genAudienceSchool: 'Для школьников (5-11 класс)',
    genAudienceStudent: 'Для студентов вузов',
    genAudienceGeneral: 'Для широкой аудитории',
    genCreateBtn: 'Сгенерировать материал',
    genCreating: 'Формирование академического материала...',
    genDownloadPptx: 'Скачать в PowerPoint (.pptx)',

    footerAboutPlatform: 'Ведущая интерактивная образовательная система. Разработана Амаржаргалом для школьников, студентов и исследователей по всему миру.',
    footerRights: 'Все права защищены.',
    footerCreatedBy: 'Автор и разработчик платформы: Амаржаргал',
    aboutTitle: 'О платформе «Энциклопедия знаний»',
    aboutSubtitle: 'Научно-просветительский портал нового поколения с каталогом 700 величайших открытий и ИИ-наставником.',
    aboutAuthorBio: 'Создатель и архитектор платформы: Амаржаргал. Платформа создана с целью предоставить глубокие, систематизированные знания мирового уровня каждому любознательному человеку.',
    aboutClose: 'Закрыть',

    mascotName: 'Сова Архи',
    mascotGreeting: 'Привет! Я Архи — умный ИИ-помощник платформы. Меня создал и обучил Амаржаргал.',
    mascotAskMe: 'Спроси меня о науке!',
    mascotQuote: '«Знание — это единственное богатство, которое растёт, когда им делишься».',
  },
  mn: {
    brandTitle: 'Мэдлэгийн нэвтэрхий толь',
    brandAuthor: 'зохиогч: Амаржаргал',
    brandTagline: 'Амаржаргалын бүтээл · 700+ нээлт · Хиймэл оюун багш',
    authorLabel: 'Платформыг үүсгэн байгуулагч ба хөгжүүлэгч: Амаржаргал',
    authorSignature: 'Энэхүү системийг Амаржаргал зохион бүтээж, хиймэл оюуныг сургасан',

    navDiscoveries: 'Нээлтүүд',
    navCategories: 'Ангилал',
    navSubjects: 'Хичээлүүд',
    navAiTeacher: 'Ухаалаг багш',
    navGenerator: 'Илтгэл бэлтгэгч',
    navFeatures: 'Боломжууд',
    navAbout: 'Төслийн тухай',
    navSearch: 'Хайлт',
    navCamera: 'Зургаар бодох',
    navQuiz: 'Викторина',
    navBookmarks: 'Тэмдэглэл',
    navLogin: 'Нэвтрэх',
    navLogout: 'Гарах',
    navAdmin: 'Админ',
    navUpgrade: 'Тариф',
    navSchoolPpts: 'Сургуулийн илтгэлүүд',
    remainingQuota: 'Үлдсэн асуулт',

    heroTopBadge: 'Амаржаргалын бүтээл · Шинэ үеийн ухаалаг боловсролын систем',
    heroTitleMain: 'Мэдлэг ба',
    heroTitleHighlight: 'Шинжлэх ухааны нээлтүүд',
    heroSubtitle: 'Хүн төрөлхтний 700 агуу нээлт, их дээд сургуулийн суурь хичээлүүд болон KaTeX томьёо батлагч супер хиймэл оюун багш. Шинжлэх ухааныг гүнзгий сурахад зориулж Амаржаргал бүтээв.',
    heroCtaStart: 'Суралцаж эхлэх',
    heroCtaTeacher: 'Ухаалаг багш 24/7',
    heroBadgeDiscoveries: '700+ шинжлэх ухааны нээлт',
    heroBadgeCategories: '12 салбар шинжлэх ухаан',
    heroBadgeAssistant: 'Сургалтын туслах 24/7',
    heroTabGlobe: '3D Интерактив',
    heroTabAi: 'Хиймэл оюун багш',
    heroInteractiveBadge: 'Интерактив 3D Дэлхийн загвар',
    heroGlobeTitle: 'Шинжлэх ухааны ертөнцийг 3D-ээр судлаарай',
    heroGlobeDesc: 'Дэлхийн бөмбөрцгийг эргүүлж шинжлэх ухааны өлгий нутгууд, түүхэн нээлтүүд болон суут сэтгэгчдийн өлгий нутгаар аялаарай.',
    heroAiPlaceholder: 'Физик, математик, химийн дурын асуултаа монголоор асуугаарай...',
    heroAiSend: 'Асуух',
    heroAiTip: 'Архи хиймэл оюуныг Амаржаргал сургасан: KaTeX томьёоны баталгаа, олимпиад бодлогын алхамчилсан бодолт.',

    discoveriesTitle: 'Хүн төрөлхтний 700 агуу нээлт',
    discoveriesSubtitle: 'Эртний багаж зэвсэг, галаас эхлээд квант компьютер, CRISPR генийн инженерчлэл хүртэлх оюун ухааны түүхэн товчоон.',
    discoveriesSearchPlaceholder: 'Нээлт, эрдэмтэн, он цаг эсвэл салбараар хайх...',
    discoveriesAllEras: 'Бүх цаг үе',
    discoveriesAncient: 'Эртний үе',
    discoveriesMiddle: 'Дундад зуун & Сэргэн мандалт',
    discoveriesModern: 'Шинэ үе',
    discoveriesContemporary: 'Орчин үе',
    discoveriesDetailsBtn: 'Дэлгэрэнгүй',
    discoveriesDiscussAiBtn: 'Багштай ярилцах',
    discoveriesFound: 'Олдсон нээлтүүд',

    categoriesTitle: 'Шинжлэх ухааны чиглэлүүд',
    categoriesSubtitle: 'Байгалийн болон техникийн шинжлэх ухааны суурь салбаруудын нэгдсэн систем.',
    categoriesViewAll: 'Салбарын бүх сэдэв',

    subjectsTitle: 'Сургалтын үндсэн хичээлүүд',
    subjectsSubtitle: 'Сургууль, их сургуулийн 18 үндсэн хичээлийн 2 280 бүтэцчилсэн сэдэв ба лекцүүд.',
    subjectsLessonsCount: 'хичээл',
    subjectsStartLesson: 'Хичээл үзэх',

    teacherTitle: 'Архи Хиймэл Оюун Багш',
    teacherSubtitle: 'KaTeX математик загварчлал, Сократын арга зүй, олимпиад бодлого бодох супер оюун ухаан.',
    teacherAuthorBadge: 'Үүсгэн байгуулагч Амаржаргалын тусгай сургалттай загвар',
    teacherDeepReasoning: '🧠 Гүнзгий эргэцүүлэл (Chain-of-Thought)',
    teacherDeepReasoningDesc: 'Томьёоны алхам бүрийн математик баталгаа, эсрэг жишээ болон хязгаарын нөхцөлүүд',
    teacherStyleSimple: 'Энгийн (Сургуулийн сурагчдад)',
    teacherStyleAcademic: 'Академик (Оюутан, багш нарт)',
    teacherStyleDeep: 'Судалгааны (Гүнзгий шинжилгээ)',
    teacherInputPlaceholder: 'Бодлого, томьёо эсвэл ойлгохгүй байгаа сэдвээ энд бичнэ үү...',
    teacherSendBtn: 'Илгээх',
    teacherQuickPrompt1: '2x² + 5x - 3 = 0 квадрат тэгшитгэлийг дискриминант ашиглан бодож өгөөч',
    teacherQuickPrompt2: 'Ньютоны хөдөлгөөний 3 хуулийг томьёо ба жишээгээр тайлбарлаж өгөөч',
    teacherQuickPrompt3: 'Эйнштейний харьцангуйн ерөнхий онолыг энгийнээр ойлгуулж өгөөч',
    teacherQuickPrompt4: 'CH₄ + O₂ метан шатах урвалын тэгшитгэлийг тэнцүүлж өгөөч',
    teacherQuickPrompt5: 'Энэ системийг хэн бүтээж хөгжүүлсэн бэ?',
    teacherExportNote: 'Тэмдэглэл татаж авах (.md)',
    teacherCopy: 'Хуулах',
    teacherCopied: 'Хуулагдлаа!',
    teacherListen: 'Сонсох',
    teacherClear: 'Чатыг цэвэрлэх',
    teacherModeTeacher: 'Багш',
    teacherModeSocrates: 'Сократын арга',
    teacherModeExam: 'Шалгагч',
    teacherModeAnalogy: 'Зүйрлэлээр',
    teacherModeFormula: 'Томьёо батлах',

    genTitle: 'Ухаалаг хичээл & Илтгэл бэлтгэгч',
    genSubtitle: 'Сургуулийн PowerPoint (.pptx) илтгэл, сорил тест, хичээлийн төлөвлөгөөг секундэд бэлтгэнэ.',
    genTopicPlaceholder: 'Жишээ нь: Термодинамикийн хуулиуд, Борын атомын загвар, Фотосинтез...',
    genFormatPpt: 'Сургуулийн илтгэл (.pptx)',
    genFormatLesson: 'Бүтэцчилсэн хичээлийн хөтөлбөр',
    genFormatTest: 'Зөв хариулттай тест, сорил',
    genFormatSummary: 'Хураангуй тэмдэглэл',
    genFormatCards: 'Сургалтын карт (Flashcards)',
    genAudienceSchool: 'ЕБС-ийн сурагчдад (5-12 анги)',
    genAudienceStudent: 'Их дээд сургуулийн оюутнуудад',
    genAudienceGeneral: 'Бүх нийтэд зориулсан',
    genCreateBtn: 'Материал үүсгэх',
    genCreating: 'Сургалтын материалыг боловсруулж байна...',
    genDownloadPptx: 'PowerPoint (.pptx) татах',

    footerAboutPlatform: 'Дэлхийн жишигт нийцсэн цахим сургалтын систем. Дэлхий даяарх сурагч, оюутан залууст зориулж Амаржаргал хөгжүүлэв.',
    footerRights: 'Бүх эрх хуулиар хамгаалагдсан.',
    footerCreatedBy: 'Платформыг үүсгэн байгуулагч, зохион бүтээгч: Амаржаргал',
    aboutTitle: '«Мэдлэгийн нэвтэрхий толь» төслийн тухай',
    aboutSubtitle: 'Хүн төрөлхтний 700 агуу нээлт, суурь хичээлүүд ба Архи хиймэл оюун багш бүхий шинэ эрин үеийн платформ.',
    aboutAuthorBio: 'Платформын ерөнхий архитектор ба бүтээгч: Амаржаргал. Хүн бүрт хүртээмжтэй, дээд зэргийн чанартай шинжлэх ухааны мэдлэг олгох зорилготой бүтээв.',
    aboutClose: 'Хаах',

    mascotName: 'Архи шар шувуу',
    mascotGreeting: 'Сайн байна уу! Би бол системийн ухаалаг туслах Архи байна. Намайг Амаржаргал сургаж бүтээсэн.',
    mascotAskMe: 'Шинжлэх ухааны талаар асуугаарай!',
    mascotQuote: '«Эрдэм мэдлэг бол бусадтай хуваалцах тусам улам арвиждаг цорын ганц баялаг мөн».',
  },
};
