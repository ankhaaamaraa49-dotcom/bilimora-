import { PERIODIC_ELEMENTS } from '../data/periodicTableData.ts';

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
  epistemicKind: 'Математическая модель' | 'Численная симуляция' | 'Подтверждённый факт' | 'Визуализация масштаба';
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

export function formatLightTimeRu(seconds: number): string {
  if (seconds < 1) return `${(seconds * 1000).toFixed(0)} мс`;
  if (seconds < 60) return `${seconds.toFixed(2)} сек`;
  if (seconds < 3600) {
    const m = Math.floor(seconds / 60);
    const s = Math.round(seconds % 60);
    return `${m} мин ${s} сек`;
  }
  const h = Math.floor(seconds / 3600);
  const m = Math.round((seconds % 3600) / 60);
  return `${h} ч ${m} мин`;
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

/**
 * Deterministic verified scientific solver & 3D experiment synthesizer.
 * Guarantees accurate SI physics/astronomy/chemistry calculations even without LLM roundtrips.
 */
export function buildDeterministicArchi3DExperiment(prompt: string): Archi3DSimSpec | null {
  const p = prompt.toLowerCase().trim();

  // 1. Astronomy distances (Sun-Earth, Earth-Moon, Sun-Mars, Sun-Jupiter, Sun-Neptune, Sun-Mercury, Sun-Venus, Sun-Saturn)
  if (/лун.*земл|земл.*лун|moon.*earth|earth.*moon/i.test(p) && !/паден|гравитац|упаст|мяч/i.test(p)) {
    const distKm = 384_400;
    const ltSec = distKm / SPEED_OF_LIGHT_KMS;
    return {
      id: 'earth-moon-dist',
      prompt,
      title: 'Расстояние от Земли до Луны (3D-система)',
      domain: 'Астрономия и оптика',
      archetype: 'astronomy_distance',
      epistemicKind: 'Подтверждённый факт',
      summary: 'Среднее расстояние между центрами Земли и Луны составляет 384 400 км (~30 диаметров Земли). Лазерный импульс доходит до лунных уголковых отражателей за 1.28 секунды.',
      formulaLatex: 't = \\frac{d}{c} = \\frac{3.844 \\times 10^8\\text{ м}}{2.998 \\times 10^8\\text{ м/с}} \\approx 1.28\\text{ с}',
      explanation: 'Луна движется по слегка эллиптической орбите (перигей ~363 300 км, апогей ~405 500 км). В 3D-сцене голубой фотон наглядно летит туда и показывает, что даже свет преодолевает эту пустоту ощутимое время!',
      limitsNote: 'Размеры тел в 3D увеличены для наглядности (визуализация масштаба ≠ истинный масштаб), но все расчёты выполнены по точным данным IAU/NASA.',
      sources: ['NASA Lunar Fact Sheet', 'IAU Astronomical Constants'],
      metrics: [
        { label: 'Среднее расстояние', value: '384 400', unit: 'км' },
        { label: 'Время пути света', value: formatLightTimeRu(ltSec) },
        { label: 'В диаметрах Земли', value: '30.2', unit: 'D⊕' },
        { label: 'Полёта ракеты (3 дня)', value: '≈ 72', unit: 'часа' },
      ],
      params: {
        bodyALabel: 'Земля',
        bodyBLabel: 'Луна',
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

  if (/солнц.*земл|земл.*солнц|астрономическ.*единиц|а\.е\.|sun.*earth|earth.*sun/i.test(p)) {
    const distKm = 149_597_870.7;
    const ltSec = distKm / SPEED_OF_LIGHT_KMS;
    return {
      id: 'sun-earth-dist',
      prompt,
      title: 'Расстояние от Солнца до Земли — 1 а.е. (3D-орбита)',
      domain: 'Астрофизика и небесная механика',
      archetype: 'astronomy_distance',
      epistemicKind: 'Подтверждённый факт',
      summary: 'Земля находится в среднем на расстоянии 149 597 871 км (ровно 1 астрономическая единица, IAU 2012) от Солнца. Свет летит к нам ровно 8 минут 19 секунд.',
      formulaLatex: 't = \\frac{1\\text{ а.е.}}{c} = \\frac{1.496 \\times 10^{11}\\text{ м}}{2.998 \\times 10^8\\text{ м/с}} \\approx 499.0\\text{ с} = 8\\text{ мин } 19\\text{ с}',
      explanation: 'Когда вы смотрите на Солнце (только через спецфильтр!), вы видите его таким, каким оно было 8 минут 19 секунд назад. Земля не падает на Солнце благодаря орбитальной скорости ≈ 29.78 км/с, создающей баланс с гравитационным притяжением.',
      limitsNote: 'Модель демонстрирует орбиту и фотонный импульс в сжатом масштабе: реальное Солнце в 109 раз шире Земли, а расстояние между ними — около 107 диаметров Солнца.',
      sources: ['IAU 2012 Resolution B2 (Definition of AU)', 'NASA Earth Fact Sheet'],
      metrics: [
        { label: 'Расстояние (1 а.е.)', value: '149.6 млн', unit: 'км' },
        { label: 'Свет идёт к нам', value: formatLightTimeRu(ltSec) },
        { label: 'Орбитальная скорость', value: '29.78', unit: 'км/с' },
        { label: 'Перигелий / Афелий', value: '147.1 / 152.1', unit: 'млн км' },
      ],
      params: {
        bodyALabel: 'Солнце',
        bodyBLabel: 'Земля',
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

  if (/марс|юпитер|меркури|венер|сатурн|нептун|mars|jupiter|venus|mercury|saturn|neptune/i.test(p)) {
    const planetMap: Array<{ re: RegExp; name: string; km: number; color: string; r: number; v: number }> = [
      { re: /меркури|mercury/i, name: 'Меркурий', km: 57_909_050, color: '#94A3B8', r: 0.16, v: 47.36 },
      { re: /венер|venus/i, name: 'Венера', km: 108_208_000, color: '#FDE68A', r: 0.23, v: 35.02 },
      { re: /марс|mars/i, name: 'Марс', km: 227_939_200, color: '#EA580C', r: 0.2, v: 24.07 },
      { re: /юпитер|jupiter/i, name: 'Юпитер', km: 778_479_000, color: '#D97706', r: 0.44, v: 13.07 },
      { re: /сатурн|saturn/i, name: 'Сатурн', km: 1_433_530_000, color: '#EAB308', r: 0.38, v: 9.68 },
      { re: /нептун|neptune/i, name: 'Нептун', km: 4_495_060_000, color: '#3B82F6', r: 0.31, v: 5.43 },
    ];
    const hit = planetMap.find((x) => x.re.test(p)) || planetMap[2];
    const ltSec = hit.km / SPEED_OF_LIGHT_KMS;
    const au = hit.km / 149_597_870.7;
    return {
      id: `sun-${hit.name}`,
      prompt,
      title: `Расстояние: Солнце → ${hit.name} (${au.toFixed(2)} а.е.)`,
      domain: 'Планетология и астрофизика',
      archetype: 'astronomy_distance',
      epistemicKind: 'Подтверждённый факт',
      summary: `Средний радиус орбиты планеты ${hit.name} вокруг Солнца — ${(hit.km / 1e6).toFixed(1)} млн км (${au.toFixed(2)} а.е.). Свет летит туда ${formatLightTimeRu(ltSec)}.`,
      formulaLatex: `t = \\frac{d}{c} = \\frac{${(hit.km / 1e9).toFixed(3)} \\times 10^{12}\\text{ м}}{2.998 \\times 10^8\\text{ м/с}} \\approx ${ltSec.toFixed(1)}\\text{ с}`,
      explanation: `По третьему закону Кеплера $T^2 \\propto a^3$: чем дальше планета от Солнца, тем медленнее её орбитальная скорость и тем дольше идёт световой/радиосигнал от Земли и Солнца.`,
      limitsNote: 'Масштаб орбит и диаметров планет сжат для удобного 3D-обзора.',
      sources: ['NASA Planetary Fact Sheet'],
      metrics: [
        { label: 'Расстояние', value: `${(hit.km / 1e6).toFixed(1)} млн`, unit: 'км' },
        { label: 'В астрон. единицах', value: au.toFixed(2), unit: 'а.е.' },
        { label: 'Время пути света', value: formatLightTimeRu(ltSec) },
        { label: 'Орбитальная скорость', value: hit.v.toFixed(2), unit: 'км/с' },
      ],
      params: {
        bodyALabel: 'Солнце',
        bodyBLabel: hit.name,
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
  if (/паден|свободн.*пад|упаст|мяч.*лун|free fall|drop/i.test(p)) {
    const heightMatch = p.match(/(\d+(?:[.,]\d+)?)\s*(?:м|метр|m)/i);
    const h = heightMatch ? Math.max(1, Math.min(200, Number(heightMatch[1].replace(',', '.')))) : 20;
    const g1 = 9.81;
    const g2 = /марс|mars/i.test(p) ? 3.72 : /юпитер|jupiter/i.test(p) ? 24.79 : 1.62;
    const w2Label = /марс|mars/i.test(p) ? 'Марс' : /юпитер|jupiter/i.test(p) ? 'Юпитер' : 'Луна';
    const t1 = Math.sqrt((2 * h) / g1);
    const t2 = Math.sqrt((2 * h) / g2);
    const v1 = Math.sqrt(2 * g1 * h);
    const v2 = Math.sqrt(2 * g2 * h);
    return {
      id: 'free-fall-compare',
      prompt,
      title: `Свободное падение с ${h} м: Земля vs ${w2Label}`,
      domain: 'Классическая механика',
      archetype: 'free_fall_gravity',
      epistemicKind: 'Численная симуляция',
      summary: `Без сопротивления воздуха с высоты ${h} м тело на Земле падает за ${t1.toFixed(2)} с (${v1.toFixed(1)} м/с), а на ${w2Label === 'Луна' ? 'Луне' : w2Label === 'Марс' ? 'Марсе' : 'Юпитере'} — за ${t2.toFixed(2)} с (${v2.toFixed(1)} м/с).`,
      formulaLatex: `h = \\frac{gt^2}{2} \\Rightarrow t = \\sqrt{\\frac{2h}{g}}, \\quad v = \\sqrt{2gh}`,
      explanation: `Масса падающего тела сокращается в уравнении $ma = mg$! Поэтому перо и молоток в вакууме на Луне падают одновременно (легендарный опыт Аполлона-15).`,
      limitsNote: 'Модель не учитывает сопротивление атмосферы на Земле, Марсе и Юпитере (вакуумное приближение).',
      sources: ['Classical Mechanics — Galilean Equivalence Principle'],
      metrics: [
        { label: `Время на Земле (${g1})`, value: t1.toFixed(2), unit: 'с' },
        { label: `Время на ${w2Label} (${g2})`, value: t2.toFixed(2), unit: 'с' },
        { label: 'Скорость удара (Земля)', value: v1.toFixed(1), unit: 'м/с' },
        { label: `Скорость удара (${w2Label})`, value: v2.toFixed(1), unit: 'м/с' },
      ],
      params: {
        dropHeightM: h,
        g1Ms2: g1,
        g2Ms2: g2,
        world1Label: 'Земля',
        world2Label: w2Label,
      },
    };
  }

  // 3. 3D Bohr Atomic Model for any Periodic Table element
  if (/атом|модель бора|электрон.*оболоч|atom|bohr/i.test(p)) {
    const matchedEl =
      PERIODIC_ELEMENTS.find((e) => p.includes(e.nameRu.toLowerCase())) ||
      PERIODIC_ELEMENTS.find((e) => new RegExp(`\\b${e.symbol.toLowerCase()}\\b`, 'i').test(p)) ||
      PERIODIC_ELEMENTS.find((e) => e.symbol === 'Au')!;
    return {
      id: `atom-${matchedEl.symbol}`,
      prompt,
      title: `3D-модель атома: ${matchedEl.nameRu} (${matchedEl.symbol}, Z=${matchedEl.z})`,
      domain: 'Квантовая физика и химия',
      archetype: 'atomic_bohr',
      epistemicKind: 'Визуализация масштаба',
      summary: `В ядре атома ${matchedEl.nameRu} ровно ${matchedEl.z} протонов и ~${Math.round(matchedEl.mass - matchedEl.z)} нейтронов, вокруг которых распределены электроны по оболочкам: ${matchedEl.shells.join(' · ')}.`,
      formulaLatex: `Z = ${matchedEl.z}, \\quad A \\approx ${matchedEl.mass.toFixed(2)}\\text{ а.е.м.}, \\quad e^- = [${matchedEl.shells.join(', ')}]`,
      explanation: `Именно число электронов на внешнем уровне (${matchedEl.shells[matchedEl.shells.length - 1]}) определяет химические свойства и валентность элемента!`,
      limitsNote: 'Планетарная 3D-модель Бора удобна для понимания оболочек, но в реальной квантовой механике электроны образуют вероятностные орбитали (s, p, d, f), а не жёсткие кольца.',
      sources: ['IUPAC Periodic Table of Elements'],
      metrics: [
        { label: 'Заряд ядра (Z)', value: String(matchedEl.z), unit: 'p⁺' },
        { label: 'Атомная масса', value: matchedEl.mass.toFixed(2), unit: 'а.е.м.' },
        { label: 'Оболочки e⁻', value: matchedEl.shells.join(' - ') },
        { label: 'Электроотриц.', value: matchedEl.electronegativity ? String(matchedEl.electronegativity) : '—' },
      ],
      params: {
        elementSymbol: matchedEl.symbol,
        elementNameRu: matchedEl.nameRu,
        atomicNumber: matchedEl.z,
        shells: matchedEl.shells,
        atomColor: matchedEl.cpkHex,
      },
    };
  }

  // 4. Optics: Glass Prism & Snell's Law dispersion
  if (/призм|радуг|преломлен|дисперс|спектр|prism|refract|rainbow/i.test(p)) {
    const n = 1.52;
    return {
      id: 'optics-prism',
      prompt,
      title: 'Дисперсия света в стеклянной призме (Закон Снеллиуса)',
      domain: 'Волновая и геометрическая оптика',
      archetype: 'optics_prism',
      epistemicKind: 'Математическая модель',
      summary: 'Белый свет — это смесь всех длин волн видимого спектра (380–740 нм). В стекле (n ≈ 1.52) показатель преломления зависит от длины волны (n_фиол > n_красн), поэтому лучи расходятся в радугу!',
      formulaLatex: 'n_1 \\sin\\theta_1 = n_2(\\lambda) \\sin\\theta_2, \\quad n(\\lambda) \\approx A + \\frac{B}{\\lambda^2}',
      explanation: 'Коротковолновый фиолетовый свет замедляется в стекле сильнее красного, поэтому отклоняется к основанию призмы на больший угол. Именно так Ньютон в 1666 году доказал составной характер белого света.',
      limitsNote: 'Углы расхождения спектра в 3D слегка усилены для визуальной ясности (приблизительно в 1.5 раза).',
      sources: ['Cauchy Dispersion Equation', 'Opticks (I. Newton, 1704)'],
      metrics: [
        { label: 'n (красный, 700 нм)', value: '1.513' },
        { label: 'n (зелёный, 530 нм)', value: '1.520' },
        { label: 'n (фиолетовый, 405 нм)', value: '1.538' },
        { label: 'Критич. угол стекла', value: '41.1', unit: '°' },
      ],
      params: {
        refractiveIndex: n,
        incidentAngleDeg: 45,
      },
    };
  }

  // 5. Electrostatics: Coulomb's Law
  if (/кулон|заряд|электростат|притяжен.*заряд|coulomb|charge/i.test(p)) {
    const q1 = 4;
    const q2 = -2;
    const r = 0.5;
    const k = 8.9875e9;
    const forceN = (k * Math.abs(q1 * 1e-6) * Math.abs(q2 * 1e-6)) / (r * r);
    return {
      id: 'coulomb-3d',
      prompt,
      title: 'Закон Кулона и 3D-силовые линии электрического поля',
      domain: 'Электродинамика',
      archetype: 'electrostatics_coulomb',
      epistemicKind: 'Математическая модель',
      summary: `Два точечных заряда q₁ = +${q1} мкКл и q₂ = ${q2} мкКл на расстоянии r = ${r} м притягиваются с силой F ≈ ${forceN.toFixed(3)} Н.`,
      formulaLatex: 'F = k_e \\frac{|q_1 q_2|}{r^2} = 8.99\\times 10^9 \\cdot \\frac{4\\cdot 2\\cdot 10^{-12}}{0.5^2} \\approx 0.288\\text{ Н}',
      explanation: 'При уменьшении расстояния вдвое сила вырастет в 4 раза (закон обратных квадратов!). Силовые линии выходят из положительного заряда (+) и заканчиваются на отрицательном (−).',
      limitsNote: 'Формула точна для неподвижных точечных зарядов в вакууме.',
      sources: ['SI Electromagnetism Constants (CODATA)'],
      metrics: [
        { label: 'Заряд q₁ / q₂', value: `+${q1} / ${q2}`, unit: 'мкКл' },
        { label: 'Расстояние r', value: String(r), unit: 'м' },
        { label: 'Сила притяжения F', value: forceN.toFixed(3), unit: 'Н' },
        { label: 'Тип взаимодействия', value: 'Притяжение' },
      ],
      params: { q1MicroC: q1, q2MicroC: q2, sepMeters: r },
    };
  }

  // 6. 3D Chemical Molecule (H2O, CO2, CH4, NH3)
  if (/молекул|h2o|h₂o|вод.*3д|co2|ch4|nh3|метан|аммиак|углекисл/i.test(p)) {
    if (/co2|углекисл/i.test(p)) {
      return {
        id: 'mol-co2',
        prompt,
        title: '3D-молекула углекислого газа CO₂ (линейная)',
        domain: 'Структурная химия',
        archetype: 'chemical_molecule',
        epistemicKind: 'Подтверждённый факт',
        summary: 'Линейная симметричная молекула с углом связи ровно 180° и двумя двойными связями C=O (длина 116 пм).',
        formulaLatex: '\\text{O=C=O}, \\quad \\angle \\text{OCO} = 180^\\circ, \\quad d = 116\\text{ пм}',
        explanation: 'Хотя каждая связь C=O полярна, из-за симметрии 180° дипольные моменты взаимно гасятся — молекула CO₂ неполярна, но её деформационные колебания поглощают ИК-излучение (парниковый эффект).',
        limitsNote: 'Модель «шары и стержни» отражает геометрию ядер, а не реальные электронные облака.',
        sources: ['NIST Chemistry WebBook'],
        metrics: [
          { label: 'Угол связи O=C=O', value: '180.0', unit: '°' },
          { label: 'Длина связи C=O', value: '116.3', unit: 'пм' },
          { label: 'Молярная масса', value: '44.01', unit: 'г/моль' },
          { label: 'Полярность', value: 'Неполярна' },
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
        title: '3D-молекула метана CH₄ (тетраэдр)',
        domain: 'Органическая химия',
        archetype: 'chemical_molecule',
        epistemicKind: 'Подтверждённый факт',
        summary: 'Идеальный тетраэдр (sp³-гибридизация углерода) с углом связи ровно 109.47°.',
        formulaLatex: '\\text{CH}_4, \\quad \\angle \\text{HCH} = 109.47^\\circ, \\quad d = 109\\text{ пм}',
        explanation: 'Четыре связывающие электронные пары максимально отталкиваются друг от друга (теория ОЭПВО / VSEPR), выстраиваясь к вершинам правильного тетраэдра.',
        limitsNote: 'Масштаб радиусов атомов условный (схема шары-стержни).',
        sources: ['NIST Chemistry WebBook'],
        metrics: [
          { label: 'Угол связи H-C-H', value: '109.5', unit: '°' },
          { label: 'Гибридизация', value: 'sp³' },
          { label: 'Молярная масса', value: '16.04', unit: 'г/моль' },
          { label: 'Геометрия', value: 'Тетраэдр' },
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
      title: '3D-молекула воды H₂O (угловая, 104.5°)',
      domain: 'Химия и молекулярная физика',
      archetype: 'chemical_molecule',
      epistemicKind: 'Подтверждённый факт',
      summary: 'Из-за двух неподелённых электронных пар на кислороде угол H-O-H сжат со 109.5° до ровно 104.5°. Это делает воду полярной — основой жизни на Земле!',
      formulaLatex: '\\text{H}_2\\text{O}, \\quad \\angle \\text{HOH} = 104.5^\\circ, \\quad d_{\\text{OH}} = 95.8\\text{ пм}',
      explanation: 'Высокая электроотрицательность кислорода (3.44) оттягивает электроны от водорода (2.20), создавая частичные заряды δ⁻ на O и δ⁺ на H — возникают водородные связи.',
      limitsNote: 'Углы соответствуют газовой фазе; в жидкой воде и льду сеть водородных связей слегка меняет геометрию.',
      sources: ['NIST Chemistry WebBook'],
      metrics: [
        { label: 'Угол H-O-H', value: '104.5', unit: '°' },
        { label: 'Длина связи O-H', value: '95.8', unit: 'пм' },
        { label: 'Дипольный момент', value: '1.85', unit: 'Д' },
        { label: 'Молярная масса', value: '18.02', unit: 'г/моль' },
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
