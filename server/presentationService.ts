import { ThinkingLevel, Type } from '@google/genai';
import {
  isSelfPresentationTopic,
  resolveBilimoraUiImage,
  resolveSlideImage,
} from './imageSearchService.ts';
import { executeGeminiWithResilience } from './geminiResilience.ts';
import { getCachedResponse, setCachedResponse, generateCacheKey } from './geminiCache.ts';
import { generateContentWithTextFallback, getSharedAIClient, safeJsonParse } from './services/aiClient.ts';

function getAIClient() {
  return getSharedAIClient();
}

export interface PresentationTemplateSpec {
  id: string;
  name: string;
  description: string;
  philosophy: string;
  visualAtmosphere: string;
  palette: {
    bg: string;
    text: string;
    title: string;
    subtitle: string;
    accent: string;
  };
  preferredLayouts: string[];
}
export type NeuroSlideTemplateSpec = PresentationTemplateSpec;

export const PRESENTATION_TEMPLATES: Record<string, PresentationTemplateSpec> = {
  'theme-dark': {
    id: 'theme-dark',
    name: '🌟 Тёмный Графит',
    description: 'Графитовый обсидиановый фон с контрастной неоновой типографикой',
    philosophy: 'Кинематографичный минимализм: 1 слайд = 1 глубокая мысль, крупный заголовок, ключевая метрика.',
    visualAtmosphere: 'Темная элегантность, контрастные фото, неоновый акцент, стеклянные полупрозрачные карточки фактов.',
    palette: { bg: '0a0f1d', title: '38bdf8', subtitle: '94a3b8', text: 'f8fafc', accent: 'f59e0b' },
    preferredLayouts: ['hero-split', 'stat-highlight', 'bento-grid', 'data-chart', 'key-concept'],
  },
  'theme-bento': {
    id: 'theme-bento',
    name: '🍱 Модульная Бенто-Сетка',
    description: 'Модульная бенто-сетка: разбиение слайда на информационные карточки с четкой визуальной иерархией',
    philosophy: 'Модульная структура: компактные блоки, тезисы в виде информационных карточек, акцент на структурированность.',
    visualAtmosphere: 'Геометрическая гармония, раздельные карточки со скругленными углами, индиго и розовые акценты.',
    palette: { bg: '0f172a', title: '818cf8', subtitle: 'cbd5e1', text: 'ffffff', accent: 'ec4899' },
    preferredLayouts: ['bento-grid', 'comparison-table', 'stat-highlight', 'hero-split'],
  },
  'theme-ivory': {
    id: 'theme-ivory',
    name: '🏛️ Слоновая Кость',
    description: 'Светлый академический стандарт: фарфоровый белый фон с сапфировыми буллетами и швейцарской сеткой',
    philosophy: 'Классическая академическая чистота: идеальная читаемость, воздушные отступы, строгие университетские тезисы.',
    visualAtmosphere: 'Светлый фарфор, чернильная контрастная типографика, глубокий сапфировый акцент.',
    palette: { bg: 'fbfbfa', title: '0f172a', subtitle: '475569', text: '1e293b', accent: '2563eb' },
    preferredLayouts: ['hero-split', 'timeline-roadmap', 'key-concept', 'comparison-table'],
  },
  'theme-biotech': {
    id: 'theme-biotech',
    name: '🌿 Изумрудный Биотех',
    description: 'Экологический и медико-биологический шаблон с глубокими изумрудными и мятными тонами',
    philosophy: 'Органическая наука: фокус на природных явлениях, экосистемах, биохимии, клетках и медицинских открытиях.',
    visualAtmosphere: 'Глубокий изумрудный, мятные маркеры, чистый светлый текст.',
    palette: { bg: '022c22', title: '34d399', subtitle: 'a7f3d0', text: 'f0fdf4', accent: '10b981' },
    preferredLayouts: ['hero-split', 'stat-highlight', 'bento-grid', 'data-chart'],
  },
  'theme-cyber': {
    id: 'theme-cyber',
    name: '⚡ Квантум & Технологии',
    description: 'Технологический шаблон для квантовой физики, микроэлектроники и информатики',
    philosophy: 'Технологический футуризм: акцент на инновациях, алгоритмах, архитектуре чипов и цифровой эволюции.',
    visualAtmosphere: 'Космическая бездна, фиолетовые градиенты, бирюзовые неоновые индикаторы.',
    palette: { bg: '0b0b1a', title: 'a855f7', subtitle: 'cbd5e1', text: 'f5f3ff', accent: '06b6d4' },
    preferredLayouts: ['stat-highlight', 'bento-grid', 'data-chart', 'comparison-table'],
  },
  'theme-academic': {
    id: 'theme-academic',
    name: '🔬 Академический Чистый',
    description: 'Строгий университетский монохромный шаблон со швейцарской типографикой',
    philosophy: 'Абсолютный научный минимализм: нулевой визуальный шум, акцент на доказательствах, гипотезах и выводах.',
    visualAtmosphere: 'Белоснежный фон, глубокий угольный текст, строгие линии разделения.',
    palette: { bg: 'ffffff', title: '18181b', subtitle: '3f3f46', text: '09090b', accent: '4338ca' },
    preferredLayouts: ['timeline-roadmap', 'key-concept', 'stat-highlight', 'comparison-table'],
  },
  'theme-nova': {
    id: 'theme-nova',
    name: '🌌 Неоновая Nova (Presenton)',
    description: 'Лазурные неоновые акценты для технологий и космоса',
    philosophy: 'Технологичный нарратив с выразительной графикой и метриками.',
    visualAtmosphere: 'Глубокий ночной сапфир, неоновый голубой, воздушный текст.',
    palette: { bg: '081225', title: '38bdf8', subtitle: '93c5fd', text: 'f8fafc', accent: '06b6d4' },
    preferredLayouts: ['hero-split', 'data-chart', 'stat-highlight', 'bento-grid'],
  },
  'theme-momentum': {
    id: 'theme-momentum',
    name: '🚀 Моментум (Presenton)',
    description: 'Деловой и проектный стиль с королевским кобальтом',
    philosophy: 'Ясность бизнес-аргументации, структура и доказательная база.',
    visualAtmosphere: 'Хрустящий светлый фон, графитовый шрифт, синий акцент.',
    palette: { bg: 'f8fafc', title: '1e293b', subtitle: '475569', text: '0f172a', accent: '2563eb' },
    preferredLayouts: ['stat-highlight', 'comparison-table', 'data-chart', 'timeline-roadmap'],
  },
  'theme-verdant': {
    id: 'theme-verdant',
    name: '🍃 Вердант (Presenton)',
    description: 'Органический хвойный стиль для экологии и биологии',
    philosophy: 'Гармония данных и природной эстетики.',
    visualAtmosphere: 'Тёплый светло-шалфейный фон, глубокий лесной зелёный.',
    palette: { bg: 'f4f7f4', title: '14532d', subtitle: '166534', text: '1f2937', accent: '15803d' },
    preferredLayouts: ['hero-split', 'bento-grid', 'data-chart', 'key-concept'],
  },
  'theme-dynamic': {
    id: 'theme-dynamic',
    name: '🔥 Динамичный Уголь (Presenton)',
    description: 'Обсидиан с янтарным акцентом для сильных выступлений',
    philosophy: 'Высококонтрастный TED-формат для удержания внимания.',
    visualAtmosphere: 'Глубокий угольный, огненный янтарь, плотная типографика.',
    palette: { bg: '171717', title: 'fb923c', subtitle: 'fed7aa', text: 'fafafa', accent: 'f97316' },
    preferredLayouts: ['stat-highlight', 'key-concept', 'hero-split', 'bento-grid'],
  },
  'theme-pulse': {
    id: 'theme-pulse',
    name: '🩺 Клинический Пульс (Presenton)',
    description: 'Чистый светлый стиль для медицины и естественных наук',
    philosophy: 'Точность данных, стерильная аккуратность и визуальные графики.',
    visualAtmosphere: 'Ледяной голубой фон, темно-синяя типографика.',
    palette: { bg: 'f0f7ff', title: '0f2847', subtitle: '1e40af', text: '1e293b', accent: '0284c7' },
    preferredLayouts: ['data-chart', 'comparison-table', 'stat-highlight', 'bento-grid'],
  },
  'theme-executive': {
    id: 'theme-executive',
    name: '👑 Лидерский Аметист (Presenton)',
    description: 'Статусный стиль для стратегических презентаций и защиты проектов',
    philosophy: 'Стратегическая глубина, убедительные цифры и сильные выводы.',
    visualAtmosphere: 'Темный аметист, лавандовые заголовки.',
    palette: { bg: '0f0a1c', title: 'c084fc', subtitle: 'e9d5ff', text: 'fdf4ff', accent: '9333ea' },
    preferredLayouts: ['hero-split', 'stat-highlight', 'timeline-roadmap', 'comparison-table'],
  },
};

