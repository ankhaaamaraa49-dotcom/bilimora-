import { CircuitBreaker } from './utils/circuitBreaker.ts';

// Real Web & Encyclopedia Image Search Service
// Powered by Live Web Search (DuckDuckGo / Bing CDN), Russian & English Wikipedia PageImages,
// Wikimedia Commons API, Unsplash & Pexels APIs with proxy fallback, caching and deduplication.

export interface ImageSearchResult {
  url: string;
  thumbnailUrl: string;
  proxyUrl?: string;
  title: string;
  author?: string;
  source: 'Bilimora UI' | 'Web Search' | 'Wikimedia Commons' | 'Wikipedia' | 'Unsplash' | 'Pexels' | 'Curated HD';
  license?: string;
  width?: number;
  height?: number;
}

export const webImageSearchBreaker = new CircuitBreaker({
  name: 'image-search-web',
  failureThreshold: 4,
  resetTimeoutMs: 25_000,
});

export const wikiImageSearchBreaker = new CircuitBreaker({
  name: 'image-search-wiki',
  failureThreshold: 4,
  resetTimeoutMs: 25_000,
});

// In-memory bounded cache for search queries to reduce latency and rate limits
const SEARCH_CACHE = new Map<string, { data: ImageSearchResult[]; timestamp: number }>();
const CACHE_TTL = 1000 * 60 * 30; // 30 minutes
const MAX_IMAGE_CACHE_ENTRIES = 500;

function writeImageSearchCache(cacheKey: string, data: ImageSearchResult[]): void {
  const now = Date.now();
  if (SEARCH_CACHE.size >= MAX_IMAGE_CACHE_ENTRIES) {
    for (const [k, entry] of SEARCH_CACHE.entries()) {
      if (now - entry.timestamp >= CACHE_TTL) {
        SEARCH_CACHE.delete(k);
      }
    }
    while (SEARCH_CACHE.size >= MAX_IMAGE_CACHE_ENTRIES) {
      const oldestKey = SEARCH_CACHE.keys().next().value;
      if (!oldestKey) break;
      SEARCH_CACHE.delete(oldestKey);
    }
  }
  SEARCH_CACHE.delete(cacheKey);
  SEARCH_CACHE.set(cacheKey, { data, timestamp: now });
}

