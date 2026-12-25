import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  Brain,
  CheckCircle2,
  Compass,
  Download,
  FlaskConical,
  Hash,
  Lightbulb,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Target,
  Trash2,
  XCircle,
} from 'lucide-react';
import { useLanguage } from '../../i18n/LanguageContext.tsx';
import {
  computeCalibrationMetrics,
  createInitialGeniusState,
  evaluateFormulaChallenge,
  GENIUS_CHALLENGES,
  GENIUS_SKILL_ORDER,
  GENIUS_SKILLS_META,
  loadGeniusState,
  recordGeniusAttempt,
  saveGeniusState,
  selectOptimalNextChallenge,
  type GeniusChallenge,
  type GeniusForgeState,
} from '../../math/geniusEngine.ts';
import type { VerificationCertificate } from '../../math/casVerifier.ts';
import { HypothesisProofLab } from './HypothesisProofLab.tsx';
import {
  appendArchivedHypothesis,
  downloadIntelligenceReportHtml,
  loadResearchArchive,
  removeArchivedHypothesis,
  saveResearchArchive,
  type ArchivedHypothesisEntry,
} from '../../utils/researchArchiveStore.ts';

interface GeniusForgePanelProps {
  onOpenAiTeacher?: (prompt: string) => void;
}

interface LastFeedback {
  challengeId: string;
  correct: boolean;
  confidencePct: number;
  brierTerm: number;
  pLBefore: number;
  pLAfter: number;
  message: string;
  checksum?: string;
  cert?: VerificationCertificate;
}

