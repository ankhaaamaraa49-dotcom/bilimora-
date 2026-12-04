import React, { useState, useRef, useEffect } from 'react';
import {
  Send, Volume2, Copy, Check, RefreshCw,
  AlertCircle, BrainCircuit, Download, Mic, FileDown
} from 'lucide-react';
import type { TeacherMode, ChatMessage, UserPlan, ActiveAgentMeta } from '../types.ts';
import { FLAT_700_DISCOVERIES, type FullDiscovery } from '../data/discoveries700.ts';
import { AGENT_DIVISIONS, BILIMORA_AGENTS, AGENT_BY_ID } from '../data/agentsCatalog.ts';
import { ScientificMarkdown } from './ScientificMarkdown.tsx';

interface AiTeacherSectionProps {
  initialPrompt?: string;
  selectedAgentId?: string;
  onSelectAgentId?: (agentId: string) => void;
  selectedModeOverride?: TeacherMode;
  userPlan?: UserPlan;
  requestsRemaining?: number;
  maxRequests?: number;
  onConsumeRequest?: () => boolean;
  onOpenPricing?: () => void;
  onCognitiveUpdated?: () => void;
  onSendToMirror?: (problem: string, attempt: string) => void;
}

const MODES: Array<{ id: TeacherMode; label: string; desc: string }> = [
  { id: 'teacher', label: 'Учитель', desc: 'Объяснение от базовых законов с примером' },
  { id: 'socrates', label: 'Сократ', desc: 'Наводящие вопросы без преждевременного ответа' },
  { id: 'checker', label: 'Рецензент', desc: 'Проверка логики, знаков и размерностей' },
  { id: 'examiner', label: 'Экзаменатор', desc: 'Проверка понимания и выявление пробелов' },
  { id: 'trainer', label: 'Тренер', desc: 'Практика и разбор типовых ошибок' },
  { id: 'researcher', label: 'Учёный', desc: 'Гипотезы, модели и границы применимости' },
  { id: 'reverse', label: 'Обратное обучение', desc: 'Вы объясняете тему Архи, Архи ищет пробелы' },
  { id: 'proof', label: 'Доказательства', desc: 'Формальная логика и поиск контрпримеров' },
  { id: 'architect', label: 'Архитектор', desc: 'Проектирование систем и алгоритмов' },
  { id: 'debater', label: 'Оппонент', desc: 'Критика аргументов и проверка доказательств' },
  { id: 'inventor', label: 'Изобретатель', desc: 'Проработка идей и инженерных решений' },
  { id: 'challenge', label: 'Испытание', desc: 'Нестандартные междисциплинарные задачи' },
];

const QUICK_CHIPS_BY_LANG: Record<'ru' | 'mn' | 'en', Array<{ label: string; query: string }>> = {
  ru: [
    { label: 'Принцип Гейзенберга', query: 'Объясни квантовый принцип неопределённости Гейзенберга с математическим выводом и интуицией' },
    { label: 'Теория относительности', query: 'Специальная теория относительности: почему скорость света абсолютна и как выводится E=mc²' },
    { label: 'CRISPR-Cas9', query: 'Как работает молекулярная система редактирования генома CRISPR-Cas9 по шагам' },
    { label: 'Неравенство Коши', query: 'Сформулируй и строго докажи неравенство Коши-Буняковского-Шварца' },
    { label: 'Алгоритм QuickSort', query: 'Разбери алгоритм QuickSort: доказательство асимптотики O(N log N) и реализация' },
  ],
  mn: [
    { label: 'Сайн уу', query: 'Сайн уу, өнөөдөр ямар сонирхолтой шинжлэх ухааны сэдэв ярилцах вэ?' },
    { label: 'Харьцангуйн онол', query: 'Эйнштейний харьцангуйн тусгай онолын үндсэн зарчим ба E=mc² томьёог тайлбарлаж өгнө үү' },
    { label: 'ДНХ ба генийн код', query: 'ДНХ молекулын бүтэц, генийн мэдээлэл хэрхэн уураг болж хувирдаг вэ?' },
    { label: 'Пифагорын теорем', query: 'Пифагорын теоремын геометрийн болон алгебрын хамгийн гоёмсог баталгаа' },
    { label: 'Квант компьютер', query: 'Квант суперпозиция ба квант орооцолдоон гэж юу вэ?' },
  ],
  en: [
    { label: 'Quantum Mechanics', query: 'Explain the core principles of quantum mechanics from first principles' },
    { label: 'General Relativity', query: 'How does spacetime curvature explain gravitational attraction mathematically?' },
    { label: 'CRISPR Editing', query: 'How does the CRISPR-Cas9 mechanism precisely cut and edit genetic code?' },
    { label: 'Transformers', query: 'Explain the attention mechanism in Transformer neural networks mathematically' },
  ],
};