// Curated high-res Unsplash photos categorized for 100% reliable fallback
const CURATED_FALLBACK_IMAGES = [
  // Space & Astronomy
  {
    url: 'https://images.unsplash.com/photo-1451187580459-43490279c0fa?auto=format&fit=crop&w=1600&q=80',
    title: 'Planet Earth from Space',
    author: 'NASA',
    source: 'Curated HD' as const,
    tags: ['space', 'earth', 'planet', 'astronomy', 'orbit', 'solar system', 'космос', 'планета', 'земля', 'орбита'],
  },
  {
    url: 'https://images.unsplash.com/photo-1614728894747-a83421e2b9c9?auto=format&fit=crop&w=1600&q=80',
    title: 'Solar System and Sun flares',
    author: 'NASA',
    source: 'Curated HD' as const,
    tags: ['sun', 'solar', 'star', 'flare', 'space', 'солнце', 'солнечная система', 'звезда'],
  },
  {
    url: 'https://images.unsplash.com/photo-1614728423169-3f65fd722b7e?auto=format&fit=crop&w=1600&q=80',
    title: 'Planet Mars red surface',
    author: 'NASA / JPL',
    source: 'Curated HD' as const,
    tags: ['mars', 'red planet', 'rover', 'crater', 'марс', 'планета'],
  },
  {
    url: 'https://images.unsplash.com/photo-1506703719100-a0f3a48c0f86?auto=format&fit=crop&w=1600&q=80',
    title: 'Deep cosmic nebula and galaxies',
    author: 'Hubble Space Telescope',
    source: 'Curated HD' as const,
    tags: ['galaxy', 'nebula', 'cosmos', 'universe', 'stars', 'галактика', 'туманность', 'вселенная'],
  },

  // History, Mongolia, Civilizations & Empires
  {
    url: 'https://images.unsplash.com/photo-1524654458049-e36be0b40fa9?auto=format&fit=crop&w=1600&q=80',
    title: 'Vintage historical map and compass',
    author: 'Unsplash Archive',
    source: 'Curated HD' as const,
    tags: ['map', 'history', 'compass', 'vintage', 'exploration', 'borders', 'карта', 'история', 'география'],
  },
  {
    url: 'https://images.unsplash.com/photo-1544717305-2782549b5136?auto=format&fit=crop&w=1600&q=80',
    title: 'Historical architecture and monuments',
    author: 'Architectural Library',
    source: 'Curated HD' as const,
    tags: ['architecture', 'monument', 'empire', 'ancient', 'history', 'архитектура', 'монумент', 'империя'],
  },
  {
    url: 'https://images.unsplash.com/photo-1509316975850-ff9c5deb0cd9?auto=format&fit=crop&w=1600&q=80',
    title: 'Mongolian steppe and dramatic highlands',
    author: 'National Geographic Contributor',
    source: 'Curated HD' as const,
    tags: ['mongolia', 'steppe', 'nomads', 'mountains', 'landscape', 'монголия', 'степь', 'кочевники', 'чингисхан'],
  },
  {
    url: 'https://images.unsplash.com/photo-1461360370896-922624d12aa1?auto=format&fit=crop&w=1600&q=80',
    title: 'Rare manuscripts and historical chronicle',
    author: 'University Archives',
    source: 'Curated HD' as const,
    tags: ['book', 'chronicle', 'manuscript', 'archive', 'history', 'летопись', 'рукопись', 'история'],
  },

  // Startups, Business, Finance & Pitch
  {
    url: 'https://images.unsplash.com/photo-1559136555-9303baea8ebd?auto=format&fit=crop&w=1600&q=80',
    title: 'Startup team collaborating on growth strategy',
    author: 'Startup Stock Photos',
    source: 'Curated HD' as const,
    tags: ['startup', 'business', 'pitch', 'team', 'meeting', 'office', 'стартап', 'бизнес', 'команда', 'инвесторы'],
  },
  {
    url: 'https://images.unsplash.com/photo-1460925895917-afdab827c52f?auto=format&fit=crop&w=1600&q=80',
    title: 'Financial market analytics and growth charts',
    author: 'Financial Times Contributor',
    source: 'Curated HD' as const,
    tags: ['finance', 'chart', 'analytics', 'growth', 'metrics', 'roi', 'финансы', 'график', 'аналитика', 'рост'],
  },
  {
    url: 'https://images.unsplash.com/photo-1553877522-43269d4ea984?auto=format&fit=crop&w=1600&q=80',
    title: 'Modern product design and venture workshop',
    author: 'Creative Studio',
    source: 'Curated HD' as const,
    tags: ['product', 'design', 'ux', 'tech', 'innovation', 'workshop', 'продукт', 'дизайн', 'инновации'],
  },

  // Science, Physics, Technology & AI
  {
    url: 'https://images.unsplash.com/photo-1635070041078-e363dbe005cb?auto=format&fit=crop&w=1600&q=80',
    title: 'Quantum computer cryogenic lattice',
    author: 'IBM Research',
    source: 'Curated HD' as const,
    tags: ['quantum', 'computer', 'cryostat', 'physics', 'processor', 'квантовый', 'компьютер', 'физика'],
  },
  {
    url: 'https://images.unsplash.com/photo-1518770660439-4636190af475?auto=format&fit=crop&w=1600&q=80',
    title: 'Semiconductor silicon microchip architecture',
    author: 'Hardware Lab',
    source: 'Curated HD' as const,
    tags: ['semiconductor', 'chip', 'silicon', 'cpu', 'hardware', 'микрочип', 'процессор', 'кремний'],
  },
  {
    url: 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&w=1600&q=80',
    title: 'Neural network 3D artificial intelligence flow',
    author: 'SHIVA Neural Studio',
    source: 'Curated HD' as const,
    tags: ['ai', 'neural network', 'deep learning', 'algorithm', 'artificial intelligence', 'нейросеть', 'ии', 'алгоритм'],
  },
  {
    url: 'https://images.unsplash.com/photo-1532094349884-543bc11b234d?auto=format&fit=crop&w=1600&q=80',
    title: 'Chemical reaction research laboratory',
    author: 'Science Photo Library',
    source: 'Curated HD' as const,
    tags: ['chemistry', 'lab', 'experiment', 'molecules', 'atom', 'химия', 'лаборатория', 'опыт'],
  },

  // Biology, Medicine, Ecology
  {
    url: 'https://images.unsplash.com/photo-1530497610245-94d3c16cda28?auto=format&fit=crop&w=1600&q=80',
    title: 'DNA double helix molecular genetics',
    author: 'Genomics Institute',
    source: 'Curated HD' as const,
    tags: ['dna', 'genetics', 'genes', 'biology', 'helix', 'днк', 'генетика', 'биология'],
  },
  {
    url: 'https://images.unsplash.com/photo-1518531933037-91b2f5f229cc?auto=format&fit=crop&w=1600&q=80',
    title: 'Photosynthesis leaf macro chlorophyll',
    author: 'Botanical Society',
    source: 'Curated HD' as const,
    tags: ['plant', 'leaf', 'photosynthesis', 'chlorophyll', 'green', 'фотосинтез', 'лист', 'растение', 'биология'],
  },
  {
    url: 'https://images.unsplash.com/photo-1579154204601-01588f351e67?auto=format&fit=crop&w=1600&q=80',
    title: 'Medical optical microscope and specimen cell',
    author: 'Clinical Diagnostics',
    source: 'Curated HD' as const,
    tags: ['microscope', 'cells', 'medicine', 'lab', 'diagnostics', 'микроскоп', 'медицина', 'клетки'],
  },
];

interface BilimoraUiAsset {
  url: string;
  title: string;
  author: string;
  tags: string[];
  preferredOrder: number;
}

