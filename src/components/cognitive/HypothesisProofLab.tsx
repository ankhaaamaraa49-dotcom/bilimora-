import React, { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Download,
  FlaskConical,
  Hash,
  Lightbulb,
  Play,
  Presentation,
  ShieldCheck,
  Sparkles,
  Table2,
  Wand2,
  X,
  XCircle,
} from 'lucide-react';
import { useLanguage } from '../../i18n/LanguageContext.tsx';
import {
  auditProofLines,
  buildPresentationDraftFromSubmission,
  createEmptyPresentationSlides,
  evaluateHypothesisSubmission,
  HYPOTHESIS_MISSIONS,
  PRESENTATION_SLIDE_META,
  type HypothesisEvaluationReport,
  type HypothesisMission,
  type PresentationSlideDraft,
} from '../../math/hypothesisLab.ts';
import type { GeniusSkillId } from '../../math/geniusEngine.ts';
import { computeLiveFormulaFit } from '../../math/liveDiscoveryFit.ts';
import { downloadDefenseDeckHtml } from '../../utils/exportDefenseDeck.ts';
import type { ArchivedHypothesisEntry } from '../../utils/researchArchiveStore.ts';
import { LiveFitPlot } from './LiveFitPlot.tsx';
import { ThinkingFlowVisualizer } from './ThinkingFlowVisualizer.tsx';

interface HypothesisProofLabProps {
  onRecordAttempt: (payload: {
    id: string;
    skill: GeniusSkillId;
    correct: boolean;
    confidencePct: number;
    usedHint: boolean;
    submittedValue: string;
    checksum: string;
  }) => { pLBefore: number; pLAfter: number; brierTerm: number };
  onArchiveSubmission?: (payload: {
    missionId: string;
    missionTitle: string;
    hypothesisText: string;
    formulaText: string;
    proofText: string;
    falsificationText: string;
    presentationTitle: string;
    slides: PresentationSlideDraft[];
    report: HypothesisEvaluationReport;
    confidencePct: number;
    brierTerm: number;
  }) => void;
  onOpenAiTeacher?: (prompt: string) => void;
  reloadRequest?: { entry: ArchivedHypothesisEntry; token: number } | null;
}

