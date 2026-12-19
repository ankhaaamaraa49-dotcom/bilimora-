import {
  getIndicatorColor,
  getTitrationEquivalenceVolume,
  solveTitrationPh,
  type AcidType,
  type IndicatorType,
} from './scienceLabsMath.ts';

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

export function computeChemFlaskState(params: {
  experimentId: ChemLabExperimentId;
  acidType: AcidType;
  indicator: IndicatorType;
  acidVolMl: number;
  acidConcM: number;
  baseConcM: number;
  addedReagentMl: number;
  temperatureC: number;
}): ChemFlaskState {
  const tempFactor = Math.max(0.4, Math.min(2.2, (params.temperatureC - 10) / 25));
  const vaporRate = params.temperatureC > 52 ? Math.min(1, (params.temperatureC - 52) / 43) : 0;
  const fillFraction = Math.min(
    0.85,
    Math.max(0.28, (params.acidVolMl + params.addedReagentMl) / 90)
  );

  if (params.experimentId === 'carbonate_gas') {
    // CaCO3 (s) + 2 HCl (aq) -> CaCl2 (aq) + H2O + CO2 (g)
    // Burette delivers HCl onto CaCO3 suspension; stoichiometric saturation around 30 mL
    const maxVol = 30;
    const ratio = Math.max(0, Math.min(1.5, params.addedReagentMl / maxVol));
    const ph = Math.max(1.2, Math.min(8.3, 8.3 - ratio * 4.8));
    // Active CO2 gas bubbling peaks while acid is reacting with carbonate and scales with T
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
          ? 'Взвесь CaCO₃ (реакция не начата)'
          : ratio < 1.0
          ? 'Бурное выделение CO₂↑ и просветление раствора'
          : 'Карбонат полностью растворён (избыток HCl)',
      bubbleRate,
      vaporRate,
      fillFraction,
      progressPercent: Math.min(100, Math.round(ratio * 100)),
      reactionEquation: 'CaCO₃(тв) + 2HCl(р-р) → CaCl₂(р-р) + H₂O + CO₂↑',
      mechanismSummary:
        'Протоны H⁺ разрушают карбонатную решётку с образованием угольной кислоты H₂CO₃, которая мгновенно распадается на воду и углекислый газ CO₂↑.',
    };
  }

  if (params.experimentId === 'copper_complex') {
    // CuSO4 (light blue) + 4 NH3·H2O -> [Cu(NH3)4]SO4 (deep royal sapphire blue)
    const eqMl = 24;
    const ratio = Math.max(0, Math.min(1.5, params.addedReagentMl / eqMl));
    const ph = Math.min(11.4, 4.6 + ratio * 5.2);
    // Interpolate sky blue (#60A5FA) -> cloudy hydroxide (#2DD4BF) -> deep tetraamminecopper (#1D4ED8 / #312E81)
    let solutionHex = '#60A5FA';
    let colorLabel = 'Аквакомплекс [Cu(H₂O)₆]²⁺ (голубой)';
    if (ratio >= 0.18 && ratio < 0.52) {
      solutionHex = '#14B8A6';
      colorLabel = 'Осадок Cu(OH)₂↓ (бирюзовая взвесь)';
    } else if (ratio >= 0.52) {
      solutionHex = '#1E3A8A';
      colorLabel = 'Аммиачный комплекс [Cu(NH₃)₄]²⁺ (глубокий индиго)';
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
      mechanismSummary:
        'Молекулы NH₃ являются более сильными лигандами, чем H₂O: сначала выпадает осадок Cu(OH)₂, который затем растворяется за счёт комплексообразования.',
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
  const ind = getIndicatorColor(ph, params.indicator);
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
        ? 'При титровании слабой кислоты образуется буферная система, а в точке эквивалентности гидролиз ацетат-иона смещает pH в щелочную область (> 8.5).'
        : 'Сильная кислота и сильное основание нейтрализуют друг друга полностью: в точке эквивалентности pH строго равна 7.00 при 25 °C.',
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
    cameraPreset: 'overview' | 'physics' | 'chemistry';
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
];