export const BILIMORA_UI_ASSETS: BilimoraUiAsset[] = [
  {
    url: '/assets/bilimora-ui/hero-overview.jpg',
    title: 'Bilimora — Главный экран и 3D-обсерватория',
    author: 'Bilimora Interface',
    tags: [
      'bilimora', 'билимора', 'главная', 'обзор', 'платформа', 'сайт', 'проект',
      'интерфейс', 'глобус', 'обсерватория', 'шаг в будущее', 'миссия', 'старт',
      'hero', 'home', 'overview', 'platform', 'website', 'about', 'globe', 'observatory',
      'нүүр', 'платформ', 'ерөнхий', 'бөмбөрцөг', 'танилцуулга',
    ],
    preferredOrder: 0,
  },
  {
    url: '/assets/bilimora-ui/whiteboard-checker.jpg',
    title: 'Bilimora — Интерактивная научная доска и проверка решений',
    author: 'Bilimora Interface',
    tags: [
      'доска', 'самбар', 'whiteboard', 'чертеж', 'вектор', 'схема', 'график',
      'проверка', 'решение', 'задач', 'шаг', 'попытк', 'ошибк', 'разбор', 'подсказк',
      'solver', 'checker', 'verify', 'attempt', 'diagram', 'force', 'canvas', 'draw',
      'шалгалт', 'бодлого', 'зурах', 'алхам', 'формул', 'формула',
    ],
    preferredOrder: 1,
  },
  {
    url: '/assets/bilimora-ui/lab-3d.jpg',
    title: 'Bilimora — 3D-лаборатория физики и химии',
    author: 'Bilimora Interface',
    tags: [
      'лаборатори', '3d', 'опыт', 'эксперимент', 'симуляц', 'молекул', 'атом',
      'орбитал', 'физик', 'хими', 'оптик', 'механик', 'энерг', 'график', 'модель',
      'lab', 'laboratory', 'simulation', 'physics', 'chemistry', 'atom', 'orbital', 'molecular',
      'лаборатори', 'туршилт', 'физик', 'хими', 'атом', 'загвар',
    ],
    preferredOrder: 2,
  },
  {
    url: '/assets/bilimora-ui/presentation-studio.jpg',
    title: 'Bilimora Studio — Генератор презентаций и экспорт HTML/PDF',
    author: 'Bilimora Interface',
    tags: [
      'презентац', 'слайд', 'студи', 'генератор', 'экспорт', 'pptx', 'html', 'pdf',
      'макет', 'шаблон', 'спикер', 'заметк', 'илтгэл', 'дизайн', 'конструктор',
      'presentation', 'slides', 'studio', 'deck', 'export', 'template', 'speaker', 'notes',
      'загвар', 'танилцуулга',
    ],
    preferredOrder: 3,
  },
  {
    url: '/assets/bilimora-ui/subjects-atlas.jpg',
    title: 'Bilimora — 18 предметов, научный атлас и 3 языка',
    author: 'Bilimora Interface',
    tags: [
      'предмет', '18', 'атлас', 'энциклопеди', 'открыт', 'истори', 'язык', 'русск',
      'монгольск', 'английск', 'мультиязычн', 'математик', 'биологи', 'астрономи',
      'информатик', 'хронологи', 'учёны', 'карта', 'архитектур', 'бесплатн',
      'subjects', 'atlas', 'encyclopedia', 'discoveries', 'timeline', 'languages',
      'multilingual', 'biology', 'math', 'astronomy', 'computer', 'ru', 'mn', 'en',
      'хичээл', 'нээлт', 'хэл', 'нэвтэрхий', 'толь',
    ],
    preferredOrder: 4,
  },
  {
    url: '/assets/bilimora-og-card.jpg',
    title: 'Bilimora — Научная экосистема и развитие проекта',
    author: 'Bilimora Interface',
    tags: [
      'экосистем', 'развит', 'будущ', 'инвестиц', 'план', 'дорожн', 'вывод', 'итог',
      'финал', 'контакт', 'перспектив', 'roadmap', 'future', 'vision', 'conclusion',
      'summary', 'ecosystem', 'brand', 'cover', 'обложк', 'мисси', 'дүгнэлт', 'ирээдүй',
    ],
    preferredOrder: 5,
  },
];

export function isSelfPresentationTopic(text: string): boolean {
  if (!text) return false;
  const lower = text.toLowerCase();
  if (/\bbilimora\b|билимор/i.test(lower)) return true;
  if (
    /(про себя|о себе|о сайте|про сайт|про этот сайт|об этом сайте|о платформе|про платформу|об этой платформе|про наш сайт|о нашем сайте|интерфейс сайта|скриншот.{0,20}сайта)/i.test(
      lower
    )
  ) {
    return true;
  }
  if (
    /(about yourself|about this site|about this website|about this platform|about our platform|this app itself|about itself|platform overview)/i.test(
      lower
    )
  ) {
    return true;
  }
  if (
    /(өөрийнхөө тухай|энэ сайтын тухай|энэ платформын тухай|өөрөө өөрийгөө|веб сайтын тухай)/i.test(
      lower
    )
  ) {
    return true;
  }
  return false;
}

export function isBilimoraUiQuery(query: string): boolean {
  if (!query) return false;
  const lower = query.toLowerCase();
  return (
    isSelfPresentationTopic(lower) ||
    /(интерфейс|скриншот|screenshot|ui mockup|site preview|bilimora ui)/i.test(lower)
  );
}

