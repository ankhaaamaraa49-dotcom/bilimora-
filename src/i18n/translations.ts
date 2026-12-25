export type Language = 'ru' | 'mn' | 'en';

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

    heroTopBadge: 'Амаржаргал · Бесплатно на RU, MN и EN',
    heroTitleMain: 'Учебная платформа',
    heroTitleHighlight: 'и энциклопедия наук',
    heroSubtitle: 'Открытый проект по математике, физике, химии и другим наукам. Разбирайте темы по шагам, проводите опыты в 3D-лаборатории и готовьте учебные материалы.',
    heroCtaStart: 'Открыть предметы',
    heroCtaTeacher: 'Задать вопрос',
    heroBadgeDiscoveries: '700+ научных открытий',
    heroBadgeCategories: '12 дисциплин',
    heroBadgeAssistant: 'Разбор задач по шагам',
    heroTabGlobe: '3D Глобус',
    heroTabAi: 'Репетитор',
    heroInteractiveBadge: 'Интерактивная карта',
    heroGlobeTitle: 'Карта научных открытий',
    heroGlobeDesc: 'Вращайте глобус, чтобы найти ключевые научные центры и открытия по регионам мира.',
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

    heroTopBadge: 'Амаржаргал · Үнэгүй, RU / MN / EN',
    heroTitleMain: 'Сургалтын платформ',
    heroTitleHighlight: 'ба нэвтэрхий толь',
    heroSubtitle: 'Математик, физик, хими болон бусад шинжлэх ухааныг ойлгомжтойгоор сурах нээлттэй орчин. Сэдвээ алхам алхмаар ойлгож, 3D туршилт хийж, хичээлийн материал бэлтгээрэй.',
    heroCtaStart: 'Хичээл үзэх',
    heroCtaTeacher: 'Асуулт асуух',
    heroBadgeDiscoveries: '700+ шинжлэх ухааны нээлт',
    heroBadgeCategories: '12 салбар',
    heroBadgeAssistant: 'Алхамчилсан тайлбар',
    heroTabGlobe: '3D Дэлхий',
    heroTabAi: 'Багш',
    heroInteractiveBadge: 'Интерактив газрын зураг',
    heroGlobeTitle: 'Шинжлэх ухааны нээлтийн зураг',
    heroGlobeDesc: 'Бөмбөрцгийг эргүүлж дэлхийн шинжлэх ухааны төвүүд болон гол нээлтүүдийг хараарай.',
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
  en: {
    brandTitle: 'Encyclopedia of Knowledge',
    brandAuthor: 'by Amarjargal',
    brandTagline: 'Created by Amarjargal · 700+ discoveries · AI mentor',
    authorLabel: 'Platform creator & architect: Amarjargal',
    authorSignature: 'Platform designed and trained by Amarjargal',

    navDiscoveries: 'Discoveries',
    navCategories: 'Categories',
    navSubjects: 'Subjects',
    navAiTeacher: 'AI Mentor',
    navGenerator: 'Generator',
    navFeatures: 'Features',
    navAbout: 'About',
    navSearch: 'Search',
    navCamera: 'Photo Solver',
    navQuiz: 'Quiz',
    navBookmarks: 'Bookmarks',
    navLogin: 'Sign in',
    navLogout: 'Sign out',
    navAdmin: 'Admin',
    navUpgrade: 'Plans',
    navSchoolPpts: 'School Presentations',
    remainingQuota: 'Requests left',

    heroTopBadge: 'Amarjargal · Free in RU, MN, and EN',
    heroTitleMain: 'Study workspace',
    heroTitleHighlight: '& science encyclopedia',
    heroSubtitle: 'An open platform for math, physics, chemistry, and more. Work through hard topics step by step, run 3D lab experiments, and prepare study presentations.',
    heroCtaStart: 'Browse subjects',
    heroCtaTeacher: 'Ask a question',
    heroBadgeDiscoveries: '700+ scientific discoveries',
    heroBadgeCategories: '12 disciplines',
    heroBadgeAssistant: 'Step-by-step explanations',
    heroTabGlobe: '3D Globe',
    heroTabAi: 'Tutor',
    heroInteractiveBadge: 'Interactive map',
    heroGlobeTitle: 'Map of scientific discoveries',
    heroGlobeDesc: 'Rotate the globe to explore major research hubs and discoveries across the world.',
    heroAiPlaceholder: 'Ask any question in physics, math, or science...',
    heroAiSend: 'Ask',
    heroAiTip: 'Archi AI is trained by Amarjargal: KaTeX math derivations, olympiad breakdowns, and step-by-step proofs.',

    discoveriesTitle: '700 Greatest Scientific Discoveries',
    discoveriesSubtitle: 'A chronicle of human thought from the earliest tools and the wheel to quantum computers and CRISPR gene editing.',
    discoveriesSearchPlaceholder: 'Search discovery, scientist, year, or field...',
    discoveriesAllEras: 'All eras',
    discoveriesAncient: 'Ancient world',
    discoveriesMiddle: 'Middle Ages & Renaissance',
    discoveriesModern: 'Modern era',
    discoveriesContemporary: 'Contemporary',
    discoveriesDetailsBtn: 'Details',
    discoveriesDiscussAiBtn: 'Discuss with AI',
    discoveriesFound: 'Discoveries found',

    categoriesTitle: 'Categories & Fields',
    categoriesSubtitle: 'A structured overview across every fundamental branch of science and technology.',
    categoriesViewAll: 'View all topics',

    subjectsTitle: 'Academic Subjects',
    subjectsSubtitle: '2,280 structured lessons across 18 foundational school and university disciplines.',
    subjectsLessonsCount: 'lessons',
    subjectsStartLesson: 'Open lessons',

    teacherTitle: 'Archi AI Mentor',
    teacherSubtitle: 'Personal mentor with KaTeX math rendering, Socratic dialogue, and rigorous problem solving.',
    teacherAuthorBadge: 'Trained by platform creator Amarjargal',
    teacherDeepReasoning: '🧠 Deep Reasoning (Chain-of-Thought)',
    teacherDeepReasoningDesc: 'Step-by-step derivations, formal proofs, and counterexample analysis',
    teacherStyleSimple: 'Simple (School level)',
    teacherStyleAcademic: 'Academic (University)',
    teacherStyleDeep: 'Deep (Research)',
    teacherInputPlaceholder: 'Ask a question, enter a formula, or paste a problem...',
    teacherSendBtn: 'Send',
    teacherQuickPrompt1: 'Solve the quadratic equation 2x² + 5x - 3 = 0',
    teacherQuickPrompt2: 'Derive Newton’s laws of motion and their limits',
    teacherQuickPrompt3: 'Explain Einstein’s general theory of relativity',
    teacherQuickPrompt4: 'Balance the methane combustion reaction CH₄ + O₂',
    teacherQuickPrompt5: 'Who created and built this platform?',
    teacherExportNote: 'Download notes (.md)',
    teacherCopy: 'Copy',
    teacherCopied: 'Copied!',
    teacherListen: 'Listen',
    teacherClear: 'Clear chat',
    teacherModeTeacher: 'Teacher',
    teacherModeSocrates: 'Socratic',
    teacherModeExam: 'Examiner',
    teacherModeAnalogy: 'Analogy',
    teacherModeFormula: 'Proofs',

    genTitle: 'Smart Study Material Generator',
    genSubtitle: 'Instantly generate academic presentations (.pptx), tests, lesson notes, and flashcards.',
    genTopicPlaceholder: 'For example: Laws of Thermodynamics, Bohr Atomic Model, Photosynthesis...',
    genFormatPpt: 'School presentation (.pptx)',
    genFormatLesson: 'Structured lesson plan',
    genFormatTest: 'Quiz with answers & explanations',
    genFormatSummary: 'Concise cheat sheet',
    genFormatCards: 'Study flashcards',
    genAudienceSchool: 'School students (Grades 5–11)',
    genAudienceStudent: 'University students',
    genAudienceGeneral: 'General audience',
    genCreateBtn: 'Generate material',
    genCreating: 'Building academic material...',
    genDownloadPptx: 'Download PowerPoint (.pptx)',

    footerAboutPlatform: 'Interactive science learning platform created by Amarjargal for students, teachers, and researchers worldwide.',
    footerRights: 'All rights reserved.',
    footerCreatedBy: 'Platform creator & developer: Amarjargal',
    aboutTitle: 'About Encyclopedia of Knowledge',
    aboutSubtitle: 'Next-generation educational portal featuring 700 major discoveries and the Archi AI mentor.',
    aboutAuthorBio: 'Created and architected by Amarjargal to make world-class, structured science education accessible to everyone.',
    aboutClose: 'Close',

    mascotName: 'Archi Owl',
    mascotGreeting: 'Hi! I am Archi, the platform’s smart AI assistant created and trained by Amarjargal.',
    mascotAskMe: 'Ask me about science!',
    mascotQuote: '“Knowledge is the only treasure that grows when shared.”',
  },
};
