import React, { useState, useEffect } from 'react';
import { 
  FlaskConical, Sparkles, BrainCircuit, CheckCircle2, 
  ArrowRight, RotateCcw, Award, BarChart3, FileText, Copy, 
  Download, Printer, AlertTriangle, 
  TrendingUp, Clock, Lightbulb, Target, BookOpen, Layers, Zap
} from 'lucide-react';
import { ScientificMarkdown } from './ScientificMarkdown.tsx';
import { PredictivePreGenLab } from './PredictivePreGenLab.tsx';
import type { UserAccount } from '../types.ts';

interface ResearchLabProps {
  currentUser?: UserAccount | null;
  onOpenAiTeacher?: (prompt?: string) => void;
  onCognitiveUpdated?: () => void;
}

export const ResearchLabSection: React.FC<ResearchLabProps> = ({
  currentUser,
  onOpenAiTeacher: _onOpenAiTeacher,
  onCognitiveUpdated,
}) => {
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
  const [compareProblem, setCompareProblem] = useState<string>(
    'Тело массой 4 кг движется под действием силы 20 Н. За какое время оно наберет скорость 25 м/с из состояния покоя?'
  );
  const [compareTopic, setCompareTopic] = useState<string>('Физика: Динамика Ньютона');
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
        text: currentBattery.learningTask.initialQuestion || 'С чего начнём рассуждение по этой задаче?',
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
      if (data && data.replyText) {
        setSocraticHistory((prev) => [...prev, { role: 'ai', text: data.replyText }]);
      }
    } catch {
      // Deterministic fallback
      let fallbackText = '';
      if (action === 'hint_1') fallbackText = currentBattery.learningTask.hint1;
      else if (action === 'hint_2') fallbackText = currentBattery.learningTask.hint2;
      else if (action === 'hint_3_full') fallbackText = currentBattery.learningTask.hint3Full;
      else fallbackText = 'Ход мысли логичен. Теперь подставь известные числовые параметры и проверь единицы измерения!';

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
      topicTitle: 'Второй закон Ньютона и силы в механике',
      method: 'socratic_bilimora',
      createdAt: '2026-10-25T14:30:00Z',
      preTestResult: { scorePercent: 33, timeSeconds: 85 },
      learningPhase: { hintsUsedCount: 1, independenceScore: 75, timeSeconds: 210 },
      postTestResult: { scorePercent: 100, timeSeconds: 65, transferTaskSolved: true },
      deltaScorePercent: 67,
    },
    {
      sessionId: 'demo_2',
      topicTitle: 'Квадратные уравнения и теорема Виета',
      method: 'socratic_bilimora',
      createdAt: '2026-10-25T16:15:00Z',
      preTestResult: { scorePercent: 33, timeSeconds: 95 },
      learningPhase: { hintsUsedCount: 2, independenceScore: 45, timeSeconds: 280 },
      postTestResult: { scorePercent: 100, timeSeconds: 70, transferTaskSolved: true },
      deltaScorePercent: 67,
    },
    {
      sessionId: 'demo_3',
      topicTitle: 'Второй закон Ньютона и силы в механике',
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
    <section id="research-lab" className="py-20 relative bg-white border-t border-slate-200 overflow-hidden">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        {/* Section Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-slate-50 border border-slate-200 text-slate-600 text-xs font-semibold tracking-wide uppercase mb-3">
              <FlaskConical className="w-3.5 h-3.5 text-blue-600" />
              <span>Научно-исследовательская лаборатория</span>
            </div>
            <h2 className="text-3xl sm:text-4xl font-extrabold text-slate-900 tracking-tight">
              Лаборатория мышления Bilimora
            </h2>
            <p className="mt-2 text-base text-slate-600 max-w-2xl">
              Экспериментальная методика развития самостоятельного научного мышления для конкурсов уровня «Шаг в будущее».
            </p>
          </div>

          {/* Tab Selector */}
          <div className="flex flex-wrap items-center gap-2 p-1.5 bg-slate-100 border border-slate-200 rounded-xl">
            <button
              onClick={() => setActiveTab('pregen')}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition-all flex items-center gap-2 cursor-pointer ${
                activeTab === 'pregen'
                  ? 'bg-blue-600 text-white font-bold shadow-xs'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-white'
              }`}
            >
              <Zap className="w-4 h-4" />
              <span>⚡ Пре-генерация токенов</span>
            </button>
            <button
              onClick={() => setActiveTab('experiment')}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition-all flex items-center gap-2 cursor-pointer ${
                activeTab === 'experiment'
                  ? 'bg-blue-600 text-white font-bold shadow-xs'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-white'
              }`}
            >
              <Target className="w-4 h-4" />
              <span>Эксперимент: Pre/Post-Test</span>
            </button>
            <button
              onClick={() => setActiveTab('comparison')}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition-all flex items-center gap-2 cursor-pointer ${
                activeTab === 'comparison'
                  ? 'bg-blue-600 text-white font-bold shadow-xs'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-white'
              }`}
            >
              <Layers className="w-4 h-4" />
              <span>Сравнительный стенд ИИ</span>
            </button>
            <button
              onClick={() => setActiveTab('analytics')}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition-all flex items-center gap-2 cursor-pointer ${
                activeTab === 'analytics'
                  ? 'bg-blue-600 text-white font-bold shadow-xs'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-white'
              }`}
            >
              <BarChart3 className="w-4 h-4" />
              <span>Данные и графики</span>
            </button>
            <button
              onClick={() => setActiveTab('report')}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition-all flex items-center gap-2 cursor-pointer ${
                activeTab === 'report'
                  ? 'bg-blue-600 text-white font-bold shadow-xs'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-white'
              }`}
            >
              <FileText className="w-4 h-4" />
              <span>Научный паспорт проекта</span>
            </button>
          </div>
        </div>

        {/* TAB 0: PREDICTIVE TOKEN PRE-GENERATION & SEMANTIC CACHING */}
        {activeTab === 'pregen' && <PredictivePreGenLab />}

        {/* TAB 1: EXPERIMENT (PRE-TEST -> LEARNING -> POST-TEST) */}
        {activeTab === 'experiment' && (
          <div className="bg-slate-50 border border-slate-200 rounded-2xl p-6 lg:p-8">
            {/* Step Indicator */}
            <div className="flex items-center justify-between mb-8 pb-6 border-b border-slate-200">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 border border-blue-200 flex items-center justify-center font-bold">
                  {experimentStep === 'intro' ? '1' : experimentStep === 'pre_test' ? '2' : experimentStep === 'learning' ? '3' : experimentStep === 'post_test' ? '4' : '✓'}
                </div>
                <div>
                  <h3 className="text-lg font-bold text-slate-900">
                    {experimentStep === 'intro' && 'Выбор темы и метода эксперимента'}
                    {experimentStep === 'pre_test' && 'Этап 1: Диагностический входной срез (Pre-test)'}
                    {experimentStep === 'learning' && (learningMethod === 'socratic_bilimora' ? 'Этап 2: Сократовское обучение с адаптивными подсказками' : 'Этап 2: Прямое объяснение (Готовый ответ)')}
                    {experimentStep === 'post_test' && 'Этап 3: Итоговый срез и задача на перенос знаний (Post-test)'}
                    {experimentStep === 'summary' && 'Результаты экспериментального исследования'}
                  </h3>
                  <p className="text-xs text-slate-500">
                    Тема: {currentBattery?.topicTitle || 'Загрузка...'}
                  </p>
                </div>
              </div>

              {experimentStep !== 'intro' && (
                <button
                  onClick={() => setExperimentStep('intro')}
                  className="px-3 py-1.5 rounded-lg bg-white hover:bg-slate-100 border border-slate-200 text-xs text-slate-700 flex items-center gap-1.5 transition-colors cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Начать заново</span>
                </button>
              )}
            </div>

            {/* STEP: INTRO */}
            {experimentStep === 'intro' && (
              <div className="space-y-6 max-w-3xl">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-2">
                    Выберите предметный раздел для замера:
                  </label>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {batteries.map((b) => (
                      <button
                        key={b.topicId}
                        onClick={() => setSelectedBatteryId(b.topicId)}
                        className={`p-4 rounded-xl text-left border transition-all cursor-pointer ${
                          selectedBatteryId === b.topicId
                            ? 'bg-white border-blue-600 text-slate-900 shadow-sm ring-1 ring-blue-600/20'
                            : 'bg-white border-slate-200 text-slate-600 hover:border-slate-300'
                        }`}
                      >
                        <span className="text-xs font-semibold px-2 py-0.5 rounded bg-slate-100 text-slate-700 mb-2 inline-block">
                          {b.subject}
                        </span>
                        <h4 className="font-bold text-slate-900 text-sm">{b.topicTitle}</h4>
                        <p className="text-xs text-slate-500 mt-1">3 калиброванных вопроса + перенос знаний</p>
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-2">
                    Выберите образовательную методику для исследования:
                  </label>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <button
                      onClick={() => setLearningMethod('socratic_bilimora')}
                      className={`p-5 rounded-xl border text-left transition-all cursor-pointer ${
                        learningMethod === 'socratic_bilimora'
                          ? 'bg-blue-50/60 border-blue-600 text-slate-900 shadow-sm'
                          : 'bg-white border-slate-200 text-slate-600 hover:border-slate-300'
                      }`}
                    >
                      <div className="flex items-center gap-2 mb-2">
                        <BrainCircuit className="w-5 h-5 text-blue-600" />
                        <span className="font-bold text-slate-900 text-base">Сократовский метод Bilimora</span>
                      </div>
                      <p className="text-xs text-slate-600 leading-relaxed">
                        ИИ не выдает решение сразу. Ученик думает сам, задаются наводящие вопросы, ступенчатые подсказки и оценивается индекс самостоятельности.
                      </p>
                    </button>

                    <button
                      onClick={() => setLearningMethod('direct_explanation')}
                      className={`p-5 rounded-xl border text-left transition-all cursor-pointer ${
                        learningMethod === 'direct_explanation'
                          ? 'bg-blue-50/60 border-blue-600 text-slate-900 shadow-sm'
                          : 'bg-white border-slate-200 text-slate-600 hover:border-slate-300'
                      }`}
                    >
                      <div className="flex items-center gap-2 mb-2">
                        <Sparkles className="w-5 h-5 text-slate-500" />
                        <span className="font-bold text-slate-900 text-base">Контрольный метод (Готовый ответ)</span>
                      </div>
                      <p className="text-xs text-slate-600 leading-relaxed">
                        Мгновенная выдача полного готового решения. Ученик пассивно читает материал без необходимости формулировать гипотезы.
                      </p>
                    </button>
                  </div>
                </div>

                <div className="pt-4">
                  <button
                    onClick={handleStartPreTest}
                    className="w-full sm:w-auto px-6 py-3.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-sm shadow-sm transition-all flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <span>Приступить к входному срезу (Pre-test)</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            )}

            {/* STEP: PRE-TEST */}
            {experimentStep === 'pre_test' && currentBattery && (
              <div className="space-y-6 max-w-3xl">
                <div className="p-4 rounded-xl bg-blue-50 border border-blue-200 text-xs text-blue-900 flex items-center gap-2">
                  <Clock className="w-4 h-4 flex-shrink-0 text-blue-600" />
                  <span>Идёт диагностический замер исходных знаний. Отвечайте честно без подсказок!</span>
                </div>

                <div className="space-y-6">
                  {currentBattery.preTest.map((q: any, idx: number) => (
                    <div key={q.id} className="p-5 rounded-xl bg-white border border-slate-200 space-y-3">
                      <div className="flex items-center justify-between text-xs text-slate-500">
                        <span>Вопрос {idx + 1} из {currentBattery.preTest.length}</span>
                        <span className="text-slate-500">{q.conceptTested}</span>
                      </div>
                      <p className="font-semibold text-slate-900 text-sm">{q.question}</p>
                      <div className="space-y-2 pt-2">
                        {q.options.map((opt: string, optIdx: number) => (
                          <button
                            key={optIdx}
                            onClick={() => setPreAnswers((prev) => ({ ...prev, [q.id]: optIdx }))}
                            className={`w-full text-left p-3 rounded-lg text-xs font-medium border transition-all flex items-center justify-between cursor-pointer ${
                              preAnswers[q.id] === optIdx
                                ? 'bg-blue-50 border-blue-600 text-blue-900 font-semibold'
                                : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-white'
                            }`}
                          >
                            <span>{opt}</span>
                            {preAnswers[q.id] === optIdx && <CheckCircle2 className="w-4 h-4 text-blue-600" />}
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
                    <span>Завершить Pre-test и перейти к обучению</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            )}

            {/* STEP: LEARNING PHASE */}
            {experimentStep === 'learning' && currentBattery && (
              <div className="space-y-6 max-w-4xl">
                {/* Result of Pre-test badge */}
                <div className="p-4 rounded-xl bg-white border border-slate-200 flex items-center justify-between gap-4">
                  <div>
                    <span className="text-xs text-slate-500">Результат диагностического среза (Pre-test):</span>
                    <div className="text-xl font-extrabold text-slate-900">
                      {preTestScore}% <span className="text-xs font-normal text-slate-500">({preTimeTaken} сек.)</span>
                    </div>
                  </div>
                  {learningMethod === 'socratic_bilimora' && (
                    <div className="text-right">
                      <span className="text-xs text-blue-600 font-semibold">Индекс самостоятельности:</span>
                      <div className="text-2xl font-black text-blue-700">{independenceScore}%</div>
                    </div>
                  )}
                </div>

                {/* Target Learning Task */}
                <div className="p-6 rounded-2xl bg-white border border-slate-200">
                  <span className="text-xs font-bold text-blue-600 uppercase tracking-wider block mb-2">
                    🎯 Учебная задача этапа:
                  </span>
                  <p className="text-base font-semibold text-slate-900 leading-relaxed">
                    {currentBattery.learningTask.problemText}
                  </p>
                </div>

                {/* Mode A: Direct Explanation */}
                {learningMethod === 'direct_explanation' ? (
                  <div className="space-y-4">
                    <div className="p-5 rounded-xl bg-white border border-slate-200 space-y-3">
                      <span className="text-xs font-bold text-slate-900 uppercase tracking-wider block">
                        Готовое решение задачи (Прямой ответ ИИ):
                      </span>
                      <div className="text-sm text-slate-700 whitespace-pre-line leading-relaxed">
                        {currentBattery.learningTask.hint3Full}
                      </div>
                    </div>

                    <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900">
                      ⚠️ В контрольном методе вы просто прочитали готовый вывод. Теперь проверим, сформировалось ли глубокое понимание, способное выдержать проверку на новых задачах.
                    </div>

                    <button
                      onClick={handleStartPostTest}
                      className="px-6 py-3 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-sm transition-all flex items-center gap-2 cursor-pointer"
                    >
                      <span>Перейти к контрольному срезу (Post-test)</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </div>
                ) : (
                  /* Mode B: Socratic Interactive Scaffolding */
                  <div className="space-y-6">
                    {/* Socratic Dialogue Stream */}
                    <div className="space-y-3 max-h-96 overflow-y-auto p-4 rounded-xl bg-white border border-slate-200">
                      {socraticHistory.map((msg, i) => (
                        <div
                          key={i}
                          className={`p-3.5 rounded-xl text-sm leading-relaxed ${
                            msg.role === 'ai'
                              ? 'bg-slate-50 border border-slate-200 text-slate-800 ml-0 mr-8'
                              : 'bg-blue-50 border border-blue-200 text-slate-900 ml-8 mr-0'
                          }`}
                        >
                          <div className="text-[10px] font-bold text-slate-500 mb-1">
                            {msg.role === 'ai' ? '🦉 Сократовский ИИ-наставник' : '👤 Твоё рассуждение'}
                          </div>
                          <ScientificMarkdown content={msg.text} />
                        </div>
                      ))}
                      {socraticLoading && (
                        <div className="text-xs text-slate-500 flex items-center gap-2 py-2">
                          <span className="w-2 h-2 rounded-full bg-blue-600 animate-ping" />
                          <span>Архи анализирует ход мысли...</span>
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
                        placeholder="Напиши своё предположение, формулу или следующий шаг..."
                        className="flex-1 bg-white border border-slate-200 rounded-xl px-4 py-2.5 text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:border-blue-600 transition-colors"
                      />
                      <button
                        onClick={() => handleSocraticAction('check_step')}
                        disabled={!studentThought.trim() || socraticLoading}
                        className="px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold disabled:opacity-50 transition-colors cursor-pointer"
                      >
                        Проверить мысль
                      </button>
                    </div>

                    {/* Scaffolding Hint Buttons */}
                    <div className="flex flex-wrap items-center gap-2 pt-2">
                      <span className="text-xs text-slate-600 font-semibold mr-1">Адаптивная помощь:</span>
                      <button
                        onClick={() => handleSocraticAction('hint_1')}
                        disabled={hintsUsedCount >= 1}
                        className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors flex items-center gap-1.5 ${
                          hintsUsedCount >= 1
                            ? 'bg-slate-100 border-slate-200 text-slate-400 cursor-not-allowed'
                            : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50 cursor-pointer'
                        }`}
                      >
                        <Lightbulb className="w-3.5 h-3.5" />
                        <span>💡 Наводка 1-го уровня (Концепт)</span>
                      </button>
                      <button
                        onClick={() => handleSocraticAction('hint_2')}
                        disabled={hintsUsedCount >= 2}
                        className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors flex items-center gap-1.5 ${
                          hintsUsedCount >= 2
                            ? 'bg-slate-100 border-slate-200 text-slate-400 cursor-not-allowed'
                            : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50 cursor-pointer'
                        }`}
                      >
                        <TrendingUp className="w-3.5 h-3.5" />
                        <span>🔍 Подсказка 2-го уровня (Формула)</span>
                      </button>
                      <button
                        onClick={() => handleSocraticAction('hint_3_full')}
                        disabled={hintsUsedCount >= 3}
                        className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors flex items-center gap-1.5 ${
                          hintsUsedCount >= 3
                            ? 'bg-slate-100 border-slate-200 text-slate-400 cursor-not-allowed'
                            : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50 cursor-pointer'
                        }`}
                      >
                        <BookOpen className="w-3.5 h-3.5" />
                        <span>📖 Полное решение (Снижает индекс)</span>
                      </button>
                    </div>

                    <div className="pt-4 border-t border-slate-200 flex items-center justify-between">
                      <p className="text-xs text-slate-600">
                        Разобрались с принципом? Переходите к контрольному срезу!
                      </p>
                      <button
                        onClick={handleStartPostTest}
                        className="px-6 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs transition-all flex items-center gap-2 shadow-sm cursor-pointer"
                      >
                        <span>Перейти к Post-test</span>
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
                <div className="p-4 rounded-xl bg-blue-50 border border-blue-200 text-xs text-blue-900 flex items-center gap-2">
                  <Target className="w-4 h-4 flex-shrink-0 text-blue-600" />
                  <span>Итоговый контрольный срез сопоставимой сложности. Проверьте результат своего обучения!</span>
                </div>

                <div className="space-y-6">
                  {currentBattery.postTest.map((q: any, idx: number) => (
                    <div key={q.id} className="p-5 rounded-xl bg-white border border-slate-200 space-y-3">
                      <div className="flex items-center justify-between text-xs text-slate-500">
                        <span>Итоговый вопрос {idx + 1} из {currentBattery.postTest.length}</span>
                        <span className="text-slate-500">{q.conceptTested}</span>
                      </div>
                      <p className="font-semibold text-slate-900 text-sm">{q.question}</p>
                      <div className="space-y-2 pt-2">
                        {q.options.map((opt: string, optIdx: number) => (
                          <button
                            key={optIdx}
                            onClick={() => setPostAnswers((prev) => ({ ...prev, [q.id]: optIdx }))}
                            className={`w-full text-left p-3 rounded-lg text-xs font-medium border transition-all flex items-center justify-between cursor-pointer ${
                              postAnswers[q.id] === optIdx
                                ? 'bg-blue-50 border-blue-600 text-blue-900 font-semibold'
                                : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-white'
                            }`}
                          >
                            <span>{opt}</span>
                            {postAnswers[q.id] === optIdx && <CheckCircle2 className="w-4 h-4 text-blue-600" />}
                          </button>
                        ))}
                      </div>
                    </div>
                  ))}

                  {/* Knowledge Transfer Problem */}
                  <div className="p-6 rounded-2xl bg-white border border-blue-200 space-y-3 shadow-sm">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-blue-700 uppercase tracking-wider flex items-center gap-1.5">
                        <Award className="w-4 h-4 text-blue-600" />
                        <span>Ключевая научная метрика: Задача на перенос знаний (Transfer Task)</span>
                      </span>
                    </div>
                    <p className="font-bold text-slate-900 text-sm leading-relaxed">
                      {currentBattery.transferTask.question}
                    </p>
                    <p className="text-xs text-slate-500 italic">
                      {currentBattery.transferTask.isomorphismReason}
                    </p>
                    <div className="space-y-2 pt-2">
                      {currentBattery.transferTask.options.map((opt: string, optIdx: number) => (
                        <button
                          key={optIdx}
                          onClick={() => setTransferTaskSelected(optIdx)}
                          className={`w-full text-left p-3 rounded-lg text-xs font-medium border transition-all flex items-center justify-between cursor-pointer ${
                            transferTaskSelected === optIdx
                              ? 'bg-blue-50 border-blue-600 text-blue-900 font-semibold'
                              : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-white'
                          }`}
                        >
                          <span>{opt}</span>
                          {transferTaskSelected === optIdx && <CheckCircle2 className="w-4 h-4 text-blue-600" />}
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
                    <span>Зафиксировать результаты исследования</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            )}

            {/* STEP: SUMMARY */}
            {experimentStep === 'summary' && currentBattery && (
              <div className="space-y-8 max-w-3xl">
                <div className="text-center py-4">
                  <div className="w-16 h-16 rounded-2xl bg-blue-50 text-blue-600 border border-blue-200 mx-auto flex items-center justify-center mb-4">
                    <Award className="w-8 h-8" />
                  </div>
                  <h3 className="text-2xl font-black text-slate-900">Экспериментальный срез завершён</h3>
                  <p className="text-sm text-slate-600 mt-1">
                    Данные успешно сохранены в научный протокол исследования
                  </p>
                </div>

                {/* Metrics Grid */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                  <div className="p-4 rounded-xl bg-white border border-slate-200 text-center">
                    <span className="text-xs text-slate-500 block mb-1">Pre-test (Входной)</span>
                    <span className="text-2xl font-black text-slate-700">{preTestScore}%</span>
                  </div>
                  <div className="p-4 rounded-xl bg-white border border-slate-200 text-center">
                    <span className="text-xs text-slate-500 block mb-1">Post-test (Итоговый)</span>
                    <span className="text-2xl font-black text-blue-600">{postTestScore}%</span>
                  </div>
                  <div className="p-4 rounded-xl bg-white border border-slate-200 text-center">
                    <span className="text-xs text-slate-500 block mb-1">Дельта прироста ($\Delta$)</span>
                    <span className={`text-2xl font-black ${postTestScore >= preTestScore ? 'text-emerald-600' : 'text-rose-600'}`}>
                      {postTestScore >= preTestScore ? `+${postTestScore - preTestScore}%` : `${postTestScore - preTestScore}%`}
                    </span>
                  </div>
                  <div className="p-4 rounded-xl bg-white border border-slate-200 text-center">
                    <span className="text-xs text-slate-500 block mb-1">Перенос знаний</span>
                    <span className={`text-lg font-black ${isTransferSolved ? 'text-emerald-600' : 'text-amber-600'}`}>
                      {isTransferSolved ? '✅ Успешно' : '❌ Требует практики'}
                    </span>
                  </div>
                </div>

                {/* Method Comparison Insight */}
                <div className="p-5 rounded-xl bg-white border border-slate-200 space-y-2">
                  <span className="text-xs font-bold text-slate-700 uppercase tracking-wide">
                    Научная интерпретация результата:
                  </span>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    {learningMethod === 'socratic_bilimora'
                      ? `Использовано подсказок: ${hintsUsedCount}. Индекс самостоятельности: ${independenceScore}%. Сократовский диалог заставил вас самостоятельно выстроить логическую модель, благодаря чему задача на перенос знаний ${isTransferSolved ? 'была успешно решена' : 'показала зону ближайшего развития'}.`
                      : 'В контрольном режиме прямого ответа готовое решение было воспринято пассивно. Этот замер демонстрирует типичный дидактический разрыв: знание ответа не гарантирует умения решить задачу на перенос.'}
                  </p>
                </div>

                <div className="flex flex-wrap gap-3 pt-2">
                  <button
                    onClick={() => setActiveTab('analytics')}
                    className="px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs transition-colors flex items-center gap-2 cursor-pointer shadow-sm"
                  >
                    <BarChart3 className="w-4 h-4 text-white" />
                    <span>Посмотреть на графиках</span>
                  </button>
                  <button
                    onClick={() => setActiveTab('report')}
                    className="px-5 py-2.5 rounded-xl bg-white border border-slate-200 hover:border-blue-400 hover:bg-slate-50 text-slate-800 font-bold text-xs transition-colors flex items-center gap-2 cursor-pointer"
                  >
                    <FileText className="w-4 h-4 text-blue-600" />
                    <span>Сформировать научный отчёт</span>
                  </button>
                  <button
                    onClick={() => setExperimentStep('intro')}
                    className="px-5 py-2.5 rounded-xl bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 font-medium text-xs transition-colors cursor-pointer"
                  >
                    Пройти другую тему
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* TAB 2: SIDE-BY-SIDE AI COMPARISON ARENA */}
        {activeTab === 'comparison' && (
          <div className="bg-slate-50 border border-slate-200 rounded-2xl p-6 lg:p-8 space-y-6">
            <div>
              <h3 className="text-xl font-bold text-slate-900 mb-1">Сравнительный полигон образовательных подходов</h3>
              <p className="text-xs text-slate-600">
                Прямое сравнение выдачи готового ответа с сократовской системой сопровождения Bilimora на одной и той же задаче.
              </p>
            </div>

            {/* Test prompt input */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Дисциплина / Тема:</label>
                <input
                  type="text"
                  value={compareTopic}
                  onChange={(e) => setCompareTopic(e.target.value)}
                  className="w-full bg-white border border-slate-200 rounded-xl px-3.5 py-2 text-xs text-slate-900 focus:outline-none focus:border-blue-600"
                />
              </div>
              <div className="md:col-span-2">
                <label className="block text-xs font-semibold text-slate-700 mb-1">Учебная задача для тестирования:</label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={compareProblem}
                    onChange={(e) => setCompareProblem(e.target.value)}
                    className="flex-1 bg-white border border-slate-200 rounded-xl px-3.5 py-2 text-xs text-slate-900 focus:outline-none focus:border-blue-600"
                  />
                  <button
                    onClick={handleRunComparison}
                    disabled={isComparing}
                    className="px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs disabled:opacity-50 transition-colors flex items-center gap-1.5 flex-shrink-0 cursor-pointer shadow-sm"
                  >
                    {isComparing ? (
                      <span>Анализ...</span>
                    ) : (
                      <>
                        <Sparkles className="w-3.5 h-3.5 text-white" />
                        <span>Сравнить</span>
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
                  <div className="p-5 rounded-2xl bg-white border border-amber-200 space-y-3">
                    <div className="flex items-center justify-between pb-3 border-b border-slate-200">
                      <div>
                        <span className="text-[10px] font-bold uppercase tracking-wider text-amber-700">Подход 1</span>
                        <h4 className="font-bold text-slate-900 text-base">{comparisonResult.approachA_DirectLLM.title}</h4>
                      </div>
                      <span className="text-xs px-2.5 py-1 rounded-md bg-amber-50 text-amber-800 border border-amber-200 font-medium">
                        {comparisonResult.approachA_DirectLLM.timeToAnswerSeconds}с отклик
                      </span>
                    </div>

                    <p className="text-xs text-slate-500 italic">
                      {comparisonResult.approachA_DirectLLM.description}
                    </p>

                    <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-700 leading-relaxed font-mono">
                      {comparisonResult.approachA_DirectLLM.response}
                    </div>

                    <div className="space-y-2 pt-2 text-xs">
                      <div>
                        <span className="text-slate-500 font-semibold">Когнитивная нагрузка:</span>
                        <p className="text-slate-700 mt-0.5">{comparisonResult.approachA_DirectLLM.studentCognitiveLoad}</p>
                      </div>
                      <div>
                        <span className="text-rose-600 font-semibold">Педагогическое ограничение:</span>
                        <p className="text-slate-700 mt-0.5">{comparisonResult.approachA_DirectLLM.pedagogicalLimitation}</p>
                      </div>
                    </div>
                  </div>

                  {/* Approach B: Bilimora Socratic */}
                  <div className="p-5 rounded-2xl bg-white border border-blue-200 space-y-3 shadow-sm">
                    <div className="flex items-center justify-between pb-3 border-b border-slate-200">
                      <div>
                        <span className="text-[10px] font-bold uppercase tracking-wider text-blue-600">Подход 2 (Bilimora)</span>
                        <h4 className="font-bold text-slate-900 text-base">{comparisonResult.approachB_BilimoraSocratic.title}</h4>
                      </div>
                      <span className="text-xs px-2.5 py-1 rounded-md bg-blue-50 text-blue-700 border border-blue-200 font-bold">
                        Индекс: {comparisonResult.approachB_BilimoraSocratic.estimatedIndependenceIndex}%
                      </span>
                    </div>

                    <p className="text-xs text-slate-500 italic">
                      {comparisonResult.approachB_BilimoraSocratic.description}
                    </p>

                    <div className="p-3.5 rounded-xl bg-blue-50/70 border border-blue-200 text-xs text-slate-800 leading-relaxed space-y-2">
                      <div>
                        <span className="font-bold text-blue-700">1. Наводящий вопрос:</span>
                        <p className="mt-0.5">{comparisonResult.approachB_BilimoraSocratic.initialQuestion}</p>
                      </div>
                      <div>
                        <span className="font-bold text-blue-700">2. Адаптивная наводка:</span>
                        <p className="mt-0.5">{comparisonResult.approachB_BilimoraSocratic.hintLevel1}</p>
                      </div>
                      <div>
                        <span className="font-bold text-blue-700">3. Проверка переноса:</span>
                        <p className="mt-0.5">{comparisonResult.approachB_BilimoraSocratic.transferChallenge}</p>
                      </div>
                    </div>

                    <div className="pt-2 text-xs">
                      <span className="text-emerald-700 font-semibold">Научное преимущество:</span>
                      <p className="text-slate-700 mt-0.5">{comparisonResult.approachB_BilimoraSocratic.pedagogicalAdvantage}</p>
                    </div>
                  </div>
                </div>

                {/* Comparative Criteria Table */}
                <div className="p-5 rounded-2xl bg-white border border-slate-200 overflow-x-auto">
                  <h4 className="text-sm font-bold text-slate-900 mb-3">Оценка по дидактическим критериям (шкала 1-10)</h4>
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b border-slate-200 text-slate-500">
                        <th className="pb-2">Критерий оценки</th>
                        <th className="pb-2 text-center">Готовый ответ</th>
                        <th className="pb-2 text-center">Bilimora</th>
                        <th className="pb-2">Научное обоснование</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200 text-slate-700">
                      {comparisonResult.comparativeCriteria.map((c: any, i: number) => (
                        <tr key={i} className="hover:bg-slate-50">
                          <td className="py-2.5 font-semibold text-slate-900">{c.criterion}</td>
                          <td className="py-2.5 text-center font-bold text-amber-600">{c.directAiScore}/10</td>
                          <td className="py-2.5 text-center font-bold text-blue-600">{c.bilimoraScore}/10</td>
                          <td className="py-2.5 text-slate-600">{c.analysis}</td>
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
          <div className="bg-slate-50 border border-slate-200 rounded-2xl p-6 lg:p-8 space-y-8">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h3 className="text-xl font-bold text-slate-900">Эмпирические данные и графики</h3>
                <p className="text-xs text-slate-600">
                  Точные натурные результаты экспериментальных срезов без выдуманных данных.
                </p>
              </div>

              {storedSessions.length === 0 && (
                <button
                  onClick={() => setShowDemoSample((prev) => !prev)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-all cursor-pointer ${
                    showDemoSample
                      ? 'bg-amber-50 text-amber-800 border-amber-300'
                      : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  {showDemoSample ? 'Скрыть демонстрационный образец' : 'Показать демонстрационный образец (НЕ реальные данные)'}
                </button>
              )}
            </div>

            {/* Anti-Falsification Banner when showing sample */}
            {storedSessions.length === 0 && showDemoSample && (
              <div className="p-4 rounded-xl bg-amber-50 border border-amber-300 text-amber-900 text-xs flex items-center gap-3">
                <AlertTriangle className="w-5 h-5 flex-shrink-0 text-amber-600" />
                <span>
                  <strong>ВНИМАНИЕ (Маркировка по регламенту конкурса):</strong> Отображаемый ниже набор — демонстрационный образец структуры. Чтобы зафиксировать ваши РЕАЛЬНЫЕ экспериментальные показатели, пройдите срез во вкладке «Эксперимент».
                </span>
              </div>
            )}

            {displayedSessions.length === 0 ? (
              <div className="text-center py-16 px-4 bg-white border border-dashed border-slate-300 rounded-2xl">
                <FlaskConical className="w-12 h-12 text-slate-400 mx-auto mb-3" />
                <h4 className="text-base font-bold text-slate-900 mb-1">Реальные эксперименты пока не проводились</h4>
                <p className="text-xs text-slate-600 max-w-md mx-auto mb-4">
                  Система строго следует научным стандартам: показатели рассчитываются автоматически только после прохождения реального тестирования.
                </p>
                <div className="flex justify-center gap-3">
                  <button
                    onClick={() => setActiveTab('experiment')}
                    className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold transition-colors cursor-pointer"
                  >
                    Пройти первое тестирование
                  </button>
                  <button
                    onClick={() => setShowDemoSample(true)}
                    className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold transition-colors cursor-pointer border border-slate-200"
                  >
                    Посмотреть образец структуры
                  </button>
                </div>
              </div>
            ) : (
              <div className="space-y-8">
                {/* SVG Charts Grid */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  {/* Chart 1: Pre-Test vs Post-Test delta */}
                  <div className="p-5 rounded-2xl bg-white border border-slate-200 space-y-4">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-slate-900">Динамика точности (Pre-test vs Post-test)</span>
                      <span className="text-[10px] text-slate-500">N = {displayedSessions.length} сессий</span>
                    </div>

                    <div className="h-48 flex items-end justify-around gap-2 pt-6 pb-2 border-b border-slate-200">
                      {displayedSessions.map((s, idx) => (
                        <div key={idx} className="flex flex-col items-center gap-1.5 h-full justify-end flex-1 max-w-[60px]">
                          <div className="flex items-end gap-1 h-36">
                            {/* Pre bar */}
                            <div
                              style={{ height: `${Math.max(8, s.preTestResult.scorePercent)}%` }}
                              className="w-4 rounded-t bg-slate-300 hover:bg-slate-400 transition-all relative group"
                            >
                              <span className="absolute -top-6 left-1/2 -translate-x-1/2 text-[10px] text-slate-700 bg-white border border-slate-200 px-1 rounded opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap">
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
                          <span className="text-[9px] text-slate-500 truncate w-full text-center">
                            #{idx + 1}
                          </span>
                        </div>
                      ))}
                    </div>

                    <div className="flex items-center justify-center gap-6 text-[11px] text-slate-600 pt-1">
                      <div className="flex items-center gap-2">
                        <span className="w-3 h-3 rounded bg-slate-300" />
                        <span>Pre-test (Входной)</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="w-3 h-3 rounded bg-blue-600" />
                        <span>Post-test (Итоговый)</span>
                      </div>
                    </div>
                  </div>

                  {/* Chart 2: Independence Score Index */}
                  <div className="p-5 rounded-2xl bg-white border border-slate-200 space-y-4">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-slate-900">Индекс самостоятельности мышления ($I$)</span>
                      <span className="text-[10px] text-slate-500">Шкала 0 - 100%</span>
                    </div>

                    <div className="h-48 flex items-end justify-around gap-2 pt-6 pb-2 border-b border-slate-200">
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
                                  : 'bg-slate-300'
                              }`}
                            >
                              <span className="absolute -top-6 left-1/2 -translate-x-1/2 text-[10px] text-slate-900 bg-white border border-slate-200 px-1 rounded font-bold opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap">
                                {indep}%
                              </span>
                            </div>
                            <span className="text-[9px] text-slate-500 truncate w-full text-center">
                              #{idx + 1}
                            </span>
                          </div>
                        );
                      })}
                    </div>

                    <div className="flex items-center justify-center gap-4 text-[11px] text-slate-600 pt-1">
                      <div className="flex items-center gap-1.5">
                        <span className="w-2.5 h-2.5 rounded bg-blue-600" />
                        <span>Высокая (75-100%)</span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <span className="w-2.5 h-2.5 rounded bg-blue-400" />
                        <span>Средняя (45%)</span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <span className="w-2.5 h-2.5 rounded bg-slate-300" />
                        <span>Полная помощь (10%)</span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Session Log Table */}
                <div className="p-5 rounded-2xl bg-white border border-slate-200 overflow-x-auto">
                  <h4 className="text-sm font-bold text-slate-900 mb-3">Журнал протоколов испытаний</h4>
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b border-slate-200 text-slate-500">
                        <th className="pb-2">Сессия</th>
                        <th className="pb-2">Тема</th>
                        <th className="pb-2">Метод</th>
                        <th className="pb-2 text-center">Pre-test</th>
                        <th className="pb-2 text-center">Post-test</th>
                        <th className="pb-2 text-center">Дельта $\Delta$</th>
                        <th className="pb-2 text-center">Подсказки</th>
                        <th className="pb-2 text-center">Перенос</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200 text-slate-700">
                      {displayedSessions.map((s, i) => (
                        <tr key={i} className="hover:bg-slate-50">
                          <td className="py-2.5 text-slate-500">#{i + 1}</td>
                          <td className="py-2.5 font-semibold text-slate-900">{s.topicTitle}</td>
                          <td className="py-2.5">
                            <span className="text-[10px] px-2 py-0.5 rounded font-semibold bg-slate-100 text-slate-700 border border-slate-200">
                              {s.method === 'socratic_bilimora' ? 'Сократ' : 'Обычный'}
                            </span>
                          </td>
                          <td className="py-2.5 text-center text-slate-500">{s.preTestResult.scorePercent}%</td>
                          <td className="py-2.5 text-center font-bold text-blue-600">{s.postTestResult.scorePercent}%</td>
                          <td className="py-2.5 text-center font-bold text-emerald-600">+{s.deltaScorePercent}%</td>
                          <td className="py-2.5 text-center">{s.learningPhase.hintsUsedCount} шт.</td>
                          <td className="py-2.5 text-center">
                            {s.postTestResult.transferTaskSolved ? '✅ Решён' : '❌ Нет'}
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
          <div className="bg-slate-50 border border-slate-200 rounded-2xl p-6 lg:p-8 space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200">
              <div>
                <h3 className="text-xl font-bold text-slate-900">Научный паспорт и отчёт исследования</h3>
                <p className="text-xs text-slate-600">
                  Сформирован в соответствии с регламентом Всероссийского форума «Шаг в будущее».
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  onClick={handleCopyReport}
                  className="px-3.5 py-2 rounded-xl bg-white hover:bg-slate-100 text-slate-700 text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer border border-slate-200"
                >
                  <Copy className="w-3.5 h-3.5" />
                  <span>{copiedReport ? 'Скопировано!' : 'Копировать'}</span>
                </button>
                <button
                  onClick={handleDownloadReport}
                  className="px-3.5 py-2 rounded-xl bg-white hover:bg-slate-100 text-slate-700 text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer border border-slate-200"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Скачать .md</span>
                </button>
                <button
                  onClick={handlePrintReport}
                  className="px-3.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold flex items-center gap-1.5 transition-colors shadow-sm cursor-pointer"
                >
                  <Printer className="w-3.5 h-3.5 text-white" />
                  <span>Печать / PDF</span>
                </button>
              </div>
            </div>

            {reportLoading ? (
              <div className="py-20 text-center text-xs text-slate-500">
                Генерация академического отчёта...
              </div>
            ) : (
              <div className="p-6 rounded-2xl bg-white border border-slate-200 font-sans text-slate-800 leading-relaxed text-sm max-h-[600px] overflow-y-auto">
                <ScientificMarkdown content={reportMarkdown} />
              </div>
            )}
          </div>
        )}
      </div>
    </section>
  );
};
