import React, { useEffect, useState } from 'react';
import { Loader2, Search, MessageSquare, Wrench } from 'lucide-react';
import { apiFetch } from '../../services/apiClient.ts';
import { useLanguage } from '../../i18n/LanguageContext.tsx';
import type { InnovationHandoff } from './innovationProgress.ts';

interface GenomeResponse {
  idea: string;
  summary: string;
  principles: Array<{ name: string; domain: string; role: string }>;
  requiredKnowledge: Array<{ topic: string; level: string }>;
  unsolvedProblems: Array<{ issue: string; severity: 'high' | 'medium' }>;
  adjacentIdeas: Array<{ title: string; link: string }>;
}

interface IdeaGenomePanelProps {
  handoff?: InnovationHandoff | null;
  onDecoded?: () => void;
  onSendToCouncil?: (hypothesis: string) => void;
  onSendToInvention?: (title: string, problem: string) => void;
}

export const IdeaGenomePanel: React.FC<IdeaGenomePanelProps> = ({
  handoff,
  onDecoded,
  onSendToCouncil,
  onSendToInvention,
}) => {
  const { lang, tr } = useLanguage();
  const presets = [
    tr('Космический лифт', 'Сансрын лифт', 'Space Elevator'),
    tr('Компактный термоядерный реактор', 'Овор багатай термоядер реактор', 'Compact Fusion Reactor'),
    tr('Орбитальная солнечная электростанция', 'Орбитын нарны цахилгаан станц', 'Orbital Solar Power'),
    tr('Программируемые ферменты для пластика', 'Хуванцар задлах программчлагдах фермент', 'Programmable Plastic Enzymes'),
  ];
  const [idea, setIdea] = useState(presets[0]);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<GenomeResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [activeCluster, setActiveCluster] = useState<'all' | 'principles' | 'knowledge' | 'problems' | 'adjacent'>('all');

  const runDecode = async (targetIdea: string) => {
    if (targetIdea.trim().length < 3 || loading) return;
    setLoading(true);
    setError(null);
    try {
      const data = await apiFetch<GenomeResponse>('/api/innovation/idea-genome', {
        method: 'POST',
        body: { idea: targetIdea.trim(), lang },
        skipAuthPrompt: true,
      });
      setResult(data);
      setActiveCluster('all');
      onDecoded?.();
    } catch (err: any) {
      setError(err?.message || tr('Не удалось разобрать идею.', 'Санааг задалж чадсангүй.', 'Could not decompose idea.'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (handoff?.idea) {
      setIdea(handoff.idea);
      void runDecode(handoff.idea);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [handoff?.token, handoff?.idea]);

  // SVG radial constellation coordinates
  const mapNodes = result
    ? [
        ...result.principles.slice(0, 3).map((p, i) => ({
          id: `pr_${i}`,
          label: p.name.slice(0, 22),
          cluster: 'principles' as const,
          color: '#1D4ED8',
          angle: -155 + i * 28,
          r: 120,
        })),
        ...result.requiredKnowledge.slice(0, 3).map((k, i) => ({
          id: `kn_${i}`,
          label: k.topic.slice(0, 22),
          cluster: 'knowledge' as const,
          color: '#0284C7',
          angle: -55 + i * 28,
          r: 120,
        })),
        ...result.unsolvedProblems.slice(0, 3).map((u, i) => ({
          id: `pb_${i}`,
          label: u.issue.slice(0, 22),
          cluster: 'problems' as const,
          color: '#D97706',
          angle: 35 + i * 28,
          r: 120,
        })),
        ...result.adjacentIdeas.slice(0, 3).map((a, i) => ({
          id: `aj_${i}`,
          label: a.title.slice(0, 22),
          cluster: 'adjacent' as const,
          color: '#059669',
          angle: 130 + i * 26,
          r: 120,
        })),
      ]
    : [];

  return (
    <div className="space-y-6">
      <div className="pb-5 border-b border-[#E2E8F0] dark:border-[#262A33]">
        <p className="text-xs font-mono text-[#64748B] dark:text-[#848077] mb-1">
          {tr('Идея 05 · Карта интеллектуального конструирования', 'Санаа 05 · Оюуны бүтээн байгуулалтын газрын зураг', 'Idea 05 · Origin & anatomy of scientific ideas')}
        </p>
        <h3 className="font-serif text-2xl font-bold text-[#0F172A] dark:text-[#F4F1EA]">
          Idea Genome
        </h3>
      </div>

      <div className="space-y-3">
        <div className="flex flex-wrap gap-2">
          {presets.map((p) => (
            <button
              key={p}
              type="button"
              onClick={() => {
                setIdea(p);
                void runDecode(p);
              }}
              className="px-3 py-1.5 rounded-lg border border-[#E2E8F0] dark:border-[#262A33] bg-white dark:bg-[#121418] text-xs font-medium text-[#0F172A] dark:text-[#F4F1EA] hover:border-[#1D4ED8] cursor-pointer"
            >
              {p}
            </button>
          ))}
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            void runDecode(idea);
          }}
          className="flex flex-col sm:flex-row gap-2"
        >
          <input
            type="text"
            value={idea}
            onChange={(e) => setIdea(e.target.value)}
            placeholder={tr('Введите любую технологическую или научную идею...', 'Дурын технологи эсвэл шинжлэх ухааны санаагаа оруулна уу...', 'Enter any scientific or engineering idea...')}
            className="flex-1 px-4 py-2.5 rounded-lg border border-[#E2E8F0] dark:border-[#262A33] bg-[#F8FAFC] dark:bg-[#0B0C0E] text-sm text-[#0F172A] dark:text-[#F4F1EA] focus:outline-none focus:border-[#1D4ED8]"
          />
          <button
            type="submit"
            disabled={loading || idea.trim().length < 3}
            className="px-4 py-2.5 rounded-lg bg-[#1D4ED8] hover:bg-[#1E40AF] text-white text-xs font-semibold flex items-center justify-center gap-1.5 disabled:opacity-50 cursor-pointer whitespace-nowrap shrink-0"
          >
            {loading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Search className="w-3.5 h-3.5" />}
            <span>{tr('Разложить геном', 'Геном задлах', 'Decode Genome')}</span>
          </button>
        </form>
        {error && <p className="text-xs text-red-600 dark:text-red-400">{error}</p>}
      </div>

      {result && (
        <div className="space-y-5">
          {/* Interactive radial constellation map */}
          <div className="p-4 rounded-xl border border-[#E2E8F0] dark:border-[#262A33] bg-[#F8FAFC] dark:bg-[#0B0C0E] grid grid-cols-1 lg:grid-cols-12 gap-4 items-center">
            <div className="lg:col-span-6 flex justify-center">
              <svg viewBox="-195 -165 390 330" className="w-full max-w-[420px] h-auto" role="img" aria-label="Idea genome constellation">
                <circle cx="0" cy="0" r="120" fill="none" stroke="currentColor" className="text-[#CBD5E1] dark:text-[#262A33]" strokeDasharray="3 4" />
                {mapNodes.map((n) => {
                  const rad = (n.angle * Math.PI) / 180;
                  const x = Math.cos(rad) * n.r;
                  const y = Math.sin(rad) * n.r;
                  const dim = activeCluster !== 'all' && activeCluster !== n.cluster;
                  return (
                    <g
                      key={n.id}
                      style={{ opacity: dim ? 0.22 : 1, transition: 'opacity 180ms ease' }}
                      onClick={() => setActiveCluster(activeCluster === n.cluster ? 'all' : n.cluster)}
                      className="cursor-pointer"
                    >
                      <line x1="0" y1="0" x2={x} y2={y} stroke={n.color} strokeWidth="1.5" strokeOpacity="0.6" />
                      <circle cx={x} cy={y} r="6" fill={n.color} />
                      <text
                        x={x + (x >= 0 ? 9 : -9)}
                        y={y + 3}
                        textAnchor={x >= 0 ? 'start' : 'end'}
                        className="fill-[#0F172A] dark:fill-[#F4F1EA] text-[9px] font-mono"
                      >
                        {n.label}
                      </text>
                    </g>
                  );
                })}
                <circle cx="0" cy="0" r="34" fill="#1D4ED8" />
                <text x="0" y="3" textAnchor="middle" className="fill-white text-[9px] font-bold">
                  {result.idea.slice(0, 14)}
                </text>
              </svg>
            </div>
            <div className="lg:col-span-6 space-y-3">
              <p className="text-sm text-[#475569] dark:text-[#B8B3A8] leading-relaxed">{result.summary}</p>
              <div className="flex flex-wrap gap-2">
                {(
                  [
                    { id: 'all', label: tr('Все узлы', 'Бүх зангилаа', 'All nodes') },
                    { id: 'principles', label: tr('Принципы', 'Зарчим', 'Principles') },
                    { id: 'knowledge', label: tr('База знаний', 'Мэдлэг', 'Knowledge') },
                    { id: 'problems', label: tr('Барьеры', 'Саад', 'Bottlenecks') },
                    { id: 'adjacent', label: tr('Смежные', 'Зэргэлдээ', 'Adjacent') },
                  ] as const
                ).map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => setActiveCluster(c.id)}
                    className={`px-2.5 py-1 rounded-md text-[11px] font-mono border cursor-pointer ${
                      activeCluster === c.id
                        ? 'bg-[#0F172A] dark:bg-[#F4F1EA] text-white dark:text-[#0B0C0E] border-transparent'
                        : 'bg-white dark:bg-[#121418] text-[#475569] dark:text-[#B8B3A8] border-[#E2E8F0] dark:border-[#262A33]'
                    }`}
                  >
                    {c.label}
                  </button>
                ))}
              </div>
              <div className="flex flex-wrap gap-2 pt-2 border-t border-[#E2E8F0] dark:border-[#262A33]">
                {onSendToCouncil && (
                  <button
                    type="button"
                    onClick={() =>
                      onSendToCouncil(
                        tr(
                          `Идея «${result.idea}». Главные барьеры: ${result.unsolvedProblems.map((u) => u.issue).join('; ')}. Как проверить её на реалистичность?`,
                          `«${result.idea}» санаа. Гол саад: ${result.unsolvedProblems.map((u) => u.issue).join('; ')}. Бодит эсэхийг яаж шалгах вэ?`,
                          `Idea: "${result.idea}". Key bottlenecks: ${result.unsolvedProblems.map((u) => u.issue).join('; ')}. How should we stress-test its feasibility?`
                        )
                      )
                    }
                    className="px-3 py-1.5 rounded-lg bg-[#1D4ED8] text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                  >
                    <MessageSquare className="w-3.5 h-3.5" />
                    <span>{tr('В AI Council', 'AI Council руу', 'Debate in AI Council')}</span>
                  </button>
                )}
                {onSendToInvention && (
                  <button
                    type="button"
                    onClick={() =>
                      onSendToInvention(
                        result.idea,
                        result.unsolvedProblems[0]?.issue || result.summary
                      )
                    }
                    className="px-3 py-1.5 rounded-lg border border-[#E2E8F0] dark:border-[#262A33] bg-white dark:bg-[#121418] text-xs font-semibold text-[#0F172A] dark:text-[#F4F1EA] flex items-center gap-1.5 cursor-pointer"
                  >
                    <Wrench className="w-3.5 h-3.5" />
                    <span>{tr('Спроектировать в Invention Studio', 'Invention Studio-д загварчлах', 'Prototype in Invention Studio')}</span>
                  </button>
                )}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className={`p-5 rounded-xl border border-[#E2E8F0] dark:border-[#262A33] bg-white dark:bg-[#121418] space-y-3 transition-opacity ${activeCluster !== 'all' && activeCluster !== 'principles' ? 'opacity-40' : ''}`}>
              <h4 className="text-xs font-mono uppercase tracking-wider text-[#1D4ED8] dark:text-[#60A5FA]">
                {tr('Научные принципы', 'Шинжлэх ухааны зарчим', 'Scientific Principles')}
              </h4>
              {result.principles.map((p, i) => (
                <div key={i} className="pt-2 first:pt-0 border-t first:border-t-0 border-[#E2E8F0] dark:border-[#262A33]">
                  <div className="flex items-center justify-between gap-2 text-xs font-semibold text-[#0F172A] dark:text-[#F4F1EA]">
                    <span>{p.name}</span>
                    <span className="font-mono text-[11px] text-[#64748B] dark:text-[#848077]">{p.domain}</span>
                  </div>
                  <p className="mt-1 text-xs text-[#475569] dark:text-[#B8B3A8]">{p.role}</p>
                </div>
              ))}
            </div>

            <div className={`p-5 rounded-xl border border-[#E2E8F0] dark:border-[#262A33] bg-white dark:bg-[#121418] space-y-3 transition-opacity ${activeCluster !== 'all' && activeCluster !== 'knowledge' ? 'opacity-40' : ''}`}>
              <h4 className="text-xs font-mono uppercase tracking-wider text-[#0284C7] dark:text-[#38BDF8]">
                {tr('Необходимые знания', 'Шаардлагатай мэдлэг', 'Required Knowledge')}
              </h4>
              <ul className="space-y-2 text-xs">
                {result.requiredKnowledge.map((k, i) => (
                  <li key={i} className="flex items-center justify-between gap-2 text-[#0F172A] dark:text-[#F4F1EA]">
                    <span>{k.topic}</span>
                    <span className="font-mono text-[11px] text-[#64748B] dark:text-[#848077] shrink-0">{k.level}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className={`p-5 rounded-xl border border-[#E2E8F0] dark:border-[#262A33] bg-white dark:bg-[#121418] space-y-3 transition-opacity ${activeCluster !== 'all' && activeCluster !== 'problems' ? 'opacity-40' : ''}`}>
              <h4 className="text-xs font-mono uppercase tracking-wider text-amber-600 dark:text-amber-400">
                {tr('Нерешённые барьеры', 'Шийдэгдээгүй саад', 'Unsolved Bottlenecks')}
              </h4>
              <ul className="space-y-2 text-xs text-[#475569] dark:text-[#B8B3A8]">
                {result.unsolvedProblems.map((u, i) => (
                  <li key={i} className="flex items-start justify-between gap-3">
                    <span>{u.issue}</span>
                    <span className={`font-mono text-[10px] shrink-0 ${u.severity === 'high' ? 'text-red-600 dark:text-red-400' : 'text-amber-600 dark:text-amber-400'}`}>
                      {u.severity === 'high' ? 'HIGH' : 'MED'}
                    </span>
                  </li>
                ))}
              </ul>
            </div>

            <div className={`p-5 rounded-xl border border-[#E2E8F0] dark:border-[#262A33] bg-white dark:bg-[#121418] space-y-3 transition-opacity ${activeCluster !== 'all' && activeCluster !== 'adjacent' ? 'opacity-40' : ''}`}>
              <h4 className="text-xs font-mono uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
                {tr('Смежные идеи', 'Зэргэлдээ санаанууд', 'Adjacent Ideas')}
              </h4>
              {result.adjacentIdeas.map((a, i) => (
                <div key={i} className="pt-2 first:pt-0 border-t first:border-t-0 border-[#E2E8F0] dark:border-[#262A33]">
                  <button
                    type="button"
                    onClick={() => {
                      setIdea(a.title);
                      void runDecode(a.title);
                    }}
                    className="text-xs font-semibold text-[#0F172A] dark:text-[#F4F1EA] hover:text-[#1D4ED8] cursor-pointer text-left"
                  >
                    {a.title} →
                  </button>
                  <p className="mt-0.5 text-xs text-[#475569] dark:text-[#B8B3A8]">{a.link}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
