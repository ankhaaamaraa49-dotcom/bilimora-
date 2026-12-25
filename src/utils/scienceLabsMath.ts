export type AcidType = 'acetic' | 'hcl';
export type IndicatorType = 'phenolphthalein' | 'bromothymol' | 'methyl_orange';

const KW = 1e-14;
// Acetic acid Ka at 25°C (pKa ≈ 4.757)
export const ACETIC_KA = 1.75e-5;

/**
 * Exact charge-balance solver via monotonic bisection in pH ∈ [0, 14].
 * Handles dilute solutions, weak/strong acids, buffer zone, and exact equivalence point.
 */
export function solveTitrationPh(params: {
  acidType: AcidType;
  acidVolMl: number;
  acidConcM: number;
  baseConcM: number;
  addedBaseMl: number;
}): number {
  const va = Math.max(0.1, params.acidVolMl);
  const vb = Math.max(0, params.addedBaseMl);
  const vTot = va + vb;

  const caEff = (Math.max(1e-5, params.acidConcM) * va) / vTot;
  const naPlus = (Math.max(0, params.baseConcM) * vb) / vTot;

  // Charge balance residual: f(pH) = [H+] + [Na+] - [OH-] - [A-]
  // As pH increases, [H+] decreases and [OH-], [A-] increase -> f(pH) strictly decreases.
  const residual = (ph: number): number => {
    const h = Math.pow(10, -ph);
    const oh = KW / h;
    const anion =
      params.acidType === 'hcl'
        ? caEff
        : caEff * (ACETIC_KA / (h + ACETIC_KA));
    return h + naPlus - oh - anion;
  };

  let low = 0.0;
  let high = 14.0;
  for (let i = 0; i < 64; i++) {
    const mid = 0.5 * (low + high);
    if (residual(mid) > 0) {
      low = mid;
    } else {
      high = mid;
    }
  }
  return 0.5 * (low + high);
}

export function getTitrationEquivalenceVolume(
  acidVolMl: number,
  acidConcM: number,
  baseConcM: number
): number {
  return (Math.max(0.1, acidVolMl) * Math.max(1e-5, acidConcM)) / Math.max(1e-5, baseConcM);
}

import type { Language } from '../i18n/translations.ts';

export function getIndicatorColor(
  ph: number,
  indicator: IndicatorType,
  lang: Language = 'ru'
): { fill: string; label: string } {
  const tr = (ru: string, mn: string, en: string) =>
    lang === 'mn' ? mn : lang === 'en' ? en : ru;
  if (indicator === 'phenolphthalein') {
    // Colorless < 8.2 -> vibrant magenta >= 10.0
    if (ph < 8.2) {
      return { fill: 'rgba(219, 234, 254, 0.55)', label: tr('Бесцветный', 'Өнгөгүй', 'Colorless') };
    }
    const alpha = Math.min(0.88, 0.25 + ((ph - 8.2) / 1.8) * 0.63);
    return {
      fill: `rgba(219, 39, 119, ${alpha.toFixed(2)})`,
      label:
        ph >= 9.8
          ? tr('Малиновый (pH > 9.8)', 'Хүрэн ягаан (pH > 9.8)', 'Magenta (pH > 9.8)')
          : tr('Бледно-розовый (переход)', 'Цайвар ягаан (шилжилт)', 'Pale pink (transition)'),
    };
  }
  if (indicator === 'bromothymol') {
    // Yellow < 6.0 -> emerald green 6.0..7.6 -> cobalt blue > 7.6
    if (ph < 6.0) {
      return {
        fill: 'rgba(250, 204, 21, 0.78)',
        label: tr('Жёлтый (кислая среда)', 'Шар (хүчиллэг орчин)', 'Yellow (acidic)'),
      };
    }
    if (ph <= 7.6) {
      return {
        fill: 'rgba(16, 185, 129, 0.78)',
        label: tr('Изумрудный (нейтр. зона)', 'Маргад ногоон (саармаг)', 'Emerald (neutral zone)'),
      };
    }
    return {
      fill: 'rgba(37, 99, 235, 0.80)',
      label: tr('Синий (щелочная среда)', 'Цэнхэр (шүлтлэг орчин)', 'Blue (alkaline)'),
    };
  }
  // methyl_orange: Red < 3.1 -> orange 3.1..4.4 -> yellow > 4.4
  if (ph < 3.1) {
    return {
      fill: 'rgba(220, 38, 38, 0.78)',
      label: tr('Красный (сильнокислая)', 'Улаан (хүчтэй хүчиллэг)', 'Red (strongly acidic)'),
    };
  }
  if (ph <= 4.4) {
    return {
      fill: 'rgba(249, 115, 22, 0.80)',
      label: tr('Оранжевый (переход)', 'Улбар шар (шилжилт)', 'Orange (transition)'),
    };
  }
  return {
    fill: 'rgba(250, 204, 21, 0.74)',
    label: tr('Жёлтый (pH > 4.4)', 'Шар (pH > 4.4)', 'Yellow (pH > 4.4)'),
  };
}

