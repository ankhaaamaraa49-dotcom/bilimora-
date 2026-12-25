import {
  getIndicatorColor,
  getTitrationEquivalenceVolume,
  solveTitrationPh,
  type AcidType,
  type IndicatorType,
} from './scienceLabsMath.ts';
import type { Language } from '../i18n/translations.ts';

export type GravityPlanetId = 'earth' | 'moon' | 'mars' | 'jupiter';

export const GRAVITY_PRESETS: Record<
  GravityPlanetId,
  { id: GravityPlanetId; label: string; g: number; desc: string }
> = {
  earth: { id: 'earth', label: 'Земля', g: 9.81, desc: 'Стандартная гравитация 9.81 м/с²' },
  moon: { id: 'moon', label: 'Луна', g: 1.62, desc: 'Слабая гравитация 1.62 м/с² (~1/6 g)' },
  mars: { id: 'mars', label: 'Марс', g: 3.72, desc: 'Умеренная гравитация 3.72 м/с²' },
  jupiter: { id: 'jupiter', label: 'Юпитер', g: 24.79, desc: 'Высокая гравитация 24.79 м/с²' },
};

export type SpringCouplingMode = 'single' | 'parallel' | 'series';

export interface SpringEquilibriumResult {
  effectiveK: number; // N/m
  weightForceN: number; // mg in N
  extensionMeters: number; // m
  extensionMm: number; // mm
  potentialEnergyJ: number; // 0.5 * k * x^2
  naturalFrequencyHz: number;
  periodSeconds: number;
}

export function computeSpringEquilibrium(params: {
  stiffness1NPerM: number;
  stiffness2NPerM: number;
  couplingMode: SpringCouplingMode;
  massKg: number;
  gravityMs2: number;
}): SpringEquilibriumResult {
  const k1 = Math.max(5, params.stiffness1NPerM);
  const k2 = Math.max(5, params.stiffness2NPerM);
  const massKg = Math.max(0.01, params.massKg);
  const g = Math.max(0.1, params.gravityMs2);

  let effectiveK = k1;
  if (params.couplingMode === 'parallel') {
    effectiveK = k1 + k2;
  } else if (params.couplingMode === 'series') {
    effectiveK = (k1 * k2) / (k1 + k2);
  }

  const weightForceN = massKg * g;
  const extensionMeters = weightForceN / effectiveK;
  const extensionMm = extensionMeters * 1000;
  const potentialEnergyJ = 0.5 * effectiveK * extensionMeters * extensionMeters;
  const omega0 = Math.sqrt(effectiveK / massKg);
  const naturalFrequencyHz = omega0 / (2 * Math.PI);
  const periodSeconds = naturalFrequencyHz > 0 ? 1 / naturalFrequencyHz : 0;

  return {
    effectiveK,
    weightForceN,
    extensionMeters,
    extensionMm,
    potentialEnergyJ,
    naturalFrequencyHz,
    periodSeconds,
  };
}

export interface SpringDynamicState {
  xMeters: number;
  vMs: number;
}

export function stepDampedSpring(
  state: SpringDynamicState,
  params: {
    effectiveK: number;
    massKg: number;
    gravityMs2: number;
    dampingNsPerM: number;
  },
  dt: number
): { xMeters: number; vMs: number; springForceN: number } {
  const m = Math.max(0.02, params.massKg);
  const k = Math.max(5, params.effectiveK);
  const c = Math.max(0.05, params.dampingNsPerM);
  const weightN = m * Math.max(0.1, params.gravityMs2);

  // Sub-step 4x for rock-solid stability even at high stiffness k
  const subSteps = 4;
  const h = Math.min(dt, 0.04) / subSteps;
  let x = state.xMeters;
  let v = state.vMs;

  for (let i = 0; i < subSteps; i++) {
    const accel = (weightN - k * x - c * v) / m;
    v += accel * h;
    x += v * h;
    if (x < 0) {
      x = 0;
      if (v < 0) v = -v * 0.25;
    }
    if (x > 0.65) {
      x = 0.65;
      if (v > 0) v = -v * 0.25;
    }
  }

  const springForceN = Math.max(0, k * x);
  return { xMeters: x, vMs: v, springForceN };
}

// =====================================================================
// Chemistry 3D Flasks & Burette Engine
// =====================================================================