// Backward compatibility aliases
PRESENTATION_TEMPLATES['neuroslide-dark'] = PRESENTATION_TEMPLATES['theme-dark'];
PRESENTATION_TEMPLATES['neuroslide-bento'] = PRESENTATION_TEMPLATES['theme-bento'];
PRESENTATION_TEMPLATES['neuroslide-ivory'] = PRESENTATION_TEMPLATES['theme-ivory'];
PRESENTATION_TEMPLATES['neuroslide-biotech'] = PRESENTATION_TEMPLATES['theme-biotech'];
PRESENTATION_TEMPLATES['neuroslide-cyber'] = PRESENTATION_TEMPLATES['theme-cyber'];
PRESENTATION_TEMPLATES['neuroslide-academic'] = PRESENTATION_TEMPLATES['theme-academic'];

export const NEUROSLIDE_TEMPLATES = PRESENTATION_TEMPLATES;

const SLIDE_RESPONSE_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    slideNumber: { type: Type.INTEGER },
    layout: {
      type: Type.STRING,
      description: 'One of: hero-split, bento-grid, stat-highlight, timeline-roadmap, comparison-table, data-chart, key-concept',
    },
    kicker: { type: Type.STRING, description: 'Short 2-4 word contextual eyebrow label above the headline' },
    title: { type: Type.STRING, description: 'Punchy, insightful headline (3-7 words, never generic like "Введение")' },
    subtitle: { type: Type.STRING, description: 'Crisp 1-sentence clarifying subtitle' },
    bulletPoints: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description: '2-3 high-signal bullet points with **Bold Lead-In:** followed by concrete facts, dates, names, or numbers',
    },
    highlightFact: { type: Type.STRING, description: 'One surprising insight, benchmark, or memorable fact' },
    speakerNotes: { type: Type.STRING, description: 'Natural 35-50 second TED-style presenter monologue with smooth transition to next slide' },
    statValue: { type: Type.STRING, description: 'For stat-highlight layout: big hero number/metric (e.g. "1895", "99.4%", "300 000 км/с")' },
    statLabel: { type: Type.STRING, description: 'For stat-highlight layout: short label under the big number' },
    statContext: { type: Type.STRING, description: 'For stat-highlight layout: 1-sentence explanation why this number matters' },
    cards: {
      type: Type.ARRAY,
      description: 'For bento-grid layout: 3 or 4 modular cards',
      items: {
        type: Type.OBJECT,
        properties: {
          title: { type: Type.STRING },
          body: { type: Type.STRING },
          metric: { type: Type.STRING },
        },
        required: ['title', 'body'],
      },
    },
    timelineSteps: {
      type: Type.ARRAY,
      description: 'For timeline-roadmap layout: 3 or 4 chronological steps or stages',
      items: {
        type: Type.OBJECT,
        properties: {
          period: { type: Type.STRING },
          title: { type: Type.STRING },
          detail: { type: Type.STRING },
        },
        required: ['period', 'title', 'detail'],
      },
    },
    comparison: {
      type: Type.OBJECT,
      description: 'For comparison-table layout: side-by-side comparison',
      properties: {
        leftTitle: { type: Type.STRING },
        leftItems: { type: Type.ARRAY, items: { type: Type.STRING } },
        rightTitle: { type: Type.STRING },
        rightItems: { type: Type.ARRAY, items: { type: Type.STRING } },
      },
      required: ['leftTitle', 'leftItems', 'rightTitle', 'rightItems'],
    },
    chartData: {
      type: Type.OBJECT,
      description: 'For data-chart layout: 4-6 real quantitative data points to plot as bar or line chart',
      properties: {
        title: { type: Type.STRING },
        unit: { type: Type.STRING },
        chartType: { type: Type.STRING, description: 'bar or line' },
        items: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              label: { type: Type.STRING },
              value: { type: Type.NUMBER },
            },
            required: ['label', 'value'],
          },
        },
      },
      required: ['title', 'chartType', 'items'],
    },
    formula: { type: Type.STRING, description: 'Optional KaTeX formula without $ delimiters when relevant to physics/math/chemistry/CS' },
    quote: {
      type: Type.OBJECT,
      description: 'Optional authentic historical or scientific quote for key-concept slides',
      properties: {
        text: { type: Type.STRING },
        author: { type: Type.STRING },
      },
      required: ['text', 'author'],
    },
    webSearchQuery: { type: Type.STRING, description: 'Specific person name, invention, landmark or phenomenon for real photo search' },
    searchTerms: { type: Type.ARRAY, items: { type: Type.STRING } },
    visualConcept: { type: Type.STRING, description: 'Accurate English stock photo search phrase matching this slide' },
    transition: {
      type: Type.OBJECT,
      properties: {
        type: { type: Type.STRING },
        duration: { type: Type.NUMBER },
        direction: { type: Type.STRING },
      },
      required: ['type', 'duration'],
    },
    motionIntent: { type: Type.STRING },
  },
  required: [
    'slideNumber',
    'layout',
    'kicker',
    'title',
    'subtitle',
    'bulletPoints',
    'highlightFact',
    'speakerNotes',
    'webSearchQuery',
    'visualConcept',
  ],
};