// =====================================================================
// Physics Lab: Charged Particle in Crossed E and B Fields (Lorentz Force)
// =====================================================================

const ATOMIC_MASS_UNIT_KG = 1.6605390666e-27;
const ELEMENTARY_CHARGE_C = 1.602176634e-19;

/**
 * Computes physical cyclotron (Larmor) radius in meters: r_L = m * v / (|q| * B)
 */
export function computeLarmorRadiusMeters(params: {
  massU: number;
  chargeZ: number;
  speedKms: number;
  bTesla: number;
}): number {
  const m = Math.max(0.0005, params.massU) * ATOMIC_MASS_UNIT_KG;
  const q = Math.max(1, Math.abs(params.chargeZ)) * ELEMENTARY_CHARGE_C;
  const v = Math.abs(params.speedKms) * 1e3;
  const b = Math.max(0.02, Math.abs(params.bTesla));
  return (m * v) / (q * b);
}

/**
 * E x B drift speed in m/s when E is perpendicular to B: v_d = E / B
 */
export function computeCrossedFieldDriftSpeedMs(eFieldVm: number, bTesla: number): number {
  return eFieldVm / Math.max(0.02, Math.abs(bTesla));
}

export interface LorentzParticleState {
  x: number;
  y: number;
  vx: number;
  vy: number;
  trail: Array<[number, number]>;
}

/**
 * RK4 integrator for Lorentz equation in simulation plane (B along +z, E along +y):
 * dvx/dt = (q/m) * B * vy
 * dvy/dt = (q/m) * (E_scaled - B * vx)
 */
export function stepLorentzRK4(
  state: LorentzParticleState,
  params: {
    chargeToMassRatio: number; // q_z / m_u
    bTesla: number;
    eScaled: number; // normalized crossed E field
  },
  dt: number
): { x: number; y: number; vx: number; vy: number; speed: number } {
  const omegaB = params.chargeToMassRatio * params.bTesla;
  const accelE = params.chargeToMassRatio * params.eScaled;

  const deriv = (vx: number, vy: number): [number, number, number, number] => [
    vx,
    vy,
    omegaB * vy,
    accelE - omegaB * vx,
  ];

  const [k1x, k1y, k1vx, k1vy] = deriv(state.vx, state.vy);
  const [k2x, k2y, k2vx, k2vy] = deriv(
    state.vx + 0.5 * dt * k1vx,
    state.vy + 0.5 * dt * k1vy
  );
  const [k3x, k3y, k3vx, k3vy] = deriv(
    state.vx + 0.5 * dt * k2vx,
    state.vy + 0.5 * dt * k2vy
  );
  const [k4x, k4y, k4vx, k4vy] = deriv(
    state.vx + dt * k3vx,
    state.vy + dt * k3vy
  );

  const nx = state.x + (dt / 6) * (k1x + 2 * k2x + 2 * k3x + k4x);
  const ny = state.y + (dt / 6) * (k1y + 2 * k2y + 2 * k3y + k4y);
  const nvx = state.vx + (dt / 6) * (k1vx + 2 * k2vx + 2 * k3vx + k4vx);
  const nvy = state.vy + (dt / 6) * (k1vy + 2 * k2vy + 2 * k3vy + k4vy);

  return {
    x: nx,
    y: ny,
    vx: nvx,
    vy: nvy,
    speed: Math.hypot(nvx, nvy),
  };
}

