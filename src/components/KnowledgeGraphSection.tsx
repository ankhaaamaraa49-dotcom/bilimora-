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
import { useLanguage } from '../i18n/LanguageContext.tsx';
import { getGraphDomainLabel, getLocalizedGraphNode } from '../i18n/knowledgeGraphTranslations.ts';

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

const VERIFICATION_PRESETS_BY_LANG = {
  ru: [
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
  ],
  mn: [
    {
      domain: 'Физик',
      claim: 'Омын хууль I = U / R нь ямар ч дамжуулагч болон хагас дамжуулагчийн хувьд дурын гүйдэлд үргэлж биелдэг түгээмэл хууль.',
    },
    {
      domain: 'Биохими',
      claim: 'Булчин эрчимтэй ажиллах үед цусны pH буурах нь гемоглобиноос эдэд өгөх хүчилтөрөгчийн хувийг багасгадаг.',
    },
    {
      domain: 'AI ба математик',
      claim: 'Градиентын уналт хангалттай олон алхам хийхэд дурын тасралтгүй алдааны функцийн глобал минимумыг үргэлж олдог.',
    },
  ],
  en: [
    {
      domain: 'Physics',
      claim: "Ohm's Law I = U / R is universal and holds for every conductor and semiconductor at any current.",
    },
    {
      domain: 'Biochemistry',
      claim: 'During intense muscle work, a drop in blood pH decreases the fraction of oxygen hemoglobin releases to tissues.',
    },
    {
      domain: 'AI & Mathematics',
      claim: 'Gradient descent always finds the global minimum of any continuous loss function given enough steps.',
    },
  ],
};