const PRESENTATION_RESPONSE_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    title: { type: Type.STRING },
    topic: { type: Type.STRING },
    motionDirector: {
      type: Type.OBJECT,
      properties: {
        intent: { type: Type.STRING },
        pace: { type: Type.STRING },
      },
      required: ['intent', 'pace'],
    },
    slides: {
      type: Type.ARRAY,
      items: SLIDE_RESPONSE_SCHEMA,
    },
  },
  required: ['title', 'topic', 'slides'],
};

const STYLE_PRESET_GUIDANCE: Record<string, string> = {
  'Академический': 'Глубокая доказательная база, точные научные термины, первоисточники, даты, имена исследователей, формулы в KaTeX ($...$), логика от фундаментальных принципов.',
  'TED-выступление': 'Яркий сторителлинг, провокационные вопросы, неожиданные контрасты и парадоксы, 1 сильная идея на слайд, живая харизматичная речь спикера.',
  'Стартап и Питч-дек': 'Фокус на проблеме, масштабе рынка, решении, бизнес-модели, метриках роста и конкурентном преимуществе. Четкие цифры и графики.',
  'Урок для школы': 'Понятные аналогии из жизни, наглядные шаги, вовлекающие факты для запоминания, доступная лексика без потери точности.',
  'Научный отчёт': 'Строгая методология: гипотеза, эксперимент, количественные графики, сравнительный анализ результатов и практические выводы.',
};