const FOLLOW_UP_SUGGESTIONS = [
  'Приведи строгое математическое доказательство',
  'Объясни эту концепцию на жизненном примере',
  'Дай сложную олимпиадную задачу по этой теме',
  'В чём заключаются границы применимости этого закона?',
];

const MODE_STARTERS: Partial<Record<TeacherMode, Array<{ label: string; query: string }>>> = {
  socrates: [
    { label: 'Сократ: импульс при ударе', query: 'Задача: шар массой 2 кг летит со скоростью 6 м/с и упруго отскакивает от стены. Задай мне первый наводящий вопрос (без ответа).' },
  ],
  reverse: [
    { label: 'Я объясню 2-й закон Ньютона', query: 'Проверь моё объяснение: второй закон Ньютона означает, что сила равна массе, умноженной на ускорение, и действует всегда, даже для ракет с меняющейся массой.' },
    { label: 'Я объясню градиентный спуск', query: 'Проверь моё объяснение: градиентный спуск всегда находит глобальный минимум любой функции за счёт движения против производной.' },
  ],
  checker: [
    { label: 'Аудит с ошибкой знака', query: 'Проверь моё решение уравнения x² - 5x + 6 = 0: по теореме Виета сумма корней равна -5, а произведение 6, значит корни -2 и -3.' },
  ],
  proof: [
    { label: 'Доказать иррациональность √2', query: 'Проверь моё доказательство иррациональности √2 или задай первый шаг строгого доказательства от противного.' },
  ],
  architect: [
    { label: 'Архитектура кеша и очередей', query: 'Спроектируем отказоустойчивую систему тестирования для 50 000 учеников: с чего начинать декомпозицию и где главные узкие места?' },
  ],
  debater: [
    { label: 'Оспорить: «энтропия — просто хаос»', query: 'Оспорь тезис: «Энтропия — это просто беспорядок, поэтому живые организмы нарушают второе начало термодинамики».' },
  ],
  inventor: [
    { label: 'Идея: рекуперация на спуске', query: 'Оцени инженерную идею с первых принципов: можно ли полностью питать электровелосипед только за счёт рекуперативного торможения в городе?' },
  ],
  challenge: [
    { label: 'Междисциплинарное испытание', query: 'Дай мне 1 нестандартную междисциплинарную задачу на стыке физики и информатики. Не подсказывай решение — жди мою гипотезу!' },
  ],
};

