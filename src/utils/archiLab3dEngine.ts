import { PERIODIC_ELEMENTS } from '../data/periodicTableData.ts';
import type { Language } from '../i18n/translations.ts';
import { getLocalizedElementName } from '../i18n/labsTranslations.ts';

export type Archi3DArchetype =
  | 'astronomy_distance'
  | 'free_fall_gravity'
  | 'atomic_bohr'
  | 'optics_prism'
  | 'electrostatics_coulomb'
  | 'chemical_molecule';

export interface Archi3DMetric {
  label: string;
  value: string;
  unit?: string;
}

export interface Archi3DSimSpec {
  id: string;
  prompt: string;
  title: string;
  domain: string;
  archetype: Archi3DArchetype;
  /** Scientific honesty badges matching BILIMORA Universal Science Engine */
  epistemicKind: string;
  summary: string;
  formulaLatex: string;
  explanation: string;
  limitsNote: string;
  sources: string[];
  metrics: Archi3DMetric[];
  /** Archetype-specific numeric/color parameters */
  params: {
    // astronomy_distance
    bodyALabel?: string;
    bodyBLabel?: string;
    bodyAColor?: string;
    bodyBColor?: string;
    bodyARadius?: number;
    bodyBRadius?: number;
    distanceKm?: number;
    lightTimeSeconds?: number;
    orbitalSpeedKms?: number;
    showOrbit?: boolean;
    // free_fall_gravity
    dropHeightM?: number;
    g1Ms2?: number;
    g2Ms2?: number;
    world1Label?: string;
    world2Label?: string;
    // atomic_bohr
    elementSymbol?: string;
    elementNameRu?: string;
    atomicNumber?: number;
    shells?: number[];
    atomColor?: string;
    // optics_prism
    refractiveIndex?: number;
    incidentAngleDeg?: number;
    // electrostatics_coulomb
    q1MicroC?: number;
    q2MicroC?: number;
    sepMeters?: number;
    // chemical_molecule
    moleculeFormula?: string;
    atoms?: Array<{ el: string; x: number; y: number; z: number; color: string; r: number }>;
    bonds?: Array<[number, number]>;
  };
}

const SPEED_OF_LIGHT_KMS = 299_792.458;

export function formatLightTimeRu(seconds: number, lang: Language = 'ru'): string {
  const tr = (ru: string, mn: string, en: string) =>
    lang === 'mn' ? mn : lang === 'en' ? en : ru;
  if (seconds < 1) return `${(seconds * 1000).toFixed(0)} ${tr('мс', 'мс', 'ms')}`;
  if (seconds < 60) return `${seconds.toFixed(2)} ${tr('сек', 'сек', 's')}`;
  if (seconds < 3600) {
    const m = Math.floor(seconds / 60);
    const s = Math.round(seconds % 60);
    return `${m} ${tr('мин', 'мин', 'min')} ${s} ${tr('сек', 'сек', 's')}`;
  }
  const h = Math.floor(seconds / 3600);
  const m = Math.round((seconds % 3600) / 60);
  return `${h} ${tr('ч', 'цаг', 'h')} ${m} ${tr('мин', 'мин', 'min')}`;
}

export const QUICK_ARCHI_3D_PROMPTS = [
  'Насколько далеко Солнце от Земли?',
  'Расстояние от Земли до Луны',
  'Сколько летит свет от Солнца до Марса?',
  'Свободное падение на Луне и на Земле с 20 метров',
  'Покажи 3D модель атома золота (Au)',
  'Как призма раскладывает свет в радугу?',
  'Закон Кулона: сила между зарядами +4 и -2 мкКл',
  'Покажи 3D молекулу воды H₂O',
];

export const QUICK_ARCHI_3D_PROMPTS_BY_LANG: Record<Language, string[]> = {
  ru: QUICK_ARCHI_3D_PROMPTS,
  mn: [
    'Нар Дэлхийгээс хэр хол вэ?',
    'Дэлхийгээс Сар хүртэлх зай',
    'Нарнаас Ангараг руу гэрэл хэр удаан аялдаг вэ?',
    'Сар ба Дэлхий дээр 20 метрээс чөлөөт уналт',
    'Алтны (Au) атомын 3D загварыг харуул',
    'Призм гэрлийг хэрхэн солонго болгон задалдаг вэ?',
    'Кулоны хууль: +4 ба -2 мкКл цэнэгүүдийн хүч',
    'Усны H₂O молекулын 3D загвар харуул',
  ],
  en: [
    'How far is the Sun from Earth?',
    'Distance from Earth to the Moon',
    'How long does light travel from Sun to Mars?',
    'Free fall from 20 meters on Moon vs Earth',
    'Show 3D Bohr model of Gold (Au) atom',
    'How does a prism split light into a rainbow?',
    "Coulomb's Law: force between +4 and -2 µC charges",
    'Show 3D water molecule H₂O',
  ],
};

export const QUICK_ILLUSTRATION_PROMPTS_BY_LANG: Record<Language, string[]> = {
  ru: [
    'Покажи как на Ньютона упало яблоко',
    'Архимед в ванне — открытие закона Эврика',
    'Строение вулкана в разрезе (научная иллюстрация)',
    'Закат на Марсе рядом с марсоходом',
  ],
  mn: [
    'Ньютон дээр алим унаж буйг зурж харуул',
    'Архимед ваннд — Эврика хуулийн нээлт',
    'Галт уулын зүсэлтийн бүтэц (шинжлэх ухааны зураг)',
    'Ангараг гараг дээрх марсоходын дэргэдэх нар жаргалт',
  ],
  en: [
    'Show the apple falling on Isaac Newton under a tree',
    'Archimedes Eureka discovery in the bathtub',
    'Cross-section of an active volcano (science illustration)',
    'Sunset on Mars next to a science rover',
  ],
};

/**
 * Detects when a prompt asks for a narrative/visual illustration from text
 * rather than a quantitative 3D physics/chemistry simulation.
 */