export type ChemLabExperimentId = 'titration' | 'carbonate_gas' | 'copper_complex';

export interface ChemFlaskState {
  experimentId: ChemLabExperimentId;
  ph: number;
  equivalenceMl: number;
  solutionHex: string;
  secondaryFlaskHex: string;
  colorLabel: string;
  bubbleRate: number; // 0..1
  vaporRate: number; // 0..1
  fillFraction: number; // 0.25..0.85
  progressPercent: number;
  reactionEquation: string;
  mechanismSummary: string;
}

function parseRgbaToHex(rgba: string): string {
  const m = rgba.match(/rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)/i);
  if (!m) return '#38BDF8';
  const toHex = (n: string) => Math.max(0, Math.min(255, Number(n))).toString(16).padStart(2, '0');
  return `#${toHex(m[1])}${toHex(m[2])}${toHex(m[3])}`;
}

export function computeChemFlaskState(
  params: {
    experimentId: ChemLabExperimentId;
    acidType: AcidType;
    indicator: IndicatorType;
    acidVolMl: number;
    acidConcM: number;
    baseConcM: number;
    addedReagentMl: number;
    temperatureC: number;
  },
  lang: Language = 'ru'
): ChemFlaskState {
  const tr = (ru: string, mn: string, en: string) =>
    lang === 'mn' ? mn : lang === 'en' ? en : ru;
  const tempFactor = Math.max(0.4, Math.min(2.2, (params.temperatureC - 10) / 25));
  const vaporRate = params.temperatureC > 52 ? Math.min(1, (params.temperatureC - 52) / 43) : 0;
  const fillFraction = Math.min(
    0.85,
    Math.max(0.28, (params.acidVolMl + params.addedReagentMl) / 90)
  );

  if (params.experimentId === 'carbonate_gas') {
    const maxVol = 30;
    const ratio = Math.max(0, Math.min(1.5, params.addedReagentMl / maxVol));
    const ph = Math.max(1.2, Math.min(8.3, 8.3 - ratio * 4.8));
    const activeReact = params.addedReagentMl > 1 && ratio < 1.25 ? Math.sin(Math.min(1, ratio) * Math.PI * 0.85) : 0.12;
    const bubbleRate = Math.min(1, Math.max(0.08, activeReact * 0.72 * tempFactor));

    const solutionHex = ratio < 0.25 ? '#E2E8F0' : ratio < 0.9 ? '#BAE6FD' : '#7DD3FC';
    return {
      experimentId: 'carbonate_gas',
      ph,
      equivalenceMl: maxVol,
      solutionHex,
      secondaryFlaskHex: '#38BDF8',
      colorLabel:
        ratio < 0.15
          ? tr('Взвесь CaCO₃ (реакция не начата)', 'CaCO₃ суспенз (урвал эхлээгүй)', 'CaCO₃ suspension (not started)')
          : ratio < 1.0
          ? tr('Бурное выделение CO₂↑ и просветление раствора', 'CO₂↑ эрчимтэй ялгарч уусмал тунгалагшина', 'Vigorous CO₂↑ bubbling & clearing solution')
          : tr('Карбонат полностью растворён (избыток HCl)', 'Карбонат бүрэн ууссан (илүүдэл HCl)', 'Carbonate fully dissolved (excess HCl)'),
      bubbleRate,
      vaporRate,
      fillFraction,
      progressPercent: Math.min(100, Math.round(ratio * 100)),
      reactionEquation: tr(
        'CaCO₃(тв) + 2HCl(р-р) → CaCl₂(р-р) + H₂O + CO₂↑',
        'CaCO₃(хат) + 2HCl(уус) → CaCl₂(уус) + H₂O + CO₂↑',
        'CaCO₃(s) + 2HCl(aq) → CaCl₂(aq) + H₂O + CO₂↑'
      ),
      mechanismSummary: tr(
        'Протоны H⁺ разрушают карбонатную решётку с образованием угольной кислоты H₂CO₃, которая мгновенно распадается на воду и углекислый газ CO₂↑.',
        'H⁺ протонууд карбонатын талст торыг эвдэж, нүүрсний хүчил H₂CO₃ үүсгэнэ; тэр нь агшин зуур ус ба CO₂↑ хий болон задардаг.',
        'H⁺ protons break down the carbonate lattice forming carbonic acid H₂CO₃, which immediately decomposes into H₂O and CO₂↑ gas.'
      ),
    };
  }

  if (params.experimentId === 'copper_complex') {
    const eqMl = 24;
    const ratio = Math.max(0, Math.min(1.5, params.addedReagentMl / eqMl));
    const ph = Math.min(11.4, 4.6 + ratio * 5.2);
    let solutionHex = '#60A5FA';
    let colorLabel = tr(
      'Аквакомплекс [Cu(H₂O)₆]²⁺ (голубой)',
      'Аквакомплекс [Cu(H₂O)₆]²⁺ (цэнхэр)',
      'Aqua complex [Cu(H₂O)₆]²⁺ (sky blue)'
    );
    if (ratio >= 0.18 && ratio < 0.52) {
      solutionHex = '#14B8A6';
      colorLabel = tr(
        'Осадок Cu(OH)₂↓ (бирюзовая взвесь)',
        'Тунадас Cu(OH)₂↓ (оюу өнгө)',
        'Precipitate Cu(OH)₂↓ (turquoise suspension)'
      );
    } else if (ratio >= 0.52) {
      solutionHex = '#1E3A8A';
      colorLabel = tr(
        'Аммиачный комплекс [Cu(NH₃)₄]²⁺ (глубокий индиго)',
        'Аммиакийн комплекс [Cu(NH₃)₄]²⁺ (гүн хөх)',
        'Ammine complex [Cu(NH₃)₄]²⁺ (deep indigo)'
      );
    }
    return {
      experimentId: 'copper_complex',
      ph,
      equivalenceMl: eqMl,
      solutionHex,
      secondaryFlaskHex: '#0EA5E9',
      colorLabel,
      bubbleRate: vaporRate * 0.45,
      vaporRate,
      fillFraction,
      progressPercent: Math.min(100, Math.round(ratio * 100)),
      reactionEquation: '[Cu(H₂O)₆]²⁺ + 4NH₃ → [Cu(NH₃)₄(H₂O)₂]²⁺ + 4H₂O',
      mechanismSummary: tr(
        'Молекулы NH₃ являются более сильными лигандами, чем H₂O: сначала выпадает осадок Cu(OH)₂, который затем растворяется за счёт комплексообразования.',
        'NH₃ молекулууд нь H₂O-оос илүү хүчтэй лиганд тул эхлээд Cu(OH)₂ тунадас бууж, дараа нь комплекс үүсгэн уусдаг.',
        'NH₃ molecules are stronger ligands than H₂O: Cu(OH)₂ precipitates first, then redissolves via ligand complexation.'
      ),
    };
  }

  // Acid-base titration
  const ph = solveTitrationPh({
    acidType: params.acidType,
    acidVolMl: params.acidVolMl,
    acidConcM: params.acidConcM,
    baseConcM: params.baseConcM,
    addedBaseMl: params.addedReagentMl,
  });
  const eqMl = getTitrationEquivalenceVolume(params.acidVolMl, params.acidConcM, params.baseConcM);
  const ind = getIndicatorColor(ph, params.indicator, lang);
  const solutionHex = parseRgbaToHex(ind.fill);

  return {
    experimentId: 'titration',
    ph,
    equivalenceMl: eqMl,
    solutionHex,
    secondaryFlaskHex: ph >= 7 ? '#6366F1' : '#F43F5E',
    colorLabel: ind.label,
    bubbleRate: vaporRate * 0.55 + (Math.abs(params.addedReagentMl - eqMl) < 1.5 ? 0.15 : 0),
    vaporRate,
    fillFraction,
    progressPercent: eqMl > 0 ? Math.min(100, Math.round((params.addedReagentMl / eqMl) * 100)) : 0,
    reactionEquation:
      params.acidType === 'acetic'
        ? 'CH₃COOH + NaOH ⇌ CH₃COONa + H₂O'
        : 'HCl + NaOH → NaCl + H₂O',
    mechanismSummary:
      params.acidType === 'acetic'
        ? tr(
            'При титровании слабой кислоты образуется буферная система, а в точке эквивалентности гидролиз ацетат-иона смещает pH в щелочную область (> 8.5).',
            'Сул хүчлийг титрлэхэд буфер систем үүсэх бөгөөд эквивалент цэгт ацетат ионы гидролиз pH-ийг шүлтлэг муж руу (> 8.5) шилжүүлнэ.',
            'Titrating a weak acid creates a buffer region, and at equivalence acetate hydrolysis shifts pH into the alkaline range (> 8.5).'
          )
        : tr(
            'Сильная кислота и сильное основание нейтрализуют друг друга полностью: в точке эквивалентности pH строго равна 7.00 при 25 °C.',
            'Хүчтэй хүчил ба хүчтэй суурь бие биенээ бүрэн саармагжуулна: 25 °C үед эквивалент цэгт pH яг 7.00 байна.',
            'A strong acid and strong base neutralize completely: at equivalence pH is strictly 7.00 at 25 °C.'
          ),
  };
}