function normalizeSlideData(slide: any, idx: number) {
  const defaultTransitions = [
    { type: 'fade' as const, duration: 0.7 },
    { type: 'morph' as const, duration: 0.9 },
    { type: 'push' as const, duration: 0.65, direction: 'left' as const },
    { type: 'reveal' as const, duration: 0.75 },
    { type: 'zoom' as const, duration: 0.8 },
    { type: 'wipe' as const, duration: 0.7, direction: 'right' as const },
  ];

  const validLayouts = new Set([
    'hero-split',
    'bento-grid',
    'stat-highlight',
    'timeline-roadmap',
    'chronicle-step',
    'comparison-table',
    'data-chart',
    'key-concept',
    'metric-cards',
  ]);

  let layout = validLayouts.has(slide.layout)
    ? slide.layout
    : idx === 0
    ? 'hero-split'
    : idx % 3 === 1
    ? 'stat-highlight'
    : idx % 3 === 2
    ? 'bento-grid'
    : 'key-concept';

  // Ensure layout actually has matching payload, or gracefully enrich
  if (layout === 'data-chart' && (!slide.chartData?.items || slide.chartData.items.length < 2)) {
    layout = slide.statValue ? 'stat-highlight' : 'bento-grid';
  }
  if (layout === 'comparison-table' && (!slide.comparison?.leftItems?.length || !slide.comparison?.rightItems?.length)) {
    layout = 'bento-grid';
  }
  if ((layout === 'timeline-roadmap' || layout === 'chronicle-step') && (!slide.timelineSteps || slide.timelineSteps.length < 2)) {
    // Convert bulletPoints to timelineSteps if missing
    if (Array.isArray(slide.bulletPoints) && slide.bulletPoints.length >= 2) {
      slide.timelineSteps = slide.bulletPoints.slice(0, 4).map((bp: string, sIdx: number) => ({
        period: `Этап 0${sIdx + 1}`,
        title: bp.split(':')[0]?.replace(/\*\*/g, '').slice(0, 40) || `Шаг ${sIdx + 1}`,
        detail: bp.includes(':') ? bp.split(':').slice(1).join(':').trim() : bp,
      }));
    }
  }

  const transition =
    slide.transition && slide.transition.type
      ? slide.transition
      : defaultTransitions[idx % defaultTransitions.length];

  return {
    ...slide,
    slideNumber: slide.slideNumber || idx + 1,
    layout,
    kicker: slide.kicker || (idx === 0 ? 'Вводный обзор' : `Раздел 0${idx + 1}`),
    bulletPoints: Array.isArray(slide.bulletPoints) && slide.bulletPoints.length > 0
      ? slide.bulletPoints
      : ['Ключевой тезис раздела'],
    imageMorphId: slide.imageMorphId || 'shared-slide-image',
    transition,
    motionIntent: slide.motionIntent || `Плавный переход ${String(transition.type).toUpperCase()}`,
  };
}

