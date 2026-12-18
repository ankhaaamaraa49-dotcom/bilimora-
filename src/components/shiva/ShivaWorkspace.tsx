import React, { useMemo, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  Archive,
  BarChart3,
  BookOpen,
  Bot,
  Brain,
  ChevronDown,
  ChevronUp,
  Cpu,
  Globe2,
  HeartPulse,
  Layers,
  MessageSquare,
  Plus,
  RefreshCw,
  RotateCcw,
  Search,
  Send,
  ShieldAlert,
  Sparkles,
  Trash2,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { getDayPhase, getDayPhaseLabel } from '../../simulation/shivaLifeEngine.ts';
import type {
  ShivaAgentId,
  ShivaInteractionMode,
  ShivaMemoryCategory,
  ShivaMemorySystemType,
  ShivaSectionId,
} from '../../types/shiva.ts';
import { ShivaLifeAndCraftPanel } from './ShivaLifeAndCraftPanel.tsx';
import { ShivaArchiMindMonitor, ShivaSpatialMap2D } from './ShivaMindAndMapPanel.tsx';
import { ShivaBodyViewport } from './three/ShivaBodyViewport.tsx';
import { ShivaBrainViewport } from './three/ShivaBrainViewport.tsx';
import { ShivaWorldViewport } from './three/ShivaWorldViewport.tsx';
import { useShivaSimulation } from './useShivaSimulation.ts';

interface ShivaWorkspaceProps {
  onCloseFullView?: () => void;
  isEmbeddedSection?: boolean;
}

const SECTION_TABS: Array<{ id: ShivaSectionId; label: string; icon: React.ComponentType<any> }> = [
  { id: 'world', label: '3D Мир', icon: Globe2 },
  { id: 'life', label: 'Жизнь и Крафт', icon: HeartPulse },
  { id: 'body', label: 'Тело Арчи', icon: Bot },
  { id: 'anatomy', label: 'Анатомия', icon: Layers },
  { id: 'brain', label: 'Мозг 3D', icon: Brain },
  { id: 'neural', label: 'ARCHIE MIND', icon: Activity },
  { id: 'memory', label: 'Память и Карта', icon: BookOpen },
  { id: 'conversation', label: 'Диалог', icon: MessageSquare },
  { id: 'analytics', label: 'Телеметрия', icon: BarChart3 },
];

const MEMORY_CATEGORY_LABELS: Record<ShivaMemoryCategory | 'all', string> = {
  all: 'Все категории',
  location: 'Локации',
  animal: 'Животные',
  event: 'События',
  observation: 'Наблюдения',
  conversation: 'Диалоги',
  hypothesis: 'Гипотезы',
  research: 'Исследования',
  crafting: 'Крафт и технологии',
  survival: 'Выживание и здоровье',
  combat: 'Охота и оборона',
};

const MEMORY_SYSTEM_LABELS: Record<ShivaMemorySystemType | 'all', string> = {
  all: 'Все системы памяти',
  episodic: 'Эпизодическая',
  semantic: 'Семантическая',
  procedural: 'Процедурная',
  spatial: 'Пространственная',
  social: 'Социальная',
};

const ANIMAL_SPECIES_RU: Record<string, string> = {
  deer: 'Олень',
  hare: 'Заяц',
  bird: 'Птица',
  wolf: 'Волк',
  bear: 'Медведь',
};

const BEHAVIOR_RU: Record<string, string> = {
  roaming: 'патрулирует',
  foraging: 'ищет пищу',
  resting: 'отдыхает',
  fleeing: 'убегает',
  alert: 'настороже',
  hunting: 'преследует',
};

const WEAPON_LABELS_RU: Record<string, string> = {
  none: 'Без оружия',
  club: 'Дубинка',
  axe: 'Топор',
  pickaxe: 'Кирка',
  spear: 'Копьё',
  crystal_blade: 'Кристаллическое лезвие',
  pistol: 'Пистолет',
};

const INFECTION_STATUS_RU: Record<string, string> = {
  healthy: 'Здоров',
  hypothermia: 'Переохлаждение',
  wound_infection: 'Раневая инфекция',
  fever: 'Лихорадка',
  food_poisoning: 'Пищевое отравление',
};

const QUICK_WORLD_PROMPTS = [
  'Как твои показатели жизни, еда и здоровье сейчас?',
  'Что ты уже построил и какое оружие или броня у тебя есть?',
  'Где сейчас волки и какие ресурсы поблизости?',
];

export const ShivaWorkspace: React.FC<ShivaWorkspaceProps> = ({
  onCloseFullView,
  isEmbeddedSection = false,
}) => {
  const [activeSection, setActiveSection] = useState<ShivaSectionId>('world');
  const [queryInput, setQueryInput] = useState('');
  const [showEcosystemRoster, setShowEcosystemRoster] = useState(false);

  const [memorySearch, setMemorySearch] = useState('');
  const [memorySystemFilter, setMemorySystemFilter] = useState<'all' | ShivaMemorySystemType>('all');
  const [memoryCategoryFilter, setMemoryCategoryFilter] = useState<'all' | ShivaMemoryCategory>('all');
  const [onlyUnresolved, setOnlyUnresolved] = useState(false);

  const [manualNoteTitle, setManualNoteTitle] = useState('');
  const [manualNoteDetails, setManualNoteDetails] = useState('');
  const [manualNoteCat, setManualNoteCat] = useState<ShivaMemoryCategory>('hypothesis');
  const [proactiveLoading, setProactiveLoading] = useState(false);

  const sim = useShivaSimulation();
  const activeAgent = sim.persistedState.agents[sim.activeAgentId];
  const needs = sim.persistedState.needs!;
  const infection = sim.persistedState.infection!;
  const equipment = sim.persistedState.equipment!;
  const dayPhase = getDayPhase(sim.persistedState.environment.timeOfDay);

  const handleSubmitQuery = async (e: React.FormEvent) => {
    e.preventDefault();
    const q = queryInput.trim();
    if (!q) return;
    setQueryInput('');
    await sim.sendInteractiveQuery(sim.activeAgentId, q);
  };

  const handleQuickPrompt = async (promptText: string) => {
    if (sim.isQueryRunning) return;
    await sim.sendInteractiveQuery(sim.activeAgentId, promptText);
  };

  const handleDiscussProactive = async (agentId: ShivaAgentId, promptText: string) => {
    sim.setActiveAgentId(agentId);
    setActiveSection('conversation');
    await sim.sendInteractiveQuery(
      agentId,
      `Давай обсудим твоё недавнее размышление: «${promptText}»`
    );
  };

  const handleTriggerProactiveNow = async () => {
    setProactiveLoading(true);
    try {
      await sim.triggerProactiveThought(sim.activeAgentId, true);
    } finally {
      setProactiveLoading(false);
    }
  };

  const handleAddManualMemory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!manualNoteTitle.trim() || !manualNoteDetails.trim()) return;
    await sim.recordSimulationEvent({
      agentId: sim.activeAgentId,
      category: manualNoteCat,
      title: manualNoteTitle.trim(),
      details: manualNoteDetails.trim(),
      zone: activeAgent.currentZone,
      resolved: manualNoteCat !== 'hypothesis',
      tags: ['ручная запись', manualNoteCat],
    });
    setManualNoteTitle('');
    setManualNoteDetails('');
  };

  const filteredMemories = useMemo(() => {
    const q = memorySearch.trim().toLowerCase();
    return sim.persistedState.memories.filter((entry) => {
      if (memorySystemFilter !== 'all' && (entry.memorySystem || 'episodic') !== memorySystemFilter) {
        return false;
      }
      if (memoryCategoryFilter !== 'all' && entry.category !== memoryCategoryFilter) return false;
      if (onlyUnresolved && entry.resolved !== false) return false;
      if (q) {
        const hay = `${entry.title} ${entry.details} ${entry.zone} ${entry.tags.join(' ')}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [sim.persistedState.memories, memorySearch, memorySystemFilter, memoryCategoryFilter, onlyUnresolved]);

  const completedStepsCount = sim.interactiveSteps.filter((s) => s.completed).length;
  const activeStepObj = sim.interactiveSteps.find((s) => s.active);

  const coreNeedsTelemetry = [
    { label: 'Голод', val: Math.round(needs.hunger), color: '#D97706' },
    { label: 'Жажда', val: Math.round(needs.thirst), color: '#0284C7' },
    { label: 'Сон', val: Math.round(needs.sleep), color: '#4F46E5' },
    { label: 'Здоровье', val: Math.round(needs.health), color: '#059669' },
    { label: 'Тепло', val: Math.round(needs.temperature), color: '#EA580C' },
  ];

  return (
    <section
      id="shiva-lab"
      className={`bg-white dark:bg-[#0B0C0E] text-slate-900 dark:text-[#F4F1EA] border-b border-[#E2E8F0] dark:border-[#262A33] transition-colors ${
        isEmbeddedSection ? 'py-12 sm:py-16' : 'min-h-screen py-8'
      }`}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
        {/* Clean Editorial Header */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
          <div className="space-y-2">
            <p className="text-xs font-mono tracking-[0.08em] text-slate-500 dark:text-[#848077]">
              01 · Виртуальная экосистема SHIVA · Создатель: Амаржаргал
            </p>
            <h2 className="font-serif text-3xl sm:text-4xl font-bold tracking-tight text-slate-900 dark:text-[#F4F1EA] leading-[1.12] text-balance">
              SHIVA — Автономная 3D-экосистема жизни и разума
            </h2>
            <p className="text-sm sm:text-base text-slate-600 dark:text-[#B8B3A8] max-w-3xl leading-relaxed">
              Программная симуляция автономной жизни: выживание, охота, болезни и лечение, добыча ресурсов, постройка базы, крафт, 8-шаговый когнитивный цикл и 5-системная память.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 text-xs shrink-0">
            <div className="flex items-center border border-[#E2E8F0] dark:border-[#262A33] rounded-xl p-1 bg-slate-100/90 dark:bg-[#121418]">
              {(
                [
                  { id: 'observer', label: 'Наблюдение' },
                  { id: 'interaction', label: 'Диалог' },
                  { id: 'experiment', label: 'Эксперимент' },
                  { id: 'debug', label: 'Отладка' },
                ] as Array<{ id: ShivaInteractionMode; label: string }>
              ).map((m) => (
                <button
                  key={m.id}
                  onClick={() => sim.setInteractionMode(m.id)}
                  className={`px-3 py-1.5 rounded-lg font-medium cursor-pointer transition-all ${
                    sim.interactionMode === m.id
                      ? 'bg-white dark:bg-[#1A1D23] text-slate-900 dark:text-[#F4F1EA] shadow-xs'
                      : 'text-slate-600 dark:text-[#848077] hover:text-slate-900 dark:hover:text-[#F4F1EA]'
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>

            <div className="flex items-center border border-[#E2E8F0] dark:border-[#262A33] rounded-xl p-1 bg-slate-100/90 dark:bg-[#121418]">
              {([1, 2, 4] as const).map((spd) => (
                <button
                  key={spd}
                  onClick={() => sim.setSimulationSpeed(spd)}
                  className={`px-2.5 py-1.5 rounded-lg font-mono tabular-nums cursor-pointer transition-all ${
                    sim.simulationSpeed === spd
                      ? 'bg-white dark:bg-[#1A1D23] text-blue-700 dark:text-[#3B82F6] font-semibold shadow-xs'
                      : 'text-slate-600 dark:text-[#848077] hover:text-slate-900 dark:hover:text-[#F4F1EA]'
                  }`}
                >
                  {spd}×
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => document.getElementById('cognitive-engine')?.scrollIntoView({ behavior: 'smooth' })}
              className="px-3.5 py-2 rounded-xl border border-[#E2E8F0] dark:border-[#262A33] bg-white dark:bg-[#121418] hover:border-[#1D4ED8] dark:hover:border-[#3B82F6] text-xs font-medium text-slate-800 dark:text-[#F4F1EA] transition-colors cursor-pointer whitespace-nowrap"
            >
              Перейти в Discovery Lab
            </button>

            {onCloseFullView && (
              <button
                onClick={onCloseFullView}
                className="px-4 py-2 rounded-xl border border-[#E2E8F0] dark:border-[#262A33] bg-white dark:bg-[#121418] hover:border-slate-900 dark:hover:border-[#F4F1EA] text-xs font-medium text-slate-800 dark:text-[#F4F1EA] transition-colors cursor-pointer whitespace-nowrap"
              >
                К энциклопедии
              </button>
            )}
          </div>
        </div>

        {/* Navigation Tabs */}
        <nav
          aria-label="Разделы лаборатории SHIVA"
          className="flex items-center gap-5 overflow-x-auto border-b border-[#E2E8F0] dark:border-[#262A33] no-scrollbar"
        >
          {SECTION_TABS.map((tab) => {
            const Icon = tab.icon;
            const isSelected = activeSection === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveSection(tab.id)}
                className={`relative flex items-center gap-2 py-3 text-sm whitespace-nowrap shrink-0 transition-colors cursor-pointer border-b-2 -mb-px ${
                  isSelected
                    ? 'border-blue-600 dark:border-[#3B82F6] text-slate-900 dark:text-[#F4F1EA] font-semibold'
                    : 'border-transparent text-slate-500 dark:text-[#848077] hover:text-slate-900 dark:hover:text-[#F4F1EA] font-medium'
                }`}
              >
                <Icon className={`w-4 h-4 ${isSelected ? 'text-blue-600 dark:text-[#3B82F6]' : 'text-slate-400 dark:text-[#64748B]'}`} />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </nav>

        {sim.errorBanner && (
          <div className="flex items-center justify-between gap-3 px-4 py-2.5 rounded-lg border border-amber-300 dark:border-amber-700/60 bg-amber-50 dark:bg-amber-950/30 text-xs text-amber-900 dark:text-amber-200">
            <span className="flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
              <span>{sim.errorBanner}</span>
            </span>
            <button
              onClick={() => sim.setErrorBanner(null)}
              className="text-amber-800 dark:text-amber-300 hover:text-amber-950 dark:hover:text-amber-100 font-medium text-xs cursor-pointer"
            >
              Скрыть
            </button>
          </div>
        )}

        {/* Experiment / Debug Stress Toolbar */}
        {(sim.interactionMode === 'experiment' || sim.interactionMode === 'debug') && (
          <div className="rounded-xl border border-blue-200 dark:border-blue-800/60 bg-blue-50/40 dark:bg-blue-950/25 px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-xs">
            <span className="font-semibold text-slate-900 dark:text-[#F4F1EA]">
              {sim.interactionMode === 'experiment'
                ? 'Панель экспериментов среды:'
                : 'Режим отладки когнитивного цикла:'}
            </span>
            <div className="flex flex-wrap gap-2">
              <button
                onClick={() => sim.triggerStressCondition('storm_snow')}
                className="px-2.5 py-1 rounded border border-[#E2E8F0] dark:border-[#262A33] bg-white dark:bg-[#121418] text-slate-800 dark:text-[#F4F1EA] hover:bg-slate-50 dark:hover:bg-[#1A1D23] cursor-pointer"
              >
                Тест: зимняя буря
              </button>
              <button
                onClick={() => sim.triggerStressCondition('infect_wound')}
                className="px-2.5 py-1 rounded border border-[#E2E8F0] dark:border-[#262A33] bg-white dark:bg-[#121418] text-slate-800 dark:text-[#F4F1EA] hover:bg-slate-50 dark:hover:bg-[#1A1D23] cursor-pointer"
              >
                Тест: заражение раны
              </button>
              <button
                onClick={() => sim.triggerStressCondition('spawn_supply')}
                className="px-2.5 py-1 rounded border border-[#E2E8F0] dark:border-[#262A33] bg-white dark:bg-[#121418] text-slate-800 dark:text-[#F4F1EA] hover:bg-slate-50 dark:hover:bg-[#1A1D23] cursor-pointer"
              >
                Выдать материалы крафта
              </button>
              <button
                onClick={() => sim.triggerStressCondition('restore_health')}
                className="px-2.5 py-1 rounded border border-emerald-200 dark:border-emerald-800/60 bg-white dark:bg-[#121418] text-emerald-700 dark:text-[#34D399] hover:bg-emerald-50 dark:hover:bg-emerald-950/30 cursor-pointer"
              >
                Восстановить здоровье
              </button>
            </div>
          </div>
        )}

        {/* Streamlined Telemetry Strip */}
        <div className="grid grid-cols-1 lg:grid-cols-12 rounded-2xl border border-[#E2E8F0] dark:border-[#262A33] bg-white dark:bg-[#121418] divide-y lg:divide-y-0 lg:divide-x divide-[#E2E8F0] dark:divide-[#262A33]">
          <div className="lg:col-span-5 px-5 py-4 flex flex-col justify-center min-w-0">
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="font-semibold text-slate-900 dark:text-[#F4F1EA]">
                День {sim.persistedState.environment.dayCount || 1} ({getDayPhaseLabel(dayPhase)})
              </span>
              <span aria-hidden="true" className="text-slate-300 dark:text-[#262A33]">·</span>
              <span className="text-slate-600 dark:text-[#B8B3A8] truncate">
                {WEAPON_LABELS_RU[equipment.weaponType] || equipment.weaponType} · Броня ур. {equipment.armorTier}
              </span>
              {infection.status !== 'healthy' && (
                <span className="text-rose-700 dark:text-rose-400 font-semibold">
                  · {INFECTION_STATUS_RU[infection.status] || infection.status} ({Math.round(infection.severity)}%)
                </span>
              )}
            </div>
            <div className="text-xs text-slate-500 dark:text-[#848077] mt-1 truncate">
              {activeAgent.activityLabel} — «{activeAgent.currentZone}»
            </div>
          </div>

          <div className="lg:col-span-7 px-4 py-3.5 grid grid-cols-2 sm:grid-cols-5 gap-4 items-center">
            {coreNeedsTelemetry.map((g) => (
              <div key={g.label}>
                <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-[#848077]">
                  <span className="truncate">{g.label}</span>
                  <span className="font-mono text-slate-900 dark:text-[#F4F1EA] font-semibold tabular-nums ml-1">
                    {g.val}%
                  </span>
                </div>
                <div className="mt-1.5 h-1 rounded-sm bg-slate-100 dark:bg-[#1A1D23] overflow-hidden">
                  <div
                    className="h-full transition-all duration-300"
                    style={{
                      width: `${g.val}%`,
                      backgroundColor: g.val < 28 ? '#DC2626' : g.color,
                    }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* SECTION CONTENT */}
        {activeSection === 'world' && (
          <div className="space-y-6">
            <ShivaWorldViewport
              agents={sim.persistedState.agents}
              animals={sim.animals}
              worldNodes={sim.persistedState.worldNodes || []}
              structures={sim.persistedState.structures || []}
              equipment={equipment}
              infection={infection}
              environment={sim.persistedState.environment}
              onUpdateEnvironment={sim.updateEnvironment}
              focusAgentId={sim.worldFocus}
              onChangeFocus={sim.setWorldFocus}
            />

            {/* Dialogue & 9-Step Strip */}
            <div className="rounded-2xl border border-[#E2E8F0] dark:border-[#262A33] bg-white dark:bg-[#121418] p-6 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <h3 className="text-sm font-semibold text-slate-900 dark:text-[#F4F1EA]">
                    Интерактивный диалог у пенька
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-[#848077] mt-0.5">
                    Арчи опирается на текущее состояние здоровья, запасы, постройки и 5-системную память.
                  </p>
                </div>
                <span className="text-xs font-mono tabular-nums text-slate-600 dark:text-[#B8B3A8]">
                  {sim.isQueryRunning
                    ? activeStepObj?.label || 'Выполнение...'
                    : completedStepsCount === 9
                    ? 'Цикл завершён (9/9)'
                    : 'Готов к диалогу'}
                </span>
              </div>

              <div className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar">
                {sim.interactiveSteps.map((step) => (
                  <div
                    key={step.stepNumber}
                    title={step.label}
                    className={`flex-1 min-w-[82px] border-t-2 pt-2 text-[11px] transition-colors ${
                      step.active
                        ? 'border-blue-600 dark:border-[#3B82F6] text-blue-700 dark:text-[#60A5FA] font-semibold'
                        : step.completed
                        ? 'border-emerald-500 text-emerald-700 dark:text-[#34D399]'
                        : 'border-slate-200 dark:border-[#262A33] text-slate-400 dark:text-[#64748B]'
                    }`}
                  >
                    <span className="font-mono tabular-nums mr-1">0{step.stepNumber}</span>
                    <span className="truncate inline-block max-w-[85px] align-bottom">
                      {step.label.replace(/^\d+\.\s*/, '')}
                    </span>
                  </div>
                ))}
              </div>

              <form onSubmit={handleSubmitQuery} className="flex flex-col sm:flex-row gap-2.5">
                <input
                  type="text"
                  value={queryInput}
                  onChange={(e) => setQueryInput(e.target.value)}
                  placeholder={`Спросить ${activeAgent.ruName}...`}
                  disabled={sim.isQueryRunning}
                  className="flex-1 bg-slate-50 dark:bg-[#0B0C0E] border border-[#E2E8F0] dark:border-[#262A33] rounded-xl px-4 py-2.5 text-sm text-slate-900 dark:text-[#F4F1EA] placeholder-slate-400 dark:placeholder-[#848077] focus:bg-white dark:focus:bg-[#121418] focus:outline-none focus:border-blue-600"
                />
                <button
                  type="submit"
                  disabled={sim.isQueryRunning || !queryInput.trim()}
                  className="px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white text-sm font-semibold flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap"
                >
                  <Send className="w-4 h-4" />
                  <span>{sim.isQueryRunning ? 'Арчи отвечает...' : 'Спросить'}</span>
                </button>
              </form>

              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span className="text-slate-400 dark:text-[#848077]">Примеры:</span>
                {QUICK_WORLD_PROMPTS.map((qp) => (
                  <button
                    key={qp}
                    type="button"
                    disabled={sim.isQueryRunning}
                    onClick={() => handleQuickPrompt(qp)}
                    className="px-3 py-1.5 rounded-lg border border-[#E2E8F0] dark:border-[#262A33] bg-slate-50 dark:bg-[#171A21] hover:bg-slate-100 dark:hover:bg-[#1A1D23] text-slate-700 dark:text-[#B8B3A8] transition-colors cursor-pointer disabled:opacity-50"
                  >
                    {qp}
                  </button>
                ))}
              </div>

              {sim.conversation.length > 0 && (
                <div className="border-t border-[#E2E8F0] dark:border-[#262A33] pt-4 space-y-2.5 max-h-56 overflow-y-auto">
                  {sim.conversation.slice(-3).map((msg) => (
                    <div
                      key={msg.id}
                      className={`p-3.5 rounded-xl text-xs ${
                        msg.role === 'user'
                          ? 'bg-slate-50 dark:bg-[#171A21] border border-[#E2E8F0] dark:border-[#262A33] text-slate-800 dark:text-[#F4F1EA]'
                          : 'bg-blue-50/50 dark:bg-blue-950/25 border border-blue-100 dark:border-blue-800/50 text-slate-900 dark:text-[#F4F1EA]'
                      }`}
                    >
                      <div className="flex items-center justify-between mb-1 text-[11px] text-slate-500 dark:text-[#848077]">
                        <span className="font-medium text-slate-700 dark:text-[#B8B3A8]">
                          {msg.role === 'user' ? 'Вы' : activeAgent.ruName}
                          {msg.latencyMs ? (
                            <span className="font-mono tabular-nums text-slate-400 dark:text-[#848077] ml-2">
                              {msg.latencyMs} мс
                            </span>
                          ) : null}
                        </span>
                        {msg.role === 'agent' && (
                          <button
                            onClick={() => sim.speakMessage(msg.id, msg.text)}
                            className="text-blue-600 dark:text-[#60A5FA] hover:text-blue-800 flex items-center gap-1 cursor-pointer"
                          >
                            {sim.speakingId === msg.id ? (
                              <VolumeX className="w-3.5 h-3.5" />
                            ) : (
                              <Volume2 className="w-3.5 h-3.5" />
                            )}
                            <span>{sim.speakingId === msg.id ? 'Стоп' : 'Озвучить'}</span>
                          </button>
                        )}
                      </div>
                      <p className="leading-relaxed whitespace-pre-wrap text-slate-800 dark:text-[#F4F1EA]">{msg.text}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Collapsible Wildlife Ecosystem Roster */}
            <div className="rounded-2xl border border-[#E2E8F0] dark:border-[#262A33] bg-white dark:bg-[#121418] overflow-hidden">
              <button
                type="button"
                onClick={() => setShowEcosystemRoster((prev) => !prev)}
                className="w-full px-6 py-4 flex items-center justify-between text-left hover:bg-slate-50 dark:hover:bg-[#171A21] transition-colors cursor-pointer"
              >
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <span className="font-semibold text-slate-900 dark:text-[#F4F1EA]">
                    Живая экосистема ({sim.animals.filter((a) => a.alive).length}/{sim.animals.length} особей)
                  </span>
                  <span aria-hidden="true" className="text-slate-300 dark:text-[#262A33]">·</span>
                  <span className="text-slate-500 dark:text-[#848077]">
                    Травоядные, хищники, охота и естественное восстановление популяции
                  </span>
                </div>
                <span className="text-xs text-slate-500 dark:text-[#848077] flex items-center gap-1 shrink-0 ml-3">
                  <span>{showEcosystemRoster ? 'Скрыть' : 'Показать всех'}</span>
                  {showEcosystemRoster ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                </span>
              </button>

              {showEcosystemRoster && (
                <div className="border-t border-[#E2E8F0] dark:border-[#262A33] grid sm:grid-cols-2 lg:grid-cols-3 bg-slate-50/40 dark:bg-[#0B0C0E]/40">
                  {sim.animals.map((an) => (
                    <div key={an.id} className="px-6 py-3 flex items-center justify-between text-xs border-b border-r border-[#E2E8F0] dark:border-[#262A33]">
                      <div className="min-w-0">
                        <div className="font-medium text-slate-900 dark:text-[#F4F1EA] flex items-center gap-1.5">
                          <span className={!an.alive ? 'line-through text-slate-400 dark:text-[#64748B]' : 'truncate'}>
                            {an.name}
                          </span>
                          {an.temperament === 'potentially_dangerous' && an.alive && (
                            <span className="text-[11px] text-rose-700 dark:text-rose-400 font-medium flex items-center gap-0.5 shrink-0">
                              <ShieldAlert className="w-3 h-3" /> Хищник
                            </span>
                          )}
                        </div>
                        <div className="text-[11px] text-slate-500 dark:text-[#848077]">
                          {ANIMAL_SPECIES_RU[an.species] || an.species} ·{' '}
                          {an.alive ? `${BEHAVIOR_RU[an.behavior] || an.behavior} (${an.hp}/${an.maxHp} HP)` : 'Восстанавливается'}
                        </div>
                      </div>
                      <span className="font-mono text-[11px] text-slate-400 dark:text-[#848077] tabular-nums shrink-0 ml-2">
                        {Math.round(an.x)}, {Math.round(an.z)}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {activeSection === 'life' && (
          <ShivaLifeAndCraftPanel
            state={sim.persistedState}
            onCraftRecipe={sim.performManualCraft}
            onConsumeOrHeal={sim.performConsumeOrHeal}
            onRunExperiment={sim.runOpenExperiment}
          />
        )}

        {activeSection === 'body' && (
          <ShivaBodyViewport
            key="shiva-body-mode"
            agentId={sim.activeAgentId}
            onSelectAgent={sim.setActiveAgentId}
            defaultExplodedPercent={0}
            defaultViewMode="solid"
            modeTitle="Тело Арчи · 360°"
          />
        )}

        {activeSection === 'anatomy' && (
          <div className="space-y-6">
            <ShivaBodyViewport
              key="shiva-anatomy-mode"
              agentId={sim.activeAgentId}
              onSelectAgent={sim.setActiveAgentId}
              defaultExplodedPercent={65}
              defaultViewMode="transparent"
              modeTitle="Анатомия систем"
            />
            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {[
                {
                  title: 'Скелет и приводы',
                  desc: 'Титановый позвоночник, рёбра защиты ядра и шаровые шарниры для ходьбы и посадки.',
                },
                {
                  title: 'Нейрошина и вычислитель',
                  desc: 'Тензорные нейромодули, краниальный интерфейс мозга и оптоволоконная шина.',
                },
                {
                  title: 'Питание и циркуляция',
                  desc: 'Ядро 48В и двухконтурная циркуляция диэлектрического теплоносителя.',
                },
              {
                title: 'Сенсоры и охлаждение',
                desc: 'Стереооптика с LiDAR-сканером и пластинчатый радиатор теплоотвода.',
              },
              ].map((card) => (
                <div key={card.title} className="rounded-2xl border border-[#E2E8F0] dark:border-[#262A33] bg-white dark:bg-[#121418] p-5">
                  <div className="text-sm font-semibold text-slate-900 dark:text-[#F4F1EA]">{card.title}</div>
                  <p className="text-xs text-slate-600 dark:text-[#B8B3A8] mt-1.5 leading-relaxed">{card.desc}</p>
                </div>
              ))}
            </div>
          </div>
        )}

        {(activeSection === 'brain' || activeSection === 'neural') && (
          <div className="space-y-6">
            <ShivaBrainViewport
              agentId={sim.activeAgentId}
              onSelectAgent={sim.setActiveAgentId}
              isLiveAiComputing={sim.isLiveAiComputing}
              lastExecutionLabel={sim.lastExecutionLabel}
              modeTitle={activeSection === 'brain' ? 'Мозг Арчи · 5 уровней' : 'ARCHIE MIND · Когнитивное ядро'}
            />

            {activeSection === 'neural' && (
              <div className="space-y-6">
                <ShivaArchiMindMonitor
                  state={sim.persistedState}
                  userDirective={sim.persistedState.userTaskDirective}
                  onSetDirective={sim.setTaskDirective}
                />

                <div className="grid lg:grid-cols-12 gap-6">
                  <div className="lg:col-span-5 rounded-2xl border border-[#E2E8F0] dark:border-[#262A33] bg-white dark:bg-[#121418] p-6 space-y-3">
                    <h3 className="text-sm font-semibold text-slate-900 dark:text-[#F4F1EA]">
                      Запустить живое вычисление в мозге
                    </h3>
                    <form onSubmit={handleSubmitQuery} className="flex flex-col gap-2.5">
                      <textarea
                        rows={3}
                        value={queryInput}
                        onChange={(e) => setQueryInput(e.target.value)}
                        placeholder={`Задать научный вопрос для ${activeAgent.ruName}...`}
                        className="w-full bg-slate-50 dark:bg-[#0B0C0E] border border-[#E2E8F0] dark:border-[#262A33] rounded-xl px-3.5 py-2.5 text-sm text-slate-900 dark:text-[#F4F1EA] focus:bg-white dark:focus:bg-[#121418] focus:outline-none focus:border-blue-600"
                      />
                      <button
                        type="submit"
                        disabled={sim.isQueryRunning || !queryInput.trim()}
                        className="px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-xs font-semibold text-white flex items-center justify-center gap-2 cursor-pointer"
                      >
                        <Cpu className="w-4 h-4" />
                        <span>{sim.isLiveAiComputing ? 'Выполняется расчёт...' : 'Активировать вычисление'}</span>
                      </button>
                    </form>
                  </div>

                  <div className="lg:col-span-7 rounded-2xl border border-[#E2E8F0] dark:border-[#262A33] bg-white dark:bg-[#121418] p-6 space-y-3">
                    <div className="flex items-center justify-between">
                      <h3 className="text-sm font-semibold text-slate-900 dark:text-[#F4F1EA]">Журнал нейронных вычислений</h3>
                      <span className="text-xs font-mono tabular-nums text-slate-500 dark:text-[#848077]">
                        Записей: {sim.persistedState.aiExecutions.length}
                      </span>
                    </div>
                    {sim.persistedState.aiExecutions.length === 0 ? (
                      <div className="text-xs text-slate-500 dark:text-[#848077] py-8 text-center border border-dashed border-[#E2E8F0] dark:border-[#262A33] rounded-lg">
                        Пока нет запросов в этой сессии.
                      </div>
                    ) : (
                      <div className="divide-y divide-[#E2E8F0] dark:divide-[#262A33] max-h-56 overflow-y-auto">
                        {sim.persistedState.aiExecutions.map((exec) => (
                          <div key={exec.id} className="py-2.5 flex items-center justify-between gap-2 text-xs">
                            <div className="min-w-0">
                              <div className="font-medium text-slate-900 dark:text-[#F4F1EA]">{exec.modelUsed}</div>
                              <div className="text-slate-500 dark:text-[#848077] truncate max-w-md">{exec.promptPreview}</div>
                            </div>
                            <div className="text-right font-mono text-[11px] tabular-nums">
                              <div className={exec.isLiveApi ? 'text-emerald-700 dark:text-[#34D399] font-semibold' : 'text-amber-700 dark:text-amber-400 font-semibold'}>
                                {exec.latencyMs} мс
                              </div>
                              <div className="text-slate-400 dark:text-[#64748B]">~{exec.estimatedTokens} ток.</div>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {activeSection === 'memory' && (
          <div className="space-y-6">
            <ShivaSpatialMap2D state={sim.persistedState} animals={sim.animals} />

            <div className="grid lg:grid-cols-12 gap-6">
              <div className="lg:col-span-8 rounded-2xl border border-[#E2E8F0] dark:border-[#262A33] bg-white dark:bg-[#121418] p-6 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h3 className="text-base font-semibold text-slate-900 dark:text-[#F4F1EA]">
                      5-системный журнал долговременной памяти
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-[#848077] mt-0.5">
                      Эпизодическая, семантическая, процедурная, пространственная и социальная память.
                    </p>
                  </div>
                  <button
                    onClick={sim.resetMemory}
                    className="px-3 py-1.5 rounded-lg border border-rose-200 dark:border-rose-800/60 bg-rose-50 dark:bg-rose-950/30 hover:bg-rose-100 dark:hover:bg-rose-950/50 text-xs text-rose-700 dark:text-rose-300 font-medium flex items-center gap-1.5 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Сбросить мир</span>
                  </button>
                </div>

                <div className="grid sm:grid-cols-4 gap-2">
                  <div className="sm:col-span-2 relative">
                    <Search className="w-3.5 h-3.5 text-slate-400 dark:text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={memorySearch}
                      onChange={(e) => setMemorySearch(e.target.value)}
                      placeholder="Поиск по памяти..."
                      className="w-full bg-slate-50 dark:bg-[#0B0C0E] border border-[#E2E8F0] dark:border-[#262A33] rounded-lg pl-8 pr-3 py-2 text-xs text-slate-900 dark:text-[#F4F1EA]"
                    />
                  </div>
                  <select
                    value={memorySystemFilter}
                    onChange={(e) => setMemorySystemFilter(e.target.value as any)}
                    className="bg-slate-50 dark:bg-[#0B0C0E] border border-[#E2E8F0] dark:border-[#262A33] rounded-lg px-2.5 py-2 text-xs text-slate-800 dark:text-[#F4F1EA]"
                  >
                    {Object.entries(MEMORY_SYSTEM_LABELS).map(([k, label]) => (
                      <option key={k} value={k}>
                        {label}
                      </option>
                    ))}
                  </select>
                  <select
                    value={memoryCategoryFilter}
                    onChange={(e) => setMemoryCategoryFilter(e.target.value as any)}
                    className="bg-slate-50 dark:bg-[#0B0C0E] border border-[#E2E8F0] dark:border-[#262A33] rounded-lg px-2.5 py-2 text-xs text-slate-800 dark:text-[#F4F1EA]"
                  >
                    {Object.entries(MEMORY_CATEGORY_LABELS).map(([k, label]) => (
                      <option key={k} value={k}>
                        {label}
                      </option>
                    ))}
                  </select>
                </div>

                <label className="inline-flex items-center gap-2 text-xs text-slate-700 dark:text-[#B8B3A8] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={onlyUnresolved}
                    onChange={(e) => setOnlyUnresolved(e.target.checked)}
                    className="accent-blue-600"
                  />
                  <span>Только открытые гипотезы</span>
                </label>

                <div className="divide-y divide-[#E2E8F0] dark:divide-[#262A33] max-h-[480px] overflow-y-auto">
                  {filteredMemories.length === 0 ? (
                    <div className="text-xs text-slate-500 dark:text-[#848077] py-8 text-center">Записей не найдено.</div>
                  ) : (
                    filteredMemories.map((m) => (
                      <div key={m.id} className="py-3 space-y-1">
                        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500 dark:text-[#848077]">
                          <span>
                            {MEMORY_SYSTEM_LABELS[m.memorySystem || 'episodic']} ·{' '}
                            {MEMORY_CATEGORY_LABELS[m.category]} · {m.zone}
                          </span>
                          <span className="font-mono tabular-nums">
                            {new Date(m.timestamp).toLocaleTimeString()}
                          </span>
                        </div>
                        <div className="text-sm font-semibold text-slate-900 dark:text-[#F4F1EA]">{m.title}</div>
                        <p className="text-xs text-slate-600 dark:text-[#B8B3A8] leading-relaxed">{m.details}</p>
                      </div>
                    ))
                  )}
                </div>
              </div>

              <div className="lg:col-span-4 space-y-5">
                <div className="rounded-2xl border border-[#E2E8F0] dark:border-[#262A33] bg-white dark:bg-[#121418] p-6 space-y-3">
                  <h3 className="text-sm font-semibold text-slate-900 dark:text-[#F4F1EA]">Добавить запись в память</h3>
                  <form onSubmit={handleAddManualMemory} className="space-y-2.5 text-xs">
                    <select
                      value={manualNoteCat}
                      onChange={(e) => setManualNoteCat(e.target.value as ShivaMemoryCategory)}
                      className="w-full bg-slate-50 dark:bg-[#0B0C0E] border border-[#E2E8F0] dark:border-[#262A33] rounded-xl px-3 py-2 text-slate-800 dark:text-[#F4F1EA]"
                    >
                      <option value="hypothesis">Гипотеза</option>
                      <option value="observation">Наблюдение</option>
                      <option value="research">Исследование</option>
                      <option value="location">Локация</option>
                      <option value="crafting">Технология</option>
                    </select>
                    <input
                      type="text"
                      value={manualNoteTitle}
                      onChange={(e) => setManualNoteTitle(e.target.value)}
                      placeholder="Заголовок..."
                      className="w-full bg-slate-50 dark:bg-[#0B0C0E] border border-[#E2E8F0] dark:border-[#262A33] rounded-xl px-3 py-2 text-slate-900 dark:text-[#F4F1EA]"
                    />
                    <textarea
                      rows={3}
                      value={manualNoteDetails}
                      onChange={(e) => setManualNoteDetails(e.target.value)}
                      placeholder="Подробности..."
                      className="w-full bg-slate-50 dark:bg-[#0B0C0E] border border-[#E2E8F0] dark:border-[#262A33] rounded-xl px-3 py-2 text-slate-900 dark:text-[#F4F1EA]"
                    />
                    <button
                      type="submit"
                      className="w-full py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <Plus className="w-4 h-4" />
                      <span>Сохранить</span>
                    </button>
                  </form>
                </div>

                {/* Snapshot / Backup & Restore */}
                <div className="rounded-2xl border border-[#E2E8F0] dark:border-[#262A33] bg-white dark:bg-[#121418] p-6 space-y-3 text-xs">
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-semibold text-slate-900 dark:text-[#F4F1EA] flex items-center gap-1.5">
                      <Archive className="w-4 h-4 text-blue-600 dark:text-[#3B82F6]" />
                      <span>Снимки и восстановление</span>
                    </h3>
                    <button
                      onClick={() => sim.createBackupSnapshot()}
                      className="px-2.5 py-1 rounded-md border border-[#E2E8F0] dark:border-[#262A33] bg-slate-50 dark:bg-[#171A21] hover:bg-slate-100 dark:hover:bg-[#1A1D23] text-slate-800 dark:text-[#F4F1EA] font-medium cursor-pointer"
                    >
                      Создать снимок
                    </button>
                  </div>
                  {sim.backups.length === 0 ? (
                    <p className="text-slate-500 dark:text-[#848077]">Сохранённых резервных точек пока нет.</p>
                  ) : (
                    <div className="divide-y divide-[#E2E8F0] dark:divide-[#262A33]">
                      {sim.backups.map((b) => (
                        <div key={b.id} className="py-2 flex items-center justify-between gap-2">
                          <div>
                            <div className="font-medium text-slate-900 dark:text-[#F4F1EA]">{b.label}</div>
                            <div className="text-[11px] text-slate-500 dark:text-[#848077]">
                              Построек: {b.structuresCount} · Память: {b.memoriesCount}
                            </div>
                          </div>
                          <button
                            onClick={() => sim.restoreBackupSnapshot(b.id)}
                            className="px-2 py-1 rounded border border-blue-200 dark:border-blue-800/60 text-blue-700 dark:text-[#60A5FA] hover:bg-blue-50 dark:hover:bg-blue-950/30 flex items-center gap-1 cursor-pointer"
                          >
                            <RotateCcw className="w-3 h-3" />
                            <span>Откатить</span>
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}

        {activeSection === 'conversation' && (
          <div className="grid lg:grid-cols-12 gap-6">
            <div className="lg:col-span-7 rounded-2xl border border-[#E2E8F0] dark:border-[#262A33] bg-white dark:bg-[#121418] p-6 flex flex-col justify-between space-y-4">
              <div>
                <div className="flex items-center justify-between pb-3 border-b border-[#E2E8F0] dark:border-[#262A33]">
                  <div>
                    <h3 className="text-base font-semibold text-slate-900 dark:text-[#F4F1EA]">Диалог с {activeAgent.ruName}</h3>
                    <p className="text-xs text-slate-500 dark:text-[#848077] mt-0.5">
                      Арчи отвечает на базе реального инвентаря, построек, здоровья и 5-системной памяти.
                    </p>
                  </div>
                  <span className="text-xs font-medium text-blue-700 dark:text-[#60A5FA]">
                    {sim.isQueryRunning ? 'Формулирует ответ...' : 'На связи'}
                  </span>
                </div>

                <div className="mt-4 space-y-3 max-h-[420px] overflow-y-auto pr-1">
                  {sim.conversation.map((m) => (
                    <div
                      key={m.id}
                      className={`p-3.5 rounded-xl text-xs ${
                        m.role === 'user'
                          ? 'bg-slate-50 dark:bg-[#171A21] border border-[#E2E8F0] dark:border-[#262A33] ml-8 text-slate-900 dark:text-[#F4F1EA]'
                          : 'bg-blue-50/60 dark:bg-blue-950/25 border border-blue-100 dark:border-blue-800/50 mr-8 text-slate-900 dark:text-[#F4F1EA]'
                      }`}
                    >
                      <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-[#848077] mb-1">
                        <span className="font-medium text-slate-700 dark:text-[#B8B3A8]">
                          {m.role === 'user' ? 'Вы' : activeAgent.ruName}
                        </span>
                        {m.role === 'agent' && (
                          <button
                            onClick={() => sim.speakMessage(m.id, m.text)}
                            className="text-blue-600 dark:text-[#60A5FA] hover:text-blue-800 flex items-center gap-1 cursor-pointer"
                          >
                            {sim.speakingId === m.id ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
                            <span>{sim.speakingId === m.id ? 'Стоп' : 'Озвучить'}</span>
                          </button>
                        )}
                      </div>
                      <p className="text-slate-800 dark:text-[#F4F1EA] leading-relaxed whitespace-pre-wrap">{m.text}</p>
                    </div>
                  ))}
                </div>
              </div>

              <form onSubmit={handleSubmitQuery} className="pt-3 border-t border-[#E2E8F0] dark:border-[#262A33] flex gap-2.5">
                <input
                  type="text"
                  value={queryInput}
                  onChange={(e) => setQueryInput(e.target.value)}
                  disabled={sim.isQueryRunning}
                  placeholder={`Задать вопрос для ${activeAgent.ruName}...`}
                  className="flex-1 bg-slate-50 dark:bg-[#0B0C0E] border border-[#E2E8F0] dark:border-[#262A33] rounded-lg px-3.5 py-2.5 text-sm text-slate-900 dark:text-[#F4F1EA]"
                />
                <button
                  type="submit"
                  disabled={sim.isQueryRunning || !queryInput.trim()}
                  className="px-5 py-2.5 rounded-lg bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                >
                  <Send className="w-4 h-4" />
                  <span>Отправить</span>
                </button>
              </form>
            </div>

            <div className="lg:col-span-5 space-y-5">
              <div className="rounded-2xl border border-[#E2E8F0] dark:border-[#262A33] bg-white dark:bg-[#121418] p-6 space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-semibold text-slate-900 dark:text-[#F4F1EA]">Инициативные сообщения Арчи</h3>
                  <button
                    onClick={handleTriggerProactiveNow}
                    disabled={proactiveLoading}
                    className="px-3 py-1.5 rounded-lg border border-[#E2E8F0] dark:border-[#262A33] bg-slate-50 dark:bg-[#171A21] hover:bg-slate-100 dark:hover:bg-[#1A1D23] text-xs text-slate-700 dark:text-[#F4F1EA] font-medium flex items-center gap-1 cursor-pointer"
                  >
                    <Sparkles className="w-3.5 h-3.5 text-blue-600 dark:text-[#3B82F6]" />
                    <span>{proactiveLoading ? 'Генерация...' : 'Сгенерировать'}</span>
                  </button>
                </div>

                <div className="divide-y divide-[#E2E8F0] dark:divide-[#262A33] max-h-64 overflow-y-auto">
                  {sim.persistedState.proactiveFeed.map((p) => (
                    <div key={p.id} className="py-3 text-xs space-y-1.5">
                      <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-[#848077]">
                        <span className="font-medium text-blue-700 dark:text-[#60A5FA]">{p.topic}</span>
                        <span className="font-mono tabular-nums">{new Date(p.timestamp).toLocaleTimeString()}</span>
                      </div>
                      <p className="text-slate-800 dark:text-[#F4F1EA] leading-relaxed">{p.text}</p>
                      <div className="flex justify-end gap-3">
                        <button
                          onClick={() => sim.speakMessage(p.id, p.text)}
                          className="text-[11px] text-slate-500 dark:text-[#848077] hover:text-slate-900 dark:hover:text-[#F4F1EA] cursor-pointer"
                        >
                          Озвучить
                        </button>
                        <button
                          onClick={() => handleDiscussProactive(p.agentId, p.text)}
                          className="text-[11px] font-semibold text-blue-600 dark:text-[#60A5FA] hover:text-blue-800 cursor-pointer"
                        >
                          Обсудить с Арчи
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="rounded-2xl border border-[#E2E8F0] dark:border-[#262A33] bg-white dark:bg-[#121418] p-6 space-y-3 text-xs">
                <h3 className="text-sm font-semibold text-slate-900 dark:text-[#F4F1EA]">Настройки автономного общения</h3>
                <div>
                  <div className="flex justify-between text-slate-700 dark:text-[#B8B3A8] mb-1">
                    <span>Интервал инициативных сообщений</span>
                    <span className="font-mono font-semibold tabular-nums">
                      {sim.persistedState.settings.proactiveIntervalSec} сек
                    </span>
                  </div>
                  <input
                    type="range"
                    min={15}
                    max={180}
                    step={5}
                    value={sim.persistedState.settings.proactiveIntervalSec}
                    onChange={(e) => sim.updateSettings({ proactiveIntervalSec: Number(e.target.value) })}
                    className="w-full accent-blue-600"
                  />
                </div>
                <label className="flex items-center justify-between text-slate-700 dark:text-[#B8B3A8] cursor-pointer">
                  <span>Режим тишины</span>
                  <input
                    type="checkbox"
                    checked={sim.persistedState.settings.quietHoursEnabled}
                    onChange={(e) => sim.updateSettings({ quietHoursEnabled: e.target.checked })}
                    className="accent-blue-600"
                  />
                </label>
                <label className="flex items-center justify-between text-slate-700 dark:text-[#B8B3A8] cursor-pointer">
                  <span>Отключить уведомления</span>
                  <input
                    type="checkbox"
                    checked={sim.persistedState.settings.notificationsMuted}
                    onChange={(e) => sim.updateSettings({ notificationsMuted: e.target.checked })}
                    className="accent-blue-600"
                  />
                </label>
                <label className="flex items-center justify-between text-slate-700 dark:text-[#B8B3A8] cursor-pointer">
                  <span>Авто-озвучка ответов</span>
                  <input
                    type="checkbox"
                    checked={sim.persistedState.settings.autoSpeakResponses}
                    onChange={(e) => sim.updateSettings({ autoSpeakResponses: e.target.checked })}
                    className="accent-blue-600"
                  />
                </label>
              </div>
            </div>
          </div>
        )}

        {activeSection === 'analytics' && (
          <div className="space-y-6">
            <div className="grid lg:grid-cols-2 gap-6">
              <div className="rounded-2xl border border-[#E2E8F0] dark:border-[#262A33] bg-white dark:bg-[#121418] p-6 space-y-4 text-xs">
                <div className="flex items-center justify-between">
                  <div>
                    <span className="font-semibold text-sm text-slate-900 dark:text-[#F4F1EA]">{activeAgent.ruName}</span>
                    <span className="text-slate-500 dark:text-[#848077] ml-2">· {activeAgent.currentZone}</span>
                  </div>
                  <span className="font-mono tabular-nums text-slate-500 dark:text-[#848077]">
                    Шагов: {activeAgent.stepsWalked} · Записей: {activeAgent.observationsCount}
                  </span>
                </div>
                <p className="text-slate-500 dark:text-[#848077] leading-relaxed">
                  Шкалы отражают алгоритмическую модель автономной жизни, а не человеческие переживания или сознание.
                </p>
                <div className="space-y-2.5">
                  {coreNeedsTelemetry.map((g) => (
                    <div key={g.label} className="space-y-1">
                      <div className="flex justify-between">
                        <span className="text-slate-700 dark:text-[#B8B3A8]">{g.label}</span>
                        <span className="font-mono text-slate-900 dark:text-[#F4F1EA] font-semibold tabular-nums">{g.val}%</span>
                      </div>
                      <div className="h-1.5 rounded-sm bg-slate-100 dark:bg-[#1A1D23] overflow-hidden">
                        <div className="h-full" style={{ width: `${g.val}%`, backgroundColor: g.color }} />
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="rounded-2xl border border-[#E2E8F0] dark:border-[#262A33] bg-white dark:bg-[#121418] p-6 space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="font-semibold text-sm text-slate-900 dark:text-[#F4F1EA]">Телеметрия среды и расчётов</h3>
                  <span className="text-xs font-mono tabular-nums text-slate-500 dark:text-[#848077]">
                    Запросов расчёта: {sim.aiTelemetry?.totalCalls ?? 0}
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-4 text-xs border-y border-[#E2E8F0] dark:border-[#262A33] py-4">
                  <div>
                    <div className="text-slate-500 dark:text-[#848077]">Нейронный узел</div>
                    <div className="text-slate-900 dark:text-[#F4F1EA] font-semibold mt-1 truncate">
                      {sim.aiTelemetry?.preferredModel || 'ARCHI Engine'}
                    </div>
                  </div>
                  <div>
                    <div className="text-slate-500 dark:text-[#848077]">Время отклика</div>
                    <div className="text-emerald-700 dark:text-[#34D399] font-mono font-semibold mt-1 tabular-nums">
                      {sim.aiTelemetry?.avgLatencyMs ? `${sim.aiTelemetry.avgLatencyMs} мс` : '—'}
                    </div>
                  </div>
                  <div>
                    <div className="text-slate-500 dark:text-[#848077]">Уровень технологий</div>
                    <div className="text-blue-700 dark:text-[#60A5FA] font-mono font-semibold mt-1 tabular-nums">
                      Этап {sim.persistedState.techStage || 1} / 4
                    </div>
                  </div>
                  <div>
                    <div className="text-slate-500 dark:text-[#848077]">Построено объектов</div>
                    <div className="text-amber-700 dark:text-amber-400 font-mono font-semibold mt-1 tabular-nums">
                      {(sim.persistedState.structures || []).length} сооруж.
                    </div>
                  </div>
                </div>
                <p className="text-xs text-slate-600 dark:text-[#B8B3A8] leading-relaxed">
                  Локальные циклы жизни работают на 15 Гц без нагрузки на сеть; нейронный модуль активируется точечно для диалогов, научных выводов и инициативных размышлений.
                </p>
              </div>
            </div>

            {sim.auditSnapshot && (
              <div className="rounded-2xl border border-[#E2E8F0] dark:border-[#262A33] bg-white dark:bg-[#121418] p-6 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E2E8F0] dark:border-[#262A33] pb-3.5">
                  <div>
                    <h3 className="text-sm font-semibold text-slate-900 dark:text-[#F4F1EA]">
                      Архитектура и граница реальных вычислений SHIVA
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-[#848077] mt-0.5">
                      Честное разделение реальных вычислений и алгоритмической симуляции.
                    </p>
                  </div>
                  <button
                    onClick={sim.refreshFromBackend}
                    className="px-3 py-1.5 rounded-xl border border-[#E2E8F0] dark:border-[#262A33] bg-white dark:bg-[#171A21] hover:bg-slate-50 dark:hover:bg-[#1A1D23] text-xs text-slate-700 dark:text-[#F4F1EA] flex items-center gap-1.5 cursor-pointer"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    <span>Обновить</span>
                  </button>
                </div>

                <div className="grid md:grid-cols-2 gap-6 text-xs">
                  <div className="space-y-2">
                    <div className="font-semibold text-emerald-700 dark:text-[#34D399]">Реальные вычисления</div>
                    <ul className="space-y-1.5 text-slate-700 dark:text-[#B8B3A8] list-disc pl-4">
                      {sim.auditSnapshot.realVsSimulatedBoundary.realData.map((item) => (
                        <li key={item}>{item}</li>
                      ))}
                    </ul>
                  </div>
                  <div className="space-y-2">
                    <div className="font-semibold text-amber-700 dark:text-amber-400">Программная симуляция</div>
                    <ul className="space-y-1.5 text-slate-700 dark:text-[#B8B3A8] list-disc pl-4">
                      {sim.auditSnapshot.realVsSimulatedBoundary.simulatedVisuals.map((item) => (
                        <li key={item}>{item}</li>
                      ))}
                    </ul>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </section>
  );
};