export const HypothesisProofLab: React.FC<HypothesisProofLabProps> = ({
  onRecordAttempt,
  onArchiveSubmission,
  onOpenAiTeacher,
  reloadRequest,
}) => {
  const { language, tr } = useLanguage();
  const [activeMissionId, setActiveMissionId] = useState<string>(HYPOTHESIS_MISSIONS[0].id);
  const [hypothesisText, setHypothesisText] = useState('');
  const [formulaText, setFormulaText] = useState('');
  const [proofText, setProofText] = useState('');
  const [falsificationText, setFalsificationText] = useState('');
  const [presentationTitle, setPresentationTitle] = useState('');
  const [presentationSlides, setPresentationSlides] = useState<PresentationSlideDraft[]>(() =>
    createEmptyPresentationSlides(language)
  );
  const [activeSlideIdx, setActiveSlideIdx] = useState(0);
  const [presentOpen, setPresentOpen] = useState(false);
  const [presentIdx, setPresentIdx] = useState(0);
  const [showSpeakerNoteInModal, setShowSpeakerNoteInModal] = useState(true);
  const [confidencePct, setConfidencePct] = useState(70);
  const [showHint, setShowHint] = useState(false);
  const [usedHint, setUsedHint] = useState(false);
  const [solvedIds, setSolvedIds] = useState<Record<string, boolean>>({});
  const [report, setReport] = useState<{
    data: HypothesisEvaluationReport;
    pLBefore: number;
    pLAfter: number;
    brierTerm: number;
  } | null>(null);

  const mission: HypothesisMission = useMemo(
    () => HYPOTHESIS_MISSIONS.find((m) => m.id === activeMissionId) ?? HYPOTHESIS_MISSIONS[0],
    [activeMissionId]
  );

  const loc = (obj: { ru: string; mn: string; en: string }) =>
    language === 'mn' ? obj.mn : language === 'en' ? obj.en : obj.ru;

  const liveFit = useMemo(
    () => computeLiveFormulaFit(mission, formulaText),
    [mission, formulaText]
  );

  const liveProofAudit = useMemo(
    () => (proofText.includes('=') ? auditProofLines(proofText, mission.unitOverrides) : []),
    [proofText, mission.unitOverrides]
  );

  useEffect(() => {
    if (!reloadRequest) return;
    const { entry } = reloadRequest;
    setActiveMissionId(entry.missionId);
    setHypothesisText(entry.hypothesisText);
    setFormulaText(entry.formulaText);
    setProofText(entry.proofText);
    setFalsificationText(entry.falsificationText);
    setPresentationTitle(entry.presentationTitle);
    setReport(null);
  }, [reloadRequest]);

  useEffect(() => {
    if (!presentOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setPresentOpen(false);
      else if (e.key === 'ArrowRight') {
        setPresentIdx((i) => Math.min(presentationSlides.length - 1, i + 1));
      } else if (e.key === 'ArrowLeft') {
        setPresentIdx((i) => Math.max(0, i - 1));
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [presentOpen, presentationSlides.length]);

  const selectMission = (id: string) => {
    setActiveMissionId(id);
    setHypothesisText('');
    setFormulaText('');
    setProofText('');
    setFalsificationText('');
    setPresentationTitle('');
    setPresentationSlides(createEmptyPresentationSlides(language));
    setActiveSlideIdx(0);
    setShowHint(false);
    setUsedHint(false);
    setReport(null);
  };

  const updateSlide = (
    idx: number,
    patch: Partial<Pick<PresentationSlideDraft, 'title' | 'bullets' | 'speakerNote'>>
  ) => {
    setPresentationSlides((prev) => prev.map((s, i) => (i === idx ? { ...s, ...patch } : s)));
  };

  const handleBuildDeckDraft = () => {
    const draft = buildPresentationDraftFromSubmission(
      mission,
      {
        hypothesisText,
        formulaText,
        proofText,
        falsificationText,
      },
      language
    );
    setPresentationTitle(draft.title);
    setPresentationSlides(draft.slides);
  };

  const handleDownloadDeck = () => {
    downloadDefenseDeckHtml({
      title: presentationTitle.trim() || loc(mission.title),
      subtitle: formulaText.trim() || undefined,
      checksum: report?.data.reproChecksum,
      slides: presentationSlides,
    });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const evalReport = evaluateHypothesisSubmission(
      mission,
      {
        hypothesisText,
        formulaText,
        proofText,
        falsificationText,
        presentationTitle,
        presentationSlides,
      },
      { requirePresentation: true }
    );

    const stats = onRecordAttempt({
      id: `hyp_${mission.id}`,
      skill: mission.skill,
      correct: evalReport.passed,
      confidencePct,
      usedHint,
      submittedValue: `${formulaText.trim() || 'no-formula'} | ${hypothesisText.trim().slice(0, 80)}`,
      checksum: evalReport.reproChecksum,
    });

    if (evalReport.passed) {
      setSolvedIds((prev) => ({ ...prev, [mission.id]: true }));
    }

    onArchiveSubmission?.({
      missionId: mission.id,
      missionTitle: loc(mission.title),
      hypothesisText,
      formulaText,
      proofText,
      falsificationText,
      presentationTitle,
      slides: presentationSlides,
      report: evalReport,
      confidencePct,
      brierTerm: stats.brierTerm,
    });

    setReport({
      data: evalReport,
      pLBefore: stats.pLBefore,
      pLAfter: stats.pLAfter,
      brierTerm: stats.brierTerm,
    });
  };

  const handleAskArchi = () => {
    if (!onOpenAiTeacher) return;
    const summaryLine = report ? `\nАвтопроверка CAS: ${report.data.summary} (${report.data.score}/100)` : '';
    const deckOutline = presentationSlides
      .map((s, i) => `  Слайд ${i + 1} (${s.title}): ${s.bullets.replace(/\n/g, ' ; ') || '—'}`)
      .join('\n');
    onOpenAiTeacher(
      tr(
        `Сократический разбор моего исследования («${loc(mission.title)}»):\n1) Гипотеза: ${hypothesisText || '—'}\n2) Формула: ${formulaText || '—'}\n3) Доказательство:\n${proofText || '—'}\n4) Критерий опровержения: ${falsificationText || '—'}\n5) Презентация «${presentationTitle || '—'}»:\n${deckOutline}${summaryLine}\nЗадай 3 жёстких вопроса жюри, найди слабые допущения и помоги улучшить защиту без готового ответа.`,
        `Миний судалгаа ба презентацийг («${loc(mission.title)}») шүүгчийн нүдээр Сократын аргаар шалгана уу:\nТаамаг: ${hypothesisText || '—'}\nТомьёо: ${formulaText || '—'}\nБаталгаа: ${proofText || '—'}\nНяцаах туршилт: ${falsificationText || '—'}\nПрезентаци: ${presentationTitle || '—'}\n${deckOutline}${summaryLine}`,
        `Socratic jury critique of my full research submission ("${loc(mission.title)}"):\n1) Hypothesis: ${hypothesisText || '—'}\n2) Formula: ${formulaText || '—'}\n3) Proof:\n${proofText || '—'}\n4) Falsification: ${falsificationText || '—'}\n5) Presentation "${presentationTitle || '—'}":\n${deckOutline}${summaryLine}\nAsk 3 tough jury questions, expose weak assumptions, and guide improvements without giving away the answer.`
      )
    );
  };

  const currentSlide = presentationSlides[activeSlideIdx] ?? presentationSlides[0];
  const currentSlideMeta = PRESENTATION_SLIDE_META[activeSlideIdx] ?? PRESENTATION_SLIDE_META[0];
  const modalSlide = presentationSlides[presentIdx] ?? presentationSlides[0];
  const filledSlideCount = presentationSlides.filter(
    (s) => s.title.trim().length >= 3 && s.bullets.trim().length >= 8
  ).length;

  return (
    <div className="space-y-4">
      {/* Mission Selector Pills */}
      <div className="flex flex-wrap gap-1.5">
        {HYPOTHESIS_MISSIONS.map((m) => {
          const active = m.id === mission.id;
          const solved = Boolean(solvedIds[m.id]);
          const badge =
            m.mode === 'free'
              ? tr('Свободный', 'Чөлөөт', 'Free')
              : m.mode === 'induction_math'
              ? tr('Индукция', 'Индукц', 'Induction')
              : tr('Открытие', 'Нээлт', 'Discovery');
          return (
            <button
              key={m.id}
              type="button"
              onClick={() => selectMission(m.id)}
              className={`px-2.5 py-1 rounded-lg border text-[11px] font-mono flex items-center gap-1.5 transition-colors cursor-pointer ${
                active
                  ? 'border-indigo-500 bg-indigo-500/10 text-indigo-700 dark:text-indigo-300 font-semibold'
                  : solved
                  ? 'border-emerald-500/40 bg-emerald-500/5 text-emerald-700 dark:text-emerald-300'
                  : 'border-[#CBD5E1] dark:border-[#262A33] bg-[#F8FAFC] dark:bg-[#0B0C0E] text-[#475569] dark:text-[#B8B3A8]'
              }`}
            >
              {solved && <CheckCircle2 className="w-3 h-3" />}
              <span>{badge}</span>
              <span className="opacity-75 truncate max-w-[140px]">{loc(m.title)}</span>
              <span className="opacity-50">L{m.difficulty}</span>
            </button>
          );
        })}
      </div>

      {/* Authoring Card */}
      <form
        onSubmit={handleSubmit}
        className="p-4 sm:p-5 rounded-xl border border-[#E2E8F0] dark:border-[#262A33] bg-[#F8FAFC] dark:bg-[#0B0C0E] space-y-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <FlaskConical className="w-4 h-4 text-indigo-500" />
            <h4 className="text-sm font-semibold text-[#0F172A] dark:text-[#F4F1EA]">
              {loc(mission.title)}
            </h4>
          </div>
          <span className="text-[10px] font-mono px-2 py-0.5 rounded border border-[#CBD5E1] dark:border-[#262A33] text-[#475569] dark:text-[#94A3B8] uppercase">
            {tr('ГИПОТЕЗА + ФОРМУЛА + ДОКАЗАТЕЛЬСТВО + ПРЕЗЕНТАЦИЯ', 'ТААМАГ + ТОМЬЁО + БАТАЛГАА + ПРЕЗЕНТАЦИ', 'HYPOTHESIS + FORMULA + PROOF + DECK')}
          </span>
        </div>

        <p className="text-xs sm:text-sm text-[#334155] dark:text-[#D1CDC4] leading-relaxed">
          {loc(mission.phenomenon)}
        </p>
        <p className="text-xs text-[#475569] dark:text-[#94A3B8] leading-relaxed">
          {loc(mission.challengePrompt)}
        </p>

        {/* Experimental Data Table (visible rows only — holdouts stay hidden!) */}
        {mission.visibleData && mission.inputLabels && mission.outputSymbol && (
          <div className="rounded-xl border border-[#CBD5E1] dark:border-[#262A33] bg-white dark:bg-[#121418] overflow-hidden">
            <div className="px-3 py-2 border-b border-[#E2E8F0] dark:border-[#262A33] flex items-center justify-between text-[11px] font-mono text-[#475569] dark:text-[#94A3B8]">
              <span className="flex items-center gap-1.5">
                <Table2 className="w-3.5 h-3.5 text-indigo-500" />
                {tr('Таблица наблюдений (скрытые holdout-точки проверятся после отправки)', 'Хэмжилтийн хүснэгт (нууц цэгүүд шалгагдана)', 'Observation Table (hidden holdouts tested on submit)')}
              </span>
              <span>n = {mission.visibleData.length}</span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-xs font-mono">
                <thead className="bg-[#F8FAFC] dark:bg-[#0B0C0E] text-[#64748B]">
                  <tr>
                    {mission.inputLabels.map((inp) => (
                      <th key={inp.symbol} className="px-3 py-1.5 text-left font-medium">
                        {inp.symbol} {inp.unit ? `[${inp.unit}]` : ''} · {loc(inp.label)}
                      </th>
                    ))}
                    <th className="px-3 py-1.5 text-left font-semibold text-indigo-600 dark:text-indigo-400">
                      {mission.outputSymbol} {mission.outputUnit ? `[${mission.outputUnit}]` : ''}
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2E8F0] dark:divide-[#262A33] text-[#0F172A] dark:text-[#F4F1EA]">
                  {mission.visibleData.map((row, idx) => (
                    <tr key={idx}>
                      {mission.inputLabels!.map((inp) => (
                        <td key={inp.symbol} className="px-3 py-1.5 tabular-nums">
                          {row.inputs[inp.symbol]}
                        </td>
                      ))}
                      <td className="px-3 py-1.5 font-semibold tabular-nums">{row.output}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* 1. Own Hypothesis */}
        <div className="space-y-1">
          <label className="block text-[11px] font-mono uppercase tracking-wider text-[#475569] dark:text-[#94A3B8]">
            {tr('1. Твоя гипотеза (что и как зависит)', '1. Өөрийн таамаг', '1. Your Hypothesis (testable claim)')}
          </label>
          <textarea
            value={hypothesisText}
            onChange={(e) => setHypothesisText(e.target.value)}
            rows={2}
            placeholder={loc(mission.hypothesisPlaceholder)}
            className="w-full px-3.5 py-2 rounded-xl border border-[#CBD5E1] dark:border-[#262A33] bg-white dark:bg-[#121418] text-xs sm:text-sm text-[#0F172A] dark:text-[#F4F1EA] focus:outline-none focus:ring-2 focus:ring-indigo-500/40 resize-y"
          />
        </div>

        {/* 2. Own Formula + Live Parity Plot */}
        <div className="space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label className="block text-[11px] font-mono uppercase tracking-wider text-[#475569] dark:text-[#94A3B8]">
              {tr('2. Твоя формула (живой расчёт R², СИ и графика)', '2. Өөрийн томьёо (шууд R², СИ)', '2. Your Formula (live R², SI & parity plot)')}
            </label>
            <div className="flex flex-wrap gap-1">
              {['sqrt(', '^2', 'pi', 'exp(', 'sin('].map((chip) => (
                <button
                  key={chip}
                  type="button"
                  onClick={() => setFormulaText((prev) => `${prev}${chip}`)}
                  className="px-1.5 py-0.5 rounded border border-[#CBD5E1] dark:border-[#262A33] bg-white dark:bg-[#121418] text-[10px] font-mono text-[#475569] dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-[#F4F1EA] cursor-pointer"
                >
                  {chip}
                </button>
              ))}
            </div>
          </div>
          <input
            value={formulaText}
            onChange={(e) => setFormulaText(e.target.value)}
            placeholder={mission.formulaPlaceholder}
            className="w-full px-3.5 py-2.5 rounded-xl border border-[#CBD5E1] dark:border-[#262A33] bg-white dark:bg-[#121418] text-sm font-mono text-[#0F172A] dark:text-[#F4F1EA] focus:outline-none focus:ring-2 focus:ring-indigo-500/40"
          />
          {liveFit && <LiveFitPlot fit={liveFit} outputSymbol={mission.outputSymbol} />}
        </div>

        {/* 3. Step-by-step Proof + Live CAS Equation Audit */}
        <div className="space-y-1.5">
          <label className="block text-[11px] font-mono uppercase tracking-wider text-[#475569] dark:text-[#94A3B8]">
            {tr('3. Твоё доказательство / вывод (каждое "=" проверяется на лету)', '3. Баталгаа / гаргалгаа (шууд CAS)', '3. Your Proof / Derivation (live CAS audit)')}
          </label>
          <textarea
            value={proofText}
            onChange={(e) => setProofText(e.target.value)}
            rows={4}
            placeholder={loc(mission.proofPlaceholder)}
            className="w-full px-3.5 py-2 rounded-xl border border-[#CBD5E1] dark:border-[#262A33] bg-white dark:bg-[#121418] text-xs font-mono text-[#0F172A] dark:text-[#F4F1EA] focus:outline-none focus:ring-2 focus:ring-indigo-500/40 resize-y"
          />
          {liveProofAudit.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {liveProofAudit.map((pl, i) => (
                <span
                  key={i}
                  className={`px-2 py-0.5 rounded border text-[10px] font-mono inline-flex items-center gap-1 ${
                    pl.pass
                      ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
                      : 'border-rose-500/40 bg-rose-500/10 text-rose-700 dark:text-rose-300'
                  }`}
                >
                  {pl.pass ? <CheckCircle2 className="w-2.5 h-2.5" /> : <XCircle className="w-2.5 h-2.5" />}
                  <span>L{pl.lineNumber}: {pl.extractedEquation}</span>
                </span>
              ))}
            </div>
          )}
        </div>

        {/* 4. Falsification Test / Limit */}
        <div className="space-y-1">
          <label className="block text-[11px] font-mono uppercase tracking-wider text-[#475569] dark:text-[#94A3B8]">
            {tr('4. Как опровергнуть гипотезу / границы модели (Поппер)', '4. Няцаах туршилт / хязгаар', '4. Falsification Test / Boundary Limit (Popper)')}
          </label>
          <textarea
            value={falsificationText}
            onChange={(e) => setFalsificationText(e.target.value)}
            rows={2}
            placeholder={loc(mission.falsificationPlaceholder)}
            className="w-full px-3.5 py-2 rounded-xl border border-[#CBD5E1] dark:border-[#262A33] bg-white dark:bg-[#121418] text-xs sm:text-sm text-[#0F172A] dark:text-[#F4F1EA] focus:outline-none focus:ring-2 focus:ring-indigo-500/40 resize-y"
          />
        </div>

        {/* 5. Jury Defense Presentation (5 Slides) */}
        <div className="p-3.5 rounded-xl border border-indigo-500/30 bg-white dark:bg-[#121418] space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs font-semibold text-[#0F172A] dark:text-[#F4F1EA]">
              <Presentation className="w-4 h-4 text-indigo-500" />
              <span>
                {tr('5. Презентация для защиты перед жюри', '5. Хамгаалалтын презентаци', '5. Jury Defense Presentation')}{' '}
                <span className="font-mono text-[11px] text-[#64748B]">({filledSlideCount}/5)</span>
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={handleBuildDeckDraft}
                className="px-2.5 py-1 rounded-lg border border-indigo-500/40 bg-indigo-500/10 text-[11px] font-medium text-indigo-700 dark:text-indigo-300 flex items-center gap-1 cursor-pointer hover:bg-indigo-500/15"
              >
                <Wand2 className="w-3 h-3" />
                <span>{tr('Собрать из моих ответов', 'Хариултаас угсрах', 'Build from my answers')}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setPresentIdx(0);
                  setPresentOpen(true);
                }}
                className="px-2.5 py-1 rounded-lg border border-[#CBD5E1] dark:border-[#262A33] text-[11px] font-medium text-[#0F172A] dark:text-[#F4F1EA] flex items-center gap-1 cursor-pointer"
              >
                <Play className="w-3 h-3" />
                <span>{tr('Показ', 'Үзэх', 'Present')}</span>
              </button>
              <button
                type="button"
                onClick={handleDownloadDeck}
                className="px-2.5 py-1 rounded-lg border border-[#CBD5E1] dark:border-[#262A33] text-[11px] font-medium text-[#0F172A] dark:text-[#F4F1EA] flex items-center gap-1 cursor-pointer"
              >
                <Download className="w-3 h-3" />
                <span>HTML</span>
              </button>
            </div>
          </div>

          <input
            value={presentationTitle}
            onChange={(e) => setPresentationTitle(e.target.value)}
            placeholder={tr('Название презентации (например: Закон скорости падения в вакууме)', 'Презентацийн гарчиг', 'Presentation title')}
            className="w-full px-3 py-2 rounded-lg border border-[#CBD5E1] dark:border-[#262A33] bg-[#F8FAFC] dark:bg-[#0B0C0E] text-xs sm:text-sm text-[#0F172A] dark:text-[#F4F1EA] focus:outline-none focus:ring-2 focus:ring-indigo-500/40"
          />

          {/* 5 Slide Selector Tabs */}
          <div className="flex flex-wrap gap-1">
            {PRESENTATION_SLIDE_META.map((meta, idx) => {
              const s = presentationSlides[idx];
              const done = Boolean(s && s.title.trim().length >= 3 && s.bullets.trim().length >= 8);
              const active = idx === activeSlideIdx;
              return (
                <button
                  key={meta.id}
                  type="button"
                  onClick={() => setActiveSlideIdx(idx)}
                  className={`px-2 py-1 rounded-lg border text-[10px] font-mono flex items-center gap-1 cursor-pointer ${
                    active
                      ? 'border-indigo-500 bg-indigo-500/10 text-indigo-700 dark:text-indigo-300 font-semibold'
                      : done
                      ? 'border-emerald-500/40 bg-emerald-500/5 text-emerald-700 dark:text-emerald-300'
                      : 'border-[#CBD5E1] dark:border-[#262A33] text-[#64748B]'
                  }`}
                >
                  {done && <CheckCircle2 className="w-2.5 h-2.5" />}
                  <span>{idx + 1}. {meta.id.toUpperCase()}</span>
                </button>
              );
            })}
          </div>

          {/* Current Slide Editor */}
          {currentSlide && (
            <div className="space-y-2 p-3 rounded-lg border border-[#E2E8F0] dark:border-[#262A33] bg-[#F8FAFC] dark:bg-[#0B0C0E]">
              <div className="text-[10px] font-mono text-[#64748B]">
                {loc(currentSlideMeta.label)} — {loc(currentSlideMeta.prompt)}
              </div>
              <input
                value={currentSlide.title}
                onChange={(e) => updateSlide(activeSlideIdx, { title: e.target.value })}
                placeholder={loc(currentSlideMeta.defaultTitle)}
                className="w-full px-3 py-1.5 rounded-lg border border-[#CBD5E1] dark:border-[#262A33] bg-white dark:bg-[#121418] text-xs font-semibold text-[#0F172A] dark:text-[#F4F1EA]"
              />
              <textarea
                value={currentSlide.bullets}
                onChange={(e) => updateSlide(activeSlideIdx, { bullets: e.target.value })}
                rows={3}
                placeholder={tr('Тезисы и формулы слайда (каждое "=" также проверит CAS)...', 'Слайдын гол санаа ба томьёонууд...', 'Slide bullets & equations (every "=" audited by CAS)...')}
                className="w-full px-3 py-1.5 rounded-lg border border-[#CBD5E1] dark:border-[#262A33] bg-white dark:bg-[#121418] text-xs font-mono text-[#0F172A] dark:text-[#F4F1EA] resize-y"
              />
              <input
                value={currentSlide.speakerNote}
                onChange={(e) => updateSlide(activeSlideIdx, { speakerNote: e.target.value })}
                placeholder={tr('Заметка докладчика (что сказать жюри на этом слайде)...', 'Шүүгчид хэлэх тайлбар...', 'Speaker note (what to say to the jury)...')}
                className="w-full px-3 py-1.5 rounded-lg border border-[#CBD5E1] dark:border-[#262A33] bg-white dark:bg-[#121418] text-xs text-[#475569] dark:text-[#CBD5E1]"
              />
            </div>
          )}
        </div>

        {/* Confidence slider */}
        <div className="p-3 rounded-xl border border-[#E2E8F0] dark:border-[#262A33] bg-white dark:bg-[#121418] space-y-1.5">
          <div className="flex items-center justify-between text-[11px] font-mono">
            <span className="text-[#475569] dark:text-[#94A3B8]">
              {tr('Твоя уверенность в работе ДО проверки (Brier)', 'Шалгахын өмнөх итгэл (Brier)', 'Pre-check confidence in your submission (Brier)')}
            </span>
            <span className="font-semibold tabular-nums text-indigo-600 dark:text-indigo-400">
              {confidencePct}%
            </span>
          </div>
          <input
            type="range"
            min={50}
            max={100}
            step={5}
            value={confidencePct}
            onChange={(e) => setConfidencePct(Number(e.target.value))}
            className="w-full accent-indigo-600 cursor-pointer"
          />
        </div>

        {showHint && (
          <div className="p-3 rounded-xl border border-amber-500/40 bg-amber-500/10 text-xs text-amber-800 dark:text-amber-200">
            <strong className="font-semibold">{tr('Подсказка: ', 'Санамж: ', 'Hint: ')}</strong>
            {loc(mission.hint)}
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setShowHint(true);
                setUsedHint(true);
              }}
              className="px-3 py-1.5 rounded-lg border border-[#CBD5E1] dark:border-[#262A33] bg-white dark:bg-[#121418] text-xs text-[#334155] dark:text-[#CBD5E1] flex items-center gap-1.5 cursor-pointer"
            >
              <Lightbulb className="w-3.5 h-3.5 text-amber-500" />
              <span>{tr('Подсказка', 'Санамж', 'Hint')}</span>
            </button>
            {onOpenAiTeacher && (
              <button
                type="button"
                onClick={handleAskArchi}
                className="px-3 py-1.5 rounded-lg border border-[#CBD5E1] dark:border-[#262A33] bg-white dark:bg-[#121418] text-xs text-[#334155] dark:text-[#CBD5E1] flex items-center gap-1.5 cursor-pointer"
              >
                <Sparkles className="w-3.5 h-3.5 text-indigo-500" />
                <span>{tr('Защита с Archi (жюри)', 'Archi-тай хамгаалах', 'Defend to Archi (Jury)')}</span>
              </button>
            )}
          </div>

          <button
            type="submit"
            className="px-4 py-2 rounded-xl bg-[#0F172A] dark:bg-[#F4F1EA] text-white dark:text-[#0B0C0E] text-xs font-semibold flex items-center gap-1.5 cursor-pointer hover:opacity-90"
          >
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>{tr('Проверить всё (гипотеза + формула + вывод + слайды)', 'Бүгдийг шалгах', 'Verify All 4 Pillars')}</span>
          </button>
        </div>
      </form>

      {/* Deterministic Verification Report */}
      {report && report.data.missionId === mission.id && (
        <div
          className={`p-4 rounded-xl border space-y-3 text-xs ${
            report.data.passed
              ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-950 dark:text-emerald-100'
              : 'border-rose-500/40 bg-rose-500/10 text-rose-950 dark:text-rose-100'
          }`}
        >
          <div className="flex flex-wrap items-center justify-between gap-2 font-mono">
            <div className="flex items-center gap-1.5 font-semibold">
              {report.data.passed ? <CheckCircle2 className="w-4 h-4" /> : <XCircle className="w-4 h-4" />}
              <span>
                {report.data.passed
                  ? tr('Защита пройдена! Все 4 части подтверждены.', 'Бүх 4 хэсэг баталгаажлаа!', 'Defense Passed! All 4 Pillars Verified.')
                  : tr('Нужна доработка', 'Сайжруулах шаардлагатай', 'Needs Revision')}{' '}
                ({report.data.score}/100)
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-3 text-[11px]">
              <span>
                BKT: {Math.round(report.pLBefore * 100)}% → <strong>{Math.round(report.pLAfter * 100)}%</strong>
              </span>
              <span>
                Brier: <strong>{report.brierTerm.toFixed(3)}</strong>
              </span>
              <span className="flex items-center gap-0.5">
                <Hash className="w-3 h-3" />
                {report.data.reproChecksum}
              </span>
            </div>
          </div>

          <ThinkingFlowVisualizer
            gates={report.data.criteria.map((c) => ({ id: c.id, passed: c.passed, detail: c.detail }))}
            score={report.data.score}
            checksum={report.data.reproChecksum}
          />

          <div className="space-y-1.5">
            {report.data.criteria.map((c) => (
              <div
                key={c.id}
                className="flex items-start gap-2 p-2 rounded-lg bg-white/70 dark:bg-[#0B0C0E]/60 border border-current/15"
              >
                {c.passed ? (
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                ) : (
                  <XCircle className="w-3.5 h-3.5 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" />
                )}
                <div className="min-w-0">
                  <div className="font-semibold text-[11px]">{loc(c.label)}</div>
                  <div className="font-mono text-[10px] opacity-85 break-words">{c.detail}</div>
                </div>
              </div>
            ))}
          </div>

          {report.data.proofLineChecks.length > 0 && (
            <div className="space-y-1 pt-2 border-t border-current/15">
              <div className="text-[11px] font-semibold">
                {tr('Проверка равенств внутри твоего доказательства:', 'Баталгааны доторх тэгшитгэлийн шалгалт:', 'Inline Proof Equation Audit:')}
              </div>
              {report.data.proofLineChecks.map((pl, idx) => (
                <div
                  key={idx}
                  className={`px-2.5 py-1.5 rounded-lg font-mono text-[10px] border ${
                    pl.pass
                      ? 'border-emerald-500/40 bg-emerald-500/10'
                      : 'border-rose-500/50 bg-rose-500/15'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span>
                      L{pl.lineNumber}: <strong>{pl.extractedEquation}</strong>
                    </span>
                    <span>
                      {pl.pass ? 'OK' : 'COUNTEREXAMPLE'} · {pl.certificate.reproChecksum}
                    </span>
                  </div>
                  <div className="opacity-85 mt-0.5">
                    {pl.certificate.steps[pl.certificate.steps.length - 1]}
                  </div>
                </div>
              ))}
            </div>
          )}

          {report.data.rowResults.length > 0 && (
            <div className="pt-2 border-t border-current/15 overflow-x-auto">
              <div className="text-[11px] font-semibold mb-1">
                {tr('Проверка формулы на опытах и скрытых holdout-точках:', 'Өгөгдөл ба нууц holdout цэгүүдийн шалгалт:', 'Fit on Observations & Hidden Holdouts:')}
              </div>
              <table className="w-full text-[10px] font-mono bg-white/70 dark:bg-[#0B0C0E]/60 rounded-lg overflow-hidden">
                <thead className="border-b border-current/15 opacity-75">
                  <tr>
                    <th className="px-2 py-1 text-left">{tr('Тип', 'Төрөл', 'Split')}</th>
                    <th className="px-2 py-1 text-left">{tr('Вход', 'Оролт', 'Inputs')}</th>
                    <th className="px-2 py-1 text-right">{tr('Факт', 'Бодит', 'Expected')}</th>
                    <th className="px-2 py-1 text-right">{tr('Твоя формула', 'Томьёо', 'Predicted')}</th>
                    <th className="px-2 py-1 text-right">{tr('Статус', 'Төлөв', 'Pass')}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-current/10">
                  {report.data.rowResults.map((r, i) => (
                    <tr key={i}>
                      <td className="px-2 py-1">
                        {r.isHoldout ? tr('HOLDOUT', 'НУУЦ', 'HOLDOUT') : tr('Опыт', 'Туршилт', 'Train')}
                      </td>
                      <td className="px-2 py-1">
                        {Object.entries(r.inputs)
                          .map(([k, v]) => `${k}=${v}`)
                          .join(', ')}
                      </td>
                      <td className="px-2 py-1 text-right tabular-nums">{r.expected}</td>
                      <td className="px-2 py-1 text-right tabular-nums">
                        {r.predicted !== null ? r.predicted.toFixed(3) : 'err'}
                      </td>
                      <td className="px-2 py-1 text-right font-semibold">
                        {r.pass ? 'PASS' : 'FAIL'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          <p className="text-[11px] opacity-85 pt-1 border-t border-current/15">
            {loc(mission.revealNote)}
          </p>
        </div>
      )}

      {/* Fullscreen Slide Presentation Preview Modal */}
      {presentOpen && modalSlide && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-[#07080B]/95 flex flex-col text-[#F4F1EA]"
        >
          <div className="px-5 py-3 border-b border-[#262A33] flex items-center justify-between text-xs font-mono text-[#94A3B8]">
            <span className="truncate">
              {presentationTitle.trim() || loc(mission.title)}
              {report?.data.reproChecksum ? ` · ${report.data.reproChecksum}` : ''}
            </span>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setShowSpeakerNoteInModal((v) => !v)}
                className="px-2.5 py-1 rounded-lg border border-[#262A33] hover:text-white cursor-pointer"
              >
                {showSpeakerNoteInModal
                  ? tr('Скрыть заметки', 'Тайлбар нуух', 'Hide notes')
                  : tr('Показать заметки', 'Тайлбар харах', 'Show notes')}
              </button>
              <button
                type="button"
                onClick={handleDownloadDeck}
                className="px-2.5 py-1 rounded-lg border border-[#262A33] hover:text-white flex items-center gap-1 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span>HTML</span>
              </button>
              <button
                type="button"
                onClick={() => setPresentOpen(false)}
                className="p-1.5 rounded-lg border border-[#262A33] hover:text-white cursor-pointer"
                aria-label="Close presentation"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="flex-1 flex items-center justify-center p-4 sm:p-8 overflow-auto">
            <div className="w-full max-w-4xl aspect-video rounded-2xl border border-[#2C3340] bg-[#121418] p-6 sm:p-12 flex flex-col justify-between">
              <div className="space-y-4 overflow-auto">
                <div className="text-xs font-mono tracking-widest uppercase text-indigo-400">
                  {tr('Слайд', 'Слайд', 'Slide')} {presentIdx + 1} / {presentationSlides.length} · {modalSlide.id.toUpperCase()}
                </div>
                <h2 className="text-2xl sm:text-4xl font-semibold tracking-tight leading-tight">
                  {modalSlide.title || '—'}
                </h2>
                <ul className="space-y-2 text-sm sm:text-xl text-[#E2E8F0] list-disc pl-6 whitespace-pre-wrap leading-relaxed font-mono">
                  {(modalSlide.bullets || '')
                    .split(/\r?\n/)
                    .map((line) => line.trim())
                    .filter(Boolean)
                    .map((line, i) => (
                      <li key={i}>{line}</li>
                    ))}
                </ul>
              </div>
              {showSpeakerNoteInModal && modalSlide.speakerNote.trim() && (
                <div className="mt-4 p-3 rounded-xl border border-[#262A33] bg-[#0B0C0E] text-xs text-[#94A3B8]">
                  <strong className="text-[#E2E8F0]">{tr('Заметка докладчика: ', 'Тайлбар: ', 'Speaker note: ')}</strong>
                  {modalSlide.speakerNote}
                </div>
              )}
            </div>
          </div>

          <div className="px-5 py-3 border-t border-[#262A33] flex items-center justify-between">
            <button
              type="button"
              disabled={presentIdx === 0}
              onClick={() => setPresentIdx((i) => Math.max(0, i - 1))}
              className="px-4 py-2 rounded-xl border border-[#262A33] text-xs font-semibold flex items-center gap-1 disabled:opacity-35 cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
              <span>{tr('Назад', 'Өмнөх', 'Prev')}</span>
            </button>
            <span className="font-mono text-xs text-[#94A3B8]">
              {presentIdx + 1} / {presentationSlides.length}
            </span>
            <button
              type="button"
              disabled={presentIdx >= presentationSlides.length - 1}
              onClick={() => setPresentIdx((i) => Math.min(presentationSlides.length - 1, i + 1))}
              className="px-4 py-2 rounded-xl bg-[#F4F1EA] text-[#0B0C0E] text-xs font-semibold flex items-center gap-1 disabled:opacity-35 cursor-pointer"
            >
              <span>{tr('Далее', 'Дараах', 'Next')}</span>
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