async function resolveSlideImageWithTimeout(
  topic: string,
  title: string,
  webSearchQuery: string,
  visualConcept: string,
  searchTerms: string[],
  idx: number,
  usedUrls: Set<string>
) {
  const timeoutPromise = new Promise<null>((resolve) => setTimeout(() => resolve(null), 6500));
  const result = await Promise.race([
    resolveSlideImage(topic, title, webSearchQuery, visualConcept, searchTerms, idx, usedUrls),
    timeoutPromise,
  ]);
  if (result) return result;
  return {
    url: 'https://images.unsplash.com/photo-1451187580459-43490279c0fa?auto=format&fit=crop&w=1200&q=80',
    thumbnailUrl: 'https://images.unsplash.com/photo-1451187580459-43490279c0fa?auto=format&fit=crop&w=800&q=80',
    proxyUrl: '',
    backupUrls: [],
    author: 'NASA',
    source: 'Curated HD',
    title: topic,
  };
}

export async function generatePresentation(topic: string, details: any, _requestedModel?: string) {
  const slidesCount = Math.min(30, Math.max(3, Number(details?.slidesCount) || 8));
  const templateId = details?.template || 'theme-dark';
  const stylePreset = details?.stylePreset || 'Академический';
  const audience = details?.audience || 'Студенты и профессионалы';
  const goal = details?.goal || 'Глубокий обзор и практические выводы';
  const templateSpec = NEUROSLIDE_TEMPLATES[templateId] || NEUROSLIDE_TEMPLATES['theme-dark'];

  const selfDeck = isSelfPresentationTopic(topic);
  const cacheKey = generateCacheKey('presentation_v3', { topic, slidesCount, templateId, stylePreset, audience, goal, selfDeck });
  const cached = getCachedResponse(cacheKey);
  if (cached) {
    console.info(`[Presentation Cache] Hit for topic: "${topic}"`);
    return cached;
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('Генератор презентаций сейчас временно недоступен. Попробуйте чуть позже.');
  }

  const ai = getAIClient();
  const styleGuidance = STYLE_PRESET_GUIDANCE[stylePreset] || STYLE_PRESET_GUIDANCE['Академический'];

  const systemInstruction = `Ты — ведущий мировой архитектор презентаций (уровня Gamma, Keynote и McKinsey) и блестящий популяризатор науки.
Твоя задача — создавать не сухие отписки с одинаковыми списками, а выдающиеся, визуально разнообразные, содержательные и запоминающиеся презентации.

АБСОЛЮТНЫЕ ПРАВИЛА КАЧЕСТВА:
1. ЯЗЫК: Пиши строго на языке темы пользователя (если тема на русском — на чистом русском; если на монгольском — на монгольском; если на английском — на английском).
2. АНТИ-КЛИШЕ: КАТЕГОРИЧЕСКИ ЗАПРЕЩЕНЫ пустые штампы («В современном динамично развивающемся мире...», «Ни для кого не секрет...», «Важно отметить...», «В заключение хочется сказать...», «Ключевой аспект...»). Начинай сразу с факта, механизма, парадокса или конкретной цифры!
3. ДРАМАТУРГИЯ И СЮЖЕТНАЯ ДУГА (Narrative Arc):
   - Слайд 1 (hero-split): Сильный заголовок-крючок, чёткий контекст и 2–3 опорных тезиса презентации.
   - Внутренние слайды: Развивай тему от первопричин и истории через механизмы, данные и сравнения к практическому влиянию.
   - Финальный слайд (key-concept или hero-split): Мощный синтез, ключевой вывод и перспектива будущего.
4. ВИЗУАЛЬНОЕ РАЗНООБРАЗИЕ МАКЕТОВ (НИКАКИХ ДВУХ ОДИНАКОВЫХ МАКЕТОВ ПОДРЯД!):
   Обязательно чередуй макеты из доступных 7 типов и заполняй их специализированные поля:
   - "hero-split": Заглавный или сюжетный слайд с сильным фото и 2–3 тезисами.
   - "stat-highlight": Обязательно заполни statValue (крупная цифра/год/процент/константа, например "1895" или "300 000 км/с" или "+42%"), statLabel (3–6 слов) и statContext (почему эта цифра важна).
   - "bento-grid": Обязательно заполни массив cards (3 или 4 модульные карточки с полями title, body и опционально metric).
   - "timeline-roadmap": Обязательно заполни массив timelineSteps (3 или 4 этапа с полями period, title, detail).
   - "comparison-table": Обязательно заполни объект comparison (leftTitle, leftItems[2-3], rightTitle, rightItems[2-3] — например, «До прорыва vs После», «Теория vs Практика», «Преимущества vs Ограничения»).
   - "data-chart": Обязательно заполни объект chartData (title, unit, chartType: "bar" или "line", items: 4–6 реальных количественных значений по годам или категориям!). Используй минимум на 1 слайде, если в теме есть эволюция во времени, сравнение масштабов, статистика или показатели.
   - "key-concept": Глубокий принцип, закон или формула. Если тема связана с физикой/математикой/химией/ИИ — добавь formula в формате KaTeX (без $), иначе — quote (точную историческую цитату с автором).
5. ПЛОТНОСТЬ ТЕКСТА:
   - Заголовок: 3–7 слов, передаёт главный инсайт слайда (не «История вопроса», а «1895: Как Попов и Маркони укротили радиоволны»).
   - Тезисы (bulletPoints): ровно 2–3 лаконичных пункта, формат «**Жирный якорь:** конкретный факт или механизм» (12–25 слов на пункт).
   - Формулы в тексте (если есть) оформляй в KaTeX ($...$).
6. РЕЧЬ СПИКЕРА (speakerNotes): Живая, естественная речь увлечённого эксперта на 35–50 секунд с логическим мостиком к следующему слайду.
7. ПОИСК РЕАЛЬНЫХ ФОТО: Для каждого слайда давай максимально точный webSearchQuery (имя изобретателя, конкретное устройство, историческое место или научное явление) и visualConcept на английском.`;

  const selfPresentationContext = selfDeck
    ? `

КОНТЕКСТ О ПЛАТФОРМЕ BILIMORA (используй ТОЛЬКО эти реальные факты — ЗАПРЕЩЕНО выдумывать количество пользователей, выручку, инвестиции, партнёров или награды):
- Название: Bilimora (автор проекта: Амаржаргал / Amarjargal).
- Миссия: бесплатная открытая образовательная платформа для школьников, студентов и участников научных конкурсов (включая «Шаг в будущее»).
- Языки интерфейса и обучения: 3 языка — русский (RU), монгольский (MN), английский (EN).
- Предметы и энциклопедия: 18 школьных и университетских предметов (математика, физика, химия, биология, астрономия, информатика, история, география и др.), атлас научных открытий и карта связей знаний.
- Главный экран: интерактивная 3D-обсерватория с глобусом и картой звёздного неба.
- Интерактивная научная доска: холст с сеткой, точками и осями координат, перо, стрелки/векторы, фигуры, текст, до 6 сохранённых вкладок, экспорт PNG и встроенная проверка решения задачи (verify_attempt, пошаговый разбор, теория и формулы).
- 3D-лаборатория физики и химии: наглядные модели атомов/орбиталей, симуляции и графики параметров.
- Студия презентаций: 7 разных макетов (hero-split, bento-grid, stat-highlight, timeline-roadmap, comparison-table, data-chart, key-concept), формулы KaTeX, заметки спикера и экспорт в автономный HTML и PDF.
- Принцип обучения: сначала попытка и гипотеза ученика, затем подсказки, формулы и проверка ошибок.
- Для каждого слайда указывай webSearchQuery и visualConcept с точным названием раздела интерфейса Bilimora, чтобы автоматически подобрался правильный скриншот:
  • Общий обзор / обложка / 3D-глобус -> "Bilimora hero overview globe"
  • Доска / векторы / проверка решений -> "Bilimora whiteboard checker diagram"
  • 3D-лаборатория / физика / химия -> "Bilimora 3D lab atomic model"
  • Генератор презентаций / слайды / экспорт -> "Bilimora presentation studio slides"
  • 18 предметов / атлас / 3 языка / открытия -> "Bilimora subjects atlas languages"
  • Итоги / развитие / дорожная карта -> "Bilimora ecosystem future roadmap"
- В chartData используй ТОЛЬКО честные количественные характеристики платформы (например: 18 предметов, 7 макетов слайдов, 6 вкладок доски, 3 языка, 12 тем оформления) — НЕ придумывай фейковую статистику посещаемости или прибыли!`
    : '';

  const prompt = `Создай исключительную презентацию из ${slidesCount} слайдов.

ТЕМА: "${topic}"
СТИЛЬ ПОДАЧИ: "${stylePreset}" — ${styleGuidance}
ВИЗУАЛЬНАЯ ТЕМА: "${templateSpec.name}" (${templateSpec.philosophy})
ЦЕЛЕВАЯ АУДИТОРИЯ: "${audience}"
ЦЕЛЬ ПРЕЗЕНТАЦИИ: "${goal}"${selfPresentationContext}

Соблюдай точное количество слайдов: ровно ${slidesCount}. Убедись, что ни один соседний слайд не повторяет макет предыдущего, и используй все подходящие форматы (stat-highlight, bento-grid, timeline-roadmap, comparison-table, data-chart, key-concept, hero-split).`;

  const response = await executeGeminiWithResilience(
    () =>
      generateContentWithTextFallback({
        ai,
        contents: prompt,
        config: {
          systemInstruction,
          responseMimeType: 'application/json',
          responseSchema: PRESENTATION_RESPONSE_SCHEMA,
          thinkingConfig: {
            thinkingLevel: ThinkingLevel.MEDIUM,
          },
        },
        primaryTimeoutMs: 25_000,
        operationName: 'GeneratePresentation',
      }),
    { operationName: 'GeneratePresentation', timeoutMs: 55000, maxRetries: 1 }
  );

  const rawData = safeJsonParse(response.text || '{}');
  if (!rawData.slides || !Array.isArray(rawData.slides) || rawData.slides.length === 0) {
    throw new Error('ИИ вернул пустую структуру слайдов. Попробуйте повторить запрос.');
  }

  rawData.template = templateSpec.id;
  rawData.templateName = templateSpec.name;
  rawData.stylePreset = stylePreset;
  rawData.engine = 'ARCHI Presentation Architect';

  const usedUrls = new Set<string>();
  rawData.slides = await Promise.all(
    rawData.slides.map(async (slide: any, idx: number) => {
      const normalized = normalizeSlideData(slide, idx);
      const imgResult = selfDeck
        ? resolveBilimoraUiImage(
            normalized.title || '',
            normalized.webSearchQuery || '',
            normalized.visualConcept || '',
            idx,
            usedUrls
          )
        : await resolveSlideImageWithTimeout(
            topic,
            normalized.title || '',
            normalized.webSearchQuery || normalized.title || topic,
            normalized.visualConcept || '',
            normalized.searchTerms || [],
            idx,
            usedUrls
          );

      return {
        ...normalized,
        imageUrl: imgResult.url,
        imageThumbnailUrl: imgResult.thumbnailUrl,
        imageProxyUrl: imgResult.proxyUrl,
        backupUrls: imgResult.backupUrls || [],
        imageAuthor: imgResult.author,
        imageSource: imgResult.source,
        imageTitle: imgResult.title,
      };
    })
  );

  setCachedResponse(cacheKey, rawData, 1000 * 60 * 60 * 2);
  return rawData;
}

