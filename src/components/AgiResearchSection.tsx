import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Brain,
  Database,
  Scale,
  Globe,
  Compass,
  TrendingUp,
  Eye,
  ShieldAlert,
  Play,
  RotateCcw,
  Check,
  AlertTriangle,
  Power,
  Layers,
} from 'lucide-react';
import type { UserAccount } from '../types.ts';
import { ApiClientError, apiFetch } from '../services/apiClient.ts';
import { useLanguage } from '../i18n/LanguageContext.tsx';

interface AgiSubsystemDescriptor {
  id: string;
  order: number;
  title: string;
  ruTitle: string;
  role: string;
  implementationModules: string[];
  status: 'operational' | 'experimental' | 'halted';
  readinessScore: number;
}

interface AgiSafetyStopState {
  emergencyStopActive: boolean;
  reason: string;
  triggeredBy: string | null;
  triggeredAt: string | null;
  resumedAt: string | null;
  totalStopsCount: number;
}

interface AgiArchitectureSnapshot {
  project: {
    codeName: string;
    subtitle: string;
    mainObjective: string;
    creator: string;
    principle: string;
    chosenStrategy: 'A' | 'B';
    strategyA: string;
    strategyB: string;
    firstThreeDevelopments: Array<{
      order: number;
      title: string;
      summary: string;
    }>;
    honestyBoundaryNote: string;
  };
  safetyCore: AgiSafetyStopState;
  subsystems: AgiSubsystemDescriptor[];
  techArchitecture: Array<{
    layer: string;
    technologies: string;
    bilimoraStatus: string;
  }>;
  stages: Array<{
    stageNumber: number;
    title: string;
    description: string;
    status: 'active' | 'in_progress' | 'planned';
    progressPercent: number;
    keyArtifacts: string[];
  }>;
  criteria: Array<{
    id: string;
    criterion: string;
    evidenceSummary: string;
    measuredScore: number;
    verified: boolean;
  }>;
  liveShivaSummary: {
    cycleCount: number;
    currentGoal: string;
    currentHypothesis: string;
    lastEvaluation: string;
    memoriesCount: number;
  };
}

interface GravityStep {
  step: number;
  subsystem: string;
  title: string;
  detail: string;
}

interface GravityCycleResult {
  heightMeters: number;
  planetGravity: number;
  massKg: number;
  airDrag: boolean;
  predictedTimeSec: number;
  observedTimeSec: number;
  theoreticalTimeSec: number;
  predictionErrorSec: number;
  errorPercent: number;
  gravityEstimateAfter: number;
  hypothesisAdjusted: string;
  steps: GravityStep[];
  localPreviewOnly?: boolean;
}

interface AgiResearchSectionProps {
  currentUser: UserAccount | null;
  onOpenAuth: () => void;
  onNavigateShiva?: () => void;
}

const SUBSYSTEM_ICONS: Record<string, React.ComponentType<{ className?: string }>> = {
  neural_core: Brain,
  memory: Database,
  reasoning: Scale,
  world_model: Globe,
  planning: Compass,
  learning: TrendingUp,
  metacognition: Eye,
  safety_core: ShieldAlert,
};

