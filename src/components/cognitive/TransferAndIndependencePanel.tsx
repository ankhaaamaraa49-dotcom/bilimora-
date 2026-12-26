import React, { useCallback, useEffect, useState } from 'react';
import {
  Shield,
  Compass,
  CheckCircle2,
  AlertTriangle,
  AlertCircle,
  Sparkles,
  RefreshCw,
  ArrowRight,
  Lock,
} from 'lucide-react';
import { apiFetch } from '../../services/apiClient.ts';
import {
  PRINCIPLE_METADATA,
  type PrincipleId,
  type TransferAnalyticsReport,
  type TransferChallengeItem,
  type TransferVariantKind,
} from '../../math/transferIntelligence.ts';
import { useLanguage } from '../../i18n/LanguageContext.tsx';

export type IndependenceModeId = 'independent' | 'socrates' | 'guided' | 'demonstration';

interface IndependenceSummaryDto {
  hasSufficientData: boolean;
  sessionsTotal: number;
  recommendedNextMode: IndependenceModeId;
  autonomyReadinessLabel: string;
  autonomySharePct: number | null;
  selfStartRatePct: number | null;
  continuationRatePct: number | null;
  selfCorrectionRatePct: number | null;
  explanationQualityAvg: number | null;
  unfamiliarSuccessRatePct: number | null;
  transferSuccessRatePct: number | null;
  supportLevelUsedLastSession: string;
  nonPunitiveGuidance: string;
  limitations: string[];
}

interface TransferAndIndependencePanelProps {
  refreshTrigger?: number;
  onProfileUpdated?: () => void;
  onOpenAiTeacher?: (presetPrompt?: string) => void;
}

const MODE_OPTIONS: Array<{
  id: IndependenceModeId;
  code: string;
  ru: string;
  mn: string;
  en: string;
  descRu: string;
  descMn: string;
  descEn: string;
}> = [
  {
    id: 'independent',
    code: 'MODE A',
    ru: 'Independent',
    mn: 'Independent',
    en: 'Independent',
    descRu: 'Без подсказок и готовых решений; только аудит вашей попытки.',
    descMn: 'Зөвлөгөө болон бэлэн шийдэлгүй; зөвхөн таны оролдлогыг шалгана.',
    descEn: 'No hints or solution reveals; only audits your own attempt.',
  },
  {
    id: 'socrates',
    code: 'MODE B',
    ru: 'Socratic',
    mn: 'Socratic',
    en: 'Socratic',
    descRu: 'Наводящие вопросы без раскрытия ответа.',
    descMn: 'Хариултыг шууд хэлэлгүй чиглүүлэх асуулт тавина.',
    descEn: 'Guiding questions without revealing answers.',
  },
  {
    id: 'guided',
    code: 'MODE C',
    ru: 'Guided',
    mn: 'Guided',
    en: 'Guided',
    descRu: 'Постепенные подсказки (концепция → структура → шаг).',
    descMn: 'Үе шаттай дэмжлэг (ойлголт → бүтэц → алхам).',
    descEn: 'Graduated hints (concept → structure → step).',
  },
  {
    id: 'demonstration',
    code: 'MODE D',
    ru: 'Demonstration',
    mn: 'Demonstration',
    en: 'Demonstration',
    descRu: 'Полный разбор метода с допущениями и проверкой границ.',
    descMn: 'Аргачлалын бүрэн тайлбар, таамаглалын хамт.',
    descEn: 'Full worked method with assumptions and limits.',
  },
];

