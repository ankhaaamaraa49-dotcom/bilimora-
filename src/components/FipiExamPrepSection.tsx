import React, { useEffect, useMemo, useState } from 'react';
import {
  Award,
  BookCheck,
  BookOpen,
  BrainCircuit,
  Calculator,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  ExternalLink,
  Flag,
  FlaskConical,
  GraduationCap,
  HelpCircle,
  Lightbulb,
  PenTool,
  Play,
  RefreshCw,
  RotateCcw,
  Search,
  Sparkles,
  XCircle,
} from 'lucide-react';
import {
  buildParametricVariantMap,
  evaluateFipiAnswer,
  FIPI_DIFFICULTY_META,
  FIPI_EXAM_TASKS,
  FIPI_SUBJECT_META,
  generateFreshFipiTask,
  getFipiLab3dPreset,
  supportsParametricFipiVariant,
  type FipiDifficulty,
  type FipiExamLevel,
  type FipiExamTask,
  type FipiLab3dPreset,
  type FipiSubjectId,
} from '../data/fipiExamBank.ts';
import { useLanguage } from '../i18n/LanguageContext.tsx';
import { ScientificMarkdown } from './ScientificMarkdown.tsx';
import { apiFetch } from '../services/apiClient.ts';
import { FipiWorkspaceTools, type FipiWorkspaceToolId } from './FipiWorkspaceTools.tsx';

interface FipiExamPrepSectionProps {
  onOpenAiTeacher: (presetPrompt?: string) => void;
  onNavigateSection: (sectionId: string) => void;
  onOpen3DLabWithPreset?: (preset: FipiLab3dPreset) => void;
  onRecordSelfAttempt?: (subject: string, topic: string) => void;
}

interface StoredExamProgress {
  solvedIds: string[];
  wrongIds: string[];
  streak: number;
  bestStreak: number;
}

const STORAGE_KEY = 'bilimora_fipi_exam_progress_v1';

function loadProgress(): StoredExamProgress {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { solvedIds: [], wrongIds: [], streak: 0, bestStreak: 0 };
    const parsed = JSON.parse(raw);
    return {
      solvedIds: Array.isArray(parsed.solvedIds) ? parsed.solvedIds : [],
      wrongIds: Array.isArray(parsed.wrongIds) ? parsed.wrongIds : [],
      streak: typeof parsed.streak === 'number' ? parsed.streak : 0,
      bestStreak: typeof parsed.bestStreak === 'number' ? parsed.bestStreak : 0,
    };
  } catch {
    return { solvedIds: [], wrongIds: [], streak: 0, bestStreak: 0 };
  }
}

