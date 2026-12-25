import React, { useMemo, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  Archive,
  BarChart3,
  BookOpen,
  Bot,
  Box,
  Brain,
  ChevronDown,
  ChevronUp,
  Code2,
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
import { ScientificMarkdown } from '../ScientificMarkdown.tsx';
import { getDayPhase } from '../../simulation/shivaLifeEngine.ts';
import type {
  ShivaAgentId,
  ShivaInteractionMode,
  ShivaMemoryCategory,
  ShivaMemorySystemType,
  ShivaSectionId,
} from '../../types/shiva.ts';
import { ShivaAnimalShowcaseModal } from './ShivaAnimalShowcaseModal.tsx';
import { ShivaLifeAndCraftPanel } from './ShivaLifeAndCraftPanel.tsx';
import { ShivaArchiMindMonitor, ShivaSpatialMap2D } from './ShivaMindAndMapPanel.tsx';
import { ShivaBodyViewport } from './three/ShivaBodyViewport.tsx';
import { ShivaBrainViewport } from './three/ShivaBrainViewport.tsx';
import { ShivaWorldViewport } from './three/ShivaWorldViewport.tsx';
import { useShivaSimulation } from './useShivaSimulation.ts';
import { useLanguage } from '../../i18n/LanguageContext.tsx';
import {
  SHIVA_BEHAVIOR_LABELS,
  SHIVA_INFECTION_SHORT,
  SHIVA_MEMORY_CATEGORY_LABELS,
  SHIVA_MEMORY_SYSTEM_LABELS,
  SHIVA_SPECIES_LABELS,
  SHIVA_WEAPON_LABELS,
  getLocalizedDayPhaseLabel,
  getLocalizedWildlifeText,
  getLocalizedZoneName,
} from '../../i18n/shivaTranslations.ts';

interface ShivaWorkspaceProps {
  onCloseFullView?: () => void;
  isEmbeddedSection?: boolean;
}

export const ShivaWorkspace: React.FC<ShivaWorkspaceProps> = ({
  onCloseFullView,
  isEmbeddedSection = false,
}) => {
  const { lang, tr } = useLanguage();
  const [activeSection, setActiveSection] = useState<ShivaSectionId>('world');
  const [queryInput, setQueryInput] = useState('');
  const [showEcosystemRoster, setShowEcosystemRoster] = useState(false);
  const [inspectedAnimalId, setInspectedAnimalId] = useState<string | null>(null);

  const [memorySearch, setMemorySearch] = useState('');
  const [memorySystemFilter, setMemorySystemFilter] = useState<'all' | ShivaMemorySystemType>('all');
  const [memoryCategoryFilter, setMemoryCategoryFilter] = useState<'all' | ShivaMemoryCategory>('all');
  const [onlyUnresolved, setOnlyUnresolved] = useState(false);

  const [manualNoteTitle, setManualNoteTitle] = useState('');
  const [manualNoteDetails, setManualNoteDetails] = useState('');
  const [manualNoteCat, setManualNoteCat] = useState<ShivaMemoryCategory>('hypothesis');
  const [proactiveLoading, setProactiveLoading] = useState(false);
  const [codeStudioPrompt, setCodeStudioPrompt] = useState('');
  const [selectedCodeMsgId, setSelectedCodeMsgId] = useState<string | null>(null);

  const sim = useShivaSimulation();
  const codeArtifacts = useMemo(
    () =>
      sim.conversation.filter(
        (m) => m.role === 'agent' && (/```/.test(m.text) || /<!doctype\s+html/i.test(m.text))
      ),
    [sim.conversation]
  );
  const activeCodeArtifact = useMemo(() => {
    if (codeArtifacts.length === 0) return null;
    if (selectedCodeMsgId) {
      const found = codeArtifacts.find((m) => m.id === selectedCodeMsgId);
      if (found) return found;
    }
    return codeArtifacts[codeArtifacts.length - 1];
  }, [codeArtifacts, selectedCodeMsgId]);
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

  const sectionTabs: Array<{ id: ShivaSectionId; label: string; icon: React.ComponentType<any> }> = [
    { id: 'world', label: tr('3D Мир', '3D Ертөнц', '3D World'), icon: Globe2 },
    { id: 'life', label: tr('Жизнь и Крафт', 'Амьдрал ба Бүтээл', 'Life & Craft'), icon: HeartPulse },
    { id: 'body', label: tr('Тело Арчи', 'Арчигийн бие', 'ARCHI Body'), icon: Bot },
    { id: 'anatomy', label: tr('Анатомия', 'Анатоми', 'Anatomy'), icon: Layers },
    { id: 'brain', label: tr('Мозг 3D', 'Тархи 3D', 'Brain 3D'), icon: Brain },
    { id: 'neural', label: 'ARCHIE MIND', icon: Activity },
    { id: 'memory', label: tr('Память и Карта', 'Санах ой ба Зураг', 'Memory & Map'), icon: BookOpen },
    { id: 'conversation', label: tr('Диалог', 'Харилцан яриа', 'Dialogue'), icon: MessageSquare },
    { id: 'code', label: tr('Студия кода', 'Кодын студи', 'Code Studio'), icon: Code2 },
    { id: 'analytics', label: tr('Телеметрия', 'Телеметр', 'Telemetry'), icon: BarChart3 },
  ];

  const quickWorldPrompts = [
    tr(
      'Как твои показатели жизни, еда и здоровье сейчас?',
      'Одоо чиний амьдралын үзүүлэлт, хоол, эрүүл мэнд ямар байна?',
      'How are your vital signs, hunger, and health right now?'
    ),
    tr(
      'Что ты уже построил и какое оружие или броня у тебя есть?',
      'Чи одоогоор юу барьсан бэ, ямар зэвсэг эсвэл хуягтай вэ?',
      'What structures have you built, and what weapon or armor do you have?'
    ),
    tr(
      'Где сейчас волки и какие ресурсы поблизости?',
      'Одоо чононууд хаана байна, ойр орчимд ямар нөөц байгаа вэ?',
      'Where are the wolves right now, and what resources are nearby?'
    ),
  ];

  const agentDisplayName = tr(activeAgent.ruName || 'Арчи', 'Арчи', 'ARCHI');

  const handleDiscussProactive = async (agentId: ShivaAgentId, promptText: string) => {
    sim.setActiveAgentId(agentId);
    setActiveSection('conversation');
    await sim.sendInteractiveQuery(
      agentId,
      tr(
        `Давай обсудим твоё недавнее размышление: «${promptText}»`,
        `Чиний саяны бодлыг хэлэлцье: «${promptText}»`,
        `Let's discuss your recent reflection: "${promptText}"`
      )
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
      tags: ['manual', manualNoteCat],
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
    { label: tr('Голод', 'Өлсгөлөн', 'Hunger'), val: Math.round(needs.hunger), color: '#D97706' },
    { label: tr('Жажда', 'Цангаа', 'Thirst'), val: Math.round(needs.thirst), color: '#0284C7' },
    { label: tr('Сон', 'Нойр', 'Rest'), val: Math.round(needs.sleep), color: '#4F46E5' },
    { label: tr('Здоровье', 'Эрүүл мэнд', 'Health'), val: Math.round(needs.health), color: '#059669' },
    { label: tr('Тепло', 'Дулаан', 'Warmth'), val: Math.round(needs.temperature), color: '#EA580C' },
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
              {tr(
                '01 · Виртуальная экосистема SHIVA · Создатель: Амаржаргал',
                '01 · SHIVA виртуал экосистем · Бүтээгч: Амаржаргал',
                '01 · SHIVA Virtual Ecosystem · Created by Amarjargal'
              )}
            </p>
            <h2 className="font-serif text-3xl sm:text-4xl font-bold tracking-tight text-slate-900 dark:text-[#F4F1EA] leading-[1.12] text-balance">
              {tr(
                'SHIVA — Автономная 3D-экосистема жизни и разума',
                'SHIVA — Амьдрал ба оюун ухааны бие даасан 3D экосистем',
                'SHIVA — Autonomous 3D Ecosystem of Life & Mind'
              )}
            </h2>
            <p className="text-sm sm:text-base text-slate-600 dark:text-[#B8B3A8] max-w-3xl leading-relaxed">
              {tr(
                'Программная симуляция автономной жизни: выживание, охота, болезни и лечение, добыча ресурсов, постройка базы, крафт, 8-шаговый когнитивный цикл и 5-системная память.',
                'Бие даасан амьдралын программ симуляци: амьд үлдэх, ан хийх, өвчин ба эмчилгээ, нөөц олборлох, бааз барих, бүтээл, 8 алхамт танин мэдэхүйн мөчлөг ба 5-системийн санах ой.',
                'Software simulation of autonomous life: survival, hunting, illness and healing, resource mining, base construction, crafting, an 8-phase cognitive loop, and a 5-system memory store.'
              )}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 text-xs shrink-0">
            <div className="flex items-center border border-[#E2E8F0] dark:border-[#262A33] rounded-xl p-1 bg-slate-100/90 dark:bg-[#121418]">
              {(
                [
                  { id: 'observer', label: tr('Наблюдение', 'Ажиглалт', 'Observe') },
                  { id: 'interaction', label: tr('Диалог', 'Харилцан яриа', 'Dialogue') },
                  { id: 'experiment', label: tr('Эксперимент', 'Туршилт', 'Experiment') },
                  { id: 'debug', label: tr('Отладка', 'Засвар', 'Debug') },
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
              {tr('Перейти в Discovery Lab', 'Discovery Lab руу очих', 'Open Discovery Lab')}
            </button>

            {onCloseFullView && (
              <button
                onClick={onCloseFullView}
                className="px-4 py-2 rounded-xl border border-[#E2E8F0] dark:border-[#262A33] bg-white dark:bg-[#121418] hover:border-slate-900 dark:hover:border-[#F4F1EA] text-xs font-medium text-slate-800 dark:text-[#F4F1EA] transition-colors cursor-pointer whitespace-nowrap"
              >
                {tr('К энциклопедии', 'Нэвтэрхий толь руу', 'Back to Encyclopedia')}
              </button>
            )}
          </div>
        </div>

        {/* Navigation Tabs */}
        <nav
          aria-label={tr('Разделы лаборатории SHIVA', 'SHIVA лабораторийн хэсгүүд', 'SHIVA Lab Sections')}
          className="flex items-center gap-5 overflow-x-auto border-b border-[#E2E8F0] dark:border-[#262A33] no-scrollbar"
        >
          {sectionTabs.map((tab) => {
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
              {tr('Скрыть', 'Нуух', 'Dismiss')}
            </button>
          </div>
        )}

        {/* Experiment / Debug Stress Toolbar */}
        {(sim.interactionMode === 'experiment' || sim.interactionMode === 'debug') && (
          <div className="rounded-xl border border-blue-200 dark:border-blue-800/60 bg-blue-50/40 dark:bg-blue-950/25 px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-xs">
            <span className="font-semibold text-slate-900 dark:text-[#F4F1EA]">
              {sim.interactionMode === 'experiment'
                ? tr('Панель экспериментов среды:', 'Орчны туршилтын самбар:', 'Environment Experiment Panel:')
                : tr('Режим отладки когнитивного цикла:', 'Танин мэдэхүйн мөчлөгийн засвар:', 'Cognitive Loop Debug Panel:')}
            </span>
            <div className="flex flex-wrap gap-2">
              <button
                onClick={() => sim.triggerStressCondition('storm_snow')}
                className="px-2.5 py-1 rounded border border-[#E2E8F0] dark:border-[#262A33] bg-white dark:bg-[#121418] text-slate-800 dark:text-[#F4F1EA] hover:bg-slate-50 dark:hover:bg-[#1A1D23] cursor-pointer"
              >
                {tr('Тест: зимняя буря', 'Тест: өвлийн шуурга', 'Test: Winter Storm')}
              </button>
              <button
                onClick={() => sim.triggerStressCondition('infect_wound')}
                className="px-2.5 py-1 rounded border border-[#E2E8F0] dark:border-[#262A33] bg-white dark:bg-[#121418] text-slate-800 dark:text-[#F4F1EA] hover:bg-slate-50 dark:hover:bg-[#1A1D23] cursor-pointer"
              >
                {tr('Тест: заражение раны', 'Тест: шархны халдвар', 'Test: Wound Infection')}
              </button>
              <button
                onClick={() => sim.triggerStressCondition('spawn_supply')}
                className="px-2.5 py-1 rounded border border-[#E2E8F0] dark:border-[#262A33] bg-white dark:bg-[#121418] text-slate-800 dark:text-[#F4F1EA] hover:bg-slate-50 dark:hover:bg-[#1A1D23] cursor-pointer"
              >
                {tr('Выдать материалы крафта', 'Бүтээлийн материал өгөх', 'Grant Crafting Supplies')}
              </button>
              <button
                onClick={() => sim.triggerStressCondition('restore_health')}
                className="px-2.5 py-1 rounded border border-emerald-200 dark:border-emerald-800/60 bg-white dark:bg-[#121418] text-emerald-700 dark:text-[#34D399] hover:bg-emerald-50 dark:hover:bg-emerald-950/30 cursor-pointer"
              >
                {tr('Восстановить здоровье', 'Эрүүл мэнд сэргээх', 'Restore Health')}
              </button>
            </div>
          </div>
        )}

        {/* Streamlined Telemetry Strip */}
        <div className="grid grid-cols-1 lg:grid-cols-12 rounded-2xl border border-[#E2E8F0] dark:border-[#262A33] bg-white dark:bg-[#121418] divide-y lg:divide-y-0 lg:divide-x divide-[#E2E8F0] dark:divide-[#262A33]">
          <div className="lg:col-span-5 px-5 py-4 flex flex-col justify-center min-w-0">
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="font-semibold text-slate-900 dark:text-[#F4F1EA]">
                {tr('День', 'Өдөр', 'Day')} {sim.persistedState.environment.dayCount || 1} ({getLocalizedDayPhaseLabel(dayPhase, lang)})
              </span>
              <span aria-hidden="true" className="text-slate-300 dark:text-[#262A33]">·</span>
              <span className="text-slate-600 dark:text-[#B8B3A8] truncate">
                {SHIVA_WEAPON_LABELS[equipment.weaponType]?.[lang] || equipment.weaponType} · {tr('Броня ур.', 'Хуяг түв.', 'Armor lv.')} {equipment.armorTier}
              </span>
              {infection.status !== 'healthy' && (
                <span className="text-rose-700 dark:text-rose-400 font-semibold">
                  · {SHIVA_INFECTION_SHORT[infection.status]?.[lang] || infection.status} ({Math.round(infection.severity)}%)
                </span>
              )}
            </div>
            <div className="text-xs text-slate-500 dark:text-[#848077] mt-1 truncate">
              {activeAgent.activityLabel} — «{getLocalizedZoneName(activeAgent.currentZone, lang)}»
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
                    {tr('Интерактивный диалог у пенька', 'Хожуул дээрх интерактив яриа', 'Interactive Clearing Stump Dialogue')}
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-[#848077] mt-0.5">
                    {tr(
                      'Арчи опирается на текущее состояние здоровья, запасы, постройки и 5-системную память.',
                      'Арчи одоогийн эрүүл мэнд, нөөц, барилга байгууламж болон 5-системийн санах ойд тулгуурлан хариулдаг.',
                      'ARCHI grounds every response in live vitals, inventory, built structures, and his 5-system memory.'
                    )}
                  </p>
                </div>
                <span className="text-xs font-mono tabular-nums text-slate-600 dark:text-[#B8B3A8]">
                  {sim.isQueryRunning
                    ? activeStepObj?.label || tr('Выполнение...', 'Боловсруулж байна...', 'Processing...')
                    : completedStepsCount === 9
                    ? tr('Цикл завершён (9/9)', 'Мөчлөг дууссан (9/9)', 'Cycle Complete (9/9)')
                    : tr('Готов к диалогу', 'Ярилцахад бэлэн', 'Ready for Dialogue')}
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
                  placeholder={tr(`Спросить ${agentDisplayName}...`, `${agentDisplayName}-аас асуух...`, `Ask ${agentDisplayName}...`)}
                  disabled={sim.isQueryRunning}
                  className="flex-1 bg-slate-50 dark:bg-[#0B0C0E] border border-[#E2E8F0] dark:border-[#262A33] rounded-xl px-4 py-2.5 text-sm text-slate-900 dark:text-[#F4F1EA] placeholder-slate-400 dark:placeholder-[#848077] focus:bg-white dark:focus:bg-[#121418] focus:outline-none focus:border-blue-600"
                />
                <button
                  type="submit"
                  disabled={sim.isQueryRunning || !queryInput.trim()}
                  className="px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white text-sm font-semibold flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap"
                >
                  <Send className="w-4 h-4" />
                  <span>{sim.isQueryRunning ? tr('Арчи отвечает...', 'Арчи хариулж байна...', 'ARCHI replying...') : tr('Спросить', 'Асуух', 'Ask')}</span>
                </button>
              </form>

              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span className="text-slate-400 dark:text-[#848077]">{tr('Примеры:', 'Жишээ нь:', 'Prompts:')}</span>
                {quickWorldPrompts.map((qp) => (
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
                          {msg.role === 'user' ? tr('Вы', 'Та', 'You') : agentDisplayName}
                          {msg.latencyMs ? (
                            <span className="font-mono tabular-nums text-slate-400 dark:text-[#848077] ml-2">
                              {msg.latencyMs} {tr('мс', 'мс', 'ms')}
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
                            <span>{sim.speakingId === msg.id ? tr('Стоп', 'Зогсоох', 'Stop') : tr('Озвучить', 'Унших', 'Speak')}</span>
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
                    {tr('Живая экосистема', 'Амьд экосистем', 'Living Wildlife Ecosystem')} ({sim.animals.filter((a) => a.alive).length}/{sim.animals.length} {tr('особей', 'амьтан', 'entities')})
                  </span>
                  <span aria-hidden="true" className="text-slate-300 dark:text-[#262A33]">·</span>
                  <span className="text-slate-500 dark:text-[#848077]">
                    {tr(
                      'Травоядные, хищники, охота и естественное восстановление популяции · Нажмите на любую особь для просмотра 3D-модели',
                      'Өвсөн тэжээлтэн, махчин амьтад, ан ба байгалийн нөхөн сэргэлт · 3D загварыг үзэхийн тулд амьтан дээр дарна уу',
                      'Herbivores, predators, foraging, and natural population recovery · Click any creature to inspect 3D model'
                    )}
                  </span>
                </div>
                <span className="text-xs text-slate-500 dark:text-[#848077] flex items-center gap-1 shrink-0 ml-3">
                  <span>{showEcosystemRoster ? tr('Скрыть', 'Нуух', 'Hide') : tr('Показать всех', 'Бүгдийг харуулах', 'Show All')}</span>
                  {showEcosystemRoster ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                </span>
              </button>

              {showEcosystemRoster && (
                <div className="border-t border-[#E2E8F0] dark:border-[#262A33] grid sm:grid-cols-2 lg:grid-cols-3 bg-slate-50/40 dark:bg-[#0B0C0E]/40">
                  {sim.animals.map((an) => {
                    const locWild = getLocalizedWildlifeText(an.id, an.species, an.name, '', [], lang);
                    return (
                      <button
                        type="button"
                        key={an.id}
                        onClick={() => setInspectedAnimalId(an.id)}
                        className="group w-full text-left px-6 py-3 flex items-center justify-between text-xs border-b border-r border-[#E2E8F0] dark:border-[#262A33] hover:bg-blue-50/70 dark:hover:bg-[#171B24] transition-colors cursor-pointer"
                      >
                        <div className="min-w-0">
                          <div className="font-medium text-slate-900 dark:text-[#F4F1EA] flex items-center gap-1.5">
                            <span className={!an.alive ? 'line-through text-slate-400 dark:text-[#64748B]' : 'truncate group-hover:text-blue-700 dark:group-hover:text-sky-300 transition-colors'}>
                              {locWild.title}
                            </span>
                            {an.temperament === 'potentially_dangerous' && an.alive && (
                              <span className="text-[11px] text-rose-700 dark:text-rose-400 font-medium flex items-center gap-0.5 shrink-0">
                                <ShieldAlert className="w-3 h-3" /> {tr('Хищник', 'Махчин', 'Predator')}
                              </span>
                            )}
                          </div>
                          <div className="text-[11px] text-slate-500 dark:text-[#848077]">
                            {SHIVA_SPECIES_LABELS[an.species]?.[lang] || an.species} ·{' '}
                            {an.alive
                              ? `${SHIVA_BEHAVIOR_LABELS[an.behavior]?.[lang] || an.behavior} (${an.hp}/${an.maxHp} HP)`
                              : tr('Восстанавливается', 'Сэргэж байна', 'Respawning')}
                          </div>
                        </div>
                        <div className="flex items-center gap-2 shrink-0 ml-2">
                          <span className="font-mono text-[11px] text-slate-400 dark:text-[#848077] tabular-nums">
                            {Math.round(an.x)}, {Math.round(an.z)}
                          </span>
                          <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md border border-slate-200 dark:border-[#2D3340] bg-white dark:bg-[#121418] text-[10px] font-medium text-slate-600 dark:text-[#B8B3A8] group-hover:border-blue-400 group-hover:text-blue-700 dark:group-hover:border-sky-500/60 dark:group-hover:text-sky-300 transition-colors">
                            <Box className="w-3 h-3" />
                            3D
                          </span>
                        </div>
                      </button>
                    );
                  })}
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
            modeTitle={tr('Тело Арчи · 360°', 'Арчигийн бие · 360°', 'ARCHI Body · 360°')}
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
              modeTitle={tr('Анатомия систем', 'Системийн анатоми', 'Systems Anatomy')}
            />
            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {[
                {
                  title: tr('Скелет и приводы', 'Араг яс ба хөтлөгч', 'Skeleton & Actuators'),
                  desc: tr(
                    'Титановый позвоночник, рёбра защиты ядра и шаровые шарниры для ходьбы и посадки.',
                    'Титан нуруу, цөм хамгаалах хавирга болон алхах, суухад зориулсан бөмбөрцөг үе.',
                    'Titanium spine, core guard ribs, and ball joints for locomotion and seating.'
                  ),
                },
                {
                  title: tr('Нейрошина и вычислитель', 'Мэдрэлийн шугам ба тооцоолуур', 'Neural Bus & Compute'),
                  desc: tr(
                    'Тензорные нейромодули, краниальный интерфейс мозга и оптоволоконная шина.',
                    'Тензор нейромодуль, гавлын тархины интерфэйс ба шилэн кабелийн шугам.',
                    'Tensor compute blades, cranial brain interface, and fiber-optic spine bus.'
                  ),
                },
                {
                  title: tr('Питание и циркуляция', 'Эрчим хүч ба эргэлт', 'Power & Circulation'),
                  desc: tr(
                    'Ядро 48В и двухконтурная циркуляция диэлектрического теплоносителя.',
                    '48В цөм болон диэлектрик дулаан зөөгчийн хос хэлхээт эргэлт.',
                    '48V reactor core and dual-loop dielectric coolant circulation.'
                  ),
                },
                {
                  title: tr('Сенсоры и охлаждение', 'Мэдрэгч ба хөргөлт', 'Sensors & Cooling'),
                  desc: tr(
                    'Стереооптика с LiDAR-сканером и пластинчатый радиатор теплоотвода.',
                    'LiDAR сканнертай стерео оптик ба хавтант дулаан гадагшлуулах радиатор.',
                    'Stereo optics with LiDAR scanner and finned thermal radiator.'
                  ),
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
              modeTitle={
                activeSection === 'brain'
                  ? tr('Мозг Арчи · 5 уровней', 'Арчигийн тархи · 5 түвшин', 'ARCHI Brain · 5 Levels')
                  : tr('ARCHIE MIND · Когнитивное ядро', 'ARCHIE MIND · Танин мэдэхүйн цөм', 'ARCHIE MIND · Cognitive Core')
              }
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
                      {tr('Запустить живое вычисление в мозге', 'Тархинд бодит тооцоолол эхлүүлэх', 'Trigger Live Brain Compute')}
                    </h3>
                    <form onSubmit={handleSubmitQuery} className="flex flex-col gap-2.5">
                      <textarea
                        rows={3}
                        value={queryInput}
                        onChange={(e) => setQueryInput(e.target.value)}
                        placeholder={tr(`Задать научный вопрос для ${agentDisplayName}...`, `${agentDisplayName}-д шинжлэх ухааны асуулт тавих...`, `Ask ${agentDisplayName} a scientific question...`)}
                        className="w-full bg-slate-50 dark:bg-[#0B0C0E] border border-[#E2E8F0] dark:border-[#262A33] rounded-xl px-3.5 py-2.5 text-sm text-slate-900 dark:text-[#F4F1EA] focus:bg-white dark:focus:bg-[#121418] focus:outline-none focus:border-blue-600"
                      />
                      <button
                        type="submit"
                        disabled={sim.isQueryRunning || !queryInput.trim()}
                        className="px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-xs font-semibold text-white flex items-center justify-center gap-2 cursor-pointer"
                      >
                        <Cpu className="w-4 h-4" />
                        <span>{sim.isLiveAiComputing ? tr('Выполняется расчёт...', 'Тооцоолол хийгдэж байна...', 'Computing...') : tr('Активировать вычисление', 'Тооцоолол идэвхжүүлэх', 'Activate Compute')}</span>
                      </button>
                    </form>
                  </div>

                  <div className="lg:col-span-7 rounded-2xl border border-[#E2E8F0] dark:border-[#262A33] bg-white dark:bg-[#121418] p-6 space-y-3">
                    <div className="flex items-center justify-between">
                      <h3 className="text-sm font-semibold text-slate-900 dark:text-[#F4F1EA]">
                        {tr('Журнал нейронных вычислений', 'Мэдрэлийн тооцооллын бүртгэл', 'Neural Compute Log')}
                      </h3>
                      <span className="text-xs font-mono tabular-nums text-slate-500 dark:text-[#848077]">
                        {tr('Записей:', 'Бичлэг:', 'Entries:')} {sim.persistedState.aiExecutions.length}
                      </span>
                    </div>
                    {sim.persistedState.aiExecutions.length === 0 ? (
                      <div className="text-xs text-slate-500 dark:text-[#848077] py-8 text-center border border-dashed border-[#E2E8F0] dark:border-[#262A33] rounded-lg">
                        {tr('Пока нет запросов в этой сессии.', 'Энэ сессэд одоогоор хүсэлт алга.', 'No compute queries recorded in this session yet.')}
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
                                {exec.latencyMs} {tr('мс', 'мс', 'ms')}
                              </div>
                              <div className="text-slate-400 dark:text-[#64748B]">~{exec.estimatedTokens} {tr('ток.', 'ток.', 'tok')}</div>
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
                      {tr('5-системный журнал долговременной памяти', 'Урт хугацааны санах ойн 5-системийн бүртгэл', '5-System Long-Term Memory Journal')}
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-[#848077] mt-0.5">
                      {tr(
                        'Эпизодическая, семантическая, процедурная, пространственная и социальная память.',
                        'Үйл явдлын, утга зүйн, үйлдлийн, орон зайн болон нийгмийн санах ой.',
                        'Episodic, semantic, procedural, spatial, and social memory streams.'
                      )}
                    </p>
                  </div>
                  <button
                    onClick={sim.resetMemory}
                    className="px-3 py-1.5 rounded-lg border border-rose-200 dark:border-rose-800/60 bg-rose-50 dark:bg-rose-950/30 hover:bg-rose-100 dark:hover:bg-rose-950/50 text-xs text-rose-700 dark:text-rose-300 font-medium flex items-center gap-1.5 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>{tr('Сбросить мир', 'Ертөнцийг дахин эхлүүлэх', 'Reset World')}</span>
                  </button>
                </div>

                <div className="grid sm:grid-cols-4 gap-2">
                  <div className="sm:col-span-2 relative">
                    <Search className="w-3.5 h-3.5 text-slate-400 dark:text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={memorySearch}
                      onChange={(e) => setMemorySearch(e.target.value)}
                      placeholder={tr('Поиск по памяти...', 'Санах ойгоос хайх...', 'Search memory entries...')}
                      className="w-full bg-slate-50 dark:bg-[#0B0C0E] border border-[#E2E8F0] dark:border-[#262A33] rounded-lg pl-8 pr-3 py-2 text-xs text-slate-900 dark:text-[#F4F1EA]"
                    />
                  </div>
                  <select
                    value={memorySystemFilter}
                    onChange={(e) => setMemorySystemFilter(e.target.value as any)}
                    className="bg-slate-50 dark:bg-[#0B0C0E] border border-[#E2E8F0] dark:border-[#262A33] rounded-lg px-2.5 py-2 text-xs text-slate-800 dark:text-[#F4F1EA]"
                  >
                    {Object.entries(SHIVA_MEMORY_SYSTEM_LABELS).map(([k, labels]) => (
                      <option key={k} value={k}>
                        {labels[lang]}
                      </option>
                    ))}
                  </select>
                  <select
                    value={memoryCategoryFilter}
                    onChange={(e) => setMemoryCategoryFilter(e.target.value as any)}
                    className="bg-slate-50 dark:bg-[#0B0C0E] border border-[#E2E8F0] dark:border-[#262A33] rounded-lg px-2.5 py-2 text-xs text-slate-800 dark:text-[#F4F1EA]"
                  >
                    {Object.entries(SHIVA_MEMORY_CATEGORY_LABELS).map(([k, labels]) => (
                      <option key={k} value={k}>
                        {labels[lang]}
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
                  <span>{tr('Только открытые гипотезы', 'Зөвхөн шийдэгдээгүй таамаглал', 'Only Open Hypotheses')}</span>
                </label>

                <div className="divide-y divide-[#E2E8F0] dark:divide-[#262A33] max-h-[480px] overflow-y-auto">
                  {filteredMemories.length === 0 ? (
                    <div className="text-xs text-slate-500 dark:text-[#848077] py-8 text-center">
                      {tr('Записей не найдено.', 'Бичлэг олдсонгүй.', 'No memory entries match your filter.')}
                    </div>
                  ) : (
                    filteredMemories.map((m) => (
                      <div key={m.id} className="py-3 space-y-1">
                        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500 dark:text-[#848077]">
                          <span>
                            {SHIVA_MEMORY_SYSTEM_LABELS[m.memorySystem || 'episodic']?.[lang]} ·{' '}
                            {SHIVA_MEMORY_CATEGORY_LABELS[m.category]?.[lang]} · {m.zone}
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
                  <h3 className="text-sm font-semibold text-slate-900 dark:text-[#F4F1EA]">
                    {tr('Добавить запись в память', 'Санах ойд бичлэг нэмэх', 'Add Memory Entry')}
                  </h3>
                  <form onSubmit={handleAddManualMemory} className="space-y-2.5 text-xs">
                    <select
                      value={manualNoteCat}
                      onChange={(e) => setManualNoteCat(e.target.value as ShivaMemoryCategory)}
                      className="w-full bg-slate-50 dark:bg-[#0B0C0E] border border-[#E2E8F0] dark:border-[#262A33] rounded-xl px-3 py-2 text-slate-800 dark:text-[#F4F1EA]"
                    >
                      <option value="hypothesis">{tr('Гипотеза', 'Таамаглал', 'Hypothesis')}</option>
                      <option value="observation">{tr('Наблюдение', 'Ажиглалт', 'Observation')}</option>
                      <option value="research">{tr('Исследование', 'Судалгаа', 'Research')}</option>
                      <option value="location">{tr('Локация', 'Байршил', 'Location')}</option>
                      <option value="crafting">{tr('Технология', 'Технологи', 'Technology')}</option>
                    </select>
                    <input
                      type="text"
                      value={manualNoteTitle}
                      onChange={(e) => setManualNoteTitle(e.target.value)}
                      placeholder={tr('Заголовок...', 'Гарчиг...', 'Title...')}
                      className="w-full bg-slate-50 dark:bg-[#0B0C0E] border border-[#E2E8F0] dark:border-[#262A33] rounded-xl px-3 py-2 text-slate-900 dark:text-[#F4F1EA]"
                    />
                    <textarea
                      rows={3}
                      value={manualNoteDetails}
                      onChange={(e) => setManualNoteDetails(e.target.value)}
                      placeholder={tr('Подробности...', 'Дэлгэрэнгүй...', 'Details...')}
                      className="w-full bg-slate-50 dark:bg-[#0B0C0E] border border-[#E2E8F0] dark:border-[#262A33] rounded-xl px-3 py-2 text-slate-900 dark:text-[#F4F1EA]"
                    />
                    <button
                      type="submit"
                      className="w-full py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <Plus className="w-4 h-4" />
                      <span>{tr('Сохранить', 'Хадгалах', 'Save')}</span>
                    </button>
                  </form>
                </div>

                {/* Snapshot / Backup & Restore */}
                <div className="rounded-2xl border border-[#E2E8F0] dark:border-[#262A33] bg-white dark:bg-[#121418] p-6 space-y-3 text-xs">
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-semibold text-slate-900 dark:text-[#F4F1EA] flex items-center gap-1.5">
                      <Archive className="w-4 h-4 text-blue-600 dark:text-[#3B82F6]" />
                      <span>{tr('Снимки и восстановление', 'Нөөц зураглал ба Сэргээх', 'Snapshots & Restore')}</span>
                    </h3>
                    <button
                      onClick={() => sim.createBackupSnapshot()}
                      className="px-2.5 py-1 rounded-md border border-[#E2E8F0] dark:border-[#262A33] bg-slate-50 dark:bg-[#171A21] hover:bg-slate-100 dark:hover:bg-[#1A1D23] text-slate-800 dark:text-[#F4F1EA] font-medium cursor-pointer"
                    >
                      {tr('Создать снимок', 'Нөөц авах', 'Create Snapshot')}
                    </button>
                  </div>
                  {sim.backups.length === 0 ? (
                    <p className="text-slate-500 dark:text-[#848077]">
                      {tr('Сохранённых резервных точек пока нет.', 'Хадгалсан нөөц цэг одоогоор алга.', 'No saved backup snapshots yet.')}
                    </p>
                  ) : (
                    <div className="divide-y divide-[#E2E8F0] dark:divide-[#262A33]">
                      {sim.backups.map((b) => (
                        <div key={b.id} className="py-2 flex items-center justify-between gap-2">
                          <div>
                            <div className="font-medium text-slate-900 dark:text-[#F4F1EA]">{b.label}</div>
                            <div className="text-[11px] text-slate-500 dark:text-[#848077]">
                              {tr('Построек:', 'Барилга:', 'Structures:')} {b.structuresCount} · {tr('Память:', 'Санах ой:', 'Memory:')} {b.memoriesCount}
                            </div>
                          </div>
                          <button
                            onClick={() => sim.restoreBackupSnapshot(b.id)}
                            className="px-2 py-1 rounded border border-blue-200 dark:border-blue-800/60 text-blue-700 dark:text-[#60A5FA] hover:bg-blue-50 dark:hover:bg-blue-950/30 flex items-center gap-1 cursor-pointer"
                          >
                            <RotateCcw className="w-3 h-3" />
                            <span>{tr('Откатить', 'Сэргээх', 'Restore')}</span>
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
                    <h3 className="text-base font-semibold text-slate-900 dark:text-[#F4F1EA]">
                      {tr(`Диалог с ${agentDisplayName}`, `${agentDisplayName}-тай харилцах яриа`, `Dialogue with ${agentDisplayName}`)}
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-[#848077] mt-0.5">
                      {tr(
                        'Арчи отвечает на базе реального инвентаря, построек, здоровья и 5-системной памяти.',
                        'Арчи бодит агуулах, барилга, эрүүл мэнд болон 5-системийн санах ойд тулгуурлан хариулдаг.',
                        'ARCHI answers using live inventory, built structures, health telemetry, and 5-system memory.'
                      )}
                    </p>
                  </div>
                  <span className="text-xs font-medium text-blue-700 dark:text-[#60A5FA]">
                    {sim.isQueryRunning ? tr('Формулирует ответ...', 'Хариу бэлдэж байна...', 'Formulating reply...') : tr('На связи', 'Холбоотой', 'Online')}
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
                          {m.role === 'user' ? tr('Вы', 'Та', 'You') : agentDisplayName}
                        </span>
                        {m.role === 'agent' && (
                          <button
                            onClick={() => sim.speakMessage(m.id, m.text)}
                            className="text-blue-600 dark:text-[#60A5FA] hover:text-blue-800 flex items-center gap-1 cursor-pointer"
                          >
                            {sim.speakingId === m.id ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
                            <span>{sim.speakingId === m.id ? tr('Стоп', 'Зогсоох', 'Stop') : tr('Озвучить', 'Унших', 'Speak')}</span>
                          </button>
                        )}
                      </div>
                      <div className="text-slate-800 dark:text-[#F4F1EA] leading-relaxed">
                        {m.role === 'agent' ? (
                          <ScientificMarkdown
                            content={m.text}
                            onAskArchiFix={(fixPrompt) => {
                              setActiveSection('code');
                              void sim.sendInteractiveQuery(sim.activeAgentId, `[CODE_TASK:debug] ${fixPrompt}`);
                            }}
                          />
                        ) : (
                          <p className="whitespace-pre-wrap">{m.text}</p>
                        )}
                      </div>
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
                  placeholder={tr(`Задать вопрос для ${agentDisplayName}...`, `${agentDisplayName}-аас асуулт асуух...`, `Ask ${agentDisplayName} anything...`)}
                  className="flex-1 bg-slate-50 dark:bg-[#0B0C0E] border border-[#E2E8F0] dark:border-[#262A33] rounded-lg px-3.5 py-2.5 text-sm text-slate-900 dark:text-[#F4F1EA]"
                />
                <button
                  type="submit"
                  disabled={sim.isQueryRunning || !queryInput.trim()}
                  className="px-5 py-2.5 rounded-lg bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                >
                  <Send className="w-4 h-4" />
                  <span>{tr('Отправить', 'Илгээх', 'Send')}</span>
                </button>
              </form>
            </div>

            <div className="lg:col-span-5 space-y-5">
              <div className="rounded-2xl border border-[#E2E8F0] dark:border-[#262A33] bg-white dark:bg-[#121418] p-6 space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-semibold text-slate-900 dark:text-[#F4F1EA]">
                    {tr('Инициативные сообщения Арчи', 'Арчигийн санаачилсан бодлууд', 'Proactive Reflections from ARCHI')}
                  </h3>
                  <button
                    onClick={handleTriggerProactiveNow}
                    disabled={proactiveLoading}
                    className="px-3 py-1.5 rounded-lg border border-[#E2E8F0] dark:border-[#262A33] bg-slate-50 dark:bg-[#171A21] hover:bg-slate-100 dark:hover:bg-[#1A1D23] text-xs text-slate-700 dark:text-[#F4F1EA] font-medium flex items-center gap-1 cursor-pointer"
                  >
                    <Sparkles className="w-3.5 h-3.5 text-blue-600 dark:text-[#3B82F6]" />
                    <span>{proactiveLoading ? tr('Генерация...', 'Үүсгэж байна...', 'Generating...') : tr('Сгенерировать', 'Үүсгэх', 'Generate')}</span>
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
                          {tr('Озвучить', 'Унших', 'Speak')}
                        </button>
                        <button
                          onClick={() => handleDiscussProactive(p.agentId, p.text)}
                          className="text-[11px] font-semibold text-blue-600 dark:text-[#60A5FA] hover:text-blue-800 cursor-pointer"
                        >
                          {tr('Обсудить с Арчи', 'Арчитай хэлэлцэх', 'Discuss with ARCHI')}
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="rounded-2xl border border-[#E2E8F0] dark:border-[#262A33] bg-white dark:bg-[#121418] p-6 space-y-3 text-xs">
                <h3 className="text-sm font-semibold text-slate-900 dark:text-[#F4F1EA]">
                  {tr('Настройки автономного общения', 'Бие даасан ярианы тохиргоо', 'Autonomous Dialogue Settings')}
                </h3>
                <div>
                  <div className="flex justify-between text-slate-700 dark:text-[#B8B3A8] mb-1">
                    <span>{tr('Интервал инициативных сообщений', 'Санаачилсан мессежийн давтамж', 'Proactive reflection interval')}</span>
                    <span className="font-mono font-semibold tabular-nums">
                      {sim.persistedState.settings.proactiveIntervalSec} {tr('сек', 'сек', 's')}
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
                  <span>{tr('Режим тишины', 'Чимээгүй горим', 'Quiet hours mode')}</span>
                  <input
                    type="checkbox"
                    checked={sim.persistedState.settings.quietHoursEnabled}
                    onChange={(e) => sim.updateSettings({ quietHoursEnabled: e.target.checked })}
                    className="accent-blue-600"
                  />
                </label>
                <label className="flex items-center justify-between text-slate-700 dark:text-[#B8B3A8] cursor-pointer">
                  <span>{tr('Отключить уведомления', 'Мэдэгдэл унтраах', 'Mute notifications')}</span>
                  <input
                    type="checkbox"
                    checked={sim.persistedState.settings.notificationsMuted}
                    onChange={(e) => sim.updateSettings({ notificationsMuted: e.target.checked })}
                    className="accent-blue-600"
                  />
                </label>
                <label className="flex items-center justify-between text-slate-700 dark:text-[#B8B3A8] cursor-pointer">
                  <span>{tr('Авто-озвучка ответов', 'Хариултыг автоматаар унших', 'Auto-speak responses')}</span>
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

        {activeSection === 'code' && (
          <div className="grid lg:grid-cols-12 gap-6 items-start">
            <div className="lg:col-span-4 rounded-2xl border border-[#E2E8F0] dark:border-[#262A33] bg-white dark:bg-[#121418] p-5 space-y-4">
              <div className="border-b border-[#E2E8F0] dark:border-[#262A33] pb-3.5">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-base font-semibold text-slate-900 dark:text-[#F4F1EA] flex items-center gap-2">
                    <Code2 className="w-4 h-4 text-blue-600 dark:text-[#60A5FA]" />
                    <span>{tr('Студия кода SHIVA', 'SHIVA Кодын студи', 'SHIVA Code Studio')}</span>
                  </h3>
                  <span className="text-[11px] font-mono text-slate-500 dark:text-[#848077] tabular-nums">
                    {codeArtifacts.length} {tr('сборок', 'хувилбар', 'builds')}
                  </span>
                </div>
                <p className="text-xs text-slate-500 dark:text-[#848077] mt-1 leading-relaxed">
                  {tr(
                    'Системный архитектор SHIVA пишет целые игры, симуляторы и многофайловые проекты (до 65K токенов с авто-достройкой) без заглушек и с живым предпросмотром.',
                    'SHIVA системийн архитектор нь бүтэн тоглоом, симулятор, олон файлт төслийг (65K хүртэл токен) заглушкгүй бичиж шууд ажиллуулна.',
                    'SHIVA Systems Architect writes complete games, simulations, and multi-file apps (up to 65K tokens with auto-continuation) with live sandbox preview.'
                  )}
                </p>
              </div>

              <div className="space-y-2">
                <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-[#848077]">
                  {tr('Готовые шаблоны приложений', 'Бэлэн програмын загвар', 'Quick Build Presets')}
                </div>
                <div className="grid grid-cols-1 gap-1.5">
                  {[
                    {
                      label: tr('Шахматы (полные правила ФИДЕ + ИИ)', 'Шатар (ФИДЕ бүрэн дүрэм + AI)', 'Chess (Full FIDE Rules + AI)'),
                      prompt: tr(
                        'Напиши полноценные шахматы без багов в одном самодостаточном index.html: все правила ФИДЕ (легальные ходы с проверкой шаха, мата и пата, длинная и короткая рокировка с проверкой битых полей, взятие на проходе en passant, превращение пешки, правило 50 ходов и троекратное повторение), умный ИИ с альфа-бета отсечением и таблицами позиций, отмена хода, нотация SAN, переворот доски и выбор уровня сложности.',
                        'Нэг бүрэн index.html дотор алдаагүй шатар бич: ФИДЕ бүх дүрэм (шаг/мат/пат, сэлгээ, эн-пассант, хүү дэвших, 50 нүүдлийн дүрэм), альфа-бета AI, буцаах, SAN бичлэг, самбар эргүүлэх, түвшин сонголт.',
                        'Build a complete bug-free Chess game in a single self-contained index.html: full FIDE rules (legal move filter checking check/checkmate/stalemate, kingside & queenside castling checking attacked squares, en passant, pawn promotion dialog, 50-move & threefold repetition), Alpha-Beta AI with piece-square tables, move undo, SAN notation log, board flip, and difficulty selector.'
                      ),
                    },
                    {
                      label: tr('Сапёр Pro + Рекорды + Хорды', 'Сапёр Pro + Рекорд', 'Minesweeper Pro + Chording'),
                      prompt: tr(
                        'Напиши полноценный Сапёр в одном index.html без багов: уровни Новичок/Любитель/Эксперт, первый клик всегда безопасен (свободная зона 3×3), ПКМ флаг/вопрос, хордирование по двойному клику или СКМ, рекурсивное раскрытие нулей без зависания, таймер, счётчик мин и сохранение лучших рекордов в localStorage.',
                        'Нэг index.html дотор алдаагүй Сапёр бич: 3 түвшин, эхний даралт үргэлж аюулгүй, баруун товчоор туг, chording, таймер ба localStorage рекорд.',
                        'Write a complete bug-free Minesweeper in a single index.html: Beginner/Intermediate/Expert presets, guaranteed safe first click area, flag/question right-click, chording on double-click, BFS zero-flood reveal, timer, mine counter, and localStorage high scores.'
                      ),
                    },
                    {
                      label: tr('2D Физический движок + Графики', '2D Физик хөдөлгүүр + График', '2D Physics Engine + Plots'),
                      prompt: tr(
                        'Создай интерактивную 2D физическую песочницу на Canvas (один index.html): упругие столкновения твёрдых тел, гравитация, трение, пружинные связи, график кинетической/потенциальной энергии в реальном времени, пауза, замедление времени и создание объектов мышью без багов.',
                        'Canvas дээр 2D физик песочница (index.html) бүтээ: уян мөргөлдөөн, таталцал, пүрш, энергийн график, пауз ба хулганаар биет үүсгэх.',
                        'Create an interactive 2D physics sandbox on Canvas (single index.html): elastic rigid-body collisions, gravity, springs, real-time kinetic/potential energy plot, time-scale controls, and mouse object spawning.'
                      ),
                    },
                    {
                      label: tr('Многофайловый Канбан + Аналитика', 'Олон файлт Канбан + Аналитик', 'Multi-file Kanban + Analytics'),
                      prompt: tr(
                        'Создай многофайловое веб-приложение Канбан-доски (index.html, styles.css, src/store.js, src/app.js): перетаскивание карточек между колонками, теги приоритета, поиск и фильтры, живой график распределения задач и сохранение в localStorage без заглушек.',
                        'Олон файлт Канбан самбар (index.html, styles.css, src/store.js, src/app.js) бүтээ: чирж зөөх, шүүлтүүр, хайлт, график ба localStorage хадгалалт.',
                        'Build a multi-file Kanban board web app (index.html, styles.css, src/store.js, src/app.js): column drag-and-drop, priority tags, search & filters, live distribution chart, and localStorage persistence.'
                      ),
                    },
                  ].map((preset) => (
                    <button
                      key={preset.label}
                      type="button"
                      disabled={sim.isQueryRunning}
                      onClick={() => setCodeStudioPrompt(preset.prompt)}
                      className="text-left px-3 py-2 rounded-xl border border-[#E2E8F0] dark:border-[#262A33] bg-slate-50/70 dark:bg-[#171A21] hover:border-blue-500/60 hover:bg-blue-50/40 dark:hover:bg-blue-950/20 text-xs font-medium text-slate-800 dark:text-[#F4F1EA] transition-colors cursor-pointer disabled:opacity-50"
                    >
                      {preset.label}
                    </button>
                  ))}
                </div>
              </div>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  const task = codeStudioPrompt.trim();
                  if (!task || sim.isQueryRunning) return;
                  setSelectedCodeMsgId(null);
                  const taggedPrompt = task.includes('[CODE_TASK:')
                    ? task
                    : `[CODE_TASK:full_app] ${task}`;
                  setCodeStudioPrompt('');
                  void sim.sendInteractiveQuery(sim.activeAgentId, taggedPrompt);
                }}
                className="space-y-3"
              >
                <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-[#848077]">
                  {tr('Техническое задание для SHIVA', 'SHIVA-д өгөх техникийн даалгавар', 'Engineering Prompt for SHIVA')}
                </label>
                <textarea
                  value={codeStudioPrompt}
                  onChange={(e) => setCodeStudioPrompt(e.target.value)}
                  disabled={sim.isQueryRunning}
                  rows={6}
                  placeholder={tr(
                    'Например: напиши шахматы с полными правилами и ИИ без багов, или опиши любой сайт, игру или инструмент...',
                    'Жишээ нь: бүрэн дүрэм ба AI-тай шатар бич, эсвэл ямар нэг вэб програм, тоглоом тайлбарлана уу...',
                    'E.g., build a complete bug-free Chess game with full rules and AI, or describe any web app, game, or tool...'
                  )}
                  className="w-full rounded-xl border border-[#E2E8F0] dark:border-[#262A33] bg-slate-50 dark:bg-[#0B0C0E] px-3 py-2.5 text-xs text-slate-900 dark:text-[#F4F1EA] focus:outline-none focus:border-blue-600 resize-y"
                />
                <div className="flex flex-wrap gap-2">
                  <button
                    type="submit"
                    disabled={sim.isQueryRunning || !codeStudioPrompt.trim()}
                    className="flex-1 px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>
                      {sim.isQueryRunning
                        ? tr('SHIVA проектирует и пишет код...', 'SHIVA код бичиж байна...', 'SHIVA is architecting code...')
                        : tr('Сгенерировать без багов', 'Алдаагүй код үүсгэх', 'Generate Bug-Free App')}
                    </span>
                  </button>
                  {activeCodeArtifact && (
                    <button
                      type="button"
                      disabled={sim.isQueryRunning}
                      onClick={() => {
                        setCodeStudioPrompt(
                          tr(
                            'Доработай текущий проект: устрани любые баги, улучши дизайн, добавь анимации и проверь все краевые случаи.',
                            'Одоогийн төслийг сайжруул: бүх алдааг засч, дизайн ба хөдөлгөөн нэмж, хязгаарын тохиолдлыг шалга.',
                            'Upgrade the current build: fix any edge-case bugs, refine the UI and animations, and verify zero runtime errors.'
                          )
                        );
                      }}
                      className="px-3 py-2.5 rounded-xl border border-[#E2E8F0] dark:border-[#262A33] bg-white dark:bg-[#171A21] hover:border-blue-500 text-xs font-medium text-slate-700 dark:text-[#B8B3A8] cursor-pointer whitespace-nowrap"
                    >
                      {tr('Улучшить текущий', 'Одоогийн кодыг сайжруулах', 'Refine Current')}
                    </button>
                  )}
                </div>
              </form>

              {sim.isQueryRunning && (
                <div className="rounded-xl border border-blue-200 dark:border-blue-800/60 bg-blue-50/60 dark:bg-blue-950/25 p-3 text-xs text-blue-900 dark:text-blue-200 space-y-1">
                  <div className="font-semibold flex items-center gap-1.5">
                    <Cpu className="w-3.5 h-3.5" />
                    <span>{tr('Активен конвейер полной генерации (до 65K токенов)', 'Бүтэн генерацийн шугам ажиллаж байна (65K хүртэл токен)', 'Deep generation pipeline active (up to 65K tokens)')}</span>
                  </div>
                  <p className="text-[11px] opacity-90">{sim.lastExecutionLabel}</p>
                </div>
              )}
            </div>

            <div className="lg:col-span-8 rounded-2xl border border-[#E2E8F0] dark:border-[#262A33] bg-white dark:bg-[#121418] p-5 space-y-4 min-w-0">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E2E8F0] dark:border-[#262A33] pb-3.5">
                <div>
                  <h3 className="text-sm font-semibold text-slate-900 dark:text-[#F4F1EA]">
                    {tr('Живая песочница и аудит кода SHIVA', 'SHIVA Шууд урьдчилан харах ба кодын шалгалт', 'SHIVA Live Sandbox & Static Audit')}
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-[#848077] mt-0.5">
                    {tr(
                      'Любой сгенерированный проект или HTML-приложение запускается здесь сразу с консолью, аудитом и кнопкой авто-исправления.',
                      'Үүсгэсэн аливаа төсөл эсвэл HTML програм энд шууд консол, шалгалт болон авто-засвартай ажиллана.',
                      'Generated projects and HTML apps execute live here with runtime console, static audit, and 1-click auto-fix.'
                    )}
                  </p>
                </div>
                {codeArtifacts.length > 1 && (
                  <select
                    aria-label={tr('История сборок', 'Хувилбарын түүх', 'Build history')}
                    value={activeCodeArtifact?.id || ''}
                    onChange={(e) => setSelectedCodeMsgId(e.target.value)}
                    className="px-2.5 py-1.5 rounded-lg border border-[#E2E8F0] dark:border-[#262A33] bg-slate-50 dark:bg-[#0B0C0E] text-xs text-slate-800 dark:text-[#F4F1EA]"
                  >
                    {codeArtifacts.map((art, i) => (
                      <option key={art.id} value={art.id}>
                        {tr('Сборка', 'Хувилбар', 'Build')} #{i + 1} · {new Date(art.timestamp).toLocaleTimeString()}
                      </option>
                    ))}
                  </select>
                )}
              </div>

              {activeCodeArtifact ? (
                <div className="space-y-2">
                  {activeCodeArtifact.latencyMs && (
                    <div className="flex flex-wrap items-center gap-3 text-[11px] font-mono text-slate-500 dark:text-[#848077] tabular-nums">
                      <span>{activeCodeArtifact.modelUsed || 'ARCHI Systems'}</span>
                      <span>·</span>
                      <span>{(activeCodeArtifact.latencyMs / 1000).toFixed(1)}s</span>
                      {activeCodeArtifact.estimatedTokens && (
                        <>
                          <span>·</span>
                          <span>~{activeCodeArtifact.estimatedTokens} tokens</span>
                        </>
                      )}
                    </div>
                  )}
                  <ScientificMarkdown
                    content={activeCodeArtifact.text}
                    onAskArchiFix={(fixPrompt) => {
                      void sim.sendInteractiveQuery(sim.activeAgentId, `[CODE_TASK:debug] ${fixPrompt}`);
                    }}
                  />
                </div>
              ) : (
                <div className="rounded-xl border border-dashed border-[#CBD5E1] dark:border-[#262A33] bg-slate-50/50 dark:bg-[#0B0C0E]/50 p-10 text-center space-y-2">
                  <Code2 className="w-8 h-8 mx-auto text-blue-600/80 dark:text-[#60A5FA]/80" />
                  <h4 className="text-sm font-semibold text-slate-900 dark:text-[#F4F1EA]">
                    {tr('Студия кода готова к работе', 'Кодын студи ажиллахад бэлэн', 'Code Studio is ready')}
                  </h4>
                  <p className="text-xs text-slate-500 dark:text-[#848077] max-w-md mx-auto leading-relaxed">
                    {tr(
                      'Выберите шаблон слева (например, «Шахматы (полные правила ФИДЕ + ИИ)») или опишите своё приложение. Код сразу откроется в интерактивном окне с консолью и экспортом.',
                      'Зүүн талаас загвар сонгох эсвэл өөрийн програмаа бичнэ үү. Код шууд интерактив цонхонд нээгдэнэ.',
                      'Pick a preset on the left (such as Chess with FIDE rules + AI) or enter your own engineering spec. Live preview and audit will appear here.'
                    )}
                  </p>
                </div>
              )}
            </div>
          </div>
        )}

        {activeSection === 'analytics' && (
          <div className="space-y-6">
            <div className="grid lg:grid-cols-2 gap-6">
              <div className="rounded-2xl border border-[#E2E8F0] dark:border-[#262A33] bg-white dark:bg-[#121418] p-6 space-y-4 text-xs">
                <div className="flex items-center justify-between">
                  <div>
                    <span className="font-semibold text-sm text-slate-900 dark:text-[#F4F1EA]">{agentDisplayName}</span>
                    <span className="text-slate-500 dark:text-[#848077] ml-2">· {getLocalizedZoneName(activeAgent.currentZone, lang)}</span>
                  </div>
                  <span className="font-mono tabular-nums text-slate-500 dark:text-[#848077]">
                    {tr('Шагов:', 'Алхам:', 'Steps:')} {activeAgent.stepsWalked} · {tr('Записей:', 'Бичлэг:', 'Notes:')} {activeAgent.observationsCount}
                  </span>
                </div>
                <p className="text-slate-500 dark:text-[#848077] leading-relaxed">
                  {tr(
                    'Шкалы отражают алгоритмическую модель автономной жизни, а не человеческие переживания или сознание.',
                    'Үзүүлэлтүүд нь хүний мэдрэмж эсвэл ухамсар бус бие даасан амьдралын алгоритмын загварыг харуулна.',
                    'Gauges represent an algorithmic model of autonomous survival, not human sentience or consciousness.'
                  )}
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
                  <h3 className="font-semibold text-sm text-slate-900 dark:text-[#F4F1EA]">
                    {tr('Телеметрия среды и расчётов', 'Орчин ба тооцооллын телеметр', 'Environment & Compute Telemetry')}
                  </h3>
                  <span className="text-xs font-mono tabular-nums text-slate-500 dark:text-[#848077]">
                    {tr('Запросов расчёта:', 'Тооцооллын хүсэлт:', 'Compute calls:')} {sim.aiTelemetry?.totalCalls ?? 0}
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-4 text-xs border-y border-[#E2E8F0] dark:border-[#262A33] py-4">
                  <div>
                    <div className="text-slate-500 dark:text-[#848077]">{tr('Нейронный узел', 'Мэдрэлийн зангилаа', 'Neural Node')}</div>
                    <div className="text-slate-900 dark:text-[#F4F1EA] font-semibold mt-1 truncate">
                      {sim.aiTelemetry?.preferredModel || 'ARCHI Engine'}
                    </div>
                  </div>
                  <div>
                    <div className="text-slate-500 dark:text-[#848077]">{tr('Время отклика', 'Хариу өгөх хугацаа', 'Response Latency')}</div>
                    <div className="text-emerald-700 dark:text-[#34D399] font-mono font-semibold mt-1 tabular-nums">
                      {sim.aiTelemetry?.avgLatencyMs ? `${sim.aiTelemetry.avgLatencyMs} ${tr('мс', 'мс', 'ms')}` : '—'}
                    </div>
                  </div>
                  <div>
                    <div className="text-slate-500 dark:text-[#848077]">{tr('Уровень технологий', 'Технологийн түвшин', 'Technology Tier')}</div>
                    <div className="text-blue-700 dark:text-[#60A5FA] font-mono font-semibold mt-1 tabular-nums">
                      {tr('Этап', 'Үе шат', 'Stage')} {sim.persistedState.techStage || 1} / 4
                    </div>
                  </div>
                  <div>
                    <div className="text-slate-500 dark:text-[#848077]">{tr('Построено объектов', 'Баригдсан обьект', 'Built Structures')}</div>
                    <div className="text-amber-700 dark:text-amber-400 font-mono font-semibold mt-1 tabular-nums">
                      {(sim.persistedState.structures || []).length} {tr('сооруж.', 'байгууламж', 'units')}
                    </div>
                  </div>
                </div>
                <p className="text-xs text-slate-600 dark:text-[#B8B3A8] leading-relaxed">
                  {tr(
                    'Локальные циклы жизни работают на 15 Гц без нагрузки на сеть; нейронный модуль активируется точечно для диалогов, научных выводов и инициативных размышлений.',
                    'Дотоод амьдралын мөчлөг сүлжээний ачаалалгүйгээр 15 Гц давтамжтай ажилладаг; мэдрэлийн модуль харилцан яриа, шинжлэх ухааны дүгнэлт, бодолд л идэвхжинэ.',
                    'Local life loops run at 15 Hz with zero network overhead; neural compute activates selectively for dialogue, scientific reasoning, and proactive reflections.'
                  )}
                </p>
              </div>
            </div>

            {sim.auditSnapshot && (
              <div className="rounded-2xl border border-[#E2E8F0] dark:border-[#262A33] bg-white dark:bg-[#121418] p-6 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E2E8F0] dark:border-[#262A33] pb-3.5">
                  <div>
                    <h3 className="text-sm font-semibold text-slate-900 dark:text-[#F4F1EA]">
                      {tr(
                        'Архитектура и граница реальных вычислений SHIVA',
                        'SHIVA-гийн архитектур ба бодит тооцооллын зааг',
                        'SHIVA Architecture & Real Compute Boundary'
                      )}
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-[#848077] mt-0.5">
                      {tr(
                        'Честное разделение реальных вычислений и алгоритмической симуляции.',
                        'Бодит тооцоолол болон алгоритмын симуляцийн ил тод зааг.',
                        'Transparent separation between live compute and algorithmic world simulation.'
                      )}
                    </p>
                  </div>
                  <button
                    onClick={sim.refreshFromBackend}
                    className="px-3 py-1.5 rounded-xl border border-[#E2E8F0] dark:border-[#262A33] bg-white dark:bg-[#171A21] hover:bg-slate-50 dark:hover:bg-[#1A1D23] text-xs text-slate-700 dark:text-[#F4F1EA] flex items-center gap-1.5 cursor-pointer"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    <span>{tr('Обновить', 'Шинэчлэх', 'Refresh')}</span>
                  </button>
                </div>

                <div className="grid md:grid-cols-2 gap-6 text-xs">
                  <div className="space-y-2">
                    <div className="font-semibold text-emerald-700 dark:text-[#34D399]">
                      {tr('Реальные вычисления', 'Бодит тооцоолол', 'Live Compute & State')}
                    </div>
                    <ul className="space-y-1.5 text-slate-700 dark:text-[#B8B3A8] list-disc pl-4">
                      {sim.auditSnapshot.realVsSimulatedBoundary.realData.map((item) => (
                        <li key={item}>{item}</li>
                      ))}
                    </ul>
                  </div>
                  <div className="space-y-2">
                    <div className="font-semibold text-amber-700 dark:text-amber-400">
                      {tr('Программная симуляция', 'Программ симуляци', 'Simulated World Loop')}
                    </div>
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

      {inspectedAnimalId && (
        <ShivaAnimalShowcaseModal
          animals={sim.animals}
          selectedAnimalId={inspectedAnimalId}
          onSelectAnimal={setInspectedAnimalId}
          onClose={() => setInspectedAnimalId(null)}
        />
      )}
    </section>
  );
};
