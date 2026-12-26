import React, { useState, useRef, useEffect, useCallback, useMemo } from 'react';
import {
  Send, Volume2, VolumeX, Copy, Check, RefreshCw,
  AlertCircle, BrainCircuit, Download, Mic, FileDown,
  Globe, Palette, Loader2, X, Layers, FlaskConical, Code2, History, Clock
} from 'lucide-react';
import type {
  TeacherMode,
  ChatMessage,
  UserPlan,
  ActiveAgentMeta,
  SavedConversationMeta,
} from '../types.ts';
import { FLAT_700_DISCOVERIES, type FullDiscovery } from '../data/discoveries700.ts';
import { SUBJECTS, TOTAL_LESSONS_COUNT } from '../data/subjects.ts';
import { KNOWLEDGE_GRAPH_NODES } from '../data/knowledgeGraphData.ts';
import { AGENT_DIVISIONS, BILIMORA_AGENTS, AGENT_BY_ID } from '../data/agentsCatalog.ts';
import { ScientificMarkdown } from './ScientificMarkdown.tsx';
import { getVolatileSessionToken, notifyAuthRequired } from '../services/apiClient.ts';
import {
  buildChatPdfDocument,
  downloadStructuredPdf,
  estimatePdfPages,
  getPdfTitleAndExcerpt,
  shouldDeliverAsPdf,
} from '../utils/pdfExport.ts';
import { MillenniumProofLab, type ExplainStyle } from './MillenniumProofLab.tsx';
import { useLanguage } from '../i18n/LanguageContext.tsx';
import {
  getTeacherModeMeta,
  getLocalizedDivision,
  getLocalizedAgent,
} from '../i18n/agentsTranslations.ts';
import { clearDeviceChat } from '../utils/deviceAccountStore.ts';
import {
  deleteSavedConversation,
  generateConversationId,
  isCloudConversationsActive,
  listSavedConversations,
  loadConversationMessages,
  renameSavedConversation,
  saveConversation,
} from '../services/conversationsStore.ts';
import { SavedConversationsDrawer } from './SavedConversationsDrawer.tsx';
import { DeepResearchMarathonModal } from './DeepResearchMarathonModal.tsx';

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

const QUICK_CHIPS_BY_LANG: Record<'ru' | 'mn' | 'en', Array<{ label: string; query: string }>> = {
  ru: [
    { label: 'Новая формула', query: 'Выведи оригинальную, ранее не публиковавшуюся кандидатную формулу на стыке термодинамики и информации (или физики и биологии), которая могла бы дать серьёзный вклад: выполни анализ размерностей СИ (теорема Бакингема), выведи её из первых принципов, проверь 3 предельных перехода к известным законам, попытайся опровергнуть её контрпримером и предложи конкретный проверяемый эксперимент.' },
    { label: 'Отладка / Алгоритм', query: '[CODE_TASK:algorithm,lang=typescript] Спроектируй и реализуй быстрый LRU-кеш с TTL ($O(1)$ get/put) на TypeScript, разбери инварианты, граничные случаи и добавь 4 unit-теста.' },
    { label: 'Лаб по физике', query: '[SCIENCE_LAB:domain=physics,kind=both] Построй теорию и интерактивную лабораторию по физике: заряженная частица в скрещённых электрическом и магнитном полях (сила Лоренца, РК4, циклотронный радиус, контроль сохранения энергии и CSV-экспорт)' },
    { label: 'Лаб по химии', query: '[SCIENCE_LAB:domain=chemistry,kind=both] Построй теорию и интерактивную лабораторию по химии: кислотно-основное титрование и буферные растворы (уравнение Гендерсона–Хассельбаха, кривая pH, смена цвета индикатора в колбе и экспорт замеров)' },
    { label: 'Лаб по математике', query: '[SCIENCE_LAB:domain=math,kind=both] Построй теорию и интерактивную лабораторию по математике: ряды Фурье, эпициклы и явление Гиббса с живым спектром гармоник и ошибкой аппроксимации' },
    { label: 'Масштабный проект', query: 'Спроектируй и напиши полноценный многофайловый веб-проект: интерактивная канбан-доска и аналитика задач (index.html, styles.css, src/store.js, src/app.js) с фильтрами, приоритетами, тёмной темой и сохранением в localStorage' },
    { label: 'Сделать сайт', query: 'Напиши современный адаптивный сайт-портфолио для разработчика с тёмной темой, проектами, анимациями и формой обратной связи' },
    { label: 'Нарисовать', query: 'Нарисуй футуристическую космическую обсерваторию под звёздным небом и северным сиянием' },
  ],
  mn: [
    { label: 'Шинэ томьёо', query: 'Термодинамик ба мэдээллийн онолын (эсвэл физик ба биологийн) зааг дээр өмнө нь байгаагүй шинэ кандидат томьёо гаргаж, СИ нэгжийн шинжилгээ (Бакингемийн Π-теорем), анхны зарчмын гаргалгаа, 3 хязгаарын шилжилт, эсрэг жишээ болон туршилтаар шалгах төлөвлөгөөг бичнэ үү.' },
    { label: 'Алгоритм / Код', query: '[CODE_TASK:algorithm,lang=typescript] TypeScript дээр $O(1)$ хугацааны LRU cache (TTL-тэй) бичиж, инвариант болон 4 unit-тест хавсаргана уу.' },
    { label: 'Физикийн лаб', query: '[SCIENCE_LAB:domain=physics,kind=both] Физикийн интерактив лаборатори ба онол бүтээнэ үү: гармоник болон унтралттай хэлбэлзэл, фазын хөрөг, РК4 тоон шийд' },
    { label: 'Химийн лаб', query: '[SCIENCE_LAB:domain=chemistry,kind=both] Химийн интерактив лаборатори ба онол бүтээнэ үү: хүчил-шүлтийн титрлэлт ба pH муруй' },
    { label: 'Математикийн лаб', query: '[SCIENCE_LAB:domain=math,kind=both] Математикийн интерактив лаборатори ба онол бүтээнэ үү: Фурьегийн цуваа ба гармоник спектр' },
    { label: 'Том төсөл', query: 'Олон файлтай бүрэн вэб төсөл бичнэ үү (index.html, styles.css, src/app.js): даалгавар болон аналитикийн интерактив самбар' },
    { label: 'Вэбсайт хийх', query: 'Сайн дизайнтай орчин үеийн танилцуулга вэбсайт HTML/CSS/JS кодоор бичиж өгнө үү' },
    { label: 'Зураг зурах', query: 'Зураг зур: Монголын тал нутгийн дээрх сүүн зам ба оддын ажиглалтын станц' },
  ],
  en: [
    { label: 'Novel formula', query: 'Derive an original candidate formula at the boundary of thermodynamics and information (or physics and biology) with potential high impact: perform SI dimensional analysis (Buckingham Π-theorem), derive it from first principles, verify 3 classical limits, attempt a counterexample, and propose a falsifiable experiment.' },
    { label: 'Code / Algorithm', query: '[CODE_TASK:algorithm,lang=typescript] Design and implement an $O(1)$ TTL-aware LRU cache in TypeScript with invariants, edge cases, and 4 unit tests.' },
    { label: 'Physics Lab', query: '[SCIENCE_LAB:domain=physics,kind=both] Formulate the theory and build an interactive physics lab: coupled oscillators & normal modes with RK4 integration, phase portrait, energy conservation telemetry, and CSV export' },
    { label: 'Chemistry Lab', query: '[SCIENCE_LAB:domain=chemistry,kind=both] Formulate the theory and build an interactive chemistry lab: acid-base titration & Henderson-Hasselbalch buffer curve with indicator color transition and equivalence detector' },
    { label: 'Math Lab', query: '[SCIENCE_LAB:domain=math,kind=both] Formulate the theory and build an interactive math lab: Fourier series epicycles, harmonic spectrum, and Gibbs overshoot analyzer' },
    { label: 'Full Project', query: 'Design and build a complete multi-file web project (index.html, styles.css, src/store.js, src/app.js): interactive task & analytics workspace with filters, dark theme, and localStorage persistence' },
    { label: 'Build a Website', query: 'Create a complete responsive modern landing page website in a single HTML file with dark theme and interactive features' },
    { label: 'Draw Artwork', query: 'Draw a luminous cyberpunk science observatory perched above misty mountains' },
  ],
};

const MODE_IDS: TeacherMode[] = [
  'teacher', 'socrates', 'checker', 'examiner', 'trainer', 'researcher',
  'reverse', 'proof', 'architect', 'debater', 'inventor', 'challenge',
];

const FOLLOW_UP_SUGGESTIONS_BY_LANG: Record<'ru' | 'mn' | 'en', string[]> = {
  ru: [
    'Приведи строгое математическое доказательство',
    'Объясни эту концепцию на жизненном примере',
    'Дай сложную олимпиадную задачу по этой теме',
    'В чём заключаются границы применимости этого закона?',
  ],
  mn: [
    'Математикийн нарийн баталгаа гаргаж өгөөч',
    'Энэ ойлголтыг амьдралын жишээн дээр тайлбарлаач',
    'Энэ сэдвээр олимпиадын хүнд бодлого өгөөч',
    'Энэ хуулийн үйлчлэх хязгаар юу вэ?',
  ],
  en: [
    'Provide a rigorous mathematical proof',
    'Explain this concept with an everyday example',
    'Give me a challenging Olympiad-level problem on this topic',
    'What are the boundary conditions of this law?',
  ],
};