function computeLocalGravityCyclePreview(
  params: {
    heightMeters: number;
    planetGravity: number;
    massKg: number;
    airDrag: boolean;
    predictedTimeSec: number;
  },
  tr: (ru: string, mn: string, en: string) => string
): GravityCycleResult {
  const h = Math.max(0.5, Math.min(250, params.heightMeters));
  const g = Math.max(0.5, Math.min(35, params.planetGravity));
  const massKg = Math.max(0.1, Math.min(100, params.massKg));
  const airDrag = params.airDrag;
  const theoreticalTimeSec = Math.sqrt((2 * h) / g);
  const dragFactor = airDrag ? 1 + Math.min(0.18, (0.012 * h) / Math.max(0.5, massKg)) : 1;
  const observedTimeSec = Math.max(0.05, Number((theoreticalTimeSec * dragFactor).toFixed(3)));
  const predictedTimeSec = Math.max(0.05, Number(params.predictedTimeSec.toFixed(3)));
  const predictionErrorSec = Number(Math.abs(observedTimeSec - predictedTimeSec).toFixed(3));
  const errorPercent = Number(((predictionErrorSec / Math.max(0.01, observedTimeSec)) * 100).toFixed(1));
  const gravityEstimateAfter = Number(((2 * h) / (observedTimeSec * observedTimeSec)).toFixed(2));
  const dragPct = ((dragFactor - 1) * 100).toFixed(1);
  const hypothesisAdjusted = airDrag
    ? tr(
        `Модель мира скорректирована: на высоте ${h} м сопротивление воздуха увеличивает время падения на ${dragPct}% (эффективное g ≈ ${gravityEstimateAfter} м/с²).`,
        `Ертөнцийн загвар засварлагдлаа: ${h} м өндрөөс агаарын эсэргүүцэл уналтын хугацааг ${dragPct}%-иар нэмэгдүүлж байна (үр ашигтай g ≈ ${gravityEstimateAfter} м/с²).`,
        `World model calibrated: at height ${h} m, air drag increases fall duration by ${dragPct}% (effective g ≈ ${gravityEstimateAfter} m/s²).`
      )
    : tr(
        `Подтверждена независимость времени свободного падения от массы m=${massKg} кг: t ≈ √(2h/g) = ${observedTimeSec} с (оценка g = ${gravityEstimateAfter} м/с²).`,
        `Чөлөөт уналтын хугацаа биетийн масс m=${massKg} кг-аас үл хамаарах нь батлагдлаа: t ≈ √(2h/g) = ${observedTimeSec} с (үнэлгээ g = ${gravityEstimateAfter} м/с²).`,
        `Confirmed mass independence of free-fall time for m=${massKg} kg: t ≈ √(2h/g) = ${observedTimeSec} s (estimated g = ${gravityEstimateAfter} m/s²).`
      );

  return {
    heightMeters: h,
    planetGravity: g,
    massKg,
    airDrag,
    predictedTimeSec,
    observedTimeSec,
    theoreticalTimeSec: Number(theoreticalTimeSec.toFixed(3)),
    predictionErrorSec,
    errorPercent,
    gravityEstimateAfter,
    hypothesisAdjusted,
    localPreviewOnly: true,
    steps: [
      {
        step: 1,
        subsystem: tr('Neural Core (Восприятие)', 'Neural Core (Хүлээн авалт)', 'Neural Core (Perception)'),
        title: tr('Восприятие падающего объекта в SHIVA', 'SHIVA орчинд унаж буй биетийг хүлээн авах', 'Perceiving the falling object in SHIVA'),
        detail: tr(
          `Зафиксирован сброс объекта (масса ${massKg} кг) с высоты ${h} м при среде g=${g} м/с²${airDrag ? ' с учётом сопротивления воздуха' : ' в вакуумной модели'}.`,
          `Орчны таталцал g=${g} м/с² нөхцөлд ${h} м өндрөөс (${massKg} кг масстай) биет унасныг бүртгэлээ${airDrag ? ' (агаарын эсэргүүцэлтэй)' : ' (вакуум загвараар)'}.`,
          `Observed object drop (mass ${massKg} kg) from ${h} m under g=${g} m/s²${airDrag ? ' with air drag' : ' in vacuum model'}.`
        ),
      },
      {
        step: 2,
        subsystem: tr('Memory (Память)', 'Memory (Ой санамж)', 'Memory'),
        title: tr('Запись начального положения объекта', 'Биетийн анхны байрлалыг хадгалах', 'Recording initial object state'),
        detail: tr(
          `Координата z₀ = ${h.toFixed(2)} м и состояние старта (v₀ = 0 м/с) сохранены в эпизодическую и пространственную память.`,
          `z₀ = ${h.toFixed(2)} м координат ба эхлэх төлөв (v₀ = 0 м/с) эпизодик болон орон зайн санамжид хадгалагдлаа.`,
          `Initial height z₀ = ${h.toFixed(2)} m and initial velocity (v₀ = 0 m/s) stored in episodic & spatial memory.`
        ),
      },
      {
        step: 3,
        subsystem: tr('Reasoning (Мышление)', 'Reasoning (Сэтгэлгээ)', 'Reasoning'),
        title: tr('Формирование гипотезы о гравитации', 'Таталцлын тухай таамаглал дэвшүүлэх', 'Formulating gravity hypothesis'),
        detail: tr(
          'Гипотеза: свободное падение описывается равноускоренным движением z(t) = h − ½·g·t².',
          'Таамаглал: чөлөөт уналт нь жигд хурдатгалт хөдөлгөөнөөр z(t) = h − ½·g·t² гэж тодорхойлогдоно.',
          'Hypothesis: free fall follows constant acceleration kinematics z(t) = h − ½·g·t².'
        ),
      },
      {
        step: 4,
        subsystem: tr('Planning + World Model (Прогноз)', 'Planning + World Model (Таамаг)', 'Planning + World Model (Forecast)'),
        title: tr('Предсказание момента приземления', 'Газарт хүрэх мөчийг урьдчилан таамаглах', 'Predicting touchdown instant'),
        detail: tr(
          `Прогнозное время касания грунта: t̂ = ${predictedTimeSec} с (теоретическая база ${theoreticalTimeSec.toFixed(3)} с).`,
          `Газарт хүрэх таамаг хугацаа: t̂ = ${predictedTimeSec} с (онолын суурь ${theoreticalTimeSec.toFixed(3)} с).`,
          `Predicted impact time: t̂ = ${predictedTimeSec} s (theoretical baseline ${theoreticalTimeSec.toFixed(3)} s).`
        ),
      },
      {
        step: 5,
        subsystem: tr('World Model (Наблюдение)', 'World Model (Ажиглалт)', 'World Model (Observation)'),
        title: tr('Наблюдение реального физического результата', 'Бодит физик үр дүнг ажиглах', 'Observing physical outcome'),
        detail: tr(
          `Датчики SHIVA зафиксировали фактическое приземление за t_obs = ${observedTimeSec} с.`,
          `SHIVA мэдрэгч бодит газардсан хугацааг t_obs = ${observedTimeSec} с гэж бүртгэлээ.`,
          `SHIVA sensors measured actual impact at t_obs = ${observedTimeSec} s.`
        ),
      },
      {
        step: 6,
        subsystem: tr('Metacognition (Сравнение)', 'Metacognition (Харьцуулалт)', 'Metacognition (Comparison)'),
        title: tr('Сравнение прогноза с реальностью', 'Таамгийг бодит байдалтай харьцуулах', 'Comparing prediction vs reality'),
        detail: tr(
          `Расхождение Δt = ${predictionErrorSec} с (${errorPercent}%). Оценка собственной точности обновлена.`,
          `Зөрүү Δt = ${predictionErrorSec} с (${errorPercent}%). Өөрийн нарийвчлалын үнэлгээ шинэчлэгдлээ.`,
          `Discrepancy Δt = ${predictionErrorSec} s (${errorPercent}%). Self-accuracy score updated.`
        ),
      },
      {
        step: 7,
        subsystem: tr('Learning (Коррекция)', 'Learning (Засвар)', 'Learning (Calibration)'),
        title: tr('Коррекция внутренней модели мира', 'Дотоод ертөнцийн загварыг засварлах', 'Calibrating internal world model'),
        detail: hypothesisAdjusted,
      },
    ],
  };
}

