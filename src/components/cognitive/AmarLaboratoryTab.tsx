import React, { useState, useMemo } from 'react';
import {
  Cpu,
  Boxes,
  Zap,
  Server,
  Sparkles,
  RotateCcw,
} from 'lucide-react';
import type { AmarLaboratorySpec } from '../../types.ts';
import {
  computeSixDofKinematics,
  computeGibbsFreeEnergy,
} from '../../utils/amarLabMath.ts';

interface AmarLaboratoryTabProps {
  spec: AmarLaboratorySpec | null;
  onOpenAiTeacher: (prompt?: string) => void;
}

const JOINT_LABELS = [
  'Сочленение 1 — Базовый поворот (θ₁)',
  'Сочленение 2 — Плечо (θ₂)',
  'Сочленение 3 — Локоть (θ₃)',
  'Сочленение 4 — Предплечье (θ₄)',
  'Сочленение 5 — Кисть (θ₅)',
  'Сочленение 6 — Фланец схвата (θ₆)',
];

const REACTIONS = {
  water_synthesis: {
    title: 'Синтез воды (2H₂ + O₂ → 2H₂O)',
    deltaH: -483.6, // kJ/mol (298 K reference)
    deltaS: -0.089, // kJ/(mol*K)
    atoms: [
      { id: 'h1', element: 'H', x: 52, y: 55, color: '#60A5FA' },
      { id: 'h2', element: 'H', x: 90, y: 55, color: '#60A5FA' },
      { id: 'h3', element: 'H', x: 52, y: 120, color: '#60A5FA' },
      { id: 'h4', element: 'H', x: 90, y: 120, color: '#60A5FA' },
      { id: 'o1', element: 'O', x: 185, y: 88, color: '#EF4444' },
      { id: 'o2', element: 'O', x: 235, y: 88, color: '#EF4444' },
    ],
    bonds: [
      { from: 'h1', to: 'h2', order: 1 },
      { from: 'h3', to: 'h4', order: 1 },
      { from: 'o1', to: 'o2', order: 2 },
    ],
    description:
      'Экзотермическая рекомбинация ковалентных связей 2H₂ + O₂. Значения ΔH° и ΔS° заданы для стандартных условий 298 K.',
  },
  ammonia_haber: {
    title: 'Процесс Габера (N₂ + 3H₂ ⇌ 2NH₃)',
    deltaH: -92.4, // kJ/mol
    deltaS: -0.198, // kJ/(mol*K)
    atoms: [
      { id: 'n1', element: 'N', x: 58, y: 88, color: '#2563EB' },
      { id: 'n2', element: 'N', x: 108, y: 88, color: '#2563EB' },
      { id: 'h1', element: 'H', x: 175, y: 42, color: '#60A5FA' },
      { id: 'h2', element: 'H', x: 215, y: 42, color: '#60A5FA' },
      { id: 'h3', element: 'H', x: 175, y: 88, color: '#60A5FA' },
      { id: 'h4', element: 'H', x: 215, y: 88, color: '#60A5FA' },
      { id: 'h5', element: 'H', x: 175, y: 134, color: '#60A5FA' },
      { id: 'h6', element: 'H', x: 215, y: 134, color: '#60A5FA' },
    ],
    bonds: [
      { from: 'n1', to: 'n2', order: 3 },
      { from: 'h1', to: 'h2', order: 1 },
      { from: 'h3', to: 'h4', order: 1 },
      { from: 'h5', to: 'h6', order: 1 },
    ],
    description:
      'Обратимый каталитический синтез аммиака. Из-за отрицательной энтропии ΔS° < 0 при высокой температуре ΔG° становится положительной.',
  },
  methane_combustion: {
    title: 'Окисление метана (CH₄ + 2O₂ → CO₂ + 2H₂O)',
    deltaH: -890.3, // kJ/mol
    deltaS: -0.005, // kJ/(mol*K)
    atoms: [
      { id: 'c1', element: 'C', x: 88, y: 88, color: '#374151' },
      { id: 'h1', element: 'H', x: 88, y: 40, color: '#60A5FA' },
      { id: 'h2', element: 'H', x: 134, y: 88, color: '#60A5FA' },
      { id: 'h3', element: 'H', x: 88, y: 136, color: '#60A5FA' },
      { id: 'h4', element: 'H', x: 42, y: 88, color: '#60A5FA' },
      { id: 'o1', element: 'O', x: 195, y: 55, color: '#EF4444' },
      { id: 'o2', element: 'O', x: 242, y: 55, color: '#EF4444' },
      { id: 'o3', element: 'O', x: 195, y: 120, color: '#EF4444' },
      { id: 'o4', element: 'O', x: 242, y: 120, color: '#EF4444' },
    ],
    bonds: [
      { from: 'c1', to: 'h1', order: 1 },
      { from: 'c1', to: 'h2', order: 1 },
      { from: 'c1', to: 'h3', order: 1 },
      { from: 'c1', to: 'h4', order: 1 },
      { from: 'o1', to: 'o2', order: 2 },
      { from: 'o3', to: 'o4', order: 2 },
    ],
    description:
      'Полное окисление тетраэдрической молекулы метана CH₄ двумя молекулами кислорода O₂.',
  },
};