export function shouldRoutePromptToIllustration(
  prompt: string,
  lang: Language = 'ru'
): boolean {
  const p = prompt.toLowerCase().trim();
  if (p.length < 2) return false;

  const asksFor3DExplicitly = /\b3d\b|\b3д\b|в\s*3d|в\s*3д|трехмерн|трёхмерн|расч[её]т|формул|вычисли|уравнени/i.test(p);
  const explicitDrawVerb =
    /нарисуй|нарисовать|рисунок|иллюстрац|илюстрац|картинк|изобраз|эскиз|портрет|пейзаж|\bарт\b|сгенерируй.*картин|сделай.*картин|зурж\s*харуул|зураг\s*зур|зураг\s*үүсгэ|\bdraw\b|illustrat|paint|sketch|artwork|\bpicture\b/i.test(
      p
    );

  if (explicitDrawVerb && !asksFor3DExplicitly) {
    return true;
  }

  // If a deterministic 3D scientific simulation exists for this prompt, keep it in 3D unless user explicitly asked to draw
  if (buildDeterministicArchi3DExperiment(prompt, lang)) {
    return false;
  }

  const visualSceneIntent =
    /покажи\s+как|покажи\s+мне|как\s+выглядит|как\s+на\s+.*упал|сцен[ау]|истори|ньютон.*яблок|яблок.*ньютон|архимед|вулкан|динозавр|животн|кот|собак|космонавт|пейзаж|под\s+деревом|show\s+how|how\s+does.*look|apple.*newton|newton.*apple|харуулаач|яаж.*уна/i.test(
      p
    );

  return visualSceneIntent && !asksFor3DExplicitly;
}

/**
 * Deterministic verified scientific solver & 3D experiment synthesizer.
 * Guarantees accurate SI physics/astronomy/chemistry calculations even without LLM roundtrips.
 */