// =====================================================================
// Math Lab: Fourier Series Epicycles & Gibbs Phenomenon
// =====================================================================

export type FourierWaveform = 'square' | 'sawtooth' | 'triangle' | 'rectified';

export interface FourierHarmonic {
  n: number;
  an: number;
  bn: number;
  amplitude: number;
}

export function getFourierCoefficients(
  waveform: FourierWaveform,
  harmonicsCount: number
): { a0: number; terms: FourierHarmonic[] } {
  const N = Math.max(1, Math.min(40, Math.round(harmonicsCount)));
  const terms: FourierHarmonic[] = [];

  if (waveform === 'square') {
    for (let k = 0; k < N; k++) {
      const n = 2 * k + 1;
      const bn = 4 / (Math.PI * n);
      terms.push({ n, an: 0, bn, amplitude: Math.abs(bn) });
    }
    return { a0: 0, terms };
  }

  if (waveform === 'sawtooth') {
    for (let n = 1; n <= N; n++) {
      const bn = (2 * Math.pow(-1, n + 1)) / (Math.PI * n);
      terms.push({ n, an: 0, bn, amplitude: Math.abs(bn) });
    }
    return { a0: 0, terms };
  }

  if (waveform === 'triangle') {
    for (let k = 0; k < N; k++) {
      const n = 2 * k + 1;
      const sign = k % 2 === 0 ? 1 : -1;
      const bn = (8 * sign) / (Math.PI * Math.PI * n * n);
      terms.push({ n, an: 0, bn, amplitude: Math.abs(bn) });
    }
    return { a0: 0, terms };
  }

  // Full-wave rectified |sin(t)|: a0/2 = 2/pi, cos(2*k*t)
  for (let k = 1; k <= N; k++) {
    const n = 2 * k;
    const an = -4 / (Math.PI * (n * n - 1));
    terms.push({ n, an, bn: 0, amplitude: Math.abs(an) });
  }
  return { a0: 2 / Math.PI, terms };
}

export function evaluateFourierTarget(waveform: FourierWaveform, theta: number): number {
  const twoPi = Math.PI * 2;
  const wrapped = ((theta % twoPi) + twoPi) % twoPi; // [0, 2*pi)
  if (waveform === 'square') {
    return wrapped < Math.PI ? 1 : -1;
  }
  if (waveform === 'sawtooth') {
    const shifted = wrapped > Math.PI ? wrapped - twoPi : wrapped;
    return shifted / Math.PI;
  }
  if (waveform === 'triangle') {
    const shifted = wrapped > Math.PI ? wrapped - twoPi : wrapped;
    return 1 - (2 * Math.abs(Math.abs(shifted) - Math.PI / 2)) / Math.PI;
  }
  return Math.abs(Math.sin(theta));
}

export function evaluateFourierSeries(
  waveform: FourierWaveform,
  harmonicsCount: number,
  theta: number
): number {
  const { a0, terms } = getFourierCoefficients(waveform, harmonicsCount);
  let sum = a0;
  for (const term of terms) {
    sum += term.an * Math.cos(term.n * theta) + term.bn * Math.sin(term.n * theta);
  }
  return sum;
}

export function computeFourierApproximationMetrics(
  waveform: FourierWaveform,
  harmonicsCount: number
): { rmsError: number; peakValue: number; gibbsOvershootPct: number } {
  const samples = 720;
  let sqErr = 0;
  let peak = 0;
  for (let i = 0; i < samples; i++) {
    const theta = (i / samples) * Math.PI * 2 + 0.002;
    const approx = evaluateFourierSeries(waveform, harmonicsCount, theta);
    const target = evaluateFourierTarget(waveform, theta);
    sqErr += (approx - target) ** 2;
    if (Math.abs(approx) > peak) {
      peak = Math.abs(approx);
    }
  }
  const rmsError = Math.sqrt(sqErr / samples);
  // Discontinuity jump amplitude is Δy = 2 (from -1 to +1) for square and sawtooth waves
  const gibbsOvershootPct =
    waveform === 'square' || waveform === 'sawtooth'
      ? Math.max(0, ((peak - 1) / 2) * 100)
      : 0;
  return { rmsError, peakValue: peak, gibbsOvershootPct };
}
