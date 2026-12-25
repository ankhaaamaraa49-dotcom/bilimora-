import type { PresentationFontFamily, TemplateId } from '../types.ts';
import type { Language } from './translations.ts';

export type TriText = {
  ru: string;
  mn: string;
  en: string;
};

export function pickTri(text: TriText, lang: Language): string {
  return text[lang] || text.ru;
}

export const SLIDES_TEMPLATE_CATEGORIES_I18N: Record<string, TriText> = {
  all: { ru: 'Все шаблоны', mn: 'Бүх загвар', en: 'All Templates' },
  space: { ru: 'Космос & Астрономия', mn: 'Сансар & Одон орон', en: 'Space & Astronomy' },
  ai: { ru: 'ИИ & Технологии', mn: 'ХИ & Технологи', en: 'AI & Technology' },
  science: { ru: 'Физика & Химия', mn: 'Физик & Хими', en: 'Physics & Chemistry' },
  biology: { ru: 'Биология & Медицина', mn: 'Биологи & Анагаах ухаан', en: 'Biology & Medicine' },
  history: { ru: 'История & Общество', mn: 'Түүх & Нийгэм', en: 'History & Society' },
  business: { ru: 'Бизнес & Питч-дек', mn: 'Бизнес & Питч-дек', en: 'Business & Pitch Deck' },
  ecology: { ru: 'Экология & Климат', mn: 'Экологи & Уур амьсгал', en: 'Ecology & Climate' },
};

export const SLIDE_THEMES_I18N: Record<
  TemplateId,
  { name: TriText; styleDescription?: TriText }
> = {
  'theme-dark': {
    name: {
      ru: '🌟 Тёмный Графит',
      mn: '🌟 Хар Бал чулуу',
      en: '🌟 Dark Graphite',
    },
    styleDescription: {
      ru: 'Графитовый стиль с неоновой типографикой и ключевыми фактами',
      mn: 'Неон хэв маяг, гол баримт бүхий хар бал чулуун загвар',
      en: 'Graphite aesthetic with neon typography and highlight callouts',
    },
  },
  'theme-bento': {
    name: {
      ru: '🍱 Модульная Бенто-Сетка',
      mn: '🍱 Модуль Бенто-Тор',
      en: '🍱 Modular Bento Grid',
    },
    styleDescription: {
      ru: 'Модульная сетка информационных блоков со стеклянными карточками',
      mn: 'Шилэн картууд бүхий модуль мэдээллийн тор',
      en: 'Modular card hierarchy with crisp glassmorphic surfaces',
    },
  },
  'theme-ivory': {
    name: {
      ru: '🏛️ Слоновая Кость',
      mn: '🏛️ Зааны Яс',
      en: '🏛️ Classical Ivory',
    },
    styleDescription: {
      ru: 'Светлый академический стандарт с сапфировыми маркерами',
      mn: 'Индранил өнгөтэй цайвар академик стандарт',
      en: 'Light editorial academic look with sapphire markers',
    },
  },
  'theme-biotech': {
    name: {
      ru: '🌿 Изумрудный Биотех',
      mn: '🌿 Маргад Биотех',
      en: '🌿 Emerald Biotech',
    },
    styleDescription: {
      ru: 'Природная палитра для биологии, экологии и медицины',
      mn: 'Биологи, экологи, анагаах ухаанд зориулсан байгалийн өнгө',
      en: 'Organic natural palette built for biology, climate, and medicine',
    },
  },
  'theme-cyber': {
    name: {
      ru: '⚡ Квантум & Технологии',
      mn: '⚡ Квант & Технологи',
      en: '⚡ Quantum & Tech',
    },
    styleDescription: {
      ru: 'Глубокий космический стиль для физики, кода и микроэлектроники',
      mn: 'Физик, код, микроэлектроникт зориулсан футуристик загвар',
      en: 'Deep cosmic look tailored for physics, computing, and engineering',
    },
  },
  'theme-academic': {
    name: {
      ru: '🔬 Академический Чистый',
      mn: '🔬 Цэвэр Академик',
      en: '🔬 Academic Clean',
    },
    styleDescription: {
      ru: 'Строгая швейцарская университетская типографика',
      mn: 'Швейцарь их сургуулийн цэгцтэй хэв маяг',
      en: 'Strict Swiss university typography and high-contrast clarity',
    },
  },
  'theme-nova': {
    name: {
      ru: '🌌 Неоновая Nova (Presenton)',
      mn: '🌌 Неон Nova (Presenton)',
      en: '🌌 Neon Nova (Presenton)',
    },
    styleDescription: {
      ru: 'Футуристический стиль с неоновыми градиентами для технологий и физики',
      mn: 'Технологи, физикт зориулсан неон градиент футуристик загвар',
      en: 'Futuristic cyan gradients for frontier science and tech decks',
    },
  },
  'theme-momentum': {
    name: {
      ru: '🚀 Моментум & Бизнес (Presenton)',
      mn: '🚀 Моментум & Бизнес (Presenton)',
      en: '🚀 Momentum Business (Presenton)',
    },
    styleDescription: {
      ru: 'Энергичный премиальный стиль для стратегии, науки и проектов',
      mn: 'Стратеги, шинжлэх ухаан, төслүүдэд зориулсан эрч хүчтэй загвар',
      en: 'High-clarity cobalt theme for strategy, startups, and keynotes',
    },
  },
  'theme-verdant': {
    name: {
      ru: '🍃 Изумрудный Вердант (Presenton)',
      mn: '🍃 Маргад Вердант (Presenton)',
      en: '🍃 Emerald Verdant (Presenton)',
    },
    styleDescription: {
      ru: 'Органический эко-стиль с мягкой зеленой палитрой для биологии',
      mn: 'Биологид зориулсан зөөлөн ногоон өнгөтэй эко загвар',
      en: 'Soft botanical green theme for life sciences and sustainability',
    },
  },
  'theme-dynamic': {
    name: {
      ru: '🔥 Динамичный Уголь (Presenton)',
      mn: '🔥 Динамик Нүүрс (Presenton)',
      en: '🔥 Dynamic Charcoal (Presenton)',
    },
    styleDescription: {
      ru: 'Контрастный темный стиль с теплыми янтарными акцентами',
      mn: 'Дулаан хуван шар өргөлттэй тод бараан загвар',
      en: 'High-contrast obsidian theme with warm amber accents',
    },
  },
  'theme-pulse': {
    name: {
      ru: '🩺 Клинический Пульс (Presenton)',
      mn: '🩺 Клиник Пульс (Presenton)',
      en: '🩺 Clinical Pulse (Presenton)',
    },
    styleDescription: {
      ru: 'Кристально чистый стиль для медицины и лабораторных исследований',
      mn: 'Анагаах ухаан, лабораторийн судалгаанд зориулсан цэвэр загвар',
      en: 'Crystal-clean clinical palette for healthcare and research',
    },
  },
  'theme-executive': {
    name: {
      ru: '👑 Лидерский Аметист (Presenton)',
      mn: '👑 Удирдагч Нил Ягаан (Presenton)',
      en: '👑 Executive Amethyst (Presenton)',
    },
    styleDescription: {
      ru: 'Статусный стиль с королевскими аметистовыми и лавандовыми акцентами',
      mn: 'Нил ягаан, лаванда өргөлттэй өндөр зэрэглэлийн загвар',
      en: 'Executive palette with royal amethyst and lavender highlights',
    },
  },
  'neuroslide-dark': {
    name: { ru: '🌟 Тёмный Графит', mn: '🌟 Хар Бал чулуу', en: '🌟 Dark Graphite' },
    styleDescription: {
      ru: 'Графитовый стиль с неоновой типографикой и ключевыми фактами',
      mn: 'Неон хэв маяг, гол баримт бүхий хар бал чулуун загвар',
      en: 'Graphite aesthetic with neon typography and highlight callouts',
    },
  },
  'neuroslide-bento': {
    name: { ru: '🍱 Модульная Бенто-Сетка', mn: '🍱 Модуль Бенто-Тор', en: '🍱 Modular Bento Grid' },
    styleDescription: {
      ru: 'Модульная сетка информационных блоков со стеклянными карточками',
      mn: 'Шилэн картууд бүхий модуль мэдээллийн тор',
      en: 'Modular card hierarchy with crisp glassmorphic surfaces',
    },
  },
  'neuroslide-ivory': {
    name: { ru: '🏛️ Слоновая Кость', mn: '🏛️ Зааны Яс', en: '🏛️ Classical Ivory' },
    styleDescription: {
      ru: 'Светлый академический стандарт с сапфировыми маркерами',
      mn: 'Индранил өнгөтэй цайвар академик стандарт',
      en: 'Light editorial academic look with sapphire markers',
    },
  },
  'neuroslide-biotech': {
    name: { ru: '🌿 Изумрудный Биотех', mn: '🌿 Маргад Биотех', en: '🌿 Emerald Biotech' },
    styleDescription: {
      ru: 'Природная палитра для биологии, экологии и медицины',
      mn: 'Биологи, экологи, анагаах ухаанд зориулсан байгалийн өнгө',
      en: 'Organic natural palette built for biology, climate, and medicine',
    },
  },
  'neuroslide-cyber': {
    name: { ru: '⚡ Квантум & Технологии', mn: '⚡ Квант & Технологи', en: '⚡ Quantum & Tech' },
    styleDescription: {
      ru: 'Глубокий космический стиль для физики, кода и микроэлектроники',
      mn: 'Физик, код, микроэлектроникт зориулсан футуристик загвар',
      en: 'Deep cosmic look tailored for physics, computing, and engineering',
    },
  },
  'neuroslide-academic': {
    name: { ru: '🔬 Академический Чистый', mn: '🔬 Цэвэр Академик', en: '🔬 Academic Clean' },
    styleDescription: {
      ru: 'Строгая швейцарская университетская типографика',
      mn: 'Швейцарь их сургуулийн цэгцтэй хэв маяг',
      en: 'Strict Swiss university typography and high-contrast clarity',
    },
  },
  'business-graphic': { name: { ru: 'Business Graphic', mn: 'Business Graphic', en: 'Business Graphic' } },
  'bento-ui': { name: { ru: 'Bento UI', mn: 'Bento UI', en: 'Bento UI' } },
  'black-fold': { name: { ru: 'Black Fold', mn: 'Black Fold', en: 'Black Fold' } },
  'premium-research': { name: { ru: 'Premium Research', mn: 'Premium Research', en: 'Premium Research' } },
  'rainbow-gradient': { name: { ru: 'Rainbow Gradient', mn: 'Rainbow Gradient', en: 'Rainbow Gradient' } },
  'electric-red-blue': { name: { ru: 'Electric Red-Blue', mn: 'Electric Red-Blue', en: 'Electric Red-Blue' } },
  'monochrome': { name: { ru: 'Monochrome', mn: 'Monochrome', en: 'Monochrome' } },
  'bold-banner': { name: { ru: 'Bold Banner', mn: 'Bold Banner', en: 'Bold Banner' } },
  'electric-blue': { name: { ru: 'Electric Blue', mn: 'Electric Blue', en: 'Electric Blue' } },
  'architectural': { name: { ru: 'Architectural', mn: 'Architectural', en: 'Architectural' } },
};

export const PRESENTATION_FONTS_I18N: Record<
  PresentationFontFamily,
  { badge: TriText; description: TriText }
