import React, { useState, useMemo } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  AlertTriangle,
  HelpCircle,
  XCircle,
  RefreshCw,
  BookOpen,
  Compass,
  FlaskConical,
} from 'lucide-react';
import {
  KNOWLEDGE_GRAPH_NODES,
  type KnowledgeNode,
  type GraphDomain,
} from '../data/knowledgeGraphData.ts';
import type { ClaimVerificationReport, KnowledgeDecayTopic } from '../types.ts';
import { ScientificMarkdown } from './ScientificMarkdown.tsx';
import { notifyAuthRequired } from '../services/apiClient.ts';

export interface KnowledgePresetAction {
  token: number;
  tab: 'graph' | 'verify';
  nodeId?: string;
  domainFilter?: 'Все' | GraphDomain;
  claim?: string;
  claimDomain?: string;
}

interface KnowledgeGraphSectionProps {
  knowledgeDecayTopics?: KnowledgeDecayTopic[];
  userInterests?: string[];
  presetAction?: KnowledgePresetAction | null;
  onOpenAiTeacher: (presetPrompt?: string) => void;
  onOpenLab?: (labId: 'pendulum' | 'surface3d' | 'bohr' | 'gradient') => void;
  onAddDecayTopic?: (subject: string, topic: string) => void;
}

const DOMAIN_FILTERS: Array<'Все' | GraphDomain> = [
  'Все',
  'Математика',
  'Физика',
  'Биохимия',
  'ИИ и алгоритмы',
];

const VERIFICATION_PRESETS = [
  {
    domain: 'Физика',
    claim: 'Закон Ома I = U / R универсален и выполняется для любого проводника и полупроводника при любых токах.',
  },
  {
    domain: 'Биохимия',
    claim: 'При интенсивной работе мышц снижение pH крови уменьшает долю кислорода, который гемоглобин отдаёт тканям.',
  },
  {
    domain: 'ИИ и математика',
    claim: 'Градиентный спуск всегда находит глобальный минимум любой непрерывной функции потерь при достаточно большом числе шагов.',
  },
];

