import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Award,
  BookOpen,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Compass,
  Lightbulb,
  MessageSquare,
  Play,
  RefreshCw,
  RotateCcw,
  ShieldCheck,
  Target,
  Trophy,
  XCircle,
} from 'lucide-react';
import {
  computeOgeGrade,
  evaluateOgeAnswer,
  generateOgeVariant,
  OGE_MATH_CHEAT_SHEET,
  OGE_MATH_TASKS,
  type OgeMathTask,
} from '../../data/ogeMathMastery.ts';
import { useLanguage } from '../../i18n/LanguageContext.tsx';
import { ScientificMarkdown } from '../ScientificMarkdown.tsx';
import { OgeMathDiagrams } from './OgeMathDiagrams.tsx';

type StudioTab = 'trainer' | 'mock' | 'geometry' | 'cheatsheet' | 'plan';
type TrainerFilter = 'all' | 'part1' | 'geometry' | 'part2' | 'wrong';

interface OgeStoredProgress {
  solvedPoints: Record<string, number>; // task.id -> 1 or 2
  wrongIds: string[];
  streak: number;
  bestStreak: number;
  mockBestScore: number;
  mockBestGrade: 2 | 3 | 4 | 5;
}

const STORAGE_KEY = 'bilimora_oge_math_5_v1';
const OFFICIAL_DURATION_SEC = 235 * 60; // 3h 55m

function loadStoredProgress(): OgeStoredProgress {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return {
        solvedPoints: {},
        wrongIds: [],
        streak: 0,
        bestStreak: 0,
        mockBestScore: 0,
        mockBestGrade: 2,
      };
    }
    const p = JSON.parse(raw);
    return {
      solvedPoints: p && typeof p.solvedPoints === 'object' && p.solvedPoints ? p.solvedPoints : {},
      wrongIds: Array.isArray(p?.wrongIds) ? p.wrongIds : [],
      streak: typeof p?.streak === 'number' ? p.streak : 0,
      bestStreak: typeof p?.bestStreak === 'number' ? p.bestStreak : 0,
      mockBestScore: typeof p?.mockBestScore === 'number' ? p.mockBestScore : 0,
      mockBestGrade:
        p?.mockBestGrade === 5 || p?.mockBestGrade === 4 || p?.mockBestGrade === 3 ? p.mockBestGrade : 2,
    };
  } catch {
    return {
      solvedPoints: {},
      wrongIds: [],
      streak: 0,
      bestStreak: 0,
      mockBestScore: 0,
      mockBestGrade: 2,
    };
  }
}

function formatClock(totalSec: number): string {
  const s = Math.max(0, totalSec);
  const hh = Math.floor(s / 3600);
  const mm = Math.floor((s % 3600) / 60);
  const ss = s % 60;
  return `${hh}:${String(mm).padStart(2, '0')}:${String(ss).padStart(2, '0')}`;
}

interface OgeMathTrainerSectionProps {
  onOpenAiTeacher: (presetPrompt?: string) => void;
}