export async function regenerateSingleSlide(
  topic: string,
  slideNumber: number,
  totalSlides: number = 8,
  stylePreset: string = 'Академический',
  templateId: string = 'theme-dark',
  _modelName?: string
) {
  const ai = getAIClient();
  const templateSpec = NEUROSLIDE_TEMPLATES[templateId] || NEUROSLIDE_TEMPLATES['theme-dark'];

  const prompt = `Ты — профессиональный архитектор презентаций.
Перегенерируй ОДИН слайд под номером ${slideNumber} из ${totalSlides} на тему: "${topic}".
Стиль подачи: "${stylePreset}".
Визуальная тема: "${templateSpec.name}".

Сделай слайд по-настоящему сильным, без воды и штампов, с конкретными цифрами, датами или механизмами.
Выбери наиболее подходящий макет ('hero-split' | 'bento-grid' | 'stat-highlight' | 'timeline-roadmap' | 'comparison-table' | 'data-chart' | 'key-concept') и обязательно заполни его специализированные поля (cards / statValue+statLabel / timelineSteps / comparison / chartData / formula / quote).
Напиши живую речь спикера (speakerNotes) и точный webSearchQuery для поиска реального фото.`;

  const response = await executeGeminiWithResilience(
    () =>
      generateContentWithTextFallback({
        ai,
        contents: prompt,
        config: {
          responseMimeType: 'application/json',
          responseSchema: SLIDE_RESPONSE_SCHEMA,
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        },
        primaryTimeoutMs: 14_000,
        operationName: 'RegenerateSingleSlide',
      }),
    { operationName: 'RegenerateSingleSlide', timeoutMs: 28000, maxRetries: 1 }
  );

  const slide = safeJsonParse(response.text || '{}');
  if (!slide || !slide.title) {
    throw new Error('Не удалось обновить слайд');
  }

  const normalized = normalizeSlideData({ ...slide, slideNumber }, slideNumber - 1);
  const imgResult = isSelfPresentationTopic(topic)
    ? resolveBilimoraUiImage(
        normalized.title,
        normalized.webSearchQuery || '',
        normalized.visualConcept || '',
        slideNumber - 1,
        new Set()
      )
    : await resolveSlideImageWithTimeout(
        topic,
        normalized.title,
        normalized.webSearchQuery || normalized.title || topic,
        normalized.visualConcept || '',
        normalized.searchTerms || [],
        slideNumber - 1,
        new Set()
      );

  return {
    ...normalized,
    imageUrl: imgResult.url,
    imageThumbnailUrl: imgResult.thumbnailUrl,
    imageProxyUrl: imgResult.proxyUrl,
    backupUrls: imgResult.backupUrls || [],
    imageAuthor: imgResult.author,
    imageSource: imgResult.source,
    imageTitle: imgResult.title,
  };
}