export const AiTeacherSection: React.FC<AiTeacherSectionProps> = ({
  initialPrompt,
  selectedAgentId,
  onSelectAgentId,
  selectedModeOverride,
  requestsRemaining = 500,
  maxRequests = 500,
  onConsumeRequest,
  onCognitiveUpdated,
  onSendToMirror,
}) => {
  const [selectedMode, setSelectedMode] = useState<TeacherMode>(selectedModeOverride || 'teacher');
  const [internalAgentId, setInternalAgentId] = useState<string>(selectedAgentId || 'auto');
  const activeAgentId = selectedAgentId ?? internalAgentId;
  const setActiveAgentId = (id: string) => {
    setInternalAgentId(id);
    onSelectAgentId?.(id);
  };
  const selectedAgentProfile = activeAgentId !== 'auto' ? AGENT_BY_ID[activeAgentId] : undefined;

  const [answerStyle, setAnswerStyle] = useState<'simple' | 'academic' | 'deep'>('academic');
  const [deepReasoning, setDeepReasoning] = useState<boolean>(false);
  const [aiVersion] = useState<'ultra-3.8' | 'pro-3.8' | 'academic-3.5'>('ultra-3.8');
  const [activeLang, setActiveLang] = useState<'ru' | 'mn' | 'en'>('ru');
  const [showAttemptBox, setShowAttemptBox] = useState<boolean>(false);
  const [studentAttempt, setStudentAttempt] = useState<string>('');
  const [isListening, setIsListening] = useState(false);
  const recognitionRef = useRef<any>(null);

  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome',
      role: 'model',
      text: 'Привет! Я Архи, наставник Bilimora. Помогаю разбираться в задачах и науке так, чтобы ты сам понимал суть решения (принцип Human First. AI Second). С чего начнём?',
      timestamp: 'Сейчас',
      mode: 'teacher',
    },
  ]);
  const [inputValue, setInputValue] = useState(initialPrompt || '');
  const [isLoading, setIsLoading] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [isSpeaking, setIsSpeaking] = useState<boolean>(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (initialPrompt) {
      setInputValue(initialPrompt);
    }
  }, [initialPrompt]);

  useEffect(() => {
    if (selectedModeOverride) {
      setSelectedMode(selectedModeOverride);
    }
  }, [selectedModeOverride]);

  useEffect(() => {
    if (selectedAgentId !== undefined) {
      setInternalAgentId(selectedAgentId);
    }
  }, [selectedAgentId]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isLoading]);

  const toggleVoiceInput = () => {
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRecognition) return;

    if (isListening) {
      try {
        recognitionRef.current?.stop();
      } catch {}
      setIsListening(false);
      return;
    }

    try {
      const recognition = new SpeechRecognition();
      recognition.continuous = false;
      recognition.interimResults = true;
      recognition.lang = activeLang === 'mn' ? 'mn-MN' : activeLang === 'en' ? 'en-US' : 'ru-RU';

      recognition.onstart = () => setIsListening(true);
      recognition.onresult = (event: any) => {
        let transcript = '';
        for (let i = event.resultIndex; i < event.results.length; i++) {
          transcript += event.results[i][0].transcript;
        }
        if (transcript) {
          setInputValue((prev) => (prev ? prev + ' ' + transcript : transcript));
        }
      };
      recognition.onerror = () => setIsListening(false);
      recognition.onend = () => setIsListening(false);

      recognitionRef.current = recognition;
      recognition.start();
    } catch {
      setIsListening(false);
    }
  };

  const handleExportFullChat = () => {
    const textContent = [
      '# Диалог с Архи (Bilimora)',
      `*Дата экспорта: ${new Date().toLocaleString('ru-RU')}*`,
      `*Основатель Bilimora: Амаржаргал · Разработчик: Команда Bilimora.*\n`,
      '---',
      ...messages.map((m) => {
        const author = m.role === 'user' ? '### Вы' : '### Архи (ИИ)';
        return `${author} (${m.timestamp})\n\n${m.text}\n\n---`;
      }),
    ].join('\n\n');

    const blob = new Blob([textContent], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `bilimora-chat-${Date.now()}.md`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const generateSmartFallbackAnswer = (text: string): string => {
    const q = text.toLowerCase().trim();
    const lastModelMsg = [...messages].reverse().find((m) => m.role === 'model')?.text?.toLowerCase() || '';
    const lastUserMsg = [...messages].reverse().find((m) => m.role === 'user')?.text?.toLowerCase() || '';

    if (
      q === 'сайн уу' || q === 'сайн уу!' || q === 'сайн байна уу' ||
      q.includes('монголоор ярь') || q.includes('монгол хэл') ||
      q.includes('на монгольском') || q.includes('по-монгольски') || q.includes('speak mongolian')
    ) {
      if (q.includes('монгол') || q.includes('mongol')) {
        return 'Тийм ээ, би монголоор чөлөөтэй ярьж чадна! Танд шинжлэх ухаан, математик, сэтгэлгээний аливаа асуултаар туслахад бэлэн.';
      }
      return 'Сайн байна уу! Би танд шинжлэх ухаан, математик болон сэтгэлгээний аливаа асуултаар туслахад бэлэн байна.';
    }

    if (q === 'это я' || q === 'я амаржаргал' || q.includes('меня зовут амаржаргал') || q === 'би амаржаргал') {
      return 'Здравствуй, Амаржаргал! Готов к разбору задач и фундаментальных принципов. Над какой темой поработаем?';
    }

    if (q === 'почему?' || q === 'почему' || q === 'почему так?') {
      if (lastModelMsg.includes('небо') || lastUserMsg.includes('небо')) {
        return 'Из-за рэлеевского рассеяния: коротковолновый синий свет рассеивается молекулами атмосферы в ~16 раз сильнее красного ($I \\propto 1/\\lambda^4$).';
      }
      return 'Этот процесс определяется фундаментальными законами природы: сохранением энергии, импульса и симметриями пространства-времени.';
    }

    if (q.includes('почему небо голубое') || q.includes('почему небо синее')) {
      return '### Почему небо голубое?\n\n1. **Рэлеевское рассеяние:** Молекулы азота и кислорода рассеивают свет пропорционально $1/\\lambda^4$.\n2. **Короткие волны:** Синий свет ($\\approx 450$ нм) рассеивается примерно в 16 раз интенсивнее красного ($\\approx 700$ нм).\n3. **Восприятие глаза:** Колбочки сетчатки более чувствительны к синей области, чем к фиолетовой.';
    }

    if (q === 'привет' || q === 'привет!' || q === 'здравствуй' || q === 'здравствуйте') {
      return 'Привет! На связи. Готов разобрать любую задачу, научную концепцию или формулу.';
    }

    if (
      q.includes('кто тебя обучил') ||
      q.includes('кто тебя создал') ||
      q.includes('кто автор') ||
      q.includes('кто разработчик') ||
      q === 'кто ты' ||
      q === 'кто ты?'
    ) {
      return 'Я — **Архи**, образовательный ИИ-наставник платформы **Bilimora**. Основатель Bilimora — **Амаржаргал**, разработчик — **команда Bilimora**. Моё назначение — обучать человека думать самостоятельно (философия *HUMAN FIRST. AI SECOND.*).';
    }

    if (q.includes('2x²') || q.includes('x²') || (q.includes('уравнен') && q.includes('реши')) || q.includes('дискриминант')) {
      return `### Решение квадратного уравнения $2x^2 + 5x - 3 = 0$\n\n1. **Дискриминант:**\n$$D = b^2 - 4ac = 5^2 - 4 \\cdot 2 \\cdot (-3) = 49 = 7^2$$\n\n2. **Корни:**\n$$x_{1,2} = \\frac{-5 \\pm 7}{4} \\Rightarrow x_1 = 0.5,\\; x_2 = -3$$`;
    }

    const match = FLAT_700_DISCOVERIES.find((d: FullDiscovery) =>
      d.discovery.toLowerCase().includes(q) ||
      d.who.toLowerCase().includes(q) ||
      (q.length > 4 && d.explanation.toLowerCase().includes(q))
    );

    if (match) {
      return `### ${match.discovery} (${match.year < 0 ? Math.abs(match.year) + ' до н.э.' : match.year} г.)\n\n**Первооткрыватель:** ${match.who}\n\n**Суть:**\n${match.explanation}\n\n**Значение:**\n${match.significance}`;
    }

    return `Не получилось связаться с сервером для ответа на «${text}». Попробуй отправить сообщение ещё раз через пару секунд.`;
  };

  const handleSendMessage = async (textToSend?: string) => {
    const text = (textToSend || inputValue).trim();
    if (!text || isLoading) return;

    if (onConsumeRequest && !onConsumeRequest()) {
      setMessages((prev) => [
        ...prev,
        {
          id: `quota-exceeded-${Date.now()}`,
          role: 'model',
          text: `Дневной лимит запросов (${maxRequests}) исчерпан.`,
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          mode: selectedMode,
        },
      ]);
      return;
    }

    const trimmedAttempt = studentAttempt.trim();
    const userMessage: ChatMessage = {
      id: `user-${Date.now()}`,
      role: 'user',
      text: trimmedAttempt ? `${text}\n\nМоя попытка: ${trimmedAttempt}` : text,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      studentAttempt: trimmedAttempt || undefined,
    };

    setMessages((prev) => [...prev, userMessage]);
    setInputValue('');
    setStudentAttempt('');
    setIsLoading(true);

    try {
      const historyPayload = messages.slice(-10).map((m) => ({
        role: m.role,
        parts: m.text,
      }));

      const token = localStorage.getItem('ai_session_token') || '';
      const email = localStorage.getItem('ai_user_email') || '';

      const controller = new AbortController();
      const abortTimer = setTimeout(() => controller.abort(), 100000);

      const res = await fetch('/api/chat', {
        method: 'POST',
        signal: controller.signal,
        headers: {
          'Content-Type': 'application/json',
          'x-auth-token': token,
          'x-user-email': email,
        },
        body: JSON.stringify({
          message: text,
          mode: selectedMode,
          agentId: activeAgentId,
          history: historyPayload,
          aiVersion,
          answerStyle,
          deepReasoning,
          lang: activeLang,
          studentAttempt: trimmedAttempt || undefined,
        }),
      });
      clearTimeout(abortTimer);

      if (!res.ok) {
        let errData: any = null;
        try {
          errData = await res.json();
        } catch {}

        if (res.status === 429 || errData?.error === 'AI_QUOTA_EXCEEDED') {
          setMessages((prev) => [
            ...prev,
            {
              id: `ai-quota-${Date.now()}`,
              role: 'model',
              text: errData?.message || 'Лимит запросов к ИИ временно исчерпан. Подождите немного и повторите запрос.',
              timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
              mode: selectedMode,
            },
          ]);
          return;
        }

        const fallbackReply = generateSmartFallbackAnswer(text);
        setMessages((prev) => [
          ...prev,
          {
            id: `ai-fb-${Date.now()}`,
            role: 'model',
            text: fallbackReply,
            timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
            mode: selectedMode,
          },
        ]);
        return;
      }

      const data = await res.json();
      const resolvedAgent: ActiveAgentMeta | undefined = data.activeAgent;
      setMessages((prev) => [
        ...prev,
        {
          id: `ai-${Date.now()}`,
          role: 'model',
          text: data.text || 'Ответ сформирован.',
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          mode: selectedMode,
          activeAgent: resolvedAgent,
        },
      ]);
      onCognitiveUpdated?.();
    } catch {
      const fallbackReply = generateSmartFallbackAnswer(text);
      setMessages((prev) => [
        ...prev,
        {
          id: `ai-fb-${Date.now()}`,
          role: 'model',
          text: fallbackReply,
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          mode: selectedMode,
        },
      ]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleCopy = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const handleDownloadNote = (text: string) => {
    const blob = new Blob([text], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `bilimora-note-${Date.now()}.md`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleSpeak = (text: string) => {
    if ('speechSynthesis' in window) {
      if (isSpeaking) {
        window.speechSynthesis.cancel();
        setIsSpeaking(false);
        return;
      }
      window.speechSynthesis.cancel();
      const cleanText = text.replace(/[\u{1F300}-\u{1F9FF}]/gu, '');
      const utterance = new SpeechSynthesisUtterance(cleanText);
      utterance.lang = activeLang === 'mn' ? 'mn-MN' : activeLang === 'en' ? 'en-US' : 'ru-RU';
      utterance.onend = () => setIsSpeaking(false);
      utterance.onerror = () => setIsSpeaking(false);
      setIsSpeaking(true);
      window.speechSynthesis.speak(utterance);
    }
  };

  const clearChat = () => {
    if ('speechSynthesis' in window) window.speechSynthesis.cancel();
    setIsSpeaking(false);
    setMessages([
      {
        id: 'welcome-reset',
        role: 'model',
        text: 'Чат очищен. Спрашивай любую тему или задачу — разберёмся вместе.',
        timestamp: 'Сейчас',
        mode: selectedMode,
      },
    ]);
  };

  return (
    <section
      id="ai-teacher"
      className="py-16 lg:py-24 border-b border-[#DED9CE] dark:border-[#262A33] bg-[#EFECE6]/45 dark:bg-[#0B0C0E]"
    >
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <p className="text-xs font-mono uppercase tracking-[0.16em] text-[#787268] dark:text-[#848077] mb-2">
              04 · Образовательный наставник · Bilimora
            </p>
            <h2 className="font-serif text-3xl sm:text-4xl font-bold text-[#181715] dark:text-[#F4F1EA] tracking-tight">
              ИИ-наставник Архи
            </h2>
            <p className="mt-2 text-base text-[#524E48] dark:text-[#B8B3A8]">
              Живой разбор задач, понятные объяснения и диалог по принципу Human First. AI Second.
            </p>
          </div>

          <div className="text-xs font-mono text-[#787268] dark:text-[#848077] tabular-nums">
            Лимит: <strong className="text-[#181715] dark:text-[#F4F1EA]">{requestsRemaining}</strong> / {maxRequests}
          </div>
        </div>

        {/* Scholarly Console */}
        <div className="rounded-xl border border-[#DED9CE] dark:border-[#262A33] bg-white dark:bg-[#121418] overflow-hidden flex flex-col h-[700px]">
          {/* Console Toolbar */}
          <div className="px-5 py-3.5 border-b border-[#DED9CE] dark:border-[#262A33] bg-[#F9F7F2] dark:bg-[#1A1D23] flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <BrainCircuit className="w-5 h-5 text-[#1D4ED8] dark:text-[#3B82F6] shrink-0" />
              <div>
                <div className="text-sm font-semibold text-[#181715] dark:text-[#F4F1EA]">
                  Архи {selectedAgentProfile ? `· ${selectedAgentProfile.name}` : '· Авто-роутер'}
                </div>
                <div className="text-[11px] font-mono text-[#787268] dark:text-[#848077]">
                  {selectedAgentProfile
                    ? selectedAgentProfile.purpose
                    : 'Центральный интеллект Bilimora · 101 агент'}
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="flex items-center gap-1.5">
                <select
                  aria-label="Выбор AI-агента Bilimora"
                  value={activeAgentId}
                  onChange={(e) => {
                    const nextId = e.target.value;
                    setActiveAgentId(nextId);
                    if (nextId !== 'auto') {
                      const prof = AGENT_BY_ID[nextId];
                      if (prof) setSelectedMode(prof.defaultMode);
                    }
                  }}
                  className="max-w-[210px] px-2.5 py-1.5 rounded-lg border border-[#DED9CE] dark:border-[#262A33] bg-white dark:bg-[#121418] text-xs font-medium text-[#181715] dark:text-[#F4F1EA] focus:outline-none focus:border-[#1D4ED8] dark:focus:border-[#3B82F6] cursor-pointer"
                >
                  <option value="auto">ARCHI · Авто-роутер (101)</option>
                  {AGENT_DIVISIONS.map((div) => (
                    <optgroup key={div.id} label={`${div.code} · ${div.titleRu}`}>
                      {BILIMORA_AGENTS.filter((a) => a.divisionId === div.id).map((agent) => (
                        <option key={agent.id} value={agent.id}>
                          {agent.name} — {agent.purpose}
                        </option>
                      ))}
                    </optgroup>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={() => {
                    document.getElementById('agents-catalog')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                  }}
                  className="px-2.5 py-1.5 rounded-lg border border-[#DED9CE] dark:border-[#262A33] text-[11px] font-mono text-[#1D4ED8] dark:text-[#3B82F6] hover:border-[#1D4ED8] dark:hover:border-[#3B82F6] transition-colors cursor-pointer whitespace-nowrap"
                >
                  Каталог (101) →
                </button>
              </div>
              <div className="flex items-center border border-[#DED9CE] dark:border-[#262A33] rounded-lg p-0.5 bg-white dark:bg-[#121418]">
                {(
                  [
                    { id: 'simple', label: 'Просто' },
                    { id: 'academic', label: 'Академ' },
                    { id: 'deep', label: 'Глубоко' },
                  ] as const
                ).map((lvl) => (
                  <button
                    key={lvl.id}
                    type="button"
                    onClick={() => setAnswerStyle(lvl.id)}
                    className={`px-2.5 py-1 rounded text-[11px] font-medium transition-colors cursor-pointer ${
                      answerStyle === lvl.id
                        ? 'bg-[#1D4ED8] dark:bg-[#3B82F6] text-white'
                        : 'text-[#524E48] dark:text-[#B8B3A8]'
                    }`}
                  >
                    {lvl.label}
                  </button>
                ))}
              </div>

              <div className="flex items-center border border-[#DED9CE] dark:border-[#262A33] rounded-lg p-0.5 bg-white dark:bg-[#121418]">
                {(['ru', 'mn', 'en'] as const).map((code) => (
                  <button
                    key={code}
                    type="button"
                    onClick={() => setActiveLang(code)}
                    className={`px-2.5 py-1 rounded text-[11px] font-mono font-semibold uppercase transition-colors cursor-pointer ${
                      activeLang === code
                        ? 'bg-[#181715] dark:bg-[#F4F1EA] text-white dark:text-[#0B0C0E]'
                        : 'text-[#524E48] dark:text-[#B8B3A8]'
                    }`}
                  >
                    {code}
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={() => setDeepReasoning(!deepReasoning)}
                className={`px-3 py-1.5 rounded-lg border text-xs font-medium transition-colors cursor-pointer ${
                  deepReasoning
                    ? 'bg-[#1D4ED8]/10 dark:bg-[#3B82F6]/15 border-[#1D4ED8] dark:border-[#3B82F6] text-[#1D4ED8] dark:text-[#3B82F6]'
                    : 'border-[#DED9CE] dark:border-[#262A33] text-[#524E48] dark:text-[#B8B3A8]'
                }`}
              >
                Глубокий вывод
              </button>

              <button
                type="button"
                onClick={handleExportFullChat}
                className="px-3 py-1.5 rounded-lg border border-[#DED9CE] dark:border-[#262A33] text-xs font-medium text-[#524E48] dark:text-[#B8B3A8] hover:text-[#181715] dark:hover:text-[#F4F1EA] flex items-center gap-1.5 cursor-pointer"
              >
                <FileDown className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Экспорт</span>
              </button>

              <button
                onClick={clearChat}
                className="px-3 py-1.5 rounded-lg border border-[#DED9CE] dark:border-[#262A33] text-xs font-medium text-[#524E48] dark:text-[#B8B3A8] hover:text-[#181715] dark:hover:text-[#F4F1EA] flex items-center gap-1.5 cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Сбросить</span>
              </button>
            </div>
          </div>

          {/* Segmented Mode Tabs */}
          <div className="px-5 border-b border-[#DED9CE] dark:border-[#262A33] flex items-center gap-4 overflow-x-auto no-scrollbar bg-white dark:bg-[#121418]">
            {MODES.map((mode) => {
              const isCurrent = selectedMode === mode.id;
              return (
                <button
                  key={mode.id}
                  onClick={() => setSelectedMode(mode.id)}
                  title={mode.desc}
                  className={`py-2.5 text-xs font-semibold border-b-2 -mb-px transition-colors cursor-pointer whitespace-nowrap ${
                    isCurrent
                      ? 'border-[#1D4ED8] dark:border-[#3B82F6] text-[#181715] dark:text-[#F4F1EA]'
                      : 'border-transparent text-[#787268] dark:text-[#848077] hover:text-[#181715] dark:hover:text-[#F4F1EA]'
                  }`}
                >
                  {mode.label}
                </button>
              );
            })}
          </div>

          {/* Chat Feed */}
          <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-5 bg-[#F9F7F2]/50 dark:bg-[#0B0C0E]/50">
            {messages.map((msg, mIdx) => (
              <div
                key={msg.id}
                className={`flex gap-3 ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`max-w-[85%] sm:max-w-[78%] rounded-xl p-4 sm:p-5 text-sm leading-relaxed ${
                    msg.role === 'user'
                      ? 'bg-[#1D4ED8] dark:bg-[#3B82F6] text-white'
                      : 'bg-white dark:bg-[#121418] text-[#181715] dark:text-[#F4F1EA] border border-[#DED9CE] dark:border-[#262A33]'
                  }`}
                >
                  {msg.role === 'model' ? (
                    <ScientificMarkdown content={msg.text} />
                  ) : (
                    <div className="whitespace-pre-wrap">{msg.text}</div>
                  )}

                  {msg.role === 'model' && (
                    <div className="mt-4 pt-3 border-t border-[#DED9CE] dark:border-[#262A33] flex flex-wrap items-center justify-between gap-3 text-[11px] text-[#787268] dark:text-[#848077]">
                      <div className="flex flex-wrap items-center gap-2 font-mono">
                        <span>{msg.timestamp}</span>
                        {msg.activeAgent && (
                          <>
                            <span>·</span>
                            <span className="text-[#1D4ED8] dark:text-[#3B82F6]">
                              {msg.activeAgent.routedBy === 'router' ? 'Роутер' : 'Агент'}: {msg.activeAgent.name}
                            </span>
                          </>
                        )}
                      </div>
                      <div className="flex flex-wrap items-center gap-3">
                        {onSendToMirror && mIdx > 0 && (
                          <button
                            type="button"
                            onClick={() => {
                              const prevUser = [...messages]
                                .slice(0, mIdx)
                                .reverse()
                                .find((m) => m.role === 'user');
                              onSendToMirror(
                                prevUser?.text || 'Задача из диалога с Архи',
                                prevUser?.studentAttempt || ''
                              );
                            }}
                            className="hover:text-[#1D4ED8] dark:hover:text-[#3B82F6] cursor-pointer font-medium"
                          >
                            В Cognitive Mirror →
                          </button>
                        )}
                        <button
                          onClick={() => handleSpeak(msg.text)}
                          className="hover:text-[#181715] dark:hover:text-[#F4F1EA] flex items-center gap-1 cursor-pointer"
                        >
                          <Volume2 className="w-3.5 h-3.5" />
                          <span>{isSpeaking ? 'Стоп' : 'Озвучить'}</span>
                        </button>
                        <button
                          onClick={() => handleCopy(msg.text, msg.id)}
                          className="hover:text-[#181715] dark:hover:text-[#F4F1EA] flex items-center gap-1 cursor-pointer"
                        >
                          {copiedId === msg.id ? <Check className="w-3.5 h-3.5 text-[#1D4ED8]" /> : <Copy className="w-3.5 h-3.5" />}
                          <span>{copiedId === msg.id ? 'Скопировано' : 'Копировать'}</span>
                        </button>
                        <button
                          onClick={() => handleDownloadNote(msg.text)}
                          className="hover:text-[#181715] dark:hover:text-[#F4F1EA] flex items-center gap-1 cursor-pointer"
                        >
                          <Download className="w-3.5 h-3.5" />
                          <span>.md</span>
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            ))}

            {isLoading && (
              <div className="flex justify-start animate-fadeIn">
                <div className="bg-white dark:bg-[#121418] border border-[#DED9CE] dark:border-[#262A33] rounded-xl px-4 py-3 text-xs text-[#524E48] dark:text-[#B8B3A8] flex items-center gap-2.5">
                  <RefreshCw className="w-3.5 h-3.5 animate-spin text-[#1D4ED8] dark:text-[#3B82F6]" />
                  <span>Архи анализирует задачу...</span>
                </div>
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>

          {/* Quick Prompt Row (Adaptive per Active Mode + Language) */}
          <div className="px-5 py-2.5 border-t border-[#DED9CE] dark:border-[#262A33] bg-[#F9F7F2] dark:bg-[#1A1D23] overflow-x-auto flex gap-2 no-scrollbar">
            {(MODE_STARTERS[selectedMode] || []).map((starter, sIdx) => (
              <button
                key={`ms-${sIdx}`}
                type="button"
                onClick={() => handleSendMessage(starter.query)}
                className="px-3 py-1 rounded-md bg-[#1D4ED8]/10 dark:bg-[#3B82F6]/15 border border-[#1D4ED8]/40 dark:border-[#3B82F6]/40 text-xs font-semibold text-[#1D4ED8] dark:text-[#3B82F6] hover:bg-[#1D4ED8]/20 transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                {starter.label}
              </button>
            ))}
            {QUICK_CHIPS_BY_LANG[activeLang].map((chip, idx) => (
              <button
                key={idx}
                onClick={() => handleSendMessage(chip.query)}
                className="px-3 py-1 rounded-md bg-white dark:bg-[#121418] border border-[#DED9CE] dark:border-[#262A33] hover:border-[#1D4ED8] dark:hover:border-[#3B82F6] text-xs font-medium text-[#524E48] dark:text-[#B8B3A8] hover:text-[#181715] dark:hover:text-[#F4F1EA] transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                {chip.label}
              </button>
            ))}
            {selectedMode === 'socrates' &&
              FOLLOW_UP_SUGGESTIONS.slice(0, 2).map((s, idx) => (
                <button
                  key={`f-${idx}`}
                  onClick={() => handleSendMessage(s)}
                  className="px-3 py-1 rounded-md bg-white dark:bg-[#121418] border border-[#DED9CE] dark:border-[#262A33] text-xs font-medium text-[#1D4ED8] dark:text-[#3B82F6] transition-colors cursor-pointer whitespace-nowrap shrink-0"
                >
                  {s}
                </button>
              ))}
          </div>

          {/* Input Bar with Human First Protocol */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSendMessage();
            }}
            className="p-4 border-t border-[#DED9CE] dark:border-[#262A33] bg-white dark:bg-[#121418] space-y-2.5"
          >
            {requestsRemaining <= 0 && (
              <div className="px-3 py-2 rounded-lg bg-[#EFECE6] dark:bg-[#1A1D23] text-xs text-[#181715] dark:text-[#F4F1EA] flex items-center gap-2">
                <AlertCircle className="w-4 h-4 text-[#1D4ED8] dark:text-[#3B82F6]" />
                <span>Дневной лимит ({maxRequests}) исчерпан.</span>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setShowAttemptBox((prev) => !prev)}
                  className={`px-2.5 py-1 rounded border text-[11px] font-medium transition-colors cursor-pointer ${
                    showAttemptBox || studentAttempt.trim()
                      ? 'bg-[#1D4ED8]/10 dark:bg-[#3B82F6]/15 border-[#1D4ED8] dark:border-[#3B82F6] text-[#1D4ED8] dark:text-[#3B82F6]'
                      : 'border-[#DED9CE] dark:border-[#262A33] text-[#524E48] dark:text-[#B8B3A8] hover:text-[#181715] dark:hover:text-[#F4F1EA]'
                  }`}
                >
                  {showAttemptBox ? 'Скрыть мою попытку' : '+ Добавить свою попытку (Human First)'}
                </button>
                <span className="text-[11px] text-[#787268] dark:text-[#848077] hidden sm:inline">
                  {MODES.find((m) => m.id === selectedMode)?.desc}
                </span>
              </div>
              {onSendToMirror && inputValue.trim() && studentAttempt.trim() && (
                <button
                  type="button"
                  onClick={() => onSendToMirror(inputValue.trim(), studentAttempt.trim())}
                  className="text-[11px] font-medium text-[#1D4ED8] dark:text-[#3B82F6] hover:underline cursor-pointer"
                >
                  Разобрать ход мысли в Cognitive Mirror →
                </button>
              )}
            </div>

            {showAttemptBox && (
              <textarea
                value={studentAttempt}
                onChange={(e) => setStudentAttempt(e.target.value)}
                rows={2}
                placeholder="Опишите вашу гипотезу, выбранный закон или первые шаги решения — Архи проверит именно их..."
                className="w-full bg-[#EFECE6]/70 dark:bg-[#1A1D23] border border-[#DED9CE] dark:border-[#262A33] rounded-lg px-4 py-2 text-xs text-[#181715] dark:text-[#F4F1EA] placeholder-[#787268] dark:placeholder-[#848077] focus:outline-none focus:border-[#1D4ED8] dark:focus:border-[#3B82F6] resize-none"
              />
            )}

            <div className="flex gap-2 items-end">
              <textarea
                value={inputValue}
                onChange={(e) => setInputValue(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    handleSendMessage();
                  }
                }}
                rows={2}
                placeholder={
                  selectedMode === 'reverse'
                    ? 'Объясните тему своими словами так, как будто обучаете Архи...'
                    : activeLang === 'mn'
                    ? 'Архиас асуух асуултаа бичнэ үү...'
                    : activeLang === 'en'
                    ? 'Ask Archie about science, mathematics, or problem solving...'
                    : 'Задайте вопрос, введите формулу или условие задачи (Enter — отправить)...'
                }
                className="flex-1 bg-[#F9F7F2] dark:bg-[#0B0C0E] border border-[#DED9CE] dark:border-[#262A33] rounded-lg px-4 py-2.5 text-sm text-[#181715] dark:text-[#F4F1EA] placeholder-[#787268] dark:placeholder-[#848077] focus:outline-none focus:border-[#1D4ED8] dark:focus:border-[#3B82F6] resize-none max-h-32"
              />
              <button
                type="button"
                onClick={toggleVoiceInput}
                className={`p-3 rounded-lg border transition-colors cursor-pointer shrink-0 ${
                  isListening
                    ? 'bg-red-600 text-white border-red-600'
                    : 'border-[#DED9CE] dark:border-[#262A33] text-[#524E48] dark:text-[#B8B3A8] hover:text-[#181715] dark:hover:text-[#F4F1EA]'
                }`}
                title="Голосовой ввод"
              >
                <Mic className="w-4 h-4" />
              </button>
              <button
                type="submit"
                disabled={!inputValue.trim() || isLoading}
                className="px-5 py-3 rounded-lg bg-[#1D4ED8] dark:bg-[#3B82F6] hover:bg-[#1E40AF] dark:hover:bg-[#2563EB] disabled:opacity-40 text-white text-sm font-semibold transition-colors cursor-pointer flex items-center gap-2 shrink-0"
              >
                <span className="hidden sm:inline">Отправить</span>
                <Send className="w-4 h-4" />
              </button>
            </div>
          </form>
        </div>
      </div>
    </section>
  );
};
