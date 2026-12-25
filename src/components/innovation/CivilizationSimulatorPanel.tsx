import React, { useMemo, useState } from 'react';
import { RotateCcw, Award, AlertTriangle } from 'lucide-react';
import {
  createInitialCivState,
  stepCivState,
  type CivActionId,
  type CivState,
} from '../../data/innovationData.ts';
import { useLanguage } from '../../i18n/LanguageContext.tsx';

type Difficulty = 'sandbox' | 'realistic' | 'mars';

interface CivilizationSimulatorPanelProps {
  onCivProgress?: (year: number, won: boolean) => void;
}

export const CivilizationSimulatorPanel: React.FC<CivilizationSimulatorPanelProps> = ({
  onCivProgress,
}) => {
  const { tr } = useLanguage();
  const [difficulty, setDifficulty] = useState<Difficulty>('realistic');
  const [civ, setCiv] = useState<CivState>(createInitialCivState);
  const [lastEvent, setLastEvent] = useState<string>('steady');
  const [dilemma, setDilemma] = useState<{ title: string; a: { label: string; apply: () => void }; b: { label: string; apply: () => void } } | null>(null);

  const actions: Array<{ id: CivActionId; title: string; effect: string }> = [
    {
      id: 'solar_grid',
      title: tr('Солнечная энергосеть', 'Нарны эрчим хүчний сүлжээ', 'Solar Grid'),
      effect: '+22 E · +4 Eco · −8 $ · +4 Sci',
    },
    {
      id: 'desalination',
      title: tr('Опреснение и переработка воды', 'Ус цэвэршүүлэлт ба давталт', 'Water Recycling'),
      effect: '+24 W · −9 E · −6 $ · −2 Eco',
    },
    {
      id: 'agri_tech',
      title: tr('Гидропоника и агротехнологии', 'Гидропоник ба агротехнологи', 'Agri-Tech'),
      effect: '+25 F · −7 W · +1 Eco · +3 Sci',
    },
    {
      id: 'research_hub',
      title: tr('Научно-исследовательский центр', 'Шинжлэх ухааны төв', 'Research Hub'),
      effect: '+18 Sci · −7 $ · −5 E',
    },
    {
      id: 'heavy_industry',
      title: tr('Тяжёлая промышленность', 'Хүнд үйлдвэрлэл', 'Heavy Industry'),
      effect: '+24 $ · +8 E · −14 Eco · −5 W',
    },
    {
      id: 'reforest',
      title: tr('Восстановление экосистемы', 'Экосистем сэргээлт', 'Reforestation'),
      effect: '+20 Eco · +6 W · +4 F · −5 $',
    },
  ];

  const makeInitialForMode = (mode: Difficulty): CivState => {
    const base = createInitialCivState();
    if (mode === 'sandbox') {
      return { ...base, energy: 75, water: 75, food: 75, ecology: 80, economy: 70, science: 40 };
    }
    if (mode === 'mars') {
      return { ...base, energy: 50, water: 40, food: 45, ecology: 38, economy: 45, science: 35, population: 120 };
    }
    return base;
  };

  const clamp = (n: number) => Math.max(0, Math.min(100, Math.round(n)));

  const handleAction = (id: CivActionId) => {
    if (dilemma) return;
    const res = stepCivState(civ, id);
    let next = res.state;
    if (difficulty === 'mars' && next.status === 'active') {
      next = {
        ...next,
        water: clamp(next.water - 3),
        ecology: clamp(next.ecology - 2),
      };
    } else if (difficulty === 'sandbox' && next.status === 'active') {
      next = {
        ...next,
        economy: clamp(next.economy + 3),
        food: clamp(next.food + 2),
      };
    }
    setCiv(next);
    setLastEvent(res.eventKey);
    onCivProgress?.(next.year, next.status === 'thriving');

    // Trigger 2-choice crisis dilemma on event years
    if (next.status === 'active' && (res.eventKey === 'drought' || res.eventKey === 'eco_stress')) {
      setDilemma({
        title:
          res.eventKey === 'drought'
            ? tr('Кризис засухи: выберите экстренную меру', 'Ган гачгийн хямрал: яаралтай арга сонго', 'Drought Crisis: pick emergency response')
            : tr('Экологический кризис: выберите стратегию', 'Экологийн хямрал: стратеги сонго', 'Eco Stress Crisis: choose response'),
        a: {
          label: tr('Импортировать воду/ресурсы (+14 W, −12 $)', 'Ус/нөөц импортлох (+14 W, −12 $)', 'Import reserves (+14 W, −12 $)'),
          apply: () => {
            setCiv((c) => ({ ...c, water: clamp(c.water + 14), economy: clamp(c.economy - 12) }));
            setDilemma(null);
          },
        },
        b: {
          label: tr('Ускорить R&D-решение (+12 Sci, −8 E)', 'R&D шийдэл хурдасгах (+12 Sci, −8 E)', 'Rush R&D solution (+12 Sci, −8 E)'),
          apply: () => {
            setCiv((c) => ({ ...c, science: clamp(c.science + 12), energy: clamp(c.energy - 8) }));
            setDilemma(null);
          },
        },
      });
    }
  };

  const switchMode = (mode: Difficulty) => {
    setDifficulty(mode);
    setCiv(makeInitialForMode(mode));
    setLastEvent('steady');
    setDilemma(null);
  };

  const handleReset = () => {
    setCiv(makeInitialForMode(difficulty));
    setLastEvent('steady');
    setDilemma(null);
  };

  const sustainability = useMemo(
    () => Math.round((civ.energy + civ.water + civ.food + civ.ecology + civ.economy + civ.science) / 6),
    [civ]
  );

  const achievements = [
    {
      label: tr('5 лет стабильности', '5 жил тогтвортой', '5-Year Survivor'),
      ok: civ.year >= 5,
    },
    {
      label: tr('Зелёный баланс (Eco ≥ 75)', 'Ногоон тэнцвэр (Eco ≥ 75)', 'Eco Balance (≥75)'),
      ok: civ.ecology >= 75,
    },
    {
      label: tr('Прорыв (Sci ≥ 95)', 'Шинжлэх ухааны оргил (≥95)', 'Science Victory (≥95)'),
      ok: civ.science >= 95,
    },
  ];

  const eventText = () => {
    if (lastEvent === 'drought') {
      return tr('Засуха: потребление воды и нагрузка на урожай выросли.', 'Ган гачиг: ус болон ургацын алдагдал нэмэгдэв.', 'Drought event: water and food reserves dropped.');
    }
    if (lastEvent === 'breakthrough') {
      return tr('Научный прорыв: ускорилась экономика и эффективность.', 'Шинжлэх ухааны ололт: эдийн засаг ба үр ашиг өслөө.', 'Breakthrough dividend: science and economy boosted.');
    }
    if (lastEvent === 'eco_stress') {
      return tr('Экологический стресс: низкая экология снижает урожай и доход.', 'Экологийн хямрал: ургац ба эдийн засаг буурлаа.', 'Ecological stress: degraded biosphere hurts food and economy.');
    }
    return tr('Плановый год развития. Сбалансируйте ресурсы.', 'Хөгжлийн төлөвлөгөөт жил. Нөөцөө тэнцвэржүүлээрэй.', 'Routine planning year. Balance your subsystems.');
  };

  const metrics = [
    { label: tr('Энергия', 'Эрчим хүч', 'Energy'), value: civ.energy, color: '#1D4ED8' },
    { label: tr('Вода', 'Ус', 'Water'), value: civ.water, color: '#0284C7' },
    { label: tr('Пища', 'Хүнс', 'Food'), value: civ.food, color: '#059669' },
    { label: tr('Экология', 'Экологи', 'Ecology'), value: civ.ecology, color: '#10B981' },
    { label: tr('Экономика', 'Эдийн засаг', 'Economy'), value: civ.economy, color: '#D97706' },
    { label: tr('Наука', 'Шинжлэх ухаан', 'Science'), value: civ.science, color: '#7C3AED' },
  ];

  // Radial gauge SVG params
  const r = 38;
  const circ = 2 * Math.PI * r;
  const dashOffset = circ * (1 - sustainability / 100);

  // Sparkline paths for history
  const W = 460;
  const H = 140;
  const makePath = (key: 'energy' | 'ecology' | 'economy' | 'food') => {
    const hist = civ.history;
    if (hist.length < 2) return '';
    return hist
      .map((pt, i) => {
        const x = 16 + (i / Math.max(1, hist.length - 1)) * (W - 32);
        const y = H - 14 - (pt[key] / 100) * (H - 28);
        return `${i === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${y.toFixed(1)}`;
      })
      .join(' ');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-3 pb-5 border-b border-[#E2E8F0] dark:border-[#262A33]">
        <div>
          <p className="text-xs font-mono text-[#64748B] dark:text-[#848077] mb-1">
            {tr('Идея 04 · Экономика · Экология · Инженерия · Системное мышление', 'Санаа 04 · Эдийн засаг · Экологи · Инженерчлэл', 'Idea 04 · Economics · Ecology · Engineering · Systems Thinking')}
          </p>
          <h3 className="font-serif text-2xl font-bold text-[#0F172A] dark:text-[#F4F1EA]">
            Civilization Simulator
          </h3>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {([
            { id: 'sandbox', label: tr('Песочница', 'Чөлөөт', 'Sandbox') },
            { id: 'realistic', label: tr('Реализм', 'Бодит', 'Realistic') },
            { id: 'mars', label: tr('Колония Марса', 'Ангараг бааз', 'Mars Colony') },
          ] as const).map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => switchMode(m.id)}
              className={`px-2.5 py-1 rounded-lg text-xs font-semibold border cursor-pointer whitespace-nowrap shrink-0 ${
                difficulty === m.id
                  ? 'bg-[#1D4ED8] text-white border-[#1D4ED8]'
                  : 'bg-white dark:bg-[#121418] text-[#475569] dark:text-[#B8B3A8] border-[#E2E8F0] dark:border-[#262A33]'
              }`}
            >
              {m.label}
            </button>
          ))}
          <button
            type="button"
            onClick={handleReset}
            className="px-3 py-1 rounded-lg border border-[#E2E8F0] dark:border-[#262A33] text-xs font-semibold flex items-center gap-1 cursor-pointer text-[#0F172A] dark:text-[#F4F1EA]"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>{tr('Сброс', 'Шинээр', 'Reset')}</span>
          </button>
        </div>
      </div>

      {/* Sustainability gauge + stats + milestones */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-center p-4 rounded-xl border border-[#E2E8F0] dark:border-[#262A33] bg-[#F8FAFC] dark:bg-[#121418]">
        <div className="md:col-span-3 flex items-center gap-3">
          <svg viewBox="0 0 96 96" className="w-20 h-20 shrink-0 -rotate-90">
            <circle cx="48" cy="48" r={r} fill="none" stroke="currentColor" strokeWidth="7" className="text-[#E2E8F0] dark:text-[#262A33]" />
            <circle
              cx="48"
              cy="48"
              r={r}
              fill="none"
              stroke={sustainability < 35 ? '#DC2626' : sustainability < 60 ? '#D97706' : '#059669'}
              strokeWidth="7"
              strokeDasharray={circ}
              strokeDashoffset={dashOffset}
              strokeLinecap="round"
              style={{ transition: 'stroke-dashoffset 280ms ease' }}
            />
          </svg>
          <div>
            <div className="text-[11px] font-mono text-[#64748B] dark:text-[#848077]">
              {tr('Индекс устойчивости', 'Тогтвортой байдал', 'Sustainability')}
            </div>
            <div className="font-mono text-2xl font-bold text-[#0F172A] dark:text-[#F4F1EA] tabular-nums">
              {sustainability}
            </div>
            <div className="font-mono text-[11px] text-[#64748B] dark:text-[#848077] tabular-nums">
              {tr('Год', 'Жил', 'Year')} {civ.year} · {tr('Население', 'Хүн ам', 'Pop')} {civ.population}
            </div>
          </div>
        </div>
        <div className="md:col-span-9 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
          {metrics.map((m) => (
            <div key={m.label} className="p-2.5 rounded-lg border border-[#E2E8F0] dark:border-[#262A33] bg-white dark:bg-[#0B0C0E]">
              <div className="flex items-center justify-between text-[11px] mb-1">
                <span className="text-[#64748B] dark:text-[#848077] truncate">{m.label}</span>
                <span className="font-mono font-bold text-[#0F172A] dark:text-[#F4F1EA] tabular-nums">{m.value}</span>
              </div>
              <div className="h-1.5 rounded-full bg-[#E2E8F0] dark:bg-[#1E232B] overflow-hidden">
                <div className="h-full transition-all" style={{ width: `${m.value}%`, backgroundColor: m.value < 25 ? '#DC2626' : m.color }} />
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Achievements row */}
      <div className="flex flex-wrap gap-3 text-xs">
        {achievements.map((ach) => (
          <div
            key={ach.label}
            className={`flex items-center gap-1.5 font-mono ${ach.ok ? 'text-emerald-700 dark:text-emerald-400 font-semibold' : 'text-[#94A3B8] dark:text-[#64748B]'}`}
          >
            <Award className="w-3.5 h-3.5" />
            <span>{ach.label}</span>
          </div>
        ))}
      </div>

      {dilemma && (
        <div className="p-4 rounded-xl border border-amber-500/60 bg-amber-500/8 space-y-3">
          <div className="flex items-center gap-2 text-xs font-bold text-amber-800 dark:text-amber-300">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>{dilemma.title}</span>
          </div>
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={dilemma.a.apply} className="px-3.5 py-2 rounded-lg bg-[#0F172A] dark:bg-[#F4F1EA] text-white dark:text-[#0B0C0E] text-xs font-semibold cursor-pointer">
              {dilemma.a.label}
            </button>
            <button type="button" onClick={dilemma.b.apply} className="px-3.5 py-2 rounded-lg bg-[#1D4ED8] text-white text-xs font-semibold cursor-pointer">
              {dilemma.b.label}
            </button>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Decisions */}
        <div className="lg:col-span-6 space-y-3">
          <div className="p-3.5 rounded-lg border border-[#E2E8F0] dark:border-[#262A33] bg-[#F8FAFC] dark:bg-[#0B0C0E] text-xs text-[#0F172A] dark:text-[#F4F1EA]">
            {civ.status === 'collapsed'
              ? tr('Критический дефицит ресурсов! Нажмите «Сброс», чтобы попробовать другую стратегию.', 'Нөөц дууслаа! Өөр стратеги туршихын тулд шинээр эхлүүлнэ үү.', 'Critical resource collapse! Reset to test a more balanced strategy.')
              : civ.status === 'thriving'
              ? tr('Победа! Цивилизация вышла на устойчивый научный прорыв (Наука ≥ 95).', 'Амжилттай! Иргэншил тогтвортой шинжлэх ухааны өндөр түвшинд хүрлээ.', 'Victory! Your civilization achieved sustainable scientific flourishing (Science ≥ 95).')
              : eventText()}
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {actions.map((a) => (
              <button
                key={a.id}
                type="button"
                disabled={civ.status !== 'active' || Boolean(dilemma)}
                onClick={() => handleAction(a.id)}
                className="p-3.5 rounded-xl border border-[#E2E8F0] dark:border-[#262A33] bg-white dark:bg-[#121418] hover:border-[#1D4ED8] text-left transition-colors disabled:opacity-45 cursor-pointer"
              >
                <div className="text-xs font-bold text-[#0F172A] dark:text-[#F4F1EA]">{a.title}</div>
                <div className="mt-1 font-mono text-[11px] text-[#64748B] dark:text-[#848077] tabular-nums">{a.effect}</div>
              </button>
            ))}
          </div>
        </div>

        {/* Trajectory chart */}
        <div className="lg:col-span-6 p-5 rounded-xl border border-[#E2E8F0] dark:border-[#262A33] bg-[#F8FAFC] dark:bg-[#0B0C0E] flex flex-col justify-between">
          <div className="text-xs font-mono text-[#64748B] dark:text-[#848077] mb-2">
            {tr('Динамика ключевых ресурсов (0–100)', 'Гол нөөцийн өөрчлөлт (0–100)', 'Key resource trajectory (0–100)')}
          </div>
          <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-auto">
            {[0.25, 0.5, 0.75].map((t) => (
              <line key={t} x1="16" y1={14 + (1 - t) * (H - 28)} x2={W - 16} y2={14 + (1 - t) * (H - 28)} stroke="currentColor" className="text-[#E2E8F0] dark:text-[#1E232B]" strokeWidth="1" />
            ))}
            {civ.history.length >= 2 && (
              <>
                <path d={makePath('energy')} fill="none" stroke="#1D4ED8" strokeWidth="2" />
                <path d={makePath('ecology')} fill="none" stroke="#10B981" strokeWidth="2" />
                <path d={makePath('economy')} fill="none" stroke="#D97706" strokeWidth="2" />
                <path d={makePath('food')} fill="none" stroke="#0284C7" strokeWidth="1.5" strokeDasharray="4 3" />
              </>
            )}
          </svg>
          <div className="flex flex-wrap gap-4 text-[11px] font-mono text-[#64748B] dark:text-[#848077] pt-2">
            <span className="text-[#1D4ED8]">— {tr('Энергия', 'Эрчим хүч', 'Energy')}</span>
            <span className="text-[#10B981]">— {tr('Экология', 'Экологи', 'Ecology')}</span>
            <span className="text-[#D97706]">— {tr('Экономика', 'Эдийн засаг', 'Economy')}</span>
            <span className="text-[#0284C7]">-- {tr('Пища', 'Хүнс', 'Food')}</span>
          </div>
        </div>
      </div>
    </div>
  );
};