> = {
  montserrat: {
    badge: { ru: 'Современный Премиум', mn: 'Орчин үеийн Премиум', en: 'Modern Premium' },
    description: {
      ru: 'Выразительный геометрический заголовок с высокой читаемостью тезисов. Идеален для докладов, науки и бизнес-питчей.',
      mn: 'Уншигдах чадвар өндөртэй геометрийн гарчиг. Илтгэл, шинжлэх ухаан, бизнес питч хийхэд тохиромжтой.',
      en: 'Expressive geometric headings with crisp body legibility. Ideal for keynotes, science, and pitch decks.',
    },
  },
  playfair: {
    badge: { ru: 'Академическая Антиква', mn: 'Академик Антиква', en: 'Academic Serif' },
    description: {
      ru: 'Классическая благородная антиква с элегантными засечками. Идеальна для истории, литературы, медицины и гуманитарных наук.',
      mn: 'Сонгодог дэгжин сериф үсэг. Түүх, уран зохиол, анагаах ухаан, хүмүүнлэгийн шинжлэх ухаанд төгс тохирно.',
      en: 'Classical editorial serif pairing suited for history, literature, medicine, and the humanities.',
    },
  },
  space: {
    badge: { ru: 'Динамичный TED-Стиль', mn: 'Динамик TED Хэв маяг', en: 'Dynamic TED Style' },
    description: {
      ru: 'Плотный акцидентный заголовок с сильным ритмом для выступлений, питч-деков, технологий и космоса.',
      mn: 'Тайзны илтгэл, питч-дек, технологи, сансар судлалд зориулсан хүчирхэг хэмнэлтэй гарчиг.',
      en: 'Punchy condensed headlines built for live talks, pitch decks, frontier tech, and space topics.',
    },
  },
  jetbrains: {
    badge: { ru: 'Инженерия & Код', mn: 'Инженерчлэл & Код', en: 'Engineering & Code' },
    description: {
      ru: 'Инженерный моноширинный акцент с табличными цифрами для программирования, математики и системного анализа.',
      mn: 'Програмчлал, математик, системийн шинжилгээнд зориулсан инженерийн моно өргөнтэй хэв маяг.',
      en: 'Engineering monospace accents with tabular numerals for code, mathematics, and systems.',
    },
  },
  jakarta: {
    badge: { ru: 'Швейцарский Стандарт', mn: 'Швейцарь Стандарт', en: 'Swiss Standard' },
    description: {
      ru: 'Сбалансированный неогротеск международного уровня с безупречной кириллицей и лёгким восприятием.',
      mn: 'Кирилл үсгийг төгс дэмждэг олон улсын түвшний тэнцвэртэй цэвэр фонт.',
      en: 'Balanced neo-grotesque pairing with crisp Cyrillic/Latin rhythm and effortless readability.',
    },
  },
  inter: {
    badge: { ru: 'Чистый Интерфейсный', mn: 'Цэвэр Интерфэйс', en: 'Clean UI Sans' },
    description: {
      ru: 'Нейтральный высокочитаемый гротеск для аналитических докладов, таблиц и учебных карточек.',
      mn: 'Аналитик илтгэл, хүснэгт, сургалтын картанд зориулсан өндөр уншигдацтай цэвэр фонт.',
      en: 'Neutral, highly legible sans-serif built for analytical decks, data tables, and study cards.',
    },
  },
};

export const STYLE_PRESETS_I18N: Array<{
  id: string;
  label: TriText;
  desc: TriText;
}> = [
  {
    id: 'Академический',
    label: { ru: 'Академический', mn: 'Академик', en: 'Academic' },
    desc: {
      ru: 'Доказательства, термины, формулы и источники',
      mn: 'Баталгаа, нэр томьёо, томьёо ба эх сурвалж',
      en: 'Proofs, terminology, formulas, and citations',
    },
  },
  {
    id: 'TED-выступление',
    label: { ru: 'TED-выступление', mn: 'TED Илтгэл', en: 'TED Talk' },
    desc: {
      ru: 'Живой нарратив, сильные метафоры и сторителлинг',
      mn: 'Амьд хүүрнэл, хүчтэй зүйрлэл ба сторителлинг',
      en: 'Vivid narrative, strong metaphors, and storytelling',
    },
  },
  {
    id: 'Стартап и Питч-дек',
    label: { ru: 'Стартап / Питч-дек', mn: 'Стартап / Питч-дек', en: 'Startup / Pitch Deck' },
    desc: {
      ru: 'Проблема, решение, цифры рынка и выводы',
      mn: 'Асуудал, шийдэл, зах зээлийн тоо ба дүгнэлт',
      en: 'Problem, solution, market sizing, and outcomes',
    },
  },
  {
    id: 'Урок для школы',
    label: { ru: 'Школьный урок', mn: 'Сургуулийн хичээл', en: 'School Lesson' },
    desc: {
      ru: 'Понятные аналогии, наглядные этапы и вопросы',
      mn: 'Ойлгомжтой зүйрлэл, тодорхой үе шат, асуултууд',
      en: 'Clear analogies, visual stages, and check questions',
    },
  },
  {
    id: 'Научный отчёт',
    label: { ru: 'Научный отчёт', mn: 'Шинжлэх ухааны тайлан', en: 'Research Report' },
    desc: {
      ru: 'Методология, графики, сравнения и выводы',
      mn: 'Арга зүй, график, харьцуулалт ба дүгнэлт',
      en: 'Methodology, charts, comparisons, and findings',
    },
  },
];

export const LAYOUT_LABELS_I18N: Record<
  string,
  { label: TriText; desc: TriText; optionLabel: TriText }
> = {
  'hero-split': {
    label: { ru: 'Главный фокус', mn: 'Үндсэн фокус', en: 'Hero Focus' },
    desc: { ru: 'Текст и крупное фото', mn: 'Текст ба том зураг', en: 'Text & hero image' },
    optionLabel: { ru: 'Hero Split (Текст + Фото)', mn: 'Hero Split (Текст + Зураг)', en: 'Hero Split (Text + Visual)' },
  },
  'bento-grid': {
    label: { ru: 'Модульная сетка', mn: 'Модуль тор', en: 'Bento Grid' },
    desc: { ru: 'Модульные карточки', mn: 'Модуль картууд', en: 'Modular feature cards' },
    optionLabel: { ru: 'Bento Grid (Сетка карточек)', mn: 'Bento Grid (Картын тор)', en: 'Bento Grid (Card Matrix)' },
  },
  'stat-highlight': {
    label: { ru: 'Ключевая метрика', mn: 'Гол үзүүлэлт', en: 'Key Metric' },
    desc: { ru: 'Крупная цифра + тезисы', mn: 'Том тоо + гол санаа', en: 'Hero figure + key points' },
    optionLabel: { ru: 'Stat Highlight (Крупная метрика)', mn: 'Stat Highlight (Том үзүүлэлт)', en: 'Stat Highlight (Key Figure)' },
  },
  'metric-cards': {
    label: { ru: 'Ключевая метрика', mn: 'Гол үзүүлэлт', en: 'Key Metric' },
    desc: { ru: 'Крупная цифра + тезисы', mn: 'Том тоо + гол санаа', en: 'Hero figure + key points' },
    optionLabel: { ru: 'Metric Cards (Метрики)', mn: 'Metric Cards (Үзүүлэлт)', en: 'Metric Cards (KPIs)' },
  },
  'data-chart': {
    label: { ru: 'Визуализация данных', mn: 'Өгөгдлийн график', en: 'Data Visualization' },
    desc: { ru: 'Столбчатый / линейный', mn: 'Баганан / шугаман', en: 'Bar or line chart' },
    optionLabel: { ru: 'Data Chart (График / Диаграмма)', mn: 'Data Chart (График / Диаграмм)', en: 'Data Chart (Bar / Line)' },
  },
  'comparison-table': {
    label: { ru: 'Сравнительный анализ', mn: 'Харьцуулсан шинжилгээ', en: 'Comparison Analysis' },
    desc: { ru: 'Две колонки «До / После»', mn: '«Өмнө / Дараа» хоёр багана', en: 'Two columns: Before / After' },
    optionLabel: { ru: 'Comparison (Сравнение)', mn: 'Comparison (Харьцуулалт)', en: 'Comparison (Side-by-Side)' },
  },
  'timeline-roadmap': {
    label: { ru: 'Хронология этапов', mn: 'Үе шатын дараалал', en: 'Timeline Roadmap' },
    desc: { ru: 'Дорожная карта этапов', mn: 'Үе шатын замын зураглал', en: 'Chronological milestones' },
    optionLabel: { ru: 'Timeline (Хронология этапов)', mn: 'Timeline (Үе шат)', en: 'Timeline (Roadmap)' },
  },
  'chronicle-step': {
    label: { ru: 'Хронология этапов', mn: 'Үе шатын дараалал', en: 'Timeline Step' },
    desc: { ru: 'Дорожная карта этапов', mn: 'Үе шатын зураглал', en: 'Milestone progression' },
    optionLabel: { ru: 'Chronicle Step (Этап)', mn: 'Chronicle Step (Алхам)', en: 'Chronicle Step (Stage)' },
  },
  'key-concept': {
    label: { ru: 'Ключевой принцип', mn: 'Гол зарчим', en: 'Key Principle' },
    desc: { ru: 'Формула / цитата', mn: 'Томьёо / эшлэл', en: 'Formula or quote spotlight' },
    optionLabel: { ru: 'Key Concept (Формула / Тезис)', mn: 'Key Concept (Томьёо / Зарчим)', en: 'Key Concept (Formula / Thesis)' },
  },
};

export interface TemplateCatalogTranslation {
  title: TriText;
  subtitle: TriText;
  categoryLabel: TriText;
  badge: TriText;
  templateStyleName: TriText;
  audience: TriText;
  goal: TriText;
  prompt: TriText;
  tags: { ru: string[]; mn: string[]; en: string[] };
  previewOutline: Array<{ title: TriText; description: TriText }>;
}