export const AmarLaboratoryTab: React.FC<AmarLaboratoryTabProps> = ({
  spec,
  onOpenAiTeacher,
}) => {
  // 6-DoF Kinematics Interactive State (all 6 DH joints are active)
  const [joints, setJoints] = useState<number[]>([0, 30, -45, 0, 60, 0]);

  // VR Molecular Bench State
  const [selectedReaction, setSelectedReaction] = useState<keyof typeof REACTIONS>('water_synthesis');
  const [reactionTempK, setReactionTempK] = useState<number>(298);

  const kinematics = useMemo(() => computeSixDofKinematics(joints), [joints]);
  const posX = kinematics.endEffector.x.toFixed(3);
  const posY = kinematics.endEffector.y.toFixed(3);
  const posZ = kinematics.endEffector.z.toFixed(3);
  const wIndex = kinematics.manipulabilityIndex.toFixed(4);

  const currentRx = REACTIONS[selectedReaction];
  const thermo = computeGibbsFreeEnergy(currentRx.deltaH, currentRx.deltaS, reactionTempK);

  // Project 3D chain coordinates cleanly into Side Elevation (r, Z) and Top-Down (X, Y)
  const sideScale = 95;
  const sideOriginX = 28;
  const sideOriginY = 132;
  const sidePoints = kinematics.jointPositions.map((p) => {
    const radial = Math.hypot(p.x, p.y);
    return {
      x: sideOriginX + radial * sideScale,
      y: sideOriginY - p.z * sideScale,
    };
  });

  const topScale = 52;
  const topOrigin = 75;
  const topPoints = kinematics.jointPositions.map((p) => ({
    x: topOrigin + p.x * topScale,
    y: topOrigin - p.y * topScale,
  }));

  return (
    <div className="space-y-8 animate-fadeIn">
      {/* Overview Banner */}
      <div className="p-6 rounded-2xl border border-[#E2E8F0] dark:border-[#262A33] bg-white dark:bg-[#121418] space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-xs font-mono uppercase tracking-wider text-[#1D4ED8] dark:text-[#3B82F6]">
              <Sparkles className="w-3.5 h-3.5" />
              <span>Архитектурный контур Bilimora + активный математический стенд</span>
            </div>
            <h3 className="text-2xl font-serif font-bold text-[#0F172A] dark:text-[#F4F1EA] mt-1">
              AMAR LABORATORY Future Infrastructure
            </h3>
            <p className="text-xs text-[#475569] dark:text-[#B8B3A8] mt-1.5 max-w-3xl leading-relaxed">
              Исследовательский контур основателя Амаржаргала. Расчётный стенд 6-DoF кинематики Денавита–Хартенберга и термодинамики Гиббса работает прямо в браузере, тогда как локальный кластер GPU-станций находится на стадии проектной спецификации ({spec?.workstationCluster?.status || 'planned'}).
            </p>
          </div>

          <button
            type="button"
            onClick={() =>
              onOpenAiTeacher(
                'Архи, расскажи об архитектуре AMAR LABORATORY: как взаимосвязаны матрица Якоби 6-DoF манипулятора, термодинамика реакций и философия Human First?'
              )
            }
            className="px-3.5 py-2 rounded-lg bg-[#0F172A] dark:bg-[#F4F1EA] text-[#FFFFFF] dark:text-[#0B0C0E] text-xs font-semibold hover:opacity-90 transition-opacity cursor-pointer whitespace-nowrap self-start"
          >
            Обсудить с Архи
          </button>
        </div>

        {/* 4 Pillars Grid */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 pt-3 border-t border-[#E2E8F0] dark:border-[#262A33]">
          <div className="p-4 rounded-xl bg-[#FFFFFF] dark:bg-[#0B0C0E] border border-[#E2E8F0]/60 dark:border-[#262A33]/60">
            <div className="flex items-center gap-1.5 text-xs text-[#64748B] dark:text-[#848077]">
              <Server className="w-3.5 h-3.5 text-[#1D4ED8] dark:text-[#3B82F6]" />
              <span>Кластер рабочих станций</span>
            </div>
            <div className="font-mono text-sm font-bold text-[#0F172A] dark:text-[#F4F1EA] mt-1 truncate">
              {spec?.workstationCluster?.nodeId || 'amar-lab-primary-workstation-01'}
            </div>
            <div className="mt-1 text-[11px] text-amber-700 dark:text-amber-300">
              Статус: {spec?.workstationCluster?.status || 'planned'} · Спецификация
            </div>
          </div>

          <div className="p-4 rounded-xl bg-[#FFFFFF] dark:bg-[#0B0C0E] border border-[#E2E8F0]/60 dark:border-[#262A33]/60">
            <div className="flex items-center gap-1.5 text-xs text-[#64748B] dark:text-[#848077]">
              <Cpu className="w-3.5 h-3.5 text-purple-600 dark:text-purple-400" />
              <span>Локальные модели</span>
            </div>
            <div className="font-mono text-sm font-bold text-[#0F172A] dark:text-[#F4F1EA] mt-1">
              Целевой стек (planned)
            </div>
            <div className="mt-1 text-[11px] text-[#64748B] dark:text-[#848077]">
              ARCHI-Math · ARCHI-Core · ARCHI-Edge
            </div>
          </div>

          <div className="p-4 rounded-xl bg-[#FFFFFF] dark:bg-[#0B0C0E] border border-[#E2E8F0]/60 dark:border-[#262A33]/60">
            <div className="flex items-center gap-1.5 text-xs text-[#64748B] dark:text-[#848077]">
              <Boxes className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
              <span>Chemistry Thermo Bench</span>
            </div>
            <div className="font-mono text-sm font-bold text-[#0F172A] dark:text-[#F4F1EA] mt-1">
              2D-схема + Гиббс
            </div>
            <div className="mt-1 text-[11px] text-[#059669] dark:text-[#34D399]">
              Активный расчётчик ΔG°(T)
            </div>
          </div>

          <div className="p-4 rounded-xl bg-[#FFFFFF] dark:bg-[#0B0C0E] border border-[#E2E8F0]/60 dark:border-[#262A33]/60">
            <div className="flex items-center gap-1.5 text-xs text-[#64748B] dark:text-[#848077]">
              <Zap className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
              <span>Robotics 6-DoF DH Engine</span>
            </div>
            <div className="font-mono text-sm font-bold text-[#0F172A] dark:text-[#F4F1EA] mt-1">
              6-DoF FK + Якобиан
            </div>
            <div className="mt-1 text-[11px] text-[#059669] dark:text-[#34D399]">
              Активный математический стенд
            </div>
          </div>
        </div>
      </div>

      {/* Interactive Module 1: 6-DoF Robotics Kinematics Workbench */}
      <div className="p-6 rounded-2xl border border-[#E2E8F0] dark:border-[#262A33] bg-white dark:bg-[#121418] space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-1.5 text-xs font-mono text-[#1D4ED8] dark:text-[#3B82F6] uppercase tracking-wider">
              <Zap className="w-3.5 h-3.5" />
              <span>Лабораторный стенд робототехники (Standard DH)</span>
            </div>
            <h4 className="font-serif text-lg font-bold text-[#0F172A] dark:text-[#F4F1EA] mt-0.5">
              Интерактивный симулятор 6-DoF кинематики манипулятора
            </h4>
            <p className="text-xs text-[#475569] dark:text-[#B8B3A8] mt-0.5">
              Полное 3D-преобразование матриц Денавита–Хартенберга по всем 6 сочленениям θ₁–θ₆ и численный расчёт 3×6 матрицы Якоби.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setJoints([0, 30, -45, 0, 60, 0])}
              className="px-3 py-1.5 rounded-lg border border-[#E2E8F0] dark:border-[#262A33] text-xs font-mono text-[#475569] dark:text-[#B8B3A8] hover:text-[#0F172A] dark:hover:text-[#F4F1EA] flex items-center gap-1 cursor-pointer"
            >
              <RotateCcw className="w-3 h-3" />
              <span>Сброс углов</span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Sliders for 6 Joints */}
          <div className="lg:col-span-6 space-y-4">
            <h5 className="text-xs font-mono font-semibold uppercase text-[#64748B] dark:text-[#848077]">
              Углы шарниров манипулятора (θ₁ — θ₆, градусы)
            </h5>

            <div className="space-y-3">
              {joints.map((val, idx) => {
                const jointInputId = `amar-joint-slider-${idx + 1}`;
                return (
                  <div key={idx} className="space-y-1">
                    <div className="flex justify-between text-xs">
                      <label
                        htmlFor={jointInputId}
                        className="font-mono text-[#475569] dark:text-[#B8B3A8]"
                      >
                        {JOINT_LABELS[idx]}:
                      </label>
                      <span className="font-mono font-bold text-[#1D4ED8] dark:text-[#3B82F6]">
                        {val}°
                      </span>
                    </div>
                    <input
                      id={jointInputId}
                      type="range"
                      min={-180}
                      max={180}
                      step={1}
                      value={val}
                      aria-label={JOINT_LABELS[idx]}
                      onChange={(e) => {
                        const next = [...joints];
                        next[idx] = Number(e.target.value);
                        setJoints(next);
                      }}
                      className="w-full accent-[#1D4ED8] cursor-pointer"
                    />
                  </div>
                );
              })}
            </div>
          </div>

          {/* Realtime Coordinate Output & Dual-View 3D Projection SVG */}
          <div className="lg:col-span-6 p-5 rounded-xl bg-[#FFFFFF] dark:bg-[#0B0C0E] border border-[#E2E8F0] dark:border-[#262A33] space-y-4">
            <div className="flex items-center justify-between border-b border-[#E2E8F0] dark:border-[#262A33] pb-3 gap-2">
              <span className="text-xs font-mono text-[#64748B] dark:text-[#848077]">
                Координаты схвата (End-Effector)
              </span>
              <span
                className={`text-[11px] font-mono px-2 py-0.5 rounded ${
                  kinematics.isSingularity
                    ? 'bg-amber-500/10 text-amber-600 dark:text-amber-400 font-bold'
                    : 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
                }`}
              >
                {kinematics.isSingularity ? '⚠️ Сингулярность Якобиана' : '✓ Полный ранг (w > 0)'}
              </span>
            </div>

            <div className="grid grid-cols-3 gap-3 text-center">
              <div className="p-3 rounded-lg bg-white dark:bg-[#121418] border border-[#E2E8F0]/60 dark:border-[#262A33]/60">
                <div className="text-[10px] text-[#64748B] font-mono">X координата</div>
                <div className="font-mono text-lg font-bold text-[#0F172A] dark:text-[#F4F1EA] mt-0.5">
                  {posX} м
                </div>
              </div>
              <div className="p-3 rounded-lg bg-white dark:bg-[#121418] border border-[#E2E8F0]/60 dark:border-[#262A33]/60">
                <div className="text-[10px] text-[#64748B] font-mono">Y координата</div>
                <div className="font-mono text-lg font-bold text-[#0F172A] dark:text-[#F4F1EA] mt-0.5">
                  {posY} м
                </div>
              </div>
              <div className="p-3 rounded-lg bg-white dark:bg-[#121418] border border-[#E2E8F0]/60 dark:border-[#262A33]/60">
                <div className="text-[10px] text-[#64748B] font-mono">Z высота</div>
                <div className="font-mono text-lg font-bold text-[#0F172A] dark:text-[#F4F1EA] mt-0.5">
                  {posZ} м
                </div>
              </div>
            </div>

            {/* Dual Synchronized Orthographic Views */}
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
              {/* Side Profile (r, Z) */}
              <div className="sm:col-span-7 h-44 rounded-lg bg-white dark:bg-[#121418] border border-[#E2E8F0]/60 dark:border-[#262A33]/60 p-1.5 flex flex-col">
                <span className="text-[10px] font-mono text-[#64748B] px-1">
                  Вид сбоку (радиус r, высота Z)
                </span>
                <svg viewBox="0 0 180 150" className="w-full flex-1">
                  <line x1="10" y1={sideOriginY} x2="170" y2={sideOriginY} stroke="#64748B" strokeDasharray="3" strokeWidth="0.8" />
                  <line x1={sideOriginX} y1="10" x2={sideOriginX} y2="145" stroke="#64748B" strokeDasharray="3" strokeWidth="0.8" />
                  <rect x={sideOriginX - 10} y={sideOriginY - 4} width="20" height="10" fill="#475569" rx="2" />
                  {sidePoints.slice(0, -1).map((pt, i) => {
                    const nextPt = sidePoints[i + 1];
                    const colors = ['#1D4ED8', '#2563EB', '#3B82F6', '#0D9488', '#059669', '#D97706'];
                    return (
                      <g key={i}>
                        <line
                          x1={pt.x}
                          y1={pt.y}
                          x2={nextPt.x}
                          y2={nextPt.y}
                          stroke={colors[i % colors.length]}
                          strokeWidth={Math.max(2, 4.2 - i * 0.4)}
                          strokeLinecap="round"
                        />
                        <circle cx={nextPt.x} cy={nextPt.y} r={i === sidePoints.length - 2 ? 4.5 : 2.8} fill={i === sidePoints.length - 2 ? '#EF4444' : colors[i % colors.length]} />
                      </g>
                    );
                  })}
                </svg>
              </div>

              {/* Top-Down Projection (X, Y) */}
              <div className="sm:col-span-5 h-44 rounded-lg bg-white dark:bg-[#121418] border border-[#E2E8F0]/60 dark:border-[#262A33]/60 p-1.5 flex flex-col">
                <span className="text-[10px] font-mono text-[#64748B] px-1">
                  Вид сверху (X, Y)
                </span>
                <svg viewBox="0 0 150 150" className="w-full flex-1">
                  <circle cx={topOrigin} cy={topOrigin} r="55" fill="none" stroke="#E2E8F0" strokeDasharray="3" strokeWidth="1" />
                  <line x1="10" y1={topOrigin} x2="140" y2={topOrigin} stroke="#64748B" strokeDasharray="2" strokeWidth="0.7" />
                  <line x1={topOrigin} y1="10" x2={topOrigin} y2="140" stroke="#64748B" strokeDasharray="2" strokeWidth="0.7" />
                  {topPoints.slice(0, -1).map((pt, i) => {
                    const nextPt = topPoints[i + 1];
                    return (
                      <g key={i}>
                        <line
                          x1={pt.x}
                          y1={pt.y}
                          x2={nextPt.x}
                          y2={nextPt.y}
                          stroke={i < 3 ? '#1D4ED8' : '#059669'}
                          strokeWidth="2.5"
                          strokeLinecap="round"
                        />
                        {i === topPoints.length - 2 && (
                          <circle cx={nextPt.x} cy={nextPt.y} r="4" fill="#EF4444" />
                        )}
                      </g>
                    );
                  })}
                </svg>
              </div>
            </div>

            <div className="text-[11px] text-[#475569] dark:text-[#B8B3A8] leading-relaxed space-y-1">
              <div>
                <strong>Индекс манипулируемости Йошикавы:</strong>{' '}
                <span className="font-mono font-semibold text-[#0F172A] dark:text-[#F4F1EA]">
                  w = √det(J·Jᵀ) = {wIndex}
                </span>
              </div>
              {kinematics.singularityReason && (
                <div className="text-amber-700 dark:text-amber-300 font-medium">
                  {kinematics.singularityReason}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Interactive Module 2: Molecular Thermodynamics & Bond Geometry Bench */}
      <div className="p-6 rounded-2xl border border-[#E2E8F0] dark:border-[#262A33] bg-white dark:bg-[#121418] space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-1.5 text-xs font-mono text-emerald-600 dark:text-emerald-400 uppercase tracking-wider">
              <Boxes className="w-3.5 h-3.5" />
              <span>Chemistry Thermodynamics & Молекулярные схемы</span>
            </div>
            <h4 className="font-serif text-lg font-bold text-[#0F172A] dark:text-[#F4F1EA] mt-0.5">
              Моделирование энтальпии ΔH° и свободной энергии Гиббса ΔG°
            </h4>
            <p className="text-xs text-[#475569] dark:text-[#B8B3A8] mt-0.5">
              Оценка термодинамической спонтанности ΔG = ΔH° − T·ΔS° (в приближении постоянных ΔH° и ΔS° от 298 K).
            </p>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {(
              [
                { id: 'water_synthesis', label: '2H₂ + O₂' },
                { id: 'ammonia_haber', label: 'N₂ + 3H₂' },
                { id: 'methane_combustion', label: 'CH₄ + 2O₂' },
              ] as const
            ).map((rx) => (
              <button
                key={rx.id}
                type="button"
                onClick={() => setSelectedReaction(rx.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-mono cursor-pointer transition-colors ${
                  selectedReaction === rx.id
                    ? 'bg-[#0F172A] dark:bg-[#F4F1EA] text-white dark:text-black font-semibold'
                    : 'border border-[#E2E8F0] dark:border-[#262A33] text-[#475569] dark:text-[#B8B3A8]'
                }`}
              >
                {rx.label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Reaction Lattice Canvas */}
          <div className="lg:col-span-6 p-4 rounded-xl bg-[#FFFFFF] dark:bg-[#0B0C0E] border border-[#E2E8F0] dark:border-[#262A33] space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-[#0F172A] dark:text-[#F4F1EA]">
                {currentRx.title}
              </span>
              <span className="text-[11px] font-mono text-[#059669] dark:text-[#34D399]">
                Стехиометрия реагентов
              </span>
            </div>

            <div className="h-48 w-full rounded-lg bg-white dark:bg-[#121418] border border-[#E2E8F0]/60 dark:border-[#262A33]/60 relative flex items-center justify-center">
              <svg viewBox="0 0 280 180" className="w-full h-full">
                {/* Covalent Bonds (single/double/triple visualization) */}
                {currentRx.bonds.map((b, i) => {
                  const fromAtom = currentRx.atoms.find((a) => a.id === b.from);
                  const toAtom = currentRx.atoms.find((a) => a.id === b.to);
                  if (!fromAtom || !toAtom) return null;
                  const offsets = b.order === 3 ? [-4, 0, 4] : b.order === 2 ? [-2.5, 2.5] : [0];
                  return (
                    <g key={i}>
                      {offsets.map((off, oi) => (
                        <line
                          key={oi}
                          x1={fromAtom.x}
                          y1={fromAtom.y + off}
                          x2={toAtom.x}
                          y2={toAtom.y + off}
                          stroke="#9CA3AF"
                          strokeWidth={b.order > 1 ? '1.8' : '3'}
                        />
                      ))}
                    </g>
                  );
                })}

                {/* Atoms */}
                {currentRx.atoms.map((atom) => (
                  <g key={atom.id}>
                    <circle cx={atom.x} cy={atom.y} r="13" fill={atom.color} />
                    <text
                      x={atom.x}
                      y={atom.y + 4}
                      textAnchor="middle"
                      fill="#FFFFFF"
                      fontSize="11"
                      fontWeight="bold"
                      fontFamily="monospace"
                    >
                      {atom.element}
                    </text>
                  </g>
                ))}
              </svg>
            </div>

            <p className="text-xs text-[#475569] dark:text-[#B8B3A8]">
              {currentRx.description}
            </p>
          </div>

          {/* Thermodynamics Calculation Bench */}
          <div className="lg:col-span-6 p-5 rounded-xl bg-[#FFFFFF] dark:bg-[#0B0C0E] border border-[#E2E8F0] dark:border-[#262A33] space-y-4">
            <div className="space-y-1">
              <div className="flex justify-between text-xs">
                <label
                  htmlFor="amar-reaction-temp-slider"
                  className="font-semibold text-[#0F172A] dark:text-[#F4F1EA]"
                >
                  Температура реакции T:
                </label>
                <span className="font-mono font-bold text-[#1D4ED8] dark:text-[#3B82F6]">
                  {reactionTempK} K ({reactionTempK - 273}°C)
                </span>
              </div>
              <input
                id="amar-reaction-temp-slider"
                type="range"
                min={200}
                max={1200}
                step={25}
                value={reactionTempK}
                aria-label="Температура реакции T"
                onChange={(e) => setReactionTempK(Number(e.target.value))}
                className="w-full accent-[#1D4ED8] cursor-pointer"
              />
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs">
              <div className="p-3 rounded-lg bg-white dark:bg-[#121418] border border-[#E2E8F0]/60 dark:border-[#262A33]/60">
                <div className="text-[10px] text-[#64748B] font-mono">Энтальпия (ΔH°)</div>
                <div className="font-mono text-base font-bold text-rose-600 dark:text-rose-400 mt-0.5">
                  {thermo.deltaH} кДж/моль
                </div>
                <div className="text-[10px] text-[#64748B] mt-1">
                  {thermo.isExothermic ? 'Экзотермическая' : 'Эндотермическая'}
                </div>
              </div>

              <div className="p-3 rounded-lg bg-white dark:bg-[#121418] border border-[#E2E8F0]/60 dark:border-[#262A33]/60">
                <div className="text-[10px] text-[#64748B] font-mono">Энергия Гиббса (ΔG°)</div>
                <div className="font-mono text-base font-bold text-[#0F172A] dark:text-[#F4F1EA] mt-0.5">
                  {thermo.deltaG} кДж/моль
                </div>
                <div
                  className={`text-[10px] font-semibold mt-1 ${
                    thermo.isSpontaneous ? 'text-[#059669] dark:text-[#34D399]' : 'text-amber-600 dark:text-amber-400'
                  }`}
                >
                  {thermo.isSpontaneous ? '✓ Самопроизвольно (ΔG < 0)' : '⚠️ Сдвиг к реагентам (ΔG ≥ 0)'}
                </div>
              </div>
            </div>

            <div className="p-3 rounded-lg border border-[#E2E8F0] dark:border-[#262A33] bg-white dark:bg-[#121418] text-xs space-y-1">
              <div className="font-mono font-semibold text-[#0F172A] dark:text-[#F4F1EA]">
                Формула Гиббса: ΔG = ΔH° − T·ΔS°
              </div>
              <p className="text-[11px] text-[#475569] dark:text-[#B8B3A8] leading-relaxed">
                При росте температуры T энтропийный член −T·ΔS° может изменить знак ΔG (например, в процессе Габера выше ~467 K прямая реакция теряет термодинамическую самопроизвольность).
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