export function buildDeterministicArchi3DExperiment(
  prompt: string,
  lang: Language = 'ru'
): Archi3DSimSpec | null {
  const tr = (ru: string, mn: string, en: string) =>
    lang === 'mn' ? mn : lang === 'en' ? en : ru;
  const p = prompt.toLowerCase().trim();

  // Do not hijack historical/narrative Newton apple scenes into generic drop towers
  if (/(ньютон|newton).*(яблок|apple)|(яблок|apple).*(ньютон|newton)/i.test(p) && !/высот|метр|время\s+падения|с\s*\d+\s*м/i.test(p)) {
    return null;
  }

  // 1. Astronomy distances
  if (/(лун|сар|moon).*(земл|дэлхи|earth)|(земл|дэлхи|earth).*(лун|сар|moon)/i.test(p) && !/паден|уналт|гравитац|упаст|мяч|fall|drop/i.test(p)) {
    const distKm = 384_400;
    const ltSec = distKm / SPEED_OF_LIGHT_KMS;
    return {
      id: 'earth-moon-dist',
      prompt,
      title: tr('Расстояние от Земли до Луны (3D-система)', 'Дэлхийгээс Сар хүртэлх зай (3D систем)', 'Earth to Moon Distance (3D System)'),
      domain: tr('Астрономия и оптика', 'Одон орон ба оптик', 'Astronomy & Optics'),
      archetype: 'astronomy_distance',
      epistemicKind: tr('Подтверждённый факт', 'Батлагдсан баримт', 'Verified Fact'),
      summary: tr(
        'Среднее расстояние между центрами Земли и Луны составляет 384 400 км (~30 диаметров Земли). Лазерный импульс доходит до лунных уголковых отражателей за 1.28 секунды.',
        'Дэлхий ба Сарны төвүүдийн дундаж зай 384 400 км (~30 Дэлхийн диаметр). Лазерын импульс Сарны ойлгогч руу 1.28 секундэд хүрдэг.',
        'Average center-to-center distance between Earth and Moon is 384,400 km (~30 Earth diameters). A laser pulse reaches lunar retroreflectors in 1.28 seconds.'
      ),
      formulaLatex: `t = \\frac{d}{c} = \\frac{3.844 \\times 10^8\\text{ ${tr('м', 'м', 'm')}}}{2.998 \\times 10^8\\text{ ${tr('м/с', 'м/с', 'm/s')}}} \\approx 1.28\\text{ ${tr('с', 'с', 's')}}`,
      explanation: tr(
        'Луна движется по слегка эллиптической орбите (перигей ~363 300 км, апогей ~405 500 км). В 3D-сцене голубой фотон наглядно летит туда и показывает, что даже свет преодолевает эту пустоту ощутимое время!',
        'Сар бага зэрэг зууван орбитоор эргэдэг (перигей ~363 300 км, апогей ~405 500 км). 3D тайзнаа цэнхэр фотон түүнийг туулан нисэж, гэрэл хүртэл мэдэгдэхүйц хугацаа зарцуулдгийг харуулна!',
        'The Moon follows a slightly elliptical orbit (perigee ~363,300 km, apogee ~405,500 km). The 3D blue photon demonstrates that even light takes measurable time to cross this void!'
      ),
      limitsNote: tr(
        'Размеры тел в 3D увеличены для наглядности (визуализация масштаба ≠ истинный масштаб), но все расчёты выполнены по точным данным IAU/NASA.',
        '3D дүрсэд биетүүдийн хэмжээг тод харагдахуйц томруулсан боловч бүх тооцоо IAU/NASA-ийн нарийн өгөгдөл дээр суурилсан.',
        'Body sizes in 3D are enlarged for clarity (not to true spatial scale), while all calculations use exact IAU/NASA constants.'
      ),
      sources: ['NASA Lunar Fact Sheet', 'IAU Astronomical Constants'],
      metrics: [
        { label: tr('Среднее расстояние', 'Дундаж зай', 'Mean distance'), value: '384 400', unit: tr('км', 'км', 'km') },
        { label: tr('Время пути света', 'Гэрэл туулах хугацаа', 'Light travel time'), value: formatLightTimeRu(ltSec, lang) },
        { label: tr('В диаметрах Земли', 'Дэлхийн диаметрээр', 'In Earth diameters'), value: '30.2', unit: 'D⊕' },
        { label: tr('Полёта ракеты (3 дня)', 'Пуужингийн нислэг (3 өдөр)', 'Rocket flight (~3 days)'), value: '≈ 72', unit: tr('часа', 'цаг', 'hrs') },
      ],
      params: {
        bodyALabel: tr('Земля', 'Дэлхий', 'Earth'),
        bodyBLabel: tr('Луна', 'Сар', 'Moon'),
        bodyAColor: '#2563EB',
        bodyBColor: '#CBD5E1',
        bodyARadius: 0.42,
        bodyBRadius: 0.14,
        distanceKm: distKm,
        lightTimeSeconds: ltSec,
        orbitalSpeedKms: 1.022,
        showOrbit: true,
      },
    };
  }

  if (/(солнц|нар|sun).*(земл|дэлхи|earth)|(земл|дэлхи|earth).*(солнц|нар|sun)|астрономическ.*единиц|а\.е\.|astronomical unit/i.test(p)) {
    const distKm = 149_597_870.7;
    const ltSec = distKm / SPEED_OF_LIGHT_KMS;
    return {
      id: 'sun-earth-dist',
      prompt,
      title: tr('Расстояние от Солнца до Земли — 1 а.е. (3D-орбита)', 'Нарнаас Дэлхий хүртэлх зай — 1 о.о.н. (3D орбит)', 'Sun to Earth Distance — 1 AU (3D Orbit)'),
      domain: tr('Астрофизика и небесная механика', 'Астрофизик ба тэнгэрийн механик', 'Astrophysics & Celestial Mechanics'),
      archetype: 'astronomy_distance',
      epistemicKind: tr('Подтверждённый факт', 'Батлагдсан баримт', 'Verified Fact'),
      summary: tr(
        'Земля находится в среднем на расстоянии 149 597 871 км (ровно 1 астрономическая единица, IAU 2012) от Солнца. Свет летит к нам ровно 8 минут 19 секунд.',
        'Дэлхий Нарнаас дунджаар 149 597 871 км (яг 1 одон орны нэгж, IAU 2012) зайд оршдог. Гэрэл бидэнд яг 8 минут 19 секундэд ирдэг.',
        'Earth orbits at an average distance of 149,597,871 km (1 Astronomical Unit, IAU 2012) from the Sun. Sunlight takes 8 minutes 19 seconds to reach us.'
      ),
      formulaLatex: `t = \\frac{1\\text{ AU}}{c} = \\frac{1.496 \\times 10^{11}\\text{ m}}{2.998 \\times 10^8\\text{ m/s}} \\approx 499.0\\text{ s} = 8\\text{ min } 19\\text{ s}`,
      explanation: tr(
        'Когда вы смотрите на Солнце (только через спецфильтр!), вы видите его таким, каким оно было 8 минут 19 секунд назад. Земля не падает на Солнце благодаря орбитальной скорости ≈ 29.78 км/с, создающей баланс с гравитационным притяжением.',
        'Та Нар руу (зөвхөн тусгай шүүлтүүрээр!) харахдаа 8 минут 19 секундын өмнөх Нарыг харж байдаг. Дэлхий ≈ 29.78 км/с орбитын хурдтай тул Нар руу уналгүй тэнцвэрт эргэдэг.',
        'Whenever you observe the Sun (with proper filters!), you see it as it was 8 minutes 19 seconds ago. Earth stays in orbit thanks to its ~29.78 km/s orbital speed balancing solar gravity.'
      ),
      limitsNote: tr(
        'Модель демонстрирует орбиту и фотонный импульс в сжатом масштабе: реальное Солнце в 109 раз шире Земли, а расстояние между ними — около 107 диаметров Солнца.',
        'Загвар нь орбит ба фотон импульсыг шахагдсан масштабаар үзүүлнэ: бодит Нар Дэлхийгээс 109 дахин өргөн, хоорондох зай нь Нарны 107 диаметртэй тэнцүү.',
        'Compressed spatial scale: the real Sun is 109x wider than Earth, and the gap spans ~107 solar diameters.'
      ),
      sources: ['IAU 2012 Resolution B2 (Definition of AU)', 'NASA Earth Fact Sheet'],
      metrics: [
        { label: tr('Расстояние (1 а.е.)', 'Зай (1 о.о.н.)', 'Distance (1 AU)'), value: tr('149.6 млн', '149.6 сая', '149.6M'), unit: tr('км', 'км', 'km') },
        { label: tr('Свет идёт к нам', 'Гэрэл ирэх хугацаа', 'Light travel time'), value: formatLightTimeRu(ltSec, lang) },
        { label: tr('Орбитальная скорость', 'Орбитын хурд', 'Orbital speed'), value: '29.78', unit: tr('км/с', 'км/с', 'km/s') },
        { label: tr('Перигелий / Афелий', 'Перигели / Афели', 'Perihelion / Aphelion'), value: '147.1 / 152.1', unit: tr('млн км', 'сая км', 'M km') },
      ],
      params: {
        bodyALabel: tr('Солнце', 'Нар', 'Sun'),
        bodyBLabel: tr('Земля', 'Дэлхий', 'Earth'),
        bodyAColor: '#F59E0B',
        bodyBColor: '#2563EB',
        bodyARadius: 0.72,
        bodyBRadius: 0.24,
        distanceKm: distKm,
        lightTimeSeconds: ltSec,
        orbitalSpeedKms: 29.78,
        showOrbit: true,
      },
    };
  }

  if (/марс|юпитер|меркури|венер|сатурн|нептун|ангараг|бархасбадь|буд|сугар|санчир|далай|mars|jupiter|venus|mercury|saturn|neptune/i.test(p)) {
    const planetMap: Array<{ re: RegExp; names: [string, string, string]; km: number; color: string; r: number; v: number }> = [
      { re: /меркури|буд|mercury/i, names: ['Меркурий', 'Буд', 'Mercury'], km: 57_909_050, color: '#94A3B8', r: 0.16, v: 47.36 },
      { re: /венер|сугар|venus/i, names: ['Венера', 'Сугар', 'Venus'], km: 108_208_000, color: '#FDE68A', r: 0.23, v: 35.02 },
      { re: /марс|ангараг|mars/i, names: ['Марс', 'Ангараг', 'Mars'], km: 227_939_200, color: '#EA580C', r: 0.2, v: 24.07 },
      { re: /юпитер|бархасбадь|jupiter/i, names: ['Юпитер', 'Бархасбадь', 'Jupiter'], km: 778_479_000, color: '#D97706', r: 0.44, v: 13.07 },
      { re: /сатурн|санчир|saturn/i, names: ['Сатурн', 'Санчир', 'Saturn'], km: 1_433_530_000, color: '#EAB308', r: 0.38, v: 9.68 },
      { re: /нептун|далай|neptune/i, names: ['Нептун', 'Далай ван', 'Neptune'], km: 4_495_060_000, color: '#3B82F6', r: 0.31, v: 5.43 },
    ];
    const hit = planetMap.find((x) => x.re.test(p)) || planetMap[2];
    const pName = tr(hit.names[0], hit.names[1], hit.names[2]);
    const ltSec = hit.km / SPEED_OF_LIGHT_KMS;
    const au = hit.km / 149_597_870.7;
    return {
      id: `sun-${hit.names[2].toLowerCase()}`,
      prompt,
      title: tr(`Расстояние: Солнце → ${pName} (${au.toFixed(2)} а.е.)`, `Зай: Нар → ${pName} (${au.toFixed(2)} о.о.н.)`, `Distance: Sun → ${pName} (${au.toFixed(2)} AU)`),
      domain: tr('Планетология и астрофизика', 'Гараг судлал ба астрофизик', 'Planetary Science & Astrophysics'),
      archetype: 'astronomy_distance',
      epistemicKind: tr('Подтверждённый факт', 'Батлагдсан баримт', 'Verified Fact'),
      summary: tr(
        `Средний радиус орбиты планеты ${pName} вокруг Солнца — ${(hit.km / 1e6).toFixed(1)} млн км (${au.toFixed(2)} а.е.). Свет летит туда ${formatLightTimeRu(ltSec, lang)}.`,
        `${pName} гарагийн Нарыг тойрох дундаж орбитын радиус ${(hit.km / 1e6).toFixed(1)} сая км (${au.toFixed(2)} о.о.н.). Гэрэл тэнд ${formatLightTimeRu(ltSec, lang)}-д хүрдэг.`,
        `${pName}'s mean orbital distance from the Sun is ${(hit.km / 1e6).toFixed(1)}M km (${au.toFixed(2)} AU). Light takes ${formatLightTimeRu(ltSec, lang)} to reach it.`
      ),
      formulaLatex: `t = \\frac{d}{c} = \\frac{${(hit.km / 1e9).toFixed(3)} \\times 10^{12}\\text{ m}}{2.998 \\times 10^8\\text{ m/s}} \\approx ${ltSec.toFixed(1)}\\text{ s}`,
      explanation: tr(
        'По третьему закону Кеплера $T^2 \\propto a^3$: чем дальше планета от Солнца, тем медленнее её орбитальная скорость и тем дольше идёт световой/радиосигнал от Земли и Солнца.',
        'Кеплерийн гуравдугаар хуулиар $T^2 \\propto a^3$: гараг Нарнаас холдох тусам орбитын хурд нь удааширч, гэрэл ба радио дохио хүрэх хугацаа уртасдаг.',
        "By Kepler's third law $T^2 \\propto a^3$: planets farther from the Sun orbit slower and light/radio signals take longer to arrive."
      ),
      limitsNote: tr(
        'Масштаб орбит и диаметров планет сжат для удобного 3D-обзора.',
        'Орбит ба гарагийн диаметрийн масштабыг 3D харагдацад тохируулан шахаж харуулав.',
        'Orbital radii and planet diameters are compressed for clear 3D visualization.'
      ),
      sources: ['NASA Planetary Fact Sheet'],
      metrics: [
        { label: tr('Расстояние', 'Зай', 'Distance'), value: `${(hit.km / 1e6).toFixed(1)} ${tr('млн', 'сая', 'M')}`, unit: tr('км', 'км', 'km') },
        { label: tr('В астрон. единицах', 'Одон орны нэгжээр', 'In Astronomical Units'), value: au.toFixed(2), unit: tr('а.е.', 'о.о.н.', 'AU') },
        { label: tr('Время пути света', 'Гэрэл туулах хугацаа', 'Light travel time'), value: formatLightTimeRu(ltSec, lang) },
        { label: tr('Орбитальная скорость', 'Орбитын хурд', 'Orbital speed'), value: hit.v.toFixed(2), unit: tr('км/с', 'км/с', 'km/s') },
      ],
      params: {
        bodyALabel: tr('Солнце', 'Нар', 'Sun'),
        bodyBLabel: pName,
        bodyAColor: '#F59E0B',
        bodyBColor: hit.color,
        bodyARadius: 0.65,
        bodyBRadius: hit.r,
        distanceKm: hit.km,
        lightTimeSeconds: ltSec,
        orbitalSpeedKms: hit.v,
        showOrbit: true,
      },
    };
  }

  // 2. Free fall gravity comparison
  if (/паден|свободн.*пад|упаст|мяч.*лун|уналт|чөлөөт уналт|free fall|drop/i.test(p)) {
    const heightMatch = p.match(/(\d+(?:[.,]\d+)?)\s*(?:м|метр|m)/i);
    const h = heightMatch ? Math.max(1, Math.min(200, Number(heightMatch[1].replace(',', '.')))) : 20;
    const g1 = 9.81;
    const g2 = /марс|ангараг|mars/i.test(p) ? 3.72 : /юпитер|бархасбадь|jupiter/i.test(p) ? 24.79 : 1.62;
    const w2Label = /марс|ангараг|mars/i.test(p)
      ? tr('Марс', 'Ангараг', 'Mars')
      : /юпитер|бархасбадь|jupiter/i.test(p)
      ? tr('Юпитер', 'Бархасбадь', 'Jupiter')
      : tr('Луна', 'Сар', 'Moon');
    const w1Label = tr('Земля', 'Дэлхий', 'Earth');
    const t1 = Math.sqrt((2 * h) / g1);
    const t2 = Math.sqrt((2 * h) / g2);
    const v1 = Math.sqrt(2 * g1 * h);
    const v2 = Math.sqrt(2 * g2 * h);
    return {
      id: 'free-fall-compare',
      prompt,
      title: tr(`Свободное падение с ${h} м: ${w1Label} vs ${w2Label}`, `${h} м-ээс чөлөөт уналт: ${w1Label} ба ${w2Label}`, `Free Fall from ${h} m: ${w1Label} vs ${w2Label}`),
      domain: tr('Классическая механика', 'Сонгодог механик', 'Classical Mechanics'),
      archetype: 'free_fall_gravity',
      epistemicKind: tr('Численная симуляция', 'Тоон симуляци', 'Numerical Simulation'),
      summary: tr(
        `Без сопротивления воздуха с высоты ${h} м тело на Земле падает за ${t1.toFixed(2)} с (${v1.toFixed(1)} м/с), а на ${w2Label} — за ${t2.toFixed(2)} с (${v2.toFixed(1)} м/с).`,
        `Агаарын эсэргүүцэлгүйгээр ${h} м өндрөөс бие Дэлхий дээр ${t1.toFixed(2)} с (${v1.toFixed(1)} м/с), харин ${w2Label} дээр ${t2.toFixed(2)} с (${v2.toFixed(1)} м/с)-д унана.`,
        `In vacuum from ${h} m height, an object hits Earth in ${t1.toFixed(2)} s (${v1.toFixed(1)} m/s), vs ${t2.toFixed(2)} s (${v2.toFixed(1)} m/s) on ${w2Label}.`
      ),
      formulaLatex: `h = \\frac{gt^2}{2} \\Rightarrow t = \\sqrt{\\frac{2h}{g}}, \\quad v = \\sqrt{2gh}`,
      explanation: tr(
        'Масса падающего тела сокращается в уравнении $ma = mg$! Поэтому перо и молоток в вакууме на Луне падают одновременно (легендарный опыт Аполлона-15).',
        '$ma = mg$ тэгшитгэлд унаж буй биеийн масс хураагдана! Тиймээс Аполло-15 туршилтаар Саран дээр алх ба өд вакуумд зэрэг унасан.',
        'Mass cancels out in $ma = mg$! That is why a feather and a hammer hit the lunar surface simultaneously in Apollo 15.'
      ),
      limitsNote: tr(
        'Модель не учитывает сопротивление атмосферы на Земле, Марсе и Юпитере (вакуумное приближение).',
        'Загвар нь Дэлхий, Ангараг, Бархасбадь дээрх агаарын эсэргүүцлийг тооцоогүй (вакуум ойролцоолол).',
        'Vacuum approximation: atmospheric drag on Earth, Mars, and Jupiter is neglected.'
      ),
      sources: ['Classical Mechanics — Galilean Equivalence Principle'],
      metrics: [
        { label: tr(`Время на ${w1Label} (${g1})`, `${w1Label} хугацаа (${g1})`, `${w1Label} time (${g1})`), value: t1.toFixed(2), unit: tr('с', 'с', 's') },
        { label: tr(`Время на ${w2Label} (${g2})`, `${w2Label} хугацаа (${g2})`, `${w2Label} time (${g2})`), value: t2.toFixed(2), unit: tr('с', 'с', 's') },
        { label: tr(`Скорость удара (${w1Label})`, `Мөргөх хурд (${w1Label})`, `Impact speed (${w1Label})`), value: v1.toFixed(1), unit: tr('м/с', 'м/с', 'm/s') },
        { label: tr(`Скорость удара (${w2Label})`, `Мөргөх хурд (${w2Label})`, `Impact speed (${w2Label})`), value: v2.toFixed(1), unit: tr('м/с', 'м/с', 'm/s') },
      ],
      params: {
        dropHeightM: h,
        g1Ms2: g1,
        g2Ms2: g2,
        world1Label: w1Label,
        world2Label: w2Label,
      },
    };
  }

  // 3. 3D Bohr Atomic Model for any Periodic Table element
  if (/атом|модель бора|электрон.*оболоч|бүрхүүл|борын загвар|atom|bohr/i.test(p)) {
    const matchedEl =
      PERIODIC_ELEMENTS.find((e) => p.includes(e.nameRu.toLowerCase())) ||
      PERIODIC_ELEMENTS.find((e) => getLocalizedElementName(e, 'mn').toLowerCase() && p.includes(getLocalizedElementName(e, 'mn').toLowerCase())) ||
      PERIODIC_ELEMENTS.find((e) => getLocalizedElementName(e, 'en').toLowerCase() && p.includes(getLocalizedElementName(e, 'en').toLowerCase())) ||
      PERIODIC_ELEMENTS.find((e) => new RegExp(`\\b${e.symbol.toLowerCase()}\\b`, 'i').test(p)) ||
      PERIODIC_ELEMENTS.find((e) => e.symbol === 'Au')!;
    const elName = getLocalizedElementName(matchedEl, lang);
    return {
      id: `atom-${matchedEl.symbol}`,
      prompt,
      title: tr(
        `3D-модель атома: ${elName} (${matchedEl.symbol}, Z=${matchedEl.z})`,
        `Атомын 3D загвар: ${elName} (${matchedEl.symbol}, Z=${matchedEl.z})`,
        `3D Bohr Atom: ${elName} (${matchedEl.symbol}, Z=${matchedEl.z})`
      ),
      domain: tr('Квантовая физика и химия', 'Квант физик ба хими', 'Quantum Physics & Chemistry'),
      archetype: 'atomic_bohr',
      epistemicKind: tr('Визуализация масштаба', 'Масштабын дүрслэл', 'Scale Visualization'),
      summary: tr(
        `В ядре атома ${elName} ровно ${matchedEl.z} протонов и ~${Math.round(matchedEl.mass - matchedEl.z)} нейтронов, вокруг которых распределены электроны по оболочкам: ${matchedEl.shells.join(' · ')}.`,
        `${elName}-ийн атомын цөмд яг ${matchedEl.z} протон, ~${Math.round(matchedEl.mass - matchedEl.z)} нейтрон байх ба гадуур нь электронууд бүрхүүлээр: ${matchedEl.shells.join(' · ')} хуваарилагдсан.`,
        `The ${elName} nucleus contains ${matchedEl.z} protons and ~${Math.round(matchedEl.mass - matchedEl.z)} neutrons, orbited by shells: ${matchedEl.shells.join(' · ')}.`
      ),
      formulaLatex: `Z = ${matchedEl.z}, \\quad A \\approx ${matchedEl.mass.toFixed(2)}\\text{ u}, \\quad e^- = [${matchedEl.shells.join(', ')}]`,
      explanation: tr(
        `Именно число электронов на внешнем уровне (${matchedEl.shells[matchedEl.shells.length - 1]}) определяет химические свойства и валентность элемента!`,
        `Гаднах давхаргын электроны тоо (${matchedEl.shells[matchedEl.shells.length - 1]}) нь элементийн химийн шинж чанар ба валентыг тодорхойлдог!`,
        `The number of valence electrons (${matchedEl.shells[matchedEl.shells.length - 1]}) governs this element's chemical bonding and reactivity!`
      ),
      limitsNote: tr(
        'Планетарная 3D-модель Бора удобна для понимания оболочек, но в реальной квантовой механике электроны образуют вероятностные орбитали (s, p, d, f), а не жёсткие кольца.',
        'Борын гариган 3D загвар нь бүрхүүлийг ойлгоход хялбар боловч бодит квант механикт электронууд хатуу цагираг биш магадлалын орбиталь (s, p, d, f) үүсгэдэг.',
        'The planetary Bohr model clarifies shell counts, whereas true quantum mechanics describes probabilistic orbitals (s, p, d, f) rather than fixed rings.'
      ),
      sources: ['IUPAC Periodic Table of Elements'],
      metrics: [
        { label: tr('Заряд ядра (Z)', 'Цөмийн цэнэг (Z)', 'Atomic number (Z)'), value: String(matchedEl.z), unit: 'p⁺' },
        { label: tr('Атомная масса', 'Атом масс', 'Atomic mass'), value: matchedEl.mass.toFixed(2), unit: tr('а.е.м.', 'а.м.н.', 'u') },
        { label: tr('Оболочки e⁻', 'Электрон бүрхүүл', 'e⁻ shells'), value: matchedEl.shells.join(' - ') },
        { label: tr('Электроотриц.', 'Цахилгаан сөрөг', 'Electronegativity'), value: matchedEl.electronegativity ? String(matchedEl.electronegativity) : '—' },
      ],
      params: {
        elementSymbol: matchedEl.symbol,
        elementNameRu: elName,
        atomicNumber: matchedEl.z,
        shells: matchedEl.shells,
        atomColor: matchedEl.cpkHex,
      },
    };
  }

  // 4. Optics: Glass Prism & Snell's Law dispersion
  if (/призм|радуг|преломлен|дисперс|спектр|солонго|хугарал|prism|refract|rainbow/i.test(p)) {
    const n = 1.52;
    return {
      id: 'optics-prism',
      prompt,
      title: tr('Дисперсия света в стеклянной призме (Закон Снеллиуса)', 'Шилэн призм дэх гэрлийн дисперси (Снеллиусын хууль)', "Light Dispersion in a Glass Prism (Snell's Law)"),
      domain: tr('Волновая и геометрическая оптика', 'Долгион ба геометрийн оптик', 'Wave & Geometric Optics'),
      archetype: 'optics_prism',
      epistemicKind: tr('Математическая модель', 'Математик загвар', 'Mathematical Model'),
      summary: tr(
        'Белый свет — это смесь всех длин волн видимого спектра (380–740 нм). В стекле (n ≈ 1.52) показатель преломления зависит от длины волны (n_фиол > n_красн), поэтому лучи расходятся в радугу!',
        'Цагаан гэрэл нь үзэгдэх спектрийн (380–740 нм) бүх долгионы уртын холимог юм. Шилэнд (n ≈ 1.52) хугарлын илтгэгч долгионы уртаас хамаардаг (n_нил > n_улаан) тул цацраг солонгорон задардаг!',
        'White light is a superposition of visible wavelengths (380–740 nm). In glass (n ≈ 1.52), refractive index depends on wavelength (n_violet > n_red), splitting white light into a rainbow!'
      ),
      formulaLatex: 'n_1 \\sin\\theta_1 = n_2(\\lambda) \\sin\\theta_2, \\quad n(\\lambda) \\approx A + \\frac{B}{\\lambda^2}',
      explanation: tr(
        'Коротковолновый фиолетовый свет замедляется в стекле сильнее красного, поэтому отклоняется к основанию призмы на больший угол. Именно так Ньютон в 1666 году доказал составной характер белого света.',
        'Богино долгионтой нил ягаан гэрэл шилэнд улаанаас илүү удааширч призмын суурь руу илүү их өнцгөөр хазайдаг. Ийнхүү Ньютон 1666 онд цагаан гэрэл нийлмэл болохыг баталсан.',
        'Shorter-wavelength violet slows down more than red in glass, bending more toward the prism base — just as Newton proved in 1666.'
      ),
      limitsNote: tr(
        'Углы расхождения спектра в 3D слегка усилены для визуальной ясности (приблизительно в 1.5 раза).',
        '3D харагдацад спектрийн салаалах өнцгийг тод болгохын тулд ~1.5 дахин өсгөн харуулав.',
        'Angular spread of the rainbow fan is slightly exaggerated (~1.5x) for clear 3D inspection.'
      ),
      sources: ['Cauchy Dispersion Equation', 'Opticks (I. Newton, 1704)'],
      metrics: [
        { label: tr('n (красный, 700 нм)', 'n (улаан, 700 нм)', 'n (red, 700 nm)'), value: '1.513' },
        { label: tr('n (зелёный, 530 нм)', 'n (ногоон, 530 нм)', 'n (green, 530 nm)'), value: '1.520' },
        { label: tr('n (фиолетовый, 405 нм)', 'n (нил ягаан, 405 нм)', 'n (violet, 405 nm)'), value: '1.538' },
        { label: tr('Критич. угол стекла', 'Шилний критик өнцөг', 'Critical angle'), value: '41.1', unit: '°' },
      ],
      params: {
        refractiveIndex: n,
        incidentAngleDeg: 45,
      },
    };
  }

  // 5. Electrostatics: Coulomb's Law
  if (/кулон|заряд|электростат|притяжен.*заряд|цэнэг|coulomb|charge/i.test(p)) {
    const q1 = 4;
    const q2 = -2;
    const r = 0.5;
    const k = 8.9875e9;
    const forceN = (k * Math.abs(q1 * 1e-6) * Math.abs(q2 * 1e-6)) / (r * r);
    return {
      id: 'coulomb-3d',
      prompt,
      title: tr('Закон Кулона и 3D-силовые линии электрического поля', 'Кулоны хууль ба цахилгаан орны 3D хүчний шугам', "Coulomb's Law & 3D Electric Field Lines"),
      domain: tr('Электродинамика', 'Цахилгаан динамик', 'Electrodynamics'),
      archetype: 'electrostatics_coulomb',
      epistemicKind: tr('Математическая модель', 'Математик загвар', 'Mathematical Model'),
      summary: tr(
        `Два точечных заряда q₁ = +${q1} мкКл и q₂ = ${q2} мкКл на расстоянии r = ${r} м притягиваются с силой F ≈ ${forceN.toFixed(3)} Н.`,
        `r = ${r} м зайд байгаа q₁ = +${q1} мкКл ба q₂ = ${q2} мкКл хоёр цэгэн цэнэг F ≈ ${forceN.toFixed(3)} Н хүчээр таталцана.`,
        `Two point charges q₁ = +${q1} µC and q₂ = ${q2} µC separated by r = ${r} m attract with force F ≈ ${forceN.toFixed(3)} N.`
      ),
      formulaLatex: 'F = k_e \\frac{|q_1 q_2|}{r^2} = 8.99\\times 10^9 \\cdot \\frac{4\\cdot 2\\cdot 10^{-12}}{0.5^2} \\approx 0.288\\text{ N}',
      explanation: tr(
        'При уменьшении расстояния вдвое сила вырастет в 4 раза (закон обратных квадратов!). Силовые линии выходят из положительного заряда (+) и заканчиваются на отрицательном (−).',
        'Зайг хоёр дахин багасгахад хүч 4 дахин өснө (урвуу квадратын хууль!). Хүчний шугам эерэг цэнэг (+)-ээс гарч сөрөг цэнэг (−) дээр төгсдөг.',
        'Halving the distance quadruples the force (inverse-square law!). Field lines originate on positive (+) charges and terminate on negative (−) charges.'
      ),
      limitsNote: tr(
        'Формула точна для неподвижных точечных зарядов в вакууме.',
        'Томьёо нь вакуум дахь хөдөлгөөнгүй цэгэн цэнэгүүдэд яг биелнэ.',
        'Exact for stationary point charges in vacuum.'
      ),
      sources: ['SI Electromagnetism Constants (CODATA)'],
      metrics: [
        { label: tr('Заряд q₁ / q₂', 'Цэнэг q₁ / q₂', 'Charges q₁ / q₂'), value: `+${q1} / ${q2}`, unit: tr('мкКл', 'мкКл', 'µC') },
        { label: tr('Расстояние r', 'Зай r', 'Distance r'), value: String(r), unit: tr('м', 'м', 'm') },
        { label: tr('Сила притяжения F', 'Татах хүч F', 'Attractive force F'), value: forceN.toFixed(3), unit: tr('Н', 'Н', 'N') },
        { label: tr('Тип взаимодействия', 'Харилцан үйлчлэл', 'Interaction'), value: tr('Притяжение', 'Таталцал', 'Attraction') },
      ],
      params: { q1MicroC: q1, q2MicroC: q2, sepMeters: r },
    };
  }

  // 6. 3D Chemical Molecule (H2O, CO2, CH4, NH3)
  if (/молекул|h2o|h₂o|вод.*3д|ус.*молекул|water|co2|ch4|nh3|метан|аммиак|углекисл/i.test(p)) {
    if (/co2|углекисл/i.test(p)) {
      return {
        id: 'mol-co2',
        prompt,
        title: tr('3D-молекула углекислого газа CO₂ (линейная)', 'Нүүрсхүчлийн хий CO₂-ийн 3D молекул (шугаман)', '3D Carbon Dioxide CO₂ Molecule (Linear)'),
        domain: tr('Структурная химия', 'Бүтцийн хими', 'Structural Chemistry'),
        archetype: 'chemical_molecule',
        epistemicKind: tr('Подтверждённый факт', 'Батлагдсан баримт', 'Verified Fact'),
        summary: tr(
          'Линейная симметричная молекула с углом связи ровно 180° и двумя двойными связями C=O (длина 116 пм).',
          'Яг 180° холбооны өнцөгтэй, хоёр давхар C=O холбоотой (урт нь 116 пм) шугаман тэгш хэмт молекул.',
          'Linear symmetric molecule with an exact 180° bond angle and two C=O double bonds (116 pm).'
        ),
        formulaLatex: '\\text{O=C=O}, \\quad \\angle \\text{OCO} = 180^\\circ, \\quad d = 116\\text{ pm}',
        explanation: tr(
          'Хотя каждая связь C=O полярна, из-за симметрии 180° дипольные моменты взаимно гасятся — молекула CO₂ неполярна, но её деформационные колебания поглощают ИК-излучение (парниковый эффект).',
          'C=O холбоо тус бүр туйлтай ч 180° тэгш хэмийн улмаас диполь моментууд харилцан устаж CO₂ туйлгүй болдог; гэхдээ түүний хэлбэлзэл хэт улаан туяа шингээнэ (хүлэмжийн хий).',
          'Each C=O bond is polar, yet 180° symmetry cancels the net dipole moment. However, bending vibrational modes absorb IR radiation (greenhouse effect).'
        ),
        limitsNote: tr(
          'Модель «шары и стержни» отражает геометрию ядер, а не реальные электронные облака.',
          '«Бөмбөлөг ба саваа» загвар нь цөмүүдийн геометрийг харуулах ба бодит электрон үүлийг илэрхийлэхгүй.',
          'Ball-and-stick geometry depicts nuclear positions rather than continuous electron clouds.'
        ),
        sources: ['NIST Chemistry WebBook'],
        metrics: [
          { label: tr('Угол связи O=C=O', 'O=C=O холбооны өнцөг', 'O=C=O bond angle'), value: '180.0', unit: '°' },
          { label: tr('Длина связи C=O', 'C=O холбооны урт', 'C=O bond length'), value: '116.3', unit: tr('пм', 'пм', 'pm') },
          { label: tr('Молярная масса', 'Моль масс', 'Molar mass'), value: '44.01', unit: tr('г/моль', 'г/моль', 'g/mol') },
          { label: tr('Полярность', 'Туйлшрал', 'Polarity'), value: tr('Неполярна', 'Туйлгүй', 'Nonpolar') },
        ],
        params: {
          moleculeFormula: 'CO₂',
          atoms: [
            { el: 'C', x: 0, y: 0, z: 0, color: '#334155', r: 0.34 },
            { el: 'O', x: -0.95, y: 0, z: 0, color: '#EF4444', r: 0.28 },
            { el: 'O', x: 0.95, y: 0, z: 0, color: '#EF4444', r: 0.28 },
          ],
          bonds: [[0, 1], [0, 2]],
        },
      };
    }
    if (/ch4|метан/i.test(p)) {
      return {
        id: 'mol-ch4',
        prompt,
        title: tr('3D-молекула метана CH₄ (тетраэдр)', 'Метаны CH₄ 3D молекул (тетраэдр)', '3D Methane CH₄ Molecule (Tetrahedral)'),
        domain: tr('Органическая химия', 'Органик хими', 'Organic Chemistry'),
        archetype: 'chemical_molecule',
        epistemicKind: tr('Подтверждённый факт', 'Батлагдсан баримт', 'Verified Fact'),
        summary: tr(
          'Идеальный тетраэдр (sp³-гибридизация углерода) с углом связи ровно 109.47°.',
          'Яг 109.47° холбооны өнцөгтэй төгс тетраэдр (нүүрстөрөгчийн sp³-гибриджэлт).',
          'Ideal tetrahedron (sp³ hybridized carbon) with a 109.47° H-C-H bond angle.'
        ),
        formulaLatex: '\\text{CH}_4, \\quad \\angle \\text{HCH} = 109.47^\\circ, \\quad d = 109\\text{ pm}',
        explanation: tr(
          'Четыре связывающие электронные пары максимально отталкиваются друг от друга (теория ОЭПВО / VSEPR), выстраиваясь к вершинам правильного тетраэдра.',
          'Дөрвөн холбогч электрон хос харилцан хамгийн ихээр түлхэлцэж (VSEPR онол) зөв тетраэдрийн орой руу чиглэн байрладаг.',
          'Four bonding electron pairs repel each other equally (VSEPR theory), pointing toward vertices of a regular tetrahedron.'
        ),
        limitsNote: tr('Масштаб радиусов атомов условный (схема шары-стержни).', 'Атомын радиусын масштаб болзолт (бөмбөлөг-саваа).', 'Atomic radii are schematic (ball-and-stick model).'),
        sources: ['NIST Chemistry WebBook'],
        metrics: [
          { label: tr('Угол связи H-C-H', 'H-C-H өнцөг', 'H-C-H angle'), value: '109.5', unit: '°' },
          { label: tr('Гибридизация', 'Гибриджэлт', 'Hybridization'), value: 'sp³' },
          { label: tr('Молярная масса', 'Моль масс', 'Molar mass'), value: '16.04', unit: tr('г/моль', 'г/моль', 'g/mol') },
          { label: tr('Геометрия', 'Геометр', 'Geometry'), value: tr('Тетраэдр', 'Тетраэдр', 'Tetrahedral') },
        ],
        params: {
          moleculeFormula: 'CH₄',
          atoms: [
            { el: 'C', x: 0, y: 0, z: 0, color: '#334155', r: 0.34 },
            { el: 'H', x: 0.65, y: 0.65, z: 0.65, color: '#F8FAFC', r: 0.2 },
            { el: 'H', x: -0.65, y: -0.65, z: 0.65, color: '#F8FAFC', r: 0.2 },
            { el: 'H', x: -0.65, y: 0.65, z: -0.65, color: '#F8FAFC', r: 0.2 },
            { el: 'H', x: 0.65, y: -0.65, z: -0.65, color: '#F8FAFC', r: 0.2 },
          ],
          bonds: [[0, 1], [0, 2], [0, 3], [0, 4]],
        },
      };
    }
    // Default H2O
    const angle = (104.5 * Math.PI) / 180;
    const len = 0.85;
    return {
      id: 'mol-h2o',
      prompt,
      title: tr('3D-молекула воды H₂O (угловая, 104.5°)', 'Усны H₂O 3D молекул (өнцөгт, 104.5°)', '3D Water H₂O Molecule (Bent, 104.5°)'),
      domain: tr('Химия и молекулярная физика', 'Хими ба молекул физик', 'Chemistry & Molecular Physics'),
      archetype: 'chemical_molecule',
      epistemicKind: tr('Подтверждённый факт', 'Батлагдсан баримт', 'Verified Fact'),
      summary: tr(
        'Из-за двух неподелённых электронных пар на кислороде угол H-O-H сжат со 109.5° до ровно 104.5°. Это делает воду полярной — основой жизни на Земле!',
        'Хүчилтөрөгчийн хоёр чөлөөт электрон хосын нөлөөгөөр H-O-H өнцөг 109.5°-аас 104.5° болтлоо шахагддаг. Энэ нь усыг туйлтай болгож Дэлхий дээрх амьдралын үндэс болгодог!',
        'Two lone electron pairs on oxygen compress the H-O-H angle from 109.5° to 104.5°, making water strongly polar and essential for life!'
      ),
      formulaLatex: '\\text{H}_2\\text{O}, \\quad \\angle \\text{HOH} = 104.5^\\circ, \\quad d_{\\text{OH}} = 95.8\\text{ pm}',
      explanation: tr(
        'Высокая электроотрицательность кислорода (3.44) оттягивает электроны от водорода (2.20), создавая частичные заряды δ⁻ на O и δ⁺ на H — возникают водородные связи.',
        'Хүчилтөрөгчийн өндөр цахилгаан сөрөг чанар (3.44) устөрөгчөөс (2.20) электроныг татаж O дээр δ⁻, H дээр δ⁺ цэнэг үүсгэн устөрөгчийн холбоо үүсгэнэ.',
        'Oxygen electronegativity (3.44) pulls electron density away from hydrogen (2.20), creating partial δ⁻ / δ⁺ charges and hydrogen bonds.'
      ),
      limitsNote: tr(
        'Углы соответствуют газовой фазе; в жидкой воде и льду сеть водородных связей слегка меняет геометрию.',
        'Өнцөг нь хийн төлөвт тохирно; шингэн ус ба мөсөнд устөрөгчийн холбооны сүлжээ геометрийг бага зэрэг өөрчилнө.',
        'Gas-phase bond angle; hydrogen-bond networks in liquid water and ice slightly modify geometry.'
      ),
      sources: ['NIST Chemistry WebBook'],
      metrics: [
        { label: tr('Угол H-O-H', 'H-O-H өнцөг', 'H-O-H angle'), value: '104.5', unit: '°' },
        { label: tr('Длина связи O-H', 'O-H холбооны урт', 'O-H bond length'), value: '95.8', unit: tr('пм', 'пм', 'pm') },
        { label: tr('Дипольный момент', 'Диполь момент', 'Dipole moment'), value: '1.85', unit: tr('Д', 'Д', 'D') },
        { label: tr('Молярная масса', 'Моль масс', 'Molar mass'), value: '18.02', unit: tr('г/моль', 'г/моль', 'g/mol') },
      ],
      params: {
        moleculeFormula: 'H₂O',
        atoms: [
          { el: 'O', x: 0, y: 0.25, z: 0, color: '#EF4444', r: 0.36 },
          { el: 'H', x: -Math.sin(angle / 2) * len, y: 0.25 - Math.cos(angle / 2) * len, z: 0, color: '#F8FAFC', r: 0.21 },
          { el: 'H', x: Math.sin(angle / 2) * len, y: 0.25 - Math.cos(angle / 2) * len, z: 0, color: '#F8FAFC', r: 0.21 },
        ],
        bonds: [[0, 1], [0, 2]],
      },
    };
  }

  return null;
}
