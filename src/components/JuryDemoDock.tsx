import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  Award,
  Check,
  ChevronDown,
  ChevronUp,
  Compass,
  Copy,
  Download,
  FlaskConical,
  Loader2,
  MessageSquare,
  Play,
  Printer,
  Send,
  ShieldCheck,
  Sparkles,
  WifiOff,
  X,
} from 'lucide-react';
import {
  JURY_CATEGORY_LABELS,
  JURY_KNOWLEDGE_BASE,
  matchJuryKnowledgeBase,
  type JuryCategory,
  type JuryDefenseAnswer,
  type JuryProofActionKey,
} from '../data/juryKnowledgeBase.ts';
import { apiFetch } from '../services/apiClient.ts';
import type { UserCognitiveProfile } from '../types.ts';
import { printStructuredDocument } from '../utils/pdfExport.ts';
import type { SimulationLabId } from './SimulationLabsSection.tsx';

export interface JuryDemoDockProps {
  isOpen: boolean;
  onClose: () => void;
  cognitiveProfile: UserCognitiveProfile | null;
  isAuthenticated?: boolean;
  onRunAct1Socrates: () => void;
  onRunAct2OpenStand: () => void;
  onRunAct2NaiveFormula: () => void;
  onRunAct2CorrectFormula: () => void;
  onRunAct3VerifyMyth: () => void;
  onRunAct3KnowledgeGraph: () => void;
  onOpenSimulationLab: (labId: SimulationLabId) => void;
  onRunAct4AmarLab: () => void;
  onRunAct4Profile: () => void;
  onRunAct4Shiva: () => void;
}

type ActId = 1 | 2 | 3 | 4;
type DockView = 'qa' | 'acts';

const ACT_META: Array<{ id: ActId; title: string; timing: string; shortLabel: string }> = [
  { id: 1, title: 'Акт 1 · Human First', timing: '0:00–0:45', shortLabel: 'Сократ' },
  { id: 2, title: 'Акт 2 · Discovery Lab', timing: '0:45–2:15', shortLabel: 'Вывод F=ma' },
  { id: 3, title: 'Акт 3 · Верификация и Лаб', timing: '2:15–3:15', shortLabel: 'Проверка' },
  { id: 4, title: 'Акт 4 · Профиль и SHIVA', timing: '3:15–4:15', shortLabel: 'Итоги' },
];