export const AgiResearchSection: React.FC<AgiResearchSectionProps> = ({
  currentUser,
  onOpenAuth,
  onNavigateShiva,
}) => {
  const { lang, tr } = useLanguage();
  const [snapshot, setSnapshot] = useState<AgiArchitectureSnapshot | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedSubsystemId, setSelectedSubsystemId] = useState<string>('neural_core');
  const [activeTab, setActiveTab] = useState<'architecture' | 'cycle' | 'stages' | 'criteria'>('architecture');

  // Safety Core Kill Switch state
  const [killReasonInput, setKillReasonInput] = useState('');
  const [togglingKillSwitch, setTogglingKillSwitch] = useState(false);
  const [safetyActionError, setSafetyActionError] = useState('');

  // 7-Step Gravity Cycle simulator state
  const [heightMeters, setHeightMeters] = useState<number>(20);
  const [planetGravity, setPlanetGravity] = useState<number>(9.81);
  const [massKg, setMassKg] = useState<number>(2.5);
  const [airDrag, setAirDrag] = useState<boolean>(false);
  const [predictedTimeInput, setPredictedTimeInput] = useState<number>(2.02);
  const [runningGravity, setRunningGravity] = useState<boolean>(false);
  const [gravityResult, setGravityResult] = useState<GravityCycleResult | null>(null);
  const [gravityError, setGravityError] = useState<string>('');
  const [dropProgress, setDropProgress] = useState<number>(0); // 0 -> 1 animation
  const [elapsedAnimSec, setElapsedAnimSec] = useState<number>(0);
  const animFrameRef = useRef<number | null>(null);

  const loadSnapshot = useCallback(async () => {
    try {
      const data = await apiFetch<AgiArchitectureSnapshot>('/api/agi/architecture');
      setSnapshot(data);
    } catch {
      // Keep previous snapshot on transient failure
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadSnapshot();
  }, [loadSnapshot, currentUser?.email]);

  useEffect(() => {
    return () => {
      if (animFrameRef.current !== null) {
        cancelAnimationFrame(animFrameRef.current);
      }
    };
  }, []);

  const selectedSubsystem = useMemo(() => {
    if (!snapshot) return null;
    return (
      snapshot.subsystems.find((s) => s.id === selectedSubsystemId) || snapshot.subsystems[0] || null
    );
  }, [snapshot, selectedSubsystemId]);

  const animateDrop = (durationSec: number) => {
    if (animFrameRef.current !== null) {
      cancelAnimationFrame(animFrameRef.current);
    }
    const visualMs = Math.max(700, Math.min(2400, durationSec * 650));
    const startedAt = performance.now();
    const tick = (now: number) => {
      const tNorm = Math.min(1, (now - startedAt) / visualMs);
      // Free-fall displacement z ~ 1 - (1 - t)^2 -> quadratic y = t^2
      setDropProgress(tNorm * tNorm);
      setElapsedAnimSec(Number((durationSec * tNorm).toFixed(2)));
      if (tNorm < 1) {
        animFrameRef.current = requestAnimationFrame(tick);
      } else {
        animFrameRef.current = null;
      }
    };
    animFrameRef.current = requestAnimationFrame(tick);
  };

  const handleRunGravityCycle = async () => {
    if (runningGravity) return;
    setRunningGravity(true);
    setGravityError('');

    if (!currentUser) {
      const preview = computeLocalGravityCyclePreview(
        {
          heightMeters,
          planetGravity,
          massKg,
          airDrag,
          predictedTimeSec: predictedTimeInput,
        },
        tr
      );
      setGravityResult(preview);
      animateDrop(preview.observedTimeSec);
      setRunningGravity(false);
      return;
    }

    try {
      const data = await apiFetch<{
        ok: boolean;
        gravityCycle: GravityCycleResult;
        architecture: AgiArchitectureSnapshot;
      }>('/api/agi/gravity-cycle', {
        method: 'POST',
        body: {
          heightMeters,
          planetGravity,
          massKg,
          airDrag,
          predictedTimeSec: predictedTimeInput,
        },
      });
      setGravityResult(data.gravityCycle);
      if (data.architecture) {
        setSnapshot(data.architecture);
      }
      animateDrop(data.gravityCycle.observedTimeSec);
    } catch (err) {
      if (err instanceof ApiClientError && err.status === 401) {
        const preview = computeLocalGravityCyclePreview(
          {
            heightMeters,
            planetGravity,
            massKg,
            airDrag,
            predictedTimeSec: predictedTimeInput,
          },
          tr
        );
        setGravityResult(preview);
        animateDrop(preview.observedTimeSec);
      } else {
        setGravityError(err instanceof Error ? err.message : tr('Не удалось выполнить цикл SHIVA.', 'SHIVA мөчлөгийг гүйцэтгэж чадсангүй.', 'Failed to run SHIVA cycle.'));
      }
    } finally {
      setRunningGravity(false);
    }
  };

  const handleToggleSafetyStop = async () => {
    if (!snapshot || togglingKillSwitch) return;
    setTogglingKillSwitch(true);
    setSafetyActionError('');
    const nextActive = !snapshot.safetyCore.emergencyStopActive;
    try {
      const res = await apiFetch<{ safetyCore: AgiSafetyStopState }>('/api/agi/safety-stop', {
        method: 'POST',
        body: {
          active: nextActive,
          reason:
            killReasonInput.trim() ||
            (nextActive
              ? tr('Оперативная остановка выполнения ИИ администратором Safety Core', 'Safety Core админ хиймэл оюуны гүйцэтгэлийг яаралтай зогсоов', 'Emergency AI execution halt by Safety Core admin')
              : tr('Возобновление штатного режима администратором', 'Админ хэвийн горимыг сэргээв', 'Normal operation resumed by admin')),
        },
      });
      setSnapshot((prev) =>
        prev
          ? {
              ...prev,
              safetyCore: res.safetyCore,
            }
          : prev
      );
      await loadSnapshot();
    } catch (err) {
      setSafetyActionError(
        err instanceof Error
          ? err.message
          : tr('Требуются права администратора для управления Safety Core.', 'Safety Core-ийг удирдахад админ эрх шаардлагатай.', 'Administrator privileges required to control Safety Core.')
      );
    } finally {
      setTogglingKillSwitch(false);
    }
  };

  const safetyActive = Boolean(snapshot?.safetyCore.emergencyStopActive);

  return (
    <section
      id="agi-architecture"
      className="py-16 md:py-24 border-t border-[#E2E8F0] dark:border-[#262A33] bg-[#FFFFFF] dark:bg-[#0B0C0E] transition-colors"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
        {/* Header & Research Charter */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-7 space-y-4">
            <div className="text-xs font-mono uppercase tracking-wider text-[#1D4ED8] dark:text-[#60A5FA]">
              {snapshot?.project.codeName || 'BILIMORA AGI'} · {snapshot?.project.subtitle || 'Artificial General Intelligence Research Initiative'}
            </div>
            <h2 className="font-serif text-3xl md:text-4xl font-bold tracking-tight text-[#0F172A] dark:text-[#F4F1EA]">
              {tr(
                'Когнитивная архитектура и путь к научному интеллекту',
                'Танин мэдэхүйн архитектур ба шинжлэх ухааны оюун ухааны зам',
                'Cognitive Architecture & Path to Scientific Intelligence'
              )}
            </h2>
            <p className="text-base text-[#475569] dark:text-[#B8B3A8] leading-relaxed max-w-2xl">
              {snapshot?.project.mainObjective ||
                tr(
                  'Разработать экспериментальную когнитивную архитектуру, способную к обучению, рассуждению и адаптации.',
                  'Суралцах, сэтгэн бодох, дасан зохицох чадвартай туршилтын танин мэдэхүйн архитектур бүтээх.',
                  'Develop an experimental cognitive architecture capable of learning, reasoning, and adaptation.'
                )}
            </p>
            <div className="pt-2 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs font-mono text-[#0F172A] dark:text-[#F4F1EA]">
              <span>
                {tr('Принцип:', 'Зарчим:', 'Principle:')} {snapshot?.project.principle || 'Human First. AI Second. Humanity Above All.'}
              </span>
              <span className="text-[#64748B] dark:text-[#848077]">·</span>
              <span>
                {tr(
                  'Стратегия: Подход Б (модульная когнитивная система + собственное ядро)',
                  'Стратеги: Б арга (модуль танин мэдэхүйн систем + өөрийн цөм)',
                  'Strategy: Approach B (modular cognitive system + custom core)'
                )}
              </span>
            </div>
          </div>

          {/* Safety Core Status & Kill Switch Card */}
          <div
            className={`lg:col-span-5 rounded-xl border p-5 space-y-4 ${
              safetyActive
                ? 'border-rose-300 dark:border-rose-800 bg-rose-50/70 dark:bg-rose-950/25'
                : 'border-[#E2E8F0] dark:border-[#262A33] bg-[#F8FAFC] dark:bg-[#121418]'
            }`}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="space-y-1">
                <div className="flex items-center gap-2 text-xs font-mono uppercase tracking-wider text-[#0F172A] dark:text-[#F4F1EA]">
                  <ShieldAlert
                    className={`w-4 h-4 ${safetyActive ? 'text-rose-600' : 'text-[#1D4ED8] dark:text-[#60A5FA]'}`}
                  />
                  <span>{tr('8. Safety Core · Контур остановки', '8. Safety Core · Зогсоох хүрээ', '8. Safety Core · Shutdown Circuit')}</span>
                </div>
                <div className="text-sm font-bold text-[#0F172A] dark:text-[#F4F1EA]">
                  {safetyActive
                    ? tr('Аварийная остановка (Kill Switch) активна', 'Яаралтай зогсолт (Kill Switch) идэвхтэй', 'Emergency Stop (Kill Switch) active')
                    : tr('Штатный режим под контролем ограничений', 'Хязгаарлалтын хяналтан дорх хэвийн горим', 'Nominal mode under safety guardrails')}
                </div>
              </div>
              <span
                className={`font-mono text-[11px] font-semibold px-2.5 py-1 rounded border ${
                  safetyActive
                    ? 'border-rose-300 dark:border-rose-700 bg-white dark:bg-[#0B0C0E] text-rose-700 dark:text-rose-400'
                    : 'border-emerald-300 dark:border-emerald-800 bg-white dark:bg-[#0B0C0E] text-emerald-700 dark:text-emerald-400'
                }`}
              >
                {safetyActive ? 'HALTED' : 'ACTIVE'}
              </span>
            </div>

            <p className="text-xs text-[#475569] dark:text-[#B8B3A8] leading-relaxed">
              {snapshot?.safetyCore.reason ||
                tr(
                  'Safety Core контролирует доступ, очистку персональных данных и обеспечивает немедленную остановку выполнения ИИ-действий.',
                  'Safety Core нь хандалт, хувийн өгөгдөл цэвэрлэлтийг хянаж, AI үйлдлийг нэн даруй зогсоох баталгааг хангана.',
                  'Safety Core enforces access controls, PII scrubbing, and an immediate kill switch for AI execution.'
                )}
            </p>

            {currentUser?.role === 'admin' ? (
              <div className="space-y-2.5 pt-2 border-t border-[#E2E8F0] dark:border-[#262A33]">
                <input
                  type="text"
                  value={killReasonInput}
                  onChange={(e) => setKillReasonInput(e.target.value)}
                  placeholder={tr('Причина переключения режима Safety Core...', 'Safety Core горимыг солих шалтгаан...', 'Reason for Safety Core toggle...')}
                  className="w-full px-3 py-2 rounded-lg bg-white dark:bg-[#0B0C0E] border border-[#E2E8F0] dark:border-[#262A33] text-xs text-[#0F172A] dark:text-[#F4F1EA] placeholder-[#94A3B8] focus:outline-none focus:border-[#1D4ED8]"
                />
                <button
                  type="button"
                  onClick={handleToggleSafetyStop}
                  disabled={togglingKillSwitch}
                  className={`w-full py-2.5 px-4 rounded-lg text-xs font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:opacity-50 ${
                    safetyActive
                      ? 'bg-emerald-600 hover:bg-emerald-700 text-white'
                      : 'bg-rose-600 hover:bg-rose-700 text-white'
                  }`}
                >
                  <Power className="w-3.5 h-3.5" />
                  <span>
                    {togglingKillSwitch
                      ? tr('Применение...', 'Хэрэгжүүлж байна...', 'Applying...')
                      : safetyActive
                      ? tr('Снять блокировку и возобновить ИИ', 'Түгжээг тайлж AI-г үргэлжлүүлэх', 'Clear lock & resume AI')
                      : tr('Активировать аварийную остановку ИИ (Kill Switch)', 'Яаралтай зогсолтыг идэвхжүүлэх (Kill Switch)', 'Activate Emergency AI Halt (Kill Switch)')}
                  </span>
                </button>
                {safetyActionError && (
                  <p className="text-[11px] text-rose-600 dark:text-rose-400">{safetyActionError}</p>
                )}
              </div>
            ) : (
              <div className="pt-2 border-t border-[#E2E8F0] dark:border-[#262A33] text-[11px] text-[#64748B] dark:text-[#848077]">
                {tr(
                  'Управление аварийной остановкой доступно администратору Safety Core (Амаржаргал). Физические и аналитические симуляторы при этом остаются безопасными.',
                  'Яаралтай зогсолтын удирдлага Safety Core админд (Амаржаргал) нээлттэй. Физик ба шинжилгээний симуляторууд аюулгүй хэвээр үлдэнэ.',
                  'Emergency stop control is restricted to the Safety Core administrator (Amarjargal). Physics and analytical simulators remain safe at all times.'
                )}
              </div>
            )}
          </div>
        </div>

        {/* Strategy Comparison + First 3 Developments */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-6 rounded-xl border border-[#E2E8F0] dark:border-[#262A33] bg-[#F8FAFC] dark:bg-[#121418] p-5 space-y-4">
            <div className="text-xs font-mono uppercase tracking-wider text-[#64748B] dark:text-[#848077]">
              {tr('Выбор исследовательской стратегии (А vs Б)', 'Судалгааны стратеги сонголт (А ба Б)', 'Research Strategy Selection (A vs B)')}
            </div>
            <div className="space-y-3">
              <div className="p-3.5 rounded-lg border border-[#E2E8F0] dark:border-[#262A33] bg-white dark:bg-[#0B0C0E] text-xs text-[#475569] dark:text-[#B8B3A8]">
                <div className="font-semibold text-[#0F172A] dark:text-[#F4F1EA] mb-1">
                  {tr('Вариант А · Монолитная модель с нуля', 'Хувилбар А · Тэгээс бүтээсэн монолит загвар', 'Option A · Monolithic Foundation Model from Scratch')}
                </div>
                {snapshot?.project.strategyA ||
                  tr(
                    'Создать собственную фундаментальную модель с нуля, обучать её на больших массивах данных и развивать собственную архитектуру.',
                    'Өөрийн суурь загварыг тэгээс бүтээж, их хэмжээний өгөгдөл дээр сургаж бие даасан архитектураа хөгжүүлэх.',
                    'Build a custom foundation model from scratch, train on massive datasets, and iterate on an independent architecture.'
                  )}
              </div>
              <div className="p-3.5 rounded-lg border border-[#1D4ED8]/40 dark:border-[#3B82F6]/40 bg-white dark:bg-[#0B0C0E] text-xs text-[#0F172A] dark:text-[#F4F1EA]">
                <div className="flex items-center justify-between font-semibold mb-1">
                  <span>{tr('Вариант Б · Модульная когнитивная архитектура', 'Хувилбар Б · Модуль танин мэдэхүйн архитектур', 'Option B · Modular Cognitive Architecture')}</span>
                  <span className="font-mono text-[11px] text-[#1D4ED8] dark:text-[#60A5FA]">
                    {tr('ВЫБРАННАЯ СТРАТЕГИЯ', 'СОНГОГДСОН СТРАТЕГИ', 'CHOSEN STRATEGY')}
                  </span>
                </div>
                <span className="text-[#475569] dark:text-[#B8B3A8]">
                  {snapshot?.project.strategyB ||
                    tr(
                      'Создать модульную когнитивную систему поверх существующих моделей, постепенно разрабатывать собственные компоненты и исследовать новые архитектуры, не отказываясь от исследований собственного нейросетевого ядра.',
                      'Одоо байгаа загварууд дээр суурилан модуль танин мэдэхүйн систем бүтээж, өөрийн бүрэлдэхүүн хэсгүүдийг аажмаар хөгжүүлж, өөрийн нейро цөмийн судалгааг үргэлжлүүлэх.',
                      'Build a modular cognitive system atop existing models while incrementally developing proprietary components and researching new neural core architectures.'
                    )}
                </span>
              </div>
            </div>
          </div>

          <div className="lg:col-span-6 rounded-xl border border-[#E2E8F0] dark:border-[#262A33] bg-[#F8FAFC] dark:bg-[#121418] p-5 space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-mono uppercase tracking-wider text-[#64748B] dark:text-[#848077]">
                {tr('Первые три приоритетные разработки', 'Эхний гурван тэргүүлэх хөгжүүлэлт', 'First Three Priority Developments')}
              </span>
              {onNavigateShiva && (
                <button
                  type="button"
                  onClick={onNavigateShiva}
                  className="text-xs font-semibold text-[#1D4ED8] dark:text-[#60A5FA] hover:underline cursor-pointer"
                >
                  {tr('Открыть 3D-среду SHIVA →', 'SHIVA 3D орчныг нээх →', 'Open SHIVA 3D World →')}
                </button>
              )}
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {(snapshot?.project.firstThreeDevelopments || [
                {
                  order: 1,
                  title: 'Cognitive Core',
                  summary: tr('Когнитивное ядро планирования, целеполагания и Safety Core.', 'Төлөвлөлт, зорилго тодорхойлолт ба Safety Core-ийн танин мэдэхүйн цөм.', 'Cognitive core for planning, goal setting, and Safety Core.'),
                },
                {
                  order: 2,
                  title: 'Memory & Reasoning Engine',
                  summary: tr('5-системная память, Knowledge Decay и проверка гипотез.', '5-системийн санамж, Knowledge Decay ба таамаглал шалгалт.', '5-system memory, Knowledge Decay, and hypothesis testing.'),
                },
                {
                  order: 3,
                  title: 'SHIVA Physical World',
                  summary: tr('Физически согласованная 3D-среда для обучения через взаимодействие.', 'Харилцан үйлчлэлээр суралцах физикт нийцсэн 3D орчин.', 'Physically consistent 3D environment for interactive learning.'),
                },
              ]).map((dev) => (
                <div
                  key={dev.order}
                  className="p-3.5 rounded-lg border border-[#E2E8F0] dark:border-[#262A33] bg-white dark:bg-[#0B0C0E] flex flex-col justify-between gap-2"
                >
                  <div>
                    <div className="font-mono text-[11px] text-[#1D4ED8] dark:text-[#60A5FA] mb-1">
                      0{dev.order}
                    </div>
                    <div className="text-sm font-bold text-[#0F172A] dark:text-[#F4F1EA]">
                      {dev.title}
                    </div>
                  </div>
                  <p className="text-xs text-[#475569] dark:text-[#B8B3A8] leading-relaxed">
                    {dev.summary}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="border-b border-[#E2E8F0] dark:border-[#262A33] flex flex-wrap gap-6">
          {[
            { id: 'architecture', label: tr('8 подсистем и стек технологий', '8 дэд систем ба технологийн стек', '8 Subsystems & Tech Stack') },
            { id: 'cycle', label: tr('7-шаговый цикл обучения в SHIVA', 'SHIVA дахь 7 алхамт суралцах мөчлөг', '7-Step Learning Cycle in SHIVA') },
            { id: 'stages', label: tr('6 этапов развития BILIMORA AGI', 'BILIMORA AGI-ийн хөгжлийн 6 үе шат', '6 BILIMORA AGI Development Stages') },
            { id: 'criteria', label: tr('7 проверяемых критериев AGI', 'AGI-ийн шалгагдах 7 шалгуур', '7 Verifiable AGI Criteria') },
          ].map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id as any)}
                className={`pb-3 text-sm font-semibold border-b-2 transition-colors cursor-pointer ${
                  active
                    ? 'border-[#1D4ED8] dark:border-[#3B82F6] text-[#0F172A] dark:text-[#F4F1EA]'
                    : 'border-transparent text-[#64748B] dark:text-[#848077] hover:text-[#0F172A] dark:hover:text-[#F4F1EA]'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        {loading && !snapshot ? (
          <div className="py-12 text-center text-sm text-[#64748B] dark:text-[#848077]">
            {tr('Загрузка архитектуры BILIMORA AGI...', 'BILIMORA AGI архитектурыг ачаалж байна...', 'Loading BILIMORA AGI architecture...')}
          </div>
        ) : activeTab === 'architecture' && snapshot ? (
          <div className="space-y-10">
            {/* 8 Subsystems Explorer */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-3">
                {snapshot.subsystems.map((sub) => {
                  const Icon = SUBSYSTEM_ICONS[sub.id] || Layers;
                  const isSelected = selectedSubsystem?.id === sub.id;
                  return (
                    <button
                      key={sub.id}
                      type="button"
                      onClick={() => setSelectedSubsystemId(sub.id)}
                      className={`text-left p-4 rounded-xl border transition-all cursor-pointer ${
                        isSelected
                          ? 'border-[#1D4ED8] dark:border-[#3B82F6] bg-[#F8FAFC] dark:bg-[#121418]'
                          : 'border-[#E2E8F0] dark:border-[#262A33] bg-white dark:bg-[#0B0C0E] hover:border-[#94A3B8] dark:hover:border-[#475569]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 mb-2">
                        <div className="flex items-center gap-2">
                          <Icon className="w-4 h-4 text-[#1D4ED8] dark:text-[#60A5FA]" />
                          <span className="font-mono text-[11px] text-[#64748B] dark:text-[#848077]">
                            0{sub.order}
                          </span>
                        </div>
                        <span className="font-mono text-[11px] tabular-nums text-[#0F172A] dark:text-[#F4F1EA]">
                          {sub.readinessScore}%
                        </span>
                      </div>
                      <div className="text-sm font-bold text-[#0F172A] dark:text-[#F4F1EA]">
                        {lang === 'en' ? sub.title : `${sub.title} — ${sub.ruTitle}`}
                      </div>
                      <p className="mt-1 text-xs text-[#475569] dark:text-[#B8B3A8] line-clamp-2">
                        {sub.role}
                      </p>
                    </button>
                  );
                })}
              </div>

              {/* Detail Pane */}
              {selectedSubsystem && (
                <div className="lg:col-span-5 rounded-xl border border-[#E2E8F0] dark:border-[#262A33] bg-[#F8FAFC] dark:bg-[#121418] p-6 space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-xs text-[#1D4ED8] dark:text-[#60A5FA]">
                      {tr('ПОДСИСТЕМА', 'ДЭД СИСТЕМ', 'SUBSYSTEM')} 0{selectedSubsystem.order} / 08
                    </span>
                    <span className="font-mono text-xs font-semibold text-[#0F172A] dark:text-[#F4F1EA]">
                      {tr('Статус:', 'Төлөв:', 'Status:')}{' '}
                      {selectedSubsystem.status === 'halted'
                        ? tr('ОСТАНОВЛЕНО (SAFETY STOP)', 'ЗОГСООСОН (SAFETY STOP)', 'HALTED (SAFETY STOP)')
                        : selectedSubsystem.status === 'operational'
                        ? tr('РАБОТАЕТ', 'АЖИЛЛАЖ БАЙНА', 'OPERATIONAL')
                        : tr('ЭКСПЕРИМЕНТ', 'ТУРШИЛТ', 'EXPERIMENTAL')}
                    </span>
                  </div>
                  <h3 className="font-serif text-2xl font-bold text-[#0F172A] dark:text-[#F4F1EA]">
                    {lang === 'en' ? selectedSubsystem.title : `${selectedSubsystem.title} (${selectedSubsystem.ruTitle})`}
                  </h3>
                  <p className="text-sm text-[#475569] dark:text-[#B8B3A8] leading-relaxed">
                    {selectedSubsystem.role}
                  </p>
                  <div className="space-y-2 pt-2 border-t border-[#E2E8F0] dark:border-[#262A33]">
                    <div className="text-xs font-mono uppercase tracking-wider text-[#64748B] dark:text-[#848077]">
                      {tr('Связанные модули в системе', 'Систем дэх холбоотой модулиуд', 'Linked system modules')}
                    </div>
                    <ul className="space-y-1.5 text-xs font-mono text-[#0F172A] dark:text-[#F4F1EA]">
                      {selectedSubsystem.implementationModules.map((mod) => (
                        <li key={mod} className="flex items-center gap-2">
                          <span className="text-[#1D4ED8] dark:text-[#60A5FA]">→</span>
                          <span>{mod}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              )}
            </div>

            {/* Tech Architecture Matrix Table */}
            <div className="rounded-xl border border-[#E2E8F0] dark:border-[#262A33] overflow-hidden">
              <div className="px-5 py-3.5 bg-[#F8FAFC] dark:bg-[#121418] border-b border-[#E2E8F0] dark:border-[#262A33] flex items-center justify-between">
                <span className="text-sm font-bold text-[#0F172A] dark:text-[#F4F1EA]">
                  {tr('Технологическая архитектура по уровням', 'Түвшин бүрийн технологийн архитектур', 'Layered Technology Architecture')}
                </span>
                <span className="text-xs font-mono text-[#64748B] dark:text-[#848077]">
                  {tr('7 уровней · Подход Б', '7 түвшин · Б арга', '7 Layers · Approach B')}
                </span>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-[#E2E8F0] dark:border-[#262A33] text-[#64748B] dark:text-[#848077] font-mono">
                      <th className="py-3 px-4 font-semibold">{tr('Уровень', 'Түвшин', 'Layer')}</th>
                      <th className="py-3 px-4 font-semibold">{tr('Технологии и методы', 'Технологи ба аргачлал', 'Technologies & Methods')}</th>
                      <th className="py-3 px-4 font-semibold">{tr('Реализация в Bilimora', 'Bilimora дахь хэрэгжүүлэлт', 'Implementation in Bilimora')}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E2E8F0] dark:divide-[#262A33]">
                    {snapshot.techArchitecture.map((row) => (
                      <tr key={row.layer} className="bg-white dark:bg-[#0B0C0E]">
                        <td className="py-3 px-4 font-bold text-[#0F172A] dark:text-[#F4F1EA] whitespace-nowrap">
                          {row.layer}
                        </td>
                        <td className="py-3 px-4 text-[#475569] dark:text-[#B8B3A8]">
                          {row.technologies}
                        </td>
                        <td className="py-3 px-4 text-[#0F172A] dark:text-[#F4F1EA]">
                          {row.bilimoraStatus}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        ) : activeTab === 'cycle' ? (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Interactive Falling Object Gravity Lab */}
            <div className="lg:col-span-5 rounded-xl border border-[#E2E8F0] dark:border-[#262A33] bg-[#F8FAFC] dark:bg-[#121418] p-5 space-y-4">
              <div className="space-y-1">
                <div className="text-xs font-mono uppercase tracking-wider text-[#1D4ED8] dark:text-[#60A5FA]">
                  {tr('Живой эксперимент SHIVA · Падающий предмет', 'SHIVA амьд туршилт · Унаж буй биет', 'Live SHIVA Experiment · Falling Object')}
                </div>
                <h3 className="font-serif text-xl font-bold text-[#0F172A] dark:text-[#F4F1EA]">
                  {tr('Цикл обучения через взаимодействие (7 шагов)', 'Харилцан үйлчлэлээр суралцах мөчлөг (7 алхам)', 'Interactive Learning Cycle (7 Steps)')}
                </h3>
              </div>

              {/* SVG Free-Fall Trajectory Box */}
              <div className="rounded-lg border border-[#E2E8F0] dark:border-[#262A33] bg-white dark:bg-[#0B0C0E] p-3">
                <div className="flex items-center justify-between text-[11px] font-mono text-[#64748B] dark:text-[#848077] mb-2">
                  <span>z₀ = {heightMeters.toFixed(1)} {tr('м', 'м', 'm')}</span>
                  <span>t = {elapsedAnimSec.toFixed(2)} {tr('с', 'с', 's')}</span>
                  <span>g = {planetGravity.toFixed(2)} {tr('м/с²', 'м/с²', 'm/s²')}</span>
                </div>
                <svg viewBox="0 0 300 140" className="w-full h-36">
                  {/* Sky / vertical scale */}
                  <line x1="40" y1="16" x2="40" y2="122" stroke="#CBD5E1" strokeWidth="1" strokeDasharray="3 3" />
                  <text x="8" y="22" fontSize="10" fill="#64748B" fontFamily="monospace">
                    {heightMeters}{tr('м', 'м', 'm')}
                  </text>
                  <text x="8" y="122" fontSize="10" fill="#64748B" fontFamily="monospace">
                    0{tr('м', 'м', 'm')}
                  </text>
                  {/* Ground line */}
                  <line x1="28" y1="122" x2="280" y2="122" stroke="#0F172A" strokeWidth="2" className="dark:stroke-[#F4F1EA]" />
                  {/* Predicted marker & falling mass */}
                  <circle
                    cx="155"
                    cy={22 + dropProgress * 92}
                    r={Math.max(7, Math.min(13, 6 + massKg * 0.7))}
                    fill="#1D4ED8"
                  />
                  <line
                    x1="155"
                    y1="22"
                    x2="155"
                    y2={22 + dropProgress * 92}
                    stroke="#93C5FD"
                    strokeWidth="1.5"
                    strokeDasharray="3 2"
                  />
                  <text x="180" y="72" fontSize="11" fill="#475569" fontFamily="monospace">
                    z(t) = h − ½·g·t²
                  </text>
                </svg>
              </div>

              <div className="space-y-3 text-xs">
                <div>
                  <div className="flex justify-between mb-1">
                    <span className="font-medium text-[#0F172A] dark:text-[#F4F1EA]">
                      {tr('Высота сброса h', 'Унагах өндөр h', 'Drop height h')}
                    </span>
                    <span className="font-mono">{heightMeters} {tr('м', 'м', 'm')}</span>
                  </div>
                  <input
                    type="range"
                    min={2}
                    max={100}
                    step={1}
                    value={heightMeters}
                    onChange={(e) => setHeightMeters(Number(e.target.value))}
                    className="w-full accent-[#1D4ED8]"
                  />
                </div>

                <div>
                  <div className="flex justify-between mb-1">
                    <span className="font-medium text-[#0F172A] dark:text-[#F4F1EA]">
                      {tr('Гравитация среды g', 'Орчны таталцал g', 'Environment gravity g')}
                    </span>
                    <span className="font-mono">{planetGravity} {tr('м/с²', 'м/с²', 'm/s²')}</span>
                  </div>
                  <div className="flex gap-1.5 mb-1.5">
                    {[
                      { label: tr('Земля (9.81)', 'Дэлхий (9.81)', 'Earth (9.81)'), val: 9.81 },
                      { label: tr('Марс (3.72)', 'Ангараг (3.72)', 'Mars (3.72)'), val: 3.72 },
                      { label: tr('Луна (1.62)', 'Сар (1.62)', 'Moon (1.62)'), val: 1.62 },
                    ].map((preset) => (
                      <button
                        key={preset.label}
                        type="button"
                        onClick={() => setPlanetGravity(preset.val)}
                        className={`px-2 py-1 rounded border text-[11px] font-mono cursor-pointer ${
                          Math.abs(planetGravity - preset.val) < 0.05
                            ? 'border-[#1D4ED8] bg-[#1D4ED8] text-white'
                            : 'border-[#E2E8F0] dark:border-[#262A33] bg-white dark:bg-[#0B0C0E] text-[#475569] dark:text-[#B8B3A8]'
                        }`}
                      >
                        {preset.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block font-medium text-[#0F172A] dark:text-[#F4F1EA] mb-1">
                      {tr('Масса тела m (кг)', 'Биетийн масс m (кг)', 'Object mass m (kg)')}
                    </label>
                    <input
                      type="number"
                      min={0.5}
                      max={50}
                      step={0.5}
                      value={massKg}
                      onChange={(e) => setMassKg(Math.max(0.5, Number(e.target.value) || 1))}
                      className="w-full px-3 py-1.5 rounded-lg bg-white dark:bg-[#0B0C0E] border border-[#E2E8F0] dark:border-[#262A33] font-mono"
                    />
                  </div>
                  <div>
                    <label className="block font-medium text-[#0F172A] dark:text-[#F4F1EA] mb-1">
                      {tr('Ваш прогноз времени t̂ (с)', 'Таны таамаг хугацаа t̂ (с)', 'Your time forecast t̂ (s)')}
                    </label>
                    <input
                      type="number"
                      min={0.1}
                      max={60}
                      step={0.05}
                      value={predictedTimeInput}
                      onChange={(e) => setPredictedTimeInput(Math.max(0.1, Number(e.target.value) || 1))}
                      className="w-full px-3 py-1.5 rounded-lg bg-white dark:bg-[#0B0C0E] border border-[#E2E8F0] dark:border-[#262A33] font-mono"
                    />
                  </div>
                </div>

                <label className="flex items-center gap-2 cursor-pointer select-none text-[#475569] dark:text-[#B8B3A8]">
                  <input
                    type="checkbox"
                    checked={airDrag}
                    onChange={(e) => setAirDrag(e.target.checked)}
                    className="accent-[#1D4ED8]"
                  />
                  <span>{tr('Включить сопротивление воздуха (нелинейная поправка)', 'Агаарын эсэргүүцэл нэмэх (шугаман бус засвар)', 'Enable air drag (nonlinear correction)')}</span>
                </label>

                <div className="flex gap-2 pt-1">
                  <button
                    type="button"
                    onClick={handleRunGravityCycle}
                    disabled={runningGravity}
                    className="flex-1 py-2.5 px-4 rounded-lg bg-[#1D4ED8] hover:bg-[#1E40AF] text-white font-semibold flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
                  >
                    <Play className="w-3.5 h-3.5" />
                    <span>
                      {runningGravity
                        ? tr('Симуляция...', 'Симуляци хийж байна...', 'Simulating...')
                        : tr('Запустить 7-шаговый цикл', '7 алхамт мөчлөгийг эхлүүлэх', 'Run 7-step cycle')}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setDropProgress(0);
                      setElapsedAnimSec(0);
                    }}
                    aria-label={tr('Сбросить анимацию', 'Анимэйшн тэглэх', 'Reset animation')}
                    className="px-3 py-2.5 rounded-lg border border-[#E2E8F0] dark:border-[#262A33] bg-white dark:bg-[#0B0C0E] text-[#475569] dark:text-[#B8B3A8] cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                  </button>
                </div>

                {!currentUser && (
                  <p className="text-[11px] text-[#64748B] dark:text-[#848077]">
                    {tr('Сейчас работает локальный предпросмотр.', 'Одоо дотоод урьдчилсан харалт ажиллаж байна.', 'Running local preview right now.')}{' '}
                    <button
                      type="button"
                      onClick={onOpenAuth}
                      className="text-[#1D4ED8] dark:text-[#60A5FA] underline cursor-pointer"
                    >
                      {tr('Войдите в аккаунт', 'Бүртгэлээр нэвтэрнэ үү', 'Sign in')}
                    </button>
                    {tr(
                      ', чтобы сохранять корректировки в долговременную модель мира SHIVA.',
                      ' — SHIVA-ийн урт хугацааны ертөнцийн загварт засвараа хадгална уу.',
                      ' to save model corrections to SHIVA persistent world memory.'
                    )}
                  </p>
                )}

                {gravityError && <p className="text-[11px] text-rose-600">{gravityError}</p>}
              </div>
            </div>

            {/* 7-Step Cognitive Output Trace */}
            <div className="lg:col-span-7 space-y-4">
              {gravityResult ? (
                <div className="rounded-xl border border-[#E2E8F0] dark:border-[#262A33] bg-white dark:bg-[#0B0C0E] p-5 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#E2E8F0] dark:border-[#262A33]">
                    <div className="text-sm font-bold text-[#0F172A] dark:text-[#F4F1EA]">
                      {tr('Протокол взаимодействия Арчи с физической средой SHIVA', 'Арчигийн SHIVA физик орчинтой харилцсан протокол', 'Archi Interaction Trace with SHIVA Physics Engine')}
                    </div>
                    <div className="font-mono text-xs text-[#1D4ED8] dark:text-[#60A5FA] tabular-nums">
                      {tr('Прогноз', 'Таамаг', 'Forecast')} {gravityResult.predictedTimeSec}{tr('с', 'с', 's')} · {tr('Факт', 'Бодит', 'Observed')} {gravityResult.observedTimeSec}{tr('с', 'с', 's')} · Δt = {gravityResult.predictionErrorSec}{tr('с', 'с', 's')} ({gravityResult.errorPercent}%)
                    </div>
                  </div>
                  <ol className="space-y-2.5">
                    {gravityResult.steps.map((st) => (
                      <li
                        key={st.step}
                        className="p-3 rounded-lg border border-[#E2E8F0] dark:border-[#262A33] bg-[#F8FAFC] dark:bg-[#121418] text-xs space-y-1"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-bold text-[#0F172A] dark:text-[#F4F1EA]">
                            {tr('Шаг', 'Алхам', 'Step')} {st.step}. {st.title}
                          </span>
                          <span className="font-mono text-[11px] text-[#1D4ED8] dark:text-[#60A5FA]">
                            {st.subsystem}
                          </span>
                        </div>
                        <p className="text-[#475569] dark:text-[#B8B3A8]">{st.detail}</p>
                      </li>
                    ))}
                  </ol>
                </div>
              ) : (
                <div className="rounded-xl border border-[#E2E8F0] dark:border-[#262A33] bg-[#F8FAFC] dark:bg-[#121418] p-6 space-y-4">
                  <h4 className="font-serif text-lg font-bold text-[#0F172A] dark:text-[#F4F1EA]">
                    {tr('Как 8 подсистем работают вместе на примере падающего предмета', 'Унаж буй биетийн жишээн дээр 8 дэд систем хэрхэн хамтран ажилладаг вэ', 'How the 8 subsystems collaborate on a falling object')}
                  </h4>
                  <ol className="space-y-2 text-xs text-[#475569] dark:text-[#B8B3A8]">
                    <li>{tr('1. Воспринимает происходящее в SHIVA (Neural Core).', '1. SHIVA дахь үйл явдлыг хүлээн авна (Neural Core).', '1. Perceives events inside SHIVA (Neural Core).')}</li>
                    <li>{tr('2. Запоминает начальное положение предмета (Memory).', '2. Биетийн анхны байрлалыг санана (Memory).', '2. Stores initial object state (Memory).')}</li>
                    <li>{tr('3. Формирует гипотезу о гравитации (Reasoning).', '3. Таталцлын тухай таамаглал дэвшүүлнэ (Reasoning).', '3. Formulates a gravity hypothesis (Reasoning).')}</li>
                    <li>{tr('4. Предсказывает, где и когда предмет окажется (World Model + Planning).', '4. Биет хаана, хэзээ хүрэхийг таамаглана (World Model + Planning).', '4. Predicts trajectory and impact time (World Model + Planning).')}</li>
                    <li>{tr('5. Наблюдает реальный физический результат падения.', '5. Уналтын бодит физик үр дүнг ажиглана.', '5. Observes the actual physical outcome.')}</li>
                    <li>{tr('6. Сравнивает прогноз с реальностью (Metacognition).', '6. Таамгийг бодит байдалтай харьцуулна (Metacognition).', '6. Compares prediction against reality (Metacognition).')}</li>
                    <li>{tr('7. Корректирует внутреннюю модель мира (Learning).', '7. Дотоод ертөнцийн загвараа засварлана (Learning).', '7. Updates the internal world model (Learning).')}</li>
                  </ol>
                  <p className="text-xs font-medium text-[#0F172A] dark:text-[#F4F1EA] pt-2 border-t border-[#E2E8F0] dark:border-[#262A33]">
                    {snapshot?.project.honestyBoundaryNote ||
                      tr(
                        'Важно: такой цикл ещё не означает AGI. Он лишь один из элементов более общей системы интеллекта.',
                        'Анхаар: ийм мөчлөг нь хараахан AGI гэсэн үг биш. Энэ нь илүү өргөн оюун ухааны системийн зөвхөн нэг хэсэг юм.',
                        'Note: a single loop does not equal AGI yet. It is one foundational component of a broader cognitive architecture.'
                      )}
                  </p>
                </div>
              )}

              {snapshot && (
                <div className="p-4 rounded-xl border border-[#E2E8F0] dark:border-[#262A33] bg-[#F8FAFC] dark:bg-[#121418] text-xs space-y-1">
                  <div className="font-mono text-[11px] uppercase tracking-wider text-[#64748B] dark:text-[#848077]">
                    {tr('Текущее состояние модели мира SHIVA', 'SHIVA ертөнцийн загварын одоогийн төлөв', 'Current SHIVA World Model State')} ({snapshot.liveShivaSummary.cycleCount} {tr('циклов', 'мөчлөг', 'cycles')})
                  </div>
                  <div className="font-semibold text-[#0F172A] dark:text-[#F4F1EA]">
                    {snapshot.liveShivaSummary.currentHypothesis}
                  </div>
                  <div className="text-[#475569] dark:text-[#B8B3A8]">
                    {snapshot.liveShivaSummary.lastEvaluation}
                  </div>
                </div>
              )}
            </div>
          </div>
        ) : activeTab === 'stages' && snapshot ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {snapshot.stages.map((stage) => (
              <div
                key={stage.stageNumber}
                className="rounded-xl border border-[#E2E8F0] dark:border-[#262A33] bg-[#F8FAFC] dark:bg-[#121418] p-5 flex flex-col justify-between gap-4"
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-xs font-mono">
                    <span className="text-[#1D4ED8] dark:text-[#60A5FA]">
                      {tr('ЭТАП', 'ҮЕ ШАТ', 'STAGE')} 0{stage.stageNumber}
                    </span>
                    <span className="tabular-nums text-[#0F172A] dark:text-[#F4F1EA]">
                      {stage.progressPercent}%
                    </span>
                  </div>
                  <h3 className="text-base font-bold text-[#0F172A] dark:text-[#F4F1EA]">
                    {stage.title}
                  </h3>
                  <p className="text-xs text-[#475569] dark:text-[#B8B3A8] leading-relaxed">
                    {stage.description}
                  </p>
                </div>

                <div className="space-y-2 pt-3 border-t border-[#E2E8F0] dark:border-[#262A33]">
                  <div className="w-full h-1.5 bg-[#E2E8F0] dark:bg-[#262A33] rounded-sm overflow-hidden">
                    <div
                      className="h-full bg-[#1D4ED8] dark:bg-[#3B82F6]"
                      style={{ width: `${stage.progressPercent}%` }}
                    />
                  </div>
                  <div className="text-[11px] font-mono text-[#64748B] dark:text-[#848077]">
                    {stage.keyArtifacts.join(' · ')}
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : activeTab === 'criteria' && snapshot ? (
          <div className="space-y-5">
            <div className="p-4 rounded-xl border border-[#E2E8F0] dark:border-[#262A33] bg-[#F8FAFC] dark:bg-[#121418] flex items-start gap-3 text-xs text-[#0F172A] dark:text-[#F4F1EA]">
              <AlertTriangle className="w-4 h-4 text-[#1D4ED8] dark:text-[#60A5FA] shrink-0 mt-0.5" />
              <span>
                {tr(
                  'Нельзя объявлять систему AGI только потому, что она хорошо разговаривает или успешно проходит несколько тестов. Ниже приведены 7 проверяемых критериев на основе реальной телеметрии платформы.',
                  'Сайн ярилцдаг эсвэл хэдэн тест давсных нь төлөө системийг AGI гэж зарлаж болохгүй. Доор платформын бодит телеметр дээр суурилсан шалгагдах 7 шалгуурыг харуулав.',
                  'A system cannot be declared AGI simply because it converses fluently or passes isolated tests. Below are 7 verifiable criteria backed by live platform telemetry.'
                )}
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              {snapshot.criteria.map((c, idx) => (
                <div
                  key={c.id}
                  className="p-4 rounded-xl border border-[#E2E8F0] dark:border-[#262A33] bg-white dark:bg-[#0B0C0E] flex items-start justify-between gap-4"
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs text-[#1D4ED8] dark:text-[#60A5FA]">
                        0{idx + 1}
                      </span>
                      <span className="text-sm font-bold text-[#0F172A] dark:text-[#F4F1EA]">
                        {c.criterion}
                      </span>
                    </div>
                    <p className="text-xs text-[#475569] dark:text-[#B8B3A8]">
                      {c.evidenceSummary}
                    </p>
                  </div>
                  <div className="text-right shrink-0 space-y-1">
                    <div className="font-mono text-xs font-bold tabular-nums text-[#0F172A] dark:text-[#F4F1EA]">
                      {c.measuredScore}/100
                    </div>
                    <div
                      className={`text-[11px] font-mono flex items-center justify-end gap-1 ${
                        c.verified ? 'text-emerald-700 dark:text-emerald-400' : 'text-[#64748B] dark:text-[#848077]'
                      }`}
                    >
                      {c.verified && <Check className="w-3 h-3" />}
                      <span>{c.verified ? tr('Проверено', 'Шалгагдсан', 'Verified') : tr('Ожидает замера', 'Хэмжилт хүлээж байна', 'Pending measurement')}</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        ) : null}
      </div>
    </section>
  );
};
