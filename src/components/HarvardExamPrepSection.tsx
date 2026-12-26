import React, { useEffect, useMemo, useState } from 'react';
import {
  Award,
  BookOpen,
  BrainCircuit,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  ExternalLink,
  Flag,
  GraduationCap,
  HelpCircle,
  Lightbulb,
  MessageSquareText,
  Play,
  RotateCcw,
  Search,
  Sparkles,
  XCircle,
} from 'lucide-react';
import {
  estimateSatReadiness,
  evaluateHarvardAnswer,
  HARVARD_DIFFICULTY_META,
  HARVARD_ESSAY_PROMPTS,
  HARVARD_EXAM_TASKS,
  HARVARD_OFFICIAL_LINKS,
  HARVARD_TRACK_META,
  type HarvardDifficulty,
  type HarvardExamTask,
  type HarvardTrackId,
} from '../data/harvardExamBank.ts';
import { useLanguage } from '../i18n/LanguageContext.tsx';
import { ScientificMarkdown } from './ScientificMarkdown.tsx';
import { apiFetch } from '../services/apiClient.ts';

interface HarvardExamPrepSectionProps {
  onOpenAiTeacher: (presetPrompt?: string) => void;
  onRecordSelfAttempt?: (subject: string, topic: string) => void;
}

interface StoredHarvardProgress {
  solvedIds: string[];
  wrongIds: string[];
  streak: number;
  bestStreak: number;
  essayDrafts: Record<string, string>;
}

const STORAGE_KEY = 'bilimora_harvard_exam_progress_v1';

function loadProgress(): StoredHarvardProgress {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return { solvedIds: [], wrongIds: [], streak: 0, bestStreak: 0, essayDrafts: {} };
    }
    const parsed = JSON.parse(raw);
    return {
      solvedIds: Array.isArray(parsed.solvedIds) ? parsed.solvedIds : [],
      wrongIds: Array.isArray(parsed.wrongIds) ? parsed.wrongIds : [],
      streak: typeof parsed.streak === 'number' ? parsed.streak : 0,
      bestStreak: typeof parsed.bestStreak === 'number' ? parsed.bestStreak : 0,
      essayDrafts:
        parsed.essayDrafts && typeof parsed.essayDrafts === 'object' ? parsed.essayDrafts : {},
    };
  } catch {
    return { solvedIds: [], wrongIds: [], streak: 0, bestStreak: 0, essayDrafts: {} };
  }
}

function countWords(text: string): number {
  const trimmed = text.trim();
  if (!trimmed) return 0;
  return trimmed.split(/\s+/).length;
}