export const JuryDemoDock: React.FC<JuryDemoDockProps> = ({
  isOpen,
  onClose,
  cognitiveProfile,
  isAuthenticated = false,
  onRunAct1Socrates,
  onRunAct2OpenStand,
  onRunAct2NaiveFormula,
  onRunAct2CorrectFormula,
  onRunAct3VerifyMyth,
  onRunAct3KnowledgeGraph,
  onOpenSimulationLab,
  onRunAct4AmarLab,
  onRunAct4Profile,
  onRunAct4Shiva,
}) => {
  const [dockView, setDockView] = useState<DockView>('qa');
  const [activeAct, setActiveAct] = useState<ActId>(1);
  const [minimized, setMinimized] = useState(false);

  // Interactive Jury Auto-Responder state
  const [selectedCategory, setSelectedCategory] = useState<JuryCategory>('all');
  const [questionInput, setQuestionInput] = useState('');
  const [offlineOnly, setOfflineOnly] = useState(false);
  const [isAnswering, setIsAnswering] = useState(false);
  const [statusNotice, setStatusNotice] = useState('');
  const [copiedThesis, setCopiedThesis] = useState(false);
  const [qaHistory, setQaHistory] = useState<Array<{ question: string; thesis: string }>>([]);
  const [currentAnswer, setCurrentAnswer] = useState<JuryDefenseAnswer>(() =>
    matchJuryKnowledgeBase(
      'Чем Bilimora принципиально отличается от ChatGPT?',
      'all',
      cognitiveProfile
    )
  );

  const filteredPresetQuestions = useMemo(() => {
    const list =
      selectedCategory === 'all'
        ? JURY_KNOWLEDGE_BASE
        : JURY_KNOWLEDGE_BASE.filter((item) => item.category === selectedCategory);
    return list.slice(0, 6);
  }, [selectedCategory]);

  if (!isOpen) return null;

  const hf = cognitiveProfile?.humanFirst;
  const totalSessions =
    (hf?.selfSolvedCount || 0) +
    (hf?.assistedSolvedCount || 0) +
    (hf?.directAnswerRequests || 0) +
    (hf?.reverseLearningSessions || 0);

  const liveSnapshot = {
    totalSessions,
    selfSolvedCount: hf?.selfSolvedCount ?? 0,
    independenceRatio: hf?.independenceRatio ?? 0,
    errorsFoundCount: hf?.errorsFoundCount ?? 0,
    calibrationSamples: cognitiveProfile?.confidenceCalibration?.samples ?? 0,
  };

  const handleRunProofAction = (key: JuryProofActionKey) => {
    switch (key) {
      case 'act1_socrates':
        onRunAct1Socrates();
        return;
      case 'act2_stand':
        onRunAct2OpenStand();
        return;
      case 'act2_naive':
        onRunAct2NaiveFormula();
        return;
      case 'act2_correct':
        onRunAct2CorrectFormula();
        return;
      case 'act3_verify':
        onRunAct3VerifyMyth();
        return;
      case 'act3_graph':
        onRunAct3KnowledgeGraph();
        return;
      case 'lab_pendulum':
        onOpenSimulationLab('pendulum');
        return;
      case 'lab_lorentz':
        onOpenSimulationLab('lorentz');
        return;
      case 'lab_titration':
        onOpenSimulationLab('titration');
        return;
      case 'lab_fourier':
        onOpenSimulationLab('fourier');
        return;
      case 'lab_bohr':
        onOpenSimulationLab('bohr');
        return;
      case 'lab_surface3d':
        onOpenSimulationLab('surface3d');
        return;
      case 'lab_gradient':
        onOpenSimulationLab('gradient');
        return;
      case 'act4_amar':
        onRunAct4AmarLab();
        return;
      case 'act4_profile':
        onRunAct4Profile();
        return;
      case 'act4_shiva':
        onRunAct4Shiva();
        return;
    }
  };

  const submitJuryQuestion = async (rawQuestion: string, forceKbOnly: boolean = false) => {
    const clean = rawQuestion.trim();
    if (!clean || isAnswering) return;

    setStatusNotice('');
    setCopiedThesis(false);

    if (offlineOnly || forceKbOnly || !isAuthenticated) {
      const kbMatch = matchJuryKnowledgeBase(
        clean,
        selectedCategory,
        cognitiveProfile,
        liveSnapshot
      );
      setCurrentAnswer(kbMatch);
      setQaHistory((prev) => [...prev.slice(-4), { question: clean, thesis: kbMatch.directThesis }]);
      if (!offlineOnly && !forceKbOnly && !isAuthenticated) {
        setStatusNotice(
          'Ответ сформирован по встроенной офлайн-базе (для свободного ИИ-синтеза войдите в аккаунт).'
        );
      }
      return;
    }

    setIsAnswering(true);
    try {
      const res = await apiFetch<{ answer: JuryDefenseAnswer }>('/api/jury/answer', {
        method: 'POST',
        timeoutMs: 35_000,
        skipAuthPrompt: true,
        body: {
          question: clean,
          category: selectedCategory,
          liveSnapshot,
          history: qaHistory.slice(-4),
        },
      });
      if (res?.answer) {
        setCurrentAnswer(res.answer);
        setQaHistory((prev) => [
          ...prev.slice(-4),
          { question: clean, thesis: res.answer.directThesis },
        ]);
      }
    } catch (err: any) {
      const kbFallback = matchJuryKnowledgeBase(
        clean,
        selectedCategory,
        cognitiveProfile,
        liveSnapshot
      );
      setCurrentAnswer(kbFallback);
      setQaHistory((prev) => [
        ...prev.slice(-4),
        { question: clean, thesis: kbFallback.directThesis },
      ]);
      const reason =
        err?.status === 401
          ? 'Сессия не авторизована'
          : err?.status === 429
          ? 'Лимит запросов ИИ'
          : 'ИИ-сервис временно недоступен';
      setStatusNotice(`${reason} — показан точный ответ из встроенной офлайн-базы защиты.`);
    } finally {
      setIsAnswering(false);
    }
  };

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!questionInput.trim()) return;
    void submitJuryQuestion(questionInput);
  };

  const handleCopyThesis = async () => {
    const text = [
      currentAnswer.directThesis,
      '',
      ...currentAnswer.evidencePoints.map((p, idx) => `${idx + 1}. ${p}`),
      '',
      `Если уточнят («${currentAnswer.toughFollowUp}»): ${currentAnswer.followUpRebuttal}`,
    ].join('\n');
    try {
      await navigator.clipboard.writeText(text);
      setCopiedThesis(true);
      window.setTimeout(() => setCopiedThesis(false), 1800);
    } catch {
      // Clipboard unavailable in restricted context
    }
  };

  const buildDefenseMarkdown = (): string => {
    const timestamp = new Date().toLocaleString('ru-RU');
    const independence = hf ? `${hf.independenceRatio}%` : '0% (замеры ещё не выполнялись)';
    const selfSolved = hf?.selfSolvedCount ?? 0;
    const directRequests = hf?.directAnswerRequests ?? 0;
    const errorsFound = hf?.errorsFoundCount ?? 0;
    const reverseSessions = hf?.reverseLearningSessions ?? 0;
    const transferDone = hf ? `${hf.transferTasksSolved} / ${hf.transferTasksAttempted}` : '0 / 0';
    const calibrationSamples = cognitiveProfile?.confidenceCalibration?.samples ?? 0;

    return [
      '# Протокол демонстрационной сессии Bilimora («Шаг в будущее»)',
      `- Время выгрузки: ${timestamp}`,
      '- Автор платформы: Амаржаргал',
      '',
      '## 1. Зафиксированные показатели текущей сессии (без имитации)',
      `- Всего зафиксированных учебных действий: ${totalSessions}`,
      `- Индекс самостоятельности (Independence Ratio): ${independence}`,
      `- Решений с собственной попыткой (Human First): ${selfSolved}`,
      `- Прямых запросов готового ответа без попытки: ${directRequests}`,
      `- Обнаружено и разобрано ошибок (Error DNA): ${errorsFound}`,
      `- Сессий обратного обучения: ${reverseSessions}`,
      `- Задач переноса знаний (Transfer Tasks): ${transferDone}`,
      `- Замеров калибровки уверенности: ${calibrationSamples}`,
      '',
      '## 2. Проверенные инженерные модули',
      '- Акт 1 (Human First · Сократовский барьер): разделение попытки ученика и наводящих вопросов без преждевременной выдачи формулы.',
      '- Акт 2 (Discovery Lab · Детерминированная AST-фальсификация): сбор замеров с шумом датчика ±1.8%, проверка гипотез через AST-парсер и построение контрпримера из таблицы ученика.',
      '- Акт 3 (Knowledge Verification & 7 Labs): классификация границ применимости законов и 7 численных симуляторов в реальном времени (RK4, Лоренц, титрование, Фурье, эффект Бора, 3D-градиент, SGD).',
      '- Акт 4 (AMAR Lab & SHIVA 3D): прямая кинематика 6-DoF Денавита–Хартенберга, Якобиан, термодинамика Гиббса и автономная 3D-песочница SHIVA.',
    ].join('\n');
  };

  const handleDownloadProtocol = () => {
    const md = buildDefenseMarkdown();
    const blob = new Blob([md], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `bilimora-jury-protocol-${Date.now()}.md`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handlePrintProtocol = () => {
    printStructuredDocument({
      filename: `bilimora-jury-protocol-${Date.now()}.pdf`,
      kicker: 'Протокол защиты · Шаг в будущее',
      title: 'Протокол защиты Bilimora',
      subtitle: 'Реальная телеметрия и инженерные модули текущей сессии',
      meta: [
        'Автор: Амаржаргал',
        `Сессий: ${totalSessions}`,
        `Самостоятельность: ${hf ? `${hf.independenceRatio}%` : '0%'}`,
      ],
      blocks: [
        {
          type: 'bullets',
          title: '1. Показатели текущей сессии (без имитации)',
          items: [
            `Всего зафиксированных учебных действий: ${totalSessions}`,
            `Решений с собственной попыткой (Human First): ${hf?.selfSolvedCount ?? 0}`,
            `Индекс самостоятельности: ${hf ? `${hf.independenceRatio}%` : '0%'}`,
            `Обнаружено и разобрано ошибок (Error DNA): ${hf?.errorsFoundCount ?? 0}`,
            `Калибровка уверенности (замеров): ${cognitiveProfile?.confidenceCalibration?.samples ?? 0}`,
          ],
        },
        {
          type: 'callout',
          title: `2. Текущий ответ жюри (${currentAnswer.question})`,
          text: currentAnswer.directThesis,
        },
        {
          type: 'bullets',
          title: 'Ключевые факты и доказательства',
          items: currentAnswer.evidencePoints,
        },
        {
          type: 'callout',
          title: `Ожидаемое уточнение жюри: ${currentAnswer.toughFollowUp}`,
          text: currentAnswer.followUpRebuttal,
        },
      ],
    });
  };

  if (minimized) {
    return (
      <div className="fixed bottom-4 right-4 z-40 max-w-[calc(100vw-2rem)]">
        <div className="flex items-center gap-3 px-4 py-2.5 rounded-xl border border-[#E2E8F0] dark:border-[#262A33] bg-white/95 dark:bg-[#121418]/95 backdrop-blur-md shadow-xl text-xs">
          <Award className="w-4 h-4 text-[#1D4ED8] dark:text-[#3B82F6] shrink-0" />
          <span className="font-semibold text-[#0F172A] dark:text-[#F4F1EA] whitespace-nowrap">
            {dockView === 'qa' ? 'Ответчик жюри' : `Пульт защиты · Акт ${activeAct}/4`}
          </span>
          <span className="hidden sm:inline font-mono text-[11px] tabular-nums text-[#64748B] dark:text-[#848077]">
            Сессий: {totalSessions}
          </span>
          <button
            type="button"
            onClick={() => setMinimized(false)}
            className="px-2.5 py-1 rounded-md bg-[#1D4ED8] dark:bg-[#3B82F6] text-white font-semibold cursor-pointer flex items-center gap-1 whitespace-nowrap"
          >
            <ChevronUp className="w-3.5 h-3.5" />
            <span>Открыть</span>
          </button>
          <button
            type="button"
            onClick={onClose}
            aria-label="Закрыть пульт защиты"
            className="p-1 rounded-md text-[#64748B] dark:text-[#848077] hover:text-[#0F172A] dark:hover:text-[#F4F1EA] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>
    );
  }

  return (
    <aside
      aria-label="Пульт демонстрации и автоответчик жюри Шаг в будущее"
      className={`fixed bottom-4 right-4 z-40 max-h-[85vh] overflow-y-auto rounded-2xl border border-[#E2E8F0] dark:border-[#262A33] bg-white/95 dark:bg-[#121418]/95 backdrop-blur-md shadow-2xl text-[#0F172A] dark:text-[#F4F1EA] animate-fadeIn transition-all ${
        dockView === 'qa' ? 'w-[min(540px,calc(100vw-2rem))]' : 'w-[min(460px,calc(100vw-2rem))]'
      }`}
    >
      {/* Header */}
      <div className="px-4 py-3 border-b border-[#E2E8F0] dark:border-[#262A33] flex items-center justify-between gap-3">
        <div className="min-w-0">
          <div className="flex items-center gap-1.5 text-[11px] font-mono uppercase tracking-[0.12em] text-[#1D4ED8] dark:text-[#3B82F6]">
            <Award className="w-3.5 h-3.5 shrink-0" />
            <span className="truncate">Защита · «Шаг в будущее»</span>
          </div>
          <p className="text-xs text-[#64748B] dark:text-[#848077] mt-0.5 truncate">
            {dockView === 'qa'
              ? 'Автоответчик на любой вопрос комиссии с показом в системе'
              : 'Сценарий живой демонстрации за 4 минуты'}
          </p>
        </div>
        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={() => setMinimized(true)}
            title="Свернуть пульт"
            aria-label="Свернуть пульт"
            className="p-1.5 rounded-lg border border-[#E2E8F0] dark:border-[#262A33] text-[#475569] dark:text-[#B8B3A8] hover:text-[#0F172A] dark:hover:text-[#F4F1EA] cursor-pointer"
          >
            <ChevronDown className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={onClose}
            title="Закрыть пульт"
            aria-label="Закрыть пульт"
            className="p-1.5 rounded-lg border border-[#E2E8F0] dark:border-[#262A33] text-[#475569] dark:text-[#B8B3A8] hover:text-[#0F172A] dark:hover:text-[#F4F1EA] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Live Truthful Session Strip */}
      <div className="px-4 py-2 bg-[#F8FAFC] dark:bg-[#171A21] border-b border-[#E2E8F0] dark:border-[#262A33] flex items-center justify-between gap-2 text-[11px] font-mono tabular-nums text-[#475569] dark:text-[#B8B3A8]">
        <span>Сессий: {totalSessions}</span>
        <span>·</span>
        <span>Самостоятельность: {hf ? `${hf.independenceRatio}%` : '0%'}</span>
        <span>·</span>
        <span>Ошибок DNA: {hf?.errorsFoundCount ?? 0}</span>
      </div>

      {/* Top Mode Switcher: Jury Auto-Responder vs 4-Act Script */}
      <div className="px-4 pt-3">
        <div className="grid grid-cols-2 gap-1 p-1 rounded-lg bg-[#F1F5F9] dark:bg-[#171A21] border border-[#E2E8F0] dark:border-[#262A33]">
          <button
            type="button"
            onClick={() => setDockView('qa')}
            className={`py-1.5 px-3 rounded-md text-xs font-semibold transition-colors flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer ${
              dockView === 'qa'
                ? 'bg-white dark:bg-[#121418] text-[#1D4ED8] dark:text-[#60A5FA] shadow-xs'
                : 'text-[#64748B] dark:text-[#848077] hover:text-[#0F172A] dark:hover:text-[#F4F1EA]'
            }`}
          >
            <MessageSquare className="w-3.5 h-3.5 shrink-0" />
            <span>Ответчик жюри</span>
          </button>
          <button
            type="button"
            onClick={() => setDockView('acts')}
            className={`py-1.5 px-3 rounded-md text-xs font-semibold transition-colors flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer ${
              dockView === 'acts'
                ? 'bg-white dark:bg-[#121418] text-[#1D4ED8] dark:text-[#60A5FA] shadow-xs'
                : 'text-[#64748B] dark:text-[#848077] hover:text-[#0F172A] dark:hover:text-[#F4F1EA]'
            }`}
          >
            <Play className="w-3.5 h-3.5 shrink-0" />
            <span>Сценарий 4 акта</span>
          </button>
        </div>
      </div>

      {/* VIEW 1: JURY AUTO-RESPONDER */}
      {dockView === 'qa' && (
        <div className="p-4 space-y-3 text-xs">
          {/* Question Form */}
          <form onSubmit={handleFormSubmit} className="space-y-2">
            <div className="flex gap-2">
              <input
                type="text"
                value={questionInput}
                onChange={(e) => setQuestionInput(e.target.value)}
                placeholder="Введите любой вопрос жюри (или выберите ниже)..."
                className="flex-1 min-w-0 px-3 py-2 rounded-lg bg-[#F8FAFC] dark:bg-[#171A21] border border-[#E2E8F0] dark:border-[#262A33] text-[#0F172A] dark:text-[#F4F1EA] placeholder-[#94A3B8] text-xs focus:outline-none focus:border-[#1D4ED8] dark:focus:border-[#3B82F6]"
              />
              <button
                type="submit"
                disabled={isAnswering || !questionInput.trim()}
                className="px-3.5 py-2 rounded-lg bg-[#1D4ED8] dark:bg-[#3B82F6] hover:bg-[#1E40AF] text-white font-semibold text-xs flex items-center gap-1.5 shrink-0 cursor-pointer disabled:opacity-50 whitespace-nowrap"
              >
                {isAnswering ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Send className="w-3.5 h-3.5" />
                )}
                <span>Ответить</span>
              </button>
            </div>

            {/* Category Selector + Offline Toggle */}
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1 overflow-x-auto pb-0.5">
                {(Object.keys(JURY_CATEGORY_LABELS) as JuryCategory[]).map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setSelectedCategory(cat)}
                    className={`px-2 py-1 rounded-md text-[11px] font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                      selectedCategory === cat
                        ? 'bg-[#1D4ED8] dark:bg-[#3B82F6] text-white'
                        : 'bg-[#F1F5F9] dark:bg-[#171A21] text-[#475569] dark:text-[#B8B3A8] hover:text-[#0F172A] dark:hover:text-[#F4F1EA]'
                    }`}
                  >
                    {JURY_CATEGORY_LABELS[cat]}
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={() => setOfflineOnly((v) => !v)}
                title="Переключить режим: живой ИИ или мгновенная локальная база"
                className={`px-2 py-1 rounded-md border text-[11px] font-medium flex items-center gap-1 shrink-0 whitespace-nowrap cursor-pointer ${
                  offlineOnly
                    ? 'border-amber-500/50 bg-amber-500/10 text-amber-800 dark:text-amber-300'
                    : 'border-[#E2E8F0] dark:border-[#262A33] text-[#64748B] dark:text-[#848077] hover:text-[#0F172A] dark:hover:text-[#F4F1EA]'
                }`}
              >
                <WifiOff className="w-3 h-3 shrink-0" />
                <span>{offlineOnly ? 'Офлайн' : 'ИИ + база'}</span>
              </button>
            </div>
          </form>

          {/* Quick-Fire Tough Questions */}
          <div className="space-y-1.5">
            <div className="text-[11px] font-mono text-[#64748B] dark:text-[#848077]">
              Частые и острые вопросы комиссии (1 клик):
            </div>
            <div className="flex flex-wrap gap-1.5">
              {filteredPresetQuestions.map((item) => {
                const isSelected = currentAnswer.question === item.question;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setQuestionInput(item.question);
                      void submitJuryQuestion(item.question);
                    }}
                    className={`px-2.5 py-1.5 rounded-lg border text-left text-[11px] leading-snug transition-colors cursor-pointer ${
                      isSelected
                        ? 'border-[#1D4ED8] dark:border-[#3B82F6] bg-[#EFF6FF] dark:bg-[#172554]/30 text-[#1E3A8A] dark:text-[#93C5FD] font-semibold'
                        : 'border-[#E2E8F0] dark:border-[#262A33] bg-[#F8FAFC] dark:bg-[#171A21] text-[#334155] dark:text-[#B8B3A8] hover:border-[#1D4ED8]/60'
                    }`}
                  >
                    {item.question}
                  </button>
                );
              })}
            </div>
          </div>

          {statusNotice && (
            <div className="px-3 py-2 rounded-lg bg-[#F8FAFC] dark:bg-[#171A21] border border-[#E2E8F0] dark:border-[#262A33] text-[11px] text-[#475569] dark:text-[#B8B3A8]">
              {statusNotice}
            </div>
          )}

          {/* Structured Podium Answer Card */}
          <div className="p-3.5 rounded-xl border border-[#E2E8F0] dark:border-[#262A33] bg-[#F8FAFC] dark:bg-[#171A21] space-y-3">
            {/* Unboxed Metadata + Copy */}
            <div className="flex items-center justify-between gap-2 pb-2 border-b border-[#E2E8F0] dark:border-[#262A33]">
              <div className="flex items-center gap-1.5 text-[11px] font-mono text-[#64748B] dark:text-[#848077] truncate">
                <span className="font-semibold text-[#1D4ED8] dark:text-[#60A5FA]">
                  {currentAnswer.source === 'live_ai' ? 'ИИ-синтез live' : 'Офлайн-база защиты'}
                </span>
                <span aria-hidden="true">·</span>
                <span className="truncate">{currentAnswer.categoryLabel}</span>
              </div>

              <button
                type="button"
                onClick={handleCopyThesis}
                className="px-2 py-1 rounded-md border border-[#E2E8F0] dark:border-[#262A33] bg-white dark:bg-[#121418] text-[11px] font-medium text-[#475569] dark:text-[#B8B3A8] hover:text-[#0F172A] dark:hover:text-[#F4F1EA] flex items-center gap-1 shrink-0 cursor-pointer"
              >
                {copiedThesis ? (
                  <Check className="w-3 h-3 text-emerald-600" />
                ) : (
                  <Copy className="w-3 h-3" />
                )}
                <span>{copiedThesis ? 'Скопировано' : 'Копировать'}</span>
              </button>
            </div>

            {/* 10-Second Direct Thesis */}
            <div className="space-y-1">
              <div className="text-[11px] font-mono text-[#64748B] dark:text-[#848077]">
                Короткий тезис для жюри (10 сек):
              </div>
              <p className="text-[13px] font-semibold text-[#0F172A] dark:text-[#F4F1EA] leading-relaxed">
                {currentAnswer.directThesis}
              </p>
            </div>

            {/* Concrete Engineering / Pedagogical Evidence */}
            <div className="space-y-1.5 pt-2 border-t border-[#E2E8F0] dark:border-[#262A33]">
              <div className="text-[11px] font-mono text-[#64748B] dark:text-[#848077]">
                Доказательства в платформе:
              </div>
              <ol className="space-y-1.5 text-[11.5px] text-[#334155] dark:text-[#C5C0B6] leading-relaxed">
                {currentAnswer.evidencePoints.map((point, idx) => (
                  <li key={idx} className="flex items-start gap-2">
                    <span className="font-mono text-[11px] font-semibold text-[#1D4ED8] dark:text-[#60A5FA] tabular-nums shrink-0 mt-0.5">
                      0{idx + 1}.
                    </span>
                    <span>{point}</span>
                  </li>
                ))}
              </ol>
            </div>

            {/* Predicted Skeptical Follow-Up */}
            <div className="pt-2 border-t border-[#E2E8F0] dark:border-[#262A33] space-y-1 text-[11px] leading-relaxed">
              <div className="font-semibold text-[#0F172A] dark:text-[#F4F1EA]">
                Если переспросят: «{currentAnswer.toughFollowUp}»
              </div>
              <div className="text-[#475569] dark:text-[#B8B3A8]">
                {currentAnswer.followUpRebuttal}
              </div>
            </div>

            {/* One-Click Live Proof Jump */}
            {currentAnswer.proofAction && (
              <button
                type="button"
                onClick={() => handleRunProofAction(currentAnswer.proofAction!.key)}
                className="w-full py-2 px-3 rounded-lg bg-[#1D4ED8] dark:bg-[#3B82F6] hover:bg-[#1E40AF] text-white font-semibold text-xs flex items-center justify-center gap-2 cursor-pointer transition-colors"
              >
                <span>{currentAnswer.proofAction.label}</span>
                <ArrowRight className="w-3.5 h-3.5 shrink-0" />
              </button>
            )}
          </div>
        </div>
      )}

      {/* VIEW 2: 4-ACT STAGE SCRIPT */}
      {dockView === 'acts' && (
        <>
          <div className="px-3 pt-2.5 border-b border-[#E2E8F0] dark:border-[#262A33] grid grid-cols-4 gap-1">
            {ACT_META.map((act) => {
              const active = activeAct === act.id;
              return (
                <button
                  key={act.id}
                  type="button"
                  onClick={() => setActiveAct(act.id)}
                  className={`pb-2 px-1 text-center border-b-2 transition-colors cursor-pointer ${
                    active
                      ? 'border-[#1D4ED8] dark:border-[#3B82F6] text-[#0F172A] dark:text-[#F4F1EA]'
                      : 'border-transparent text-[#64748B] dark:text-[#848077] hover:text-[#0F172A] dark:hover:text-[#F4F1EA]'
                  }`}
                >
                  <div className="text-[11px] font-semibold truncate">Акт {act.id}</div>
                  <div className="text-[10px] font-mono opacity-80 truncate">{act.shortLabel}</div>
                </button>
              );
            })}
          </div>

          <div className="p-4 space-y-3 text-xs">
            {activeAct === 1 && (
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="font-serif text-sm font-bold">{ACT_META[0].title}</h3>
                  <span className="font-mono text-[11px] text-[#64748B] dark:text-[#848077]">
                    {ACT_META[0].timing}
                  </span>
                </div>
                <p className="text-[#475569] dark:text-[#B8B3A8] leading-relaxed">
                  <strong>Тезис для жюри:</strong> обычный ИИ решает задачу вместо школьника. Архи в режиме «Сократ» проверяет интуицию ученика (<code className="font-mono">F = m + a</code>), не раскрывая каноническую формулу раньше времени.
                </p>
                <button
                  type="button"
                  onClick={onRunAct1Socrates}
                  className="w-full py-2.5 px-3.5 rounded-lg bg-[#1D4ED8] dark:bg-[#3B82F6] hover:bg-[#1E40AF] dark:hover:bg-[#2563EB] text-white font-semibold flex items-center justify-center gap-2 cursor-pointer transition-colors"
                >
                  <MessageSquare className="w-4 h-4" />
                  <span>Открыть Акт 1: Сократ + гипотеза F = m + a</span>
                </button>
                <div className="p-2.5 rounded-lg border border-[#E2E8F0] dark:border-[#262A33] bg-[#F8FAFC] dark:bg-[#171A21] text-[11px] text-[#475569] dark:text-[#B8B3A8]">
                  На экране сразу откроется поле «Моя попытка (Human First)» и ленивый запрос школьника — останется нажать «Отправить».
                </div>
              </div>
            )}

            {activeAct === 2 && (
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="font-serif text-sm font-bold">{ACT_META[1].title}</h3>
                  <span className="font-mono text-[11px] text-[#64748B] dark:text-[#848077]">
                    {ACT_META[1].timing}
                  </span>
                </div>
                <p className="text-[#475569] dark:text-[#B8B3A8] leading-relaxed">
                  <strong>Ключевой стенд (работает даже офлайн):</strong> снимите замеры, затем проверьте ошибочную формулу <code className="font-mono">F = m + a</code> — система выдаст контрпример из вашей же таблицы, оставив канон скрытым.
                </p>
                <div className="grid grid-cols-1 gap-2">
                  <button
                    type="button"
                    onClick={onRunAct2OpenStand}
                    className="w-full py-2 px-3 rounded-lg bg-[#1D4ED8] dark:bg-[#3B82F6] hover:bg-[#1E40AF] text-white font-semibold flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <Play className="w-3.5 h-3.5" />
                    <span>1. Открыть стенд «Динамика ровера» (F = m·a)</span>
                  </button>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={onRunAct2NaiveFormula}
                      className="py-2 px-2.5 rounded-lg border border-amber-500/50 bg-amber-500/10 text-amber-800 dark:text-amber-300 font-semibold text-[11px] cursor-pointer hover:bg-amber-500/15"
                    >
                      2. Подставить F = m + a
                    </button>
                    <button
                      type="button"
                      onClick={onRunAct2CorrectFormula}
                      className="py-2 px-2.5 rounded-lg border border-emerald-500/50 bg-emerald-500/10 text-emerald-800 dark:text-emerald-300 font-semibold text-[11px] cursor-pointer hover:bg-emerald-500/15"
                    >
                      3. Вывести F = m * a
                    </button>
                  </div>
                </div>
                <div className="p-2.5 rounded-lg border border-[#E2E8F0] dark:border-[#262A33] bg-[#F8FAFC] dark:bg-[#171A21] text-[11px] font-mono tabular-nums text-[#475569] dark:text-[#B8B3A8] space-y-0.5">
                  <div>Опыт 1: F = 12 Н, m = 2 кг → a ≈ 6.0 м/с²</div>
                  <div>Опыт 2: F = 12 Н, m = 4 кг → a ≈ 3.0 м/с²</div>
                  <div>Опыт 3: F = 24 Н, m = 4 кг → a ≈ 6.0 м/с²</div>
                </div>
              </div>
            )}

            {activeAct === 3 && (
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="font-serif text-sm font-bold">{ACT_META[2].title}</h3>
                  <span className="font-mono text-[11px] text-[#64748B] dark:text-[#848077]">
                    {ACT_META[2].timing}
                  </span>
                </div>
                <p className="text-[#475569] dark:text-[#B8B3A8] leading-relaxed">
                  Эпистемическая гигиена: разбор бытового мифа о постоянной силе, карта границ применимости в Графе знаний и 7 численных симуляторов в реальном времени.
                </p>
                <div className="grid grid-cols-1 gap-2">
                  <button
                    type="button"
                    onClick={onRunAct3VerifyMyth}
                    className="w-full py-2 px-3 rounded-lg bg-[#1D4ED8] dark:bg-[#3B82F6] hover:bg-[#1E40AF] text-white font-semibold flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <ShieldCheck className="w-4 h-4" />
                    <span>Проверить миф о постоянной скорости</span>
                  </button>
                  <button
                    type="button"
                    onClick={onRunAct3KnowledgeGraph}
                    className="w-full py-2 px-3 rounded-lg border border-[#E2E8F0] dark:border-[#262A33] hover:border-[#1D4ED8] font-semibold flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <Compass className="w-4 h-4 text-[#1D4ED8] dark:text-[#3B82F6]" />
                    <span>Показать узел «Второй закон Ньютона» в графе</span>
                  </button>
                </div>
                <div className="pt-1">
                  <div className="text-[11px] font-mono text-[#64748B] dark:text-[#848077] mb-1.5">
                    Быстрый переход в живые симуляторы:
                  </div>
                  <div className="grid grid-cols-3 gap-1.5 text-[11px]">
                    {(
                      [
                        { id: 'pendulum', label: 'RK4 Маятник' },
                        { id: 'lorentz', label: 'Лоренц 3D' },
                        { id: 'titration', label: 'Титрование pH' },
                        { id: 'fourier', label: 'Фурье' },
                        { id: 'bohr', label: 'Эффект Бора' },
                        { id: 'surface3d', label: '3D Градиент' },
                      ] as Array<{ id: SimulationLabId; label: string }>
                    ).map((lab) => (
                      <button
                        key={lab.id}
                        type="button"
                        onClick={() => onOpenSimulationLab(lab.id)}
                        className="px-2 py-1.5 rounded-md border border-[#E2E8F0] dark:border-[#262A33] hover:border-[#1D4ED8] text-left truncate cursor-pointer flex items-center gap-1"
                      >
                        <FlaskConical className="w-3 h-3 text-[#1D4ED8] dark:text-[#3B82F6] shrink-0" />
                        <span className="truncate">{lab.label}</span>
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {activeAct === 4 && (
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="font-serif text-sm font-bold">{ACT_META[3].title}</h3>
                  <span className="font-mono text-[11px] text-[#64748B] dark:text-[#848077]">
                    {ACT_META[3].timing}
                  </span>
                </div>
                <p className="text-[#475569] dark:text-[#B8B3A8] leading-relaxed">
                  Инженерный стенд 6-DoF кинематики и Гиббса, живая динамика когнитивного профиля без выдуманных баллов, автономная среда SHIVA 3D и честный протокол сессии.
                </p>
                <div className="grid grid-cols-1 gap-2">
                  <button
                    type="button"
                    onClick={onRunAct4AmarLab}
                    className="w-full py-2 px-3 rounded-lg bg-[#1D4ED8] dark:bg-[#3B82F6] hover:bg-[#1E40AF] text-white font-semibold flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <Sparkles className="w-4 h-4" />
                    <span>AMAR Bench: 6-DoF Якобиан и ΔG</span>
                  </button>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={onRunAct4Profile}
                      className="py-2 px-2.5 rounded-lg border border-[#E2E8F0] dark:border-[#262A33] hover:border-[#1D4ED8] font-semibold text-[11px] cursor-pointer"
                    >
                      Профиль мышления
                    </button>
                    <button
                      type="button"
                      onClick={onRunAct4Shiva}
                      className="py-2 px-2.5 rounded-lg border border-[#E2E8F0] dark:border-[#262A33] hover:border-[#1D4ED8] font-semibold text-[11px] cursor-pointer"
                    >
                      SHIVA 3D Сцена
                    </button>
                  </div>
                  <div className="grid grid-cols-2 gap-2 pt-1 border-t border-[#E2E8F0] dark:border-[#262A33]">
                    <button
                      type="button"
                      onClick={handleDownloadProtocol}
                      className="py-2 px-2.5 rounded-lg border border-[#E2E8F0] dark:border-[#262A33] hover:border-[#0F172A] dark:hover:border-[#F4F1EA] text-[11px] font-medium flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>Протокол .md</span>
                    </button>
                    <button
                      type="button"
                      onClick={handlePrintProtocol}
                      className="py-2 px-2.5 rounded-lg border border-[#E2E8F0] dark:border-[#262A33] hover:border-[#0F172A] dark:hover:border-[#F4F1EA] text-[11px] font-medium flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <Printer className="w-3.5 h-3.5" />
                      <span>Печать / PDF</span>
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        </>
      )}
    </aside>
  );
};
