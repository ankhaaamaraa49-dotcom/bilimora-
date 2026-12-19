import React, { useState, useRef, useEffect } from 'react';
import {
  Send, Volume2, VolumeX, Copy, Check, RefreshCw,
  AlertCircle, BrainCircuit, Download, Mic, FileDown,
  Globe, Palette, Loader2, X, Layers, FlaskConical, Code2
} from 'lucide-react';
import type { TeacherMode, ChatMessage, UserPlan, ActiveAgentMeta } from '../types.ts';
import { FLAT_700_DISCOVERIES, type FullDiscovery } from '../data/discoveries700.ts';
import { SUBJECTS, TOTAL_LESSONS_COUNT } from '../data/subjects.ts';
import { KNOWLEDGE_GRAPH_NODES } from '../data/knowledgeGraphData.ts';
import { AGENT_DIVISIONS, BILIMORA_AGENTS, AGENT_BY_ID } from '../data/agentsCatalog.ts';
import { ScientificMarkdown } from './ScientificMarkdown.tsx';
import { getVolatileSessionToken, notifyAuthRequired } from '../services/apiClient.ts';
import { buildChatPdfDocument, downloadStructuredPdf } from '../utils/pdfExport.ts';

interface AiTeacherSectionProps {
  initialPrompt?: string;
  presetToken?: number;
  presetAttempt?: string;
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
    { label: 'Отладка / Алгоритм', query: '[CODE_TASK:algorithm,lang=typescript] Спроектируй и реализуй быстрый LRU-кеш с TTL ($O(1)$ get/put) на TypeScript, разбери инварианты, граничные случаи и добавь 4 unit-теста.' },
    { label: 'Лаб по физике', query: '[SCIENCE_LAB:domain=physics,kind=both] Построй теорию и интерактивную лабораторию по физике: заряженная частица в скрещённых электрическом и магнитном полях (сила Лоренца, РК4, циклотронный радиус, контроль сохранения энергии и CSV-экспорт)' },
    { label: 'Лаб по химии', query: '[SCIENCE_LAB:domain=chemistry,kind=both] Построй теорию и интерактивную лабораторию по химии: кислотно-основное титрование и буферные растворы (уравнение Гендерсона–Хассельбаха, кривая pH, смена цвета индикатора в колбе и экспорт замеров)' },
    { label: 'Лаб по математике', query: '[SCIENCE_LAB:domain=math,kind=both] Построй теорию и интерактивную лабораторию по математике: ряды Фурье, эпициклы и явление Гиббса с живым спектром гармоник и ошибкой аппроксимации' },
    { label: 'Масштабный проект', query: 'Спроектируй и напиши полноценный многофайловый веб-проект: интерактивная канбан-доска и аналитика задач (index.html, styles.css, src/store.js, src/app.js) с фильтрами, приоритетами, тёмной темой и сохранением в localStorage' },
    { label: 'Сделать сайт', query: 'Напиши современный адаптивный сайт-портфолио для разработчика с тёмной темой, проектами, анимациями и формой обратной связи' },
    { label: 'Нарисовать', query: 'Нарисуй футуристическую космическую обсерваторию под звёздным небом и северным сиянием' },
  ],
  mn: [
    { label: 'Алгоритм / Код', query: '[CODE_TASK:algorithm,lang=typescript] TypeScript дээр $O(1)$ хугацааны LRU cache (TTL-тэй) бичиж, инвариант болон 4 unit-тест хавсаргана уу.' },
    { label: 'Физикийн лаб', query: '[SCIENCE_LAB:domain=physics,kind=both] Физикийн интерактив лаборатори ба онол бүтээнэ үү: гармоник болон унтралттай хэлбэлзэл, фазын хөрөг, РК4 тоон шийд' },
    { label: 'Химийн лаб', query: '[SCIENCE_LAB:domain=chemistry,kind=both] Химийн интерактив лаборатори ба онол бүтээнэ үү: хүчил-шүлтийн титрлэлт ба pH муруй' },
    { label: 'Математикийн лаб', query: '[SCIENCE_LAB:domain=math,kind=both] Математикийн интерактив лаборатори ба онол бүтээнэ үү: Фурьегийн цуваа ба гармоник спектр' },
    { label: 'Том төсөл', query: 'Олон файлтай бүрэн вэб төсөл бичнэ үү (index.html, styles.css, src/app.js): даалгавар болон аналитикийн интерактив самбар' },
    { label: 'Вэбсайт хийх', query: 'Сайн дизайнтай орчин үеийн танилцуулга вэбсайт HTML/CSS/JS кодоор бичиж өгнө үү' },
    { label: 'Зураг зурах', query: 'Зураг зур: Монголын тал нутгийн дээрх сүүн зам ба оддын ажиглалтын станц' },
  ],
  en: [
    { label: 'Code / Algorithm', query: '[CODE_TASK:algorithm,lang=typescript] Design and implement an $O(1)$ TTL-aware LRU cache in TypeScript with invariants, edge cases, and 4 unit tests.' },
    { label: 'Physics Lab', query: '[SCIENCE_LAB:domain=physics,kind=both] Formulate the theory and build an interactive physics lab: coupled oscillators & normal modes with RK4 integration, phase portrait, energy conservation telemetry, and CSV export' },
    { label: 'Chemistry Lab', query: '[SCIENCE_LAB:domain=chemistry,kind=both] Formulate the theory and build an interactive chemistry lab: acid-base titration & Henderson-Hasselbalch buffer curve with indicator color transition and equivalence detector' },
    { label: 'Math Lab', query: '[SCIENCE_LAB:domain=math,kind=both] Formulate the theory and build an interactive math lab: Fourier series epicycles, harmonic spectrum, and Gibbs overshoot analyzer' },
    { label: 'Full Project', query: 'Design and build a complete multi-file web project (index.html, styles.css, src/store.js, src/app.js): interactive task & analytics workspace with filters, dark theme, and localStorage persistence' },
    { label: 'Build a Website', query: 'Create a complete responsive modern landing page website in a single HTML file with dark theme and interactive features' },
    { label: 'Draw Artwork', query: 'Draw a luminous cyberpunk science observatory perched above misty mountains' },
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
  presetToken,
  presetAttempt,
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
  const [showAttemptBox, setShowAttemptBox] = useState<boolean>(true);
  const [studentAttempt, setStudentAttempt] = useState<string>('');
  const [isListening, setIsListening] = useState(false);
  const recognitionRef = useRef<any>(null);

  const [composerAction, setComposerAction] = useState<'chat' | 'code' | 'site' | 'project' | 'science' | 'draw'>('chat');
  const [codingTask, setCodingTask] = useState<'debug' | 'algorithm' | 'review' | 'refactor' | 'tests' | 'backend'>('debug');
  const [codingLang, setCodingLang] = useState<'auto' | 'typescript' | 'python' | 'javascript' | 'html' | 'sql' | 'cpp'>('auto');
  const [showCodeContextBox, setShowCodeContextBox] = useState<boolean>(false);
  const [codeContextInput, setCodeContextInput] = useState<string>('');
  const [projectStack, setProjectStack] = useState<'web-multi' | 'react-ts' | 'fullstack' | 'python'>('web-multi');
  const [scienceDomain, setScienceDomain] = useState<'physics' | 'chemistry' | 'math'>('physics');
  const [scienceKind, setScienceKind] = useState<'both' | 'lab' | 'theory'>('both');
  const [drawAspectRatio, setDrawAspectRatio] = useState<'1:1' | '4:3' | '16:9' | '3:4' | '9:16'>('1:1');
  const [drawStyle, setDrawStyle] = useState<'illustration' | 'diagram' | 'concept' | 'realistic' | 'sketch'>('illustration');
  const [autoSpeak, setAutoSpeak] = useState<boolean>(false);

  const buildRequestHeaders = (extra?: Record<string, string>): Record<string, string> => {
    const token = getVolatileSessionToken();
    return {
      ...(extra || {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    };
  };

  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome',
      role: 'model',
      text: 'Привет! Я **Архи**, создал меня **Амаржаргал**. Помогаю разбираться в науке, умею писать готовые сайты с живым предпросмотром, говорить голосом и делать рисунки. Что создадим или разберём?',
      timestamp: 'Сейчас',
      mode: 'teacher',
    },
  ]);
  const [inputValue, setInputValue] = useState(initialPrompt || '');
  const [isLoading, setIsLoading] = useState(false);
  const [loadingLabel, setLoadingLabel] = useState('Архи анализирует задачу...');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [exportingPdfId, setExportingPdfId] = useState<string | null>(null);
  const [speakingMessageId, setSpeakingMessageId] = useState<string | null>(null);
  const [ttsLoadingId, setTtsLoadingId] = useState<string | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (initialPrompt) {
      setInputValue(initialPrompt);
    }
  }, [initialPrompt, presetToken]);

  useEffect(() => {
    if (presetToken && presetToken > 0) {
      setComposerAction('chat');
      if (presetAttempt !== undefined) {
        setStudentAttempt(presetAttempt);
        setShowAttemptBox(true);
      }
    }
  }, [presetToken, presetAttempt]);

  useEffect(() => {
    if (selectedModeOverride) {
      setSelectedMode(selectedModeOverride);
    }
  }, [selectedModeOverride, presetToken]);

  useEffect(() => {
    if (selectedAgentId !== undefined) {
      setInternalAgentId(selectedAgentId);
    }
  }, [selectedAgentId]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isLoading]);

  const activeRequestAbortRef = useRef<AbortController | null>(null);
  useEffect(() => {
    return () => {
      if (activeRequestAbortRef.current) {
        activeRequestAbortRef.current.abort();
        activeRequestAbortRef.current = null;
      }
      if (audioRef.current) {
        try {
          audioRef.current.pause();
        } catch {}
        audioRef.current = null;
      }
      if ('speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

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
      `*Создатель Архи и платформы Bilimora: Амаржаргал.*\n`,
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
      q.includes('кто тебя сделал') ||
      q.includes('кто твой создатель') ||
      q.includes('кто автор') ||
      q.includes('кто разработчик') ||
      q === 'кто ты' ||
      q === 'кто ты?'
    ) {
      return 'Меня создал **Амаржаргал**. Я — **Архи**, его ИИ-наставник на платформе **Bilimora**: обучаю самостоятельному мышлению, пишу готовые сайты, говорю голосом и делаю рисунки.';
    }

    if (q.includes('2x²') || q.includes('x²') || (q.includes('уравнен') && q.includes('реши')) || q.includes('дискриминант')) {
      return `### Решение квадратного уравнения $2x^2 + 5x - 3 = 0$\n\n1. **Дискриминант:**\n$$D = b^2 - 4ac = 5^2 - 4 \\cdot 2 \\cdot (-3) = 49 = 7^2$$\n\n2. **Корни:**\n$$x_{1,2} = \\frac{-5 \\pm 7}{4} \\Rightarrow x_1 = 0.5,\\; x_2 = -3$$`;
    }

    const graphMatch = KNOWLEDGE_GRAPH_NODES.find(
      (n) =>
        n.title.toLowerCase().includes(q) ||
        (q.length > 4 && n.essence.toLowerCase().includes(q))
    );
    if (graphMatch) {
      return `### 🧭 Справка из Графа знаний Bilimora: ${graphMatch.title}\n\n**Ключевая формула:** ${graphMatch.coreFormula}\n\n**Суть:** ${graphMatch.essence}\n\n**Границы:** ${graphMatch.boundaryConditions}`;
    }

    for (const sub of SUBJECTS) {
      const lesson = sub.sampleLessons.find(
        (l) => l.title.toLowerCase().includes(q) || (q.length > 4 && l.summary.toLowerCase().includes(q))
      );
      if (lesson) {
        return `### 📚 Урок из базы Bilimora (${TOTAL_LESSONS_COUNT} уроков): ${lesson.title}\n\n**Предмет:** ${sub.name} (${lesson.gradeLevel})\n\n${lesson.summary}\n\n${lesson.theory.map((t) => `- ${t}`).join('\n')}`;
      }
      const mod = sub.modules.find((m) => m.toLowerCase().includes(q) || (q.length > 4 && sub.name.toLowerCase().includes(q)));
      if (mod) {
        return `### 📖 Курс «${sub.name}» (база ${TOTAL_LESSONS_COUNT} уроков): ${mod}\n\n${sub.description}\n\n**Модули:** ${sub.modules.join(' · ')}`;
      }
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

  const detectDrawIntent = (text: string): { isDraw: boolean; prompt: string } => {
    const trimmed = text.trim();
    const match = trimmed.match(
      /^(?:архи[,:\s]+)?(?:пожалуйста[,:\s]+)?(?:нарисуй-ка|нарисуй|рисуй|сделай\s+рисунок|создай\s+рисунок|сгенерируй\s+рисунок|сделай\s+картинку|создай\s+изображение|draw\s+(?:me\s+)?(?:a|an|the)?|зураг\s+зур|зурж\s+өг)\s*[:\-–—]?\s*([\s\S]+)$/i
    );
    if (match && match[1]?.trim().length >= 2) {
      return { isDraw: true, prompt: match[1].trim() };
    }
    return { isDraw: false, prompt: trimmed };
  };

  const handleDownloadImage = (imageUrl: string, mimeType?: string) => {
    const ext = mimeType?.includes('jpeg') ? 'jpg' : mimeType?.includes('webp') ? 'webp' : 'png';
    const a = document.createElement('a');
    a.href = imageUrl;
    a.download = `archi-drawing-${Date.now()}.${ext}`;
    a.click();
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
    const trimmedCodeContext = composerAction === 'code' ? codeContextInput.trim() : '';
    const drawCheck = detectDrawIntent(text);
    const shouldDraw = composerAction === 'draw' || drawCheck.isDraw;
    const isSciencePrompt =
      composerAction === 'science' ||
      text.includes('[SCIENCE_LAB:') ||
      /(?:лаборатори[яюий]|построй\s+теори|создай\s+теори|выведи\s+теори)/i.test(text);
    const isProjectPrompt =
      composerAction === 'project' ||
      /(\bмасштабн|\bмногофайлов|multi[-\s]?file|full[-\s]?stack|фулл?стек|\bsaas\b|\bcrm\b|\berp\b|\bdashboard\b|дашборд)/i.test(
        text
      );
    const isWebsitePrompt =
      composerAction === 'site' ||
      (!isProjectPrompt &&
        !isSciencePrompt &&
        composerAction !== 'code' &&
        /(\bсайт|\bлендинг|веб[-\s]?страниц|\bhtml\b|напиши\s+сайт|сделай\s+сайт|создай\s+сайт|\bwebsite\b)/i.test(
          text
        ));
    const isCodePrompt = composerAction === 'code' || text.includes('[CODE_TASK:');

    const formattedUserText = [
      text,
      trimmedCodeContext
        ? `\`\`\`${codingLang === 'auto' ? '' : codingLang}\n${trimmedCodeContext}\n\`\`\``
        : '',
      trimmedAttempt ? `Моя попытка: ${trimmedAttempt}` : '',
    ]
      .filter(Boolean)
      .join('\n\n');

    const userMessage: ChatMessage = {
      id: `user-${Date.now()}`,
      role: 'user',
      text: formattedUserText,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      studentAttempt: trimmedAttempt || undefined,
    };

    setMessages((prev) => [...prev, userMessage]);
    setInputValue('');
    setStudentAttempt('');
    if (trimmedCodeContext) {
      setCodeContextInput('');
    }
    setIsLoading(true);
    setLoadingLabel(
      shouldDraw
        ? 'Архи рисует изображение...'
        : isSciencePrompt
        ? 'Архи выводит теорию и строит научную лабораторию...'
        : isProjectPrompt
        ? 'Архи проектирует архитектуру и пишет файлы проекта...'
        : isCodePrompt
        ? 'Архи анализирует код, крайние случаи и асимптотику...'
        : isWebsitePrompt
        ? 'Архи пишет код сайта...'
        : 'Архи анализирует задачу...'
    );

    try {
      if (shouldDraw) {
        activeRequestAbortRef.current?.abort();
        const controller = new AbortController();
        activeRequestAbortRef.current = controller;
        const abortTimer = setTimeout(() => controller.abort(), 90000);
        const res = await fetch('/api/draw', {
          method: 'POST',
          credentials: 'include',
          signal: controller.signal,
          headers: buildRequestHeaders({ 'Content-Type': 'application/json' }),
          body: JSON.stringify({
            prompt: drawCheck.prompt,
            aspectRatio: drawAspectRatio,
            style: drawStyle,
            lang: activeLang,
          }),
        });
        clearTimeout(abortTimer);
        if (activeRequestAbortRef.current === controller) {
          activeRequestAbortRef.current = null;
        }

        if (!res.ok) {
          let errData: any = null;
          try {
            errData = await res.json();
          } catch {}
          if (res.status === 401) {
            const authMsg =
              errData?.error || 'Войдите в аккаунт, чтобы создавать изображения с помощью ИИ.';
            notifyAuthRequired(authMsg);
            setMessages((prev) => [
              ...prev,
              {
                id: `ai-draw-auth-${Date.now()}`,
                role: 'model',
                text: authMsg,
                timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
                mode: selectedMode,
              },
            ]);
            return;
          }
          const rawErr = String(errData?.error || errData?.message || '');
          const cleanErr = /(?:api[-\s]?ключ|биллинг|secrets|gemini_api_key|лимит равен 0|квоту)/i.test(rawErr)
            ? 'Создание изображений сейчас временно недоступно. Попробуйте текстовый запрос или повторите чуть позже.'
            : rawErr || 'Не удалось создать рисунок. Попробуйте повторить запрос чуть позже.';
          setMessages((prev) => [
            ...prev,
            {
              id: `ai-draw-err-${Date.now()}`,
              role: 'model',
              text: cleanErr,
              timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
              mode: selectedMode,
            },
          ]);
          return;
        }

        const data = await res.json();
        const msgId = `ai-draw-${Date.now()}`;
        const replyText = data.caption || `Рисунок готов: ${drawCheck.prompt}`;
        setMessages((prev) => [
          ...prev,
          {
            id: msgId,
            role: 'model',
            text: replyText,
            imageUrl: data.imageDataUrl,
            imageMimeType: data.mimeType,
            imagePrompt: data.prompt,
            timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
            mode: selectedMode,
            activeAgent: {
              id: 'archi-artist',
              name: 'Художник Архи',
              divisionId: 'featured',
              divisionTitle: 'Творческая студия Архи',
              routedBy: 'router',
            },
          },
        ]);
        if (autoSpeak) {
          void handleSpeak(replyText, msgId);
        }
        onCognitiveUpdated?.();
        return;
      }

      const historyPayload = messages.slice(-24).map((m) => ({
        role: m.role,
        parts: m.text,
      }));

      activeRequestAbortRef.current?.abort();
      const controller = new AbortController();
      activeRequestAbortRef.current = controller;
      const abortTimer = setTimeout(
        () => controller.abort(),
        isProjectPrompt || isWebsitePrompt || isSciencePrompt || isCodePrompt ? 180000 : 120000
      );

      const effectiveAgentId =
        activeAgentId !== 'auto'
          ? activeAgentId
          : composerAction === 'science'
          ? scienceKind === 'theory'
            ? 'theory-builder'
            : 'experiment-designer'
          : composerAction === 'code'
          ? codingTask === 'debug'
            ? 'debugger-agent'
            : codingTask === 'review' || codingTask === 'tests'
            ? 'code-reviewer'
            : codingTask === 'algorithm'
            ? 'algorithm-agent'
            : codingTask === 'backend'
            ? codingLang === 'python'
              ? 'python-agent'
              : 'backend-agent'
            : codingLang === 'python'
            ? 'python-agent'
            : 'auto'
          : composerAction === 'project'
          ? projectStack === 'python'
            ? 'python-agent'
            : projectStack === 'fullstack'
            ? 'backend-agent'
            : 'frontend-agent'
          : composerAction === 'site'
          ? 'frontend-agent'
          : 'auto';

      const stackLabelMap: Record<typeof projectStack, string> = {
        'web-multi': 'многофайловое веб-приложение (index.html, styles.css, src/store.js, src/app.js без сборщика)',
        'react-ts': 'React + TypeScript + Vite (package.json, index.html, src/App.tsx, компоненты и типы)',
        fullstack: 'Full-Stack проект (React + TypeScript frontend + Node.js/Express backend, схемы и сервисы)',
        python: 'Python-проект (модульная структура, типы, сервисы, тесты и requirements.txt)',
      };

      const codingTaskLabelMap: Record<typeof codingTask, string> = {
        debug: 'Найди первопричину бага, проверь edge cases и дай исправленный код без заглушек',
        algorithm: 'Спроектируй оптимальный алгоритм, докажи инвариант, оцени O(·) и добавь тесты',
        review: 'Проведи строгий Code Review: баги, уязвимости, гонки, edge cases и точечные исправления',
        refactor: 'Проведи чистый рефакторинг с разделением слоёв, строгой типизацией и сохранением контрактов',
        tests: 'Напиши исчерпывающие unit-тесты (норма, границы, сбои) в полном тестовом файле',
        backend: 'Спроектируй надёжный Backend / API с валидацией, безопасной БД и обработкой ошибок',
      };

      const scienceDomainLabel: Record<typeof scienceDomain, string> = {
        physics: 'физике',
        chemistry: 'химии',
        math: 'математике',
      };

      const attachedCodeBlock = trimmedCodeContext
        ? `\n\nКОД / ОШИБКА ДЛЯ АНАЛИЗА:\n\`\`\`${codingLang === 'auto' ? '' : codingLang}\n${trimmedCodeContext}\n\`\`\``
        : '';

      const effectiveMessage =
        composerAction === 'science' && !text.includes('[SCIENCE_LAB:')
          ? `[SCIENCE_LAB:domain=${scienceDomain},kind=${scienceKind}] ${
              scienceKind === 'theory'
                ? `Построй строгую фальсифицируемую научную теорию по ${scienceDomainLabel[scienceDomain]} с аксиомами, математическим выводом, проверкой размерностей и критериями экспериментальной проверки:`
                : scienceKind === 'lab'
                ? `Создай интерактивную многофайловую научную лабораторию по ${scienceDomainLabel[scienceDomain]} с реальным расчётным ядром, слайдерами с единицами измерения, Canvas-симуляцией, графиками и экспортом CSV:`
                : `Построй строгую научную теорию и создай интерактивную многофайловую лабораторию по ${scienceDomainLabel[scienceDomain]}:`
            } ${text}`
          : composerAction === 'code' && !text.includes('[CODE_TASK:')
          ? `[CODE_TASK:${codingTask},lang=${codingLang}] ${codingTaskLabelMap[codingTask]}: ${text}${attachedCodeBlock}`
          : composerAction === 'project'
          ? `[PROJECT_STACK:${projectStack}] Спроектируй и напиши полноценный многофайловый проект (${stackLabelMap[projectStack]}) без заглушек TODO: ${text}`
          : composerAction === 'site' && !isWebsitePrompt
          ? `Создай готовый сайт: ${text}`
          : `${text}${attachedCodeBlock}`;

      const effectiveMode =
        composerAction === 'science'
          ? scienceKind === 'theory'
            ? 'researcher'
            : 'architect'
          : composerAction === 'code'
          ? codingTask === 'review'
            ? 'checker'
            : 'architect'
          : composerAction === 'project' || composerAction === 'site'
          ? 'architect'
          : selectedMode;

      const streamMsgId = `ai-${Date.now()}`;
      const streamTimestamp = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
      let streamBubbleCreated = false;
      let accumulatedText = '';
      let streamResolvedAgent: ActiveAgentMeta | undefined;

      const res = await fetch('/api/chat/stream', {
        method: 'POST',
        credentials: 'include',
        signal: controller.signal,
        headers: buildRequestHeaders({
          'Content-Type': 'application/json',
          Accept: 'text/event-stream',
        }),
        body: JSON.stringify({
          message: effectiveMessage,
          mode: effectiveMode,
          agentId: effectiveAgentId,
          history: historyPayload,
          aiVersion,
          answerStyle,
          deepReasoning:
            deepReasoning ||
            composerAction === 'project' ||
            composerAction === 'science' ||
            composerAction === 'code',
          lang: activeLang,
          studentAttempt: trimmedAttempt || undefined,
        }),
      });
      clearTimeout(abortTimer);

      if (!res.ok) {
        if (activeRequestAbortRef.current === controller) {
          activeRequestAbortRef.current = null;
        }
        let errData: any = null;
        try {
          errData = await res.json();
        } catch {}

        if (res.status === 401) {
          const authMsg =
            errData?.error || 'Войдите в аккаунт, чтобы задавать вопросы ИИ-учителю Архи.';
          notifyAuthRequired(authMsg);
          setMessages((prev) => [
            ...prev,
            {
              id: `ai-auth-${Date.now()}`,
              role: 'model',
              text: authMsg,
              timestamp: streamTimestamp,
              mode: selectedMode,
            },
          ]);
          return;
        }

        if (
          res.status === 429 ||
          errData?.code === 'AI_QUOTA_EXCEEDED' ||
          errData?.error === 'AI_QUOTA_EXCEEDED'
        ) {
          const rawQuotaErr = String(errData?.error || errData?.message || '');
          const cleanQuotaErr = /(?:api[-\s]?ключ|биллинг|secrets|gemini_api_key|лимит равен 0|квоту)/i.test(rawQuotaErr)
            ? 'Сервер сейчас перегружен. Попробуйте повторить запрос через несколько секунд.'
            : rawQuotaErr || 'Сервер сейчас перегружен. Попробуйте повторить запрос через несколько секунд.';
          setMessages((prev) => [
            ...prev,
            {
              id: `ai-quota-${Date.now()}`,
              role: 'model',
              text: cleanQuotaErr,
              timestamp: streamTimestamp,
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
            timestamp: streamTimestamp,
            mode: selectedMode,
          },
        ]);
        return;
      }

      const contentType = res.headers.get('content-type') || '';
      if (contentType.includes('text/event-stream') && res.body) {
        const reader = res.body.getReader();
        const decoder = new TextDecoder('utf-8');
        let sseBuffer = '';

        const upsertStreamingBubble = (nextText: string, agentMeta?: ActiveAgentMeta, done?: boolean) => {
          if (!streamBubbleCreated) {
            streamBubbleCreated = true;
            setMessages((prev) => [
              ...prev,
              {
                id: streamMsgId,
                role: 'model',
                text: nextText,
                timestamp: streamTimestamp,
                mode: selectedMode,
                activeAgent: agentMeta,
                isStreaming: !done,
              },
            ]);
          } else {
            setMessages((prev) =>
              prev.map((m) =>
                m.id === streamMsgId
                  ? {
                      ...m,
                      text: nextText,
                      activeAgent: agentMeta || m.activeAgent,
                      isStreaming: !done,
                    }
                  : m
              )
            );
          }
        };

        const processSseFrame = (rawFrame: string) => {
          const lines = rawFrame.split(/\r?\n/);
          let eventName = 'message';
          const dataLines: string[] = [];
          for (const line of lines) {
            if (line.startsWith('event:')) {
              eventName = line.slice(6).trim();
            } else if (line.startsWith('data:')) {
              dataLines.push(line.slice(5).trim());
            }
          }
          if (dataLines.length === 0) return;
          let parsed: any;
          try {
            parsed = JSON.parse(dataLines.join('\n'));
          } catch {
            return;
          }

          if (eventName === 'meta' && parsed?.activeAgent) {
            streamResolvedAgent = parsed.activeAgent;
            upsertStreamingBubble(accumulatedText, streamResolvedAgent, false);
          } else if (eventName === 'delta' && typeof parsed?.text === 'string') {
            accumulatedText += parsed.text;
            upsertStreamingBubble(accumulatedText, streamResolvedAgent, false);
          } else if (eventName === 'done') {
            const finalText = typeof parsed?.text === 'string' && parsed.text.length > 0 ? parsed.text : accumulatedText || 'Ответ сформирован.';
            accumulatedText = finalText;
            streamResolvedAgent = parsed?.activeAgent || streamResolvedAgent;
            upsertStreamingBubble(finalText, streamResolvedAgent, true);
          } else if (eventName === 'error') {
            if (!accumulatedText) {
              const fb = generateSmartFallbackAnswer(text);
              accumulatedText = fb;
              upsertStreamingBubble(fb, streamResolvedAgent, true);
            } else {
              upsertStreamingBubble(accumulatedText, streamResolvedAgent, true);
            }
          }
        };

        try {
          while (true) {
            const { value, done } = await reader.read();
            if (done) break;
            sseBuffer += decoder.decode(value, { stream: true });
            const frames = sseBuffer.split(/\r?\n\r?\n/);
            sseBuffer = frames.pop() || '';
            for (const frame of frames) {
              if (frame.trim()) {
                processSseFrame(frame);
              }
            }
          }
          const tail = decoder.decode();
          if (tail) sseBuffer += tail;
          if (sseBuffer.trim()) {
            processSseFrame(sseBuffer);
          }
        } catch (readErr: any) {
          if (readErr?.name !== 'AbortError' && !accumulatedText) {
            accumulatedText = generateSmartFallbackAnswer(text);
          }
        } finally {
          if (activeRequestAbortRef.current === controller) {
            activeRequestAbortRef.current = null;
          }
          const finalizedText = accumulatedText || generateSmartFallbackAnswer(text);
          upsertStreamingBubble(finalizedText, streamResolvedAgent, true);
          if (autoSpeak && finalizedText) {
            void handleSpeak(finalizedText, streamMsgId);
          }
          onCognitiveUpdated?.();
        }
        return;
      }

      if (activeRequestAbortRef.current === controller) {
        activeRequestAbortRef.current = null;
      }
      const data = await res.json();
      const resolvedAgent: ActiveAgentMeta | undefined = data.activeAgent;
      const replyText = data.text || 'Ответ сформирован.';
      setMessages((prev) => [
        ...prev,
        {
          id: streamMsgId,
          role: 'model',
          text: replyText,
          timestamp: streamTimestamp,
          mode: selectedMode,
          activeAgent: resolvedAgent,
        },
      ]);
      if (autoSpeak) {
        void handleSpeak(replyText, streamMsgId);
      }
      onCognitiveUpdated?.();
    } catch (err: any) {
      if (err?.name === 'AbortError') {
        setMessages((prev) => prev.map((m) => (m.isStreaming ? { ...m, isStreaming: false } : m)));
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

  const handleDownloadNotePdf = async (text: string, msgId: string, promptHint?: string) => {
    if (exportingPdfId) return;
    setExportingPdfId(msgId);
    try {
      const modeObj = MODES.find((m) => m.id === selectedMode);
      const title = promptHint
        ? promptHint.slice(0, 90)
        : 'Конспект урока с Архи';
      const doc = buildChatPdfDocument(title, modeObj?.label || 'Учитель', text);
      await downloadStructuredPdf(doc);
    } finally {
      setExportingPdfId(null);
    }
  };

  const handleExportFullChatPdf = async () => {
    if (exportingPdfId) return;
    setExportingPdfId('full-chat');
    try {
      const compiled = messages
        .map((m) => `### ${m.role === 'user' ? 'Ученик' : 'Архи'} (${m.timestamp})\n\n${m.text}`)
        .join('\n\n---\n\n');
      const modeObj = MODES.find((m) => m.id === selectedMode);
      const doc = buildChatPdfDocument('Конспект диалога с ИИ-учителем Архи', modeObj?.label || 'Учитель', compiled);
      await downloadStructuredPdf(doc);
    } finally {
      setExportingPdfId(null);
    }
  };

  const stopAllSpeech = () => {
    if (audioRef.current) {
      try {
        audioRef.current.pause();
        audioRef.current.currentTime = 0;
      } catch {}
      audioRef.current = null;
    }
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    setSpeakingMessageId(null);
    setTtsLoadingId(null);
  };

  const speakWithBrowserFallback = (text: string, msgId: string) => {
    if (!('speechSynthesis' in window)) {
      setSpeakingMessageId(null);
      return;
    }
    window.speechSynthesis.cancel();
    const cleaned = text
      .replace(/```(?:html|htm)[\s\S]*?```/gi, ' Код сайта и живой предпросмотр показаны ниже. ')
      .replace(/```[\s\S]*?```/g, ' Фрагмент кода приведён ниже. ')
      .replace(/[*_`>#~[\]$]/g, ' ')
      .replace(/[\u{1F300}-\u{1FAFF}]/gu, ' ')
      .replace(/\s+/g, ' ')
      .trim();

    if (!cleaned) {
      setSpeakingMessageId(null);
      return;
    }

    const utterance = new SpeechSynthesisUtterance(cleaned);
    utterance.lang = activeLang === 'mn' ? 'mn-MN' : activeLang === 'en' ? 'en-US' : 'ru-RU';
    utterance.onend = () => setSpeakingMessageId(null);
    utterance.onerror = () => setSpeakingMessageId(null);
    setSpeakingMessageId(msgId);
    window.speechSynthesis.speak(utterance);
  };

  const handleSpeak = async (text: string, msgId: string) => {
    if (speakingMessageId === msgId || ttsLoadingId === msgId) {
      stopAllSpeech();
      return;
    }

    stopAllSpeech();
    setTtsLoadingId(msgId);

    try {
      const res = await fetch('/api/tts', {
        method: 'POST',
        credentials: 'include',
        headers: buildRequestHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({
          text,
          lang: activeLang,
          voiceName: 'Charon',
        }),
      });

      if (!res.ok) {
        setTtsLoadingId(null);
        speakWithBrowserFallback(text, msgId);
        return;
      }

      const data = await res.json();
      if (data?.audioDataUrl) {
        const audio = new Audio(data.audioDataUrl);
        audioRef.current = audio;
        audio.onended = () => {
          setSpeakingMessageId(null);
          audioRef.current = null;
        };
        audio.onerror = () => {
          audioRef.current = null;
          speakWithBrowserFallback(text, msgId);
        };
        setTtsLoadingId(null);
        setSpeakingMessageId(msgId);
        await audio.play();
        return;
      }
      setTtsLoadingId(null);
      speakWithBrowserFallback(text, msgId);
    } catch {
      setTtsLoadingId(null);
      speakWithBrowserFallback(text, msgId);
    }
  };

  const clearChat = () => {
    stopAllSpeech();
    setMessages([
      {
        id: 'welcome-reset',
        role: 'model',
        text: 'Чат очищен. Спрашивай любую тему, заказывай сайт или проси нарисовать рисунок.',
        timestamp: 'Сейчас',
        mode: selectedMode,
      },
    ]);
  };

  return (
    <section
      id="ai-teacher"
      className="py-16 lg:py-24 border-b border-[#E2E8F0] dark:border-[#262A33] bg-[#FFFFFF] dark:bg-[#0B0C0E]"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <p className="text-xs font-mono tracking-[0.08em] text-[#64748B] dark:text-[#848077] mb-2">
              05 · Образовательный наставник · Bilimora
            </p>
            <h2 className="font-serif text-3xl sm:text-4xl font-bold text-[#0F172A] dark:text-[#F4F1EA] tracking-tight text-balance">
              ИИ-наставник Архи
            </h2>
            <p className="mt-2 text-base text-[#475569] dark:text-[#B8B3A8]">
              Живой разбор задач, понятные объяснения и диалог по принципу Human First. AI Second.
            </p>
          </div>

          <div className="text-xs font-mono text-[#64748B] dark:text-[#848077] tabular-nums whitespace-nowrap shrink-0">
            Лимит: <strong className="text-[#0F172A] dark:text-[#F4F1EA]">{requestsRemaining}</strong> / {maxRequests}
          </div>
        </div>

        {/* Scholarly Console */}
        <div className="rounded-xl border border-[#E2E8F0] dark:border-[#262A33] bg-white dark:bg-[#121418] overflow-hidden flex flex-col h-[700px]">
          {/* Console Toolbar */}
          <div className="px-5 py-3.5 border-b border-[#E2E8F0] dark:border-[#262A33] bg-[#FFFFFF] dark:bg-[#1A1D23] flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <BrainCircuit className="w-5 h-5 text-[#1D4ED8] dark:text-[#3B82F6] shrink-0" />
              <div>
                <div className="text-sm font-semibold text-[#0F172A] dark:text-[#F4F1EA]">
                  Архи {selectedAgentProfile ? `· ${selectedAgentProfile.name}` : '· Авто-роутер'}
                </div>
                <div className="text-[11px] font-mono text-[#64748B] dark:text-[#848077]">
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
                  className="max-w-[210px] px-2.5 py-1.5 rounded-lg border border-[#E2E8F0] dark:border-[#262A33] bg-white dark:bg-[#121418] text-xs font-medium text-[#0F172A] dark:text-[#F4F1EA] focus:outline-none focus:border-[#1D4ED8] dark:focus:border-[#3B82F6] cursor-pointer"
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
                  className="px-2.5 py-1.5 rounded-lg border border-[#E2E8F0] dark:border-[#262A33] text-[11px] font-mono text-[#1D4ED8] dark:text-[#3B82F6] hover:border-[#1D4ED8] dark:hover:border-[#3B82F6] transition-colors cursor-pointer whitespace-nowrap"
                >
                  Каталог (101) →
                </button>
              </div>
              <div className="flex items-center border border-[#E2E8F0] dark:border-[#262A33] rounded-lg p-0.5 bg-white dark:bg-[#121418]">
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
                        : 'text-[#475569] dark:text-[#B8B3A8]'
                    }`}
                  >
                    {lvl.label}
                  </button>
                ))}
              </div>

              <div className="flex items-center border border-[#E2E8F0] dark:border-[#262A33] rounded-lg p-0.5 bg-white dark:bg-[#121418]">
                {(['ru', 'mn', 'en'] as const).map((code) => (
                  <button
                    key={code}
                    type="button"
                    onClick={() => setActiveLang(code)}
                    className={`px-2.5 py-1 rounded text-[11px] font-mono font-semibold uppercase transition-colors cursor-pointer ${
                      activeLang === code
                        ? 'bg-[#0F172A] dark:bg-[#F4F1EA] text-white dark:text-[#0B0C0E]'
                        : 'text-[#475569] dark:text-[#B8B3A8]'
                    }`}
                  >
                    {code}
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={() => {
                  const next = !autoSpeak;
                  setAutoSpeak(next);
                  if (!next) stopAllSpeech();
                }}
                className={`px-3 py-1.5 rounded-lg border text-xs font-medium flex items-center gap-1.5 transition-colors cursor-pointer ${
                  autoSpeak
                    ? 'bg-[#1D4ED8]/10 dark:bg-[#3B82F6]/15 border-[#1D4ED8] dark:border-[#3B82F6] text-[#1D4ED8] dark:text-[#3B82F6]'
                    : 'border-[#E2E8F0] dark:border-[#262A33] text-[#475569] dark:text-[#B8B3A8]'
                }`}
                title="Автоматически озвучивать новые ответы Архи голосом"
              >
                {autoSpeak ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
                <span>Голос Архи</span>
              </button>

              <button
                type="button"
                onClick={() => setDeepReasoning(!deepReasoning)}
                title="Включить режим System 2 · XHIGH: декомпозиция, проверка размерностей и контрпримеры"
                className={`px-3 py-1.5 rounded-lg border text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                  deepReasoning
                    ? 'bg-[#1D4ED8]/10 dark:bg-[#3B82F6]/15 border-[#1D4ED8] dark:border-[#3B82F6] text-[#1D4ED8] dark:text-[#3B82F6]'
                    : 'border-[#E2E8F0] dark:border-[#262A33] text-[#475569] dark:text-[#B8B3A8]'
                }`}
              >
                Глубокий вывод · System 2
              </button>

              <button
                type="button"
                onClick={handleExportFullChatPdf}
                disabled={exportingPdfId === 'full-chat'}
                className="px-3 py-1.5 rounded-lg border border-[#E2E8F0] dark:border-[#262A33] text-xs font-medium text-[#475569] dark:text-[#B8B3A8] hover:text-[#0F172A] dark:hover:text-[#F4F1EA] flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
                title="Скачать весь диалог в PDF для офлайн-изучения"
              >
                {exportingPdfId === 'full-chat' ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <FileDown className="w-3.5 h-3.5" />
                )}
                <span className="hidden sm:inline">PDF</span>
              </button>

              <button
                type="button"
                onClick={handleExportFullChat}
                className="px-3 py-1.5 rounded-lg border border-[#E2E8F0] dark:border-[#262A33] text-xs font-medium text-[#475569] dark:text-[#B8B3A8] hover:text-[#0F172A] dark:hover:text-[#F4F1EA] flex items-center gap-1.5 cursor-pointer"
              >
                <FileDown className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">.md</span>
              </button>

              <button
                onClick={clearChat}
                className="px-3 py-1.5 rounded-lg border border-[#E2E8F0] dark:border-[#262A33] text-xs font-medium text-[#475569] dark:text-[#B8B3A8] hover:text-[#0F172A] dark:hover:text-[#F4F1EA] flex items-center gap-1.5 cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Сбросить</span>
              </button>
            </div>
          </div>

          {/* Segmented Mode Tabs */}
          <div className="px-5 border-b border-[#E2E8F0] dark:border-[#262A33] flex items-center gap-4 overflow-x-auto no-scrollbar bg-white dark:bg-[#121418]">
            {MODES.map((mode) => {
              const isCurrent = selectedMode === mode.id;
              return (
                <button
                  key={mode.id}
                  onClick={() => setSelectedMode(mode.id)}
                  title={mode.desc}
                  className={`py-2.5 text-xs font-semibold border-b-2 -mb-px transition-colors cursor-pointer whitespace-nowrap ${
                    isCurrent
                      ? 'border-[#1D4ED8] dark:border-[#3B82F6] text-[#0F172A] dark:text-[#F4F1EA]'
                      : 'border-transparent text-[#64748B] dark:text-[#848077] hover:text-[#0F172A] dark:hover:text-[#F4F1EA]'
                  }`}
                >
                  {mode.label}
                </button>
              );
            })}
          </div>

          {/* Chat Feed */}
          <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-5 bg-[#FFFFFF]/50 dark:bg-[#0B0C0E]/50">
            {messages.map((msg, mIdx) => (
              <div
                key={msg.id}
                className={`flex gap-3 ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`max-w-[85%] sm:max-w-[78%] rounded-xl p-4 sm:p-5 text-sm leading-relaxed ${
                    msg.role === 'user'
                      ? 'bg-[#1D4ED8] dark:bg-[#3B82F6] text-white'
                      : 'bg-white dark:bg-[#121418] text-[#0F172A] dark:text-[#F4F1EA] border border-[#E2E8F0] dark:border-[#262A33]'
                  }`}
                >
                  {msg.role === 'model' ? (
                    <div className="space-y-3">
                      <ScientificMarkdown
                        content={msg.text}
                        onAskArchiFix={isLoading ? undefined : (fixPrompt) => handleSendMessage(fixPrompt)}
                      />
                      {msg.imageUrl && (
                        <div className="rounded-xl border border-[#E2E8F0] dark:border-[#262A33] bg-[#FFFFFF] dark:bg-[#0B0C0E] p-2.5 space-y-2">
                          <img
                            src={msg.imageUrl}
                            alt={msg.imagePrompt || 'Рисунок Архи'}
                            className="w-full max-h-[460px] object-contain rounded-lg bg-white dark:bg-[#121418]"
                          />
                          <div className="flex items-center justify-between gap-2 px-1 text-[11px] text-[#64748B] dark:text-[#848077]">
                            <span className="truncate font-mono">
                              Создал Амаржаргал · Художник Архи
                            </span>
                            <button
                              type="button"
                              onClick={() => handleDownloadImage(msg.imageUrl!, msg.imageMimeType)}
                              className="px-2.5 py-1 rounded border border-[#E2E8F0] dark:border-[#262A33] bg-white dark:bg-[#121418] text-[#0F172A] dark:text-[#F4F1EA] hover:border-[#1D4ED8] flex items-center gap-1 cursor-pointer shrink-0"
                            >
                              <Download className="w-3 h-3" />
                              <span>Скачать рисунок</span>
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="whitespace-pre-wrap">{msg.text}</div>
                  )}

                  {msg.role === 'model' && (
                    <div className="mt-4 pt-3 border-t border-[#E2E8F0] dark:border-[#262A33] flex flex-wrap items-center justify-between gap-3 text-[11px] text-[#64748B] dark:text-[#848077]">
                      <div className="flex flex-wrap items-center gap-2 font-mono">
                        <span>{msg.timestamp}</span>
                        {msg.isStreaming && (
                          <span className="inline-flex items-center gap-1.5 text-[#1D4ED8] dark:text-[#3B82F6]">
                            <Loader2 className="w-3 h-3 animate-spin" />
                            <span>Печатает...</span>
                            <button
                              type="button"
                              onClick={() => activeRequestAbortRef.current?.abort()}
                              className="ml-1 px-2 py-0.5 rounded border border-[#E2E8F0] dark:border-[#262A33] text-[11px] hover:text-[#0F172A] dark:hover:text-[#F4F1EA] cursor-pointer"
                            >
                              Стоп
                            </button>
                          </span>
                        )}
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
                        {msg.text.includes('```') && !isLoading && (
                          <>
                            <button
                              type="button"
                              onClick={() =>
                                handleSendMessage(
                                  'Доработай и расширь этот проект: добавь новые полезные модули, улучши архитектуру, обработку ошибок и сохрани полную совместимость файлов.'
                                )
                              }
                              className="hover:text-[#1D4ED8] dark:hover:text-[#3B82F6] cursor-pointer font-medium"
                            >
                              Доработать проект →
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                handleSendMessage(
                                  'Проведи строгий Code Review этого кода: проверь граничные случаи, XSS/безопасность, асимптотику и при необходимости выдай исправленные файлы.'
                                )
                              }
                              className="hover:text-[#1D4ED8] dark:hover:text-[#3B82F6] cursor-pointer font-medium"
                            >
                              Code Review
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                handleSendMessage(
                                  'Напиши полноценные unit-тесты для этого проекта (отдельным файлом file="tests/..." с проверкой основных сценариев и крайних случаев).'
                                )
                              }
                              className="hover:text-[#1D4ED8] dark:hover:text-[#3B82F6] cursor-pointer font-medium"
                            >
                              + Тесты
                            </button>
                          </>
                        )}
                        {!msg.text.includes('```') && mIdx > 0 && !msg.imageUrl && !isLoading && (
                          <>
                            <button
                              type="button"
                              onClick={() =>
                                handleSendMessage(
                                  '[SCIENCE_LAB:domain=physics,kind=both] Преврати это объяснение и уравнения в живую интерактивную научную лабораторию в браузере (Canvas + управление параметрами + графики в реальном времени).'
                                )
                              }
                              className="hover:text-[#1D4ED8] dark:hover:text-[#3B82F6] cursor-pointer font-medium"
                            >
                              Сделать лабораторию →
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                handleSendMessage(
                                  'Проверь эту идею или теорию на граничных случаях и приведи строгий контрпример или экспериментальный тест для проверки.'
                                )
                              }
                              className="hover:text-[#1D4ED8] dark:hover:text-[#3B82F6] cursor-pointer font-medium"
                            >
                              Контрпример
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                handleSendMessage(
                                  'Собери структурированный краткий конспект по твоему ответу: ключевые определения, формулы в LaTeX и 3 проверочных вопроса.'
                                )
                              }
                              className="hover:text-[#1D4ED8] dark:hover:text-[#3B82F6] cursor-pointer font-medium"
                            >
                              Конспект
                            </button>
                          </>
                        )}
                        {onSendToMirror && mIdx > 0 && !msg.imageUrl && (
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
                          type="button"
                          onClick={() => handleSpeak(msg.text, msg.id)}
                          className="hover:text-[#0F172A] dark:hover:text-[#F4F1EA] flex items-center gap-1 cursor-pointer"
                        >
                          {ttsLoadingId === msg.id ? (
                            <Loader2 className="w-3.5 h-3.5 animate-spin text-[#1D4ED8]" />
                          ) : (
                            <Volume2 className={`w-3.5 h-3.5 ${speakingMessageId === msg.id ? 'text-[#1D4ED8]' : ''}`} />
                          )}
                          <span>
                            {ttsLoadingId === msg.id
                              ? 'Голос...'
                              : speakingMessageId === msg.id
                              ? 'Стоп'
                              : 'Озвучить'}
                          </span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleCopy(msg.text, msg.id)}
                          className="hover:text-[#0F172A] dark:hover:text-[#F4F1EA] flex items-center gap-1 cursor-pointer"
                        >
                          {copiedId === msg.id ? <Check className="w-3.5 h-3.5 text-[#1D4ED8]" /> : <Copy className="w-3.5 h-3.5" />}
                          <span>{copiedId === msg.id ? 'Скопировано' : 'Копировать'}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDownloadNote(msg.text)}
                          className="hover:text-[#0F172A] dark:hover:text-[#F4F1EA] flex items-center gap-1 cursor-pointer"
                        >
                          <Download className="w-3.5 h-3.5" />
                          <span>.md</span>
                        </button>
                        <button
                          type="button"
                          disabled={exportingPdfId === msg.id}
                          onClick={() => {
                            const prevUser = [...messages]
                              .slice(0, mIdx)
                              .reverse()
                              .find((m) => m.role === 'user');
                            handleDownloadNotePdf(msg.text, msg.id, prevUser?.text);
                          }}
                          className="hover:text-[#1D4ED8] dark:hover:text-[#3B82F6] flex items-center gap-1 cursor-pointer font-semibold disabled:opacity-60"
                          title="Скачать ответ как PDF-конспект"
                        >
                          {exportingPdfId === msg.id ? (
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          ) : (
                            <FileDown className="w-3.5 h-3.5" />
                          )}
                          <span>PDF</span>
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            ))}

            {isLoading && !messages.some((m) => m.isStreaming) && (
              <div className="flex justify-start animate-fadeIn">
                <div className="bg-white dark:bg-[#121418] border border-[#E2E8F0] dark:border-[#262A33] rounded-xl px-4 py-3 text-xs text-[#475569] dark:text-[#B8B3A8] flex items-center gap-2.5">
                  <RefreshCw className="w-3.5 h-3.5 animate-spin text-[#1D4ED8] dark:text-[#3B82F6]" />
                  <span>{loadingLabel}</span>
                  {composerAction !== 'draw' && (
                    <button
                      type="button"
                      onClick={() => activeRequestAbortRef.current?.abort()}
                      className="ml-1 px-2 py-0.5 rounded border border-[#E2E8F0] dark:border-[#262A33] text-[11px] hover:text-[#0F172A] dark:hover:text-[#F4F1EA] flex items-center gap-1 cursor-pointer"
                    >
                      <X className="w-3 h-3" />
                      <span>Отмена</span>
                    </button>
                  )}
                </div>
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>

          {/* Quick Prompt Row (Adaptive per Active Mode + Language) */}
          <div className="px-5 py-2.5 border-t border-[#E2E8F0] dark:border-[#262A33] bg-[#FFFFFF] dark:bg-[#1A1D23] overflow-x-auto flex gap-2 no-scrollbar">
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
                className="px-3 py-1 rounded-md bg-white dark:bg-[#121418] border border-[#E2E8F0] dark:border-[#262A33] hover:border-[#1D4ED8] dark:hover:border-[#3B82F6] text-xs font-medium text-[#475569] dark:text-[#B8B3A8] hover:text-[#0F172A] dark:hover:text-[#F4F1EA] transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                {chip.label}
              </button>
            ))}
            {selectedMode === 'socrates' &&
              FOLLOW_UP_SUGGESTIONS.slice(0, 2).map((s, idx) => (
                <button
                  key={`f-${idx}`}
                  onClick={() => handleSendMessage(s)}
                  className="px-3 py-1 rounded-md bg-white dark:bg-[#121418] border border-[#E2E8F0] dark:border-[#262A33] text-xs font-medium text-[#1D4ED8] dark:text-[#3B82F6] transition-colors cursor-pointer whitespace-nowrap shrink-0"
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
            className="p-4 border-t border-[#E2E8F0] dark:border-[#262A33] bg-white dark:bg-[#121418] space-y-2.5"
          >
            {requestsRemaining <= 0 && (
              <div className="px-3 py-2 rounded-lg bg-[#F8FAFC] dark:bg-[#1A1D23] text-xs text-[#0F172A] dark:text-[#F4F1EA] flex items-center gap-2">
                <AlertCircle className="w-4 h-4 text-[#1D4ED8] dark:text-[#3B82F6]" />
                <span>Дневной лимит ({maxRequests}) исчерпан.</span>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="flex flex-wrap items-center gap-2">
                <div className="flex items-center rounded-lg border border-[#E2E8F0] dark:border-[#262A33] bg-[#FFFFFF] dark:bg-[#0B0C0E] p-0.5">
                  <button
                    type="button"
                    onClick={() => setComposerAction('chat')}
                    className={`px-2.5 py-1 rounded text-[11px] font-medium transition-colors cursor-pointer whitespace-nowrap ${
                      composerAction === 'chat'
                        ? 'bg-[#0F172A] dark:bg-[#F4F1EA] text-white dark:text-[#0B0C0E]'
                        : 'text-[#475569] dark:text-[#B8B3A8]'
                    }`}
                  >
                    Диалог
                  </button>
                  <button
                    type="button"
                    onClick={() => setComposerAction('code')}
                    className={`px-2.5 py-1 rounded text-[11px] font-medium flex items-center gap-1 transition-colors cursor-pointer whitespace-nowrap ${
                      composerAction === 'code'
                        ? 'bg-[#1D4ED8] text-white'
                        : 'text-[#475569] dark:text-[#B8B3A8]'
                    }`}
                  >
                    <Code2 className="w-3 h-3" />
                    <span>Код / Отладка</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setComposerAction('site')}
                    className={`px-2.5 py-1 rounded text-[11px] font-medium flex items-center gap-1 transition-colors cursor-pointer whitespace-nowrap ${
                      composerAction === 'site'
                        ? 'bg-[#1D4ED8] text-white'
                        : 'text-[#475569] dark:text-[#B8B3A8]'
                    }`}
                  >
                    <Globe className="w-3 h-3" />
                    <span>Сайт</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setComposerAction('project')}
                    className={`px-2.5 py-1 rounded text-[11px] font-medium flex items-center gap-1 transition-colors cursor-pointer whitespace-nowrap ${
                      composerAction === 'project'
                        ? 'bg-[#1D4ED8] text-white'
                        : 'text-[#475569] dark:text-[#B8B3A8]'
                    }`}
                  >
                    <Layers className="w-3 h-3" />
                    <span>Проект</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setComposerAction('science')}
                    className={`px-2.5 py-1 rounded text-[11px] font-medium flex items-center gap-1 transition-colors cursor-pointer whitespace-nowrap ${
                      composerAction === 'science'
                        ? 'bg-[#1D4ED8] text-white'
                        : 'text-[#475569] dark:text-[#B8B3A8]'
                    }`}
                  >
                    <FlaskConical className="w-3 h-3" />
                    <span>Наука / Лаб</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setComposerAction('draw')}
                    className={`px-2.5 py-1 rounded text-[11px] font-medium flex items-center gap-1 transition-colors cursor-pointer whitespace-nowrap ${
                      composerAction === 'draw'
                        ? 'bg-[#1D4ED8] text-white'
                        : 'text-[#475569] dark:text-[#B8B3A8]'
                    }`}
                  >
                    <Palette className="w-3 h-3" />
                    <span>Нарисовать</span>
                  </button>
                </div>

                {composerAction === 'code' && (
                  <div className="flex flex-wrap items-center gap-1.5">
                    <select
                      aria-label="Задача программирования"
                      value={codingTask}
                      onChange={(e) => setCodingTask(e.target.value as any)}
                      className="px-2 py-1 rounded border border-[#E2E8F0] dark:border-[#262A33] bg-white dark:bg-[#121418] text-[11px] text-[#0F172A] dark:text-[#F4F1EA]"
                    >
                      <option value="debug">Отладка / Баг</option>
                      <option value="algorithm">Алгоритм / O(·)</option>
                      <option value="review">Код-ревью</option>
                      <option value="refactor">Рефакторинг</option>
                      <option value="tests">Unit-тесты</option>
                      <option value="backend">Backend / API</option>
                    </select>
                    <select
                      aria-label="Язык программирования"
                      value={codingLang}
                      onChange={(e) => setCodingLang(e.target.value as any)}
                      className="px-2 py-1 rounded border border-[#E2E8F0] dark:border-[#262A33] bg-white dark:bg-[#121418] text-[11px] font-mono text-[#0F172A] dark:text-[#F4F1EA]"
                    >
                      <option value="auto">Auto</option>
                      <option value="typescript">TypeScript</option>
                      <option value="python">Python</option>
                      <option value="javascript">JavaScript</option>
                      <option value="html">HTML/CSS</option>
                      <option value="sql">SQL</option>
                      <option value="cpp">C++</option>
                    </select>
                    <button
                      type="button"
                      onClick={() => setShowCodeContextBox((prev) => !prev)}
                      className={`px-2 py-1 rounded border text-[11px] font-medium cursor-pointer whitespace-nowrap ${
                        showCodeContextBox || codeContextInput.trim()
                          ? 'bg-[#1D4ED8]/10 dark:bg-[#3B82F6]/15 border-[#1D4ED8] text-[#1D4ED8] dark:text-[#93C5FD]'
                          : 'border-[#E2E8F0] dark:border-[#262A33] text-[#475569] dark:text-[#B8B3A8]'
                      }`}
                    >
                      {showCodeContextBox ? 'Скрыть код' : '+ Код / стектрейс'}
                    </button>
                  </div>
                )}

                {composerAction === 'project' && (
                  <select
                    aria-label="Стек проекта"
                    value={projectStack}
                    onChange={(e) => setProjectStack(e.target.value as any)}
                    className="px-2 py-1 rounded border border-[#E2E8F0] dark:border-[#262A33] bg-white dark:bg-[#121418] text-[11px] text-[#0F172A] dark:text-[#F4F1EA]"
                  >
                    <option value="web-multi">Веб-проект (HTML/CSS/JS · Live)</option>
                    <option value="react-ts">React + TypeScript</option>
                    <option value="fullstack">Full-Stack (React + Node.js)</option>
                    <option value="python">Python / Backend</option>
                  </select>
                )}

                {composerAction === 'science' && (
                  <div className="flex items-center gap-1.5">
                    <select
                      aria-label="Научная дисциплина"
                      value={scienceDomain}
                      onChange={(e) => setScienceDomain(e.target.value as any)}
                      className="px-2 py-1 rounded border border-[#E2E8F0] dark:border-[#262A33] bg-white dark:bg-[#121418] text-[11px] text-[#0F172A] dark:text-[#F4F1EA]"
                    >
                      <option value="physics">Физика</option>
                      <option value="chemistry">Химия</option>
                      <option value="math">Математика</option>
                    </select>
                    <select
                      aria-label="Формат научного режима"
                      value={scienceKind}
                      onChange={(e) => setScienceKind(e.target.value as any)}
                      className="px-2 py-1 rounded border border-[#E2E8F0] dark:border-[#262A33] bg-white dark:bg-[#121418] text-[11px] text-[#0F172A] dark:text-[#F4F1EA]"
                    >
                      <option value="both">Теория + Лаборатория</option>
                      <option value="lab">Только лаборатория (Live)</option>
                      <option value="theory">Только теория и вывод</option>
                    </select>
                  </div>
                )}

                {composerAction === 'draw' && (
                  <div className="flex items-center gap-1.5">
                    <select
                      aria-label="Стиль рисунка"
                      value={drawStyle}
                      onChange={(e) => setDrawStyle(e.target.value as any)}
                      className="px-2 py-1 rounded border border-[#E2E8F0] dark:border-[#262A33] bg-white dark:bg-[#121418] text-[11px] text-[#0F172A] dark:text-[#F4F1EA]"
                    >
                      <option value="illustration">Иллюстрация</option>
                      <option value="realistic">Реализм</option>
                      <option value="concept">Концепт-арт</option>
                      <option value="diagram">Научная схема</option>
                      <option value="sketch">Скетч</option>
                    </select>
                    <select
                      aria-label="Соотношение сторон рисунка"
                      value={drawAspectRatio}
                      onChange={(e) => setDrawAspectRatio(e.target.value as any)}
                      className="px-2 py-1 rounded border border-[#E2E8F0] dark:border-[#262A33] bg-white dark:bg-[#121418] text-[11px] font-mono text-[#0F172A] dark:text-[#F4F1EA]"
                    >
                      <option value="1:1">1:1</option>
                      <option value="16:9">16:9</option>
                      <option value="4:3">4:3</option>
                      <option value="3:4">3:4</option>
                      <option value="9:16">9:16</option>
                    </select>
                  </div>
                )}

                {composerAction !== 'draw' && (
                  <button
                    type="button"
                    onClick={() => setShowAttemptBox((prev) => !prev)}
                    className={`px-2.5 py-1 rounded border text-[11px] font-medium transition-colors cursor-pointer ${
                      showAttemptBox || studentAttempt.trim()
                        ? 'bg-[#1D4ED8]/10 dark:bg-[#3B82F6]/15 border-[#1D4ED8] dark:border-[#3B82F6] text-[#1D4ED8] dark:text-[#3B82F6]'
                        : 'border-[#E2E8F0] dark:border-[#262A33] text-[#475569] dark:text-[#B8B3A8] hover:text-[#0F172A] dark:hover:text-[#F4F1EA]'
                    }`}
                  >
                    {showAttemptBox ? 'Скрыть мою попытку' : '+ Моя попытка (Human First)'}
                  </button>
                )}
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

            {showCodeContextBox && composerAction === 'code' && (
              <textarea
                value={codeContextInput}
                onChange={(e) => setCodeContextInput(e.target.value)}
                rows={4}
                spellCheck={false}
                placeholder="Вставьте фрагмент кода, стектрейс ошибки или тест — Архи проверит каждую строку и крайние случаи..."
                className="w-full bg-[#F8FAFC]/80 dark:bg-[#0B0C0E] border border-[#E2E8F0] dark:border-[#262A33] rounded-lg px-4 py-2 font-mono text-xs text-[#0F172A] dark:text-[#E2E8F0] placeholder-[#64748B] dark:placeholder-[#848077] focus:outline-none focus:border-[#1D4ED8] dark:focus:border-[#3B82F6] resize-y"
              />
            )}

            {showAttemptBox && composerAction !== 'draw' && (
              <textarea
                value={studentAttempt}
                onChange={(e) => setStudentAttempt(e.target.value)}
                rows={2}
                placeholder="Опишите вашу гипотезу, выбранный закон или первые шаги решения — Архи проверит именно их..."
                className="w-full bg-[#F8FAFC]/70 dark:bg-[#1A1D23] border border-[#E2E8F0] dark:border-[#262A33] rounded-lg px-4 py-2 text-xs text-[#0F172A] dark:text-[#F4F1EA] placeholder-[#64748B] dark:placeholder-[#848077] focus:outline-none focus:border-[#1D4ED8] dark:focus:border-[#3B82F6] resize-none"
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
                  composerAction === 'draw'
                    ? 'Опишите рисунок для Архи (например: золотая сова над горной обсерваторией)...'
                    : composerAction === 'code'
                    ? 'Опишите баг, алгоритм, API или рефакторинг (при необходимости вставьте код кнопкой «+ Код / стектрейс»)...'
                    : composerAction === 'science'
                    ? 'Опишите явление, теорию или лабораторию (например: титрование уксусной кислоты, орбиты 3 тел, ряды Фурье)...'
                    : composerAction === 'project'
                    ? 'Опишите масштабный проект (например: CRM с аналитикой, канбан-доска, трекер задач, платформа)...'
                    : composerAction === 'site'
                    ? 'Опишите сайт, который должен написать Архи (например: лендинг кофейни, портфолио, трекер)...'
                    : selectedMode === 'reverse'
                    ? 'Объясните тему своими словами так, как будто обучаете Архи...'
                    : activeLang === 'mn'
                    ? 'Архиас асуух асуултаа бичнэ үү...'
                    : activeLang === 'en'
                    ? 'Ask Archie to solve a problem, write a website, or draw something...'
                    : 'Задайте вопрос, попросите построить теорию, создать лабораторию или написать сайт (Enter — отправить)...'
                }
                className="flex-1 bg-[#FFFFFF] dark:bg-[#0B0C0E] border border-[#E2E8F0] dark:border-[#262A33] rounded-lg px-4 py-2.5 text-sm text-[#0F172A] dark:text-[#F4F1EA] placeholder-[#64748B] dark:placeholder-[#848077] focus:outline-none focus:border-[#1D4ED8] dark:focus:border-[#3B82F6] resize-none max-h-32"
              />
              <button
                type="button"
                onClick={toggleVoiceInput}
                className={`p-3 rounded-lg border transition-colors cursor-pointer shrink-0 ${
                  isListening
                    ? 'bg-red-600 text-white border-red-600'
                    : 'border-[#E2E8F0] dark:border-[#262A33] text-[#475569] dark:text-[#B8B3A8] hover:text-[#0F172A] dark:hover:text-[#F4F1EA]'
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
