import React, { useState, useEffect } from 'react';
import { 
  FlaskConical, Sparkles, BrainCircuit, CheckCircle2, 
  ArrowRight, RotateCcw, Award, BarChart3, FileText, Copy, 
  Download, Printer, AlertTriangle, 
  TrendingUp, Clock, Lightbulb, Target, BookOpen, Layers, Zap, Loader2
} from 'lucide-react';
import { ScientificMarkdown } from './ScientificMarkdown.tsx';
import { PredictivePreGenLab } from './PredictivePreGenLab.tsx';
import type { UserAccount } from '../types.ts';
import { notifyAuthRequired } from '../services/apiClient.ts';
import { useLanguage } from '../i18n/LanguageContext.tsx';

interface ResearchLabProps {
  currentUser?: UserAccount | null;
  onOpenAiTeacher?: (prompt?: string) => void;
  onCognitiveUpdated?: () => void;
}

export const ResearchLabSection: React.FC<ResearchLabProps> = ({
  currentUser,
  onOpenAiTeacher,
  onCognitiveUpdated,
}) => {
  const { tr } = useLanguage();
  const [activeTab, setActiveTab] = useState<'experiment' | 'comparison' | 'analytics' | 'report' | 'pregen'>('pregen');
  
  // Experiment Flow States
  const [batteries, setBatteries] = useState<any[]>([]);
  const [selectedBatteryId, setSelectedBatteryId] = useState<string>('physics-newton-2');
  const [experimentStep, setExperimentStep] = useState<'intro' | 'pre_test' | 'learning' | 'post_test' | 'summary'>('intro');
  const [learningMethod, setLearningMethod] = useState<'socratic_bilimora' | 'direct_explanation'>('socratic_bilimora');
  
  // Pre-test state
  const [preAnswers, setPreAnswers] = useState<Record<number, number>>({});
  const [preTimeStart, setPreTimeStart] = useState<number>(0);
  const [preTestScore, setPreTestScore] = useState<number>(0);
  const [preTimeTaken, setPreTimeTaken] = useState<number>(0);

  // Learning phase state (Socratic)
  const [hintsUsedCount, setHintsUsedCount] = useState<number>(0);
  const [independenceScore, setIndependenceScore] = useState<number>(100);
  const [learningStartTime, setLearningStartTime] = useState<number>(0);
  const [studentThought, setStudentThought] = useState<string>('');
  const [socraticHistory, setSocraticHistory] = useState<Array<{ role: 'ai' | 'student'; text: string }>>([]);
  const [activeRecallText, setActiveRecallText] = useState<string>('');
  const [reflectionText, setReflectionText] = useState<string>('');
  const [socraticLoading, setSocraticLoading] = useState<boolean>(false);

  // Post-test state
  const [postAnswers, setPostAnswers] = useState<Record<number, number>>({});
  const [postTimeStart, setPostTimeStart] = useState<number>(0);
  const [postTestScore, setPostTestScore] = useState<number>(0);
  const [_postTimeTaken, setPostTimeTaken] = useState<number>(0);
  const [transferTaskSelected, setTransferTaskSelected] = useState<number | null>(null);
  const [isTransferSolved, setIsTransferSolved] = useState<boolean>(false);

  // Comparison Tab State
  const [compareProblem, setCompareProblem] = useState<string>(() =>
    tr(
      'Тело массой 4 кг движется под действием силы 20 Н. За какое время оно наберет скорость 25 м/с из состояния покоя?',
      '4 кг масстай биет 20 Н хүчний үйлчлэлээр хөдөлж байна. Тайван байдлаас 25 м/с хурдтай болох хугацааг олно уу?',
      'A 4 kg body accelerates from rest under a 20 N net force. How long does it take to reach 25 m/s?'
    )
  );
  const [compareTopic, setCompareTopic] = useState<string>(() =>
    tr('Физика: Динамика Ньютона', 'Физик: Ньютоны динамик', 'Physics: Newtonian Dynamics')
  );
  const [comparisonResult, setComparisonResult] = useState<any | null>(null);
  const [isComparing, setIsComparing] = useState<boolean>(false);

  // Analytics & Sessions State
  const [storedSessions, setStoredSessions] = useState<any[]>([]);
  const [showDemoSample, setShowDemoSample] = useState<boolean>(false);
  const [reportMarkdown, setReportMarkdown] = useState<string>('');
  const [reportLoading, setReportLoading] = useState<boolean>(false);
  const [copiedReport, setCopiedReport] = useState<boolean>(false);

  // Fetch batteries & sessions on mount with AbortController cleanup
  useEffect(() => {
    const controller = new AbortController();
    fetch('/api/research/batteries', { signal: controller.signal, credentials: 'include' })
      .then((res) => res.json())
      .then((data) => {
        if (data.batteries && data.batteries.length > 0) {
          setBatteries(data.batteries);
          setSelectedBatteryId(data.batteries[0].topicId);
        }
      })
      .catch((err) => {
        if (err?.name !== 'AbortError') {
          console.warn('Failed to load research batteries:', err);
        }
      });

    fetch('/api/research/sessions', { signal: controller.signal, credentials: 'include' })
      .then((res) => res.json())
      .then((data) => {
        if (data.sessions) {
          setStoredSessions(data.sessions);
        }
      })
      .catch((err) => {
        if (err?.name !== 'AbortError') {
          console.warn('Failed to load research sessions:', err);
        }
      });

    return () => controller.abort();
  }, []);

  const loadSessions = () => {
    fetch('/api/research/sessions', { credentials: 'include' })
      .then((res) => res.json())
      .then((data) => {
        if (data.sessions) {
          setStoredSessions(data.sessions);
        }
      })
      .catch((err) => console.warn('Failed to load research sessions:', err));
  };

  const currentBattery = batteries.find((b) => b.topicId === selectedBatteryId) || batteries[0];

  // Start pre-test
  const handleStartPreTest = () => {
    setPreAnswers({});
    setPreTimeStart(Date.now());
    setExperimentStep('pre_test');
  };

  // Submit pre-test
  const handleSubmitPreTest = () => {
    if (!currentBattery) return;
    const timeTaken = Math.round((Date.now() - preTimeStart) / 1000);
    setPreTimeTaken(timeTaken);

    let correct = 0;
    currentBattery.preTest.forEach((q: any) => {
      if (preAnswers[q.id] === q.correctIndex) {
        correct++;
      }
    });

    const score = Math.round((correct / currentBattery.preTest.length) * 100);
    setPreTestScore(score);

    // Initialize learning step
    setExperimentStep('learning');
    setLearningStartTime(Date.now());
    setHintsUsedCount(0);
    setIndependenceScore(100);
    setStudentThought('');
    setActiveRecallText('');
    setReflectionText('');
    setSocraticHistory([
      {
        role: 'ai',
        text:
          currentBattery.learningTask.initialQuestion ||
          tr('С чего начнём рассуждение по этой задаче?', 'Энэ бодлогын эргэцүүллийг юунаас эхлэх вэ?', 'Where should we begin reasoning on this problem?'),
      },
    ]);
  };

  // Handle Socratic Action
  const handleSocraticAction = async (action: 'hint_1' | 'hint_2' | 'hint_3_full' | 'check_step') => {
    if (!currentBattery) return;
    setSocraticLoading(true);

    let nextHints = hintsUsedCount;
    if (action === 'hint_1' && nextHints < 1) nextHints = 1;
    if (action === 'hint_2' && nextHints < 2) nextHints = 2;
    if (action === 'hint_3_full') nextHints = 3;

    setHintsUsedCount(nextHints);

    let nextIndep = 100;
    if (nextHints === 1) nextIndep = 75;
    else if (nextHints === 2) nextIndep = 45;
    else if (nextHints >= 3) nextIndep = 10;
    setIndependenceScore(nextIndep);

    if (action === 'check_step' && studentThought.trim()) {
      setSocraticHistory((prev) => [...prev, { role: 'student', text: studentThought.trim() }]);
    }

    try {
      const res = await fetch('/api/pedagogy/socratic-step', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          problemText: currentBattery.learningTask.problemText,
          studentInput: action === 'check_step' ? studentThought : '',
          action: action === 'check_step' ? 'check_student_step' : action === 'hint_1' ? 'hint_level_1' : action === 'hint_2' ? 'hint_level_2' : 'hint_level_3_full',
          hintsUsedSoFar: hintsUsedCount,
        }),
      });
      const data = await res.json();
      if (res.status === 401) {
        notifyAuthRequired(data?.error);
      }
      if (!res.ok) {
        throw new Error(data?.error || 'Socratic AI unavailable');
      }
      if (data && data.replyText) {
        setSocraticHistory((prev) => [...prev, { role: 'ai', text: data.replyText }]);
      }
    } catch {
      // Deterministic fallback
      let fallbackText = '';
      if (action === 'hint_1') fallbackText = currentBattery.learningTask.hint1;
      else if (action === 'hint_2') fallbackText = currentBattery.learningTask.hint2;
      else if (action === 'hint_3_full') fallbackText = currentBattery.learningTask.hint3Full;
      else fallbackText = tr(
        'Ход мысли логичен. Теперь подставь известные числовые параметры и проверь единицы измерения!',
        'Сэтгэлгээний дараалал зөв байна. Одоо өгөгдсөн тоон утгуудыг орлуулж нэгжийг шалгаарай!',
        'Your line of reasoning is solid. Now substitute the known numerical values and check your units!'
      );

      setSocraticHistory((prev) => [...prev, { role: 'ai', text: fallbackText }]);
    } finally {
      if (action === 'check_step') {
        setStudentThought('');
      }
      setSocraticLoading(false);
    }
  };

  // Finish learning, start post-test
  const handleStartPostTest = () => {
    setPostAnswers({});
    setTransferTaskSelected(null);
    setPostTimeStart(Date.now());
    setExperimentStep('post_test');
  };

  // Submit post-test and finalize experiment
  const handleSubmitPostTest = async () => {
    if (!currentBattery) return;
    const timeTaken = Math.round((Date.now() - postTimeStart) / 1000);
    setPostTimeTaken(timeTaken);

    let correct = 0;
    currentBattery.postTest.forEach((q: any) => {
      if (postAnswers[q.id] === q.correctIndex) {
        correct++;
      }
    });

    const score = Math.round((correct / currentBattery.postTest.length) * 100);
    setPostTestScore(score);

    const isTransferCorrect = transferTaskSelected === currentBattery.transferTask.correctIndex;
    setIsTransferSolved(isTransferCorrect);

    const delta = score - preTestScore;

    // Record session to backend
    const sessionPayload = {
      userId: currentUser?.email || 'guest_student',
      userEmail: currentUser?.email,
      topicId: currentBattery.topicId,
      topicTitle: currentBattery.topicTitle,
      method: learningMethod,
      preTestResult: {
        scorePercent: preTestScore,
        correctCount: Math.round((preTestScore / 100) * currentBattery.preTest.length),
        totalCount: currentBattery.preTest.length,
        timeSeconds: preTimeTaken,
        answers: Object.entries(preAnswers).map(([qid, sel]) => ({
          questionId: Number(qid),
          selectedIndex: Number(sel),
          isCorrect: sel === currentBattery.preTest.find((q: any) => q.id === Number(qid))?.correctIndex,
        })),
      },
      learningPhase: {
        timeSeconds: Math.round((Date.now() - learningStartTime) / 1000),
        hintsUsedCount: hintsUsedCount,
        independenceScore: independenceScore,
        studentStepsCount: socraticHistory.filter((m) => m.role === 'student').length,
        diagnosedErrors: [],
        activeRecallSubmitted: activeRecallText || undefined,
        reflectionText: reflectionText || undefined,
      },
      postTestResult: {
        scorePercent: score,
        correctCount: correct,
        totalCount: currentBattery.postTest.length,
        timeSeconds: timeTaken,
        transferTaskSolved: isTransferCorrect,
        answers: Object.entries(postAnswers).map(([qid, sel]) => ({
          questionId: Number(qid),
          selectedIndex: Number(sel),
          isCorrect: sel === currentBattery.postTest.find((q: any) => q.id === Number(qid))?.correctIndex,
        })),
      },
      deltaScorePercent: delta,
    };

    try {
      await fetch('/api/research/record-session', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(sessionPayload),
      });
      await fetch('/api/cognitive/record-event', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          eventType: hintsUsedCount > 0 ? 'hint_used' : 'self_attempt',
          subject: currentBattery.topicTitle,
          topic: currentBattery.topicTitle,
          hintsUsed: hintsUsedCount,
          hasStudentAttempt: true,
        }),
      });
      await fetch('/api/cognitive/record-event', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          eventType: 'transfer_attempt',
          subject: currentBattery.topicTitle,
          topic: currentBattery.topicTitle,
          transferSolved: isTransferCorrect,
        }),
      });
      onCognitiveUpdated?.();
      loadSessions();
    } catch (err) {
      console.warn('Failed to save session to backend:', err);
    }

    setExperimentStep('summary');
  };

  // Run Comparison Test
  const handleRunComparison = async () => {
    setIsComparing(true);
    try {
      const res = await fetch('/api/pedagogy/compare', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          topic: compareTopic,
          problem: compareProblem,
        }),
      });
      const data = await res.json();
      if (res.status === 401) {
        notifyAuthRequired(data?.error);
      }
      if (!res.ok) {
        throw new Error(data?.error || 'Comparison failed');
      }
      setComparisonResult(data);
    } catch (err) {
      console.warn('Comparison run error:', err);
    } finally {
      setIsComparing(false);
    }
  };

  // Load research report
  const handleLoadReport = async () => {
    setReportLoading(true);
    try {
      const res = await fetch('/api/research/report', { credentials: 'include' });
      const data = await res.json();
      setReportMarkdown(data.markdownReport || '');
    } catch (err) {
      console.warn('Report load error:', err);
    } finally {
      setReportLoading(false);
    }
  };

  useEffect(() => {
    if (activeTab === 'report' && !reportMarkdown) {
      handleLoadReport();
    }
  }, [activeTab, reportMarkdown]);

  const handleCopyReport = () => {
    navigator.clipboard.writeText(reportMarkdown);
    setCopiedReport(true);
    setTimeout(() => setCopiedReport(false), 2000);
  };

  const handleDownloadReport = () => {
    const blob = new Blob([reportMarkdown], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `bilimora-research-report-${Date.now()}.md`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handlePrintReport = () => {
    window.print();
  };

  // Demonstration Sample Data (Clearly Marked as Example!)
  const DEMO_SESSIONS = [
    {
      sessionId: 'demo_1',
      topicTitle: tr('Второй закон Ньютона и силы в механике', 'Ньютоны хоёрдугаар хууль ба механикийн хүч', "Newton's Second Law & Forces in Mechanics"),
      method: 'socratic_bilimora',
      createdAt: '2026-10-25T14:30:00Z',
      preTestResult: { scorePercent: 33, timeSeconds: 85 },
      learningPhase: { hintsUsedCount: 1, independenceScore: 75, timeSeconds: 210 },
      postTestResult: { scorePercent: 100, timeSeconds: 65, transferTaskSolved: true },
      deltaScorePercent: 67,
    },
    {
      sessionId: 'demo_2',
      topicTitle: tr('Квадратные уравнения и теорема Виета', 'Квадрат тэгшитгэл ба Виетийн теорем', "Quadratic Equations & Vieta's Formulas"),
      method: 'socratic_bilimora',
      createdAt: '2026-10-25T16:15:00Z',
      preTestResult: { scorePercent: 33, timeSeconds: 95 },
      learningPhase: { hintsUsedCount: 2, independenceScore: 45, timeSeconds: 280 },
      postTestResult: { scorePercent: 100, timeSeconds: 70, transferTaskSolved: true },
      deltaScorePercent: 67,
    },
    {
      sessionId: 'demo_3',
      topicTitle: tr('Второй закон Ньютона и силы в механике', 'Ньютоны хоёрдугаар хууль ба механикийн хүч', "Newton's Second Law & Forces in Mechanics"),
      method: 'direct_explanation',
      createdAt: '2026-10-25T17:00:00Z',
      preTestResult: { scorePercent: 33, timeSeconds: 80 },
      learningPhase: { hintsUsedCount: 3, independenceScore: 10, timeSeconds: 90 },
      postTestResult: { scorePercent: 67, timeSeconds: 88, transferTaskSolved: false },
      deltaScorePercent: 34,
    },
  ];

  const displayedSessions = storedSessions.length > 0 ? storedSessions : (showDemoSample ? DEMO_SESSIONS : []);

  return (
    <section id="research-lab" className="py-16 lg:py-24 relative bg-[#F8FAFC]/60 dark:bg-[#0F1115] border-b border-[#E2E8F0] dark:border-[#262A33] overflow-hidden">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        {/* Section Header */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-10">
          <div>
            <p className="text-xs font-mono tracking-[0.08em] text-[#64748B] dark:text-[#848077] mb-2">
              {tr('10 · Research Lab · Методология «Шаг в будущее»', '10 · Research Lab · «Ирээдүй рүү алхам» аргачлал', '10 · Research Lab · Step into the Future Methodology')}
            </p>
            <h2 className="font-serif text-3xl sm:text-4xl font-bold text-[#0F172A] dark:text-[#F4F1EA] tracking-tight font-editorial">
              {tr('Лаборатория мышления Bilimora', 'Bilimora сэтгэлгээний лаборатори', 'Bilimora Thinking Research Lab')}
            </h2>
            <p className="mt-2 text-base text-[#475569] dark:text-[#B8B3A8] max-w-2xl">
              {tr(
                'Экспериментальная методика развития самостоятельного научного мышления для исследовательских проектов и олимпиад.',
                'Судалгааны төсөл болон олимпиадад зориулсан бие даасан шинжлэх ухааны сэтгэлгээг хөгжүүлэх туршилтын арга зүй.',
                'Experimental methodology for building independent scientific reasoning for research projects and olympiads.'
              )}
            </p>
          </div>

          {/* Tab Selector */}
          <div className="flex flex-wrap items-center gap-1.5 p-1 bg-white dark:bg-[#121418] border border-[#E2E8F0] dark:border-[#262A33] rounded-xl">
            <button
              type="button"
              onClick={() => setActiveTab('pregen')}
              className={`px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 ${
                activeTab === 'pregen'
                  ? 'bg-[#1D4ED8] dark:bg-[#3B82F6] text-white'
                  : 'text-[#475569] dark:text-[#B8B3A8] hover:text-[#0F172A] dark:hover:text-[#F4F1EA] hover:bg-[#F8FAFC] dark:hover:bg-[#1A1D23]'
              }`}
            >
              <Zap className="w-3.5 h-3.5" />
              <span>{tr('Пре-генерация', 'Урьдчилан бэлтгэл', 'Pre-generation')}</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('experiment')}
              className={`px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 ${
                activeTab === 'experiment'
                  ? 'bg-[#1D4ED8] dark:bg-[#3B82F6] text-white'
                  : 'text-[#475569] dark:text-[#B8B3A8] hover:text-[#0F172A] dark:hover:text-[#F4F1EA] hover:bg-[#F8FAFC] dark:hover:bg-[#1A1D23]'
              }`}
            >
              <Target className="w-3.5 h-3.5" />
              <span>{tr('Pre/Post-тест', 'Pre/Post-тест', 'Pre/Post-test')}</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('comparison')}
              className={`px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 ${
                activeTab === 'comparison'
                  ? 'bg-[#1D4ED8] dark:bg-[#3B82F6] text-white'
                  : 'text-[#475569] dark:text-[#B8B3A8] hover:text-[#0F172A] dark:hover:text-[#F4F1EA] hover:bg-[#F8FAFC] dark:hover:bg-[#1A1D23]'
              }`}
            >
              <Layers className="w-3.5 h-3.5" />
              <span>{tr('Стенд ИИ', 'AI харьцуулах талбар', 'AI Bench')}</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('analytics')}
              className={`px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 ${
                activeTab === 'analytics'
                  ? 'bg-[#1D4ED8] dark:bg-[#3B82F6] text-white'
                  : 'text-[#475569] dark:text-[#B8B3A8] hover:text-[#0F172A] dark:hover:text-[#F4F1EA] hover:bg-[#F8FAFC] dark:hover:bg-[#1A1D23]'
              }`}
            >
              <BarChart3 className="w-3.5 h-3.5" />
              <span>{tr('Аналитика', 'Шинжилгээ', 'Analytics')}</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('report')}
              className={`px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 ${
                activeTab === 'report'
                  ? 'bg-[#1D4ED8] dark:bg-[#3B82F6] text-white'
                  : 'text-[#475569] dark:text-[#B8B3A8] hover:text-[#0F172A] dark:hover:text-[#F4F1EA] hover:bg-[#F8FAFC] dark:hover:bg-[#1A1D23]'
              }`}
            >
              <FileText className="w-3.5 h-3.5" />
              <span>{tr('Паспорт проекта', 'Төслийн паспорт', 'Project Report')}</span>
            </button>
          </div>
        </div>

        {/* TAB 0: PREDICTIVE TOKEN PRE-GENERATION & SEMANTIC CACHING */}
        {activeTab === 'pregen' && <PredictivePreGenLab />}

        {/* TAB 1: EXPERIMENT (PRE-TEST -> LEARNING -> POST-TEST) */}
        {activeTab === 'experiment' && (
          <div className="bg-slate-50 dark:bg-[#121418] border border-slate-200 dark:border-[#262A33] rounded-2xl p-6 lg:p-8">
            {/* Step Indicator */}
            <div className="flex items-center justify-between mb-8 pb-6 border-b border-slate-200 dark:border-[#262A33]">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-blue-50 dark:bg-blue-950/40 text-blue-600 dark:text-[#3B82F6] border border-blue-200 dark:border-blue-800/60 flex items-center justify-center font-bold">
                  {experimentStep === 'intro' ? '1' : experimentStep === 'pre_test' ? '2' : experimentStep === 'learning' ? '3' : experimentStep === 'post_test' ? '4' : '✓'}
                </div>
                <div>
                  <h3 className="text-lg font-bold text-slate-900 dark:text-[#F4F1EA]">
                    {experimentStep === 'intro' && tr('Выбор темы и метода эксперимента', 'Туршилтын сэдэв ба аргыг сонгох', 'Select topic & experimental method')}
                    {experimentStep === 'pre_test' && tr('Этап 1: Диагностический входной срез (Pre-test)', '1-р шат: Оролтын оношилгооны тест (Pre-test)', 'Stage 1: Diagnostic Baseline (Pre-test)')}
                    {experimentStep === 'learning' && (learningMethod === 'socratic_bilimora'
                      ? tr('Этап 2: Сократовское обучение с адаптивными подсказками', '2-р шат: Дасан зохицох зөвлөмжтэй Сократын сургалт', 'Stage 2: Socratic Learning with Adaptive Hints')
                      : tr('Этап 2: Прямое объяснение (Готовый ответ)', '2-р шат: Шууд тайлбар (Бэлэн хариу)', 'Stage 2: Direct Explanation (Ready Answer)'))}
                    {experimentStep === 'post_test' && tr('Этап 3: Итоговый срез и задача на перенос знаний (Post-test)', '3-р шат: Гаралтын хэмжилт ба мэдлэг шилжүүлэх бодлого (Post-test)', 'Stage 3: Final Assessment & Transfer Task (Post-test)')}
                    {experimentStep === 'summary' && tr('Результаты экспериментального исследования', 'Туршилтын судалгааны үр дүн', 'Experimental Study Results')}
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-[#848077]">
                    {tr('Тема:', 'Сэдэв:', 'Topic:')} {currentBattery?.topicTitle || tr('Загрузка...', 'Ачаалж байна...', 'Loading...')}
                  </p>
                </div>
              </div>

              {experimentStep !== 'intro' && (
                <button
                  onClick={() => setExperimentStep('intro')}
                  className="px-3 py-1.5 rounded-lg bg-white dark:bg-[#1A1D23] hover:bg-slate-100 dark:hover:bg-[#232832] border border-slate-200 dark:border-[#262A33] text-xs text-slate-700 dark:text-[#F4F1EA] flex items-center gap-1.5 transition-colors cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>{tr('Начать заново', 'Дахин эхлүүлэх', 'Start over')}</span>
                </button>
              )}
            </div>

            {/* STEP: INTRO */}
            {experimentStep === 'intro' && (
              <div className="space-y-6 max-w-3xl">
                <div>
                  <label className="block text-sm font-medium text-slate-700 dark:text-[#B8B3A8] mb-2">
                    {tr('Выберите предметный раздел для замера:', 'Хэмжилт хийх хичээлийн хэсгийг сонгоно уу:', 'Select a subject module for measurement:')}
                  </label>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {batteries.map((b) => (
                      <button
                        key={b.topicId}
                        onClick={() => setSelectedBatteryId(b.topicId)}
                        className={`p-4 rounded-xl text-left border transition-all cursor-pointer ${
                          selectedBatteryId === b.topicId
                            ? 'bg-white dark:bg-[#1A1D23] border-blue-600 dark:border-[#3B82F6] text-slate-900 dark:text-[#F4F1EA] shadow-sm ring-1 ring-blue-600/20'
                            : 'bg-white dark:bg-[#0B0C0E] border-slate-200 dark:border-[#262A33] text-slate-600 dark:text-[#B8B3A8] hover:border-slate-300 dark:hover:border-[#3B82F6]/50'
                        }`}
                      >
                        <span className="text-xs font-semibold px-2 py-0.5 rounded bg-slate-100 dark:bg-[#1A1D23] text-slate-700 dark:text-[#B8B3A8] mb-2 inline-block">
                          {b.subject}
                        </span>
                        <h4 className="font-bold text-slate-900 dark:text-[#F4F1EA] text-sm">{b.topicTitle}</h4>
                        <p className="text-xs text-slate-500 dark:text-[#848077] mt-1">
                          {tr('3 калиброванных вопроса + перенос знаний', 'Тохируулсан 3 асуулт + мэдлэг шилжүүлэлт', '3 calibrated items + knowledge transfer')}
                        </p>
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700 dark:text-[#B8B3A8] mb-2">
                    {tr('Выберите образовательную методику для исследования:', 'Судалгаанд ашиглах сургалтын аргачлалыг сонгоно уу:', 'Choose educational methodology to evaluate:')}
                  </label>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <button
                      onClick={() => setLearningMethod('socratic_bilimora')}
                      className={`p-5 rounded-xl border text-left transition-all cursor-pointer ${
                        learningMethod === 'socratic_bilimora'
                          ? 'bg-blue-50/60 dark:bg-blue-950/30 border-blue-600 dark:border-[#3B82F6] text-slate-900 dark:text-[#F4F1EA] shadow-sm'
                          : 'bg-white dark:bg-[#0B0C0E] border-slate-200 dark:border-[#262A33] text-slate-600 dark:text-[#B8B3A8] hover:border-slate-300'
                      }`}
                    >
                      <div className="flex items-center gap-2 mb-2">
                        <BrainCircuit className="w-5 h-5 text-blue-600 dark:text-[#3B82F6]" />
                        <span className="font-bold text-slate-900 dark:text-[#F4F1EA] text-base">
                          {tr('Сократовский метод Bilimora', 'Bilimora-ийн Сократын арга', 'Bilimora Socratic Method')}
                        </span>
                      </div>
                      <p className="text-xs text-slate-600 dark:text-[#B8B3A8] leading-relaxed">
                        {tr(
                          'ИИ не выдает решение сразу. Ученик думает сам, задаются наводящие вопросы, ступенчатые подсказки и оценивается индекс самостоятельности.',
                          'AI шийдлийг шууд өгөхгүй. Сурагч өөрөө бодож, чиглүүлэх асуулт, шаталсан зөвлөмж авч бие даасан байдлын индекс нь хэмжигдэнэ.',
                          'AI does not reveal the answer upfront. Students reason independently through guiding questions and tiered hints while independence is scored.'
                        )}
                      </p>
                    </button>

                    <button
                      onClick={() => setLearningMethod('direct_explanation')}
                      className={`p-5 rounded-xl border text-left transition-all cursor-pointer ${
                        learningMethod === 'direct_explanation'
                          ? 'bg-blue-50/60 dark:bg-blue-950/30 border-blue-600 dark:border-[#3B82F6] text-slate-900 dark:text-[#F4F1EA] shadow-sm'
                          : 'bg-white dark:bg-[#0B0C0E] border-slate-200 dark:border-[#262A33] text-slate-600 dark:text-[#B8B3A8] hover:border-slate-300'
                      }`}
                    >
                      <div className="flex items-center gap-2 mb-2">
                        <Sparkles className="w-5 h-5 text-slate-500 dark:text-[#848077]" />
                        <span className="font-bold text-slate-900 dark:text-[#F4F1EA] text-base">
                          {tr('Контрольный метод (Готовый ответ)', 'Хяналтын арга (Бэлэн хариу)', 'Control Method (Direct Answer)')}
                        </span>
                      </div>
                      <p className="text-xs text-slate-600 dark:text-[#B8B3A8] leading-relaxed">
                        {tr(
                          'Мгновенная выдача полного готового решения. Ученик пассивно читает материал без необходимости формулировать гипотезы.',
                          'Бүрэн бэлэн шийдлийг шууд өгөх. Сурагч таамаглал дэвшүүлэхгүйгээр материалыг идэвхгүй уншина.',
                          'Immediate delivery of a complete worked solution. The learner reads passively without formulating hypotheses.'
                        )}
                      </p>
                    </button>
                  </div>
                </div>

                <div className="pt-4">
                  <button
                    onClick={handleStartPreTest}
                    className="w-full sm:w-auto px-6 py-3.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-sm shadow-sm transition-all flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <span>{tr('Приступить к входному срезу (Pre-test)', 'Оролтын тест эхлүүлэх (Pre-test)', 'Start baseline assessment (Pre-test)')}</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            )}

            {/* STEP: PRE-TEST */}
            {experimentStep === 'pre_test' && currentBattery && (
              <div className="space-y-6 max-w-3xl">
                <div className="p-4 rounded-xl bg-blue-50 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-800/60 text-xs text-blue-900 dark:text-blue-200 flex items-center gap-2">
                  <Clock className="w-4 h-4 flex-shrink-0 text-blue-600 dark:text-[#3B82F6]" />
                  <span>{tr('Идёт диагностический замер исходных знаний. Отвечайте честно без подсказок!', 'Анхны мэдлэгийн оношилгооны хэмжилт явагдаж байна. Зөвлөмжгүйгээр үнэнчээр хариулна уу!', 'Diagnostic baseline check in progress. Answer honestly without hints!')}</span>
                </div>

                <div className="space-y-6">
                  {currentBattery.preTest.map((q: any, idx: number) => (
                    <div key={q.id} className="p-5 rounded-xl bg-white dark:bg-[#0B0C0E] border border-slate-200 dark:border-[#262A33] space-y-3">
                      <div className="flex items-center justify-between text-xs text-slate-500 dark:text-[#848077]">
                        <span>{tr('Вопрос', 'Асуулт', 'Question')} {idx + 1} {tr('из', '/', 'of')} {currentBattery.preTest.length}</span>
                        <span>{q.conceptTested}</span>
                      </div>
                      <p className="font-semibold text-slate-900 dark:text-[#F4F1EA] text-sm">{q.question}</p>
                      <div className="space-y-2 pt-2">
                        {q.options.map((opt: string, optIdx: number) => (
                          <button
                            key={optIdx}
                            onClick={() => setPreAnswers((prev) => ({ ...prev, [q.id]: optIdx }))}
                            className={`w-full text-left p-3 rounded-lg text-xs font-medium border transition-all flex items-center justify-between cursor-pointer ${
                              preAnswers[q.id] === optIdx
                                ? 'bg-blue-50 dark:bg-blue-950/40 border-blue-600 dark:border-[#3B82F6] text-blue-900 dark:text-[#F4F1EA] font-semibold'
                                : 'bg-slate-50 dark:bg-[#121418] border-slate-200 dark:border-[#262A33] text-slate-700 dark:text-[#B8B3A8] hover:bg-white dark:hover:bg-[#1A1D23]'
                            }`}
                          >
                            <span>{opt}</span>
                            {preAnswers[q.id] === optIdx && <CheckCircle2 className="w-4 h-4 text-blue-600 dark:text-[#3B82F6]" />}
                          </button>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>

                <div className="pt-4">
                  <button
                    disabled={Object.keys(preAnswers).length < currentBattery.preTest.length}
                    onClick={handleSubmitPreTest}
                    className="w-full sm:w-auto px-6 py-3 rounded-xl bg-blue-600 text-white font-bold text-sm hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-all flex items-center justify-center gap-2 shadow-sm cursor-pointer"
                  >
                    <span>{tr('Завершить Pre-test и перейти к обучению', 'Pre-test дуусгаж сургалт руу шилжих', 'Finish Pre-test & begin learning')}</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            )}

            {/* STEP: LEARNING PHASE */}
            {experimentStep === 'learning' && currentBattery && (
              <div className="space-y-6 max-w-4xl">
                {/* Result of Pre-test badge */}
                <div className="p-4 rounded-xl bg-white dark:bg-[#0B0C0E] border border-slate-200 dark:border-[#262A33] flex items-center justify-between gap-4">
                  <div>
                    <span className="text-xs text-slate-500 dark:text-[#848077]">
                      {tr('Результат диагностического среза (Pre-test):', 'Оролтын оношилгооны үр дүн (Pre-test):', 'Baseline diagnostic score (Pre-test):')}
                    </span>
                    <div className="text-xl font-extrabold text-slate-900 dark:text-[#F4F1EA]">
                      {preTestScore}% <span className="text-xs font-normal text-slate-500 dark:text-[#848077]">({preTimeTaken} {tr('сек.', 'сек.', 'sec')})</span>
                    </div>
                  </div>
                  {learningMethod === 'socratic_bilimora' && (
                    <div className="text-right">
                      <span className="text-xs text-blue-600 dark:text-[#3B82F6] font-semibold">
                        {tr('Индекс самостоятельности:', 'Бие даасан байдлын индекс:', 'Independence index:')}
                      </span>
                      <div className="text-2xl font-black text-blue-700 dark:text-[#60A5FA]">{independenceScore}%</div>
                    </div>
                  )}
                </div>

                {/* Target Learning Task */}
                <div className="p-6 rounded-2xl bg-white dark:bg-[#0B0C0E] border border-slate-200 dark:border-[#262A33]">
                  <span className="text-xs font-bold text-blue-600 dark:text-[#3B82F6] uppercase tracking-wider block mb-2">
                    {tr('Учебная задача этапа:', 'Үе шатны сургалтын бодлого:', 'Stage learning problem:')}
                  </span>
                  <p className="text-base font-semibold text-slate-900 dark:text-[#F4F1EA] leading-relaxed">
                    {currentBattery.learningTask.problemText}
                  </p>
                </div>

                {/* Mode A: Direct Explanation */}
                {learningMethod === 'direct_explanation' ? (
                  <div className="space-y-4">
                    <div className="p-5 rounded-xl bg-white dark:bg-[#0B0C0E] border border-slate-200 dark:border-[#262A33] space-y-3">
                      <span className="text-xs font-bold text-slate-900 dark:text-[#F4F1EA] uppercase tracking-wider block">
                        {tr('Готовое решение задачи (Прямой ответ ИИ):', 'Бодлогын бэлэн шийдэл (AI шууд хариу):', 'Ready worked solution (Direct AI answer):')}
                      </span>
                      <div className="text-sm text-slate-700 dark:text-[#B8B3A8] whitespace-pre-line leading-relaxed">
                        {currentBattery.learningTask.hint3Full}
                      </div>
                    </div>

                    <div className="p-4 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/60 text-xs text-amber-900 dark:text-amber-200">
                      {tr(
                        'В контрольном методе вы просто прочитали готовый вывод. Теперь проверим, сформировалось ли глубокое понимание, способное выдержать проверку на новых задачах.',
                        'Хяналтын аргаар та зөвхөн бэлэн дүгнэлтийг уншлаа. Одоо шинэ бодлого дээр гүнзгий ойлголт тогтсон эсэхийг шалгая.',
                        'In the control condition you simply read the final solution. Now let us verify whether deep understanding formed for unseen problems.'
                      )}
                    </div>

                    <button
                      onClick={handleStartPostTest}
                      className="px-6 py-3 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-sm transition-all flex items-center gap-2 cursor-pointer"
                    >
                      <span>{tr('Перейти к контрольному срезу (Post-test)', 'Хяналтын тест рүү шилжих (Post-test)', 'Proceed to final test (Post-test)')}</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </div>
                ) : (
                  /* Mode B: Socratic Interactive Scaffolding */
                  <div className="space-y-6">
                    {/* Socratic Dialogue Stream */}
                    <div className="space-y-3 max-h-96 overflow-y-auto p-4 rounded-xl bg-white dark:bg-[#0B0C0E] border border-slate-200 dark:border-[#262A33]">
                      {socraticHistory.map((msg, i) => (
                        <div
                          key={i}
                          className={`p-3.5 rounded-xl text-sm leading-relaxed ${
                            msg.role === 'ai'
                              ? 'bg-slate-50 dark:bg-[#121418] border border-slate-200 dark:border-[#262A33] text-slate-800 dark:text-[#F4F1EA] ml-0 mr-8'
                              : 'bg-blue-50 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-800/60 text-slate-900 dark:text-[#F4F1EA] ml-8 mr-0'
                          }`}
                        >
                          <div className="text-[10px] font-bold text-slate-500 dark:text-[#848077] mb-1">
                            {msg.role === 'ai'
                              ? tr('Сократовский наставник Архи', 'Сократын багш Архи', 'Socratic Mentor Archi')
                              : tr('Твоё рассуждение', 'Таны эргэцүүлэл', 'Your reasoning')}
                          </div>
                          <ScientificMarkdown content={msg.text} />
                        </div>
                      ))}
                      {socraticLoading && (
                        <div className="text-xs text-slate-500 dark:text-[#848077] flex items-center gap-2 py-2">
                          <Loader2 className="w-3.5 h-3.5 text-blue-600 dark:text-[#3B82F6] animate-spin" />
                          <span>{tr('Архи анализирует ход мысли...', 'Архи бодлын алхмыг шинжилж байна...', 'Archi is analyzing your reasoning...')}</span>
                        </div>
                      )}
                    </div>

                    {/* Step input box */}
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={studentThought}
                        onChange={(e) => setStudentThought(e.target.value)}
                        onKeyDown={(e) => e.key === 'Enter' && handleSocraticAction('check_step')}
                        placeholder={tr('Напиши своё предположение, формулу или следующий шаг...', 'Өөрийн таамаглал, томьёо эсвэл дараагийн алхмаа бичнэ үү...', 'Write your hypothesis, formula, or next step...')}
                        className="flex-1 bg-white dark:bg-[#0B0C0E] border border-slate-200 dark:border-[#262A33] rounded-xl px-4 py-2.5 text-sm text-slate-900 dark:text-[#F4F1EA] placeholder-slate-400 dark:placeholder-[#848077] focus:outline-none focus:border-blue-600 transition-colors"
                      />
                      <button
                        onClick={() => handleSocraticAction('check_step')}
                        disabled={!studentThought.trim() || socraticLoading}
                        className="px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold disabled:opacity-50 transition-colors cursor-pointer whitespace-nowrap"
                      >
                        {tr('Проверить мысль', 'Бодлоо шалгах', 'Check step')}
                      </button>
                    </div>

                    {/* Scaffolding Hint Buttons */}
                    <div className="flex flex-wrap items-center gap-2 pt-2">
                      <span className="text-xs text-slate-600 dark:text-[#B8B3A8] font-semibold mr-1">
                        {tr('Адаптивная помощь:', 'Дасан зохицох тусламж:', 'Adaptive scaffolding:')}
                      </span>
                      <button
                        onClick={() => handleSocraticAction('hint_1')}
                        disabled={hintsUsedCount >= 1}
                        className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors flex items-center gap-1.5 ${
                          hintsUsedCount >= 1
                            ? 'bg-slate-100 dark:bg-[#1A1D23] border-slate-200 dark:border-[#262A33] text-slate-400 cursor-not-allowed'
                            : 'bg-white dark:bg-[#0B0C0E] border-slate-200 dark:border-[#262A33] text-slate-700 dark:text-[#F4F1EA] hover:bg-slate-50 cursor-pointer'
                        }`}
                      >
                        <Lightbulb className="w-3.5 h-3.5" />
                        <span>{tr('Наводка 1-го уровня (Концепт)', '1-р түвшний чиглүүлэг (Үзэл санаа)', 'Level 1 Hint (Concept)')}</span>
                      </button>
                      <button
                        onClick={() => handleSocraticAction('hint_2')}
                        disabled={hintsUsedCount >= 2}
                        className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors flex items-center gap-1.5 ${
                          hintsUsedCount >= 2
                            ? 'bg-slate-100 dark:bg-[#1A1D23] border-slate-200 dark:border-[#262A33] text-slate-400 cursor-not-allowed'
                            : 'bg-white dark:bg-[#0B0C0E] border-slate-200 dark:border-[#262A33] text-slate-700 dark:text-[#F4F1EA] hover:bg-slate-50 cursor-pointer'
                        }`}
                      >
                        <TrendingUp className="w-3.5 h-3.5" />
                        <span>{tr('Подсказка 2-го уровня (Формула)', '2-р түвшний зөвлөмж (Томьёо)', 'Level 2 Hint (Formula)')}</span>
                      </button>
                      <button
                        onClick={() => handleSocraticAction('hint_3_full')}
                        disabled={hintsUsedCount >= 3}
                        className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors flex items-center gap-1.5 ${
                          hintsUsedCount >= 3
                            ? 'bg-slate-100 dark:bg-[#1A1D23] border-slate-200 dark:border-[#262A33] text-slate-400 cursor-not-allowed'
                            : 'bg-white dark:bg-[#0B0C0E] border-slate-200 dark:border-[#262A33] text-slate-700 dark:text-[#F4F1EA] hover:bg-slate-50 cursor-pointer'
                        }`}
                      >
                        <BookOpen className="w-3.5 h-3.5" />
                        <span>{tr('Полное решение (Снижает индекс)', 'Бүрэн шийдэл (Индексийг бууруулна)', 'Full solution (Lowers index)')}</span>
                      </button>
                    </div>

                    <div className="pt-4 border-t border-slate-200 dark:border-[#262A33] flex items-center justify-between">
                      <p className="text-xs text-slate-600 dark:text-[#B8B3A8]">
                        {tr('Разобрались с принципом? Переходите к контрольному срезу!', 'Зарчмыг нь ойлгосон бол хяналтын тест рүү шилжээрэй!', 'Understood the principle? Move on to the final test!')}
                      </p>
                      <button
                        onClick={handleStartPostTest}
                        className="px-6 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs transition-all flex items-center gap-2 shadow-sm cursor-pointer"
                      >
                        <span>{tr('Перейти к Post-test', 'Post-test рүү шилжих', 'Proceed to Post-test')}</span>
                        <ArrowRight className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* STEP: POST-TEST & TRANSFER TASK */}
            {experimentStep === 'post_test' && currentBattery && (
              <div className="space-y-6 max-w-3xl">
                <div className="p-4 rounded-xl bg-blue-50 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-800/60 text-xs text-blue-900 dark:text-blue-200 flex items-center gap-2">
                  <Target className="w-4 h-4 flex-shrink-0 text-blue-600 dark:text-[#3B82F6]" />
                  <span>{tr('Итоговый контрольный срез сопоставимой сложности. Проверьте результат своего обучения!', 'Ижил төвшний гаралтын хяналтын шалгалт. Суралцааны үр дүнгээ шалгаарай!', 'Comparable-difficulty final check. Verify your learning outcome!')}</span>
                </div>

                <div className="space-y-6">
                  {currentBattery.postTest.map((q: any, idx: number) => (
                    <div key={q.id} className="p-5 rounded-xl bg-white dark:bg-[#0B0C0E] border border-slate-200 dark:border-[#262A33] space-y-3">
                      <div className="flex items-center justify-between text-xs text-slate-500 dark:text-[#848077]">
                        <span>{tr('Итоговый вопрос', 'Эцсийн асуулт', 'Final question')} {idx + 1} {tr('из', '/', 'of')} {currentBattery.postTest.length}</span>
                        <span>{q.conceptTested}</span>
                      </div>
                      <p className="font-semibold text-slate-900 dark:text-[#F4F1EA] text-sm">{q.question}</p>
                      <div className="space-y-2 pt-2">
                        {q.options.map((opt: string, optIdx: number) => (
                          <button
                            key={optIdx}
                            onClick={() => setPostAnswers((prev) => ({ ...prev, [q.id]: optIdx }))}
                            className={`w-full text-left p-3 rounded-lg text-xs font-medium border transition-all flex items-center justify-between cursor-pointer ${
                              postAnswers[q.id] === optIdx
                                ? 'bg-blue-50 dark:bg-blue-950/40 border-blue-600 dark:border-[#3B82F6] text-blue-900 dark:text-[#F4F1EA] font-semibold'
                                : 'bg-slate-50 dark:bg-[#121418] border-slate-200 dark:border-[#262A33] text-slate-700 dark:text-[#B8B3A8] hover:bg-white dark:hover:bg-[#1A1D23]'
                            }`}
                          >
                            <span>{opt}</span>
                            {postAnswers[q.id] === optIdx && <CheckCircle2 className="w-4 h-4 text-blue-600 dark:text-[#3B82F6]" />}
                          </button>
                        ))}
                      </div>
                    </div>
                  ))}

                  {/* Knowledge Transfer Problem */}
                  <div className="p-6 rounded-2xl bg-white dark:bg-[#0B0C0E] border border-blue-200 dark:border-blue-800/60 space-y-3 shadow-sm">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-blue-700 dark:text-[#3B82F6] uppercase tracking-wider flex items-center gap-1.5">
                        <Award className="w-4 h-4 text-blue-600 dark:text-[#3B82F6]" />
                        <span>{tr('Ключевая научная метрика: Задача на перенос знаний (Transfer Task)', 'Шинжлэх ухааны гол хэмжүүр: Мэдлэг шилжүүлэх бодлого (Transfer Task)', 'Key Scientific Metric: Knowledge Transfer Task')}</span>
                      </span>
                    </div>
                    <p className="font-bold text-slate-900 dark:text-[#F4F1EA] text-sm leading-relaxed">
                      {currentBattery.transferTask.question}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-[#848077] italic">
                      {currentBattery.transferTask.isomorphismReason}
                    </p>
                    <div className="space-y-2 pt-2">
                      {currentBattery.transferTask.options.map((opt: string, optIdx: number) => (
                        <button
                          key={optIdx}
                          onClick={() => setTransferTaskSelected(optIdx)}
                          className={`w-full text-left p-3 rounded-lg text-xs font-medium border transition-all flex items-center justify-between cursor-pointer ${
                            transferTaskSelected === optIdx
                              ? 'bg-blue-50 dark:bg-blue-950/40 border-blue-600 dark:border-[#3B82F6] text-blue-900 dark:text-[#F4F1EA] font-semibold'
                              : 'bg-slate-50 dark:bg-[#121418] border-slate-200 dark:border-[#262A33] text-slate-700 dark:text-[#B8B3A8] hover:bg-white dark:hover:bg-[#1A1D23]'
                          }`}
                        >
                          <span>{opt}</span>
                          {transferTaskSelected === optIdx && <CheckCircle2 className="w-4 h-4 text-blue-600 dark:text-[#3B82F6]" />}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="pt-4">
                  <button
                    disabled={Object.keys(postAnswers).length < currentBattery.postTest.length || transferTaskSelected === null}
                    onClick={handleSubmitPostTest}
                    className="w-full sm:w-auto px-6 py-3 rounded-xl bg-blue-600 text-white font-bold text-sm hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-all flex items-center justify-center gap-2 shadow-sm cursor-pointer"
                  >
                    <span>{tr('Зафиксировать результаты исследования', 'Судалгааны үр дүнг бүртгэх', 'Record study results')}</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            )}

            {/* STEP: SUMMARY */}
            {experimentStep === 'summary' && currentBattery && (
              <div className="space-y-8 max-w-3xl">
                <div className="text-center py-4">
                  <div className="w-16 h-16 rounded-2xl bg-blue-50 dark:bg-blue-950/40 text-blue-600 dark:text-[#3B82F6] border border-blue-200 dark:border-blue-800/60 mx-auto flex items-center justify-center mb-4">
                    <Award className="w-8 h-8" />
                  </div>
                  <h3 className="text-2xl font-black text-slate-900 dark:text-[#F4F1EA]">
                    {tr('Экспериментальный срез завершён', 'Туршилтын хэмжилт дууслаа', 'Experimental trial completed')}
                  </h3>
                  <p className="text-sm text-slate-600 dark:text-[#B8B3A8] mt-1">
                    {tr('Данные успешно сохранены в научный протокол исследования', 'Өгөгдөл судалгааны шинжлэх ухааны протоколд амжилттай хадгалагдлаа', 'Data has been saved to the scientific research protocol')}
                  </p>
                </div>

                {/* Metrics Grid */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                  <div className="p-4 rounded-xl bg-white dark:bg-[#0B0C0E] border border-slate-200 dark:border-[#262A33] text-center">
                    <span className="text-xs text-slate-500 dark:text-[#848077] block mb-1">
                      {tr('Pre-test (Входной)', 'Pre-test (Оролтын)', 'Pre-test (Baseline)')}
                    </span>
                    <span className="text-2xl font-black text-slate-700 dark:text-[#F4F1EA]">{preTestScore}%</span>
                  </div>
                  <div className="p-4 rounded-xl bg-white dark:bg-[#0B0C0E] border border-slate-200 dark:border-[#262A33] text-center">
                    <span className="text-xs text-slate-500 dark:text-[#848077] block mb-1">
                      {tr('Post-test (Итоговый)', 'Post-test (Гаралтын)', 'Post-test (Final)')}
                    </span>
                    <span className="text-2xl font-black text-blue-600 dark:text-[#3B82F6]">{postTestScore}%</span>
                  </div>
                  <div className="p-4 rounded-xl bg-white dark:bg-[#0B0C0E] border border-slate-200 dark:border-[#262A33] text-center">
                    <span className="text-xs text-slate-500 dark:text-[#848077] block mb-1">
                      {tr('Дельта прироста (Δ)', 'Өсөлтийн дельта (Δ)', 'Learning gain (Δ)')}
                    </span>
                    <span className={`text-2xl font-black ${postTestScore >= preTestScore ? 'text-emerald-600 dark:text-[#34D399]' : 'text-rose-600'}`}>
                      {postTestScore >= preTestScore ? `+${postTestScore - preTestScore}%` : `${postTestScore - preTestScore}%`}
                    </span>
                  </div>
                  <div className="p-4 rounded-xl bg-white dark:bg-[#0B0C0E] border border-slate-200 dark:border-[#262A33] text-center">
                    <span className="text-xs text-slate-500 dark:text-[#848077] block mb-1">
                      {tr('Перенос знаний', 'Мэдлэг шилжүүлэлт', 'Knowledge transfer')}
                    </span>
                    <span className={`text-lg font-black ${isTransferSolved ? 'text-emerald-600 dark:text-[#34D399]' : 'text-amber-600'}`}>
                      {isTransferSolved ? tr('Успешно', 'Амжилттай', 'Solved') : tr('Нужна практика', 'Дадлага хэрэгтэй', 'Needs practice')}
                    </span>
                  </div>
                </div>

                {/* Method Comparison Insight */}
                <div className="p-5 rounded-xl bg-white dark:bg-[#0B0C0E] border border-slate-200 dark:border-[#262A33] space-y-2">
                  <span className="text-xs font-bold text-slate-700 dark:text-[#F4F1EA] uppercase tracking-wide">
                    {tr('Научная интерпретация результата:', 'Үр дүнгийн шинжлэх ухааны тайлбар:', 'Scientific interpretation of results:')}
                  </span>
                  <p className="text-xs text-slate-600 dark:text-[#B8B3A8] leading-relaxed">
                    {learningMethod === 'socratic_bilimora'
                      ? tr(
                          `Использовано подсказок: ${hintsUsedCount}. Индекс самостоятельности: ${independenceScore}%. Сократовский диалог заставил вас самостоятельно выстроить логическую модель, благодаря чему задача на перенос знаний ${isTransferSolved ? 'была успешно решена' : 'показала зону ближайшего развития'}.`,
                          `Ашигласан зөвлөмж: ${hintsUsedCount}. Бие даасан байдлын индекс: ${independenceScore}%. Сократын харилцан яриа таныг логик загвараа өөрөө бүтээхэд хүргэсэн бөгөөд үүний үр дүнд мэдлэг шилжүүлэх даалгавар ${isTransferSolved ? 'амжилттай бодогдлоо' : 'ойрын хөгжлийн бүсийг харууллаа'}.`,
                          `Hints used: ${hintsUsedCount}. Independence index: ${independenceScore}%. The Socratic dialogue prompted you to build the logical model yourself, so the transfer task ${isTransferSolved ? 'was solved successfully' : 'highlighted your zone of proximal development'}.`
                        )
                      : tr(
                          'В контрольном режиме прямого ответа готовое решение было воспринято пассивно. Этот замер демонстрирует типичный дидактический разрыв: знание ответа не гарантирует умения решить задачу на перенос.',
                          'Хяналтын шууд хариуны горимд бэлэн шийдлийг идэвхгүй уншсан. Энэ хэмжилт нь түгээмэл дидактик зөрүүг харуулдаг: хариуг мэдэх нь мэдлэг шилжүүлэх бодлого бодох чадварыг баталгаажуулахгүй.',
                          'In the direct-answer control condition, the full solution was read passively. This trial demonstrates a classic didactic gap: knowing the answer does not guarantee success on a transfer problem.'
                        )}
                  </p>
                </div>

                <div className="flex flex-wrap gap-3 pt-2">
                  <button
                    onClick={() => setActiveTab('analytics')}
                    className="px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs transition-colors flex items-center gap-2 cursor-pointer shadow-sm"
                  >
                    <BarChart3 className="w-4 h-4 text-white" />
                    <span>{tr('Посмотреть на графиках', 'График дээр харах', 'View in charts')}</span>
                  </button>
                  <button
                    onClick={() => setActiveTab('report')}
                    className="px-5 py-2.5 rounded-xl bg-white dark:bg-[#0B0C0E] border border-slate-200 dark:border-[#262A33] hover:border-blue-400 text-slate-800 dark:text-[#F4F1EA] font-bold text-xs transition-colors flex items-center gap-2 cursor-pointer"
                  >
                    <FileText className="w-4 h-4 text-blue-600 dark:text-[#3B82F6]" />
                    <span>{tr('Сформировать научный отчёт', 'Шинжлэх ухааны тайлан гаргах', 'Generate research report')}</span>
                  </button>
                  {onOpenAiTeacher && (
                    <button
                      type="button"
                      onClick={() =>
                        onOpenAiTeacher(
                          tr(
                            `Разбери результаты моего эксперимента по теме «${currentBattery.topicTitle}»: Pre-test ${preTestScore}%, Post-test ${postTestScore}%, индекс самостоятельности ${independenceScore}%, перенос знаний: ${isTransferSolved ? 'решён' : 'не решён'}. Сформулируй рекомендации по следующему шагу.`,
                            `«${currentBattery.topicTitle}» сэдвийн миний туршилтын үр дүнд дүн шинжилгээ хий: Pre-test ${preTestScore}%, Post-test ${postTestScore}%, бие даасан байдлын индекс ${independenceScore}%, мэдлэг шилжүүлэлт: ${isTransferSolved ? 'бодсон' : 'бодоогүй'}. Дараагийн алхмын зөвлөмж гаргаж өгнө үү.`,
                            `Analyze my experiment results on "${currentBattery.topicTitle}": Pre-test ${preTestScore}%, Post-test ${postTestScore}%, independence index ${independenceScore}%, knowledge transfer: ${isTransferSolved ? 'solved' : 'not solved'}. Recommend the next learning steps.`
                          )
                        )
                      }
                      className="px-5 py-2.5 rounded-xl bg-white dark:bg-[#0B0C0E] border border-blue-200 dark:border-blue-800/60 text-blue-700 dark:text-[#60A5FA] font-bold text-xs transition-colors flex items-center gap-1.5 cursor-pointer"
                    >
                      <span>{tr('Обсудить результаты с Архи', 'Үр дүнг Архитай ярилцах', 'Discuss results with Archi')}</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  )}
                  <button
                    onClick={() => setExperimentStep('intro')}
                    className="px-5 py-2.5 rounded-xl bg-white dark:bg-[#0B0C0E] border border-slate-200 dark:border-[#262A33] hover:bg-slate-50 text-slate-700 dark:text-[#B8B3A8] font-medium text-xs transition-colors cursor-pointer"
                  >
                    {tr('Пройти другую тему', 'Өөр сэдэв сонгох', 'Try another topic')}
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* TAB 2: SIDE-BY-SIDE AI COMPARISON ARENA */}
        {activeTab === 'comparison' && (
          <div className="bg-slate-50 dark:bg-[#121418] border border-slate-200 dark:border-[#262A33] rounded-2xl p-6 lg:p-8 space-y-6">
            <div>
              <h3 className="text-xl font-bold text-slate-900 dark:text-[#F4F1EA] mb-1">
                {tr('Сравнительный полигон образовательных подходов', 'Боловсролын арга барилын харьцуулсан талбар', 'Educational Approach Comparison Arena')}
              </h3>
              <p className="text-xs text-slate-600 dark:text-[#B8B3A8]">
                {tr(
                  'Прямое сравнение выдачи готового ответа с сократовской системой сопровождения Bilimora на одной и той же задаче.',
                  'Ижил бодлого дээр бэлэн хариу өгөх аргыг Bilimora-ийн Сократын чиглүүлэх системтэй шууд харьцуулах нь.',
                  'Direct side-by-side comparison of giving a direct answer versus Bilimora Socratic scaffolding on the same problem.'
                )}
              </p>
            </div>

            {/* Test prompt input */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-[#B8B3A8] mb-1">
                  {tr('Дисциплина / Тема:', 'Хичээл / Сэдэв:', 'Subject / Topic:')}
                </label>
                <input
                  type="text"
                  value={compareTopic}
                  onChange={(e) => setCompareTopic(e.target.value)}
                  className="w-full bg-white dark:bg-[#0B0C0E] border border-slate-200 dark:border-[#262A33] rounded-xl px-3.5 py-2 text-xs text-slate-900 dark:text-[#F4F1EA] focus:outline-none focus:border-blue-600"
                />
              </div>
              <div className="md:col-span-2">
                <label className="block text-xs font-semibold text-slate-700 dark:text-[#B8B3A8] mb-1">
                  {tr('Учебная задача для тестирования:', 'Шалгах сургалтын бодлого:', 'Benchmark problem prompt:')}
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={compareProblem}
                    onChange={(e) => setCompareProblem(e.target.value)}
                    className="flex-1 bg-white dark:bg-[#0B0C0E] border border-slate-200 dark:border-[#262A33] rounded-xl px-3.5 py-2 text-xs text-slate-900 dark:text-[#F4F1EA] focus:outline-none focus:border-blue-600"
                  />
                  <button
                    onClick={handleRunComparison}
                    disabled={isComparing}
                    className="px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs disabled:opacity-50 transition-colors flex items-center gap-1.5 flex-shrink-0 cursor-pointer shadow-sm"
                  >
                    {isComparing ? (
                      <span>{tr('Анализ...', 'Шинжилж байна...', 'Analyzing...')}</span>
                    ) : (
                      <>
                        <Sparkles className="w-3.5 h-3.5 text-white" />
                        <span>{tr('Сравнить', 'Харьцуулах', 'Compare')}</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            </div>

            {/* Comparison Side-by-Side Cards */}
            {comparisonResult && (
              <div className="space-y-6 pt-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {/* Approach A: Direct Answer */}
                  <div className="p-5 rounded-2xl bg-white dark:bg-[#0B0C0E] border border-amber-200 dark:border-amber-800/60 space-y-3">
                    <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-[#262A33]">
                      <div>
                        <span className="text-[10px] font-bold uppercase tracking-wider text-amber-700 dark:text-amber-400">
                          {tr('Подход 1', 'Арга 1', 'Approach 1')}
                        </span>
                        <h4 className="font-bold text-slate-900 dark:text-[#F4F1EA] text-base">{comparisonResult.approachA_DirectLLM.title}</h4>
                      </div>
                      <span className="text-xs px-2.5 py-1 rounded-md bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-800/60 font-medium">
                        {comparisonResult.approachA_DirectLLM.timeToAnswerSeconds}{tr('с отклик', 'с хариу', 's response')}
                      </span>
                    </div>

                    <p className="text-xs text-slate-500 dark:text-[#848077] italic">
                      {comparisonResult.approachA_DirectLLM.description}
                    </p>

                    <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-[#121418] border border-slate-200 dark:border-[#262A33] text-xs text-slate-700 dark:text-[#B8B3A8] leading-relaxed font-mono">
                      {comparisonResult.approachA_DirectLLM.response}
                    </div>

                    <div className="space-y-2 pt-2 text-xs">
                      <div>
                        <span className="text-slate-500 dark:text-[#848077] font-semibold">
                          {tr('Когнитивная нагрузка:', 'Танин мэдэхүйн ачаалал:', 'Cognitive load:')}
                        </span>
                        <p className="text-slate-700 dark:text-[#B8B3A8] mt-0.5">{comparisonResult.approachA_DirectLLM.studentCognitiveLoad}</p>
                      </div>
                      <div>
                        <span className="text-rose-600 dark:text-rose-400 font-semibold">
                          {tr('Педагогическое ограничение:', 'Сурган хүмүүжүүлэх хязгаарлалт:', 'Pedagogical limitation:')}
                        </span>
                        <p className="text-slate-700 dark:text-[#B8B3A8] mt-0.5">{comparisonResult.approachA_DirectLLM.pedagogicalLimitation}</p>
                      </div>
                    </div>
                  </div>

                  {/* Approach B: Bilimora Socratic */}
                  <div className="p-5 rounded-2xl bg-white dark:bg-[#0B0C0E] border border-blue-200 dark:border-blue-800/60 space-y-3 shadow-sm">
                    <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-[#262A33]">
                      <div>
                        <span className="text-[10px] font-bold uppercase tracking-wider text-blue-600 dark:text-[#3B82F6]">
                          {tr('Подход 2 (Bilimora)', 'Арга 2 (Bilimora)', 'Approach 2 (Bilimora)')}
                        </span>
                        <h4 className="font-bold text-slate-900 dark:text-[#F4F1EA] text-base">{comparisonResult.approachB_BilimoraSocratic.title}</h4>
                      </div>
                      <span className="text-xs px-2.5 py-1 rounded-md bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-[#60A5FA] border border-blue-200 dark:border-blue-800/60 font-bold">
                        {tr('Индекс:', 'Индекс:', 'Index:')} {comparisonResult.approachB_BilimoraSocratic.estimatedIndependenceIndex}%
                      </span>
                    </div>

                    <p className="text-xs text-slate-500 dark:text-[#848077] italic">
                      {comparisonResult.approachB_BilimoraSocratic.description}
                    </p>

                    <div className="p-3.5 rounded-xl bg-blue-50/70 dark:bg-blue-950/20 border border-blue-200 dark:border-blue-800/60 text-xs text-slate-800 dark:text-[#F4F1EA] leading-relaxed space-y-2">
                      <div>
                        <span className="font-bold text-blue-700 dark:text-[#60A5FA]">
                          {tr('1. Наводящий вопрос:', '1. Чиглүүлэх асуулт:', '1. Guiding question:')}
                        </span>
                        <p className="mt-0.5">{comparisonResult.approachB_BilimoraSocratic.initialQuestion}</p>
                      </div>
                      <div>
                        <span className="font-bold text-blue-700 dark:text-[#60A5FA]">
                          {tr('2. Адаптивная наводка:', '2. Дасан зохицох зөвлөмж:', '2. Adaptive hint:')}
                        </span>
                        <p className="mt-0.5">{comparisonResult.approachB_BilimoraSocratic.hintLevel1}</p>
                      </div>
                      <div>
                        <span className="font-bold text-blue-700 dark:text-[#60A5FA]">
                          {tr('3. Проверка переноса:', '3. Шилжүүлэлтийн шалгалт:', '3. Transfer check:')}
                        </span>
                        <p className="mt-0.5">{comparisonResult.approachB_BilimoraSocratic.transferChallenge}</p>
                      </div>
                    </div>

                    <div className="pt-2 text-xs">
                      <span className="text-emerald-700 dark:text-emerald-400 font-semibold">
                        {tr('Научное преимущество:', 'Шинжлэх ухааны давуу тал:', 'Pedagogical advantage:')}
                      </span>
                      <p className="text-slate-700 dark:text-[#B8B3A8] mt-0.5">{comparisonResult.approachB_BilimoraSocratic.pedagogicalAdvantage}</p>
                    </div>
                  </div>
                </div>

                {/* Comparative Criteria Table */}
                <div className="p-5 rounded-2xl bg-white dark:bg-[#0B0C0E] border border-slate-200 dark:border-[#262A33] overflow-x-auto">
                  <h4 className="text-sm font-bold text-slate-900 dark:text-[#F4F1EA] mb-3">
                    {tr('Оценка по дидактическим критериям (шкала 1-10)', 'Дидактик шалгуураар үнэлэх (1–10 оноо)', 'Evaluation by didactic criteria (1–10 scale)')}
                  </h4>
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b border-slate-200 dark:border-[#262A33] text-slate-500 dark:text-[#848077]">
                        <th className="pb-2">{tr('Критерий оценки', 'Үнэлгээний шалгуур', 'Criterion')}</th>
                        <th className="pb-2 text-center">{tr('Готовый ответ', 'Бэлэн хариу', 'Direct answer')}</th>
                        <th className="pb-2 text-center">Bilimora</th>
                        <th className="pb-2">{tr('Научное обоснование', 'Шинжлэх ухааны үндэслэл', 'Rationale')}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200 dark:divide-[#262A33] text-slate-700 dark:text-[#B8B3A8]">
                      {comparisonResult.comparativeCriteria.map((c: any, i: number) => (
                        <tr key={i} className="hover:bg-slate-50 dark:hover:bg-[#121418]">
                          <td className="py-2.5 font-semibold text-slate-900 dark:text-[#F4F1EA]">{c.criterion}</td>
                          <td className="py-2.5 text-center font-bold text-amber-600">{c.directAiScore}/10</td>
                          <td className="py-2.5 text-center font-bold text-blue-600 dark:text-[#3B82F6]">{c.bilimoraScore}/10</td>
                          <td className="py-2.5">{c.analysis}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        )}

        {/* TAB 3: EMPIRICAL ANALYTICS & CHARTS */}
        {activeTab === 'analytics' && (
          <div className="bg-slate-50 dark:bg-[#121418] border border-slate-200 dark:border-[#262A33] rounded-2xl p-6 lg:p-8 space-y-8">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h3 className="text-xl font-bold text-slate-900 dark:text-[#F4F1EA]">
                  {tr('Эмпирические данные и графики', 'Эмпирик өгөгдөл ба графикууд', 'Empirical Data & Charts')}
                </h3>
                <p className="text-xs text-slate-600 dark:text-[#B8B3A8]">
                  {tr(
                    'Точные натурные результаты экспериментальных срезов без выдуманных данных.',
                    'Зохиомол өгөгдөлгүй, туршилтын хэмжилтийн бодит нарийн үр дүн.',
                    'Authentic experimental measurements without fabricated data.'
                  )}
                </p>
              </div>

              {storedSessions.length === 0 && (
                <button
                  onClick={() => setShowDemoSample((prev) => !prev)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-all cursor-pointer ${
                    showDemoSample
                      ? 'bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300 border-amber-300 dark:border-amber-700'
                      : 'bg-white dark:bg-[#0B0C0E] text-slate-700 dark:text-[#B8B3A8] border-slate-200 dark:border-[#262A33] hover:bg-slate-100'
                  }`}
                >
                  {showDemoSample
                    ? tr('Скрыть демонстрационный образец', 'Жишээ загварыг нуух', 'Hide demo sample')
                    : tr('Показать демонстрационный образец (НЕ реальные данные)', 'Жишээ загвар харах (Бодит өгөгдөл БИШ)', 'Show demo sample (NOT real data)')}
                </button>
              )}
            </div>

            {/* Anti-Falsification Banner when showing sample */}
            {storedSessions.length === 0 && showDemoSample && (
              <div className="p-4 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-300 dark:border-amber-800/60 text-amber-900 dark:text-amber-200 text-xs flex items-center gap-3">
                <AlertTriangle className="w-5 h-5 flex-shrink-0 text-amber-600 dark:text-amber-400" />
                <span>
                  <strong>{tr('ВНИМАНИЕ (Маркировка по регламенту конкурса):', 'АНХААР (Уралдааны журмын тэмдэглэгээ):', 'NOTICE (Research Integrity Disclosure):')}</strong>{' '}
                  {tr(
                    'Отображаемый ниже набор — демонстрационный образец структуры. Чтобы зафиксировать ваши РЕАЛЬНЫЕ экспериментальные показатели, пройдите срез во вкладке «Pre/Post-тест».',
                    'Доорх өгөгдөл нь зөвхөн бүтцийн жишээ загвар юм. Өөрийн БОДИТ туршилтын үзүүлэлтийг бүртгэхийн тулд «Pre/Post-тест» цонхоор шалгалт өгнө үү.',
                    'The dataset below is a structural demonstration sample only. To record your REAL experimental metrics, complete a trial in the Pre/Post-test tab.'
                  )}
                </span>
              </div>
            )}

            {displayedSessions.length === 0 ? (
              <div className="text-center py-16 px-4 bg-white dark:bg-[#0B0C0E] border border-dashed border-slate-300 dark:border-[#262A33] rounded-2xl">
                <FlaskConical className="w-12 h-12 text-slate-400 mx-auto mb-3" />
                <h4 className="text-base font-bold text-slate-900 dark:text-[#F4F1EA] mb-1">
                  {tr('Реальные эксперименты пока не проводились', 'Бодит туршилт хараахан хийгдээгүй байна', 'No real experiments recorded yet')}
                </h4>
                <p className="text-xs text-slate-600 dark:text-[#B8B3A8] max-w-md mx-auto mb-4">
                  {tr(
                    'Система строго следует научным стандартам: показатели рассчитываются автоматически только после прохождения реального тестирования.',
                    'Систем нь шинжлэх ухааны стандартыг хатуу баримталдаг: үзүүлэлтүүд зөвхөн бодит тестийг давсны дараа автоматаар тооцоологдоно.',
                    'The system strictly follows scientific standards: metrics are computed automatically only after a real trial is completed.'
                  )}
                </p>
                <div className="flex justify-center gap-3">
                  <button
                    onClick={() => setActiveTab('experiment')}
                    className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold transition-colors cursor-pointer"
                  >
                    {tr('Пройти первое тестирование', 'Эхний туршилтыг эхлүүлэх', 'Run first experiment')}
                  </button>
                  <button
                    onClick={() => setShowDemoSample(true)}
                    className="px-4 py-2 rounded-xl bg-slate-100 dark:bg-[#1A1D23] hover:bg-slate-200 text-slate-700 dark:text-[#F4F1EA] text-xs font-semibold transition-colors cursor-pointer border border-slate-200 dark:border-[#262A33]"
                  >
                    {tr('Посмотреть образец структуры', 'Бүтцийн жишээг харах', 'View sample structure')}
                  </button>
                </div>
              </div>
            ) : (
              <div className="space-y-8">
                {/* SVG Charts Grid */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  {/* Chart 1: Pre-Test vs Post-Test delta */}
                  <div className="p-5 rounded-2xl bg-white dark:bg-[#0B0C0E] border border-slate-200 dark:border-[#262A33] space-y-4">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-slate-900 dark:text-[#F4F1EA]">
                        {tr('Динамика точности (Pre-test vs Post-test)', 'Нарийвчлалын өөрчлөлт (Pre-test ба Post-test)', 'Accuracy trajectory (Pre-test vs Post-test)')}
                      </span>
                      <span className="text-[10px] text-slate-500 dark:text-[#848077]">
                        N = {displayedSessions.length} {tr('сессий', 'сесс', 'sessions')}
                      </span>
                    </div>

                    <div className="h-48 flex items-end justify-around gap-2 pt-6 pb-2 border-b border-slate-200 dark:border-[#262A33]">
                      {displayedSessions.map((s, idx) => (
                        <div key={idx} className="flex flex-col items-center gap-1.5 h-full justify-end flex-1 max-w-[60px]">
                          <div className="flex items-end gap-1 h-36">
                            {/* Pre bar */}
                            <div
                              style={{ height: `${Math.max(8, s.preTestResult.scorePercent)}%` }}
                              className="w-4 rounded-t bg-slate-300 dark:bg-[#262A33] hover:bg-slate-400 transition-all relative group"
                            >
                              <span className="absolute -top-6 left-1/2 -translate-x-1/2 text-[10px] text-slate-700 dark:text-[#F4F1EA] bg-white dark:bg-[#121418] border border-slate-200 dark:border-[#262A33] px-1 rounded opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap">
                                Pre: {s.preTestResult.scorePercent}%
                              </span>
                            </div>
                            {/* Post bar */}
                            <div
                              style={{ height: `${Math.max(8, s.postTestResult.scorePercent)}%` }}
                              className="w-4 rounded-t bg-blue-600 hover:bg-blue-700 transition-all relative group shadow-xs"
                            >
                              <span className="absolute -top-6 left-1/2 -translate-x-1/2 text-[10px] text-white font-bold opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap bg-blue-600 px-1 rounded">
                                Post: {s.postTestResult.scorePercent}%
                              </span>
                            </div>
                          </div>
                          <span className="text-[9px] text-slate-500 dark:text-[#848077] truncate w-full text-center">
                            #{idx + 1}
                          </span>
                        </div>
                      ))}
                    </div>

                    <div className="flex items-center justify-center gap-6 text-[11px] text-slate-600 dark:text-[#B8B3A8] pt-1">
                      <div className="flex items-center gap-2">
                        <span className="w-3 h-3 rounded bg-slate-300 dark:bg-[#262A33]" />
                        <span>{tr('Pre-test (Входной)', 'Pre-test (Оролтын)', 'Pre-test (Baseline)')}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="w-3 h-3 rounded bg-blue-600" />
                        <span>{tr('Post-test (Итоговый)', 'Post-test (Гаралтын)', 'Post-test (Final)')}</span>
                      </div>
                    </div>
                  </div>

                  {/* Chart 2: Independence Score Index */}
                  <div className="p-5 rounded-2xl bg-white dark:bg-[#0B0C0E] border border-slate-200 dark:border-[#262A33] space-y-4">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-slate-900 dark:text-[#F4F1EA]">
                        {tr('Индекс самостоятельности мышления (I)', 'Бие даасан сэтгэлгээний индекс (I)', 'Cognitive Independence Index (I)')}
                      </span>
                      <span className="text-[10px] text-slate-500 dark:text-[#848077]">
                        {tr('Шкала 0 - 100%', 'Шалгуур 0–100%', 'Scale 0–100%')}
                      </span>
                    </div>

                    <div className="h-48 flex items-end justify-around gap-2 pt-6 pb-2 border-b border-slate-200 dark:border-[#262A33]">
                      {displayedSessions.map((s, idx) => {
                        const indep = s.learningPhase.independenceScore;
                        return (
                          <div key={idx} className="flex flex-col items-center gap-1.5 h-full justify-end flex-1 max-w-[60px]">
                            <div
                              style={{ height: `${Math.max(10, indep)}%` }}
                              className={`w-7 rounded-t transition-all relative group ${
                                indep >= 75
                                  ? 'bg-blue-600 shadow-xs'
                                  : indep >= 45
                                  ? 'bg-blue-400'
                                  : 'bg-slate-300 dark:bg-[#262A33]'
                              }`}
                            >
                              <span className="absolute -top-6 left-1/2 -translate-x-1/2 text-[10px] text-slate-900 dark:text-[#F4F1EA] bg-white dark:bg-[#121418] border border-slate-200 dark:border-[#262A33] px-1 rounded font-bold opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap">
                                {indep}%
                              </span>
                            </div>
                            <span className="text-[9px] text-slate-500 dark:text-[#848077] truncate w-full text-center">
                              #{idx + 1}
                            </span>
                          </div>
                        );
                      })}
                    </div>

                    <div className="flex items-center justify-center gap-4 text-[11px] text-slate-600 dark:text-[#B8B3A8] pt-1">
                      <div className="flex items-center gap-1.5">
                        <span className="w-2.5 h-2.5 rounded bg-blue-600" />
                        <span>{tr('Высокая (75-100%)', 'Өндөр (75–100%)', 'High (75–100%)')}</span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <span className="w-2.5 h-2.5 rounded bg-blue-400" />
                        <span>{tr('Средняя (45%)', 'Дунд (45%)', 'Medium (45%)')}</span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <span className="w-2.5 h-2.5 rounded bg-slate-300 dark:bg-[#262A33]" />
                        <span>{tr('Полная помощь (10%)', 'Бүрэн тусламж (10%)', 'Full aid (10%)')}</span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Session Log Table */}
                <div className="p-5 rounded-2xl bg-white dark:bg-[#0B0C0E] border border-slate-200 dark:border-[#262A33] overflow-x-auto">
                  <h4 className="text-sm font-bold text-slate-900 dark:text-[#F4F1EA] mb-3">
                    {tr('Журнал протоколов испытаний', 'Туршилтын протоколын бүртгэл', 'Trial Protocol Log')}
                  </h4>
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b border-slate-200 dark:border-[#262A33] text-slate-500 dark:text-[#848077]">
                        <th className="pb-2">{tr('Сессия', 'Сесс', 'Session')}</th>
                        <th className="pb-2">{tr('Тема', 'Сэдэв', 'Topic')}</th>
                        <th className="pb-2">{tr('Метод', 'Арга', 'Method')}</th>
                        <th className="pb-2 text-center">Pre-test</th>
                        <th className="pb-2 text-center">Post-test</th>
                        <th className="pb-2 text-center">{tr('Дельта Δ', 'Дельта Δ', 'Delta Δ')}</th>
                        <th className="pb-2 text-center">{tr('Подсказки', 'Зөвлөмж', 'Hints')}</th>
                        <th className="pb-2 text-center">{tr('Перенос', 'Шилжүүлэлт', 'Transfer')}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200 dark:divide-[#262A33] text-slate-700 dark:text-[#B8B3A8]">
                      {displayedSessions.map((s, i) => (
                        <tr key={i} className="hover:bg-slate-50 dark:hover:bg-[#121418]">
                          <td className="py-2.5 text-slate-500 dark:text-[#848077]">#{i + 1}</td>
                          <td className="py-2.5 font-semibold text-slate-900 dark:text-[#F4F1EA]">{s.topicTitle}</td>
                          <td className="py-2.5">
                            <span className="text-[10px] px-2 py-0.5 rounded font-semibold bg-slate-100 dark:bg-[#1A1D23] text-slate-700 dark:text-[#B8B3A8] border border-slate-200 dark:border-[#262A33]">
                              {s.method === 'socratic_bilimora'
                                ? tr('Сократ', 'Сократ', 'Socratic')
                                : tr('Обычный', 'Шууд хариу', 'Direct')}
                            </span>
                          </td>
                          <td className="py-2.5 text-center text-slate-500 dark:text-[#848077]">{s.preTestResult.scorePercent}%</td>
                          <td className="py-2.5 text-center font-bold text-blue-600 dark:text-[#3B82F6]">{s.postTestResult.scorePercent}%</td>
                          <td className="py-2.5 text-center font-bold text-emerald-600 dark:text-[#34D399]">
                            {s.deltaScorePercent >= 0 ? `+${s.deltaScorePercent}%` : `${s.deltaScorePercent}%`}
                          </td>
                          <td className="py-2.5 text-center">{s.learningPhase.hintsUsedCount} {tr('шт.', 'ш.', 'x')}</td>
                          <td className="py-2.5 text-center">
                            {s.postTestResult.transferTaskSolved
                              ? tr('Решён ✓', 'Бодсон ✓', 'Solved ✓')
                              : tr('Не решён', 'Бодоогүй', 'Unsolved')}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        )}

        {/* TAB 4: SCIENTIFIC RESEARCH REPORT FOR COMPETITION */}
        {activeTab === 'report' && (
          <div className="bg-slate-50 dark:bg-[#121418] border border-slate-200 dark:border-[#262A33] rounded-2xl p-6 lg:p-8 space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200 dark:border-[#262A33]">
              <div>
                <h3 className="text-xl font-bold text-slate-900 dark:text-[#F4F1EA]">
                  {tr('Научный паспорт и отчёт исследования', 'Судалгааны шинжлэх ухааны паспорт ба тайлан', 'Scientific Passport & Research Report')}
                </h3>
                <p className="text-xs text-slate-600 dark:text-[#B8B3A8]">
                  {tr(
                    'Сформирован в соответствии с регламентом Всероссийского форума «Шаг в будущее».',
                    '«Ирээдүй рүү алхам» олон улсын форумын журмын дагуу бүрдүүлсэн.',
                    'Formatted in accordance with the Step into the Future scientific symposium standards.'
                  )}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  onClick={handleCopyReport}
                  className="px-3.5 py-2 rounded-xl bg-white dark:bg-[#0B0C0E] hover:bg-slate-100 text-slate-700 dark:text-[#F4F1EA] text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer border border-slate-200 dark:border-[#262A33]"
                >
                  <Copy className="w-3.5 h-3.5" />
                  <span>{copiedReport ? tr('Скопировано!', 'Хууллаа!', 'Copied!') : tr('Копировать', 'Хуулах', 'Copy')}</span>
                </button>
                <button
                  onClick={handleDownloadReport}
                  className="px-3.5 py-2 rounded-xl bg-white dark:bg-[#0B0C0E] hover:bg-slate-100 text-slate-700 dark:text-[#F4F1EA] text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer border border-slate-200 dark:border-[#262A33]"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>{tr('Скачать .md', '.md татах', 'Download .md')}</span>
                </button>
                <button
                  onClick={handlePrintReport}
                  className="px-3.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold flex items-center gap-1.5 transition-colors shadow-sm cursor-pointer"
                >
                  <Printer className="w-3.5 h-3.5 text-white" />
                  <span>{tr('Печать / PDF', 'Хэвлэх / PDF', 'Print / PDF')}</span>
                </button>
              </div>
            </div>

            {reportLoading ? (
              <div className="py-20 text-center text-xs text-slate-500 dark:text-[#848077]">
                {tr('Генерация академического отчёта...', 'Академик тайлан үүсгэж байна...', 'Generating academic report...')}
              </div>
            ) : (
              <div className="p-6 rounded-2xl bg-white dark:bg-[#0B0C0E] border border-slate-200 dark:border-[#262A33] font-sans text-slate-800 dark:text-[#F4F1EA] leading-relaxed text-sm max-h-[600px] overflow-y-auto">
                <ScientificMarkdown content={reportMarkdown} />
              </div>
            )}
          </div>
        )}
      </div>
    </section>
  );
};