// =====================================================================
// Optics Laser & Prism Dispersion Engine (Snell + Cauchy)
// =====================================================================

export type OpticsGlassId = 'water' | 'crown' | 'flint' | 'diamond';

export const OPTICS_GLASS_PRESETS: Record<
  OpticsGlassId,
  { id: OpticsGlassId; n589: number; cauchyB: number }
> = {
  water: { id: 'water', n589: 1.333, cauchyB: 0.0032 },
  crown: { id: 'crown', n589: 1.52, cauchyB: 0.0052 },
  flint: { id: 'flint', n589: 1.68, cauchyB: 0.0135 },
  diamond: { id: 'diamond', n589: 2.417, cauchyB: 0.021 },
};

export function wavelengthToHex(nm: number): string {
  const w = Math.max(380, Math.min(700, nm));
  let r = 0;
  let g = 0;
  let b = 0;
  if (w < 440) {
    r = -(w - 440) / 60;
    b = 1;
  } else if (w < 490) {
    g = (w - 440) / 50;
    b = 1;
  } else if (w < 510) {
    g = 1;
    b = -(w - 510) / 20;
  } else if (w < 580) {
    r = (w - 510) / 70;
    g = 1;
  } else if (w < 645) {
    r = 1;
    g = -(w - 645) / 65;
  } else {
    r = 1;
  }
  const toHex = (c: number) => Math.round(Math.max(0, Math.min(1, c)) * 255).toString(16).padStart(2, '0');
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}

