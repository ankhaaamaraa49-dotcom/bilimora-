import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import {
  Play,
  Pause,
  RotateCcw,
  StepForward,
  CheckCircle2,
  XCircle,
  ArrowRight,
  FlaskConical,
  Sparkles,
  Download,
  BookmarkPlus,
  Trash2,
  Crosshair,
} from 'lucide-react';
import { ScientificMarkdown } from './ScientificMarkdown.tsx';
import {
  computeCrossedFieldDriftSpeedMs,
  computeFourierApproximationMetrics,
  computeLarmorRadiusMeters,
  evaluateFourierSeries,
  evaluateFourierTarget,
  getFourierCoefficients,
  getIndicatorColor,
  getTitrationEquivalenceVolume,
  solveTitrationPh,
  stepLorentzRK4,
  type AcidType,
  type FourierWaveform,
  type IndicatorType,
  type LorentzParticleState,
} from '../utils/scienceLabsMath.ts';

export type SimulationLabId =
  | 'pendulum'
  | 'surface3d'
  | 'bohr'
  | 'gradient'
  | 'titration'
  | 'lorentz'
  | 'fourier';

interface SimulationLabsSectionProps {
  activeLabOverride?: SimulationLabId | null;
  onOpenAiTeacher: (presetPrompt?: string) => void;
  onOpen3DLab?: () => void;
  onRecordSelfAttempt?: (subject: string, topic: string) => void;
}

