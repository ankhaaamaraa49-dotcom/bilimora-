import React from 'react';
import { COGNITIVE_PHASES_ORDER } from '../../simulation/shivaCognitiveEngine.ts';
import { STUMP_POSITION } from '../../simulation/shivaWorldData.ts';
import type {
  ShivaAnimalState,
  ShivaPersistedState,
} from '../../types/shiva.ts';
import { useLanguage } from '../../i18n/LanguageContext.tsx';
import {
  SHIVA_COGNITIVE_PHASE_LABELS,
  SHIVA_HORIZON_LABELS,
} from '../../i18n/shivaTranslations.ts';

export const ShivaArchiMindMonitor: React.FC<{
  state: ShivaPersistedState;
  userDirective: string | null | undefined;
  onSetDirective: (d: string | null) => void;
}> = ({ state, userDirective, onSetDirective }) => {
  const { lang, tr } = useLanguage();
  const cog = state.cognitive!;
  const [directiveDraft, setDirectiveDraft] = React.useState(userDirective || '');

  const weightMetrics = [
    {
      label: tr('Поиск ресурсов', 'Нөөц хайх', 'Resource Foraging'),
      value: Math.round(cog.strategyWeights.foragingBias * 100),
      color: '#059669',
    },
    {
      label: tr('Смелость в бою', 'Тулааны зориг', 'Combat Courage'),
      value: Math.round(cog.strategyWeights.combatCourage * 100),
      color: '#DC2626',
    },
    {
      label: tr('Приоритет базы', 'Баазын тэргүүлэл', 'Base Priority'),
      value: Math.round(cog.strategyWeights.shelterPriority * 100),
      color: '#D97706',
    },
    {
      label: tr('Технологический фокус', 'Технологийн чиглэл', 'Tech Focus'),
      value: Math.round(cog.strategyWeights.techFocus * 100),
      color: '#2563EB',
    },
  ];

  const horizonLabel = SHIVA_HORIZON_LABELS[cog.goalHorizon]?.[lang] || cog.goalHorizon;

  return (
    <div className="space-y-6">
      {/* 8-Step Cognitive Cycle Strip */}
      <div className="rounded-2xl border border-[#E2E8F0] dark:border-[#262A33] bg-white dark:bg-[#121418] p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E2E8F0] dark:border-[#262A33] pb-3.5">
          <div>
            <h3 className="text-base font-semibold text-slate-900 dark:text-[#F4F1EA]">
              {tr(
                'ARCHIE MIND — Когнитивный цикл агента (8 фаз)',
                'ARCHIE MIND — Агентын танин мэдэхүйн мөчлөг (8 үе шат)',
                'ARCHIE MIND — Agent Cognitive Cycle (8 Phases)'
              )}
            </h3>
            <p className="text-xs text-slate-500 dark:text-[#848077] mt-0.5">
              {tr(
                'Прозрачная трассировка восприятия, памяти, планирования и адаптации без имитации человеческих эмоций.',
                'Хүний сэтгэл хөдлөлийг дуурайхгүйгээр мэдрэхүй, ой санамж, төлөвлөлт ба дасан зохицлын ил тод мөрдөлт.',
                'Transparent trace of perception, memory retrieval, planning, and adaptation without simulating human emotions.'
              )}
            </p>
          </div>
          <span className="font-mono text-xs text-slate-600 dark:text-[#B8B3A8] tabular-nums">
            {tr('Цикл', 'Мөчлөг', 'Cycle')} #{cog.cycleCount} · {tr('Горизонт', 'Хязгаар', 'Horizon')}: {horizonLabel}
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-2.5">
          {COGNITIVE_PHASES_ORDER.map((ph, idx) => {
            const active = cog.phase === ph;
            return (
              <div
                key={ph}
                className={`p-3 rounded-xl border text-xs transition-colors ${
                  active
                    ? 'border-blue-600 dark:border-[#3B82F6] bg-blue-50/70 dark:bg-blue-950/30 text-blue-900 dark:text-[#93C5FD] font-semibold shadow-xs'
                    : 'border-[#E2E8F0] dark:border-[#262A33] bg-slate-50/60 dark:bg-[#171A21] text-slate-600 dark:text-[#B8B3A8]'
                }`}
              >
                <div className={`font-mono text-[10px] tabular-nums mb-1 ${active ? 'text-blue-600 dark:text-[#60A5FA]' : 'text-slate-400 dark:text-[#64748B]'}`}>
                  0{idx + 1}
                </div>
                <div className="truncate">{SHIVA_COGNITIVE_PHASE_LABELS[ph][lang]}</div>
              </div>
            );
          })}
        </div>

        <div className="grid lg:grid-cols-12 gap-5 pt-1 text-xs">
          <div className="lg:col-span-6 space-y-4">
            <div className="p-4 rounded-xl bg-slate-50/80 dark:bg-[#171A21] border border-[#E2E8F0] dark:border-[#262A33] space-y-2">
              <div className="text-slate-500 dark:text-[#848077] font-medium">
                {tr('Текущая цель Арчи', 'Арчигийн одоогийн зорилго', 'ARCHI’s Current Goal')}
              </div>
              <div className="text-sm font-semibold text-slate-900 dark:text-[#F4F1EA] leading-snug">{cog.currentGoal}</div>
              <div className="text-slate-600 dark:text-[#B8B3A8] pt-1 border-t border-slate-200/70 dark:border-[#262A33] leading-relaxed">
                <span className="font-medium text-slate-800 dark:text-[#F4F1EA]">
                  {tr('Активная гипотеза:', 'Идэвхтэй таамаглал:', 'Active Hypothesis:')}
                </span>{' '}
                {cog.currentHypothesis}
              </div>
            </div>

            <div className="p-4 rounded-xl border border-[#E2E8F0] dark:border-[#262A33] space-y-2.5">
              <div className="font-semibold text-slate-900 dark:text-[#F4F1EA]">
                {tr('Текущий план действий', 'Одоогийн үйлдлийн төлөвлөгөө', 'Current Action Plan')}
              </div>
              <ol className="space-y-2 text-slate-700 dark:text-[#B8B3A8]">
                {cog.planSteps.map((step, i) => (
                  <li
                    key={`${step}-${i}`}
                    className={`flex items-start gap-2.5 ${
                      i === cog.activeStepIndex ? 'font-semibold text-blue-700 dark:text-[#60A5FA]' : 'text-slate-600 dark:text-[#B8B3A8]'
                    }`}
                  >
                    <span className="font-mono text-[11px] tabular-nums mt-0.5 text-slate-400 dark:text-[#64748B]">
                      0{i + 1}
                    </span>
                    <span className="leading-relaxed">{step}</span>
                  </li>
                ))}
              </ol>
            </div>
          </div>

          <div className="lg:col-span-6 space-y-4">
            <div className="p-4 rounded-xl border border-[#E2E8F0] dark:border-[#262A33] space-y-2">
              <div className="font-semibold text-slate-900 dark:text-[#F4F1EA]">
                {tr('Восприятие среды (сенсоры)', 'Орчны мэдрэхүй (мэдрэгч)', 'Environment Perception (Sensors)')}
              </div>
              <ul className="space-y-1.5 text-slate-700 dark:text-[#B8B3A8] list-disc pl-4">
                {cog.perceptions.map((p, idx) => (
                  <li key={`${idx}-${p.slice(0, 12)}`}>{p}</li>
                ))}
              </ul>
            </div>

            <div className="p-4 rounded-xl border border-[#E2E8F0] dark:border-[#262A33] space-y-2">
              <div className="font-semibold text-slate-900 dark:text-[#F4F1EA]">
                {tr('Извлечённые ориентиры памяти', 'Сэргээсэн ой санамжийн чиглэл', 'Retrieved Memory Anchors')}
              </div>
              <ul className="space-y-1.5 text-slate-600 dark:text-[#B8B3A8] list-disc pl-4">
                {cog.retrievedMemories.length === 0 ? (
                  <li>{tr('Базовые правила инициализации', 'Эхлүүлэх суурь дүрэм', 'Baseline initialization rules')}</li>
                ) : (
                  cog.retrievedMemories.map((rm, idx) => <li key={`${idx}-${rm.slice(0, 12)}`}>{rm}</li>)
                )}
              </ul>
            </div>

            <div className="p-4 rounded-xl border border-[#E2E8F0] dark:border-[#262A33] bg-slate-50/70 dark:bg-[#171A21] space-y-2.5">
              <div className="font-semibold text-slate-900 dark:text-[#F4F1EA]">
                {tr('Адаптивные веса стратегий', 'Стратегийн дасан зохицох жин', 'Adaptive Strategy Weights')}
              </div>
              <div className="grid grid-cols-2 gap-x-5 gap-y-2">
                {weightMetrics.map((wm) => (
                  <div key={wm.label} className="space-y-1">
                    <div className="flex justify-between text-[11px]">
                      <span className="text-slate-600 dark:text-[#B8B3A8]">{wm.label}</span>
                      <span className="font-mono font-semibold text-slate-900 dark:text-[#F4F1EA] tabular-nums">{wm.value}%</span>
                    </div>
                    <div className="h-1 rounded-sm bg-slate-200/80 dark:bg-[#262A33] overflow-hidden">
                      <div className="h-full" style={{ width: `${wm.value}%`, backgroundColor: wm.color }} />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* User Task Directive */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            onSetDirective(directiveDraft.trim() || null);
          }}
          className="pt-4 border-t border-[#E2E8F0] dark:border-[#262A33] flex flex-col sm:flex-row gap-2.5 text-xs"
        >
          <input
            type="text"
            value={directiveDraft}
            onChange={(e) => setDirectiveDraft(e.target.value)}
            placeholder={tr(
              'Дать Арчи долгосрочный ориентир (например: собрать ресурсы и сделать пистолет)...',
              'Арчид урт хугацааны зорилт өгөх (жнь: нөөц цуглуулж гар буу угсрах)...',
              'Give ARCHI a long-term mission directive (e.g., gather ore and build the pistol)...'
            )}
            className="flex-1 bg-slate-50 dark:bg-[#0B0C0E] border border-[#E2E8F0] dark:border-[#262A33] rounded-lg px-3.5 py-2.5 text-slate-900 dark:text-[#F4F1EA] focus:bg-white dark:focus:bg-[#121418] focus:outline-none focus:border-blue-600"
          />
          <button
            type="submit"
            className="px-4 py-2.5 rounded-lg bg-slate-900 dark:bg-[#1D4ED8] hover:bg-slate-800 dark:hover:bg-[#1E40AF] text-white font-semibold cursor-pointer transition-colors whitespace-nowrap"
          >
            {tr('Назначить ориентир', 'Зорилт тогтоох', 'Assign Directive')}
          </button>
          {userDirective && (
            <button
              type="button"
              onClick={() => {
                setDirectiveDraft('');
                onSetDirective(null);
              }}
              className="px-3.5 py-2.5 rounded-lg border border-[#E2E8F0] dark:border-[#262A33] hover:bg-slate-50 dark:hover:bg-[#1A1D23] text-slate-600 dark:text-[#B8B3A8] cursor-pointer whitespace-nowrap"
            >
              {tr('Сбросить', 'Цуцлах', 'Clear')}
            </button>
          )}
        </form>
      </div>

      {/* Learning from Outcomes & Failures */}
      <div className="rounded-2xl border border-[#E2E8F0] dark:border-[#262A33] bg-white dark:bg-[#121418] p-6 space-y-3">
        <h3 className="text-sm font-semibold text-slate-900 dark:text-[#F4F1EA]">
          {tr('Журнал обучения и адаптации на ошибках', 'Алдаанаас суралцах ба дасан зохицох бүртгэл', 'Failure Analysis & Adaptation Log')} ({cog.learningEvents.length})
        </h3>
        {cog.learningEvents.length === 0 ? (
          <p className="text-xs text-slate-500 dark:text-[#848077] leading-relaxed">
            {tr(
              'При возникновении травм, нехватки тепла или неудачных экспериментов Арчи сохранит вывод здесь и скорректирует веса поведения.',
              'Гэмтэл, дааралт эсвэл амжилтгүй туршилтын үед Арчи энд дүгнэлтээ хадгалж, зан төлөвийн жингээ шинэчилнэ.',
              'Whenever injuries, cold exposure, or failed experiments occur, ARCHI logs lessons here and adjusts behavior weights.'
            )}
          </p>
        ) : (
          <div className="divide-y divide-[#E2E8F0] dark:divide-[#262A33] text-xs">
            {cog.learningEvents.map((ev) => (
              <div key={ev.id} className="py-3 space-y-1">
                <div className="font-semibold text-slate-900 dark:text-[#F4F1EA]">{ev.lesson}</div>
                <div className="text-slate-600 dark:text-[#B8B3A8]">
                  {tr('Причина:', 'Шалтгаан:', 'Cause:')} {ev.cause}
                </div>
                <div className="text-blue-700 dark:text-[#60A5FA] font-medium">
                  {tr('Коррекция:', 'Засвар:', 'Adjustment:')} {ev.adjustment}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export const ShivaSpatialMap2D: React.FC<{
  state: ShivaPersistedState;
  animals: ShivaAnimalState[];
}> = ({ state, animals }) => {
  const { tr } = useLanguage();
  // Map world coordinates [-20..20] -> [0..600 x 360] SVG
  const W = 600;
  const H = 360;
  const toSvg = (x: number, z: number) => ({
    cx: ((x + 20) / 40) * W,
    cy: ((z + 20) / 40) * H,
  });

  const archiPos = state.agents.archi.position;
  const archiHeading = state.agents.archi.headingRad || 0;
  const archiPt = toSvg(archiPos.x, archiPos.z);
  const stumpPt = toSvg(STUMP_POSITION.x, STUMP_POSITION.z);
  const lakePt = toSvg(5.6, 4.4);
  const cavePt = toSvg(7.5, -8.5);

  // Field-of-view orientation cone for ARCHI
  const fovLen = 34;
  const fovSpread = 0.42;
  const dirAngle = Math.atan2(Math.cos(archiHeading), Math.sin(archiHeading));
  const fovX1 = archiPt.cx + Math.cos(dirAngle - fovSpread) * fovLen;
  const fovY1 = archiPt.cy + Math.sin(dirAngle - fovSpread) * fovLen;
  const fovX2 = archiPt.cx + Math.cos(dirAngle + fovSpread) * fovLen;
  const fovY2 = archiPt.cy + Math.sin(dirAngle + fovSpread) * fovLen;

  const riverPathPoints: string[] = [];
  for (let z = -20; z <= 20; z += 1.5) {
    const rx = 2.5 * Math.sin(z * 0.18) + 4.8;
    const p = toSvg(rx, z);
    riverPathPoints.push(`${p.cx.toFixed(1)},${p.cy.toFixed(1)}`);
  }

  return (
    <div className="rounded-2xl border border-[#E2E8F0] dark:border-[#262A33] bg-white dark:bg-[#121418] p-6 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-base font-semibold text-slate-900 dark:text-[#F4F1EA]">
            {tr(
              'Пространственная топографическая карта долины SHIVA',
              'SHIVA хөндийн орон зайн байр зүйн зураг',
              'SHIVA Valley Spatial Topographic Map'
            )}
          </h3>
          <p className="text-xs text-slate-500 dark:text-[#848077] mt-0.5">
            {tr('Открытых зон:', 'Нээсэн бүс:', 'Discovered zones:')} {(state.discoveredZones || []).length}/5 ·{' '}
            {tr('Построек:', 'Барилга:', 'Structures:')} {(state.structures || []).length} ·{' '}
            {tr('Координаты Арчи:', 'Арчигийн координат:', 'ARCHI coords:')} ({archiPos.x.toFixed(1)}, {archiPos.z.toFixed(1)})
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-4 text-[11px] text-slate-600 dark:text-[#B8B3A8]">
          <span className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-xs bg-blue-600 inline-block" /> {tr('Арчи', 'Арчи', 'ARCHI')}
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-xs bg-amber-600 inline-block" /> {tr('Постройки', 'Барилгууд', 'Structures')}
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-xs bg-emerald-600 inline-block" /> {tr('Ресурсы', 'Нөөц', 'Resources')}
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-xs bg-rose-600 inline-block" /> {tr('Хищники', 'Махчин', 'Predators')}
          </span>
        </div>
      </div>

      <div className="w-full overflow-hidden rounded-xl border border-[#E2E8F0] dark:border-[#262A33] bg-[#FAFBFD] dark:bg-[#0B0C0E]">
        <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-80 select-none">
          <defs>
            <radialGradient id="shivaLakeGrad" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#7DD3FC" stopOpacity="0.85" />
              <stop offset="100%" stopColor="#BAE6FD" stopOpacity="0.45" />
            </radialGradient>
            <radialGradient id="shivaFovGrad" cx="0%" cy="50%" r="100%">
              <stop offset="0%" stopColor="#2563EB" stopOpacity="0.28" />
              <stop offset="100%" stopColor="#2563EB" stopOpacity="0.02" />
            </radialGradient>
          </defs>

          {/* Subtle Topographic Coordinate Grid */}
          {[120, 240, 360, 480].map((gx) => (
            <line key={`vx-${gx}`} x1={gx} y1={0} x2={gx} y2={H} stroke="#E2E8F0" strokeWidth={0.8} strokeDasharray="3 3" />
          ))}
          {[72, 144, 216, 288].map((gy) => (
            <line key={`hy-${gy}`} x1={0} y1={gy} x2={W} y2={gy} stroke="#E2E8F0" strokeWidth={0.8} strokeDasharray="3 3" />
          ))}

          {/* Topographic Ridge Contour Rings (North Hills & West Slope) */}
          <ellipse cx={W * 0.2} cy={H * 0.14} rx={110} ry={48} fill="none" stroke="#E2E8F0" strokeWidth={1} />
          <ellipse cx={W * 0.2} cy={H * 0.14} rx={72} ry={30} fill="none" stroke="#CBD5E1" strokeWidth={0.9} />
          <ellipse cx={W * 0.8} cy={H * 0.16} rx={120} ry={54} fill="none" stroke="#E2E8F0" strokeWidth={1} />
          <ellipse cx={W * 0.8} cy={H * 0.16} rx={76} ry={32} fill="none" stroke="#CBD5E1" strokeWidth={0.9} />

          {/* Soft Clearing Ring */}
          <circle cx={stumpPt.cx} cy={stumpPt.cy} r={44} fill="#EFF6FF" opacity={0.55} stroke="#BFDBFE" strokeWidth={1} />

          {/* Lake & River */}
          <circle cx={lakePt.cx} cy={lakePt.cy} r={44} fill="url(#shivaLakeGrad)" stroke="#7DD3FC" strokeWidth={1} />
          <polyline
            fill="none"
            stroke="#38BDF8"
            strokeWidth={13}
            strokeLinecap="round"
            strokeLinejoin="round"
            points={riverPathPoints.join(' ')}
            opacity={0.55}
          />
          <polyline
            fill="none"
            stroke="#0EA5E9"
            strokeWidth={2}
            strokeLinecap="round"
            strokeLinejoin="round"
            points={riverPathPoints.join(' ')}
            opacity={0.4}
          />

          {/* Cartographic Zone Labels */}
          <text x={stumpPt.cx} y={stumpPt.cy + 24} textAnchor="middle" fontSize="9.5" fill="#475569" fontWeight="600">
            {tr('Поляна у пенька', 'Хожуулын цэвэрлэгээ', 'Stump Clearing')}
          </text>
          <text x={lakePt.cx} y={lakePt.cy + 56} textAnchor="middle" fontSize="9" fill="#0369A1" fontWeight="500">
            {tr('Восточное озеро', 'Зүүн нуур', 'Eastern Lake')}
          </text>
          <text x={cavePt.cx} y={cavePt.cy - 14} textAnchor="middle" fontSize="9" fill="#0284C7" fontWeight="600">
            {tr('Кристальная пещера', 'Талст агуй', 'Crystal Cave')}
          </text>

          {/* Crystal Cave Diamond Marker */}
          <polygon
            points={`${cavePt.cx},${cavePt.cy - 9} ${cavePt.cx + 8},${cavePt.cy} ${cavePt.cx},${cavePt.cy + 9} ${cavePt.cx - 8},${cavePt.cy}`}
            fill="#0EA5E9"
            stroke="#FFFFFF"
            strokeWidth={1.5}
          />

          {/* Study Stump */}
          <circle cx={stumpPt.cx} cy={stumpPt.cy} r={7} fill="#92400E" stroke="#FFFFFF" strokeWidth={1.8} />
          <circle cx={stumpPt.cx} cy={stumpPt.cy} r={3} fill="#D97706" />

          {/* World Resource Nodes */}
          {(state.worldNodes || []).map((n) => {
            if (n.depleted) return null;
            const pt = toSvg(n.x, n.z);
            const fill =
              n.kind === 'tree'
                ? '#15803D'
                : n.kind === 'berry_bush' || n.kind === 'herb_patch'
                ? '#10B981'
                : n.kind === 'crystal_vein'
                ? '#0284C7'
                : '#64748B';
            return <circle key={n.id} cx={pt.cx} cy={pt.cy} r={3.6} fill={fill} opacity={0.88} stroke="#FFFFFF" strokeWidth={0.8} />;
          })}

          {/* Built Structures */}
          {(state.structures || []).map((s) => {
            const pt = toSvg(s.x, s.z);
            return (
              <g key={s.id}>
                <rect
                  x={pt.cx - 6}
                  y={pt.cy - 6}
                  width={12}
                  height={12}
                  rx={3}
                  fill="#D97706"
                  stroke="#FFFFFF"
                  strokeWidth={1.6}
                />
              </g>
            );
          })}

          {/* Animals */}
          {animals
            .filter((a) => a.alive)
            .map((a) => {
              const pt = toSvg(a.x, a.z);
              return (
                <circle
                  key={a.id}
                  cx={pt.cx}
                  cy={pt.cy}
                  r={a.temperament === 'potentially_dangerous' ? 4.8 : 3.2}
                  fill={a.temperament === 'potentially_dangerous' ? '#DC2626' : '#7C3AED'}
                  stroke="#FFFFFF"
                  strokeWidth={1}
                />
              );
            })}

          {/* ARCHI Field-of-View Cone & Position */}
          <polygon
            points={`${archiPt.cx},${archiPt.cy} ${fovX1.toFixed(1)},${fovY1.toFixed(1)} ${fovX2.toFixed(1)},${fovY2.toFixed(1)}`}
            fill="#2563EB"
            opacity={0.18}
          />
          <circle cx={archiPt.cx} cy={archiPt.cy} r={11} fill="#2563EB" opacity={0.15} />
          <circle cx={archiPt.cx} cy={archiPt.cy} r={7} fill="#2563EB" stroke="#FFFFFF" strokeWidth={2.2} />

          {/* Compass & Scale Legend */}
          <g transform={`translate(${W - 46}, 28)`}>
            <circle cx={0} cy={0} r={14} fill="#FFFFFF" stroke="#E2E8F0" strokeWidth={1} />
            <path d="M 0 -10 L 3.5 2 L 0 -1 L -3.5 2 Z" fill="#2563EB" />
            <text x={0} y={10} textAnchor="middle" fontSize="7" fill="#64748B" fontWeight="600">
              N
            </text>
          </g>
          <g transform={`translate(18, ${H - 18})`}>
            <line x1={0} y1={0} x2={60} y2={0} stroke="#64748B" strokeWidth={1.5} />
            <line x1={0} y1={-3} x2={0} y2={3} stroke="#64748B" strokeWidth={1.5} />
            <line x1={60} y1={-3} x2={60} y2={3} stroke="#64748B" strokeWidth={1.5} />
            <text x={30} y={-5} textAnchor="middle" fontSize="8" fill="#64748B" fontFamily="monospace">
              {tr('4 м', '4 м', '4 m')}
            </text>
          </g>
        </svg>
      </div>
    </div>
  );
};