const MODE_STARTERS_BY_LANG: Record<'ru' | 'mn' | 'en', Partial<Record<TeacherMode, Array<{ label: string; query: string }>>>> = {
  ru: {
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
      { label: 'Доказать иррациональность √2', query: 'Покажи строгое доказательство иррациональности √2 от противного: сначала интуиция «как ребёнку», затем формальные шаги, проверка и вердикт рецензента.' },
      { label: 'Базельская задача (π²/6)', query: 'Докажи Базельскую задачу $\\sum_{n=1}^{\\infty} 1/n^2 = \\pi^2/6$ с проверкой частичных сумм и строгостью каждого шага.' },
      { label: '7 задач тысячелетия', query: 'Сравни статус всех 7 задач тысячелетия Института Клэя: назови единственную решённую и кратко объясни суть остальных 6 как ребёнку.' },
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
  },
  mn: {
    socrates: [
      { label: 'Сократ: мөргөлтийн импульс', query: 'Бодлого: 2 кг масстай бөмбөг 6 м/с хурдтай нисэж хананаас уян ойно. Хариуг нь хэлэлгүй эхний чиглүүлэх асуултаа тавиарай.' },
    ],
    reverse: [
      { label: 'Ньютоны 2-р хуулийг тайлбарлая', query: 'Миний тайлбарыг шалгаач: Ньютоны хоёрдугаар хууль бол хүч нь масс ба хурдатгалын үржвэр бөгөөд масс нь өөрчлөгддөг пуужинд ч яг тэр хэвээр үйлчилдэг.' },
      { label: 'Градиент уруудлыг тайлбарлая', query: 'Миний тайлбарыг шалгаач: градиент уруудал нь уламжлалын эсрэг чигт алхсаар ямар ч функцийн глобал минимумыг үргэлж олдог.' },
    ],
    checker: [
      { label: 'Тэмдгийн алдаатай бодолт шалгах', query: 'x² - 5x + 6 = 0 тэгшитгэлийн миний бодолтыг шалгаач: Виетийн теоремоор язгууруудын нийлбэр -5, үржвэр 6 тул язгуурууд -2 ба -3.' },
    ],
    proof: [
      { label: '√2-ийн иррациональ баталгаа', query: '√2 тоо иррациональ болохыг эсрэгээс нь нарийн баталж харуулна уу: эхлээд «хүүхдэд шиг» ойлгомжтой санаа, дараа нь формал алхмууд ба шүүмжлэгчийн дүгнэлт.' },
      { label: 'Базелийн бодлого (π²/6)', query: 'Базелийн бодлого $\\sum_{n=1}^{\\infty} 1/n^2 = \\pi^2/6$-г хэсэгчилсэн нийлбэрийн шалгалттайгаар алхам бүрээр нь баталж өгнө үү.' },
      { label: 'Мянганы 7 бодлого', query: 'Клэй хүрээлэнгийн Мянганы 7 бодлогын статусыг харьцуулаач: шийдэгдсэн цорын ганц бодлогыг нэрлээд үлдсэн 6-г нь хүүхдэд ойлгомжтойгоор тайлбарла.' },
    ],
    architect: [
      { label: 'Кэш ба дарааллын архитектур', query: '50,000 сурагчид зориулсан гэмтэлд тэсвэртэй тестийн систем зохиомжилъё: задралыг юунаас эхлэх вэ, гол нарийн цэгүүд хаана байна?' },
    ],
    debater: [
      { label: 'Маргаан: «энтропи зүгээр л эмх замбараагүй байдал»', query: 'Энэ эшлэлийг няцаагаач: «Энтропи бол зүгээр л эмх замбараагүй байдал учраас амьд организм термодинамикийн 2-р хуулийг зөрчдөг».' },
    ],
    inventor: [
      { label: 'Санаа: уруудах үеийн рекупераци', query: 'Анхдагч зарчмаар инженерчлэлийн санааг үнэлээч: хотод цахилгаан дугуйг зөвхөн сэргээх тоормосоор бүрэн цэнэглэж чадах уу?' },
    ],
    challenge: [
      { label: 'Салбар хоорондын сорилт', query: 'Физик ба мэдээлэл зүйн уулзвар дээрх стандарт бус 1 бодлого өгөөч. Бодолтыг нь бүү хэлээрэй — миний таамаглалыг хүлээ!' },
    ],
  },
  en: {
    socrates: [
      { label: 'Socrates: elastic collision', query: 'Problem: a 2 kg ball travels at 6 m/s and bounces elastically off a wall. Ask me the first guiding question without giving away the answer.' },
    ],
    reverse: [
      { label: 'I will explain Newton’s 2nd law', query: 'Audit my explanation: Newton’s second law means force equals mass times acceleration, and always holds in that form even for variable-mass rockets.' },
      { label: 'I will explain gradient descent', query: 'Audit my explanation: gradient descent always finds the global minimum of any function by stepping opposite the derivative.' },
    ],
    checker: [
      { label: 'Audit sign error in roots', query: 'Check my solution to x² - 5x + 6 = 0: by Vieta’s formulas the sum of roots is -5 and product is 6, so the roots are -2 and -3.' },
    ],
    proof: [
      { label: 'Prove √2 is irrational', query: 'Show a rigorous proof by contradiction that √2 is irrational: first an ELI7 intuition, then formal steps, sanity check, and reviewer verdict.' },
      { label: 'Basel problem (π²/6)', query: 'Prove the Basel problem $\\sum_{n=1}^{\\infty} 1/n^2 = \\pi^2/6$ with partial sum verification and step-by-step rigor.' },
      { label: '7 Millennium Prize Problems', query: 'Compare the status of all 7 Clay Millennium Prize Problems: name the single solved one and explain the other 6 like I’m 7.' },
    ],
    architect: [
      { label: 'Cache & queue architecture', query: 'Let’s design a fault-tolerant exam platform for 50,000 concurrent students: where do we start decomposing and where are the bottlenecks?' },
    ],
    debater: [
      { label: 'Challenge: "entropy is just chaos"', query: 'Refute this claim: "Entropy is merely disorder, so living organisms violate the second law of thermodynamics."' },
    ],
    inventor: [
      { label: 'Idea: downhill regen braking', query: 'Evaluate this engineering idea from first principles: can an urban e-bike run purely on regenerative braking energy?' },
    ],
    challenge: [
      { label: 'Cross-disciplinary challenge', query: 'Give me 1 non-standard problem combining physics and computer science. Do not reveal the solution — wait for my hypothesis!' },
    ],
  },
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
  const { lang, tr } = useLanguage();
  const [selectedMode, setSelectedMode] = useState<TeacherMode>(selectedModeOverride || 'teacher');
  const [internalAgentId, setInternalAgentId] = useState<string>(selectedAgentId || 'auto');
  const activeAgentId = selectedAgentId ?? internalAgentId;
  const setActiveAgentId = (id: string) => {
    setInternalAgentId(id);
    onSelectAgentId?.(id);
  };
  const selectedAgentProfile = activeAgentId !== 'auto' ? AGENT_BY_ID[activeAgentId] : undefined;
  const localizedSelectedAgent = selectedAgentProfile ? getLocalizedAgent(selectedAgentProfile, lang) : undefined;

  const [answerStyle, setAnswerStyle] = useState<ExplainStyle>('academic');
  const [deepReasoning, setDeepReasoning] = useState<boolean>(false);
  const [showProofLab, setShowProofLab] = useState<boolean>(selectedModeOverride === 'proof');
  const [aiVersion] = useState<'ultra-3.8' | 'pro-3.8' | 'academic-3.5'>('ultra-3.8');
  const [activeLang, setActiveLang] = useState<'ru' | 'mn' | 'en'>(lang);

  useEffect(() => {
    setActiveLang(lang);
  }, [lang]);

  const [showAttemptBox, setShowAttemptBox] = useState<boolean>(true);
  const [studentAttempt, setStudentAttempt] = useState<string>('');
  const [independenceMode, setIndependenceMode] = useState<'auto' | 'independent' | 'socrates' | 'guided' | 'demonstration'>('auto');
  const [isListening, setIsListening] = useState(false);
  const recognitionRef = useRef<any>(null);

  const [composerAction, setComposerAction] = useState<'chat' | 'code' | 'site' | 'project' | 'science' | 'draw'>('chat');
  const [codingTask, setCodingTask] = useState<'debug' | 'algorithm' | 'review' | 'refactor' | 'tests' | 'backend' | 'full_app' | 'architecture'>('debug');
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

  const getWelcomeGreeting = () =>
    tr(
      'Привет! Я **Архи**, создал меня **Амаржаргал**. Помогаю разбираться в науке, умею писать готовые сайты с живым предпросмотром, говорить голосом и делать рисунки. Что создадим или разберём?',
      'Сайн байна уу! Намайг **Архи** гэдэг, намайг **Амаржаргал** бүтээсэн. Би шинжлэх ухаан ойлгоход тусалж, шууд урьдчилан харах боломжтой вэбсайт бичиж, дуугаар ярьж, зураг зурж чадна. Юуг бүтээж эсвэл судлах вэ?',
      'Hello! I am **Archie**, created by **Amarjargal**. I help master science, build interactive websites and labs with live preview, speak aloud, and generate illustrations. What shall we explore or create?'
    );

  const [messages, setMessages] = useState<ChatMessage[]>(() => [
    {
      id: 'welcome',
      role: 'model',
      text: getWelcomeGreeting(),
      timestamp: tr('Сейчас', 'Одоо', 'Now'),
      mode: 'teacher',
    },
  ]);

  useEffect(() => {
    clearDeviceChat();
  }, []);
  const [inputValue, setInputValue] = useState(initialPrompt || '');
  const [isLoading, setIsLoading] = useState(false);
  const [loadingLabel, setLoadingLabel] = useState('');
  const [loadingElapsedSec, setLoadingElapsedSec] = useState(0);
  const userCancelledRef = useRef(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [exportingPdfId, setExportingPdfId] = useState<string | null>(null);
  const [expandedLongMsgIds, setExpandedLongMsgIds] = useState<Record<string, boolean>>({});
  const autoPdfTriggeredRef = useRef<Set<string>>(new Set());
  const [isConversationsOpen, setIsConversationsOpen] = useState(false);
  const [savedConversations, setSavedConversations] = useState<SavedConversationMeta[]>([]);
  const [loadingConversations, setLoadingConversations] = useState(false);
  const [activeConversationId, setActiveConversationId] = useState<string | null>(null);
  const activeConversationCreatedAtRef = useRef<string | null>(null);
  const activeConversationIsResearchRef = useRef<boolean>(false);
  const activeConversationResearchIdRef = useRef<string | undefined>(undefined);
  const [isMarathonOpen, setIsMarathonOpen] = useState(false);
  const [speakingMessageId, setSpeakingMessageId] = useState<string | null>(null);
  const [ttsLoadingId, setTtsLoadingId] = useState<string | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const chatFeedRef = useRef<HTMLDivElement>(null);
  const prevMsgCountRef = useRef<number>(1);
  const sendHandlerRef = useRef<(overridePrompt?: string) => void>(() => {});
  const handleSpeakRef = useRef<(text: string, msgId: string) => void>(() => {});
  const stableAskArchiFix = useCallback((fixPrompt: string) => {
    sendHandlerRef.current(fixPrompt);
  }, []);

  const agentOptgroups = useMemo(
    () =>
      AGENT_DIVISIONS.map((div) => {
        const divTr = getLocalizedDivision(div, lang);
        return (
          <optgroup key={div.id} label={`${div.code} · ${divTr.title}`}>
            {BILIMORA_AGENTS.filter((a) => a.divisionId === div.id).map((agent) => {
              const agTr = getLocalizedAgent(agent, lang);
              return (
                <option key={agent.id} value={agent.id}>
                  {agTr.name} — {agTr.purpose}
                </option>
              );
            })}
          </optgroup>
        );
      }),
    [lang]
  );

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
    const feed = chatFeedRef.current;
    if (!feed) return;
    const isNewMessage = messages.length > prevMsgCountRef.current;
    prevMsgCountRef.current = messages.length;
    const distFromBottom = feed.scrollHeight - feed.scrollTop - feed.clientHeight;
    if (!isNewMessage && distFromBottom > 180) return;
    const raf = requestAnimationFrame(() => {
      if (chatFeedRef.current) {
        chatFeedRef.current.scrollTop = chatFeedRef.current.scrollHeight;
      }
    });
    return () => cancelAnimationFrame(raf);
  }, [messages, isLoading]);

  useEffect(() => {
    if (!isLoading) {
      setLoadingElapsedSec(0);
      return;
    }
    const startedAt = Date.now();
    setLoadingElapsedSec(0);
    const timer = window.setInterval(() => {
      setLoadingElapsedSec(Math.floor((Date.now() - startedAt) / 1000));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [isLoading]);

  const refreshSavedConversations = useCallback(async () => {
    setLoadingConversations(true);
    try {
      const list = await listSavedConversations();
      setSavedConversations(list);
    } finally {
      setLoadingConversations(false);
    }
  }, []);

  useEffect(() => {
    void refreshSavedConversations();
  }, [refreshSavedConversations]);

  useEffect(() => {
    if (isConversationsOpen) {
      void refreshSavedConversations();
    }
  }, [isConversationsOpen, refreshSavedConversations]);

  useEffect(() => {
    const hasUserMessage = messages.some((m) => m.role === 'user' && m.text.trim().length > 0);
    const stillStreaming = messages.some((m) => m.isStreaming);
    if (!hasUserMessage || stillStreaming || isLoading) return;

    const timer = window.setTimeout(() => {
      const convId = activeConversationId || generateConversationId();
      if (!activeConversationId) {
        setActiveConversationId(convId);
      }
      if (!activeConversationCreatedAtRef.current) {
        activeConversationCreatedAtRef.current = new Date().toISOString();
      }
      void saveConversation({
        id: convId,
        messages,
        mode: selectedMode,
        createdAt: activeConversationCreatedAtRef.current,
        isResearch: activeConversationIsResearchRef.current,
        researchSessionId: activeConversationResearchIdRef.current,
      }).then((savedMeta) => {
        if (!savedMeta) return;
        setSavedConversations((prev) => [
          savedMeta,
          ...prev.filter((c) => c.id !== savedMeta.id),
        ]);
      });
    }, 800);

    return () => window.clearTimeout(timer);
  }, [messages, isLoading, selectedMode, activeConversationId]);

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
      tr('# Диалог с Архи (Bilimora)', '# Архитай хийсэн харилцан яриа (Bilimora)', '# Conversation with Archie (Bilimora)'),
      `*${tr('Дата экспорта', 'Экспортын огноо', 'Exported')}: ${new Date().toLocaleString(lang === 'mn' ? 'mn-MN' : lang === 'en' ? 'en-US' : 'ru-RU')}*`,
      `*${tr('Создатель Архи и платформы Bilimora: Амаржаргал.', 'Архи болон Bilimora платформын бүтээгч: Амаржаргал.', 'Creator of Archie & Bilimora: Amarjargal.')}*\n`,
      '---',
      ...messages.map((m) => {
        const displayText =
          m.id === 'welcome'
            ? getWelcomeGreeting()
            : m.id === 'welcome-reset'
            ? tr(
                'Чат очищен. Спрашивай любую тему, заказывай сайт или проси нарисовать рисунок.',
                'Яриаг цэвэрлэлээ. Аль ч сэдвээр асууж, вэбсайт эсвэл зураг захиалаарай.',
                'Chat cleared. Ask any topic, request a website, or ask me to draw.'
              )
            : m.text;
        const author =
          m.role === 'user'
            ? tr('### Вы', '### Та', '### You')
            : tr('### Архи (ИИ)', '### Архи (AI)', '### Archie (AI)');
        return `${author} (${m.timestamp})\n\n${displayText}\n\n---`;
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

    if (
      q === 'это я' ||
      q === 'я амаржаргал' ||
      q.includes('меня зовут амаржаргал') ||
      q === 'би амаржаргал' ||
      q === 'энэ би байна' ||
      q === 'i am amarjargal' ||
      q === "it's me"
    ) {
      return tr(
        'Здравствуй, Амаржаргал! Готов к разбору задач и фундаментальных принципов. Над какой темой поработаем?',
        'Сайн уу, Амаржаргал! Бодлого болон суурь зарчмуудыг задлан шинжлэхэд бэлэн байна. Ямар сэдвээр ажиллах вэ?',
        'Hello, Amarjargal! Ready to analyze problems and first principles. Which topic shall we work on?'
      );
    }

    if (
      q === 'почему?' ||
      q === 'почему' ||
      q === 'почему так?' ||
      q === 'яагаад?' ||
      q === 'яагаад' ||
      q === 'why?' ||
      q === 'why'
    ) {
      if (
        lastModelMsg.includes('небо') ||
        lastUserMsg.includes('небо') ||
        lastModelMsg.includes('тэнгэр') ||
        lastUserMsg.includes('тэнгэр') ||
        lastModelMsg.includes('sky') ||
        lastUserMsg.includes('sky')
      ) {
        return tr(
          'Из-за рэлеевского рассеяния: коротковолновый синий свет рассеивается молекулами атмосферы в ~16 раз сильнее красного ($I \\propto 1/\\lambda^4$).',
          'Рэлейн сарнилаас болж: богино долгионы хөх гэрэл агаар мандлын молекулуудад улаан гэрлээс ~16 дахин хүчтэй сарнидаг ($I \\propto 1/\\lambda^4$).',
          'Due to Rayleigh scattering: short-wavelength blue light is scattered by atmospheric molecules ~16x more strongly than red light ($I \\propto 1/\\lambda^4$).'
        );
      }
      return tr(
        'Этот процесс определяется фундаментальными законами природы: сохранением энергии, импульса и симметриями пространства-времени.',
        'Энэ үйл явц нь байгалийн суурь хуулиудаар тодорхойлогдоно: энерги, импульс хадгалагдах болон орон зай-цаг хугацааны тэгш хэм.',
        'This process is governed by fundamental physical laws: conservation of energy, momentum, and spacetime symmetries.'
      );
    }

    if (
      q.includes('почему небо голубое') ||
      q.includes('почему небо синее') ||
      q.includes('тэнгэр яагаад цэнхэр') ||
      q.includes('why is the sky blue')
    ) {
      return tr(
        '### Почему небо голубое?\n\n1. **Рэлеевское рассеяние:** Молекулы азота и кислорода рассеивают свет пропорционально $1/\\lambda^4$.\n2. **Короткие волны:** Синий свет ($\\approx 450$ нм) рассеивается примерно в 16 раз интенсивнее красного ($\\approx 700$ нм).\n3. **Восприятие глаза:** Колбочки сетчатки более чувствительны к синей области, чем к фиолетовой.',
        '### Тэнгэр яагаад цэнхэр харагддаг вэ?\n\n1. **Рэлейн сарнил:** Азот ба хүчилтөрөгчийн молекулууд гэрлийг $1/\\lambda^4$-тэй пропорционалаар сарниулдаг.\n2. **Богино долгион:** Хөх гэрэл ($\\approx 450$ нм) улаанаас ($\\approx 700$ нм) ойролцоогоор 16 дахин хүчтэй сарнина.\n3. **Хүний нүдний мэдрэг чанар:** Торлог бүрхэвчийн конус эсүүд ягаан гэрлээс илүү хөх мужид мэдрэмтгий байдаг.',
        '### Why Is the Sky Blue?\n\n1. **Rayleigh Scattering:** Nitrogen and oxygen molecules scatter light proportionally to $1/\\lambda^4$.\n2. **Short Wavelengths:** Blue light ($\\approx 450$ nm) scatters roughly 16 times more strongly than red ($\\approx 700$ nm).\n3. **Human Vision:** Retinal cones are much more sensitive to blue wavelengths than to violet.'
      );
    }

    if (
      q === 'привет' ||
      q === 'привет!' ||
      q === 'здравствуй' ||
      q === 'здравствуйте' ||
      q === 'hello' ||
      q === 'hi' ||
      q === 'hey'
    ) {
      return tr(
        'Привет! На связи. Готов разобрать любую задачу, научную концепцию или формулу.',
        'Сайн байна уу! Би холбогдлоо. Ямар ч бодлого, шинжлэх ухааны ойлголт эсвэл томьёог тайлбарлахад бэлэн.',
        'Hello! Ready to break down any problem, scientific concept, or formula with you.'
      );
    }

    if (
      q.includes('кто тебя обучил') ||
      q.includes('кто тебя создал') ||
      q.includes('кто тебя сделал') ||
      q.includes('кто твой создатель') ||
      q.includes('кто автор') ||
      q.includes('кто разработчик') ||
      q === 'кто ты' ||
      q === 'кто ты?' ||
      q.includes('хэн чамайг бүтээсэн') ||
      q.includes('чи хэн бэ') ||
      q.includes('who created you') ||
      q.includes('who made you') ||
      q === 'who are you' ||
      q === 'who are you?'
    ) {
      return tr(
        'Меня создал **Амаржаргал**. Я — **Архи**, его ИИ-наставник на платформе **Bilimora**: обучаю самостоятельному мышлению, пишу готовые сайты, говорю голосом и делаю рисунки.',
        'Намайг **Амаржаргал** бүтээсэн. Би **Bilimora** платформ дээрх түүний хиймэл оюун багш **Архи**: бие даасан сэтгэлгээнд сургаж, вэбсайт бичиж, дуугаар ярьж, зураг зурдаг.',
        'I was created by **Amarjargal**. I am **Archie**, his AI mentor on **Bilimora**: teaching first-principles thinking, building interactive sites, speaking aloud, and generating illustrations.'
      );
    }

    if (
      q.includes('2x²') ||
      q.includes('x²') ||
      (q.includes('уравнен') && q.includes('реши')) ||
      q.includes('дискриминант') ||
      q.includes('квадрат тэгшитгэл') ||
      q.includes('quadratic equation')
    ) {
      return tr(
        `### Решение квадратного уравнения $2x^2 + 5x - 3 = 0$\n\n1. **Дискриминант:**\n$$D = b^2 - 4ac = 5^2 - 4 \\cdot 2 \\cdot (-3) = 49 = 7^2$$\n\n2. **Корни:**\n$$x_{1,2} = \\frac{-5 \\pm 7}{4} \\Rightarrow x_1 = 0.5,\\; x_2 = -3$$`,
        `### Квадрат тэгшитгэл бодох $2x^2 + 5x - 3 = 0$\n\n1. **Дискриминант:**\n$$D = b^2 - 4ac = 5^2 - 4 \\cdot 2 \\cdot (-3) = 49 = 7^2$$\n\n2. **Шийдүүд:**\n$$x_{1,2} = \\frac{-5 \\pm 7}{4} \\Rightarrow x_1 = 0.5,\\; x_2 = -3$$`,
        `### Solving Quadratic Equation $2x^2 + 5x - 3 = 0$\n\n1. **Discriminant:**\n$$D = b^2 - 4ac = 5^2 - 4 \\cdot 2 \\cdot (-3) = 49 = 7^2$$\n\n2. **Roots:**\n$$x_{1,2} = \\frac{-5 \\pm 7}{4} \\Rightarrow x_1 = 0.5,\\; x_2 = -3$$`
      );
    }

    const graphMatch = KNOWLEDGE_GRAPH_NODES.find(
      (n) =>
        n.title.toLowerCase().includes(q) ||
        (q.length > 4 && n.essence.toLowerCase().includes(q))
    );
    if (graphMatch) {
      return tr(
        `### 🧭 Справка из Графа знаний Bilimora: ${graphMatch.title}\n\n**Ключевая формула:** ${graphMatch.coreFormula}\n\n**Суть:** ${graphMatch.essence}\n\n**Границы:** ${graphMatch.boundaryConditions}`,
        `### 🧭 Bilimora Мэдлэгийн графаас лавлагаа: ${graphMatch.title}\n\n**Гол томьёо:** ${graphMatch.coreFormula}\n\n**Мөн чанар:** ${graphMatch.essence}\n\n**Хязгаар:** ${graphMatch.boundaryConditions}`,
        `### 🧭 Bilimora Knowledge Graph Reference: ${graphMatch.title}\n\n**Core formula:** ${graphMatch.coreFormula}\n\n**Essence:** ${graphMatch.essence}\n\n**Boundaries:** ${graphMatch.boundaryConditions}`
      );
    }

    for (const sub of SUBJECTS) {
      const lesson = sub.sampleLessons.find(
        (l) => l.title.toLowerCase().includes(q) || (q.length > 4 && l.summary.toLowerCase().includes(q))
      );
      if (lesson) {
        return tr(
          `### 📚 Урок из базы Bilimora (${TOTAL_LESSONS_COUNT} уроков): ${lesson.title}\n\n**Предмет:** ${sub.name} (${lesson.gradeLevel})\n\n${lesson.summary}\n\n${lesson.theory.map((t) => `- ${t}`).join('\n')}`,
          `### 📚 Bilimora сангийн хичээл (${TOTAL_LESSONS_COUNT} хичээл): ${lesson.title}\n\n**Хичээл:** ${sub.name} (${lesson.gradeLevel})\n\n${lesson.summary}\n\n${lesson.theory.map((t) => `- ${t}`).join('\n')}`,
          `### 📚 Bilimora Lesson (${TOTAL_LESSONS_COUNT} lessons): ${lesson.title}\n\n**Subject:** ${sub.name} (${lesson.gradeLevel})\n\n${lesson.summary}\n\n${lesson.theory.map((t) => `- ${t}`).join('\n')}`
        );
      }
      const mod = sub.modules.find((m) => m.toLowerCase().includes(q) || (q.length > 4 && sub.name.toLowerCase().includes(q)));
      if (mod) {
        return tr(
          `### 📖 Курс «${sub.name}» (база ${TOTAL_LESSONS_COUNT} уроков): ${mod}\n\n${sub.description}\n\n**Модули:** ${sub.modules.join(' · ')}`,
          `### 📖 «${sub.name}» курс (${TOTAL_LESSONS_COUNT} хичээлийн сан): ${mod}\n\n${sub.description}\n\n**Модулиуд:** ${sub.modules.join(' · ')}`,
          `### 📖 Course "${sub.name}" (${TOTAL_LESSONS_COUNT} lessons): ${mod}\n\n${sub.description}\n\n**Modules:** ${sub.modules.join(' · ')}`
        );
      }
    }

    const match = FLAT_700_DISCOVERIES.find((d: FullDiscovery) =>
      d.discovery.toLowerCase().includes(q) ||
      d.who.toLowerCase().includes(q) ||
      (q.length > 4 && d.explanation.toLowerCase().includes(q))
    );

    if (match) {
      const yearLabel =
        match.year < 0
          ? `${Math.abs(match.year)} ${tr('до н.э.', 'МЭӨ', 'BCE')}`
          : `${match.year} ${tr('г.', 'он', '')}`.trim();
      return tr(
        `### ${match.discovery} (${yearLabel})\n\n**Первооткрыватель:** ${match.who}\n\n**Суть:**\n${match.explanation}\n\n**Значение:**\n${match.significance}`,
        `### ${match.discovery} (${yearLabel})\n\n**Нээлт хийгч:** ${match.who}\n\n**Мөн чанар:**\n${match.explanation}\n\n**Ач холбогдол:**\n${match.significance}`,
        `### ${match.discovery} (${yearLabel})\n\n**Discoverer:** ${match.who}\n\n**Essence:**\n${match.explanation}\n\n**Significance:**\n${match.significance}`
      );
    }

    return tr(
      `Не получилось связаться с сервером для ответа на «${text}». Попробуй отправить сообщение ещё раз через пару секунд.`,
      `«${text}» асуултад хариулахын тулд сервертэй холбогдож чадсангүй. Хэдэн секундийн дараа дахин оролдоно уу.`,
      `Could not reach the server to answer "${text}". Please try sending again in a moment.`
    );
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

  const handleSendMessage = async (
    textToSend?: string,
    overrides?: {
      mode?: TeacherMode;
      answerStyle?: ExplainStyle;
      deepReasoning?: boolean;
    }
  ) => {
    const text = (textToSend || inputValue).trim();
    if (!text || isLoading) return;
    const requestedMode = overrides?.mode ?? selectedMode;
    const requestedStyle = overrides?.answerStyle ?? answerStyle;
    const requestedDeep = overrides?.deepReasoning ?? deepReasoning;

    if (onConsumeRequest && !onConsumeRequest()) {
      setMessages((prev) => [
        ...prev,
        {
          id: `quota-exceeded-${Date.now()}`,
          role: 'model',
          text: tr(
            `Дневной лимит запросов (${maxRequests}) исчерпан.`,
            `Өдрийн хүсэлтийн хязгаар (${maxRequests}) дууслаа.`,
            `Daily request limit (${maxRequests}) reached.`
          ),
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
      /(?:лаборатори[яюий]|построй\s+теори|создай\s+теори|выведи\s+теори|interactive\s+.*lab|интерактив\s+лаборатори)/i.test(text);
    const isProjectPrompt =
      composerAction === 'project' ||
      /(\bмасштабн|\bмногофайлов|multi[-\s]?file|full[-\s]?stack|фулл?стек|\bsaas\b|\bcrm\b|\berp\b|\bdashboard\b|дашборд|олон\s+файлтай)/i.test(
        text
      );
    const isWebsitePrompt =
      composerAction === 'site' ||
      (!isProjectPrompt &&
        !isSciencePrompt &&
        composerAction !== 'code' &&
        /(\bсайт|\bлендинг|веб[-\s]?страниц|\bhtml\b|напиши\s+сайт|сделай\s+сайт|создай\s+сайт|\bwebsite\b|вэбсайт)/i.test(
          text
        ));
    const isCodePrompt = composerAction === 'code' || text.includes('[CODE_TASK:');
    const isDeepDiscoveryPrompt =
      requestedMode === 'proof' ||
      requestedMode === 'inventor' ||
      requestedMode === 'researcher' ||
      requestedStyle === 'deep' ||
      requestedDeep ||
      /(?:нов[а-яё]*\s+формул|ормул|формул[а-яё]*|гипотез|гепотиз|гепотез|докаж[ие]|доказательств|теорем|вывед[ие]\s+.*формул|не\s+существ|novel\s+formula|conjecture|hypothesis|prove\s+it|derive\s+.*formula|шинэ\s+томьёо|таамаглал|батал)/i.test(
        text
      );

    const attemptLabel = tr('Моя попытка', 'Миний оролдлого', 'My attempt');
    const formattedUserText = [
      text,
      trimmedCodeContext
        ? `\`\`\`${codingLang === 'auto' ? '' : codingLang}\n${trimmedCodeContext}\n\`\`\``
        : '',
      trimmedAttempt ? `${attemptLabel}: ${trimmedAttempt}` : '',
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
    userCancelledRef.current = false;
    setIsLoading(true);
    setLoadingLabel(
      shouldDraw
        ? tr('Архи рисует изображение...', 'Архи зураг зурж байна...', 'Archie is drawing your artwork...')
        : isSciencePrompt
        ? tr('Архи выводит теорию и строит научную лабораторию...', 'Архи онол гаргаж шинжлэх ухааны лаборатори бүтээж байна...', 'Archie is deriving the theory and building the science lab...')
        : isDeepDiscoveryPrompt
        ? tr('Архи глубоко рассуждает, выводит и проверяет формулу...', 'Архи гүнзгий бодож, томьёог гарган шалгаж байна...', 'Archie is thinking deeply, deriving and checking the formula...')
        : isProjectPrompt
        ? tr('Архи проектирует архитектуру и пишет файлы проекта...', 'Архи архитектур зохиож төслийн файлуудыг бичиж байна...', 'Archie is designing the architecture and writing project files...')
        : isCodePrompt
        ? tr('Архи анализирует код, крайние случаи и асимптотику...', 'Архи код, хязгаарын тохиолдол болон нарийн төвөгтэй байдлыг шалгаж байна...', 'Archie is analyzing code, edge cases, and complexity...')
        : isWebsitePrompt
        ? tr('Архи пишет код сайта...', 'Архи вэбсайтын кодыг бичиж байна...', 'Archie is writing the website code...')
        : tr('Архи анализирует задачу...', 'Архи бодлогыг шинжилж байна...', 'Archie is analyzing the task...')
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
              errData?.error ||
              tr(
                'Не удалось подтвердить гостевую сессию. Обновите страницу и попробуйте снова.',
                'Зочны сессийг баталгаажуулж чадсангүй. Хуудсыг шинэчилнэ үү.',
                'Could not initialize guest session. Please refresh and try again.'
              );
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
            ? tr(
                'Создание изображений сейчас временно недоступно. Попробуйте текстовый запрос или повторите чуть позже.',
                'Зураг үүсгэлт түр боломжгүй байна. Текст асуулт бичих эсвэл дараа дахин оролдоно уу.',
                'Image generation is temporarily unavailable. Try a text prompt or retry shortly.'
              )
            : rawErr ||
              tr(
                'Не удалось создать рисунок. Попробуйте повторить запрос чуть позже.',
                'Зураг үүсгэж чадсангүй. Хэсэг хугацааны дараа дахин оролдоно уу.',
                'Failed to generate artwork. Please try again shortly.'
              );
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
        const replyText =
          data.caption ||
          tr(
            `Рисунок готов: ${drawCheck.prompt}`,
            `Зураг бэлэн боллоо: ${drawCheck.prompt}`,
            `Artwork ready: ${drawCheck.prompt}`
          );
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
              name: tr('Художник Архи', 'Зураач Архи', 'Archie Artist'),
              divisionId: 'featured',
              divisionTitle: tr('Творческая студия Архи', 'Архигийн бүтээлч студи', 'Archie Creative Studio'),
              routedBy: 'router',
            },
          },
        ]);
        if (autoSpeak) {
          void handleSpeakRef.current(replyText, msgId);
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
        isProjectPrompt || isWebsitePrompt || isSciencePrompt || isCodePrompt || isDeepDiscoveryPrompt
          ? 480_000
          : 120_000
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
            : codingTask === 'backend' || codingTask === 'architecture'
            ? codingLang === 'python'
              ? 'python-agent'
              : 'backend-agent'
            : codingTask === 'full_app'
            ? codingLang === 'python'
              ? 'python-agent'
              : 'frontend-agent'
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
        'web-multi': tr(
          'многофайловое веб-приложение (index.html, styles.css, src/store.js, src/app.js без сборщика)',
          'олон файлтай вэб програм (index.html, styles.css, src/store.js, src/app.js)',
          'multi-file web application (index.html, styles.css, src/store.js, src/app.js without bundler)'
        ),
        'react-ts': 'React + TypeScript + Vite (package.json, index.html, src/App.tsx)',
        fullstack: tr(
          'Full-Stack проект (React + TypeScript frontend + Node.js/Express backend)',
          'Full-Stack төсөл (React + TypeScript frontend + Node.js/Express backend)',
          'Full-Stack project (React + TypeScript frontend + Node.js/Express backend)'
        ),
        python: tr(
          'Python-проект (модульная структура, типы, сервисы, тесты и requirements.txt)',
          'Python төсөл (модуль бүтэц, төрлүүд, тест ба requirements.txt)',
          'Python project (modular structure, types, services, tests, and requirements.txt)'
        ),
      };

      const codingTaskLabelMap: Record<typeof codingTask, string> = {
        debug: tr(
          'Найди первопричину бага, проверь edge cases и дай исправленный код без заглушек',
          'Алдааны үндсэн шалтгааныг олж, хязгаарын тохиолдлыг шалган бүрэн засварласан код өг',
          'Find the root cause of the bug, check edge cases, and provide complete fixed code'
        ),
        algorithm: tr(
          'Спроектируй оптимальный алгоритм, докажи инвариант, оцени O(·) и добавь тесты',
          'Оновчтой алгоритм зохиож, инвариантыг баталж, O(·) үнэлгээ ба тест нэм',
          'Design an optimal algorithm, prove the invariant, analyze O(·), and add tests'
        ),
        review: tr(
          'Проведи строгий Code Review: баги, уязвимости, гонки, edge cases и точечные исправления',
          'Нарийн Code Review хий: алдаа, эмзэг байдал, race condition ба засварууд',
          'Perform a strict Code Review: bugs, vulnerabilities, race conditions, edge cases, and targeted fixes'
        ),
        refactor: tr(
          'Проведи чистый рефакторинг с разделением слоёв, строгой типизацией и сохранением контрактов',
          'Давхаргыг салгаж, хатуу төрөлтэй цэвэр рефакторинг хий',
          'Perform clean refactoring with layered architecture, strict typing, and preserved contracts'
        ),
        tests: tr(
          'Напиши исчерпывающие unit-тесты (норма, границы, сбои) в полном тестовом файле',
          'Бүрэн unit тестүүд (энгийн, хязгаар, алдааны тохиолдлууд) бич',
          'Write comprehensive unit tests (normal, boundary, failure cases) in a full test file'
        ),
        backend: tr(
          'Спроектируй надёжный Backend / API с валидацией, безопасной БД и обработкой ошибок',
          'Шалгалт, аюулгүй өгөгдлийн сан ба алдааны удирдлагатай найдвартай Backend / API зохио',
          'Design a robust Backend / API with validation, safe DB queries, and error handling'
        ),
        full_app: tr(
          'Спроектируй и напиши целое рабочее приложение или игру без заглушек (TODO запрещён), с полной логикой правил, обработкой краевых случаев и встроенным UI/движком',
          'Орлуулагчгүйгээр (TODO хориотой) бүтэн ажиллагаатай програм эсвэл тоглоом зохиож бич: бүх дүрэм, хязгаарын тохиолдол, UI/хөдөлгүүрийн хамт',
          'Architect and write a complete, production-ready app or game with zero TODO stubs, full rules engine, edge-case guards, and polished UI'
        ),
        architecture: tr(
          'Спроектируй масштабируемую архитектуру (модули, типы, интерфейсы, контракты, состояние, тестирование) и реализуй ключевые файлы без пропусков',
          'Өргөтгөх боломжтой архитектур (модуль, төрөл, интерфейс, контракт, төлөв, тест) зохиож гол файлуудыг бүрэн хэрэгжүүл',
          'Architect a scalable system (modules, strict types, contracts, state machine, tests) and implement complete modules without omissions'
        ),
      };

      const scienceDomainLabel: Record<typeof scienceDomain, string> = {
        physics: tr('физике', 'физик', 'physics'),
        chemistry: tr('химии', 'хими', 'chemistry'),
        math: tr('математике', 'математик', 'mathematics'),
      };

      const attachedCodeBlock = trimmedCodeContext
        ? `\n\n${tr('КОД / ОШИБКА ДЛЯ АНАЛИЗА', 'ШИНЖЛЭХ КОД / АЛДАА', 'CODE / ERROR TO ANALYZE')}:\n\`\`\`${codingLang === 'auto' ? '' : codingLang}\n${trimmedCodeContext}\n\`\`\``
        : '';

      const effectiveMessage =
        composerAction === 'science' && !text.includes('[SCIENCE_LAB:')
          ? `[SCIENCE_LAB:domain=${scienceDomain},kind=${scienceKind}] ${
              scienceKind === 'theory'
                ? tr(
                    `Построй строгую фальсифицируемую научную теорию по ${scienceDomainLabel[scienceDomain]} с аксиомами, математическим выводом, проверкой размерностей и критериями экспериментальной проверки:`,
                    `${scienceDomainLabel[scienceDomain]}-ийн аксиом, математик гаргалгаа, хэмжээсийн шалгалт ба туршилтын шалгууртай шинжлэх ухааны хатуу онол бүтээ:`,
                    `Formulate a rigorous falsifiable scientific theory in ${scienceDomainLabel[scienceDomain]} with axioms, derivation, dimensional analysis, and experimental criteria:`
                  )
                : scienceKind === 'lab'
                ? tr(
                    `Создай интерактивную многофайловую научную лабораторию по ${scienceDomainLabel[scienceDomain]} с реальным расчётным ядром, слайдерами с единицами измерения, Canvas-симуляцией, графиками и экспортом CSV:`,
                    `Бодит тооцооллын цөм, хэмжих нэгжтэй гулсагч, Canvas симуляци, график ба CSV экспорттой ${scienceDomainLabel[scienceDomain]}-ийн интерактив лаборатори үүсгэ:`,
                    `Create an interactive multi-file science lab in ${scienceDomainLabel[scienceDomain]} with a real simulation kernel, unit-labeled sliders, Canvas physics/plots, and CSV export:`
                  )
                : tr(
                    `Построй строгую научную теорию и создай интерактивную многофайловую лабораторию по ${scienceDomainLabel[scienceDomain]}:`,
                    `${scienceDomainLabel[scienceDomain]}-ийн нарийн онол ба интерактив олон файлт лаборатори бүтээ:`,
                    `Formulate a rigorous scientific theory and build an interactive multi-file lab in ${scienceDomainLabel[scienceDomain]}:`
                  )
            } ${text}`
          : composerAction === 'code' && !text.includes('[CODE_TASK:')
          ? `[CODE_TASK:${codingTask},lang=${codingLang}] ${codingTaskLabelMap[codingTask]}: ${text}${attachedCodeBlock}`
          : composerAction === 'project'
          ? `[PROJECT_STACK:${projectStack}] ${tr(
              `Спроектируй и напиши полноценный многофайловый проект (${stackLabelMap[projectStack]}) без заглушек TODO:`,
              `Бүрэн хэмжээний олон файлт төсөл (${stackLabelMap[projectStack]}) бич:`,
              `Design and implement a complete multi-file project (${stackLabelMap[projectStack]}) with no TODO placeholders:`
            )} ${text}`
          : composerAction === 'site' && !isWebsitePrompt
          ? `${tr('Создай готовый сайт', 'Бэлэн вэбсайт бүтээ', 'Build a complete website')}: ${text}`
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
          : requestedMode;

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
          answerStyle: requestedStyle,
          deepReasoning:
            requestedDeep ||
            effectiveMode === 'proof' ||
            requestedStyle === 'deep' ||
            composerAction === 'project' ||
            composerAction === 'science' ||
            composerAction === 'code',
          lang: activeLang,
          studentAttempt: trimmedAttempt || undefined,
          ...(independenceMode !== 'auto' ? { independenceMode } : {}),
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
            errData?.error ||
            tr(
              'Не удалось подтвердить гостевую сессию. Обновите страницу и попробуйте снова.',
              'Зочны сессийг баталгаажуулж чадсангүй. Хуудсыг шинэчилнэ үү.',
              'Could not initialize guest session. Please refresh and try again.'
            );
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
          const overloadedMsg = tr(
            'Сервер сейчас перегружен. Попробуйте повторить запрос через несколько секунд.',
            'Сервер одоо ачаалалтай байна. Хэдэн секундийн дараа дахин оролдоно уу.',
            'The server is currently busy. Please retry in a few seconds.'
          );
          const cleanQuotaErr = /(?:api[-\s]?ключ|биллинг|secrets|gemini_api_key|лимит равен 0|квоту)/i.test(rawQuotaErr)
            ? overloadedMsg
            : rawQuotaErr || overloadedMsg;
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

        let streamFinishReason: string | undefined;
        let streamTruncated = false;

        const upsertStreamingBubble = (
          nextText: string,
          agentMeta?: ActiveAgentMeta,
          done?: boolean,
          finishReason?: string,
          truncated?: boolean,
          metaExtras?: {
            verificationCertificates?: ChatMessage['verificationCertificates'];
            orchestrationWarnings?: string[];
            evaluation?: ChatMessage['evaluation'];
          }
        ) => {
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
                ...(finishReason ? { finishReason } : {}),
                ...(truncated ? { truncated: true } : {}),
                ...(metaExtras?.verificationCertificates?.length
                  ? { verificationCertificates: metaExtras.verificationCertificates }
                  : {}),
                ...(metaExtras?.orchestrationWarnings?.length
                  ? { orchestrationWarnings: metaExtras.orchestrationWarnings }
                  : {}),
                ...(metaExtras?.evaluation ? { evaluation: metaExtras.evaluation } : {}),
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
                      ...(finishReason ? { finishReason } : {}),
                      ...(truncated !== undefined ? { truncated } : {}),
                      ...(metaExtras?.verificationCertificates?.length
                        ? { verificationCertificates: metaExtras.verificationCertificates }
                        : {}),
                      ...(metaExtras?.orchestrationWarnings?.length
                        ? { orchestrationWarnings: metaExtras.orchestrationWarnings }
                        : {}),
                      ...(metaExtras?.evaluation ? { evaluation: metaExtras.evaluation } : {}),
                    }
                  : m
              )
            );
          }
        };

        let streamMetaExtras: {
          verificationCertificates?: ChatMessage['verificationCertificates'];
          orchestrationWarnings?: string[];
          evaluation?: ChatMessage['evaluation'];
        } | undefined;
        let streamFlushTimer: number | null = null;
        const flushStreamingNow = (done: boolean) => {
          if (streamFlushTimer !== null) {
            window.clearTimeout(streamFlushTimer);
            streamFlushTimer = null;
          }
          upsertStreamingBubble(
            accumulatedText,
            streamResolvedAgent,
            done,
            streamFinishReason,
            done ? streamTruncated : false,
            done ? streamMetaExtras : undefined
          );
        };
        const scheduleStreamingFlush = () => {
          if (streamFlushTimer !== null) return;
          const delayMs =
            accumulatedText.length > 12_000 ? 180 : accumulatedText.length > 4_000 ? 130 : 90;
          streamFlushTimer = window.setTimeout(() => {
            streamFlushTimer = null;
            upsertStreamingBubble(accumulatedText, streamResolvedAgent, false);
          }, delayMs);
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
            if (streamBubbleCreated) {
              scheduleStreamingFlush();
            }
          } else if (eventName === 'delta' && typeof parsed?.text === 'string') {
            accumulatedText += parsed.text;
            if (!streamBubbleCreated) {
              flushStreamingNow(false);
            } else {
              scheduleStreamingFlush();
            }
          } else if (eventName === 'done') {
            const finalText =
              typeof parsed?.text === 'string' && parsed.text.length > 0
                ? parsed.text
                : accumulatedText || tr('Ответ сформирован.', 'Хариулт бэлэн боллоо.', 'Response complete.');
            accumulatedText = finalText;
            streamResolvedAgent = parsed?.activeAgent || streamResolvedAgent;
            if (typeof parsed?.finishReason === 'string') {
              streamFinishReason = parsed.finishReason;
            }
            streamTruncated = Boolean(
              parsed?.truncated ||
                parsed?.finishReason === 'MAX_TOKENS' ||
                parsed?.finishReason === 'STREAM_INTERRUPTED'
            );
            streamMetaExtras = {
              verificationCertificates: parsed?.orchestration?.verificationCertificates,
              orchestrationWarnings: parsed?.orchestration?.warnings,
              evaluation: parsed?.evaluation,
            };
            flushStreamingNow(true);
          } else if (eventName === 'error') {
            if (!accumulatedText) {
              const fb = generateSmartFallbackAnswer(text);
              accumulatedText = fb;
              flushStreamingNow(true);
            } else {
              streamFinishReason = parsed?.code || 'STREAM_ERROR';
              streamTruncated = true;
              flushStreamingNow(true);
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
          if (streamFlushTimer !== null) {
            flushStreamingNow(false);
          }
          const tail = decoder.decode();
          if (tail) sseBuffer += tail;
          if (sseBuffer.trim()) {
            processSseFrame(sseBuffer);
          }
        } catch (readErr: any) {
          if (readErr?.name !== 'AbortError') {
            if (!accumulatedText) {
              accumulatedText = generateSmartFallbackAnswer(text);
            } else {
              streamFinishReason = 'STREAM_INTERRUPTED';
              streamTruncated = true;
            }
          }
        } finally {
          if (activeRequestAbortRef.current === controller) {
            activeRequestAbortRef.current = null;
          }
          const finalizedText = accumulatedText || generateSmartFallbackAnswer(text);
          if (streamFlushTimer !== null) {
            window.clearTimeout(streamFlushTimer);
            streamFlushTimer = null;
          }
          upsertStreamingBubble(
            finalizedText,
            streamResolvedAgent,
            true,
            streamFinishReason,
            streamTruncated,
            streamMetaExtras
          );
          if (
            shouldDeliverAsPdf(finalizedText) &&
            !autoPdfTriggeredRef.current.has(streamMsgId)
          ) {
            autoPdfTriggeredRef.current.add(streamMsgId);
            void handleDownloadNotePdf(finalizedText, streamMsgId, text);
          }
          if (autoSpeak && finalizedText) {
            void handleSpeakRef.current(finalizedText, streamMsgId);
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
      const replyText = data.text || tr('Ответ сформирован.', 'Хариулт бэлэн боллоо.', 'Response complete.');
      setMessages((prev) => [
        ...prev,
        {
          id: streamMsgId,
          role: 'model',
          text: replyText,
          timestamp: streamTimestamp,
          mode: selectedMode,
          activeAgent: resolvedAgent,
          ...(data.orchestration?.verificationCertificates?.length
            ? { verificationCertificates: data.orchestration.verificationCertificates }
            : {}),
          ...(data.orchestration?.warnings?.length
            ? { orchestrationWarnings: data.orchestration.warnings }
            : {}),
          ...(data.evaluation ? { evaluation: data.evaluation } : {}),
        },
      ]);
      if (autoSpeak) {
        void handleSpeakRef.current(replyText, streamMsgId);
      }
      onCognitiveUpdated?.();
    } catch (err: any) {
      if (err?.name === 'AbortError') {
        const shouldShowCancelMsg = userCancelledRef.current;
        userCancelledRef.current = false;
        const cancelMsgId = `ai-cancel-${Date.now()}`;
        const cancelTimestamp = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
        setMessages((prev) => {
          const updated = prev.map((m) => (m.isStreaming ? { ...m, isStreaming: false } : m));
          if (shouldShowCancelMsg) {
            return [
              ...updated,
              {
                id: cancelMsgId,
                role: 'model',
                text: tr(
                  'Размышление остановлено по вашему запросу.',
                  'Таны хүсэлтээр бодолтыг зогсоолоо.',
                  'Thinking stopped at your request.'
                ),
                timestamp: cancelTimestamp,
                mode: selectedMode,
              },
            ];
          }
          return updated;
        });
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

  useEffect(() => {
    sendHandlerRef.current = handleSendMessage;
  });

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
      const modeMeta = getTeacherModeMeta(selectedMode, lang);
      const title = promptHint
        ? promptHint.slice(0, 90)
        : tr('Конспект урока с Архи', 'Архитай хийсэн хичээлийн хураангуй', 'Study Note with Archie');
      const doc = buildChatPdfDocument(title, modeMeta.label, text, lang);
      await downloadStructuredPdf(doc);
    } finally {
      setExportingPdfId(null);
    }
  };

  const handleExportFullChatPdf = async () => {
    if (exportingPdfId) return;
    setExportingPdfId('full-chat');
    try {
      const studentLabel = tr('Ученик', 'Суралцагч', 'Student');
      const archiLabel = tr('Архи', 'Архи', 'Archie');
      const compiled = messages
        .map((m) => `### ${m.role === 'user' ? studentLabel : archiLabel} (${m.timestamp})\n\n${m.text}`)
        .join('\n\n---\n\n');
      const modeMeta = getTeacherModeMeta(selectedMode, lang);
      const doc = buildChatPdfDocument(
        tr('Конспект диалога с ИИ-учителем Архи', 'AI багш Архитай хийсэн ярианы хураангуй', 'Transcript with AI Mentor Archie'),
        modeMeta.label,
        compiled,
        lang
      );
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
      .replace(/```(?:html|htm)[\s\S]*?```/gi, ` ${tr('Код сайта и живой предпросмотр показаны ниже.', 'Вэбсайтын код ба шууд урьдчилан харалт доор харагдана.', 'Website code and live preview are shown below.')} `)
      .replace(/```[\s\S]*?```/g, ` ${tr('Фрагмент кода приведён ниже.', 'Кодын хэсэг доор байна.', 'Code snippet is shown below.')} `)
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

  useEffect(() => {
    handleSpeakRef.current = handleSpeak;
  });

  const clearChat = () => {
    stopAllSpeech();
    const fresh: ChatMessage[] = [
      {
        id: 'welcome-reset',
        role: 'model',
        text: tr(
          'Чат очищен. Спрашивай любую тему, заказывай сайт или проси нарисовать рисунок.',
          'Яриаг цэвэрлэлээ. Аль ч сэдвээр асууж, вэбсайт эсвэл зураг захиалаарай.',
          'Chat cleared. Ask any topic, request a website, or ask me to draw.'
        ),
        timestamp: tr('Сейчас', 'Одоо', 'Now'),
        mode: selectedMode,
      },
    ];
    setMessages(fresh);
    setActiveConversationId(null);
    activeConversationCreatedAtRef.current = null;
    activeConversationIsResearchRef.current = false;
    activeConversationResearchIdRef.current = undefined;
    clearDeviceChat();
  };

  const handleLoadConversation = async (meta: SavedConversationMeta) => {
    const loaded = await loadConversationMessages(meta);
    if (loaded.length === 0) return;
    setMessages(loaded);
    setSelectedMode(meta.mode || 'teacher');
    setActiveConversationId(meta.id);
    activeConversationCreatedAtRef.current = meta.createdAt;
    activeConversationIsResearchRef.current = Boolean(meta.isResearch);
    activeConversationResearchIdRef.current = meta.researchSessionId;
  };

  const handleRenameConversation = async (meta: SavedConversationMeta, newTitle: string) => {
    const ok = await renameSavedConversation(meta, newTitle);
    if (!ok) return;
    setSavedConversations((prev) =>
      prev.map((c) => (c.id === meta.id ? { ...c, title: newTitle, updatedAt: new Date().toISOString() } : c))
    );
  };

  const handleDeleteConversation = async (meta: SavedConversationMeta) => {
    const ok = await deleteSavedConversation(meta);
    if (!ok) return;
    setSavedConversations((prev) => prev.filter((c) => c.id !== meta.id));
    if (activeConversationId === meta.id) {
      clearChat();
    }
  };

  const handleImportResearchReport = (title: string, markdown: string, sessionId: string) => {
    const nowTime = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    const convId = generateConversationId();
    setActiveConversationId(convId);
    activeConversationCreatedAtRef.current = new Date().toISOString();
    activeConversationIsResearchRef.current = true;
    activeConversationResearchIdRef.current = sessionId;
    setMessages([
      {
        id: `dr-user-${Date.now()}`,
        role: 'user',
        text: title,
        timestamp: nowTime,
        mode: 'researcher',
      },
      {
        id: `dr-model-${Date.now()}`,
        role: 'model',
        text: markdown,
        timestamp: nowTime,
        mode: 'researcher',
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
              {tr('05 · Образовательный наставник · Bilimora', '05 · Боловсролын ментор · Bilimora', '05 · Educational Mentor · Bilimora')}
            </p>
            <h2 className="font-serif text-3xl sm:text-4xl font-bold text-[#0F172A] dark:text-[#F4F1EA] tracking-tight text-balance">
              {tr('ИИ-наставник Архи', 'AI Ментор Архи', 'AI Mentor Archie')}
            </h2>
            <p className="mt-2 text-base text-[#475569] dark:text-[#B8B3A8]">
              {tr(
                'Живой разбор задач, понятные объяснения и диалог по принципу Human First. AI Second.',
                'Бодлогын амьд задлан шинжилгээ, ойлгомжтой тайлбар ба Human First. AI Second зарчимтай харилцан яриа.',
                'Interactive problem analysis, crystal-clear explanations, and Human First. AI Second dialogue.'
              )}
            </p>
          </div>

          <div className="text-right space-y-0.5 shrink-0">
            <div className="text-xs font-mono text-[#64748B] dark:text-[#848077] tabular-nums whitespace-nowrap">
              {tr('Лимит', 'Хязгаар', 'Limit')}: <strong className="text-[#0F172A] dark:text-[#F4F1EA]">{requestsRemaining}</strong> / {maxRequests}
            </div>
            <div className="text-[10px] font-mono text-[#059669] dark:text-[#34D399] whitespace-nowrap">
              {tr('Работает без входа · чат сохранён на устройстве', 'Нэвтрэхгүй ажиллана · түүх хадгалагдана', 'Works without login · saved on device')}
            </div>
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
                  {tr('Архи', 'Архи', 'Archie')}{' '}
                  {localizedSelectedAgent
                    ? `· ${localizedSelectedAgent.name}`
                    : tr('· Авто-роутер', '· Авто чиглүүлэгч', '· Auto-Router')}
                </div>
                <div className="text-[11px] font-mono text-[#64748B] dark:text-[#848077]">
                  {localizedSelectedAgent
                    ? localizedSelectedAgent.purpose
                    : tr('Центральный интеллект Bilimora · 101 агент', 'Bilimora төв оюун ухаан · 101 агент', 'Bilimora Central Intelligence · 101 Agents')}
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="flex items-center gap-1.5">
                <select
                  aria-label={tr('Выбор AI-агента Bilimora', 'Bilimora AI агент сонгох', 'Select Bilimora AI Agent')}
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
                  <option value="auto">
                    {tr('ARCHI · Авто-роутер (101)', 'ARCHI · Авто чиглүүлэгч (101)', 'ARCHI · Auto-Router (101)')}
                  </option>
                  {agentOptgroups}
                </select>
                <button
                  type="button"
                  onClick={() => {
                    document.getElementById('agents-catalog')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                  }}
                  className="px-2.5 py-1.5 rounded-lg border border-[#E2E8F0] dark:border-[#262A33] text-[11px] font-mono text-[#1D4ED8] dark:text-[#3B82F6] hover:border-[#1D4ED8] dark:hover:border-[#3B82F6] transition-colors cursor-pointer whitespace-nowrap"
                >
                  {tr('Каталог (101) →', 'Жагсаалт (101) →', 'Catalog (101) →')}
                </button>
              </div>
              <div className="flex items-center border border-[#E2E8F0] dark:border-[#262A33] rounded-lg p-0.5 bg-white dark:bg-[#121418] overflow-x-auto max-w-full">
                {(
                  [
                    {
                      id: 'child',
                      label: tr('Ребёнку', 'Хүүхдэд', 'ELI7'),
                      title: tr(
                        'Объяснить как 7-летнему ребёнку на простых образах из жизни',
                        '7 настай хүүхдэд амьдралын энгийн жишээгээр тайлбарлах',
                        'Explain like to a 7-year-old using everyday analogies'
                      ),
                    },
                    {
                      id: 'simple',
                      label: tr('Просто', 'Энгийн', 'Simple'),
                      title: tr(
                        'Живой понятный язык с аналогиями',
                        'Ойлгомжтой энгийн хэл ба зүйрлэл',
                        'Clear everyday language with analogies'
                      ),
                    },
                    {
                      id: 'ladder',
                      label: tr('5 уровней', '5 түвшин', '5 Levels'),
                      title: tr(
                        'Лестница понимания: от ребёнка до учёного',
                        'Ойлголтын шат: хүүхдээс эрдэмтэн хүртэл',
                        'Ladder of understanding: child to researcher'
                      ),
                    },
                    {
                      id: 'academic',
                      label: tr('Академ', 'Академик', 'Academic'),
                      title: tr(
                        'Точные определения и формулы KaTeX',
                        'Нарийн тодорхойлолт ба KaTeX томьёо',
                        'Formal definitions and KaTeX formulas'
                      ),
                    },
                    {
                      id: 'deep',
                      label: tr('Глубоко', 'Гүнзгий', 'Deep'),
                      title: tr(
                        'Олимпиадная строгость, двойная проверка и аудит рецензента',
                        'Олимпиадын нарийвчлал, давхар шалгалт ба шүүмжлэгчийн аудит',
                        'Olympiad-grade rigor, cross-verification, and reviewer audit'
                      ),
                    },
                  ] as const
                ).map((lvl) => (
                  <button
                    key={lvl.id}
                    type="button"
                    title={lvl.title}
                    onClick={() => setAnswerStyle(lvl.id)}
                    className={`px-2 py-1 rounded text-[11px] font-medium transition-colors cursor-pointer whitespace-nowrap ${
                      answerStyle === lvl.id
                        ? 'bg-[#1D4ED8] dark:bg-[#3B82F6] text-white'
                        : 'text-[#475569] dark:text-[#B8B3A8] hover:text-[#0F172A] dark:hover:text-[#F4F1EA]'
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
                title={tr(
                  'Автоматически озвучивать новые ответы Архи голосом',
                  'Архигийн шинэ хариултыг автоматаар дуугаар унших',
                  'Automatically read new Archie responses aloud'
                )}
              >
                {autoSpeak ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
                <span>{tr('Голос Архи', 'Архи дуу', 'Voice')}</span>
              </button>

              <button
                type="button"
                onClick={() => setDeepReasoning(!deepReasoning)}
                title={tr(
                  'Включить режим System 2 · XHIGH: декомпозиция, проверка размерностей и контрпримеры',
                  'System 2 · XHIGH горимыг асаах: задлал, хэмжээсийн шалгалт ба сөрөг жишээ',
                  'Enable System 2 · XHIGH mode: decomposition, dimensional checks, and counterexamples'
                )}
                className={`px-3 py-1.5 rounded-lg border text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                  deepReasoning
                    ? 'bg-[#1D4ED8]/10 dark:bg-[#3B82F6]/15 border-[#1D4ED8] dark:border-[#3B82F6] text-[#1D4ED8] dark:text-[#3B82F6]'
                    : 'border-[#E2E8F0] dark:border-[#262A33] text-[#475569] dark:text-[#B8B3A8]'
                }`}
              >
                {tr('Глубокий вывод · System 2', 'Гүнзгий дүгнэлт · System 2', 'Deep Reasoning · System 2')}
              </button>

              <button
                type="button"
                onClick={handleExportFullChatPdf}
                disabled={exportingPdfId === 'full-chat'}
                className="px-3 py-1.5 rounded-lg border border-[#E2E8F0] dark:border-[#262A33] text-xs font-medium text-[#475569] dark:text-[#B8B3A8] hover:text-[#0F172A] dark:hover:text-[#F4F1EA] flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
                title={tr('Скачать весь диалог в PDF для офлайн-изучения', 'Яриаг бүтнээр нь PDF-ээр татах', 'Download entire conversation as PDF')}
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
                type="button"
                onClick={() => setIsConversationsOpen(true)}
                className="px-3 py-1.5 rounded-lg border border-[#E2E8F0] dark:border-[#262A33] text-xs font-medium text-[#475569] dark:text-[#B8B3A8] hover:text-[#0F172A] dark:hover:text-[#F4F1EA] flex items-center gap-1.5 cursor-pointer"
                title={tr('Сохранённые диалоги', 'Хадгалсан яриа', 'Saved conversations')}
              >
                <History className="w-3.5 h-3.5" />
                <span>{tr('Диалоги', 'Яриа', 'History')}</span>
                {savedConversations.length > 0 && (
                  <span className="font-mono text-[10px] tabular-nums text-[#1D4ED8] dark:text-[#60A5FA]">
                    {savedConversations.length}
                  </span>
                )}
              </button>

              <button
                type="button"
                onClick={() => setIsMarathonOpen(true)}
                className="px-3 py-1.5 rounded-lg border border-[#1D4ED8]/40 dark:border-[#3B82F6]/40 bg-[#1D4ED8]/5 dark:bg-[#3B82F6]/10 text-xs font-medium text-[#1D4ED8] dark:text-[#60A5FA] hover:bg-[#1D4ED8]/15 flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                title={tr(
                  'Запустить многочасовое исследование формулы или гипотезы',
                  'Томьёо, таамаглалын олон цагийн судалгаа эхлүүлэх',
                  'Launch a multi-hour deep research marathon'
                )}
              >
                <Clock className="w-3.5 h-3.5" />
                <span>{tr('Марафон', 'Марафон', 'Marathon')}</span>
              </button>

              <button
                onClick={clearChat}
                className="px-3 py-1.5 rounded-lg border border-[#E2E8F0] dark:border-[#262A33] text-xs font-medium text-[#475569] dark:text-[#B8B3A8] hover:text-[#0F172A] dark:hover:text-[#F4F1EA] flex items-center gap-1.5 cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>{tr('Сбросить', 'Шинэчлэх', 'Reset')}</span>
              </button>
            </div>
          </div>

          {/* Segmented Mode Tabs */}
          <div className="px-5 border-b border-[#E2E8F0] dark:border-[#262A33] flex items-center gap-4 overflow-x-auto no-scrollbar bg-white dark:bg-[#121418]">
            {MODE_IDS.map((modeId) => {
              const modeMeta = getTeacherModeMeta(modeId, lang);
              const isCurrent = selectedMode === modeId;
              return (
                <button
                  key={modeId}
                  onClick={() => {
                    setSelectedMode(modeId);
                    if (modeId === 'proof') {
                      setShowProofLab(true);
                    }
                  }}
                  title={modeMeta.desc}
                  className={`py-2.5 text-xs font-semibold border-b-2 -mb-px transition-colors cursor-pointer whitespace-nowrap ${
                    isCurrent
                      ? 'border-[#1D4ED8] dark:border-[#3B82F6] text-[#0F172A] dark:text-[#F4F1EA]'
                      : 'border-transparent text-[#64748B] dark:text-[#848077] hover:text-[#0F172A] dark:hover:text-[#F4F1EA]'
                  }`}
                >
                  {modeMeta.label}
                </button>
              );
            })}
          </div>

          <MillenniumProofLab
            isOpen={showProofLab}
            onToggle={() => setShowProofLab((prev) => !prev)}
            disabled={isLoading}
            onLaunchPrompt={({ prompt, mode: nextMode, answerStyle: nextStyle, deepReasoning: nextDeep }) => {
              setComposerAction('chat');
              setSelectedMode(nextMode);
              setAnswerStyle(nextStyle);
              setDeepReasoning(nextDeep);
              setShowProofLab(false);
              void handleSendMessage(prompt, {
                mode: nextMode,
                answerStyle: nextStyle,
                deepReasoning: nextDeep,
              });
            }}
            onOpenProofAudit={() => {
              setComposerAction('chat');
              setSelectedMode('proof');
              setAnswerStyle('deep');
              setDeepReasoning(true);
              setShowAttemptBox(true);
              setShowProofLab(false);
              setInputValue(
                tr(
                  'Проверь мою идею доказательства как строгий математический рецензент: найди ошибки, скрытые допущения, пробелы и возможные контрпримеры.',
                  'Миний баталгааны санааг хатуу математик шүүмжлэгч шиг шалгаач: алдаа, далд таамаглал, цоорхой ба боломжит сөрөг жишээг олж өгнө үү.',
                  'Audit my proof attempt as a strict mathematical referee: identify errors, hidden assumptions, gaps, and potential counterexamples.'
                )
              );
            }}
          />

          {/* Chat Feed */}
          <div
            ref={chatFeedRef}
            className="flex-1 overflow-y-auto [overflow-anchor:none] p-5 sm:p-6 space-y-5 bg-[#FFFFFF]/50 dark:bg-[#0B0C0E]/50"
          >
            {messages.map((msg, mIdx) => {
              const displayText =
                msg.id === 'welcome'
                  ? getWelcomeGreeting()
                  : msg.id === 'welcome-reset'
                  ? tr(
                      'Чат очищен. Спрашивай любую тему, заказывай сайт или проси нарисовать рисунок.',
                      'Яриаг цэвэрлэлээ. Аль ч сэдвээр асууж, вэбсайт эсвэл зураг захиалаарай.',
                      'Chat cleared. Ask any topic, request a website, or ask me to draw.'
                    )
                  : msg.text;
              const displayTimestamp =
                msg.id === 'welcome' || msg.id === 'welcome-reset'
                  ? tr('Сейчас', 'Одоо', 'Now')
                  : msg.timestamp;
              const resolvedAgentMeta = msg.activeAgent
                ? AGENT_BY_ID[msg.activeAgent.id]
                  ? getLocalizedAgent(AGENT_BY_ID[msg.activeAgent.id], lang)
                  : null
                : null;

              return (
                <div
                  key={msg.id}
                  className={`flex gap-3 [contain:layout_style] ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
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
                        {(() => {
                          const deliverAsPdf =
                            !msg.isStreaming &&
                            !msg.imageUrl &&
                            shouldDeliverAsPdf(displayText);
                          const isExpanded = Boolean(expandedLongMsgIds[msg.id]);

                          if (deliverAsPdf && !isExpanded) {
                            const prevUser = [...messages]
                              .slice(0, mIdx)
                              .reverse()
                              .find((m) => m.role === 'user');
                            const fallbackTitle =
                              prevUser?.text ||
                              tr('Конспект урока с Архи', 'Архитай хийсэн хичээлийн хураангуй', 'Study Note with Archie');
                            const { title, excerpt } = getPdfTitleAndExcerpt(displayText, fallbackTitle);
                            const approxPages = estimatePdfPages(displayText);
                            const charCountLabel = displayText.length.toLocaleString();

                            return (
                              <div className="rounded-xl border border-[#CBD5E1] dark:border-[#283852] bg-[#F8FAFC] dark:bg-[#0D1426] p-4 space-y-3">
                                <div className="flex items-start gap-3">
                                  <div className="w-10 h-10 rounded-lg bg-[#1D4ED8]/10 text-[#1D4ED8] dark:text-[#60A5FA] flex items-center justify-center shrink-0">
                                    <FileDown className="w-5 h-5" />
                                  </div>
                                  <div className="min-w-0 flex-1 space-y-1">
                                    <div className="text-[11px] font-mono font-semibold uppercase tracking-wider text-[#1D4ED8] dark:text-[#60A5FA]">
                                      {tr(
                                        'Большой ответ оформлен в PDF',
                                        'Урт хариултыг PDF файл болгов',
                                        'Long response packaged as PDF'
                                      )}
                                    </div>
                                    <h4 className="text-sm font-semibold text-[#0F172A] dark:text-[#F1F5F9] leading-snug break-words">
                                      {title}
                                    </h4>
                                    <div className="text-[11px] font-mono text-[#64748B] dark:text-[#94A3B8] tabular-nums">
                                      PDF · A4 · ~{approxPages} {tr('стр.', 'хууд.', 'p.')} · {charCountLabel} {tr('симв.', 'тэмд.', 'chars')}
                                    </div>
                                  </div>
                                </div>

                                {excerpt && (
                                  <p className="text-xs text-[#475569] dark:text-[#CBD5E1] leading-relaxed border-t border-[#E2E8F0] dark:border-[#1E293B] pt-2.5">
                                    {excerpt}
                                  </p>
                                )}

                                <div className="flex flex-wrap items-center gap-2 pt-0.5">
                                  <button
                                    type="button"
                                    disabled={exportingPdfId === msg.id}
                                    onClick={() => handleDownloadNotePdf(displayText, msg.id, prevUser?.text)}
                                    className="px-3.5 py-2 rounded-lg bg-[#1D4ED8] hover:bg-[#1E40AF] text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
                                  >
                                    {exportingPdfId === msg.id ? (
                                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                    ) : (
                                      <FileDown className="w-3.5 h-3.5" />
                                    )}
                                    <span>
                                      {exportingPdfId === msg.id
                                        ? tr('Создаю PDF...', 'PDF үүсгэж байна...', 'Building PDF...')
                                        : tr('Скачать PDF', 'PDF татах', 'Download PDF')}
                                    </span>
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setExpandedLongMsgIds((prev) => ({ ...prev, [msg.id]: true }))
                                    }
                                    className="px-3 py-2 rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0F172A] text-xs font-medium text-[#334155] dark:text-[#CBD5E1] hover:border-[#1D4ED8] cursor-pointer"
                                  >
                                    {tr('Показать текст в чате', 'Текстийг чатад харах', 'Show text inline')}
                                  </button>
                                </div>
                              </div>
                            );
                          }

                          return (
                            <>
                              {deliverAsPdf && isExpanded && (
                                <div className="flex justify-end">
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setExpandedLongMsgIds((prev) => ({ ...prev, [msg.id]: false }))
                                    }
                                    className="px-2.5 py-1 rounded border border-[#CBD5E1] dark:border-[#334155] bg-[#F8FAFC] dark:bg-[#0F172A] text-[11px] font-medium text-[#475569] dark:text-[#CBD5E1] hover:border-[#1D4ED8] cursor-pointer"
                                  >
                                    {tr('Свернуть в карточку PDF', 'PDF карт болгон хураах', 'Collapse to PDF card')}
                                  </button>
                                </div>
                              )}
                              <ScientificMarkdown
                                content={displayText}
                                isStreaming={Boolean(msg.isStreaming)}
                                onAskArchiFix={isLoading || msg.isStreaming ? undefined : stableAskArchiFix}
                              />
                            </>
                          );
                        })()}
                        {msg.truncated && !msg.isStreaming && (
                          <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 rounded-lg border border-amber-300/70 dark:border-amber-700/60 bg-amber-50/80 dark:bg-amber-950/30 text-xs text-amber-800 dark:text-amber-200">
                            <span className="flex items-center gap-1.5">
                              <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                              <span>
                                {tr(
                                  'Ответ оборвался из-за лимита длины или сбоя потока.',
                                  'Хариулт уртын хязгаар эсвэл холболтын тасалдлаас болж зогслоо.',
                                  'The response stopped early due to a length limit or stream interruption.'
                                )}
                              </span>
                            </span>
                            {!isLoading && (
                              <button
                                type="button"
                                onClick={() => {
                                  const tail = msg.text.slice(-360).trim();
                                  void handleSendMessage(
                                    tr(
                                      `Продолжи свой предыдущий ответ ровно с места обрыва, без повтора уже написанного:\n«...${tail}»`,
                                      `Өмнөх хариултаа давталтгүйгээр яг тасарсан газраас нь үргэлжлүүлнэ үү:\n«...${tail}»`,
                                      `Continue your previous answer from exactly where it stopped without repeating anything:\n"...${tail}"`
                                    )
                                  );
                                }}
                                className="px-2.5 py-1 rounded bg-amber-600 hover:bg-amber-700 text-white font-medium cursor-pointer shrink-0"
                              >
                                {tr('Продолжить ответ', 'Үргэлжлүүлэх', 'Continue')}
                              </button>
                            )}
                          </div>
                        )}
                        {msg.imageUrl && (
                          <div className="rounded-xl border border-[#E2E8F0] dark:border-[#262A33] bg-[#FFFFFF] dark:bg-[#0B0C0E] p-2.5 space-y-2">
                            <img
                              src={msg.imageUrl}
                              alt={msg.imagePrompt || tr('Рисунок Архи', 'Архигийн зураг', 'Archie artwork')}
                              className="w-full max-h-[460px] object-contain rounded-lg bg-white dark:bg-[#121418]"
                            />
                            <div className="flex items-center justify-between gap-2 px-1 text-[11px] text-[#64748B] dark:text-[#848077]">
                              <span className="truncate font-mono">
                                {tr('Создал Амаржаргал · Художник Архи', 'Бүтээгч Амаржаргал · Зураач Архи', 'Created by Amarjargal · Archie Artist')}
                              </span>
                              <button
                                type="button"
                                onClick={() => handleDownloadImage(msg.imageUrl!, msg.imageMimeType)}
                                className="px-2.5 py-1 rounded border border-[#E2E8F0] dark:border-[#262A33] bg-white dark:bg-[#121418] text-[#0F172A] dark:text-[#F4F1EA] hover:border-[#1D4ED8] flex items-center gap-1 cursor-pointer shrink-0"
                              >
                                <Download className="w-3 h-3" />
                                <span>{tr('Скачать рисунок', 'Зураг татах', 'Download image')}</span>
                              </button>
                            </div>
                          </div>
                        )}
                      </div>
                    ) : (
                      <div className="whitespace-pre-wrap">{displayText}</div>
                    )}

                    {msg.role === 'model' &&
                      ((msg.verificationCertificates && msg.verificationCertificates.length > 0) ||
                        (msg.orchestrationWarnings && msg.orchestrationWarnings.length > 0) ||
                        (msg.evaluation && !msg.evaluation.isSocraticCompliant)) && (
                        <div className="mt-3 rounded-xl border border-[#E2E8F0] dark:border-[#262A33] bg-[#F8FAFC] dark:bg-[#0B0C0E] p-3 space-y-2 text-[11px]">
                          {msg.verificationCertificates && msg.verificationCertificates.length > 0 && (
                            <div className="space-y-1.5">
                              <div className="font-mono uppercase tracking-wider text-[10px] text-[#64748B] dark:text-[#848077]">
                                {tr(
                                  'Детерминированная CAS / SI проверка (отдельно от текста ИИ)',
                                  'Тодорхой CAS / SI шалгалт (AI тайлбараас тусдаа)',
                                  'Deterministic CAS / SI verification (separate from AI prose)'
                                )}
                              </div>
                              <div className="flex flex-col gap-1.5">
                                {msg.verificationCertificates.map((cert) => {
                                  const isMismatch = cert.status === 'mismatch';
                                  const badgeColor = isMismatch
                                    ? 'text-red-700 dark:text-red-400 border-red-300 dark:border-red-800/60 bg-red-50 dark:bg-red-950/30'
                                    : 'text-emerald-700 dark:text-emerald-400 border-emerald-300 dark:border-emerald-800/60 bg-emerald-50 dark:bg-emerald-950/30';
                                  return (
                                    <div
                                      key={`${cert.reproChecksum}-${cert.input}`}
                                      className={`rounded-lg border px-2.5 py-1.5 ${badgeColor}`}
                                    >
                                      <div className="flex flex-wrap items-center justify-between gap-2 font-mono">
                                        <span className="font-semibold break-all">{cert.input}</span>
                                        <span>
                                          {cert.status === 'mismatch'
                                            ? tr('ОШИБКА / НЕСОВПАДЕНИЕ', 'ЗӨРҮҮ / АЛДАА', 'MISMATCH')
                                            : cert.status === 'si_verified'
                                            ? tr('СИ-размерность OK', 'СИ хэмжээс OK', 'SI Units OK')
                                            : tr('Алгебра/производная OK', 'Алгебр/уламжлал OK', 'CAS Verified')}
                                          {' · '}
                                          {cert.reproChecksum}
                                        </span>
                                      </div>
                                      {cert.steps.length > 0 && (
                                        <div className="mt-0.5 text-[11px] opacity-90">
                                          {cert.steps[cert.steps.length - 1]}
                                        </div>
                                      )}
                                    </div>
                                  );
                                })}
                              </div>
                            </div>
                          )}

                          {msg.orchestrationWarnings &&
                            msg.orchestrationWarnings.filter((w) => w.includes('CAS/SI')).length > 0 && (
                              <div className="text-red-700 dark:text-red-400 font-medium">
                                {msg.orchestrationWarnings
                                  .filter((w) => w.includes('CAS/SI'))
                                  .map((warn, wi) => (
                                    <div key={wi}>{warn}</div>
                                  ))}
                              </div>
                            )}

                          {msg.evaluation && !msg.evaluation.isSocraticCompliant && (
                            <div className="text-amber-700 dark:text-amber-400">
                              {tr(
                                'Методическая заметка: в режиме «Сократ» ответ не содержит наводящего вопроса — попробуйте сформулировать собственный следующий шаг.',
                                'Арга зүйн тэмдэглэл: «Сократ» горимд чиглүүлэх асуулт дутуу байна — дараагийн алхмаа өөрөө дэвшүүлж үзээрэй.',
                                'Pedagogical note: Socratic reply lacked a guiding question — propose your own next reasoning step.'
                              )}
                            </div>
                          )}
                        </div>
                      )}

                    {msg.role === 'model' && (
                      <div className="mt-4 pt-3 border-t border-[#E2E8F0] dark:border-[#262A33] flex flex-wrap items-center justify-between gap-3 text-[11px] text-[#64748B] dark:text-[#848077]">
                        <div className="flex flex-wrap items-center gap-2 font-mono">
                          <span>{displayTimestamp}</span>
                          {msg.isStreaming && (
                            <span className="inline-flex items-center gap-1.5 text-[#1D4ED8] dark:text-[#3B82F6]">
                              <Loader2 className="w-3 h-3 animate-spin" />
                              <span>{tr('Печатает...', 'Бичиж байна...', 'Typing...')}</span>
                              <button
                                type="button"
                                onClick={() => activeRequestAbortRef.current?.abort()}
                                className="ml-1 px-2 py-0.5 rounded border border-[#E2E8F0] dark:border-[#262A33] text-[11px] hover:text-[#0F172A] dark:hover:text-[#F4F1EA] cursor-pointer"
                              >
                                {tr('Стоп', 'Зогс', 'Stop')}
                              </button>
                            </span>
                          )}
                          {msg.activeAgent && (
                            <>
                              <span>·</span>
                              <span className="text-[#1D4ED8] dark:text-[#3B82F6]">
                                {msg.activeAgent.routedBy === 'router'
                                  ? tr('Роутер', 'Чиглүүлэгч', 'Router')
                                  : tr('Агент', 'Агент', 'Agent')}
                                : {resolvedAgentMeta?.name || msg.activeAgent.name}
                              </span>
                            </>
                          )}
                        </div>
                        <div className="flex flex-wrap items-center gap-3">
                          {displayText.includes('```') && !isLoading && (
                            <>
                              <button
                                type="button"
                                onClick={() =>
                                  handleSendMessage(
                                    tr(
                                      'Доработай и расширь этот проект: добавь новые полезные модули, улучши архитектуру, обработку ошибок и сохрани полную совместимость файлов.',
                                      'Энэ төслийг сайжруулж өргөжүүлнэ үү: шинэ модулиуд, илүү сайн архитектур, алдааны удирдлага нэмээд файлуудын нийцтэй байдлыг хадгал.',
                                      'Extend and refine this project: add useful modules, improve architecture and error handling while preserving full file compatibility.'
                                    )
                                  )
                                }
                                className="hover:text-[#1D4ED8] dark:hover:text-[#3B82F6] cursor-pointer font-medium"
                              >
                                {tr('Доработать проект →', 'Төсөл сайжруулах →', 'Extend project →')}
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  handleSendMessage(
                                    tr(
                                      'Проведи строгий Code Review этого кода: проверь граничные случаи, XSS/безопасность, асимптотику и при необходимости выдай исправленные файлы.',
                                      'Энэ кодод нарийн Code Review хийнэ үү: хязгаарын тохиолдол, XSS/аюулгүй байдал, асимптотик ба шаардлагатай бол зассан файлуудыг өгнө үү.',
                                      'Perform a strict Code Review: check edge cases, XSS/security, complexity, and provide fixed files if needed.'
                                    )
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
                                    tr(
                                      'Напиши полноценные unit-тесты для этого проекта (отдельным файлом file="tests/..." с проверкой основных сценариев и крайних случаев).',
                                      'Энэ төсөлд бүрэн unit тест бичнэ үү (file="tests/..." тусдаа файлд үндсэн болон хязгаарын тохиолдлуудыг шалгана).',
                                      'Write full unit tests for this project (in a separate file="tests/..." covering core and edge cases).'
                                    )
                                  )
                                }
                                className="hover:text-[#1D4ED8] dark:hover:text-[#3B82F6] cursor-pointer font-medium"
                              >
                                {tr('+ Тесты', '+ Тестүүд', '+ Tests')}
                              </button>
                            </>
                          )}
                          {!displayText.includes('```') && mIdx > 0 && !msg.imageUrl && !isLoading && (
                            <>
                              <button
                                type="button"
                                onClick={() => {
                                  setAnswerStyle('child');
                                  void handleSendMessage(
                                    tr(
                                      'Объясни этот же самый ответ так, чтобы его легко и с интересом понял 7-летний ребёнок: на простых примерах из жизни, без формул и жаргона.',
                                      'Яг энэ хариултыг 7 настай хүүхэд ч сонирхон амархан ойлгохоор томьёо, хүнд нэр томьёогүйгээр энгийн жишээгээр тайлбарлаач.',
                                      'Explain this exact answer so a curious 7-year-old can easily understand it with real-life examples and no jargon.'
                                    ),
                                    { answerStyle: 'child', mode: 'teacher', deepReasoning: false }
                                  );
                                }}
                                className="hover:text-[#1D4ED8] dark:hover:text-[#3B82F6] cursor-pointer font-medium"
                              >
                                {tr('Как ребёнку', 'Хүүхэд шиг', 'Like I’m 7')}
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  handleSendMessage(
                                    tr(
                                      '[SCIENCE_LAB:domain=physics,kind=both] Преврати это объяснение и уравнения в живую интерактивную научную лабораторию в браузере (Canvas + управление параметрами + графики в реальном времени).',
                                      '[SCIENCE_LAB:domain=physics,kind=both] Энэ тайлбар ба тэгшитгэлүүдийг хөтөч дээрх амьд интерактив лаборатори болгооч (Canvas + параметр тохируулга + бодит график).',
                                      '[SCIENCE_LAB:domain=physics,kind=both] Turn this explanation and its equations into a live interactive browser science lab (Canvas + parameter sliders + real-time plots).'
                                    )
                                  )
                                }
                                className="hover:text-[#1D4ED8] dark:hover:text-[#3B82F6] cursor-pointer font-medium"
                              >
                                {tr('Сделать лабораторию →', 'Лаборатори болгох →', 'Build Lab →')}
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  handleSendMessage(
                                    tr(
                                      'Проверь эту идею или теорию на граничных случаях и приведи строгий контрпример или экспериментальный тест для проверки.',
                                      'Энэ санаа буюу онолыг хязгаарын тохиолдол дээр шалгаж, хатуу сөрөг жишээ эсвэл туршилтын тест гаргаж өгнө үү.',
                                      'Stress-test this idea or theory on boundary cases and provide a strict counterexample or experimental check.'
                                    )
                                  )
                                }
                                className="hover:text-[#1D4ED8] dark:hover:text-[#3B82F6] cursor-pointer font-medium"
                              >
                                {tr('Контрпример', 'Сөрөг жишээ', 'Counterexample')}
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  handleSendMessage(
                                    tr(
                                      'Собери структурированный краткий конспект по твоему ответу: ключевые определения, формулы в LaTeX и 3 проверочных вопроса.',
                                      'Хариулт дээрээ тулгуурлан цэгцтэй товч тэмдэглэл бэлдэнэ үү: гол тодорхойлолт, LaTeX томьёо ба шалгах 3 асуулт.',
                                      'Compile a structured study summary of your answer: key definitions, LaTeX formulas, and 3 self-check questions.'
                                    )
                                  )
                                }
                                className="hover:text-[#1D4ED8] dark:hover:text-[#3B82F6] cursor-pointer font-medium"
                              >
                                {tr('Конспект', 'Хураангуй', 'Summary')}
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
                                  prevUser?.text || tr('Задача из диалога с Архи', 'Архитай хийсэн ярианы бодлого', 'Problem from Archie dialogue'),
                                  prevUser?.studentAttempt || ''
                                );
                              }}
                              className="hover:text-[#1D4ED8] dark:hover:text-[#3B82F6] cursor-pointer font-medium"
                            >
                              {tr('В Cognitive Mirror →', 'Cognitive Mirror руу →', 'Send to Cognitive Mirror →')}
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => handleSpeak(displayText, msg.id)}
                            className="hover:text-[#0F172A] dark:hover:text-[#F4F1EA] flex items-center gap-1 cursor-pointer"
                          >
                            {ttsLoadingId === msg.id ? (
                              <Loader2 className="w-3.5 h-3.5 animate-spin text-[#1D4ED8]" />
                            ) : (
                              <Volume2 className={`w-3.5 h-3.5 ${speakingMessageId === msg.id ? 'text-[#1D4ED8]' : ''}`} />
                            )}
                            <span>
                              {ttsLoadingId === msg.id
                                ? tr('Голос...', 'Дуу...', 'Voice...')
                                : speakingMessageId === msg.id
                                ? tr('Стоп', 'Зогс', 'Stop')
                                : tr('Озвучить', 'Унших', 'Speak')}
                            </span>
                          </button>
                          <button
                            type="button"
                            onClick={() => handleCopy(displayText, msg.id)}
                            className="hover:text-[#0F172A] dark:hover:text-[#F4F1EA] flex items-center gap-1 cursor-pointer"
                          >
                            {copiedId === msg.id ? <Check className="w-3.5 h-3.5 text-[#1D4ED8]" /> : <Copy className="w-3.5 h-3.5" />}
                            <span>
                              {copiedId === msg.id
                                ? tr('Скопировано', 'Хуулагдлаа', 'Copied')
                                : tr('Копировать', 'Хуулах', 'Copy')}
                            </span>
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDownloadNote(displayText)}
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
                              handleDownloadNotePdf(displayText, msg.id, prevUser?.text);
                            }}
                            className="hover:text-[#1D4ED8] dark:hover:text-[#3B82F6] flex items-center gap-1 cursor-pointer font-semibold disabled:opacity-60"
                            title={tr('Скачать ответ как PDF-конспект', 'Хариултыг PDF тэмдэглэл хэлбэрээр татах', 'Download response as PDF note')}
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
              );
            })}

            {isLoading && !messages.some((m) => m.isStreaming && m.text.length > 0) && (
              <div className="flex justify-start animate-fadeIn">
                <div className="bg-white dark:bg-[#121418] border border-[#E2E8F0] dark:border-[#262A33] rounded-xl px-4 py-3 text-xs text-[#475569] dark:text-[#B8B3A8] flex flex-col gap-1.5 max-w-md">
                  <div className="flex items-center gap-2.5 flex-wrap">
                    <RefreshCw className="w-3.5 h-3.5 animate-spin text-[#1D4ED8] dark:text-[#3B82F6] shrink-0" />
                    <span className="font-medium text-[#0F172A] dark:text-[#F4F1EA]">
                      {loadingLabel || tr('Архи анализирует задачу...', 'Архи бодлогыг шинжилж байна...', 'Archie is analyzing the task...')}
                    </span>
                    {loadingElapsedSec > 0 && (
                      <span className="font-mono text-[11px] tabular-nums text-[#64748B] dark:text-[#94A3B8]">
                        {loadingElapsedSec >= 60
                          ? `${Math.floor(loadingElapsedSec / 60)} ${tr('мин', 'мин', 'm')} ${loadingElapsedSec % 60} ${tr('с', 'с', 's')}`
                          : `${loadingElapsedSec} ${tr('с', 'с', 's')}`}
                      </span>
                    )}
                    {composerAction !== 'draw' && (
                      <button
                        type="button"
                        onClick={() => {
                          userCancelledRef.current = true;
                          activeRequestAbortRef.current?.abort();
                        }}
                        className="ml-auto px-2 py-0.5 rounded border border-[#E2E8F0] dark:border-[#262A33] text-[11px] hover:text-[#0F172A] dark:hover:text-[#F4F1EA] flex items-center gap-1 cursor-pointer"
                      >
                        <X className="w-3 h-3" />
                        <span>{tr('Отмена', 'Цуцлах', 'Cancel')}</span>
                      </button>
                    )}
                  </div>
                  {loadingElapsedSec >= 8 && composerAction !== 'draw' && (
                    <div className="text-[11px] text-[#64748B] dark:text-[#94A3B8] leading-snug">
                      {tr(
                        'Глубокое рассуждение и проверка формулы могут занять до 3–5 минут — соединение поддерживается автоматически.',
                        'Гүнзгий бодолт болон томьёо шалгах нь 3–5 минут үргэлжилж болно — холболт автоматаар хадгалагдана.',
                        'Deep reasoning and formula verification may take up to 3–5 minutes — the connection is kept alive automatically.'
                      )}
                    </div>
                  )}
                </div>
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>

          {/* Quick Prompt Row (Adaptive per Active Mode + Language) */}
          <div className="px-5 py-2.5 border-t border-[#E2E8F0] dark:border-[#262A33] bg-[#FFFFFF] dark:bg-[#1A1D23] overflow-x-auto flex gap-2 no-scrollbar">
            {(MODE_STARTERS_BY_LANG[lang][selectedMode] || []).map((starter, sIdx) => (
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
              FOLLOW_UP_SUGGESTIONS_BY_LANG[lang].slice(0, 2).map((s, idx) => (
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
                <span>
                  {tr(
                    `Дневной лимит (${maxRequests}) исчерпан.`,
                    `Өдрийн хязгаар (${maxRequests}) дууслаа.`,
                    `Daily limit (${maxRequests}) reached.`
                  )}
                </span>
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
                    {tr('Диалог', 'Яриа', 'Chat')}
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
                    <span>{tr('Код / Отладка', 'Код / Шалгах', 'Code / Debug')}</span>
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
                    <span>{tr('Сайт', 'Вэбсайт', 'Website')}</span>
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
                    <span>{tr('Проект', 'Төсөл', 'Project')}</span>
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
                    <span>{tr('Наука / Лаб', 'Шинжлэх ухаан / Лаб', 'Science / Lab')}</span>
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
                    <span>{tr('Нарисовать', 'Зурах', 'Draw')}</span>
                  </button>
                </div>

                {composerAction === 'code' && (
                  <div className="flex flex-wrap items-center gap-1.5">
                    <select
                      aria-label={tr('Задача программирования', 'Програмчлалын даалгавар', 'Coding task')}
                      value={codingTask}
                      onChange={(e) => setCodingTask(e.target.value as any)}
                      className="px-2 py-1 rounded border border-[#E2E8F0] dark:border-[#262A33] bg-white dark:bg-[#121418] text-[11px] text-[#0F172A] dark:text-[#F4F1EA]"
                    >
                      <option value="debug">{tr('Отладка / Баг', 'Алдаа засах / Debug', 'Debug / Bugfix')}</option>
                      <option value="algorithm">{tr('Алгоритм / O(·)', 'Алгоритм / O(·)', 'Algorithm / O(·)')}</option>
                      <option value="review">{tr('Код-ревью', 'Код шалгалт', 'Code Review')}</option>
                      <option value="refactor">{tr('Рефакторинг', 'Рефакторинг', 'Refactor')}</option>
                      <option value="tests">{tr('Unit-тесты', 'Unit тестүүд', 'Unit Tests')}</option>
                      <option value="backend">Backend / API</option>
                      <option value="full_app">{tr('Целое приложение / Игра', 'Бүтэн програм / Тоглоом', 'Full App / Game')}</option>
                      <option value="architecture">{tr('Системная архитектура', 'Системийн архитектур', 'System Architecture')}</option>
                    </select>
                    <select
                      aria-label={tr('Язык программирования', 'Програмчлалын хэл', 'Programming language')}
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
                      {showCodeContextBox
                        ? tr('Скрыть код', 'Код нуух', 'Hide code')
                        : tr('+ Код / стектрейс', '+ Код / стектрейс', '+ Code / stacktrace')}
                    </button>
                  </div>
                )}

                {(composerAction === 'code' || composerAction === 'project' || composerAction === 'site') && (
                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        setComposerAction('code');
                        setCodingTask('full_app');
                        setCodingLang('html');
                        setInputValue(
                          tr(
                            'Напиши полноценные шахматы без багов в одном самодостаточном index.html: полные правила ФИДЕ (легальные ходы с проверкой шаха/мата/пата, рокировка с проверкой битых полей, взятие на проходе, превращение пешки в модальном окне, 50 ходов и троекратное повторение), сильный ИИ на альфа-бета отсечении с таблицами позиций, отмена хода, нотация SAN, переворот доски и подсветка последнего хода.',
                            'Нэг бүрэн index.html дотор алдаагүй шатар бич: ФИДЕ бүрэн дүрэм (шаг/мат/пат шалгах, сэлгээ, эн-пассант, хүү дэвших цонх), альфа-бета AI, буцаах, SAN тэмдэглэгээ, самбар эргүүлэх болон сүүлийн нүүдлийн тодруулгатай.',
                            'Write a complete bug-free Chess game in a standalone index.html: full FIDE rules (legal move validation, check/checkmate/stalemate, castling rights and attacked squares, en passant, promotion modal, threefold repetition/50-move rule), alpha-beta AI with piece-square tables, undo move, SAN move log, board flip, and last-move highlights.'
                          )
                        );
                      }}
                      className="px-2 py-1 rounded border border-[#CBD5E1] dark:border-[#334155] bg-[#F8FAFC] dark:bg-[#171A21] hover:border-[#1D4ED8] text-[11px] font-medium text-[#0F172A] dark:text-[#F4F1EA] cursor-pointer whitespace-nowrap"
                    >
                      {tr('Шахматы (FIDE + ИИ)', 'Шатар (ФИДЕ + AI)', 'Chess (FIDE + AI)')}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setComposerAction('code');
                        setCodingTask('full_app');
                        setCodingLang('html');
                        setInputValue(
                          tr(
                            'Создай интерактивный 2D физический движок и песочницу на Canvas (index.html): твёрдые тела, упругие соударения, гравитация, пружины, вектор скорости и энергии в реальном времени, с инструментами рисования тел без багов и утечек анимации.',
                            'Canvas дээр интерактив 2D физик хөдөлгүүр (index.html) бүтээ: хатуу биет, уян мөргөлдөөн, таталцал, пүрш, хурд ба энергийн график, алдаагүй зурах хэрэгслүүд.',
                            'Build an interactive 2D physics sandbox on Canvas (index.html): rigid bodies, elastic collisions, gravity, springs, live velocity/energy plots, and interactive spawn tools.'
                          )
                        );
                      }}
                      className="px-2 py-1 rounded border border-[#CBD5E1] dark:border-[#334155] bg-[#F8FAFC] dark:bg-[#171A21] hover:border-[#1D4ED8] text-[11px] font-medium text-[#0F172A] dark:text-[#F4F1EA] cursor-pointer whitespace-nowrap"
                    >
                      {tr('2D Физический движок', '2D Физик хөдөлгүүр', '2D Physics Engine')}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setComposerAction('project');
                        setProjectStack('web-multi');
                        setInputValue(
                          tr(
                            'Спроектируй многофайловую канбан-систему с аналитикой (index.html, styles.css, src/store.js, src/app.js): перетаскивание задач, фильтры, поиск, графики нагрузки, сохранение в localStorage без заглушек.',
                            'Аналитиктай олон файлт канбан систем (index.html, styles.css, src/store.js, src/app.js) бүтээ: чирж зөөх, шүүлтүүр, хайлт, ачааллын график, localStorage хадгалалт.',
                            'Architect a multi-file Kanban & analytics workspace (index.html, styles.css, src/store.js, src/app.js): drag-and-drop cards, filters, search, workload charts, localStorage persistence.'
                          )
                        );
                      }}
                      className="px-2 py-1 rounded border border-[#CBD5E1] dark:border-[#334155] bg-[#F8FAFC] dark:bg-[#171A21] hover:border-[#1D4ED8] text-[11px] font-medium text-[#0F172A] dark:text-[#F4F1EA] cursor-pointer whitespace-nowrap"
                    >
                      {tr('Канбан + Аналитика', 'Канбан + Аналитик', 'Kanban + Analytics')}
                    </button>
                  </div>
                )}

                {composerAction === 'project' && (
                  <select
                    aria-label={tr('Стек проекта', 'Төслийн стек', 'Project stack')}
                    value={projectStack}
                    onChange={(e) => setProjectStack(e.target.value as any)}
                    className="px-2 py-1 rounded border border-[#E2E8F0] dark:border-[#262A33] bg-white dark:bg-[#121418] text-[11px] text-[#0F172A] dark:text-[#F4F1EA]"
                  >
                    <option value="web-multi">{tr('Веб-проект (HTML/CSS/JS · Live)', 'Вэб төсөл (HTML/CSS/JS · Live)', 'Web Project (HTML/CSS/JS · Live)')}</option>
                    <option value="react-ts">React + TypeScript</option>
                    <option value="fullstack">Full-Stack (React + Node.js)</option>
                    <option value="python">Python / Backend</option>
                  </select>
                )}

                {composerAction === 'science' && (
                  <div className="flex items-center gap-1.5">
                    <select
                      aria-label={tr('Научная дисциплина', 'Шинжлэх ухааны салбар', 'Science domain')}
                      value={scienceDomain}
                      onChange={(e) => setScienceDomain(e.target.value as any)}
                      className="px-2 py-1 rounded border border-[#E2E8F0] dark:border-[#262A33] bg-white dark:bg-[#121418] text-[11px] text-[#0F172A] dark:text-[#F4F1EA]"
                    >
                      <option value="physics">{tr('Физика', 'Физик', 'Physics')}</option>
                      <option value="chemistry">{tr('Химия', 'Хими', 'Chemistry')}</option>
                      <option value="math">{tr('Математика', 'Математик', 'Mathematics')}</option>
                    </select>
                    <select
                      aria-label={tr('Формат научного режима', 'Шинжлэх ухааны горим', 'Science mode format')}
                      value={scienceKind}
                      onChange={(e) => setScienceKind(e.target.value as any)}
                      className="px-2 py-1 rounded border border-[#E2E8F0] dark:border-[#262A33] bg-white dark:bg-[#121418] text-[11px] text-[#0F172A] dark:text-[#F4F1EA]"
                    >
                      <option value="both">{tr('Теория + Лаборатория', 'Онол + Лаборатори', 'Theory + Lab')}</option>
                      <option value="lab">{tr('Только лаборатория (Live)', 'Зөвхөн лаборатори (Live)', 'Lab Only (Live)')}</option>
                      <option value="theory">{tr('Только теория и вывод', 'Зөвхөн онол ба гаргалгаа', 'Theory & Derivation Only')}</option>
                    </select>
                  </div>
                )}

                {composerAction === 'draw' && (
                  <div className="flex items-center gap-1.5">
                    <select
                      aria-label={tr('Стиль рисунка', 'Зургийн хэв маяг', 'Artwork style')}
                      value={drawStyle}
                      onChange={(e) => setDrawStyle(e.target.value as any)}
                      className="px-2 py-1 rounded border border-[#E2E8F0] dark:border-[#262A33] bg-white dark:bg-[#121418] text-[11px] text-[#0F172A] dark:text-[#F4F1EA]"
                    >
                      <option value="illustration">{tr('Иллюстрация', 'Зураглал', 'Illustration')}</option>
                      <option value="realistic">{tr('Реализм', 'Бодит хэв маяг', 'Realistic')}</option>
                      <option value="concept">{tr('Концепт-арт', 'Концепт арт', 'Concept Art')}</option>
                      <option value="diagram">{tr('Научная схема', 'Шинжлэх ухааны схем', 'Scientific Diagram')}</option>
                      <option value="sketch">{tr('Скетч', 'Ноорог', 'Sketch')}</option>
                    </select>
                    <select
                      aria-label={tr('Соотношение сторон рисунка', 'Зургийн харьцаа', 'Aspect ratio')}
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
                    {showAttemptBox
                      ? tr('Скрыть мою попытку', 'Миний оролдлогыг нуух', 'Hide my attempt')
                      : tr('+ Моя попытка (Human First)', '+ Миний оролдлого (Human First)', '+ My Attempt (Human First)')}
                  </button>
                )}

                {composerAction === 'chat' && (
                  <select
                    aria-label={tr('Режим самостоятельности (MODE A–D)', 'Бие даасан байдлын горим', 'Autonomy mode (MODE A–D)')}
                    value={independenceMode}
                    onChange={(e) => {
                      const nextMode = e.target.value as 'auto' | 'independent' | 'socrates' | 'guided' | 'demonstration';
                      setIndependenceMode(nextMode);
                      fetch('/api/cognitive/independence/mode', {
                        method: 'PUT',
                        credentials: 'include',
                        headers: buildRequestHeaders({ 'Content-Type': 'application/json' }),
                        body: JSON.stringify({ mode: nextMode === 'auto' ? null : nextMode }),
                      }).catch(() => {});
                    }}
                    className="px-2 py-1 rounded border border-[#E2E8F0] dark:border-[#262A33] bg-white dark:bg-[#121418] text-[11px] font-mono text-[#0F172A] dark:text-[#F4F1EA]"
                  >
                    <option value="auto">{tr('Автономия: Авто', 'Авто: Горим', 'Autonomy: Auto')}</option>
                    <option value="independent">{tr('MODE A: Без подсказок', 'MODE A: Бие даасан', 'MODE A: Independent')}</option>
                    <option value="socrates">{tr('MODE B: Сократ', 'MODE B: Сократ', 'MODE B: Socratic')}</option>
                    <option value="guided">{tr('MODE C: Шаги с опорой', 'MODE C: Алхамтай', 'MODE C: Guided')}</option>
                    <option value="demonstration">{tr('MODE D: Полный разбор', 'MODE D: Бүрэн тайлбар', 'MODE D: Demonstration')}</option>
                  </select>
                )}
              </div>
              {onSendToMirror && inputValue.trim() && studentAttempt.trim() && (
                <button
                  type="button"
                  onClick={() => onSendToMirror(inputValue.trim(), studentAttempt.trim())}
                  className="text-[11px] font-medium text-[#1D4ED8] dark:text-[#3B82F6] hover:underline cursor-pointer"
                >
                  {tr('Разобрать ход мысли в Cognitive Mirror →', 'Cognitive Mirror дотор сэтгэлгээгээ шинжлэх →', 'Analyze reasoning in Cognitive Mirror →')}
                </button>
              )}
            </div>

            {showCodeContextBox && composerAction === 'code' && (
              <textarea
                value={codeContextInput}
                onChange={(e) => setCodeContextInput(e.target.value)}
                rows={4}
                spellCheck={false}
                placeholder={tr(
                  'Вставьте фрагмент кода, стектрейс ошибки или тест — Архи проверит каждую строку и крайние случаи...',
                  'Код, алдааны стектрейс эсвэл тестээ буулгана уу — Архи мөр бүрийг шалгана...',
                  'Paste your code snippet, stacktrace, or test — Archie will inspect every line and edge case...'
                )}
                className="w-full bg-[#F8FAFC]/80 dark:bg-[#0B0C0E] border border-[#E2E8F0] dark:border-[#262A33] rounded-lg px-4 py-2 font-mono text-xs text-[#0F172A] dark:text-[#E2E8F0] placeholder-[#64748B] dark:placeholder-[#848077] focus:outline-none focus:border-[#1D4ED8] dark:focus:border-[#3B82F6] resize-y"
              />
            )}

            {showAttemptBox && composerAction !== 'draw' && (
              <textarea
                value={studentAttempt}
                onChange={(e) => setStudentAttempt(e.target.value)}
                rows={2}
                placeholder={tr(
                  'Опишите вашу гипотезу, выбранный закон или первые шаги решения — Архи проверит именно их...',
                  'Өөрийн таамаглал, сонгосон хууль эсвэл эхний алхмуудаа бичнэ үү — Архи яг түүнийг шалгана...',
                  'Describe your hypothesis, chosen law, or initial steps — Archie will check your reasoning first...'
                )}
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
                    ? tr(
                        'Опишите рисунок для Архи (например: золотая сова над горной обсерваторией)...',
                        'Архид зориулсан зургаа тайлбарлана уу (жишээ: уулын одон орон судлалын станц дээрх алтан шар шувуу)...',
                        'Describe artwork for Archie (e.g., golden owl flying over a mountain observatory)...'
                      )
                    : composerAction === 'code'
                    ? tr(
                        'Опишите баг, алгоритм, API или рефакторинг (при необходимости вставьте код кнопкой «+ Код / стектрейс»)...',
                        'Алдаа, алгоритм, API эсвэл рефакторингоо бичнэ үү («+ Код / стектрейс» товчоор код нэмэх боломжтой)...',
                        'Describe the bug, algorithm, API, or refactor (paste code via "+ Code / stacktrace" if needed)...'
                      )
                    : composerAction === 'science'
                    ? tr(
                        'Опишите явление, теорию или лабораторию (например: титрование уксусной кислоты, орбиты 3 тел, ряды Фурье)...',
                        'Үзэгдэл, онол эсвэл лабораторио бичнэ үү (жишээ: цууны хүчлийн титрлэлт, 3 биетийн тойрог зам, Фурье цуваа)...',
                        'Describe a phenomenon, theory, or lab (e.g., acetic acid titration, 3-body orbits, Fourier series)...'
                      )
                    : composerAction === 'project'
                    ? tr(
                        'Опишите масштабный проект (например: CRM с аналитикой, канбан-доска, трекер задач, платформа)...',
                        'Том төслөө тайлбарлана уу (жишээ: аналитиктай CRM, канбан самбар, даалгаврын хөтөч)...',
                        'Describe a full project (e.g., CRM with analytics, Kanban board, task tracker, platform)...'
                      )
                    : composerAction === 'site'
                    ? tr(
                        'Опишите сайт, который должен написать Архи (например: лендинг кофейни, портфолио, трекер)...',
                        'Архигийн бичих вэбсайтыг тайлбарлана уу (жишээ: кофе шопын вэбсайт, портфолио)...',
                        'Describe the website Archie should build (e.g., coffee shop landing, portfolio, tracker)...'
                      )
                    : selectedMode === 'reverse'
                    ? tr(
                        'Объясните тему своими словами так, как будто обучаете Архи...',
                        'Архид зааж байгаа мэтээр сэдвээ өөрийн үгээр тайлбарлана уу...',
                        'Explain the topic in your own words as if teaching Archie...'
                      )
                    : tr(
                        'Задайте вопрос, попросите построить теорию, создать лабораторию или написать сайт (Enter — отправить)...',
                        'Архиас асуух асуултаа бичнэ үү...',
                        'Ask Archie to solve a problem, write a website, or draw something...'
                      )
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
                title={tr('Голосовой ввод', 'Дуугаар оруулах', 'Voice input')}
              >
                <Mic className="w-4 h-4" />
              </button>
              <button
                type="submit"
                disabled={!inputValue.trim() || isLoading}
                className="px-5 py-3 rounded-lg bg-[#1D4ED8] dark:bg-[#3B82F6] hover:bg-[#1E40AF] dark:hover:bg-[#2563EB] disabled:opacity-40 text-white text-sm font-semibold transition-colors cursor-pointer flex items-center gap-2 shrink-0"
              >
                <span className="hidden sm:inline">{tr('Отправить', 'Илгээх', 'Send')}</span>
                <Send className="w-4 h-4" />
              </button>
            </div>
          </form>
        </div>
      </div>

      <SavedConversationsDrawer
        isOpen={isConversationsOpen}
        onClose={() => setIsConversationsOpen(false)}
        conversations={savedConversations}
        activeConversationId={activeConversationId}
        isLoadingList={loadingConversations}
        isCloudSynced={isCloudConversationsActive()}
        onNewChat={clearChat}
        onSelectConversation={(meta) => void handleLoadConversation(meta)}
        onRenameConversation={(meta, title) => void handleRenameConversation(meta, title)}
        onDeleteConversation={(meta) => void handleDeleteConversation(meta)}
      />

      <DeepResearchMarathonModal
        isOpen={isMarathonOpen}
        onClose={() => setIsMarathonOpen(false)}
        defaultPrompt={inputValue.trim() || undefined}
        lang={activeLang}
        onImportReportToChat={handleImportResearchReport}
      />
    </section>
  );
};