export const OgeMathTrainerSection: React.FC<OgeMathTrainerSectionProps> = ({
  onOpenAiTeacher,
}) => {
  const { lang, tr } = useLanguage();
  const [tab, setTab] = useState<StudioTab>('trainer');
  const [filter, setFilter] = useState<TrainerFilter>('all');
  const [progress, setProgress] = useState<OgeStoredProgress>(loadStoredProgress);

  const [selectedTaskId, setSelectedTaskId] = useState<string>(OGE_MATH_TASKS[0].id);
  const [variantCounters, setVariantCounters] = useState<Record<string, number>>({});
  const [variantInstances, setVariantInstances] = useState<Record<string, OgeMathTask>>({});

  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [results, setResults] = useState<Record<string, { isCorrect: boolean; expected: string }>>({});
  const [showHint, setShowHint] = useState<Record<string, boolean>>({});
  const [showSolution, setShowSolution] = useState<Record<string, boolean>>({});

  // Full 25-task Mock Exam state
  const [mockActive, setMockActive] = useState(false);
  const [mockFinished, setMockFinished] = useState(false);
  const [mockSeed, setMockSeed] = useState(1);
  const [mockTasks, setMockTasks] = useState<OgeMathTask[]>([]);
  const [mockIndex, setMockIndex] = useState(0);
  const [mockAnswers, setMockAnswers] = useState<Record<string, string>>({});
  const [mockPart2Scores, setMockPart2Scores] = useState<Record<string, 0 | 1 | 2>>({});
  const [mockRevealPart2, setMockRevealPart2] = useState<Record<string, boolean>>({});
  const [mockSecondsLeft, setMockSecondsLeft] = useState(OFFICIAL_DURATION_SEC);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
    } catch {
      // Ignore quota errors
    }
  }, [progress]);

  // Official Mock Timer
  useEffect(() => {
    if (!mockActive || mockFinished) return;
    const id = window.setInterval(() => {
      setMockSecondsLeft((prev) => {
        if (prev <= 1) {
          setMockFinished(true);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [mockActive, mockFinished]);

  const gradeSummary = useMemo(() => {
    let alg = 0;
    let geo = 0;
    let p2 = 0;
    for (const task of OGE_MATH_TASKS) {
      const pts = Math.min(task.points, progress.solvedPoints[task.id] || 0);
      if (pts <= 0) continue;
      if (task.block === 'geometry') geo += pts;
      else alg += pts;
      if (task.part === 2) p2 += pts;
    }
    return computeOgeGrade(alg, geo, p2);
  }, [progress.solvedPoints]);

  const filteredTasks = useMemo(() => {
    if (tab === 'geometry') {
      return OGE_MATH_TASKS.filter((t) => t.block === 'geometry' && t.part === 1);
    }
    return OGE_MATH_TASKS.filter((t) => {
      if (filter === 'part1') return t.part === 1;
      if (filter === 'geometry') return t.block === 'geometry';
      if (filter === 'part2') return t.part === 2;
      if (filter === 'wrong') return progress.wrongIds.includes(t.id);
      return true;
    });
  }, [tab, filter, progress.wrongIds]);

  useEffect(() => {
    if (filteredTasks.length > 0 && !filteredTasks.some((t) => t.id === selectedTaskId)) {
      setSelectedTaskId(filteredTasks[0].id);
    }
  }, [filteredTasks, selectedTaskId]);

  const baseTask = useMemo(
    () => filteredTasks.find((t) => t.id === selectedTaskId) || filteredTasks[0] || OGE_MATH_TASKS[0],
    [filteredTasks, selectedTaskId]
  );

  const activeTask = variantInstances[baseTask.id] || baseTask;
  const activeIdx = Math.max(0, filteredTasks.findIndex((t) => t.id === baseTask.id));

  const mockSummary = useMemo(() => {
    const pool = mockTasks.length > 0 ? mockTasks : OGE_MATH_TASKS;
    let alg = 0;
    let geo = 0;
    let p2 = 0;
    for (const t of pool) {
      if (t.part === 1) {
        const ok = evaluateOgeAnswer(t, mockAnswers[t.id] || '').isCorrect;
        if (ok) {
          if (t.block === 'geometry') geo += 1;
          else alg += 1;
        }
      } else {
        const pts = mockPart2Scores[t.id] ?? (evaluateOgeAnswer(t, mockAnswers[t.id] || '').isCorrect ? 2 : 0);
        if (t.block === 'geometry') geo += pts;
        else alg += pts;
        p2 += pts;
      }
    }
    return computeOgeGrade(alg, geo, p2);
  }, [mockTasks, mockAnswers, mockPart2Scores]);

  const handleGenerateNewNumbers = (taskBase: OgeMathTask) => {
    const nextNum = (variantCounters[taskBase.id] ?? 1) + 1;
    const fresh = generateOgeVariant(taskBase, nextNum);
    setVariantCounters((prev) => ({ ...prev, [taskBase.id]: nextNum }));
    setVariantInstances((prev) => ({ ...prev, [taskBase.id]: fresh }));
    setAnswers((prev) => ({ ...prev, [taskBase.id]: '' }));
    setResults((prev) => {
      const next = { ...prev };
      delete next[taskBase.id];
      return next;
    });
    setShowSolution((prev) => ({ ...prev, [taskBase.id]: false }));
  };

  const handleCheckTask = (task: OgeMathTask) => {
    const raw = answers[task.id] || '';
    const check = evaluateOgeAnswer(task, raw);
    setResults((prev) => ({ ...prev, [task.id]: { isCorrect: check.isCorrect, expected: check.normalizedExpected } }));
    setProgress((prev) => {
      if (check.isCorrect) {
        const nextStreak = prev.streak + 1;
        return {
          ...prev,
          solvedPoints: {
            ...prev.solvedPoints,
            [task.id]: Math.max(prev.solvedPoints[task.id] || 0, task.points),
          },
          wrongIds: prev.wrongIds.filter((id) => id !== task.id),
          streak: nextStreak,
          bestStreak: Math.max(prev.bestStreak, nextStreak),
        };
      }
      return {
        ...prev,
        wrongIds: prev.wrongIds.includes(task.id) ? prev.wrongIds : [...prev.wrongIds, task.id],
        streak: 0,
      };
    });
  };

  const handleSelfGradePart2 = (task: OgeMathTask, pts: 0 | 1 | 2) => {
    setProgress((prev) => ({
      ...prev,
      solvedPoints: {
        ...prev.solvedPoints,
        [task.id]: Math.max(prev.solvedPoints[task.id] || 0, pts),
      },
      wrongIds: pts === 2 ? prev.wrongIds.filter((id) => id !== task.id) : prev.wrongIds.includes(task.id) ? prev.wrongIds : [...prev.wrongIds, task.id],
    }));
  };

  const handleStartMock = () => {
    const nextSeed = mockSeed + 1;
    setMockSeed(nextSeed);
    const freshSet = OGE_MATH_TASKS.map((t) => (t.hasGenerator ? generateOgeVariant(t, nextSeed) : t));
    setMockTasks(freshSet);
    setMockIndex(0);
    setMockAnswers({});
    setMockPart2Scores({});
    setMockRevealPart2({});
    setMockSecondsLeft(OFFICIAL_DURATION_SEC);
    setMockFinished(false);
    setMockActive(true);
    setTab('mock');
  };

  const handleFinishMock = () => {
    setMockFinished(true);
    setProgress((prev) => ({
      ...prev,
      mockBestScore: Math.max(prev.mockBestScore, mockSummary.totalPoints),
      mockBestGrade: mockSummary.grade > prev.mockBestGrade ? mockSummary.grade : prev.mockBestGrade,
    }));
  };

  const askTutor = (task: OgeMathTask, userAttempt?: string) => {
    const attemptLine = userAttempt?.trim()
      ? tr(` Мой ответ: «${userAttempt.trim()}».`, ` Миний хариу: «${userAttempt.trim()}».`, ` My answer: "${userAttempt.trim()}".`)
      : '';
    onOpenAiTeacher(
      tr(
        `Помоги разобраться с задачей ОГЭ по математике №${task.kimNumber} (${task.topic.ru}), чтобы сдать на 5: ${task.statement.ru}${attemptLine} Объясни по шагам и укажи ловушки ФИПИ.`,
        `ОГЭ математик №${task.kimNumber} бодлогыг тайлбарлаж өгнө үү: ${task.statement.mn}${attemptLine}`,
        `Help me master OGE Math task #${task.kimNumber} (${task.topic.en}): ${task.statement.en}${attemptLine} Explain step by step and highlight exam traps.`
      )
    );
  };

  const gradeBadgeStyle =
    gradeSummary.grade === 5
      ? 'bg-emerald-600 text-white'
      : gradeSummary.grade === 4
      ? 'bg-[#1D4ED8] text-white'
      : gradeSummary.grade === 3
      ? 'bg-amber-600 text-white'
      : 'bg-rose-600 text-white';

  return (
    <section
      id="oge-math"
      className="py-16 sm:py-20 bg-[#F8FAFC] dark:bg-[#0E1014] border-t border-[#E2E8F0] dark:border-[#262A33]"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
        {/* Header & Live Grade-5 Predictor */}
        <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-4">
          <div className="space-y-2 max-w-2xl">
            <div className="inline-flex items-center gap-2 text-xs font-mono uppercase tracking-widest text-[#1D4ED8] dark:text-[#60A5FA]">
              <Trophy className="w-3.5 h-3.5" />
              <span>{tr('ОГЭ Математика · План на «5»', 'ОГЭ Математик · «5» зорилт', 'OGE Math · Grade 5 Studio')}</span>
            </div>
            <h2 className="font-serif text-3xl sm:text-4xl font-bold tracking-tight text-[#0F172A] dark:text-[#F4F1EA]">
              {tr('Тренажёр ОГЭ по математике №1–25', 'ОГЭ математик дасгалжуулагч №1–25', 'OGE Math Trainer #1–25')}
            </h2>
            <p className="text-sm text-[#475569] dark:text-[#B8B3A8]">
              {tr(
                'Все 25 номеров ФИПИ (31 балл), бесконечные варианты с новыми числами, чертежи SVG, ловушки экзамена, проверка геометрии (минимум 2 балла!) и полный пробник на 3 ч 55 мин.',
                'ФИПИ-ийн 25 бодлого (31 оноо), хязгааргүй хувилбар, SVG зураг, геометрийн ≥ 2 онооны хяналт, бүрэн сорил.',
                'All 25 official FIPI slots (31 pts), infinite fresh numbers, SVG diagrams, exam traps, mandatory ≥2 geometry check, and full mock exam.'
              )}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-3 px-4 py-2.5 rounded-xl border border-[#E2E8F0] dark:border-[#262A33] bg-white dark:bg-[#121418]">
              <div className={`w-10 h-10 rounded-lg font-mono text-xl font-black flex items-center justify-center tabular-nums ${gradeBadgeStyle}`}>
                {gradeSummary.grade}
              </div>
              <div className="text-xs space-y-0.5">
                <div className="font-mono font-bold text-[#0F172A] dark:text-[#F4F1EA] tabular-nums">
                  {gradeSummary.totalPoints} / 31 {tr('баллов', 'оноо', 'pts')}
                </div>
                <div className={`tabular-nums font-medium ${gradeSummary.geometryPassed ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'}`}>
                  {tr('Геометрия:', 'Геометр:', 'Geometry:')} {gradeSummary.geometryPoints}/2 {tr('мин.', 'доод', 'min')}
                  {!gradeSummary.geometryPassed && ` (${tr('риск «2»!', '«2» эрсдэл!', 'fail gate!')})`}
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={handleStartMock}
              className="inline-flex items-center gap-2 px-4 py-3 rounded-xl bg-[#1D4ED8] hover:bg-[#1E40AF] text-white text-sm font-semibold cursor-pointer transition-colors"
            >
              <Play className="w-4 h-4" />
              <span>{tr('Начать пробник (31 б.)', 'Сорил эхлүүлэх (31 о.)', 'Start Full Mock (31 pts)')}</span>
            </button>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="flex items-center gap-1 overflow-x-auto border-b border-[#E2E8F0] dark:border-[#262A33]">
          {([
            { id: 'trainer', label: tr('Тренажёр №1–25', 'Дасгал №1–25', 'Trainer #1–25'), icon: Target },
            { id: 'mock', label: tr('Пробник (31 б.)', 'Бүрэн сорил', 'Mock Exam'), icon: Clock },
            { id: 'geometry', label: tr('Блиц · Геометрия', 'Геометр блиц', 'Geometry Drill'), icon: Compass },
            { id: 'cheatsheet', label: tr('Шпаргалка ФИПИ', 'Лавлах / Цээжлэх', 'Cheat Sheet'), icon: BookOpen },
            { id: 'plan', label: tr('План на «5»', '«5» авах төлөвлөгөө', 'Grade 5 Plan'), icon: Award },
          ] as const).map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`inline-flex items-center gap-2 px-4 py-2.5 text-xs sm:text-sm font-semibold border-b-2 -mb-px whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                  active
                    ? 'border-[#1D4ED8] dark:border-[#3B82F6] text-[#0F172A] dark:text-[#F4F1EA]'
                    : 'border-transparent text-[#64748B] dark:text-[#848077] hover:text-[#0F172A] dark:hover:text-[#F4F1EA]'
                }`}
              >
                <Icon className="w-4 h-4" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>

        {/* ==================== TRAINER & GEOMETRY BLITZ ==================== */}
        {(tab === 'trainer' || tab === 'geometry') && (
          <div className="space-y-4">
            {tab === 'trainer' && (
              <div className="flex flex-wrap items-center gap-2">
                {([
                  { id: 'all', label: tr('Все (25)', 'Бүгд (25)', 'All (25)') },
                  { id: 'part1', label: tr('Часть 1 (19)', '1-р хэсэг (19)', 'Part 1 (19)') },
                  { id: 'geometry', label: tr('Геометрия (8)', 'Геометр (8)', 'Geometry (8)') },
                  { id: 'part2', label: tr('Часть 2 · на 5! (6)', '2-р хэсэг (6)', 'Part 2 (6)') },
                  { id: 'wrong', label: `${tr('Ошибки', 'Алдаа', 'Mistakes')} (${progress.wrongIds.length})` },
                ] as const).map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setFilter(f.id)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium border cursor-pointer transition-colors ${
                      filter === f.id
                        ? 'bg-[#0F172A] dark:bg-[#F4F1EA] text-white dark:text-[#0B0C0E] border-transparent'
                        : 'bg-white dark:bg-[#121418] text-[#475569] dark:text-[#B8B3A8] border-[#E2E8F0] dark:border-[#262A33] hover:border-[#1D4ED8]'
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
                <span className="ml-auto text-xs font-mono text-[#64748B] dark:text-[#9CA3AF] tabular-nums">
                  {tr('Серия:', 'Цуврал:', 'Streak:')} {progress.streak} · {tr('Рекорд:', 'Дээд:', 'Best:')} {progress.bestStreak}
                </span>
              </div>
            )}

            {tab === 'geometry' && (
              <div className="p-3.5 rounded-xl border border-amber-300 dark:border-amber-800/70 bg-amber-50 dark:bg-amber-950/30 flex items-start gap-3 text-xs text-amber-900 dark:text-amber-200">
                <ShieldCheck className="w-4 h-4 shrink-0 mt-0.5 text-amber-600 dark:text-amber-400" />
                <div>
                  <strong>{tr('Защита от автоматической двойки:', 'Геометрийн босго:', 'No-Fail Geometry Gate:')}</strong>{' '}
                  {tr(
                    'на ОГЭ нужно набрать минимум 2 балла по геометрии из №15–19 или №23–25. Прорешай эти 5 задач до автоматизма!',
                    'ОГЭ-д №15–19 эсвэл №23–25-аас заавал ≥ 2 оноо авах шаардлагатай.',
                    'You MUST score at least 2 points in Geometry (#15–19 or #23–25) or the exam is an automatic fail.'
                  )}
                </div>
              </div>
            )}

            {/* Task Number Grid */}
            <div className="flex flex-wrap gap-1.5">
              {filteredTasks.map((t) => {
                const earned = progress.solvedPoints[t.id] || 0;
                const isWrong = progress.wrongIds.includes(t.id);
                const isSelected = t.id === baseTask.id;
                const cls = isSelected
                  ? 'bg-[#1D4ED8] text-white border-[#1D4ED8]'
                  : earned >= t.points
                  ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-300 border-emerald-300 dark:border-emerald-800'
                  : isWrong
                  ? 'bg-rose-50 dark:bg-rose-950/40 text-rose-800 dark:text-rose-300 border-rose-300 dark:border-rose-800'
                  : 'bg-white dark:bg-[#121418] text-[#0F172A] dark:text-[#F4F1EA] border-[#E2E8F0] dark:border-[#262A33] hover:border-[#1D4ED8]';
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setSelectedTaskId(t.id)}
                    className={`min-w-[44px] px-2 py-1.5 rounded-lg border font-mono text-xs font-bold tabular-nums cursor-pointer transition-colors ${cls}`}
                    title={t.title[lang]}
                  >
                    №{t.kimNumber}
                    {t.part === 2 && <span className="ml-0.5 text-[10px] opacity-80">★</span>}
                  </button>
                );
              })}
            </div>

            {filteredTasks.length === 0 ? (
              <div className="p-8 rounded-2xl border border-[#E2E8F0] dark:border-[#262A33] bg-white dark:bg-[#121418] text-center text-sm text-[#64748B] dark:text-[#9CA3AF]">
                {tr('Ошибок пока нет — отличный темп! Переключись на «Все (25)».', 'Одоогоор алдаа алга — гайхалтай!', 'No mistakes yet — great pace!')}
              </div>
            ) : (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
                {/* Main Task Card */}
                <div className="lg:col-span-8 rounded-2xl border border-[#E2E8F0] dark:border-[#262A33] bg-white dark:bg-[#121418] p-5 sm:p-6 space-y-5">
                  <div className="flex flex-wrap items-start justify-between gap-3 pb-4 border-b border-[#E2E8F0] dark:border-[#262A33]">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono">
                        <span className="px-2 py-0.5 rounded bg-[#EFF6FF] dark:bg-[#1D4ED8]/20 text-[#1D4ED8] dark:text-[#60A5FA] font-bold">
                          {activeTask.fipiCode}
                        </span>
                        <span className="px-2 py-0.5 rounded bg-[#F1F5F9] dark:bg-[#1E222A] text-[#475569] dark:text-[#B8B3A8]">
                          {activeTask.points} {activeTask.points === 1 ? tr('балл', 'оноо', 'pt') : tr('балла', 'оноо', 'pts')}
                        </span>
                        <span className={`px-2 py-0.5 rounded font-semibold ${
                          activeTask.block === 'geometry'
                            ? 'bg-amber-100 dark:bg-amber-950/50 text-amber-800 dark:text-amber-300'
                            : 'bg-slate-100 dark:bg-[#1E222A] text-slate-700 dark:text-slate-300'
                        }`}>
                          {activeTask.block === 'geometry'
                            ? tr('Геометрия', 'Геометр', 'Geometry')
                            : activeTask.block === 'practical'
                            ? tr('Практика №1–5', 'Практик №1–5', 'Practical #1–5')
                            : tr('Алгебра', 'Алгебр', 'Algebra')}
                        </span>
                      </div>
                      <h3 className="font-serif text-xl sm:text-2xl font-bold text-[#0F172A] dark:text-[#F4F1EA]">
                        {activeTask.title[lang]}
                      </h3>
                    </div>

                    <div className="flex items-center gap-2">
                      {baseTask.hasGenerator && (
                        <button
                          type="button"
                          onClick={() => handleGenerateNewNumbers(baseTask)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#CBD5E1] dark:border-[#333946] bg-[#F8FAFC] dark:bg-[#1A1E26] text-xs font-semibold text-[#0F172A] dark:text-[#F4F1EA] hover:border-[#1D4ED8] cursor-pointer"
                        >
                          <RefreshCw className="w-3.5 h-3.5 text-[#1D4ED8]" />
                          <span>{tr('Другие числа', 'Шинэ тоо', 'New numbers')}</span>
                        </button>
                      )}
                      <button
                        type="button"
                        disabled={activeIdx <= 0}
                        onClick={() => setSelectedTaskId(filteredTasks[activeIdx - 1].id)}
                        className="p-1.5 rounded-lg border border-[#E2E8F0] dark:border-[#262A33] disabled:opacity-40 cursor-pointer"
                        aria-label={tr('Предыдущая задача', 'Өмнөх', 'Previous')}
                      >
                        <ChevronLeft className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        disabled={activeIdx >= filteredTasks.length - 1}
                        onClick={() => setSelectedTaskId(filteredTasks[activeIdx + 1].id)}
                        className="p-1.5 rounded-lg border border-[#E2E8F0] dark:border-[#262A33] disabled:opacity-40 cursor-pointer"
                        aria-label={tr('Следующая задача', 'Дараагийн', 'Next')}
                      >
                        <ChevronRight className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  {/* Statement + Diagram */}
                  <div className={`grid gap-5 ${activeTask.diagram ? 'sm:grid-cols-12 items-center' : 'grid-cols-1'}`}>
                    <div className={`${activeTask.diagram ? 'sm:col-span-7' : ''} text-sm sm:text-base text-[#0F172A] dark:text-[#F4F1EA] leading-relaxed`}>
                      <ScientificMarkdown content={activeTask.statement[lang]} />
                    </div>
                    {activeTask.diagram && (
                      <div className="sm:col-span-5">
                        <OgeMathDiagrams spec={activeTask.diagram} />
                      </div>
                    )}
                  </div>

                  {/* Choice or Numeric Input */}
                  {activeTask.answerType === 'choice' && activeTask.choices ? (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      {activeTask.choices.map((ch) => {
                        const selected = answers[baseTask.id] === ch.id;
                        return (
                          <button
                            key={ch.id}
                            type="button"
                            onClick={() => setAnswers((prev) => ({ ...prev, [baseTask.id]: ch.id }))}
                            className={`flex items-center gap-3 p-3 rounded-xl border text-left text-sm cursor-pointer transition-colors ${
                              selected
                                ? 'border-[#1D4ED8] bg-[#EFF6FF] dark:bg-[#1D4ED8]/20 text-[#0F172A] dark:text-[#F4F1EA]'
                                : 'border-[#E2E8F0] dark:border-[#262A33] bg-[#F8FAFC] dark:bg-[#0B0C0E] hover:border-[#94A3B8]'
                            }`}
                          >
                            <span className="w-6 h-6 rounded font-mono text-xs font-bold flex items-center justify-center bg-white dark:bg-[#1A1E26] border border-[#CBD5E1] dark:border-[#333946] shrink-0">
                              {ch.id}
                            </span>
                            <div className="min-w-0">
                              <ScientificMarkdown content={ch.label[lang]} />
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  ) : (
                    <div className="flex flex-col sm:flex-row gap-2.5">
                      <input
                        type="text"
                        value={answers[baseTask.id] || ''}
                        onChange={(e) => setAnswers((prev) => ({ ...prev, [baseTask.id]: e.target.value }))}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') handleCheckTask(activeTask);
                        }}
                        placeholder={tr('Введите ответ (можно через запятую или точку)…', 'Хариугаа оруулна уу…', 'Enter answer (decimal OK)…')}
                        className="flex-1 rounded-xl border border-[#CBD5E1] dark:border-[#333946] bg-[#F8FAFC] dark:bg-[#0B0C0E] px-4 py-2.5 text-sm font-mono text-[#0F172A] dark:text-[#F4F1EA] focus:outline-none focus:border-[#1D4ED8]"
                      />
                      {activeTask.unit && (
                        <span className="inline-flex items-center justify-center px-3 rounded-xl border border-[#E2E8F0] dark:border-[#262A33] text-xs font-mono text-[#64748B] dark:text-[#9CA3AF]">
                          {activeTask.unit[lang]}
                        </span>
                      )}
                    </div>
                  )}

                  {/* Actions */}
                  <div className="flex flex-wrap items-center gap-2.5">
                    <button
                      type="button"
                      onClick={() => handleCheckTask(activeTask)}
                      className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#1D4ED8] hover:bg-[#1E40AF] text-white text-sm font-semibold cursor-pointer transition-colors"
                    >
                      <CheckCircle2 className="w-4 h-4" />
                      <span>{tr('Проверить ответ', 'Шалгах', 'Check answer')}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowHint((prev) => ({ ...prev, [baseTask.id]: !prev[baseTask.id] }))}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl border border-[#E2E8F0] dark:border-[#262A33] text-xs font-semibold text-[#0F172A] dark:text-[#F4F1EA] hover:border-[#1D4ED8] cursor-pointer"
                    >
                      <Lightbulb className="w-3.5 h-3.5 text-amber-500" />
                      <span>{tr('Подсказка', 'Зөвлөгөө', 'Hint')}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowSolution((prev) => ({ ...prev, [baseTask.id]: !prev[baseTask.id] }))}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl border border-[#E2E8F0] dark:border-[#262A33] text-xs font-semibold text-[#0F172A] dark:text-[#F4F1EA] hover:border-[#1D4ED8] cursor-pointer"
                    >
                      <BookOpen className="w-3.5 h-3.5 text-[#1D4ED8]" />
                      <span>{showSolution[baseTask.id] ? tr('Скрыть разбор', 'Нуух', 'Hide solution') : tr('Показать разбор', 'Бодолт харах', 'Show solution')}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => askTutor(activeTask, answers[baseTask.id])}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl border border-[#E2E8F0] dark:border-[#262A33] text-xs font-semibold text-[#1D4ED8] dark:text-[#60A5FA] hover:bg-[#EFF6FF] dark:hover:bg-[#1D4ED8]/15 cursor-pointer ml-auto"
                    >
                      <MessageSquare className="w-3.5 h-3.5" />
                      <span>{tr('Разобрать с ИИ', 'AI багштай бодох', 'Ask AI tutor')}</span>
                    </button>
                  </div>

                  {/* Check Result Banner */}
                  {results[baseTask.id] && (
                    <div
                      className={`p-4 rounded-xl border text-sm flex items-start gap-3 ${
                        results[baseTask.id].isCorrect
                          ? 'border-emerald-300 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/30 text-emerald-900 dark:text-emerald-200'
                          : 'border-rose-300 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/30 text-rose-900 dark:text-rose-200'
                      }`}
                    >
                      {results[baseTask.id].isCorrect ? (
                        <CheckCircle2 className="w-5 h-5 shrink-0 mt-0.5 text-emerald-600 dark:text-emerald-400" />
                      ) : (
                        <XCircle className="w-5 h-5 shrink-0 mt-0.5 text-rose-600 dark:text-rose-400" />
                      )}
                      <div className="space-y-1">
                        <div className="font-bold">
                          {results[baseTask.id].isCorrect
                            ? tr(`Верно! +${activeTask.points} б. в копилку на «5»`, `Зөв! +${activeTask.points} оноо!`, `Correct! +${activeTask.points} pts!`)
                            : tr(`Не совсем. Правильный ответ: ${results[baseTask.id].expected}`, `Буруу. Зөв хариу: ${results[baseTask.id].expected}`, `Not quite. Expected: ${results[baseTask.id].expected}`)}
                        </div>
                        {!results[baseTask.id].isCorrect && (
                          <div className="text-xs opacity-90">
                            {tr('Нажми «Показать разбор» или «Другие числа», чтобы закрепить тему без ошибок.', '«Бодолт харах» эсвэл «Шинэ тоо» дээр дарж давт.', 'Open the solution or generate fresh numbers to drill this topic.')}
                          </div>
                        )}
                      </div>
                    </div>
                  )}

                  {/* Hint */}
                  {showHint[baseTask.id] && (
                    <div className="p-3.5 rounded-xl border border-amber-200 dark:border-amber-800/60 bg-amber-50/70 dark:bg-amber-950/25 text-xs text-amber-900 dark:text-amber-200">
                      <ScientificMarkdown content={activeTask.hint[lang]} />
                    </div>
                  )}

                  {/* Full Step-by-Step Solution + Part 2 Rubric */}
                  {showSolution[baseTask.id] && (
                    <div className="pt-4 border-t border-[#E2E8F0] dark:border-[#262A33] space-y-3">
                      <h4 className="text-xs font-mono uppercase tracking-wider text-[#64748B] dark:text-[#9CA3AF]">
                        {tr('Эталонное решение ФИПИ', 'ФИПИ алхамчилсан бодолт', 'Step-by-Step Solution')}
                      </h4>
                      <ol className="space-y-2 text-sm text-[#0F172A] dark:text-[#E2E8F0]">
                        {activeTask.solutionSteps.map((step, i) => (
                          <li key={i} className="flex gap-2.5 p-2.5 rounded-lg bg-[#F8FAFC] dark:bg-[#0B0C0E] border border-[#E2E8F0] dark:border-[#262A33]">
                            <span className="font-mono text-xs font-bold text-[#1D4ED8] dark:text-[#60A5FA] shrink-0 mt-0.5">
                              {i + 1}.
                            </span>
                            <div className="min-w-0">
                              <ScientificMarkdown content={step[lang]} />
                            </div>
                          </li>
                        ))}
                      </ol>

                      {activeTask.rubricCriteria && (
                        <div className="p-3.5 rounded-xl border border-[#BFDBFE] dark:border-[#1D4ED8]/40 bg-[#EFF6FF] dark:bg-[#1D4ED8]/10 space-y-2">
                          <div className="text-xs font-bold text-[#1D4ED8] dark:text-[#60A5FA]">
                            {tr('Критерии экспертов (самооценка Части 2):', 'Шалгалтын шалгуур (өөрөө үнэлэх):', 'Part 2 Scoring Rubric:')}
                          </div>
                          <ul className="space-y-1 text-xs text-[#0F172A] dark:text-[#E2E8F0]">
                            {activeTask.rubricCriteria.map((rc, idx) => (
                              <li key={idx}>• {rc[lang]}</li>
                            ))}
                          </ul>
                          <div className="flex items-center gap-2 pt-1">
                            {([0, 1, 2] as const).map((pts) => (
                              <button
                                key={pts}
                                type="button"
                                onClick={() => handleSelfGradePart2(baseTask, pts)}
                                className={`px-3 py-1 rounded-lg text-xs font-mono font-bold border cursor-pointer ${
                                  (progress.solvedPoints[baseTask.id] || 0) === pts
                                    ? 'bg-[#1D4ED8] text-white border-[#1D4ED8]'
                                    : 'bg-white dark:bg-[#0B0C0E] border-[#CBD5E1] dark:border-[#333946]'
                                }`}
                              >
                                {pts} / 2 {tr('б.', 'о.', 'pts')}
                              </button>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </div>

                {/* Right Column: Exam Trap & Score Strategy */}
                <div className="lg:col-span-4 space-y-4">
                  <div className="p-5 rounded-2xl border border-amber-300 dark:border-amber-800/70 bg-amber-50/70 dark:bg-amber-950/25 space-y-2">
                    <div className="flex items-center gap-2 text-xs font-mono font-bold uppercase text-amber-800 dark:text-amber-300">
                      <AlertTriangle className="w-4 h-4" />
                      <span>{tr('Ловушка ОГЭ', 'ОГЭ урхи', 'Exam Trap')}</span>
                    </div>
                    <div className="text-xs sm:text-sm text-amber-950 dark:text-amber-100 leading-relaxed">
                      <ScientificMarkdown content={activeTask.trapWarning[lang]} />
                    </div>
                  </div>

                  <div className="p-5 rounded-2xl border border-[#E2E8F0] dark:border-[#262A33] bg-white dark:bg-[#121418] space-y-3">
                    <div className="text-xs font-mono uppercase tracking-wider text-[#64748B] dark:text-[#9CA3AF]">
                      {tr('Твой прогресс до «5»', '«5» хүртэлх ахиц', 'Progress to Grade 5')}
                    </div>
                    <div className="space-y-2.5 text-xs">
                      <div>
                        <div className="flex justify-between mb-1 font-mono tabular-nums">
                          <span>{tr('Всего (нужно 22)', 'Нийт (22 хэрэгтэй)', 'Total (need 22)')}</span>
                          <span className="font-bold">{gradeSummary.totalPoints}/31</span>
                        </div>
                        <div className="h-2 rounded bg-[#E2E8F0] dark:bg-[#1E222A] overflow-hidden">
                          <div
                            className="h-full bg-[#1D4ED8] transition-all"
                            style={{ width: `${Math.min(100, (gradeSummary.totalPoints / 31) * 100)}%` }}
                          />
                        </div>
                      </div>
                      <div>
                        <div className="flex justify-between mb-1 font-mono tabular-nums">
                          <span>{tr('Геометрия (мин. 2)', 'Геометр (доод 2)', 'Geometry (min 2)')}</span>
                          <span className={`font-bold ${gradeSummary.geometryPassed ? 'text-emerald-600' : 'text-rose-600'}`}>
                            {gradeSummary.geometryPoints}/11
                          </span>
                        </div>
                        <div className="h-2 rounded bg-[#E2E8F0] dark:bg-[#1E222A] overflow-hidden">
                          <div
                            className={`h-full transition-all ${gradeSummary.geometryPassed ? 'bg-emerald-600' : 'bg-rose-600'}`}
                            style={{ width: `${Math.min(100, (gradeSummary.geometryPoints / 11) * 100)}%` }}
                          />
                        </div>
                      </div>
                      <div>
                        <div className="flex justify-between mb-1 font-mono tabular-nums">
                          <span>{tr('Часть 2 (ключ к «5»)', '2-р хэсэг', 'Part 2 (key to 5)')}</span>
                          <span className="font-bold">{gradeSummary.part2Points}/12</span>
                        </div>
                        <div className="h-2 rounded bg-[#E2E8F0] dark:bg-[#1E222A] overflow-hidden">
                          <div
                            className="h-full bg-indigo-600 transition-all"
                            style={{ width: `${Math.min(100, (gradeSummary.part2Points / 12) * 100)}%` }}
                          />
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* ==================== FULL MOCK EXAM (31 pts · 3h 55m) ==================== */}
        {tab === 'mock' && (
          <div className="space-y-4">
            {!mockActive ? (
              <div className="rounded-2xl border border-[#E2E8F0] dark:border-[#262A33] bg-white dark:bg-[#121418] p-8 text-center space-y-4">
                <Trophy className="w-10 h-10 mx-auto text-[#1D4ED8]" />
                <h3 className="font-serif text-2xl font-bold text-[#0F172A] dark:text-[#F4F1EA]">
                  {tr('Полноценный пробник ОГЭ (25 задач · 31 балл)', 'Бүрэн ОГЭ сорил (25 бодлого · 31 оноо)', 'Full OGE Mock Exam (25 Tasks · 31 pts)')}
                </h3>
                <p className="text-sm text-[#475569] dark:text-[#B8B3A8] max-w-xl mx-auto">
                  {tr(
                    'Официальный таймер 3 часа 55 минут, свежие числа в каждой задаче, строгая проверка порога по геометрии (≥ 2 балла) и самооценка Части 2 по критериям ФИПИ.',
                    '3 цаг 55 мин цаг тоологч, шинэ тоонууд, геометрийн ≥ 2 онооны босготой бодит шалгалт.',
                    'Official 3h 55m timer, freshly generated numbers, strict ≥ 2 geometry cutoff, and Part 2 rubric grading.'
                  )}
                </p>
                {progress.mockBestScore > 0 && (
                  <div className="text-xs font-mono text-[#64748B] dark:text-[#9CA3AF] tabular-nums">
                    {tr('Лучший результат:', 'Шилдэг үр дүн:', 'Best score:')} {progress.mockBestScore}/31 ({tr('оценка', 'үнэлгээ', 'grade')} {progress.mockBestGrade})
                  </div>
                )}
                <button
                  type="button"
                  onClick={handleStartMock}
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[#1D4ED8] hover:bg-[#1E40AF] text-white text-sm font-semibold cursor-pointer"
                >
                  <Play className="w-4 h-4" />
                  <span>{tr('Сгенерировать вариант и начать', 'Хувилбар үүсгэж эхлэх', 'Generate & Start Mock')}</span>
                </button>
              </div>
            ) : mockFinished ? (
              <div className="rounded-2xl border border-[#E2E8F0] dark:border-[#262A33] bg-white dark:bg-[#121418] p-6 sm:p-8 space-y-5">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-[#E2E8F0] dark:border-[#262A33]">
                  <div className="space-y-1">
                    <div className="text-xs font-mono uppercase tracking-wider text-[#64748B] dark:text-[#9CA3AF]">
                      {tr('Итог пробного ОГЭ', 'Сорилын дүн', 'Mock Exam Result')}
                    </div>
                    <h3 className="font-serif text-3xl font-bold text-[#0F172A] dark:text-[#F4F1EA]">
                      {tr(`Оценка «${mockSummary.grade}» — ${mockSummary.totalPoints} из 31`, `Үнэлгээ «${mockSummary.grade}» — ${mockSummary.totalPoints}/31`, `Grade ${mockSummary.grade} — ${mockSummary.totalPoints} / 31`)}
                    </h3>
                    <p className="text-xs text-[#475569] dark:text-[#B8B3A8] tabular-nums">
                      {tr('Алгебра:', 'Алгебр:', 'Algebra:')} {mockSummary.algebraPoints} · {tr('Геометрия:', 'Геометр:', 'Geometry:')} {mockSummary.geometryPoints} ({mockSummary.geometryPassed ? tr('порог пройден ✓', 'тэнцсэн ✓', 'passed ✓') : tr('порог НЕ пройден ✗', 'тэнцээгүй ✗', 'NOT passed ✗')}) · {tr('Часть 2:', '2-р хэсэг:', 'Part 2:')} {mockSummary.part2Points}/12
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={handleStartMock}
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#1D4ED8] text-white text-sm font-semibold cursor-pointer shrink-0"
                  >
                    <RotateCcw className="w-4 h-4" />
                    <span>{tr('Новый вариант', 'Шинэ хувилбар', 'New Mock')}</span>
                  </button>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                  {mockTasks.map((t, idx) => {
                    const ok = t.part === 1 ? evaluateOgeAnswer(t, mockAnswers[t.id] || '').isCorrect : (mockPart2Scores[t.id] || 0) >= 2;
                    return (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => {
                          setMockFinished(false);
                          setMockIndex(idx);
                        }}
                        className={`p-2.5 rounded-lg border text-left font-mono text-xs tabular-nums cursor-pointer ${
                          ok
                            ? 'border-emerald-300 bg-emerald-50 dark:bg-emerald-950/30 text-emerald-800 dark:text-emerald-300'
                            : 'border-rose-300 bg-rose-50 dark:bg-rose-950/30 text-rose-800 dark:text-rose-300'
                        }`}
                      >
                        <div className="font-bold">№{t.kimNumber} {t.part === 2 ? '★' : ''}</div>
                        <div className="text-[11px] opacity-80">
                          {t.part === 1 ? (ok ? '1/1' : '0/1') : `${mockPart2Scores[t.id] ?? 0}/2`}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            ) : (
              (() => {
                const mt = mockTasks[mockIndex] || OGE_MATH_TASKS[0];
                return (
                  <div className="rounded-2xl border border-[#E2E8F0] dark:border-[#262A33] bg-white dark:bg-[#121418] p-5 sm:p-6 space-y-5">
                    <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[#E2E8F0] dark:border-[#262A33]">
                      <div className="flex items-center gap-2 font-mono text-sm font-bold text-[#0F172A] dark:text-[#F4F1EA] tabular-nums">
                        <Clock className="w-4 h-4 text-[#1D4ED8]" />
                        <span>{formatClock(mockSecondsLeft)}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={handleFinishMock}
                          className="px-4 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold cursor-pointer"
                        >
                          {tr('Завершить и оценить', 'Дуусгаж дүгнэх', 'Finish & Grade')}
                        </button>
                      </div>
                    </div>

                    <div className="flex flex-wrap gap-1">
                      {mockTasks.map((item, idx) => {
                        const answered = Boolean((mockAnswers[item.id] || '').trim()) || (mockPart2Scores[item.id] !== undefined);
                        return (
                          <button
                            key={item.id}
                            type="button"
                            onClick={() => setMockIndex(idx)}
                            className={`min-w-[36px] px-1.5 py-1 rounded border font-mono text-[11px] font-bold cursor-pointer tabular-nums ${
                              idx === mockIndex
                                ? 'bg-[#1D4ED8] text-white border-[#1D4ED8]'
                                : answered
                                ? 'bg-[#EFF6FF] dark:bg-[#1D4ED8]/20 text-[#1D4ED8] dark:text-[#60A5FA] border-[#BFDBFE] dark:border-[#1D4ED8]/50'
                                : 'bg-[#F8FAFC] dark:bg-[#0B0C0E] border-[#E2E8F0] dark:border-[#262A33]'
                            }`}
                          >
                            {item.kimNumber}
                          </button>
                        );
                      })}
                    </div>

                    <div className="space-y-4">
                      <div className="text-xs font-mono text-[#64748B] dark:text-[#9CA3AF]">
                        {mt.fipiCode} · {mt.points} {tr('б.', 'о.', 'pts')}
                      </div>
                      <div className="text-sm sm:text-base text-[#0F172A] dark:text-[#F4F1EA]">
                        <ScientificMarkdown content={mt.statement[lang]} />
                      </div>
                      {mt.diagram && <OgeMathDiagrams spec={mt.diagram} />}

                      {mt.part === 1 ? (
                        mt.answerType === 'choice' && mt.choices ? (
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                            {mt.choices.map((ch) => (
                              <button
                                key={ch.id}
                                type="button"
                                onClick={() => setMockAnswers((prev) => ({ ...prev, [mt.id]: ch.id }))}
                                className={`flex items-center gap-2.5 p-2.5 rounded-lg border text-left text-sm cursor-pointer ${
                                  mockAnswers[mt.id] === ch.id
                                    ? 'border-[#1D4ED8] bg-[#EFF6FF] dark:bg-[#1D4ED8]/20'
                                    : 'border-[#E2E8F0] dark:border-[#262A33]'
                                }`}
                              >
                                <span className="font-mono text-xs font-bold">{ch.id}.</span>
                                <ScientificMarkdown content={ch.label[lang]} />
                              </button>
                            ))}
                          </div>
                        ) : (
                          <input
                            type="text"
                            value={mockAnswers[mt.id] || ''}
                            onChange={(e) => setMockAnswers((prev) => ({ ...prev, [mt.id]: e.target.value }))}
                            placeholder={tr('Ответ в бланк…', 'Хариу…', 'Exam answer…')}
                            className="w-full max-w-xs rounded-xl border border-[#CBD5E1] dark:border-[#333946] bg-[#F8FAFC] dark:bg-[#0B0C0E] px-4 py-2 text-sm font-mono focus:outline-none focus:border-[#1D4ED8]"
                          />
                        )
                      ) : (
                        <div className="space-y-3 p-4 rounded-xl border border-[#E2E8F0] dark:border-[#262A33] bg-[#F8FAFC] dark:bg-[#0B0C0E]">
                          <div className="text-xs font-semibold text-[#475569] dark:text-[#B8B3A8]">
                            {tr('Часть 2: реши на черновике, затем сверь с эталоном ФИПИ и оцени себя на 0 / 1 / 2 балла.', '2-р хэсэг: ноорог дээр бодоод 0 / 1 / 2 оноогоор үнэл.', 'Part 2: solve on paper, then self-grade 0 / 1 / 2.')}
                          </div>
                          <button
                            type="button"
                            onClick={() => setMockRevealPart2((prev) => ({ ...prev, [mt.id]: !prev[mt.id] }))}
                            className="px-3 py-1.5 rounded-lg border border-[#CBD5E1] dark:border-[#333946] text-xs font-semibold cursor-pointer bg-white dark:bg-[#121418]"
                          >
                            {mockRevealPart2[mt.id] ? tr('Скрыть эталон', 'Нуух', 'Hide rubric') : tr('Открыть решение и критерии', 'Шалгуур нээх', 'Show solution & rubric')}
                          </button>
                          {mockRevealPart2[mt.id] && (
                            <div className="space-y-2 text-xs">
                              {mt.solutionSteps.map((s, i) => (
                                <div key={i}><ScientificMarkdown content={`${i + 1}. ${s[lang]}`} /></div>
                              ))}
                              <div className="flex items-center gap-2 pt-2">
                                {([0, 1, 2] as const).map((pts) => (
                                  <button
                                    key={pts}
                                    type="button"
                                    onClick={() => setMockPart2Scores((prev) => ({ ...prev, [mt.id]: pts }))}
                                    className={`px-3 py-1 rounded border font-mono font-bold cursor-pointer ${
                                      mockPart2Scores[mt.id] === pts
                                        ? 'bg-[#1D4ED8] text-white border-[#1D4ED8]'
                                        : 'bg-white dark:bg-[#121418] border-[#CBD5E1] dark:border-[#333946]'
                                    }`}
                                  >
                                    {pts} / 2
                                  </button>
                                ))}
                              </div>
                            </div>
                          )}
                        </div>
                      )}

                      <div className="flex justify-between pt-2">
                        <button
                          type="button"
                          disabled={mockIndex <= 0}
                          onClick={() => setMockIndex((i) => Math.max(0, i - 1))}
                          className="inline-flex items-center gap-1 px-3 py-2 rounded-lg border border-[#E2E8F0] dark:border-[#262A33] text-xs font-semibold disabled:opacity-40 cursor-pointer"
                        >
                          <ChevronLeft className="w-4 h-4" />
                          <span>{tr('Назад', 'Өмнөх', 'Prev')}</span>
                        </button>
                        <button
                          type="button"
                          disabled={mockIndex >= mockTasks.length - 1}
                          onClick={() => setMockIndex((i) => Math.min(mockTasks.length - 1, i + 1))}
                          className="inline-flex items-center gap-1 px-4 py-2 rounded-lg bg-[#0F172A] dark:bg-[#F4F1EA] text-white dark:text-[#0B0C0E] text-xs font-semibold disabled:opacity-40 cursor-pointer"
                        >
                          <span>{tr('Далее', 'Дараагийн', 'Next')}</span>
                          <ChevronRight className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })()
            )}
          </div>
        )}

        {/* ==================== CHEAT SHEET ==================== */}
        {tab === 'cheatsheet' && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {OGE_MATH_CHEAT_SHEET.map((block, idx) => (
              <div
                key={idx}
                className={`rounded-2xl border p-5 space-y-3 bg-white dark:bg-[#121418] ${
                  block.isGivenOnExam
                    ? 'border-[#E2E8F0] dark:border-[#262A33]'
                    : 'border-rose-300 dark:border-rose-800/70'
                }`}
              >
                <div className={`text-xs font-mono font-bold uppercase tracking-wider ${
                  block.isGivenOnExam ? 'text-[#1D4ED8] dark:text-[#60A5FA]' : 'text-rose-600 dark:text-rose-400'
                }`}>
                  {block.title[lang]}
                </div>
                <ul className="space-y-2 text-xs sm:text-sm text-[#0F172A] dark:text-[#E2E8F0]">
                  {block.items.map((it, j) => (
                    <li key={j} className="leading-relaxed pb-2 border-b last:border-b-0 border-[#F1F5F9] dark:border-[#1E222A]">
                      <ScientificMarkdown content={it[lang]} />
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        )}

        {/* ==================== GRADE 5 PLAN ==================== */}
        {tab === 'plan' && (
          <div className="rounded-2xl border border-[#E2E8F0] dark:border-[#262A33] bg-white dark:bg-[#121418] p-6 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="font-serif text-2xl font-bold text-[#0F172A] dark:text-[#F4F1EA]">
                  {gradeSummary.grade === 5
                    ? tr('Ты уже на уровне оценки «5»! 🔥', 'Чи «5» үнэлгээний түвшинд хүрлээ!', 'You are already at Grade 5 level!')
                    : tr(
                        `До оценки «5» осталось ${gradeSummary.pointsToFive} б.${!gradeSummary.geometryPassed ? ` (и ещё ${gradeSummary.geometryToPass} б. по геометрии!)` : ''}`,
                        `«5» авахын тулд ${gradeSummary.pointsToFive} оноо дутуу байна.`,
                        `${gradeSummary.pointsToFive} more points needed for Grade 5.`
                      )}
                </h3>
                <p className="text-xs text-[#64748B] dark:text-[#9CA3AF] mt-1">
                  {tr('Нажми на любой номер ниже, чтобы сразу открыть и закрыть пробел.', 'Доорх дурын бодлого дээр дарж давт.', 'Click any task below to close gaps immediately.')}
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setProgress({
                    solvedPoints: {},
                    wrongIds: [],
                    streak: 0,
                    bestStreak: 0,
                    mockBestScore: 0,
                    mockBestGrade: 2,
                  });
                  setResults({});
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#E2E8F0] dark:border-[#262A33] text-xs font-medium text-[#64748B] hover:text-rose-600 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>{tr('Сбросить прогресс', 'Ахиц арилгах', 'Reset progress')}</span>
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
              {OGE_MATH_TASKS.map((t) => {
                const got = progress.solvedPoints[t.id] || 0;
                const done = got >= t.points;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => {
                      setTab('trainer');
                      setFilter('all');
                      setSelectedTaskId(t.id);
                    }}
                    className={`p-3 rounded-xl border text-left transition-colors cursor-pointer space-y-1 ${
                      done
                        ? 'border-emerald-300 dark:border-emerald-800 bg-emerald-50/70 dark:bg-emerald-950/25'
                        : 'border-[#E2E8F0] dark:border-[#262A33] bg-[#F8FAFC] dark:bg-[#0B0C0E] hover:border-[#1D4ED8]'
                    }`}
                  >
                    <div className="flex items-center justify-between font-mono text-xs font-bold tabular-nums">
                      <span>№{t.kimNumber} {t.part === 2 ? '★' : ''}</span>
                      <span className={done ? 'text-emerald-600' : 'text-[#64748B]'}>{got}/{t.points}</span>
                    </div>
                    <div className="text-xs font-medium text-[#0F172A] dark:text-[#F4F1EA] line-clamp-1">
                      {t.title[lang]}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </section>
  );
};
