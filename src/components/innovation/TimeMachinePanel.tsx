import React, { useMemo, useState } from 'react';
import { AlertTriangle, CheckCircle2 } from 'lucide-react';
import { TIME_MACHINE_NODES, type TimeNode } from '../../data/innovationData.ts';
import { useLanguage } from '../../i18n/LanguageContext.tsx';

interface TimeMachinePanelProps {
  visitedIds?: string[];
  onVisitNode?: (id: string) => void;
}

export const TimeMachinePanel: React.FC<TimeMachinePanelProps> = ({
  visitedIds = [],
  onVisitNode,
}) => {
  const { lang, tr } = useLanguage();
  const [era, setEra] = useState<'all' | TimeNode['era']>('all');
  const [activeId, setActiveId] = useState<string>('newton');
  const [counterfactual, setCounterfactual] = useState(false);

  const visible = era === 'all' ? TIME_MACHINE_NODES : TIME_MACHINE_NODES.filter((n) => n.era === era);
  const active = TIME_MACHINE_NODES.find((n) => n.id === activeId) || TIME_MACHINE_NODES[0];

  const formatYear = (y: number) => (y < 0 ? `${Math.abs(y)} BCE` : `${y}`);

  // Transitive downstream discoveries stalled if active node never happened
  const stalledIds = useMemo(() => {
    const visited = new Set<string>();
    const queue = [...active.enabledNext];
    while (queue.length > 0) {
      const cur = queue.shift()!;
      if (visited.has(cur)) continue;
      visited.add(cur);
      const node = TIME_MACHINE_NODES.find((n) => n.id === cur);
      if (node) queue.push(...node.enabledNext);
    }
    return visited;
  }, [active]);

  const handleSelect = (id: string) => {
    setActiveId(id);
    onVisitNode?.(id);
  };

  const eraButtons: Array<{ id: 'all' | TimeNode['era']; label: string }> = [
    { id: 'all', label: tr('Все эпохи', 'Бүх үе', 'All Eras') },
    { id: 'ancient', label: tr('Древность и Средневековье', 'Эрт ба дундад зуун', 'Ancient & Medieval') },
    { id: 'classical', label: tr('Классическая наука', 'Сонгодог шинжлэх ухаан', 'Classical') },
    { id: 'modern', label: tr('XX век', 'XX зуун', '20th Century') },
    { id: 'ai', label: tr('Эпоха ИИ', 'ХО-ны үе', 'AI Era') },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-5 border-b border-[#E2E8F0] dark:border-[#262A33]">
        <div>
          <p className="text-xs font-mono text-[#64748B] dark:text-[#848077] mb-1">
            {tr('Идея 10 · Причинная эволюция научных идей', 'Санаа 10 · Шинжлэх ухааны нээлтийн шалтгаант хэлхээ', 'Idea 10 · How each discovery unlocked the next')}
          </p>
          <h3 className="font-serif text-2xl font-bold text-[#0F172A] dark:text-[#F4F1EA]">
            Time Machine of Knowledge
          </h3>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {eraButtons.map((b) => (
            <button
              key={b.id}
              type="button"
              onClick={() => setEra(b.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer whitespace-nowrap shrink-0 ${
                era === b.id
                  ? 'bg-[#1D4ED8] text-white border-[#1D4ED8]'
                  : 'bg-white dark:bg-[#121418] text-[#475569] dark:text-[#B8B3A8] border-[#E2E8F0] dark:border-[#262A33]'
              }`}
            >
              {b.label}
            </button>
          ))}
        </div>
      </div>

      {/* Counterfactual toggle strip */}
      <div className="flex flex-wrap items-center justify-between gap-3 p-3.5 rounded-xl border border-[#E2E8F0] dark:border-[#262A33] bg-[#F8FAFC] dark:bg-[#121418]">
        <label className="flex items-center gap-2 text-xs font-semibold text-[#0F172A] dark:text-[#F4F1EA] cursor-pointer">
          <input
            type="checkbox"
            checked={counterfactual}
            onChange={(e) => setCounterfactual(e.target.checked)}
            className="accent-red-600"
          />
          <span>
            {tr(
              `Режим «Что если бы «${active.title.ru}» не произошло?»`,
              `«${active.title.mn}» нээгдээгүй байсан бол?» горим`,
              `Counterfactual: "What if ${active.title.en} never happened?"`
            )}
          </span>
        </label>
        <span className="font-mono text-xs text-[#64748B] dark:text-[#848077] tabular-nums">
          {counterfactual
            ? tr(`Задержано открытий: ${stalledIds.size}`, `Саатсан нээлт: ${stalledIds.size}`, `Stalled discoveries: ${stalledIds.size}`)
            : tr(`Изучено: ${visitedIds.length}/${TIME_MACHINE_NODES.length}`, `Судалсан: ${visitedIds.length}/${TIME_MACHINE_NODES.length}`, `Visited: ${visitedIds.length}/${TIME_MACHINE_NODES.length}`)}
        </span>
      </div>

      {/* Horizontal causal timeline */}
      <div className="flex items-stretch gap-3 overflow-x-auto pb-2">
        {visible.map((node, i) => {
          const isSelected = node.id === active.id;
          const isUpstream = active.dependsOn.includes(node.id);
          const isDownstream = active.enabledNext.includes(node.id);
          const isStalled = counterfactual && stalledIds.has(node.id);
          const isVisited = visitedIds.includes(node.id);
          return (
            <div key={node.id} className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => handleSelect(node.id)}
                className={`w-[190px] h-full p-4 rounded-xl border text-left transition-colors cursor-pointer ${
                  isSelected
                    ? counterfactual
                      ? 'border-red-500 bg-red-500/10'
                      : 'border-[#1D4ED8] dark:border-[#3B82F6] bg-[#1D4ED8]/10'
                    : isStalled
                    ? 'border-red-500/50 bg-red-500/5 opacity-65'
                    : isUpstream
                    ? 'border-amber-500/60 bg-amber-500/5'
                    : isDownstream
                    ? 'border-emerald-500/60 bg-emerald-500/5'
                    : 'border-[#E2E8F0] dark:border-[#262A33] bg-white dark:bg-[#121418]'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className={`font-mono text-xs font-bold tabular-nums ${isSelected && counterfactual ? 'text-red-600 dark:text-red-400' : 'text-[#1D4ED8] dark:text-[#60A5FA]'}`}>
                    {formatYear(node.year)}
                  </span>
                  {isStalled ? (
                    <AlertTriangle className="w-3.5 h-3.5 text-red-500" />
                  ) : isVisited ? (
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                  ) : null}
                </div>
                <div className={`mt-1 text-sm font-bold leading-snug ${isStalled ? 'line-through text-red-700 dark:text-red-300' : 'text-[#0F172A] dark:text-[#F4F1EA]'}`}>
                  {node.title[lang]}
                </div>
                <div className="mt-1 text-[11px] text-[#64748B] dark:text-[#848077]">
                  {node.thinker[lang]} · {node.domain[lang]}
                </div>
              </button>
              {i < visible.length - 1 && (
                <span className="text-[#CBD5E1] dark:text-[#334155] font-mono text-sm select-none">→</span>
              )}
            </div>
          );
        })}
      </div>

      {/* Causal Inspector */}
      <div className="p-6 rounded-xl border border-[#E2E8F0] dark:border-[#262A33] bg-[#F8FAFC] dark:bg-[#0B0C0E] grid grid-cols-1 md:grid-cols-12 gap-5">
        <div className="md:col-span-6 space-y-2">
          <div className="font-mono text-xs text-[#1D4ED8] dark:text-[#60A5FA]">
            {formatYear(active.year)} · {active.thinker[lang]} · {active.domain[lang]}
          </div>
          <h4 className="font-serif text-xl font-bold text-[#0F172A] dark:text-[#F4F1EA]">{active.title[lang]}</h4>
          <p className="text-sm text-[#475569] dark:text-[#B8B3A8] leading-relaxed">{active.insight[lang]}</p>
        </div>
        <div className="md:col-span-3 space-y-2">
          <div className="text-xs font-mono text-amber-600 dark:text-amber-400">
            {tr('Опирается на:', 'Тулгуурласан нээлт:', 'Built upon:')}
          </div>
          {active.dependsOn.length === 0 ? (
            <p className="text-xs text-[#64748B] dark:text-[#848077]">{tr('Базовая точка отсчёта', 'Эхлэл цэг', 'Foundational origin')}</p>
          ) : (
            active.dependsOn.map((id) => {
              const target = TIME_MACHINE_NODES.find((n) => n.id === id);
              return target ? (
                <button key={id} type="button" onClick={() => handleSelect(id)} className="block text-xs font-semibold text-[#0F172A] dark:text-[#F4F1EA] hover:text-[#1D4ED8] cursor-pointer text-left">
                  ← {target.title[lang]} ({formatYear(target.year)})
                </button>
              ) : null;
            })
          )}
        </div>
        <div className="md:col-span-3 space-y-2">
          <div className={`text-xs font-mono ${counterfactual ? 'text-red-600 dark:text-red-400' : 'text-emerald-600 dark:text-emerald-400'}`}>
            {counterfactual
              ? tr('Задержало бы всю цепочку:', 'Дараах гинж саатах байсан:', 'Would stall downstream:')
              : tr('Открыло путь к:', 'Нээж өгсөн чиглэл:', 'Unlocked next:')}
          </div>
          {(counterfactual ? Array.from(stalledIds) : active.enabledNext).length === 0 ? (
            <p className="text-xs text-[#64748B] dark:text-[#848077]">{tr('Передний край науки', 'Орчин үеийн тэргүүн шугам', 'Active frontier')}</p>
          ) : (
            (counterfactual ? Array.from(stalledIds) : active.enabledNext).map((id) => {
              const target = TIME_MACHINE_NODES.find((n) => n.id === id);
              return target ? (
                <button key={id} type="button" onClick={() => handleSelect(id)} className="block text-xs font-semibold text-[#0F172A] dark:text-[#F4F1EA] hover:text-[#1D4ED8] cursor-pointer text-left">
                  → {target.title[lang]} ({formatYear(target.year)})
                </button>
              ) : null;
            })
          )}
        </div>
      </div>
    </div>
  );
};