export function getBilimoraUiResults(query: string = '', limit: number = 6): ImageSearchResult[] {
  const lower = query.toLowerCase().trim();
  const tokens = lower.split(/\s+/).filter((t) => t.length >= 2);

  const ranked = [...BILIMORA_UI_ASSETS]
    .map((asset) => {
      let score = 0;
      if (tokens.length > 0) {
        for (const token of tokens) {
          if (asset.title.toLowerCase().includes(token)) score += 3;
          if (asset.tags.some((tag) => tag.includes(token) || token.includes(tag))) score += 2;
        }
      }
      return { asset, score };
    })
    .sort((a, b) => {
      if (b.score !== a.score) return b.score - a.score;
      return a.asset.preferredOrder - b.asset.preferredOrder;
    });

  return ranked.slice(0, limit).map(({ asset }) => ({
    url: asset.url,
    thumbnailUrl: asset.url,
    title: asset.title,
    author: asset.author,
    source: 'Bilimora UI' as const,
    license: 'Bilimora Original Interface',
    width: 1600,
    height: 900,
  }));
}

export function resolveBilimoraUiImage(
  slideTitle: string,
  webSearchQuery?: string,
  visualConcept?: string,
  slideIndex: number = 0,
  usedUrls: Set<string> = new Set()
): {
  url: string;
  thumbnailUrl: string;
  proxyUrl: string;
  backupUrls: string[];
  author: string;
  source: string;
  title: string;
} {
  const text = `${slideTitle || ''} ${webSearchQuery || ''} ${visualConcept || ''}`.toLowerCase();

  const scored = BILIMORA_UI_ASSETS.map((asset) => {
    let score = 0;
    for (const tag of asset.tags) {
      if (text.includes(tag)) {
        score += tag.length >= 5 ? 3 : 2;
      }
    }
    // Always strongly prefer hero overview for slide 1
    if (slideIndex === 0 && asset.url === '/assets/bilimora-ui/hero-overview.jpg') {
      score += 12;
    }
    // Slightly prefer brand cover for closing summary slides if unused
    if (
      asset.url === '/assets/bilimora-og-card.jpg' &&
      /(итог|вывод|финал|roadmap|будущ|дорожн|контакт|перспектив|future|conclusion|summary|дүгнэлт)/.test(text)
    ) {
      score += 6;
    }
    return { asset, score };
  }).sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    return a.asset.preferredOrder - b.asset.preferredOrder;
  });

  const unused = scored.filter(({ asset }) => !usedUrls.has(asset.url));
  const pool = unused.length > 0 ? unused : scored;
  const chosen = pool[0]?.asset || BILIMORA_UI_ASSETS[slideIndex % BILIMORA_UI_ASSETS.length];

  usedUrls.add(chosen.url);
  const backupUrls = scored
    .map((s) => s.asset.url)
    .filter((u) => u !== chosen.url)
    .slice(0, 3);

  return {
    url: chosen.url,
    thumbnailUrl: chosen.url,
    proxyUrl: '',
    backupUrls,
    author: chosen.author,
    source: 'Bilimora UI',
    title: chosen.title,
  };
}

function isAbortOrTimeoutError(err: unknown): boolean {
  if (!err || typeof err !== 'object') return false;
  const name = (err as { name?: string }).name || '';
  const message = (err as { message?: string }).message || '';
  return (
    name === 'AbortError' ||
    name === 'TimeoutError' ||
    /aborted|timed out|timeout/i.test(message)
  );
}

async function fetchWithTimeout(
  url: string,
  init: RequestInit = {},
  timeoutMs: number = 5000
): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, {
      ...init,
      signal: controller.signal,
    });
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Clean search query to extract keywords suitable for search APIs
 */