export interface OpticsBenchResult {
  refractiveIndex: number;
  incidenceDeg: number;
  refractionAngle1Deg: number;
  exitAngleDeg: number;
  deviationDeg: number;
  totalInternalReflection: boolean;
  beamHex: string;
  dispersionSpreadDeg: number;
}

export function computeOpticsState(params: {
  glassId: OpticsGlassId;
  wavelengthNm: number;
  incidenceDeg: number;
}): OpticsBenchResult {
  const preset = OPTICS_GLASS_PRESETS[params.glassId] || OPTICS_GLASS_PRESETS.flint;
  const evalAt = (wlNm: number) => {
    const wlUm = Math.max(0.38, Math.min(0.72, wlNm / 1000));
    const n = preset.n589 + preset.cauchyB * (1 / (wlUm * wlUm) - 1 / (0.589 * 0.589));
    const apexDeg = 60;
    const iRad = (Math.max(25, Math.min(78, params.incidenceDeg)) * Math.PI) / 180;
    const sinR1 = Math.sin(iRad) / n;
    const r1Rad = Math.asin(Math.max(-0.999, Math.min(0.999, sinR1)));
    const r2Rad = (apexDeg * Math.PI) / 180 - r1Rad;
    const sinExit = n * Math.sin(r2Rad);
    const tir = Math.abs(sinExit) >= 1;
    const exitRad = tir ? Math.PI / 2 : Math.asin(sinExit);
    const r1Deg = (r1Rad * 180) / Math.PI;
    const exitDeg = (exitRad * 180) / Math.PI;
    const devDeg = tir ? 90 : params.incidenceDeg + exitDeg - apexDeg;
    return { n, r1Deg, exitDeg, devDeg, tir };
  };

  const main = evalAt(params.wavelengthNm);
  const violet = evalAt(410);
  const red = evalAt(660);

  return {
    refractiveIndex: Number(main.n.toFixed(3)),
    incidenceDeg: params.incidenceDeg,
    refractionAngle1Deg: Number(main.r1Deg.toFixed(1)),
    exitAngleDeg: Number(main.exitDeg.toFixed(1)),
    deviationDeg: Number(main.devDeg.toFixed(1)),
    totalInternalReflection: main.tir,
    beamHex: wavelengthToHex(params.wavelengthNm),
    dispersionSpreadDeg: Number(Math.max(0.4, Math.abs(violet.devDeg - red.devDeg)).toFixed(2)),
  };
}