export const TEMPLATES_CATALOG_I18N: Record<string, TemplateCatalogTranslation> = {
  'bilimora-overview': {
    title: {
      ru: 'Bilimora: Платформа для учёбы и научных проектов',
      mn: 'Bilimora: Сургалт ба шинжлэх ухааны төслийн платформ',
      en: 'Bilimora: Platform for Science Learning & Projects',
    },
    subtitle: {
      ru: 'Презентация о самом сайте: 3D-обсерватория, научная доска, лаборатория и студия слайдов',
      mn: 'Сайтын өөрийн танилцуулга: 3D ажиглалтын төв, самбар, лаборатори ба слайд студи',
      en: 'Deck about the site itself: 3D observatory, whiteboard, virtual lab, and slide studio',
    },
    categoryLabel: {
      ru: 'О проекте',
      mn: 'Төслийн тухай',
      en: 'About Bilimora',
    },
    badge: {
      ru: 'Интерфейс сайта',
      mn: 'Сайтын интерфэйс',
      en: 'Site UI Visuals',
    },
    templateStyleName: SLIDE_THEMES_I18N['theme-ivory'].name,
    audience: {
      ru: 'Жюри конкурса «Шаг в будущее», ученики, преподаватели',
      mn: 'Тэмцээний шүүгчид, сурагчид, багш нар',
      en: 'Competition judges, students, and educators',
    },
    goal: {
      ru: 'Показать реальные возможности и интерфейс Bilimora с иллюстрациями экранов платформы',
      mn: 'Bilimora-ийн бодит боломж ба интерфэйсийг дэлгэцийн зурагтайгаар харуулах',
      en: 'Showcase real Bilimora features with curated visuals of the site interface',
    },
    prompt: {
      ru: 'Создай честную и наглядную презентацию о самой платформе Bilimora для защиты проекта на конкурсе «Шаг в будущее»: главная 3D-обсерватория, интерактивная научная доска с проверкой решений, 3D-лаборатория физики и химии, 18 предметов на 3 языках (RU/MN/EN), студия презентаций с экспортом в HTML и PDF и дальнейший план развития. Используй скриншоты интерфейса сайта.',
      mn: 'Bilimora платформын өөрийн тухай ойлгомжтой, бодит танилцуулга бүтээ: 3D ажиглалтын төв, бодлого шалгах шинжлэх ухааны самбар, физик ба химийн 3D лаборатори, 3 хэлээрх 18 хичээл (RU/MN/EN), HTML/PDF экспорттой слайд студи ба цаашдын хөгжлийн төлөвлөгөө. Сайтын интерфэйсийн зургуудыг ашигла.',
      en: 'Create a clear, honest presentation about the Bilimora platform itself: main 3D observatory, interactive scientific whiteboard with solution checking, 3D physics and chemistry lab, 18 subjects in 3 languages (RU/MN/EN), presentation studio with HTML/PDF export, and future roadmap. Use visuals of the site interface.',
    },
    tags: {
      ru: ['Bilimora', 'О проекте', 'Интерфейс', 'Шаг в будущее', 'Доска', '3D-лаборатория'],
      mn: ['Bilimora', 'Төсөл', 'Интерфэйс', 'Самбар', '3D лаборатори'],
      en: ['Bilimora', 'About', 'UI Visuals', 'Whiteboard', '3D Lab'],
    },
    previewOutline: [
      {
        title: {
          ru: 'Bilimora: Среда для понимания науки',
          mn: 'Bilimora: Шинжлэх ухааныг ойлгох орчин',
          en: 'Bilimora: A Workspace for Understanding Science',
        },
        description: {
          ru: 'Обложка с главным экраном платформы и 3D-обсерваторией',
          mn: 'Үндсэн дэлгэц ба 3D ажиглалтын төвтэй нүүр слайд',
          en: 'Cover featuring the main screen and 3D observatory',
        },
      },
      {
        title: {
          ru: '18 предметов и атлас открытий на 3 языках',
          mn: '3 хэлээрх 18 хичээл ба нээлтийн атлас',
          en: '18 Subjects & Discovery Atlas in 3 Languages',
        },
        description: {
          ru: 'Русский, монгольский и английский языки в единой открытой энциклопедии',
          mn: 'Орос, монгол, англи хэлээрх нээлттэй нэвтэрхий толь',
          en: 'Russian, Mongolian, and English inside one open encyclopedia',
        },
      },
      {
        title: {
          ru: 'Научная доска и проверка попыток решения',
          mn: 'Шинжлэх ухааны самбар ба шийдлийн шалгалт',
          en: 'Scientific Whiteboard & Solution Checker',
        },
        description: {
          ru: 'Векторы, графики, формулы, до 6 вкладок и разбор ошибок по шагам',
          mn: 'Вектор, график, томьёо, 6 хүртэлх хуудас ба алхамчилсан шалгалт',
          en: 'Vectors, graphs, formulas, up to 6 tabs, and step-by-step checks',
        },
      },
      {
        title: {
          ru: '3D-лаборатория физики и химии',
          mn: 'Физик ба химийн 3D лаборатори',
          en: '3D Physics & Chemistry Laboratory',
        },
        description: {
          ru: 'Интерактивные модели атомов, орбиталей и параметров экспериментов',
          mn: 'Атом, орбиталь болон туршилтын интерактив 3D загвар',
          en: 'Interactive atomic orbitals and experiment parameters',
        },
      },
      {
        title: {
          ru: 'Студия презентаций и экспорт в HTML/PDF',
          mn: 'Танилцуулгын студи ба HTML/PDF экспорт',
          en: 'Presentation Studio & HTML/PDF Export',
        },
        description: {
          ru: '7 макетов слайдов, заметки спикера, KaTeX-формулы и готовый экспорт',
          mn: '7 слайд зохион байгуулалт, илтгэгчийн тэмдэглэл, KaTeX томьёо',
          en: '7 slide layouts, speaker notes, KaTeX formulas, and export',
        },
      },
      {
        title: {
          ru: 'Архитектура и дальнейший план развития',
          mn: 'Архитектур ба цаашдын хөгжлийн төлөвлөгөө',
          en: 'Architecture & Future Roadmap',
        },
        description: {
          ru: 'Честный статус продукта и переход к полноценной исследовательской среде',
          mn: 'Бүтээгдэхүүний бодит төлөв ба цаашдын судалгааны орчин',
          en: 'Current product scope and path toward a full research workspace',
        },
      },
    ],
  },
  'mars-colonization': {
    title: {
      ru: 'Миссия на Марс: Технологии и вызовы колонизации',
      mn: 'Ангараг руу нисэх нь: Колоничлолын технологи ба сорилт',
      en: 'Mission to Mars: Colonization Tech & Challenges',
    },
    subtitle: {
      ru: 'От марсоходов Curiosity и Perseverance к первой обитаемой марсианской базе',
      mn: 'Curiosity ба Perseverance марсоходуудаас анхны хүн амьдрах бааз хүртэл',
      en: 'From Curiosity & Perseverance rovers to humanity’s first crewed Martian base',
    },
    categoryLabel: SLIDES_TEMPLATE_CATEGORIES_I18N.space,
    badge: { ru: '🔥 Хит', mn: '🔥 Шилдэг', en: '🔥 Popular' },
    templateStyleName: SLIDE_THEMES_I18N['theme-dark'].name,
    audience: {
      ru: 'Школьники, студенты, жюри научных конкурсов',
      mn: 'Сурагчид, оюутнууд, шинжлэх ухааны шүүгчид',
      en: 'High schoolers, university students, science competition judges',
    },
    goal: {
      ru: 'Проанализировать инженерные вызовы межпланетных перелетов и жизнеобеспечения на Красной планете',
      mn: 'Гараг хоорондын нислэг ба Улаан гараг дээр амьдралыг дэмжих инженерийн сорилтуудыг шинжлэх',
      en: 'Analyze interplanetary flight engineering and life-support architecture on the Red Planet',
    },
    prompt: {
      ru: 'Полный аналитический обзор миссий на Марс: история исследования аппаратами СССР и NASA, роверы Curiosity и Perseverance, технология посадки «Небесный кран», добыча кислорода из атмосферы Марса экспериментом MOXIE, проект корабля Starship, вызовы радиации, марсианской пыли и концепция постоянной колонии.',
      mn: 'Ангараг гарагийн даалгавруудын иж бүрэн шинжилгээ: ЗХУ ба NASA-гийн судалгааны түүх, Curiosity ба Perseverance роверууд, Sky Crane газардах технологи, MOXIE туршилтаар хүчилтөрөгч гарган авах, Starship хөлгийн төсөл, цацраг ба тоосны сорилтууд, байнгын колонийн концепц.',
      en: 'Comprehensive analytical overview of Mars missions: Soviet & NASA exploration history, Curiosity and Perseverance rovers, Sky Crane landing system, MOXIE oxygen production from Martian CO₂, Starship architecture, radiation and dust hazards, and permanent habitat blueprints.',
    },
    tags: {
      ru: ['Марс', 'SpaceX', 'Астрономия', 'NASA', 'Starship', 'Колонизация'],
      mn: ['Ангараг', 'SpaceX', 'Одон орон', 'NASA', 'Starship', 'Колоничлол'],
      en: ['Mars', 'SpaceX', 'Astronomy', 'NASA', 'Starship', 'Colonization'],
    },
    previewOutline: [
      {
        title: { ru: 'Марс: Следующий рубеж человечества', mn: 'Ангараг: Хүн төрөлхтний дараагийн хязгаар', en: 'Mars: Humanity’s Next Frontier' },
        description: { ru: 'Заглавный слайд: почему Марс и хронология исследовательских миссий', mn: 'Нүүр слайд: яагаад Ангараг болон судалгааны он тоолол', en: 'Title slide: why Mars matters and milestone exploration timeline' },
      },
      {
        title: { ru: 'Условия на планете: Атмосфера и гравитация', mn: 'Гарагийн нөхцөл: Агаар мандал ба таталцал', en: 'Planetary Conditions: Atmosphere & Gravity' },
        description: { ru: 'Ключевые данные: давление 0.6% от земного, температура от -140°C до +20°C', mn: 'Гол өгөгдөл: даралт Дэлхийн 0.6%, температур -140°C-аас +20°C', en: 'Key metrics: 0.6% Earth atmospheric pressure and temperatures from -140°C to +20°C' },
      },
      {
        title: { ru: 'Роботизированная разведка: Глаза и уши человечества', mn: 'Робот тагнуул: Хүн төрөлхтний нүд ба чих', en: 'Robotic Scouts: Curiosity & Perseverance' },
        description: { ru: 'Открытия Curiosity и Perseverance: следы древней воды и органики', mn: 'Curiosity ба Perseverance-ийн нээлтүүд: эртний ус ба органик ул мөр', en: 'Rover discoveries: ancient river deltas and organic carbon traces' },
      },
      {
        title: { ru: 'Технологический прорыв: Эксперимент MOXIE', mn: 'Технологийн дэвшил: MOXIE туршилт', en: 'Breakthrough: The MOXIE Oxygen Experiment' },
        description: { ru: 'Преобразование марсианского CO₂ в чистый кислород прямо на планете', mn: 'Ангарагийн CO₂-ыг гараг дээр шууд цэвэр хүчилтөрөгч болгох нь', en: 'Converting Martian CO₂ directly into breathable oxygen on-site' },
      },
      {
        title: { ru: 'Транспортная архитектура: Starship и дозаправка на орбите', mn: 'Тээврийн архитектур: Starship ба тойрог замын цэнэглэлт', en: 'Transit Architecture: Starship & Orbital Refueling' },
        description: { ru: 'Как метан и жидкий кислород сделают перелеты регулярными', mn: 'Метан ба шингэн хүчилтөрөгч хэрхэн тогтмол нислэгийг боломжтой болгох вэ', en: 'How liquid methane & oxygen enable repeatable heavy interplanetary transit' },
      },
      {
        title: { ru: 'Главные опасности: Радиация, гипогравитация и пыль', mn: 'Гол аюул: Цацраг, бага таталцал ба тоос', en: 'Core Hazards: Radiation, Microgravity & Dust' },
        description: { ru: 'Инженерные решения защиты экипажа: лавовые трубки и экранирование водой', mn: 'Багийн хамгаалалт: лавын хоолой ба усан хамгаалалт', en: 'Engineering crew shielding using lava tubes and water-wall barriers' },
      },
      {
        title: { ru: 'Энергетика и сельское хозяйство базы', mn: 'Баазын эрчим хүч ба хөдөө аж ахуй', en: 'Base Power & Closed-Loop Agriculture' },
        description: { ru: 'Компактные ядерные реакторы Kilopower и аэропонные фермы в куполах', mn: 'Kilopower авсаархан цөмийн реактор ба бөмбөгөр дэх аэропоник ферм', en: 'Compact Kilopower fission reactors and domed aeroponic greenhouses' },
      },
      {
        title: { ru: 'Дорожная карта: Когда первый человек ступит на Марс', mn: 'Замын зураглал: Анхны хүн Ангарагт хөл тавих нь', en: 'Roadmap: The First Crewed Footsteps' },
        description: { ru: 'Хронология шагов на 2026–2040 годы и значение для цивилизации', mn: '2026–2040 оны алхмуудын дараалал ба иргэншлийн ач холбогдол', en: '2026–2040 mission milestones and long-term significance for civilization' },
      },
    ],
  },

  'ai-revolution': {
    title: {
      ru: 'Искусственный Интеллект и Трансформация Профессий',
      mn: 'Хиймэл Оюун ба Мэргэжлүүдийн Хувьсал',
      en: 'Artificial Intelligence & The Future of Work',
    },
    subtitle: {
      ru: 'Как нейросети и генеративные модели меняют образование, работу и творчество',
      mn: 'Нейрон сүлжээ ба үүсгэгч загварууд боловсрол, ажил, бүтээлч байдлыг хэрхэн өөрчилж байна вэ',
      en: 'How neural networks and generative models transform learning, work, and creativity',
    },
    categoryLabel: SLIDES_TEMPLATE_CATEGORIES_I18N.ai,
    badge: { ru: '⚡ Популярный', mn: '⚡ Эрэлттэй', en: '⚡ Trending' },
    templateStyleName: SLIDE_THEMES_I18N['theme-cyber'].name,
    audience: {
      ru: 'Старшеклассники, студенты, преподаватели и специалисты',
      mn: 'Ахлах ангийн сурагчид, оюутнууд, багш нар ба мэргэжилтнүүд',
      en: 'Students, educators, founders, and industry professionals',
    },
    goal: {
      ru: 'Объяснить принципы больших языковых моделей и показать, какие навыки станут решающими в эпоху ИИ',
      mn: 'Том хэлний загваруудын зарчмыг тайлбарлаж, ХИ-ийн эринд ямар ур чадвар шийдвэрлэх болохыг харуулах',
      en: 'Explain large language model foundations and highlight decisive human skills in the AI era',
    },
    prompt: {
      ru: 'Комплексный доклад про генеративный искусственный интеллект: архитектура Transformer, механизм Attention, обучение с подкреплением (RLHF), влияние ИИ на медицину, программирование и науку, этические дилеммы копирайта и галлюцинаций, а также карта ключевых навыков будущего (Human-in-the-loop).',
      mn: 'Үүсгэгч хиймэл оюуны иж бүрэн илтгэл: Transformer архитектур, Attention механизм, RLHF сургалт, анагаах ухаан ба програмчлалд үзүүлэх нөлөө, ёс зүй ба хийсвэрлэл, ирээдүйн гол ур чадварууд (Human-in-the-loop).',
      en: 'Comprehensive briefing on generative AI: Transformer architecture, Self-Attention, RLHF alignment, breakthroughs in medicine and software engineering, ethics of hallucinations and copyright, and the Human-in-the-Loop skills map.',
    },
    tags: {
      ru: ['ИИ', 'Нейросети', 'Будущее', 'Трансформеры', 'Профессии', 'Технологии'],
      mn: ['ХИ', 'Нейрон сүлжээ', 'Ирээдүй', 'Трансформер', 'Мэргэжил', 'Технологи'],
      en: ['AI', 'Neural Nets', 'Future', 'Transformers', 'Careers', 'Tech'],
    },
    previewOutline: [
      {
        title: { ru: 'Эпоха Генеративного Интеллекта', mn: 'Үүсгэгч Оюуны Эрин', en: 'The Age of Generative Intelligence' },
        description: { ru: 'Переход от узкого машинного обучения к универсальным мультимодальным агентам', mn: 'Явцуу машин сургалтаас түгээмэл мультимодаль агент руу шилжих нь', en: 'Shift from narrow classifiers to versatile multimodal agents' },
      },
      {
        title: { ru: 'Как думает нейросеть: Архитектура Transformer', mn: 'Нейрон сүлжээ хэрхэн сэтгэдэг вэ: Transformer', en: 'Inside the Model: Transformer Architecture' },
        description: { ru: 'Механизм внимания (Self-Attention) и предсказание следующего токена', mn: 'Анхаарлын механизм (Self-Attention) ба дараагийн токен таамаглал', en: 'Self-Attention weights and next-token probability modeling' },
      },
      {
        title: { ru: 'ИИ в реальных отраслях: Прорывы за 3 года', mn: 'Салбарууд дахь ХИ: 3 жилийн үсрэлт', en: 'Real-World Impact: Three Years of Breakthroughs' },
        description: { ru: 'Биоинформатика (свёртывание белков), программирование, медицина и наука', mn: 'Уургийн нугалалт, програмчлал, эм бүтээх ба автоматжуулалт', en: 'Protein folding, software synthesis, drug discovery, and automation' },
      },
      {
        title: { ru: 'Трансформация рынка труда', mn: 'Хөдөлмөрийн зах зээлийн өөрчлөлт', en: 'Labor Market Transformation' },
        description: { ru: 'Исследования MIT и Stanford: рост продуктивности на 40% и новые роли', mn: 'MIT, Stanford-ийн судалгаа: бүтээмж 40% өсөж шинэ ажлууд төрөх нь', en: 'MIT & Stanford studies: 40% productivity lift and emerging AI roles' },
      },
      {
        title: { ru: 'Этика, галлюцинации и авторское право', mn: 'Ёс зүй, хийсвэрлэл ба зохиогчийн эрх', en: 'Ethics, Hallucinations & Attribution' },
        description: { ru: 'Почему ИИ ошибается и как проверять факты через Search Grounding', mn: 'ХИ яагаад алддаг ба Search Grounding-аар баримт хэрхэн шалгах вэ', en: 'Why models hallucinate and how verification grounding mitigates risk' },
      },
      {
        title: { ru: 'AGI и сверхразум: Реальность или фантастика?', mn: 'AGI ба хэт оюун: Бодит уу эсвэл зөгнөл үү?', en: 'AGI & Superintelligence: Timeline Perspectives' },
        description: { ru: 'Мнения ведущих исследователей (Хинтон, Лекун, Хассабис)', mn: 'Эрдэмтдийн байр суурь (Хинтон, Лекун, Хассабис)', en: 'Debating timelines across Hinton, LeCun, and Hassabis' },
      },
      {
        title: { ru: 'Навыки победителей в эпоху ИИ', mn: 'ХИ-ийн эрин дэх ялагчийн ур чадвар', en: 'Winning Human Skills in the AI Era' },
        description: { ru: 'Критическое мышление, системный промптинг, эмпатия и кросс-дисциплинарность', mn: 'Шүүмжлэлт сэтгэлгээ, системтэй промпт, харилцааны мэдрэмж', en: 'Critical reasoning, systems thinking, empathy, and cross-domain craft' },
      },
      {
        title: { ru: 'Симбиоз человека и машины', mn: 'Хүн ба машины симбиоз', en: 'Human–Machine Symbiosis' },
        description: { ru: 'ИИ не заменит человека — человек с ИИ усилит свои возможности многократно', mn: 'ХИ хүнийг орлохгүй — ХИ ашигладаг хүн чадвараа олон дахин өсгөнө', en: 'AI augments judgment: practitioners fluent with tools outpace everyone else' },
      },
    ],
  },

  'quantum-physics': {
    title: {
      ru: 'Квантовая Физика: От парадоксов к квантовым компьютерам',
      mn: 'Квантын Физик: Парадоксоос Квантын Компьютер Хүртэл',
      en: 'Quantum Physics: From Paradoxes to Quantum Computers',
    },
    subtitle: {
      ru: 'Суперпозиция, квантовая запутанность и квантовый скачок вычислений',
      mn: 'Суперпозици, квантын сүлэлдээ ба тооцооллын квантын үсрэлт',
      en: 'Superposition, entanglement, and the exponential leap in computing',
    },
    categoryLabel: SLIDES_TEMPLATE_CATEGORIES_I18N.science,
    badge: { ru: '🔬 Академический', mn: '🔬 Академик', en: '🔬 Academic' },
    templateStyleName: SLIDE_THEMES_I18N['theme-dark'].name,
    audience: {
      ru: 'Студенты физмата, олимпиадники, любители фундаментальной науки',
      mn: 'Физик-математикийн оюутнууд, олимпиадын оролцогчид, шинжлэх ухаан сонирхогчид',
      en: 'STEM students, Olympiad competitors, fundamental science enthusiasts',
    },
    goal: {
      ru: 'Понятно и наглядно объяснить ключевые принципы квантовой механики и их практическое применение в кубитах',
      mn: 'Квантын механикийн гол зарчим ба кубит дахь бодит хэрэглээг ойлгомжтой тайлбарлах',
      en: 'Visually explain core quantum mechanics principles and their realization in qubits',
    },
    prompt: {
      ru: 'Глубокая презентация по квантовой физике: эксперимент с двумя щелями и корпускулярно-волновой дуализм, кот Шрёдингера и принцип неопределенности Гейзенберга, квантовая запутанность («жуткое дальнодействие» Эйнштейна), нобелевские эксперименты Аспекта и Клаузера, устройство кубитов в сверхпроводящих квантовых процессорах IBM и Google.',
      mn: 'Квантын физикийн гүнзгий илтгэл: хоёр завсрын туршилт ба бөөм-долгионы хоёрдмол шинж, Шрёдингерийн муур, Гейзенбергийн тодорхойгүйн зарчим, квантын сүлэлдээ, Нобелийн туршилтууд, IBM ба Google-ийн хэт дамжуулагч кубитууд.',
      en: 'In-depth quantum physics deck: double-slit wave-particle duality, Schrödinger’s cat and Heisenberg uncertainty, Bell entanglement and 2022 Nobel experiments, and superconducting qubits in modern quantum processors.',
    },
    tags: {
      ru: ['Квантовая физика', 'Кубиты', 'Шрёдингер', 'Эйнштейн', 'Физика', 'Процессоры'],
      mn: ['Квантын физик', 'Кубит', 'Шрёдингер', 'Эйнштейн', 'Физик', 'Процессор'],
      en: ['Quantum', 'Qubits', 'Schrödinger', 'Einstein', 'Physics', 'Processors'],
    },
    previewOutline: [
      {
        title: { ru: 'Квантовый мир: За пределами здравого смысла', mn: 'Квантын ертөнц: Ердийн ойлголтоос гадна', en: 'The Quantum Realm: Beyond Classical Intuition' },
        description: { ru: 'Введение в микромир, где законы классической физики перестают действовать', mn: 'Сонгодог физик үйлчлэхээ больдог бичил ертөнцийн танилцуулга', en: 'Entering the microscopic scale where classical determinism breaks down' },
      },
      {
        title: { ru: 'Эксперимент с двумя щелями: Роль наблюдателя', mn: 'Хоёр завсрын туршилт: Ажиглагчийн үүрэг', en: 'Double-Slit Experiment: Role of Measurement' },
        description: { ru: 'Корпускулярно-волновой дуализм и крушение классического детерминизма', mn: 'Бөөм-долгионы хоёрдмол шинж ба интерференцийн зураг', en: 'Wave-particle duality and interference disappearance under observation' },
      },
      {
        title: { ru: 'Суперпозиция: Кот Шрёдингера', mn: 'Суперпозици: Шрёдингерийн муур', en: 'Superposition & Wavefunction Collapse' },
        description: { ru: 'Математическая волновая функция и вероятностная природа материи', mn: 'Математикийн долгионы функц ба магадлалт шинж чанар', en: 'Linear combinations of states and probabilistic reality' },
      },
      {
        title: { ru: 'Квантовая запутанность: Связь сквозь световые годы', mn: 'Квантын сүлэлдээ: Гэрлийн жилийн цаадах холбоо', en: 'Quantum Entanglement & Bell Tests' },
        description: { ru: 'ЭПР-парадокс, теорема Белла и Нобелевская премия по физике 2022 года', mn: 'ЭПР парадокс, Беллийн теорем ба 2022 оны Нобелийн шагнал', en: 'EPR paradox, Bell’s inequality violations, and 2022 Nobel verification' },
      },
      {
        title: { ru: 'От бита к кубиту: Анатомия квантового компьютера', mn: 'Битээс кубит руу: Квантын компьютерын бүтэц', en: 'From Bits to Qubits: Quantum Gates' },
        description: { ru: 'Как суперпозиция позволяет обрабатывать 2ⁿ состояний параллельно', mn: 'Суперпозици хэрхэн 2ⁿ төлөвийг зэрэг боловсруулах боломж олгодог вэ', en: 'How coherence and entanglement enable 2ⁿ state-space computation' },
      },
      {
        title: { ru: 'Сверхпроводящие криостаты: Холоднее космоса', mn: 'Хэт дамжуулагч криостат: Сансраас хүйтэн', en: 'Cryogenic Hardware: Colder Than Deep Space' },
        description: { ru: 'Температура 15 милликельвинов для защиты от декогеренции', mn: 'Когерент чанарыг хадгалах 15 милликельвиний орчин', en: 'Operating at 15 millikelvin to preserve delicate quantum coherence' },
      },
      {
        title: { ru: 'Что решит квантовый компьютер?', mn: 'Квантын компьютер юуг шийдэх вэ?', en: 'High-Impact Quantum Applications' },
        description: { ru: 'Моделирование молекул, оптимизация логистики и постквантовая криптография', mn: 'Молекул загварчлал, логистик ба пост-квантын криптограф', en: 'Molecular chemistry simulation, logistics optimization, and cryptography' },
      },
      {
        title: { ru: 'Вторая квантовая революция', mn: 'Хоёр дахь квантын хувьсгал', en: 'The Second Quantum Revolution' },
        description: { ru: 'Квантовые сенсоры, сети связи и горизонт технологий XXI века', mn: 'Квантын мэдрэгч, холбооны сүлжээ ба XXI зууны технологи', en: 'Quantum sensors, encrypted networks, and 21st-century breakthroughs' },
      },
    ],
  },

  'dna-genetics': {
    title: {
      ru: 'Генетический Код: От спирали ДНК к технологии CRISPR',
      mn: 'Генетикийн Код: ДНХ-ийн Мушгианаас CRISPR Хүртэл',
      en: 'Genetic Code: From DNA Helix to CRISPR Editing',
    },
    subtitle: {
      ru: 'Как редактирование генома лечит неизлечимые болезни и продлевает жизнь',
      mn: 'Геном засварлах технологи хэрхэн хүнд өвчнийг эмчилж байна вэ',
      en: 'How genome engineering cures genetic disease and reshapes medicine',
    },
    categoryLabel: SLIDES_TEMPLATE_CATEGORIES_I18N.biology,
    badge: { ru: '🌿 Прорыв', mn: '🌿 Дэвшил', en: '🌿 Breakthrough' },
    templateStyleName: SLIDE_THEMES_I18N['theme-biotech'].name,
    audience: {
      ru: 'Школьники биологических классов, студенты медицинских факультетов',
      mn: 'Биологийн ангийн сурагчид, анагаах ухааны оюутнууд',
      en: 'Biology students, pre-med learners, life-science educators',
    },
    goal: {
      ru: 'Раскрыть структуру молекулы ДНК и революционные возможности генной инженерии XXI века',
      mn: 'ДНХ-ийн бүтэц ба XXI зууны генийн инженерчлэлийн боломжуудыг тайлбарлах',
      en: 'Illustrate DNA architecture and the medical revolution of modern gene editing',
    },
    prompt: {
      ru: 'Образовательная презентация по генетике: открытие двойной спирали Уотсоном, Криком и Розалинд Франклин, 4 азотистых основания (A, T, G, C) и синтез белка, мутации и наследственность, молекулярные ножницы CRISPR/Cas9 (Дженнифер Дудна и Эммануэль Шарпантье), генная терапия серповидноклеточной анемии и этические границы генетики.',
      mn: 'Генетикийн танин мэдэхүйн илтгэл: давхар мушгианы нээлт (Уотсон, Крик, Розалинд Франклин), 4 суурь (A, T, G, C) ба уургийн нийлэгжил, CRISPR/Cas9 молекулын хайч, анхны эмнэлзүйн эмчилгээ ба ёс зүй.',
      en: 'Educational genetics presentation: double-helix discovery by Franklin, Watson & Crick, four nitrogenous bases (A, T, G, C) and protein synthesis, CRISPR/Cas9 molecular scissors, sickle-cell gene therapy, and bioethics.',
    },
    tags: {
      ru: ['ДНК', 'CRISPR', 'Генетика', 'Биология', 'Медицина', 'Биотехнологии'],
      mn: ['ДНХ', 'CRISPR', 'Генетик', 'Биологи', 'Анагаах', 'Биотехнологи'],
      en: ['DNA', 'CRISPR', 'Genetics', 'Biology', 'Medicine', 'Biotech'],
    },
    previewOutline: [
      {
        title: { ru: 'ДНК: Инструкция к созданию жизни', mn: 'ДНХ: Амьдралын зааварчилгаа', en: 'DNA: The Instruction Manual of Life' },
        description: { ru: 'История открытия двойной спирали и 3 миллиарда пар оснований', mn: 'Давхар мушгианы нээлт ба хүний геномын 3 тэрбум хос', en: 'Double-helix discovery and 3 billion base pairs in the human genome' },
      },
      {
        title: { ru: 'Четыре буквы жизни: A, T, G, C', mn: 'Амьдралын дөрвөн үсэг: A, T, G, C', en: 'Four Letters of Life: A, T, G, C' },
        description: { ru: 'Комплементарность, транскрипция РНК и синтез белков', mn: 'Комплементар шинж, РНХ хуулбарлалт ба уураг нийлэгжил', en: 'Base pairing, RNA transcription, and cellular protein synthesis' },
      },
      {
        title: { ru: 'CRISPR/Cas9: Молекулярный скальпель науки', mn: 'CRISPR/Cas9: Молекулын хайч', en: 'CRISPR/Cas9: Molecular Scalpel' },
        description: { ru: 'Как иммунная система бактерий стала точным инструментом биоинженерии', mn: 'Бактерийн дархлааны систем хэрхэн нарийн багаж болсон бэ', en: 'How bacterial adaptive immunity became a programmable genome editor' },
      },
      {
        title: { ru: 'Первые клинические победы над болезнями', mn: 'Эмнэлзүйн анхны ялалтууд', en: 'First Clinical Victories' },
        description: { ru: 'Первое одобрение CRISPR-терапии серповидноклеточной анемии', mn: 'CRISPR эмчилгээний анхны албан ёсны зөвшөөрөл', en: 'Landmark approvals for CRISPR gene therapies in hematology' },
      },
      {
        title: { ru: 'Генетика растений: Защита от голода и засух', mn: 'Ургамлын генетик: Ганд тэсвэртэй сорт', en: 'Crop Genetics & Food Security' },
        description: { ru: 'Засухоустойчивые культуры и экологичное сельское хозяйство', mn: 'Ган гачигт тэсвэртэй таримал ба тогтвортой хөдөө аж ахуй', en: 'Drought-resilient crops and nutrient-enriched sustainable farming' },
      },
      {
        title: { ru: 'Будущее и этика: Где провести черту?', mn: 'Ирээдүй ба ёс зүй: Хязгаар хаана вэ?', en: 'Ethics & Governance: Drawing the Line' },
        description: { ru: 'Регулирование редактирования генома и международные биоэтические стандарты', mn: 'Геном засварлалтын зохицуулалт ба олон улсын хэм хэмжээ', en: 'Germline moratoria and global frameworks for responsible bioengineering' },
      },
    ],
  },

  'startup-pitchdeck': {
    title: {
      ru: 'Инвестиционный Питч-Дек: От гипотезы к первому раунду',
      mn: 'Хөрөнгө Оруулалтын Питч-Дек: Таамаглалаас Эхний Раунд Хүртэл',
      en: 'Investor Pitch Deck: From Hypothesis to Seed Round',
    },
    subtitle: {
      ru: 'Универсальный шаблон для защиты стартапа перед инвесторами и на хакатоне',
      mn: 'Хөрөнгө оруулагчид болон хакатонд стартапаа хамгаалах түгээмэл загвар',
      en: 'Battle-tested structure for raising capital and winning demo days',
    },
    categoryLabel: SLIDES_TEMPLATE_CATEGORIES_I18N.business,
    badge: { ru: '💼 Для стартапов', mn: '💼 Стартапад', en: '💼 Startups' },
    templateStyleName: SLIDE_THEMES_I18N['theme-bento'].name,
    audience: {
      ru: 'Инвесторы, бизнес-ангелы, жюри стартап-акселераторов',
      mn: 'Хөрөнгө оруулагчид, анжел хөрөнгө оруулагчид, акселераторын шүүгчид',
      en: 'VCs, angel investors, accelerator selection committees',
    },
    goal: {
      ru: 'За 5 минут убедить инвестора в масштабируемости проекта, силе команды и рыночном потенциале',
      mn: '5 минутын дотор төслийн өсөлтийн боломж, баг ба зах зээлийн чадавхийг итгүүлэх',
      en: 'Communicate scalability, team moat, and market upside in under 5 minutes',
    },
    prompt: {
      ru: 'Классический инвестиционный питч-дек стартапа по стандартам Y Combinator и Sequoia Capital: слайд проблемы, решение и ценностное предложение, объем рынка (TAM, SAM, SOM), бизнес-модель и юнит-экономика, тяга (Traction) и метрики роста, конкурентный анализ, сильные стороны команды фаундеров и сумма запрашиваемых инвестиций с распределением бюджета.',
      mn: 'Y Combinator ба Sequoia Capital стандартын дагуу стартап питч-дек: асуудал, шийдэл, зах зээлийн хэмжээ (TAM, SAM, SOM), бизнесийн загвар ба юнит эдийн засаг, өсөлт (Traction), өрсөлдөгчийн шинжилгээ, баг ба хөрөнгө оруулалтын санал.',
      en: 'Classic startup pitch deck following Y Combinator & Sequoia Capital structure: Problem, Solution, Market Size (TAM/SAM/SOM), Business Model & Unit Economics, Traction KPIs, Competitive Edge, Founding Team, and The Ask.',
    },
    tags: {
      ru: ['Стартап', 'Питч-дек', 'Бизнес', 'Инвестиции', 'Y Combinator', 'Экономика'],
      mn: ['Стартап', 'Питч-дек', 'Бизнес', 'Хөрөнгө оруулалт', 'Y Combinator', 'Эдийн засаг'],
      en: ['Startup', 'Pitch Deck', 'Business', 'Venture', 'YC', 'Economics'],
    },
    previewOutline: [
      {
        title: { ru: 'Название Проекта & One-Liner', mn: 'Төслийн нэр ба Товч тодорхойлолт', en: 'Company Purpose & One-Liner' },
        description: { ru: 'Четкая формулировка сути стартапа в одном предложении', mn: 'Стартапын мөн чанарыг нэг өгүүлбэрээр тодорхой илэрхийлэх', en: 'Crystal-clear single-sentence value proposition' },
      },
      {
        title: { ru: 'Боль клиента (Problem)', mn: 'Хэрэглэгчийн асуудал (Problem)', en: 'The Problem' },
        description: { ru: '3 критические проблемы целевой аудитории', mn: 'Зорилтот хэрэглэгчдийн 3 гол бэрхшээл', en: 'Top 3 validated pain points customers pay to solve' },
      },
      {
        title: { ru: 'Наше решение и продукт (Solution)', mn: 'Бидний шийдэл ба бүтээгдэхүүн', en: 'Solution & Product' },
        description: { ru: 'Как продукт экономит время и деньги пользователей в 10 раз лучше аналогов', mn: 'Бүтээгдэхүүн хэрхэн хугацаа ба зардлыг 10 дахин хэмнэх вэ', en: 'Why your product is 10x better than legacy alternatives' },
      },
      {
        title: { ru: 'Рынок: TAM, SAM, SOM', mn: 'Зах зээл: TAM, SAM, SOM', en: 'Market Opportunity: TAM, SAM, SOM' },
        description: { ru: 'Объем целевого рынка и среднегодовой темп роста (CAGR)', mn: 'Зорилтот зах зээлийн багтаамж ба жилийн өсөлт (CAGR)', en: 'Bottom-up market sizing and compound growth dynamics' },
      },
      {
        title: { ru: 'Бизнес-модель и юнит-экономика', mn: 'Бизнес загвар ба юнит эдийн засаг', en: 'Business Model & Unit Economics' },
        description: { ru: 'SaaS-подписка, комиссия и соотношение LTV / CAC > 3', mn: 'SaaS захиалга, шимтгэл ба LTV / CAC > 3 харьцаа', en: 'Revenue mechanics, pricing tiers, and LTV/CAC > 3 efficiency' },
      },
      {
        title: { ru: 'Тяга и первые результаты (Traction)', mn: 'Эхний үр дүн ба өсөлт (Traction)', en: 'Traction & Growth Metrics' },
        description: { ru: 'Активные пользователи, выручка и динамика роста MoM', mn: 'Хэрэглэгчийн тоо, орлого ба сар тутмын өсөлт', en: 'Active users, recurring revenue, and MoM retention curves' },
      },
      {
        title: { ru: 'Команда: Почему именно мы победим', mn: 'Баг: Яагаад бид ялах вэ', en: 'Founding Team & Unfair Advantage' },
        description: { ru: 'Релевантный опыт фаундеров и технологические компетенции', mn: 'Үүсгэн байгуулагчдын туршлага ба технологийн давуу тал', en: 'Domain expertise, engineering execution speed, and founder-market fit' },
      },
      {
        title: { ru: 'Инвестиционное предложение (The Ask)', mn: 'Хөрөнгө оруулалтын санал (The Ask)', en: 'The Ask & 18-Month Milestones' },
        description: { ru: 'Целевой раунд, распределение средств и план на 18 месяцев', mn: 'Татах хөрөнгийн хэмжээ, зарцуулалт ба 18 сарын төлөвлөгөө', en: 'Round size, capital allocation, and Series A readiness targets' },
      },
    ],
  },

  'roman-empire': {
    title: {
      ru: 'Древний Рим: Анатомия Величия и Падения Империи',
      mn: 'Эртний Ром: Эзэнт Гүрний Сүр Хүч ба Уналтын Анатоми',
      en: 'Ancient Rome: Anatomy of Rise & Fall',
    },
    subtitle: {
      ru: 'Легионы, акведуки, римское право и роковые ошибки, разрушившие сверхдержаву',
      mn: 'Легионууд, усан хоолой, Ромын хууль ба эзэнт гүрнийг нураасан алдаанууд',
      en: 'Legions, aqueducts, Roman law, and the fractures that ended a superpower',
    },
    categoryLabel: SLIDES_TEMPLATE_CATEGORIES_I18N.history,
    badge: { ru: '🏛️ Классика', mn: '🏛️ Сонгодог', en: '🏛️ Classic' },
    templateStyleName: SLIDE_THEMES_I18N['theme-ivory'].name,
    audience: {
      ru: 'Школьники 5–11 классов, студенты исторических факультетов, эрудиты',
      mn: 'Дунд ахлах ангийн сурагчид, түүхийн оюутнууд, түүх сонирхогчид',
      en: 'History students, humanities classes, lifelong learners',
    },
    goal: {
      ru: 'Проанализировать ключевые факторы взлёта Рима и извлечь исторические уроки из его падения',
      mn: 'Ромын мандал ба уналтын гол хүчин зүйлсийг шинжилж түүхэн сургамж авах',
      en: 'Examine the institutional engines of Rome’s expansion and lessons from its collapse',
    },
    prompt: {
      ru: 'Историческая презентация о Древнем Риме: основание города, переход от Республики к Империи при Юлии Цезаре и Октавиане Августе, непобедимые легионы и военная дисциплина, шедевры инженерной мысли (Колизей, акведуки, бетон, сеть дорог), влияние Римского права на современную юриспруденцию, кризис III века, великое переселение народов и падение Западной Римской империи в 476 году.',
      mn: 'Эртний Ромын тухай түүхэн илтгэл: Бүгд Найрамдах Улсаас Эзэнт Гүрэн рүү шилжсэн нь (Юлий Цезарь, Август), Ромын легион, инженерийн гайхамшиг (Колизей, бетон, зам, акведук), Ромын эрх зүй, III зууны хямрал ба 476 оны уналт.',
      en: 'Historical deep dive into Ancient Rome: transition from Republic to Empire under Caesar and Augustus, legions and logistics, architectural engineering (concrete, aqueducts, roads), legacy of Roman Law, Crisis of the Third Century, and the fall of the Western Empire in 476 AD.',
    },
    tags: {
      ru: ['Рим', 'История', 'Цезарь', 'Легионы', 'Архитектура', 'Право'],
      mn: ['Ром', 'Түүх', 'Цезарь', 'Легион', 'Архитектур', 'Эрх зүй'],
      en: ['Rome', 'History', 'Caesar', 'Legions', 'Architecture', 'Law'],
    },
    previewOutline: [
      {
        title: { ru: 'Вечный Город: Рождение Сверхдержавы', mn: 'Мөнхийн Хот: Их Гүрний Төрөлт', en: 'The Eternal City: Birth of a Superpower' },
        description: { ru: 'От холмов Тибра до господства над всем Средиземноморьем', mn: 'Тибр мөрний толгодоос Газар дундын тэнгисийг эзэгнэх хүртэл', en: 'From Tiber hillside settlements to Mare Nostrum hegemony' },
      },
      {
        title: { ru: 'От Сената к Цезарям: Падение Республики', mn: 'Сенатаас Цезарь руу: Бүгд Найрамдах Улсын уналт', en: 'From Republic to Empire' },
        description: { ru: 'Гражданские войны, переход Рубикона и установление принципата', mn: 'Иргэний дайн, Рубиконыг гаталсан нь ба эзэнт засаглал', en: 'Civil wars, crossing the Rubicon, and the Augustan Principate' },
      },
      {
        title: { ru: 'Римский Легион: Военная машина античности', mn: 'Ромын Легион: Эртний цэргийн машин', en: 'The Roman Legion: Discipline & Tactics' },
        description: { ru: 'Манипулярная тактика, логистика и железная дисциплина', mn: 'Цэргийн тактик, логистик ба төмөр мэт сахилга бат', en: 'Modular tactics, fortified camps, and logistics mastery' },
      },
      {
        title: { ru: 'Инженерия Вечности: Бетон, Дороги и Акведуки', mn: 'Мөнхийн Инженерчлэл: Бетон, Зам, Усан хоолой', en: 'Roman Engineering: Concrete & Aqueducts' },
        description: { ru: 'Сеть дорог, водоснабжение мегаполисов и купол Пантеона', mn: 'Өргөн замын сүлжээ, усан хангамж ба Пантеоны бөмбөгөр орой', en: '50,000 miles of paved highways, urban water supply, and the Pantheon dome' },
      },
      {
        title: { ru: 'Римское Право: Фундамент цивилизации', mn: 'Ромын Эрх Зүй: Орчин үеийн хуулийн суурь', en: 'Roman Law: Foundation of Modern Jurisprudence' },
        description: { ru: 'Презумпция невиновности, контракты и кодекс Юстиниана', mn: 'Гэм буруугүйн зарчим, гэрээ ба Юстинианы хуулийн эмхэтгэл', en: 'Presumption of innocence, civil contracts, and Justinian’s Code' },
      },
      {
        title: { ru: 'Pax Romana: Золотой век империи', mn: 'Pax Romana: Эзэнт гүрний алтан үе', en: 'Pax Romana: Two Centuries of Stability' },
        description: { ru: 'Эпоха пяти хороших императоров и расцвет средиземноморской торговли', mn: 'Таван сайн эзэн хааны эрин ба худалдааны хөгжил цэцэглэлт', en: 'Trade prosperity and peak territorial integration' },
      },
      {
        title: { ru: 'Кризис и Раскол: Внутренняя эрозия', mn: 'Хямрал ба Хагарал: Дотоод сулрал', en: 'Crisis & Division of the Empire' },
        description: { ru: 'Инфляция, нестабильность власти и раздел империи при Диоклетиане', mn: 'Инфляци, улс төрийн тогтворгүй байдал ба хоёр хуваагдал', en: 'Currency debasement, succession instability, and East–West split' },
      },
      {
        title: { ru: '476 год: Финал эпохи и вечное наследие', mn: '476 он: Эрин үеийн төгсгөл ба мөнхийн өв', en: '476 AD & Enduring Legacy' },
        description: { ru: 'Закат Западной Римской империи и влияние латыни, права и культуры сегодня', mn: 'Өрнөд Ромын уналт ба латин хэл, эрх зүй, соёлын өв', en: 'Fall of Rome and lasting imprint on law, architecture, and language' },
      },
    ],
  },

  'green-energy': {
    title: {
      ru: 'Зеленая Энергетика и Климатический Баланс Земли',
      mn: 'Ногоон Эрчим Хүч ба Дэлхийн Уур Амьсгалын Тэнцвэр',
      en: 'Clean Energy & Global Climate Balance',
    },
    subtitle: {
      ru: 'Солнце, ветер, водород и ядерный синтез: путь к нулевым углеродным выбросам',
      mn: 'Нар, салхи, устөрөгч ба цөмийн нийлэгжил: тэг ялгаруулалтын зам',
      en: 'Solar, wind, storage, hydrogen, and fusion on the path to net zero',
    },
    categoryLabel: SLIDES_TEMPLATE_CATEGORIES_I18N.ecology,
    badge: { ru: '🌍 Эко-Проект', mn: '🌍 Эко-Төсөл', en: '🌍 Eco Project' },
    templateStyleName: SLIDE_THEMES_I18N['theme-biotech'].name,
    audience: {
      ru: 'Школьники, экологические кружки, студенты естественных наук',
      mn: 'Сурагчид, экологийн клуб, байгалийн ухааны оюутнууд',
      en: 'Students, sustainability clubs, environmental science classes',
    },
    goal: {
      ru: 'Показать реальные технологические решения проблемы глобального потепления и альтернативную энергетику',
      mn: 'Дэлхийн дулаарлын бодит технологийн шийдэл ба сэргээгдэх эрчим хүчийг танилцуулах',
      en: 'Showcase practical engineering solutions for decarbonization and clean power grids',
    },
    prompt: {
      ru: 'Презентация по экологии и возобновляемой энергетике: парниковый эффект и углеродный след, падение стоимости солнечной и ветровой энергии за последние 10 лет, проблема накопления энергии (литий-ионные батареи, гравитационные накопители), водород как топливо будущего, безопасность современных атомных реакторов поколения IV и термоядерный проект ITER.',
      mn: 'Экологи ба сэргээгдэх эрчим хүчний илтгэл: хүлэмжийн хий, нар салхины үнийн бууралт, эрчим хүч хуримтлуулах батарей, устөрөгчийн түлш, IV үеийн аюулгүй атомын реактор ба ITER халуун цөмийн төсөл.',
      en: 'Clean energy & climate deck: greenhouse balance, solar & wind cost curve plunge, grid-scale battery storage, green hydrogen, Generation IV nuclear SMRs, and ITER fusion research.',
    },
    tags: {
      ru: ['Экология', 'Энергетика', 'Солнечные батареи', 'Климат', 'Водород', 'ИТЭР'],
      mn: ['Экологи', 'Эрчим хүч', 'Нарны зай', 'Уур амьсгал', 'Устөрөгч', 'ITER'],
      en: ['Ecology', 'Clean Energy', 'Solar', 'Climate', 'Hydrogen', 'ITER'],
    },
    previewOutline: [
      {
        title: { ru: 'Энергетический Переход XXI века', mn: 'XXI Зууны Эрчим Хүчний Шилжилт', en: 'The 21st-Century Energy Transition' },
        description: { ru: 'Почему традиционная углеводородная модель трансформируется', mn: 'Уламжлалт нүүрс-устөрөгчийн загвар яагаад өөрчлөгдөж байна вэ', en: 'Why fossil-heavy grids are shifting toward clean electrification' },
      },
      {
        title: { ru: 'Солнце и Ветер: Удешевление в 10 раз', mn: 'Нар ба Салхи: Үнэ 10 дахин буурсан нь', en: 'Solar & Wind: The 10x Cost Drop' },
        description: { ru: 'Рекордное снижение стоимости киловатт-часа и рост мощностей', mn: 'Нэг киловатт-цагийн өртөг дээд хэмжээгээр буурсан өгөгдөл', en: 'Plunging LCOE per kWh and exponential global capacity growth' },
      },
      {
        title: { ru: 'Проблема аккумуляции: Где хранить энергию ночью?', mn: 'Эрчим хүч хуримтлуулах шийдэл', en: 'Grid Storage: Keeping Lights On 24/7' },
        description: { ru: 'Мегаваттные батареи, натрий-ионные технологии и ГАЭС', mn: 'Мегаватт батарей, натри-ион ба усан хуримтлуурын станц', en: 'Utility battery packs, sodium-ion cells, and pumped hydro storage' },
      },
      {
        title: { ru: 'Чистый Атом: Реакторы 4-го поколения', mn: 'Цэвэр Атом: IV үеийн реактор', en: 'Next-Gen Nuclear: Gen-IV & SMRs' },
        description: { ru: 'Модульные реакторы, пассивная безопасность и переработка топлива', mn: 'Модуль реактор, идэвхгүй аюулгүй байдал ба түлш дахин боловсруулах', en: 'Small modular reactors with passive cooling and closed fuel cycles' },
      },
      {
        title: { ru: 'Термоядерный Синтез: Искусственное солнце на Земле', mn: 'Халуун Цөмийн Нийлэгжил: Дэлхий дээрх нар', en: 'Nuclear Fusion: Star Power on Earth' },
        description: { ru: 'Проект ITER и удержание высокотемпературной плазмы в токамаках', mn: 'ITER төсөл ба токамак дахь плазм тогтоон барих туршилт', en: 'ITER tokamaks and magnetic confinement of burning plasma' },
      },
      {
        title: { ru: 'План действий для каждого из нас', mn: 'Хүн бүрийн хийж чадах алхам', en: 'Action Plan for Everyday Sustainability' },
        description: { ru: 'Энергоэффективность, переработка и осознанное потребление', mn: 'Эрчим хүчний хэмнэлт, дахин боловсруулалт ба хариуцлагатай хэрэглээ', en: 'Energy efficiency, circular recycling, and systemic climate literacy' },
      },
    ],
  },

  'mendeleev-periodic-system': {
    title: {
      ru: 'Периодическая Система: Архитектура Материи во Вселенной',
      mn: 'Үелэх Систем: Орчлонгийн Материйн Бүтэц',
      en: 'Periodic Table: Architecture of Matter',
    },
    subtitle: {
      ru: 'Как Дмитрий Менделеев расшифровал закономерность атомов во сне и наяву',
      mn: 'Дмитрий Менделеев атомуудын зүй тогтлыг хэрхэн тайлсан бэ',
      en: 'How Mendeleev decoded atomic periodicity and predicted unknown elements',
    },
    categoryLabel: SLIDES_TEMPLATE_CATEGORIES_I18N.science,
    badge: { ru: '🧪 Химия', mn: '🧪 Хими', en: '🧪 Chemistry' },
    templateStyleName: SLIDE_THEMES_I18N['theme-academic'].name,
    audience: {
      ru: 'Школьники 8–10 классов, учителя химии, участники олимпиад',
      mn: '8–10 ангийн сурагчид, химийн багш нар, олимпиадын оролцогчид',
      en: 'Chemistry students, teachers, Olympiad participants',
    },
    goal: {
      ru: 'Наглядно показать гений открытия периодического закона и структуру электронных оболочек элементов',
      mn: 'Үелэх хуулийн нээлт ба элементийн электрон бүрхүүлийн бүтцийг тод харуулах',
      en: 'Illuminate Mendeleev’s periodic law and quantum electron-shell organization',
    },
    prompt: {
      ru: 'Увлекательная презентация по химии: биография Дмитрия Менделеева, как он открыл периодический закон в 1869 году, предсказание свойств еще не открытых элементов (эка-алюминий / галлий, скандий, германий), строение атома (протоны, нейтроны, электроны), квантовые орбитали s, p, d, f и синтез сверхтяжелых элементов в лаборатории Дубны.',
      mn: 'Химийн сонирхолтой илтгэл: Дмитрий Менделеев 1869 онд үелэх хуулийг нээсэн нь, хараахан нээгдээгүй элементүүдийг урьдчилан таамагласан нь (галлий, скандий, германий), атомын бүтэц ба s, p, d, f орбиталууд, хэт хүнд элементүүдийн нийлэгжилт.',
      en: 'Engaging chemistry deck: Mendeleev’s 1869 discovery, predicting undiscovered elements (gallium, scandium, germanium), atomic structure and s/p/d/f orbitals, and synthesis of superheavy elements.',
    },
    tags: {
      ru: ['Химия', 'Менделеев', 'Элементы', 'Атом', 'Наука', 'Таблица'],
      mn: ['Хими', 'Менделеев', 'Элемент', 'Атом', 'Шинжлэх ухаан', 'Хүснэгт'],
      en: ['Chemistry', 'Mendeleev', 'Elements', 'Atom', 'Science', 'Periodic Table'],
    },
    previewOutline: [
      {
        title: { ru: 'Периодический Закон: Симфония Элементов', mn: 'Үелэх Хууль: Элементүүдийн Симфони', en: 'The Periodic Law: Symphony of Elements' },
        description: { ru: 'Как карточки с элементами сложились в великий закон природы', mn: 'Элементүүдийн картууд хэрхэн байгалийн их хууль болж нэгдсэн бэ', en: 'How element cards assembled into one of nature’s deepest laws' },
      },
      {
        title: { ru: 'Дар Предвидения: Пустые клетки в таблице', mn: 'Зөгнөлийн Хүч: Хүснэгт дэх хоосон нүднүүд', en: 'Power of Prediction: Empty Gaps' },
        description: { ru: 'Точные предсказания свойств галлия, скандия и германия', mn: 'Галлий, скандий, германийн шинж чанарыг нарийн таамагласан нь', en: 'Accurate forecasts of density and properties for undiscovered metals' },
      },
      {
        title: { ru: 'Внутри Атома: Почему закон периодический?', mn: 'Атомын Дотор: Яагаад үелдэг вэ?', en: 'Inside the Atom: Why Periodicity Occurs' },
        description: { ru: 'Заряд ядра, электронные оболочки и валентность', mn: 'Цөмийн цэнэг, электрон бүрхүүл ба валент чанар', en: 'Nuclear charge, valence shells, and electron configuration' },
      },
      {
        title: { ru: 'Семейства Элементов', mn: 'Элементүүдийн Бүлгүүд', en: 'Chemical Families & Trends' },
        description: { ru: 'От щелочных металлов и галогенов до благородных газов', mn: 'Шүлтийн металл, галоген ба инертийн хий', en: 'Alkali metals, halogens, rare earths, and noble gases' },
      },
      {
        title: { ru: 'Остров Стабильности и Сверхтяжелые Элементы', mn: 'Тогтвортой Арал ба Хэт Хүнд Элементүүд', en: 'Island of Stability & Superheavy Atoms' },
        description: { ru: 'Оганесон (118), Московий (115) и синтез на ускорителях ионов', mn: 'Оганесон (118), Московий (115) ба хурдасгуурын нийлэгжилт', en: 'Oganesson (118) and heavy-ion fusion in particle accelerators' },
      },
      {
        title: { ru: 'Химия — это жизнь: Практика таблицы', mn: 'Хими бол амьдрал: Практик хэрэглээ', en: 'Periodic Chemistry in Modern Life' },
        description: { ru: 'От аккумуляторов и полупроводников до медицинской диагностики', mn: 'Батарей, хагас дамжуулагчаас анагаахын оношилгоо хүртэл', en: 'From EV batteries and silicon chips to MRI contrast agents' },
      },
    ],
  },

  'cybersecurity-basics': {
    title: {
      ru: 'Кибербезопасность: Как защитить данные в эпоху цифровых угроз',
      mn: 'Кибер Аюулгүй Байдал: Дижитал Аюулаас Өгөгдлөө Хамгаалах нь',
      en: 'Cybersecurity: Protecting Your Data in a Digital World',
    },
    subtitle: {
      ru: 'Фишинг, социальная инженерия, шифрование и цифровая гигиена каждого пользователя',
      mn: 'Фишинг, нийгмийн инженерчлэл, шифрлэлт ба дижитал эрүүл ахуй',
      en: 'Phishing, social engineering, encryption, and everyday digital hygiene',
    },
    categoryLabel: SLIDES_TEMPLATE_CATEGORIES_I18N.ai,
    badge: { ru: '🔒 Практика', mn: '🔒 Практик', en: '🔒 Practical' },
    templateStyleName: SLIDE_THEMES_I18N['theme-cyber'].name,
    audience: {
      ru: 'Школьники, студенты, сотрудники компаний, все активные пользователи интернета',
      mn: 'Сурагчид, оюутнууд, байгууллагын ажилтнууд, интернэт хэрэглэгчид',
      en: 'Students, teams, and everyday internet users',
    },
    goal: {
      ru: 'Обучить практическим правилам защиты аккаунтов, распознаванию мошенников и безопасному поведению в сети',
      mn: 'Бүртгэлээ хамгаалах, луйврыг таних, сүлжээнд аюулгүй ажиллах дадал олгох',
      en: 'Teach practical account defense, scam recognition, and safe online habits',
    },
    prompt: {
      ru: 'Практическая презентация по кибербезопасности: анатомия фишинговых писем и поддельных сайтов, методы социальной инженерии, почему пароли вида «123456» взламываются за доли секунды, двухфакторная аутентификация (2FA) и беспарольный вход Passkeys, шифрование End-to-End в мессенджерах, безопасность публичных Wi-Fi сетей и чек-лист цифровой гигиены.',
      mn: 'Кибер аюулгүй байдлын практик илтгэл: фишинг ба хуурамч сайт, нийгмийн инженерчлэл, нууц үгийн аюулгүй байдал, 2FA ба Passkeys, End-to-End шифрлэлт, нийтийн Wi-Fi эрсдэл ба дижитал эрүүл ахуйн чеклист.',
      en: 'Practical cybersecurity deck: phishing anatomy, social engineering traps, password cracking math, 2FA and Passkeys (FIDO2), end-to-end encryption, public Wi-Fi risks, and an actionable hygiene checklist.',
    },
    tags: {
      ru: ['Кибербезопасность', 'Пароли', 'Хакеры', 'Защита', 'IT', 'Конфиденциальность'],
      mn: ['Кибер аюулгүй байдал', 'Нууц үг', 'Хакер', 'Хамгаалалт', 'IT', 'Нууцлал'],
      en: ['Cybersecurity', 'Passwords', 'Security', 'Privacy', 'IT', '2FA'],
    },
    previewOutline: [
      {
        title: { ru: 'Цифровой Иммунитет: Защита в Сети', mn: 'Дижитал Дархлаа: Сүлжээний Хамгаалалт', en: 'Digital Immunity: Defense Online' },
        description: { ru: 'Почему до 90% инцидентов связаны с человеческим фактором', mn: 'Халдлагын 90% хүртэл нь хүний хүчин зүйлээс болдог шалтгаан', en: 'Why 90% of breaches begin with human engineering rather than server exploits' },
      },
      {
        title: { ru: 'Анатомия Фишинга: Как не попасться на крючок', mn: 'Фишингийн Анатоми: Луйварт хууртахгүй байх', en: 'Anatomy of Phishing' },
        description: { ru: 'Признаки поддельных доменов, ссылок и триггеров спешки', mn: 'Хуурамч домэйн, линк ба яарах сэтгэл зүйн заль', en: 'Spotting spoofed domains, deceptive links, and artificial urgency' },
      },
      {
        title: { ru: 'Пароли vs Passkeys и 2FA', mn: 'Нууц үг vs Passkeys ба 2FA', en: 'Passwords vs Passkeys & 2FA' },
        description: { ru: 'Менеджеры паролей, энтропия и аппаратные ключи FIDO2', mn: 'Нууц үгийн менежер, энтропи ба биометрийн Passkeys', en: 'Password managers, entropy math, and cryptographic FIDO2 passkeys' },
      },
      {
        title: { ru: 'Опасности Публичных Сетей и VPN', mn: 'Нийтийн Сүлжээ ба VPN-ий Аюулгүй Байдал', en: 'Public Wi-Fi Risks & HTTPS/VPN' },
        description: { ru: 'Атаки Man-in-the-Middle и шифрование трафика', mn: 'Man-in-the-Middle халдлага ба трафик шифрлэлт', en: 'Mitigating Man-in-the-Middle interception with TLS and encrypted tunnels' },
      },
      {
        title: { ru: 'Социальная Инженерия и Deepfake', mn: 'Нийгмийн Инженерчлэл ба Deepfake', en: 'Social Engineering & Deepfake Scams' },
        description: { ru: 'Как защититься от подмены голоса и фишинга через мессенджеры', mn: 'Хуурамч дуу хоолой ба чатаар ирэх луйвраас сэргийлэх нь', en: 'Verifying identity against AI voice cloning and impersonation fraud' },
      },
      {
        title: { ru: 'Чек-лист безопасности на каждый день', mn: 'Өдөр тутмын аюулгүй байдлын чеклист', en: 'Daily Cyber Hygiene Checklist' },
        description: { ru: '7 обязательных правил для смартфона и ноутбука', mn: 'Ухаалаг утас ба компьютерт зориулсан 7 дүрэм', en: '7 essential security habits for smartphones and laptops' },
      },
    ],
  },

  'brain-neuroscience': {
    title: {
      ru: 'Тайны Мозга: Нейробиология Памяти, Сна и Обучения',
      mn: 'Тархины Нууц: Ой Санамж, Нойр ба Суралцахуйн Нейробиологи',
      en: 'Secrets of the Brain: Memory, Sleep & Learning',
    },
    subtitle: {
      ru: 'Как 86 миллиардов нейронов создают сознание, воспоминания и творческие инсайты',
      mn: '86 тэрбум нейрон хэрхэн ухамсар, дурсамж, бүтээлч сэтгэлгээг бүтээдэг вэ',
      en: 'How 86 billion neurons generate consciousness, memory, and insight',
    },
    categoryLabel: SLIDES_TEMPLATE_CATEGORIES_I18N.biology,
    badge: { ru: '🧠 Нейронаука', mn: '🧠 Мэдрэлийн шинжлэх ухаан', en: '🧠 Neuroscience' },
    templateStyleName: SLIDE_THEMES_I18N['theme-bento'].name,
    audience: {
      ru: 'Студенты, старшеклассники, преподаватели и интересующиеся саморазвитием',
      mn: 'Оюутнууд, ахлах ангийн сурагчид, багш нар ба өөрийгөө хөгжүүлэгчид',
      en: 'Students, educators, and lifelong learners',
    },
    goal: {
      ru: 'Объяснить нейробиологические механизмы эффективной учебы, роли сна в консолидации памяти и пластичности мозга',
      mn: 'Үр дүнтэй суралцахуйн механизм, нойрны үүрэг ба тархины уян хатан чанарыг тайлбарлах',
      en: 'Explain neurobiological principles of deep learning, sleep consolidation, and neuroplasticity',
    },
    prompt: {
      ru: 'Увлекательная презентация по нейронауке и работе мозга: 86 миллиардов нейронов и триллионы синапсов, нейропластичность — как мозг физически перестраивается при обучении, фазы сна (быстрый и медленный сон) и почему без сна воспоминания стираются, дофамин и система вознаграждения (петля привычек), влияние физической активности на нейрогенез в гиппокампе и техники запоминания.',
      mn: 'Тархины үйл ажиллагааны илтгэл: 86 тэрбум нейрон ба синапсууд, нейропластик чанар, нойрны үе шатууд ба ой санамж бэхжих нь, дофамины систем, дасгал хөдөлгөөн ба нейрогенез, цээжлэх аргууд.',
      en: 'Compelling neuroscience deck: 86B neurons & synapses, structural neuroplasticity, slow-wave and REM sleep memory consolidation, dopamine habit loops, exercise-induced BDNF, and evidence-based study methods.',
    },
    tags: {
      ru: ['Мозг', 'Нейробиология', 'Память', 'Обучение', 'Сон', 'Психология'],
      mn: ['Тархи', 'Нейробиологи', 'Ой санамж', 'Суралцахуй', 'Нойр', 'Сэтгэл зүй'],
      en: ['Brain', 'Neuroscience', 'Memory', 'Learning', 'Sleep', 'Psychology'],
    },
    previewOutline: [
      {
        title: { ru: 'Самый Сложный Объект во Вселенной', mn: 'Орчлонгийн Хамгийн Нарийн Бүтэц', en: 'The Most Complex Object Known' },
        description: { ru: '1.4 кг массы, потребляющие 20% всей энергии организма', mn: 'Биеийн нийт энергийн 20%-ийг зарцуулдаг 1.4 кг эрхтэн', en: '1.4 kg organ consuming 20% of the body’s total energy budget' },
      },
      {
        title: { ru: 'Нейроны и Синапсы: Электричество и химия', mn: 'Нейрон ба Синапс: Цахилгаан ба хими', en: 'Neurons & Synapses: Signal Transmission' },
        description: { ru: 'Как нейромедиаторы передают импульсы сквозь синаптическую щель', mn: 'Нейромедиаторууд хэрхэн дохио дамжуулдаг вэ', en: 'How action potentials and neurotransmitters wire neural circuits' },
      },
      {
        title: { ru: 'Нейропластичность: Мозг перестраивается каждый день', mn: 'Нейропластик чанар: Өдөр бүрийн өөрчлөлт', en: 'Neuroplasticity: Hebb’s Rule' },
        description: { ru: 'Правило Хебба: нейроны, активирующиеся вместе, образуют прочные связи', mn: 'Хамт идэвхэжсэн нейронууд хоорондоо бат бөх холбогддог', en: 'Neurons that fire together wire together through repetition' },
      },
      {
        title: { ru: 'Архитектура Памяти: Гиппокамп и кора', mn: 'Ой Санамжийн Бүтэц: Гиппокамп ба гадар', en: 'Memory Architecture: Hippocampus to Cortex' },
        description: { ru: 'Переход информации из рабочей памяти в долговременную', mn: 'Ажлын ой санамжаас урт хугацааны ой санамж руу шилжих нь', en: 'Encoding working memory into distributed cortical storage' },
      },
      {
        title: { ru: 'Почему Сон — это суперсила для учебы', mn: 'Нойр яагаад суралцахуйн супер хүч вэ', en: 'Why Sleep Is a Learning Superpower' },
        description: { ru: 'Глимфатическая очистка мозга и консолидация знаний в глубоком сне', mn: 'Глимфатик цэвэрлэгээ ба гүн нойрон дахь мэдлэгийн бэхжилт', en: 'Glymphatic cleanup and deep-sleep replay strengthening recall' },
      },
      {
        title: { ru: 'Дофаминовая Ловушка и Глубокий Фокус', mn: 'Дофамины Урхи ба Гүн Төвлөрөл', en: 'Dopamine Loops & Deep Focus' },
        description: { ru: 'Как вернуть устойчивую концентрацию в эпоху короткого контента', mn: 'Богино контентын эринд гүн анхаарлаа хэрхэн сэргээх вэ', en: 'Rebuilding sustained intellectual attention in high-stimulus feeds' },
      },
      {
        title: { ru: 'Движение стимулирует нейрогенез', mn: 'Дасгал хөдөлгөөн нейрогенезийг дэмжинэ', en: 'Exercise Boosts Brain Growth (BDNF)' },
        description: { ru: 'Белок BDNF и рождение новых нейронов в гиппокампе', mn: 'BDNF уураг ба гиппокампт шинэ нейрон үүсэх нь', en: 'Aerobic movement elevates BDNF and hippocampal plasticity' },
      },
      {
        title: { ru: '5 научно доказанных приемов учебы', mn: 'Шинжлэх ухаанаар батлагдсан 5 арга', en: '5 Evidence-Based Study Methods' },
        description: { ru: 'Интервальные повторения, активное припоминание и метод Фейнмана', mn: 'Давтамжтай давталт, идэвхтэй сэргээн санах ба Фейнманы арга', en: 'Spaced repetition, active recall, interleaving, and Feynman teaching' },
      },
    ],
  },

  'renaissance-art-science': {
    title: {
      ru: 'Эпоха Возрождения: Союз Искусства, Науки и Анатомии',
      mn: 'Сэргэн Мандалтын Үе: Урлаг, Шинжлэх Ухаан ба Анатомийн Нэгдэл',
      en: 'The Renaissance: Union of Art, Science & Anatomy',
    },
    subtitle: {
      ru: 'Леонардо да Винчи, Микеланджело и революция человеческого духа',
      mn: 'Леонардо да Винчи, Микеланжело ба хүн төрөлхтний оюуны хувьсгал',
      en: 'Leonardo da Vinci, Michelangelo, and the birth of humanism',
    },
    categoryLabel: { ru: 'Искусство & Культура', mn: 'Урлаг & Соёл', en: 'Art & Culture' },
    badge: { ru: '🎨 Искусство', mn: '🎨 Урлаг', en: '🎨 Art' },
    templateStyleName: SLIDE_THEMES_I18N['theme-ivory'].name,
    audience: {
      ru: 'Школьники, студенты культурологии и истории искусств, ценители живописи',
      mn: 'Сурагчид, соёл судлал, урлагийн түүхийн оюутнууд, урлаг сонирхогчид',
      en: 'Art history students, humanities classes, creative minds',
    },
    goal: {
      ru: 'Показать, как гуманизм, анатомические вскрытия и математическая перспектива перевернули европейскую культуру',
      mn: 'Хүмүүнлэг үзэл, анатомийн судалгаа ба математикийн хэтийн төлөв Европын соёлыг хэрхэн өөрчилснийг харуулах',
      en: 'Show how humanism, anatomical study, and linear perspective transformed culture',
    },
    prompt: {
      ru: 'Культурологическая презентация об эпохе Возрождения (Ренессанса): переход от средневекового теоцентризма к антропоцентризму и гуманизму, открытие математической линейной перспективы Брунеллески, универсальный гений Леонардо да Винчи (живопись, инженерные чертежи, анатомические атласы), купол собора Санта-Мария-дель-Фьоре, Сикстинская капелла Микеланджело и изобретение книгопечатания Гутенбергом.',
      mn: 'Сэргэн Мандалтын үеийн тухай илтгэл: хүмүүнлэг үзэлд шилжсэн нь, Брунеллескигийн шугаман хэтийн төлөв, Леонардо да Винчигийн суут бүтээлүүд ба анатомийн зураг, Микеланжело ба Сикстиний сүм, Гутенбергийн хэвлэлийн машин.',
      en: 'Cultural history presentation on the Renaissance: rise of humanism, Brunelleschi’s linear perspective, Leonardo da Vinci’s synthesis of art and engineering, Michelangelo’s masterpieces, and Gutenberg’s printing revolution.',
    },
    tags: {
      ru: ['Возрождение', 'Леонардо да Винчи', 'Микеланджело', 'Искусство', 'История', 'Флоренция'],
      mn: ['Сэргэн мандалт', 'Леонардо да Винчи', 'Микеланжело', 'Урлаг', 'Түүх', 'Флоренц'],
      en: ['Renaissance', 'Da Vinci', 'Michelangelo', 'Art', 'History', 'Florence'],
    },
    previewOutline: [
      {
        title: { ru: 'Ренессанс: Рассвет Нового Времени', mn: 'Сэргэн Мандалт: Шинэ Цагийн Үүр', en: 'Renaissance: Dawn of a New Era' },
        description: { ru: 'Флоренция XIV–XVI веков и переосмысление античного наследия', mn: 'XIV–XVI зууны Флоренц ба эртний өвийг дахин нээсэн нь', en: '14th–16th century Florence reviving classical antiquity' },
      },
      {
        title: { ru: 'Изобретение Перспективы: Взгляд сквозь окно', mn: 'Хэтийн Төлөвийн Нээлт: Цонхоор харах мэт', en: 'Invention of Linear Perspective' },
        description: { ru: 'Филиппо Брунеллески и геометрия трехмерного пространства на холсте', mn: 'Филиппо Брунеллески ба хавтгай дээрх 3D орон зайн геометрийн тооцоо', en: 'Brunelleschi’s vanishing-point geometry bringing depth to painting' },
      },
      {
        title: { ru: 'Леонардо да Винчи: Homo Universalis', mn: 'Леонардо да Винчи: Түгээмэл Суутан', en: 'Leonardo da Vinci: Polymath Genius' },
        description: { ru: 'Витрувианский человек, инженерные чертежи и сфумато', mn: 'Витрувийн хүн, инженерийн зураг ба анатомийн дэвтэр', en: 'Vitruvian proportions, flying-machine sketches, and sfumato mastery' },
      },
      {
        title: { ru: 'Микеланджело Буонарроти: Титан мрамора и красок', mn: 'Микеланжело: Гантиг ба Өнгөний Аварга', en: 'Michelangelo: Marble & Sistine Frescoes' },
        description: { ru: 'Статуя Давида и грандиозный свод Сикстинской капеллы', mn: 'Давид баримал ба Сикстиний сүмийн агуу тааз', en: 'David sculpture and the Sistine Chapel ceiling narrative' },
      },
      {
        title: { ru: 'Революция Гутенберга: Знание для всех', mn: 'Гутенбергийн Хувьсгал: Бүх нийтийн мэдлэг', en: 'Gutenberg’s Printing Press Revolution' },
        description: { ru: 'Подвижные металлические литеры и быстрое распространение науки', mn: 'Металл хэв ба шинжлэх ухааны санаануудын түргэн тархалт', en: 'Movable metal type accelerating literacy and scientific exchange' },
      },
      {
        title: { ru: 'Наследие Ренессанса в XXI веке', mn: 'Сэргэн Мандалтын Өв XXI Зуунд', en: 'Renaissance Legacy Today' },
        description: { ru: 'Синтез науки, эстетики и технологий как основа инноваций', mn: 'Шинжлэх ухаан, гоо зүй ба технологийн нэгдэл', en: 'Interdisciplinary fusion of art, engineering, and human curiosity' },
      },
    ],
  },

  'financial-literacy-teens': {
    title: {
      ru: 'Финансовая Грамотность: Как управлять деньгами и сложным процентом',
      mn: 'Санхүүгийн Боловсрол: Мөнгө Удирдах ба Нийлмэл Хүүгийн Хүч',
      en: 'Financial Literacy: Budgeting & Compound Interest',
    },
    subtitle: {
      ru: 'Азы бюджета, подушка безопасности, инвестиции и защита от кредитных ловушек',
      mn: 'Төсөв, аюулгүй байдлын нөөц, хөрөнгө оруулалт ба зээлийн урхинаас хамгаалах нь',
      en: 'Smart budgeting, emergency reserves, investing, and avoiding debt traps',
    },
    categoryLabel: SLIDES_TEMPLATE_CATEGORIES_I18N.business,
    badge: { ru: '💡 Лайфхак', mn: '💡 Ашигтай', en: '💡 Essential' },
    templateStyleName: SLIDE_THEMES_I18N['theme-dark'].name,
    audience: {
      ru: 'Старшеклассники, студенты, молодые специалисты',
      mn: 'Ахлах ангийн сурагчид, оюутнууд, залуу мэргэжилтнүүд',
      en: 'Teens, college students, early-career professionals',
    },
    goal: {
      ru: 'Научить практическим финансовым привычкам, расчету сложного процента и финансовой независимости',
      mn: 'Санхүүгийн зөв дадал, нийлмэл хүүгийн тооцоо ба санхүүгийн бие даасан байдлыг заах',
      en: 'Teach actionable budgeting habits, compounding math, and risk-aware investing',
    },
    prompt: {
      ru: 'Практическая презентация по финансовой грамотности для молодежи: правило 50/30/20 для личного бюджета, почему финансовая подушка безопасности на 3-6 месяцев важнее покупки нового смартфона, магия сложного процента Эйнштейна, диверсификация и индексные фонды (ETF), опасности микрозаймов и кредитных карт.',
      mn: 'Залуучуудад зориулсан санхүүгийн боловсролын илтгэл: 50/30/20 төсвийн дүрэм, 3–6 сарын аюулгүй байдлын нөөц, нийлмэл хүүгийн хүч, индекс сан (ETF) ба диверсификаци, өндөр хүүтэй зээлийн эрсдэл.',
      en: 'Practical personal finance deck: the 50/30/20 budget rule, building a 3–6 month emergency fund, compound interest curves over time, diversified index ETFs, and high-APR debt pitfalls.',
    },
    tags: {
      ru: ['Финансы', 'Инвестиции', 'Деньги', 'Сложный процент', 'Бюджет', 'Экономика'],
      mn: ['Санхүү', 'Хөрөнгө оруулалт', 'Мөнгө', 'Нийлмэл хүү', 'Төсөв', 'Эдийн засаг'],
      en: ['Finance', 'Investing', 'Money', 'Compounding', 'Budget', 'Economics'],
    },
    previewOutline: [
      {
        title: { ru: 'Финансовый Интеллект: Деньги работают на вас', mn: 'Санхүүгийн Ухаан: Мөнгө таны төлөө ажиллах нь', en: 'Financial Mindset: Assets vs Spending' },
        description: { ru: 'Почему мышление активами важнее импульсивных трат', mn: 'Хөрөнгө бүтээх сэтгэлгээ яагаад хэрэглээнээс чухал вэ', en: 'Why building income-producing assets beats lifestyle inflation' },
      },
      {
        title: { ru: 'Правило 50/30/20: Простая формула бюджета', mn: '50/30/20 Дүрэм: Төсвийн энгийн томьёо', en: 'The 50/30/20 Budget Rule' },
        description: { ru: '50% на базовые нужды, 30% на желания, 20% — сбережения и инвестиции', mn: '50% зайлшгүй зардал, 30% хүсэл, 20% хуримтлал ба хөрөнгө оруулалт', en: '50% needs, 30% wants, and 20% automated savings & investing' },
      },
      {
        title: { ru: 'Восьмое Чудо Света: Сложный Процент', mn: 'Дэлхийн Найм дахь Гайхамшиг: Нийлмэл Хүү', en: 'The Power of Compound Interest' },
        description: { ru: 'Почему старт в 18 лет опережает старт в 30 лет в разы', mn: '18 настайд эхлэх ба 30 настайд эхлэх хоёрын ялгаа', en: 'How starting at age 18 outperforms starting at 30 with the same monthly deposit' },
      },
      {
        title: { ru: 'Подушка Безопасности: Защита от форс-мажоров', mn: 'Аюулгүй Байдлын Нөөц', en: 'Emergency Reserve: 3–6 Months Runway' },
        description: { ru: 'Как рассчитать неприкосновенный запас на 3–6 месяцев', mn: '3–6 сарын зарлагын нөөцийг хэрхэн бүрдүүлэх вэ', en: 'Sizing and keeping liquid cash buffers for unexpected life events' },
      },
      {
        title: { ru: 'Азбука Инвестиций: Акции, облигации и ETF', mn: 'Хөрөнгө Оруулалтын Цагаан Толгой', en: 'Investing Basics: Stocks, Bonds & ETFs' },
        description: { ru: 'Диверсификация и защита сбережений от инфляции', mn: 'Эрсдэлийг тараан байршуулах ба инфляцаас хамгаалах нь', en: 'Broad diversification, low-cost index funds, and inflation protection' },
      },
      {
        title: { ru: 'План Финансовой Независимости', mn: 'Санхүүгийн Бие Даасан Байдлын Төлөвлөгөө', en: 'Your Financial Independence Checklist' },
        description: { ru: 'Пошаговый чеклист действий для создания устойчивого капитала', mn: 'Тогтвортой хөрөнгө бүтээх алхамчилсан төлөвлөгөө', en: 'Actionable steps to automate savings and avoid high-interest traps' },
      },
    ],
  },
};