export const HarvardExamPrepSection: React.FC<HarvardExamPrepSectionProps> = ({
  onOpenAiTeacher,
  onRecordSelfAttempt,
}) => {
  const { lang, tr } = useLanguage();

  const [mainTab, setMainTab] = useState<'tests' | 'essays'>('tests');
  const [trackFilter, setTrackFilter] = useState<'all' | HarvardTrackId>('all');
  const [difficultyFilter, setDifficultyFilter] = useState<'all' | HarvardDifficulty>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | 'unsolved' | 'wrong'>('all');
  const [searchQuery, setSearchQuery] = useState('');

  const [progress, setProgress] = useState<StoredHarvardProgress>(loadProgress);
  const [answerInputs, setAnswerInputs] = useState<Record<string, string>>({});
  const [checkedResults, setCheckedResults] = useState<
    Record<string, { isCorrect: boolean; normalizedExpected: string }>
  >({});
  const [showHintMap, setShowHintMap] = useState<Record<string, boolean>>({});
  const [showSolutionMap, setShowSolutionMap] = useState<Record<string, boolean>>({});

  // Timed mock exam state
  const [mockSize, setMockSize] = useState<5 | 10 | 20>(10);
  const [mockMode, setMockMode] = useState(false);
  const [mockTaskIds, setMockTaskIds] = useState<string[]>([]);
  const [mockSecondsLeft, setMockSecondsLeft] = useState(20 * 60);
  const [mockFinished, setMockFinished] = useState(false);

  // Live AI similar question preview
  const [aiVariantText, setAiVariantText] = useState<string | null>(null);
  const [aiVariantLoading, setAiVariantLoading] = useState(false);

  // Essay & Interview workshop
  const [selectedPromptId, setSelectedPromptId] = useState<string>(HARVARD_ESSAY_PROMPTS[0].id);
  const [essayFeedback, setEssayFeedback] = useState<string | null>(null);
  const [essayFeedbackLoading, setEssayFeedbackLoading] = useState(false);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
    } catch {
      // Ignore storage quota issues
    }
  }, [progress]);

  useEffect(() => {
    if (!mockMode || mockFinished) return;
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
  }, [mockMode, mockFinished]);

  const trackCounts = useMemo(() => {
    const counts: Record<'all' | HarvardTrackId, number> = {
      all: HARVARD_EXAM_TASKS.length,
      'sat-rw': 0,
      'sat-math': 0,
      'act-science': 0,
      'ap-stem': 0,
      'harvard-logic': 0,
    };
    for (const task of HARVARD_EXAM_TASKS) {
      counts[task.track] += 1;
    }
    return counts;
  }, []);

  const filteredTasks = useMemo(() => {
    if (mockMode && mockTaskIds.length > 0) {
      const byId = new Map(HARVARD_EXAM_TASKS.map((t) => [t.id, t]));
      return mockTaskIds
        .map((id) => byId.get(id))
        .filter((t): t is HarvardExamTask => Boolean(t));
    }
    const q = searchQuery.trim().toLowerCase();
    return HARVARD_EXAM_TASKS.filter((task) => {
      if (trackFilter !== 'all' && task.track !== trackFilter) return false;
      if (difficultyFilter !== 'all' && task.difficulty !== difficultyFilter) return false;
      if (statusFilter === 'unsolved' && progress.solvedIds.includes(task.id)) return false;
      if (statusFilter === 'wrong' && !progress.wrongIds.includes(task.id)) return false;
      if (!q) return true;
      return (
        task.title[lang].toLowerCase().includes(q) ||
        task.topic[lang].toLowerCase().includes(q) ||
        task.code.toLowerCase().includes(q) ||
        task.sourceLabel.toLowerCase().includes(q)
      );
    });
  }, [
    mockMode,
    mockTaskIds,
    trackFilter,
    difficultyFilter,
    statusFilter,
    searchQuery,
    progress.solvedIds,
    progress.wrongIds,
    lang,
  ]);

  const [selectedTaskId, setSelectedTaskId] = useState<string>(HARVARD_EXAM_TASKS[0].id);

  useEffect(() => {
    if (filteredTasks.length > 0 && !filteredTasks.some((t) => t.id === selectedTaskId)) {
      setSelectedTaskId(filteredTasks[0].id);
    }
  }, [filteredTasks, selectedTaskId]);

  const activeTask = useMemo(
    () => filteredTasks.find((t) => t.id === selectedTaskId) || filteredTasks[0] || HARVARD_EXAM_TASKS[0],
    [filteredTasks, selectedTaskId]
  );

  const activeIndex = useMemo(
    () => Math.max(0, filteredTasks.findIndex((t) => t.id === activeTask.id)),
    [filteredTasks, activeTask.id]
  );

  const readiness = useMemo(
    () =>
      estimateSatReadiness(
        progress.solvedIds.length,
        progress.wrongIds.length,
        HARVARD_EXAM_TASKS.length
      ),
    [progress.solvedIds.length, progress.wrongIds.length]
  );

  const mockScore = useMemo(() => {
    if (!mockMode || mockTaskIds.length === 0) {
      return { correct: 0, answered: 0, total: 0, pct: 0 };
    }
    const correct = mockTaskIds.filter((id) => checkedResults[id]?.isCorrect).length;
    const answered = mockTaskIds.filter((id) => checkedResults[id] !== undefined).length;
    const total = mockTaskIds.length;
    return { correct, answered, total, pct: Math.round((correct / total) * 100) };
  }, [mockMode, mockTaskIds, checkedResults]);

  const formatTimer = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  const handleStartMock = (count: 5 | 10 | 20) => {
    const pool =
      trackFilter === 'all'
        ? HARVARD_EXAM_TASKS
        : HARVARD_EXAM_TASKS.filter((t) => t.track === trackFilter);
    const effectivePool = pool.length >= 3 ? pool : HARVARD_EXAM_TASKS;
    const shuffled = [...effectivePool].sort(() => Math.random() - 0.5);
    const chosen = shuffled.slice(0, Math.min(count, shuffled.length)).map((t) => t.id);

    setMainTab('tests');
    setMockTaskIds(chosen);
    setMockSecondsLeft(chosen.length * 120); // 2 min per question (SAT-like pace)
    setMockFinished(false);
    setMockMode(true);
    setSelectedTaskId(chosen[0]);
    setAiVariantText(null);
  };

  const handleStopMock = () => {
    setMockMode(false);
    setMockFinished(false);
    setMockTaskIds([]);
  };

  const handleCheckAnswer = (task: HarvardExamTask, overrideVal?: string) => {
    const raw = overrideVal ?? answerInputs[task.id] ?? '';
    const result = evaluateHarvardAnswer(task, raw);
    setCheckedResults((prev) => ({ ...prev, [task.id]: result }));
    if (result.isCorrect) {
      setShowSolutionMap((prev) => ({ ...prev, [task.id]: true }));
    }

    setProgress((prev) => {
      const nextSolved = new Set(prev.solvedIds);
      const nextWrong = new Set(prev.wrongIds);
      let streak = prev.streak;
      if (result.isCorrect) {
        nextSolved.add(task.id);
        nextWrong.delete(task.id);
        streak += 1;
      } else {
        if (!nextSolved.has(task.id)) nextWrong.add(task.id);
        streak = 0;
      }
      return {
        ...prev,
        solvedIds: Array.from(nextSolved),
        wrongIds: Array.from(nextWrong),
        streak,
        bestStreak: Math.max(prev.bestStreak, streak),
      };
    });

    onRecordSelfAttempt?.(
      `Harvard Prep · ${HARVARD_TRACK_META[task.track].shortLabel.en}`,
      task.topic[lang]
    );
  };

  const handleGenerateSimilarWithAi = async (task: HarvardExamTask) => {
    const trackName = HARVARD_TRACK_META[task.track].label[lang];
    const prompt = tr(
      `Выступи как строгий экзаменатор и репетитор по поступлению в Гарвард (Ivy League coach). Составь 1 новую задачу формата «${trackName}» (тема: «${task.topic.ru}», уровень сложности: «${HARVARD_DIFFICULTY_META[task.difficulty].ru}»), аналогичную «${task.title.ru}», но с полностью новыми данными/текстом. Добавь формулы в LaTeX, 1 короткую подсказку и спрячь финальный ответ с разбором в конце под заголовком «Ответ и разбор».`,
      `Харвардад элсэх хатуу бэлтгэл багшийн хувиар «${trackName}» («${task.topic.mn}») загварын шинэ өгөгдөлтэй 1 бодлого зохиож, LaTeX томьёо, богино санаа болон төгсгөлд нь «Хариу ба тайлбар» өгнө үү.`,
      `Act as a rigorous Harvard admissions exam coach. Create 1 brand-new practice question in the style of "${trackName}" (topic: "${task.topic.en}", level: "${HARVARD_DIFFICULTY_META[task.difficulty].en}"), analogous to "${task.title.en}" with fresh data/text. Use LaTeX where helpful, add one concise hint, and put the answer + full explanation at the bottom under "Answer & Explanation".`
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
          subject: trackName,
          lang,
        },
      });
      const reply = res?.reply || res?.text;
      if (reply) {
        setAiVariantText(reply);
        setAiVariantLoading(false);
        return;
      }
    } catch {
      // Delegate to full AI teacher view when unauthenticated or rate-limited
    }
    setAiVariantLoading(false);
    onOpenAiTeacher(prompt);
  };

  const handleAnalyzeEssayWithArchi = async () => {
    const promptObj = HARVARD_ESSAY_PROMPTS.find((p) => p.id === selectedPromptId) || HARVARD_ESSAY_PROMPTS[0];
    const draft = (progress.essayDrafts[promptObj.id] || '').trim();
    const isInterview = promptObj.category === 'interview';
    const wordCap = promptObj.wordLimit ? ` (лимит ${promptObj.wordLimit} слов)` : '';

    const fullPrompt = draft
      ? tr(
          `Ты — бывший офицер приёмной комиссии Гарварда (Harvard Admissions Reader). Проведи строгий, честный разбор моего ${isInterview ? 'ответа для интервью выпускника' : 'короткого эссе'}${wordCap}.\n\nПромпт:\n"${promptObj.prompt.en}"\n\nМой черновик (${countWords(draft)} слов):\n"""\n${draft}\n"""\n\nОцени по 4 критериям (1–10): 1) Конкретность и личный голос, 2) Интеллектуальное любопытство и глубина, 3) Потенциальный вклад в сообщество Гарварда, 4) Ясность стиля и английского. Затем укажи 3 конкретные правки и предложи 1 усиленный вариант ключевого абзаца.`,
          `Харвардын элсэлтийн комиссын шүүгчийн хувиар миний ${isInterview ? 'ярилцлагын хариултыг' : 'эссэгийн нооргийг'} нягт шүүж үнэлнэ үү.\n\nАсуулт:\n"${promptObj.prompt.en}"\n\nНоорог (${countWords(draft)} үг):\n"""\n${draft}\n"""\n\n1–10 оноогоор 4 шалгуураар дүгнэж (тодорхой байдал, оюуны сонирхол, хамт олонд оруулах хувь нэмэр, найруулга), 3 засах зөвлөгөө болон сайжруулсан жишээ догол мөр бичнэ үү.`,
          `Act as a candid Harvard Admissions Reader. Rigorously critique my ${isInterview ? 'alumni interview response' : 'supplemental essay draft'}${promptObj.wordLimit ? ` (limit: ${promptObj.wordLimit} words)` : ''}.\n\nPrompt:\n"${promptObj.prompt.en}"\n\nMy draft (${countWords(draft)} words):\n"""\n${draft}\n"""\n\nScore 1–10 on: (1) Specificity & authentic voice, (2) Intellectual vitality, (3) Contribution to Harvard's community, (4) Clarity & style. Then give 3 concrete edits and 1 sharpened rewrite of the weakest paragraph.`
        )
      : tr(
          `Помоги мне подготовиться к гарвардскому ${isInterview ? 'интервью выпускника' : 'короткому эссе'} по промпту:\n"${promptObj.prompt.en}"\nДай чёткую структуру ответа, 3 сильных подхода и 3 типичных клише, которых нужно избегать.`,
          `Харвардын ${isInterview ? 'ярилцлагын' : 'эссэний'} энэ асуултад бэлдэхэд тусална уу:\n"${promptObj.prompt.en}"\nХариултын бүтэц, 3 сайн санаа, зайлсхийх 3 хэвшмэл алдааг хэлнэ үү.`,
          `Coach me on this Harvard ${isInterview ? 'alumni interview' : 'supplemental essay'} prompt:\n"${promptObj.prompt.en}"\nGive me a tight structure, 3 strong angles, and 3 clichés to avoid.`
        );

    setEssayFeedbackLoading(true);
    setEssayFeedback(null);
    try {
      const res = await apiFetch<{ reply?: string; text?: string }>('/api/chat', {
        method: 'POST',
        skipAuthPrompt: true,
        body: {
          message: fullPrompt,
          mode: 'teacher',
          subject: 'Harvard Admissions Essay & Interview',
          lang,
        },
      });
      const reply = res?.reply || res?.text;
      if (reply) {
        setEssayFeedback(reply);
        setEssayFeedbackLoading(false);
        return;
      }
    } catch {
      // Fallback to main AI Tutor section
    }
    setEssayFeedbackLoading(false);
    onOpenAiTeacher(fullPrompt);
  };

  const activeCheck = checkedResults[activeTask.id];
  const activeHintOpen = Boolean(showHintMap[activeTask.id]);
  const activeSolutionOpen = Boolean(showSolutionMap[activeTask.id]);
  const selectedEssayPrompt =
    HARVARD_ESSAY_PROMPTS.find((p) => p.id === selectedPromptId) || HARVARD_ESSAY_PROMPTS[0];
  const activeDraft = progress.essayDrafts[selectedEssayPrompt.id] || '';
  const draftWordCount = countWords(activeDraft);
  const overWordLimit =
    selectedEssayPrompt.wordLimit !== undefined && draftWordCount > selectedEssayPrompt.wordLimit;

  return (
    <section
      id="harvard-prep"
      className="py-16 sm:py-20 border-b border-[#E2E8F0] dark:border-[#262A33] bg-[#FCFBF9] dark:bg-[#0D0E11] transition-colors"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
        {/* Header Row */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-5">
          <div className="space-y-2 max-w-3xl">
            <div className="flex items-center gap-2 text-xs font-mono uppercase tracking-[0.14em] text-[#A51C30] dark:text-[#F06478]">
              <GraduationCap className="w-4 h-4" />
              <span>
                {tr(
                  'Подготовка к Гарварду · SAT · ACT · AP · Интервью',
                  'Харвардын шалгалтын бэлтгэл · SAT · ACT · AP · Ярилцлага',
                  'Harvard Admissions & Exam Prep · SAT · ACT · AP · Interview'
                )}
              </span>
            </div>
            <h2 className="font-serif text-3xl sm:text-4xl font-bold tracking-tight text-[#0F172A] dark:text-[#F4F1EA] text-balance">
              {tr(
                'Тренажёр поступления и экзаменов уровня Гарварда',
                'Харвардын түвшний шалгалт ба элсэлтийн дадлага',
                'Harvard-Level Exam & Admissions Trainer'
              )}
            </h2>
            <p className="text-sm sm:text-base text-[#475569] dark:text-[#B8B3A8] leading-relaxed">
              {tr(
                'У Гарварда нет отдельного секретного «теста» — поступление оценивают по Digital SAT / ACT, экзаменам AP, академической логике, эссе и интервью выпускников. Тренируйте каждый блок с разбором и проверкой Архи.',
                'Харвардад тусдаа нууц тест байхгүй — элсэгчдийг Digital SAT / ACT, AP шалгалт, логик сэтгэлгээ, эссэ болон төгсөгчдийн ярилцлагаар үнэлдэг. Бүх хэсгийг Архи багштай бэлдээрэй.',
                'Harvard evaluates applicants through Digital SAT / ACT scores, AP rigor, quantitative reasoning, essays, and alumni interviews rather than a single proprietary test. Drill every pillar below with Archi.'
              )}
            </p>
          </div>

          {/* KPI Strip + Mock Runner */}
          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <div className="px-3.5 py-2.5 rounded-lg border border-[#E2E8F0] dark:border-[#262A33] bg-white dark:bg-[#13151B] text-xs font-mono tabular-nums flex items-center gap-3.5">
              <div>
                <span className="text-[#64748B] dark:text-[#848077] mr-1.5">
                  {tr('Решено:', 'Бодсон:', 'Solved:')}
                </span>
                <strong className="text-[#0F172A] dark:text-[#F4F1EA]">
                  {progress.solvedIds.length}/{HARVARD_EXAM_TASKS.length}
                </strong>
              </div>
              <div className="h-4 w-px bg-[#CBD5E1] dark:bg-[#262A33]" />
              <div>
                <span className="text-[#64748B] dark:text-[#848077] mr-1.5">SAT ≈</span>
                <strong className="text-[#A51C30] dark:text-[#F06478]">
                  {readiness.estimatedSat}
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

            {!mockMode ? (
              <div className="flex items-center gap-1.5">
                <div className="inline-flex rounded-lg border border-[#CBD5E1] dark:border-[#262A33] bg-white dark:bg-[#13151B] p-0.5 font-mono text-xs tabular-nums">
                  {([5, 10, 20] as const).map((sz) => (
                    <button
                      key={sz}
                      type="button"
                      onClick={() => setMockSize(sz)}
                      className={`px-2 py-1.5 rounded-md font-semibold cursor-pointer transition-colors ${
                        mockSize === sz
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
                  onClick={() => handleStartMock(mockSize)}
                  className="px-3.5 py-2 rounded-lg bg-[#A51C30] hover:bg-[#871627] text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer whitespace-nowrap transition-colors"
                >
                  <Play className="w-3.5 h-3.5" />
                  <span>
                    {tr(
                      `Пробный тест · ${mockSize}`,
                      `Сорил · ${mockSize}`,
                      `Mock · ${mockSize} Qs`
                    )}
                  </span>
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <div className="px-3 py-2 rounded-lg border border-[#A51C30]/40 bg-[#A51C30]/10 text-[#A51C30] dark:text-[#F06478] font-mono text-xs font-semibold tabular-nums flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5" />
                  <span>{formatTimer(mockSecondsLeft)}</span>
                  <span className="opacity-60">·</span>
                  <span>
                    {mockScore.correct}/{mockScore.total}
                  </span>
                </div>
                {!mockFinished && (
                  <button
                    type="button"
                    onClick={() => setMockFinished(true)}
                    className="px-3 py-2 rounded-lg bg-[#059669] hover:bg-[#047857] text-white text-xs font-semibold flex items-center gap-1 cursor-pointer whitespace-nowrap"
                  >
                    <Flag className="w-3.5 h-3.5" />
                    <span>{tr('Завершить', 'Дуусгах', 'Finish')}</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={handleStopMock}
                  className="px-3 py-2 rounded-lg border border-[#CBD5E1] dark:border-[#262A33] text-xs font-medium text-[#475569] dark:text-[#B8B3A8] hover:text-[#0F172A] dark:hover:text-white cursor-pointer"
                >
                  {tr('Выйти', 'Гарах', 'Exit')}
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Readiness Bar + Main Mode Switcher */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
          <div className="inline-flex rounded-lg border border-[#CBD5E1] dark:border-[#262A33] bg-white dark:bg-[#13151B] p-1 w-fit">
            <button
              type="button"
              onClick={() => setMainTab('tests')}
              className={`px-3.5 py-1.5 rounded-md text-xs font-semibold flex items-center gap-1.5 cursor-pointer transition-colors ${
                mainTab === 'tests'
                  ? 'bg-[#A51C30] text-white'
                  : 'text-[#475569] dark:text-[#B8B3A8] hover:text-[#0F172A] dark:hover:text-white'
              }`}
            >
              <BookOpen className="w-3.5 h-3.5" />
              <span>
                {tr(
                  'Тесты (SAT · ACT · AP · Логика)',
                  'Тестүүд (SAT · ACT · AP · Логик)',
                  'Exams (SAT · ACT · AP · Logic)'
                )}
              </span>
            </button>
            <button
              type="button"
              onClick={() => setMainTab('essays')}
              className={`px-3.5 py-1.5 rounded-md text-xs font-semibold flex items-center gap-1.5 cursor-pointer transition-colors ${
                mainTab === 'essays'
                  ? 'bg-[#A51C30] text-white'
                  : 'text-[#475569] dark:text-[#B8B3A8] hover:text-[#0F172A] dark:hover:text-white'
              }`}
            >
              <MessageSquareText className="w-3.5 h-3.5" />
              <span>
                {tr(
                  'Эссе и интервью (5)',
                  'Эссэ ба ярилцлага (5)',
                  'Essays & Interview (5)'
                )}
              </span>
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-3 text-xs text-[#64748B] dark:text-[#848077]">
            <span className="inline-flex items-center gap-1.5 font-medium text-[#0F172A] dark:text-[#E7E3D8]">
              <Award className="w-3.5 h-3.5 text-[#A51C30] dark:text-[#F06478]" />
              {readiness.bandLabel[lang]}
            </span>
            <a
              href={HARVARD_OFFICIAL_LINKS.testingPolicy}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-[#A51C30] dark:text-[#F06478] hover:underline font-medium"
            >
              <span>
                {tr('Официальные требования Harvard', 'Harvard-ийн албан шаардлага', 'Official Harvard Policy')}
              </span>
              <ExternalLink className="w-3 h-3" />
            </a>
          </div>
        </div>

        {/* ===================== TAB 1: EXAMS ===================== */}
        {mainTab === 'tests' && (
          <div className="space-y-5">
            {/* Mock Scoreboard */}
            {mockMode && mockTaskIds.length > 0 && (
              <div className="p-4 rounded-xl border border-[#A51C30]/30 bg-white dark:bg-[#13151B] space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="font-mono font-semibold text-[#0F172A] dark:text-[#F4F1EA] tabular-nums">
                    {tr(
                      `Пробный тест Harvard Prep · Отвечено: ${mockScore.answered}/${mockScore.total}`,
                      `Harvard Prep сорил · Хариулсан: ${mockScore.answered}/${mockScore.total}`,
                      `Harvard Prep Mock · Answered: ${mockScore.answered}/${mockScore.total}`
                    )}
                  </span>
                  {mockFinished && (
                    <div className="flex flex-wrap items-center gap-3 font-mono tabular-nums">
                      <span className="font-bold text-[#059669] dark:text-[#34D399]">
                        {tr('Результат:', 'Дүн:', 'Score:')} {mockScore.correct}/{mockScore.total} ({mockScore.pct}%)
                      </span>
                      <span className="text-[#A51C30] dark:text-[#F06478] font-semibold">
                        SAT ≈ {estimateSatReadiness(mockScore.correct, mockScore.total - mockScore.correct, mockScore.total).estimatedSat}
                      </span>
                    </div>
                  )}
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {mockTaskIds.map((id, idx) => {
                    const res = checkedResults[id];
                    const isCurrent = id === activeTask.id;
                    let cls =
                      'bg-[#F8FAFC] dark:bg-[#0D1016] border-[#CBD5E1] dark:border-[#262A33] text-[#475569] dark:text-[#B8B3A8]';
                    if (res?.isCorrect === true) {
                      cls =
                        'bg-emerald-500/15 border-emerald-500/50 text-emerald-700 dark:text-emerald-300';
                    } else if (res?.isCorrect === false) {
                      cls = 'bg-rose-500/15 border-rose-500/50 text-rose-700 dark:text-rose-300';
                    }
                    return (
                      <button
                        key={id}
                        type="button"
                        onClick={() => setSelectedTaskId(id)}
                        className={`w-8 h-8 rounded-md border text-xs font-mono font-semibold tabular-nums cursor-pointer ${cls} ${
                          isCurrent ? 'ring-2 ring-[#A51C30]' : ''
                        }`}
                      >
                        {idx + 1}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Track & Filter Bar */}
            <div className="p-3 sm:p-4 rounded-xl border border-[#E2E8F0] dark:border-[#262A33] bg-white dark:bg-[#13151B] space-y-2.5">
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      if (mockMode) handleStopMock();
                      setTrackFilter('all');
                    }}
                    className={`px-2.5 py-1.5 rounded-md border text-xs font-semibold tabular-nums cursor-pointer whitespace-nowrap transition-colors ${
                      trackFilter === 'all'
                        ? 'bg-[#A51C30] border-[#A51C30] text-white'
                        : 'bg-[#F8FAFC] dark:bg-[#0D1016] border-[#CBD5E1] dark:border-[#262A33] text-[#475569] dark:text-[#B8B3A8]'
                    }`}
                  >
                    {tr('Все разделы', 'Бүх хэсэг', 'All Tracks')} ({trackCounts.all})
                  </button>
                  {(Object.keys(HARVARD_TRACK_META) as HarvardTrackId[]).map((tid) => (
                    <button
                      key={tid}
                      type="button"
                      onClick={() => {
                        if (mockMode) handleStopMock();
                        setTrackFilter(tid);
                      }}
                      className={`px-2.5 py-1.5 rounded-md border text-xs font-medium tabular-nums cursor-pointer whitespace-nowrap transition-colors ${
                        trackFilter === tid
                          ? 'bg-[#A51C30] border-[#A51C30] text-white'
                          : 'bg-[#F8FAFC] dark:bg-[#0D1016] border-[#CBD5E1] dark:border-[#262A33] text-[#475569] dark:text-[#B8B3A8]'
                      }`}
                    >
                      {HARVARD_TRACK_META[tid].shortLabel[lang]} ({trackCounts[tid]})
                    </button>
                  ))}
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <div className="inline-flex rounded-lg border border-[#CBD5E1] dark:border-[#262A33] bg-[#F8FAFC] dark:bg-[#0D1016] p-0.5 text-xs">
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
                      {tr('Новые', 'Шинэ', 'New')}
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
                    onChange={(e) => setDifficultyFilter(e.target.value as 'all' | HarvardDifficulty)}
                    className="px-2.5 py-1.5 rounded-lg border border-[#CBD5E1] dark:border-[#262A33] bg-[#F8FAFC] dark:bg-[#0D1016] text-xs text-[#0F172A] dark:text-[#F4F1EA]"
                  >
                    <option value="all">{tr('Любая сложность', 'Бүх түвшин', 'Any Level')}</option>
                    {(Object.keys(HARVARD_DIFFICULTY_META) as HarvardDifficulty[]).map((d) => (
                      <option key={d} value={d}>
                        {HARVARD_DIFFICULTY_META[d][lang]}
                      </option>
                    ))}
                  </select>

                  <div className="relative">
                    <Search className="w-3.5 h-3.5 text-[#64748B] absolute left-2.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder={tr('Поиск темы...', 'Сэдэв хайх...', 'Search topic...')}
                      className="pl-8 pr-3 py-1.5 w-40 sm:w-48 rounded-lg border border-[#CBD5E1] dark:border-[#262A33] bg-[#F8FAFC] dark:bg-[#0D1016] text-xs text-[#0F172A] dark:text-[#F4F1EA]"
                    />
                  </div>
                </div>
              </div>
              {trackFilter !== 'all' && (
                <div className="text-xs text-[#64748B] dark:text-[#9A9589] flex flex-wrap items-center justify-between gap-2 border-t border-[#E2E8F0] dark:border-[#232730] pt-2">
                  <span>{HARVARD_TRACK_META[trackFilter].description[lang]}</span>
                  <span className="font-mono font-semibold text-[#A51C30] dark:text-[#F06478]">
                    {HARVARD_TRACK_META[trackFilter].targetBenchmark[lang]}
                  </span>
                </div>
              )}
            </div>

            {/* Main 2-Column Workspace */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
              {/* Left Task List */}
              <div className="lg:col-span-4 rounded-xl border border-[#E2E8F0] dark:border-[#262A33] bg-white dark:bg-[#13151B] overflow-hidden">
                <div className="px-4 py-3 border-b border-[#E2E8F0] dark:border-[#262A33] flex items-center justify-between text-xs font-mono text-[#64748B] dark:text-[#848077]">
                  <span>
                    {tr('Заданий:', 'Даалгавар:', 'Tasks:')}{' '}
                    <strong className="text-[#0F172A] dark:text-[#F4F1EA]">
                      {filteredTasks.length}
                    </strong>
                  </span>
                  {progress.solvedIds.length > 0 && (
                    <button
                      type="button"
                      onClick={() => {
                        setProgress((prev) => ({
                          ...prev,
                          solvedIds: [],
                          wrongIds: [],
                          streak: 0,
                          bestStreak: 0,
                        }));
                        setCheckedResults({});
                      }}
                      className="hover:text-[#0F172A] dark:hover:text-white flex items-center gap-1 cursor-pointer"
                    >
                      <RotateCcw className="w-3 h-3" />
                      <span>{tr('Сброс', 'Тэглэх', 'Reset')}</span>
                    </button>
                  )}
                </div>

                <div className="max-h-[560px] overflow-y-auto divide-y divide-[#E2E8F0] dark:divide-[#262A33]">
                  {filteredTasks.length === 0 ? (
                    <div className="p-6 text-center text-xs text-[#64748B] dark:text-[#848077]">
                      {tr(
                        'Нет задач по выбранному фильтру.',
                        'Шүүлтүүрт тохирох даалгавар олдсонгүй.',
                        'No matching tasks found.'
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
                              ? 'bg-[#FDF4F5] dark:bg-[#1D1519]'
                              : 'hover:bg-[#F8FAFC] dark:hover:bg-[#171A21]'
                          }`}
                        >
                          <div className="min-w-0 space-y-1">
                            <div className="flex flex-wrap items-center gap-1.5 text-[10px] font-mono">
                              <span className="px-1.5 py-0.5 rounded font-semibold bg-[#A51C30]/12 text-[#A51C30] dark:text-[#F06478]">
                                {HARVARD_TRACK_META[task.track].shortLabel[lang]}
                              </span>
                              <span className="text-[#64748B] dark:text-[#848077]">
                                {task.sourceLabel}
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
                                  isActive
                                    ? 'text-[#A51C30] dark:text-[#F06478]'
                                    : 'text-[#94A3B8]'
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

              {/* Right Active Solver Card */}
              <div className="lg:col-span-8 rounded-xl border border-[#CBD5E1] dark:border-[#262A33] bg-white dark:bg-[#13151B] p-5 sm:p-6 space-y-5 shadow-sm">
                {/* Metadata Header */}
                <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#E2E8F0] dark:border-[#262A33] pb-4">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono">
                      <span className="px-2 py-0.5 rounded bg-[#A51C30]/12 text-[#A51C30] dark:text-[#F06478] font-semibold">
                        {activeTask.code}
                      </span>
                      <span className="text-[#475569] dark:text-[#B8B3A8]">
                        {activeTask.sourceLabel}
                      </span>
                      <span className="text-[#64748B] dark:text-[#848077]">·</span>
                      <span className="text-[#64748B] dark:text-[#848077]">
                        {HARVARD_DIFFICULTY_META[activeTask.difficulty][lang]}
                      </span>
                    </div>
                    <h3 className="font-serif text-xl sm:text-2xl font-bold text-[#0F172A] dark:text-[#F4F1EA]">
                      {activeTask.title[lang]}
                    </h3>
                    <div className="text-xs text-[#64748B] dark:text-[#848077]">
                      {activeTask.topic[lang]}
                    </div>
                  </div>

                  <a
                    href={activeTask.officialUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-3 py-1.5 rounded-lg border border-[#CBD5E1] dark:border-[#262A33] text-xs font-medium text-[#A51C30] dark:text-[#F06478] hover:bg-[#FDF4F5] dark:hover:bg-[#1D1519] flex items-center gap-1.5 shrink-0"
                  >
                    <span>{tr('Официальный ресурс', 'Албан эх сурвалж', 'Official Resource')}</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                </div>

                {/* Optional Passage */}
                {activeTask.passage && (
                  <div className="p-4 rounded-lg border-l-4 border-[#A51C30] bg-[#FAF8F6] dark:bg-[#19161A] text-sm text-[#1E293B] dark:text-[#E5E0D6] leading-relaxed italic">
                    <ScientificMarkdown content={activeTask.passage[lang]} />
                  </div>
                )}

                {/* Question Statement */}
                <div className="text-sm sm:text-base text-[#0F172A] dark:text-[#F4F1EA] leading-relaxed">
                  <ScientificMarkdown content={activeTask.statement[lang]} />
                </div>

                {/* Multiple Choice Options */}
                {activeTask.answerType === 'choice' && activeTask.choices && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {activeTask.choices.map((ch) => {
                      const selected = (answerInputs[activeTask.id] || '') === ch.id;
                      return (
                        <button
                          key={ch.id}
                          type="button"
                          onClick={() => {
                            setAnswerInputs((prev) => ({ ...prev, [activeTask.id]: ch.id }));
                            if (!mockFinished) {
                              handleCheckAnswer(activeTask, ch.id);
                            }
                          }}
                          className={`p-3 rounded-lg border text-left text-xs sm:text-sm flex items-start gap-2.5 cursor-pointer transition-colors ${
                            selected
                              ? 'border-[#A51C30] bg-[#A51C30]/8 text-[#0F172A] dark:text-[#F4F1EA] font-medium'
                              : 'border-[#CBD5E1] dark:border-[#262A33] bg-[#F8FAFC] dark:bg-[#0D1016] text-[#334155] dark:text-[#D5D0C5] hover:border-[#A51C30]/50'
                          }`}
                        >
                          <span
                            className={`w-5 h-5 rounded text-[11px] font-mono font-bold flex items-center justify-center shrink-0 mt-0.5 ${
                              selected
                                ? 'bg-[#A51C30] text-white'
                                : 'bg-[#E2E8F0] dark:bg-[#262A33] text-[#475569] dark:text-[#B8B3A8]'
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

                {/* Answer Input Form */}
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
                          ? tr(
                              'Выберите вариант выше или введите номер (1–4)...',
                              'Дээрх сонголтоос сонгох эсвэл 1–4 оруул...',
                              'Pick an option above or enter 1–4...'
                            )
                          : tr(
                              'Введите числовой ответ...',
                              'Тоон хариугаа оруулна уу...',
                              'Enter your numeric answer...'
                            )
                      }
                      className="w-full px-3.5 py-2.5 pr-14 rounded-lg border border-[#CBD5E1] dark:border-[#2E3440] bg-white dark:bg-[#0D1016] text-sm font-mono text-[#0F172A] dark:text-[#F4F1EA] focus:outline-none focus:ring-2 focus:ring-[#A51C30]/35"
                    />
                    {activeTask.unit && (
                      <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-mono text-[#64748B] dark:text-[#848077]">
                        {activeTask.unit[lang]}
                      </span>
                    )}
                  </div>

                  <button
                    type="submit"
                    className="px-4 py-2.5 rounded-lg bg-[#A51C30] hover:bg-[#871627] text-white text-xs sm:text-sm font-semibold flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    <span>{tr('Проверить', 'Шалгах', 'Check Answer')}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      setShowSolutionMap((prev) => ({
                        ...prev,
                        [activeTask.id]: !prev[activeTask.id],
                      }))
                    }
                    className="px-3.5 py-2.5 rounded-lg border border-[#CBD5E1] dark:border-[#262A33] bg-[#F8FAFC] dark:bg-[#1A1D23] hover:bg-[#E2E8F0] dark:hover:bg-[#232830] text-xs font-semibold text-[#0F172A] dark:text-[#F4F1EA] flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
                  >
                    <HelpCircle className="w-3.5 h-3.5 text-[#A51C30] dark:text-[#F06478]" />
                    <span>
                      {activeSolutionOpen
                        ? tr('Скрыть разбор', 'Тайлбар нуух', 'Hide Solution')
                        : tr('Разбор', 'Алхамчилсан бодолт', 'Solution')}
                    </span>
                  </button>
                </form>

                {/* Result Verdict */}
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
                          ? tr(
                              'Верно! Отличный темп уровня Harvard.',
                              'Зөв! Харвардын түвшний хариулт.',
                              'Correct! Harvard-level precision.'
                            )
                          : tr(
                              'Пока неверно — откройте подсказку или пошаговый разбор.',
                              'Буруу байна — санаа эсвэл тайлбарыг нээж харна уу.',
                              'Not quite yet — check the hint or full derivation below.'
                            )}
                      </div>
                      {!activeCheck.isCorrect && (
                        <div className="text-xs opacity-85 font-mono">
                          {tr('Ожидаемый ответ:', 'Зөв хариу:', 'Expected answer:')}{' '}
                          {activeCheck.normalizedExpected}
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {/* Hint & Stepwise Solution */}
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      setShowHintMap((prev) => ({
                        ...prev,
                        [activeTask.id]: !prev[activeTask.id],
                      }))
                    }
                    className="px-3 py-1.5 rounded-lg border border-amber-500/40 bg-amber-500/10 text-amber-800 dark:text-amber-300 text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                  >
                    <Lightbulb className="w-3.5 h-3.5" />
                    <span>
                      {activeHintOpen
                        ? tr('Скрыть подсказку', 'Санаа нуух', 'Hide Hint')
                        : tr('Подсказка', 'Санаа', 'Hint')}
                    </span>
                  </button>

                  <button
                    type="button"
                    disabled={aiVariantLoading}
                    onClick={() => handleGenerateSimilarWithAi(activeTask)}
                    className="px-3 py-1.5 rounded-lg border border-[#A51C30]/40 bg-[#A51C30]/8 text-[#A51C30] dark:text-[#F06478] text-xs font-semibold flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>
                      {aiVariantLoading
                        ? tr('Генерирую задачу...', 'Бодлого зохиож байна...', 'Generating...')
                        : tr('Похожая задача от ИИ', 'AI ижил бодлого', 'AI Similar Task')}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      onOpenAiTeacher(
                        tr(
                          `Разбери задачу формата ${activeTask.sourceLabel} («${activeTask.title.ru}») максимально строго, как репетитор по поступлению в Гарвард. Покажи ключевую идею, частые ловушки на экзамене и дай 1 контрольный вопрос для закрепления.\n\nУсловие:\n${activeTask.statement.ru}`,
                          `${activeTask.sourceLabel} («${activeTask.title.mn}») бодлогыг Харвардын багш шиг нарийн тайлбарлаж, түгээмэл алдаа ба 1 бататгах асуулт өгнө үү.\n\n${activeTask.statement.mn}`,
                          `Walk me through this ${activeTask.sourceLabel} problem ("${activeTask.title.en}") like a strict Harvard tutor. Highlight the core intuition, common exam traps, and end with 1 follow-up check question.\n\n${activeTask.statement.en}`
                        )
                      )
                    }
                    className="px-3 py-1.5 rounded-lg border border-[#CBD5E1] dark:border-[#262A33] text-xs font-semibold text-[#0F172A] dark:text-[#F4F1EA] hover:bg-[#F8FAFC] dark:hover:bg-[#1A1D23] flex items-center gap-1.5 cursor-pointer"
                  >
                    <BrainCircuit className="w-3.5 h-3.5 text-[#1D4ED8] dark:text-[#60A5FA]" />
                    <span>{tr('Разобрать с Архи', 'Архитай задлах', 'Ask Archi')}</span>
                  </button>
                </div>

                {activeHintOpen && (
                  <div className="p-3.5 rounded-lg border border-amber-500/30 bg-amber-500/8 text-xs sm:text-sm text-[#334155] dark:text-[#E5E0D6]">
                    <ScientificMarkdown content={activeTask.hint[lang]} />
                  </div>
                )}

                {activeSolutionOpen && (
                  <div className="p-4 rounded-xl border border-[#E2E8F0] dark:border-[#262A33] bg-[#F8FAFC] dark:bg-[#0E1015] space-y-3">
                    <div className="text-xs font-mono uppercase tracking-wider text-[#A51C30] dark:text-[#F06478] font-semibold">
                      {tr('Пошаговое решение', 'Алхамчилсан бодолт', 'Step-by-Step Solution')}
                    </div>
                    <ol className="space-y-2 text-xs sm:text-sm text-[#1E293B] dark:text-[#E5E0D6] list-decimal list-inside">
                      {activeTask.solutionSteps.map((step, i) => (
                        <li key={i} className="leading-relaxed">
                          <ScientificMarkdown content={step[lang]} />
                        </li>
                      ))}
                    </ol>
                    <div className="pt-2 border-t border-[#E2E8F0] dark:border-[#262A33] text-xs text-[#475569] dark:text-[#B8B3A8]">
                      <ScientificMarkdown content={activeTask.explanation[lang]} />
                    </div>
                  </div>
                )}

                {aiVariantText && (
                  <div className="p-4 rounded-xl border border-[#A51C30]/35 bg-[#FDF4F5] dark:bg-[#1B1418] space-y-2">
                    <div className="text-xs font-mono uppercase tracking-wider text-[#A51C30] dark:text-[#F06478] font-semibold flex items-center gap-1.5">
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>
                        {tr('Новая задача от Архи', 'Архигийн шинэ бодлого', 'Fresh AI Practice Task')}
                      </span>
                    </div>
                    <div className="text-xs sm:text-sm text-[#0F172A] dark:text-[#F4F1EA]">
                      <ScientificMarkdown content={aiVariantText} />
                    </div>
                  </div>
                )}

                {/* Prev / Next Footer */}
                <div className="flex items-center justify-between pt-3 border-t border-[#E2E8F0] dark:border-[#262A33]">
                  <button
                    type="button"
                    disabled={activeIndex <= 0}
                    onClick={() => {
                      const prev = filteredTasks[activeIndex - 1];
                      if (prev) {
                        setSelectedTaskId(prev.id);
                        setAiVariantText(null);
                      }
                    }}
                    className="px-3 py-1.5 rounded-lg border border-[#CBD5E1] dark:border-[#262A33] text-xs font-medium flex items-center gap-1 cursor-pointer disabled:opacity-40"
                  >
                    <ChevronLeft className="w-3.5 h-3.5" />
                    <span>{tr('Назад', 'Өмнөх', 'Previous')}</span>
                  </button>
                  <span className="text-xs font-mono text-[#64748B] dark:text-[#848077] tabular-nums">
                    {activeIndex + 1} / {filteredTasks.length}
                  </span>
                  <button
                    type="button"
                    disabled={activeIndex >= filteredTasks.length - 1}
                    onClick={() => {
                      const next = filteredTasks[activeIndex + 1];
                      if (next) {
                        setSelectedTaskId(next.id);
                        setAiVariantText(null);
                      }
                    }}
                    className="px-3 py-1.5 rounded-lg border border-[#CBD5E1] dark:border-[#262A33] text-xs font-medium flex items-center gap-1 cursor-pointer disabled:opacity-40"
                  >
                    <span>{tr('Далее', 'Дараах', 'Next')}</span>
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ===================== TAB 2: ESSAYS & INTERVIEW ===================== */}
        {mainTab === 'essays' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            {/* Prompt Selector */}
            <div className="lg:col-span-4 rounded-xl border border-[#E2E8F0] dark:border-[#262A33] bg-white dark:bg-[#13151B] overflow-hidden divide-y divide-[#E2E8F0] dark:divide-[#262A33]">
              {HARVARD_ESSAY_PROMPTS.map((p) => {
                const isActive = p.id === selectedEssayPrompt.id;
                const savedWords = countWords(progress.essayDrafts[p.id] || '');
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => {
                      setSelectedPromptId(p.id);
                      setEssayFeedback(null);
                    }}
                    className={`w-full text-left px-4 py-3.5 cursor-pointer transition-colors space-y-1 ${
                      isActive
                        ? 'bg-[#FDF4F5] dark:bg-[#1D1519]'
                        : 'hover:bg-[#F8FAFC] dark:hover:bg-[#171A21]'
                    }`}
                  >
                    <div className="flex items-center justify-between text-[10px] font-mono">
                      <span className="px-1.5 py-0.5 rounded bg-[#A51C30]/12 text-[#A51C30] dark:text-[#F06478] font-semibold uppercase">
                        {p.category === 'essay'
                          ? tr(`Эссе · ${p.wordLimit} слов`, `Эссэ · ${p.wordLimit} үг`, `Essay · ${p.wordLimit}w`)
                          : tr('Интервью', 'Ярилцлага', 'Interview')}
                      </span>
                      {savedWords > 0 && (
                        <span className="text-[#059669] dark:text-[#34D399] tabular-nums">
                          {savedWords} {tr('сл.', 'үг', 'w')}
                        </span>
                      )}
                    </div>
                    <div className="text-xs font-semibold text-[#0F172A] dark:text-[#F4F1EA]">
                      {p.title[lang]}
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Essay Editor & Rubric Feedback */}
            <div className="lg:col-span-8 rounded-xl border border-[#CBD5E1] dark:border-[#262A33] bg-white dark:bg-[#13151B] p-5 sm:p-6 space-y-4">
              <div className="space-y-1.5 border-b border-[#E2E8F0] dark:border-[#262A33] pb-4">
                <div className="text-xs font-mono uppercase tracking-wider text-[#A51C30] dark:text-[#F06478] font-semibold">
                  {selectedEssayPrompt.category === 'essay'
                    ? tr('Короткое эссе Harvard College', 'Harvard College богино эссэ', 'Harvard College Short Essay')
                    : tr('Интервью с выпускником Гарварда', 'Төгсөгчтэй хийх ярилцлага', 'Harvard Alumni Interview')}
                </div>
                <h3 className="font-serif text-xl sm:text-2xl font-bold text-[#0F172A] dark:text-[#F4F1EA]">
                  {selectedEssayPrompt.title[lang]}
                </h3>
                <blockquote className="mt-2 p-3.5 rounded-lg border-l-4 border-[#A51C30] bg-[#FAF8F6] dark:bg-[#19161A] text-sm text-[#1E293B] dark:text-[#E5E0D6] italic">
                  {selectedEssayPrompt.prompt.en}
                </blockquote>
              </div>

              <div className="text-xs sm:text-sm text-[#475569] dark:text-[#B8B3A8]">
                <strong className="text-[#0F172A] dark:text-[#F4F1EA]">
                  {tr('Что смотрит приёмная комиссия: ', 'Элсэлтийн комиссын анхаарах зүйл: ', 'What readers look for: ')}
                </strong>
                {selectedEssayPrompt.admissionsFocus[lang]}
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs font-mono tabular-nums">
                  <label
                    htmlFor={`harvard-draft-${selectedEssayPrompt.id}`}
                    className="font-semibold text-[#0F172A] dark:text-[#F4F1EA]"
                  >
                    {tr('Ваш черновик (автосохранение)', 'Таны ноорог (авто хадгалалт)', 'Your Draft (auto-saved)')}
                  </label>
                  <span
                    className={
                      overWordLimit
                        ? 'text-[#DC2626] dark:text-[#F87171] font-bold'
                        : 'text-[#64748B] dark:text-[#848077]'
                    }
                  >
                    {draftWordCount}
                    {selectedEssayPrompt.wordLimit ? ` / ${selectedEssayPrompt.wordLimit}` : ''}{' '}
                    {tr('слов', 'үг', 'words')}
                  </span>
                </div>
                <textarea
                  id={`harvard-draft-${selectedEssayPrompt.id}`}
                  value={activeDraft}
                  onChange={(e) => {
                    const val = e.target.value;
                    setProgress((prev) => ({
                      ...prev,
                      essayDrafts: { ...prev.essayDrafts, [selectedEssayPrompt.id]: val },
                    }));
                  }}
                  rows={7}
                  placeholder={tr(
                    'Напишите черновик на английском (или на русском — Архи поможет отшлифовать и перевести на естественный академический английский)...',
                    'Англи эсвэл монгол хэлээр нооргоо бичээрэй — Архи засаж сайжруулж өгнө...',
                    'Draft your response here — Archi will score it against Harvard’s admissions criteria and suggest sharp edits...'
                  )}
                  className="w-full p-3.5 rounded-lg border border-[#CBD5E1] dark:border-[#2E3440] bg-[#FAF9F7] dark:bg-[#0D1016] text-sm text-[#0F172A] dark:text-[#F4F1EA] leading-relaxed focus:outline-none focus:ring-2 focus:ring-[#A51C30]/35"
                />
              </div>

              <div className="p-3.5 rounded-lg border border-[#E2E8F0] dark:border-[#262A33] bg-[#F8FAFC] dark:bg-[#0E1015] space-y-1.5">
                <div className="text-[11px] font-mono uppercase tracking-wider text-[#64748B] dark:text-[#848077] font-semibold">
                  {tr('Чек-лист сильного ответа', 'Сайн хариултын шалгуур', 'Strong Response Checklist')}
                </div>
                <ul className="space-y-1 text-xs text-[#334155] dark:text-[#D5D0C5]">
                  {selectedEssayPrompt.checklist.map((item, i) => (
                    <li key={i} className="flex items-start gap-2">
                      <CheckCircle2 className="w-3.5 h-3.5 text-[#059669] dark:text-[#34D399] shrink-0 mt-0.5" />
                      <span>{item[lang]}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  disabled={essayFeedbackLoading}
                  onClick={handleAnalyzeEssayWithArchi}
                  className="px-4 py-2.5 rounded-lg bg-[#A51C30] hover:bg-[#871627] text-white text-xs sm:text-sm font-semibold flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
                >
                  <BrainCircuit className="w-4 h-4" />
                  <span>
                    {essayFeedbackLoading
                      ? tr('Проверяю как комиссия...', 'Үнэлж байна...', 'Reviewing draft...')
                      : activeDraft.trim()
                      ? tr('Оценить черновик с Архи', 'Нооргоо Архигаар шүүлгэх', 'Critique Draft with Archi')
                      : tr('Получить структуру ответа', 'Бүтэц зөвлөгөө авах', 'Get Answer Strategy')}
                  </span>
                </button>
              </div>

              {essayFeedback && (
                <div className="p-4 rounded-xl border border-[#A51C30]/35 bg-[#FDF4F5] dark:bg-[#1B1418] space-y-2">
                  <div className="text-xs font-mono uppercase tracking-wider text-[#A51C30] dark:text-[#F06478] font-semibold">
                    {tr('Разбор Harvard Admissions Reader', 'Шүүгчийн дүгнэлт', 'Admissions Reader Critique')}
                  </div>
                  <div className="text-xs sm:text-sm text-[#0F172A] dark:text-[#F4F1EA]">
                    <ScientificMarkdown content={essayFeedback} />
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </section>
  );
};
