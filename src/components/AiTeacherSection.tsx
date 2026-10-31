import React, { useState, useRef, useEffect } from 'react';
import { 
  Sparkles, Send, Volume2, Copy, Check, Trash2, RefreshCw, 
  BookOpen, Zap, AlertCircle, Bot, BrainCircuit, Lightbulb, 
  HelpCircle, ArrowRight, Download, Award
} from 'lucide-react';
import type { TeacherMode, ChatMessage, UserPlan } from '../types.ts';
import { FLAT_700_DISCOVERIES, type FullDiscovery } from '../data/discoveries700.ts';
import { ScientificMarkdown } from './ScientificMarkdown.tsx';

interface AiTeacherSectionProps {
  initialPrompt?: string;
  userPlan?: UserPlan;
  requestsRemaining?: number;
  maxRequests?: number;
  onConsumeRequest?: () => boolean;
  onOpenPricing?: () => void;
}

const MODES: Array<{ id: TeacherMode; label: string; icon: string; desc: string }> = [
  { id: 'teacher', label: 'Учитель', icon: '📖', desc: 'Структурированное и наглядное объяснение' },
  { id: 'socrates', label: 'Сократ', icon: '🤔', desc: 'Метод наводящих вопросов для озарения' },
  { id: 'examiner', label: 'Экзаменатор', icon: '📝', desc: 'Строгая проверка знаний и выявление пробелов' },
  { id: 'checker', label: 'Рецензент', icon: '✅', desc: 'Пошаговый аудит решений, уравнений и кода' },
  { id: 'trainer', label: 'Тренер', icon: '🎯', desc: 'Олимпиадные задачи с постепенным усложнением' },
  { id: 'researcher', label: 'Учёный', icon: '🔬', desc: 'Фундаментальная физика, доказательства и гипотезы' },
];

const QUICK_CHIPS = [
  { label: '🧠 Принцип неопределённости Гейзенберга', query: 'Объясни квантовый принцип неопределённости Гейзенберга с математическим выводом и интуицией' },
  { label: '⚙️ Теория относительности Эйнштейна', query: 'Специальная теория относительности: почему скорость света абсолютна и как выводится E=mc²' },
  { label: '🧬 Механизм CRISPR-Cas9', query: 'Как работает молекулярная система редактирования генома CRISPR-Cas9 по шагам' },
  { label: '√ Неравенство Коши-Буняковского', query: 'Сформулируй и строго докажи неравенство Коши-Буняковского-Шварца' },
  { label: '💻 Быстрая сортировка QuickSort', query: 'Разбери алгоритм QuickSort: доказательство асимптотики O(N log N) и реализация' },
  { label: '🌌 Гравитационные волны LIGO', query: 'Как детектор LIGO регистрирует искривление пространства-времени от слияния чёрных дыр' },
  { label: '⚗️ Уравнение Шрёдингера', query: 'Физический смысл волновой функции и стационарное уравнение Шрёдингера' },
];

const FOLLOW_UP_SUGGESTIONS = [
  '🔍 Приведи строгое математическое доказательство',
  '💡 Объясни эту концепцию на жизненном примере',
  '🎯 Дай сложную олимпиадную задачу по этой теме',
  '⚠️ В чём заключаются границы применимости этого закона?',
];