export const KnowledgeGraphSection: React.FC<KnowledgeGraphSectionProps> = ({
  knowledgeDecayTopics = [],
  userInterests = [],
  presetAction,
  onOpenAiTeacher,
  onOpenLab,
  onAddDecayTopic,
}) => {
  const { lang, tr } = useLanguage();
  const verificationPresets = VERIFICATION_PRESETS_BY_LANG[lang] || VERIFICATION_PRESETS_BY_LANG.ru;
  const [activeTab, setActiveTab] = useState<'graph' | 'verify'>('graph');
  const [selectedDomain, setSelectedDomain] = useState<'Все' | GraphDomain>('Все');
  const [selectedNodeId, setSelectedNodeId] = useState<string>('phase-space');
  const [decayAddedId, setDecayAddedId] = useState<string | null>(null);

  // Claim Verification State
  const [claimText, setClaimText] = useState(verificationPresets[0].claim);
  const [claimDomain, setClaimDomain] = useState(verificationPresets[0].domain);
  const [verifyLoading, setVerifyLoading] = useState(false);
  const [verifyError, setVerifyError] = useState<string | null>(null);
  const [verifyReport, setVerifyReport] = useState<ClaimVerificationReport | null>(null);

  React.useEffect(() => {
    const presets = VERIFICATION_PRESETS_BY_LANG[lang] || VERIFICATION_PRESETS_BY_LANG.ru;
    setClaimDomain(presets[0].domain);
    setClaimText(presets[0].claim);
  }, [lang]);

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
        body: JSON.stringify({ claim: claimText.trim(), domain: claimDomain, lang }),
      });
      const data = await res.json();
      if (!res.ok) {
        const msg =
          data?.error ||
          data?.message ||
          tr(
            'Не удалось выполнить верификацию',
            'Баталгаажуулалт хийж чадсангүй',
            'Verification failed'
          );
        if (res.status === 401) {
          notifyAuthRequired(msg);
        }
        throw new Error(msg);
      }
      if (data.report) setVerifyReport(data.report);
    } catch (err: any) {
      setVerifyError(
        err?.message ||
          tr(
            'Ошибка сервера верификации',
            'Баталгаажуулалтын серверийн алдаа',
            'Verification server error'
          )
      );
    } finally {
      setVerifyLoading(false);
    }
  };

  const renderClassificationMeta = (cls: ClaimVerificationReport['classification']) => {
    switch (cls) {
      case 'established_law':
        return {
          label: tr(
            'Установленный научный закон',
            'Тогтоогдсон шинжлэх ухааны хууль',
            'Established Scientific Law'
          ),
          icon: CheckCircle2,
          textClass: 'text-[#059669] dark:text-[#34D399]',
        };
      case 'model_dependent':
        return {
          label: tr(
            'Верно только в границах модели / допущений',
            'Зөвхөн загвар болон таамаглалын хязгаарт үнэн',
            'True only within model assumptions'
          ),
          icon: AlertTriangle,
          textClass: 'text-[#D97706] dark:text-[#FBBF24]',
        };
      case 'contains_error':
        return {
          label: tr(
            'Содержит ошибку или нарушение границ закона',
            'Алдаа эсвэл хуулийн хязгаарыг зөрчсөн байна',
            'Contains error or violates domain bounds'
          ),
          icon: XCircle,
          textClass: 'text-[#DC2626] dark:text-[#F87171]',
        };
      default:
        return {
          label: tr(
            'Требует проверки / открытая гипотеза',
            'Шалгалт шаардлагатай / нээлттэй таамаглал',
            'Requires Testing / Open Hypothesis'
          ),
          icon: HelpCircle,
          textClass: 'text-[#1D4ED8] dark:text-[#3B82F6]',
        };
    }
  };

  const locSelectedNode = getLocalizedGraphNode(selectedNode, lang);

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
              {tr(
                '08 · Движок знаний и верификация',
                '08 · Мэдлэгийн хөдөлгүүр ба шалгалт',
                '08 · Knowledge Engine & Verification'
              )}
            </p>
            <h2 className="font-serif text-3xl sm:text-4xl font-bold text-[#0F172A] dark:text-[#F4F1EA] tracking-tight font-editorial">
              {tr(
                'Граф зависимостей знаний и проверка утверждений',
                'Мэдлэгийн хамаарлын граф ба дүгнэлт шалгалт',
                'Knowledge Dependency Graph & Claim Auditing'
              )}
            </h2>
            <p className="mt-2 text-base text-[#475569] dark:text-[#B8B3A8]">
              {tr(
                'Связанная карта предпосылок науки с границами применимости законов и аудит утверждений на факты, допущения и логические ошибки.',
                'Шинжлэх ухааны урьдач нөхцөл ба хуулийн хүчинтэй хязгаарын холбоотой зураглал болон баримт, таамаглал, логик алдааны аудит.',
                'An interconnected prerequisite map of scientific laws with applicability bounds, paired with an audit engine for claims, hidden assumptions, and logical errors.'
              )}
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
              <span>{tr('Граф предпосылок', 'Урьдач нөхцөлийн граф', 'Prerequisite Graph')}</span>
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
              <span>{tr('Верификация гипотез', 'Таамаглал баталгаажуулах', 'Claim Verification')}</span>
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
                    {getGraphDomainLabel(dom, lang)}
                  </button>
                ))}
              </div>
              <div className="text-xs text-[#64748B] dark:text-[#848077] font-mono tabular-nums">
                {tr(
                  `Узлов: ${visibleNodes.length} / ${KNOWLEDGE_GRAPH_NODES.length} · Связей: ${edges.length}`,
                  `Зангилаа: ${visibleNodes.length} / ${KNOWLEDGE_GRAPH_NODES.length} · Холбоос: ${edges.length}`,
                  `Nodes: ${visibleNodes.length} / ${KNOWLEDGE_GRAPH_NODES.length} · Edges: ${edges.length}`
                )}
              </div>
            </div>

            {/* Split Graph Canvas & Concept Dossier */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
              {/* Left: Interactive SVG DAG */}
              <div className="lg:col-span-7 rounded-xl border border-[#E2E8F0] dark:border-[#262A33] bg-white dark:bg-[#121418] p-4 flex flex-col justify-between">
                <div className="flex items-center justify-between text-[11px] font-mono text-[#64748B] dark:text-[#848077] pb-3 border-b border-[#E2E8F0] dark:border-[#262A33] mb-3">
                  <span>
                    {tr(
                      'Уровень 1: Основы → Уровень 4: Синтез',
                      'Түвшин 1: Суурь → Түвшин 4: Синтез',
                      'Tier 1: Foundations → Tier 4: Synthesis'
                    )}
                  </span>
                  <span>
                    {tr(
                      'Нажмите на любой узел для инспекции',
                      'Шалгахын тулд дурын зангилаа дээр дарна уу',
                      'Click any node to inspect'
                    )}
                  </span>
                </div>

                <div className="w-full overflow-x-auto">
                  <svg
                    viewBox="0 0 1000 540"
                    className="w-full min-w-[680px] h-auto select-none"
                    role="img"
                    aria-label={tr(
                      'Интерактивный граф зависимостей научных концепций',
                      'Шинжлэх ухааны ойлголтуудын хамаарлын интерактив граф',
                      'Interactive dependency graph of scientific concepts'
                    )}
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
                            ? tr('01. Основы', '01. Суурь', '01. Foundations')
                            : idx === 1
                            ? tr('02. Аппарат', '02. Аппарат', '02. Apparatus')
                            : idx === 2
                            ? tr('03. Модели', '03. Загварууд', '03. Models')
                            : tr('04. Симуляции', '04. Симуляци', '04. Simulations')}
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
                      const locNode = getLocalizedGraphNode(node, lang);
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
                            {getGraphDomainLabel(node.domain, lang)}
                            {node.labId ? tr(' · Лаб', ' · Лаб', ' · Lab') : ''}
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
                            {locNode.title.length > 21
                              ? `${locNode.title.slice(0, 20)}…`
                              : locNode.title}
                          </text>
                        </g>
                      );
                    })}
                  </svg>
                </div>

                <div className="pt-3 border-t border-[#E2E8F0] dark:border-[#262A33] flex flex-wrap items-center gap-4 text-[11px] text-[#64748B] dark:text-[#848077]">
                  <span>{tr('Выбран:', 'Сонгосон:', 'Selected:')} {locSelectedNode.title}</span>
                  <span>·</span>
                  <span>{tr('Предпосылки:', 'Урьдач нөхцөл:', 'Prerequisites:')} {selectedNode.prerequisites.length}</span>
                  <span>·</span>
                  <span>{tr('Открывает тем:', 'Нээх сэдэв:', 'Unlocks:')} {selectedNode.unlocks.length}</span>
                </div>
              </div>

              {/* Right: First Principles Node Dossier */}
              <div className="lg:col-span-5 rounded-xl border border-[#E2E8F0] dark:border-[#262A33] bg-white dark:bg-[#121418] p-6 flex flex-col justify-between space-y-5">
                <div className="space-y-4">
                  <div>
                    <div className="text-[11px] font-mono text-[#64748B] dark:text-[#848077]">
                      {getGraphDomainLabel(selectedNode.domain, lang)} · {tr('Уровень', 'Түвшин', 'Tier')} {selectedNode.tier}
                      {isTopicTracked ? tr(' · В графике Knowledge Decay', ' · Knowledge Decay хуваарьт орсон', ' · Tracked in Knowledge Decay') : ''}
                    </div>
                    <h3 className="font-serif text-2xl font-bold text-[#0F172A] dark:text-[#F4F1EA] mt-1">
                      {locSelectedNode.title}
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
                        <strong>
                          {tr(
                            'Почему это важно для твоих интересов:',
                            'Таны сонирхолд яагаад чухал вэ:',
                            'Why this connects to your interests:'
                          )}
                        </strong>{' '}
                        {tr(
                          `напрямую связано с твоими темами (${matchedTags.join(', ')}).`,
                          `таны сэдвүүдтэй шууд холбоотой (${matchedTags.join(', ')}).`,
                          `directly tied to your topics (${matchedTags.join(', ')}).`
                        )}
                      </div>
                    );
                  })()}

                  <div className="p-3.5 rounded-lg bg-[#F8FAFC] dark:bg-[#1A1D23] text-sm text-[#0F172A] dark:text-[#F4F1EA] overflow-x-auto">
                    <div className="text-[10px] font-mono uppercase tracking-wider text-[#64748B] dark:text-[#848077] mb-1">
                      {tr('Математическая формулировка', 'Математик томьёолол', 'Mathematical Formulation')}
                    </div>
                    <ScientificMarkdown content={selectedNode.coreFormula} />
                  </div>

                  <div className="space-y-3 text-xs leading-relaxed">
                    <div>
                      <div className="font-semibold text-[#0F172A] dark:text-[#F4F1EA]">
                        {tr('Физический / концептуальный смысл', 'Физик / үзэл баримтлалын утга', 'Physical / Conceptual Meaning')}
                      </div>
                      <div className="text-[#475569] dark:text-[#B8B3A8] mt-0.5">
                        <ScientificMarkdown content={locSelectedNode.essence} inlineOnly />
                      </div>
                    </div>

                    <div>
                      <div className="font-semibold text-[#0F172A] dark:text-[#F4F1EA]">
                        {tr('Границы применимости модели', 'Загварын хүчинтэй байдлын хязгаар', 'Model Applicability Limits')}
                      </div>
                      <div className="text-[#475569] dark:text-[#B8B3A8] mt-0.5">
                        <ScientificMarkdown content={locSelectedNode.boundaryConditions} inlineOnly />
                      </div>
                    </div>

                    <div>
                      <div className="font-semibold text-[#0F172A] dark:text-[#F4F1EA]">
                        {tr('Типовое заблуждение', 'Түгээмэл эндүүрэл', 'Common Misconception')}
                      </div>
                      <div className="text-[#475569] dark:text-[#B8B3A8] mt-0.5">
                        <ScientificMarkdown content={locSelectedNode.misconception} inlineOnly />
                      </div>
                    </div>

                    <div>
                      <div className="font-semibold text-[#0F172A] dark:text-[#F4F1EA]">
                        {tr('Открытый вопрос науки', 'Шинжлэх ухааны нээлттэй асуулт', 'Open Scientific Question')}
                      </div>
                      <div className="text-[#475569] dark:text-[#B8B3A8] mt-0.5">
                        <ScientificMarkdown content={locSelectedNode.openQuestion} inlineOnly />
                      </div>
                    </div>
                  </div>

                  {/* Navigable Prerequisites & Unlocks */}
                  <div className="pt-3 border-t border-[#E2E8F0] dark:border-[#262A33] space-y-2 text-xs">
                    {selectedNode.prerequisites.length > 0 && (
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="text-[#64748B] dark:text-[#848077]">
                          {tr('Требует понимания:', 'Урьдчилан мэдэх ёстой:', 'Requires understanding:')}
                        </span>
                        {selectedNode.prerequisites.map((id) => {
                          const target = nodeMap.get(id);
                          if (!target) return null;
                          const locTarget = getLocalizedGraphNode(target, lang);
                          return (
                            <button
                              key={id}
                              type="button"
                              onClick={() => setSelectedNodeId(id)}
                              className="font-medium text-[#1D4ED8] dark:text-[#3B82F6] hover:underline cursor-pointer"
                            >
                              {locTarget.title}
                            </button>
                          );
                        })}
                      </div>
                    )}
                    {selectedNode.unlocks.length > 0 && (
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="text-[#64748B] dark:text-[#848077]">
                          {tr('Ведёт к темам:', 'Хөтлөх сэдвүүд:', 'Unlocks next:')}
                        </span>
                        {selectedNode.unlocks.map((id) => {
                          const target = nodeMap.get(id);
                          if (!target) return null;
                          const locTarget = getLocalizedGraphNode(target, lang);
                          return (
                            <button
                              key={id}
                              type="button"
                              onClick={() => setSelectedNodeId(id)}
                              className="font-medium text-[#0F172A] dark:text-[#F4F1EA] hover:text-[#1D4ED8] dark:hover:text-[#3B82F6] hover:underline cursor-pointer"
                            >
                              {locTarget.title} →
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
                      <span>{tr('Открыть симулятор', 'Симулятор нээх', 'Open Simulator')}</span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() =>
                      onOpenAiTeacher(
                        tr(
                          `Я хочу проверить своё понимание темы «${locSelectedNode.title}» в сократовском режиме. Не давай лекцию сразу — задай первый вопрос о границах применимости: ${selectedNode.coreFormula}`,
                          `Би «${locSelectedNode.title}» сэдвийн ойлголтоо Сократын горимоор шалгахыг хүсэж байна. Шууд лекц битгий өг — хүчинтэй хязгаарын тухай эхний асуултаа асуугаарай: ${selectedNode.coreFormula}`,
                          `I want to test my understanding of "${locSelectedNode.title}" in Socratic mode. Do not lecture yet — ask me the first question about its boundary conditions: ${selectedNode.coreFormula}`
                        )
                      )
                    }
                    className="px-3.5 py-2 rounded-lg border border-[#E2E8F0] dark:border-[#262A33] hover:border-[#1D4ED8] text-xs font-semibold text-[#0F172A] dark:text-[#F4F1EA] flex items-center gap-1.5 cursor-pointer"
                  >
                    <span>{tr('Разобрать с Архи', 'Архитай хамт задлах', 'Explore with Archi')}</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>

                  {onAddDecayTopic && (
                    <button
                      type="button"
                      onClick={() => {
                        onAddDecayTopic(selectedNode.domain, locSelectedNode.title);
                        setDecayAddedId(selectedNode.id);
                        setTimeout(() => setDecayAddedId(null), 2000);
                      }}
                      className="px-3.5 py-2 rounded-lg border border-[#E2E8F0] dark:border-[#262A33] text-xs font-medium text-[#475569] dark:text-[#B8B3A8] hover:text-[#0F172A] dark:hover:text-[#F4F1EA] flex items-center gap-1.5 cursor-pointer"
                    >
                      <BookOpen className="w-3.5 h-3.5" />
                      <span>
                        {decayAddedId === selectedNode.id
                          ? tr('Добавлено в график', 'Хуваарьт нэмэгдсэн', 'Added to schedule')
                          : tr('В график повторения', 'Давталтын хуваарьт нэмэх', 'Track review decay')}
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
                  {tr(
                    'Аудит научного утверждения',
                    'Шинжлэх ухааны дүгнэлтийн аудит',
                    'Scientific Claim Audit'
                  )}
                </h3>
                <p className="text-xs text-[#475569] dark:text-[#B8B3A8] mt-1">
                  {tr(
                    'Проверьте гипотезу или школьное правило: система отделит проверенные законы от идеализаций, логических пробелов и открытых вопросов без выдумывания ссылок.',
                    'Таамаглал эсвэл хичээлийн дүрмийг шалгаарай: систем батлагдсан хуулийг хийсвэрлэл, логик цоорхой ба нээлттэй асуултаас эх сурвалж зохиохгүйгээр ялгаж өгнө.',
                    'Test any hypothesis or textbook rule: the engine separates established laws from idealizations, logical gaps, and open questions without fabricating citations.'
                  )}
                </p>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-[#0F172A] dark:text-[#F4F1EA]">
                  {tr('Научная область', 'Шинжлэх ухааны салбар', 'Scientific Domain')}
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
                  {tr('Утверждение или гипотеза *', 'Дүгнэлт эсвэл таамаглал *', 'Claim or Hypothesis *')}
                </label>
                <textarea
                  rows={4}
                  required
                  value={claimText}
                  onChange={(e) => setClaimText(e.target.value)}
                  placeholder={tr(
                    'Введите тезис или вывод решения для проверки...',
                    'Шалгуулах тезис эсвэл бодолтын дүгнэлтээ оруулна уу...',
                    'Enter a thesis or solution conclusion to verify...'
                  )}
                  className="w-full px-3 py-2 rounded-lg border border-[#E2E8F0] dark:border-[#262A33] bg-[#FFFFFF] dark:bg-[#0B0C0E] text-xs text-[#0F172A] dark:text-[#F4F1EA]"
                />
              </div>

              <div className="space-y-1.5">
                <div className="text-[11px] font-mono text-[#64748B] dark:text-[#848077]">
                  {tr('Примеры для проверки:', 'Шалгах жишээнүүд:', 'Sample claims:')}
                </div>
                <div className="flex flex-col gap-1.5">
                  {verificationPresets.map((preset, idx) => (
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
                <span>
                  {verifyLoading
                    ? tr('Проверяем границы и логику...', 'Хязгаар ба логикийг шалгаж байна...', 'Auditing bounds & logic...')
                    : tr('Проверить утверждение', 'Дүгнэлтийг шалгах', 'Verify Claim')}
                </span>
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
                        {tr('1. Проверенные факты и законы', '1. Батлагдсан баримт ба хуулиуд', '1. Verified Facts & Laws')}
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
                        {tr(
                          '2. Неявные допущения и границы применимости',
                          '2. Далд таамаглал ба хүчинтэй хязгаар',
                          '2. Implicit Assumptions & Applicability Bounds'
                        )}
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
                        {tr('3. Логические пробелы и противоречия', '3. Логик цоорхой ба зөрчил', '3. Logical Gaps & Contradictions')}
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
                        {tr('4. Что остаётся открытым или требует данных', '4. Нээлттэй үлдсэн эсвэл өгөгдөл шаардах зүйлс', '4. Open Questions or Data Needed')}
                      </div>
                      <ul className="list-disc pl-4 space-y-1 text-[#475569] dark:text-[#B8B3A8]">
                        {verifyReport.openQuestions.map((q, i) => (
                          <li key={i}><ScientificMarkdown content={q} inlineOnly /></li>
                        ))}
                      </ul>
                    </div>
                  )}

                  <div className="p-3.5 rounded-lg bg-[#F8FAFC] dark:bg-[#1A1D23] text-[#0F172A] dark:text-[#F4F1EA]">
                    <div className="font-semibold mb-1">
                      {tr('Экспериментальная / математическая проверка', 'Туршилт / математик шалгалт', 'Experimental / Mathematical Test')}
                    </div>
                    <ScientificMarkdown content={verifyReport.verificationExperiment} inlineOnly />
                  </div>
                </div>
              ) : (
                <div className="p-10 rounded-xl border border-[#E2E8F0] dark:border-[#262A33] bg-white dark:bg-[#121418] text-center text-xs text-[#64748B] dark:text-[#848077]">
                  {tr(
                    'Выберите пример слева или введите собственную гипотезу — Knowledge Verification Engine разберёт её на законы, ограничения модели и проверяемый эксперимент.',
                    'Зүүн талын жишээнээс сонгох эсвэл өөрийн таамаглалаа оруул — Knowledge Verification Engine үүнийг хууль, загварын хязгаар ба шалгах туршилтаар задална.',
                    'Choose a sample on the left or enter your own hypothesis — the Knowledge Verification Engine will dissect its laws, model limits, and falsification test.'
                  )}
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </section>
  );
};