export const GeniusForgePanel: React.FC<GeniusForgePanelProps> = ({ onOpenAiTeacher }) => {
  const { language, tr } = useLanguage();
  const [state, setState] = useState<GeniusForgeState>(() => loadGeniusState());
  const [activeId, setActiveId] = useState<string>(
    () => selectOptimalNextChallenge(loadGeniusState()).id
  );
  const [formulaInput, setFormulaInput] = useState('');
  const [selectedOptionId, setSelectedOptionId] = useState<string>('');
  const [confidencePct, setConfidencePct] = useState(75);
  const [usedHint, setUsedHint] = useState(false);
  const [showHint, setShowHint] = useState(false);
  const [studioMode, setStudioMode] = useState<'hypothesis' | 'drills'>('hypothesis');
  const [archive, setArchive] = useState<ArchivedHypothesisEntry[]>(() => loadResearchArchive());
  const [reloadRequest, setReloadRequest] = useState<{
    entry: ArchivedHypothesisEntry;
    token: number;
  } | null>(null);
  const [lastFeedback, setLastFeedback] = useState<LastFeedback | null>(null);

  const challenge: GeniusChallenge = useMemo(
    () => GENIUS_CHALLENGES.find((c) => c.id === activeId) ?? GENIUS_CHALLENGES[0],
    [activeId]
  );

  const calibration = useMemo(() => computeCalibrationMetrics(state.attempts), [state.attempts]);
  const avgMasteryPct = useMemo(() => {
    const sum = GENIUS_SKILL_ORDER.reduce((acc, id) => acc + (state.skills[id]?.pL ?? 0.2), 0);
    return Math.round((sum / GENIUS_SKILL_ORDER.length) * 100);
  }, [state.skills]);

  const loc = (obj: { ru: string; mn: string; en: string }) =>
    language === 'mn' ? obj.mn : language === 'en' ? obj.en : obj.ru;

  const selectChallenge = (id: string) => {
    setActiveId(id);
    setFormulaInput('');
    setSelectedOptionId('');
    setUsedHint(false);
    setShowHint(false);
    setLastFeedback(null);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const prevPL = state.skills[challenge.skill]?.pL ?? 0.2;
    let correct: boolean;
    let message: string;
    let submittedValue: string;
    let checksum: string | undefined;
    let cert: VerificationCertificate | undefined;

    if (challenge.kind === 'formula') {
      if (!formulaInput.trim()) return;
      const evalRes = evaluateFormulaChallenge(challenge, formulaInput);
      correct = evalRes.correct;
      cert = evalRes.certificate;
      checksum = evalRes.certificate.reproChecksum;
      submittedValue = formulaInput.trim();
      message = evalRes.feedback;
    } else {
      const opt = challenge.options.find((o) => o.id === selectedOptionId);
      if (!opt) return;
      correct = opt.isCorrect;
      submittedValue = loc(opt.label);
      message = loc(opt.trapDiagnosis);
    }

    const nextState = recordGeniusAttempt(state, {
      challenge,
      correct,
      confidencePct,
      usedHint,
      submittedValue,
      checksum,
    });
    const latestAttempt = nextState.attempts[0];
    setState(nextState);
    saveGeniusState(nextState);
    setLastFeedback({
      challengeId: challenge.id,
      correct,
      confidencePct,
      brierTerm: latestAttempt?.brierTerm ?? 0,
      pLBefore: prevPL,
      pLAfter: latestAttempt?.pLAfter ?? prevPL,
      message,
      checksum,
      cert,
    });
  };

  const handleNextOptimal = () => {
    const next = selectOptimalNextChallenge(state, challenge.id);
    selectChallenge(next.id);
  };

  const handleResetProgress = () => {
    const fresh = createInitialGeniusState();
    setState(fresh);
    saveGeniusState(fresh);
    setLastFeedback(null);
  };

  const handleRecordHypothesisAttempt = (payload: {
    id: string;
    skill: GeniusChallenge['skill'];
    correct: boolean;
    confidencePct: number;
    usedHint: boolean;
    submittedValue: string;
    checksum: string;
  }) => {
    const prevPL = state.skills[payload.skill]?.pL ?? 0.2;
    const pseudoChallenge: GeniusChallenge = {
      id: payload.id,
      kind: 'formula',
      verifyMode: 'equivalence',
      skill: payload.skill,
      difficulty: 3,
      domain: 'systems',
      title: { ru: payload.id, mn: payload.id, en: payload.id },
      prompt: { ru: '', mn: '', en: '' },
      firstPrinciplesHint: { ru: '', mn: '', en: '' },
      explanation: { ru: '', mn: '', en: '' },
      modelLimitNote: { ru: '', mn: '', en: '' },
      placeholder: '',
      exampleAnswer: '',
    };
    const nextState = recordGeniusAttempt(state, {
      challenge: pseudoChallenge,
      correct: payload.correct,
      confidencePct: payload.confidencePct,
      usedHint: payload.usedHint,
      submittedValue: payload.submittedValue,
      checksum: payload.checksum,
    });
    const latest = nextState.attempts[0];
    setState(nextState);
    saveGeniusState(nextState);
    return {
      pLBefore: prevPL,
      pLAfter: latest?.pLAfter ?? prevPL,
      brierTerm: latest?.brierTerm ?? 0,
    };
  };

  const handleArchiveSubmission = (
    payload: Omit<Parameters<typeof appendArchivedHypothesis>[1], 'lang'>
  ) => {
    const next = appendArchivedHypothesis(archive, { ...payload, lang: language });
    setArchive(next);
    saveResearchArchive(next);
  };

  const handleDeleteArchive = (id: string) => {
    const next = removeArchivedHypothesis(archive, id);
    setArchive(next);
    saveResearchArchive(next);
  };

  const handleExportReport = () => {
    downloadIntelligenceReportHtml({
      geniusState: state,
      archive,
      lang: language,
    });
  };

  const handleAskArchi = () => {
    if (!onOpenAiTeacher) return;
    onOpenAiTeacher(
      tr(
        `Режим наставника (Human First, Сократ): я решаю задачу «${loc(challenge.title)}». Условие: ${loc(challenge.prompt)}. Помоги мне вывести решение из первых принципов без готового ответа и проверь границы применимости модели.`,
        `Багшийн горим (Сократ): «${loc(challenge.title)}» бодлогыг анхдагч зарчмаар гаргахад чиглүүлж өгнө үү.`,
        `Mentor mode (Human First, Socratic): I am solving "${loc(challenge.title)}". Guide me from first principles without giving away the answer, and test the model's limits.`
      )
    );
  };

  const calibrationLabel = (() => {
    switch (calibration.status) {
      case 'well_calibrated':
        return {
          text: tr('Хорошая калибровка', 'Сайн калибровка', 'Well calibrated'),
          cls: 'text-emerald-700 dark:text-emerald-300 border-emerald-500/40 bg-emerald-500/10',
        };
      case 'overconfident':
        return {
          text: tr('Завышенная уверенность', 'Хэт их итгэл', 'Overconfident'),
          cls: 'text-amber-700 dark:text-amber-300 border-amber-500/40 bg-amber-500/10',
        };
      case 'underconfident':
        return {
          text: tr('Заниженная уверенность', 'Дутуу үнэлэлт', 'Underconfident'),
          cls: 'text-sky-700 dark:text-sky-300 border-sky-500/40 bg-sky-500/10',
        };
      default:
        return {
          text: tr('Нужно ≥ 3 попыток', '≥ 3 оролдлого хэрэгтэй', 'Need ≥ 3 attempts'),
          cls: 'text-[#475569] dark:text-[#94A3B8] border-[#CBD5E1] dark:border-[#262A33] bg-[#F8FAFC] dark:bg-[#0B0C0E]',
        };
    }
  })();

  return (
    <section
      id="genius-forge"
      className="p-5 sm:p-6 rounded-2xl border border-[#CBD5E1] dark:border-[#2C3340] bg-white dark:bg-[#121418] space-y-5"
    >
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-[#0F172A] dark:text-[#F4F1EA]">
            <Brain className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
            <h3 className="text-base sm:text-lg font-semibold tracking-tight">
              {tr(
                'Genius Forge · Тренажёр научного мышления',
                'Genius Forge · Шинжлэх ухааны сэтгэлгээний систем',
                'Genius Forge · Scientific Reasoning Engine'
              )}
            </h3>
          </div>
          <p className="text-xs text-[#64748B] dark:text-[#94A3B8] max-w-3xl">
            {tr(
              'Без выдуманного IQ: байесовская модель усвоения (BKT), калибровка уверенности (Brier Score), проверка формул через AST/СИ и интервальный перенос знаний между науками.',
              'Хуурамч IQ-гүйгээр: Байесын мэдлэг хяналт (BKT), Brier калибровка, AST/СИ яг шалгалт ба интервалтай давталт.',
              'Zero fake IQ scores: Bayesian Knowledge Tracing (BKT), Brier Score calibration, live AST/SI formula verification, and spaced cross-domain transfer.'
            )}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className={`px-2.5 py-1 rounded-lg border text-[11px] font-mono ${calibrationLabel.cls}`}>
            {calibrationLabel.text}
          </span>
          <button
            type="button"
            onClick={handleExportReport}
            className="px-2.5 py-1 rounded-lg border border-indigo-500/40 bg-indigo-500/10 text-[11px] font-mono text-indigo-700 dark:text-indigo-300 flex items-center gap-1 cursor-pointer hover:bg-indigo-500/15"
            title={tr('Скачать отчёт о мышлении и исследованиях (HTML/PDF)', 'Тайлан татах', 'Download Intelligence & Research Report (HTML/PDF)')}
          >
            <Download className="w-3 h-3" />
            <span>{tr('Отчёт PDF/HTML', 'Тайлан', 'Report')}</span>
          </button>
          {state.attempts.length > 0 && (
            <button
              type="button"
              onClick={handleResetProgress}
              className="px-2.5 py-1 rounded-lg border border-[#CBD5E1] dark:border-[#262A33] text-[11px] font-mono text-[#64748B] hover:text-[#0F172A] dark:hover:text-[#F4F1EA] flex items-center gap-1 cursor-pointer"
              title={tr('Сбросить историю попыток', 'Түүх цэвэрлэх', 'Reset attempt history')}
            >
              <RotateCcw className="w-3 h-3" />
              <span>{tr('Сброс', 'Цэвэрлэх', 'Reset')}</span>
            </button>
          )}
        </div>
      </div>

      {/* Real Statistical Metrics Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="p-3.5 rounded-xl border border-[#E2E8F0] dark:border-[#262A33] bg-[#F8FAFC] dark:bg-[#0B0C0E]">
          <div className="text-[10px] font-mono uppercase tracking-wider text-[#64748B]">
            {tr('Среднее P(освоено) BKT', 'Дундаж BKT P(L)', 'Mean BKT P(mastered)')}
          </div>
          <div className="text-xl font-semibold tabular-nums text-[#0F172A] dark:text-[#F4F1EA] mt-1">
            {avgMasteryPct}%
          </div>
          <div className="text-[10px] font-mono text-[#64748B] mt-0.5">
            n = {state.attempts.length} {tr('попыток', 'оролдлого', 'attempts')}
          </div>
        </div>

        <div className="p-3.5 rounded-xl border border-[#E2E8F0] dark:border-[#262A33] bg-[#F8FAFC] dark:bg-[#0B0C0E]">
          <div className="text-[10px] font-mono uppercase tracking-wider text-[#64748B]">
            Brier Score (↓ {tr('лучше', 'сайн', 'better')})
          </div>
          <div className="text-xl font-semibold tabular-nums text-[#0F172A] dark:text-[#F4F1EA] mt-1">
            {calibration.brierScore !== null ? calibration.brierScore.toFixed(3) : '—'}
          </div>
          <div className="text-[10px] font-mono text-[#64748B] mt-0.5">
            0.000 {tr('идеал', 'төгс', 'perfect')} · 0.250 {tr('случайно', 'санамсаргүй', '50/50')}
          </div>
        </div>

        <div className="p-3.5 rounded-xl border border-[#E2E8F0] dark:border-[#262A33] bg-[#F8FAFC] dark:bg-[#0B0C0E]">
          <div className="text-[10px] font-mono uppercase tracking-wider text-[#64748B]">
            {tr('Сдвиг калибровки', 'Калибровкийн зөрүү', 'Calibration Gap')}
          </div>
          <div className="text-xl font-semibold tabular-nums text-[#0F172A] dark:text-[#F4F1EA] mt-1">
            {calibration.calibrationGap !== null
              ? `${calibration.calibrationGap >= 0 ? '+' : ''}${Math.round(calibration.calibrationGap * 100)}%`
              : '—'}
          </div>
          <div className="text-[10px] font-mono text-[#64748B] mt-0.5">
            {tr('уверенность − точность', 'итгэл − нарийвчлал', 'confidence − accuracy')}
          </div>
        </div>

        <div className="p-3.5 rounded-xl border border-[#E2E8F0] dark:border-[#262A33] bg-[#F8FAFC] dark:bg-[#0B0C0E]">
          <div className="text-[10px] font-mono uppercase tracking-wider text-[#64748B]">
            {tr('Фактическая точность', 'Бодит нарийвчлал', 'Observed Accuracy')}
          </div>
          <div className="text-xl font-semibold tabular-nums text-[#0F172A] dark:text-[#F4F1EA] mt-1">
            {calibration.meanAccuracy !== null ? `${Math.round(calibration.meanAccuracy * 100)}%` : '—'}
          </div>
          <div className="text-[10px] font-mono text-[#64748B] mt-0.5">
            {tr('подтверждено CAS / ключом', 'CAS / түлхүүрээр баталсан', 'verified by CAS / rubric')}
          </div>
        </div>
      </div>

      {/* Main Split: Challenge Studio + BKT/Reliability Telemetry */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        {/* Left: Interactive Challenge Studio */}
        <div className="xl:col-span-7 space-y-4">
          {/* Studio Mode Switcher */}
          <div className="inline-flex flex-wrap p-1 rounded-xl border border-[#CBD5E1] dark:border-[#262A33] bg-[#F8FAFC] dark:bg-[#0B0C0E] gap-1">
            <button
              type="button"
              onClick={() => setStudioMode('hypothesis')}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium flex items-center gap-1.5 transition-colors cursor-pointer ${
                studioMode === 'hypothesis'
                  ? 'bg-[#0F172A] dark:bg-[#F4F1EA] text-white dark:text-[#0B0C0E]'
                  : 'text-[#475569] dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-[#F4F1EA]'
              }`}
            >
              <FlaskConical className="w-3.5 h-3.5" />
              <span>{tr('Гипотеза, формула, вывод и презентация', 'Таамаг, томьёо, баталгаа ба презентаци', 'Hypothesis, Formula, Proof & Deck')}</span>
            </button>
            <button
              type="button"
              onClick={() => setStudioMode('drills')}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium flex items-center gap-1.5 transition-colors cursor-pointer ${
                studioMode === 'drills'
                  ? 'bg-[#0F172A] dark:bg-[#F4F1EA] text-white dark:text-[#0B0C0E]'
                  : 'text-[#475569] dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-[#F4F1EA]'
              }`}
            >
              <Target className="w-3.5 h-3.5" />
              <span>{tr('Тренажёр BKT (10 задач)', 'BKT дасгал (10)', 'BKT Drills (10)')}</span>
            </button>
          </div>

          {studioMode === 'hypothesis' ? (
            <HypothesisProofLab
              onRecordAttempt={handleRecordHypothesisAttempt}
              onArchiveSubmission={handleArchiveSubmission}
              onOpenAiTeacher={onOpenAiTeacher}
              reloadRequest={reloadRequest}
            />
          ) : (
            <>
          {/* Challenge Selector Pills */}
          <div className="flex flex-wrap gap-1.5">
            {GENIUS_CHALLENGES.map((ch) => {
              const isSelected = ch.id === challenge.id;
              const sched = state.schedule[ch.id];
              const solved = Boolean(sched && sched.streak > 0);
              return (
                <button
                  key={ch.id}
                  type="button"
                  onClick={() => selectChallenge(ch.id)}
                  className={`px-2.5 py-1 rounded-lg border text-[11px] font-mono flex items-center gap-1.5 transition-colors cursor-pointer ${
                    isSelected
                      ? 'border-indigo-500 bg-indigo-500/10 text-indigo-700 dark:text-indigo-300 font-semibold'
                      : solved
                      ? 'border-emerald-500/40 bg-emerald-500/5 text-emerald-700 dark:text-emerald-300'
                      : 'border-[#CBD5E1] dark:border-[#262A33] bg-[#F8FAFC] dark:bg-[#0B0C0E] text-[#475569] dark:text-[#B8B3A8]'
                  }`}
                >
                  {solved && <CheckCircle2 className="w-3 h-3" />}
                  <span>{loc(GENIUS_SKILLS_META[ch.skill].short)}</span>
                  <span className="opacity-60">L{ch.difficulty}</span>
                </button>
              );
            })}
          </div>

          <form
            onSubmit={handleSubmit}
            className="p-4 sm:p-5 rounded-xl border border-[#E2E8F0] dark:border-[#262A33] bg-[#F8FAFC] dark:bg-[#0B0C0E] space-y-4"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Target className="w-4 h-4 text-indigo-500" />
                <h4 className="text-sm font-semibold text-[#0F172A] dark:text-[#F4F1EA]">
                  {loc(challenge.title)}
                </h4>
              </div>
              <span className="text-[10px] font-mono px-2 py-0.5 rounded border border-[#CBD5E1] dark:border-[#262A33] text-[#475569] dark:text-[#94A3B8] uppercase">
                {challenge.kind === 'formula' ? `CAS · ${challenge.verifyMode}` : challenge.skill} · L{challenge.difficulty}
              </span>
            </div>

            <p className="text-xs sm:text-sm text-[#334155] dark:text-[#D1CDC4] leading-relaxed">
              {loc(challenge.prompt)}
            </p>

            {/* Formula OR Choice Input */}
            {challenge.kind === 'formula' ? (
              <div className="space-y-1.5">
                <input
                  value={formulaInput}
                  onChange={(e) => setFormulaInput(e.target.value)}
                  placeholder={challenge.placeholder}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#CBD5E1] dark:border-[#262A33] bg-white dark:bg-[#121418] text-sm font-mono text-[#0F172A] dark:text-[#F4F1EA] focus:outline-none focus:ring-2 focus:ring-indigo-500/40"
                />
                <div className="text-[10px] font-mono text-[#64748B]">
                  {tr('Проверяется детерминированно без AI.', 'AI-гүйгээр детерминист шалгагдана.', 'Checked deterministically without LLM guessing.')}
                </div>
              </div>
            ) : (
              <div className="space-y-2">
                {challenge.options.map((opt) => {
                  const active = selectedOptionId === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setSelectedOptionId(opt.id)}
                      className={`w-full text-left px-3.5 py-2.5 rounded-xl border text-xs sm:text-sm transition-colors cursor-pointer ${
                        active
                          ? 'border-indigo-500 bg-indigo-500/10 text-[#0F172A] dark:text-[#F4F1EA] font-medium'
                          : 'border-[#CBD5E1] dark:border-[#262A33] bg-white dark:bg-[#121418] text-[#334155] dark:text-[#CBD5E1] hover:border-[#64748B]'
                      }`}
                    >
                      {loc(opt.label)}
                    </button>
                  );
                })}
              </div>
            )}

            {/* Pre-Commit Epistemic Confidence Slider */}
            <div className="p-3 rounded-xl border border-[#E2E8F0] dark:border-[#262A33] bg-white dark:bg-[#121418] space-y-1.5">
              <div className="flex items-center justify-between text-[11px] font-mono">
                <span className="text-[#475569] dark:text-[#94A3B8]">
                  {tr('Твоя уверенность ДО проверки (Brier)', 'Шалгахын өмнөх итгэл (Brier)', 'Pre-check confidence (Brier)')}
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
                <strong className="font-semibold">{tr('Подсказка первых принципов: ', 'Анхдагч зарчим: ', 'First-principles hint: ')}</strong>
                {loc(challenge.firstPrinciplesHint)}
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
                    <span>{tr('Сократ · Archi', 'Сократ · Archi', 'Socratic · Archi')}</span>
                  </button>
                )}
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-[#0F172A] dark:bg-[#F4F1EA] text-white dark:text-[#0B0C0E] text-xs font-semibold flex items-center gap-1.5 cursor-pointer hover:opacity-90"
                >
                  <ShieldCheck className="w-3.5 h-3.5" />
                  <span>{tr('Проверить и обновить BKT', 'Шалгаж BKT шинэчлэх', 'Verify & Update BKT')}</span>
                </button>
                <button
                  type="button"
                  onClick={handleNextOptimal}
                  className="px-3 py-2 rounded-xl border border-[#CBD5E1] dark:border-[#262A33] text-xs font-mono text-[#0F172A] dark:text-[#F4F1EA] flex items-center gap-1 cursor-pointer"
                  title={tr('Следующая оптимальная задача по BKT', 'Дараагийн оновчтой бодлого', 'Next optimal BKT challenge')}
                >
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </form>

          {/* Verification Result Feedback */}
          {lastFeedback && lastFeedback.challengeId === challenge.id && (
            <div
              className={`p-4 rounded-xl border space-y-2 text-xs ${
                lastFeedback.correct
                  ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-900 dark:text-emerald-100'
                  : 'border-rose-500/40 bg-rose-500/10 text-rose-900 dark:text-rose-100'
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2 font-mono">
                <div className="flex items-center gap-1.5 font-semibold">
                  {lastFeedback.correct ? <CheckCircle2 className="w-4 h-4" /> : <XCircle className="w-4 h-4" />}
                  <span>
                    {lastFeedback.correct
                      ? tr('Подтверждено!', 'Баталгаажлаа!', 'Verified!')
                      : tr('Найдена ошибка / контрпример', 'Алдаа / сөрөг жишээ илэрлээ', 'Error / Counterexample')}
                  </span>
                </div>
                <div className="flex items-center gap-3 text-[11px]">
                  <span>
                    BKT: {Math.round(lastFeedback.pLBefore * 100)}% → <strong>{Math.round(lastFeedback.pLAfter * 100)}%</strong>
                  </span>
                  <span>
                    Brier: <strong>{lastFeedback.brierTerm.toFixed(3)}</strong>
                  </span>
                  {lastFeedback.checksum && (
                    <span className="flex items-center gap-0.5">
                      <Hash className="w-3 h-3" />
                      {lastFeedback.checksum}
                    </span>
                  )}
                </div>
              </div>
              <p className="font-mono text-[11px]">{lastFeedback.message}</p>
              <p className="leading-relaxed opacity-90">{loc(challenge.explanation)}</p>
              <div className="pt-1.5 border-t border-current/15 text-[11px] opacity-80">
                <strong>{tr('Граница модели: ', 'Загварын хязгаар: ', 'Model limit: ')}</strong>
                {loc(challenge.modelLimitNote)}
              </div>
            </div>
          )}
            </>
          )}
        </div>

        {/* Right: BKT Mastery Bars & SVG Reliability Diagram */}
        <div className="xl:col-span-5 space-y-4">
          <div className="p-4 rounded-xl border border-[#E2E8F0] dark:border-[#262A33] bg-[#F8FAFC] dark:bg-[#0B0C0E] space-y-3">
            <div className="flex items-center gap-2 text-xs font-semibold text-[#0F172A] dark:text-[#F4F1EA]">
              <Compass className="w-4 h-4 text-indigo-500" />
              <span>{tr('Профиль освоения BKT (вероятность владения)', 'BKT эзэмшлийн магадлал', 'BKT Mastery Profile')}</span>
            </div>
            <div className="space-y-2.5">
              {GENIUS_SKILL_ORDER.map((id) => {
                const s = state.skills[id];
                const pct = Math.round(s.pL * 100);
                return (
                  <div key={id} className="space-y-1">
                    <div className="flex items-center justify-between text-[11px] font-mono">
                      <span className="text-[#334155] dark:text-[#CBD5E1]">{loc(GENIUS_SKILLS_META[id].title)}</span>
                      <span className="tabular-nums text-[#0F172A] dark:text-[#F4F1EA] font-semibold">
                        {pct}% <span className="text-[#64748B] font-normal">({s.correct}/{s.attempts})</span>
                      </span>
                    </div>
                    <div className="h-2 rounded-full bg-[#E2E8F0] dark:bg-[#1E2430] overflow-hidden">
                      <div
                        className="h-full rounded-full bg-indigo-500 transition-all duration-300"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* SVG Calibration / Reliability Diagram */}
          <div className="p-4 rounded-xl border border-[#E2E8F0] dark:border-[#262A33] bg-[#F8FAFC] dark:bg-[#0B0C0E] space-y-2">
            <div className="text-xs font-semibold text-[#0F172A] dark:text-[#F4F1EA]">
              {tr('Диаграмма калибровки (уверенность vs факт)', 'Калибровкийн диаграмм', 'Reliability Diagram (Confidence vs Actual)')}
            </div>
            <svg viewBox="0 0 260 150" className="w-full h-36 overflow-visible">
              {/* Grid */}
              <line x1="36" y1="120" x2="246" y2="120" stroke="currentColor" className="text-[#CBD5E1] dark:text-[#334155]" strokeWidth="1" />
              <line x1="36" y1="15" x2="36" y2="120" stroke="currentColor" className="text-[#CBD5E1] dark:text-[#334155]" strokeWidth="1" />
              {/* Ideal diagonal y = x for x in [0.5..1.0], y in [0..1] */}
              <line
                x1="36"
                y1={120 - 0.5 * 105}
                x2="246"
                y2="15"
                stroke="#10B981"
                strokeDasharray="4 3"
                strokeWidth="1.5"
              />
              <text x="10" y="20" className="fill-[#64748B] text-[9px] font-mono">100%</text>
              <text x="15" y="70" className="fill-[#64748B] text-[9px] font-mono">50%</text>
              <text x="20" y="122" className="fill-[#64748B] text-[9px] font-mono">0%</text>
              <text x="36" y="136" className="fill-[#64748B] text-[9px] font-mono">50%</text>
              <text x="130" y="136" className="fill-[#64748B] text-[9px] font-mono">75%</text>
              <text x="224" y="136" className="fill-[#64748B] text-[9px] font-mono">100%</text>

              {calibration.bins.map((bin) => {
                if (bin.count === 0) return null;
                const cx = 36 + ((bin.meanConfidence - 0.5) / 0.5) * 210;
                const cy = 120 - bin.meanAccuracy * 105;
                const r = Math.min(9, 4 + bin.count);
                return (
                  <g key={bin.label}>
                    <circle cx={cx} cy={cy} r={r} fill="#6366F1" fillOpacity="0.88" />
                    <text x={cx} y={cy - r - 3} textAnchor="middle" className="fill-[#0F172A] dark:fill-[#F4F1EA] text-[8px] font-mono">
                      n={bin.count}
                    </text>
                  </g>
                );
              })}
            </svg>
            <div className="text-[10px] font-mono text-[#64748B]">
              {tr(
                'Зелёный пунктир — идеальная калибровка: когда твоя уверенность совпадает с реальной точностью.',
                'Ногоон тасархай шугам нь төгс калибровкийг харуулна.',
                'Dashed green line = ideal calibration where stated confidence equals actual accuracy.'
              )}
            </div>
          </div>

          {/* Persistent Hypothesis & Proof Archive */}
          <div className="p-4 rounded-xl border border-[#E2E8F0] dark:border-[#262A33] bg-[#F8FAFC] dark:bg-[#0B0C0E] space-y-2.5">
            <div className="flex items-center justify-between gap-2 text-xs font-semibold text-[#0F172A] dark:text-[#F4F1EA]">
              <span>
                {tr('Архив гипотез и доказательств', 'Таамаг ба баталгааны архив', 'Saved Research Archive')}{' '}
                <span className="font-mono text-[11px] text-[#64748B]">({archive.length})</span>
              </span>
              <button
                type="button"
                onClick={handleExportReport}
                className="text-[10px] font-mono text-indigo-600 dark:text-indigo-400 hover:underline flex items-center gap-1 cursor-pointer"
              >
                <Download className="w-3 h-3" />
                <span>{tr('Экспорт', 'Татах', 'Export')}</span>
              </button>
            </div>
            {archive.length === 0 ? (
              <p className="text-[11px] text-[#64748B]">
                {tr(
                  'Каждая проверенная гипотеза с формулой, доказательством и чек-суммой сохраняется сюда автоматически.',
                  'Шалгагдсан таамаг бүр энд автоматаар хадгалагдана.',
                  'Every verified hypothesis, formula, proof checksum, and slide deck count is stored here automatically.'
                )}
              </p>
            ) : (
              <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
                {archive.slice(0, 10).map((item) => (
                  <div
                    key={item.id}
                    className="p-2.5 rounded-lg border border-[#CBD5E1] dark:border-[#262A33] bg-white dark:bg-[#121418] text-[11px] space-y-1 hover:border-indigo-500/50 transition-colors"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setStudioMode('hypothesis');
                          setReloadRequest({ entry: item, token: Date.now() });
                        }}
                        className="font-semibold text-[#0F172A] dark:text-[#F4F1EA] truncate hover:text-indigo-600 dark:hover:text-indigo-400 text-left cursor-pointer"
                        title={tr('Открыть и доработать', 'Нээж засах', 'Open and refine')}
                      >
                        {item.missionTitle}
                      </button>
                      <div className="flex items-center gap-1.5 shrink-0 font-mono text-[10px]">
                        <span
                          className={
                            item.passed
                              ? 'text-emerald-600 dark:text-emerald-400 font-semibold'
                              : 'text-rose-600 dark:text-rose-400 font-semibold'
                          }
                        >
                          {item.score}/100
                        </span>
                        <button
                          type="button"
                          onClick={() => handleDeleteArchive(item.id)}
                          className="text-[#94A3B8] hover:text-rose-500 cursor-pointer"
                          aria-label={tr('Удалить запись', 'Устгах', 'Delete entry')}
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </div>
                    </div>
                    {item.formulaText && (
                      <div className="font-mono text-[10px] text-indigo-600 dark:text-indigo-400 truncate">
                        {item.formulaText}
                      </div>
                    )}
                    <div className="font-mono text-[10px] text-[#64748B] flex flex-wrap gap-2">
                      <span>{item.reproChecksum}</span>
                      <span>{tr('Слайды', 'Слайд', 'Slides')}: {item.slidesFilled}/5</span>
                      <span>Brier: {item.brierTerm.toFixed(3)}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
};
