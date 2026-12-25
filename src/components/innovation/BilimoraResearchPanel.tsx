import React, { useEffect, useMemo, useState } from 'react';
import { Loader2, Download, Plus, CheckCircle2, Trash2, Upload, MessageSquare, FolderOpen } from 'lucide-react';
import {
  OPEN_RESEARCH_DATASETS,
  computeLinearRegression,
} from '../../data/innovationData.ts';
import { apiFetch } from '../../services/apiClient.ts';
import { useLanguage } from '../../i18n/LanguageContext.tsx';
import type { InnovationHandoff } from './innovationProgress.ts';

interface ResearchProject {
  id: string;
  title: string;
  hypothesis: string;
  methodology: string;
  datasetId: string;
  findings: string;
  updatedAt: string;
  status: 'draft' | 'reviewed' | 'published';
}

interface ReviewResponse {
  readinessStatus: 'needs_revision' | 'ready_for_experiment' | 'ready_to_publish';
  falsifiabilityNote: string;
  methodologyNote: string;
  missingControls: string[];
  checklist: Array<{ item: string; passed: boolean }>;
  nextAction: string;
}

interface BilimoraResearchPanelProps {
  handoff?: InnovationHandoff | null;
  onReviewed?: () => void;
  onSendToCouncil?: (hypothesis: string) => void;
}

const STORAGE_KEY = 'bilimora_research_projects_v1';