export const KnowledgeGraphSection: React.FC<KnowledgeGraphSectionProps> = ({
  knowledgeDecayTopics = [],
  userInterests = [],
  presetAction,
  onOpenAiTeacher,
  onOpenLab,
  onAddDecayTopic,
}) => {
  const [activeTab, setActiveTab] = useState<'graph' | 'verify'>('graph');
  const [selectedDomain, setSelectedDomain] = useState<'Все' | GraphDomain>('Все');
  const [selectedNodeId, setSelectedNodeId] = useState<string>('phase-space');
  const [decayAddedId, setDecayAddedId] = useState<string | null>(null);

  // Claim Verification State
  const [claimText, setClaimText] = useState(VERIFICATION_PRESETS[0].claim);
  const [claimDomain, setClaimDomain] = useState(VERIFICATION_PRESETS[0].domain);
  const [verifyLoading, setVerifyLoading] = useState(false);
  const [verifyError, setVerifyError] = useState<string | null>(null);
  const [verifyReport, setVerifyReport] = useState<ClaimVerificationReport | null>(null);

  React.useEffect(() => {
    if (!presetAction || presetAction.token <= 0) return;
    setActiveTab(presetAction.tab);
    if (presetAction.domainFilter) {
      setSelectedDomain(presetAction.domainFilter);
    }
    if (presetAction.nodeId) {
      setSelectedNodeId(presetAction.nodeId);
    }
    if (presetAction.claim !== undefined) {
      setClaimText(presetAction.claim);
      setVerifyReport(null);
      setVerifyError(null);
    }
    if (presetAction.claimDomain !== undefined) {
      setClaimDomain(presetAction.claimDomain);
    }
  }, [presetAction]);

  const nodeMap = useMemo(() => {
    const map = new Map<string, KnowledgeNode>();
    for (const n of KNOWLEDGE_GRAPH_NODES) map.set(n.id, n);
    return map;
  }, []);

  const selectedNode = nodeMap.get(selectedNodeId) || KNOWLEDGE_GRAPH_NODES[0];

  const visibleNodes = useMemo(() => {
    if (selectedDomain === 'Все') return KNOWLEDGE_GRAPH_NODES;
    return KNOWLEDGE_GRAPH_NODES.filter(
      (n) =>
        n.domain === selectedDomain ||
        selectedNode.prerequisites.includes(n.id) ||
        selectedNode.unlocks.includes(n.id) ||
        n.id === selectedNode.id
    );
  }, [selectedDomain, selectedNode]);

  const edges = useMemo(() => {
    const list: Array<{ from: KnowledgeNode; to: KnowledgeNode; isHighlighted: boolean }> = [];
    const visibleIds = new Set(visibleNodes.map((n) => n.id));
    for (const node of visibleNodes) {
      for (const preId of node.prerequisites) {
        if (!visibleIds.has(preId)) continue;
        const from = nodeMap.get(preId);
        if (from) {
          const isHighlighted =
            node.id === selectedNode.id || preId === selectedNode.id;
          list.push({ from, to: node, isHighlighted });
        }
      }
    }
    return list;
  }, [visibleNodes, nodeMap, selectedNode]);

  const isTopicTracked = useMemo(() => {
    const lowerTitle = selectedNode.title.toLowerCase();
    return knowledgeDecayTopics.some(
      (k) =>
        k.topic.toLowerCase().includes(lowerTitle.slice(0, 10)) ||
        lowerTitle.includes(k.topic.toLowerCase().slice(0, 10))
    );
  }, [knowledgeDecayTopics, selectedNode]);

  const handleVerifyClaim = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!claimText.trim() || verifyLoading) return;
    setVerifyLoading(true);
    setVerifyError(null);
    try {
      const res = await fetch('/api/knowledge/verify', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ claim: claimText.trim(), domain: claimDomain }),
      });
      const data = await res.json();
      if (!res.ok) {
        const msg = data?.error || data?.message || 'Не удалось выполнить верификацию';
        if (res.status === 401) {
          notifyAuthRequired(msg);
        }
        throw new Error(msg);
      }
      if (data.report) setVerifyReport(data.report);
    } catch (err: any) {
      setVerifyError(err?.message || 'Ошибка сервера верификации');
    } finally {
      setVerifyLoading(false);
    }
  };

  const renderClassificationMeta = (cls: ClaimVerificationReport['classification']) => {
    switch (cls) {
      case 'established_law':
        return {
          label: 'Установленный научный закон',
          icon: CheckCircle2,
          textClass: 'text-[#059669] dark:text-[#34D399]',
        };
      case 'model_dependent':
        return {
          label: 'Верно только в границах модели / допущений',
          icon: AlertTriangle,
          textClass: 'text-[#D97706] dark:text-[#FBBF24]',
        };
      case 'contains_error':
        return {
          label: 'Содержит ошибку или нарушение границ закона',
          icon: XCircle,
          textClass: 'text-[#DC2626] dark:text-[#F87171]',
        };
      default:
        return {
          label: 'Требует проверки / открытая гипотеза',
          icon: HelpCircle,
          textClass: 'text-[#1D4ED8] dark:text-[#3B82F6]',
        };
    }
  };

  return (
    <section
      id="knowledge-graph"
      className="py-16 lg:py-24 border-b border-[#E2E8F0] dark:border-[#262A33] bg-[#F8FAFC]/60 dark:bg-[#0F1115]"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        {/* Section Header */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div className="max-w-2xl">
            <p className="text-xs font-mono tracking-[0.08em] text-[#64748B] dark:text-[#848077] mb-2">
              08 · Knowledge Engine & Verification
            </p>
            <h2 className="font-serif text-3xl sm:text-4xl font-bold text-[#0F172A] dark:text-[#F4F1EA] tracking-tight font-editorial">
              Граф зависимостей знаний и проверка утверждений
            </h2>
            <p className="mt-2 text-base text-[#475569] dark:text-[#B8B3A8]">
              Связанная карта предпосылок науки с границами применимости законов и аудит утверждений на факты, допущения и логические ошибки.
            </p>
          </div>

          <div className="flex items-center border border-[#E2E8F0] dark:border-[#262A33] rounded-lg bg-white dark:bg-[#121418] p-1 self-start lg:self-auto">
            <button
              type="button"
              onClick={() => setActiveTab('graph')}
              className={`px-3.5 py-2 rounded-md text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 flex items-center gap-1.5 ${
                activeTab === 'graph'
                  ? 'bg-[#1D4ED8] dark:bg-[#3B82F6] text-white'
                  : 'text-[#475569] dark:text-[#B8B3A8] hover:text-[#0F172A] dark:hover:text-[#F4F1EA]'
              }`}
            >
              <Compass className="w-3.5 h-3.5" />
              <span>Граф предпосылок</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('verify')}
              className={`px-3.5 py-2 rounded-md text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 flex items-center gap-1.5 ${
                activeTab === 'verify'
                  ? 'bg-[#1D4ED8] dark:bg-[#3B82F6] text-white'
                  : 'text-[#475569] dark:text-[#B8B3A8] hover:text-[#0F172A] dark:hover:text-[#F4F1EA]'
              }`}
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>Верификация гипотез</span>
            </button>
          </div>
        </div>

        {/* TAB 1: INTERACTIVE KNOWLEDGE GRAPH */}
        {activeTab === 'graph' && (
          <div className="space-y-6 animate-fadeIn">
            {/* Domain Filter Strip */}
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-1.5 p-1 rounded-lg bg-[#F8FAFC] dark:bg-[#121418] border border-[#E2E8F0] dark:border-[#262A33] overflow-x-auto no-scrollbar">
                {DOMAIN_FILTERS.map((dom) => (
                  <button
                    key={dom}
                    type="button"
                    onClick={() => setSelectedDomain(dom)}
                    className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                      selectedDomain === dom
                        ? 'bg-white dark:bg-[#1A1D23] text-[#0F172A] dark:text-[#F4F1EA]'
                        : 'text-[#475569] dark:text-[#B8B3A8] hover:text-[#0F172A] dark:hover:text-[#F4F1EA]'
                    }`}
                  >
                    {dom}
                  </button>
                ))}
              </div>
              <div className="text-xs text-[#64748B] dark:text-[#848077] font-mono tabular-nums">
                Узлов: {visibleNodes.length} / {KNOWLEDGE_GRAPH_NODES.length} · Связей: {edges.length}
              </div>
            </div>

            {/* Split Graph Canvas & Concept Dossier */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
              {/* Left: Interactive SVG DAG */}
              <div className="lg:col-span-7 rounded-xl border border-[#E2E8F0] dark:border-[#262A33] bg-white dark:bg-[#121418] p-4 flex flex-col justify-between">
                <div className="flex items-center justify-between text-[11px] font-mono text-[#64748B] dark:text-[#848077] pb-3 border-b border-[#E2E8F0] dark:border-[#262A33] mb-3">
                  <span>Уровень 1: Основы → Уровень 4: Синтез</span>
                  <span>Нажмите на любой узел для инспекции</span>
                </div>

                <div className="w-full overflow-x-auto">
                  <svg
                    viewBox="0 0 1000 540"
                    className="w-full min-w-[680px] h-auto select-none"
                    role="img"
                    aria-label="Интерактивный граф зависимостей научных концепций"
                  >
                    <defs>
                      <marker
                        id="arrow-default"
                        viewBox="0 0 10 10"
                        refX="8"
                        refY="5"
                        markerWidth="6"
                        markerHeight="6"
                        orient="auto-start-reverse"
                      >
                        <path d="M 0 1 L 8 5 L 0 9 z" fill="currentColor" className="text-[#9E978B] dark:text-[#4B5263]" />
                      </marker>
                      <marker
                        id="arrow-active"
                        viewBox="0 0 10 10"
                        refX="8"
                        refY="5"
                        markerWidth="7"
                        markerHeight="7"
                        orient="auto-start-reverse"
                      >
                        <path d="M 0 1 L 8 5 L 0 9 z" fill="#1D4ED8" />
                      </marker>
                    </defs>

                    {/* Tier subtle guide lines */}
                    {[95, 350, 625, 880].map((tx, idx) => (
                      <g key={tx}>
                        <line
                          x1={tx}
                          y1={24}
                          x2={tx}
                          y2={520}
                          stroke="currentColor"
                          className="text-[#F8FAFC] dark:text-[#1E222B]"
                          strokeDasharray="4 4"
                        />
                        <text
                          x={tx}
                          y={16}
                          textAnchor="middle"
                          className="fill-[#64748B] dark:fill-[#848077] text-[11px] font-mono"
                        >
                          {idx === 0
                            ? '01. Основы'
                            : idx === 1
                            ? '02. Аппарат'
                            : idx === 2
                            ? '03. Модели'
                            : '04. Симуляции'}
                        </text>
                      </g>
                    ))}

                    {/* Edges */}
                    {edges.map((edge, idx) => {
                      const midX = (edge.from.x + edge.to.x) / 2;
                      const d = `M ${edge.from.x + 68} ${edge.from.y} C ${midX} ${edge.from.y}, ${midX} ${edge.to.y}, ${edge.to.x - 72} ${edge.to.y}`;
                      return (
                        <path
                          key={`${edge.from.id}-${edge.to.id}-${idx}`}
                          d={d}
                          fill="none"
                          stroke={edge.isHighlighted ? '#1D4ED8' : 'currentColor'}
                          strokeWidth={edge.isHighlighted ? 2.2 : 1.2}
                          className={
                            edge.isHighlighted
                              ? 'opacity-95'
                              : 'text-[#E2E8F0] dark:text-[#2E3440]'
                          }
                          markerEnd={
                            edge.isHighlighted ? 'url(#arrow-active)' : 'url(#arrow-default)'
                          }
                        />
                      );
                    })}

                    {/* Nodes */}
                    {visibleNodes.map((node) => {
                      const isSelected = node.id === selectedNode.id;
                      const isPrereq = selectedNode.prerequisites.includes(node.id);
                      const isUnlock = selectedNode.unlocks.includes(node.id);
                      const matchesInterest =
                        userInterests.length > 0 &&
                        Boolean(
                          node.relatedInterests?.some((tag) => userInterests.includes(tag))
                        );
                      const boxW = 148;
                      const boxH = 50;

                      return (
                        <g
                          key={node.id}
                          transform={`translate(${node.x - boxW / 2}, ${node.y - boxH / 2})`}
                          onClick={() => setSelectedNodeId(node.id)}
                          className="cursor-pointer group"
                        >
                          <rect
                            width={boxW}
                            height={boxH}
                            rx={8}
                            className={
                              isSelected
                                ? 'fill-[#1D4ED8] stroke-[#1E40AF]'
                                : isPrereq || isUnlock
                                ? 'fill-[#EFF6FF] dark:fill-[#172554]/50 stroke-[#1D4ED8] dark:stroke-[#3B82F6]'
                                : matchesInterest
                                ? 'fill-[#ECFDF5] dark:fill-[#064E3B]/35 stroke-[#059669] dark:stroke-[#34D399]'
                                : 'fill-[#FFFFFF] dark:fill-[#1A1D23] stroke-[#E2E8F0] dark:stroke-[#2E3440] group-hover:stroke-[#1D4ED8]'
                            }
                            strokeWidth={isSelected ? 2 : matchesInterest ? 1.6 : 1.2}
                          />
                          {matchesInterest && !isSelected && (
                            <circle cx={boxW - 10} cy={10} r={3.5} fill="#059669" />
                          )}
                          <text
                            x={10}
                            y={17}
                            className={`text-[9px] font-mono ${
                              isSelected
                                ? 'fill-white/80'
                                : 'fill-[#64748B] dark:fill-[#848077]'
                            }`}
                          >
                            {node.domain}
                            {node.labId ? ' · Лаб' : ''}
                          </text>
                          <text
                            x={10}
                            y={34}
                            className={`text-[11px] font-semibold ${
                              isSelected
                                ? 'fill-white'
                                : 'fill-[#0F172A] dark:fill-[#F4F1EA]'
                            }`}
                          >
                            {node.title.length > 21
                              ? `${node.title.slice(0, 20)}…`
                              : node.title}
                          </text>
                        </g>
                      );
                    })}
                  </svg>
                </div>

                <div className="pt-3 border-t border-[#E2E8F0] dark:border-[#262A33] flex flex-wrap items-center gap-4 text-[11px] text-[#64748B] dark:text-[#848077]">
                  <span>Выбран: {selectedNode.title}</span>
                  <span>·</span>
                  <span>Предпосылки: {selectedNode.prerequisites.length}</span>
                  <span>·</span>
                  <span>Открывает тем: {selectedNode.unlocks.length}</span>
                </div>
              </div>

              {/* Right: First Principles Node Dossier */}
              <div className="lg:col-span-5 rounded-xl border border-[#E2E8F0] dark:border-[#262A33] bg-white dark:bg-[#121418] p-6 flex flex-col justify-between space-y-5">
                <div className="space-y-4">
                  <div>
                    <div className="text-[11px] font-mono text-[#64748B] dark:text-[#848077]">
                      {selectedNode.domain} · Уровень {selectedNode.tier}
                      {isTopicTracked ? ' · В графике Knowledge Decay' : ''}
                    </div>
                    <h3 className="font-serif text-2xl font-bold text-[#0F172A] dark:text-[#F4F1EA] mt-1">
                      {selectedNode.title}
                    </h3>
                  </div>

                  {/* Core Law Formula */}
                  {(() => {
                    const matchedTags = (selectedNode.relatedInterests || []).filter((t) =>
                      userInterests.includes(t)
                    );
                    if (matchedTags.length === 0) return null;
                    return (
                      <div className="p-3 rounded-lg bg-[#ECFDF5] dark:bg-[#064E3B]/25 border border-[#059669]/30 text-xs text-[#065F46] dark:text-[#6EE7B7]">
                        <strong>Почему это важно для твоих интересов:</strong> напрямую связано с твоими темами ({matchedTags.join(', ')}).
                      </div>
                    );
                  })()}

                  <div className="p-3.5 rounded-lg bg-[#F8FAFC] dark:bg-[#1A1D23] text-sm text-[#0F172A] dark:text-[#F4F1EA] overflow-x-auto">
                    <div className="text-[10px] font-mono uppercase tracking-wider text-[#64748B] dark:text-[#848077] mb-1">
                      Математическая формулировка
                    </div>
                    <ScientificMarkdown content={selectedNode.coreFormula} />
                  </div>

                  <div className="space-y-3 text-xs leading-relaxed">
                    <div>
                      <div className="font-semibold text-[#0F172A] dark:text-[#F4F1EA]">
                        Физический / концептуальный смысл
                      </div>
                      <div className="text-[#475569] dark:text-[#B8B3A8] mt-0.5">
                        <ScientificMarkdown content={selectedNode.essence} inlineOnly />
                      </div>
                    </div>

                    <div>
                      <div className="font-semibold text-[#0F172A] dark:text-[#F4F1EA]">
                        Границы применимости модели
                      </div>
                      <div className="text-[#475569] dark:text-[#B8B3A8] mt-0.5">
                        <ScientificMarkdown content={selectedNode.boundaryConditions} inlineOnly />
                      </div>
                    </div>

                    <div>
                      <div className="font-semibold text-[#0F172A] dark:text-[#F4F1EA]">
                        Типовое заблуждение
                      </div>
                      <div className="text-[#475569] dark:text-[#B8B3A8] mt-0.5">
                        <ScientificMarkdown content={selectedNode.misconception} inlineOnly />
                      </div>
                    </div>

                    <div>
                      <div className="font-semibold text-[#0F172A] dark:text-[#F4F1EA]">
                        Открытый вопрос науки
                      </div>
                      <div className="text-[#475569] dark:text-[#B8B3A8] mt-0.5">
                        <ScientificMarkdown content={selectedNode.openQuestion} inlineOnly />
                      </div>
                    </div>
                  </div>

                  {/* Navigable Prerequisites & Unlocks */}
                  <div className="pt-3 border-t border-[#E2E8F0] dark:border-[#262A33] space-y-2 text-xs">
                    {selectedNode.prerequisites.length > 0 && (
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="text-[#64748B] dark:text-[#848077]">Требует понимания:</span>
                        {selectedNode.prerequisites.map((id) => {
                          const target = nodeMap.get(id);
                          if (!target) return null;
                          return (
                            <button
                              key={id}
                              type="button"
                              onClick={() => setSelectedNodeId(id)}
                              className="font-medium text-[#1D4ED8] dark:text-[#3B82F6] hover:underline cursor-pointer"
                            >
                              {target.title}
                            </button>
                          );
                        })}
                      </div>
                    )}
                    {selectedNode.unlocks.length > 0 && (
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="text-[#64748B] dark:text-[#848077]">Ведёт к темам:</span>
                        {selectedNode.unlocks.map((id) => {
                          const target = nodeMap.get(id);
                          if (!target) return null;
                          return (
                            <button
                              key={id}
                              type="button"
                              onClick={() => setSelectedNodeId(id)}
                              className="font-medium text-[#0F172A] dark:text-[#F4F1EA] hover:text-[#1D4ED8] dark:hover:text-[#3B82F6] hover:underline cursor-pointer"
                            >
                              {target.title} →
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </div>

                {/* Node Actions */}
                <div className="pt-4 border-t border-[#E2E8F0] dark:border-[#262A33] flex flex-wrap gap-2">
                  {selectedNode.labId && onOpenLab && (
                    <button
                      type="button"
                      onClick={() => onOpenLab(selectedNode.labId!)}
                      className="px-3.5 py-2 rounded-lg bg-[#1D4ED8] dark:bg-[#3B82F6] hover:bg-[#1E40AF] dark:hover:bg-[#2563EB] text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                    >
                      <FlaskConical className="w-3.5 h-3.5" />
                      <span>Открыть симулятор</span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() =>
                      onOpenAiTeacher(
                        `Я хочу проверить своё понимание темы «${selectedNode.title}» в сократовском режиме. Не давай лекцию сразу — задай первый вопрос о границах применимости: ${selectedNode.coreFormula}`
                      )
                    }
                    className="px-3.5 py-2 rounded-lg border border-[#E2E8F0] dark:border-[#262A33] hover:border-[#1D4ED8] text-xs font-semibold text-[#0F172A] dark:text-[#F4F1EA] flex items-center gap-1.5 cursor-pointer"
                  >
                    <span>Разобрать с Архи</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>

                  {onAddDecayTopic && (
                    <button
                      type="button"
                      onClick={() => {
                        onAddDecayTopic(selectedNode.domain, selectedNode.title);
                        setDecayAddedId(selectedNode.id);
                        setTimeout(() => setDecayAddedId(null), 2000);
                      }}
                      className="px-3.5 py-2 rounded-lg border border-[#E2E8F0] dark:border-[#262A33] text-xs font-medium text-[#475569] dark:text-[#B8B3A8] hover:text-[#0F172A] dark:hover:text-[#F4F1EA] flex items-center gap-1.5 cursor-pointer"
                    >
                      <BookOpen className="w-3.5 h-3.5" />
                      <span>
                        {decayAddedId === selectedNode.id ? 'Добавлено в график' : 'В график повторения'}
                      </span>
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: KNOWLEDGE VERIFICATION SANDBOX */}
        {activeTab === 'verify' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 animate-fadeIn">
            <form
              onSubmit={handleVerifyClaim}
              className="lg:col-span-5 p-6 rounded-xl border border-[#E2E8F0] dark:border-[#262A33] bg-white dark:bg-[#121418] space-y-4 self-start"
            >
              <div>
                <h3 className="font-serif text-lg font-bold text-[#0F172A] dark:text-[#F4F1EA]">
                  Аудит научного утверждения
                </h3>
                <p className="text-xs text-[#475569] dark:text-[#B8B3A8] mt-1">
                  Проверьте гипотезу или школьное правило: система отделит проверенные законы от идеализаций, логических пробелов и открытых вопросов без выдумывания ссылок.
                </p>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-[#0F172A] dark:text-[#F4F1EA]">
                  Научная область
                </label>
                <input
                  type="text"
                  value={claimDomain}
                  onChange={(e) => setClaimDomain(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-[#E2E8F0] dark:border-[#262A33] bg-[#FFFFFF] dark:bg-[#0B0C0E] text-xs text-[#0F172A] dark:text-[#F4F1EA]"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-[#0F172A] dark:text-[#F4F1EA]">
                  Утверждение или гипотеза *
                </label>
                <textarea
                  rows={4}
                  required
                  value={claimText}
                  onChange={(e) => setClaimText(e.target.value)}
                  placeholder="Введите тезис или вывод решения для проверки..."
                  className="w-full px-3 py-2 rounded-lg border border-[#E2E8F0] dark:border-[#262A33] bg-[#FFFFFF] dark:bg-[#0B0C0E] text-xs text-[#0F172A] dark:text-[#F4F1EA]"
                />
              </div>

              <div className="space-y-1.5">
                <div className="text-[11px] font-mono text-[#64748B] dark:text-[#848077]">
                  Примеры для проверки:
                </div>
                <div className="flex flex-col gap-1.5">
                  {VERIFICATION_PRESETS.map((preset, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => {
                        setClaimDomain(preset.domain);
                        setClaimText(preset.claim);
                      }}
                      className="text-left text-[11px] px-2.5 py-1.5 rounded-lg border border-[#E2E8F0] dark:border-[#262A33] text-[#475569] dark:text-[#B8B3A8] hover:border-[#1D4ED8] hover:text-[#0F172A] dark:hover:text-[#F4F1EA] cursor-pointer"
                    >
                      {preset.domain}: {preset.claim.slice(0, 72)}…
                    </button>
                  ))}
                </div>
              </div>

              {verifyError && (
                <div className="p-3 rounded-lg border border-red-500/40 bg-red-500/5 text-xs text-red-600 dark:text-red-400">
                  {verifyError}
                </div>
              )}

              <button
                type="submit"
                disabled={verifyLoading || !claimText.trim()}
                className="w-full py-2.5 rounded-lg bg-[#1D4ED8] dark:bg-[#3B82F6] hover:bg-[#1E40AF] dark:hover:bg-[#2563EB] disabled:opacity-40 text-white text-xs font-semibold cursor-pointer flex items-center justify-center gap-2"
              >
                {verifyLoading && <RefreshCw className="w-3.5 h-3.5 animate-spin" />}
                <span>{verifyLoading ? 'Проверяем границы и логику...' : 'Проверить утверждение'}</span>
              </button>
            </form>

            <div className="lg:col-span-7">
              {verifyReport ? (
                <div className="p-6 rounded-xl border border-[#E2E8F0] dark:border-[#262A33] bg-white dark:bg-[#121418] space-y-5 text-xs leading-relaxed">
                  {(() => {
                    const meta = renderClassificationMeta(verifyReport.classification);
                    const IconComp = meta.icon;
                    return (
                      <div className="pb-4 border-b border-[#E2E8F0] dark:border-[#262A33] flex items-start gap-2.5">
                        <IconComp className={`w-5 h-5 shrink-0 mt-0.5 ${meta.textClass}`} />
                        <div>
                          <div className={`font-semibold text-sm ${meta.textClass}`}>
                            {meta.label}
                          </div>
                          <p className="text-[#475569] dark:text-[#B8B3A8] mt-1">
                            «{verifyReport.claim}»
                          </p>
                        </div>
                      </div>
                    );
                  })()}

                  {verifyReport.verifiedFacts.length > 0 && (
                    <div>
                      <div className="font-semibold text-[#0F172A] dark:text-[#F4F1EA] mb-1">
                        1. Проверенные факты и законы
                      </div>
                      <ul className="list-disc pl-4 space-y-1 text-[#475569] dark:text-[#B8B3A8]">
                        {verifyReport.verifiedFacts.map((f, i) => (
                          <li key={i}><ScientificMarkdown content={f} inlineOnly /></li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {verifyReport.assumptionsAndBoundaries.length > 0 && (
                    <div>
                      <div className="font-semibold text-[#0F172A] dark:text-[#F4F1EA] mb-1">
                        2. Неявные допущения и границы применимости
                      </div>
                      <ul className="list-disc pl-4 space-y-1 text-[#475569] dark:text-[#B8B3A8]">
                        {verifyReport.assumptionsAndBoundaries.map((a, i) => (
                          <li key={i}><ScientificMarkdown content={a} inlineOnly /></li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {verifyReport.logicalGaps.length > 0 && (
                    <div>
                      <div className="font-semibold text-[#0F172A] dark:text-[#F4F1EA] mb-1">
                        3. Логические пробелы и противоречия
                      </div>
                      <ul className="list-disc pl-4 space-y-1 text-[#475569] dark:text-[#B8B3A8]">
                        {verifyReport.logicalGaps.map((g, i) => (
                          <li key={i}><ScientificMarkdown content={g} inlineOnly /></li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {verifyReport.openQuestions.length > 0 && (
                    <div>
                      <div className="font-semibold text-[#0F172A] dark:text-[#F4F1EA] mb-1">
                        4. Что остаётся открытым или требует данных
                      </div>
                      <ul className="list-disc pl-4 space-y-1 text-[#475569] dark:text-[#B8B3A8]">
                        {verifyReport.openQuestions.map((q, i) => (
                          <li key={i}><ScientificMarkdown content={q} inlineOnly /></li>
                        ))}
                      </ul>
                    </div>
                  )}

                  <div className="p-3.5 rounded-lg bg-[#F8FAFC] dark:bg-[#1A1D23] text-[#0F172A] dark:text-[#F4F1EA]">
                    <div className="font-semibold mb-1">Экспериментальная / математическая проверка</div>
                    <ScientificMarkdown content={verifyReport.verificationExperiment} inlineOnly />
                  </div>
                </div>
              ) : (
                <div className="p-10 rounded-xl border border-[#E2E8F0] dark:border-[#262A33] bg-white dark:bg-[#121418] text-center text-xs text-[#64748B] dark:text-[#848077]">
                  Выберите пример слева или введите собственную гипотезу — Knowledge Verification Engine разберёт её на законы, ограничения модели и проверяемый эксперимент.
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </section>
  );
};
