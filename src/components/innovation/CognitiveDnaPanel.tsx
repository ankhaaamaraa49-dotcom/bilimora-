import React, { useMemo, useState } from 'react';
import { ArrowRight, RefreshCw, Compass, Download, Target } from 'lucide-react';
import type { UserCognitiveProfile } from '../../types.ts';
import type { InnovationProgress } from './innovationProgress.ts';
import { useLanguage } from '../../i18n/LanguageContext.tsx';
import {
  computeCognitiveDnaSnapshot,
  type DnaReflection,
} from './cognitiveDnaHelpers.ts';

interface CognitiveDnaPanelProps {
  profile: UserCognitiveProfile | null;
  progress?: InnovationProgress;
  onJumpToCognitiveEngine?: () => void;
  onOpenErrorIntel: () => void;
  onOpenDiscovery: () => void;
  onOpenUniverse?: () => void;
  onOpenCouncil?: () => void;
}

interface DnaDimension {
  id: 'logic_chain' | 'perception' | 'strategy' | 'abstraction' | 'error_awareness';
  label: string;
  score: number;
  hasData: boolean;
  note: string;
}

const LOCAL_DNA_KEY = 'bilimora_cognitive_dna_log_v1';

function loadReflections(): DnaReflection[] {
  try {
    const raw = localStorage.getItem(LOCAL_DNA_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.slice(0, 24) : [];
  } catch {
    return [];
  }
}

export const CognitiveDnaPanel: React.FC<CognitiveDnaPanelProps> = ({
  profile,
  progress,
  onJumpToCognitiveEngine,
  onOpenErrorIntel,
  onOpenDiscovery,
  onOpenUniverse,
  onOpenCouncil,
}) => {
  const { tr } = useLanguage();
  const [reflections, setReflections] = useState<DnaReflection[]>(loadReflections);
  const [selectedStrategy, setSelectedStrategy] = useState<DnaReflection['strategy']>('first_principles');
  const [note, setNote] = useState('');

  const lawsCount = progress?.lawsDiscovered.length ?? 0;
  const errorsPassed = progress?.errorDrillsPassed.length ?? 0;
  const galaxiesCount = progress?.galaxiesExplored.length ?? 0;
  const debatesCount = progress?.councilDebates ?? 0;
  const researchCount = progress?.researchReviews ?? 0;

  const snapshot = useMemo(
    () => computeCognitiveDnaSnapshot(profile, progress, reflections),
    [profile, progress, reflections]
  );

  const dimensionMeta: Record<DnaDimension['id'], { label: string; note: string }> = useMemo(
    () => ({
      logic_chain: {
        label: tr('Логические цепочки', 'Логик гинж', 'Logic Chains'),
        note: tr('Как вы связываете шаги вывода без скачков.', 'Алхам алгасалгүй дүгнэлт холбох чадвар.', 'How cleanly you link deduction steps without jumps.'),
      },
      perception: {
        label: tr('Восприятие нового', 'Шинэ мэдээлэл хүлээн авалт', 'New Info Intake'),
        note: tr('Скорость выделения структуры в незнакомой теме.', 'Танил бус сэдвийн бүтцийг ялгах хурд.', 'How fast you extract structure from unfamiliar concepts.'),
      },
      strategy: {
        label: tr('Гибкость стратегий', 'Арга барилын уян хатан байдал', 'Strategy Flexibility'),
        note: tr('Способность менять подход: график, формула, модель.', 'График, томьёо, загвар хооронд шилжих чадвар.', 'Switching smoothly between visual, algebraic, and experimental views.'),
      },
      abstraction: {
        label: tr('Рост абстракции', 'Хийсвэрлэх чадвар', 'Abstraction Growth'),
        note: tr('Перенос принципа на задачу из другой области.', 'Зарчмыг өөр салбарын бодлогод шилжүүлэх байдал.', 'Transferring core principles across unfamiliar domains.'),
      },
      error_awareness: {
        label: tr('Контроль ошибок', 'Алдааны хяналт', 'Error Awareness'),
        note: tr('Частота проверки единиц, знаков и крайних случаев.', 'Нэгж, тэмдэг ба хязгаарын утгыг шалгах дадал.', 'Frequency of checking units, signs, and boundary cases.'),
      },
    }),
    [tr]
  );

  const dimensions: DnaDimension[] = useMemo(
    () =>
      snapshot.dimensions.map((d) => ({
        ...d,
        label: dimensionMeta[d.id].label,
        note: dimensionMeta[d.id].note,
      })),
    [snapshot.dimensions, dimensionMeta]
  );

  const weakest = useMemo(
    () => dimensions.find((d) => d.id === snapshot.weakestId) || dimensions[0],
    [dimensions, snapshot.weakestId]
  );

  const sparkPoints = snapshot.sparkPoints;
  const sparkW = 240;
  const sparkH = 44;
  const sparkPath =
    sparkPoints.length >= 2
      ? sparkPoints
          .map((val, i) => {
            const x = (i / (sparkPoints.length - 1)) * (sparkW - 8) + 4;
            const y = sparkH - 6 - (val / 100) * (sparkH - 12);
            return `${i === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${y.toFixed(1)}`;
          })
          .join(' ')
      : '';

  // SVG Radar coordinates
  const size = 260;
  const cx = size / 2;
  const cy = size / 2;
  const maxR = 92;
  const angleStep = (Math.PI * 2) / dimensions.length;

  const polygonPoints = dimensions
    .map((d, i) => {
      const r = (d.score / 100) * maxR;
      const a = -Math.PI / 2 + i * angleStep;
      return `${(cx + Math.cos(a) * r).toFixed(1)},${(cy + Math.sin(a) * r).toFixed(1)}`;
    })
    .join(' ');

  const gridRings = [0.25, 0.5, 0.75, 1];
  const strategyCounts = snapshot.strategyCounts;

  const handleSaveReflection = (e: React.FormEvent) => {
    e.preventDefault();
    if (!note.trim()) return;
    const entry: DnaReflection = {
      id: `dna_${Date.now()}`,
      strategy: selectedStrategy,
      note: note.trim().slice(0, 240),
      ts: new Date().toISOString().slice(0, 10),
    };
    const next = [entry, ...reflections].slice(0, 24);
    setReflections(next);
    setNote('');
    try {
      localStorage.setItem(LOCAL_DNA_KEY, JSON.stringify(next));
    } catch {}
  };

  const handleExportJson = () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      hasAnyEvidence: snapshot.hasAnyEvidence,
      dimensions: dimensions.map((d) => ({
        id: d.id,
        label: d.label,
        score: d.hasData ? d.score : null,
        hasData: d.hasData,
      })),
      strategies: strategyCounts,
      reflections,
      progress: progress ?? null,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `bilimora-cognitive-dna-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const strategyLabels: Record<DnaReflection['strategy'], string> = {
    first_principles: tr('От первых принципов', 'Анхдагч зарчмаар', 'First principles'),
    visual: tr('Визуально и схематично', 'Харааны ба схемчлэл', 'Visual & schematic'),
    algebraic: tr('Алгебраически', 'Алгебрийн аргаар', 'Algebraic derivation'),
    experimental: tr('Через эксперимент', 'Туршилтаар', 'Experimental probing'),
  };

  const handleWeakestAction = () => {
    if (weakest.id === 'error_awareness') onOpenErrorIntel();
    else if (weakest.id === 'logic_chain' && onOpenCouncil) onOpenCouncil();
    else if (weakest.id === 'perception' && onOpenUniverse) onOpenUniverse();
    else onOpenDiscovery();
  };

  return (
    <div className="space-y-6">
      {/* Header summary */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-5 border-b border-[#E2E8F0] dark:border-[#262A33]">
        <div>
          <p className="text-xs font-mono text-[#64748B] dark:text-[#848077] mb-1">
            {tr('Приоритет 01 · Не IQ-тест · Живая модель навыков мышления', 'Эрэмбэ 01 · IQ тест биш · Хувьсан өөрчлөгдөх сэтгэлгээний загвар', 'Priority 01 · Not an IQ test · Evolving model of thinking skills')}
          </p>
          <h3 className="font-serif text-2xl font-bold text-[#0F172A] dark:text-[#F4F1EA]">
            Cognitive DNA
          </h3>
          <p className="mt-1 text-sm text-[#475569] dark:text-[#B8B3A8] max-w-2xl">
            {tr(
              'Динамический профиль того, как вы строите логические цепочки, воспринимаете новое, выбираете стратегии, абстрагируете и отслеживаете повторяющиеся ошибки.',
              'Логик гинж байгуулах, шинэ мэдээлэл ойлгох, стратеги сонгох, хийсвэрлэх болон давтагдах алдаагаа хянах динамик загвар.',
              'A dynamic model of how you build logic chains, absorb new concepts, pick strategies, grow abstraction, and catch recurring errors.'
            )}
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={onOpenDiscovery}
            className="px-3.5 py-2 rounded-lg bg-[#1D4ED8] hover:bg-[#1E40AF] text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
          >
            <span>{tr('Открыть закон в Discovery', 'Discovery-д хууль нээх', 'Discover a law')}</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={handleExportJson}
            className="px-3.5 py-2 rounded-lg border border-[#E2E8F0] dark:border-[#262A33] text-xs font-semibold text-[#0F172A] dark:text-[#F4F1EA] hover:bg-[#F8FAFC] dark:hover:bg-[#1A1D23] cursor-pointer flex items-center gap-1.5 whitespace-nowrap shrink-0"
          >
            <Download className="w-3.5 h-3.5" />
            <span>{tr('Экспорт JSON', 'JSON татах', 'Export JSON')}</span>
          </button>
        </div>
      </div>

      {/* Live activity strip from across Bilimora Next-Gen */}
      {progress && (
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
          {[
            { label: tr('Законы', 'Хууль', 'Laws'), val: `${lawsCount}/4` },
            { label: tr('Ошибки', 'Алдаа', 'Error Drills'), val: `${errorsPassed}/5` },
            { label: tr('Галактики', 'Галактик', 'Galaxies'), val: `${galaxiesCount}/6` },
            { label: tr('Советы ИИ', 'AI Зөвлөл', 'Debates'), val: `${debatesCount}` },
            { label: tr('Исследования', 'Судалгаа', 'Reviews'), val: `${researchCount}` },
          ].map((stat) => (
            <div key={stat.label} className="p-3 rounded-lg border border-[#E2E8F0] dark:border-[#262A33] bg-[#F8FAFC] dark:bg-[#121418]">
              <div className="text-[11px] font-mono text-[#64748B] dark:text-[#848077]">{stat.label}</div>
              <div className="mt-0.5 font-mono text-base font-bold text-[#0F172A] dark:text-[#F4F1EA] tabular-nums">{stat.val}</div>
            </div>
          ))}
        </div>
      )}

      {/* Main 2-column grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Radar + Sparkline */}
        <div className="lg:col-span-5 space-y-4">
          <div className="p-6 rounded-xl border border-[#E2E8F0] dark:border-[#262A33] bg-[#F8FAFC]/70 dark:bg-[#0B0C0E] flex flex-col items-center">
            <svg
              viewBox={`0 0 ${size} ${size}`}
              className="w-full max-w-[270px] h-auto"
              role="img"
              aria-label="Cognitive DNA Radar"
            >
              {gridRings.map((scale) => {
                const pts = dimensions
                  .map((_, i) => {
                    const a = -Math.PI / 2 + i * angleStep;
                    return `${(cx + Math.cos(a) * maxR * scale).toFixed(1)},${(cy + Math.sin(a) * maxR * scale).toFixed(1)}`;
                  })
                  .join(' ');
                return (
                  <polygon
                    key={scale}
                    points={pts}
                    fill="none"
                    stroke="currentColor"
                    className="text-[#CBD5E1] dark:text-[#262A33]"
                    strokeWidth="1"
                  />
                );
              })}

              {dimensions.map((d, i) => {
                const a = -Math.PI / 2 + i * angleStep;
                const x2 = cx + Math.cos(a) * maxR;
                const y2 = cy + Math.sin(a) * maxR;
                const lx = cx + Math.cos(a) * (maxR + 18);
                const ly = cy + Math.sin(a) * (maxR + 18);
                return (
                  <g key={d.id}>
                    <line
                      x1={cx}
                      y1={cy}
                      x2={x2}
                      y2={y2}
                      stroke="currentColor"
                      className="text-[#CBD5E1] dark:text-[#262A33]"
                      strokeWidth="1"
                    />
                    <text
                      x={lx}
                      y={ly}
                      textAnchor="middle"
                      dominantBaseline="middle"
                      className="fill-[#475569] dark:fill-[#B8B3A8] text-[9px] font-mono tabular-nums"
                    >
                      {d.hasData ? `${d.score}%` : '—'}
                    </text>
                  </g>
                );
              })}

              {snapshot.hasAnyEvidence && (
                <>
                  <polygon
                    points={polygonPoints}
                    fill="rgba(29, 78, 216, 0.16)"
                    stroke="#1D4ED8"
                    strokeWidth="2"
                  />
                  {dimensions.map((d, i) => {
                    const r = (d.score / 100) * maxR;
                    const a = -Math.PI / 2 + i * angleStep;
                    return (
                      <circle
                        key={d.id}
                        cx={cx + Math.cos(a) * r}
                        cy={cy + Math.sin(a) * r}
                        r="4"
                        fill="#1D4ED8"
                      />
                    );
                  })}
                </>
              )}
            </svg>

            {/* Evolution sparkline */}
            <div className="w-full pt-3 mt-2 border-t border-[#E2E8F0] dark:border-[#262A33] flex items-center justify-between gap-3">
              <div>
                <div className="text-[10px] font-mono uppercase tracking-wider text-[#64748B] dark:text-[#848077]">
                  {tr('Траектория роста', 'Өсөлтийн замнал', 'Growth trajectory')}
                </div>
                <div className="font-mono text-xs font-bold text-[#1D4ED8] dark:text-[#60A5FA] tabular-nums">
                  {snapshot.hasTrajectory
                    ? `${sparkPoints[0]}% → ${sparkPoints[sparkPoints.length - 1]}%`
                    : tr('Нет замеров — решите первую задачу', 'Одоогоор хэмжилт алга', 'No measurements yet')}
                </div>
              </div>
              {snapshot.hasTrajectory ? (
                <svg viewBox={`0 0 ${sparkW} ${sparkH}`} className="w-40 h-11 shrink-0" aria-label="Growth sparkline">
                  <path d={sparkPath} fill="none" stroke="#1D4ED8" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                  <circle
                    cx={sparkW - 4}
                    cy={sparkH - 6 - (sparkPoints[sparkPoints.length - 1] / 100) * (sparkH - 12)}
                    r="3"
                    fill="#1D4ED8"
                  />
                </svg>
              ) : (
                <div className="w-40 h-11 shrink-0 flex items-center justify-end font-mono text-[11px] text-[#94A3B8]">
                  —
                </div>
              )}
            </div>

            {onJumpToCognitiveEngine && (
              <button
                type="button"
                onClick={onJumpToCognitiveEngine}
                className="mt-3 text-xs font-semibold text-[#1D4ED8] dark:text-[#60A5FA] hover:underline flex items-center gap-1 cursor-pointer"
              >
                <Compass className="w-3.5 h-3.5" />
                <span>{tr('Открыть полную диагностику (10 навыков)', 'Бүрэн оношилгоо нээх (10 чадвар)', 'Open full 10-skill diagnostics')}</span>
              </button>
            )}
          </div>

          {/* Targeted weakest-dimension recommendation */}
          <div className="p-4 rounded-xl border border-[#1D4ED8]/30 bg-[#1D4ED8]/5 space-y-2">
            <div className="flex items-center gap-2 text-xs font-mono text-[#1D4ED8] dark:text-[#60A5FA]">
              <Target className="w-3.5 h-3.5" />
              <span>{tr('Зона наибольшего рычага', 'Хамгийн их өсөлтийн цэг', 'Highest-leverage focus')}</span>
            </div>
            <div className="text-sm font-bold text-[#0F172A] dark:text-[#F4F1EA]">
              {weakest.hasData
                ? `${weakest.label} (${weakest.score}%)`
                : `${weakest.label} (${tr('нет данных', 'өгөгдөл алга', 'no data yet')})`}
            </div>
            <p className="text-xs text-[#475569] dark:text-[#B8B3A8] leading-relaxed">{weakest.note}</p>
            <button
              type="button"
              onClick={handleWeakestAction}
              className="pt-1 text-xs font-semibold text-[#1D4ED8] dark:text-[#60A5FA] hover:underline flex items-center gap-1 cursor-pointer"
            >
              <span>{tr('Тренировать прямо сейчас', 'Одоо дасгал хийх', 'Train this dimension now')}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Dimensions & Strategy profile */}
        <div className="lg:col-span-7 space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {dimensions.map((d) => (
              <div
                key={d.id}
                className="p-4 rounded-xl border border-[#E2E8F0] dark:border-[#262A33] bg-white dark:bg-[#121418] space-y-2"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-semibold text-[#0F172A] dark:text-[#F4F1EA]">{d.label}</span>
                  <span className="font-mono text-sm font-bold text-[#1D4ED8] dark:text-[#60A5FA] tabular-nums">
                    {d.hasData ? `${d.score}%` : tr('Нет данных', 'Өгөгдөл алга', 'No data')}
                  </span>
                </div>
                <div className="h-1.5 w-full rounded-full bg-[#E2E8F0] dark:bg-[#1E232B] overflow-hidden">
                  <div
                    className="h-full bg-[#1D4ED8] dark:bg-[#3B82F6] transition-all"
                    style={{ width: `${d.hasData ? d.score : 0}%` }}
                  />
                </div>
                <p className="text-xs text-[#64748B] dark:text-[#848077] leading-relaxed">{d.note}</p>
              </div>
            ))}
          </div>

          {/* Strategy distribution */}
          <div className="p-5 rounded-xl border border-[#E2E8F0] dark:border-[#262A33] bg-white dark:bg-[#121418] space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h4 className="text-sm font-bold text-[#0F172A] dark:text-[#F4F1EA]">
                {tr('Предпочитаемые способы решения', 'Эрхэмлэдэг бодолтын арга барил', 'Preferred solving strategies')}
              </h4>
              <span className="text-xs font-mono text-[#64748B] dark:text-[#848077] tabular-nums">
                {reflections.length} {tr('записей', 'тэмдэглэл', 'logs')}
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {(Object.keys(strategyLabels) as DnaReflection['strategy'][]).map((sKey) => (
                <button
                  key={sKey}
                  type="button"
                  onClick={() => setSelectedStrategy(sKey)}
                  className={`p-2.5 rounded-lg border text-left transition-colors cursor-pointer ${
                    selectedStrategy === sKey
                      ? 'border-[#1D4ED8] dark:border-[#3B82F6] bg-[#1D4ED8]/5 text-[#0F172A] dark:text-[#F4F1EA]'
                      : 'border-[#E2E8F0] dark:border-[#262A33] text-[#475569] dark:text-[#B8B3A8]'
                  }`}
                >
                  <div className="text-xs font-semibold truncate">{strategyLabels[sKey]}</div>
                  <div className="mt-1 font-mono text-xs text-[#1D4ED8] dark:text-[#60A5FA] tabular-nums">
                    {strategyCounts[sKey]}×
                  </div>
                </button>
              ))}
            </div>

            <form onSubmit={handleSaveReflection} className="flex flex-col sm:flex-row gap-2">
              <input
                type="text"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder={tr(
                  'Запишите, какой приём сработал в последней задаче...',
                  'Сүүлийн бодлогод ямар арга амжилттай байснаа бичнэ үү...',
                  'Log which thinking strategy unlocked your latest problem...'
                )}
                className="flex-1 px-3.5 py-2 rounded-lg border border-[#E2E8F0] dark:border-[#262A33] bg-[#F8FAFC] dark:bg-[#0B0C0E] text-xs text-[#0F172A] dark:text-[#F4F1EA] placeholder-[#94A3B8] focus:outline-none focus:border-[#1D4ED8]"
              />
              <button
                type="submit"
                disabled={!note.trim()}
                className="px-4 py-2 rounded-lg bg-[#0F172A] dark:bg-[#F4F1EA] text-white dark:text-[#0B0C0E] text-xs font-semibold disabled:opacity-40 cursor-pointer flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>{tr('Обновить DNA', 'DNA шинэчлэх', 'Update DNA')}</span>
              </button>
            </form>

            {reflections.length > 0 && (
              <div className="space-y-1.5 pt-2 border-t border-[#E2E8F0] dark:border-[#262A33] max-h-36 overflow-y-auto">
                {reflections.map((r) => (
                  <div key={r.id} className="text-xs flex items-start justify-between gap-3 py-1">
                    <span className="text-[#0F172A] dark:text-[#F4F1EA]">
                      <span className="font-mono text-[#1D4ED8] dark:text-[#60A5FA] mr-2">
                        {strategyLabels[r.strategy]}
                      </span>
                      {r.note}
                    </span>
                    <span className="font-mono text-[#94A3B8] shrink-0 tabular-nums">{r.ts}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