export const FipiExamPrepSection: React.FC<FipiExamPrepSectionProps> = ({
  onOpenAiTeacher,
  onNavigateSection,
  onOpen3DLabWithPreset,
  onRecordSelfAttempt,
}) => {
  const { lang, tr } = useLanguage();

  const [examFilter, setExamFilter] = useState<'all' | FipiExamLevel>('all');
  const [subjectFilter, setSubjectFilter] = useState<'all' | FipiSubjectId>('all');
  const [difficultyFilter, setDifficultyFilter] = useState<'all' | FipiDifficulty>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | 'unsolved' | 'wrong'>('all');
  const [searchQuery, setSearchQuery] = useState('');

  const [progress, setProgress] = useState<StoredExamProgress>(loadProgress);
  const [answerInputs, setAnswerInputs] = useState<Record<string, string>>({});
  const [checkedResults, setCheckedResults] = useState<
    Record<string, { isCorrect: boolean; normalizedExpected: string }>
  >({});
  const [showHintMap, setShowHintMap] = useState<Record<string, boolean>>({});
  const [showSolutionMap, setShowSolutionMap] = useState<Record<string, boolean>>({});

  // Infinite Parametric FIPI Task Generator instances (keyed by task ID)
  const [parametricMap, setParametricMap] = useState<
    Record<string, { task: FipiExamTask; variantNum: number }>
  >({});

  // Exam Workspace Drawer (scratchpad, safe scientific calculator, FIPI reference sheet)
  const [activeTool, setActiveTool] = useState<FipiWorkspaceToolId>('none');

  // Configurable Exam Variant Mode (5, 15, or full 25 tasks)
  const [variantSize, setVariantSize] = useState<5 | 15 | 25>(25);
  const [variantMode, setVariantMode] = useState(false);
  const [variantSeed, setVariantSeed] = useState(1);
  const [variantTaskIds, setVariantTaskIds] = useState<string[]>([]);
  const [variantSecondsLeft, setVariantSecondsLeft] = useState(180 * 60);
  const [variantFinished, setVariantFinished] = useState(false);

  // Live AI-generated custom similar FIPI task preview
  const [aiVariantText, setAiVariantText] = useState<string | null>(null);
  const [aiVariantLoading, setAiVariantLoading] = useState(false);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
    } catch {
      // Ignore storage quota issues
    }
  }, [progress]);

  const subjectCounts = useMemo(() => {
    const counts: Record<'all' | FipiSubjectId, number> = {
      all: 0,
      math: 0,
      physics: 0,
      chemistry: 0,
      informatics: 0,
      biology: 0,
    };
    for (const task of FIPI_EXAM_TASKS) {
      if (examFilter !== 'all' && task.exam !== examFilter) continue;
      counts.all += 1;
      counts[task.subject] += 1;
    }
    return counts;
  }, [examFilter]);

  const filteredTasks = useMemo(() => {
    if (variantMode && variantTaskIds.length > 0) {
      const taskById = new Map(FIPI_EXAM_TASKS.map((t) => [t.id, t]));
      return variantTaskIds
        .map((id) => taskById.get(id))
        .filter((t): t is FipiExamTask => Boolean(t));
    }
    const q = searchQuery.trim().toLowerCase();
    return FIPI_EXAM_TASKS.filter((task) => {
      if (examFilter !== 'all' && task.exam !== examFilter) return false;
      if (subjectFilter !== 'all' && task.subject !== subjectFilter) return false;
      if (difficultyFilter !== 'all' && task.difficulty !== difficultyFilter) return false;
      if (statusFilter === 'unsolved' && progress.solvedIds.includes(task.id)) return false;
      if (statusFilter === 'wrong' && !progress.wrongIds.includes(task.id)) return false;
      if (!q) return true;
      return (
        task.title[lang].toLowerCase().includes(q) ||
        task.topic[lang].toLowerCase().includes(q) ||
        task.fipiCode.toLowerCase().includes(q) ||
        String(task.kimNumber).includes(q)
      );
    });
  }, [
    examFilter,
    subjectFilter,
    difficultyFilter,
    statusFilter,
    searchQuery,
    variantMode,
    variantTaskIds,
    progress.solvedIds,
    progress.wrongIds,
    lang,
  ]);

  const [selectedTaskId, setSelectedTaskId] = useState<string>(FIPI_EXAM_TASKS[0].id);

  useEffect(() => {
    if (filteredTasks.length > 0 && !filteredTasks.some((t) => t.id === selectedTaskId)) {
      setSelectedTaskId(filteredTasks[0].id);
    }
  }, [filteredTasks, selectedTaskId]);

  const baseActiveTask: FipiExamTask = useMemo(
    () => filteredTasks.find((t) => t.id === selectedTaskId) || filteredTasks[0] || FIPI_EXAM_TASKS[0],
    [filteredTasks, selectedTaskId]
  );

  const activeTask: FipiExamTask = useMemo(
    () => parametricMap[baseActiveTask.id]?.task || baseActiveTask,
    [parametricMap, baseActiveTask]
  );

  const activeIndex = useMemo(
    () => Math.max(0, filteredTasks.findIndex((t) => t.id === baseActiveTask.id)),
    [filteredTasks, baseActiveTask.id]
  );

  const subjectReadiness = useMemo(() => {
    const solvedSet = new Set(progress.solvedIds);
    return (Object.keys(FIPI_SUBJECT_META) as FipiSubjectId[]).map((sid) => {
      const pool = FIPI_EXAM_TASKS.filter(
        (t) => t.subject === sid && (examFilter === 'all' || t.exam === examFilter)
      );
      const solved = pool.filter((t) => solvedSet.has(t.id)).length;
      const total = Math.max(1, pool.length);
      const pct = Math.round((solved / total) * 100);
      const ogeGrade = pct >= 84 ? 5 : pct >= 60 ? 4 : pct >= 32 ? 3 : 2;
      const egeScore = Math.min(100, Math.round(pct * 0.92));
      return { sid, solved, total: pool.length, pct, ogeGrade, egeScore };
    });
  }, [progress.solvedIds, examFilter]);

  const handleGenerateParametric = (baseTask: FipiExamTask) => {
    const nextNum = (parametricMap[baseTask.id]?.variantNum ?? 1) + 1;
    const freshTask = generateFreshFipiTask(baseTask, nextNum);
    setParametricMap((prev) => ({
      ...prev,
      [baseTask.id]: { task: freshTask, variantNum: nextNum },
    }));
    setCheckedResults((prev) => {
      const next = { ...prev };
      delete next[baseTask.id];
      return next;
    });
    setAnswerInputs((prev) => ({ ...prev, [baseTask.id]: '' }));
    setShowSolutionMap((prev) => ({ ...prev, [baseTask.id]: false }));
  };

  // Variant countdown timer
  useEffect(() => {
    if (!variantMode || variantFinished) return;
    const id = window.setInterval(() => {
      setVariantSecondsLeft((prev) => {
        if (prev <= 1) {
          setVariantFinished(true);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [variantMode, variantFinished]);

  const handleStartVariant = (requestedCount: 5 | 15 | 25 = variantSize) => {
    const shuffle = <T,>(arr: T[]) => [...arr].sort(() => Math.random() - 0.5);
    const primaryPool = FIPI_EXAM_TASKS.filter((t) => {
      if (examFilter !== 'all' && t.exam !== examFilter) return false;
      if (subjectFilter !== 'all' && t.subject !== subjectFilter) return false;
      return true;
    });
    const sameExamPool = FIPI_EXAM_TASKS.filter(
      (t) => (examFilter === 'all' || t.exam === examFilter) && !primaryPool.some((p) => p.id === t.id)
    );
    const remainingPool = FIPI_EXAM_TASKS.filter(
      (t) => !primaryPool.some((p) => p.id === t.id) && !sameExamPool.some((s) => s.id === t.id)
    );

    const combined = [
      ...shuffle(primaryPool),
      ...shuffle(sameExamPool),
      ...shuffle(remainingPool),
    ];
    const picked = combined.slice(0, Math.min(requestedCount, combined.length));
    const minutes = requestedCount === 25 ? 180 : requestedCount === 15 ? 75 : 25;
    const nextSeed = variantSeed + 1;
    const freshMap = buildParametricVariantMap(picked, nextSeed);

    setVariantSeed(nextSeed);
    setParametricMap((prev) => ({ ...prev, ...freshMap }));
    setCheckedResults((prev) => {
      const next = { ...prev };
      for (const t of picked) delete next[t.id];
      return next;
    });
    setAnswerInputs((prev) => {
      const next = { ...prev };
      for (const t of picked) next[t.id] = '';
      return next;
    });
    setShowSolutionMap((prev) => {
      const next = { ...prev };
      for (const t of picked) next[t.id] = false;
      return next;
    });

    setVariantSize(requestedCount);
    setVariantTaskIds(picked.map((t) => t.id));
    setVariantMode(true);
    setVariantFinished(false);
    setVariantSecondsLeft(minutes * 60);
    setSelectedTaskId(picked[0].id);
    setAiVariantText(null);
  };

  const handleRefreshVariantNumbers = () => {
    const taskById = new Map(FIPI_EXAM_TASKS.map((t) => [t.id, t]));
    const activeList = variantTaskIds
      .map((id) => taskById.get(id))
      .filter((t): t is FipiExamTask => Boolean(t));
    if (activeList.length === 0) return;
    const nextSeed = variantSeed + 1;
    const freshMap = buildParametricVariantMap(activeList, nextSeed);
    setVariantSeed(nextSeed);
    setParametricMap((prev) => ({ ...prev, ...freshMap }));
    setCheckedResults((prev) => {
      const next = { ...prev };
      for (const t of activeList) delete next[t.id];
      return next;
    });
    setAnswerInputs((prev) => {
      const next = { ...prev };
      for (const t of activeList) next[t.id] = '';
      return next;
    });
    setShowSolutionMap((prev) => {
      const next = { ...prev };
      for (const t of activeList) next[t.id] = false;
      return next;
    });
  };

  const handleStopVariant = () => {
    setVariantMode(false);
    setVariantTaskIds([]);
    setVariantFinished(false);
  };

  const handleFinishVariantEarly = () => {
    setVariantFinished(true);
  };

  const handleCheckAnswer = (task: FipiExamTask) => {
    const userVal = answerInputs[task.id] ?? '';
    const res = evaluateFipiAnswer(task, userVal);
    setCheckedResults((prev) => ({
      ...prev,
      [task.id]: {
        isCorrect: res.isCorrect,
        normalizedExpected: res.normalizedExpected,
      },
    }));

    setProgress((prev) => {
      const nextSolved = new Set(prev.solvedIds);
      const nextWrong = new Set(prev.wrongIds);
      let streak = prev.streak;
      if (res.isCorrect) {
        nextSolved.add(task.id);
        nextWrong.delete(task.id);
        streak += 1;
      } else {
        if (!nextSolved.has(task.id)) nextWrong.add(task.id);
        streak = 0;
      }
      return {
        solvedIds: Array.from(nextSolved),
        wrongIds: Array.from(nextWrong),
        streak,
        bestStreak: Math.max(prev.bestStreak, streak),
      };
    });

    onRecordSelfAttempt?.(
      FIPI_SUBJECT_META[task.subject].label.ru,
      `${task.exam === 'oge' ? 'ОГЭ' : 'ЕГЭ'} №${task.kimNumber}: ${task.topic.ru}`
    );
  };

  const handleGenerateSimilarWithAi = async (task: FipiExamTask) => {
    const examLabel = task.exam === 'oge' ? 'ОГЭ (9 класс)' : 'ЕГЭ (11 класс)';
    const subjLabel = FIPI_SUBJECT_META[task.subject].label[lang];
    const prompt = tr(
      `Составь 1 новую тренировочную задачу формата ФИПИ ${examLabel} №${task.kimNumber} по предмету «${subjLabel}» (тема: «${task.topic.ru}»), аналогичную задаче «${task.title.ru}», но с другими числами. Дай условие с формулами в LaTeX, краткую подсказку и спрячь финальный ответ в самом конце (под спойлер «Ответ для самопроверки»).`,
      `ФИПИ-ийн ${examLabel} №${task.kimNumber} загварын («${subjLabel}» — «${task.topic.mn}») шинэ өгөгдөлтэй 1 ижил бодлого зохиож, LaTeX томьёо болон бодолтын санааг хамгийн сүүлд хариутай нь өгнө үү.`,
      `Create 1 new practice problem modeled on FIPI ${examLabel} #${task.kimNumber} in ${subjLabel} (topic: "${task.topic.en}"), analogous to "${task.title.en}" with fresh numbers. Include LaTeX statement, short hint, and final check answer at the bottom.`
    );

    setAiVariantLoading(true);
    setAiVariantText(null);
    try {
      const res = await apiFetch<{ reply?: string; text?: string }>('/api/chat', {
        method: 'POST',
        skipAuthPrompt: true,
        body: {
          message: prompt,
          mode: 'teacher',
          subject: subjLabel,
          lang,
          studentAttempt: answerInputs[task.id] || undefined,
        },
      });
      const reply = res?.reply || res?.text;
      if (reply) {
        setAiVariantText(reply);
        setAiVariantLoading(false);
        return;
      }
    } catch {
      // Unauthenticated or rate-limited -> gracefully delegate to full AI Teacher section
    }
    setAiVariantLoading(false);
    onOpenAiTeacher(prompt);
  };

  const activeCheck = checkedResults[activeTask.id];
  const activeHintOpen = Boolean(showHintMap[activeTask.id]);
  const activeSolutionOpen = Boolean(showSolutionMap[activeTask.id]);

  const variantScore = useMemo(() => {
    if (!variantMode || variantTaskIds.length === 0) {
      return { correct: 0, answered: 0, total: 0, pct: 0, ogeMark: 2 };
    }
    const correct = variantTaskIds.filter((id) => checkedResults[id]?.isCorrect).length;
    const answered = variantTaskIds.filter((id) => checkedResults[id] !== undefined).length;
    const total = variantTaskIds.length;
    const pct = Math.round((correct / total) * 100);
    const ogeMark = pct >= 84 ? 5 : pct >= 60 ? 4 : pct >= 32 ? 3 : 2;
    return { correct, answered, total, pct, ogeMark };
  }, [variantMode, variantTaskIds, checkedResults]);

  const formatTimer = (sec: number) => {
    const h = Math.floor(sec / 3600);
    const m = Math.floor((sec % 3600) / 60);
    const s = sec % 60;
    if (h > 0) {
      return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
    }
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  const activeFipiSubjectUrl =
    activeTask.exam === 'oge'
      ? FIPI_SUBJECT_META[activeTask.subject].ogeCatalogUrl
      : FIPI_SUBJECT_META[activeTask.subject].egeCatalogUrl;

  return (
    <section
      id="exam-prep"
      className="py-16 sm:py-20 border-b border-[#E2E8F0] dark:border-[#262A33] bg-white dark:bg-[#0B0C0E] transition-colors"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
        {/* Header Row */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
          <div className="space-y-2 max-w-3xl">
            <div className="flex items-center gap-2 text-xs font-mono uppercase tracking-[0.14em] text-[#1D4ED8] dark:text-[#60A5FA]">
              <BookCheck className="w-3.5 h-3.5" />
              <span>
                {tr(
                  'Подготовка к ОГЭ и ЕГЭ · Открытый банк заданий ФИПИ',
                  'ОГЭ ба ЕГЭ шалгалтын бэлтгэл · ФИПИ даалгаврын сан',
                  'OGE & EGE Exam Prep · FIPI Open Task Bank'
                )}
              </span>
            </div>
            <h2 className="font-serif text-3xl sm:text-4xl font-bold tracking-tight text-[#0F172A] dark:text-[#F4F1EA] text-balance">
              {tr(
                'Тренажёр ОГЭ / ЕГЭ с разбором и проверкой по стандарту ФИПИ',
                'ФИПИ стандартын ОГЭ / ЕГЭ даалгаврын дадлагын систем',
                'OGE / EGE Exam Trainer with Step-by-Step Solutions'
              )}
            </h2>
            <p className="text-sm sm:text-base text-[#475569] dark:text-[#B8B3A8] leading-relaxed">
              {tr(
                'Решайте прототипы реальных заданий КИМ ФИПИ (9 и 11 классы), проверяйте ответы с пошаговым выводом формул, запускайте пробный вариант на время и разбирайте ошибки с Архи.',
                'ФИПИ-ийн бодит шалгалтын загвар даалгавруудыг бодож, хариугаа шууд шалган, цагтай сорил ажиллуулж, Архи багштай алхамчлан задлаарай.',
                'Solve curated exam prototypes modeled on official FIPI specifications, verify numeric & step answers, run timed mock variants, and review derivations with Archi.'
              )}
            </p>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => onNavigateSection('oge-math')}
                className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border border-emerald-300 dark:border-emerald-800 bg-emerald-50/70 dark:bg-emerald-950/30 text-xs font-semibold text-emerald-800 dark:text-emerald-300 hover:border-emerald-500 cursor-pointer transition-colors"
              >
                <Award className="w-3.5 h-3.5" />
                <span>{tr('Открыть полный тренажёр ОГЭ Математика на «5» (№1–25 · 31 балл)', 'ОГЭ Математик «5» бүрэн дасгалыг нээх', 'Open full OGE Math Grade 5 Trainer (#1–25 · 31 pts)')}</span>
              </button>
              <button
                type="button"
                onClick={() => onNavigateSection('harvard-prep')}
                className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border border-[#A51C30]/40 bg-[#A51C30]/8 text-xs font-semibold text-[#A51C30] dark:text-[#F06478] hover:border-[#A51C30] cursor-pointer transition-colors"
              >
                <GraduationCap className="w-3.5 h-3.5" />
                <span>{tr('Подготовка к Гарварду (SAT · ACT · AP · Эссе)', 'Харвардын бэлтгэл (SAT · ACT · AP)', 'Harvard Prep (SAT · ACT · AP · Essays)')}</span>
              </button>
            </div>
          </div>

          {/* KPI Strip & Variant Runner (5 / 15 / 25 tasks) */}
          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <div className="px-3.5 py-2 rounded-lg border border-[#E2E8F0] dark:border-[#262A33] bg-[#F8FAFC] dark:bg-[#121418] text-xs font-mono tabular-nums flex items-center gap-3">
              <div>
                <span className="text-[#64748B] dark:text-[#848077] mr-1.5">
                  {tr('Решено:', 'Бодсон:', 'Solved:')}
                </span>
                <strong className="text-[#0F172A] dark:text-[#F4F1EA]">
                  {progress.solvedIds.length}/{FIPI_EXAM_TASKS.length}
                </strong>
              </div>
              <div className="h-4 w-px bg-[#CBD5E1] dark:bg-[#262A33]" />
              <div>
                <span className="text-[#64748B] dark:text-[#848077] mr-1.5">
                  {tr('Серия:', 'Цуваа:', 'Streak:')}
                </span>
                <strong className="text-[#059669] dark:text-[#34D399]">{progress.streak}</strong>
              </div>
            </div>

            {!variantMode ? (
              <div className="flex flex-wrap items-center gap-1.5">
                <div className="inline-flex rounded-lg border border-[#CBD5E1] dark:border-[#262A33] bg-[#F8FAFC] dark:bg-[#121418] p-0.5 font-mono text-xs tabular-nums">
                  {([5, 15, 25] as const).map((sz) => (
                    <button
                      key={sz}
                      type="button"
                      onClick={() => setVariantSize(sz)}
                      className={`px-2 py-1.5 rounded-md font-semibold cursor-pointer transition-colors ${
                        variantSize === sz
                          ? 'bg-[#0F172A] dark:bg-[#F4F1EA] text-white dark:text-[#0B0C0E]'
                          : 'text-[#475569] dark:text-[#B8B3A8] hover:text-[#0F172A] dark:hover:text-white'
                      }`}
                    >
                      {sz}
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={() => handleStartVariant(variantSize)}
                  className="px-3.5 py-2 rounded-lg bg-[#1D4ED8] hover:bg-[#1E40AF] text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                >
                  <Play className="w-3.5 h-3.5" />
                  <span>
                    {tr(
                      `Вариант · ${variantSize} задач`,
                      `Сорил · ${variantSize} бодлого`,
                      `Exam · ${variantSize} tasks`
                    )}
                  </span>
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <div className="px-3 py-2 rounded-lg border border-amber-500/40 bg-amber-500/10 text-amber-700 dark:text-amber-300 font-mono text-xs font-semibold tabular-nums flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5" />
                  <span>{formatTimer(variantSecondsLeft)}</span>
                  <span className="opacity-60">·</span>
                  <span>
                    {variantScore.correct}/{variantScore.total}
                  </span>
                </div>
                {!variantFinished && (
                  <button
                    type="button"
                    onClick={handleFinishVariantEarly}
                    className="px-3 py-2 rounded-lg bg-[#059669] hover:bg-[#047857] text-white text-xs font-semibold flex items-center gap-1 cursor-pointer whitespace-nowrap"
                  >
                    <Flag className="w-3.5 h-3.5" />
                    <span>{tr('Сдать работу', 'Дуусгах', 'Finish Exam')}</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={handleStopVariant}
                  className="px-3 py-2 rounded-lg border border-[#CBD5E1] dark:border-[#262A33] text-xs font-medium text-[#475569] dark:text-[#B8B3A8] hover:text-[#0F172A] dark:hover:text-white cursor-pointer"
                >
                  {tr('Выйти', 'Гарах', 'Exit')}
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Active 5 / 15 / 25-Task Exam Palette & Scoreboard */}
        {variantMode && variantTaskIds.length > 0 && (
          <div className="p-4 rounded-xl border border-[#CBD5E1] dark:border-[#262A33] bg-[#F8FAFC] dark:bg-[#121418] space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="flex flex-wrap items-center gap-3">
                <span className="font-mono font-semibold text-[#0F172A] dark:text-[#F4F1EA] tabular-nums">
                  {tr(
                    `Вариант #${variantSeed} (${variantTaskIds.length} заданий) · Отвечено: ${variantScore.answered}/${variantTaskIds.length}`,
                    `Хувилбар #${variantSeed} (${variantTaskIds.length} даалгавар) · Хариулсан: ${variantScore.answered}/${variantTaskIds.length}`,
                    `Variant #${variantSeed} (${variantTaskIds.length} tasks) · Answered: ${variantScore.answered}/${variantTaskIds.length}`
                  )}
                </span>
                <button
                  type="button"
                  onClick={handleRefreshVariantNumbers}
                  className="px-2.5 py-1 rounded-md border border-[#1D4ED8]/40 bg-white dark:bg-[#0D1016] text-[11px] font-semibold text-[#1D4ED8] dark:text-[#60A5FA] hover:bg-[#1D4ED8]/10 cursor-pointer flex items-center gap-1 whitespace-nowrap"
                >
                  <RotateCcw className="w-3 h-3" />
                  <span>{tr('Свежие числа в варианте', 'Шинэ тоон өгөгдөл', 'Fresh Numbers')}</span>
                </button>
              </div>
              {variantFinished && (
                <div className="flex flex-wrap items-center gap-3 font-mono tabular-nums">
                  <span className="font-bold text-[#059669] dark:text-[#34D399]">
                    {tr('Балл:', 'Дүн:', 'Score:')} {variantScore.correct}/{variantScore.total} ({variantScore.pct}%)
                  </span>
                  <span className="text-[#1D4ED8] dark:text-[#60A5FA] font-semibold">
                    {tr(`Оценка ОГЭ: ${variantScore.ogeMark}`, `Үнэлгээ: ${variantScore.ogeMark}`, `Mark: ${variantScore.ogeMark}/5`)}
                  </span>
                  {progress.wrongIds.length > 0 && (
                    <button
                      type="button"
                      onClick={() => {
                        handleStopVariant();
                        setStatusFilter('wrong');
                      }}
                      className="text-[#DC2626] dark:text-[#F87171] hover:underline font-sans font-semibold cursor-pointer"
                    >
                      {tr('Работа над ошибками →', 'Алдаагаа засах →', 'Review Mistakes →')}
                    </button>
                  )}
                </div>
              )}
            </div>

            <div className="flex flex-wrap gap-1.5">
              {variantTaskIds.map((id, idx) => {
                const res = checkedResults[id];
                const isCurrent = id === activeTask.id;
                let cls =
                  'bg-white dark:bg-[#0D1016] border-[#CBD5E1] dark:border-[#262A33] text-[#475569] dark:text-[#B8B3A8] hover:border-[#1D4ED8]';
                if (res?.isCorrect === true) {
                  cls =
                    'bg-emerald-500/15 border-emerald-500/50 text-emerald-700 dark:text-emerald-300';
                } else if (res?.isCorrect === false) {
                  cls =
                    'bg-rose-500/15 border-rose-500/50 text-rose-700 dark:text-rose-300';
                }
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => {
                      setSelectedTaskId(id);
                      setAiVariantText(null);
                    }}
                    className={`w-8 h-8 rounded-md border font-mono text-xs font-semibold tabular-nums cursor-pointer transition-colors ${cls} ${
                      isCurrent ? 'ring-2 ring-[#1D4ED8] dark:ring-[#60A5FA] ring-offset-1 dark:ring-offset-[#121418]' : ''
                    }`}
                  >
                    {idx + 1}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Per-Subject Readiness Telemetry Strip */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2.5">
          {subjectReadiness.map((sr) => {
            const selected = subjectFilter === sr.sid;
            return (
              <button
                key={sr.sid}
                type="button"
                onClick={() => {
                  if (variantMode) handleStopVariant();
                  setSubjectFilter(selected ? 'all' : sr.sid);
                }}
                className={`text-left p-3 rounded-xl border transition-colors cursor-pointer space-y-1.5 ${
                  selected
                    ? 'border-[#1D4ED8] bg-[#1D4ED8]/10 dark:bg-[#1D4ED8]/15'
                    : 'border-[#E2E8F0] dark:border-[#262A33] bg-[#F8FAFC] dark:bg-[#121418] hover:border-[#94A3B8] dark:hover:border-[#3B4252]'
                }`}
              >
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-semibold text-[#0F172A] dark:text-[#F4F1EA] truncate">
                    {FIPI_SUBJECT_META[sr.sid].label[lang]}
                  </span>
                  <span className="font-mono font-bold tabular-nums text-[#1D4ED8] dark:text-[#60A5FA]">
                    {sr.solved}/{sr.total}
                  </span>
                </div>
                <div className="h-1.5 w-full rounded-sm bg-[#E2E8F0] dark:bg-[#1E2430] overflow-hidden">
                  <div
                    className="h-full bg-[#1D4ED8] dark:bg-[#3B82F6] transition-all duration-300"
                    style={{ width: `${sr.pct}%` }}
                  />
                </div>
                <div className="text-[11px] font-mono tabular-nums text-[#64748B] dark:text-[#848077]">
                  {examFilter === 'oge'
                    ? tr(`Прогноз ОГЭ: ${sr.ogeGrade}/5`, `ОГЭ үнэлгээ: ${sr.ogeGrade}/5`, `OGE est: ${sr.ogeGrade}/5`)
                    : examFilter === 'ege'
                    ? tr(`Прогноз ЕГЭ: ~${sr.egeScore}`, `ЕГЭ оноо: ~${sr.egeScore}`, `EGE est: ~${sr.egeScore}`)
                    : tr(`Освоено: ${sr.pct}%`, `Гүйцэтгэл: ${sr.pct}%`, `Mastery: ${sr.pct}%`)}
                </div>
              </button>
            );
          })}
        </div>

        {/* Filter & Search Bar */}
        <div className="p-3 sm:p-4 rounded-xl border border-[#E2E8F0] dark:border-[#262A33] bg-[#F8FAFC] dark:bg-[#121418] space-y-2.5">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              {/* Exam Switcher */}
              <div className="inline-flex rounded-lg border border-[#CBD5E1] dark:border-[#262A33] bg-white dark:bg-[#0D1016] p-0.5">
                {(
                  [
                    { id: 'all', label: tr('Все (50)', 'Бүгд (50)', 'All (50)') },
                    { id: 'oge', label: tr('ОГЭ · 25', 'ОГЭ · 25', 'OGE · 25') },
                    { id: 'ege', label: tr('ЕГЭ · 25', 'ЕГЭ · 25', 'EGE · 25') },
                  ] as const
                ).map((ex) => (
                  <button
                    key={ex.id}
                    type="button"
                    onClick={() => {
                      if (variantMode) handleStopVariant();
                      setExamFilter(ex.id);
                    }}
                    className={`px-2.5 py-1 rounded-md text-xs font-semibold tabular-nums cursor-pointer transition-colors whitespace-nowrap ${
                      examFilter === ex.id
                        ? 'bg-[#0F172A] dark:bg-[#F4F1EA] text-white dark:text-[#0B0C0E]'
                        : 'text-[#475569] dark:text-[#B8B3A8] hover:text-[#0F172A] dark:hover:text-white'
                    }`}
                  >
                    {ex.label}
                  </button>
                ))}
              </div>

              {/* Subject Filter */}
              <div className="flex flex-wrap items-center gap-1">
                <button
                  type="button"
                  onClick={() => {
                    if (variantMode) handleStopVariant();
                    setSubjectFilter('all');
                  }}
                  className={`px-2.5 py-1 rounded-md border text-xs font-medium tabular-nums cursor-pointer whitespace-nowrap ${
                    subjectFilter === 'all'
                      ? 'bg-[#1D4ED8] border-[#1D4ED8] text-white'
                      : 'bg-white dark:bg-[#0D1016] border-[#CBD5E1] dark:border-[#262A33] text-[#475569] dark:text-[#B8B3A8]'
                  }`}
                >
                  {tr('Все предметы', 'Бүх хичээл', 'All Subjects')} ({subjectCounts.all})
                </button>
                {(Object.keys(FIPI_SUBJECT_META) as FipiSubjectId[]).map((sid) => (
                  <button
                    key={sid}
                    type="button"
                    onClick={() => {
                      if (variantMode) handleStopVariant();
                      setSubjectFilter(sid);
                    }}
                    className={`px-2.5 py-1 rounded-md border text-xs font-medium tabular-nums cursor-pointer whitespace-nowrap ${
                      subjectFilter === sid
                        ? 'bg-[#1D4ED8] border-[#1D4ED8] text-white'
                        : 'bg-white dark:bg-[#0D1016] border-[#CBD5E1] dark:border-[#262A33] text-[#475569] dark:text-[#B8B3A8]'
                    }`}
                  >
                    {FIPI_SUBJECT_META[sid].label[lang]} ({subjectCounts[sid]})
                  </button>
                ))}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="inline-flex rounded-lg border border-[#CBD5E1] dark:border-[#262A33] bg-white dark:bg-[#0D1016] p-0.5 text-xs">
                <button
                  type="button"
                  onClick={() => setStatusFilter('all')}
                  className={`px-2 py-1 rounded-md font-medium cursor-pointer ${
                    statusFilter === 'all'
                      ? 'bg-[#0F172A] dark:bg-[#F4F1EA] text-white dark:text-[#0B0C0E]'
                      : 'text-[#475569] dark:text-[#B8B3A8]'
                  }`}
                >
                  {tr('Все', 'Бүгд', 'All')}
                </button>
                <button
                  type="button"
                  onClick={() => setStatusFilter('unsolved')}
                  className={`px-2 py-1 rounded-md font-medium cursor-pointer whitespace-nowrap ${
                    statusFilter === 'unsolved'
                      ? 'bg-[#0F172A] dark:bg-[#F4F1EA] text-white dark:text-[#0B0C0E]'
                      : 'text-[#475569] dark:text-[#B8B3A8]'
                  }`}
                >
                  {tr('Новые', 'Шинэ', 'Unsolved')}
                </button>
                <button
                  type="button"
                  onClick={() => setStatusFilter('wrong')}
                  className={`px-2 py-1 rounded-md font-medium tabular-nums cursor-pointer whitespace-nowrap ${
                    statusFilter === 'wrong'
                      ? 'bg-[#DC2626] text-white'
                      : 'text-[#475569] dark:text-[#B8B3A8]'
                  }`}
                >
                  {tr('Ошибки', 'Алдаа', 'Mistakes')} ({progress.wrongIds.length})
                </button>
              </div>

              <select
                aria-label={tr('Сложность', 'Хүндрэл', 'Difficulty')}
                value={difficultyFilter}
                onChange={(e) => setDifficultyFilter(e.target.value as 'all' | FipiDifficulty)}
                className="px-2.5 py-1.5 rounded-lg border border-[#CBD5E1] dark:border-[#262A33] bg-white dark:bg-[#0D1016] text-xs text-[#0F172A] dark:text-[#F4F1EA]"
              >
                <option value="all">{tr('Любая сложность', 'Бүх түвшин', 'Any Difficulty')}</option>
                {(Object.keys(FIPI_DIFFICULTY_META) as FipiDifficulty[]).map((d) => (
                  <option key={d} value={d}>
                    {FIPI_DIFFICULTY_META[d][lang]}
                  </option>
                ))}
              </select>

              <div className="relative">
                <Search className="w-3.5 h-3.5 text-[#64748B] absolute left-2.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={tr('Поиск № КИМ или темы...', 'Сэдэв эсвэл дугаар...', 'Search topic or #...')}
                  className="pl-8 pr-3 py-1.5 w-44 sm:w-52 rounded-lg border border-[#CBD5E1] dark:border-[#262A33] bg-white dark:bg-[#0D1016] text-xs text-[#0F172A] dark:text-[#F4F1EA]"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Main 2-Column Workspace: Task Index + Active Solver Card */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* Left Column: Task List (4 cols) */}
          <div className="lg:col-span-4 rounded-xl border border-[#E2E8F0] dark:border-[#262A33] bg-[#F8FAFC] dark:bg-[#121418] overflow-hidden">
            <div className="px-4 py-3 border-b border-[#E2E8F0] dark:border-[#262A33] flex items-center justify-between text-xs font-mono text-[#64748B] dark:text-[#848077]">
              <span>
                {tr('Заданий в выборке:', 'Сонгогдсон даалгавар:', 'Tasks shown:')}{' '}
                <strong className="text-[#0F172A] dark:text-[#F4F1EA]">{filteredTasks.length}</strong>
              </span>
              {progress.solvedIds.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    setProgress({ solvedIds: [], wrongIds: [], streak: 0, bestStreak: 0 });
                    setCheckedResults({});
                    setParametricMap({});
                  }}
                  className="hover:text-[#0F172A] dark:hover:text-white flex items-center gap-1 cursor-pointer"
                >
                  <RotateCcw className="w-3 h-3" />
                  <span>{tr('Сброс', 'Тэглэх', 'Reset')}</span>
                </button>
              )}
            </div>

            <div className="max-h-[540px] overflow-y-auto divide-y divide-[#E2E8F0] dark:divide-[#262A33]">
              {filteredTasks.length === 0 ? (
                <div className="p-6 text-center text-xs text-[#64748B] dark:text-[#848077]">
                  {tr(
                    'Нет задач по выбранному фильтру. Попробуйте очистить поиск.',
                    'Шүүлтүүрт тохирох даалгавар олдсонгүй.',
                    'No matching tasks. Clear search or widen filters.'
                  )}
                </div>
              ) : (
                filteredTasks.map((task) => {
                  const isActive = task.id === activeTask.id;
                  const isSolved = progress.solvedIds.includes(task.id);
                  const isWrong = checkedResults[task.id]?.isCorrect === false;
                  return (
                    <button
                      key={task.id}
                      type="button"
                      onClick={() => {
                        setSelectedTaskId(task.id);
                        setAiVariantText(null);
                      }}
                      className={`w-full text-left px-4 py-3 transition-colors cursor-pointer flex items-start justify-between gap-2.5 ${
                        isActive
                          ? 'bg-white dark:bg-[#191D24]'
                          : 'hover:bg-white/70 dark:hover:bg-[#161920]'
                      }`}
                    >
                      <div className="min-w-0 space-y-1">
                        <div className="flex flex-wrap items-center gap-1.5 text-[10px] font-mono">
                          <span
                            className={`px-1.5 py-0.5 rounded font-semibold ${
                              task.exam === 'ege'
                                ? 'bg-indigo-500/15 text-indigo-700 dark:text-indigo-300'
                                : 'bg-teal-500/15 text-teal-700 dark:text-teal-300'
                            }`}
                          >
                            {task.exam === 'oge' ? 'ОГЭ' : 'ЕГЭ'} №{task.kimNumber}
                          </span>
                          <span className="text-[#64748B] dark:text-[#848077]">
                            {FIPI_SUBJECT_META[task.subject].label[lang]}
                          </span>
                        </div>
                        <div className="text-xs font-semibold text-[#0F172A] dark:text-[#F4F1EA] leading-snug line-clamp-2">
                          {task.title[lang]}
                        </div>
                      </div>

                      <div className="shrink-0 mt-0.5">
                        {isSolved ? (
                          <CheckCircle2 className="w-4 h-4 text-[#059669] dark:text-[#34D399]" />
                        ) : isWrong ? (
                          <XCircle className="w-4 h-4 text-[#DC2626] dark:text-[#F87171]" />
                        ) : (
                          <ChevronRight
                            className={`w-4 h-4 ${
                              isActive ? 'text-[#1D4ED8] dark:text-[#60A5FA]' : 'text-[#94A3B8]'
                            }`}
                          />
                        )}
                      </div>
                    </button>
                  );
                })
              )}
            </div>
          </div>

          {/* Right Column: Active Problem Solver & Stepwise FIPI Verification (8 cols) */}
          <div className="lg:col-span-8 rounded-xl border border-[#CBD5E1] dark:border-[#262A33] bg-white dark:bg-[#121418] p-5 sm:p-6 space-y-5 shadow-sm">
            {/* Task Metadata Header */}
            <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#E2E8F0] dark:border-[#262A33] pb-4">
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono">
                  <span className="px-2 py-0.5 rounded bg-[#1D4ED8]/10 text-[#1D4ED8] dark:text-[#60A5FA] font-semibold">
                    {activeTask.exam === 'oge'
                      ? tr('ОГЭ · 9 класс', 'ОГЭ · 9-р анги', 'OGE Grade 9')
                      : tr('ЕГЭ · 11 класс', 'ЕГЭ · 11-р анги', 'EGE Grade 11')}{' '}
                    · №{activeTask.kimNumber}
                  </span>
                  <span className="text-[#475569] dark:text-[#B8B3A8]">
                    {FIPI_SUBJECT_META[activeTask.subject].label[lang]}
                  </span>
                  <span className="text-[#64748B] dark:text-[#848077]">·</span>
                  <span className="text-[#64748B] dark:text-[#848077]">{activeTask.fipiCode}</span>
                </div>
                <h3 className="font-serif text-xl sm:text-2xl font-bold text-[#0F172A] dark:text-[#F4F1EA]">
                  {activeTask.title[lang]}
                </h3>
                <div className="text-xs text-[#64748B] dark:text-[#848077]">
                  {activeTask.topic[lang]} · {FIPI_DIFFICULTY_META[activeTask.difficulty][lang]}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                {supportsParametricFipiVariant(activeTask.id) && (
                  <button
                    type="button"
                    onClick={() => handleGenerateParametric(baseActiveTask)}
                    className="px-3 py-1.5 rounded-lg border border-[#1D4ED8]/40 bg-[#1D4ED8]/10 text-[#1D4ED8] dark:text-[#60A5FA] hover:bg-[#1D4ED8]/15 text-xs font-semibold flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    <span>{tr('Новые числа ∞', 'Шинэ тоо ∞', 'Fresh Numbers ∞')}</span>
                  </button>
                )}
                <a
                  href={activeFipiSubjectUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-3 py-1.5 rounded-lg border border-[#CBD5E1] dark:border-[#262A33] text-xs font-medium text-[#1D4ED8] dark:text-[#60A5FA] hover:bg-[#F8FAFC] dark:hover:bg-[#1A1D23] flex items-center gap-1.5 shrink-0"
                >
                  <span>{tr('Открытый банк ФИПИ', 'ФИПИ нээлттэй сан', 'FIPI Bank')}</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>
            </div>

            {/* Task Statement */}
            <div className="p-4 sm:p-5 rounded-xl bg-[#F8FAFC] dark:bg-[#0D1016] border border-[#E2E8F0] dark:border-[#262A33] text-sm sm:text-base text-[#0F172A] dark:text-[#F4F1EA] leading-relaxed">
              <ScientificMarkdown content={activeTask.statement[lang]} />
            </div>

            {/* Hint Toggle + Workspace Drawer Controls */}
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() =>
                    setShowHintMap((prev) => ({ ...prev, [activeTask.id]: !prev[activeTask.id] }))
                  }
                  className="text-xs font-medium text-[#D97706] dark:text-[#FBBF24] hover:underline flex items-center gap-1.5 cursor-pointer"
                >
                  <Lightbulb className="w-3.5 h-3.5" />
                  <span>
                    {activeHintOpen
                      ? tr('Скрыть подсказку формулой', 'Томьёоны санаа нуух', 'Hide formula hint')
                      : tr('Показать формулу-подсказку', 'Томьёоны санаа харах', 'Show formula hint')}
                  </span>
                </button>

                <div className="flex flex-wrap items-center gap-1.5">
                  {(
                    [
                      {
                        id: 'scratchpad',
                        icon: PenTool,
                        label: tr('Черновик', 'Ноорог', 'Scratchpad'),
                      },
                      {
                        id: 'calculator',
                        icon: Calculator,
                        label: tr('Калькулятор', 'Тооны машин', 'Calculator'),
                      },
                      {
                        id: 'reference',
                        icon: BookOpen,
                        label: tr('Справочник', 'Лавлах', 'Formulas'),
                      },
                    ] as const
                  ).map((tool) => {
                    const Icon = tool.icon;
                    const isOpen = activeTool === tool.id;
                    return (
                      <button
                        key={tool.id}
                        type="button"
                        onClick={() => setActiveTool(isOpen ? 'none' : tool.id)}
                        className={`px-2.5 py-1 rounded-md border text-xs font-medium flex items-center gap-1.5 cursor-pointer whitespace-nowrap transition-colors ${
                          isOpen
                            ? 'bg-[#0F172A] dark:bg-[#F4F1EA] text-white dark:text-[#0B0C0E] border-transparent'
                            : 'bg-[#F8FAFC] dark:bg-[#0D1016] border-[#CBD5E1] dark:border-[#262A33] text-[#475569] dark:text-[#B8B3A8] hover:border-[#1D4ED8]/60'
                        }`}
                      >
                        <Icon className="w-3.5 h-3.5" />
                        <span>{tool.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {activeHintOpen && (
                <div className="p-3 rounded-lg border border-amber-500/30 bg-amber-500/5 text-xs sm:text-sm text-[#0F172A] dark:text-[#F4F1EA]">
                  <ScientificMarkdown content={activeTask.formulaHint[lang]} />
                </div>
              )}

              <FipiWorkspaceTools
                activeTool={activeTool}
                subject={activeTask.subject}
                onClose={() => setActiveTool('none')}
                onInsertAnswer={(val) =>
                  setAnswerInputs((prev) => ({ ...prev, [activeTask.id]: val }))
                }
              />
            </div>

            {/* Interactive Choice Options when task has discrete choices */}
            {activeTask.answerType === 'choice' && activeTask.choices && activeTask.choices.length > 0 && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {activeTask.choices.map((ch) => {
                  const selected = (answerInputs[activeTask.id] || '').trim() === ch.id;
                  return (
                    <button
                      key={ch.id}
                      type="button"
                      onClick={() =>
                        setAnswerInputs((prev) => ({ ...prev, [activeTask.id]: ch.id }))
                      }
                      className={`text-left p-3 rounded-lg border text-xs sm:text-sm transition-colors cursor-pointer flex items-start gap-2.5 ${
                        selected
                          ? 'border-[#1D4ED8] bg-[#1D4ED8]/10 text-[#0F172A] dark:text-[#F4F1EA]'
                          : 'border-[#CBD5E1] dark:border-[#262A33] bg-[#F8FAFC] dark:bg-[#0D1016] text-[#334155] dark:text-[#CBD5E1] hover:border-[#1D4ED8]/60'
                      }`}
                    >
                      <span
                        className={`w-5 h-5 rounded font-mono text-[11px] font-bold flex items-center justify-center shrink-0 mt-0.5 ${
                          selected
                            ? 'bg-[#1D4ED8] text-white'
                            : 'bg-[#E2E8F0] dark:bg-[#1E2430] text-[#475569] dark:text-[#94A3B8]'
                        }`}
                      >
                        {ch.id}
                      </span>
                      <span className="leading-snug">{ch.label[lang]}</span>
                    </button>
                  );
                })}
              </div>
            )}

            {/* Answer Input & Check Row */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleCheckAnswer(activeTask);
              }}
              className="flex flex-col sm:flex-row gap-2.5"
            >
              <div className="relative flex-1">
                <input
                  type="text"
                  value={answerInputs[activeTask.id] || ''}
                  onChange={(e) =>
                    setAnswerInputs((prev) => ({ ...prev, [activeTask.id]: e.target.value }))
                  }
                  placeholder={
                    activeTask.answerType === 'choice'
                      ? tr('Выберите вариант выше или введите номер (1–4)...', 'Дээрх хариунаас сонгох эсвэл 1–4 тоо оруул...', 'Click an option above or enter 1–4...')
                      : activeTask.answerType === 'sequence'
                      ? tr('Введите цифры слитно (напр. 1423)', 'Цифрүүдийг нийлүүлж бич (ж.нь 1423)', 'Enter sequence digits (e.g. 1423)')
                      : tr('Введите ответ (число или десятичная дробь)...', 'Хариугаа оруулна уу (тоо)...', 'Enter your numeric answer...')
                  }
                  className="w-full px-3.5 py-2.5 pr-16 rounded-lg border border-[#CBD5E1] dark:border-[#2E3440] bg-white dark:bg-[#0D1016] text-sm font-mono text-[#0F172A] dark:text-[#F4F1EA] focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/40"
                />
                {activeTask.unit && (
                  <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-mono text-[#64748B] dark:text-[#848077]">
                    {activeTask.unit[lang]}
                  </span>
                )}
              </div>

              <button
                type="submit"
                className="px-4 py-2.5 rounded-lg bg-[#1D4ED8] hover:bg-[#1E40AF] text-white text-xs sm:text-sm font-semibold flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>{tr('Проверить ответ', 'Хариу шалгах', 'Check Answer')}</span>
              </button>

              <button
                type="button"
                onClick={() =>
                  setShowSolutionMap((prev) => ({ ...prev, [activeTask.id]: !prev[activeTask.id] }))
                }
                className="px-3.5 py-2.5 rounded-lg border border-[#CBD5E1] dark:border-[#262A33] bg-[#F8FAFC] dark:bg-[#1A1D23] hover:bg-[#E2E8F0] dark:hover:bg-[#232830] text-xs font-semibold text-[#0F172A] dark:text-[#F4F1EA] flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
              >
                <HelpCircle className="w-3.5 h-3.5 text-[#1D4ED8] dark:text-[#60A5FA]" />
                <span>
                  {activeSolutionOpen
                    ? tr('Скрыть разбор', 'Тайлбар нуух', 'Hide Solution')
                    : tr('Пошаговый разбор', 'Алхамчилсан бодолт', 'Step-by-Step Solution')}
                </span>
              </button>
            </form>

            {/* Evaluation Verdict */}
            {activeCheck && (
              <div
                className={`p-3.5 rounded-lg border text-xs sm:text-sm flex items-start gap-2.5 ${
                  activeCheck.isCorrect
                    ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-900 dark:text-emerald-200'
                    : 'border-rose-500/40 bg-rose-500/10 text-rose-900 dark:text-rose-200'
                }`}
              >
                {activeCheck.isCorrect ? (
                  <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-emerald-600 dark:text-emerald-400" />
                ) : (
                  <XCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-600 dark:text-rose-400" />
                )}
                <div className="space-y-1">
                  <div className="font-semibold">
                    {activeCheck.isCorrect
                      ? tr('Верно! Балл КИМ засчитан.', 'Зөв байна! Оноо тооцогдлоо.', 'Correct! Exam credit awarded.')
                      : tr(
                          'Ответ пока не совпадает со стандартом ФИПИ.',
                          'Хариу ФИПИ-ийн жишиг хариутай таарахгүй байна.',
                          'Answer does not match the FIPI key yet.'
                        )}
                  </div>
                  <div className="text-xs opacity-90">
                    {activeCheck.isCorrect ? (
                      <span>
                        {tr('Эталонный ответ:', 'Зөв хариу:', 'Expected:')}{' '}
                        <strong className="font-mono">{activeCheck.normalizedExpected}</strong>
                        {activeTask.unit ? ` ${activeTask.unit[lang]}` : ''}
                      </span>
                    ) : (
                      <span>
                        {tr(
                          'Попробуйте сверить единицы СИ или откройте пошаговый разбор ниже.',
                          'СИ нэгжээ шалгаад эсвэл доорх алхамчилсан бодолтыг нээж харна уу.',
                          'Check unit conversions or open the step-by-step derivation below.'
                        )}
                      </span>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* Step-by-Step FIPI Solution Panel */}
            {activeSolutionOpen && (
              <div className="p-4 sm:p-5 rounded-xl border border-[#CBD5E1] dark:border-[#262A33] bg-[#F8FAFC] dark:bg-[#0D1016] space-y-3">
                <div className="flex items-center justify-between text-xs font-mono uppercase tracking-wider text-[#1D4ED8] dark:text-[#60A5FA]">
                  <span>{tr('Официальный алгоритм решения', 'Алхамчилсан бодолтын заавар', 'Solution Walkthrough')}</span>
                  <span>
                    {tr('Ответ:', 'Хариу:', 'Answer:')} {activeTask.expectedAnswer}{' '}
                    {activeTask.unit ? activeTask.unit[lang] : ''}
                  </span>
                </div>
                <ol className="space-y-2.5 text-xs sm:text-sm text-[#0F172A] dark:text-[#E2E8F0]">
                  {activeTask.solutionSteps.map((step, idx) => (
                    <li key={idx} className="flex gap-2.5">
                      <span className="font-mono text-xs font-bold text-[#1D4ED8] dark:text-[#60A5FA] mt-0.5 shrink-0">
                        0{idx + 1}.
                      </span>
                      <div className="min-w-0 flex-1">
                        <ScientificMarkdown content={step[lang]} />
                      </div>
                    </li>
                  ))}
                </ol>
                <div className="pt-2 border-t border-[#E2E8F0] dark:border-[#262A33] text-xs text-[#475569] dark:text-[#B8B3A8]">
                  <strong className="text-[#0F172A] dark:text-[#F4F1EA]">
                    {tr('Комментарий эксперта:', 'Шалгагчийн зөвлөмж:', 'Examiner Note:')}{' '}
                  </strong>
                  <ScientificMarkdown content={activeTask.explanation[lang]} />
                </div>
              </div>
            )}

            {/* Action Bridges: Ask Archi + Generate Similar AI Task + 3D Lab Bridge + Prev/Next */}
            <div className="pt-2 border-t border-[#E2E8F0] dark:border-[#262A33] flex flex-wrap items-center justify-between gap-2.5">
              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => {
                    const attempt = answerInputs[activeTask.id] || '';
                    onOpenAiTeacher(
                      tr(
                        `Помоги разобрать задание ${activeTask.exam === 'oge' ? 'ОГЭ' : 'ЕГЭ'} №${activeTask.kimNumber} (${FIPI_SUBJECT_META[activeTask.subject].label.ru}) из банка ФИПИ: "${activeTask.statement.ru}". ${
                          attempt ? `Мой ответ сейчас: ${attempt}.` : 'Начни с наводящего вопроса без готового ответа.'
                        }`,
                        `${activeTask.exam === 'oge' ? 'ОГЭ' : 'ЕГЭ'} №${activeTask.kimNumber} бодлогыг (${FIPI_SUBJECT_META[activeTask.subject].label.mn}) задлахад туслаач: "${activeTask.statement.mn}".`,
                        `Help me work through ${activeTask.exam === 'oge' ? 'OGE' : 'EGE'} #${activeTask.kimNumber} (${FIPI_SUBJECT_META[activeTask.subject].label.en}): "${activeTask.statement.en}". ${
                          attempt ? `My current answer is: ${attempt}.` : 'Start with a guiding Socratic hint.'
                        }`
                      )
                    );
                  }}
                  className="px-3.5 py-2 rounded-lg bg-[#0F172A] dark:bg-[#F4F1EA] text-white dark:text-[#0B0C0E] text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                >
                  <BrainCircuit className="w-3.5 h-3.5" />
                  <span>{tr('Разобрать с Архи', 'Архитай хамт бодох', 'Solve with Archi')}</span>
                </button>

                <button
                  type="button"
                  onClick={() => handleGenerateSimilarWithAi(activeTask)}
                  disabled={aiVariantLoading}
                  className="px-3.5 py-2 rounded-lg border border-[#7C3AED]/40 bg-[#7C3AED]/10 text-[#6D28D9] dark:text-[#C4B5FD] hover:bg-[#7C3AED]/15 text-xs font-semibold flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>
                    {aiVariantLoading
                      ? tr('Составляем вариант...', 'Бодлого үүсгэж байна...', 'Generating...')
                      : tr('Похожая задача от ИИ', 'Төстэй бодлого үүсгэх (AI)', 'Generate Similar Task')}
                  </span>
                </button>

                {activeTask.relatedSectionId && (
                  <button
                    type="button"
                    onClick={() => {
                      if (activeTask.relatedSectionId === 'lab-3d' && onOpen3DLabWithPreset) {
                        const preset = getFipiLab3dPreset(activeTask);
                        if (preset) {
                          onOpen3DLabWithPreset(preset);
                          return;
                        }
                      }
                      onNavigateSection(activeTask.relatedSectionId!);
                    }}
                    className="px-3.5 py-2 rounded-lg border border-[#0D9488]/40 bg-[#0D9488]/10 text-[#0F766E] dark:text-[#5EEAD4] hover:bg-[#0D9488]/15 text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                  >
                    <FlaskConical className="w-3.5 h-3.5" />
                    <span>
                      {activeTask.relatedSectionId === 'lab-3d'
                        ? tr('Проверить опыт в 3D-лабе', '3D лабораторид шалгах', 'Test in 3D Lab')
                        : activeTask.relatedSectionId === 'simulation-labs'
                        ? tr('Открыть симулятор', 'Симулятор нээх', 'Open Simulator')
                        : tr('Открыть доску для чертежа', 'Самбар нээх', 'Open Whiteboard')}
                    </span>
                  </button>
                )}
              </div>

              {filteredTasks.length > 1 && (
                <div className="flex items-center gap-1.5 text-xs font-mono tabular-nums">
                  <button
                    type="button"
                    disabled={activeIndex === 0}
                    onClick={() => {
                      const prevTask = filteredTasks[activeIndex - 1];
                      if (prevTask) {
                        setSelectedTaskId(prevTask.id);
                        setAiVariantText(null);
                      }
                    }}
                    className="px-2.5 py-1.5 rounded-lg border border-[#CBD5E1] dark:border-[#262A33] text-[#475569] dark:text-[#B8B3A8] hover:text-[#0F172A] dark:hover:text-white disabled:opacity-40 cursor-pointer flex items-center gap-1"
                  >
                    <ChevronLeft className="w-3.5 h-3.5" />
                    <span className="font-sans font-medium">{tr('Назад', 'Өмнөх', 'Prev')}</span>
                  </button>
                  <span className="px-1.5 text-[#64748B] dark:text-[#848077]">
                    {activeIndex + 1}/{filteredTasks.length}
                  </span>
                  <button
                    type="button"
                    disabled={activeIndex >= filteredTasks.length - 1}
                    onClick={() => {
                      const nextTask = filteredTasks[activeIndex + 1];
                      if (nextTask) {
                        setSelectedTaskId(nextTask.id);
                        setAiVariantText(null);
                      }
                    }}
                    className="px-2.5 py-1.5 rounded-lg border border-[#CBD5E1] dark:border-[#262A33] text-[#475569] dark:text-[#B8B3A8] hover:text-[#0F172A] dark:hover:text-white disabled:opacity-40 cursor-pointer flex items-center gap-1"
                  >
                    <span className="font-sans font-medium">{tr('Далее', 'Дараах', 'Next')}</span>
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}
            </div>

            {aiVariantText && (
              <div className="p-4 rounded-xl border border-[#7C3AED]/30 bg-[#7C3AED]/5 text-xs sm:text-sm text-[#0F172A] dark:text-[#F4F1EA] space-y-2">
                <div className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[#6D28D9] dark:text-[#C4B5FD]">
                  {tr('Свежая тренировочная задача по прототипу ФИПИ', 'ФИПИ загварын шинэ даалгавар', 'AI-Generated FIPI Variant')}
                </div>
                <ScientificMarkdown content={aiVariantText} />
              </div>
            )}

            {/* Variant completion banner */}
            {variantMode && variantScore.total > 0 && (
              <div className="p-3 rounded-lg border border-[#E2E8F0] dark:border-[#262A33] bg-[#F8FAFC] dark:bg-[#0D1016] flex flex-wrap items-center justify-between gap-2 text-xs">
                <div className="flex items-center gap-2 font-medium text-[#0F172A] dark:text-[#F4F1EA]">
                  <Award className="w-4 h-4 text-[#1D4ED8] dark:text-[#60A5FA]" />
                  <span>
                    {variantFinished
                      ? tr('Вариант завершён!', 'Сорил дууслаа!', 'Exam Variant Finished!')
                      : tr('Прогресс экзамена:', 'Сорилын явц:', 'Exam progress:')}{' '}
                    <strong className="font-mono tabular-nums">
                      {variantScore.correct} / {variantScore.total}
                    </strong>
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => handleStartVariant(variantSize)}
                  className="text-xs font-semibold text-[#1D4ED8] dark:text-[#60A5FA] hover:underline cursor-pointer"
                >
                  {tr(`Собрать новый вариант (${variantSize}) →`, `Шинэ сорил (${variantSize}) →`, `New Variant (${variantSize}) →`)}
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
};