// =====================================================================
// Electricity & Electrolysis Engine (Ohm + Joule + Faraday)
// =====================================================================

export interface ElectroBenchResult {
  circuitClosed: boolean;
  voltageV: number;
  resistanceOhms: number;
  currentA: number;
  powerW: number;
  bulbGlowNorm: number; // 0..1
  h2RateMlMin: number;
  o2RateMlMin: number;
}

export function computeElectrolysisState(params: {
  circuitClosed: boolean;
  voltageV: number;
  resistanceOhms: number;
}): ElectroBenchResult {
  const v = Math.max(0, Math.min(12, params.voltageV));
  const r = Math.max(2, Math.min(30, params.resistanceOhms));
  const i = params.circuitClosed ? v / r : 0;
  const p = params.circuitClosed ? v * i : 0;
  // Electrolysis threshold ~1.5 V in practical aqueous cell
  const effectiveI = params.circuitClosed && v >= 1.5 ? ((v - 1.2) / r) : 0;
  const h2RateMlMin = Math.max(0, effectiveI * 6.96); // molar volume H2 ~6.96 mL/min per A at STP
  const o2RateMlMin = h2RateMlMin * 0.5;
  return {
    circuitClosed: params.circuitClosed,
    voltageV: v,
    resistanceOhms: r,
    currentA: Number(i.toFixed(2)),
    powerW: Number(p.toFixed(2)),
    bulbGlowNorm: Math.min(1, p / 16),
    h2RateMlMin: Number(h2RateMlMin.toFixed(2)),
    o2RateMlMin: Number(o2RateMlMin.toFixed(2)),
  };
}

// =====================================================================
// POE (Predict -> Observe -> Explain) Thinking Missions for the 3D Lab
// =====================================================================

export interface Lab3DThinkingMission {
  id: string;
  domain: 'physics' | 'chemistry';
  title: string;
  question: string;
  promptHint: string;
  options: Array<{
    label: string;
    isCorrect: boolean;
    diagnosis: string;
  }>;
  numericPrompt?: {
    label: string;
    unit: string;
    expectedValue: number;
    tolerance: number;
  };
  applyPreset: {
    cameraPreset: 'overview' | 'physics' | 'chemistry' | 'optics' | 'electro';
    // Physics optional overrides
    massKg?: number;
    stiffness1?: number;
    stiffness2?: number;
    couplingMode?: SpringCouplingMode;
    gravityPlanet?: GravityPlanetId;
    // Chemistry optional overrides
    chemExperiment?: ChemLabExperimentId;
    acidType?: AcidType;
    indicator?: IndicatorType;
    addedReagentMl?: number;
    temperatureC?: number;
    // Optics & Electro overrides
    laserEnabled?: boolean;
    dispersionMode?: 'mono' | 'white';
    glassMaterial?: OpticsGlassId;
    wavelengthNm?: number;
    circuitClosed?: boolean;
    voltageV?: number;
    resistanceOhms?: number;
  };
  firstPrinciplesDerivation: string;
}