export function sanitizeSearchQuery(query: string): string {
  if (!query) return '';
  return query
    .replace(/[«»""''`]/g, '')
    .replace(/^(фото|картинка|изображение|слайд|photo of|image of|picture of)\s+/i, '')
    .replace(/[^\w\sа-яА-ЯёЁөӨүҮ0-9-]/gi, ' ')
    .trim()
    .split(/\s+/)
    .slice(0, 6)
    .join(' ');
}

/**
 * Live Web Search for Images (powered by DuckDuckGo with high-speed CDN thumbnails)
 * Searches the entire web for real photos, portraits of creators, inventions, diagrams and articles.
 * Throws on timeout/network errors so webImageSearchBreaker opens and fast-fails repeated hangs.
 */
export async function searchWebImages(query: string, limit: number = 8): Promise<ImageSearchResult[]> {
  try {
    const cleanQuery = sanitizeSearchQuery(query);
    if (!cleanQuery) return [];

    const tokenRes = await fetchWithTimeout(
      `https://duckduckgo.com/?q=${encodeURIComponent(cleanQuery)}&t=h_&iax=images&ia=images`,
      {
        headers: {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
          Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
          'Accept-Language': 'ru-RU,ru;q=0.9,en-US;q=0.8,en;q=0.7',
        },
      },
      4500
    );

    if (!tokenRes.ok) return [];
    const html = await tokenRes.text();
    const vqdMatch = html.match(/vqd=(["']?)([\d-]+)\1/) || html.match(/vqd=([0-9-]+)/);
    if (!vqdMatch) return [];

    const vqd = vqdMatch[2] || vqdMatch[1] || vqdMatch[0].replace('vqd=', '').replace(/['"]/g, '');

    const imgUrl = `https://duckduckgo.com/i.js?l=wt-wt&o=json&q=${encodeURIComponent(cleanQuery)}&vqd=${vqd}&f=,,,;&p=1`;
    const imgRes = await fetchWithTimeout(
      imgUrl,
      {
        headers: {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
          Referer: 'https://duckduckgo.com/',
          Accept: 'application/json',
        },
      },
      4500
    );

    if (!imgRes.ok) return [];
    const json = await imgRes.json();
    const rawResults = json?.results || [];

    const results: ImageSearchResult[] = [];
    for (const r of rawResults) {
      if (!r.image) continue;
      const directUrl = r.image;
      const thumbUrl = r.thumbnail || directUrl;

      // Filter out invalid/ad URLs
      if (directUrl.includes('doubleclick') || directUrl.includes('googleadservices')) continue;

      let domain = 'Интернет';
      try {
        domain = new URL(directUrl).hostname.replace(/^www\./, '');
      } catch {}

      results.push({
        url: directUrl,
        thumbnailUrl: thumbUrl,
        proxyUrl: `/api/proxy-image?url=${encodeURIComponent(directUrl)}`,
        title: r.title ? r.title.replace(/<[^>]*>/g, '').trim() : 'Веб-изображение',
        author: domain,
        source: 'Web Search',
        license: 'Web Editorial / Open Web',
        width: r.width,
        height: r.height,
      });

      if (results.length >= limit) break;
    }

    return results;
  } catch (err) {
    if (isAbortOrTimeoutError(err)) {
      throw err;
    }
    console.warn('Web image search error:', err instanceof Error ? err.message : String(err));
    throw err;
  }
}

/**
 * Search Wikimedia Commons API (Free, Public Domain / CC, Educational & Historical photos)
 */
async function searchWikimediaCommons(query: string, limit: number = 8): Promise<ImageSearchResult[]> {
  try {
    const cleanQuery = sanitizeSearchQuery(query);
    if (!cleanQuery) return [];

    const url = `https://commons.wikimedia.org/w/api.php?action=query&generator=search&gsrnamespace=6&gsrsearch=${encodeURIComponent(
      cleanQuery
    )}&gsrlimit=${limit * 2}&prop=imageinfo&iiprop=url|dimensions|extmetadata&format=json&origin=*`;

    const res = await fetchWithTimeout(
      url,
      {
        headers: {
          'User-Agent': 'BilimoraAI-PresentationEngine/2.0 (contact: info@bilimora.ai)',
          Accept: 'application/json',
        },
      },
      5500
    );

    if (!res.ok) return [];
    const data = await res.json();
    const pages = data?.query?.pages;
    if (!pages || typeof pages !== 'object') return [];

    const results: ImageSearchResult[] = [];

    for (const pageId of Object.keys(pages)) {
      const page = pages[pageId];
      const imgInfo = page?.imageinfo?.[0];
      if (!imgInfo || !imgInfo.url) continue;

      const imgUrl = imgInfo.url;

      // Only accept photo formats: jpg, jpeg, png, webp
      if (!/\.(jpe?g|png|webp)($|\?)/i.test(imgUrl)) {
        continue;
      }

      const width = imgInfo.width || 0;
      if (width > 0 && width < 300) continue;

      const meta = imgInfo.extmetadata || {};
      const rawArtist = meta.Artist?.value || meta.Credit?.value || '';
      const artist = rawArtist.replace(/<[^>]*>?/gm, '').trim().slice(0, 80);
      const license = meta.LicenseShortName?.value || meta.License?.value || 'Public Domain / CC';
      const rawTitle = page.title ? page.title.replace(/^File:/i, '').replace(/\.[a-zA-Z0-9]+$/, '') : 'Wikimedia Photo';

      results.push({
        url: imgUrl,
        thumbnailUrl: imgUrl,
        proxyUrl: `/api/proxy-image?url=${encodeURIComponent(imgUrl)}`,
        title: rawTitle.replace(/_/g, ' '),
        author: artist || 'Wikimedia Commons',
        source: 'Wikimedia Commons',
        license,
        width,
        height: imgInfo.height,
      });

      if (results.length >= limit) break;
    }

    return results;
  } catch (err) {
    if (!isAbortOrTimeoutError(err)) {
      console.warn('Wikimedia Commons search error:', err instanceof Error ? err.message : String(err));
    }
    return [];
  }
}

/**
 * Search Wikipedia PageImages (Great for articles, entities, countries, planets, inventions)
 */
async function searchWikipediaPageImages(query: string, lang: 'en' | 'ru' = 'ru', limit: number = 6): Promise<ImageSearchResult[]> {
  try {
    const cleanQuery = sanitizeSearchQuery(query);
    if (!cleanQuery) return [];

    const url = `https://${lang}.wikipedia.org/w/api.php?action=query&generator=search&gsrsearch=${encodeURIComponent(
      cleanQuery
    )}&gsrlimit=${limit * 2}&prop=pageimages&piprop=original|thumbnail&pithumbsize=1200&format=json&origin=*`;

    const res = await fetchWithTimeout(
      url,
      {
        headers: {
          'User-Agent': 'BilimoraAI-PresentationEngine/2.0 (contact: info@bilimora.ai)',
          Accept: 'application/json',
        },
      },
      5500
    );

    if (!res.ok) return [];
    const data = await res.json();
    const pages = data?.query?.pages;
    if (!pages || typeof pages !== 'object') return [];

    const results: ImageSearchResult[] = [];
    const queryTokens = cleanQuery.toLowerCase().split(/\s+/).filter((t) => t.length > 2);

    const sortedPages = Object.values(pages).sort((a: any, b: any) => {
      const aTitle = (a.title || '').toLowerCase();
      const bTitle = (b.title || '').toLowerCase();
      const aMatches = queryTokens.filter((tok) => aTitle.includes(tok)).length;
      const bMatches = queryTokens.filter((tok) => bTitle.includes(tok)).length;
      return bMatches - aMatches;
    });

    for (const page of sortedPages as any[]) {
      const orig = page?.original || page?.thumbnail;
      if (!orig || !orig.source) continue;

      const imgUrl = orig.source;
      if (!/\.(jpe?g|png|webp)($|\?)/i.test(imgUrl)) {
        continue;
      }

      results.push({
        url: imgUrl,
        thumbnailUrl: page?.thumbnail?.source || imgUrl,
        proxyUrl: `/api/proxy-image?url=${encodeURIComponent(imgUrl)}`,
        title: page.title || 'Wikipedia Article Illustration',
        author: `Wikipedia (${lang.toUpperCase()})`,
        source: 'Wikipedia',
        license: 'CC BY-SA 4.0 / Public Domain',
        width: orig.width,
        height: orig.height,
      });

      if (results.length >= limit) break;
    }

    return results;
  } catch (err) {
    if (!isAbortOrTimeoutError(err)) {
      console.warn(`Wikipedia (${lang}) search error:`, err instanceof Error ? err.message : String(err));
    }
    return [];
  }
}

/**
 * Search Unsplash API if UNSPLASH_ACCESS_KEY is set in environment
 */
async function searchUnsplashAPI(query: string, limit: number = 6): Promise<ImageSearchResult[]> {
  const accessKey = process.env.UNSPLASH_ACCESS_KEY;
  if (!accessKey) return [];

  try {
    const cleanQuery = sanitizeSearchQuery(query);
    const url = `https://api.unsplash.com/search/photos?query=${encodeURIComponent(cleanQuery)}&per_page=${limit}&orientation=landscape`;

    const res = await fetchWithTimeout(
      url,
      {
        headers: {
          Authorization: `Client-ID ${accessKey}`,
        },
      },
      5500
    );

    if (!res.ok) return [];
    const data = await res.json();
    const photos = data?.results || [];

    return photos.map((p: any) => ({
      url: p.urls?.regular || p.urls?.full,
      thumbnailUrl: p.urls?.small || p.urls?.thumb,
      proxyUrl: `/api/proxy-image?url=${encodeURIComponent(p.urls?.regular || p.urls?.full)}`,
      title: p.description || p.alt_description || 'Unsplash Photography',
      author: p.user?.name || 'Unsplash Artist',
      source: 'Unsplash',
      license: 'Unsplash Free License',
      width: p.width,
      height: p.height,
    }));
  } catch (err) {
    if (!isAbortOrTimeoutError(err)) {
      console.warn('Unsplash API search error:', err instanceof Error ? err.message : String(err));
    }
    return [];
  }
}

/**
 * Search Pexels API if PEXELS_API_KEY is set in environment
 */
async function searchPexelsAPI(query: string, limit: number = 6): Promise<ImageSearchResult[]> {
  const apiKey = process.env.PEXELS_API_KEY;
  if (!apiKey) return [];

  try {
    const cleanQuery = sanitizeSearchQuery(query);
    const url = `https://api.pexels.com/v1/search?query=${encodeURIComponent(cleanQuery)}&per_page=${limit}&orientation=landscape`;

    const res = await fetchWithTimeout(
      url,
      {
        headers: {
          Authorization: apiKey,
        },
      },
      5500
    );

    if (!res.ok) return [];
    const data = await res.json();
    const photos = data?.photos || [];

    return photos.map((p: any) => ({
      url: p.src?.large || p.src?.original,
      thumbnailUrl: p.src?.medium || p.src?.small,
      proxyUrl: `/api/proxy-image?url=${encodeURIComponent(p.src?.large || p.src?.original)}`,
      title: p.alt || 'Pexels High Resolution Photo',
      author: p.photographer || 'Pexels Creator',
      source: 'Pexels',
      license: 'Pexels Free License',
      width: p.width,
      height: p.height,
    }));
  } catch (err) {
    if (!isAbortOrTimeoutError(err)) {
      console.warn('Pexels API search error:', err instanceof Error ? err.message : String(err));
    }
    return [];
  }
}

/**
 * Main function to search real images across Bilimora UI, Web Search, Russian/English Wikipedia, Wikimedia Commons, Unsplash & Pexels
 */
export async function searchRealImages(query: string, limit: number = 12): Promise<ImageSearchResult[]> {
  if (isBilimoraUiQuery(query)) {
    return getBilimoraUiResults(query, limit);
  }

  const clean = sanitizeSearchQuery(query);
  if (!clean) return [];

  const cacheKey = clean.toLowerCase();
  const cached = SEARCH_CACHE.get(cacheKey);
  if (cached && Date.now() - cached.timestamp < CACHE_TTL) {
    return cached.data;
  }

  const isRussian = /[а-яА-ЯёЁ]/.test(clean);

  // Run searches in parallel with circuit-breaker fast-fail protection
  const [webResults, wikiRuResults, wikiEnResults, wikimediaResults, unsplashResults, pexelsResults] = await Promise.all([
    webImageSearchBreaker.execute(() => searchWebImages(clean, limit)).catch(() => [] as ImageSearchResult[]),
    isRussian
      ? wikiImageSearchBreaker.execute(() => searchWikipediaPageImages(clean, 'ru', 6)).catch(() => [] as ImageSearchResult[])
      : Promise.resolve([] as ImageSearchResult[]),
    wikiImageSearchBreaker.execute(() => searchWikipediaPageImages(clean, 'en', 6)).catch(() => [] as ImageSearchResult[]),
    wikiImageSearchBreaker.execute(() => searchWikimediaCommons(clean, limit)).catch(() => [] as ImageSearchResult[]),
    searchUnsplashAPI(clean, limit),
    searchPexelsAPI(clean, limit),
  ]);

  // If query is Russian, prioritize Web search & Russian Wikipedia!
  const combined: ImageSearchResult[] = isRussian
    ? [
        ...webResults,
        ...wikiRuResults,
        ...wikimediaResults,
        ...unsplashResults,
        ...pexelsResults,
        ...wikiEnResults,
      ]
    : [
        ...webResults,
        ...unsplashResults,
        ...pexelsResults,
        ...wikimediaResults,
        ...wikiEnResults,
        ...wikiRuResults,
      ];

  // De-duplicate by URL
  const seenUrls = new Set<string>();
  const uniqueResults: ImageSearchResult[] = [];

  for (const item of combined) {
    if (!item.url || seenUrls.has(item.url)) continue;
    seenUrls.add(item.url);
    uniqueResults.push(item);
    if (uniqueResults.length >= limit) break;
  }

  // If no results from live APIs, search curated pool
  if (uniqueResults.length === 0) {
    const queryLower = clean.toLowerCase();
    const matchedCurated = CURATED_FALLBACK_IMAGES.filter((c) =>
      c.tags.some((t) => queryLower.includes(t.toLowerCase()) || t.toLowerCase().includes(queryLower))
    );

    const fallbacks = (matchedCurated.length > 0 ? matchedCurated : CURATED_FALLBACK_IMAGES).slice(0, limit);
    for (const fb of fallbacks) {
      uniqueResults.push({
        url: fb.url,
        thumbnailUrl: fb.url,
        proxyUrl: `/api/proxy-image?url=${encodeURIComponent(fb.url)}`,
        title: fb.title,
        author: fb.author,
        source: fb.source,
        license: 'Editorial / CC License',
      });
    }
  }

  writeImageSearchCache(cacheKey, uniqueResults);
  return uniqueResults;
}

/**
 * Extracts person, inventor or historical entity from search query
 */
export function extractNamedEntity(text: string): string | null {
  if (!text) return null;
  // Clean punctuation
  const clean = text.replace(/[«»""''`]/g, '');
  // Match 2 or 3 capitalized Cyrillic words (e.g. Александр Степанович Попов, Гульельмо Маркони)
  const ruMatch = clean.match(/[А-ЯЁ][а-яё]+(?:\s+[А-ЯЁ][а-яё]+){1,2}/);
  if (ruMatch && ruMatch[0].length > 5) return ruMatch[0];

  // Match 2 or 3 capitalized Latin words (e.g. Alexander Graham Bell, Nikola Tesla, Steve Jobs)
  const enMatch = clean.match(/[A-Z][a-z]+(?:\s+[A-Z][a-z]+){1,2}/);
  if (enMatch && enMatch[0].length > 5) return enMatch[0];

  return null;
}

/**
 * Resolves a highly relevant, guaranteed valid image for a specific slide
 */
export async function resolveSlideImage(
  topic: string,
  slideTitle: string,
  webSearchQuery?: string,
  visualConcept?: string,
  searchTerms: string[] = [],
  slideIndex: number = 0,
  usedUrls: Set<string> = new Set()
): Promise<{
  url: string;
  thumbnailUrl: string;
  proxyUrl: string;
  backupUrls?: string[];
  author?: string;
  source: string;
  title?: string;
}> {
  // Strategy 0: Direct Named Entity Detection (e.g. "Александр Степанович Попов", "Гульельмо Маркони", "Чингисхан")
  const fullContext = `${webSearchQuery || ''} ${slideTitle || ''} ${topic || ''}`;
  const namedEntity = extractNamedEntity(fullContext);

  if (namedEntity) {
    const isRussian = /[а-яА-ЯёЁ]/.test(namedEntity);
    const entityResults = await Promise.all([
      isRussian ? searchWikipediaPageImages(namedEntity, 'ru', 4) : Promise.resolve([]),
      searchWikipediaPageImages(namedEntity, 'en', 4),
      searchWikimediaCommons(namedEntity, 4),
    ]);
    const merged = [...entityResults[0], ...entityResults[1], ...entityResults[2]];
    const available = merged.filter((r) => !usedUrls.has(r.url) && !usedUrls.has(r.thumbnailUrl));
    if (available.length > 0) {
      const chosen = available[0];
      usedUrls.add(chosen.url);
      usedUrls.add(chosen.thumbnailUrl);
      const backupUrls = available.slice(1, 4).map((r) => r.thumbnailUrl || r.url);
      return {
        url: chosen.url,
        thumbnailUrl: chosen.thumbnailUrl || chosen.url,
        proxyUrl: chosen.proxyUrl || `/api/proxy-image?url=${encodeURIComponent(chosen.url)}`,
        backupUrls,
        author: chosen.author,
        source: chosen.source,
        title: chosen.title,
      };
    }
  }

  // Strategy 1: Targeted Web Search Query from Gemini (e.g. "Александр Степанович Попов изобретатель радио")
  if (webSearchQuery && webSearchQuery.trim().length > 3) {
    const results = await searchRealImages(webSearchQuery.trim(), 8);
    const available = results.filter((r) => !usedUrls.has(r.url) && !usedUrls.has(r.thumbnailUrl));
    if (available.length > 0) {
      const chosen = available[0];
      usedUrls.add(chosen.url);
      usedUrls.add(chosen.thumbnailUrl);
      const backupUrls = available.slice(1, 4).map((r) => r.thumbnailUrl || r.url);
      return {
        url: chosen.url,
        thumbnailUrl: chosen.thumbnailUrl || chosen.url,
        proxyUrl: chosen.proxyUrl || `/api/proxy-image?url=${encodeURIComponent(chosen.url)}`,
        backupUrls,
        author: chosen.author,
        source: chosen.source,
        title: chosen.title,
      };
    }
  }

  // Strategy 2: Array of alternative search terms from Gemini
  if (searchTerms && searchTerms.length > 0) {
    for (const term of searchTerms) {
      if (!term || term.trim().length < 3) continue;
      const results = await searchRealImages(term.trim(), 6);
      const available = results.filter((r) => !usedUrls.has(r.url) && !usedUrls.has(r.thumbnailUrl));
      if (available.length > 0) {
        const chosen = available[0];
        usedUrls.add(chosen.url);
        usedUrls.add(chosen.thumbnailUrl);
        const backupUrls = available.slice(1, 3).map((r) => r.thumbnailUrl || r.url);
        return {
          url: chosen.url,
          thumbnailUrl: chosen.thumbnailUrl || chosen.url,
          proxyUrl: chosen.proxyUrl || `/api/proxy-image?url=${encodeURIComponent(chosen.url)}`,
          backupUrls,
          author: chosen.author,
          source: chosen.source,
          title: chosen.title,
        };
      }
    }
  }

  // Strategy 3: Try visual concept in English (for high-fidelity photography / diagrams)
  if (visualConcept && visualConcept.trim().length > 3) {
    const results = await searchRealImages(visualConcept.trim(), 6);
    const available = results.filter((r) => !usedUrls.has(r.url) && !usedUrls.has(r.thumbnailUrl));
    if (available.length > 0) {
      const chosen = available[0];
      usedUrls.add(chosen.url);
      usedUrls.add(chosen.thumbnailUrl);
      const backupUrls = available.slice(1, 3).map((r) => r.thumbnailUrl || r.url);
      return {
        url: chosen.url,
        thumbnailUrl: chosen.thumbnailUrl || chosen.url,
        proxyUrl: chosen.proxyUrl || `/api/proxy-image?url=${encodeURIComponent(chosen.url)}`,
        backupUrls,
        author: chosen.author,
        source: chosen.source,
        title: chosen.title,
      };
    }
  }

  // Strategy 4: Try specific slide title + topic
  const combinedQuery = `${topic} ${slideTitle}`;
  const results = await searchRealImages(combinedQuery, 8);
  const available = results.filter((r) => !usedUrls.has(r.url) && !usedUrls.has(r.thumbnailUrl));
  if (available.length > 0) {
    const chosen = available[0];
    usedUrls.add(chosen.url);
    usedUrls.add(chosen.thumbnailUrl);
    const backupUrls = available.slice(1, 3).map((r) => r.thumbnailUrl || r.url);
    return {
      url: chosen.url,
      thumbnailUrl: chosen.thumbnailUrl || chosen.url,
      proxyUrl: chosen.proxyUrl || `/api/proxy-image?url=${encodeURIComponent(chosen.url)}`,
      backupUrls,
      author: chosen.author,
      source: chosen.source,
      title: chosen.title,
    };
  }

  // Strategy 5: Try general topic
  const topicResults = await searchRealImages(topic, 10);
  const topicAvailable = topicResults.filter((r) => !usedUrls.has(r.url));
  if (topicAvailable.length > 0) {
    const chosen = topicAvailable[slideIndex % topicAvailable.length] || topicAvailable[0];
    usedUrls.add(chosen.url);
    return {
      url: chosen.url,
      thumbnailUrl: chosen.thumbnailUrl || chosen.url,
      proxyUrl: chosen.proxyUrl || `/api/proxy-image?url=${encodeURIComponent(chosen.url)}`,
      author: chosen.author,
      source: chosen.source,
      title: chosen.title,
    };
  }

  // Strategy 6: High-fidelity curated pool fallback
  const curatedUnused = CURATED_FALLBACK_IMAGES.filter((c) => !usedUrls.has(c.url));
  const pool = curatedUnused.length > 0 ? curatedUnused : CURATED_FALLBACK_IMAGES;
  const hash = (topic + slideTitle).split('').reduce((acc, char) => acc + char.charCodeAt(0), 0);
  const selected = pool[(hash + slideIndex) % pool.length];

  usedUrls.add(selected.url);
  return {
    url: selected.url,
    thumbnailUrl: selected.url,
    proxyUrl: `/api/proxy-image?url=${encodeURIComponent(selected.url)}`,
    author: selected.author,
    source: selected.source,
    title: selected.title,
  };
}