export async function refineSingleSlide(
  topic: string,
  currentSlide: any,
  instruction: string,
  totalSlides: number = 8,
  stylePreset: string = 'Академический'
) {
  const ai = getAIClient();

  const prompt = `Ты — редактор и дизайнер презентаций мирового уровня.
Улучши существующий слайд #${currentSlide?.slideNumber || 1} из ${totalSlides} по теме презентации: "${topic}" (стиль: "${stylePreset}").

ИНСТРУКЦИЯ ПОЛЬЗОВАТЕЛЯ:
"${instruction}"

ТЕКУЩИЙ СЛАЙД (JSON):
${JSON.stringify({
    slideNumber: currentSlide?.slideNumber,
    layout: currentSlide?.layout,
    kicker: currentSlide?.kicker,
    title: currentSlide?.title,
    subtitle: currentSlide?.subtitle,
    bulletPoints: currentSlide?.bulletPoints,
    highlightFact: currentSlide?.highlightFact,
    speakerNotes: currentSlide?.speakerNotes,
    statValue: currentSlide?.statValue,
    statLabel: currentSlide?.statLabel,
    cards: currentSlide?.cards,
    timelineSteps: currentSlide?.timelineSteps,
    comparison: currentSlide?.comparison,
    chartData: currentSlide?.chartData,
    formula: currentSlide?.formula,
    quote: currentSlide?.quote,
  })}

Выполни инструкцию максимально точно. Если просят график — выбери layout "data-chart" и заполни chartData с реальными данными. Если просят сравнение — выбери "comparison-table" и заполни comparison. Если просят сделать короче/ярче — оставь суть и убери лишние слова.`;

  const response = await executeGeminiWithResilience(
    () =>
      generateContentWithTextFallback({
        ai,
        contents: prompt,
        config: {
          responseMimeType: 'application/json',
          responseSchema: SLIDE_RESPONSE_SCHEMA,
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        },
        primaryTimeoutMs: 14_000,
        operationName: 'RefineSingleSlide',
      }),
    { operationName: 'RefineSingleSlide', timeoutMs: 28000, maxRetries: 1 }
  );

  const refined = safeJsonParse(response.text || '{}');
  if (!refined || !refined.title) {
    throw new Error('Не удалось улучшить слайд');
  }

  const idx = Math.max(0, (Number(currentSlide?.slideNumber) || 1) - 1);
  const normalized = normalizeSlideData({ ...refined, slideNumber: currentSlide?.slideNumber || idx + 1 }, idx);

  // Keep existing image unless query changed substantially or image missing
  if (currentSlide?.imageUrl && refined.webSearchQuery === currentSlide?.webSearchQuery) {
    return {
      ...currentSlide,
      ...normalized,
    };
  }

  const imgResult = isSelfPresentationTopic(topic)
    ? resolveBilimoraUiImage(
        normalized.title,
        normalized.webSearchQuery || '',
        normalized.visualConcept || '',
        idx,
        new Set()
      )
    : await resolveSlideImageWithTimeout(
        topic,
        normalized.title,
        normalized.webSearchQuery || normalized.title || topic,
        normalized.visualConcept || '',
        normalized.searchTerms || [],
        idx,
        new Set()
      );

  return {
    ...normalized,
    imageUrl: imgResult.url,
    imageThumbnailUrl: imgResult.thumbnailUrl,
    imageProxyUrl: imgResult.proxyUrl,
    backupUrls: imgResult.backupUrls || [],
    imageAuthor: imgResult.author,
    imageSource: imgResult.source,
    imageTitle: imgResult.title,
  };
}