export const TransferAndIndependencePanel: React.FC<TransferAndIndependencePanelProps> = ({
  refreshTrigger = 0,
  onProfileUpdated,
  onOpenAiTeacher,
}) => {
  const { tr } = useLanguage();

  const [activeMode, setActiveMode] = useState<IndependenceModeId>('socrates');
  const [indSummary, setIndSummary] = useState<IndependenceSummaryDto | null>(null);
  const [policyNotice, setPolicyNotice] = useState<string | null>(null);

  const [principleId, setPrincipleId] = useState<PrincipleId>('exponential_half_life');
  const [variantKind, setVariantKind] = useState<TransferVariantKind>('cross_domain');
  const [currentTask, setCurrentTask] = useState<TransferChallengeItem | null>(null);
  const [calibratedDiff, setCalibratedDiff] = useState<1 | 2 | 3>(1);
  const [answerText, setAnswerText] = useState('');
  const [explanationText, setExplanationText] = useState('');
  const [hintRevealed, setHintRevealed] = useState(false);
  const [evalResult, setEvalResult] = useState<{ correct: boolean; feedback: string } | null>(null);
  const [analytics, setAnalytics] = useState<TransferAnalyticsReport | null>(null);
  const [loadingGen, setLoadingGen] = useState(false);
  const [loadingSub, setLoadingSub] = useState(false);

  const fetchStates = useCallback(async () => {
    try {
      const [indRes, trRes] = await Promise.allSettled([
        apiFetch<{ summary: IndependenceSummaryDto }>('/api/cognitive/independence'),
        apiFetch<{ analytics: TransferAnalyticsReport }>('/api/cognitive/transfer-lab/analytics'),
      ]);
      if (indRes.status === 'fulfilled' && indRes.value.summary) {
        setIndSummary(indRes.value.summary);
      }
      if (trRes.status === 'fulfilled' && trRes.value.analytics) {
        setAnalytics(trRes.value.analytics);
      }
    } catch {
      // Non-blocking initial load
    }
  }, []);

  useEffect(() => {
    void fetchStates();
  }, [fetchStates, refreshTrigger]);

  const handleGenerateTask = async () => {
    setLoadingGen(true);
    setEvalResult(null);
    setAnswerText('');
    setExplanationText('');
    setHintRevealed(false);
    setPolicyNotice(null);
    try {
      const res = await apiFetch<{ task: TransferChallengeItem; calibratedDifficulty: 1 | 2 | 3 }>(
        '/api/cognitive/transfer-lab/generate',
        {
          method: 'POST',
          body: { principleId, variantKind },
        }
      );
      setCurrentTask(res.task);
      setCalibratedDiff(res.calibratedDifficulty);
    } catch (err: any) {
      setPolicyNotice(err?.message || tr('Не удалось сгенерировать задачу', 'Бодлого үүсгэж чадсангүй', 'Failed to generate task'));
    } finally {
      setLoadingGen(false);
    }
  };

  const handleRequestHint = async () => {
    setPolicyNotice(null);
    try {
      const policy = await apiFetch<{ allowed: boolean; reason: string }>(
        '/api/cognitive/independence/check-action',
        {
          method: 'POST',
          body: { mode: activeMode, requestedAction: 'ask_hint' },
        }
      );
      if (!policy.allowed) {
        setPolicyNotice(policy.reason);
        return;
      }
      setHintRevealed(true);
    } catch {
      if (activeMode === 'independent') {
        setPolicyNotice(
          tr(
            'В MODE A (Independent) подсказки отключены. Переключитесь в MODE B/C, если нужна опора.',
            'MODE A (Independent) горимд зөвлөгөө хаалттай.',
            'Hints are disabled in MODE A (Independent). Switch to MODE B/C if needed.'
          )
        );
      } else {
        setHintRevealed(true);
      }
    }
  };

  const handleSubmitAttempt = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentTask || !answerText.trim() || loadingSub) return;
    setLoadingSub(true);
    setPolicyNotice(null);
    try {
      const res = await apiFetch<{
        evaluation: { correct: boolean; feedback: string };
        analytics: TransferAnalyticsReport;
        independenceSummary: IndependenceSummaryDto;
      }>('/api/cognitive/transfer-lab/submit', {
        method: 'POST',
        body: {
          taskId: currentTask.taskId,
          answerText: answerText.trim(),
          explanationText: explanationText.trim(),
          usedHint: hintRevealed,
          independenceMode: activeMode,
        },
      });
      setEvalResult(res.evaluation);
      setAnalytics(res.analytics);
      setIndSummary(res.independenceSummary);
      onProfileUpdated?.();
    } catch (err: any) {
      setPolicyNotice(err?.message || tr('Ошибка проверки ответа', 'Хариу шалгахад алдаа гарлаа', 'Failed to evaluate answer'));
    } finally {
      setLoadingSub(false);
    }
  };

  const fmtPct = (v: number | null | undefined) =>
    typeof v === 'number' ? `${v}%` : tr('Недостаточно данных', 'Өгөгдөл дутуу', 'Insufficient data');

  return (
    <div className="space-y-6">
      {/* BLOCK 1: HUMAN INDEPENDENCE ENGINE (MODES A-D) */}
      <div className="p-6 rounded-2xl border border-[#E2E8F0] dark:border-[#262A33] bg-white dark:bg-[#121418] space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
          <div className="space-y-1">
            <div className="text-[11px] font-mono uppercase tracking-[0.08em] text-[#059669] dark:text-[#34D399] flex items-center gap-1.5">
              <Shield className="w-3.5 h-3.5" />
              <span>
                Priority Zero ·{' '}
                {tr(
                  'Измерение самостоятельности (MODE A–D)',
                  'Бие даасан байдлын хэмжилт (MODE A–D)',
                  'Human Independence Engine (MODE A–D)'
                )}
              </span>
            </div>
            <h3 className="font-serif text-xl sm:text-2xl font-bold text-[#0F172A] dark:text-[#F4F1EA]">
              {tr(
                'Режимы автономии без штрафа за подсказки',
                'Зөвлөгөөг шийтгэхгүйгээр бие даасан байдлыг өсгөх горимууд',
                'Autonomy Modes Without Punishing Scaffolding'
              )}
            </h3>
            <p className="text-xs text-[#475569] dark:text-[#B8B3A8] max-w-3xl leading-relaxed">
              {indSummary?.nonPunitiveGuidance ||
                tr(
                  'Использование подсказок не наказывается: система фиксирует уровень опоры и помогает постепенно переходить к полностью самостоятельному решению.',
                  'Зөвлөгөө авсны төлөө оноо хасахгүй, харин бие даасан шийдэл рүү шилжих динамикийг хэмжинэ.',
                  'Using hints is never penalized: Bilimora tracks support level transparently to foster steady transition toward independent transfer.'
                )}
            </p>
          </div>
          {onOpenAiTeacher && (
            <button
              type="button"
              onClick={() =>
                onOpenAiTeacher(
                  `[${activeMode.toUpperCase()}] Помоги разобрать принцип «${PRINCIPLE_METADATA[principleId].titleRu}» строго в выбранном режиме самостоятельности.`
                )
              }
              className="self-start px-3.5 py-2 rounded-lg border border-[#E2E8F0] dark:border-[#262A33] text-xs font-medium text-[#0F172A] dark:text-[#F4F1EA] hover:border-[#1D4ED8] flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <span>{tr('Открыть диалог с Архи', 'Архитай ярилцах', 'Discuss with Archie')}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        {/* Mode A-D Selector */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {MODE_OPTIONS.map((m) => {
            const selected = activeMode === m.id;
            return (
              <button
                key={m.id}
                type="button"
                onClick={() => {
                  setActiveMode(m.id);
                  setPolicyNotice(null);
                  if (m.id === 'independent') {
                    setHintRevealed(false);
                  }
                }}
                className={`p-3.5 rounded-xl border text-left transition-colors cursor-pointer space-y-1 ${
                  selected
                    ? 'border-[#1D4ED8] dark:border-[#3B82F6] bg-[#1D4ED8]/[0.05] dark:bg-[#3B82F6]/[0.08]'
                    : 'border-[#E2E8F0] dark:border-[#262A33] bg-[#F8FAFC] dark:bg-[#0B0C0E] hover:border-[#CBD5E1] dark:hover:border-[#3B82F6]/40'
                }`}
              >
                <div className="flex items-center justify-between text-[11px] font-mono">
                  <span className={selected ? 'text-[#1D4ED8] dark:text-[#60A5FA] font-semibold' : 'text-[#64748B]'}>
                    {m.code}
                  </span>
                  {m.id === 'independent' && <Lock className="w-3 h-3 text-[#64748B]" />}
                </div>
                <div className="text-sm font-semibold text-[#0F172A] dark:text-[#F4F1EA]">
                  {tr(m.ru, m.mn, m.en)}
                </div>
                <div className="text-[11px] text-[#475569] dark:text-[#B8B3A8] leading-snug">
                  {tr(m.descRu, m.descMn, m.descEn)}
                </div>
              </button>
            );
          })}
        </div>

        {/* 8-Signal Honest Metrics Grid */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="p-3.5 rounded-xl border border-[#E2E8F0] dark:border-[#262A33] bg-[#F8FAFC] dark:bg-[#0B0C0E]">
            <div className="text-[11px] text-[#64748B] dark:text-[#94A3B8]">
              {tr('Доля автономных сессий', 'Бие даасан хэсэг', 'Autonomy Share')}
            </div>
            <div className="mt-1 font-mono text-lg font-bold tabular-nums text-[#0F172A] dark:text-[#F4F1EA]">
              {fmtPct(indSummary?.autonomySharePct)}
            </div>
            <div className="mt-0.5 text-[10px] font-mono text-[#64748B] tabular-nums">
              {tr('Сессий:', 'Сесси:', 'Sessions:')} {indSummary?.sessionsTotal ?? 0}
            </div>
          </div>

          <div className="p-3.5 rounded-xl border border-[#E2E8F0] dark:border-[#262A33] bg-[#F8FAFC] dark:bg-[#0B0C0E]">
            <div className="text-[11px] text-[#64748B] dark:text-[#94A3B8]">
              {tr('Самостоятельный старт', 'Бие даасан эхлэл', 'Self-Start Rate')}
            </div>
            <div className="mt-1 font-mono text-lg font-bold tabular-nums text-[#0F172A] dark:text-[#F4F1EA]">
              {fmtPct(indSummary?.selfStartRatePct)}
            </div>
            <div className="mt-0.5 text-[10px] text-[#64748B]">
              {tr('Попытка до подсказки', 'Зөвлөгөөний өмнө', 'Attempt before help')}
            </div>
          </div>

          <div className="p-3.5 rounded-xl border border-[#E2E8F0] dark:border-[#262A33] bg-[#F8FAFC] dark:bg-[#0B0C0E]">
            <div className="text-[11px] text-[#64748B] dark:text-[#94A3B8]">
              {tr('Продолжение после подсказки', 'Дэмжлэгийн дараа үргэлжлүүлэлт', 'Post-Hint Continuation')}
            </div>
            <div className="mt-1 font-mono text-lg font-bold tabular-nums text-[#0F172A] dark:text-[#F4F1EA]">
              {fmtPct(indSummary?.continuationRatePct)}
            </div>
            <div className="mt-0.5 text-[10px] text-[#64748B]">
              {tr('Завершено без полного ответа', 'Бүрэн хариугүй дууссан', 'Completed without full reveal')}
            </div>
          </div>

          <div className="p-3.5 rounded-xl border border-[#E2E8F0] dark:border-[#262A33] bg-[#F8FAFC] dark:bg-[#0B0C0E]">
            <div className="text-[11px] text-[#64748B] dark:text-[#94A3B8]">
              {tr('Опора последней сессии', 'Сүүлийн дэмжлэгийн түвшин', 'Latest Support Level')}
            </div>
            <div className="mt-1 text-sm font-semibold text-[#1D4ED8] dark:text-[#60A5FA]">
              {indSummary?.hasSufficientData
                ? indSummary.autonomyReadinessLabel
                : tr('Недостаточно данных', 'Өгөгдөл дутуу', 'Insufficient data')}
            </div>
            <div className="mt-0.5 text-[10px] font-mono text-[#64748B]">
              {tr('Рек. режим:', 'Санал болгох:', 'Recommended:')} {indSummary?.recommendedNextMode || 'socrates'}
            </div>
          </div>
        </div>
      </div>

      {/* BLOCK 2: TRANSFER INTELLIGENCE LAB */}
      <div className="p-6 rounded-2xl border border-[#E2E8F0] dark:border-[#262A33] bg-white dark:bg-[#121418] space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
          <div className="space-y-1">
            <div className="text-[11px] font-mono uppercase tracking-[0.08em] text-[#1D4ED8] dark:text-[#3B82F6] flex items-center gap-1.5">
              <Compass className="w-3.5 h-3.5" />
              <span>
                Priority One ·{' '}
                {tr(
                  'Лаборатория переноса знаний (Anti-Memorization)',
                  'Мэдлэг шилжүүлэх лаборатори',
                  'Transfer Intelligence Lab (Anti-Memorization)'
                )}
              </span>
            </div>
            <h3 className="font-serif text-xl sm:text-2xl font-bold text-[#0F172A] dark:text-[#F4F1EA]">
              {tr(
                'Параметрические задачи и тест на реальное понимание принципа',
                'Параметр бодлогууд ба жинхэнэ ойлголтын шалгалт',
                'Parametric Tasks & True Principle Transfer Testing'
              )}
            </h3>
            <p className="text-xs text-[#475569] dark:text-[#B8B3A8] max-w-3xl leading-relaxed">
              {tr(
                'Каждая задача генерируется с новыми числами и проверяет перенос в новую область или распознавание неполных данных — отдельно от привычной шаблонной практики.',
                'Бодлого бүр шинэ тоогоор үүсгэж, өөр салбарт шилжүүлэх эсвэл дутуу өгөгдөл таних чадварыг шалгана.',
                'Every task generates fresh parameters and grades cross-domain transfer or incomplete-data detection separately from familiar template drill accuracy.'
              )}
            </p>
          </div>
        </div>

        {/* Generator Controls */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 items-end">
          <div>
            <label className="block text-xs font-medium text-[#475569] dark:text-[#B8B3A8] mb-1">
              {tr('Базовый принцип / Инвариант', 'Үндсэн зарчим / Инвариант', 'Core Principle / Invariant')}
            </label>
            <select
              value={principleId}
              onChange={(e) => setPrincipleId(e.target.value as PrincipleId)}
              className="w-full px-3 py-2 rounded-lg border border-[#E2E8F0] dark:border-[#262A33] bg-[#FFFFFF] dark:bg-[#0B0C0E] text-xs text-[#0F172A] dark:text-[#F4F1EA]"
            >
              {(Object.keys(PRINCIPLE_METADATA) as PrincipleId[]).map((pid) => (
                <option key={pid} value={pid}>
                  {PRINCIPLE_METADATA[pid].titleRu} ({PRINCIPLE_METADATA[pid].invariantFormula})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#475569] dark:text-[#B8B3A8] mb-1">
              {tr('Тип испытания', 'Шалгалтын төрөл', 'Challenge Type')}
            </label>
            <select
              value={variantKind}
              onChange={(e) => setVariantKind(e.target.value as TransferVariantKind)}
              className="w-full px-3 py-2 rounded-lg border border-[#E2E8F0] dark:border-[#262A33] bg-[#FFFFFF] dark:bg-[#0B0C0E] text-xs text-[#0F172A] dark:text-[#F4F1EA]"
            >
              <option value="cross_domain">
                {tr('Перенос в новую область (True Transfer)', 'Өөр салбарт шилжүүлэх', 'Cross-Domain Transfer')}
              </option>
              <option value="incomplete_data">
                {tr('Ловушка неполных данных / невозможности', 'Дутуу өгөгдлийн урхи', 'Incomplete-Data / Impossibility Trap')}
              </option>
              <option value="extra_constraint">
                {tr('Дополнительное ограничение (True Transfer)', 'Нэмэлт хязгаарлалт', 'Added Constraint Transfer')}
              </option>
              <option value="reworded_context">
                {tr('Новая формулировка (True Transfer)', 'Шинэ найруулга', 'Novel Wording Transfer')}
              </option>
              <option value="familiar_practice">
                {tr('Знакомый шаблон (Контроль заучивания)', 'Танил загвар', 'Familiar Practice Baseline')}
              </option>
            </select>
          </div>

          <button
            type="button"
            onClick={() => void handleGenerateTask()}
            disabled={loadingGen}
            className="px-4 py-2 rounded-lg bg-[#1D4ED8] hover:bg-[#1E40AF] disabled:opacity-40 text-white text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loadingGen ? 'animate-spin' : ''}`} />
            <span>
              {loadingGen
                ? tr('Генерация...', 'Үүсгэж байна...', 'Generating...')
                : tr('Сгенерировать свежую задачу', 'Шинэ бодлого үүсгэх', 'Generate Parametric Task')}
            </span>
          </button>
        </div>

        {policyNotice && (
          <div className="p-3 rounded-lg border border-amber-500/40 bg-amber-500/[0.05] text-xs text-amber-800 dark:text-amber-300 flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>{policyNotice}</span>
          </div>
        )}

        {/* Active Parametric Task */}
        {currentTask && (
          <form
            onSubmit={handleSubmitAttempt}
            className="p-4 rounded-xl border border-[#E2E8F0] dark:border-[#262A33] bg-[#F8FAFC] dark:bg-[#0B0C0E] space-y-3"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono text-[#64748B] dark:text-[#94A3B8]">
              <span>
                {currentTask.domain} ·{' '}
                {currentTask.isTrueTransfer
                  ? tr('Реальный перенос', 'Бодит шилжүүлэлт', 'True Transfer')
                  : tr('Знакомая практика', 'Танил дасгал', 'Familiar Practice')}{' '}
                · {tr('Сложность', 'Түвшин', 'Difficulty')} {calibratedDiff}/3
              </span>
              <span>{currentTask.taskId}</span>
            </div>

            <div className="text-sm font-semibold text-[#0F172A] dark:text-[#F4F1EA]">
              {currentTask.prompt}
            </div>

            <div className="text-xs font-mono text-[#475569] dark:text-[#B8B3A8]">
              {tr('Условия:', 'Өгөгдсөн нь:', 'Given:')} {currentTask.givenFacts.join(' · ')}
            </div>

            <div className="text-xs font-medium text-[#1D4ED8] dark:text-[#60A5FA]">
              {currentTask.question}
            </div>

            {hintRevealed && (
              <div className="p-3 rounded-lg border border-[#E2E8F0] dark:border-[#262A33] bg-white dark:bg-[#121418] text-xs text-[#475569] dark:text-[#B8B3A8]">
                <span className="font-semibold text-[#0F172A] dark:text-[#F4F1EA]">
                  {tr('Концептуальная подсказка:', 'Ойлголтын зөвлөгөө:', 'Conceptual hint:')}{' '}
                </span>
                {currentTask.hintConceptual}
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-medium text-[#475569] dark:text-[#B8B3A8] mb-1">
                  {tr('Ваш ответ (число или «недостаточно» / «невозможно»)', 'Таны хариу', 'Your answer (number or "insufficient")')}
                </label>
                <input
                  type="text"
                  value={answerText}
                  onChange={(e) => setAnswerText(e.target.value)}
                  placeholder={currentTask.expectedKind === 'unidentifiable' ? 'недостаточно / невозможно' : '42'}
                  className="w-full px-3 py-2 rounded-lg border border-[#E2E8F0] dark:border-[#262A33] bg-white dark:bg-[#121418] font-mono text-xs text-[#0F172A] dark:text-[#F4F1EA]"
                  required
                />
              </div>

              <div>
                <label className="block text-[11px] font-medium text-[#475569] dark:text-[#B8B3A8] mb-1">
                  {tr('Краткое обоснование принципа (опц.)', 'Яагаад ажиллах тайлбар', 'Why the principle applies (optional)')}
                </label>
                <input
                  type="text"
                  value={explanationText}
                  onChange={(e) => setExplanationText(e.target.value)}
                  placeholder={tr('Почему здесь работает этот инвариант...', 'Энэ зарчим яагаад ажиллах вэ...', 'Explain the invariant step...')}
                  className="w-full px-3 py-2 rounded-lg border border-[#E2E8F0] dark:border-[#262A33] bg-white dark:bg-[#121418] text-xs text-[#0F172A] dark:text-[#F4F1EA]"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
              <button
                type="button"
                onClick={() => void handleRequestHint()}
                className={`px-3 py-1.5 rounded-lg border text-xs font-medium cursor-pointer flex items-center gap-1.5 ${
                  activeMode === 'independent'
                    ? 'border-[#CBD5E1] dark:border-[#334155] text-[#64748B] opacity-75'
                    : 'border-[#E2E8F0] dark:border-[#262A33] text-[#475569] dark:text-[#B8B3A8] hover:text-[#0F172A]'
                }`}
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>
                  {activeMode === 'independent'
                    ? tr('Подсказка закрыта в MODE A', 'MODE A горимд хаалттай', 'Hints locked in MODE A')
                    : tr('Концептуальная подсказка', 'Ойлголтын зөвлөгөө', 'Conceptual Hint')}
                </span>
              </button>

              <button
                type="submit"
                disabled={!answerText.trim() || loadingSub}
                className="px-4 py-1.5 rounded-lg bg-[#059669] hover:bg-[#047857] disabled:opacity-40 text-white text-xs font-semibold cursor-pointer"
              >
                {loadingSub
                  ? tr('Проверка...', 'Шалгаж байна...', 'Checking...')
                  : tr('Проверить решение', 'Хариуг шалгах', 'Submit & Verify')}
              </button>
            </div>

            {evalResult && (
              <div
                className={`p-3 rounded-lg border text-xs flex items-start gap-2 ${
                  evalResult.correct
                    ? 'border-[#059669]/40 bg-emerald-500/[0.06] text-[#065F46] dark:text-[#34D399]'
                    : 'border-rose-500/40 bg-rose-500/[0.06] text-rose-700 dark:text-rose-300'
                }`}
              >
                {evalResult.correct ? (
                  <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                ) : (
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                )}
                <div className="space-y-1">
                  <div>{evalResult.feedback}</div>
                  <div className="text-[11px] opacity-80">{currentTask.antiMemorizationNote}</div>
                </div>
              </div>
            )}
          </form>
        )}

        {/* Transfer Performance Analytics: Familiar vs True Transfer */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="p-4 rounded-xl border border-[#E2E8F0] dark:border-[#262A33] bg-[#F8FAFC] dark:bg-[#0B0C0E]">
            <div className="text-[11px] text-[#64748B] dark:text-[#94A3B8]">
              {tr('Знакомая практика', 'Танил дасгал', 'Familiar Practice Accuracy')}
            </div>
            <div className="mt-1 font-mono text-xl font-bold tabular-nums text-[#0F172A] dark:text-[#F4F1EA]">
              {fmtPct(analytics?.familiarAccuracyPct)}
            </div>
            <div className="mt-0.5 text-[10px] font-mono text-[#64748B] tabular-nums">
              {tr('Попыток:', 'Оролдлого:', 'Attempts:')} {analytics?.familiarAttempts ?? 0}
            </div>
          </div>

          <div className="p-4 rounded-xl border border-[#E2E8F0] dark:border-[#262A33] bg-[#F8FAFC] dark:bg-[#0B0C0E]">
            <div className="text-[11px] text-[#64748B] dark:text-[#94A3B8]">
              {tr('Реальный перенос знаний', 'Бодит шилжүүлэлтийн нарийвчлал', 'True Transfer Accuracy')}
            </div>
            <div className="mt-1 font-mono text-xl font-bold tabular-nums text-[#1D4ED8] dark:text-[#60A5FA]">
              {fmtPct(analytics?.trueTransferAccuracyPct)}
            </div>
            <div className="mt-0.5 text-[10px] font-mono text-[#64748B] tabular-nums">
              {tr('Попыток переноса:', 'Шилжүүлэлт:', 'Transfer attempts:')} {analytics?.trueTransferAttempts ?? 0}
            </div>
          </div>

          <div className="p-4 rounded-xl border border-[#E2E8F0] dark:border-[#262A33] bg-[#F8FAFC] dark:bg-[#0B0C0E]">
            <div className="text-[11px] text-[#64748B] dark:text-[#94A3B8]">
              {tr('Разрыв «Шаблон − Перенос»', 'Цээжлэлтийн зөрүү', 'Memorization Gap')}
            </div>
            <div className="mt-1 font-mono text-xl font-bold tabular-nums text-[#0F172A] dark:text-[#F4F1EA]">
              {analytics?.memorizationGapPct !== null && analytics?.memorizationGapPct !== undefined
                ? `${analytics.memorizationGapPct > 0 ? '+' : ''}${analytics.memorizationGapPct}%`
                : tr('Недостаточно данных', 'Өгөгдөл дутуу', 'Insufficient data')}
            </div>
            <div className="mt-0.5 text-[10px] text-[#64748B]">
              {tr('Сигнал слепого заучивания >= 30%', 'Цээжлэлтийн дохио >= 30%', 'Memorization alert >= 30%')}
            </div>
          </div>
        </div>

        {analytics?.memorizationWarning && (
          <div className="p-3.5 rounded-xl border border-amber-500/40 bg-amber-500/[0.06] text-xs text-amber-800 dark:text-amber-300 flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>{analytics.memorizationWarning}</span>
          </div>
        )}

        {/* Knowledge Application Graph Table */}
        {analytics && (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-[#E2E8F0] dark:border-[#262A33] text-[#64748B] dark:text-[#94A3B8]">
                  <th className="py-2 pr-4 font-medium">{tr('Принцип', 'Зарчим', 'Principle')}</th>
                  <th className="py-2 pr-4 font-medium tabular-nums">{tr('Практика', 'Дадлага', 'Practice')}</th>
                  <th className="py-2 pr-4 font-medium">{tr('Освоенные области переноса', 'Шилжүүлсэн салбарууд', 'Mastered Transfer Domains')}</th>
                  <th className="py-2 font-medium">{tr('Статус', 'Төлөв', 'Status')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0]/70 dark:divide-[#262A33]/70">
                {analytics.applicationGraph.map((node) => (
                  <tr key={node.principleId}>
                    <td className="py-2.5 pr-4 font-semibold text-[#0F172A] dark:text-[#F4F1EA]">
                      {node.principleTitle}
                    </td>
                    <td className="py-2.5 pr-4 font-mono tabular-nums text-[#475569] dark:text-[#B8B3A8]">
                      {node.familiarPassed}/{node.familiarTotal}
                    </td>
                    <td className="py-2.5 pr-4 text-[11px] text-[#475569] dark:text-[#B8B3A8]">
                      {node.transferDomainsMastered.length > 0
                        ? node.transferDomainsMastered.join(' · ')
                        : tr('Пока нет подтверждённого переноса', 'Баталгаажсан шилжүүлэлт хараахан алга', 'No confirmed transfer yet')}
                    </td>
                    <td className="py-2.5 font-mono text-[11px] text-[#0F172A] dark:text-[#F4F1EA]">
                      {node.status}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
