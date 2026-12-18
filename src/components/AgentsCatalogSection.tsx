import React, { useMemo, useState } from 'react';
import { ArrowRight, Search, Cpu, Layers, Check } from 'lucide-react';
import {
  AGENT_DIVISIONS,
  BILIMORA_AGENTS,
  DIVISION_BY_ID,
} from '../data/agentsCatalog.ts';
import type { AgentDivisionId, BilimoraAgent, TeacherMode } from '../types.ts';

interface AgentsCatalogSectionProps {
  selectedAgentId: string;
  onActivateAgent: (agent: BilimoraAgent) => void;
  onResetAutoRouter: () => void;
}

const MODE_LABELS: Record<TeacherMode, string> = {
  teacher: 'Учитель',
  socrates: 'Сократ',
  examiner: 'Экзаменатор',
  checker: 'Рецензент',
  trainer: 'Тренер',
  researcher: 'Учёный',
  architect: 'Архитектор',
  debater: 'Оппонент',
  inventor: 'Изобретатель',
  proof: 'Доказательства',
  reverse: 'Обратное обучение',
  challenge: 'Испытание',
};

export const AgentsCatalogSection: React.FC<AgentsCatalogSectionProps> = ({
  selectedAgentId,
  onActivateAgent,
  onResetAutoRouter,
}) => {
  const [activeDivision, setActiveDivision] = useState<'all' | AgentDivisionId>('featured');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [showAllAgents, setShowAllAgents] = useState<boolean>(false);

  const divisionCounts = useMemo(() => {
    const counts: Record<string, number> = { all: BILIMORA_AGENTS.length };
    for (const a of BILIMORA_AGENTS) {
      counts[a.divisionId] = (counts[a.divisionId] || 0) + 1;
    }
    return counts;
  }, []);

  const filteredAgents = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return BILIMORA_AGENTS.filter((agent) => {
      const matchesDivision =
        q.length > 0 || activeDivision === 'all' || agent.divisionId === activeDivision;
      if (!matchesDivision) return false;
      if (!q) return true;
      const div = DIVISION_BY_ID[agent.divisionId];
      return (
        agent.name.toLowerCase().includes(q) ||
        agent.purpose.toLowerCase().includes(q) ||
        agent.recommendedSubject.toLowerCase().includes(q) ||
        div.titleRu.toLowerCase().includes(q) ||
        div.titleEn.toLowerCase().includes(q)
      );
    });
  }, [activeDivision, searchQuery]);

  const activeAgentObj = BILIMORA_AGENTS.find((a) => a.id === selectedAgentId);

  return (
    <section
      id="agents-catalog"
      className="py-16 lg:py-24 border-b border-[#E2E8F0] dark:border-[#262A33] bg-[#F8FAFC]/60 dark:bg-[#0F1115]"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
        {/* Section Header */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div className="max-w-3xl">
            <p className="text-xs font-mono tracking-[0.08em] text-[#64748B] dark:text-[#848077] mb-2">
              06 · Центральный интеллект Архи · {BILIMORA_AGENTS.length} специализаций
            </p>
            <h2 className="font-serif text-3xl sm:text-4xl font-bold text-[#0F172A] dark:text-[#F4F1EA] tracking-tight text-balance">
              Каталог AI-агентов Bilimora
            </h2>
            <p className="mt-2 text-base text-[#475569] dark:text-[#B8B3A8]">
              Не {BILIMORA_AGENTS.length} разрозненных моделей, а единый центральный интеллект Архи (ARCHI), динамически конфигурируемый по 9 функциональным дивизионам и 8 исследовательским режимам.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <div className="px-3.5 py-2 rounded-lg border border-[#E2E8F0] dark:border-[#262A33] bg-white dark:bg-[#121418] text-xs">
              <span className="text-[#64748B] dark:text-[#848077] mr-1.5">Активно в Архи:</span>
              <strong className="text-[#0F172A] dark:text-[#F4F1EA]">
                {activeAgentObj ? activeAgentObj.name : 'Авто-роутер (ARCHI)'}
              </strong>
            </div>
            {selectedAgentId !== 'auto' && (
              <button
                type="button"
                onClick={onResetAutoRouter}
                className="px-3 py-2 rounded-lg border border-[#E2E8F0] dark:border-[#262A33] text-xs font-medium text-[#475569] dark:text-[#B8B3A8] hover:text-[#0F172A] dark:hover:text-[#F4F1EA] cursor-pointer transition-colors"
              >
                Включить Авто-роутер
              </button>
            )}
          </div>
        </div>

        {/* ARCHI Central Intelligence Hierarchy (Section 11) */}
        <div className="rounded-xl border border-[#E2E8F0] dark:border-[#262A33] bg-white dark:bg-[#121418] p-6 space-y-5">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-[#E2E8F0] dark:border-[#262A33]">
            <div className="flex items-start gap-3">
              <Cpu className="w-5 h-5 text-[#1D4ED8] dark:text-[#3B82F6] shrink-0 mt-0.5" />
              <div>
                <div className="font-mono text-[11px] uppercase tracking-[0.14em] text-[#1D4ED8] dark:text-[#3B82F6]">
                  TIER 1 · CENTRAL INTELLIGENCE
                </div>
                <h3 className="font-serif text-lg font-bold text-[#0F172A] dark:text-[#F4F1EA]">
                  ARCHI — Центральный интеллект и маршрутизатор дивизионов
                </h3>
                <p className="text-xs text-[#475569] dark:text-[#B8B3A8] mt-0.5">
                  Router выбирает специализацию автоматически по сути вопроса, либо вы фиксируете любого агента из каталога ниже.
                </p>
              </div>
            </div>
            <div className="font-mono text-xs text-[#64748B] dark:text-[#848077] tabular-nums shrink-0">
              1 базовая модель · 10 разделов · {BILIMORA_AGENTS.length} профилей
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2.5">
            {AGENT_DIVISIONS.map((div) => {
              const isSelected = activeDivision === div.id && !searchQuery.trim();
              return (
                <button
                  key={div.id}
                  type="button"
                  onClick={() => {
                    setSearchQuery('');
                    setActiveDivision(div.id);
                  }}
                  className={`text-left p-3 rounded-lg border transition-colors cursor-pointer ${
                    isSelected
                      ? 'border-[#1D4ED8] dark:border-[#3B82F6] bg-[#1D4ED8]/5 dark:bg-[#3B82F6]/10'
                      : 'border-[#E2E8F0] dark:border-[#262A33] bg-[#FFFFFF]/60 dark:bg-[#0B0C0E]/50 hover:border-[#1D4ED8]/60 dark:hover:border-[#3B82F6]/60'
                  }`}
                >
                  <div className="flex items-center justify-between text-[10px] font-mono text-[#64748B] dark:text-[#848077]">
                    <span>{div.code}</span>
                    <span className="tabular-nums">{divisionCounts[div.id] || 0}</span>
                  </div>
                  <div className="mt-1 text-xs font-semibold text-[#0F172A] dark:text-[#F4F1EA] leading-snug">
                    {div.titleEn}
                  </div>
                  <div className="text-[11px] text-[#475569] dark:text-[#B8B3A8] truncate mt-0.5">
                    {div.titleRu}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Search + Division Tabs */}
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
            <div className="relative flex-1 max-w-md">
              <Search className="w-4 h-4 text-[#64748B] dark:text-[#848077] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Поиск по 101 агенту: «контрпример», «Python», «гипотеза», «квантовая»..."
                className="w-full pl-10 pr-4 py-2.5 rounded-lg border border-[#E2E8F0] dark:border-[#262A33] bg-white dark:bg-[#121418] text-xs sm:text-sm text-[#0F172A] dark:text-[#F4F1EA] placeholder-[#64748B] dark:placeholder-[#848077] focus:outline-none focus:border-[#1D4ED8] dark:focus:border-[#3B82F6]"
              />
            </div>
            <div className="text-xs font-mono text-[#64748B] dark:text-[#848077] tabular-nums flex items-center gap-3">
              <span className="flex items-center gap-1.5">
                <Layers className="w-3.5 h-3.5" />
                <span>
                  Показано:{' '}
                  {showAllAgents || filteredAgents.length <= 9
                    ? filteredAgents.length
                    : 9}{' '}
                  из {filteredAgents.length}
                </span>
              </span>
              {filteredAgents.length > 9 && (
                <button
                  type="button"
                  onClick={() => setShowAllAgents((prev) => !prev)}
                  className="text-[#1D4ED8] dark:text-[#60A5FA] hover:underline cursor-pointer whitespace-nowrap shrink-0"
                >
                  {showAllAgents ? 'Свернуть до 9' : `Показать все (${filteredAgents.length})`}
                </button>
              )}
            </div>
          </div>

          <div className="border-b border-[#E2E8F0] dark:border-[#262A33] flex items-center gap-4 overflow-x-auto no-scrollbar">
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setActiveDivision('all');
              }}
              className={`py-2.5 text-xs font-semibold border-b-2 -mb-px transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                activeDivision === 'all' && !searchQuery.trim()
                  ? 'border-[#1D4ED8] dark:border-[#3B82F6] text-[#0F172A] dark:text-[#F4F1EA]'
                  : 'border-transparent text-[#64748B] dark:text-[#848077] hover:text-[#0F172A] dark:hover:text-[#F4F1EA]'
              }`}
            >
              Все ({BILIMORA_AGENTS.length})
            </button>
            {AGENT_DIVISIONS.map((div) => {
              const isCurrent = activeDivision === div.id && !searchQuery.trim();
              return (
                <button
                  key={div.id}
                  type="button"
                  onClick={() => {
                    setSearchQuery('');
                    setActiveDivision(div.id);
                  }}
                  className={`py-2.5 text-xs font-semibold border-b-2 -mb-px transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                    isCurrent
                      ? 'border-[#1D4ED8] dark:border-[#3B82F6] text-[#0F172A] dark:text-[#F4F1EA]'
                      : 'border-transparent text-[#64748B] dark:text-[#848077] hover:text-[#0F172A] dark:hover:text-[#F4F1EA]'
                  }`}
                >
                  {div.titleRu} ({divisionCounts[div.id] || 0})
                </button>
              );
            })}
          </div>
        </div>

        {/* Active Division Context Line */}
        {!searchQuery.trim() && activeDivision !== 'all' && DIVISION_BY_ID[activeDivision] && (
          <div className="text-xs text-[#475569] dark:text-[#B8B3A8] flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-1">
            <span>{DIVISION_BY_ID[activeDivision].description}</span>
            <span className="font-mono text-[11px] text-[#64748B] dark:text-[#848077] shrink-0">
              {DIVISION_BY_ID[activeDivision].divisionName}
            </span>
          </div>
        )}

        {/* Agents Grid */}
        {filteredAgents.length === 0 ? (
          <div className="p-10 rounded-xl border border-[#E2E8F0] dark:border-[#262A33] bg-white dark:bg-[#121418] text-center text-xs text-[#64748B] dark:text-[#848077]">
            По запросу «{searchQuery}» агенты не найдены. Попробуйте другое ключевое слово или выберите дивизион.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {(showAllAgents ? filteredAgents : filteredAgents.slice(0, 9)).map((agent) => {
              const division = DIVISION_BY_ID[agent.divisionId];
              const isPinned = selectedAgentId === agent.id;
              return (
                <div
                  key={agent.id}
                  className={`p-5 rounded-xl border bg-white dark:bg-[#121418] flex flex-col justify-between gap-4 transition-colors ${
                    isPinned
                      ? 'border-[#1D4ED8] dark:border-[#3B82F6]'
                      : 'border-[#E2E8F0] dark:border-[#262A33] hover:border-[#1D4ED8]/60 dark:hover:border-[#3B82F6]/60'
                  }`}
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2 text-[11px] font-mono text-[#64748B] dark:text-[#848077]">
                      <span>
                        {division.code} · {division.titleEn}
                      </span>
                      <span className="text-[#1D4ED8] dark:text-[#3B82F6] font-medium">
                        {MODE_LABELS[agent.defaultMode]}
                      </span>
                    </div>

                    <h3 className="font-serif text-lg font-bold text-[#0F172A] dark:text-[#F4F1EA] leading-snug">
                      {agent.name}
                    </h3>

                    <p className="text-xs text-[#475569] dark:text-[#B8B3A8] leading-relaxed">
                      {agent.purpose}
                    </p>
                  </div>

                  <div className="pt-3 border-t border-[#E2E8F0] dark:border-[#262A33] flex items-center justify-between gap-2">
                    <span className="text-[11px] font-mono text-[#64748B] dark:text-[#848077] truncate">
                      {agent.recommendedSubject}
                    </span>

                    <button
                      type="button"
                      onClick={() => onActivateAgent(agent)}
                      className={`text-xs font-semibold flex items-center gap-1 cursor-pointer shrink-0 transition-colors whitespace-nowrap ${
                        isPinned
                          ? 'text-[#059669] dark:text-[#34D399]'
                          : 'text-[#1D4ED8] dark:text-[#3B82F6] hover:underline'
                      }`}
                    >
                      {isPinned ? (
                        <>
                          <Check className="w-3.5 h-3.5" />
                          <span>Открыть в Архи</span>
                        </>
                      ) : (
                        <>
                          <span>Запустить</span>
                          <ArrowRight className="w-3.5 h-3.5" />
                        </>
                      )}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
};