export const LAB3D_THINKING_MISSIONS: Lab3DThinkingMission[] = [
  {
    id: 'mission-moon-scale',
    domain: 'physics',
    title: 'Миссия 1 · Динамометр на Луне (Физика)',
    question:
      'На Земле к пружине жёсткостью k = 50 Н/м подвесили гирю массой 0.50 кг. Мы переносим всю 3D-установку на Луну (g = 1.62 м/с²). Что произойдёт с удлинением пружины и показанием динамометра?',
    promptHint: 'Сравни массу m (инвариант) и силу тяжести F = m·g до запуска 3D-опыта.',
    options: [
      {
        label: 'Показание динамометра и удлинение уменьшатся ~в 6 раз (до ~0.81 Н и ~16.2 мм), а жёсткость k не изменится',
        isCorrect: true,
        diagnosis:
          'Точно! Масса гири 0.5 кг не зависит от планеты, но вес mg уменьшается пропорционально g, поэтому по закону Гука x = mg/k тоже падает в 6 раз.',
      },
      {
        label: 'На Луне уменьшится сама жёсткость пружины k, а удлинение останется 98 мм',
        isCorrect: false,
        diagnosis:
          'Ловушка: жёсткость k зависит от материала и геометрии витков пружины, а не от гравитации. На Луне уменьшается именно действующая сила тяжести mg.',
      },
      {
        label: 'Динамометр покажет 0 Н, потому что на Луне нет атмосферы',
        isCorrect: false,
        diagnosis:
          'Отсутствие воздуха убирает лишь слабую выталкивающую силу Архимеда, но лунная гравитация g = 1.62 м/с² никуда не исчезает!',
      },
    ],
    numericPrompt: {
      label: 'Рассчитай ожидаемое показание динамометра на Луне (при m = 0.50 кг)',
      unit: 'Н',
      expectedValue: 0.81,
      tolerance: 0.08,
    },
    applyPreset: {
      cameraPreset: 'physics',
      massKg: 0.5,
      stiffness1: 50,
      couplingMode: 'single',
      gravityPlanet: 'moon',
    },
    firstPrinciplesDerivation:
      'Вес тела $F = m \\cdot g = 0.50 \\cdot 1.62 = 0.81\\text{ Н}$. По закону Гука удлинение $x = \\frac{F}{k} = \\frac{0.81}{50} = 0.0162\\text{ м} = 16.2\\text{ мм}$.',
  },
  {
    id: 'mission-series-vs-parallel',
    domain: 'physics',
    title: 'Миссия 2 · Две пружины последовательно (Физика)',
    question:
      'К первой пружине (k₁ = 60 Н/м) снизу последовательно присоединили вторую такую же пружину (k₂ = 60 Н/м) и подвесили груз 0.30 кг на Земле. Станет ли связка вдвое жёстче или вдвое мягче?',
    promptHint: 'При последовательном соединении обе пружины испытывают одну и ту же силу F, а их удлинения складываются.',
    options: [
      {
        label: 'Система станет вдвое мягче: k_общ = 30 Н/м, а удлинение удвоится',
        isCorrect: true,
        diagnosis:
          'Верно! При последовательном соединении x = x₁ + x₂ = F/k₁ + F/k₂, откуда 1/k_общ = 1/k₁ + 1/k₂ = 2/60 → k_общ = 30 Н/м.',
      },
      {
        label: 'Жёсткости сложатся: k_общ = k₁ + k₂ = 120 Н/м',
        isCorrect: false,
        diagnosis:
          'Сложение жёсткостей (k₁ + k₂) работает при параллельном соединении, когда пружины делят нагрузку пополам. При последовательном они тянутся обе полной силой F!',
      },
      {
        label: 'Удлинение не изменится, так как нагрузка всё равно одна и та же',
        isCorrect: false,
        diagnosis:
          'Сила натяжения в обеих пружинах равна mg, поэтому каждая пружина растянется на F/k — суммарное растяжение станет в 2 раза больше.',
      },
    ],
    numericPrompt: {
      label: 'Вычисли эквивалентную жёсткость k_общ',
      unit: 'Н/м',
      expectedValue: 30,
      tolerance: 1.5,
    },
    applyPreset: {
      cameraPreset: 'physics',
      massKg: 0.3,
      stiffness1: 60,
      stiffness2: 60,
      couplingMode: 'series',
      gravityPlanet: 'earth',
    },
    firstPrinciplesDerivation:
      'Последовательное соединение: $x_{\\Sigma} = \\frac{F}{k_1} + \\frac{F}{k_2} \\Rightarrow k_{\\text{eff}} = \\frac{k_1 k_2}{k_1 + k_2} = \\frac{3600}{120} = 30\\text{ Н/м}$.',
  },
  {
    id: 'mission-titration-acetate',
    domain: 'chemistry',
    title: 'Миссия 3 · Гидролиз в точке эквивалентности (Химия)',
    question:
      'В конической колбе на магнитной мешалке находится 25 мл 0.10 М уксусной кислоты CH₃COOH с фенолфталеином. Из бюретки прикапали ровно 25 мл 0.10 М NaOH. Каким будет pH и цвет раствора в колбе?',
    promptHint: 'Вся кислота превратилась в соль CH₃COONa. Взаимодействует ли ацетат-ион CH₃COO⁻ с водой?',
    options: [
      {
        label: 'pH ≈ 8.7 (щелочная среда), раствор станет бледно-розовым из-за гидролиза CH₃COO⁻',
        isCorrect: true,
        diagnosis:
          'Отлично! Анион слабой кислоты CH₃COO⁻ отнимает протон у воды (CH₃COO⁻ + H₂O ⇌ CH₃COOH + OH⁻), делая раствор слабощелочным — именно поэтому фенолфталеин окрашивается.',
      },
      {
        label: 'pH строго 7.00 (нейтральная среда), раствор останется бесцветным',
        isCorrect: false,
        diagnosis:
          'pH = 7.00 бывает только при титровании сильной кислоты сильной щёлочью (например HCl + NaOH). У слабой уксусной кислоты соль подвергается гидролизу по аниону!',
      },
      {
        label: 'pH < 4.5 (кислая среда), потому что уксусная кислота слабая и не реагирует с NaOH',
        isCorrect: false,
        diagnosis:
          'Щёлочь NaOH полностью связывает слабую кислоту CH₃COOH в соль CH₃COONa, поэтому кислотность полностью исчезает.',
      },
    ],
    numericPrompt: {
      label: 'Оцени pH в точке эквивалентности (0.10 М CH₃COOH + 0.10 М NaOH)',
      unit: 'pH',
      expectedValue: 8.72,
      tolerance: 0.45,
    },
    applyPreset: {
      cameraPreset: 'chemistry',
      chemExperiment: 'titration',
      acidType: 'acetic',
      indicator: 'phenolphthalein',
      addedReagentMl: 25.0,
      temperatureC: 25,
    },
    firstPrinciplesDerivation:
      'В точке эквивалентности $[\\text{CH}_3\\text{COO}^-] = 0.05\\text{ моль/л}$. Константа гидролиза $K_h = K_w / K_a \\approx 5.71 \\cdot 10^{-10}$, откуда $[\\text{OH}^-] \\approx \\sqrt{K_h \\cdot 0.05} \\Rightarrow \\text{pH} \\approx 8.72$.',
  },
  {
    id: 'mission-copper-ligand',
    domain: 'chemistry',
    title: 'Миссия 4 · Смена цвета и лиганды в колбе (Химия)',
    question:
      'При медленном добавлении раствора аммиака NH₃ к голубому раствору CuSO₄ сначала выпадает бледно-бирюзовый осадок, а затем раствор становится ярко-индиго. Почему осадок исчезает?',
    promptHint: 'Сравни силу координационных связей ионов Cu²⁺ с водой и аммиаком.',
    options: [
      {
        label: 'Избыток NH₃ замещает лиганды H₂O и растворяет Cu(OH)₂ с образованием прочного комплекса [Cu(NH₃)₄]²⁺',
        isCorrect: true,
        diagnosis:
          'Точно! Более сильные доноры электронной пары NH₃ связывают ион Cu²⁺ в устойчивый тетраамминмедный(II) комплекс глубокого сине-фиолетового цвета.',
      },
      {
        label: 'Медь восстанавливается аммиаком до металлической пыли',
        isCorrect: false,
        diagnosis:
          'При комнатной температуре в водном растворе степень окисления меди остаётся +2 — меняется только координационная сфера вокруг иона Cu²⁺.',
      },
      {
        label: 'Это просто оптический обман из-за нагревания колбы на плитке',
        isCorrect: false,
        diagnosis:
          'Глубокий цвет вызван расщеплением d-орбиталей меди сильным полем лигандов NH₃ (сдвигом полосы поглощения в спектре).',
      },
    ],
    applyPreset: {
      cameraPreset: 'chemistry',
      chemExperiment: 'copper_complex',
      addedReagentMl: 22.0,
      temperatureC: 24,
    },
    firstPrinciplesDerivation:
      'Этап 1: $\\text{Cu}^{2+} + 2\\text{NH}_3\\cdot\\text{H}_2\\text{O} \\to \\text{Cu(OH)}_2\\downarrow + 2\\text{NH}_4^+$. Этап 2: $\\text{Cu(OH)}_2 + 4\\text{NH}_3 \\to [\\text{Cu(NH}_3)_4]^{2+} + 2\\text{OH}^-$.',
  },
  {
    id: 'mission-prism-dispersion',
    domain: 'physics',
    title: 'Миссия 5 · Дисперсия света в стеклянной призме (Оптика)',
    question:
      'На равностороннюю призму из тяжёлого флинтгласа (n = 1.68) направили узкий белый луч. Какие лучи отклонятся от первоначального направления СИЛЬНЕЕ: фиолетовые (λ = 410 нм) или красные (λ = 660 нм), и почему?',
    promptHint: 'Показатель преломления стекла n(λ) возрастает при уменьшении длины волны λ (нормальная дисперсия).',
    options: [
      {
        label: 'Фиолетовые лучи преломятся и отклонятся сильнее, потому что n_фиол > n_красн и скорость света в стекле меньше',
        isCorrect: true,
        diagnosis:
          'Верно! Для нормальной дисперсии фиолетовый свет (меньшая λ) сильнее взаимодействует с электронами среды, поэтому v = c/n ниже, а угол отклонения δ больше.',
      },
      {
        label: 'Красные лучи отклонятся сильнее, потому что у них больше длина волны',
        isCorrect: false,
        diagnosis:
          'Наоборот: более длинноволновые красные лучи испытывают меньшее замедление в стекле (меньший n), поэтому слабее меняют направление.',
      },
      {
        label: 'Все цвета спектра отклонятся на один и тот же угол 60°',
        isCorrect: false,
        diagnosis:
          'Одинаковое отклонение было бы лишь при независимости n от частоты — тогда не существовало бы радуги и призменных спектрометров.',
      },
    ],
    applyPreset: {
      cameraPreset: 'optics',
      laserEnabled: true,
      dispersionMode: 'white',
      glassMaterial: 'flint',
      wavelengthNm: 450,
    },
    firstPrinciplesDerivation:
      'По закону Снеллиуса $n_1 \\sin i = n(\\lambda) \\sin r$. Согласно формуле Коши $n(\\lambda) \\approx A + B/\\lambda^2$, поэтому $n_{\\text{фиол}} > n_{\\text{красн}}$ и $\\delta_{\\text{фиол}} > \\delta_{\\text{красн}}$.',
  },
  {
    id: 'mission-ohms-electrolysis',
    domain: 'physics',
    title: 'Миссия 6 · Закон Ома, мощность лампы и электролиз (Электричество)',
    question:
      'В 3D-цепи с нагрузкой R = 6 Ом мы повышаем напряжение источника постоянного тока в 2 раза (с 4 В до 8 В). Во сколько раз вырастет тепловая мощность P, выделяемая на спирали лампы, и какое соотношение объёмов газов H₂ : O₂ выделится в электролизёре?',
    promptHint: 'Мощность равна P = U·I = U²/R, а формула воды — H₂O.',
    options: [
      {
        label: 'Мощность P вырастет в 4 раза (с 2.67 до 10.67 Вт), а газов выделится H₂ : O₂ = 2 : 1',
        isCorrect: true,
        diagnosis:
          'Идеально! Ток I = U/R удваивается, и U тоже удваивается → мощность U²/R растёт квадратично (в 4 раза!). А при разложении 2H₂O → 2H₂↑ + O₂↑ объём водорода вдвое больше кислорода.',
      },
      {
        label: 'Мощность P вырастет ровно в 2 раза, а H₂ : O₂ = 1 : 1',
        isCorrect: false,
        diagnosis:
          'Не забывай квадратичную зависимость мощности P = U²/R и стехиометрию молекулы воды H₂O (два атома H на один атом O).',
      },
      {
        label: 'Мощность не изменится, потому что сопротивление R = 6 Ом осталось прежним',
        isCorrect: false,
        diagnosis:
          'Постоянное R как раз и даёт квадратичный рост мощности при увеличении напряжения: P = U² / R.',
      },
    ],
    numericPrompt: {
      label: 'Вычисли мощность P на нагрузке R = 6 Ом при U = 6 В',
      unit: 'Вт',
      expectedValue: 6.0,
      tolerance: 0.3,
    },
    applyPreset: {
      cameraPreset: 'electro',
      circuitClosed: true,
      voltageV: 8.0,
      resistanceOhms: 6,
    },
    firstPrinciplesDerivation:
      'Ток $I = \\frac{U}{R}$. Мощность $P = U \\cdot I = \\frac{U^2}{R} = \\frac{6^2}{6} = 6.0\\text{ Вт}$. Реакция электролиза: $2\\text{H}_2\\text{O} \\xrightarrow{\\text{ток}} 2\\text{H}_2\\uparrow + \\text{O}_2\\uparrow$.',
  },
];
