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

function computeLocalGravityCyclePreview(params: {
  heightMeters: number;
  planetGravity: number;
  massKg: number;
  airDrag: boolean;
  predictedTimeSec: number;
}): GravityCycleResult {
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
  const hypothesisAdjusted = airDrag
    ? `Модель мира скорректирована: на высоте ${h} м сопротивление воздуха увеличивает время падения на ${((dragFactor - 1) * 100).toFixed(1)}% (эффективное g ≈ ${gravityEstimateAfter} м/с²).`
    : `Подтверждена независимость времени свободного падения от массы m=${massKg} кг: t ≈ √(2h/g) = ${observedTimeSec} с (оценка g = ${gravityEstimateAfter} м/с²).`;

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
        subsystem: 'Neural Core (Восприятие)',
        title: 'Восприятие падающего объекта в SHIVA',
        detail: `Зафиксирован сброс объекта (масса ${massKg} кг) с высоты ${h} м при среде g=${g} м/с²${airDrag ? ' с учётом сопротивления воздуха' : ' в вакуумной модели'}.`,
      },
      {
        step: 2,
        subsystem: 'Memory (Память)',
        title: 'Запись начального положения объекта',
        detail: `Координата z₀ = ${h.toFixed(2)} м и состояние старта (v₀ = 0 м/с) сохранены в эпизодическую и пространственную память.`,
      },
      {
        step: 3,
        subsystem: 'Reasoning (Мышление)',
        title: 'Формирование гипотезы о гравитации',
        detail: 'Гипотеза: свободное падение описывается равноускоренным движением z(t) = h − ½·g·t².',
      },
      {
        step: 4,
        subsystem: 'Planning + World Model (Прогноз)',
        title: 'Предсказание момента приземления',
        detail: `Прогнозное время касания грунта: t̂ = ${predictedTimeSec} с (теоретическая база ${theoreticalTimeSec.toFixed(3)} с).`,
      },
      {
        step: 5,
        subsystem: 'World Model (Наблюдение)',
        title: 'Наблюдение реального физического результата',
        detail: `Датчики SHIVA зафиксировали фактическое приземление за t_obs = ${observedTimeSec} с.`,
      },
      {
        step: 6,
        subsystem: 'Metacognition (Сравнение)',
        title: 'Сравнение прогноза с реальностью',
        detail: `Расхождение Δt = ${predictionErrorSec} с (${errorPercent}%). Оценка собственной точности обновлена.`,
      },
      {
        step: 7,
        subsystem: 'Learning (Коррекция)',
        title: 'Коррекция внутренней модели мира',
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
      const preview = computeLocalGravityCyclePreview({
        heightMeters,
        planetGravity,
        massKg,
        airDrag,
        predictedTimeSec: predictedTimeInput,
      });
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
        const preview = computeLocalGravityCyclePreview({
          heightMeters,
          planetGravity,
          massKg,
          airDrag,
          predictedTimeSec: predictedTimeInput,
        });
        setGravityResult(preview);
        animateDrop(preview.observedTimeSec);
      } else {
        setGravityError(err instanceof Error ? err.message : 'Не удалось выполнить цикл SHIVA.');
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
              ? 'Оперативная остановка выполнения ИИ администратором Safety Core'
              : 'Возобновление штатного режима администратором'),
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
        err instanceof Error ? err.message : 'Требуются права администратора для управления Safety Core.'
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
              Когнитивная архитектура и путь к научному интеллекту
            </h2>
            <p className="text-base text-[#475569] dark:text-[#B8B3A8] leading-relaxed max-w-2xl">
              {snapshot?.project.mainObjective ||
                'Разработать экспериментальную когнитивную архитектуру, способную к обучению, рассуждению и адаптации.'}
            </p>
            <div className="pt-2 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs font-mono text-[#0F172A] dark:text-[#F4F1EA]">
              <span>Принцип: {snapshot?.project.principle || 'Human First. AI Second. Humanity Above All.'}</span>
              <span className="text-[#64748B] dark:text-[#848077]">·</span>
              <span>Стратегия: Подход Б (модульная когнитивная система + собственное ядро)</span>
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
                  <span>8. Safety Core · Контур остановки</span>
                </div>
                <div className="text-sm font-bold text-[#0F172A] dark:text-[#F4F1EA]">
                  {safetyActive
                    ? 'Аварийная остановка (Kill Switch) активна'
                    : 'Штатный режим под контролем ограничений'}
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
                'Safety Core контролирует доступ, очистку персональных данных и обеспечивает немедленную остановку выполнения ИИ-действий.'}
            </p>

            {currentUser?.role === 'admin' ? (
              <div className="space-y-2.5 pt-2 border-t border-[#E2E8F0] dark:border-[#262A33]">
                <input
                  type="text"
                  value={killReasonInput}
                  onChange={(e) => setKillReasonInput(e.target.value)}
                  placeholder="Причина переключения режима Safety Core..."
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
                      ? 'Применение...'
                      : safetyActive
                      ? 'Снять блокировку и возобновить ИИ'
                      : 'Активировать аварийную остановку ИИ (Kill Switch)'}
                  </span>
                </button>
                {safetyActionError && (
                  <p className="text-[11px] text-rose-600 dark:text-rose-400">{safetyActionError}</p>
                )}
              </div>
            ) : (
              <div className="pt-2 border-t border-[#E2E8F0] dark:border-[#262A33] text-[11px] text-[#64748B] dark:text-[#848077]">
                Управление аварийной остановкой доступно администратору Safety Core (Амаржаргал). Физические и аналитические симуляторы при этом остаются безопасными.
              </div>
            )}
          </div>
        </div>

        {/* Strategy Comparison + First 3 Developments */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-6 rounded-xl border border-[#E2E8F0] dark:border-[#262A33] bg-[#F8FAFC] dark:bg-[#121418] p-5 space-y-4">
            <div className="text-xs font-mono uppercase tracking-wider text-[#64748B] dark:text-[#848077]">
              Выбор исследовательской стратегии (А vs Б)
            </div>
            <div className="space-y-3">
              <div className="p-3.5 rounded-lg border border-[#E2E8F0] dark:border-[#262A33] bg-white dark:bg-[#0B0C0E] text-xs text-[#475569] dark:text-[#B8B3A8]">
                <div className="font-semibold text-[#0F172A] dark:text-[#F4F1EA] mb-1">
                  Вариант А · Монолитная модель с нуля
                </div>
                {snapshot?.project.strategyA ||
                  'Создать собственную фундаментальную модель с нуля, обучать её на больших массивах данных и развивать собственную архитектуру.'}
              </div>
              <div className="p-3.5 rounded-lg border border-[#1D4ED8]/40 dark:border-[#3B82F6]/40 bg-white dark:bg-[#0B0C0E] text-xs text-[#0F172A] dark:text-[#F4F1EA]">
                <div className="flex items-center justify-between font-semibold mb-1">
                  <span>Вариант Б · Модульная когнитивная архитектура</span>
                  <span className="font-mono text-[11px] text-[#1D4ED8] dark:text-[#60A5FA]">
                    ВЫБРАННАЯ СТРАТЕГИЯ
                  </span>
                </div>
                <span className="text-[#475569] dark:text-[#B8B3A8]">
                  {snapshot?.project.strategyB ||
                    'Создать модульную когнитивную систему поверх существующих моделей, постепенно разрабатывать собственные компоненты и исследовать новые архитектуры, не отказываясь от исследований собственного нейросетевого ядра.'}
                </span>
              </div>
            </div>
          </div>

          <div className="lg:col-span-6 rounded-xl border border-[#E2E8F0] dark:border-[#262A33] bg-[#F8FAFC] dark:bg-[#121418] p-5 space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-mono uppercase tracking-wider text-[#64748B] dark:text-[#848077]">
                Первые три приоритетные разработки
              </span>
              {onNavigateShiva && (
                <button
                  type="button"
                  onClick={onNavigateShiva}
                  className="text-xs font-semibold text-[#1D4ED8] dark:text-[#60A5FA] hover:underline cursor-pointer"
                >
                  Открыть 3D-среду SHIVA →
                </button>
              )}
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {(snapshot?.project.firstThreeDevelopments || [
                {
                  order: 1,
                  title: 'Cognitive Core',
                  summary: 'Когнитивное ядро планирования, целеполагания и Safety Core.',
                },
                {
                  order: 2,
                  title: 'Memory & Reasoning Engine',
                  summary: '5-системная память, Knowledge Decay и проверка гипотез.',
                },
                {
                  order: 3,
                  title: 'SHIVA Physical World',
                  summary: 'Физически согласованная 3D-среда для обучения через взаимодействие.',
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
            { id: 'architecture', label: '8 подсистем и стек технологий' },
            { id: 'cycle', label: '7-шаговый цикл обучения в SHIVA' },
            { id: 'stages', label: '6 этапов развития BILIMORA AGI' },
            { id: 'criteria', label: '7 проверяемых критериев AGI' },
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
            Загрузка архитектуры BILIMORA AGI...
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
                        {sub.title} — {sub.ruTitle}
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
                      ПОДСИСТЕМА 0{selectedSubsystem.order} / 08
                    </span>
                    <span className="font-mono text-xs font-semibold text-[#0F172A] dark:text-[#F4F1EA]">
                      Статус:{' '}
                      {selectedSubsystem.status === 'halted'
                        ? 'ОСТАНОВЛЕНО (SAFETY STOP)'
                        : selectedSubsystem.status === 'operational'
                        ? 'РАБОТАЕТ'
                        : 'ЭКСПЕРИМЕНТ'}
                    </span>
                  </div>
                  <h3 className="font-serif text-2xl font-bold text-[#0F172A] dark:text-[#F4F1EA]">
                    {selectedSubsystem.title} ({selectedSubsystem.ruTitle})
                  </h3>
                  <p className="text-sm text-[#475569] dark:text-[#B8B3A8] leading-relaxed">
                    {selectedSubsystem.role}
                  </p>
                  <div className="space-y-2 pt-2 border-t border-[#E2E8F0] dark:border-[#262A33]">
                    <div className="text-xs font-mono uppercase tracking-wider text-[#64748B] dark:text-[#848077]">
                      Связанные модули в системе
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
                  Технологическая архитектура по уровням
                </span>
                <span className="text-xs font-mono text-[#64748B] dark:text-[#848077]">
                  7 уровней · Подход Б
                </span>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-[#E2E8F0] dark:border-[#262A33] text-[#64748B] dark:text-[#848077] font-mono">
                      <th className="py-3 px-4 font-semibold">Уровень</th>
                      <th className="py-3 px-4 font-semibold">Технологии и методы</th>
                      <th className="py-3 px-4 font-semibold">Реализация в Bilimora</th>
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
                  Живой эксперимент SHIVA · Падающий предмет
                </div>
                <h3 className="font-serif text-xl font-bold text-[#0F172A] dark:text-[#F4F1EA]">
                  Цикл обучения через взаимодействие (7 шагов)
                </h3>
              </div>

              {/* SVG Free-Fall Trajectory Box */}
              <div className="rounded-lg border border-[#E2E8F0] dark:border-[#262A33] bg-white dark:bg-[#0B0C0E] p-3">
                <div className="flex items-center justify-between text-[11px] font-mono text-[#64748B] dark:text-[#848077] mb-2">
                  <span>z₀ = {heightMeters.toFixed(1)} м</span>
                  <span>t = {elapsedAnimSec.toFixed(2)} с</span>
                  <span>g = {planetGravity.toFixed(2)} м/с²</span>
                </div>
                <svg viewBox="0 0 300 140" className="w-full h-36">
                  {/* Sky / vertical scale */}
                  <line x1="40" y1="16" x2="40" y2="122" stroke="#CBD5E1" strokeWidth="1" strokeDasharray="3 3" />
                  <text x="8" y="22" fontSize="10" fill="#64748B" fontFamily="monospace">
                    {heightMeters}м
                  </text>
                  <text x="8" y="122" fontSize="10" fill="#64748B" fontFamily="monospace">
                    0м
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
                    <span className="font-medium text-[#0F172A] dark:text-[#F4F1EA]">Высота сброса h</span>
                    <span className="font-mono">{heightMeters} м</span>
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
                    <span className="font-medium text-[#0F172A] dark:text-[#F4F1EA]">Гравитация среды g</span>
                    <span className="font-mono">{planetGravity} м/с²</span>
                  </div>
                  <div className="flex gap-1.5 mb-1.5">
                    {[
                      { label: 'Земля (9.81)', val: 9.81 },
                      { label: 'Марс (3.72)', val: 3.72 },
                      { label: 'Луна (1.62)', val: 1.62 },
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
                      Масса тела m (кг)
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
                      Ваш прогноз времени t̂ (с)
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
                  <span>Включить сопротивление воздуха (нелинейная поправка)</span>
                </label>

                <div className="flex gap-2 pt-1">
                  <button
                    type="button"
                    onClick={handleRunGravityCycle}
                    disabled={runningGravity}
                    className="flex-1 py-2.5 px-4 rounded-lg bg-[#1D4ED8] hover:bg-[#1E40AF] text-white font-semibold flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
                  >
                    <Play className="w-3.5 h-3.5" />
                    <span>{runningGravity ? 'Симуляция...' : 'Запустить 7-шаговый цикл'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setDropProgress(0);
                      setElapsedAnimSec(0);
                    }}
                    aria-label="Сбросить анимацию"
                    className="px-3 py-2.5 rounded-lg border border-[#E2E8F0] dark:border-[#262A33] bg-white dark:bg-[#0B0C0E] text-[#475569] dark:text-[#B8B3A8] cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                  </button>
                </div>

                {!currentUser && (
                  <p className="text-[11px] text-[#64748B] dark:text-[#848077]">
                    Сейчас работает локальный предпросмотр.{' '}
                    <button
                      type="button"
                      onClick={onOpenAuth}
                      className="text-[#1D4ED8] dark:text-[#60A5FA] underline cursor-pointer"
                    >
                      Войдите в аккаунт
                    </button>
                    , чтобы сохранять корректировки в долговременную модель мира SHIVA.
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
                      Протокол взаимодействия Арчи с физической средой SHIVA
                    </div>
                    <div className="font-mono text-xs text-[#1D4ED8] dark:text-[#60A5FA] tabular-nums">
                      Прогноз {gravityResult.predictedTimeSec}с · Факт {gravityResult.observedTimeSec}с · Δt = {gravityResult.predictionErrorSec}с ({gravityResult.errorPercent}%)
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
                            Шаг {st.step}. {st.title}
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
                    Как 8 подсистем работают вместе на примере падающего предмета
                  </h4>
                  <ol className="space-y-2 text-xs text-[#475569] dark:text-[#B8B3A8]">
                    <li>1. Воспринимает происходящее в SHIVA (Neural Core).</li>
                    <li>2. Запоминает начальное положение предмета (Memory).</li>
                    <li>3. Формирует гипотезу о гравитации (Reasoning).</li>
                    <li>4. Предсказывает, где и когда предмет окажется (World Model + Planning).</li>
                    <li>5. Наблюдает реальный физический результат падения.</li>
                    <li>6. Сравнивает прогноз с реальностью (Metacognition).</li>
                    <li>7. Корректирует внутреннюю модель мира (Learning).</li>
                  </ol>
                  <p className="text-xs font-medium text-[#0F172A] dark:text-[#F4F1EA] pt-2 border-t border-[#E2E8F0] dark:border-[#262A33]">
                    {snapshot?.project.honestyBoundaryNote ||
                      'Важно: такой цикл ещё не означает AGI. Он лишь один из элементов более общей системы интеллекта.'}
                  </p>
                </div>
              )}

              {snapshot && (
                <div className="p-4 rounded-xl border border-[#E2E8F0] dark:border-[#262A33] bg-[#F8FAFC] dark:bg-[#121418] text-xs space-y-1">
                  <div className="font-mono text-[11px] uppercase tracking-wider text-[#64748B] dark:text-[#848077]">
                    Текущее состояние модели мира SHIVA ({snapshot.liveShivaSummary.cycleCount} циклов)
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
                      STAGE 0{stage.stageNumber}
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
                Нельзя объявлять систему AGI только потому, что она хорошо разговаривает или успешно проходит несколько тестов. Ниже приведены 7 проверяемых критериев на основе реальной телеметрии платформы.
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
                      <span>{c.verified ? 'Проверено' : 'Ожидает замера'}</span>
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
