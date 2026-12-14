import React from 'react';
import { COGNITIVE_PHASES_ORDER } from '../../simulation/shivaCognitiveEngine.ts';
import { STUMP_POSITION } from '../../simulation/shivaWorldData.ts';
import type {
  ShivaAnimalState,
  ShivaCognitivePhase,
  ShivaPersistedState,
} from '../../types/shiva.ts';

const PHASE_LABELS: Record<ShivaCognitivePhase, string> = {
  perception: '1. Восприятие',
  analysis: '2. Анализ',
  memory_retrieval: '3. Извлечение памяти',
  goal_selection: '4. Выбор цели',
  planning: '5. Планирование',
  action: '6. Действие',
  evaluation: '7. Оценка результата',
  learning: '8. Обучение и адаптация',
};

export const ShivaArchiMindMonitor: React.FC<{
  state: ShivaPersistedState;
  userDirective: string | null | undefined;
  onSetDirective: (d: string | null) => void;
}> = ({ state, userDirective, onSetDirective }) => {
  const cog = state.cognitive!;
  const [directiveDraft, setDirectiveDraft] = React.useState(userDirective || '');

  return (
    <div className="space-y-6">
      {/* 8-Step Cognitive Cycle Strip */}
      <div className="rounded-xl border border-[#E2E8F0] bg-white p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E2E8F0] pb-3">
          <div>
            <h3 className="text-base font-semibold text-slate-900">
              ARCHIE MIND — Когнитивный цикл агента (8 фаз)
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Прозрачная трассировка восприятия, памяти, планирования и адаптации без имитации человеческих эмоций.
            </p>
          </div>
          <span className="font-mono text-xs text-slate-600 tabular-nums">
            Цикл #{cog.cycleCount} · Горизонт: {cog.goalHorizon}
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-2">
          {COGNITIVE_PHASES_ORDER.map((ph) => {
            const active = cog.phase === ph;
            return (
              <div
                key={ph}
                className={`p-2.5 rounded-lg border text-[11px] transition-colors ${
                  active
                    ? 'border-blue-600 bg-blue-50 text-blue-800 font-semibold'
                    : 'border-[#E2E8F0] bg-slate-50 text-slate-600'
                }`}
              >
                {PHASE_LABELS[ph]}
              </div>
            );
          })}
        </div>

        <div className="grid lg:grid-cols-12 gap-5 pt-2 text-xs">
          <div className="lg:col-span-6 space-y-3">
            <div className="p-3.5 rounded-lg bg-slate-50 border border-[#E2E8F0] space-y-1.5">
              <div className="text-slate-500 font-medium">Текущая цель Арчи</div>
              <div className="text-sm font-semibold text-slate-900">{cog.currentGoal}</div>
              <div className="text-slate-600 pt-1">
                <span className="font-medium text-slate-700">Активная гипотеза:</span>{' '}
                {cog.currentHypothesis}
              </div>
            </div>

            <div className="p-3.5 rounded-lg border border-[#E2E8F0] space-y-2">
              <div className="font-semibold text-slate-900">Текущий план действий</div>
              <ol className="space-y-1.5 list-decimal pl-4 text-slate-700">
                {cog.planSteps.map((step, i) => (
                  <li
                    key={`${step}-${i}`}
                    className={i === cog.activeStepIndex ? 'font-semibold text-blue-700' : ''}
                  >
                    {step}
                  </li>
                ))}
              </ol>
            </div>
          </div>

          <div className="lg:col-span-6 space-y-3">
            <div className="p-3.5 rounded-lg border border-[#E2E8F0] space-y-1.5">
              <div className="font-semibold text-slate-900">Восприятие среды (сенсоры)</div>
              <ul className="space-y-1 text-slate-700 list-disc pl-4">
                {cog.perceptions.map((p, idx) => (
                  <li key={`${idx}-${p.slice(0, 12)}`}>{p}</li>
                ))}
              </ul>
            </div>

            <div className="p-3.5 rounded-lg border border-[#E2E8F0] space-y-1.5">
              <div className="font-semibold text-slate-900">Извлечённые ориентиры памяти</div>
              <ul className="space-y-1 text-slate-600 list-disc pl-4">
                {cog.retrievedMemories.length === 0 ? (
                  <li>Базовые правила инициализации</li>
                ) : (
                  cog.retrievedMemories.map((rm, idx) => <li key={`${idx}-${rm.slice(0, 12)}`}>{rm}</li>)
                )}
              </ul>
            </div>

            <div className="p-3 rounded-lg border border-[#E2E8F0] bg-slate-50 flex flex-wrap items-center justify-between gap-2">
              <div className="font-mono text-[11px] text-slate-600 tabular-nums">
                Веса стратегий: Поиск {Math.round(cog.strategyWeights.foragingBias * 100)}% ·
                Смелость {Math.round(cog.strategyWeights.combatCourage * 100)}% ·
                База {Math.round(cog.strategyWeights.shelterPriority * 100)}% ·
                Техн. {Math.round(cog.strategyWeights.techFocus * 100)}%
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
          className="pt-3 border-t border-[#E2E8F0] flex flex-col sm:flex-row gap-2 text-xs"
        >
          <input
            type="text"
            value={directiveDraft}
            onChange={(e) => setDirectiveDraft(e.target.value)}
            placeholder="Дать Арчи долгосрочный ориентир (например: собрать ресурсы и сделать пистолет)..."
            className="flex-1 bg-slate-50 border border-[#E2E8F0] rounded-lg px-3.5 py-2 text-slate-900"
          />
          <button
            type="submit"
            className="px-4 py-2 rounded-lg bg-slate-900 text-white font-semibold cursor-pointer"
          >
            Назначить ориентир
          </button>
          {userDirective && (
            <button
              type="button"
              onClick={() => {
                setDirectiveDraft('');
                onSetDirective(null);
              }}
              className="px-3 py-2 rounded-lg border border-[#E2E8F0] text-slate-600 cursor-pointer"
            >
              Сбросить
            </button>
          )}
        </form>
      </div>

      {/* Learning from Outcomes & Failures */}
      <div className="rounded-xl border border-[#E2E8F0] bg-white p-5 space-y-3">
        <h3 className="text-sm font-semibold text-slate-900">
          Журнал обучения и адаптации на ошибках ({cog.learningEvents.length})
        </h3>
        {cog.learningEvents.length === 0 ? (
          <p className="text-xs text-slate-500">
            При возникновении травм, нехватки тепла или неудачных экспериментов Арчи сохранит вывод здесь и скорректирует веса поведения.
          </p>
        ) : (
          <div className="divide-y divide-[#E2E8F0] text-xs">
            {cog.learningEvents.map((ev) => (
              <div key={ev.id} className="py-2.5 space-y-1">
                <div className="font-semibold text-slate-900">{ev.lesson}</div>
                <div className="text-slate-600">Причина: {ev.cause}</div>
                <div className="text-blue-700 font-medium">Коррекция: {ev.adjustment}</div>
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
  // Map world coordinates [-20..20] -> [0..400] SVG
  const toSvg = (x: number, z: number) => ({
    cx: ((x + 20) / 40) * 400,
    cy: ((z + 20) / 40) * 320,
  });

  const archiPos = state.agents.archi.position;
  const archiPt = toSvg(archiPos.x, archiPos.z);
  const stumpPt = toSvg(STUMP_POSITION.x, STUMP_POSITION.z);
  const lakePt = toSvg(5.6, 4.4);

  const riverPathPoints: string[] = [];
  for (let z = -20; z <= 20; z += 2) {
    const rx = 2.5 * Math.sin(z * 0.18) + 4.8;
    const p = toSvg(rx, z);
    riverPathPoints.push(`${p.cx.toFixed(1)},${p.cy.toFixed(1)}`);
  }

  return (
    <div className="rounded-xl border border-[#E2E8F0] bg-white p-5 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-sm font-semibold text-slate-900">
            Пространственная 2D-карта долины SHIVA
          </h3>
          <p className="text-xs text-slate-500">
            Открытых зон: {(state.discoveredZones || []).length}/5 · Построек: {(state.structures || []).length}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3 text-[11px] text-slate-600">
          <span className="flex items-center gap-1">
            <span className="w-2.5 h-2.5 rounded-full bg-blue-600 inline-block" /> Арчи
          </span>
          <span className="flex items-center gap-1">
            <span className="w-2.5 h-2.5 rounded-sm bg-amber-600 inline-block" /> Постройки
          </span>
          <span className="flex items-center gap-1">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-600 inline-block" /> Ресурсы
          </span>
          <span className="flex items-center gap-1">
            <span className="w-2.5 h-2.5 rounded-full bg-rose-600 inline-block" /> Хищники
          </span>
        </div>
      </div>

      <div className="w-full overflow-hidden rounded-lg border border-[#E2E8F0] bg-slate-50">
        <svg viewBox="0 0 400 320" className="w-full h-72 select-none">
          {/* Grid */}
          {[80, 160, 240, 320].map((gx) => (
            <line key={`vx-${gx}`} x1={gx} y1={0} x2={gx} y2={320} stroke="#E2E8F0" strokeWidth={1} />
          ))}
          {[64, 128, 192, 256].map((gy) => (
            <line key={`hy-${gy}`} x1={0} y1={gy} x2={400} y2={gy} stroke="#E2E8F0" strokeWidth={1} />
          ))}

          {/* Lake & River */}
          <circle cx={lakePt.cx} cy={lakePt.cy} r={34} fill="#BAE6FD" opacity={0.85} />
          <polyline
            fill="none"
            stroke="#38BDF8"
            strokeWidth={11}
            strokeLinecap="round"
            points={riverPathPoints.join(' ')}
            opacity={0.75}
          />

          {/* Crystal Cave Marker */}
          <polygon
            points={`${toSvg(7.5, -8.5).cx},${toSvg(7.5, -8.5).cy - 8} ${toSvg(7.5, -8.5).cx + 7},${toSvg(7.5, -8.5).cy + 6} ${toSvg(7.5, -8.5).cx - 7},${toSvg(7.5, -8.5).cy + 6}`}
            fill="#0EA5E9"
          />

          {/* Stump */}
          <circle cx={stumpPt.cx} cy={stumpPt.cy} r={5} fill="#78350F" />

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
            return <circle key={n.id} cx={pt.cx} cy={pt.cy} r={3} fill={fill} opacity={0.85} />;
          })}

          {/* Built Structures */}
          {(state.structures || []).map((s) => {
            const pt = toSvg(s.x, s.z);
            return (
              <rect
                key={s.id}
                x={pt.cx - 5}
                y={pt.cy - 5}
                width={10}
                height={10}
                rx={2}
                fill="#D97706"
                stroke="#FFFFFF"
                strokeWidth={1.5}
              />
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
                  r={a.temperament === 'potentially_dangerous' ? 4.2 : 2.8}
                  fill={a.temperament === 'potentially_dangerous' ? '#DC2626' : '#8B5CF6'}
                />
              );
            })}

          {/* ARCHI */}
          <circle cx={archiPt.cx} cy={archiPt.cy} r={7} fill="#2563EB" stroke="#FFFFFF" strokeWidth={2} />
        </svg>
      </div>
    </div>
  );
};