interface LabChallenge {
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

const LAB_CHALLENGES: Record<SimulationLabId, LabChallenge> = {
  pendulum: {
    question:
      'Гипотеза: что произойдёт с замкнутым овалом на фазовом портрете (θ, ω), если увеличить коэффициент трения γ от 0 до 0.25?',
    options: [
      'Траектория скрутится по спирали к центру (0, 0) — аттрактору покоя',
      'Площадь петли на фазовом портрете увеличится вдвое',
      'Траектория останется замкнутой, но сместится вправо',
    ],
    correctIndex: 0,
    explanation:
      'Диссипация отбирает механическую энергию: дивергенция фазового потока равна -2γ < 0, поэтому фазовая траектория сжимается в спираль к устойчивому фокусу (0, 0).',
  },
  surface3d: {
    question:
      'Гипотеза: в седловой точке поверхности z = x² − y² при (x₀, y₀) = (0, 0) градиент ∇f равен нулю. Почему это не минимум?',
    options: [
      'Вдоль оси x функция растёт (fₓₓ > 0), а вдоль оси y убывает (fᵧᵧ < 0)',
      'Производная в точке (0, 0) не существует',
      'Градиент всегда направлен перпендикулярно оси z',
    ],
    correctIndex: 0,
    explanation:
      'Условие ∇f = 0 является лишь необходимым для экстремума: матрица Гессе имеет собственные значения разных знаков (+2 и -2), образуя седло.',
  },
  bohr: {
    question:
      'Гипотеза: при интенсивном спринте в мышцах pH крови падает до 7.10, а температура и pCO₂ растут. Как это влияет на доставку O₂?',
    options: [
      'P₅₀ увеличивается, кривая сдвигается вправо — гемоглобин легче отдаёт кислород тканям',
      'P₅₀ уменьшается, гемоглобин прочнее удерживает весь кислород в капиллярах',
      'Форма кривой не зависит от pH и температуры',
    ],
    correctIndex: 0,
    explanation:
      'Эффект Бора: ионы H⁺ стабилизируют дезокси-форму гемоглобина (T-состояние), повышая P₅₀ и резко увеличивая полезную отдачу ΔY% в работающих мышцах.',
  },
  gradient: {
    question:
      'Гипотеза: что происходит в узкой крутой долине, когда шаг обучения η превышает критический порог устойчивости (η > 2/L)?',
    options: [
      'SGD начинает перепрыгивать стенки оврага с нарастающей осцилляцией и может разойтись',
      'SGD мгновенно переходит к точному глобальному минимуму за 1 шаг',
      'Импульс β всегда уменьшает размер шага до нуля',
    ],
    correctIndex: 0,
    explanation:
      'Поперёк крутых стенок кривизна велика: при η > 2/λ_max градиентный шаг меняет знак с коэффициентом > 1, вызывая геометрическую расходимость.',
  },
  titration: {
    question:
      'Гипотеза: при титровании слабой уксусной кислоты CH₃COOH (pKₐ = 4.76) сильным основанием NaOH какой будет pH в точке эквивалентности?',
    options: [
      'Выше 7.0 (щелочная среда) из-за гидролиза ацетат-иона CH₃COO⁻',
      'Строго равна 7.00, как для соляной кислоты HCl',
      'Ниже 4.0 из-за избытка недиссоциированной кислоты',
    ],
    correctIndex: 0,
    explanation:
      'В точке эквивалентности вся кислота превращена в соль CH₃COONa; анион CH₃COO⁻ связывает H⁺ из воды (гидролиз), поэтому среда щелочная (pH ≈ 8.7) — идеально подходит фенолфталеин.',
  },
  lorentz: {
    question:
      'Гипотеза: при чисто магнитном поле (E = 0) протон (1 а.е.м.) и дейтрон (2 а.е.м.) с одинаковыми v₀ и B влетают в камеру. Как соотносятся их радиусы циклотронных орбит?',
    options: [
      'Радиус дейтрона ровно в 2 раза больше, так как r_L = mv / (|q|B)',
      'Радиусы одинаковы, потому что заряды частиц равны',
      'Дейтрон сразу останавливается из-за большей массы',
    ],
    correctIndex: 0,
    explanation:
      'Магнитная сила Лоренца перпендикулярна скорости и не совершает работы (v = const). Из равенства mv²/r = |q|vB следует r_L = mv/(|q|B), что лежит в основе масс-спектрометрии.',
  },
  fourier: {
    question:
      'Гипотеза: при добавлении всё большего числа гармоник N к прямоугольному меандру у разрыва возникает выброс ~9% (явление Гиббса). Исчезнет ли он при N = 1000?',
    options: [
      'Нет: ширина выброса сожмётся к нулю, а пик амплитуды останется около 8.95% от скачка',
      'Да, выброс полностью пропадёт уже после 20-й гармоники',
      'Пик выброса вырастет до бесконечности пропорционально N',
    ],
    correctIndex: 0,
    explanation:
      'Интеграл Синуса ∫₀^π (sin t)/t dt / π определяет универсальную константу Гиббса-Вилбрахама: равномерной сходимости у разрыва нет, остаётся локальный звон ~8.95%.',
  },
};

interface RecordedLabTrial {
  id: string;
  lab: SimulationLabId;
  labLabel: string;
  timestamp: string;
  params: string;
  telemetry: string;
}

const LAB_TITLES: Record<SimulationLabId, string> = {
  pendulum: '01. Физика · Фазовый портрет',
  surface3d: '02. Математика · 3D Градиент',
  bohr: '03. Биохимия · Эффект Бора',
  gradient: '04. ИИ · Градиентный спуск',
  titration: '05. Химия · Титрование и pH',
  lorentz: '06. Физика · Сила Лоренца',
  fourier: '07. Математика · Ряды Фурье',
};

const escapeCsvField = (value: string): string => {
  const safe = value.replace(/"/g, '""');
  return /[",\n\r]/.test(safe) ? `"${safe}"` : safe;
};

export const SimulationLabsSection: React.FC<SimulationLabsSectionProps> = ({
  activeLabOverride,
  onOpenAiTeacher,
  onOpen3DLab,
  onRecordSelfAttempt,
}) => {
  const [activeLab, setActiveLab] = useState<SimulationLabId>('pendulum');
  const [isRunning, setIsRunning] = useState<boolean>(true);
  const [isDarkCanvas, setIsDarkCanvas] = useState<boolean>(() =>
    typeof document !== 'undefined' && document.documentElement.classList.contains('dark')
  );

  // Calibrated hover probe & experimental snapshot log
  const hoverCanvasRef = useRef<{ x: number; y: number } | null>(null);
  const [canvasProbeText, setCanvasProbeText] = useState<string | null>(null);
  const [recordedTrials, setRecordedTrials] = useState<RecordedLabTrial[]>([]);

  // Challenge answer state per lab
  const [selectedAnswers, setSelectedAnswers] = useState<Record<string, number>>({});
  const [checkedChallenge, setCheckedChallenge] = useState<Record<string, boolean>>({});

  // --- Lab 1: Pendulum & Phase Space ---
  const [pendL, setPendL] = useState(1.2); // m
  const [pendG, setPendG] = useState(9.81); // m/s^2
  const [pendGamma, setPendGamma] = useState(0.08); // 1/s
  const [pendTheta0, setPendTheta0] = useState(2.1); // rad
  const pendStateRef = useRef<{ theta: number; omega: number; trail: Array<[number, number]> }>({
    theta: 2.1,
    omega: 0,
    trail: [[2.1, 0]],
  });
  const [pendTelemetry, setPendTelemetry] = useState({ theta: 2.1, omega: 0, energy: 0 });

  // --- Lab 2: 3D Surface & Gradient ---
  const [surfKind, setSurfKind] = useState<'ripple' | 'saddle' | 'double_well' | 'gaussian'>('saddle');
  const [probeX, setProbeX] = useState(0.9);
  const [probeY, setProbeY] = useState(-0.6);
  const orbitRef = useRef({ yaw: 0.65, pitch: 0.55 });
  const isDragging3D = useRef(false);
  const lastDragPos = useRef({ x: 0, y: 0 });

  // --- Lab 3: Bohr Effect & Hemoglobin O2 Delivery ---
  const [bloodPh, setBloodPh] = useState(7.4);
  const [bloodCo2, setBloodCo2] = useState(40); // mmHg
  const [bloodTemp, setBloodTemp] = useState(37.0); // C
  const rbcPhaseRef = useRef(0);

  // --- Lab 4: Gradient Descent & Loss Landscape ---
  const [gdLandscape, setGdLandscape] = useState<'valley' | 'multimodal'>('valley');
  const [gdLr, setGdLr] = useState(0.14);
  const [gdMomentum, setGdMomentum] = useState(0.75);
  const [gdStartX, setGdStartX] = useState(-1.6);
  const [gdStartY, setGdStartY] = useState(1.3);
  const gdStateRef = useRef<{
    sgd: { x: number; y: number; path: Array<[number, number]>; losses: number[] };
    mom: { x: number; y: number; vx: number; vy: number; path: Array<[number, number]>; losses: number[] };
    step: number;
  }>({
    sgd: { x: -1.6, y: 1.3, path: [[-1.6, 1.3]], losses: [] },
    mom: { x: -1.6, y: 1.3, vx: 0, vy: 0, path: [[-1.6, 1.3]], losses: [] },
    step: 0,
  });
  const [gdTelemetry, setGdTelemetry] = useState({ step: 0, lossSgd: 0, lossMom: 0, status: 'Спуск' });

  // --- Lab 5: Chemistry Acid-Base Titration ---
  const [titAcidType, setTitAcidType] = useState<AcidType>('acetic');
  const [titAcidVol, setTitAcidVol] = useState(25); // mL
  const [titAcidConc, setTitAcidConc] = useState(0.10); // mol/L
  const [titBaseConc, setTitBaseConc] = useState(0.10); // mol/L
  const [titAddedBase, setTitAddedBase] = useState(12.5); // mL
  const [titIndicator, setTitIndicator] = useState<IndicatorType>('phenolphthalein');
  const titDropPhaseRef = useRef(0);

  // --- Lab 6: Physics Lorentz Force Mass Spectrometer ---
  const [lorMassU, setLorMassU] = useState(2.0); // u (Deuteron / ion)
  const [lorChargeZ, setLorChargeZ] = useState(1); // +e
  const [lorSpeedKms, setLorSpeedKms] = useState(120); // km/s
  const [lorB, setLorB] = useState(0.50); // Tesla
  const [lorE, setLorE] = useState(0); // kV/m
  const lorStateRef = useRef<LorentzParticleState>({
    x: -1.4,
    y: 0,
    vx: 1.2,
    vy: 0,
    trail: [[-1.4, 0]],
  });
  const [lorTelemetry, setLorTelemetry] = useState({
    x: -1.4,
    y: 0,
    speedNorm: 1.2,
  });

  // --- Lab 7: Mathematics Fourier Epicycles & Gibbs ---
  const [fourierWave, setFourierWave] = useState<FourierWaveform>('square');
  const [fourierN, setFourierN] = useState(7);
  const fourierPhaseRef = useRef(0);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (activeLabOverride) {
      setActiveLab(activeLabOverride);
    }
  }, [activeLabOverride]);

  // Track theme mutations cleanly for canvas palette
  useEffect(() => {
    const updateDark = () => {
      setIsDarkCanvas(document.documentElement.classList.contains('dark'));
    };
    updateDark();
    const obs = new MutationObserver(updateDark);
    obs.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
    return () => obs.disconnect();
  }, []);

  // Math helpers for Lab 2 (3D surface)
  const evalSurface = useCallback(
    (x: number, y: number): { z: number; gx: number; gy: number } => {
      if (surfKind === 'ripple') {
        const r2 = x * x + y * y + 0.12;
        const r = Math.sqrt(r2);
        const z = 1.6 * Math.sin(2.4 * r) / (1 + 0.55 * r2);
        const eps = 0.005;
        const zx =
          (1.6 * Math.sin(2.4 * Math.sqrt((x + eps) ** 2 + y ** 2 + 0.12))) /
          (1 + 0.55 * ((x + eps) ** 2 + y ** 2 + 0.12));
        const zy =
          (1.6 * Math.sin(2.4 * Math.sqrt(x ** 2 + (y + eps) ** 2 + 0.12))) /
          (1 + 0.55 * (x ** 2 + (y + eps) ** 2 + 0.12));
        return { z, gx: (zx - z) / eps, gy: (zy - z) / eps };
      }
      if (surfKind === 'saddle') {
        const z = 0.35 * (x * x - y * y);
        return { z, gx: 0.7 * x, gy: -0.7 * y };
      }
      if (surfKind === 'double_well') {
        const z = 0.25 * (x * x - 1.3) ** 2 + 0.3 * y * y - 0.5;
        return { z, gx: (x * x - 1.3) * x, gy: 0.6 * y };
      }
      // gaussian
      const e = Math.exp(-(x * x + y * y));
      const z = 1.6 * e - 0.3;
      return { z, gx: -3.2 * x * e, gy: -3.2 * y * e };
    },
    [surfKind]
  );

  // Math helpers for Lab 3 (Bohr P50 & Hill saturation)
  const computedP50 = Math.max(
    12,
    Math.min(
      52,
      26.8 * Math.pow(10, 0.48 * (7.4 - bloodPh) + 0.003 * (bloodCo2 - 40) + 0.024 * (bloodTemp - 37.0))
    )
  );
  const hillSat = (po2: number, p50Val: number) => {
    const n = 2.8;
    const pN = Math.pow(Math.max(0, po2), n);
    return (pN / (pN + Math.pow(p50Val, n))) * 100;
  };
  const lungSat = hillSat(100, computedP50);
  const tissueSat = hillSat(25, computedP50);
  const o2DeliveryDelta = Math.max(0, lungSat - tissueSat);

  // Math helpers for Lab 4 (Loss surface)
  const evalLoss = useCallback(
    (x: number, y: number): { l: number; gx: number; gy: number } => {
      if (gdLandscape === 'valley') {
        // Anisotropic valley L = 0.18 x^2 + 2.4 y^2
        const l = 0.18 * x * x + 2.4 * y * y;
        return { l, gx: 0.36 * x, gy: 4.8 * y };
      }
      // Two wells + central ridge
      const l = 0.25 * (x * x - 1.2) ** 2 + 0.9 * y * y + 0.12 * x;
      return { l, gx: (x * x - 1.2) * x + 0.12, gy: 1.8 * y };
    },
    [gdLandscape]
  );

  const resetPendulum = useCallback(
    (customTheta?: number) => {
      const th = customTheta ?? pendTheta0;
      pendStateRef.current = { theta: th, omega: 0, trail: [[th, 0]] };
      setPendTelemetry({ theta: th, omega: 0, energy: pendG * pendL * (1 - Math.cos(th)) });
    },
    [pendTheta0, pendG, pendL]
  );

  const resetGradient = useCallback(
    (sx?: number, sy?: number) => {
      const x0 = sx ?? gdStartX;
      const y0 = sy ?? gdStartY;
      const initLoss = evalLoss(x0, y0).l;
      gdStateRef.current = {
        sgd: { x: x0, y: y0, path: [[x0, y0]], losses: [initLoss] },
        mom: { x: x0, y: y0, vx: 0, vy: 0, path: [[x0, y0]], losses: [initLoss] },
        step: 0,
      };
      setGdTelemetry({ step: 0, lossSgd: initLoss, lossMom: initLoss, status: 'Старт оптимизации' });
    },
    [gdStartX, gdStartY, evalLoss]
  );

  // Computed Chemistry Titration telemetry & curve
  const titEqVol = useMemo(
    () => getTitrationEquivalenceVolume(titAcidVol, titAcidConc, titBaseConc),
    [titAcidVol, titAcidConc, titBaseConc]
  );
  const titCurrentPh = useMemo(
    () =>
      solveTitrationPh({
        acidType: titAcidType,
        acidVolMl: titAcidVol,
        acidConcM: titAcidConc,
        baseConcM: titBaseConc,
        addedBaseMl: titAddedBase,
      }),
    [titAcidType, titAcidVol, titAcidConc, titBaseConc, titAddedBase]
  );
  const titEqPh = useMemo(
    () =>
      solveTitrationPh({
        acidType: titAcidType,
        acidVolMl: titAcidVol,
        acidConcM: titAcidConc,
        baseConcM: titBaseConc,
        addedBaseMl: titEqVol,
      }),
    [titAcidType, titAcidVol, titAcidConc, titBaseConc, titEqVol]
  );
  const titIndicatorMeta = useMemo(
    () => getIndicatorColor(titCurrentPh, titIndicator),
    [titCurrentPh, titIndicator]
  );

  // Computed Lorentz physics telemetry
  const lorRadiusMeters = useMemo(
    () =>
      computeLarmorRadiusMeters({
        massU: lorMassU,
        chargeZ: lorChargeZ,
        speedKms: lorSpeedKms,
        bTesla: lorB,
      }),
    [lorMassU, lorChargeZ, lorSpeedKms, lorB]
  );
  const lorDriftKms = useMemo(
    () => computeCrossedFieldDriftSpeedMs(lorE * 1e3, lorB) / 1e3,
    [lorE, lorB]
  );

  // Computed Fourier analysis telemetry
  const fourierMetrics = useMemo(
    () => computeFourierApproximationMetrics(fourierWave, fourierN),
    [fourierWave, fourierN]
  );

  const resetLorentz = useCallback(
    (customSpeed?: number) => {
      const v0 = (customSpeed ?? lorSpeedKms) / 100;
      lorStateRef.current = {
        x: -1.4,
        y: 0,
        vx: v0,
        vy: 0,
        trail: [[-1.4, 0]],
      };
      setLorTelemetry({ x: -1.4, y: 0, speedNorm: v0 });
    },
    [lorSpeedKms]
  );

  const stepLorentz = useCallback(
    (dt: number, updateUi = true) => {
      const st = lorStateRef.current;
      const next = stepLorentzRK4(
        st,
        {
          chargeToMassRatio: (lorChargeZ / Math.max(0.5, lorMassU)) * 3.8,
          bTesla: lorB,
          eScaled: lorE / 85,
        },
        dt
      );
      // Keep periodic horizontal viewport wrapping smoothly inside chamber [-3.2, 3.2]
      if (Math.abs(next.x) > 3.1 || Math.abs(next.y) > 2.4) {
        const v0 = lorSpeedKms / 100;
        st.x = -1.4;
        st.y = 0;
        st.vx = v0;
        st.vy = 0;
        st.trail = [[-1.4, 0]];
      } else {
        st.x = next.x;
        st.y = next.y;
        st.vx = next.vx;
        st.vy = next.vy;
        st.trail.push([st.x, st.y]);
        if (st.trail.length > 480) st.trail.shift();
      }
      if (updateUi) {
        setLorTelemetry({
          x: st.x,
          y: st.y,
          speedNorm: Math.hypot(st.vx, st.vy),
        });
      }
    },
    [lorChargeZ, lorMassU, lorB, lorE, lorSpeedKms]
  );

  const stepPendulum = useCallback(
    (dt: number) => {
      const s = pendStateRef.current;
      const deriv = (th: number, om: number): [number, number] => [
        om,
        -2 * pendGamma * om - (pendG / pendL) * Math.sin(th),
      ];
      const [k1t, k1o] = deriv(s.theta, s.omega);
      const [k2t, k2o] = deriv(s.theta + 0.5 * dt * k1t, s.omega + 0.5 * dt * k1o);
      const [k3t, k3o] = deriv(s.theta + 0.5 * dt * k2t, s.omega + 0.5 * dt * k2o);
      const [k4t, k4o] = deriv(s.theta + dt * k3t, s.omega + dt * k3o);

      s.theta += (dt / 6) * (k1t + 2 * k2t + 2 * k3t + k4t);
      s.omega += (dt / 6) * (k1o + 2 * k2o + 2 * k3o + k4o);
      s.trail.push([s.theta, s.omega]);
      if (s.trail.length > 420) s.trail.shift();

      const ke = 0.5 * (pendL * s.omega) ** 2;
      const pe = pendG * pendL * (1 - Math.cos(s.theta));
      setPendTelemetry({ theta: s.theta, omega: s.omega, energy: ke + pe });
    },
    [pendGamma, pendG, pendL]
  );

  const stepGradient = useCallback(() => {
    const st = gdStateRef.current;
    if (st.step > 140) return;
    // Clamp divergence nicely for display
    const clip = (v: number) => Math.max(-4.5, Math.min(4.5, v));

    const g1 = evalLoss(st.sgd.x, st.sgd.y);
    st.sgd.x = clip(st.sgd.x - gdLr * g1.gx);
    st.sgd.y = clip(st.sgd.y - gdLr * g1.gy);
    st.sgd.path.push([st.sgd.x, st.sgd.y]);
    const nextL1 = evalLoss(st.sgd.x, st.sgd.y).l;
    st.sgd.losses.push(nextL1);

    const g2 = evalLoss(st.mom.x, st.mom.y);
    st.mom.vx = gdMomentum * st.mom.vx - gdLr * g2.gx;
    st.mom.vy = gdMomentum * st.mom.vy - gdLr * g2.gy;
    st.mom.x = clip(st.mom.x + st.mom.vx);
    st.mom.y = clip(st.mom.y + st.mom.vy);
    st.mom.path.push([st.mom.x, st.mom.y]);
    const nextL2 = evalLoss(st.mom.x, st.mom.y).l;
    st.mom.losses.push(nextL2);

    st.step += 1;
    const diverging = Math.abs(st.sgd.x) > 3.2 || Math.abs(st.sgd.y) > 3.2 || nextL1 > 18;
    const converged = nextL2 < 0.01 && nextL1 < 0.02;
    setGdTelemetry({
      step: st.step,
      lossSgd: nextL1,
      lossMom: nextL2,
      status: diverging ? 'Осцилляция / Расходимость' : converged ? 'Сходимость достигнута' : 'Поиск минимума',
    });
  }, [evalLoss, gdLr, gdMomentum]);

  // Master Canvas Render Loop
  useEffect(() => {
    let rafId = 0;
    let frameCount = 0;

    const renderFrame = () => {
      frameCount += 1;
      const canvas = canvasRef.current;
      if (canvas) {
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        const w = canvas.clientWidth || 720;
        const h = canvas.clientHeight || 420;
        if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
          canvas.width = Math.round(w * dpr);
          canvas.height = Math.round(h * dpr);
        }
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.save();
          ctx.scale(dpr, dpr);

          const bg = isDarkCanvas ? '#121418' : '#FFFFFF';
          const gridC = isDarkCanvas ? '#222630' : '#EAE6DD';
          const axisC = isDarkCanvas ? '#6E7687' : '#8A8377';
          const ink = isDarkCanvas ? '#F4F1EA' : '#0F172A';
          const accentBlue = isDarkCanvas ? '#3B82F6' : '#1D4ED8';
          const accentEmerald = '#10B981';
          const accentAmber = '#D97706';
          const accentRed = '#DC2626';

          ctx.fillStyle = bg;
          ctx.fillRect(0, 0, w, h);

          if (activeLab === 'pendulum') {
            if (isRunning) {
              stepPendulum(0.018);
            }
            const midX = w * 0.44;

            // Left zone: physical pendulum
            ctx.strokeStyle = gridC;
            ctx.beginPath();
            ctx.moveTo(midX, 16);
            ctx.lineTo(midX, h - 16);
            ctx.stroke();

            const pivotX = midX * 0.5;
            const pivotY = 58;
            const armPx = Math.min(midX * 0.38, h - 120) * Math.min(1.15, 0.65 + pendL * 0.25);
            const th = pendStateRef.current.theta;
            const bobX = pivotX + Math.sin(th) * armPx;
            const bobY = pivotY + Math.cos(th) * armPx;

            // Reference vertical
            ctx.setLineDash([4, 4]);
            ctx.strokeStyle = axisC;
            ctx.beginPath();
            ctx.moveTo(pivotX, pivotY);
            ctx.lineTo(pivotX, pivotY + armPx + 20);
            ctx.stroke();
            ctx.setLineDash([]);

            // Rod + pivot + bob
            ctx.strokeStyle = ink;
            ctx.lineWidth = 2.5;
            ctx.beginPath();
            ctx.moveTo(pivotX, pivotY);
            ctx.lineTo(bobX, bobY);
            ctx.stroke();

            ctx.fillStyle = axisC;
            ctx.beginPath();
            ctx.arc(pivotX, pivotY, 4.5, 0, Math.PI * 2);
            ctx.fill();

            ctx.fillStyle = accentBlue;
            ctx.beginPath();
            ctx.arc(bobX, bobY, 13, 0, Math.PI * 2);
            ctx.fill();

            // Velocity tangent vector
            const vMag = Math.max(-55, Math.min(55, pendStateRef.current.omega * 14));
            ctx.strokeStyle = accentEmerald;
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.moveTo(bobX, bobY);
            ctx.lineTo(bobX + Math.cos(th) * vMag, bobY - Math.sin(th) * vMag);
            ctx.stroke();

            ctx.fillStyle = ink;
            ctx.font = '600 12px Manrope, sans-serif';
            ctx.fillText('Физический осциллятор', 20, 26);

            // Right zone: Phase Portrait (theta vs omega)
            const px0 = midX + 24;
            const pw = w - px0 - 20;
            const ph = h - 56;
            const cx = px0 + pw / 2;
            const cy = 36 + ph / 2;

            // Grid
            ctx.strokeStyle = gridC;
            ctx.lineWidth = 1;
            for (let gx = -3; gx <= 3; gx++) {
              const x = cx + (gx / 3.5) * (pw / 2);
              ctx.beginPath();
              ctx.moveTo(x, 36);
              ctx.lineTo(x, 36 + ph);
              ctx.stroke();
            }
            for (let gy = -3; gy <= 3; gy++) {
              const y = cy + (gy / 3.5) * (ph / 2);
              ctx.beginPath();
              ctx.moveTo(px0, y);
              ctx.lineTo(px0 + pw, y);
              ctx.stroke();
            }

            // Main Axes
            ctx.strokeStyle = axisC;
            ctx.beginPath();
            ctx.moveTo(px0, cy);
            ctx.lineTo(px0 + pw, cy);
            ctx.moveTo(cx, 36);
            ctx.lineTo(cx, 36 + ph);
            ctx.stroke();

            // Phase Trail
            const trail = pendStateRef.current.trail;
            if (trail.length > 1) {
              ctx.strokeStyle = accentBlue;
              ctx.lineWidth = 2;
              ctx.beginPath();
              trail.forEach(([tVal, oVal], idx) => {
                const mapX = cx + (tVal / 3.5) * (pw / 2);
                const mapY = cy - (oVal / 7.5) * (ph / 2);
                if (idx === 0) ctx.moveTo(mapX, mapY);
                else ctx.lineTo(mapX, mapY);
              });
              ctx.stroke();

              const [curT, curO] = trail[trail.length - 1];
              ctx.fillStyle = accentEmerald;
              ctx.beginPath();
              ctx.arc(cx + (curT / 3.5) * (pw / 2), cy - (curO / 7.5) * (ph / 2), 5, 0, Math.PI * 2);
              ctx.fill();
            }

            ctx.fillStyle = ink;
            ctx.font = '600 12px Manrope, sans-serif';
            ctx.fillText('Фазовый портрет (θ, dθ/dt)', px0, 26);
          } else if (activeLab === 'surface3d') {
            if (isRunning && !isDragging3D.current) {
              orbitRef.current.yaw += 0.005;
            }
            const N = 20;
            const range = 2.0;
            const project = (x: number, y: number, z: number): [number, number] => {
              const cy = Math.cos(orbitRef.current.yaw);
              const sy = Math.sin(orbitRef.current.yaw);
              const cp = Math.cos(orbitRef.current.pitch);
              const sp = Math.sin(orbitRef.current.pitch);

              const rx = x * cy - y * sy;
              const ry = x * sy + y * cy;
              const rz = z;

              const py = ry * cp - rz * sp;
              const scale = Math.min(w, h) * 0.19;
              return [w * 0.5 + rx * scale, h * 0.56 - py * scale];
            };

            // Wireframe mesh lines
            ctx.lineWidth = 1.1;
            for (let i = 0; i <= N; i++) {
              const u = -range + (2 * range * i) / N;
              ctx.strokeStyle = i % 2 === 0 ? accentBlue : gridC;
              ctx.beginPath();
              for (let j = 0; j <= N; j++) {
                const v = -range + (2 * range * j) / N;
                const { z } = evalSurface(u, v);
                const [sx, sy] = project(u, v, z);
                if (j === 0) ctx.moveTo(sx, sy);
                else ctx.lineTo(sx, sy);
              }
              ctx.stroke();

              ctx.strokeStyle = i % 2 === 0 ? gridC : accentBlue;
              ctx.beginPath();
              for (let j = 0; j <= N; j++) {
                const v = -range + (2 * range * j) / N;
                const { z } = evalSurface(v, u);
                const [sx, sy] = project(v, u, z);
                if (j === 0) ctx.moveTo(sx, sy);
                else ctx.lineTo(sx, sy);
              }
              ctx.stroke();
            }

            // Probe point and gradient arrow
            const pVal = evalSurface(probeX, probeY);
            const [pSx, pSy] = project(probeX, probeY, pVal.z);
            const gNorm = Math.hypot(pVal.gx, pVal.gy) || 1;
            const scaleVec = Math.min(0.85, gNorm * 0.35);
            const nx = probeX + (pVal.gx / gNorm) * scaleVec;
            const ny = probeY + (pVal.gy / gNorm) * scaleVec;
            const [gSx, gSy] = project(nx, ny, pVal.z);

            ctx.strokeStyle = accentEmerald;
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.moveTo(pSx, pSy);
            ctx.lineTo(gSx, gSy);
            ctx.stroke();

            ctx.fillStyle = accentRed;
            ctx.beginPath();
            ctx.arc(pSx, pSy, 6, 0, Math.PI * 2);
            ctx.fill();

            ctx.fillStyle = ink;
            ctx.font = '600 12px Manrope, sans-serif';
            ctx.fillText('Перетащите мышкой для вращения · Зелёная стрелка = ∇f', 20, 26);
          } else if (activeLab === 'bohr') {
            if (isRunning) rbcPhaseRef.current = (rbcPhaseRef.current + 0.015) % 1;
            const padL = 56;
            const padR = 26;
            const padT = 36;
            const plotH = h - 135;
            const plotW = w - padL - padR;

            // Grid
            ctx.strokeStyle = gridC;
            ctx.lineWidth = 1;
            for (let p = 0; p <= 100; p += 20) {
              const x = padL + (p / 100) * plotW;
              ctx.beginPath();
              ctx.moveTo(x, padT);
              ctx.lineTo(x, padT + plotH);
              ctx.stroke();
              ctx.fillStyle = axisC;
              ctx.font = '11px IBM Plex Mono, monospace';
              ctx.fillText(`${p}`, x - 8, padT + plotH + 16);
            }
            for (let yPct = 0; yPct <= 100; yPct += 25) {
              const y = padT + plotH - (yPct / 100) * plotH;
              ctx.beginPath();
              ctx.moveTo(padL, y);
              ctx.lineTo(padL + plotW, y);
              ctx.stroke();
              ctx.fillStyle = axisC;
              ctx.font = '11px IBM Plex Mono, monospace';
              ctx.fillText(`${yPct}%`, 14, y + 4);
            }

            // Reference Normal Curve (P50 = 26.8)
            ctx.setLineDash([5, 5]);
            ctx.strokeStyle = axisC;
            ctx.lineWidth = 1.6;
            ctx.beginPath();
            for (let po2 = 0; po2 <= 100; po2 += 2) {
              const sat = hillSat(po2, 26.8);
              const x = padL + (po2 / 100) * plotW;
              const y = padT + plotH - (sat / 100) * plotH;
              if (po2 === 0) ctx.moveTo(x, y);
              else ctx.lineTo(x, y);
            }
            ctx.stroke();
            ctx.setLineDash([]);

            // Active Bohr-Shifted Curve
            ctx.strokeStyle = accentBlue;
            ctx.lineWidth = 2.8;
            ctx.beginPath();
            for (let po2 = 0; po2 <= 100; po2 += 1.5) {
              const sat = hillSat(po2, computedP50);
              const x = padL + (po2 / 100) * plotW;
              const y = padT + plotH - (sat / 100) * plotH;
              if (po2 === 0) ctx.moveTo(x, y);
              else ctx.lineTo(x, y);
            }
            ctx.stroke();

            // P50 dot
            const p50X = padL + (computedP50 / 100) * plotW;
            const p50Y = padT + plotH * 0.5;
            ctx.fillStyle = accentAmber;
            ctx.beginPath();
            ctx.arc(p50X, p50Y, 5.5, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = ink;
            ctx.font = '600 11px IBM Plex Mono, monospace';
            ctx.fillText(`P50=${computedP50.toFixed(1)}`, p50X + 8, p50Y - 4);

            // Tissue capillary marker (25 mmHg)
            const tX = padL + (25 / 100) * plotW;
            const tY = padT + plotH - (tissueSat / 100) * plotH;
            ctx.fillStyle = accentRed;
            ctx.beginPath();
            ctx.arc(tX, tY, 5.5, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillText(`Ткань: ${tissueSat.toFixed(1)}%`, tX + 8, tY + 12);

            // Capillary blood delivery strip at bottom
            const capY = padT + plotH + 40;
            ctx.strokeStyle = accentRed;
            ctx.lineWidth = 1.5;
            ctx.strokeRect(padL, capY, plotW, 42);
            ctx.fillStyle = axisC;
            ctx.font = '11px Manrope, sans-serif';
            ctx.fillText('Капилляр ткани: отдача молекул O₂ пропорциональна ΔY%', padL, capY - 7);

            const rbcCount = 5;
            for (let i = 0; i < rbcCount; i++) {
              const t = (rbcPhaseRef.current + i / rbcCount) % 1;
              const rx = padL + 16 + t * (plotW - 32);
              const ry = capY + 21;
              ctx.fillStyle = accentRed;
              ctx.beginPath();
              ctx.ellipse(rx, ry, 10, 6.5, 0, 0, Math.PI * 2);
              ctx.fill();

              // Release O2 droplets along the vessel based on delta delivery
              const o2Count = o2DeliveryDelta > 55 ? 3 : o2DeliveryDelta > 35 ? 2 : 1;
              for (let k = 0; k < o2Count; k++) {
                const ox = rx + (k - 1) * 7;
                const oy = ry + 14 + ((t * 18 + k * 5) % 10);
                ctx.fillStyle = accentBlue;
                ctx.beginPath();
                ctx.arc(ox, oy, 2.5, 0, Math.PI * 2);
                ctx.fill();
              }
            }

            ctx.fillStyle = ink;
            ctx.font = '600 12px Manrope, sans-serif';
            ctx.fillText('Кривая диссоциации гемоглобина (пунктир — норма pH 7.40)', padL, 22);
          } else if (activeLab === 'gradient') {
            if (isRunning && frameCount % 4 === 0) {
              stepGradient();
            }
            const leftW = w * 0.62;
            const cX = leftW * 0.5;
            const cY = h * 0.5;
            const scale = Math.min(leftW, h) / 4.8;

            // Contours
            ctx.strokeStyle = gridC;
            ctx.lineWidth = 1;
            const radii = [0.35, 0.7, 1.1, 1.55, 2.0];
            for (const r of radii) {
              ctx.beginPath();
              if (gdLandscape === 'valley') {
                ctx.ellipse(cX, cY, r * scale * 1.45, r * scale * 0.45, 0, 0, Math.PI * 2);
              } else {
                ctx.ellipse(cX - 1.05 * scale, cY, r * scale * 0.55, r * scale * 0.45, 0, 0, Math.PI * 2);
                ctx.moveTo(cX + 1.05 * scale + r * scale * 0.55, cY);
                ctx.ellipse(cX + 1.05 * scale, cY, r * scale * 0.55, r * scale * 0.45, 0, 0, Math.PI * 2);
              }
              ctx.stroke();
            }

            // Axes
            ctx.strokeStyle = axisC;
            ctx.beginPath();
            ctx.moveTo(16, cY);
            ctx.lineTo(leftW - 12, cY);
            ctx.moveTo(cX, 28);
            ctx.lineTo(cX, h - 16);
            ctx.stroke();

            // Draw SGD path
            const drawTraj = (path: Array<[number, number]>, color: string) => {
              if (path.length < 1) return;
              ctx.strokeStyle = color;
              ctx.lineWidth = 2.2;
              ctx.beginPath();
              path.forEach(([px, py], i) => {
                const sx = cX + px * scale;
                const sy = cY - py * scale;
                if (i === 0) ctx.moveTo(sx, sy);
                else ctx.lineTo(sx, sy);
              });
              ctx.stroke();

              const [lx, ly] = path[path.length - 1];
              ctx.fillStyle = color;
              ctx.beginPath();
              ctx.arc(cX + lx * scale, cY - ly * scale, 5.5, 0, Math.PI * 2);
              ctx.fill();
            };

            drawTraj(gdStateRef.current.sgd.path, accentBlue);
            drawTraj(gdStateRef.current.mom.path, accentEmerald);

            ctx.fillStyle = ink;
            ctx.font = '600 12px Manrope, sans-serif';
            ctx.fillText('Контуры потерь L(x, y): Синий = SGD · Зелёный = Momentum', 18, 22);

            // Right mini-chart: Loss L(t)
            const chartX = leftW + 16;
            const chartW = w - chartX - 18;
            const chartY = 44;
            const chartH = h - 72;
            ctx.strokeStyle = gridC;
            ctx.strokeRect(chartX, chartY, chartW, chartH);

            const drawLossCurve = (losses: number[], color: string) => {
              if (losses.length < 2) return;
              const maxL = Math.max(4, ...losses.slice(0, 12));
              ctx.strokeStyle = color;
              ctx.lineWidth = 2;
              ctx.beginPath();
              losses.forEach((lv, i) => {
                const x = chartX + (i / Math.max(20, losses.length)) * chartW;
                const y = chartY + chartH - Math.min(1, lv / maxL) * (chartH - 12);
                if (i === 0) ctx.moveTo(x, y);
                else ctx.lineTo(x, y);
              });
              ctx.stroke();
            };

            drawLossCurve(gdStateRef.current.sgd.losses, accentBlue);
            drawLossCurve(gdStateRef.current.mom.losses, accentEmerald);

            ctx.fillStyle = ink;
            ctx.font = '600 11px Manrope, sans-serif';
            ctx.fillText('Кривая потерь L(t)', chartX, 26);
          } else if (activeLab === 'titration') {
            if (isRunning) {
              titDropPhaseRef.current = (titDropPhaseRef.current + 0.028) % 1;
            }
            const leftW = w * 0.34;
            ctx.strokeStyle = gridC;
            ctx.beginPath();
            ctx.moveTo(leftW, 16);
            ctx.lineTo(leftW, h - 16);
            ctx.stroke();

            // Left: Burette + Erlenmeyer Flask
            const cxFlask = leftW * 0.5;
            // Burette tube
            ctx.strokeStyle = axisC;
            ctx.lineWidth = 1.8;
            ctx.strokeRect(cxFlask - 10, 42, 20, 108);
            const buretteFill = Math.max(0.08, 1 - titAddedBase / 50);
            ctx.fillStyle = isDarkCanvas ? 'rgba(59, 130, 246, 0.35)' : 'rgba(29, 78, 216, 0.22)';
            ctx.fillRect(cxFlask - 9, 42 + 108 * (1 - buretteFill), 18, 108 * buretteFill);
            // Stopcock + tip
            ctx.beginPath();
            ctx.moveTo(cxFlask - 3, 150);
            ctx.lineTo(cxFlask - 3, 168);
            ctx.moveTo(cxFlask + 3, 150);
            ctx.lineTo(cxFlask + 3, 168);
            ctx.stroke();

            // Falling NaOH droplet when running & added > 0
            if (titAddedBase > 0.2) {
              const dropY = 172 + titDropPhaseRef.current * 56;
              ctx.fillStyle = accentBlue;
              ctx.beginPath();
              ctx.arc(cxFlask, dropY, 3.2, 0, Math.PI * 2);
              ctx.fill();
            }

            // Conical flask body
            const flaskTopY = 216;
            const flaskBotY = h - 34;
            const halfNeck = 16;
            const halfBase = Math.min(64, leftW * 0.36);

            // Liquid fill inside flask
            const fillRatio = Math.min(0.86, 0.38 + (titAddedBase / 50) * 0.45);
            const liqTopY = flaskBotY - (flaskBotY - flaskTopY) * fillRatio;
            const liqSlope = (liqTopY - flaskTopY) / (flaskBotY - flaskTopY);
            const halfLiqTop = halfNeck + (halfBase - halfNeck) * liqSlope;
            ctx.fillStyle = titIndicatorMeta.fill;
            ctx.beginPath();
            ctx.moveTo(cxFlask - halfLiqTop, liqTopY);
            ctx.lineTo(cxFlask + halfLiqTop, liqTopY);
            ctx.lineTo(cxFlask + halfBase, flaskBotY);
            ctx.lineTo(cxFlask - halfBase, flaskBotY);
            ctx.closePath();
            ctx.fill();

            // Flask outline
            ctx.strokeStyle = ink;
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.moveTo(cxFlask - halfNeck, flaskTopY - 22);
            ctx.lineTo(cxFlask - halfNeck, flaskTopY);
            ctx.lineTo(cxFlask - halfBase, flaskBotY);
            ctx.lineTo(cxFlask + halfBase, flaskBotY);
            ctx.lineTo(cxFlask + halfNeck, flaskTopY);
            ctx.lineTo(cxFlask + halfNeck, flaskTopY - 22);
            ctx.stroke();

            ctx.fillStyle = ink;
            ctx.font = '600 12px Manrope, sans-serif';
            ctx.fillText('Бюретка (NaOH)', 16, 26);
            ctx.font = '600 11px IBM Plex Mono, monospace';
            ctx.fillText(`pH ${titCurrentPh.toFixed(2)}`, cxFlask - 26, flaskBotY + 18);

            // Right: Exact Titration Curve pH(V_NaOH)
            const px0 = leftW + 46;
            const pw = w - px0 - 22;
            const pt = 38;
            const phPx = h - 78;
            const maxVol = 50;

            // Grid
            ctx.strokeStyle = gridC;
            ctx.lineWidth = 1;
            for (let v = 0; v <= 50; v += 10) {
              const x = px0 + (v / maxVol) * pw;
              ctx.beginPath();
              ctx.moveTo(x, pt);
              ctx.lineTo(x, pt + phPx);
              ctx.stroke();
              ctx.fillStyle = axisC;
              ctx.font = '10px IBM Plex Mono, monospace';
              ctx.fillText(`${v}`, x - 6, pt + phPx + 15);
            }
            for (let phVal = 0; phVal <= 14; phVal += 2) {
              const y = pt + phPx - (phVal / 14) * phPx;
              ctx.beginPath();
              ctx.moveTo(px0, y);
              ctx.lineTo(px0 + pw, y);
              ctx.stroke();
              ctx.fillStyle = axisC;
              ctx.font = '10px IBM Plex Mono, monospace';
              ctx.fillText(`${phVal}`, px0 - 22, y + 3);
            }

            // pH=7 neutral reference
            const y7 = pt + phPx - (7 / 14) * phPx;
            ctx.setLineDash([4, 4]);
            ctx.strokeStyle = axisC;
            ctx.beginPath();
            ctx.moveTo(px0, y7);
            ctx.lineTo(px0 + pw, y7);
            ctx.stroke();
            ctx.setLineDash([]);

            // Exact curve
            ctx.strokeStyle = accentBlue;
            ctx.lineWidth = 2.6;
            ctx.beginPath();
            for (let i = 0; i <= 160; i++) {
              const v = (i / 160) * maxVol;
              const p = solveTitrationPh({
                acidType: titAcidType,
                acidVolMl: titAcidVol,
                acidConcM: titAcidConc,
                baseConcM: titBaseConc,
                addedBaseMl: v,
              });
              const x = px0 + (v / maxVol) * pw;
              const y = pt + phPx - (p / 14) * phPx;
              if (i === 0) ctx.moveTo(x, y);
              else ctx.lineTo(x, y);
            }
            ctx.stroke();

            // Equivalence point marker
            if (titEqVol <= maxVol) {
              const eqX = px0 + (titEqVol / maxVol) * pw;
              const eqY = pt + phPx - (titEqPh / 14) * phPx;
              ctx.fillStyle = accentEmerald;
              ctx.beginPath();
              ctx.arc(eqX, eqY, 5.5, 0, Math.PI * 2);
              ctx.fill();
              ctx.fillStyle = ink;
              ctx.font = '600 10px IBM Plex Mono, monospace';
              ctx.fillText(`Т.Э. (${titEqVol.toFixed(1)} мл)`, Math.min(eqX + 7, px0 + pw - 90), eqY - 6);
            }

            // Current titrant volume marker
            const curX = px0 + (Math.min(maxVol, titAddedBase) / maxVol) * pw;
            const curY = pt + phPx - (titCurrentPh / 14) * phPx;
            ctx.fillStyle = accentRed;
            ctx.beginPath();
            ctx.arc(curX, curY, 6, 0, Math.PI * 2);
            ctx.fill();

            ctx.fillStyle = ink;
            ctx.font = '600 12px Manrope, sans-serif';
            ctx.fillText('Кривая титрования pH(V_NaOH) · Точный баланс зарядов', px0, 24);
          } else if (activeLab === 'lorentz') {
            if (isRunning) {
              stepLorentz(0.022, frameCount % 3 === 0);
            }
            const cx = w * 0.5;
            const cy = h * 0.52;
            const scale = Math.min(w, h) / 5.4;

            // Background Magnetic Field grid (× into screen for B > 0, • out of screen for B < 0)
            ctx.strokeStyle = gridC;
            ctx.fillStyle = axisC;
            ctx.font = '11px IBM Plex Mono, monospace';
            const stepPx = 46;
            for (let gx = 40; gx < w - 28; gx += stepPx) {
              for (let gy = 48; gy < h - 24; gy += stepPx) {
                if (lorB >= 0) {
                  ctx.beginPath();
                  ctx.moveTo(gx - 3.5, gy - 3.5);
                  ctx.lineTo(gx + 3.5, gy + 3.5);
                  ctx.moveTo(gx + 3.5, gy - 3.5);
                  ctx.lineTo(gx - 3.5, gy + 3.5);
                  ctx.stroke();
                } else {
                  ctx.beginPath();
                  ctx.arc(gx, gy, 2, 0, Math.PI * 2);
                  ctx.fill();
                }
              }
            }

            // Axes
            ctx.strokeStyle = gridC;
            ctx.beginPath();
            ctx.moveTo(20, cy);
            ctx.lineTo(w - 20, cy);
            ctx.moveTo(cx, 36);
            ctx.lineTo(cx, h - 20);
            ctx.stroke();

            // Electric Field Vector indicator if E != 0
            if (Math.abs(lorE) > 1) {
              const ex = w - 58;
              const ey = cy;
              const dir = lorE > 0 ? -1 : 1; // +y math is up on screen
              ctx.strokeStyle = accentAmber;
              ctx.lineWidth = 2.4;
              ctx.beginPath();
              ctx.moveTo(ex, ey - dir * 32);
              ctx.lineTo(ex, ey + dir * 32);
              ctx.lineTo(ex - 6, ey + dir * 22);
              ctx.moveTo(ex, ey + dir * 32);
              ctx.lineTo(ex + 6, ey + dir * 22);
              ctx.stroke();
              ctx.fillStyle = accentAmber;
              ctx.font = '600 11px IBM Plex Mono, monospace';
              ctx.fillText('E', ex - 4, ey + dir * 48);
            }

            // Particle trajectory
            const tr = lorStateRef.current.trail;
            if (tr.length > 1) {
              ctx.strokeStyle = accentBlue;
              ctx.lineWidth = 2.4;
              ctx.beginPath();
              tr.forEach(([px, py], idx) => {
                const sx = cx + px * scale;
                const sy = cy - py * scale;
                if (idx === 0) ctx.moveTo(sx, sy);
                else ctx.lineTo(sx, sy);
              });
              ctx.stroke();
            }

            // Active ion & velocity vector
            const px = cx + lorStateRef.current.x * scale;
            const py = cy - lorStateRef.current.y * scale;
            const vxPx = lorStateRef.current.vx * 24;
            const vyPx = -lorStateRef.current.vy * 24;

            ctx.strokeStyle = accentEmerald;
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.moveTo(px, py);
            ctx.lineTo(px + vxPx, py + vyPx);
            ctx.stroke();

            ctx.fillStyle = accentRed;
            ctx.beginPath();
            ctx.arc(px, py, 6.5, 0, Math.PI * 2);
            ctx.fill();

            ctx.fillStyle = ink;
            ctx.font = '600 12px Manrope, sans-serif';
            ctx.fillText(
              `Масс-спектрометр (B ${lorB >= 0 ? '× от нас' : '• к нам'}) · Синяя траектория · Зелёный вектор v`,
              18,
              24
            );
          } else if (activeLab === 'fourier') {
            if (isRunning) {
              fourierPhaseRef.current = (fourierPhaseRef.current + 0.024) % (Math.PI * 2);
            }
            const theta = fourierPhaseRef.current;
            const { a0, terms } = getFourierCoefficients(fourierWave, fourierN);

            const epiCx = w * 0.25;
            const epiCy = h * 0.44;
            const ampScale = Math.min(w * 0.14, h * 0.23);

            // Epicycle circles
            let curX = epiCx;
            let curY = epiCy - a0 * ampScale;
            for (const term of terms) {
              const prevX = curX;
              const prevY = curY;
              const radius = term.amplitude * ampScale;
              const angle = term.n * theta;
              // Reconstruct scalar y-component: an*cos(n*t) + bn*sin(n*t)
              const valY = term.an * Math.cos(angle) + term.bn * Math.sin(angle);
              const valX = term.an * Math.sin(angle) - term.bn * Math.cos(angle);
              curX += valX * ampScale;
              curY -= valY * ampScale;

              if (radius > 1.5) {
                ctx.strokeStyle = gridC;
                ctx.lineWidth = 1;
                ctx.beginPath();
                ctx.arc(prevX, prevY, radius, 0, Math.PI * 2);
                ctx.stroke();
              }
              ctx.strokeStyle = accentBlue;
              ctx.lineWidth = 1.4;
              ctx.beginPath();
              ctx.moveTo(prevX, prevY);
              ctx.lineTo(curX, curY);
              ctx.stroke();
            }

            // Trace guide to wave plot
            const waveX0 = w * 0.48;
            const waveW = w - waveX0 - 20;
            const waveMidY = epiCy;

            ctx.setLineDash([4, 4]);
            ctx.strokeStyle = accentEmerald;
            ctx.beginPath();
            ctx.moveTo(curX, curY);
            ctx.lineTo(waveX0, curY);
            ctx.stroke();
            ctx.setLineDash([]);

            ctx.fillStyle = accentRed;
            ctx.beginPath();
            ctx.arc(curX, curY, 4.5, 0, Math.PI * 2);
            ctx.fill();

            // Target ideal waveform (dashed)
            ctx.setLineDash([4, 4]);
            ctx.strokeStyle = axisC;
            ctx.lineWidth = 1.3;
            ctx.beginPath();
            for (let i = 0; i <= 180; i++) {
              const t = theta - (i / 180) * Math.PI * 2;
              const y = waveMidY - evaluateFourierTarget(fourierWave, t) * ampScale;
              const x = waveX0 + (i / 180) * waveW;
              if (i === 0) ctx.moveTo(x, y);
              else ctx.lineTo(x, y);
            }
            ctx.stroke();
            ctx.setLineDash([]);

            // Fourier partial sum S_N(t)
            ctx.strokeStyle = accentBlue;
            ctx.lineWidth = 2.4;
            ctx.beginPath();
            for (let i = 0; i <= 220; i++) {
              const t = theta - (i / 220) * Math.PI * 2;
              const y = waveMidY - evaluateFourierSeries(fourierWave, fourierN, t) * ampScale;
              const x = waveX0 + (i / 220) * waveW;
              if (i === 0) ctx.moveTo(x, y);
              else ctx.lineTo(x, y);
            }
            ctx.stroke();

            // Bottom Harmonic Amplitude Spectrum |c_n|
            const specY0 = h - 30;
            const specH = 62;
            const maxBars = Math.min(terms.length, 24);
            const barW = Math.max(6, (w - 40) / Math.max(6, maxBars) - 4);
            ctx.fillStyle = axisC;
            ctx.font = '10px Manrope, sans-serif';
            ctx.fillText('Спектр амплитуд гармоник |cₙ|', 18, specY0 - specH - 8);
            for (let i = 0; i < maxBars; i++) {
              const term = terms[i];
              const bh = Math.min(specH, term.amplitude * specH * 0.78);
              const bx = 20 + i * (barW + 4);
              ctx.fillStyle = accentEmerald;
              ctx.fillRect(bx, specY0 - bh, barW, bh);
              if (barW >= 14) {
                ctx.fillStyle = axisC;
                ctx.font = '9px IBM Plex Mono, monospace';
                ctx.fillText(`${term.n}`, bx + 2, specY0 + 12);
              }
            }

            ctx.fillStyle = ink;
            ctx.font = '600 12px Manrope, sans-serif';
            ctx.fillText(`Эпициклы Фурье (N=${fourierN}) → Частичная сумма S_N(t)`, 18, 24);
          }

          // Precision Crosshair Probe Overlay on Hover
          const hoverPt = hoverCanvasRef.current;
          if (hoverPt && activeLab !== 'surface3d') {
            ctx.save();
            ctx.setLineDash([3, 4]);
            ctx.strokeStyle = isDarkCanvas ? 'rgba(148, 163, 184, 0.55)' : 'rgba(15, 23, 42, 0.35)';
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.moveTo(hoverPt.x, 12);
            ctx.lineTo(hoverPt.x, h - 12);
            ctx.moveTo(12, hoverPt.y);
            ctx.lineTo(w - 12, hoverPt.y);
            ctx.stroke();
            ctx.restore();
          }

          ctx.restore();
        }
      }

      rafId = requestAnimationFrame(renderFrame);
    };

    rafId = requestAnimationFrame(renderFrame);
    return () => cancelAnimationFrame(rafId);
  }, [
    activeLab,
    isRunning,
    isDarkCanvas,
    pendL,
    pendG,
    pendGamma,
    stepPendulum,
    surfKind,
    probeX,
    probeY,
    evalSurface,
    computedP50,
    tissueSat,
    o2DeliveryDelta,
    gdLandscape,
    stepGradient,
    titAcidType,
    titAcidVol,
    titAcidConc,
    titBaseConc,
    titAddedBase,
    titCurrentPh,
    titEqVol,
    titEqPh,
    titIndicatorMeta.fill,
    lorB,
    lorE,
    stepLorentz,
    fourierWave,
    fourierN,
  ]);

  const activeChallenge = LAB_CHALLENGES[activeLab];
  const challengeChecked = checkedChallenge[activeLab];
  const challengeSelected = selectedAnswers[activeLab];

  const handleCheckChallenge = () => {
    if (challengeSelected === undefined) return;
    setCheckedChallenge((prev) => ({ ...prev, [activeLab]: true }));
    if (challengeSelected === activeChallenge.correctIndex && onRecordSelfAttempt) {
      const labSubjectMap: Record<SimulationLabId, [string, string]> = {
        pendulum: ['Физика', 'Фазовое пространство осциллятора'],
        surface3d: ['Математика', 'Градиент и седловые точки'],
        bohr: ['Биохимия', 'Эффект Бора'],
        gradient: ['ИИ и алгоритмы', 'Оптимизация градиентного спуска'],
        titration: ['Химия', 'Кислотно-основное титрование и буферы'],
        lorentz: ['Физика', 'Движение заряда в полях E и B'],
        fourier: ['Математика', 'Ряды Фурье и явление Гиббса'],
      };
      const [subj, top] = labSubjectMap[activeLab];
      onRecordSelfAttempt(subj, top);
    }
  };

  const getCurrentSnapshotStrings = useCallback((): { params: string; telemetry: string } => {
    if (activeLab === 'pendulum') {
      return {
        params: `L=${pendL.toFixed(2)}м, g=${pendG.toFixed(2)}м/с², γ=${pendGamma.toFixed(2)}с⁻¹, θ₀=${pendTheta0.toFixed(2)}рад`,
        telemetry: `θ=${pendTelemetry.theta.toFixed(3)} рад, ω=${pendTelemetry.omega.toFixed(3)} рад/с, E=${pendTelemetry.energy.toFixed(3)} Дж/кг`,
      };
    }
    if (activeLab === 'surface3d') {
      const res = evalSurface(probeX, probeY);
      return {
        params: `поверхность=${surfKind}, x₀=${probeX.toFixed(2)}, y₀=${probeY.toFixed(2)}`,
        telemetry: `z=${res.z.toFixed(3)}, ∇f=(${res.gx.toFixed(3)}, ${res.gy.toFixed(3)})`,
      };
    }
    if (activeLab === 'bohr') {
      return {
        params: `pH=${bloodPh.toFixed(2)}, pCO₂=${bloodCo2} мм рт.ст., T=${bloodTemp.toFixed(1)}°C`,
        telemetry: `P₅₀=${computedP50.toFixed(1)} мм рт.ст., Отдача ΔY=${o2DeliveryDelta.toFixed(1)}%`,
      };
    }
    if (activeLab === 'gradient') {
      return {
        params: `ландшафт=${gdLandscape}, η=${gdLr.toFixed(2)}, β=${gdMomentum.toFixed(2)}, старт=(${gdStartX.toFixed(1)}, ${gdStartY.toFixed(1)})`,
        telemetry: `Шаг=${gdTelemetry.step}, L_SGD=${gdTelemetry.lossSgd.toFixed(4)}, L_Mom=${gdTelemetry.lossMom.toFixed(4)} (${gdTelemetry.status})`,
      };
    }
    if (activeLab === 'titration') {
      return {
        params: `кислота=${titAcidType}, Cₐ=${titAcidConc.toFixed(2)}M, C_b=${titBaseConc.toFixed(2)}M, V_NaOH=${titAddedBase.toFixed(1)}мл`,
        telemetry: `pH=${titCurrentPh.toFixed(2)}, V_ТЭ=${titEqVol.toFixed(1)} мл (pH_ТЭ=${titEqPh.toFixed(2)}), ${titIndicatorMeta.label}`,
      };
    }
    if (activeLab === 'lorentz') {
      return {
        params: `m=${lorMassU.toFixed(1)}u, q=+${lorChargeZ}e, B=${lorB.toFixed(2)}Тл, E=${lorE.toFixed(0)}кВ/м, v₀=${lorSpeedKms}км/с`,
        telemetry: `r_L=${(lorRadiusMeters * 1000).toFixed(2)} мм, v_d=${lorDriftKms.toFixed(1)} км/с, |v|=${(lorTelemetry.speedNorm * 100).toFixed(1)} км/с`,
      };
    }
    return {
      params: `форма=${fourierWave}, гармоник N=${fourierN}`,
      telemetry: `СКО=${fourierMetrics.rmsError.toFixed(4)}, Выброс Гиббса=${fourierMetrics.gibbsOvershootPct.toFixed(2)}%`,
    };
  }, [
    activeLab,
    pendL,
    pendG,
    pendGamma,
    pendTheta0,
    pendTelemetry,
    surfKind,
    probeX,
    probeY,
    evalSurface,
    bloodPh,
    bloodCo2,
    bloodTemp,
    computedP50,
    o2DeliveryDelta,
    gdLandscape,
    gdLr,
    gdMomentum,
    gdStartX,
    gdStartY,
    gdTelemetry,
    titAcidType,
    titAcidConc,
    titBaseConc,
    titAddedBase,
    titCurrentPh,
    titEqVol,
    titEqPh,
    titIndicatorMeta.label,
    lorMassU,
    lorChargeZ,
    lorB,
    lorE,
    lorSpeedKms,
    lorRadiusMeters,
    lorDriftKms,
    lorTelemetry.speedNorm,
    fourierWave,
    fourierN,
    fourierMetrics,
  ]);

  const handleRecordTrial = () => {
    const { params, telemetry } = getCurrentSnapshotStrings();
    const now = new Date();
    const ts = now.toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
    setRecordedTrials((prev) => [
      {
        id: `${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        lab: activeLab,
        labLabel: LAB_TITLES[activeLab],
        timestamp: ts,
        params,
        telemetry,
      },
      ...prev.slice(0, 49),
    ]);
  };

  const handleExportCsv = () => {
    const current = getCurrentSnapshotStrings();
    const rows: RecordedLabTrial[] =
      recordedTrials.length > 0
        ? [...recordedTrials].reverse()
        : [
            {
              id: 'current',
              lab: activeLab,
              labLabel: LAB_TITLES[activeLab],
              timestamp: new Date().toLocaleTimeString('ru-RU', {
                hour: '2-digit',
                minute: '2-digit',
                second: '2-digit',
              }),
              params: current.params,
              telemetry: current.telemetry,
            },
          ];

    const header = ['Лаборатория', 'Время', 'Параметры', 'Результаты_телеметрии'].join(',');
    const body = rows
      .map((r) =>
        [
          escapeCsvField(r.labLabel),
          escapeCsvField(r.timestamp),
          escapeCsvField(r.params),
          escapeCsvField(r.telemetry),
        ].join(',')
      )
      .join('\n');

    const blob = new Blob([`\uFEFF${header}\n${body}`], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `bilimora-${activeLab}-telemetry.csv`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const handleAnalyzeWithArchi = () => {
    const current = getCurrentSnapshotStrings();
    const labLog = recordedTrials
      .filter((t) => t.lab === activeLab)
      .slice(0, 6)
      .reverse()
      .map((t, idx) => `Замер ${idx + 1} [${t.timestamp}]: ${t.params} -> ${t.telemetry}`)
      .join('\n');

    onOpenAiTeacher(
      `[SCIENCE_LAB:domain=${activeLab === 'titration' ? 'chemistry' : activeLab === 'bohr' ? 'biology' : activeLab === 'surface3d' || activeLab === 'fourier' ? 'math' : 'physics'},kind=theory] Разбери мои экспериментальные данные в лаборатории «${LAB_TITLES[activeLab]}».\n\nТекущая конфигурация: ${current.params}\nТекущие показания: ${current.telemetry}${
        labLog ? `\n\nСерия замеров:\n${labLog}` : ''
      }\n\nОбъясни физический/математический/химический смысл наблюдаемой зависимости, проверь предельные режимы и предложи следующий контрольный эксперимент.`
    );
  };

  const handleCanvasHoverMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const mx = e.clientX - rect.left;
    const my = e.clientY - rect.top;
    const w = rect.width || 720;
    const h = rect.height || 420;
    hoverCanvasRef.current = { x: mx, y: my };

    if (activeLab === 'pendulum') {
      const midX = w * 0.44;
      const px0 = midX + 24;
      const pw = w - px0 - 20;
      const ph = h - 56;
      if (mx >= px0 && mx <= px0 + pw && my >= 36 && my <= 36 + ph) {
        const cx = px0 + pw / 2;
        const cy = 36 + ph / 2;
        const theta = ((mx - cx) / (pw / 2)) * 3.5;
        const omega = ((cy - my) / (ph / 2)) * 7.5;
        setCanvasProbeText(`Зонд (фазовый портрет): θ = ${theta.toFixed(2)} рад · ω = ${omega.toFixed(2)} рад/с`);
      } else {
        setCanvasProbeText(`Маятник: L=${pendL.toFixed(2)} м · T₀≈${(2 * Math.PI * Math.sqrt(pendL / pendG)).toFixed(2)} с`);
      }
    } else if (activeLab === 'surface3d') {
      const res = evalSurface(probeX, probeY);
      setCanvasProbeText(`Зонд (${probeX.toFixed(2)}, ${probeY.toFixed(2)}) -> z = ${res.z.toFixed(3)} · |∇f| = ${Math.hypot(res.gx, res.gy).toFixed(2)}`);
    } else if (activeLab === 'bohr') {
      const padL = 56;
      const padR = 26;
      const padT = 36;
      const plotH = h - 135;
      const plotW = w - padL - padR;
      if (mx >= padL && mx <= padL + plotW && my >= padT && my <= padT + plotH) {
        const po2 = Math.max(0, Math.min(100, ((mx - padL) / plotW) * 100));
        const satAtPo2 = hillSat(po2, computedP50);
        setCanvasProbeText(`Зонд: pO₂ = ${po2.toFixed(1)} мм рт.ст. · Y(O₂) = ${satAtPo2.toFixed(1)}%`);
      } else {
        setCanvasProbeText(null);
      }
    } else if (activeLab === 'gradient') {
      const leftW = w * 0.62;
      const cX = leftW * 0.5;
      const cY = h * 0.5;
      const scale = Math.min(leftW, h) / 4.8;
      if (mx <= leftW) {
        const x = (mx - cX) / scale;
        const y = (cY - my) / scale;
        const { l } = evalLoss(x, y);
        setCanvasProbeText(`Зонд: (x=${x.toFixed(2)}, y=${y.toFixed(2)}) · L(x,y) = ${l.toFixed(3)}`);
      } else {
        setCanvasProbeText(`Итерация #${gdTelemetry.step} · L_SGD=${gdTelemetry.lossSgd.toFixed(3)} · L_Mom=${gdTelemetry.lossMom.toFixed(3)}`);
      }
    } else if (activeLab === 'titration') {
      const leftW = w * 0.34;
      const px0 = leftW + 46;
      const pw = w - px0 - 22;
      const pt = 38;
      const phPx = h - 78;
      if (mx >= px0 && mx <= px0 + pw && my >= pt && my <= pt + phPx) {
        const v = Math.max(0, Math.min(50, ((mx - px0) / pw) * 50));
        const phAtV = solveTitrationPh({
          acidType: titAcidType,
          acidVolMl: titAcidVol,
          acidConcM: titAcidConc,
          baseConcM: titBaseConc,
          addedBaseMl: v,
        });
        setCanvasProbeText(`Зонд кривой: V(NaOH) = ${v.toFixed(1)} мл -> pH = ${phAtV.toFixed(2)}`);
      } else {
        setCanvasProbeText(`Колба: pH = ${titCurrentPh.toFixed(2)} (${titIndicatorMeta.label})`);
      }
    } else if (activeLab === 'lorentz') {
      const cx = w * 0.5;
      const cy = h * 0.52;
      const scale = Math.min(w, h) / 5.4;
      const x = (mx - cx) / scale;
      const y = (cy - my) / scale;
      setCanvasProbeText(`Камера: x = ${x.toFixed(2)} дм · y = ${y.toFixed(2)} дм · r_L = ${(lorRadiusMeters * 1000).toFixed(1)} мм`);
    } else if (activeLab === 'fourier') {
      const waveX0 = w * 0.48;
      const waveW = w - waveX0 - 20;
      if (mx >= waveX0 && mx <= waveX0 + waveW) {
        const frac = (mx - waveX0) / waveW;
        const t = fourierPhaseRef.current - frac * Math.PI * 2;
        const sVal = evaluateFourierSeries(fourierWave, fourierN, t);
        const fVal = evaluateFourierTarget(fourierWave, t);
        setCanvasProbeText(`Зонд волны: S_N = ${sVal.toFixed(3)} · Цель = ${fVal.toFixed(3)} · Δ = ${Math.abs(sVal - fVal).toFixed(3)}`);
      } else {
        setCanvasProbeText(`Гармоники N=${fourierN} · Выброс Гиббса ${fourierMetrics.gibbsOvershootPct.toFixed(2)}%`);
      }
    }
  };

  return (
    <section
      id="simulation-labs"
      className="py-16 lg:py-24 border-b border-[#E2E8F0] dark:border-[#262A33] bg-[#FFFFFF] dark:bg-[#0B0C0E]"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        {/* Header */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div className="max-w-2xl">
            <p className="text-xs font-mono tracking-[0.08em] text-[#64748B] dark:text-[#848077] mb-2">
              09 · Interactive Labs · Предметные симуляции
            </p>
            <h2 className="font-serif text-3xl sm:text-4xl font-bold text-[#0F172A] dark:text-[#F4F1EA] tracking-tight font-editorial">
              Интерактивные научные лаборатории в реальном времени
            </h2>
            <p className="mt-2 text-base text-[#475569] dark:text-[#B8B3A8]">
              Управляйте моделями по физике, химии, математике и биохимии через точные уравнения или создайте собственную виртуальную лабораторию и теорию с Архи.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            {onOpen3DLab && (
              <button
                type="button"
                onClick={onOpen3DLab}
                className="px-4 py-2.5 rounded-xl border border-[#1D4ED8] dark:border-[#3B82F6] text-[#1D4ED8] dark:text-[#60A5FA] hover:bg-[#1D4ED8]/10 text-xs font-semibold flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <FlaskConical className="w-3.5 h-3.5" />
                <span>3D-лаба: пружины и колбы</span>
              </button>
            )}
            <button
              type="button"
              onClick={() =>
                onOpenAiTeacher(
                  '[SCIENCE_LAB:domain=physics,kind=both] Создай собственную интерактивную научную лабораторию с живой симуляцией и строгим выводом теоретической модели.'
                )
              }
              className="px-4 py-2.5 rounded-xl bg-[#0F172A] dark:bg-[#F4F1EA] text-white dark:text-[#0B0C0E] hover:opacity-90 text-xs font-semibold flex items-center gap-2 transition-opacity cursor-pointer whitespace-nowrap shrink-0"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>Создать свою лабораторию с Архи</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Lab Selector Tabs */}
        <div className="border-b border-[#E2E8F0] dark:border-[#262A33] flex items-center gap-5 overflow-x-auto no-scrollbar">
          {(
            [
              { id: 'pendulum', label: '01. Физика · Фазовый портрет' },
              { id: 'surface3d', label: '02. Математика · 3D Градиент' },
              { id: 'bohr', label: '03. Биохимия · Эффект Бора' },
              { id: 'gradient', label: '04. ИИ · Градиентный спуск' },
              { id: 'titration', label: '05. Химия · Титрование и pH' },
              { id: 'lorentz', label: '06. Физика · Сила Лоренца' },
              { id: 'fourier', label: '07. Математика · Ряды Фурье' },
            ] as const
          ).map((tab) => {
            const isActive = activeLab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveLab(tab.id)}
                className={`py-3 text-xs sm:text-sm font-semibold border-b-2 -mb-px transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  isActive
                    ? 'border-[#1D4ED8] dark:border-[#3B82F6] text-[#0F172A] dark:text-[#F4F1EA]'
                    : 'border-transparent text-[#64748B] dark:text-[#848077] hover:text-[#0F172A] dark:hover:text-[#F4F1EA]'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Two-Zone Sandbox Layout (references/6_education_simulations.md) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          {/* Left Zone: Interactive Stage (60%+) */}
          <div className="lg:col-span-7 rounded-xl border border-[#E2E8F0] dark:border-[#262A33] bg-white dark:bg-[#121418] p-4 flex flex-col justify-between space-y-4">
            <div className="relative w-full h-[380px] sm:h-[430px] rounded-lg overflow-hidden border border-[#E2E8F0] dark:border-[#262A33]">
              <canvas
                ref={canvasRef}
                onMouseDown={(e) => {
                  if (activeLab === 'surface3d') {
                    isDragging3D.current = true;
                    lastDragPos.current = { x: e.clientX, y: e.clientY };
                  }
                }}
                onMouseMove={(e) => {
                  if (activeLab === 'surface3d' && isDragging3D.current) {
                    const dx = e.clientX - lastDragPos.current.x;
                    const dy = e.clientY - lastDragPos.current.y;
                    lastDragPos.current = { x: e.clientX, y: e.clientY };
                    orbitRef.current = {
                      yaw: orbitRef.current.yaw + dx * 0.01,
                      pitch: Math.max(-1.2, Math.min(1.2, orbitRef.current.pitch + dy * 0.01)),
                    };
                  }
                  handleCanvasHoverMove(e);
                }}
                onMouseUp={() => {
                  isDragging3D.current = false;
                }}
                onMouseLeave={() => {
                  isDragging3D.current = false;
                  hoverCanvasRef.current = null;
                  setCanvasProbeText(null);
                }}
                className={`w-full h-full block ${activeLab === 'surface3d' ? 'cursor-grab active:cursor-grabbing' : 'cursor-crosshair'}`}
              />
              {canvasProbeText && (
                <div className="pointer-events-none absolute top-2.5 right-2.5 px-2.5 py-1 rounded-md bg-[#0F172A]/85 dark:bg-[#0B0C0E]/90 text-[#F8FAFC] text-[11px] font-mono tabular-nums flex items-center gap-1.5 border border-white/10 shadow-sm">
                  <Crosshair className="w-3 h-3 text-[#3B82F6] shrink-0" />
                  <span>{canvasProbeText}</span>
                </div>
              )}
            </div>

            {/* Playback & Live Telemetry Strip */}
            <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[#E2E8F0] dark:border-[#262A33]">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setIsRunning((r) => !r)}
                  className="px-3.5 py-2 rounded-lg bg-[#1D4ED8] dark:bg-[#3B82F6] text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                >
                  {isRunning ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                  <span>{isRunning ? 'Пауза' : 'Старт'}</span>
                </button>

                {(activeLab === 'pendulum' || activeLab === 'gradient' || activeLab === 'lorentz') && (
                  <button
                    type="button"
                    onClick={() => {
                      if (activeLab === 'pendulum') stepPendulum(0.03);
                      if (activeLab === 'gradient') stepGradient();
                      if (activeLab === 'lorentz') stepLorentz(0.03, true);
                    }}
                    className="px-3 py-2 rounded-lg border border-[#E2E8F0] dark:border-[#262A33] text-xs font-medium text-[#0F172A] dark:text-[#F4F1EA] flex items-center gap-1 cursor-pointer"
                  >
                    <StepForward className="w-3.5 h-3.5" />
                    <span>Шаг</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => {
                    if (activeLab === 'pendulum') resetPendulum();
                    if (activeLab === 'gradient') resetGradient();
                    if (activeLab === 'surface3d') {
                      setProbeX(0.9);
                      setProbeY(-0.6);
                      orbitRef.current = { yaw: 0.65, pitch: 0.55 };
                    }
                    if (activeLab === 'bohr') {
                      setBloodPh(7.4);
                      setBloodCo2(40);
                      setBloodTemp(37.0);
                    }
                    if (activeLab === 'titration') {
                      setTitAcidType('acetic');
                      setTitAcidVol(25);
                      setTitAcidConc(0.10);
                      setTitBaseConc(0.10);
                      setTitAddedBase(12.5);
                      setTitIndicator('phenolphthalein');
                    }
                    if (activeLab === 'lorentz') {
                      resetLorentz();
                    }
                    if (activeLab === 'fourier') {
                      setFourierWave('square');
                      setFourierN(7);
                      fourierPhaseRef.current = 0;
                    }
                  }}
                  className="px-3 py-2 rounded-lg border border-[#E2E8F0] dark:border-[#262A33] text-xs font-medium text-[#475569] dark:text-[#B8B3A8] flex items-center gap-1 cursor-pointer whitespace-nowrap"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Сброс</span>
                </button>
                <button
                  type="button"
                  onClick={handleRecordTrial}
                  className="px-3 py-2 rounded-lg border border-[#E2E8F0] dark:border-[#262A33] text-xs font-medium text-[#0F172A] dark:text-[#F4F1EA] hover:bg-[#F8FAFC] dark:hover:bg-[#1A1D23] flex items-center gap-1 cursor-pointer whitespace-nowrap"
                  title="Зафиксировать текущие параметры и показания в журнал измерений"
                >
                  <BookmarkPlus className="w-3.5 h-3.5 text-[#1D4ED8] dark:text-[#3B82F6]" />
                  <span>Замер</span>
                </button>

                <button
                  type="button"
                  onClick={handleExportCsv}
                  className="px-3 py-2 rounded-lg border border-[#E2E8F0] dark:border-[#262A33] text-xs font-medium text-[#0F172A] dark:text-[#F4F1EA] hover:bg-[#F8FAFC] dark:hover:bg-[#1A1D23] flex items-center gap-1 cursor-pointer whitespace-nowrap"
                  title="Скачать журнал измерений в CSV для Excel / Python"
                >
                  <Download className="w-3.5 h-3.5 text-[#059669]" />
                  <span>CSV</span>
                </button>
              </div>

              {/* Tabular Telemetry */}
              <div className="font-mono text-xs text-[#0F172A] dark:text-[#F4F1EA] tabular-nums">
                {activeLab === 'pendulum' && (
                  <span>
                    θ={pendTelemetry.theta.toFixed(2)} рад · ω={pendTelemetry.omega.toFixed(2)} рад/с · E={pendTelemetry.energy.toFixed(2)} Дж/кг
                  </span>
                )}
                {activeLab === 'surface3d' && (() => {
                  const res = evalSurface(probeX, probeY);
                  return (
                    <span>
                      z={res.z.toFixed(2)} · ∇f=({res.gx.toFixed(2)}, {res.gy.toFixed(2)})
                    </span>
                  );
                })()}
                {activeLab === 'bohr' && (
                  <span>
                    P₅₀={computedP50.toFixed(1)} мм рт.ст. · Отдача ΔY={o2DeliveryDelta.toFixed(1)}%
                  </span>
                )}
                {activeLab === 'gradient' && (
                  <span>
                    Шаг {gdTelemetry.step} · L_SGD={gdTelemetry.lossSgd.toFixed(3)} · L_Mom={gdTelemetry.lossMom.toFixed(3)} · {gdTelemetry.status}
                  </span>
                )}
                {activeLab === 'titration' && (
                  <span>
                    pH={titCurrentPh.toFixed(2)} · V_ТЭ={titEqVol.toFixed(1)} мл (pH_ТЭ={titEqPh.toFixed(2)}) · {titIndicatorMeta.label}
                  </span>
                )}
                {activeLab === 'lorentz' && (
                  <span>
                    r_L={(lorRadiusMeters * 1000).toFixed(2)} мм · v_d={lorDriftKms.toFixed(1)} км/с · |v|={(lorTelemetry.speedNorm * 100).toFixed(1)} км/с
                  </span>
                )}
                {activeLab === 'fourier' && (
                  <span>
                    N={fourierN} · СКО={fourierMetrics.rmsError.toFixed(3)} · Выброс Гиббса={fourierMetrics.gibbsOvershootPct.toFixed(2)}%
                  </span>
                )}
              </div>
            </div>

            {/* Experiment Log & Direct AI Telemetry Analysis */}
            <div className="pt-2 border-t border-[#E2E8F0] dark:border-[#262A33] space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                <span className="font-mono uppercase tracking-wider text-[#64748B] dark:text-[#848077]">
                  Журнал замеров ({recordedTrials.length})
                </span>
                <div className="flex items-center gap-2">
                  {recordedTrials.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setRecordedTrials([])}
                      className="text-[#64748B] hover:text-red-500 flex items-center gap-1 cursor-pointer"
                    >
                      <Trash2 className="w-3 h-3" />
                      <span>Очистить</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={handleAnalyzeWithArchi}
                    className="font-semibold text-[#1D4ED8] dark:text-[#3B82F6] hover:underline flex items-center gap-1 cursor-pointer whitespace-nowrap"
                  >
                    <span>Разобрать замеры с Архи</span>
                    <ArrowRight className="w-3 h-3" />
                  </button>
                </div>
              </div>
              {recordedTrials.length > 0 && (
                <div className="max-h-28 overflow-y-auto rounded-lg border border-[#E2E8F0] dark:border-[#262A33] divide-y divide-[#E2E8F0] dark:divide-[#262A33] text-[11px] font-mono tabular-nums">
                  {recordedTrials.slice(0, 6).map((t) => (
                    <div key={t.id} className="px-2.5 py-1.5 flex flex-col sm:flex-row sm:items-center justify-between gap-1 bg-[#F8FAFC] dark:bg-[#1A1D23]">
                      <span className="text-[#64748B] dark:text-[#848077] truncate">
                        [{t.timestamp}] {t.params}
                      </span>
                      <span className="text-[#0F172A] dark:text-[#F4F1EA] font-semibold shrink-0">
                        {t.telemetry}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Right Zone: Parameter Controls + Equation + Human-First Hypothesis Check */}
          <div className="lg:col-span-5 space-y-4 flex flex-col justify-between">
            <div className="p-6 rounded-xl border border-[#E2E8F0] dark:border-[#262A33] bg-white dark:bg-[#121418] space-y-4">
              {/* Formula Card */}
              <div className="p-3.5 rounded-lg bg-[#F8FAFC] dark:bg-[#1A1D23] text-xs text-[#0F172A] dark:text-[#F4F1EA] overflow-x-auto">
                <div className="text-[11px] font-mono text-[#64748B] dark:text-[#848077] mb-1">
                  Уравнение модели
                </div>
                {activeLab === 'pendulum' && (
                  <ScientificMarkdown content="$\\ddot{\\theta} + 2\\gamma\\dot{\\theta} + \\frac{g}{L}\\sin\\theta = 0$" />
                )}
                {activeLab === 'surface3d' && (
                  <ScientificMarkdown content="$\\nabla f(x, y) = \\left(\\frac{\\partial f}{\\partial x},\\; \\frac{\\partial f}{\\partial y}\\right)$" />
                )}
                {activeLab === 'bohr' && (
                  <ScientificMarkdown content="$Y = \\frac{pO_2^{2.8}}{pO_2^{2.8} + P_{50}(\\text{pH}, pCO_2, T)^{2.8}}$" />
                )}
                {activeLab === 'gradient' && (
                  <ScientificMarkdown content="$v_{t+1} = \\beta v_t - \\eta \\nabla L(\\theta_t), \\quad \\theta_{t+1} = \\theta_t + v_{t+1}$" />
                )}
                {activeLab === 'titration' && (
                  <ScientificMarkdown content="$[\\text{H}^+] + [\\text{Na}^+] = \\frac{K_w}{[\\text{H}^+]} + C_a'\\,\\alpha_{\\text{A}^-}([\\text{H}^+], K_a)$" />
                )}
                {activeLab === 'lorentz' && (
                  <ScientificMarkdown content="$m\\frac{d\\mathbf{v}}{dt} = q(\\mathbf{E} + \\mathbf{v} \\times \\mathbf{B}), \\quad r_L = \\frac{m v_\\perp}{|q| B}$" />
                )}
                {activeLab === 'fourier' && (
                  <ScientificMarkdown content="$S_N(t) = a_0 + \\sum_{n=1}^{N}\\left(a_n\\cos nt + b_n\\sin nt\\right)$" />
                )}
              </div>

              {/* Scenario Quick-Presets */}
              <div className="space-y-1.5">
                <div className="text-[11px] font-mono text-[#64748B] dark:text-[#848077]">
                  Быстрые сценарии
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {activeLab === 'pendulum' && (
                    <>
                      <button
                        type="button"
                        onClick={() => {
                          setPendGamma(0);
                          setPendG(9.81);
                          setPendL(1.2);
                          resetPendulum(2.1);
                        }}
                        className="px-2.5 py-1 rounded-lg border border-[#E2E8F0] dark:border-[#262A33] text-[11px] font-medium text-[#475569] dark:text-[#B8B3A8] hover:border-[#1D4ED8] hover:text-[#0F172A] dark:hover:text-[#F4F1EA] cursor-pointer"
                      >
                        Идеальный (γ=0)
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setPendGamma(0.32);
                          setPendG(9.81);
                          setPendL(1.2);
                          resetPendulum(2.6);
                        }}
                        className="px-2.5 py-1 rounded-lg border border-[#E2E8F0] dark:border-[#262A33] text-[11px] font-medium text-[#475569] dark:text-[#B8B3A8] hover:border-[#1D4ED8] hover:text-[#0F172A] dark:hover:text-[#F4F1EA] cursor-pointer"
                      >
                        Спираль затухания
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setPendG(1.62);
                          setPendGamma(0.02);
                          resetPendulum(1.8);
                        }}
                        className="px-2.5 py-1 rounded-lg border border-[#E2E8F0] dark:border-[#262A33] text-[11px] font-medium text-[#475569] dark:text-[#B8B3A8] hover:border-[#1D4ED8] hover:text-[#0F172A] dark:hover:text-[#F4F1EA] cursor-pointer"
                      >
                        Луна (1.62 м/с²)
                      </button>
                    </>
                  )}
                  {activeLab === 'surface3d' && (
                    <>
                      <button
                        type="button"
                        onClick={() => {
                          setSurfKind('saddle');
                          setProbeX(0);
                          setProbeY(0);
                        }}
                        className="px-2.5 py-1 rounded-lg border border-[#E2E8F0] dark:border-[#262A33] text-[11px] font-medium text-[#475569] dark:text-[#B8B3A8] hover:border-[#1D4ED8] hover:text-[#0F172A] dark:hover:text-[#F4F1EA] cursor-pointer"
                      >
                        Седло (0, 0)
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setSurfKind('double_well');
                          setProbeX(1.15);
                          setProbeY(0);
                        }}
                        className="px-2.5 py-1 rounded-lg border border-[#E2E8F0] dark:border-[#262A33] text-[11px] font-medium text-[#475569] dark:text-[#B8B3A8] hover:border-[#1D4ED8] hover:text-[#0F172A] dark:hover:text-[#F4F1EA] cursor-pointer"
                      >
                        Дно ямы
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setSurfKind('ripple');
                          setProbeX(0.75);
                          setProbeY(0.75);
                        }}
                        className="px-2.5 py-1 rounded-lg border border-[#E2E8F0] dark:border-[#262A33] text-[11px] font-medium text-[#475569] dark:text-[#B8B3A8] hover:border-[#1D4ED8] hover:text-[#0F172A] dark:hover:text-[#F4F1EA] cursor-pointer"
                      >
                        Гребень волны
                      </button>
                    </>
                  )}
                  {activeLab === 'bohr' && (
                    <>
                      <button
                        type="button"
                        onClick={() => {
                          setBloodPh(7.4);
                          setBloodCo2(40);
                          setBloodTemp(37.0);
                        }}
                        className="px-2.5 py-1 rounded-lg border border-[#E2E8F0] dark:border-[#262A33] text-[11px] font-medium text-[#475569] dark:text-[#B8B3A8] hover:border-[#1D4ED8] hover:text-[#0F172A] dark:hover:text-[#F4F1EA] cursor-pointer"
                      >
                        Норма покоя
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setBloodPh(7.1);
                          setBloodCo2(68);
                          setBloodTemp(39.4);
                        }}
                        className="px-2.5 py-1 rounded-lg border border-[#E2E8F0] dark:border-[#262A33] text-[11px] font-medium text-[#475569] dark:text-[#B8B3A8] hover:border-[#1D4ED8] hover:text-[#0F172A] dark:hover:text-[#F4F1EA] cursor-pointer"
                      >
                        Спринт (ацидоз)
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setBloodPh(7.55);
                          setBloodCo2(24);
                          setBloodTemp(36.2);
                        }}
                        className="px-2.5 py-1 rounded-lg border border-[#E2E8F0] dark:border-[#262A33] text-[11px] font-medium text-[#475569] dark:text-[#B8B3A8] hover:border-[#1D4ED8] hover:text-[#0F172A] dark:hover:text-[#F4F1EA] cursor-pointer"
                      >
                        Гипервентиляция
                      </button>
                    </>
                  )}
                  {activeLab === 'gradient' && (
                    <>
                      <button
                        type="button"
                        onClick={() => {
                          setGdLandscape('valley');
                          setGdLr(0.14);
                          setGdMomentum(0.8);
                          resetGradient(-1.6, 1.3);
                        }}
                        className="px-2.5 py-1 rounded-lg border border-[#E2E8F0] dark:border-[#262A33] text-[11px] font-medium text-[#475569] dark:text-[#B8B3A8] hover:border-[#1D4ED8] hover:text-[#0F172A] dark:hover:text-[#F4F1EA] cursor-pointer"
                      >
                        Плавный импульс
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setGdLandscape('valley');
                          setGdLr(0.42);
                          setGdMomentum(0.5);
                          resetGradient(-1.6, 1.3);
                        }}
                        className="px-2.5 py-1 rounded-lg border border-[#E2E8F0] dark:border-[#262A33] text-[11px] font-medium text-[#475569] dark:text-[#B8B3A8] hover:border-[#1D4ED8] hover:text-[#0F172A] dark:hover:text-[#F4F1EA] cursor-pointer"
                      >
                        Осцилляция η=0.42
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setGdLandscape('multimodal');
                          setGdLr(0.12);
                          setGdMomentum(0.85);
                          resetGradient(1.4, 1.1);
                        }}
                        className="px-2.5 py-1 rounded-lg border border-[#E2E8F0] dark:border-[#262A33] text-[11px] font-medium text-[#475569] dark:text-[#B8B3A8] hover:border-[#1D4ED8] hover:text-[#0F172A] dark:hover:text-[#F4F1EA] cursor-pointer"
                      >
                        Преодоление барьера
                      </button>
                    </>
                  )}
                  {activeLab === 'titration' && (
                    <>
                      <button
                        type="button"
                        onClick={() => {
                          setTitAcidType('acetic');
                          setTitAcidConc(0.10);
                          setTitBaseConc(0.10);
                          setTitAddedBase(12.5);
                          setTitIndicator('phenolphthalein');
                        }}
                        className="px-2.5 py-1 rounded-lg border border-[#E2E8F0] dark:border-[#262A33] text-[11px] font-medium text-[#475569] dark:text-[#B8B3A8] hover:border-[#1D4ED8] hover:text-[#0F172A] dark:hover:text-[#F4F1EA] cursor-pointer"
                      >
                        Буфер (pH=pKₐ)
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setTitAddedBase(Number(titEqVol.toFixed(1)));
                        }}
                        className="px-2.5 py-1 rounded-lg border border-[#E2E8F0] dark:border-[#262A33] text-[11px] font-medium text-[#475569] dark:text-[#B8B3A8] hover:border-[#1D4ED8] hover:text-[#0F172A] dark:hover:text-[#F4F1EA] cursor-pointer"
                      >
                        Точка эквив.
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setTitAcidType('hcl');
                          setTitAcidConc(0.10);
                          setTitBaseConc(0.10);
                          setTitAddedBase(25.0);
                          setTitIndicator('bromothymol');
                        }}
                        className="px-2.5 py-1 rounded-lg border border-[#E2E8F0] dark:border-[#262A33] text-[11px] font-medium text-[#475569] dark:text-[#B8B3A8] hover:border-[#1D4ED8] hover:text-[#0F172A] dark:hover:text-[#F4F1EA] cursor-pointer"
                      >
                        HCl (pH=7.00)
                      </button>
                    </>
                  )}
                  {activeLab === 'lorentz' && (
                    <>
                      <button
                        type="button"
                        onClick={() => {
                          setLorMassU(1.0);
                          setLorChargeZ(1);
                          setLorB(0.5);
                          setLorE(0);
                          setLorSpeedKms(120);
                          resetLorentz(120);
                        }}
                        className="px-2.5 py-1 rounded-lg border border-[#E2E8F0] dark:border-[#262A33] text-[11px] font-medium text-[#475569] dark:text-[#B8B3A8] hover:border-[#1D4ED8] hover:text-[#0F172A] dark:hover:text-[#F4F1EA] cursor-pointer"
                      >
                        Протон (p⁺)
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setLorMassU(4.0);
                          setLorChargeZ(2);
                          setLorB(0.5);
                          setLorE(0);
                          setLorSpeedKms(120);
                          resetLorentz(120);
                        }}
                        className="px-2.5 py-1 rounded-lg border border-[#E2E8F0] dark:border-[#262A33] text-[11px] font-medium text-[#475569] dark:text-[#B8B3A8] hover:border-[#1D4ED8] hover:text-[#0F172A] dark:hover:text-[#F4F1EA] cursor-pointer"
                      >
                        α-частица (⁴He²⁺)
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setLorMassU(2.0);
                          setLorChargeZ(1);
                          setLorB(0.5);
                          setLorE(60);
                          setLorSpeedKms(120);
                          resetLorentz(120);
                        }}
                        className="px-2.5 py-1 rounded-lg border border-[#E2E8F0] dark:border-[#262A33] text-[11px] font-medium text-[#475569] dark:text-[#B8B3A8] hover:border-[#1D4ED8] hover:text-[#0F172A] dark:hover:text-[#F4F1EA] cursor-pointer"
                      >
                        Фильтр скоростей E×B
                      </button>
                    </>
                  )}
                  {activeLab === 'fourier' && (
                    <>
                      <button
                        type="button"
                        onClick={() => {
                          setFourierWave('square');
                          setFourierN(15);
                        }}
                        className="px-2.5 py-1 rounded-lg border border-[#E2E8F0] dark:border-[#262A33] text-[11px] font-medium text-[#475569] dark:text-[#B8B3A8] hover:border-[#1D4ED8] hover:text-[#0F172A] dark:hover:text-[#F4F1EA] cursor-pointer"
                      >
                        Пик Гиббса (N=15)
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setFourierWave('triangle');
                          setFourierN(5);
                        }}
                        className="px-2.5 py-1 rounded-lg border border-[#E2E8F0] dark:border-[#262A33] text-[11px] font-medium text-[#475569] dark:text-[#B8B3A8] hover:border-[#1D4ED8] hover:text-[#0F172A] dark:hover:text-[#F4F1EA] cursor-pointer"
                      >
                        Гладкий 1/n²
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setFourierWave('sawtooth');
                          setFourierN(12);
                        }}
                        className="px-2.5 py-1 rounded-lg border border-[#E2E8F0] dark:border-[#262A33] text-[11px] font-medium text-[#475569] dark:text-[#B8B3A8] hover:border-[#1D4ED8] hover:text-[#0F172A] dark:hover:text-[#F4F1EA] cursor-pointer"
                      >
                        Пила (1/n)
                      </button>
                    </>
                  )}
                </div>
              </div>

              {/* Lab-Specific Labeled Sliders with Units */}
              {activeLab === 'pendulum' && (
                <div className="space-y-3 text-xs">
                  <div>
                    <div className="flex justify-between font-medium mb-1">
                      <span>Длина нити L</span>
                      <span className="font-mono tabular-nums">{pendL.toFixed(2)} м</span>
                    </div>
                    <input
                      type="range"
                      min={0.5}
                      max={3.0}
                      step={0.1}
                      value={pendL}
                      onChange={(e) => setPendL(parseFloat(e.target.value))}
                      className="w-full"
                    />
                  </div>
                  <div>
                    <div className="flex justify-between font-medium mb-1">
                      <span>Гравитация g</span>
                      <span className="font-mono tabular-nums">{pendG.toFixed(2)} м/с²</span>
                    </div>
                    <input
                      type="range"
                      min={1.6}
                      max={24.8}
                      step={0.2}
                      value={pendG}
                      onChange={(e) => setPendG(parseFloat(e.target.value))}
                      className="w-full"
                    />
                  </div>
                  <div>
                    <div className="flex justify-between font-medium mb-1">
                      <span>Затухание γ (трение)</span>
                      <span className="font-mono tabular-nums">{pendGamma.toFixed(2)} с⁻¹</span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={0.6}
                      step={0.02}
                      value={pendGamma}
                      onChange={(e) => setPendGamma(parseFloat(e.target.value))}
                      className="w-full"
                    />
                  </div>
                  <div>
                    <div className="flex justify-between font-medium mb-1">
                      <span>Начальный угол θ₀</span>
                      <span className="font-mono tabular-nums">{pendTheta0.toFixed(2)} рад</span>
                    </div>
                    <input
                      type="range"
                      min={0.2}
                      max={3.05}
                      step={0.05}
                      value={pendTheta0}
                      onChange={(e) => {
                        const val = parseFloat(e.target.value);
                        setPendTheta0(val);
                        resetPendulum(val);
                      }}
                      className="w-full"
                    />
                  </div>
                </div>
              )}

              {activeLab === 'surface3d' && (
                <div className="space-y-3 text-xs">
                  <div className="grid grid-cols-2 gap-1.5">
                    {(
                      [
                        { id: 'saddle', label: 'Седло x² − y²' },
                        { id: 'ripple', label: 'Волна sin(r)/r' },
                        { id: 'double_well', label: 'Двойная яма' },
                        { id: 'gaussian', label: 'Гауссов пик' },
                      ] as const
                    ).map((s) => (
                      <button
                        key={s.id}
                        type="button"
                        onClick={() => setSurfKind(s.id)}
                        className={`px-2.5 py-1.5 rounded-lg border text-xs font-medium cursor-pointer ${
                          surfKind === s.id
                            ? 'bg-[#1D4ED8] dark:bg-[#3B82F6] text-white border-transparent'
                            : 'border-[#E2E8F0] dark:border-[#262A33] text-[#475569] dark:text-[#B8B3A8]'
                        }`}
                      >
                        {s.label}
                      </button>
                    ))}
                  </div>
                  <div>
                    <div className="flex justify-between font-medium mb-1">
                      <span>Координата зонда x₀</span>
                      <span className="font-mono tabular-nums">{probeX.toFixed(2)}</span>
                    </div>
                    <input
                      type="range"
                      min={-1.8}
                      max={1.8}
                      step={0.05}
                      value={probeX}
                      onChange={(e) => setProbeX(parseFloat(e.target.value))}
                      className="w-full"
                    />
                  </div>
                  <div>
                    <div className="flex justify-between font-medium mb-1">
                      <span>Координата зонда y₀</span>
                      <span className="font-mono tabular-nums">{probeY.toFixed(2)}</span>
                    </div>
                    <input
                      type="range"
                      min={-1.8}
                      max={1.8}
                      step={0.05}
                      value={probeY}
                      onChange={(e) => setProbeY(parseFloat(e.target.value))}
                      className="w-full"
                    />
                  </div>
                </div>
              )}

              {activeLab === 'bohr' && (
                <div className="space-y-3 text-xs">
                  <div>
                    <div className="flex justify-between font-medium mb-1">
                      <span>pH крови (норма 7.40)</span>
                      <span className="font-mono tabular-nums">{bloodPh.toFixed(2)} ед.</span>
                    </div>
                    <input
                      type="range"
                      min={6.9}
                      max={7.6}
                      step={0.02}
                      value={bloodPh}
                      onChange={(e) => setBloodPh(parseFloat(e.target.value))}
                      className="w-full"
                    />
                  </div>
                  <div>
                    <div className="flex justify-between font-medium mb-1">
                      <span>Парциальное давление pCO₂</span>
                      <span className="font-mono tabular-nums">{bloodCo2} мм рт.ст.</span>
                    </div>
                    <input
                      type="range"
                      min={20}
                      max={80}
                      step={2}
                      value={bloodCo2}
                      onChange={(e) => setBloodCo2(parseInt(e.target.value, 10))}
                      className="w-full"
                    />
                  </div>
                  <div>
                    <div className="flex justify-between font-medium mb-1">
                      <span>Температура тканей</span>
                      <span className="font-mono tabular-nums">{bloodTemp.toFixed(1)} °C</span>
                    </div>
                    <input
                      type="range"
                      min={35.0}
                      max={41.5}
                      step={0.2}
                      value={bloodTemp}
                      onChange={(e) => setBloodTemp(parseFloat(e.target.value))}
                      className="w-full"
                    />
                  </div>
                </div>
              )}

              {activeLab === 'gradient' && (
                <div className="space-y-3 text-xs">
                  <div className="grid grid-cols-2 gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        setGdLandscape('valley');
                        resetGradient(-1.6, 1.3);
                      }}
                      className={`px-2.5 py-1.5 rounded-lg border text-xs font-medium cursor-pointer ${
                        gdLandscape === 'valley'
                          ? 'bg-[#1D4ED8] dark:bg-[#3B82F6] text-white border-transparent'
                          : 'border-[#E2E8F0] dark:border-[#262A33] text-[#475569] dark:text-[#B8B3A8]'
                      }`}
                    >
                      Узкий овраг
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setGdLandscape('multimodal');
                        resetGradient(-1.6, 1.3);
                      }}
                      className={`px-2.5 py-1.5 rounded-lg border text-xs font-medium cursor-pointer ${
                        gdLandscape === 'multimodal'
                          ? 'bg-[#1D4ED8] dark:bg-[#3B82F6] text-white border-transparent'
                          : 'border-[#E2E8F0] dark:border-[#262A33] text-[#475569] dark:text-[#B8B3A8]'
                      }`}
                    >
                      Два минимума
                    </button>
                  </div>
                  <div>
                    <div className="flex justify-between font-medium mb-1">
                      <span>Шаг обучения η (Learning Rate)</span>
                      <span className="font-mono tabular-nums">{gdLr.toFixed(2)}</span>
                    </div>
                    <input
                      type="range"
                      min={0.01}
                      max={0.48}
                      step={0.01}
                      value={gdLr}
                      onChange={(e) => setGdLr(parseFloat(e.target.value))}
                      className="w-full"
                    />
                  </div>
                  <div>
                    <div className="flex justify-between font-medium mb-1">
                      <span>Коэффициент импульса β</span>
                      <span className="font-mono tabular-nums">{gdMomentum.toFixed(2)}</span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={0.95}
                      step={0.05}
                      value={gdMomentum}
                      onChange={(e) => setGdMomentum(parseFloat(e.target.value))}
                      className="w-full"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <div className="flex justify-between mb-1">
                        <span>Старт x₀</span>
                        <span className="font-mono tabular-nums">{gdStartX.toFixed(1)}</span>
                      </div>
                      <input
                        type="range"
                        min={-2.0}
                        max={2.0}
                        step={0.1}
                        value={gdStartX}
                        onChange={(e) => {
                          const v = parseFloat(e.target.value);
                          setGdStartX(v);
                          resetGradient(v, gdStartY);
                        }}
                        className="w-full"
                      />
                    </div>
                    <div>
                      <div className="flex justify-between mb-1">
                        <span>Старт y₀</span>
                        <span className="font-mono tabular-nums">{gdStartY.toFixed(1)}</span>
                      </div>
                      <input
                        type="range"
                        min={-1.8}
                        max={1.8}
                        step={0.1}
                        value={gdStartY}
                        onChange={(e) => {
                          const v = parseFloat(e.target.value);
                          setGdStartY(v);
                          resetGradient(gdStartX, v);
                        }}
                        className="w-full"
                      />
                    </div>
                  </div>
                </div>
              )}

              {activeLab === 'titration' && (
                <div className="space-y-3 text-xs">
                  <div className="grid grid-cols-2 gap-1.5">
                    <button
                      type="button"
                      onClick={() => setTitAcidType('acetic')}
                      className={`px-2.5 py-1.5 rounded-lg border text-xs font-medium cursor-pointer ${
                        titAcidType === 'acetic'
                          ? 'bg-[#1D4ED8] dark:bg-[#3B82F6] text-white border-transparent'
                          : 'border-[#E2E8F0] dark:border-[#262A33] text-[#475569] dark:text-[#B8B3A8]'
                      }`}
                    >
                      CH₃COOH (слабая)
                    </button>
                    <button
                      type="button"
                      onClick={() => setTitAcidType('hcl')}
                      className={`px-2.5 py-1.5 rounded-lg border text-xs font-medium cursor-pointer ${
                        titAcidType === 'hcl'
                          ? 'bg-[#1D4ED8] dark:bg-[#3B82F6] text-white border-transparent'
                          : 'border-[#E2E8F0] dark:border-[#262A33] text-[#475569] dark:text-[#B8B3A8]'
                      }`}
                    >
                      HCl (сильная)
                    </button>
                  </div>
                  <div className="grid grid-cols-3 gap-1.5">
                    {(
                      [
                        { id: 'phenolphthalein', label: 'Фенолфталеин' },
                        { id: 'bromothymol', label: 'Бромтимоловый' },
                        { id: 'methyl_orange', label: 'Метилоранж' },
                      ] as const
                    ).map((ind) => (
                      <button
                        key={ind.id}
                        type="button"
                        onClick={() => setTitIndicator(ind.id)}
                        className={`px-2 py-1.5 rounded-lg border text-[11px] font-medium cursor-pointer truncate ${
                          titIndicator === ind.id
                            ? 'bg-[#0F172A] dark:bg-[#F4F1EA] text-white dark:text-[#0B0C0E] border-transparent'
                            : 'border-[#E2E8F0] dark:border-[#262A33] text-[#475569] dark:text-[#B8B3A8]'
                        }`}
                      >
                        {ind.label}
                      </button>
                    ))}
                  </div>
                  <div>
                    <div className="flex justify-between font-medium mb-1">
                      <span>Объём титранта NaOH (V)</span>
                      <span className="font-mono tabular-nums">{titAddedBase.toFixed(1)} мл</span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={50}
                      step={0.5}
                      value={titAddedBase}
                      onChange={(e) => setTitAddedBase(parseFloat(e.target.value))}
                      className="w-full"
                    />
                  </div>
                  <div>
                    <div className="flex justify-between font-medium mb-1">
                      <span>Концентрация кислоты Cₐ</span>
                      <span className="font-mono tabular-nums">{titAcidConc.toFixed(2)} моль/л</span>
                    </div>
                    <input
                      type="range"
                      min={0.04}
                      max={0.20}
                      step={0.01}
                      value={titAcidConc}
                      onChange={(e) => setTitAcidConc(parseFloat(e.target.value))}
                      className="w-full"
                    />
                  </div>
                  <div>
                    <div className="flex justify-between font-medium mb-1">
                      <span>Концентрация NaOH (C_b)</span>
                      <span className="font-mono tabular-nums">{titBaseConc.toFixed(2)} моль/л</span>
                    </div>
                    <input
                      type="range"
                      min={0.05}
                      max={0.20}
                      step={0.01}
                      value={titBaseConc}
                      onChange={(e) => setTitBaseConc(parseFloat(e.target.value))}
                      className="w-full"
                    />
                  </div>
                </div>
              )}

              {activeLab === 'lorentz' && (
                <div className="space-y-3 text-xs">
                  <div>
                    <div className="flex justify-between font-medium mb-1">
                      <span>Масса иона m (а.е.м.)</span>
                      <span className="font-mono tabular-nums">{lorMassU.toFixed(1)} u</span>
                    </div>
                    <input
                      type="range"
                      min={1.0}
                      max={12.0}
                      step={0.5}
                      value={lorMassU}
                      onChange={(e) => setLorMassU(parseFloat(e.target.value))}
                      className="w-full"
                    />
                  </div>
                  <div>
                    <div className="flex justify-between font-medium mb-1">
                      <span>Магнитная индукция B</span>
                      <span className="font-mono tabular-nums">{lorB.toFixed(2)} Тл</span>
                    </div>
                    <input
                      type="range"
                      min={0.15}
                      max={1.20}
                      step={0.05}
                      value={lorB}
                      onChange={(e) => setLorB(parseFloat(e.target.value))}
                      className="w-full"
                    />
                  </div>
                  <div>
                    <div className="flex justify-between font-medium mb-1">
                      <span>Скрещённое поле E_y (дрейф E×B)</span>
                      <span className="font-mono tabular-nums">{lorE.toFixed(0)} кВ/м</span>
                    </div>
                    <input
                      type="range"
                      min={-120}
                      max={120}
                      step={5}
                      value={lorE}
                      onChange={(e) => setLorE(parseFloat(e.target.value))}
                      className="w-full"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <div className="flex justify-between mb-1">
                        <span>Скорость v₀</span>
                        <span className="font-mono tabular-nums">{lorSpeedKms} км/с</span>
                      </div>
                      <input
                        type="range"
                        min={50}
                        max={220}
                        step={5}
                        value={lorSpeedKms}
                        onChange={(e) => {
                          const v = parseInt(e.target.value, 10);
                          setLorSpeedKms(v);
                          resetLorentz(v);
                        }}
                        className="w-full"
                      />
                    </div>
                    <div>
                      <div className="flex justify-between mb-1">
                        <span>Заряд q</span>
                        <span className="font-mono tabular-nums">+{lorChargeZ} e</span>
                      </div>
                      <input
                        type="range"
                        min={1}
                        max={4}
                        step={1}
                        value={lorChargeZ}
                        onChange={(e) => setLorChargeZ(parseInt(e.target.value, 10))}
                        className="w-full"
                      />
                    </div>
                  </div>
                </div>
              )}

              {activeLab === 'fourier' && (
                <div className="space-y-3 text-xs">
                  <div className="grid grid-cols-2 gap-1.5">
                    {(
                      [
                        { id: 'square', label: 'Меандр (sgn)' },
                        { id: 'sawtooth', label: 'Пила' },
                        { id: 'triangle', label: 'Треугольник' },
                        { id: 'rectified', label: '|sin(t)|' },
                      ] as const
                    ).map((wItem) => (
                      <button
                        key={wItem.id}
                        type="button"
                        onClick={() => setFourierWave(wItem.id)}
                        className={`px-2.5 py-1.5 rounded-lg border text-xs font-medium cursor-pointer ${
                          fourierWave === wItem.id
                            ? 'bg-[#1D4ED8] dark:bg-[#3B82F6] text-white border-transparent'
                            : 'border-[#E2E8F0] dark:border-[#262A33] text-[#475569] dark:text-[#B8B3A8]'
                        }`}
                      >
                        {wItem.label}
                      </button>
                    ))}
                  </div>
                  <div>
                    <div className="flex justify-between font-medium mb-1">
                      <span>Число гармоник ряда N</span>
                      <span className="font-mono tabular-nums">{fourierN} комп.</span>
                    </div>
                    <input
                      type="range"
                      min={1}
                      max={25}
                      step={1}
                      value={fourierN}
                      onChange={(e) => setFourierN(parseInt(e.target.value, 10))}
                      className="w-full"
                    />
                  </div>
                </div>
              )}
            </div>

            {/* Human-First Hypothesis Challenge Box */}
            <div className="p-5 rounded-xl border border-[#E2E8F0] dark:border-[#262A33] bg-white dark:bg-[#121418] space-y-3 text-xs">
              <div className="flex items-center justify-between">
                <span className="font-semibold text-[#0F172A] dark:text-[#F4F1EA] flex items-center gap-1.5">
                  <FlaskConical className="w-3.5 h-3.5 text-[#1D4ED8] dark:text-[#3B82F6]" />
                  <span>Проверка гипотезы (Human First)</span>
                </span>
                <button
                  type="button"
                  onClick={() =>
                    onOpenAiTeacher(
                      `Я экспериментирую в лаборатории «${activeLab}». Проверь мой вывод и задай уточняющий вопрос: ${activeChallenge.question}`
                    )
                  }
                  className="text-[11px] font-semibold text-[#1D4ED8] dark:text-[#3B82F6] hover:underline flex items-center gap-1 cursor-pointer"
                >
                  <span>Обсудить с Архи</span>
                  <ArrowRight className="w-3 h-3" />
                </button>
              </div>

              <p className="text-[#475569] dark:text-[#B8B3A8] leading-relaxed">
                {activeChallenge.question}
              </p>

              <div className="space-y-1.5">
                {activeChallenge.options.map((opt, idx) => {
                  const chosen = challengeSelected === idx;
                  const isCorrect = idx === activeChallenge.correctIndex;
                  return (
                    <button
                      key={idx}
                      type="button"
                      disabled={Boolean(challengeChecked)}
                      onClick={() =>
                        setSelectedAnswers((prev) => ({ ...prev, [activeLab]: idx }))
                      }
                      className={`w-full text-left px-3 py-2 rounded-lg border text-xs transition-colors cursor-pointer ${
                        challengeChecked
                          ? isCorrect
                            ? 'border-[#059669] bg-[#059669]/10 text-[#0F172A] dark:text-[#F4F1EA]'
                            : chosen
                            ? 'border-red-500 bg-red-500/10 text-[#0F172A] dark:text-[#F4F1EA]'
                            : 'border-[#E2E8F0] dark:border-[#262A33] text-[#64748B]'
                          : chosen
                          ? 'border-[#1D4ED8] bg-[#1D4ED8]/10 text-[#0F172A] dark:text-[#F4F1EA]'
                          : 'border-[#E2E8F0] dark:border-[#262A33] text-[#475569] dark:text-[#B8B3A8] hover:border-[#1D4ED8]/50'
                      }`}
                    >
                      {opt}
                    </button>
                  );
                })}
              </div>

              {!challengeChecked ? (
                <button
                  type="button"
                  disabled={challengeSelected === undefined}
                  onClick={handleCheckChallenge}
                  className="w-full py-2 rounded-lg bg-[#1D4ED8] dark:bg-[#3B82F6] disabled:opacity-40 text-white text-xs font-semibold cursor-pointer"
                >
                  Проверить гипотезу
                </button>
              ) : (
                <div className="p-3 rounded-lg bg-[#F8FAFC] dark:bg-[#1A1D23] text-[#0F172A] dark:text-[#F4F1EA] flex items-start gap-2">
                  {challengeSelected === activeChallenge.correctIndex ? (
                    <CheckCircle2 className="w-4 h-4 text-[#059669] shrink-0 mt-0.5" />
                  ) : (
                    <XCircle className="w-4 h-4 text-red-500 shrink-0 mt-0.5" />
                  )}
                  <span>{activeChallenge.explanation}</span>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
