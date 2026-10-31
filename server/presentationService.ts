import { GoogleGenAI } from '@google/genai';
import { resolveSlideImage } from './imageSearchService.ts';
import { executeGeminiWithResilience, GeminiQuotaExceededError } from './geminiResilience.ts';
import { getCachedResponse, setCachedResponse, generateCacheKey } from './geminiCache.ts';

let aiClient: GoogleGenAI | null = null;

function safeJsonParse(text: string, fallback: any = {}) {
  if (!text) return fallback;
  try {
    return JSON.parse(text);
  } catch (e1) {
    try {
      let cleaned = text.trim();
      if (cleaned.startsWith('```json')) {
        cleaned = cleaned.replace(/^```json\s*/, '');
      } else if (cleaned.startsWith('```')) {
        cleaned = cleaned.replace(/^```\s*/, '');
      }
      if (cleaned.endsWith('```')) {
        cleaned = cleaned.replace(/\s*```$/, '');
      }
      cleaned = cleaned.trim();
      return JSON.parse(cleaned);
    } catch (e2) {
      try {
        const sanitized = text.replace(/[\u0000-\u001F\u007F-\u009F]/g, (ch) => {
          if (ch === '\n') return '\\n';
          if (ch === '\r') return '\\r';
          if (ch === '\t') return '\\t';
          return '';
        });
        let cleaned = sanitized.trim();
        if (cleaned.startsWith('```json')) {
          cleaned = cleaned.replace(/^```json\s*/, '');
        } else if (cleaned.startsWith('```')) {
          cleaned = cleaned.replace(/^```\s*/, '');
        }
        if (cleaned.endsWith('```')) {
          cleaned = cleaned.replace(/\s*```$/, '');
        }
        return JSON.parse(cleaned.trim());
      } catch (e3) {
        console.error("safeJsonParse error in presentationService:", e3);
        return fallback;
      }
    }
  }
}

function getAIClient(): GoogleGenAI {
  if (!aiClient) {
    const apiKey = process.env.GEMINI_API_KEY || '';
    aiClient = new GoogleGenAI({
      apiKey: apiKey,
      httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
    });
  }
  return aiClient;
}

// Presentation Template Archetypes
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
    preferredLayouts: ['hero-split', 'stat-highlight', 'key-concept'],
  },
  'theme-bento': {
    id: 'theme-bento',
    name: '🍱 Модульная Бенто-Сетка',
    description: 'Модульная бенто-сетка: разбиение слайда на информационные карточки с четкой визуальной иерархией',
    philosophy: 'Модульная структура: компактные блоки, тезисы в виде информационных чипов, акцент на структурированность.',
    visualAtmosphere: 'Геометрическая гармония, раздельные карточки со скругленными углами, индиго и розовые акценты.',
    palette: { bg: '0f172a', title: '818cf8', subtitle: 'cbd5e1', text: 'ffffff', accent: 'ec4899' },
    preferredLayouts: ['bento-grid', 'hero-split', 'stat-highlight'],
  },
  'theme-ivory': {
    id: 'theme-ivory',
    name: '🏛️ Слоновая Кость',
    description: 'Светлый академический стандарт: фарфоровый белый фон с сапфировыми буллетами и швейцарской сеткой',
    philosophy: 'Классическая академическая чистота: идеальная читаемость, воздушные отступы, строгие университетские тезисы.',
    visualAtmosphere: 'Светлый фарфор, чернильная контрастная типографика, глубокий сапфировый акцент.',
    palette: { bg: 'fbfbfa', title: '0f172a', subtitle: '475569', text: '1e293b', accent: '2563eb' },
    preferredLayouts: ['hero-split', 'chronicle-step', 'key-concept'],
  },
  'theme-biotech': {
    id: 'theme-biotech',
    name: '🌿 Изумрудный Биотех',
    description: 'Экологический и медико-биологический шаблон с глубокими изумрудными и мятными тонами',
    philosophy: 'Органическая наука: фокус на природных явлениях, экосистемах, биохимии, клетках и медицинских открытиях.',
    visualAtmosphere: 'Глубокий изумрудный, мятные маркеры, чистый светлый текст.',
    palette: { bg: '022c22', title: '34d399', subtitle: 'a7f3d0', text: 'f0fdf4', accent: '10b981' },
    preferredLayouts: ['hero-split', 'stat-highlight', 'bento-grid'],
  },
  'theme-cyber': {
    id: 'theme-cyber',
    name: '⚡ Квантум & Технологии',
    description: 'Технологический шаблон для квантовой физики, микроэлектроники и информатики',
    philosophy: 'Технологический футуризм: акцент на инновациях, алгоритмах, архитектуре чипов и цифровой эволюции.',
    visualAtmosphere: 'Космическая бездна, фиолетовые градиенты, бирюзовые неоновые индикаторы.',
    palette: { bg: '0b0b1a', title: 'a855f7', subtitle: 'cbd5e1', text: 'f5f3ff', accent: '06b6d4' },
    preferredLayouts: ['stat-highlight', 'bento-grid', 'hero-split'],
  },
  'theme-academic': {
    id: 'theme-academic',
    name: '🔬 Академический Чистый',
    description: 'Строгий университетский монохромный шаблон со швейцарской типографикой',
    philosophy: 'Абсолютный научный минимализм: нулевой визуальный шум, акцент на доказательствах, гипотезах и выводах.',
    visualAtmosphere: 'Белоснежный фон, глубокий угольный текст, строгие линии разделения.',
    palette: { bg: 'ffffff', title: '18181b', subtitle: '3f3f46', text: '09090b', accent: '4338ca' },
    preferredLayouts: ['chronicle-step', 'key-concept', 'stat-highlight'],
  },
  // Backward compatibility aliases
  'neuroslide-dark': {
    id: 'theme-dark',
    name: '🌟 Тёмный Графит',
    description: 'Графитовый обсидиановый фон с контрастной неоновой типографикой',
    philosophy: 'Кинематографичный минимализм: 1 слайд = 1 глубокая мысль, крупный заголовок, ключевая метрика.',
    visualAtmosphere: 'Темная элегантность, контрастные фото, неоновый акцент, стеклянные полупрозрачные карточки фактов.',
    palette: { bg: '0a0f1d', title: '38bdf8', subtitle: '94a3b8', text: 'f8fafc', accent: 'f59e0b' },
    preferredLayouts: ['hero-split', 'stat-highlight', 'key-concept'],
  },
  'neuroslide-bento': {
    id: 'theme-bento',
    name: '🍱 Модульная Бенто-Сетка',
    description: 'Модульная бенто-сетка: разбиение слайда на информационные карточки с четкой визуальной иерархией',
    philosophy: 'Модульная структура: компактные блоки, тезисы в виде информационных чипов, акцент на структурированность.',
    visualAtmosphere: 'Геометрическая гармония, раздельные карточки со скругленными углами, индиго и розовые акценты.',
    palette: { bg: '0f172a', title: '818cf8', subtitle: 'cbd5e1', text: 'ffffff', accent: 'ec4899' },
    preferredLayouts: ['bento-grid', 'hero-split', 'stat-highlight'],
  },
  'neuroslide-ivory': {
    id: 'theme-ivory',
    name: '🏛️ Слоновая Кость',
    description: 'Светлый академический стандарт: фарфоровый белый фон с сапфировыми буллетами и швейцарской сеткой',
    philosophy: 'Классическая академическая чистота: идеальная читаемость, воздушные отступы, строгие университетские тезисы.',
    visualAtmosphere: 'Светлый фарфор, чернильная контрастная типографика, глубокий сапфировый акцент.',
    palette: { bg: 'fbfbfa', title: '0f172a', subtitle: '475569', text: '1e293b', accent: '2563eb' },
    preferredLayouts: ['hero-split', 'chronicle-step', 'key-concept'],
  },
  'neuroslide-biotech': {
    id: 'theme-biotech',
    name: '🌿 Изумрудный Биотех',
    description: 'Экологический и медико-биологический шаблон с глубокими изумрудными и мятными тонами',
    philosophy: 'Органическая наука: фокус на природных явлениях, экосистемах, биохимии, клетках и медицинских открытиях.',
    visualAtmosphere: 'Глубокий изумрудный, мятные маркеры, чистый светлый текст.',
    palette: { bg: '022c22', title: '34d399', subtitle: 'a7f3d0', text: 'f0fdf4', accent: '10b981' },
    preferredLayouts: ['hero-split', 'stat-highlight', 'bento-grid'],
  },
  'neuroslide-cyber': {
    id: 'theme-cyber',
    name: '⚡ Квантум & Технологии',
    description: 'Технологический шаблон для квантовой физики, микроэлектроники и информатики',
    philosophy: 'Технологический футуризм: акцент на инновациях, алгоритмах, архитектуре чипов и цифровой эволюции.',
    visualAtmosphere: 'Космическая бездна, фиолетовые градиенты, бирюзовые неоновые индикаторы.',
    palette: { bg: '0b0b1a', title: 'a855f7', subtitle: 'cbd5e1', text: 'f5f3ff', accent: '06b6d4' },
    preferredLayouts: ['stat-highlight', 'bento-grid', 'hero-split'],
  },
  'neuroslide-academic': {
    id: 'theme-academic',
    name: '🔬 Академический Чистый',
    description: 'Строгий университетский монохромный шаблон со швейцарской типографикой',
    philosophy: 'Абсолютный научный минимализм: нулевой визуальный шум, акцент на доказательствах, гипотезах и выводах.',
    visualAtmosphere: 'Белоснежный фон, глубокий угольный текст, строгие линии разделения.',
    palette: { bg: 'ffffff', title: '18181b', subtitle: '3f3f46', text: '09090b', accent: '4338ca' },
    preferredLayouts: ['chronicle-step', 'key-concept', 'stat-highlight'],
  },
};
export const NEUROSLIDE_TEMPLATES = PRESENTATION_TEMPLATES;

// Curated High-Fidelity Unsplash CDN Asset Catalog (Academic Standard)
interface CuratedPhoto {
  url: string;
  tags: string[];
  description: string;
}

const NEUROSLIDE_IMAGE_CATALOG: Record<string, CuratedPhoto[]> = {
  inventors: [
    {
      url: 'https://images.unsplash.com/photo-1516321318423-f06f85e504b3?auto=format&fit=crop&w=1200&q=80',
      tags: ['radio', 'popov', 'marconi', 'telegraph', 'antenna', 'broadcast', 'signals', 'transmission', 'communication', 'радио', 'попов', 'маркони'],
      description: 'Vintage electrical radio transmission and wireless telegraphy apparatus',
    },
    {
      url: 'https://images.unsplash.com/photo-1513542789411-b6a5d4f31634?auto=format&fit=crop&w=1200&q=80',
      tags: ['tesla', 'edison', 'light bulb', 'electricity', 'current', 'energy', 'power', 'тесла', 'эдисон', 'ток'],
      description: 'Glowing vintage filament incandescent bulb of early electrical engineering',
    },
    {
      url: 'https://images.unsplash.com/photo-1555066931-4365d14bab8c?auto=format&fit=crop&w=1200&q=80',
      tags: ['turing', 'computer', 'code', 'algorithm', 'programming', 'software', 'тюринг', 'компьютер', 'код'],
      description: 'Clean high-contrast software code displayed on widescreen monitor',
    },
    {
      url: 'https://images.unsplash.com/photo-1518770660439-4636190af475?auto=format&fit=crop&w=1200&q=80',
      tags: ['jobs', 'apple', 'microchip', 'processor', 'hardware', 'silicon', 'cpu', 'джобс', 'процессор'],
      description: 'Macro gold-plated silicon computer microprocessor circuit',
    },
  ],
  history: [
    {
      url: 'https://images.unsplash.com/photo-1524654458049-e36be0b40fa9?auto=format&fit=crop&w=1200&q=80',
      tags: ['map', 'europe', 'vintage', 'compass', 'exploration', 'geography', 'borders', 'territory', 'origins', 'карта', 'история', 'путешествие'],
      description: 'Vintage historical map with brass compass and navigational charts',
    },
    {
      url: 'https://images.unsplash.com/photo-1455390582262-044cdead277a?auto=format&fit=crop&w=1200&q=80',
      tags: ['treaty', 'document', 'archive', 'diplomacy', 'signature', 'law', 'manuscript', 'peace', 'agreement', 'документ', 'архив'],
      description: 'Vintage quill pen and historical parchment treaty document',
    },
    {
      url: 'https://images.unsplash.com/photo-1579965342575-16428a7c8881?auto=format&fit=crop&w=1200&q=80',
      tags: ['war', 'battlefield', 'conflict', 'military', 'soldiers', 'battle', 'front', 'heroism', 'война', 'сражение'],
      description: 'Dramatic historical landscape and wartime memorial',
    },
    {
      url: 'https://images.unsplash.com/photo-1544717305-2782549b5136?auto=format&fit=crop&w=1200&q=80',
      tags: ['architecture', 'monument', 'headquarters', 'strategy', 'command', 'capitol', 'архитектура', 'монумент'],
      description: 'Classical neoclassical monument and strategic architecture',
    },
    {
      url: 'https://images.unsplash.com/photo-1461360370896-922624d12aa1?auto=format&fit=crop&w=1200&q=80',
      tags: ['archive', 'old book', 'history', 'chronicle', 'timeline', 'records', 'legacy', 'книга', 'летопись'],
      description: 'Historical archives and rare historical leather-bound books',
    },
  ],
  science: [
    {
      url: 'https://images.unsplash.com/photo-1532094349884-543bc11b234d?auto=format&fit=crop&w=1200&q=80',
      tags: ['einstein', 'physics', 'atom', 'experiment', 'laboratory', 'reactions', 'matter', 'эйнштейн', 'физика', 'химия', 'атом'],
      description: 'Advanced chemistry laboratory glassware with luminous reactant solution',
    },
    {
      url: 'https://images.unsplash.com/photo-1635070041078-e363dbe005cb?auto=format&fit=crop&w=1200&q=80',
      tags: ['quantum', 'computer', 'qubit', 'superconducting', 'cryostat', 'processor', 'квант', 'квантовый'],
      description: 'Futuristic quantum optical computing lattice and laser grid',
    },
    {
      url: 'https://images.unsplash.com/photo-1507413245164-6160d8298b31?auto=format&fit=crop&w=1200&q=80',
      tags: ['laser', 'optics', 'prism', 'light', 'spectrum', 'refraction', 'лазер', 'оптика', 'свет'],
      description: 'Physics laser refraction through optical glass prism splitting light spectrum',
    },
    {
      url: 'https://images.unsplash.com/photo-1451187580459-43490279c0fa?auto=format&fit=crop&w=1200&q=80',
      tags: ['space', 'cosmos', 'orbit', 'earth', 'satellite', 'gravity', 'universe', 'космос', 'вселенная', 'земля'],
      description: 'Planet Earth and illuminated satellite orbit from deep space',
    },
  ],
  biology: [
    {
      url: 'https://images.unsplash.com/photo-1518531933037-91b2f5f229cc?auto=format&fit=crop&w=1200&q=80',
      tags: ['photosynthesis', 'leaf', 'plant', 'sunlight', 'chlorophyll', 'green', 'cells', 'botany', 'листьев', 'растение', 'биология'],
      description: 'Macro photography of translucent green leaf veins absorbing sunlight',
    },
    {
      url: 'https://images.unsplash.com/photo-1530497610245-94d3c16cda28?auto=format&fit=crop&w=1200&q=80',
      tags: ['dna', 'genetics', 'genes', 'molecular', 'helix', 'chromosome', 'biology', 'днк', 'генетика'],
      description: 'High-tech molecular visualization of double helix DNA structure',
    },
    {
      url: 'https://images.unsplash.com/photo-1579154204601-01588f351e67?auto=format&fit=crop&w=1200&q=80',
      tags: ['microscope', 'lab', 'research', 'biology', 'laboratory', 'analysis', 'микроскоп', 'лаборатория'],
      description: 'Clinical laboratory optical microscope and specimen slide analysis',
    },
    {
      url: 'https://images.unsplash.com/photo-1559757175-5700dde675bc?auto=format&fit=crop&w=1200&q=80',
      tags: ['brain', 'neuron', 'neural', 'neuroscience', 'anatomy', 'mind', 'мозг', 'нейрон'],
      description: 'Neurobiological brain mapping with illuminated neural pathways',
    },
  ],
  technology: [
    {
      url: 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&w=1200&q=80',
      tags: ['ai', 'neural network', 'artificial intelligence', 'future', 'cybernetics', 'digital', 'data', 'ии', 'нейросеть', 'технологии'],
      description: 'Abstract high-tech generative 3D wave symbolizing artificial intelligence',
    },
    {
      url: 'https://images.unsplash.com/photo-1518770660439-4636190af475?auto=format&fit=crop&w=1200&q=80',
      tags: ['chip', 'processor', 'microchip', 'hardware', 'semiconductor', 'silicon', 'cpu', 'чип', 'процессор'],
      description: 'Macro gold-plated silicon computer microprocessor circuit',
    },
    {
      url: 'https://images.unsplash.com/photo-1485827404703-89b55fcc595e?auto=format&fit=crop&w=1200&q=80',
      tags: ['robot', 'robotics', 'automation', 'cyber', 'android', 'engineering', 'робот', 'робототехника'],
      description: 'Advanced robotic engineering arm and precision automation',
    },
  ],
  business: [
    {
      url: 'https://images.unsplash.com/photo-1460925895917-afdab827c52f?auto=format&fit=crop&w=1200&q=80',
      tags: ['business', 'finance', 'analytics', 'strategy', 'growth', 'chart', 'startup', 'маркетинг', 'бизнес', 'аналитика', 'стратегия'],
      description: 'Modern corporate financial analytics dashboard and strategy growth charts',
    },
    {
      url: 'https://images.unsplash.com/photo-1552664730-d307ca884978?auto=format&fit=crop&w=1200&q=80',
      tags: ['team', 'meeting', 'office', 'presentation', 'collaboration', 'команда', 'встреча', 'офис'],
      description: 'Corporate executive strategy team collaborating in modern glass boardroom',
    },
  ],
  academic: [
    {
      url: 'https://images.unsplash.com/photo-1497633762265-9d179a990aa6?auto=format&fit=crop&w=1200&q=80',
      tags: ['books', 'library', 'education', 'study', 'knowledge', 'university', 'research', 'книги', 'библиотека', 'образование', 'университет'],
      description: 'Curated university library books and scholarly academic research',
    },
    {
      url: 'https://images.unsplash.com/photo-1509228468518-180dd4864904?auto=format&fit=crop&w=1200&q=80',
      tags: ['math', 'mathematics', 'geometry', 'equations', 'blackboard', 'formula', 'logic', 'математика', 'уравнение', 'формула'],
      description: 'Chalkboard geometry theorems and advanced mathematical equations',
    },
  ],
};

function resolveNeuroSlideImage(topic: string, slideTitle: string, keywords?: string, slideIndex: number = 0): string {
  const fullText = `${topic} ${slideTitle} ${keywords || ''}`.toLowerCase();
  const searchTerms = fullText.split(/[^\wа-яА-ЯёЁ]+/).filter(w => w.length > 2);

  let bestMatchUrl = '';
  let maxScore = 0;

  for (const category of Object.values(NEUROSLIDE_IMAGE_CATALOG)) {
    for (const photo of category) {
      let score = 0;
      for (const tag of photo.tags) {
        if (fullText.includes(tag)) {
          score += tag.length > 4 ? 3 : 2;
        }
      }
      if (score > maxScore) {
        maxScore = score;
        bestMatchUrl = photo.url;
      }
    }
  }

  if (bestMatchUrl && maxScore > 0) {
    return bestMatchUrl;
  }

  // Fallback: cycle through a rich default list based on slideIndex and topic hash so each slide gets a stunning unique photo
  const allPhotos = Object.values(NEUROSLIDE_IMAGE_CATALOG).flat();
  const hash = (topic + slideTitle).split('').reduce((acc, char) => acc + char.charCodeAt(0), 0);
  const selectedPhoto = allPhotos[(hash + slideIndex) % allPhotos.length];
  return selectedPhoto ? selectedPhoto.url : 'https://images.unsplash.com/photo-1460925895917-afdab827c52f?auto=format&fit=crop&w=1200&q=80';
}

export async function generatePresentation(topic: string, details: any, modelName: string) {
  const slidesCount = details?.slidesCount || 6;
  const templateId = details?.template || 'theme-dark';
  const stylePreset = details?.stylePreset || 'Академический';
  const templateSpec = NEUROSLIDE_TEMPLATES[templateId] || NEUROSLIDE_TEMPLATES['theme-dark'];

  const cacheKey = generateCacheKey('presentation', { topic, slidesCount, templateId, stylePreset });
  const cached = getCachedResponse(cacheKey);
  if (cached) {
    console.info(`[Presentation Cache] Hit for topic: "${topic}"`);
    return cached;
  }

  const ai = getAIClient();

  const prompt = `Ты — ведущий профессиональный генератор презентаций уровня NeuroSlide и Gamma с безупречной академической и визуальной эстетикой:
• АРХИТЕКТУРА И СТРУКТУРА: идеальная композиция, оптимальный объем текста, чистый JSON без единой ошибки.
• СТИЛИСТИЧЕСКИЙ ШАБЛОН КОНТЕНТА: "${stylePreset}" (учитывай этот стиль при формировании глубины тезисов, тональности, акцентов и формулировок).
• СТИЛЬ ОФОРМЛЕНИЯ ВИЗУАЛА: "${templateSpec.name}"
  - Философия стиля: ${templateSpec.philosophy}
  - Визуальная атмосфера: ${templateSpec.visualAtmosphere}
  - Палитра: ${JSON.stringify(templateSpec.palette)}
  - Предпочтительные макеты слайдов: ${templateSpec.preferredLayouts.join(', ')}

ТЕМА: "${topic}"
КОЛИЧЕСТВО СЛАЙДОВ: ${slidesCount}
ЦЕЛЕВАЯ АУДИТОРИЯ: "${details?.audience || 'Студенты и профессионалы'}"
ЦЕЛЬ ПРЕЗЕНТАЦИИ: "${details?.goal || 'Образовательный обзор'}"

ПРАВИЛА ОФОРМЛЕНИЯ СЛАЙДОВ:
0. ЖИВОЙ ЯЗЫК И АНТИ-КЛИШЕ (БЕЗ ШАБЛОННОГО ИИ-СТИЛЯ):
   - КАТЕГОРИЧЕСКИ ЗАПРЕЩЕНЫ роботизированные штампы: «В современном динамично развивающемся мире...», «Ни для кого не секрет...», «В заключение хочется отметить...», «Нельзя не упомянуть...», «Является важным аспектом...».
   - Пиши живым, емким, увлекательным языком первоклассного популяризатора науки или спикера TED: конкретные факты, точные имена, парадоксы, открытия, цифры и практические аналогии.
   - Речь спикера (speakerNotes) должна звучать как искренний, естественный рассказ увлеченного человека, а не робота.
1. Заголовок: сильный, емкий (3-6 слов).
2. Подзаголовок: короткое пояснение сути.
3. Буллеты: ровно 2-3 мощных тезиса с максимальной концентрацией полезной информации (без шаблонной "воды").
4. highlightFact: 1 поразительный факт, цитата или числовая метрика темы (начинается с идеи или открытия).
5. speakerNotes: готовая речь спикера для уверенного доклада на 30-45 секунд.
6. layout: выбери наиболее подходящий тип компоновки слайда ('hero-split' | 'bento-grid' | 'stat-highlight' | 'chronicle-step' | 'key-concept').
7. webSearchQuery: ТОЧНЕЙШИЙ поисковый запрос для поиска реальной фотографии в интернете (Яндекс/Google/DuckDuckGo). Если речь идет о создателе/изобретателе/событии — указывай ТОЧНОЕ ИМЯ ЛИЧНОСТИ, НАЗВАНИЕ ИЗОБРЕТЕНИЯ или СОБЫТИЯ!
   Например:
   - для темы "Кто создал радио": "Александр Степанович Попов изобретатель радио портрет" или "Гульельмо Маркони радио"
   - для темы "Кто создал телефон": "Александр Грэм Белл телефон изобретение"
   - для темы "Периодическая таблица": "Дмитрий Иванович Менделеев портрет химик"
   - для темы "Чингисхан": "Чингисхан монгольская империя портрет"
   - для темы "Кто создал Apple": "Стив Джобс и Стив Возняк 1976 Apple 1"
   - для темы "Квантовый компьютер": "квантовый процессор криостат IBM"
8. searchTerms: массив из 2-3 альтернативных коротких поисковых запросов.
9. visualConcept: точный поисковый запрос на английском языке для стокового фото высокого разрешения.
10. transition: кинематографический переход к слайду ('morph' | 'fade' | 'push' | 'wipe' | 'split' | 'reveal' | 'zoom' | 'cover' | 'uncover' | 'none'). Для слайда 2 используй 'morph', для аналитических слайдов 'push' или 'fade', для ключевых выводов 'zoom' или 'split'.
11. motionIntent: режиссерская цель движения (например: "Плавный Morph ключевого объекта", "Каскадное раскрытие аналитических тезисов").

Верни ответ СТРОГО в формате валидного JSON со следующей структурой:
{
  "title": "Название презентации",
  "topic": "${topic}",
  "template": "${templateSpec.id}",
  "templateName": "${templateSpec.name}",
  "stylePreset": "${stylePreset}",
  "engine": "NeuroSlide & Motion Director Engine",
  "motionDirector": {
    "intent": "Кинематографическая подача с плавным фокусом и Morph-трансформацией",
    "pace": "cinematic"
  },
  "slides": [
    {
      "slideNumber": 1,
      "layout": "hero-split",
      "title": "Лаконичный, мощный заголовок",
      "subtitle": "Короткий подзаголовок",
      "bulletPoints": ["Тезис 1", "Тезис 2", "Тезис 3"],
      "highlightFact": "Главный факт или ключевая цифра",
      "speakerNotes": "Речь спикера для этого слайда",
      "webSearchQuery": "Точное имя создателя, изобретателя или события для поиска фото",
      "searchTerms": ["Запрос 1", "Запрос 2"],
      "visualConcept": "accurate english photography concept matching this slide",
      "imageMorphId": "shared-hero-image",
      "transition": {
        "type": "fade",
        "duration": 0.8,
        "direction": "left"
      },
      "motionIntent": "Плавное появление главного фокуса темы"
    }
  ]
}
Только чистый валидный JSON.`;

  try {
    const response = await executeGeminiWithResilience(
      async () => {
        try {
          return await ai.models.generateContent({
            model: modelName,
            contents: prompt,
            config: {
              responseMimeType: 'application/json',
            },
          });
        } catch (modelErr: any) {
          if (modelErr?.status === 429 || String(modelErr?.message).includes('429') || String(modelErr?.message).includes('RESOURCE_EXHAUSTED')) {
            throw modelErr;
          }
          console.warn(`Primary model ${modelName} encountered error (${modelErr.message}), trying backup model gemini-3.5-flash...`);
          return await ai.models.generateContent({
            model: 'gemini-3.5-flash',
            contents: prompt,
            config: {
              responseMimeType: 'application/json',
            },
          });
        }
      },
      { operationName: 'GeneratePresentation', timeoutMs: 35000, maxRetries: 1 }
    );

    const rawData = safeJsonParse(response.text || '{}');
    if (!rawData.slides || !Array.isArray(rawData.slides)) {
      throw new Error('Invalid slides data');
    }

    rawData.template = templateSpec.id;
    rawData.templateName = templateSpec.name;

    // Concurrently resolve verified real images from Live Web Search / Wikipedia / Wikimedia for every slide
    const usedUrls = new Set<string>();
    const defaultTransitions = [
      { type: 'fade' as const, duration: 0.8 },
      { type: 'morph' as const, duration: 1.0 },
      { type: 'push' as const, duration: 0.7, direction: 'left' as const },
      { type: 'split' as const, duration: 0.8 },
      { type: 'zoom' as const, duration: 0.9 },
      { type: 'wipe' as const, duration: 0.8, direction: 'right' as const },
    ];

    rawData.slides = await Promise.all(
      rawData.slides.map(async (slide: any, idx: number) => {
        const imgResult = await resolveSlideImage(
          topic,
          slide.title || '',
          slide.webSearchQuery || slide.title || topic,
          slide.visualConcept || '',
          slide.searchTerms || [],
          idx,
          usedUrls
        );
        const transition = slide.transition && slide.transition.type
          ? slide.transition
          : defaultTransitions[idx % defaultTransitions.length];

        return {
          ...slide,
          slideNumber: slide.slideNumber || idx + 1,
          layout: slide.layout || (idx === 0 ? 'hero-split' : idx % 2 === 0 ? 'bento-grid' : 'stat-highlight'),
          imageUrl: imgResult.url,
          imageThumbnailUrl: imgResult.thumbnailUrl,
          imageProxyUrl: imgResult.proxyUrl,
          backupUrls: imgResult.backupUrls || [],
          imageAuthor: imgResult.author,
          imageSource: imgResult.source,
          imageTitle: imgResult.title,
          imageMorphId: slide.imageMorphId || 'shared-slide-image',
          transition,
          motionIntent: slide.motionIntent || `Кинематографический переход ${transition.type.toUpperCase()}`,
        };
      })
    );

    setCachedResponse(cacheKey, rawData, 1000 * 60 * 60 * 2);
    return rawData;
  } catch (e: any) {
    if (e instanceof GeminiQuotaExceededError) {
      throw e;
    }
    console.error('Presentation generation failed, activating intelligent fallback', e);
    const usedUrls = new Set<string>();
    const defaultTransitions = [
      { type: 'fade' as const, duration: 0.8 },
      { type: 'morph' as const, duration: 1.0 },
      { type: 'push' as const, duration: 0.7, direction: 'left' as const },
      { type: 'split' as const, duration: 0.8 },
      { type: 'zoom' as const, duration: 0.9 },
      { type: 'wipe' as const, duration: 0.8, direction: 'right' as const },
    ];

    const fallbackSlides = await Promise.all(
      Array.from({ length: slidesCount }).map(async (_, i) => {
        const imgResult = await resolveSlideImage(
          topic,
          `Слайд ${i + 1}: ${topic}`,
          `${topic} слайд ${i + 1}`,
          `${topic} overview slide ${i + 1}`,
          [topic],
          i,
          usedUrls
        );
        const transition = defaultTransitions[i % defaultTransitions.length];
        return {
          slideNumber: i + 1,
          layout: i === 0 ? 'hero-split' : i % 2 === 0 ? 'bento-grid' : 'stat-highlight',
          title: i === 0 ? topic : `Ключевой аспект ${i + 1}: ${topic}`,
          subtitle: i === 0 ? 'Обзор темы и фундаментальные предпосылки' : 'Детальный разбор факторов и практическое значение',
          bulletPoints: [
            'Фундаментальные предпосылки и ключевые действующие лица',
            'Технологический и научный контекст эпохи',
            'Влияние на дальнейшее развитие цивилизации',
          ],
          highlightFact: 'Ключевое историческое событие, определившее развитие эпохи',
          speakerNotes: `На этом слайде мы анализируем центральные аспекты темы ${topic}.`,
          imageUrl: imgResult.url,
          imageThumbnailUrl: imgResult.thumbnailUrl,
          imageProxyUrl: imgResult.proxyUrl,
          backupUrls: imgResult.backupUrls || [],
          imageAuthor: imgResult.author,
          imageSource: imgResult.source,
          imageTitle: imgResult.title,
          imageMorphId: 'shared-slide-image',
          transition,
          motionIntent: `Кинематографический переход ${transition.type.toUpperCase()}`,
        };
      })
    );

    return {
      title: `Презентация: ${topic}`,
      topic,
      template: templateSpec.id,
      templateName: templateSpec.name,
      slides: fallbackSlides,
    };
  }
}

export async function regenerateSingleSlide(
  topic: string,
  slideNumber: number,
  totalSlides: number = 8,
  stylePreset: string = 'Академический',
  templateId: string = 'theme-dark',
  modelName: string = 'gemini-3.8-flash'
) {
  const ai = getAIClient();
  const templateSpec = NEUROSLIDE_TEMPLATES[templateId] || NEUROSLIDE_TEMPLATES['theme-dark'];

  const prompt = `Ты — профессиональный ИИ-дизайнер презентаций.
Перегенерируй ОДИН слайд под номером ${slideNumber} из ${totalSlides} на тему: "${topic}".
Стилистический шаблон: "${stylePreset}".
Шаблон дизайна: "${templateSpec.name}".

Требования:
- Заголовок: емкий, профессиональный (3-6 слов).
- Подзаголовок: четкое пояснение сути.
- Буллеты: ровно 2-3 убедительных тезиса без воды.
- highlightFact: ключевой факт, число или цитата.
- speakerNotes: готовая речь спикера на 30 секунд.
- layout: выбери 'hero-split' | 'bento-grid' | 'stat-highlight' | 'chronicle-step' | 'key-concept'.
- webSearchQuery: точное имя человека/создателя/изобретателя или конкретное название для поиска реального фото в интернете.
- searchTerms: 2-3 альтернативных запроса.
- visualConcept: точный английский поисковый запрос для поиска фотографии.

Верни ответ СТРОГО в формате валидного JSON:
{
  "slideNumber": ${slideNumber},
  "layout": "hero-split",
  "title": "Заголовок",
  "subtitle": "Подзаголовок",
  "bulletPoints": ["Тезис 1", "Тезис 2", "Тезис 3"],
  "highlightFact": "Факт",
  "speakerNotes": "Речь спикера",
  "webSearchQuery": "точное имя изобретателя или объекта",
  "searchTerms": ["запрос 1", "запрос 2"],
  "visualConcept": "accurate english search query"
}
Только чистый JSON.`;

  try {
    const response = await executeGeminiWithResilience(
      async () => {
        try {
          return await ai.models.generateContent({
            model: modelName,
            contents: prompt,
            config: { responseMimeType: 'application/json' },
          });
        } catch (err: any) {
          if (err?.status === 429 || String(err?.message).includes('429') || String(err?.message).includes('RESOURCE_EXHAUSTED')) {
            throw err;
          }
          console.warn(`regenerateSingleSlide: ${modelName} failed (${err.message}), trying gemini-3.5-flash...`);
          return await ai.models.generateContent({
            model: 'gemini-3.5-flash',
            contents: prompt,
            config: { responseMimeType: 'application/json' },
          });
        }
      },
      { operationName: 'RegenerateSingleSlide', timeoutMs: 22000, maxRetries: 1 }
    );

    const slide = safeJsonParse(response.text || '{}');
    const imgResult = await resolveSlideImage(
      topic,
      slide.title || `Слайд ${slideNumber}`,
      slide.webSearchQuery || slide.title || topic,
      slide.visualConcept || '',
      slide.searchTerms || [],
      slideNumber - 1
    );

    return {
      slideNumber,
      layout: slide.layout || 'hero-split',
      title: slide.title || `Слайд ${slideNumber}: ${topic}`,
      subtitle: slide.subtitle || stylePreset,
      bulletPoints: slide.bulletPoints || ['Ключевой аспект', 'Анализ факторов', 'Практический вывод'],
      highlightFact: slide.highlightFact || 'Важнейший показатель темы',
      speakerNotes: slide.speakerNotes || 'Речь спикера к слайду.',
      imageUrl: imgResult.url,
      imageThumbnailUrl: imgResult.thumbnailUrl,
      imageProxyUrl: imgResult.proxyUrl,
      backupUrls: imgResult.backupUrls || [],
      imageAuthor: imgResult.author,
      imageSource: imgResult.source,
      imageTitle: imgResult.title,
    };
  } catch (err: any) {
    if (err instanceof GeminiQuotaExceededError) {
      throw err;
    }
    console.warn('Single slide regen error, using fallback:', err.message);
    const imgResult = await resolveSlideImage(
      topic,
      `Слайд ${slideNumber}: ${topic}`,
      `${topic} слайд ${slideNumber}`,
      '',
      [topic],
      slideNumber - 1
    );
    return {
      slideNumber,
      layout: 'hero-split',
      title: `Обновленный слайд ${slideNumber}: ${topic}`,
      subtitle: 'Анализ ключевых аспектов и развитие темы',
      bulletPoints: ['Новый аналитический ракурс', 'Фактологические доказательства', 'Заключительный вывод'],
      highlightFact: 'Прорывное открытие или ключевой вывод раздела',
      speakerNotes: 'Доклад спикера по данному слайду.',
      imageUrl: imgResult.url,
      imageThumbnailUrl: imgResult.thumbnailUrl,
      imageProxyUrl: imgResult.proxyUrl,
      backupUrls: imgResult.backupUrls || [],
      imageAuthor: imgResult.author,
      imageSource: imgResult.source,
      imageTitle: imgResult.title,
    };
  }
}

