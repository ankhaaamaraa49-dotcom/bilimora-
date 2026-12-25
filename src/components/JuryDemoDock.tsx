import React, { useEffect, useMemo, useState } from 'react';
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
  getJuryCategoryLabel,
  getJuryProofLabel,
  getLocalizedJuryKnowledgeBase,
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
import { useLanguage } from '../i18n/LanguageContext.tsx';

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
  const { language, tr } = useLanguage();
  const [dockView, setDockView] = useState<DockView>('qa');
  const [activeAct, setActiveAct] = useState<ActId>(1);
  const [minimized, setMinimized] = useState(false);

  const actMeta = useMemo<Array<{ id: ActId; title: string; timing: string; shortLabel: string }>>(
    () => [
      {
        id: 1,
        title: tr('Акт 1 · Human First', '1-р үзэгдэл · Human First', 'Act 1 · Human First'),
        timing: '0:00–0:45',
        shortLabel: tr('Сократ', 'Сократ', 'Socrates'),
      },
      {
        id: 2,
        title: tr('Акт 2 · Discovery Lab', '2-р үзэгдэл · Discovery Lab', 'Act 2 · Discovery Lab'),
        timing: '0:45–2:15',
        shortLabel: tr('Вывод F=ma', 'F=ma гаргалгаа', 'Derive F=ma'),
      },
      {
        id: 3,
        title: tr('Акт 3 · Верификация и Лаб', '3-р үзэгдэл · Шалгалт ба Лаб', 'Act 3 · Verification & Labs'),
        timing: '2:15–3:15',
        shortLabel: tr('Проверка', 'Шалгалт', 'Verify'),
      },
      {
        id: 4,
        title: tr('Акт 4 · Профиль и SHIVA', '4-р үзэгдэл · Профайл ба SHIVA', 'Act 4 · Profile & SHIVA'),
        timing: '3:15–4:15',
        shortLabel: tr('Итоги', 'Дүгнэлт', 'Summary'),
      },
    ],
    [tr]
  );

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
      cognitiveProfile,
      undefined,
      language
    )
  );

  useEffect(() => {
    setCurrentAnswer((prev) => {
      if (prev.source !== 'knowledge_base') return prev;
      const baseItem = JURY_KNOWLEDGE_BASE.find((i) => i.id === prev.id);
      if (!baseItem) return prev;
      const hfState = cognitiveProfile?.humanFirst;
      const total = hfState
        ? (hfState.selfSolvedCount || 0) +
          (hfState.assistedSolvedCount || 0) +
          (hfState.directAnswerRequests || 0) +
          (hfState.reverseLearningSessions || 0)
        : 0;
      return matchJuryKnowledgeBase(
        baseItem.question,
        'all',
        cognitiveProfile,
        {
          totalSessions: total,
          selfSolvedCount: hfState?.selfSolvedCount ?? 0,
          independenceRatio: hfState?.independenceRatio ?? 0,
          errorsFoundCount: hfState?.errorsFoundCount ?? 0,
          calibrationSamples: cognitiveProfile?.confidenceCalibration?.samples ?? 0,
        },
        language
      );
    });
  }, [language, cognitiveProfile]);

  const localizedKnowledgeBase = useMemo(
    () => getLocalizedJuryKnowledgeBase(language),
    [language]
  );

  const filteredPresetQuestions = useMemo(() => {
    const list =
      selectedCategory === 'all'
        ? localizedKnowledgeBase
        : localizedKnowledgeBase.filter((item) => item.category === selectedCategory);
    return list.slice(0, 6);
  }, [selectedCategory, localizedKnowledgeBase]);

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
        liveSnapshot,
        language
      );
      setCurrentAnswer(kbMatch);
      setQaHistory((prev) => [...prev.slice(-4), { question: clean, thesis: kbMatch.directThesis }]);
      if (!offlineOnly && !forceKbOnly && !isAuthenticated) {
        setStatusNotice(
          tr(
            'Ответ сформирован по встроенной офлайн-базе (для свободного ИИ-синтеза войдите в аккаунт).',
            'Хариултыг суурилуулсан офлайн сангаас гаргалаа (чөлөөт AI синтезийн хувьд бүртгэлээрээ нэвтэрнэ үү).',
            'Answer generated from the built-in offline knowledge base (sign in for free-form AI synthesis).'
          )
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
        liveSnapshot,
        language
      );
      setCurrentAnswer(kbFallback);
      setQaHistory((prev) => [
        ...prev.slice(-4),
        { question: clean, thesis: kbFallback.directThesis },
      ]);
      const reason =
        err?.status === 401
          ? tr('Сессия не авторизована', 'Сесс баталгаажаагүй байна', 'Session not authorized')
          : err?.status === 429
          ? tr('Лимит запросов ИИ', 'AI хүсэлтийн хязгаарт хүрлээ', 'AI rate limit reached')
          : tr('ИИ-сервис временно недоступен', 'AI үйлчилгээ түр ажиллахгүй байна', 'AI service temporarily unavailable');
      setStatusNotice(
        `${reason} — ${tr(
          'показан точный ответ из встроенной офлайн-базы защиты.',
          'хамгаалалтын суурилуулсан офлайн сангаас нарийн хариултыг харууллаа.',
          'showing the verified answer from the built-in offline defense knowledge base.'
        )}`
      );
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
      `${tr('Если уточнят', 'Тодруулж асуувал', 'If challenged')} («${currentAnswer.toughFollowUp}»): ${currentAnswer.followUpRebuttal}`,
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
    const dateLocale = language === 'mn' ? 'mn-MN' : language === 'en' ? 'en-US' : 'ru-RU';
    const timestamp = new Date().toLocaleString(dateLocale);
    const independence = hf
      ? `${hf.independenceRatio}%`
      : tr('0% (замеры ещё не выполнялись)', '0% (хэмжилт хийгдээгүй байна)', '0% (no measurements yet)');
    const selfSolved = hf?.selfSolvedCount ?? 0;
    const directRequests = hf?.directAnswerRequests ?? 0;
    const errorsFound = hf?.errorsFoundCount ?? 0;
    const reverseSessions = hf?.reverseLearningSessions ?? 0;
    const transferDone = hf ? `${hf.transferTasksSolved} / ${hf.transferTasksAttempted}` : '0 / 0';
    const calibrationSamples = cognitiveProfile?.confidenceCalibration?.samples ?? 0;

    return [
      tr(
        '# Протокол демонстрационной сессии Bilimora («Шаг в будущее»)',
        '# Bilimora үзүүлэнгийн сессийн протокол («Ирээдүй рүү алхам»)',
        '# Bilimora Demonstration Session Protocol (“Step into the Future”)'
      ),
      `- ${tr('Время выгрузки', 'Татаж авсан цаг', 'Export timestamp')}: ${timestamp}`,
      `- ${tr('Автор платформы', 'Платформын зохиогч', 'Platform author')}: ${tr('Амаржаргал', 'Амаржаргал', 'Amarjargal')}`,
      '',
      tr(
        '## 1. Зафиксированные показатели текущей сессии (без имитации)',
        '## 1. Одоогийн сессийн бүртгэгдсэн үзүүлэлт (хийсвэр өсгөлтгүй)',
        '## 1. Recorded Metrics of Current Session (Zero Fabrication)'
      ),
      `- ${tr('Всего зафиксированных учебных действий', 'Бүртгэгдсэн нийт сургалтын үйлдэл', 'Total recorded learning actions')}: ${totalSessions}`,
      `- ${tr('Индекс самостоятельности (Independence Ratio)', 'Бие даасан байдлын индекс (Independence Ratio)', 'Independence Ratio')}: ${independence}`,
      `- ${tr('Решений с собственной попыткой (Human First)', 'Өөрийн оролдлогоор шийдсэн (Human First)', 'Self-attempted solutions (Human First)')}: ${selfSolved}`,
      `- ${tr('Прямых запросов готового ответа без попытки', 'Оролдлогогүйгээр шууд хариу авсан тоо', 'Direct answer requests without attempt')}: ${directRequests}`,
      `- ${tr('Обнаружено и разобрано ошибок (Error DNA)', 'Илрүүлж задлан шинжилсэн алдаа (Error DNA)', 'Detected & analyzed errors (Error DNA)')}: ${errorsFound}`,
      `- ${tr('Сессий обратного обучения', 'Урвуу сургалтын сесс', 'Reverse learning sessions')}: ${reverseSessions}`,
      `- ${tr('Задач переноса знаний (Transfer Tasks)', 'Мэдлэг шилжүүлэх бодлого (Transfer Tasks)', 'Transfer Tasks solved')}: ${transferDone}`,
      `- ${tr('Замеров калибровки уверенности', 'Итгэлийн тохируулгын хэмжилт', 'Confidence calibration samples')}: ${calibrationSamples}`,
      '',
      tr(
        '## 2. Проверенные инженерные модули',
        '## 2. Шалгагдсан инженерийн модулиуд',
        '## 2. Verified Engineering Modules'
      ),
      `- ${tr(
        'Акт 1 (Human First · Сократовский барьер): разделение попытки ученика и наводящих вопросов без преждевременной выдачи формулы.',
        '1-р үзэгдэл (Human First · Сократын саад): сурагчийн оролдлого болон чиглүүлэх асуултыг томьёог эрт задлахгүйгээр тусгаарлах.',
        'Act 1 (Human First · Socratic Barrier): isolating the student attempt from guiding questions without prematurely revealing the formula.'
      )}`,
      `- ${tr(
        'Акт 2 (Discovery Lab · Детерминированная AST-фальсификация): сбор замеров с шумом датчика ±1.8%, проверка гипотез через AST-парсер и построение контрпримера из таблицы ученика.',
        '2-р үзэгдэл (Discovery Lab · Детерминист AST няцаалт): ±1.8% мэдрэгчийн шуугиантай хэмжилт цуглуулах, таамаглалыг AST-шинжлэгчээр шалгах болон сурагчийн хүснэгтээс эсрэг жишээ гаргах.',
        'Act 2 (Discovery Lab · Deterministic AST Falsification): collecting ±1.8% noisy measurements, evaluating hypotheses via AST, and constructing counterexamples from the student table.'
      )}`,
      `- ${tr(
        'Акт 3 (Knowledge Verification & 7 Labs): классификация границ применимости законов и 7 численных симуляторов в реальном времени (RK4, Лоренц, титрование, Фурье, эффект Бора, 3D-градиент, SGD).',
        '3-р үзэгдэл (Мэдлэг баталгаажуулалт ба 7 лаборатори): хуулиудын хэрэглээний хязгаарыг ангилах ба бодит цагийн 7 тоон симулятор (RK4, Лоренц, титрлэлт, Фурье, Борын эффект, 3D градиент, SGD).',
        'Act 3 (Knowledge Verification & 7 Labs): applicability-bounds classification and 7 real-time numerical simulators (RK4, Lorenz, titration, Fourier, Bohr effect, 3D gradient, SGD).'
      )}`,
      `- ${tr(
        'Акт 4 (AMAR Lab & SHIVA 3D): прямая кинематика 6-DoF Денавита–Хартенберга, Якобиан, термодинамика Гиббса и автономная 3D-песочница SHIVA.',
        '4-р үзэгдэл (AMAR Lab ба SHIVA 3D): 6-DoF Денавит–Хартенбергийн шулуун кинематик, Якобиан, Гиббсийн термодинамик ба бие даасан SHIVA 3D орчин.',
        'Act 4 (AMAR Lab & SHIVA 3D): 6-DoF Denavit–Hartenberg forward kinematics, Jacobian, Gibbs thermodynamics, and standalone SHIVA 3D sandbox.'
      )}`,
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
      lang: language,
      filename: `bilimora-jury-protocol-${Date.now()}.pdf`,
      kicker: tr('Протокол защиты · Шаг в будущее', 'Хамгаалалтын протокол · Ирээдүй рүү алхам', 'Defense Protocol · Step into the Future'),
      title: tr('Протокол защиты Bilimora', 'Bilimora хамгаалалтын протокол', 'Bilimora Defense Protocol'),
      subtitle: tr(
        'Реальная телеметрия и инженерные модули текущей сессии',
        'Одоогийн сессийн бодит телеметр ба инженерийн модулиуд',
        'Live telemetry and verified engineering modules of the current session'
      ),
      meta: [
        `${tr('Автор', 'Зохиогч', 'Author')}: ${tr('Амаржаргал', 'Амаржаргал', 'Amarjargal')}`,
        `${tr('Сессий', 'Сесс', 'Sessions')}: ${totalSessions}`,
        `${tr('Самостоятельность', 'Бие даасан байдал', 'Independence')}: ${hf ? `${hf.independenceRatio}%` : '0%'}`,
      ],
      blocks: [
        {
          type: 'bullets',
          title: tr('1. Показатели текущей сессии (без имитации)', '1. Одоогийн сессийн үзүүлэлт (хийсвэр өсгөлтгүй)', '1. Current session metrics (zero fabrication)'),
          items: [
            `${tr('Всего зафиксированных учебных действий', 'Бүртгэгдсэн нийт сургалтын үйлдэл', 'Total recorded learning actions')}: ${totalSessions}`,
            `${tr('Решений с собственной попыткой (Human First)', 'Өөрийн оролдлогоор шийдсэн (Human First)', 'Self-attempted solutions (Human First)')}: ${hf?.selfSolvedCount ?? 0}`,
            `${tr('Индекс самостоятельности', 'Бие даасан байдлын индекс', 'Independence Ratio')}: ${hf ? `${hf.independenceRatio}%` : '0%'}`,
            `${tr('Обнаружено и разобрано ошибок (Error DNA)', 'Илрүүлж задлан шинжилсэн алдаа (Error DNA)', 'Errors detected & analyzed (Error DNA)')}: ${hf?.errorsFoundCount ?? 0}`,
            `${tr('Калибровка уверенности (замеров)', 'Итгэлийн тохируулга (хэмжилт)', 'Confidence calibration (samples)')}: ${cognitiveProfile?.confidenceCalibration?.samples ?? 0}`,
          ],
        },
        {
          type: 'callout',
          title: `${tr('2. Текущий ответ жюри', '2. Одоогийн шүүгчийн хариулт', '2. Current jury answer')} (${currentAnswer.question})`,
          text: currentAnswer.directThesis,
        },
        {
          type: 'bullets',
          title: tr('Ключевые факты и доказательства', 'Гол баримтууд ба нотолгоо', 'Key facts & evidence'),
          items: currentAnswer.evidencePoints,
        },
        {
          type: 'callout',
          title: `${tr('Ожидаемое уточнение жюри', 'Шүүгчдийн болзошгүй тодруулга', 'Expected jury follow-up')}: ${currentAnswer.toughFollowUp}`,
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
            {dockView === 'qa'
              ? tr('Ответчик жюри', 'Шүүгчийн хариулагч', 'Jury Responder')
              : `${tr('Пульт защиты', 'Хамгаалалтын самбар', 'Defense Dock')} · ${tr('Акт', 'Үзэгдэл', 'Act')} ${activeAct}/4`}
          </span>
          <span className="hidden sm:inline font-mono text-[11px] tabular-nums text-[#64748B] dark:text-[#848077]">
            {tr('Сессий', 'Сесс', 'Sessions')}: {totalSessions}
          </span>
          <button
            type="button"
            onClick={() => setMinimized(false)}
            className="px-2.5 py-1 rounded-md bg-[#1D4ED8] dark:bg-[#3B82F6] text-white font-semibold cursor-pointer flex items-center gap-1 whitespace-nowrap"
          >
            <ChevronUp className="w-3.5 h-3.5" />
            <span>{tr('Открыть', 'Нээх', 'Open')}</span>
          </button>
          <button
            type="button"
            onClick={onClose}
            aria-label={tr('Закрыть пульт защиты', 'Хамгаалалтын самбарыг хаах', 'Close defense dock')}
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
      aria-label={tr('Пульт демонстрации и автоответчик жюри Шаг в будущее', 'Ирээдүй рүү алхам үзүүлэнгийн болон шүүгчийн хариулагчийн самбар', 'Demo Dock & Jury Auto-Responder')}
      className={`fixed bottom-4 right-4 z-40 max-h-[85vh] overflow-y-auto rounded-2xl border border-[#E2E8F0] dark:border-[#262A33] bg-white/95 dark:bg-[#121418]/95 backdrop-blur-md shadow-2xl text-[#0F172A] dark:text-[#F4F1EA] animate-fadeIn transition-all ${
        dockView === 'qa' ? 'w-[min(540px,calc(100vw-2rem))]' : 'w-[min(460px,calc(100vw-2rem))]'
      }`}
    >
      {/* Header */}
      <div className="px-4 py-3 border-b border-[#E2E8F0] dark:border-[#262A33] flex items-center justify-between gap-3">
        <div className="min-w-0">
          <div className="flex items-center gap-1.5 text-[11px] font-mono uppercase tracking-[0.12em] text-[#1D4ED8] dark:text-[#3B82F6]">
            <Award className="w-3.5 h-3.5 shrink-0" />
            <span className="truncate">{tr('Защита · «Шаг в будущее»', 'Хамгаалалт · «Ирээдүй рүү алхам»', 'Defense · “Step into the Future”')}</span>
          </div>
          <p className="text-xs text-[#64748B] dark:text-[#848077] mt-0.5 truncate">
            {dockView === 'qa'
              ? tr('Автоответчик на любой вопрос комиссии с показом в системе', 'Шүүгчийн аливаа асуултад систем дотор харуулж хариулах горим', 'Auto-responder for any jury question with live platform links')
              : tr('Сценарий живой демонстрации за 4 минуты', '4 минутын шууд үзүүлэнгийн сценари', '4-minute live demonstration script')}
          </p>
        </div>
        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={() => setMinimized(true)}
            title={tr('Свернуть пульт', 'Самбарыг хураах', 'Minimize dock')}
            aria-label={tr('Свернуть пульт', 'Самбарыг хураах', 'Minimize dock')}
            className="p-1.5 rounded-lg border border-[#E2E8F0] dark:border-[#262A33] text-[#475569] dark:text-[#B8B3A8] hover:text-[#0F172A] dark:hover:text-[#F4F1EA] cursor-pointer"
          >
            <ChevronDown className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={onClose}
            title={tr('Закрыть пульт', 'Самбарыг хаах', 'Close dock')}
            aria-label={tr('Закрыть пульт', 'Самбарыг хаах', 'Close dock')}
            className="p-1.5 rounded-lg border border-[#E2E8F0] dark:border-[#262A33] text-[#475569] dark:text-[#B8B3A8] hover:text-[#0F172A] dark:hover:text-[#F4F1EA] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Live Truthful Session Strip */}
      <div className="px-4 py-2 bg-[#F8FAFC] dark:bg-[#171A21] border-b border-[#E2E8F0] dark:border-[#262A33] flex items-center justify-between gap-2 text-[11px] font-mono tabular-nums text-[#475569] dark:text-[#B8B3A8]">
        <span>{tr('Сессий', 'Сесс', 'Sessions')}: {totalSessions}</span>
        <span>·</span>
        <span>{tr('Самостоятельность', 'Бие даасан', 'Independence')}: {hf ? `${hf.independenceRatio}%` : '0%'}</span>
        <span>·</span>
        <span>{tr('Ошибок DNA', 'DNA алдаа', 'Error DNA')}: {hf?.errorsFoundCount ?? 0}</span>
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
            <span>{tr('Ответчик жюри', 'Шүүгчийн хариулагч', 'Jury Responder')}</span>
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
            <span>{tr('Сценарий 4 акта', '4 үзэгдэлт сценари', '4-Act Script')}</span>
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
                placeholder={tr('Введите любой вопрос жюри (или выберите ниже)...', 'Шүүгчийн дурын асуултыг бичнэ үү (эсвэл доороос сонгоно уу)...', 'Enter any jury question (or pick below)...')}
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
                <span>{tr('Ответить', 'Хариулах', 'Answer')}</span>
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
                    {getJuryCategoryLabel(cat, language)}
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={() => setOfflineOnly((v) => !v)}
                title={tr('Переключить режим: живой ИИ или мгновенная локальная база', 'Горим солих: амьд AI эсвэл шуурхай локал сан', 'Toggle mode: live AI or instant offline knowledge base')}
                className={`px-2 py-1 rounded-md border text-[11px] font-medium flex items-center gap-1 shrink-0 whitespace-nowrap cursor-pointer ${
                  offlineOnly
                    ? 'border-amber-500/50 bg-amber-500/10 text-amber-800 dark:text-amber-300'
                    : 'border-[#E2E8F0] dark:border-[#262A33] text-[#64748B] dark:text-[#848077] hover:text-[#0F172A] dark:hover:text-[#F4F1EA]'
                }`}
              >
                <WifiOff className="w-3 h-3 shrink-0" />
                <span>{offlineOnly ? tr('Офлайн', 'Офлайн', 'Offline') : tr('ИИ + база', 'AI + сан', 'AI + KB')}</span>
              </button>
            </div>
          </form>

          {/* Quick-Fire Tough Questions */}
          <div className="space-y-1.5">
            <div className="text-[11px] font-mono text-[#64748B] dark:text-[#848077]">
              {tr('Частые и острые вопросы комиссии (1 клик):', 'Комиссын түгээмэл ба хурц асуултууд (1 товшилт):', 'Frequent & tough jury questions (1-click):')}
            </div>
            <div className="flex flex-wrap gap-1.5">
              {filteredPresetQuestions.map((item) => {
                const isSelected = currentAnswer.id === item.id || currentAnswer.question === item.question;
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
                  {currentAnswer.source === 'live_ai'
                    ? tr('ИИ-синтез live', 'AI шууд синтез', 'Live AI synthesis')
                    : tr('Офлайн-база защиты', 'Офлайн хамгаалалтын сан', 'Offline defense KB')}
                </span>
                <span aria-hidden="true">·</span>
                <span className="truncate">{getJuryCategoryLabel(currentAnswer.category, language)}</span>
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
                <span>{copiedThesis ? tr('Скопировано', 'Хуулсан', 'Copied') : tr('Копировать', 'Хуулах', 'Copy')}</span>
              </button>
            </div>

            {/* 10-Second Direct Thesis */}
            <div className="space-y-1">
              <div className="text-[11px] font-mono text-[#64748B] dark:text-[#848077]">
                {tr('Короткий тезис для жюри (10 сек):', 'Шүүгчдэд зориулсан товч тезис (10 сек):', '10-second direct jury thesis:')}
              </div>
              <p className="text-[13px] font-semibold text-[#0F172A] dark:text-[#F4F1EA] leading-relaxed">
                {currentAnswer.directThesis}
              </p>
            </div>

            {/* Concrete Engineering / Pedagogical Evidence */}
            <div className="space-y-1.5 pt-2 border-t border-[#E2E8F0] dark:border-[#262A33]">
              <div className="text-[11px] font-mono text-[#64748B] dark:text-[#848077]">
                {tr('Доказательства в платформе:', 'Платформ дахь нотолгоо:', 'Platform evidence:')}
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
                {tr('Если переспросят:', 'Хэрэв дахин лавлавал:', 'If challenged:')} «{currentAnswer.toughFollowUp}»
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
                <span>{getJuryProofLabel(currentAnswer.proofAction.key, language)}</span>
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
            {actMeta.map((act) => {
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
                  <div className="text-[11px] font-semibold truncate">{tr('Акт', 'Үзэгдэл', 'Act')} {act.id}</div>
                  <div className="text-[10px] font-mono opacity-80 truncate">{act.shortLabel}</div>
                </button>
              );
            })}
          </div>

          <div className="p-4 space-y-3 text-xs">
            {activeAct === 1 && (
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="font-serif text-sm font-bold">{actMeta[0].title}</h3>
                  <span className="font-mono text-[11px] text-[#64748B] dark:text-[#848077]">
                    {actMeta[0].timing}
                  </span>
                </div>
                <p className="text-[#475569] dark:text-[#B8B3A8] leading-relaxed">
                  <strong>{tr('Тезис для жюри:', 'Шүүгчдэд зориулсан тезис:', 'Jury thesis:')}</strong>{' '}
                  {tr(
                    'обычный ИИ решает задачу вместо школьника. Архи в режиме «Сократ» проверяет интуицию ученика (F = m + a), не раскрывая каноническую формулу раньше времени.',
                    'энгийн AI сурагчийн өмнөөс бодлогыг шууд боддог. Архи «Сократ» горимд канон томьёог эрт задлахгүйгээр сурагчийн таамаглалыг (F = m + a) шалгадаг.',
                    'ordinary AI solves problems for students. In “Socrates” mode, Archi tests student intuition (F = m + a) without spoiling the canonical formula prematurely.'
                  )}
                </p>
                <button
                  type="button"
                  onClick={onRunAct1Socrates}
                  className="w-full py-2.5 px-3.5 rounded-lg bg-[#1D4ED8] dark:bg-[#3B82F6] hover:bg-[#1E40AF] dark:hover:bg-[#2563EB] text-white font-semibold flex items-center justify-center gap-2 cursor-pointer transition-colors"
                >
                  <MessageSquare className="w-4 h-4" />
                  <span>{tr('Открыть Акт 1: Сократ + гипотеза F = m + a', '1-р үзэгдэл нээх: Сократ + F = m + a таамаглал', 'Open Act 1: Socrates + F = m + a hypothesis')}</span>
                </button>
                <div className="p-2.5 rounded-lg border border-[#E2E8F0] dark:border-[#262A33] bg-[#F8FAFC] dark:bg-[#171A21] text-[11px] text-[#475569] dark:text-[#B8B3A8]">
                  {tr(
                    'На экране сразу откроется поле «Моя попытка (Human First)» и ленивый запрос школьника — останется нажать «Отправить».',
                    'Дэлгэц дээр шууд «Миний оролдлого (Human First)» талбар болон залхуу хүсэлт нээгдэнэ — зөвхөн «Илгээх» товчийг дарахад л хангалттай.',
                    'The “My attempt (Human First)” box and lazy student prompt will open automatically—just click Send.'
                  )}
                </div>
              </div>
            )}

            {activeAct === 2 && (
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="font-serif text-sm font-bold">{actMeta[1].title}</h3>
                  <span className="font-mono text-[11px] text-[#64748B] dark:text-[#848077]">
                    {actMeta[1].timing}
                  </span>
                </div>
                <p className="text-[#475569] dark:text-[#B8B3A8] leading-relaxed">
                  <strong>{tr('Ключевой стенд (работает даже офлайн):', 'Гол туршилтын тавцан (офлайн ч ажиллана):', 'Core bench (even works offline):')}</strong>{' '}
                  {tr(
                    'снимите замеры, затем проверьте ошибочную формулу F = m + a — система выдаст контрпример из вашей же таблицы, оставив канон скрытым.',
                    'хэмжилт аваад буруу F = m + a томьёог шалгаарай — систем канон хуулийг нуусан хэвээр таны хүснэгтээс эсрэг жишээ гаргана.',
                    'capture measurements, then test the flawed F = m + a formula—the engine yields a counterexample from your own table while hiding the canonical law.'
                  )}
                </p>
                <div className="grid grid-cols-1 gap-2">
                  <button
                    type="button"
                    onClick={onRunAct2OpenStand}
                    className="w-full py-2 px-3 rounded-lg bg-[#1D4ED8] dark:bg-[#3B82F6] hover:bg-[#1E40AF] text-white font-semibold flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <Play className="w-3.5 h-3.5" />
                    <span>{tr('1. Открыть стенд «Динамика ровера» (F = m·a)', '1. «Роверын динамик» (F = m·a) тавцанг нээх', '1. Open “Rover Dynamics” stand (F = m·a)')}</span>
                  </button>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={onRunAct2NaiveFormula}
                      className="py-2 px-2.5 rounded-lg border border-amber-500/50 bg-amber-500/10 text-amber-800 dark:text-amber-300 font-semibold text-[11px] cursor-pointer hover:bg-amber-500/15"
                    >
                      {tr('2. Подставить F = m + a', '2. F = m + a оруулах', '2. Test F = m + a')}
                    </button>
                    <button
                      type="button"
                      onClick={onRunAct2CorrectFormula}
                      className="py-2 px-2.5 rounded-lg border border-emerald-500/50 bg-emerald-500/10 text-emerald-800 dark:text-emerald-300 font-semibold text-[11px] cursor-pointer hover:bg-emerald-500/15"
                    >
                      {tr('3. Вывести F = m * a', '3. F = m * a гаргах', '3. Derive F = m * a')}
                    </button>
                  </div>
                </div>
                <div className="p-2.5 rounded-lg border border-[#E2E8F0] dark:border-[#262A33] bg-[#F8FAFC] dark:bg-[#171A21] text-[11px] font-mono tabular-nums text-[#475569] dark:text-[#B8B3A8] space-y-0.5">
                  <div>{tr('Опыт 1: F = 12 Н, m = 2 кг → a ≈ 6.0 м/с²', 'Туршилт 1: F = 12 Н, m = 2 кг → a ≈ 6.0 м/с²', 'Trial 1: F = 12 N, m = 2 kg → a ≈ 6.0 m/s²')}</div>
                  <div>{tr('Опыт 2: F = 12 Н, m = 4 кг → a ≈ 3.0 м/с²', 'Туршилт 2: F = 12 Н, m = 4 кг → a ≈ 3.0 м/с²', 'Trial 2: F = 12 N, m = 4 kg → a ≈ 3.0 m/s²')}</div>
                  <div>{tr('Опыт 3: F = 24 Н, m = 4 кг → a ≈ 6.0 м/с²', 'Туршилт 3: F = 24 Н, m = 4 кг → a ≈ 6.0 м/с²', 'Trial 3: F = 24 N, m = 4 kg → a ≈ 6.0 m/s²')}</div>
                </div>
              </div>
            )}

            {activeAct === 3 && (
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="font-serif text-sm font-bold">{actMeta[2].title}</h3>
                  <span className="font-mono text-[11px] text-[#64748B] dark:text-[#848077]">
                    {actMeta[2].timing}
                  </span>
                </div>
                <p className="text-[#475569] dark:text-[#B8B3A8] leading-relaxed">
                  {tr(
                    'Эпистемическая гигиена: разбор бытового мифа о постоянной силе, карта границ применимости в Графе знаний и 7 численных симуляторов в реальном времени.',
                    'Шинжлэх ухаанч сэтгэлгээний эрүүл ахуй: тогтмол хүчний төөрөгдлийг задлах, Мэдлэгийн граф дахь хэрэглээний хязгаарын зураглал болон бодит цагийн 7 тоон симулятор.',
                    'Epistemic hygiene: debunking constant-force misconceptions, mapping validity bounds in the Knowledge Graph, and 7 real-time numerical simulators.'
                  )}
                </p>
                <div className="grid grid-cols-1 gap-2">
                  <button
                    type="button"
                    onClick={onRunAct3VerifyMyth}
                    className="w-full py-2 px-3 rounded-lg bg-[#1D4ED8] dark:bg-[#3B82F6] hover:bg-[#1E40AF] text-white font-semibold flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <ShieldCheck className="w-4 h-4" />
                    <span>{tr('Проверить миф о постоянной скорости', 'Тогтмол хурдны төөрөгдлийг шалгах', 'Verify constant-velocity myth')}</span>
                  </button>
                  <button
                    type="button"
                    onClick={onRunAct3KnowledgeGraph}
                    className="w-full py-2 px-3 rounded-lg border border-[#E2E8F0] dark:border-[#262A33] hover:border-[#1D4ED8] font-semibold flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <Compass className="w-4 h-4 text-[#1D4ED8] dark:text-[#3B82F6]" />
                    <span>{tr('Показать узел «Второй закон Ньютона» в графе', 'Граф дахь «Ньютоны хоёрдугаар хууль» зангилааг харуулах', 'Show “Newton’s Second Law” node in graph')}</span>
                  </button>
                </div>
                <div className="pt-1">
                  <div className="text-[11px] font-mono text-[#64748B] dark:text-[#848077] mb-1.5">
                    {tr('Быстрый переход в живые симуляторы:', 'Амьд симуляторууд руу хурдан шилжих:', 'Quick jump to live simulators:')}
                  </div>
                  <div className="grid grid-cols-3 gap-1.5 text-[11px]">
                    {(
                      [
                        { id: 'pendulum', label: tr('RK4 Маятник', 'RK4 Дүүжин', 'RK4 Pendulum') },
                        { id: 'lorentz', label: tr('Лоренц 3D', 'Лоренц 3D', 'Lorenz 3D') },
                        { id: 'titration', label: tr('Титрование pH', 'pH Титрлэлт', 'pH Titration') },
                        { id: 'fourier', label: tr('Фурье', 'Фурье', 'Fourier') },
                        { id: 'bohr', label: tr('Эффект Бора', 'Борын эффект', 'Bohr Effect') },
                        { id: 'surface3d', label: tr('3D Градиент', '3D Градиент', '3D Gradient') },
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
                  <h3 className="font-serif text-sm font-bold">{actMeta[3].title}</h3>
                  <span className="font-mono text-[11px] text-[#64748B] dark:text-[#848077]">
                    {actMeta[3].timing}
                  </span>
                </div>
                <p className="text-[#475569] dark:text-[#B8B3A8] leading-relaxed">
                  {tr(
                    'Инженерный стенд 6-DoF кинематики и Гиббса, живая динамика когнитивного профиля без выдуманных баллов, автономная среда SHIVA 3D и честный протокол сессии.',
                    '6-DoF кинематик ба Гиббсийн инженерийн тавцан, зохиомол оноогүй бодит танин мэдэхүйн профайл, бие даасан SHIVA 3D орчин ба сессийн шударга протокол.',
                    '6-DoF kinematics & Gibbs engineering bench, live zero-mock cognitive telemetry, standalone SHIVA 3D sandbox, and verifiable session protocol.'
                  )}
                </p>
                <div className="grid grid-cols-1 gap-2">
                  <button
                    type="button"
                    onClick={onRunAct4AmarLab}
                    className="w-full py-2 px-3 rounded-lg bg-[#1D4ED8] dark:bg-[#3B82F6] hover:bg-[#1E40AF] text-white font-semibold flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <Sparkles className="w-4 h-4" />
                    <span>{tr('AMAR Bench: 6-DoF Якобиан и ΔG', 'AMAR Bench: 6-DoF Якобиан ба ΔG', 'AMAR Bench: 6-DoF Jacobian & ΔG')}</span>
                  </button>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={onRunAct4Profile}
                      className="py-2 px-2.5 rounded-lg border border-[#E2E8F0] dark:border-[#262A33] hover:border-[#1D4ED8] font-semibold text-[11px] cursor-pointer"
                    >
                      {tr('Профиль мышления', 'Сэтгэлгээний профайл', 'Cognitive Profile')}
                    </button>
                    <button
                      type="button"
                      onClick={onRunAct4Shiva}
                      className="py-2 px-2.5 rounded-lg border border-[#E2E8F0] dark:border-[#262A33] hover:border-[#1D4ED8] font-semibold text-[11px] cursor-pointer"
                    >
                      {tr('SHIVA 3D Сцена', 'SHIVA 3D Сцен', 'SHIVA 3D Scene')}
                    </button>
                  </div>
                  <div className="grid grid-cols-2 gap-2 pt-1 border-t border-[#E2E8F0] dark:border-[#262A33]">
                    <button
                      type="button"
                      onClick={handleDownloadProtocol}
                      className="py-2 px-2.5 rounded-lg border border-[#E2E8F0] dark:border-[#262A33] hover:border-[#0F172A] dark:hover:border-[#F4F1EA] text-[11px] font-medium flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>{tr('Протокол .md', 'Протокол .md', 'Protocol .md')}</span>
                    </button>
                    <button
                      type="button"
                      onClick={handlePrintProtocol}
                      className="py-2 px-2.5 rounded-lg border border-[#E2E8F0] dark:border-[#262A33] hover:border-[#0F172A] dark:hover:border-[#F4F1EA] text-[11px] font-medium flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <Printer className="w-3.5 h-3.5" />
                      <span>{tr('Печать / PDF', 'Хэвлэх / PDF', 'Print / PDF')}</span>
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