function loadProjects(): ResearchProject[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export const BilimoraResearchPanel: React.FC<BilimoraResearchPanelProps> = ({
  handoff,
  onReviewed,
  onSendToCouncil,
}) => {
  const { lang, tr } = useLanguage();
  const [projects, setProjects] = useState<ResearchProject[]>(loadProjects);
  const [title, setTitle] = useState(() =>
    tr(
      'Влияние температуры на эффективность солнечных батарей в степном климате',
      'Хээрийн уур амьсгалд температур нарны хавтангийн АҮК-д нөлөөлөх нь',
      'Temperature Sensitivity of Silicon Solar Panels in Steppe Climates'
    )
  );
  const [hypothesis, setHypothesis] = useState(() =>
    tr(
      'При росте температуры модуля с 20°C до 70°C КПД падает линейно примерно на 0.08 процентного пункта на каждый 1°C.',
      'Хавтангийн температур 20°C-ээс 70°C хүртэл өсөхөд АҮК нь 1°C бүрд ~0.08 нэгж хувиар шугаман буурна.',
      'Raising module temperature from 20°C to 70°C decreases efficiency linearly by roughly 0.08 percentage points per °C.'
    )
  );
  const [methodology, setMethodology] = useState(() =>
    tr(
      'Используем открытый ряд зависимости η(T), строим линейную регрессию МНК и проверяем коэффициент детерминации R².',
      'η(T) нээлттэй өгөгдлийн цуваа дээр шугаман регресс байгуулж R² коэффициентийг шалгана.',
      'Fit ordinary least squares linear regression to the open η(T) series and report slope, intercept, and R².'
    )
  );
  const [datasetId, setDatasetId] = useState<string>(OPEN_RESEARCH_DATASETS[1].id);
  const [customCsv, setCustomCsv] = useState('');
  const [showCsv, setShowCsv] = useState(false);
  const [showResiduals, setShowResiduals] = useState(false);
  const [findings, setFindings] = useState('');
  const [reviewing, setReviewing] = useState(false);
  const [review, setReview] = useState<ReviewResponse | null>(null);

  useEffect(() => {
    if (handoff?.title || handoff?.hypothesis) {
      if (handoff.title) setTitle(handoff.title);
      if (handoff.hypothesis) setHypothesis(handoff.hypothesis);
    }
  }, [handoff?.token, handoff?.title, handoff?.hypothesis]);

  const parsedCustomPoints = useMemo(() => {
    if (!customCsv.trim()) return [];
    const lines = customCsv.trim().split(/\r?\n/);
    const pts: Array<{ x: number; y: number; label: string }> = [];
    lines.forEach((line, idx) => {
      const parts = line.split(/[,;\t]+/).map((s) => s.trim());
      if (parts.length >= 2) {
        const x = Number(parts[0]);
        const y = Number(parts[1]);
        if (Number.isFinite(x) && Number.isFinite(y)) {
          pts.push({ x, y, label: parts[2] || `P${idx + 1}` });
        }
      }
    });
    return pts;
  }, [customCsv]);

  const usingCustom = showCsv && parsedCustomPoints.length >= 2;
  const dataset = OPEN_RESEARCH_DATASETS.find((d) => d.id === datasetId) || OPEN_RESEARCH_DATASETS[0];
  const activePoints = usingCustom ? parsedCustomPoints : dataset.points;
  const reg = useMemo(() => computeLinearRegression(activePoints), [activePoints]);

  // Descriptive stats
  const stats = useMemo(() => {
    const ys = activePoints.map((p) => p.y);
    const mean = ys.reduce((a, b) => a + b, 0) / Math.max(1, ys.length);
    const variance = ys.reduce((a, b) => a + (b - mean) * (b - mean), 0) / Math.max(1, ys.length);
    return {
      mean,
      stdDev: Math.sqrt(variance),
      min: Math.min(...ys),
      max: Math.max(...ys),
    };
  }, [activePoints]);

  const W = 440;
  const H = 200;
  const padL = 44;
  const padR = 16;
  const padT = 16;
  const padB = 30;
  const minX = Math.min(...activePoints.map((p) => p.x));
  const maxX = Math.max(...activePoints.map((p) => p.x));
  const minY = Math.min(...activePoints.map((p) => p.y));
  const maxY = Math.max(...activePoints.map((p) => p.y));
  const sx = (x: number) => padL + ((x - minX) / Math.max(1e-6, maxX - minX)) * (W - padL - padR);
  const sy = (y: number) => padT + (H - padT - padB) - ((y - minY) / Math.max(1e-6, maxY - minY)) * (H - padT - padB);

  const persistProjects = (next: ResearchProject[]) => {
    setProjects(next);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {}
  };

  const saveProject = (status: ResearchProject['status'] = 'draft') => {
    const entry: ResearchProject = {
      id: `res_${Date.now()}`,
      title: title.trim() || tr('Новый проект', 'Шинэ төсөл', 'Untitled Project'),
      hypothesis: hypothesis.trim(),
      methodology: methodology.trim(),
      datasetId,
      findings: findings.trim(),
      updatedAt: new Date().toISOString().slice(0, 10),
      status,
    };
    persistProjects([entry, ...projects].slice(0, 10));
  };

  const loadProject = (p: ResearchProject) => {
    setTitle(p.title);
    setHypothesis(p.hypothesis);
    setMethodology(p.methodology);
    setDatasetId(p.datasetId);
    setFindings(p.findings);
    setShowCsv(false);
    setReview(null);
  };

  const deleteProject = (id: string) => {
    persistProjects(projects.filter((p) => p.id !== id));
  };

  const handlePeerReview = async () => {
    if (reviewing) return;
    setReviewing(true);
    try {
      const dsTitle = usingCustom ? 'Custom CSV Dataset' : dataset.title[lang];
      const dsSummary = `${dsTitle}: n=${reg.n}, y=${reg.slope.toFixed(4)}x+${reg.intercept.toFixed(2)}, R²=${reg.rSquared.toFixed(3)}, r=${reg.correlation.toFixed(3)}`;
      const data = await apiFetch<ReviewResponse>('/api/innovation/research-review', {
        method: 'POST',
        body: {
          title: title.trim(),
          hypothesis: hypothesis.trim(),
          methodology: methodology.trim(),
          datasetSummary: dsSummary,
          findings: findings.trim() || undefined,
          lang,
        },
        skipAuthPrompt: true,
      });
      setReview(data);
      saveProject(data.readinessStatus === 'ready_to_publish' ? 'published' : 'reviewed');
      onReviewed?.();
    } finally {
      setReviewing(false);
    }
  };

  const exportMarkdown = () => {
    const md = [
      `# ${title}`,
      '',
      `## ${tr('Гипотеза', 'Таамаглал', 'Hypothesis')}`,
      hypothesis,
      '',
      `## ${tr('Методология', 'Арга зүй', 'Methodology')}`,
      methodology,
      '',
      `## ${tr('Датасет и статистика', 'Өгөгдөл ба статистик', 'Dataset & Regression Stats')}`,
      `- ${usingCustom ? 'Custom CSV' : dataset.title[lang]}`,
      `- Equation: y = ${reg.slope.toFixed(4)}x + ${reg.intercept.toFixed(4)}`,
      `- n = ${reg.n}, mean = ${stats.mean.toFixed(3)}, std = ${stats.stdDev.toFixed(3)}`,
      `- min = ${stats.min}, max = ${stats.max}`,
      `- R² = ${reg.rSquared.toFixed(4)}, r = ${reg.correlation.toFixed(4)}`,
      '',
      `## ${tr('Выводы', 'Дүгнэлт', 'Findings')}`,
      findings || '—',
    ].join('\n');
    const blob = new Blob([md], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `bilimora-research-${Date.now()}.md`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 pb-5 border-b border-[#E2E8F0] dark:border-[#262A33]">
        <div>
          <p className="text-xs font-mono text-[#64748B] dark:text-[#848077] mb-1">
            {tr(
              'Bilimora Research · Научно-исследовательская среда',
              'Bilimora Research · Шинжлэх ухааны судалгааны орчин',
              'Bilimora Research · Scientific workspace & open datasets'
            )}
          </p>
          <h3 className="font-serif text-2xl font-bold text-[#0F172A] dark:text-[#F4F1EA]">
            Bilimora Research
          </h3>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => saveProject('draft')}
            className="px-3 py-1.5 rounded-lg border border-[#E2E8F0] dark:border-[#262A33] text-xs font-semibold flex items-center gap-1 cursor-pointer text-[#0F172A] dark:text-[#F4F1EA]"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>{tr('Сохранить проект', 'Төсөл хадгалах', 'Save draft')}</span>
          </button>
          <button
            type="button"
            onClick={exportMarkdown}
            className="px-3 py-1.5 rounded-lg border border-[#E2E8F0] dark:border-[#262A33] text-xs font-semibold flex items-center gap-1 cursor-pointer text-[#0F172A] dark:text-[#F4F1EA]"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Markdown</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Project editor */}
        <div className="lg:col-span-6 space-y-3">
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder={tr('Название исследования', 'Судалгааны нэр', 'Research title')}
            className="w-full px-3.5 py-2 rounded-lg border border-[#E2E8F0] dark:border-[#262A33] bg-white dark:bg-[#121418] text-sm font-semibold text-[#0F172A] dark:text-[#F4F1EA]"
          />
          <textarea
            rows={2}
            value={hypothesis}
            onChange={(e) => setHypothesis(e.target.value)}
            placeholder={tr('Фальсифицируемая гипотеза', 'Шалгагдахуйц таамаглал', 'Falsifiable hypothesis')}
            className="w-full px-3.5 py-2 rounded-lg border border-[#E2E8F0] dark:border-[#262A33] bg-[#F8FAFC] dark:bg-[#0B0C0E] text-xs text-[#0F172A] dark:text-[#F4F1EA]"
          />
          <textarea
            rows={2}
            value={methodology}
            onChange={(e) => setMethodology(e.target.value)}
            placeholder={tr('Методика и переменные', 'Арга зүй ба хувьсагчид', 'Methodology & controls')}
            className="w-full px-3.5 py-2 rounded-lg border border-[#E2E8F0] dark:border-[#262A33] bg-[#F8FAFC] dark:bg-[#0B0C0E] text-xs text-[#0F172A] dark:text-[#F4F1EA]"
          />
          <textarea
            rows={2}
            value={findings}
            onChange={(e) => setFindings(e.target.value)}
            placeholder={tr('Ваши выводы по эксперименту и ограничения...', 'Туршилтын дүгнэлт ба хязгаарлалт...', 'Your findings & limitations...')}
            className="w-full px-3.5 py-2 rounded-lg border border-[#E2E8F0] dark:border-[#262A33] bg-[#F8FAFC] dark:bg-[#0B0C0E] text-xs text-[#0F172A] dark:text-[#F4F1EA]"
          />
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              disabled={reviewing || title.trim().length < 3}
              onClick={() => void handlePeerReview()}
              className="px-4 py-2.5 rounded-lg bg-[#1D4ED8] hover:bg-[#1E40AF] text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              {reviewing && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              <span>{tr('Отправить на проверку (Peer Review)', 'Хянан магадлагаанд илгээх', 'Run scientific peer review')}</span>
            </button>
            {onSendToCouncil && (
              <button
                type="button"
                onClick={() => onSendToCouncil(`${title}: ${hypothesis}`)}
                className="px-3.5 py-2.5 rounded-lg border border-[#E2E8F0] dark:border-[#262A33] text-xs font-semibold text-[#0F172A] dark:text-[#F4F1EA] flex items-center gap-1.5 cursor-pointer"
              >
                <MessageSquare className="w-3.5 h-3.5" />
                <span>{tr('В AI Council', 'AI Council руу', 'Debate in Council')}</span>
              </button>
            )}
          </div>
        </div>

        {/* Open dataset lab & regression */}
        <div className="lg:col-span-6 p-5 rounded-xl border border-[#E2E8F0] dark:border-[#262A33] bg-[#F8FAFC] dark:bg-[#0B0C0E] space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap gap-1.5">
              {OPEN_RESEARCH_DATASETS.map((ds) => (
                <button
                  key={ds.id}
                  type="button"
                  onClick={() => {
                    setDatasetId(ds.id);
                    setShowCsv(false);
                  }}
                  className={`px-2.5 py-1 rounded text-[11px] font-semibold border cursor-pointer ${
                    !showCsv && datasetId === ds.id
                      ? 'bg-[#1D4ED8] text-white border-[#1D4ED8]'
                      : 'bg-white dark:bg-[#121418] text-[#475569] dark:text-[#B8B3A8] border-[#E2E8F0] dark:border-[#262A33]'
                  }`}
                >
                  {ds.domain[lang]}
                </button>
              ))}
              <button
                type="button"
                onClick={() => setShowCsv((v) => !v)}
                className={`px-2.5 py-1 rounded text-[11px] font-semibold border cursor-pointer flex items-center gap-1 ${
                  showCsv
                    ? 'bg-[#0F172A] dark:bg-[#F4F1EA] text-white dark:text-[#0B0C0E] border-transparent'
                    : 'bg-white dark:bg-[#121418] text-[#475569] dark:text-[#B8B3A8] border-[#E2E8F0] dark:border-[#262A33]'
                }`}
              >
                <Upload className="w-3 h-3" />
                <span>CSV</span>
              </button>
            </div>

            <label className="flex items-center gap-1 text-[11px] text-[#475569] dark:text-[#B8B3A8] cursor-pointer whitespace-nowrap shrink-0">
              <input type="checkbox" checked={showResiduals} onChange={(e) => setShowResiduals(e.target.checked)} className="accent-[#1D4ED8]" />
              <span>{tr('Остатки', 'Үлдэгдэл', 'Residuals')}</span>
            </label>
          </div>

          {showCsv ? (
            <div className="space-y-1.5">
              <textarea
                rows={4}
                value={customCsv}
                onChange={(e) => setCustomCsv(e.target.value)}
                placeholder={'10, 22.4, T1\n20, 20.8, T2\n30, 19.1, T3\n40, 17.5, T4'}
                className="w-full px-3 py-2 rounded-lg border border-[#E2E8F0] dark:border-[#262A33] bg-white dark:bg-[#121418] font-mono text-xs text-[#0F172A] dark:text-[#F4F1EA]"
              />
              <p className="text-[11px] font-mono text-[#64748B] dark:text-[#848077]">
                {tr('Формат: x, y, метка (по строкам)', 'Хэлбэр: x, y, шошго (мөр бүрээр)', 'Format: x, y, label (one row per line)')} · {parsedCustomPoints.length} pts
              </p>
            </div>
          ) : (
            <>
              <div className="text-xs font-semibold text-[#0F172A] dark:text-[#F4F1EA]">{dataset.title[lang]}</div>
              <p className="text-[11px] text-[#64748B] dark:text-[#848077]">{dataset.sourceNote[lang]}</p>
            </>
          )}

          <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-auto">
            <line x1={padL} y1={padT} x2={padL} y2={H - padB} stroke="#94A3B8" strokeWidth="1" />
            <line x1={padL} y1={H - padB} x2={W - padR} y2={H - padB} stroke="#94A3B8" strokeWidth="1" />
            {/* Residual stems */}
            {showResiduals && activePoints.map((p) => (
              <line
                key={`res_${p.label}`}
                x1={sx(p.x)}
                y1={sy(p.y)}
                x2={sx(p.x)}
                y2={sy(reg.slope * p.x + reg.intercept)}
                stroke="#EF4444"
                strokeWidth="1.2"
                strokeDasharray="3 2"
                opacity="0.7"
              />
            ))}
            {/* Trend line */}
            <line
              x1={sx(minX)}
              y1={sy(reg.slope * minX + reg.intercept)}
              x2={sx(maxX)}
              y2={sy(reg.slope * maxX + reg.intercept)}
              stroke="#059669"
              strokeWidth="1.8"
              strokeDasharray="5 3"
            />
            {activePoints.map((p) => (
              <circle key={p.label} cx={sx(p.x)} cy={sy(p.y)} r="4" fill="#1D4ED8" />
            ))}
            <text x={W / 2} y={H - 6} textAnchor="middle" className="fill-[#64748B] text-[10px] font-mono">
              {usingCustom ? 'X' : dataset.xLabel}
            </text>
            <text x={12} y={H / 2} textAnchor="middle" transform={`rotate(-90 12 ${H / 2})`} className="fill-[#64748B] text-[10px] font-mono">
              {usingCustom ? 'Y' : dataset.yLabel}
            </text>
          </svg>

          <div className="font-mono text-[11px] text-[#059669] dark:text-emerald-400">
            y = {reg.slope.toFixed(4)}x + {reg.intercept.toFixed(3)}
          </div>

          <div className="grid grid-cols-3 sm:grid-cols-6 gap-2 pt-2 border-t border-[#E2E8F0] dark:border-[#262A33] font-mono text-[11px] tabular-nums">
            <div><span className="text-[#64748B] block text-[10px]">R²</span><strong>{reg.rSquared.toFixed(3)}</strong></div>
            <div><span className="text-[#64748B] block text-[10px]">Corr r</span><strong>{reg.correlation.toFixed(3)}</strong></div>
            <div><span className="text-[#64748B] block text-[10px]">Mean</span><strong>{stats.mean.toFixed(2)}</strong></div>
            <div><span className="text-[#64748B] block text-[10px]">Std σ</span><strong>{stats.stdDev.toFixed(2)}</strong></div>
            <div><span className="text-[#64748B] block text-[10px]">Min</span><strong>{stats.min.toFixed(1)}</strong></div>
            <div><span className="text-[#64748B] block text-[10px]">Max</span><strong>{stats.max.toFixed(1)}</strong></div>
          </div>
        </div>
      </div>

      {review && (
        <div className="p-5 rounded-xl border border-[#E2E8F0] dark:border-[#262A33] bg-white dark:bg-[#121418] space-y-3 text-xs">
          <div className="flex items-center justify-between">
            <span className="font-mono text-[#1D4ED8] dark:text-[#60A5FA] uppercase">
              {review.readinessStatus.replace(/_/g, ' ')}
            </span>
          </div>
          <p className="text-[#0F172A] dark:text-[#F4F1EA]">{review.falsifiabilityNote}</p>
          <p className="text-[#475569] dark:text-[#B8B3A8]">{review.methodologyNote}</p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-2">
            {review.checklist.map((c, i) => (
              <div key={i} className="flex items-center gap-2 text-[#0F172A] dark:text-[#F4F1EA]">
                <CheckCircle2 className={`w-3.5 h-3.5 shrink-0 ${c.passed ? 'text-emerald-600' : 'text-[#94A3B8]'}`} />
                <span className={c.passed ? '' : 'text-[#64748B]'}>{c.item}</span>
              </div>
            ))}
          </div>
          <p className="pt-2 border-t border-[#E2E8F0] dark:border-[#262A33] font-medium text-[#0F172A] dark:text-[#F4F1EA]">
            {tr('Следующий шаг:', 'Дараагийн алхам:', 'Next action:')} {review.nextAction}
          </p>
        </div>
      )}

      {projects.length > 0 && (
        <div className="pt-3 border-t border-[#E2E8F0] dark:border-[#262A33] space-y-2">
          <div className="text-xs font-mono text-[#64748B] dark:text-[#848077]">
            {tr('Мои сохранённые исследования', 'Миний хадгалсан судалгаанууд', 'Saved research projects')} ({projects.length})
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
            {projects.map((p) => (
              <div key={p.id} className="p-3 rounded-lg border border-[#E2E8F0] dark:border-[#262A33] bg-white dark:bg-[#121418] text-xs flex flex-col justify-between gap-2">
                <div>
                  <div className="font-semibold text-[#0F172A] dark:text-[#F4F1EA] truncate">{p.title}</div>
                  <div className="mt-0.5 font-mono text-[10px] text-[#64748B] dark:text-[#848077]">
                    {p.updatedAt} · {p.status}
                  </div>
                </div>
                <div className="flex items-center gap-3 pt-1 border-t border-[#E2E8F0] dark:border-[#262A33]">
                  <button type="button" onClick={() => loadProject(p)} className="text-[#1D4ED8] dark:text-[#60A5FA] hover:underline flex items-center gap-1 cursor-pointer">
                    <FolderOpen className="w-3 h-3" /> {tr('Открыть', 'Нээх', 'Load')}
                  </button>
                  <button type="button" onClick={() => deleteProject(p.id)} className="text-[#64748B] hover:text-red-600 flex items-center gap-1 cursor-pointer ml-auto">
                    <Trash2 className="w-3 h-3" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