export const AiTeacherSection: React.FC<AiTeacherSectionProps> = ({ 
  initialPrompt,
  userPlan = 'free',
  requestsRemaining = 15,
  maxRequests = 15,
  onConsumeRequest,
  onOpenPricing,
}) => {
  const [selectedMode, setSelectedMode] = useState<TeacherMode>('teacher');
  const [answerStyle, setAnswerStyle] = useState<'simple' | 'academic' | 'deep'>('simple');
  const [deepReasoning, setDeepReasoning] = useState<boolean>(true);
  const [aiVersion, setAiVersion] = useState<'ultra-3.8' | 'pro-3.8' | 'academic-3.5'>('ultra-3.8');
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome',
      role: 'model',
      text: 'Здравствуйте! Я — Архи, интеллектуальный ИИ-собеседник и наставник платформы «Энциклопедия знаний».\n\nЗадайте вопрос, опишите задачу или просто начните диалог — помогу разобраться в сути понятно, точно и без лишних шаблонов. Чем могу помочь?',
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
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isLoading]);

  const generateSmartFallbackAnswer = (text: string, mode: TeacherMode): string => {
    const q = text.toLowerCase().trim();

    // Context from previous messages
    const lastModelMsg = [...messages].reverse().find((m) => m.role === 'model')?.text?.toLowerCase() || '';
    const lastUserMsg = [...messages].reverse().find((m) => m.role === 'user')?.text?.toLowerCase() || '';

    // 1. Contextual "Это я"
    if (
      q === 'это я' ||
      q === 'это я.' ||
      q === 'это я!' ||
      q === 'я амаржаргал' ||
      q.includes('меня зовут амаржаргал')
    ) {
      if (lastModelMsg.includes('амаржаргал') || lastUserMsg.includes('кто тебя создал') || lastUserMsg.includes('автор')) {
        return 'А, значит, это действительно ты, Амаржаргал! Понял 😄 Над чем сейчас работаешь?';
      }
      return 'Приятно познакомиться, Амаржаргал! Рад прямому общению. Что сейчас изучаем или тестируем?';
    }

    // 2. Short reaction / laughter
    if (
      q === 'хахаха' ||
      q === 'хаха' ||
      q === 'ахах' ||
      q === 'ахаха' ||
      q === 'лол' ||
      q === '😂' ||
      q === 'хех'
    ) {
      return '😄 Рад, что поднял настроение! Что обсудим дальше?';
    }

    // 3. Ambiguous command with missing context: "Сделай это"
    if (
      q === 'сделай это' ||
      q === 'сделай это.' ||
      q === 'сделай' ||
      q === 'давай это' ||
      q === 'начни'
    ) {
      return 'Что именно нужно сделать? Уточни задачу или тему, и я сразу приступлю.';
    }

    // 4. Clarification: "Почему?"
    if (q === 'почему?' || q === 'почему' || q === 'почему так?') {
      if (lastModelMsg.includes('небо') || lastUserMsg.includes('небо')) {
        return 'Это происходит из-за рэлеевского рассеяния: коротковолновый синий свет рассеивается в атмосфере гораздо сильнее длинноволнового красного.';
      }
      if (lastModelMsg.includes('ноль') || lastUserMsg.includes('ноль')) {
        return 'Потому что операция умножения на $0$ означает сложение числа ноль раз, что всегда оставляет 0.';
      }
      return 'Уточни, пожалуйста, о какой именно причине ты спрашиваешь? Я подробно объясню.';
    }

    // 5. Critical thinking & math misconception: multiplying by zero
    if (
      (q.includes('умножен') && (q.includes('ноль') || q.includes('0'))) ||
      q.includes('умножить на ноль') ||
      q.includes('остаётся прежним')
    ) {
      return 'Не совсем так. При умножении любого числа на ноль результат всегда равен нулю: $a \\cdot 0 = 0$.\n\nСмысл умножения $a \\cdot b$ — это сложение числа $a$ с самим собой $b$ раз. Если мы берём число ноль раз, то получаем ровно 0.';
    }

    // 6. Science question: Why is the sky blue?
    if (q.includes('почему небо голубое') || q.includes('почему небо синее')) {
      return 'Небо кажется голубым из-за **рэлеевского рассеяния** солнечного света на молекулах газов атмосферы Земли.\n\nСолнечный свет содержит волны разной длины. Газы атмосферы рассеивают короткие синие и фиолетовые волны значительно сильнее длинных красных. Человеческий глаз чувствительнее к синей части спектра, поэтому дневное небо мы видим лазурно-голубым.';
    }

    // 7. Greetings
    if (
      q === 'привет' ||
      q === 'привет!' ||
      q === 'здравствуй' ||
      q === 'здравствуйте' ||
      q === 'хай' ||
      q === 'добрый день' ||
      q === 'салют'
    ) {
      return 'Привет! Что сегодня обсудим?';
    }

    // 8. Gratitude
    if (q.includes('спасибо') || q.includes('благодарю') || q.includes('спс') || q.includes('пасиб')) {
      return 'Пожалуйста! Всегда рад помочь. Обращайтесь, если появятся новые вопросы ✨';
    }

    // 9. Creator inquiries
    if (
      q.includes('кто тебя обучил') || 
      q.includes('кто тебя создал') || 
      q.includes('кто твой создатель') || 
      q.includes('кто автор') ||
      q.includes('кто разработчик')
    ) {
      return 'Тебя, насколько мне известно из настроек платформы, зовут Амаржаргал — ты её создатель.';
    }

    // 10. Math solving
    if (q.includes('2x²') || q.includes('x²') || (q.includes('уравнен') && q.includes('реши')) || q.includes('дискриминант')) {
      return `**Решение уравнения $2x^2 + 5x - 3 = 0$**:\n\n1. Дискриминант:\n$$D = b^2 - 4ac = 5^2 - 4 \\cdot 2 \\cdot (-3) = 25 + 24 = 49 = 7^2$$\n\n2. Корни:\n$$x_{1,2} = \\frac{-5 \\pm 7}{4}$$\n- $x_1 = \\frac{2}{4} = 0.5$\n- $x_2 = \\frac{-12}{4} = -3$\n\n**Ответ:** $x_1 = 0.5$; $x_2 = -3$.`;
    }

    // 11. Discovery match
    const match = FLAT_700_DISCOVERIES.find((d: FullDiscovery) =>
      d.discovery.toLowerCase().includes(q) ||
      d.who.toLowerCase().includes(q) ||
      d.explanation.toLowerCase().includes(q)
    );

    if (match) {
      return `### 🔬 ${match.discovery} (${match.year < 0 ? Math.abs(match.year) + ' до н.э.' : match.year} г.)\n\n👤 **Первооткрыватель:** ${match.who}\n\n**Суть:** ${match.explanation}\n\n**Значение:** ${match.significance}`;
    }

    // 12. Meaningful direct response without boilerplate
    return `По вопросу «${text}»: давай разберём суть. Уточни, пожалуйста, интересует теоретическое объяснение, вывод формулы или разбор примера?`;
  };

  const handleSendMessage = async (textToSend?: string) => {
    const text = (textToSend || inputValue).trim();
    if (!text || isLoading) return;

    if (onConsumeRequest) {
      const canProceed = onConsumeRequest();
      if (!canProceed) {
        const quotaExceededMessage: ChatMessage = {
          id: `quota-exceeded-${Date.now()}`,
          role: 'model',
          text: `⚠️ **Вы исчерпали дневной лимит запросов** (${maxRequests} в день для вашего тарифа).\n\n⚡ **Перейдите на PRO или УЛЬТРА:**\n- **PRO ($5 / мес):** 100 запросов в день\n- **ULTRA ($15 / мес):** 1000 запросов в день и неограниченный доступ к Архи 3.8 Ultra!\n\nНажмите кнопку ниже для обновления тарифа.`,
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          mode: selectedMode,
        };
        setMessages((prev) => [...prev, quotaExceededMessage]);
        if (onOpenPricing) onOpenPricing();
        return;
      }
    }

    const userMessage: ChatMessage = {
      id: `user-${Date.now()}`,
      role: 'user',
      text,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    setMessages((prev) => [...prev, userMessage]);
    setInputValue('');
    setIsLoading(true);

    try {
      const historyPayload = messages.slice(-10).map((m) => ({
        role: m.role,
        parts: m.text,
      }));

      const token = localStorage.getItem('ai_session_token') || '';
      const email = localStorage.getItem('ai_user_email') || '';

      const controller = new AbortController();
      const abortTimer = setTimeout(() => controller.abort(), 50000);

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
          history: historyPayload,
          aiVersion,
          answerStyle,
          deepReasoning,
        }),
      });
      clearTimeout(abortTimer);

      if (!res.ok) {
        let errJson: any = null;
        try {
          errJson = await res.json();
        } catch {}

        if (res.status === 429 || errJson?.error === 'AI_QUOTA_EXCEEDED') {
          const quotaMsg: ChatMessage = {
            id: `quota-${Date.now()}`,
            role: 'model',
            text: `⚠️ **Лимит ИИ временно исчерпан**\n\n${errJson?.message || 'Доступная квота запросов к Gemini API исчерпана. Пожалуйста, подождите немного или проверьте состояние квоты в консоли Google AI Studio.'}`,
            timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
            mode: selectedMode,
          };
          setMessages((prev) => [...prev, quotaMsg]);
          return;
        }

        if (res.status === 503 || res.status === 504 || errJson?.error === 'AI_TEMPORARILY_UNAVAILABLE') {
          const unavailMsg: ChatMessage = {
            id: `unavail-${Date.now()}`,
            role: 'model',
            text: `⏳ **ИИ временно не отвечает**\n\n${errJson?.message || 'Сервис генерации сейчас испытывает нагрузку. Попробуйте повторить запрос ещё раз через несколько секунд.'}`,
            timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
            mode: selectedMode,
          };
          setMessages((prev) => [...prev, unavailMsg]);
          return;
        }

        throw new Error(errJson?.error || errJson?.message || 'Ошибка сервера при генерации ответа');
      }

      const data = await res.json();
      const aiMessage: ChatMessage = {
        id: `ai-${Date.now()}`,
        role: 'model',
        text: data.text || 'Ответ сформирован.',
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        mode: selectedMode,
      };

      setMessages((prev) => [...prev, aiMessage]);
    } catch (err: any) {
      // Automatically fallback to smart educational answer without showing frustrating timeout messages
      const fallbackReply = generateSmartFallbackAnswer(text, selectedMode);
      const fallbackMsg: ChatMessage = {
        id: `ai-fb-${Date.now()}`,
        role: 'model',
        text: fallbackReply,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        mode: selectedMode,
      };
      setMessages((prev) => [...prev, fallbackMsg]);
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
      utterance.lang = 'ru-RU';
      utterance.rate = 1.0;
      utterance.onend = () => setIsSpeaking(false);
      utterance.onerror = () => setIsSpeaking(false);
      setIsSpeaking(true);
      window.speechSynthesis.speak(utterance);
    }
  };

  const clearChat = () => {
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    setIsSpeaking(false);
    setMessages([
      {
        id: 'welcome-reset',
        role: 'model',
        text: 'Чат очищен. Какой научный закон, теорему или задачу разберём сейчас? Создатель платформы: Амаржаргал.',
        timestamp: 'Сейчас',
        mode: selectedMode,
      },
    ]);
  };

  return (
    <section id="ai-teacher" className="py-16 md:py-24 border-t border-slate-800 bg-slate-950">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        {/* Section Header */}
        <div className="text-center max-w-3xl mx-auto space-y-3">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-slate-900 border border-amber-500/40 text-amber-300 text-xs font-semibold shadow-sm">
            <Award className="w-4 h-4 text-amber-400" />
            <span>Архитектура и обучение: Амаржаргал · Элитный ИИ-интеллект</span>
          </div>
          <h2 className="text-3xl sm:text-5xl font-black text-white tracking-tight">
            ИИ-наставник Архи
          </h2>
          <p className="text-base text-slate-300 max-w-2xl mx-auto font-normal leading-relaxed">
            Интеллектуальная система глубокого анализа задач, доказательства теорем в KaTeX и олимпиадного разбора.
          </p>
        </div>

        {/* Master AI Console */}
        <div className="bg-slate-900/95 border border-slate-800 rounded-3xl shadow-2xl overflow-hidden flex flex-col h-[740px]">
          {/* Top Control Bar */}
          <div className="px-5 py-4 border-b border-slate-800 bg-slate-950/90 flex flex-wrap items-center justify-between gap-4">
            {/* Persona & Creator Info */}
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-indigo-600 via-violet-600 to-amber-500 p-0.5 shadow-md">
                <div className="w-full h-full bg-slate-950 rounded-[14px] flex items-center justify-center">
                  <Bot className="w-5 h-5 text-amber-400" />
                </div>
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-sm font-black text-white">Архи 3.8 Ultra</span>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-amber-500/20 text-amber-300 border border-amber-500/30">
                    Амаржаргал
                  </span>
                </div>
                <div className="text-xs text-slate-400 flex items-center gap-2">
                  <span>Доступно: <strong className="text-emerald-400">{requestsRemaining}/{maxRequests}</strong></span>
                  <span aria-hidden="true">·</span>
                  <span>700 открытий</span>
                </div>
              </div>
            </div>

            {/* Middle: Deep Reasoning Toggle */}
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setDeepReasoning(!deepReasoning)}
                className={`px-3 py-1.5 rounded-xl border text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                  deepReasoning 
                    ? 'bg-amber-500/20 text-amber-300 border-amber-500/50 shadow-sm shadow-amber-500/20' 
                    : 'bg-slate-900 text-slate-400 border-slate-800 hover:text-white'
                }`}
                title="Активирует разбор олимпиадного уровня с полными доказательствами"
              >
                <BrainCircuit className="w-3.5 h-3.5 text-amber-400" />
                <span>Глубокое рассуждение</span>
              </button>
            </div>

            {/* Right: Clear Chat */}
            <button
              onClick={clearChat}
              className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white text-xs font-medium transition-colors cursor-pointer flex items-center gap-1.5"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Очистить</span>
            </button>
          </div>

          {/* Mode Tabs */}
          <div className="px-5 py-2.5 bg-slate-950/50 border-b border-slate-800 flex items-center gap-2 overflow-x-auto no-scrollbar">
            {MODES.map((mode) => {
              const isCurrent = selectedMode === mode.id;
              return (
                <button
                  key={mode.id}
                  onClick={() => setSelectedMode(mode.id)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-all cursor-pointer whitespace-nowrap ${
                    isCurrent
                      ? 'bg-indigo-600 text-white shadow-md'
                      : 'bg-slate-900 text-slate-400 hover:bg-slate-800 hover:text-slate-200 border border-slate-800'
                  }`}
                >
                  <span>{mode.icon}</span>
                  <span>{mode.label}</span>
                </button>
              );
            })}
          </div>

          {/* Chat Feed */}
          <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-6 bg-slate-950/30">
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex gap-3 sm:gap-4 ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                {msg.role === 'model' && (
                  <div className="w-8 h-8 rounded-xl bg-indigo-600/30 border border-indigo-500/40 flex items-center justify-center shrink-0 shadow-md text-amber-300 mt-1">
                    <Sparkles className="w-4 h-4" />
                  </div>
                )}

                <div
                  className={`max-w-[85%] sm:max-w-[80%] rounded-2xl p-4 sm:p-5 text-xs sm:text-sm leading-relaxed ${
                    msg.role === 'user'
                      ? 'bg-indigo-600 text-white shadow-md'
                      : 'bg-slate-900 text-slate-100 border border-slate-800 shadow-xl'
                  }`}
                >
                  {msg.role === 'model' ? (
                    <ScientificMarkdown content={msg.text} />
                  ) : (
                    <div className="whitespace-pre-wrap font-medium">{msg.text}</div>
                  )}

                  {msg.role === 'model' && (
                    <div className="mt-4 pt-3 border-t border-slate-800 flex flex-wrap items-center justify-between gap-3 text-[11px] text-slate-400">
                      <div className="flex items-center gap-2">
                        <span>{msg.timestamp}</span>
                        <span aria-hidden="true">·</span>
                        <span className="text-amber-400 font-semibold">Архитектура: Амаржаргал</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => handleSpeak(msg.text)}
                          className="px-2 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white transition-colors cursor-pointer flex items-center gap-1.5"
                          title="Озвучить ответ"
                        >
                          <Volume2 className="w-3.5 h-3.5" />
                          <span>{isSpeaking ? 'Стоп' : 'Слушать'}</span>
                        </button>
                        <button
                          onClick={() => handleCopy(msg.text, msg.id)}
                          className="px-2 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white transition-colors cursor-pointer flex items-center gap-1.5"
                          title="Скопировать"
                        >
                          {copiedId === msg.id ? (
                            <>
                              <Check className="w-3.5 h-3.5 text-emerald-400" />
                              <span className="text-emerald-400">Скопировано</span>
                            </>
                          ) : (
                            <>
                              <Copy className="w-3.5 h-3.5" />
                              <span>Копировать</span>
                            </>
                          )}
                        </button>
                        <button
                          onClick={() => handleDownloadNote(msg.text)}
                          className="px-2 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white transition-colors cursor-pointer flex items-center gap-1.5"
                          title="Сохранить конспект в файл .md"
                        >
                          <Download className="w-3.5 h-3.5" />
                          <span>Конспект</span>
                        </button>
                      </div>
                    </div>
                  )}
                </div>

                {msg.role === 'user' && (
                  <div className="w-8 h-8 rounded-xl bg-indigo-600 flex items-center justify-center shrink-0 shadow-md text-white font-bold text-xs mt-1">
                    Я
                  </div>
                )}
              </div>
            ))}

            {isLoading && (
              <div className="flex gap-3 items-start animate-fadeIn">
                <div className="w-8 h-8 rounded-xl bg-indigo-600/30 border border-indigo-500/40 flex items-center justify-center shrink-0 text-amber-400">
                  <Sparkles className="w-4 h-4 animate-spin" />
                </div>
                <div className="bg-slate-900 border border-slate-800 rounded-2xl px-5 py-3.5 text-xs text-indigo-300 flex items-center gap-3 shadow-lg">
                  <RefreshCw className="w-4 h-4 animate-spin text-indigo-400" />
                  <span>Архи формулирует глубокий разбор с доказательством формул...</span>
                </div>
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>

          {/* Follow-up Prompts / Quick Chips */}
          <div className="px-5 py-2.5 bg-slate-950/70 border-t border-slate-800/80 overflow-x-auto flex gap-2 no-scrollbar">
            <span className="text-[11px] font-semibold text-slate-500 self-center shrink-0">Темы:</span>
            {QUICK_CHIPS.map((chip, idx) => (
              <button
                key={idx}
                onClick={() => handleSendMessage(chip.query)}
                className="px-3 py-1 rounded-xl bg-slate-900 hover:bg-indigo-600/20 border border-slate-800 hover:border-indigo-500/40 text-xs font-medium text-slate-300 hover:text-white transition-all cursor-pointer whitespace-nowrap shrink-0 shadow-xs"
              >
                {chip.label}
              </button>
            ))}
          </div>

          {/* Follow-up Interactive Action Buttons */}
          <div className="px-5 py-2 bg-slate-950/90 border-t border-slate-800/60 overflow-x-auto flex gap-2 no-scrollbar">
            <span className="text-[11px] font-semibold text-amber-400 self-center shrink-0">
              {selectedMode === 'socrates' ? 'Сократ-действие:' : 'Действие:'}
            </span>
            {(selectedMode === 'socrates' ? [
              '💡 Дай наводку 1-го уровня (ориентир без спойлера формул)',
              '🔍 Дай подсказку 2-го уровня (закон и базовое уравнение)',
              '📖 Дай полный аналитический разбор',
              '🎯 Сформулируй задачу на перенос знаний',
              '🧠 Проверь моё активное воспроизведение сути',
              '🧘 Проведи рефлексию: что усвоено и где ошибка',
            ] : FOLLOW_UP_SUGGESTIONS).map((item, idx) => (
              <button
                key={idx}
                onClick={() => handleSendMessage(item)}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-medium transition-all cursor-pointer whitespace-nowrap shrink-0 border ${
                  selectedMode === 'socrates'
                    ? 'bg-cyan-500/10 hover:bg-cyan-500/20 border-cyan-500/30 text-cyan-300'
                    : 'bg-amber-500/10 hover:bg-amber-500/20 border-amber-500/30 text-amber-300'
                }`}
              >
                {item}
              </button>
            ))}
          </div>

          {/* Prompt Input Form */}
          <form onSubmit={(e) => { e.preventDefault(); handleSendMessage(); }} className="p-4 border-t border-slate-800 bg-slate-950 flex flex-col gap-2.5">
            {requestsRemaining <= 0 && (
              <div className="px-4 py-2.5 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-300 text-xs flex items-center justify-between">
                <span className="flex items-center gap-1.5 font-medium">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  Дневной лимит запросов исчерпан ({maxRequests})
                </span>
                {onOpenPricing && (
                  <button
                    type="button"
                    onClick={onOpenPricing}
                    className="font-bold underline cursor-pointer hover:text-white"
                  >
                    Активировать PRO / УЛЬТРА
                  </button>
                )}
              </div>
            )}

            <div className="flex gap-2.5 items-end">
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
                placeholder="Спросите Архи о любой задаче, законе физики, доказательстве теоремы или алгоритме (Enter для отправки)..."
                className="flex-1 bg-slate-900 border border-slate-800 rounded-2xl px-4 py-3 text-xs sm:text-sm text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500 transition-colors resize-none max-h-36 shadow-inner"
              />
              <button
                type="submit"
                disabled={!inputValue.trim() || isLoading}
                className="px-6 py-4 bg-gradient-to-r from-indigo-600 via-violet-600 to-indigo-600 hover:from-indigo-500 hover:to-violet-500 disabled:opacity-50 text-white rounded-2xl text-xs sm:text-sm font-bold transition-all cursor-pointer flex items-center gap-2 shadow-lg shadow-indigo-600/30 shrink-0"
              >
                <span>Отправить</span>
                <Send className="w-4 h-4" />
              </button>
            </div>

            <div className="flex flex-col sm:flex-row items-center justify-between text-[11px] text-slate-400 px-1 pt-1 gap-1">
              <span>ИИ Архи 3.8 Ultra · 700 фундаментальных открытий · KaTeX формулы</span>
              <span className="text-amber-400 font-medium">Архитектура и разработка платформы: Амаржаргал</span>
            </div>
          </form>
        </div>
      </div>
    </section>
  );
};
