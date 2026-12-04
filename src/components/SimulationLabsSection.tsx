import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  Play,
  Pause,
  RotateCcw,
  StepForward,
  CheckCircle2,
  XCircle,
  ArrowRight,
  FlaskConical,
} from 'lucide-react';
import { ScientificMarkdown } from './ScientificMarkdown.tsx';

export type SimulationLabId = 'pendulum' | 'surface3d' | 'bohr' | 'gradient';

interface SimulationLabsSectionProps {
  activeLabOverride?: SimulationLabId | null;
  onOpenAiTeacher: (presetPrompt?: string) => void;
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
};

export const SimulationLabsSection: React.FC<SimulationLabsSectionProps> = ({
  activeLabOverride,
  onOpenAiTeacher,
  onRecordSelfAttempt,
}) => {
  const [activeLab, setActiveLab] = useState<SimulationLabId>('pendulum');
  const [isRunning, setIsRunning] = useState<boolean>(true);
  const [isDarkCanvas, setIsDarkCanvas] = useState<boolean>(() =>
    typeof document !== 'undefined' && document.documentElement.classList.contains('dark')
  );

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
          const ink = isDarkCanvas ? '#F4F1EA' : '#181715';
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
      };
      const [subj, top] = labSubjectMap[activeLab];
      onRecordSelfAttempt(subj, top);
    }
  };

  return (
    <section
      id="simulation-labs"
      className="py-16 lg:py-24 border-b border-[#DED9CE] dark:border-[#262A33] bg-[#EFECE6]/45 dark:bg-[#0B0C0E]"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        {/* Header */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div className="max-w-2xl">
            <p className="text-xs font-mono uppercase tracking-[0.16em] text-[#787268] dark:text-[#848077] mb-2">
              07 · Phase 4 Interactive Labs · Предметные симуляции
            </p>
            <h2 className="font-serif text-3xl sm:text-4xl font-bold text-[#181715] dark:text-[#F4F1EA] tracking-tight font-editorial">
              Интерактивные научные лаборатории в реальном времени
            </h2>
            <p className="mt-2 text-base text-[#524E48] dark:text-[#B8B3A8]">
              Управляйте физическими, математическими, биохимическими и ML-моделями через уравнения: меняйте параметры, формулируйте гипотезу и наблюдайте фазовые переходы наглядно.
            </p>
          </div>
        </div>

        {/* Lab Selector Tabs */}
        <div className="border-b border-[#DED9CE] dark:border-[#262A33] flex items-center gap-5 overflow-x-auto no-scrollbar">
          {(
            [
              { id: 'pendulum', label: '01. Физика · Фазовый портрет' },
              { id: 'surface3d', label: '02. Математика · 3D Градиент' },
              { id: 'bohr', label: '03. Биохимия · Эффект Бора' },
              { id: 'gradient', label: '04. ИИ · Градиентный спуск' },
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
                    ? 'border-[#1D4ED8] dark:border-[#3B82F6] text-[#181715] dark:text-[#F4F1EA]'
                    : 'border-transparent text-[#787268] dark:text-[#848077] hover:text-[#181715] dark:hover:text-[#F4F1EA]'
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
          <div className="lg:col-span-7 rounded-xl border border-[#DED9CE] dark:border-[#262A33] bg-white dark:bg-[#121418] p-4 flex flex-col justify-between space-y-4">
            <div className="relative w-full h-[380px] sm:h-[430px] rounded-lg overflow-hidden border border-[#DED9CE] dark:border-[#262A33]">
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
                }}
                onMouseUp={() => {
                  isDragging3D.current = false;
                }}
                onMouseLeave={() => {
                  isDragging3D.current = false;
                }}
                className={`w-full h-full block ${activeLab === 'surface3d' ? 'cursor-grab active:cursor-grabbing' : ''}`}
              />
            </div>

            {/* Playback & Live Telemetry Strip */}
            <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[#DED9CE] dark:border-[#262A33]">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setIsRunning((r) => !r)}
                  className="px-3.5 py-2 rounded-lg bg-[#1D4ED8] dark:bg-[#3B82F6] text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                >
                  {isRunning ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                  <span>{isRunning ? 'Пауза' : 'Старт'}</span>
                </button>

                {(activeLab === 'pendulum' || activeLab === 'gradient') && (
                  <button
                    type="button"
                    onClick={() => {
                      if (activeLab === 'pendulum') stepPendulum(0.03);
                      if (activeLab === 'gradient') stepGradient();
                    }}
                    className="px-3 py-2 rounded-lg border border-[#DED9CE] dark:border-[#262A33] text-xs font-medium text-[#181715] dark:text-[#F4F1EA] flex items-center gap-1 cursor-pointer"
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
                  }}
                  className="px-3 py-2 rounded-lg border border-[#DED9CE] dark:border-[#262A33] text-xs font-medium text-[#524E48] dark:text-[#B8B3A8] flex items-center gap-1 cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Сброс</span>
                </button>
              </div>

              {/* Tabular Telemetry */}
              <div className="font-mono text-xs text-[#181715] dark:text-[#F4F1EA] tabular-nums">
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
              </div>
            </div>
          </div>

          {/* Right Zone: Parameter Controls + Equation + Human-First Hypothesis Check */}
          <div className="lg:col-span-5 space-y-4 flex flex-col justify-between">
            <div className="p-6 rounded-xl border border-[#DED9CE] dark:border-[#262A33] bg-white dark:bg-[#121418] space-y-4">
              {/* Formula Card */}
              <div className="p-3.5 rounded-lg bg-[#EFECE6] dark:bg-[#1A1D23] text-xs text-[#181715] dark:text-[#F4F1EA] overflow-x-auto">
                <div className="text-[10px] font-mono uppercase tracking-wider text-[#787268] dark:text-[#848077] mb-1">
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
                            : 'border-[#DED9CE] dark:border-[#262A33] text-[#524E48] dark:text-[#B8B3A8]'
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
                          : 'border-[#DED9CE] dark:border-[#262A33] text-[#524E48] dark:text-[#B8B3A8]'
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
                          : 'border-[#DED9CE] dark:border-[#262A33] text-[#524E48] dark:text-[#B8B3A8]'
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
            </div>

            {/* Human-First Hypothesis Challenge Box */}
            <div className="p-5 rounded-xl border border-[#DED9CE] dark:border-[#262A33] bg-white dark:bg-[#121418] space-y-3 text-xs">
              <div className="flex items-center justify-between">
                <span className="font-semibold text-[#181715] dark:text-[#F4F1EA] flex items-center gap-1.5">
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

              <p className="text-[#524E48] dark:text-[#B8B3A8] leading-relaxed">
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
                            ? 'border-[#059669] bg-[#059669]/10 text-[#181715] dark:text-[#F4F1EA]'
                            : chosen
                            ? 'border-red-500 bg-red-500/10 text-[#181715] dark:text-[#F4F1EA]'
                            : 'border-[#DED9CE] dark:border-[#262A33] text-[#787268]'
                          : chosen
                          ? 'border-[#1D4ED8] bg-[#1D4ED8]/10 text-[#181715] dark:text-[#F4F1EA]'
                          : 'border-[#DED9CE] dark:border-[#262A33] text-[#524E48] dark:text-[#B8B3A8] hover:border-[#1D4ED8]/50'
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
                <div className="p-3 rounded-lg bg-[#EFECE6] dark:bg-[#1A1D23] text-[#181715] dark:text-[#F4F1EA] flex items-start gap-2">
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
