import React, { useState, useEffect } from 'react';
import { 
  Sparkles, Presentation, BookOpen, FileText, CheckCircle2, 
  Layers, Lightbulb, ChevronLeft, ChevronRight, Copy, Check, 
  RefreshCw, Download, Edit3, Image as ImageIcon, Plus, Trash2, 
  Printer, ArrowLeft, ArrowRight, Maximize2, Minimize2, Film, 
  Wand2, Palette, Type, ScrollText, X, RotateCcw, CopyPlus, FileDown,
  LayoutGrid, Timer, Play, Pause, Crosshair, EyeOff
} from 'lucide-react';
import type {
  MaterialFormat,
  PresentationFontFamily,
  PresentationSlide,
  SlideTransitionConfig,
  TemplateId,
  ThemeConfig,
  UserPlan,
} from '../types.ts';
import { SlidesGenerator } from './slides/SlidesGenerator.tsx';
import { SlideRenderer } from './slides/SlideRenderer.tsx';
import { AnimationModal } from './slides/AnimationModal.tsx';
import { ImageSearchModal } from './slides/ImageSearchModal.tsx';
import { SlideEditModal } from './slides/SlideEditModal.tsx';
import { PRESENTATION_FONTS } from '../data/presentationFonts.ts';
import { ScientificMarkdown } from './ScientificMarkdown.tsx';
import { generatePresentonHtmlBundle } from '../utils/presentonHtmlExport.ts';
import {
  buildMaterialPdfDocument,
  downloadStructuredPdf,
  printStructuredDocument,
} from '../utils/pdfExport.ts';
import { notifyAuthRequired } from '../services/apiClient.ts';
import { useLanguage } from '../i18n/LanguageContext.tsx';
import { LAYOUT_LABELS_I18N, pickTri, SLIDE_THEMES_I18N } from '../i18n/slidesTranslations.ts';

const THEMES: Record<TemplateId, ThemeConfig> = {
  'theme-dark': { 
    name: '🌟 Тёмный Графит', 
    bg: '0a0f1d', 
    title: '38bdf8', 
    subtitle: '94a3b8', 
    text: 'f8fafc', 
    accent: 'f59e0b', 
    isDark: true,
    styleDescription: 'Графитовый стиль с неоновой типографикой и ключевыми фактами'
  },
  'theme-bento': { 
    name: '🍱 Модульная Бенто-Сетка', 
    bg: '0f172a', 
    title: '818cf8', 
    subtitle: 'cbd5e1', 
    text: 'ffffff', 
    accent: 'ec4899', 
    isDark: true,
    styleDescription: 'Модульная сетка информационных блоков со стеклянными карточками'
  },
  'theme-ivory': { 
    name: '🏛️ Слоновая Кость', 
    bg: 'fbfbfa', 
    title: '0f172a', 
    subtitle: '475569', 
    text: '1e293b', 
    accent: '2563eb', 
    isDark: false,
    styleDescription: 'Светлый академический стандарт с сапфировыми маркерами'
  },
  'theme-biotech': { 
    name: '🌿 Изумрудный Биотех', 
    bg: '022c22', 
    title: '34d399', 
    subtitle: 'a7f3d0', 
    text: 'f0fdf4', 
    accent: '10b981', 
    isDark: true,
    styleDescription: 'Природная палитра для биологии, экологии и медицины'
  },
  'theme-cyber': { 
    name: '⚡ Квантум & Технологии', 
    bg: '0b0b1a', 
    title: 'a855f7', 
    subtitle: 'cbd5e1', 
    text: 'f5f3ff', 
    accent: '06b6d4', 
    isDark: true,
    styleDescription: 'Глубокий космический стиль для физики, кода и микроэлектроники'
  },
  'theme-academic': { 
    name: '🔬 Академический Чистый', 
    bg: 'ffffff', 
    title: '18181b', 
    subtitle: '3f3f46', 
    text: '09090b', 
    accent: '4338ca', 
    isDark: false,
    styleDescription: 'Строгая швейцарская университетская типографика'
  },
  'theme-nova': {
    name: '🌌 Неоновая Nova (Presenton)',
    bg: '081225',
    title: '38bdf8',
    subtitle: '93c5fd',
    text: 'f8fafc',
    accent: '06b6d4',
    isDark: true,
    styleDescription: 'Футуристический стиль с неоновыми градиентами для технологий и физики'
  },
  'theme-momentum': {
    name: '🚀 Моментум & Бизнес (Presenton)',
    bg: 'f8fafc',
    title: '1e293b',
    subtitle: '475569',
    text: '0f172a',
    accent: '2563eb',
    isDark: false,
    styleDescription: 'Энергичный премиальный стиль для стратегии, науки и проектов'
  },
  'theme-verdant': {
    name: '🍃 Изумрудный Вердант (Presenton)',
    bg: 'f4f7f4',
    title: '14532d',
    subtitle: '166534',
    text: '1f2937',
    accent: '15803d',
    isDark: false,
    styleDescription: 'Органический эко-стиль с мягкой зеленой палитрой для биологии'
  },
  'theme-dynamic': {
    name: '🔥 Динамичный Уголь (Presenton)',
    bg: '171717',
    title: 'fb923c',
    subtitle: 'fed7aa',
    text: 'fafafa',
    accent: 'f97316',
    isDark: true,
    styleDescription: 'Контрастный темный стиль с теплыми янтарными акцентами'
  },
  'theme-pulse': {
    name: '🩺 Клинический Пульс (Presenton)',
    bg: 'f0f7ff',
    title: '0f2847',
    subtitle: '1e40af',
    text: '1e293b',
    accent: '0284c7',
    isDark: false,
    styleDescription: 'Кристально чистый стиль для медицины и лабораторных исследований'
  },
  'theme-executive': {
    name: '👑 Лидерский Аметист (Presenton)',
    bg: '0f0a1c',
    title: 'c084fc',
    subtitle: 'e9d5ff',
    text: 'fdf4ff',
    accent: '9333ea',
    isDark: true,
    styleDescription: 'Статусный стиль с королевскими аметистовыми и лавандовыми акцентами'
  },
  // Backward compatibility aliases
  'neuroslide-dark': { name: '🌟 Тёмный Графит', bg: '0a0f1d', title: '38bdf8', subtitle: '94a3b8', text: 'f8fafc', accent: 'f59e0b', isDark: true, styleDescription: 'Графитовый стиль с неоновой типографикой и ключевыми фактами' },
  'neuroslide-bento': { name: '🍱 Модульная Бенто-Сетка', bg: '0f172a', title: '818cf8', subtitle: 'cbd5e1', text: 'ffffff', accent: 'ec4899', isDark: true, styleDescription: 'Модульная сетка информационных блоков со стеклянными карточками' },
  'neuroslide-ivory': { name: '🏛️ Слоновая Кость', bg: 'fbfbfa', title: '0f172a', subtitle: '475569', text: '1e293b', accent: '2563eb', isDark: false, styleDescription: 'Светлый академический стандарт с сапфировыми маркерами' },
  'neuroslide-biotech': { name: '🌿 Изумрудный Биотех', bg: '022c22', title: '34d399', subtitle: 'a7f3d0', text: 'f0fdf4', accent: '10b981', isDark: true, styleDescription: 'Природная палитра для биологии, экологии и медицины' },
  'neuroslide-cyber': { name: '⚡ Квантум & Технологии', bg: '0b0b1a', title: 'a855f7', subtitle: 'cbd5e1', text: 'f5f3ff', accent: '06b6d4', isDark: true, styleDescription: 'Глубокий космический стиль для физики, кода и микроэлектроники' },
  'neuroslide-academic': { name: '🔬 Академический Чистый', bg: 'ffffff', title: '18181b', subtitle: '3f3f46', text: '09090b', accent: '4338ca', isDark: false, styleDescription: 'Строгая швейцарская университетская типографика' },
  'business-graphic': { name: 'Business Graphic', bg: 'ffffff', title: '0f172a', subtitle: '334155', text: '1e293b', accent: '2563eb', isDark: false },
  'bento-ui': { name: 'Bento UI', bg: 'f1f5f9', title: '0f172a', subtitle: '475569', text: '1e293b', accent: '6366f1', isDark: false },
  'black-fold': { name: 'Black Fold', bg: '0f172a', title: 'facc15', subtitle: 'e2e8f0', text: 'f8fafc', accent: 'facc15', isDark: true },
  'premium-research': { name: 'Premium Research', bg: '020617', title: '38bdf8', subtitle: '94a3b8', text: 'f8fafc', accent: '0ea5e9', isDark: true },
  'rainbow-gradient': { name: 'Rainbow Gradient', bg: '0f172a', title: 'ffffff', subtitle: 'cbd5e1', text: 'f1f5f9', accent: 'e11d48', isDark: true },
  'electric-red-blue': { name: 'Electric Red-Blue', bg: 'dc2626', title: 'ffffff', subtitle: 'fecaca', text: 'fef2f2', accent: '2563eb', isDark: true },
  'monochrome': { name: 'Monochrome', bg: 'ffffff', title: '000000', subtitle: '404040', text: '171717', accent: '000000', isDark: false },
  'bold-banner': { name: 'Bold Banner', bg: 'facc15', title: '000000', subtitle: '171717', text: '000000', accent: '000000', isDark: false },
  'electric-blue': { name: 'Electric Blue', bg: 'ffffff', title: '1e293b', subtitle: '475569', text: '0f172a', accent: '2563eb', isDark: false },
  'architectural': { name: 'Architectural', bg: 'f5f5f4', title: '1c1917', subtitle: '57534e', text: '292524', accent: 'a16207', isDark: false },
};

const FORMAT_ICONS: Record<MaterialFormat, React.ElementType> = {
  presentation: Presentation,
  lesson: BookOpen,
  summary: FileText,
  test: CheckCircle2,
  flashcards: Layers,
  explanation: Lightbulb,
};

const PRESET_TOPICS_I18N = [
  {
    ru: 'Сделай презентацию про изобретения XIX века на 8 слайдов…',
    mn: 'XIX зууны нээлтүүдийн тухай 8 слайдтай илтгэл хийгээч…',
    en: 'Create an 8-slide presentation on 19th-century inventions…',
  },
  {
    ru: 'Вторая мировая война: причины и итоги',
    mn: 'Дэлхийн хоёрдугаар дайн: шалтгаан ба үр дүн',
    en: 'World War II: causes and outcomes',
  },
  {
    ru: 'Фотосинтез для 8 класса — 6 слайдов',
    mn: '8-р ангид зориулсан фотосинтез — 6 слайд',
    en: 'Photosynthesis for 8th grade — 6 slides',
  },
  {
    ru: 'Как работают квантовые компьютеры простыми словами',
    mn: 'Квант компьютер хэрхэн ажилладгийг энгийнээр тайлбарла',
    en: 'How quantum computers work in simple terms',
  },
];

function createSlideBackdropDataUrl(theme: ThemeConfig): string {
  const bg = `#${theme.bg}`;
  const accent = `#${theme.accent}`;
  const title = `#${theme.title}`;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="500" viewBox="0 0 800 500">
    <defs>
      <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="${bg}" />
        <stop offset="100%" stop-color="${title}" stop-opacity="0.22" />
      </linearGradient>
    </defs>
    <rect width="800" height="500" fill="url(#g)" />
    <circle cx="620" cy="140" r="190" fill="${accent}" fill-opacity="0.16" />
    <circle cx="210" cy="390" r="150" fill="${title}" fill-opacity="0.14" />
    <path d="M60 410 Q 260 220 440 310 T 740 120" fill="none" stroke="${accent}" stroke-width="3" stroke-opacity="0.55" />
    <path d="M60 435 Q 260 245 440 335 T 740 145" fill="none" stroke="${title}" stroke-width="1.5" stroke-opacity="0.35" stroke-dasharray="6 8" />
  </svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

const DEFAULT_TOPIC_BY_LANG: Record<string, string> = {
  ru: 'Изобретения XIX века — 8 слайдов',
  mn: 'XIX зууны нээлтүүд — 8 слайд',
  en: '19th-Century Inventions — 8 Slides',
};

interface MaterialGeneratorSectionProps {
  onOpenSchoolPresentations?: () => void;
  onOpenAiTeacher?: (presetPrompt?: string) => void;
  userPlan?: UserPlan;
  requestsRemaining?: number;
  maxRequests?: number;
  onConsumeRequest?: () => boolean;
  onOpenPricing?: () => void;
  presetTopic?: string | null;
}

export const MaterialGeneratorSection: React.FC<MaterialGeneratorSectionProps> = ({
  onOpenSchoolPresentations,
  onOpenAiTeacher,
  userPlan = 'free',
  requestsRemaining = 15,
  maxRequests = 15,
  onConsumeRequest,
  onOpenPricing,
  presetTopic,
}) => {
  const { language, tr } = useLanguage();
  const [selectedFormat, setSelectedFormat] = useState<MaterialFormat>('presentation');
  const [selectedTemplate, setSelectedTemplate] = useState<TemplateId>('theme-dark');
  const [aiVersion, setAiVersion] = useState<'ultra-3.8' | 'pro-3.8' | 'academic-3.5'>('ultra-3.8');
  const [topicInput, setTopicInput] = useState(DEFAULT_TOPIC_BY_LANG[language] || DEFAULT_TOPIC_BY_LANG.ru);
  const [isGenerating, setIsGenerating] = useState(false);
  const [generatedResult, setGeneratedResult] = useState<any>(null);

  const getThemeName = (tid: TemplateId) => {
    const i18n = SLIDE_THEMES_I18N[tid];
    return i18n ? pickTri(i18n.name, language) : THEMES[tid]?.name || tid;
  };
  const getThemeDesc = (tid: TemplateId, fallback?: string) => {
    const i18n = SLIDE_THEMES_I18N[tid];
    return i18n?.styleDescription
      ? pickTri(i18n.styleDescription, language)
      : fallback || tr('Шаблон презентации', 'Илтгэлийн загвар', 'Presentation theme');
  };

  const formatMeta: Record<MaterialFormat, { label: string; icon: React.ElementType; hint: string }> = {
    presentation: {
      label: tr('Презентация', 'Илтгэл', 'Presentation'),
      icon: FORMAT_ICONS.presentation,
      hint: tr(
        '💡 Слайды с заголовками, фактами, дизайном и заметками спикера',
        '💡 Гарчиг, баримт, дизайн, илтгэгчийн тэмдэглэлтэй слайдууд',
        '💡 Slides with structured headings, facts, themes, and speaker notes'
      ),
    },
    lesson: {
      label: tr('Урок', 'Хичээл', 'Lesson'),
      icon: FORMAT_ICONS.lesson,
      hint: tr(
        '📘 Полноценный структурированный урок с теорией и практическими примерами',
        '📘 Онол, практик жишээтэй бүрэн бүтэцлэгдсэн хичээл',
        '📘 Complete structured lesson with theory and worked examples'
      ),
    },
    summary: {
      label: tr('Конспект', 'Хураангуй', 'Summary'),
      icon: FORMAT_ICONS.summary,
      hint: tr(
        '📝 Краткая выжимка с тезисами, терминами и ключевыми формулами',
        '📝 Гол санаа, нэр томьёо, түлхүүр томьёо бүхий товч хураангуй',
        '📝 Concise cheat sheet with key takeaways, terms, and formulas'
      ),
    },
    test: {
      label: tr('Тест', 'Тест', 'Quiz'),
      icon: FORMAT_ICONS.test,
      hint: tr(
        '🎯 Интерактивный тест с вариантами ответов, проверкой и пояснениями',
        '🎯 Хариултын сонголт, шалгалт, тайлбартай интерактив тест',
        '🎯 Interactive multiple-choice quiz with instant grading and explanations'
      ),
    },
    flashcards: {
      label: tr('Карточки', 'Флэш-карт', 'Flashcards'),
      icon: FORMAT_ICONS.flashcards,
      hint: tr(
        '🗂️ Интерактивные флеш-карточки для интервального запоминания',
        '🗂️ Интервал давталтаар цээжлэх интерактив флэш-картууд',
        '🗂️ Interactive flashcards designed for spaced-repetition mastery'
      ),
    },
    explanation: {
      label: tr('Объяснение', 'Тайлбар', 'Explanation'),
      icon: FORMAT_ICONS.explanation,
      hint: tr(
        '💡 Простое объяснение сложной темы «на пальцах» для любого возраста',
        '💡 Нарийн сэдвийг ямар ч насныханд энгийнээр тайлбарлах нь',
        '💡 Clear intuitive explanation of a complex topic for any level'
      ),
    },
  };

  const presetTopics = PRESET_TOPICS_I18N.map((item) => pickTri(item, language));

  React.useEffect(() => {
    setTopicInput((prev) => {
      const isDefault = Object.values(DEFAULT_TOPIC_BY_LANG).includes(prev);
      return isDefault ? (DEFAULT_TOPIC_BY_LANG[language] || DEFAULT_TOPIC_BY_LANG.ru) : prev;
    });
  }, [language]);

  React.useEffect(() => {
    if (presetTopic) {
      setSelectedFormat('presentation');
      setTopicInput(presetTopic);
    }
  }, [presetTopic]);

  // Presentation viewer state
  const [currentSlideIndex, setCurrentSlideIndex] = useState(0);

  // Test viewer state
  const [userAnswers, setUserAnswers] = useState<Record<number, number>>({});

  // Flashcards state & spaced-repetition mastery
  const [currentCardIndex, setCurrentCardIndex] = useState(0);
  const [isCardFlipped, setIsCardFlipped] = useState(false);
  const [cardMastery, setCardMastery] = useState<Record<number, 'known' | 'review'>>({});
  const [onlyReviewCards, setOnlyReviewCards] = useState(false);

  const [copied, setCopied] = useState(false);
  const [isExportingPptx, setIsExportingPptx] = useState(false);
  const [isExportingPdf, setIsExportingPdf] = useState(false);

  // Modals & slide management state
  const [selectedFont, setSelectedFont] = useState<PresentationFontFamily>('montserrat');
  const [globalAnimationsEnabled, setGlobalAnimationsEnabled] = useState(true);
  const [isImageModalOpen, setIsImageModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [isAnimationModalOpen, setIsAnimationModalOpen] = useState(false);
  const [previewNonce, setPreviewNonce] = useState(0);
  const [isFullscreenMode, setIsFullscreenMode] = useState(false);
  const [showFullscreenNotes, setShowFullscreenNotes] = useState(false);
  const [showSlideGrid, setShowSlideGrid] = useState(false);
  const [showInlineNotes, setShowInlineNotes] = useState(false);
  const [rehearsalRunning, setRehearsalRunning] = useState(false);
  const [rehearsalSec, setRehearsalSec] = useState(0);
  const [autoPlay, setAutoPlay] = useState(false);
  const [autoPlaySec, setAutoPlaySec] = useState<5 | 10 | 15>(10);
  const [laserOn, setLaserOn] = useState(false);
  const [laserPos, setLaserPos] = useState<{ x: number; y: number } | null>(null);
  const [blackout, setBlackout] = useState(false);
  const [isRegeneratingSlide, setIsRegeneratingSlide] = useState(false);
  const [isRefiningSlide, setIsRefiningSlide] = useState(false);
  const [currentStylePreset, setCurrentStylePreset] = useState('Академический');
  const [lastSlideRequest, setLastSlideRequest] = useState<{ topic: string; options: any } | null>(null);
  const [apiError, setApiError] = useState<string | null>(null);

  const formatTimer = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  const handleUpdateSpeakerNotes = (idx: number, value: string) => {
    if (!generatedResult?.slides?.[idx]) return;
    const nextSlides = [...generatedResult.slides];
    nextSlides[idx] = { ...nextSlides[idx], speakerNotes: value };
    setGeneratedResult({ ...generatedResult, slides: nextSlides });
  };

  const handleMoveSlideAt = (fromIdx: number, dir: 'left' | 'right') => {
    if (!generatedResult?.slides) return;
    const toIdx = dir === 'left' ? fromIdx - 1 : fromIdx + 1;
    if (toIdx < 0 || toIdx >= generatedResult.slides.length) return;
    const nextSlides = [...generatedResult.slides];
    const [moved] = nextSlides.splice(fromIdx, 1);
    nextSlides.splice(toIdx, 0, moved);
    setGeneratedResult({ ...generatedResult, slides: nextSlides });
    if (currentSlideIndex === fromIdx) setCurrentSlideIndex(toIdx);
    else if (currentSlideIndex === toIdx) setCurrentSlideIndex(fromIdx);
  };

  useEffect(() => {
    if (!rehearsalRunning) return;
    const id = window.setInterval(() => setRehearsalSec((s) => s + 1), 1000);
    return () => window.clearInterval(id);
  }, [rehearsalRunning]);

  useEffect(() => {
    if (!isFullscreenMode || !autoPlay || blackout || showSlideGrid) return;
    const total = generatedResult?.slides?.length || 0;
    if (total <= 1) return;
    const id = window.setInterval(() => {
      setCurrentSlideIndex((prev) => (prev + 1 >= total ? 0 : prev + 1));
    }, autoPlaySec * 1000);
    return () => window.clearInterval(id);
  }, [isFullscreenMode, autoPlay, autoPlaySec, blackout, showSlideGrid, generatedResult]);

  useEffect(() => {
    if (!isFullscreenMode) {
      setBlackout(false);
      setLaserOn(false);
      setAutoPlay(false);
      setRehearsalRunning(false);
      return;
    }
    const total = generatedResult?.slides?.length || 0;
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const typing = target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT');
      if (e.key === 'Escape') {
        if (blackout) setBlackout(false);
        else if (showSlideGrid) setShowSlideGrid(false);
        else setIsFullscreenMode(false);
        return;
      }
      if (typing) return;
      if (e.key === 'ArrowRight' || e.key === ' ' || e.key === 'PageDown') {
        e.preventDefault();
        setCurrentSlideIndex((prev) => Math.min(Math.max(total - 1, 0), prev + 1));
      } else if (e.key === 'ArrowLeft' || e.key === 'PageUp') {
        e.preventDefault();
        setCurrentSlideIndex((prev) => Math.max(0, prev - 1));
      } else if (typeof e.key === 'string') {
        const k = e.key.toLowerCase();
        if (k === 'n') setShowFullscreenNotes((prev) => !prev);
        else if (k === 'g') setShowSlideGrid((prev) => !prev);
        else if (k === 't') setRehearsalRunning((prev) => !prev);
        else if (k === 'a') setAutoPlay((prev) => !prev);
        else if (k === 'l') setLaserOn((prev) => !prev);
        else if (k === 'b') setBlackout((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isFullscreenMode, generatedResult, blackout, showSlideGrid]);

  // Keyboard shortcuts for Flashcards mode (Space = flip, Arrows = prev/next)
  useEffect(() => {
    if (selectedFormat !== 'flashcards' || !generatedResult?.cards?.length || isFullscreenMode) return;
    const total = generatedResult.cards.length;
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT')) {
        return;
      }
      if (e.key === ' ') {
        e.preventDefault();
        setIsCardFlipped((f) => !f);
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        setCurrentCardIndex((prev) => Math.min(total - 1, prev + 1));
        setIsCardFlipped(false);
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        setCurrentCardIndex((prev) => Math.max(0, prev - 1));
        setIsCardFlipped(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [selectedFormat, generatedResult, isFullscreenMode]);

  // Slide Image and Content Handlers
  const handleSelectImage = (imageData: { url: string; author?: string; source: string; title?: string }) => {
    if (!generatedResult || !generatedResult.slides) return;
    const newSlides = [...generatedResult.slides];
    newSlides[currentSlideIndex] = {
      ...newSlides[currentSlideIndex],
      imageUrl: imageData.url,
      imageAuthor: imageData.author,
      imageSource: imageData.source,
      imageTitle: imageData.title,
    };
    setGeneratedResult({ ...generatedResult, slides: newSlides });
  };

  const handleSaveEditedSlide = (updatedSlide: any) => {
    if (!generatedResult || !generatedResult.slides) return;
    const newSlides = [...generatedResult.slides];
    newSlides[currentSlideIndex] = updatedSlide;
    setGeneratedResult({ ...generatedResult, slides: newSlides });
  };

  const handleUpdateSlideTransition = (transition: SlideTransitionConfig, imageMorphId?: string) => {
    if (!generatedResult || !generatedResult.slides) return;
    const newSlides = [...generatedResult.slides];
    newSlides[currentSlideIndex] = {
      ...newSlides[currentSlideIndex],
      transition,
      imageMorphId,
    };
    setGeneratedResult({ ...generatedResult, slides: newSlides });
  };

  const handleApplyTransitionToAll = (transition: SlideTransitionConfig) => {
    if (!generatedResult || !generatedResult.slides) return;
    const newSlides = generatedResult.slides.map((s: PresentationSlide) => ({
      ...s,
      transition,
    }));
    setGeneratedResult({ ...generatedResult, slides: newSlides });
  };

  const handleRefineCurrentSlide = async (instruction: string) => {
    if (!generatedResult || !generatedResult.slides || isRefiningSlide) return;
    if (onConsumeRequest) {
      const allowed = onConsumeRequest();
      if (!allowed) {
        if (onOpenPricing) onOpenPricing();
        return;
      }
    }
    setIsRefiningSlide(true);
    setApiError(null);
    try {
      const currentSlide = generatedResult.slides[currentSlideIndex];
      const res = await fetch('/api/refine-slide', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          topic: generatedResult.topic || topicInput,
          slide: currentSlide,
          instruction,
          totalSlides: generatedResult.slides.length,
          stylePreset: currentStylePreset,
        }),
      });
      if (!res.ok) {
        let errJson: any = null;
        try { errJson = await res.json(); } catch {}
        if (res.status === 401) {
          const authMsg = errJson?.error || tr(
            'Войдите в аккаунт, чтобы редактировать слайды с ИИ.',
            'Хиймэл оюунаар слайд засахын тулд бүртгэлээрээ нэвтэрнэ үү.',
            'Sign in to edit slides with AI.'
          );
          notifyAuthRequired(authMsg);
          throw new Error(authMsg);
        }
        throw new Error(errJson?.error || errJson?.message || tr('Не удалось улучшить слайд', 'Слайдыг сайжруулж чадсангүй', 'Failed to refine slide'));
      }
      const data = await res.json();
      if (data.slide) {
        const newSlides = [...generatedResult.slides];
        newSlides[currentSlideIndex] = {
          ...data.slide,
          slideNumber: currentSlideIndex + 1,
        };
        setGeneratedResult({ ...generatedResult, slides: newSlides });
      }
    } catch (err: any) {
      setApiError(err?.message || tr('Ошибка при доработке слайда с ИИ', 'Хиймэл оюунаар слайд засахад алдаа гарлаа', 'Failed to refine slide with AI'));
    } finally {
      setIsRefiningSlide(false);
    }
  };

  const handleRegenerateCurrentSlide = async () => {
    if (!generatedResult || !generatedResult.slides || isRegeneratingSlide) return;
    if (onConsumeRequest) {
      const allowed = onConsumeRequest();
      if (!allowed) {
        if (onOpenPricing) onOpenPricing();
        return;
      }
    }
    setIsRegeneratingSlide(true);
    setApiError(null);
    try {
      const currentSlide = generatedResult.slides[currentSlideIndex];
      const res = await fetch('/api/regenerate-slide', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          topic: generatedResult.topic || topicInput,
          slideNumber: currentSlide.slideNumber || currentSlideIndex + 1,
          totalSlides: generatedResult.slides.length,
          stylePreset: currentStylePreset,
          templateId: selectedTemplate,
          aiVersion,
        }),
      });
      if (!res.ok) {
        let errJson: any = null;
        try { errJson = await res.json(); } catch {}
        if (res.status === 401) {
          const authMsg = errJson?.error || tr(
            'Войдите в аккаунт, чтобы перегенерировать слайды с ИИ.',
            'Хиймэл оюунаар слайд дахин үүсгэхийн тулд нэвтэрнэ үү.',
            'Sign in to regenerate slides with AI.'
          );
          notifyAuthRequired(authMsg);
          throw new Error(authMsg);
        }
        throw new Error(errJson?.error || errJson?.message || tr('Ошибка обновления слайда', 'Слайд шинэчлэхэд алдаа гарлаа', 'Error updating slide'));
      }
      const data = await res.json();
      if (data.slide) {
        const newSlides = [...generatedResult.slides];
        newSlides[currentSlideIndex] = {
          ...data.slide,
          slideNumber: currentSlideIndex + 1,
        };
        setGeneratedResult({ ...generatedResult, slides: newSlides });
      }
    } catch (err: any) {
      setApiError(err?.message || tr('Не удалось перегенерировать слайд.', 'Слайдыг дахин үүсгэж чадсангүй.', 'Could not regenerate slide.'));
    } finally {
      setIsRegeneratingSlide(false);
    }
  };

  const handleAddSlide = () => {
    if (!generatedResult || !generatedResult.slides) return;
    const activeTheme = THEMES[selectedTemplate] || THEMES['theme-dark'];
    const newSlideNum = generatedResult.slides.length + 1;
    const newSlide = {
      slideNumber: newSlideNum,
      layout: 'hero-split',
      title: tr(`Новый слайд ${newSlideNum}`, `Шинэ слайд ${newSlideNum}`, `New Slide ${newSlideNum}`),
      subtitle: tr('Дополнительный раздел презентации', 'Илтгэлийн нэмэлт хэсэг', 'Additional presentation section'),
      bulletPoints: [
        tr('Первый ключевой тезис раздела', 'Хэсгийн эхний гол санаа', 'First key point of the section'),
        tr('Второй важный аспект темы', 'Сэдвийн хоёр дахь чухал тал', 'Second important aspect of the topic'),
        tr('Практический вывод и значение', 'Практик дүгнэлт ба ач холбогдол', 'Practical takeaway and significance'),
      ],
      highlightFact: tr('Ключевая мысль или метрика темы', 'Гол санаа эсвэл гол үзүүлэлт', 'Key insight or headline metric'),
      speakerNotes: tr('Заметки для доклада спикера по данному слайду.', 'Энэ слайдтай холбоотой илтгэгчийн тэмдэглэл.', 'Speaker notes for presenting this slide.'),
      imageUrl: createSlideBackdropDataUrl(activeTheme),
      imageSource: tr('Векторная схема темы', 'Загварын вектор дүрс', 'Theme vector backdrop'),
      imageAuthor: 'Bilimora Studio',
    };
    const updatedSlides = [...generatedResult.slides, newSlide];
    setGeneratedResult({ ...generatedResult, slides: updatedSlides });
    setCurrentSlideIndex(updatedSlides.length - 1);
  };

  const handleDuplicateSlide = () => {
    if (!generatedResult || !generatedResult.slides) return;
    const source = generatedResult.slides[currentSlideIndex];
    if (!source) return;
    const copy = {
      ...source,
      title: `${source.title || tr('Слайд', 'Слайд', 'Slide')} ${tr('(копия)', '(хуулбар)', '(copy)')}`,
    };
    const inserted = [
      ...generatedResult.slides.slice(0, currentSlideIndex + 1),
      copy,
      ...generatedResult.slides.slice(currentSlideIndex + 1),
    ].map((s: PresentationSlide, idx: number) => ({ ...s, slideNumber: idx + 1 }));
    setGeneratedResult({ ...generatedResult, slides: inserted });
    setCurrentSlideIndex(currentSlideIndex + 1);
  };

  const handleChangeSlideLayout = (newLayout: string) => {
    if (!generatedResult || !generatedResult.slides) return;
    const newSlides = [...generatedResult.slides];
    if (!newSlides[currentSlideIndex]) return;
    newSlides[currentSlideIndex] = {
      ...newSlides[currentSlideIndex],
      layout: newLayout,
    };
    setGeneratedResult({ ...generatedResult, slides: newSlides });
  };

  const handleDeleteSlide = (indexToDelete: number) => {
    if (!generatedResult || !generatedResult.slides || generatedResult.slides.length <= 1) return;
    const updatedSlides = generatedResult.slides
      .filter((_: any, idx: number) => idx !== indexToDelete)
      .map((s: any, idx: number) => ({ ...s, slideNumber: idx + 1 }));
    setGeneratedResult({ ...generatedResult, slides: updatedSlides });
    setCurrentSlideIndex(Math.max(0, Math.min(currentSlideIndex, updatedSlides.length - 1)));
  };

  const handleMoveSlide = (direction: 'left' | 'right') => {
    if (!generatedResult || !generatedResult.slides) return;
    const targetIndex = direction === 'left' ? currentSlideIndex - 1 : currentSlideIndex + 1;
    if (targetIndex < 0 || targetIndex >= generatedResult.slides.length) return;
    const newSlides = [...generatedResult.slides];
    const temp = newSlides[currentSlideIndex];
    newSlides[currentSlideIndex] = newSlides[targetIndex];
    newSlides[targetIndex] = temp;
    const renumbered = newSlides.map((s, idx) => ({ ...s, slideNumber: idx + 1 }));
    setGeneratedResult({ ...generatedResult, slides: renumbered });
    setCurrentSlideIndex(targetIndex);
  };

  const handlePrintPdf = () => {
    if (!generatedResult) return;
    if (selectedFormat === 'presentation' && generatedResult.slides) {
      window.print();
      return;
    }
    const doc = buildMaterialPdfDocument(selectedFormat, topicInput, generatedResult, language);
    printStructuredDocument(doc);
  };

  const handleDownloadPdf = async () => {
    if (!generatedResult || isExportingPdf) return;
    setIsExportingPdf(true);
    try {
      const doc = buildMaterialPdfDocument(selectedFormat, topicInput, generatedResult, language);
      await downloadStructuredPdf(doc);
    } catch (err: any) {
      setApiError(err?.message || tr('Не удалось экспортировать материал в PDF', 'Материалыг PDF болгож экспортлож чадсангүй', 'Failed to export material to PDF'));
    } finally {
      setIsExportingPdf(false);
    }
  };

  // Safely fetch an image and convert it to Base64 so PptxGenJS embeds it directly without raw XHR/CORS issues
  const fetchImageAsBase64 = async (url: string): Promise<string | null> => {
    if (!url) return null;
    try {
      let res: Response;
      try {
        res = await fetch(url, { mode: 'cors' });
        if (!res.ok) throw new Error('Direct fetch failed');
      } catch {
        res = await fetch(`/api/proxy-image?url=${encodeURIComponent(url)}`, {
          credentials: 'include',
        });
      }

      if (!res.ok) return null;
      const blob = await res.blob();
      if (!blob || blob.size === 0) return null;

      return new Promise((resolve) => {
        const reader = new FileReader();
        reader.onloadend = () => {
          const result = reader.result as string;
          resolve(result && result.startsWith('data:image') ? result : null);
        };
        reader.onerror = () => resolve(null);
        reader.readAsDataURL(blob);
      });
    } catch (err) {
      console.warn('Could not load slide image, proceeding with text-only slide:', err);
      return null;
    }
  };

  const handleSlidesGeneratorGenerate = async (topic: string, options: {
    slidesCount: number;
    template: TemplateId;
    audience: string;
    goal: string;
    aspectRatio: '16:9' | '4:3';
    stylePreset: string;
    fontFamily?: PresentationFontFamily;
  }) => {
    if (onConsumeRequest) {
      const allowed = onConsumeRequest();
      if (!allowed) {
        if (onOpenPricing) onOpenPricing();
        return;
      }
    }

    setLastSlideRequest({ topic, options });
    setCurrentStylePreset(options.stylePreset || 'Академический');
    if (options.fontFamily) setSelectedFont(options.fontFamily);

    setIsGenerating(true);
    setApiError(null);
    setGeneratedResult(null);
    setCurrentSlideIndex(0);
    setSelectedTemplate(options.template);

    try {
      const res = await fetch('/api/generate-material', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          topic,
          format: 'presentation',
          details: {
            slidesCount: options.slidesCount,
            template: options.template,
            audience: options.audience,
            goal: options.goal,
            aspectRatio: options.aspectRatio,
            stylePreset: options.stylePreset,
          },
          aiVersion,
          imageStrategy: 'high-fidelity-contextual',
        }),
      });

      if (!res.ok) {
        let errJson: any = null;
        try { errJson = await res.json(); } catch {}
        if (res.status === 401) {
          const authMsg = errJson?.error || tr(
            'Войдите в аккаунт, чтобы генерировать презентации с ИИ.',
            'Хиймэл оюунаар илтгэл үүсгэхийн тулд нэвтэрнэ үү.',
            'Sign in to generate presentations with AI.'
          );
          notifyAuthRequired(authMsg);
          setApiError(authMsg);
          return;
        }
        if (res.status === 429 || errJson?.code === 'AI_QUOTA_EXCEEDED' || errJson?.error === 'AI_QUOTA_EXCEEDED') {
          setApiError(errJson?.error || errJson?.message || tr('Сервер сейчас перегружен. Попробуйте повторить запрос чуть позже.', 'Сервер одоогоор ачаалалтай байна. Түр хүлээгээд дахин оролдоно уу.', 'Server is currently busy. Please try again shortly.'));
          return;
        }
        if (res.status === 503 || errJson?.error === 'AI_TEMPORARILY_UNAVAILABLE') {
          setApiError(errJson?.message || tr('ИИ временно перегружен. Повторите генерацию через несколько секунд.', 'Хиймэл оюун түр ачаалалтай байна. Хэдэн секундийн дараа дахин үүсгэнэ үү.', 'AI is temporarily overloaded. Please retry in a few seconds.'));
          return;
        }
        throw new Error(errJson?.error || errJson?.message || tr('Ошибка генерации презентации', 'Илтгэл үүсгэхэд алдаа гарлаа', 'Presentation generation error'));
      }

      const data = await res.json();
      if (!data.material || !Array.isArray(data.material.slides) || data.material.slides.length === 0) {
        throw new Error(tr(
          'ИИ вернул пустую структуру презентации. Попробуйте ещё раз.',
          'Хиймэл оюун хоосон илтгэл буцаалаа. Дахин оролдоно уу.',
          'AI returned an empty presentation structure. Please try again.'
        ));
      }
      setGeneratedResult({
        ...data.material,
        fontFamily: options.fontFamily || selectedFont,
      });
    } catch (err: any) {
      setApiError(err?.message || tr('Не удалось сгенерировать презентацию. Попробуйте еще раз.', 'Илтгэл үүсгэж чадсангүй. Дахин оролдоно уу.', 'Failed to generate presentation. Please try again.'));
    } finally {
      setIsGenerating(false);
    }
  };

  const handleGenerate = async (preset?: string) => {
    const topic = preset || topicInput.trim();
    if (!topic || isGenerating) return;

    if (onConsumeRequest) {
      const allowed = onConsumeRequest();
      if (!allowed) {
        if (onOpenPricing) onOpenPricing();
        return;
      }
    }

    if (preset) setTopicInput(preset);
    setIsGenerating(true);
    setApiError(null);
    setGeneratedResult(null);
    setCurrentSlideIndex(0);
    setUserAnswers({});
    setCurrentCardIndex(0);
    setIsCardFlipped(false);
    setCardMastery({});
    setOnlyReviewCards(false);

    try {
      const res = await fetch('/api/generate-material', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          topic,
          format: selectedFormat,
          details: { 
            slidesCount: topic.includes('8') ? 8 : topic.includes('10') ? 10 : 6,
            template: selectedTemplate,
          },
          aiVersion,
          imageStrategy: 'high-fidelity-contextual',
        }),
      });

      if (!res.ok) {
        let errJson: any = null;
        try { errJson = await res.json(); } catch {}
        if (res.status === 401) {
          const authMsg = errJson?.error || tr(
            'Войдите в аккаунт, чтобы создавать учебные материалы с ИИ.',
            'Хиймэл оюунаар сургалтын материал үүсгэхийн тулд нэвтэрнэ үү.',
            'Sign in to create study materials with AI.'
          );
          notifyAuthRequired(authMsg);
          setApiError(authMsg);
          return;
        }
        if (res.status === 429 || errJson?.code === 'AI_QUOTA_EXCEEDED' || errJson?.error === 'AI_QUOTA_EXCEEDED') {
          setApiError(errJson?.error || errJson?.message || tr('Сервер сейчас перегружен. Попробуйте повторить запрос чуть позже.', 'Сервер одоогоор ачаалалтай байна. Түр хүлээгээд дахин оролдоно уу.', 'Server is currently busy. Please try again shortly.'));
          return;
        }
        if (res.status === 503 || errJson?.error === 'AI_TEMPORARILY_UNAVAILABLE') {
          setApiError(errJson?.message || tr('ИИ временно перегружен. Повторите попытку через несколько секунд.', 'Хиймэл оюун түр ачаалалтай байна. Хэдэн секундийн дараа дахин оролдоно уу.', 'AI is temporarily overloaded. Please try again in a few seconds.'));
          return;
        }
        throw new Error(errJson?.error || errJson?.message || tr('Ошибка сервера при генерации', 'Үүсгэх үед серверийн алдаа гарлаа', 'Server error during generation'));
      }

      const data = await res.json();
      setGeneratedResult(data.material);
    } catch (err: any) {
      setApiError(err?.message || tr('Не удалось создать учебный материал. Повторите попытку.', 'Сургалтын материал үүсгэж чадсангүй. Дахин оролдоно уу.', 'Could not generate study material. Please try again.'));
    } finally {
      setIsGenerating(false);
    }
  };

  const buildReadableMarkdown = (): string => {
    if (!generatedResult) return '';
    if (typeof generatedResult === 'string') return generatedResult;
    const title = generatedResult.title || generatedResult.testTitle || generatedResult.deckTitle || topicInput;
    if (Array.isArray(generatedResult.slides)) {
      const slideLabel = tr('Слайд', 'Слайд', 'Slide');
      const keyFactLabel = tr('Ключевой факт', 'Гол баримт', 'Key Fact');
      const speakerNotesLabel = tr('Заметки спикера', 'Илтгэгчийн тэмдэглэл', 'Speaker Notes');
      const slidesMd = (generatedResult.slides as PresentationSlide[])
        .map((s, idx) => {
          const lines: string[] = [`## ${slideLabel} ${idx + 1}: ${s.title || ''}`];
          if (s.subtitle) lines.push(`*${s.subtitle}*`);
          if (s.formula) lines.push(`$$\n${s.formula}\n$$`);
          if (s.bulletPoints?.length) {
            lines.push(s.bulletPoints.map((b) => `- ${b}`).join('\n'));
          }
          if (s.highlightFact) lines.push(`> ${keyFactLabel}: ${s.highlightFact}`);
          if (s.speakerNotes) lines.push(`**${speakerNotesLabel}:** ${s.speakerNotes}`);
          return lines.join('\n\n');
        })
        .join('\n\n---\n\n');
      return `# ${title}\n\n${slidesMd}`;
    }
    if (Array.isArray(generatedResult.questions)) {
      const explLabel = tr('Пояснение', 'Тайлбар', 'Explanation');
      const qsMd = generatedResult.questions
        .map((q: any, i: number) => {
          const opts = (q.options || []).map((o: string, oi: number) => `- [${oi === q.correctIndex ? 'x' : ' '}] ${o}`).join('\n');
          return `### ${i + 1}. ${q.question}\n${opts}\n\n*${explLabel}:* ${q.explanation || ''}`;
        })
        .join('\n\n');
      return `# ${title}\n\n${qsMd}`;
    }
    if (Array.isArray(generatedResult.cards)) {
      const ansLabel = tr('Ответ', 'Хариулт', 'Answer');
      const hintLabel = tr('Подсказка', 'Сануулга', 'Hint');
      const cardsMd = generatedResult.cards
        .map((c: any, i: number) => `**${i + 1}. ${c.front}**\n${ansLabel}: ${c.back}${c.hint ? ` _(${hintLabel}: ${c.hint})_` : ''}`)
        .join('\n\n');
      return `# ${title}\n\n${cardsMd}`;
    }
    if (generatedResult.content) {
      return `# ${title}\n\n${generatedResult.content}`;
    }
    return JSON.stringify(generatedResult, null, 2);
  };

  const handleCopyText = () => {
    const text = buildReadableMarkdown();
    if (!text) return;
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDownloadMarkdown = () => {
    const md = buildReadableMarkdown();
    if (!md) return;
    const baseName = (generatedResult?.title || generatedResult?.testTitle || generatedResult?.deckTitle || 'material')
      .replace(/[^a-zA-Zа-яА-Я0-9_-]/g, '_');
    const blob = new Blob([md], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${baseName}.md`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const stripMd = (val?: string): string => {
    if (!val) return '';
    return val
      .replace(/\*\*(.+?)\*\*/g, '$1')
      .replace(/__(.+?)__/g, '$1')
      .replace(/\$\$(.+?)\$\$/g, '$1')
      .replace(/\$(.+?)\$/g, '$1')
      .trim();
  };

  const handleDownloadPptx = async () => {
    if (!generatedResult || !generatedResult.slides || isExportingPptx) return;
    setIsExportingPptx(true);

    try {
      const { default: PptxGenJS } = await import('pptxgenjs');
      const pptx = new PptxGenJS();
      pptx.layout = 'LAYOUT_16x9';

      const theme = THEMES[selectedTemplate] || THEMES['theme-dark'];
      const surfaceFill = theme.isDark ? '162033' : 'F1F5F9';
      const surfaceBorder = theme.isDark ? '2B3A55' : 'CBD5E1';

      for (const slideData of generatedResult.slides as PresentationSlide[]) {
        const slide = pptx.addSlide();
        slide.background = { color: theme.bg };
        const layout = slideData.layout || 'hero-split';

        let base64Data: string | null = null;
        if (slideData.imageUrl) {
          base64Data = await fetchImageAsBase64(slideData.imageUrl);
        }

        // Slide kicker + number header
        const pptSlideWord = tr('Слайд', 'Слайд', 'Slide');
        slide.addText(
          `${slideData.kicker ? `${stripMd(slideData.kicker)}  ·  ` : ''}${pptSlideWord} ${slideData.slideNumber}`,
          {
            x: 0.7,
            y: 0.28,
            w: 11.9,
            h: 0.3,
            fontSize: 10,
            bold: true,
            color: theme.accent,
          }
        );

        // Title
        slide.addText(stripMd(slideData.title || pptSlideWord), {
          x: 0.7,
          y: 0.58,
          w: layout === 'hero-split' && base64Data ? 6.8 : 11.9,
          h: 0.85,
          fontSize: 26,
          bold: true,
          color: theme.title,
          valign: 'top',
        });

        // Subtitle
        if (slideData.subtitle) {
          slide.addText(stripMd(slideData.subtitle), {
            x: 0.7,
            y: 1.42,
            w: layout === 'hero-split' && base64Data ? 6.8 : 11.9,
            h: 0.45,
            fontSize: 13,
            color: theme.subtitle,
            valign: 'top',
          });
        }

        const contentTop = slideData.subtitle ? 1.98 : 1.58;

        if (layout === 'data-chart' && slideData.chartData?.items?.length) {
          const chartItems = slideData.chartData.items.slice(0, 7);
          const labels = chartItems.map((c) => stripMd(c.label));
          const values = chartItems.map((c) => Number(c.value) || 0);
          const isLine = slideData.chartData.chartType === 'line' && chartItems.length >= 2;

          slide.addChart(
            isLine ? pptx.ChartType.line : pptx.ChartType.bar,
            [
              {
                name: stripMd(slideData.chartData.title),
                labels,
                values,
              },
            ],
            {
              x: 0.7,
              y: contentTop,
              w: 7.1,
              h: 4.1,
              showTitle: true,
              title: `${stripMd(slideData.chartData.title)}${slideData.chartData.unit ? ` (${slideData.chartData.unit})` : ''}`,
              titleColor: theme.title,
              titleFontSize: 12,
              chartColors: [theme.accent],
              showValue: true,
              valAxisLabelColor: theme.subtitle,
              catAxisLabelColor: theme.subtitle,
            }
          );

          if (slideData.bulletPoints?.length) {
            const items = slideData.bulletPoints.map((bp) => ({
              text: stripMd(bp),
              options: {
                bullet: { type: 'bullet' as const, color: theme.accent },
                fontSize: 12,
                color: theme.text,
                breakLine: true,
                spaceAfter: 10,
              },
            }));
            slide.addShape(pptx.ShapeType.roundRect, {
              x: 8.1,
              y: contentTop,
              w: 4.5,
              h: 4.1,
              fill: { color: surfaceFill },
              line: { color: surfaceBorder, pt: 1 },
              rectRadius: 0.12,
            });
            slide.addText(items, {
              x: 8.3,
              y: contentTop + 0.25,
              w: 4.1,
              h: 3.6,
              valign: 'top',
            });
          }
        } else if (layout === 'bento-grid') {
          const cards =
            slideData.cards && slideData.cards.length > 0
              ? slideData.cards.slice(0, 4)
              : (slideData.bulletPoints || []).slice(0, 4).map((bp, idx) => ({
                  title: `${tr('Аспект', 'Тал', 'Aspect')} 0${idx + 1}`,
                  body: bp,
                  metric: undefined,
                }));

          const gridW = base64Data ? 7.1 : 11.9;
          const cardW = (gridW - 0.25) / 2;
          const cardH = 1.95;

          cards.forEach((card, idx) => {
            const col = idx % 2;
            const row = Math.floor(idx / 2);
            const cx = 0.7 + col * (cardW + 0.25);
            const cy = contentTop + row * (cardH + 0.22);

            slide.addShape(pptx.ShapeType.roundRect, {
              x: cx,
              y: cy,
              w: cardW,
              h: cardH,
              fill: { color: surfaceFill },
              line: { color: surfaceBorder, pt: 1 },
              rectRadius: 0.12,
            });
            slide.addText(stripMd(card.title), {
              x: cx + 0.18,
              y: cy + 0.14,
              w: cardW - 0.36,
              h: 0.42,
              fontSize: 13,
              bold: true,
              color: theme.title,
            });
            slide.addText(stripMd(card.body), {
              x: cx + 0.18,
              y: cy + 0.6,
              w: cardW - 0.36,
              h: 1.2,
              fontSize: 11,
              color: theme.text,
              valign: 'top',
            });
          });

          if (base64Data) {
            slide.addImage({ data: base64Data, x: 8.1, y: contentTop, w: 4.5, h: 4.1 });
          }
        } else if (layout === 'stat-highlight' || layout === 'metric-cards') {
          const leftW = base64Data ? 7.1 : 11.9;
          slide.addShape(pptx.ShapeType.roundRect, {
            x: 0.7,
            y: contentTop,
            w: leftW,
            h: 1.7,
            fill: { color: surfaceFill },
            line: { color: theme.accent, pt: 1.5 },
            rectRadius: 0.12,
          });
          slide.addText(stripMd(slideData.statLabel || tr('Ключевой показатель', 'Гол үзүүлэлт', 'Key Metric')), {
            x: 0.95,
            y: contentTop + 0.15,
            w: leftW - 0.5,
            h: 0.3,
            fontSize: 11,
            bold: true,
            color: theme.accent,
          });
          slide.addText(stripMd(slideData.statValue || '100%'), {
            x: 0.95,
            y: contentTop + 0.45,
            w: leftW - 0.5,
            h: 0.7,
            fontSize: 34,
            bold: true,
            color: theme.title,
          });
          if (slideData.statContext || slideData.highlightFact) {
            slide.addText(stripMd(slideData.statContext || slideData.highlightFact), {
              x: 0.95,
              y: contentTop + 1.18,
              w: leftW - 0.5,
              h: 0.42,
              fontSize: 12,
              color: theme.text,
            });
          }

          if (slideData.bulletPoints?.length) {
            const items = slideData.bulletPoints.map((bp) => ({
              text: stripMd(bp),
              options: {
                bullet: { type: 'bullet' as const, color: theme.accent },
                fontSize: 13,
                color: theme.text,
                breakLine: true,
                spaceAfter: 10,
              },
            }));
            slide.addText(items, {
              x: 0.7,
              y: contentTop + 1.9,
              w: leftW,
              h: 2.3,
              valign: 'top',
            });
          }

          if (base64Data) {
            slide.addImage({ data: base64Data, x: 8.1, y: contentTop, w: 4.5, h: 4.1 });
          }
        } else if (layout === 'timeline-roadmap' || layout === 'chronicle-step') {
          const steps =
            slideData.timelineSteps && slideData.timelineSteps.length > 0
              ? slideData.timelineSteps.slice(0, 4)
              : (slideData.bulletPoints || []).slice(0, 4).map((bp, idx) => ({
                  period: `${tr('Этап', 'Үе шат', 'Stage')} 0${idx + 1}`,
                  title: `${tr('Шаг', 'Алхам', 'Step')} ${idx + 1}`,
                  detail: bp,
                }));

          const count = Math.max(steps.length, 1);
          const gap = 0.22;
          const cardW = (11.9 - gap * (count - 1)) / count;
          steps.forEach((step, idx) => {
            const cx = 0.7 + idx * (cardW + gap);
            slide.addShape(pptx.ShapeType.roundRect, {
              x: cx,
              y: contentTop,
              w: cardW,
              h: 2.8,
              fill: { color: surfaceFill },
              line: { color: surfaceBorder, pt: 1 },
              rectRadius: 0.12,
            });
            slide.addText(stripMd(step.period), {
              x: cx + 0.15,
              y: contentTop + 0.18,
              w: cardW - 0.3,
              h: 0.35,
              fontSize: 11,
              bold: true,
              color: theme.accent,
            });
            slide.addText(stripMd(step.title), {
              x: cx + 0.15,
              y: contentTop + 0.56,
              w: cardW - 0.3,
              h: 0.55,
              fontSize: 13,
              bold: true,
              color: theme.title,
            });
            slide.addText(stripMd(step.detail), {
              x: cx + 0.15,
              y: contentTop + 1.15,
              w: cardW - 0.3,
              h: 1.5,
              fontSize: 11,
              color: theme.text,
              valign: 'top',
            });
          });
        } else if (layout === 'comparison-table') {
          const colW = base64Data ? 3.8 : 5.8;
          const leftTitle = stripMd(slideData.comparison?.leftTitle || tr('До / Классический подход', 'Өмнө / Сонгодог арга', 'Before / Classic Approach'));
          const rightTitle = stripMd(slideData.comparison?.rightTitle || tr('После / Современный подход', 'Дараа / Орчин үеийн арга', 'After / Modern Approach'));
          const leftItems = (slideData.comparison?.leftItems || slideData.bulletPoints?.slice(0, 2) || []).map((t) => ({
            text: stripMd(t),
            options: { bullet: { type: 'bullet' as const, color: theme.subtitle }, fontSize: 12, color: theme.text, breakLine: true, spaceAfter: 8 },
          }));
          const rightItems = (slideData.comparison?.rightItems || slideData.bulletPoints?.slice(1, 3) || []).map((t) => ({
            text: stripMd(t),
            options: { bullet: { type: 'bullet' as const, color: theme.accent }, fontSize: 12, color: theme.text, breakLine: true, spaceAfter: 8 },
          }));

          slide.addShape(pptx.ShapeType.roundRect, {
            x: 0.7,
            y: contentTop,
            w: colW,
            h: 4.0,
            fill: { color: surfaceFill },
            line: { color: surfaceBorder, pt: 1 },
            rectRadius: 0.12,
          });
          slide.addText(leftTitle, { x: 0.9, y: contentTop + 0.18, w: colW - 0.4, h: 0.4, fontSize: 14, bold: true, color: theme.title });
          if (leftItems.length) slide.addText(leftItems, { x: 0.9, y: contentTop + 0.7, w: colW - 0.4, h: 3.1, valign: 'top' });

          const rx = 0.7 + colW + 0.25;
          slide.addShape(pptx.ShapeType.roundRect, {
            x: rx,
            y: contentTop,
            w: colW,
            h: 4.0,
            fill: { color: surfaceFill },
            line: { color: theme.accent, pt: 1.5 },
            rectRadius: 0.12,
          });
          slide.addText(rightTitle, { x: rx + 0.2, y: contentTop + 0.18, w: colW - 0.4, h: 0.4, fontSize: 14, bold: true, color: theme.accent });
          if (rightItems.length) slide.addText(rightItems, { x: rx + 0.2, y: contentTop + 0.7, w: colW - 0.4, h: 3.1, valign: 'top' });

          if (base64Data) {
            slide.addImage({ data: base64Data, x: rx + colW + 0.25, y: contentTop, w: 3.6, h: 4.0 });
          }
        } else {
          // hero-split or key-concept
          const textW = base64Data ? 6.8 : 11.9;
          let yCursor = contentTop;

          if (slideData.formula) {
            slide.addShape(pptx.ShapeType.roundRect, {
              x: 0.7,
              y: yCursor,
              w: textW,
              h: 0.75,
              fill: { color: surfaceFill },
              line: { color: surfaceBorder, pt: 1 },
              rectRadius: 0.1,
            });
            slide.addText(stripMd(slideData.formula), {
              x: 0.9,
              y: yCursor + 0.12,
              w: textW - 0.4,
              h: 0.5,
              fontSize: 16,
              bold: true,
              align: 'center',
              color: theme.title,
            });
            yCursor += 0.92;
          }

          if (slideData.quote?.text) {
            slide.addShape(pptx.ShapeType.roundRect, {
              x: 0.7,
              y: yCursor,
              w: textW,
              h: 1.1,
              fill: { color: surfaceFill },
              line: { color: theme.accent, pt: 1 },
              rectRadius: 0.1,
            });
            slide.addText(`«${stripMd(slideData.quote.text)}» — ${stripMd(slideData.quote.author)}`, {
              x: 0.9,
              y: yCursor + 0.12,
              w: textW - 0.4,
              h: 0.85,
              fontSize: 12,
              italic: true,
              color: theme.title,
              valign: 'middle',
            });
            yCursor += 1.25;
          }

          if (slideData.bulletPoints && slideData.bulletPoints.length > 0) {
            const items = slideData.bulletPoints.map((bp: string) => ({
              text: stripMd(bp),
              options: {
                bullet: { type: 'bullet' as const, color: theme.accent },
                fontSize: 14,
                color: theme.text,
                breakLine: true,
                spaceAfter: 10,
              },
            }));
            slide.addText(items, {
              x: 0.7,
              y: yCursor,
              w: textW,
              h: Math.max(1.8, 6.2 - yCursor),
              valign: 'top',
            });
          }

          if (base64Data) {
            try {
              slide.addImage({ data: base64Data, x: 7.8, y: 0.9, w: 4.8, h: 4.3 });
            } catch (imgErr) {
              console.warn('Could not embed slide image in PPTX:', imgErr);
            }
          }
        }

        // Highlight fact footer
        if (slideData.highlightFact && layout !== 'stat-highlight' && layout !== 'metric-cards') {
          slide.addShape(pptx.ShapeType.roundRect, {
            x: 0.7,
            y: 6.32,
            w: 11.9,
            h: 0.56,
            fill: { color: surfaceFill },
            line: { color: theme.accent, pt: 1 },
            rectRadius: 0.08,
          });
          slide.addText(stripMd(slideData.highlightFact), {
            x: 0.9,
            y: 6.38,
            w: 11.5,
            h: 0.44,
            fontSize: 11,
            color: theme.accent,
            bold: true,
            valign: 'middle',
          });
        }

        if (slideData.speakerNotes) {
          slide.addNotes(stripMd(slideData.speakerNotes));
        }
      }

      const fileName = `${(generatedResult.title || 'Presentation').replace(/[^a-zA-Zа-яА-Я0-9]/g, '_')}.pptx`;
      await pptx.writeFile({ fileName });
    } catch (err) {
      console.error('PPTX export error:', err);
    } finally {
      setIsExportingPptx(false);
    }
  };

  const handleDownloadInteractiveHtml = () => {
    if (!generatedResult || !generatedResult.slides) return;
    const theme = THEMES[selectedTemplate] || THEMES['theme-dark'];
    const localizedThemeName = getThemeName(selectedTemplate);
    const htmlContent = generatePresentonHtmlBundle(
      {
        ...generatedResult,
        template: selectedTemplate,
        templateName: localizedThemeName,
        fontFamily: selectedFont,
      },
      { ...theme, name: localizedThemeName },
      language
    );
    const blob = new Blob([htmlContent], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${(generatedResult.title || 'Presentation').replace(/[^a-zA-Zа-яА-Я0-9]/g, '_')}_Interactive.html`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <section id="generator" className="py-16 lg:py-24 border-b border-[#E2E8F0] dark:border-[#262A33] bg-[#FFFFFF] dark:bg-[#0B0C0E] relative">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-10">
          <div className="max-w-2xl">
            <p className="text-xs font-mono tracking-[0.08em] text-[#64748B] dark:text-[#848077] mb-2">
              {tr(
                '11 · Material & Presentation Studio · Академическая вёрстка',
                '11 · Материал ба Илтгэлийн Студи · Академик эх бэлтгэл',
                '11 · Material & Presentation Studio · Academic Typesetting'
              )}
            </p>
            <h2 className="font-serif text-3xl sm:text-4xl font-bold text-[#0F172A] dark:text-[#F4F1EA] tracking-tight font-editorial">
              {tr('Генератор учебных материалов', 'Сургалтын материал үүсгэгч', 'Study Material Generator')}
            </h2>
            <p className="mt-2 text-base text-[#475569] dark:text-[#B8B3A8]">
              {tr(
                'Выберите формат: интерактивные презентации с формулами, структурированные уроки, конспекты, тесты и карточки для запоминания.',
                'Хэлбэрээ сонгоно уу: томьёотой интерактив илтгэл, бүтэцлэгдсэн хичээл, хураангуй, тест болон флэш-карт.',
                'Choose a format: interactive formula-rich presentations, structured lessons, summaries, quizzes, and spaced-repetition flashcards.'
              )}
            </p>
          </div>

          {onOpenSchoolPresentations && (
            <button
              type="button"
              onClick={onOpenSchoolPresentations}
              className="self-start lg:self-end px-4 py-2.5 rounded-lg bg-[#1D4ED8] dark:bg-[#3B82F6] hover:bg-[#1E40AF] dark:hover:bg-[#2563EB] text-white text-xs font-semibold transition-colors flex items-center gap-2 cursor-pointer whitespace-nowrap shrink-0"
            >
              <BookOpen className="w-4 h-4 text-white" />
              <span>{tr('Школьные презентации и темы', 'Сургуулийн илтгэл ба сэдвүүд', 'School Presentations & Topics')}</span>
            </button>
          )}
        </div>

        {/* Real AI Quota / Temporary error banner */}
        {apiError && (
          <div className="mb-8 p-4 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/60 text-amber-900 dark:text-amber-200 text-xs flex items-center justify-between gap-3">
            <span>{apiError}</span>
            <div className="flex items-center gap-2 shrink-0">
              {lastSlideRequest && selectedFormat === 'presentation' && (
                <button
                  type="button"
                  onClick={() => handleSlidesGeneratorGenerate(lastSlideRequest.topic, lastSlideRequest.options)}
                  className="px-3 py-1 rounded-lg bg-amber-600 hover:bg-amber-700 text-white font-semibold text-xs cursor-pointer whitespace-nowrap"
                >
                  {tr('Повторить', 'Дахин оролдох', 'Retry')}
                </button>
              )}
              <button
                type="button"
                onClick={() => setApiError(null)}
                className="text-amber-700 dark:text-amber-300 hover:opacity-75 px-2 py-1 text-xs cursor-pointer"
              >
                ✕
              </button>
            </div>
          </div>
        )}

        {/* Template Archetype Selector */}
        <div className="mb-8">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-mono text-[#64748B] dark:text-[#848077]">
              {tr('Фирменные стили оформления презентаций', 'Илтгэлийн нэрийн загварууд', 'Signature Presentation Styles')}
            </span>
            <span className="text-xs text-[#64748B] dark:text-[#848077] font-medium">
              {tr('Активный:', 'Идэвхтэй:', 'Active:')} <strong className="text-[#0F172A] dark:text-[#F4F1EA]">{getThemeName(selectedTemplate)}</strong>
            </span>
          </div>

          {/* Curated Presentation Styles Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5 mb-3">
            {(['theme-dark', 'theme-bento', 'theme-ivory', 'theme-biotech', 'theme-cyber', 'theme-academic'] as TemplateId[]).map((tid) => {
              const th = THEMES[tid];
              const isSelected = selectedTemplate === tid;
              return (
                <button
                  key={tid}
                  type="button"
                  onClick={() => setSelectedTemplate(tid)}
                  className={`p-3 rounded-xl text-left transition-colors border flex flex-col justify-between cursor-pointer ${
                    isSelected
                      ? 'bg-[#EFF6FF]/60 dark:bg-[#171B22] border-[#1D4ED8] dark:border-[#3B82F6]'
                      : 'bg-[#F8FAFC]/60 dark:bg-[#121418] border-[#E2E8F0] dark:border-[#262A33] hover:border-[#1D4ED8]/50 dark:hover:border-[#3B82F6]/50 hover:bg-white dark:hover:bg-[#171B22]'
                  }`}
                >
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center -space-x-1">
                      <span className="w-3.5 h-3.5 rounded-full border border-slate-300 dark:border-[#262A33]" style={{ backgroundColor: `#${th.bg}` }} />
                      <span className="w-3.5 h-3.5 rounded-full border border-slate-300 dark:border-[#262A33]" style={{ backgroundColor: `#${th.title}` }} />
                      <span className="w-3.5 h-3.5 rounded-full border border-slate-300 dark:border-[#262A33]" style={{ backgroundColor: `#${th.accent}` }} />
                    </div>
                  </div>

                  <div>
                    <h5 className="text-xs font-bold text-[#0F172A] dark:text-[#F4F1EA] leading-tight mb-1">
                      {getThemeName(tid).replace(/^[^\s]+\s/, '')}
                    </h5>
                    <p className="text-[11px] text-[#64748B] dark:text-[#848077] line-clamp-2 leading-tight">
                      {getThemeDesc(tid, th.styleDescription)}
                    </p>
                  </div>

                  {isSelected && (
                    <div className="mt-2 pt-1.5 border-t border-[#E2E8F0] dark:border-[#262A33] flex items-center justify-between text-[11px] font-semibold text-[#1D4ED8] dark:text-[#3B82F6]">
                      <span>{tr('Выбран', 'Сонгосон', 'Selected')}</span>
                      <span className="font-mono text-[#64748B] dark:text-[#848077]">16:9</span>
                    </div>
                  )}
                </button>
              );
            })}
          </div>

          {/* Presenton Signature Styles Collection */}
          <div className="mb-3">
            <div className="flex items-center gap-1.5 mb-2">
              <span className="text-[11px] font-mono text-[#64748B] dark:text-[#848077] flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-[#1D4ED8] dark:text-[#3B82F6]" />
                <span>{tr('Коллекция стилей Presenton AI:', 'Presenton AI загварын цуглуулга:', 'Presenton AI Style Collection:')}</span>
              </span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
              {(['theme-nova', 'theme-momentum', 'theme-verdant', 'theme-dynamic', 'theme-pulse', 'theme-executive'] as TemplateId[]).map((tid) => {
                const th = THEMES[tid];
                const isSelected = selectedTemplate === tid;
                return (
                  <button
                    key={tid}
                    type="button"
                    onClick={() => setSelectedTemplate(tid)}
                    className={`p-3 rounded-xl text-left transition-colors border flex flex-col justify-between cursor-pointer ${
                      isSelected
                        ? 'bg-[#EFF6FF]/60 dark:bg-[#171B22] border-[#1D4ED8] dark:border-[#3B82F6]'
                        : 'bg-[#F8FAFC]/60 dark:bg-[#121418] border-[#E2E8F0] dark:border-[#262A33] hover:border-[#1D4ED8]/50 dark:hover:border-[#3B82F6]/50 hover:bg-white dark:hover:bg-[#171B22]'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-2">
                      <div className="flex items-center -space-x-1">
                        <span className="w-3.5 h-3.5 rounded-full border border-slate-300 dark:border-[#262A33]" style={{ backgroundColor: `#${th.bg}` }} />
                        <span className="w-3.5 h-3.5 rounded-full border border-slate-300 dark:border-[#262A33]" style={{ backgroundColor: `#${th.title}` }} />
                        <span className="w-3.5 h-3.5 rounded-full border border-slate-300 dark:border-[#262A33]" style={{ backgroundColor: `#${th.accent}` }} />
                      </div>
                    </div>

                    <div>
                      <h5 className="text-xs font-bold text-[#0F172A] dark:text-[#F4F1EA] leading-tight mb-1">
                        {getThemeName(tid).replace(/^[^\s]+\s/, '')}
                      </h5>
                      <p className="text-[11px] text-[#64748B] dark:text-[#848077] line-clamp-2 leading-tight">
                        {getThemeDesc(tid, th.styleDescription)}
                      </p>
                    </div>

                    {isSelected && (
                      <div className="mt-2 pt-1.5 border-t border-[#E2E8F0] dark:border-[#262A33] flex items-center justify-between text-[11px] font-semibold text-[#1D4ED8] dark:text-[#3B82F6]">
                        <span>{tr('Выбран', 'Сонгосон', 'Selected')}</span>
                        <span className="font-mono text-[#64748B] dark:text-[#848077]">Presenton</span>
                      </div>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Other classic templates */}
          <div className="flex flex-wrap items-center gap-1.5 pt-1">
            <span className="text-[11px] text-[#64748B] dark:text-[#848077] font-mono mr-1">{tr('Классика:', 'Сонгодог:', 'Classic:')}</span>
            {(['business-graphic', 'bento-ui', 'black-fold', 'premium-research', 'monochrome', 'architectural'] as TemplateId[]).map((tid) => (
              <button
                key={tid}
                type="button"
                onClick={() => setSelectedTemplate(tid)}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-medium transition-colors border cursor-pointer whitespace-nowrap shrink-0 ${
                  selectedTemplate === tid
                    ? 'bg-[#1D4ED8] dark:bg-[#3B82F6] text-white border-[#1D4ED8] dark:border-[#3B82F6]'
                    : 'bg-[#F8FAFC] dark:bg-[#121418] text-[#475569] dark:text-[#B8B3A8] border-[#E2E8F0] dark:border-[#262A33] hover:bg-white dark:hover:bg-[#171B22] hover:text-[#0F172A] dark:hover:text-[#F4F1EA]'
                }`}
              >
                {getThemeName(tid)}
              </button>
            ))}
          </div>
        </div>

        {/* Format Selector */}
        <div className="flex flex-wrap items-center gap-2 sm:gap-2.5 mb-4">
          {(Object.keys(formatMeta) as MaterialFormat[]).map((fmt) => {
            const config = formatMeta[fmt];
            const Icon = config.icon;
            const isSelected = selectedFormat === fmt;

            return (
              <button
                key={fmt}
                type="button"
                onClick={() => setSelectedFormat(fmt)}
                className={`px-4 py-2 rounded-lg text-xs sm:text-sm font-semibold transition-colors flex items-center gap-2 cursor-pointer border whitespace-nowrap shrink-0 ${
                  isSelected
                    ? 'bg-[#1D4ED8] dark:bg-[#3B82F6] text-white border-[#1D4ED8] dark:border-[#3B82F6]'
                    : 'bg-[#F8FAFC] dark:bg-[#121418] text-[#475569] dark:text-[#B8B3A8] border-[#E2E8F0] dark:border-[#262A33] hover:bg-white dark:hover:bg-[#171B22] hover:text-[#0F172A] dark:hover:text-[#F4F1EA]'
                }`}
              >
                <Icon className="w-4 h-4" />
                <span>{config.label}</span>
              </button>
            );
          })}
        </div>

        {/* Dynamic Hint */}
        <div className="text-xs text-[#64748B] dark:text-[#848077] font-medium mb-6">
          {formatMeta[selectedFormat].hint}
        </div>

        {/* Input Field + Action Button or SlidesGenerator */}
        {selectedFormat === 'presentation' ? (
          <SlidesGenerator 
            onGenerate={handleSlidesGeneratorGenerate} 
            isGenerating={isGenerating}
            userPlan={userPlan}
            requestsRemaining={requestsRemaining}
            maxRequests={maxRequests}
            onOpenPricing={onOpenPricing}
            initialTopic={presetTopic || topicInput}
          />
        ) : (
          <div className="max-w-3xl mx-auto mb-6 space-y-3">
          {/* Quota & Plan Status Banner for Non-Presentation Formats */}
          <div className="p-3 rounded-xl bg-[#F8FAFC] dark:bg-[#121418] border border-[#E2E8F0] dark:border-[#262A33] flex items-center justify-between text-xs">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-semibold text-[#0F172A] dark:text-[#F4F1EA]">
                {tr('Тариф:', 'Багц:', 'Plan:')}{' '}
                {userPlan === 'ultra'
                  ? tr('ULTRA (1000 зап./день)', 'ULTRA (өдөрт 1000 хүсэлт)', 'ULTRA (1000 req/day)')
                  : userPlan === 'pro'
                  ? tr('PRO (100 зап./день)', 'PRO (өдөрт 100 хүсэлт)', 'PRO (100 req/day)')
                  : tr('Стандартный (15 зап./день)', 'Стандарт (өдөрт 15 хүсэлт)', 'Standard (15 req/day)')}
              </span>
              <span className="text-[#64748B] dark:text-[#848077]">·</span>
              <span className="text-[#475569] dark:text-[#B8B3A8] tabular-nums">
                {tr('Осталось:', 'Үлдсэн:', 'Remaining:')}{' '}
                <strong className={requestsRemaining > 0 ? 'text-[#0F172A] dark:text-[#F4F1EA]' : 'text-slate-400'}>
                  {requestsRemaining} {tr('из', '/', 'of')} {maxRequests}
                </strong>
              </span>
            </div>
            {onOpenPricing && userPlan !== 'ultra' && (
              <button
                type="button"
                onClick={onOpenPricing}
                className="text-[11px] font-semibold text-[#1D4ED8] dark:text-[#3B82F6] hover:underline cursor-pointer transition-colors whitespace-nowrap shrink-0"
              >
                {userPlan === 'pro'
                  ? tr('ULTRA (1000 зап.) →', 'ULTRA (1000 хүсэлт) →', 'ULTRA (1000 req) →')
                  : 'PRO / ULTRA →'}
              </button>
            )}
          </div>

          {/* Analytics Mode Selector */}
          <div className="flex items-center justify-center gap-2">
            <span className="text-xs text-[#64748B] dark:text-[#848077] font-medium">
              {tr('Режим аналитики:', 'Шинжилгээний горим:', 'Analytics mode:')}
            </span>
            <div className="inline-flex items-center bg-[#F8FAFC] dark:bg-[#121418] p-1 rounded-lg border border-[#E2E8F0] dark:border-[#262A33] text-xs">
              <button
                type="button"
                onClick={() => setAiVersion('ultra-3.8')}
                className={`px-3 py-1 rounded-md font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  aiVersion === 'ultra-3.8' ? 'bg-white dark:bg-[#1F242D] text-[#0F172A] dark:text-[#F4F1EA]' : 'text-[#64748B] dark:text-[#848077] hover:text-[#0F172A] dark:hover:text-[#F4F1EA]'
                }`}
              >
                {tr('Архи 3.8 Ultra', 'Архи 3.8 Ultra', 'Archi 3.8 Ultra')}
              </button>
              <button
                type="button"
                onClick={() => setAiVersion('pro-3.8')}
                className={`px-3 py-1 rounded-md font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  aiVersion === 'pro-3.8' ? 'bg-white dark:bg-[#1F242D] text-[#0F172A] dark:text-[#F4F1EA]' : 'text-[#64748B] dark:text-[#848077] hover:text-[#0F172A] dark:hover:text-[#F4F1EA]'
                }`}
              >
                {tr('Архи 3.8 Pro', 'Архи 3.8 Pro', 'Archi 3.8 Pro')}
              </button>
              <button
                type="button"
                onClick={() => setAiVersion('academic-3.5')}
                className={`px-3 py-1 rounded-md font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  aiVersion === 'academic-3.5' ? 'bg-white dark:bg-[#1F242D] text-[#0F172A] dark:text-[#F4F1EA]' : 'text-[#64748B] dark:text-[#848077] hover:text-[#0F172A] dark:hover:text-[#F4F1EA]'
                }`}
              >
                {tr('Архи 3.5 Academic', 'Архи 3.5 Academic', 'Archi 3.5 Academic')}
              </button>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row gap-2 bg-white dark:bg-[#121418] p-2 rounded-xl border border-[#E2E8F0] dark:border-[#262A33]">
            <input
              type="text"
              value={topicInput}
              onChange={(e) => setTopicInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && topicInput.trim() && !isGenerating && requestsRemaining > 0) {
                  handleGenerate();
                }
              }}
              placeholder={tr('Введите тему материала…', 'Материалын сэдвийг оруулна уу…', 'Enter material topic…')}
              className="flex-1 bg-transparent px-3.5 py-2.5 text-sm text-[#0F172A] dark:text-[#F4F1EA] placeholder-[#64748B] dark:placeholder-[#848077] focus:outline-none"
            />
            <button
              type="button"
              onClick={() => handleGenerate()}
              disabled={isGenerating || !topicInput.trim() || requestsRemaining <= 0}
              className={`px-6 py-2.5 rounded-lg font-semibold text-sm transition-colors flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap shrink-0 ${
                requestsRemaining <= 0
                  ? 'bg-[#F8FAFC] dark:bg-[#1A1D23] text-slate-400 cursor-not-allowed border border-[#E2E8F0] dark:border-[#262A33]'
                  : 'bg-[#1D4ED8] dark:bg-[#3B82F6] hover:bg-[#1E40AF] dark:hover:bg-[#2563EB] text-white'
              }`}
            >
              {isGenerating ? (
                <>
                  <RefreshCw className="w-4 h-4 animate-spin text-white" />
                  <span>{tr('Создаём…', 'Үүсгэж байна…', 'Generating…')}</span>
                </>
              ) : requestsRemaining <= 0 ? (
                <span>{tr('Лимит исчерпан', 'Хязгаар дууссан', 'Limit reached')}</span>
              ) : (
                <>
                  <Sparkles className="w-4 h-4 text-white" />
                  <span>{tr('Создать', 'Үүсгэх', 'Generate')}</span>
                </>
              )}
            </button>
          </div>

          {/* Preset Prompts */}
          <div className="mt-3 flex flex-wrap items-center justify-center gap-2 text-xs">
            <span className="text-[#64748B] dark:text-[#848077]">{tr('Примеры:', 'Жишээ:', 'Examples:')}</span>
            {presetTopics.map((topic, i) => (
              <button
                key={i}
                type="button"
                onClick={() => handleGenerate(topic)}
                className="px-3 py-1.5 rounded-lg bg-[#F8FAFC] dark:bg-[#121418] hover:bg-white dark:hover:bg-[#171B22] text-[#475569] dark:text-[#B8B3A8] hover:text-[#0F172A] dark:hover:text-[#F4F1EA] border border-[#E2E8F0] dark:border-[#262A33] text-[11px] transition-colors cursor-pointer"
              >
                {topic}
              </button>
            ))}
          </div>
        </div>
        )}

        {/* Live Interactive Viewer Area */}
        {generatedResult && (
          <div className="max-w-4xl mx-auto mt-12 rounded-2xl bg-white dark:bg-[#121418] border border-slate-200 dark:border-[#262A33] shadow-lg p-6 sm:p-10 animate-fadeIn">
            {/* Top Bar */}
            <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-200 dark:border-[#262A33] mb-6">
              <div>
                <span className="text-xs uppercase font-extrabold tracking-wider text-blue-600 dark:text-[#3B82F6]">
                  {formatMeta[selectedFormat].label}
                </span>
                <h3 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-[#F4F1EA] mt-0.5">
                  {generatedResult.title || generatedResult.testTitle || generatedResult.deckTitle || topicInput}
                </h3>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={handlePrintPdf}
                  className="px-3 py-1.5 rounded-xl bg-slate-50 dark:bg-[#1A1D23] hover:bg-slate-100 dark:hover:bg-[#232832] text-slate-700 dark:text-[#F4F1EA] transition-all cursor-pointer text-xs flex items-center gap-1.5 border border-slate-200 dark:border-[#262A33] shadow-xs whitespace-nowrap"
                  title={tr('Распечатать материал (Ctrl+P)', 'Материалыг хэвлэх (Ctrl+P)', 'Print material (Ctrl+P)')}
                >
                  <Printer className="w-4 h-4 text-slate-500 dark:text-[#848077]" />
                  <span className="hidden sm:inline">{tr('Печать', 'Хэвлэх', 'Print')}</span>
                </button>
                <button
                  type="button"
                  onClick={handleDownloadPdf}
                  disabled={isExportingPdf}
                  className="px-3.5 py-1.5 rounded-xl bg-slate-900 dark:bg-[#F4F1EA] hover:bg-slate-800 dark:hover:bg-white disabled:opacity-60 text-white dark:text-[#0B0C0E] font-bold transition-all cursor-pointer text-xs flex items-center gap-1.5 shadow-xs whitespace-nowrap"
                  title={tr('Скачать PDF-конспект для печати и офлайн-изучения', 'Хэвлэх болон офлайн судлах PDF татах', 'Download PDF handout for print & offline study')}
                >
                  {isExportingPdf ? (
                    <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <FileDown className="w-3.5 h-3.5" />
                  )}
                  <span>{isExportingPdf ? 'PDF…' : tr('Скачать PDF', 'PDF татах', 'Download PDF')}</span>
                </button>
                {selectedFormat === 'presentation' && generatedResult.slides && (
                  <>
                    <button
                      onClick={handleDownloadPptx}
                      disabled={isExportingPptx}
                      className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white font-bold transition-all cursor-pointer text-xs flex items-center gap-2 shadow-sm whitespace-nowrap"
                      title={tr('Скачать презентацию в PowerPoint (.pptx)', 'PowerPoint (.pptx) татах', 'Download PowerPoint deck (.pptx)')}
                    >
                      {isExportingPptx ? (
                        <>
                          <RefreshCw className="w-4 h-4 animate-spin text-white" />
                          <span>PPTX…</span>
                        </>
                      ) : (
                        <>
                          <Download className="w-4 h-4 text-white" />
                          <span>PPTX</span>
                        </>
                      )}
                    </button>
                    <button
                      onClick={handleDownloadInteractiveHtml}
                      className="px-3.5 py-2 rounded-xl bg-white dark:bg-[#1A1D23] hover:bg-slate-50 dark:hover:bg-[#232832] text-slate-800 dark:text-[#F4F1EA] border border-slate-200 dark:border-[#262A33] hover:border-blue-400 font-bold transition-all cursor-pointer text-xs flex items-center gap-1.5 shadow-xs whitespace-nowrap"
                      title={tr('Скачать автономный интерактивный веб-файл презентации (Presenton Standalone HTML)', 'Бие даасан интерактив HTML татах (Presenton HTML)', 'Download standalone interactive HTML presentation')}
                    >
                      <Sparkles className="w-4 h-4 text-blue-600 dark:text-[#3B82F6]" />
                      <span>HTML</span>
                    </button>
                  </>
                )}
                <button
                  type="button"
                  onClick={handleDownloadMarkdown}
                  className="px-3 py-1.5 rounded-xl bg-slate-50 dark:bg-[#1A1D23] hover:bg-slate-100 dark:hover:bg-[#232832] text-slate-700 dark:text-[#F4F1EA] transition-colors cursor-pointer text-xs flex items-center gap-1.5 border border-slate-200 dark:border-[#262A33] whitespace-nowrap"
                  title={tr('Скачать материал в Markdown (.md)', 'Markdown (.md) татах', 'Download Markdown (.md)')}
                >
                  <FileDown className="w-4 h-4 text-[#059669]" />
                  <span className="hidden sm:inline">.MD</span>
                </button>
                <button
                  onClick={handleCopyText}
                  className="px-3 py-1.5 rounded-xl bg-slate-50 dark:bg-[#1A1D23] hover:bg-slate-100 dark:hover:bg-[#232832] text-slate-700 dark:text-[#F4F1EA] transition-colors cursor-pointer text-xs flex items-center gap-1.5 border border-slate-200 dark:border-[#262A33] whitespace-nowrap"
                  title={tr('Скопировать текст в буфер', 'Текстийг хуулах', 'Copy text to clipboard')}
                >
                  {copied ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4" />}
                  <span className="hidden sm:inline">
                    {copied ? tr('Скопировано', 'Хуулсан', 'Copied') : tr('Копировать', 'Хуулах', 'Copy')}
                  </span>
                </button>
              </div>
            </div>

            {/* Presentation View */}
            {selectedFormat === 'presentation' && generatedResult.slides && (
              <div className="space-y-4">
                {/* Slide Management & Editor Toolbar */}
                <div className="no-print flex flex-wrap items-center justify-between gap-2 p-2.5 rounded-xl bg-slate-50 dark:bg-[#1A1D23] border border-slate-200 dark:border-[#262A33] text-xs shadow-xs">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setIsEditModalOpen(true)}
                      className="px-3 py-1.5 rounded-lg bg-white dark:bg-[#121418] hover:bg-slate-100 dark:hover:bg-[#232832] text-slate-800 dark:text-[#F4F1EA] border border-slate-200 dark:border-[#262A33] font-bold flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                      title={tr('Редактировать тексты, тезисы, макет или улучшить слайд с ИИ', 'Текст, санаа, бүтэц засах эсвэл ХИ-ээр сайжруулах', 'Edit copy, bullets, layout, or refine with AI')}
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                      <span>{tr('Редактировать', 'Засах', 'Edit')}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        handleRefineCurrentSlide(
                          tr(
                            'Сделай слайд более выразительным, конкретным и визуально ёмким с проверяемыми фактами',
                            'Слайдыг баталгаатай баримттай, тодорхой, харагдац сайтай болгож сайжруул',
                            'Make this slide sharper, more concise, and visually impactful with verifiable facts'
                          )
                        )
                      }
                      disabled={isRefiningSlide}
                      className="px-3 py-1.5 rounded-lg bg-blue-50 dark:bg-blue-950/40 hover:bg-blue-100 text-blue-700 dark:text-[#60A5FA] border border-blue-200 dark:border-blue-800/60 font-bold flex items-center gap-1.5 transition-colors cursor-pointer disabled:opacity-50 whitespace-nowrap shrink-0"
                      title={tr('Быстро улучшить текущий слайд через ИИ', 'Одоогийн слайдыг ХИ-ээр шуурхай сайжруулах', 'Quick-refine current slide with AI')}
                    >
                      <Wand2 className={`w-3.5 h-3.5 ${isRefiningSlide ? 'animate-spin' : ''}`} />
                      <span>{isRefiningSlide ? tr('Улучшаем…', 'Сайжруулж байна…', 'Refining…') : tr('Улучшить ИИ', 'ХИ-ээр сайжруулах', 'AI Refine')}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setIsImageModalOpen(true)}
                      className="px-3 py-1.5 rounded-lg bg-white dark:bg-[#121418] hover:bg-slate-100 dark:hover:bg-[#232832] text-slate-800 dark:text-[#F4F1EA] border border-slate-200 dark:border-[#262A33] font-bold flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                      title={tr('Поиск реальных фотографий в Wikimedia Commons и Unsplash', 'Wikimedia Commons болон Unsplash-аас бодит зураг хайх', 'Search real photos on Wikimedia Commons & Unsplash')}
                    >
                      <ImageIcon className="w-3.5 h-3.5" />
                      <span>{tr('Фото', 'Зураг', 'Photo')}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setIsAnimationModalOpen(true)}
                      className="px-3 py-1.5 rounded-lg bg-white dark:bg-[#121418] hover:bg-slate-100 dark:hover:bg-[#232832] text-slate-800 dark:text-[#F4F1EA] border border-slate-200 dark:border-[#262A33] font-bold flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                      title={tr('Настроить переходы и анимацию слайда', 'Слайдын шилжилт ба хөдөлгөөн тохируулах', 'Configure slide transitions & motion')}
                    >
                      <Film className="w-3.5 h-3.5" />
                      <span>{tr('Анимация', 'Хөдөлгөөн', 'Motion')}</span>
                    </button>

                    <button
                      type="button"
                      onClick={handleRegenerateCurrentSlide}
                      disabled={isRegeneratingSlide}
                      className="px-3 py-1.5 rounded-lg bg-white dark:bg-[#121418] hover:bg-slate-100 dark:hover:bg-[#232832] border border-slate-200 dark:border-[#262A33] disabled:opacity-50 text-slate-700 dark:text-[#F4F1EA] font-bold flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                      title={tr('Полностью перегенерировать этот слайд', 'Энэ слайдыг бүрэн дахин үүсгэх', 'Regenerate this slide from scratch')}
                    >
                      <RefreshCw className={`w-3.5 h-3.5 ${isRegeneratingSlide ? 'animate-spin text-blue-600' : ''}`} />
                      <span>{isRegeneratingSlide ? tr('Обновляем…', 'Шинэчилж байна…', 'Updating…') : tr('Пересоздать', 'Дахин үүсгэх', 'Regenerate')}</span>
                    </button>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => handleMoveSlide('left')}
                      disabled={currentSlideIndex === 0}
                      className="p-1.5 rounded-lg bg-white dark:bg-[#121418] hover:bg-slate-100 dark:hover:bg-[#232832] border border-slate-200 dark:border-[#262A33] disabled:opacity-30 text-slate-700 dark:text-[#F4F1EA] cursor-pointer"
                      title={tr('Переместить слайд левее', 'Слайдыг зүүн тийш зөөх', 'Move slide earlier')}
                    >
                      <ArrowLeft className="w-3.5 h-3.5" />
                    </button>

                    <button
                      type="button"
                      onClick={() => handleMoveSlide('right')}
                      disabled={currentSlideIndex === generatedResult.slides.length - 1}
                      className="p-1.5 rounded-lg bg-white dark:bg-[#121418] hover:bg-slate-100 dark:hover:bg-[#232832] border border-slate-200 dark:border-[#262A33] disabled:opacity-30 text-slate-700 dark:text-[#F4F1EA] cursor-pointer"
                      title={tr('Переместить слайд правее', 'Слайдыг баруун тийш зөөх', 'Move slide later')}
                    >
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>

                    <button
                      type="button"
                      onClick={handleDuplicateSlide}
                      className="p-1.5 rounded-lg bg-white dark:bg-[#121418] hover:bg-slate-100 dark:hover:bg-[#232832] border border-slate-200 dark:border-[#262A33] text-slate-700 dark:text-[#F4F1EA] cursor-pointer"
                      title={tr('Дублировать текущий слайд', 'Одоогийн слайдыг хувилах', 'Duplicate current slide')}
                    >
                      <CopyPlus className="w-3.5 h-3.5" />
                    </button>

                    <button
                      type="button"
                      onClick={handleAddSlide}
                      className="px-2.5 py-1.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 hover:bg-emerald-100 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800/60 font-bold flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0"
                      title={tr('Добавить новый слайд', 'Шинэ слайд нэмэх', 'Add a new slide')}
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span className="hidden sm:inline">{tr('Слайд', 'Слайд', 'Slide')}</span>
                    </button>

                    {generatedResult.slides.length > 1 && (
                      <button
                        type="button"
                        onClick={() => handleDeleteSlide(currentSlideIndex)}
                        className="p-1.5 rounded-lg bg-white dark:bg-[#121418] hover:bg-rose-50 dark:hover:bg-rose-950/30 border border-slate-200 dark:border-[#262A33] text-slate-500 hover:text-rose-600 cursor-pointer"
                        title={tr('Удалить этот слайд', 'Энэ слайдыг устгах', 'Delete this slide')}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => setShowSlideGrid(true)}
                      className="p-1.5 rounded-lg bg-white dark:bg-[#121418] hover:bg-slate-100 dark:hover:bg-[#232832] border border-slate-200 dark:border-[#262A33] text-slate-700 dark:text-[#F4F1EA] cursor-pointer"
                      title={tr('Обзор всех слайдов [G]', 'Бүх слайдын тор [G]', 'Slide overview grid [G]')}
                    >
                      <LayoutGrid className="w-3.5 h-3.5" />
                    </button>

                    <button
                      type="button"
                      onClick={() => setShowInlineNotes((v) => !v)}
                      className={`p-1.5 rounded-lg border cursor-pointer ${
                        showInlineNotes
                          ? 'bg-blue-600 text-white border-blue-600'
                          : 'bg-white dark:bg-[#121418] hover:bg-slate-100 dark:hover:bg-[#232832] border-slate-200 dark:border-[#262A33] text-slate-700 dark:text-[#F4F1EA]'
                      }`}
                      title={tr('Редактор заметок спикера', 'Илтгэгчийн тэмдэглэл засах', 'Toggle speaker notes editor')}
                    >
                      <ScrollText className="w-3.5 h-3.5" />
                    </button>

                    <button
                      type="button"
                      onClick={() => setIsFullscreenMode(true)}
                      className="px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-bold flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
                      title={tr('Запустить полноэкранный показ слайдов', 'Бүтэн дэлгэцээр илтгэл үзүүлэх', 'Start fullscreen slideshow')}
                    >
                      <Maximize2 className="w-3.5 h-3.5" />
                      <span className="hidden sm:inline">{tr('Показ', 'Үзүүлэх', 'Present')}</span>
                    </button>
                  </div>
                </div>

                {/* Live Theme, Layout & Typography Switcher */}
                <div className="no-print flex flex-wrap items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-[#1A1D23] border border-slate-200 dark:border-[#262A33] text-xs">
                  <div className="flex items-center gap-2 min-w-0">
                    <Palette className="w-3.5 h-3.5 text-slate-500 dark:text-[#848077] shrink-0" />
                    <span className="text-slate-600 dark:text-[#B8B3A8] font-medium shrink-0">{tr('Тема:', 'Загвар:', 'Theme:')}</span>
                    <select
                      value={selectedTemplate}
                      onChange={(e) => setSelectedTemplate(e.target.value as TemplateId)}
                      className="bg-white dark:bg-[#121418] border border-slate-200 dark:border-[#262A33] rounded-lg px-2.5 py-1 text-xs text-slate-900 dark:text-[#F4F1EA] focus:outline-none focus:border-blue-600 cursor-pointer"
                    >
                      {(
                        [
                          'theme-dark',
                          'theme-bento',
                          'theme-ivory',
                          'theme-biotech',
                          'theme-cyber',
                          'theme-academic',
                          'theme-nova',
                          'theme-momentum',
                          'theme-verdant',
                          'theme-dynamic',
                          'theme-pulse',
                          'theme-executive',
                        ] as TemplateId[]
                      ).map((tid) => (
                        <option key={tid} value={tid}>
                          {getThemeName(tid)}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="flex items-center gap-2 min-w-0">
                    <Layers className="w-3.5 h-3.5 text-slate-500 dark:text-[#848077] shrink-0" />
                    <span className="text-slate-600 dark:text-[#B8B3A8] font-medium shrink-0">{tr('Макет:', 'Бүтэц:', 'Layout:')}</span>
                    <select
                      value={generatedResult.slides[currentSlideIndex]?.layout || 'hero-split'}
                      onChange={(e) => handleChangeSlideLayout(e.target.value)}
                      className="bg-white dark:bg-[#121418] border border-slate-200 dark:border-[#262A33] rounded-lg px-2.5 py-1 text-xs text-slate-900 dark:text-[#F4F1EA] focus:outline-none focus:border-blue-600 cursor-pointer"
                    >
                      {['hero-split', 'bento-grid', 'stat-highlight', 'data-chart', 'comparison-table', 'timeline-roadmap', 'key-concept'].map((layoutKey) => (
                        <option key={layoutKey} value={layoutKey}>
                          {LAYOUT_LABELS_I18N[layoutKey] ? pickTri(LAYOUT_LABELS_I18N[layoutKey].optionLabel, language) : layoutKey}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="flex items-center gap-2 min-w-0">
                    <Type className="w-3.5 h-3.5 text-slate-500 dark:text-[#848077] shrink-0" />
                    <span className="text-slate-600 dark:text-[#B8B3A8] font-medium shrink-0">{tr('Шрифт:', 'Үсэг:', 'Font:')}</span>
                    <select
                      value={selectedFont}
                      onChange={(e) => setSelectedFont(e.target.value as PresentationFontFamily)}
                      className="bg-white dark:bg-[#121418] border border-slate-200 dark:border-[#262A33] rounded-lg px-2.5 py-1 text-xs text-slate-900 dark:text-[#F4F1EA] focus:outline-none focus:border-blue-600 cursor-pointer"
                    >
                      {PRESENTATION_FONTS.map((f) => (
                        <option key={f.id} value={f.id}>
                          {f.name}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* Rich Slide Canvas */}
                {(() => {
                  const currentSlide = generatedResult.slides[currentSlideIndex] || generatedResult.slides[0];
                  const activeTheme = THEMES[selectedTemplate] || THEMES['theme-dark'];
                  return (
                    <div className="print-page">
                      <SlideRenderer
                        slide={currentSlide}
                        slideIndex={currentSlideIndex}
                        totalSlides={generatedResult.slides.length}
                        theme={activeTheme}
                        fontFamily={selectedFont}
                        globalAnimationsEnabled={globalAnimationsEnabled}
                        onOpenImageModal={() => setIsImageModalOpen(true)}
                        onOpenAnimationModal={() => setIsAnimationModalOpen(true)}
                        previewNonce={previewNonce}
                      />
                    </div>
                  );
                })()}

                {/* Slide Filmstrip Navigation */}
                <div className="no-print flex items-center gap-2 overflow-x-auto pb-2 pt-1 scrollbar-thin">
                  {generatedResult.slides.map((s: PresentationSlide, idx: number) => {
                    const isActive = idx === currentSlideIndex;
                    return (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => setCurrentSlideIndex(idx)}
                        className={`min-w-[155px] max-w-[180px] p-2.5 rounded-xl border text-left transition-all cursor-pointer shrink-0 ${
                          isActive
                            ? 'bg-blue-50 dark:bg-blue-950/30 border-blue-600 dark:border-[#3B82F6] text-slate-900 dark:text-[#F4F1EA] shadow-xs'
                            : 'bg-slate-50 dark:bg-[#1A1D23] border-slate-200 dark:border-[#262A33] text-slate-600 dark:text-[#B8B3A8] hover:border-slate-300 dark:hover:border-[#3B82F6]/50 hover:text-slate-900 dark:hover:text-[#F4F1EA]'
                        }`}
                      >
                        <div className="flex items-center justify-between text-[10px] font-mono tabular-nums mb-1">
                          <span className={isActive ? 'text-blue-700 dark:text-[#60A5FA] font-bold' : 'text-slate-500 dark:text-[#848077]'}>
                            #{idx + 1}
                          </span>
                          <span className="truncate ml-2 opacity-75">
                            {LAYOUT_LABELS_I18N[s.layout || 'hero-split']
                              ? pickTri(LAYOUT_LABELS_I18N[s.layout || 'hero-split'].label, language)
                              : s.layout || 'hero-split'}
                          </span>
                        </div>
                        <div className="text-xs font-semibold line-clamp-1">
                          {stripMd(s.title) || `${tr('Слайд', 'Слайд', 'Slide')} ${idx + 1}`}
                        </div>
                      </button>
                    );
                  })}
                </div>

                {/* Inline Live Speaker Notes Editor */}
                {showInlineNotes && generatedResult.slides[currentSlideIndex] && (
                  <div className="no-print p-3.5 rounded-xl bg-slate-50 dark:bg-[#1A1D23] border border-slate-200 dark:border-[#262A33] space-y-2">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-bold text-slate-800 dark:text-[#F4F1EA] flex items-center gap-1.5">
                        <ScrollText className="w-3.5 h-3.5 text-blue-600 dark:text-[#60A5FA]" />
                        <span>
                          {tr('Заметки спикера — слайд', 'Илтгэгчийн тэмдэглэл — слайд', 'Speaker notes — slide')}{' '}
                          #{currentSlideIndex + 1}
                        </span>
                      </span>
                      <span className="font-mono text-[11px] text-slate-500 dark:text-[#848077] tabular-nums">
                        {(generatedResult.slides[currentSlideIndex].speakerNotes || '').split(/\s+/).filter(Boolean).length}{' '}
                        {tr('слов', 'үг', 'words')}
                      </span>
                    </div>
                    <textarea
                      rows={3}
                      value={generatedResult.slides[currentSlideIndex].speakerNotes || ''}
                      onChange={(e) => handleUpdateSpeakerNotes(currentSlideIndex, e.target.value)}
                      placeholder={tr(
                        'Добавьте тезисы для выступления, вопросы аудитории или тайминг...',
                        'Илтгэлийн гол санаа, асуулт, хугацааны тэмдэглэл бичнэ үү...',
                        'Add talking points, audience cues, or timing reminders...'
                      )}
                      className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-[#262A33] bg-white dark:bg-[#121418] text-xs text-slate-900 dark:text-[#F4F1EA] focus:outline-none focus:border-blue-600"
                    />
                  </div>
                )}

                {/* Slides Prev/Next Bar */}
                <div className="no-print flex items-center justify-between pt-1">
                  <button
                    type="button"
                    onClick={() => setCurrentSlideIndex(Math.max(0, currentSlideIndex - 1))}
                    disabled={currentSlideIndex === 0}
                    className="px-4 py-2 rounded-xl bg-white dark:bg-[#1A1D23] hover:bg-slate-50 dark:hover:bg-[#232832] disabled:opacity-30 text-slate-700 dark:text-[#F4F1EA] text-xs font-bold flex items-center gap-1.5 cursor-pointer border border-slate-200 dark:border-[#262A33]"
                  >
                    <ChevronLeft className="w-4 h-4" /> {tr('Назад', 'Өмнөх', 'Previous')}
                  </button>

                  <span className="text-xs text-slate-500 dark:text-[#848077] font-mono tabular-nums">
                    {tr('Слайд', 'Слайд', 'Slide')} {currentSlideIndex + 1} / {generatedResult.slides.length}
                  </span>

                  <button
                    type="button"
                    onClick={() => setCurrentSlideIndex(Math.min(generatedResult.slides.length - 1, currentSlideIndex + 1))}
                    disabled={currentSlideIndex === generatedResult.slides.length - 1}
                    className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-30 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer shadow-sm"
                  >
                    {tr('Вперед', 'Дараах', 'Next')} <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            )}

            {/* Test View with Live Scoreboard & Error Review */}
            {selectedFormat === 'test' && generatedResult.questions && (() => {
              const questions = generatedResult.questions as any[];
              const answeredCount = questions.filter((q) => userAnswers[q.id] !== undefined).length;
              const correctCount = questions.filter((q) => userAnswers[q.id] === q.correctIndex).length;
              const wrongQuestions = questions.filter(
                (q) => userAnswers[q.id] !== undefined && userAnswers[q.id] !== q.correctIndex
              );
              const pct = answeredCount > 0 ? Math.round((correctCount / questions.length) * 100) : 0;

              return (
                <div className="space-y-6">
                  {/* Scoreboard Header */}
                  <div className="p-4 rounded-xl bg-slate-50 dark:bg-[#1A1D23] border border-slate-200 dark:border-[#262A33] flex flex-wrap items-center justify-between gap-3 text-xs">
                    <div className="space-y-1">
                      <div className="font-mono tabular-nums font-bold text-slate-900 dark:text-[#F4F1EA]">
                        {tr('Отвечено:', 'Хариулсан:', 'Answered:')} {answeredCount} {tr('из', '/', 'of')} {questions.length} · {tr('Верно:', 'Зөв:', 'Correct:')} {correctCount} ({pct}%)
                      </div>
                      <div className="w-48 h-1.5 rounded-full bg-slate-200 dark:bg-[#262A33] overflow-hidden">
                        <div
                          className="h-full bg-[#059669] transition-all duration-300"
                          style={{ width: `${(answeredCount / Math.max(1, questions.length)) * 100}%` }}
                        />
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      {answeredCount > 0 && (
                        <button
                          type="button"
                          onClick={() => setUserAnswers({})}
                          className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-[#262A33] bg-white dark:bg-[#121418] text-slate-700 dark:text-[#F4F1EA] font-semibold flex items-center gap-1 cursor-pointer hover:bg-slate-50"
                        >
                          <RotateCcw className="w-3.5 h-3.5" />
                          <span>{tr('Пройти заново', 'Дахин өгөх', 'Retake')}</span>
                        </button>
                      )}
                      {onOpenAiTeacher && wrongQuestions.length > 0 && (
                        <button
                          type="button"
                          onClick={() => {
                            const summary = wrongQuestions
                              .slice(0, 4)
                              .map((q) => `• «${q.question}» (${tr('мой ответ:', 'миний хариулт:', 'my answer:')} ${q.options[userAnswers[q.id]]}, ${tr('верный:', 'зөв нь:', 'correct:')} ${q.options[q.correctIndex]})`)
                              .join('\n');
                            onOpenAiTeacher(
                              tr(
                                `Разбери мои ошибки в тесте «${generatedResult.testTitle || topicInput}» и объясни ловушки:\n${summary}`,
                                `«${generatedResult.testTitle || topicInput}» тест дээрх миний алдааг задалж, эргэлзээтэй хэсгийг тайлбарлаж өгөөч:\n${summary}`,
                                `Review my mistakes on the quiz "${generatedResult.testTitle || topicInput}" and explain the traps:\n${summary}`
                              )
                            );
                          }}
                          className="px-3 py-1.5 rounded-lg bg-[#1D4ED8] dark:bg-[#3B82F6] text-white font-semibold flex items-center gap-1 cursor-pointer whitespace-nowrap"
                        >
                          <span>{tr('Разобрать ошибки с Архи', 'Архитай хамт алдаагаа шалгах', 'Review Mistakes with Archi')}</span>
                          <ArrowRight className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>

                  {questions.map((q: any, qIdx: number) => {
                    const selectedOpt = userAnswers[q.id];
                    const hasAnswered = selectedOpt !== undefined;
                    const isCorrect = selectedOpt === q.correctIndex;

                    return (
                      <div key={q.id} className="p-6 rounded-2xl bg-slate-50 dark:bg-[#1A1D23] border border-slate-200 dark:border-[#262A33] space-y-3.5 shadow-xs">
                        <div className="text-sm sm:text-base font-bold text-slate-900 dark:text-[#F4F1EA] flex items-center gap-2.5">
                          <span className="w-7 h-7 rounded-full bg-blue-600 text-white text-xs flex items-center justify-center font-bold shrink-0">
                            {qIdx + 1}
                          </span>
                          <span>{q.question}</span>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-2">
                          {q.options.map((opt: string, optIdx: number) => {
                            const isThisSelected = selectedOpt === optIdx;
                            let btnStyle = 'bg-white dark:bg-[#121418] hover:bg-slate-100 dark:hover:bg-[#232832] text-slate-800 dark:text-[#F4F1EA] border-slate-200 dark:border-[#262A33]';

                            if (hasAnswered) {
                              if (optIdx === q.correctIndex) {
                                btnStyle = 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-300 border-emerald-500 font-bold';
                              } else if (isThisSelected) {
                                btnStyle = 'bg-rose-50 dark:bg-rose-950/40 text-rose-800 dark:text-rose-300 border-rose-400 font-bold';
                              }
                            }

                            return (
                              <button
                                key={optIdx}
                                onClick={() => {
                                  if (!hasAnswered) {
                                    setUserAnswers({ ...userAnswers, [q.id]: optIdx });
                                  }
                                }}
                                className={`p-3.5 rounded-xl border text-left text-xs font-medium transition-all cursor-pointer ${btnStyle}`}
                              >
                                {opt}
                              </button>
                            );
                          })}
                        </div>

                        {hasAnswered && (
                          <div className="mt-3 p-3.5 rounded-xl text-xs leading-relaxed bg-white dark:bg-[#121418] text-slate-700 dark:text-[#B8B3A8] border border-slate-200 dark:border-[#262A33]">
                            <div className="font-bold mb-1 text-slate-900 dark:text-[#F4F1EA]">
                              {isCorrect ? tr('✓ Верно!', '✓ Зөв!', '✓ Correct!') : tr('Пояснение:', 'Тайлбар:', 'Explanation:')}
                            </div>
                            {q.explanation}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              );
            })()}

            {/* Flashcards View with Spaced-Repetition Mastery & Keyboard Support */}
            {selectedFormat === 'flashcards' && generatedResult.cards && (() => {
              const allCards = generatedResult.cards as any[];
              const reviewIndices = allCards
                .map((_, idx) => idx)
                .filter((idx) => cardMastery[idx] === 'review');
              const activePool = onlyReviewCards && reviewIndices.length > 0 ? reviewIndices : allCards.map((_, i) => i);
              const clampedPoolPos = Math.min(activePool.length - 1, Math.max(0, activePool.indexOf(currentCardIndex) !== -1 ? activePool.indexOf(currentCardIndex) : 0));
              const realIdx = activePool[clampedPoolPos] ?? 0;
              const card = allCards[realIdx] || allCards[0];
              const knownCount = Object.values(cardMastery).filter((v) => v === 'known').length;

              return (
                <div className="max-w-md mx-auto text-center space-y-4">
                  {/* Mastery Tracker */}
                  <div className="flex items-center justify-between text-xs text-slate-600 dark:text-[#B8B3A8]">
                    <span className="font-mono tabular-nums">
                      {tr('Освоено:', 'Эзэмшсэн:', 'Mastered:')} <strong className="text-[#059669]">{knownCount}</strong> / {allCards.length}
                    </span>
                    {reviewIndices.length > 0 && (
                      <button
                        type="button"
                        onClick={() => {
                          const nextMode = !onlyReviewCards;
                          setOnlyReviewCards(nextMode);
                          if (nextMode && reviewIndices.length > 0) {
                            setCurrentCardIndex(reviewIndices[0]);
                            setIsCardFlipped(false);
                          }
                        }}
                        className={`px-2.5 py-1 rounded-lg border text-[11px] font-semibold cursor-pointer ${
                          onlyReviewCards
                            ? 'bg-amber-500 text-white border-amber-500'
                            : 'border-slate-200 dark:border-[#262A33] text-slate-600 dark:text-[#B8B3A8]'
                        }`}
                      >
                        {onlyReviewCards
                          ? `${tr('Сложные', 'Хэцүү', 'Hard')} (${reviewIndices.length})`
                          : `${tr('Повторить сложные', 'Хэцүүг давтах', 'Review Hard')} (${reviewIndices.length})`}
                      </button>
                    )}
                  </div>

                  <div
                    onClick={() => setIsCardFlipped(!isCardFlipped)}
                    className="rounded-3xl bg-slate-50 dark:bg-[#1A1D23] border border-slate-200 dark:border-[#262A33] p-10 min-h-[250px] flex flex-col items-center justify-center cursor-pointer shadow-md hover:border-blue-400 transition-all select-none"
                  >
                    <span className="text-[10px] uppercase font-bold tracking-widest text-blue-600 dark:text-[#3B82F6] mb-3">
                      {isCardFlipped ? tr('ОТВЕТ', 'ХАРИУЛТ', 'ANSWER') : tr('ВОПРОС', 'АСУУЛТ', 'QUESTION')} · {tr('Пробел или клик', 'Зай эсвэл товших', 'Space or click')}
                    </span>

                    <div className="text-xl font-bold text-slate-900 dark:text-[#F4F1EA] mb-2 leading-relaxed">
                      {isCardFlipped ? card.back : card.front}
                    </div>

                    {!isCardFlipped && card.hint && (
                      <div className="text-xs text-slate-500 dark:text-[#848077] mt-3 font-medium">
                        {tr('Подсказка:', 'Сануулга:', 'Hint:')} {card.hint}
                      </div>
                    )}
                  </div>

                  {/* Spaced Repetition Self-Rating */}
                  <div className="flex items-center justify-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setCardMastery((prev) => ({ ...prev, [realIdx]: 'review' }));
                        const nextPos = Math.min(activePool.length - 1, clampedPoolPos + 1);
                        setCurrentCardIndex(activePool[nextPos] ?? realIdx);
                        setIsCardFlipped(false);
                      }}
                      className={`px-3.5 py-1.5 rounded-xl border text-xs font-semibold cursor-pointer ${
                        cardMastery[realIdx] === 'review'
                          ? 'bg-amber-500 text-white border-amber-500'
                          : 'bg-white dark:bg-[#121418] border-slate-200 dark:border-[#262A33] text-amber-700 dark:text-amber-400 hover:bg-amber-50'
                      }`}
                    >
                      {tr('Повторить позже', 'Дараа давтах', 'Review Later')}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setCardMastery((prev) => ({ ...prev, [realIdx]: 'known' }));
                        const nextPos = Math.min(activePool.length - 1, clampedPoolPos + 1);
                        setCurrentCardIndex(activePool[nextPos] ?? realIdx);
                        setIsCardFlipped(false);
                      }}
                      className={`px-3.5 py-1.5 rounded-xl border text-xs font-semibold cursor-pointer ${
                        cardMastery[realIdx] === 'known'
                          ? 'bg-[#059669] text-white border-[#059669]'
                          : 'bg-white dark:bg-[#121418] border-slate-200 dark:border-[#262A33] text-[#059669] hover:bg-emerald-50'
                      }`}
                    >
                      {tr('Знаю уверенно', 'Сайн мэдэж байна', 'Know It Well')}
                    </button>
                  </div>

                  <div className="flex items-center justify-between">
                    <button
                      onClick={() => {
                        const prevIdx = activePool[Math.max(0, clampedPoolPos - 1)] ?? 0;
                        setCurrentCardIndex(prevIdx);
                        setIsCardFlipped(false);
                      }}
                      disabled={clampedPoolPos === 0}
                      className="px-4 py-2 rounded-xl bg-white dark:bg-[#1A1D23] hover:bg-slate-50 dark:hover:bg-[#232832] disabled:opacity-30 text-xs font-bold text-slate-700 dark:text-[#F4F1EA] border border-slate-200 dark:border-[#262A33] cursor-pointer"
                    >
                      ← {tr('Назад', 'Өмнөх', 'Prev')}
                    </button>
                    <span className="text-xs text-slate-500 dark:text-[#848077] font-mono tabular-nums font-semibold">
                      {clampedPoolPos + 1} / {activePool.length}
                    </span>
                    <button
                      onClick={() => {
                        const nextIdx = activePool[Math.min(activePool.length - 1, clampedPoolPos + 1)] ?? realIdx;
                        setCurrentCardIndex(nextIdx);
                        setIsCardFlipped(false);
                      }}
                      disabled={clampedPoolPos === activePool.length - 1}
                      className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-30 text-xs font-bold text-white shadow-sm cursor-pointer"
                    >
                      {tr('Далее', 'Дараах', 'Next')} →
                    </button>
                  </div>
                </div>
              );
            })()}

            {/* Generic text/markdown content for Lesson / Summary / Explanation */}
            {generatedResult.content && (
              <div className="prose dark:prose-invert max-w-none text-slate-800 dark:text-[#F4F1EA] text-sm leading-relaxed p-5 rounded-2xl bg-slate-50 dark:bg-[#1A1D23] border border-slate-200 dark:border-[#262A33]">
                <ScientificMarkdown content={generatedResult.content} />
              </div>
            )}
          </div>
        )}

        {/* Real Image Search, Slide Editor, Animation Studio & Fullscreen Presenter */}
        {selectedFormat === 'presentation' && generatedResult?.slides && (
          <>
            <ImageSearchModal
              isOpen={isImageModalOpen}
              onClose={() => setIsImageModalOpen(false)}
              initialQuery={
                generatedResult.slides[currentSlideIndex]?.visualConcept ||
                `${generatedResult.topic || topicInput} ${generatedResult.slides[currentSlideIndex]?.title || ''}`
              }
              onSelectImage={handleSelectImage}
            />

            {generatedResult.slides[currentSlideIndex] && (
              <>
                <SlideEditModal
                  isOpen={isEditModalOpen}
                  onClose={() => setIsEditModalOpen(false)}
                  slide={generatedResult.slides[currentSlideIndex]}
                  onSave={handleSaveEditedSlide}
                  topic={generatedResult.topic || topicInput}
                  totalSlides={generatedResult.slides.length}
                  stylePreset={currentStylePreset}
                />

                <AnimationModal
                  isOpen={isAnimationModalOpen}
                  onClose={() => setIsAnimationModalOpen(false)}
                  slide={generatedResult.slides[currentSlideIndex]}
                  slideIndex={currentSlideIndex}
                  totalSlides={generatedResult.slides.length}
                  globalAnimationsEnabled={globalAnimationsEnabled}
                  onToggleGlobalAnimations={setGlobalAnimationsEnabled}
                  onUpdateSlideTransition={handleUpdateSlideTransition}
                  onApplyTransitionToAll={handleApplyTransitionToAll}
                  onTriggerPreview={() => setPreviewNonce((n) => n + 1)}
                />
              </>
            )}

            {/* Slide Overview Grid Sorter (usable both inline and inside Presenter) */}
            {showSlideGrid && (
              <div className="fixed inset-0 z-[60] bg-slate-950/75 backdrop-blur-sm flex items-center justify-center p-4 sm:p-6">
                <div className="max-w-5xl w-full max-h-[88vh] flex flex-col rounded-2xl bg-white dark:bg-[#121418] border border-slate-200 dark:border-[#262A33] shadow-2xl overflow-hidden">
                  <div className="flex items-center justify-between px-5 py-3.5 border-b border-slate-200 dark:border-[#262A33]">
                    <div>
                      <h4 className="font-bold text-sm text-slate-900 dark:text-[#F4F1EA]">
                        {tr('Сортировщик слайдов', 'Слайд эрэмбэлэгч', 'Slide Overview Sorter')} ({generatedResult.slides.length})
                      </h4>
                      <p className="text-[11px] text-slate-500 dark:text-[#848077]">
                        {tr('Нажмите на слайд для перехода или используйте стрелки для изменения порядка.', 'Слайд дээр дарж шилжих эсвэл сумаар дарааллыг солино уу.', 'Click a slide to jump, or use arrows to reorder.')}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setShowSlideGrid(false)}
                      className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-[#1A1D23] text-slate-500 hover:text-slate-900 dark:hover:text-[#F4F1EA] cursor-pointer"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                  <div className="p-5 overflow-y-auto grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                    {generatedResult.slides.map((s: PresentationSlide, idx: number) => {
                      const isActive = idx === currentSlideIndex;
                      return (
                        <div
                          key={idx}
                          className={`p-3.5 rounded-xl border flex flex-col justify-between gap-2.5 transition-colors ${
                            isActive
                              ? 'border-blue-600 bg-blue-50/70 dark:bg-blue-950/30'
                              : 'border-slate-200 dark:border-[#262A33] bg-slate-50 dark:bg-[#0B0C0E] hover:border-slate-400'
                          }`}
                        >
                          <button
                            type="button"
                            onClick={() => {
                              setCurrentSlideIndex(idx);
                              setShowSlideGrid(false);
                            }}
                            className="text-left space-y-1 cursor-pointer"
                          >
                            <div className="flex items-center justify-between text-[11px] font-mono text-slate-500 dark:text-[#848077]">
                              <span className={isActive ? 'text-blue-700 dark:text-[#60A5FA] font-bold' : ''}>#{idx + 1}</span>
                              <span>
                                {LAYOUT_LABELS_I18N[s.layout || 'hero-split']
                                  ? pickTri(LAYOUT_LABELS_I18N[s.layout || 'hero-split'].label, language)
                                  : s.layout || 'hero-split'}
                              </span>
                            </div>
                            <div className="text-xs font-bold text-slate-900 dark:text-[#F4F1EA] line-clamp-2">
                              {stripMd(s.title) || `${tr('Слайд', 'Слайд', 'Slide')} ${idx + 1}`}
                            </div>
                            {s.subtitle && (
                              <div className="text-[11px] text-slate-500 dark:text-[#848077] line-clamp-2">
                                {stripMd(s.subtitle)}
                              </div>
                            )}
                          </button>
                          <div className="flex items-center justify-between pt-2 border-t border-slate-200 dark:border-[#262A33]">
                            <div className="flex items-center gap-1">
                              <button
                                type="button"
                                disabled={idx === 0}
                                onClick={() => handleMoveSlideAt(idx, 'left')}
                                className="p-1 rounded border border-slate-200 dark:border-[#262A33] bg-white dark:bg-[#121418] disabled:opacity-30 cursor-pointer"
                                title={tr('Раньше', 'Өмнө', 'Move earlier')}
                              >
                                <ArrowLeft className="w-3 h-3" />
                              </button>
                              <button
                                type="button"
                                disabled={idx === generatedResult.slides.length - 1}
                                onClick={() => handleMoveSlideAt(idx, 'right')}
                                className="p-1 rounded border border-slate-200 dark:border-[#262A33] bg-white dark:bg-[#121418] disabled:opacity-30 cursor-pointer"
                                title={tr('Позже', 'Хойш', 'Move later')}
                              >
                                <ArrowRight className="w-3 h-3" />
                              </button>
                            </div>
                            {generatedResult.slides.length > 1 && (
                              <button
                                type="button"
                                onClick={() => handleDeleteSlide(idx)}
                                className="p-1 text-slate-400 hover:text-rose-600 cursor-pointer"
                                title={tr('Удалить', 'Устгах', 'Delete')}
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}

            {/* Full-Screen Presenter Console */}
            {isFullscreenMode && generatedResult.slides[currentSlideIndex] && (
              <div className="fixed inset-0 z-50 bg-slate-50/98 dark:bg-[#0B0C0E]/98 backdrop-blur-lg flex flex-col justify-between p-4 sm:p-6">
                {/* Progress Bar */}
                <div className="fixed top-0 left-0 right-0 h-1 bg-slate-200 dark:bg-[#1E232B]">
                  <div
                    className="h-full bg-blue-600 transition-all duration-300"
                    style={{
                      width: `${((currentSlideIndex + 1) / Math.max(generatedResult.slides.length, 1)) * 100}%`,
                    }}
                  />
                </div>

                {/* Blackout pause overlay */}
                {blackout && (
                  <div
                    onClick={() => setBlackout(false)}
                    className="fixed inset-0 z-[70] bg-black flex flex-col items-center justify-center text-white/60 text-xs font-mono cursor-pointer select-none"
                  >
                    <EyeOff className="w-6 h-6 mb-2 opacity-50" />
                    <span>{tr('Пауза (нажмите B или кликните, чтобы вернуться)', 'Түр зогсолт (B дарах эсвэл товшиж буцна уу)', 'Blackout pause (press B or click to resume)')}</span>
                  </div>
                )}

                {/* Presenter Top Controls */}
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-700 dark:text-[#B8B3A8] max-w-7xl w-full mx-auto pt-1">
                  <div className="font-bold text-slate-900 dark:text-[#F4F1EA] truncate max-w-xs sm:max-w-sm">
                    {generatedResult.title || topicInput}
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                    {/* Rehearsal stopwatch */}
                    <div className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white dark:bg-[#121418] border border-slate-200 dark:border-[#262A33] font-mono tabular-nums">
                      <Timer className={`w-3.5 h-3.5 ${rehearsalRunning ? 'text-blue-600 dark:text-[#60A5FA]' : 'text-slate-400'}`} />
                      <span className="font-bold text-slate-900 dark:text-[#F4F1EA]">{formatTimer(rehearsalSec)}</span>
                      <button
                        type="button"
                        onClick={() => setRehearsalRunning((r) => !r)}
                        className="p-0.5 hover:text-blue-600 cursor-pointer"
                        title={tr('Старт/пауза таймера [T]', 'Цаг тохируулагч [T]', 'Toggle rehearsal timer [T]')}
                      >
                        {rehearsalRunning ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3" />}
                      </button>
                      {rehearsalSec > 0 && (
                        <button
                          type="button"
                          onClick={() => {
                            setRehearsalRunning(false);
                            setRehearsalSec(0);
                          }}
                          className="p-0.5 hover:text-rose-600 cursor-pointer"
                          title={tr('Сбросить таймер', 'Цаг тэглэх', 'Reset timer')}
                        >
                          <RotateCcw className="w-3 h-3" />
                        </button>
                      )}
                    </div>

                    {/* Auto-play kiosk */}
                    <div className="flex items-center gap-1 px-2 py-1 rounded-lg bg-white dark:bg-[#121418] border border-slate-200 dark:border-[#262A33]">
                      <button
                        type="button"
                        onClick={() => setAutoPlay((v) => !v)}
                        className={`text-xs font-bold flex items-center gap-1 cursor-pointer ${autoPlay ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-700 dark:text-[#B8B3A8]'}`}
                        title={tr('Автопоказ [A]', 'Авто шилжих [A]', 'Auto-play [A]')}
                      >
                        {autoPlay ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                        <span className="hidden md:inline">{tr('Авто', 'Авто', 'Auto')}</span>
                      </button>
                      <select
                        value={autoPlaySec}
                        onChange={(e) => setAutoPlaySec(Number(e.target.value) as 5 | 10 | 15)}
                        className="bg-transparent text-[11px] font-mono outline-none cursor-pointer"
                      >
                        <option value={5}>5s</option>
                        <option value={10}>10s</option>
                        <option value={15}>15s</option>
                      </select>
                    </div>

                    {/* Laser pointer toggle */}
                    <button
                      type="button"
                      onClick={() => setLaserOn((v) => !v)}
                      className={`px-2.5 py-1.5 rounded-lg border text-xs font-bold flex items-center gap-1 cursor-pointer whitespace-nowrap ${
                        laserOn
                          ? 'bg-rose-600 text-white border-rose-600'
                          : 'bg-white dark:bg-[#121418] text-slate-700 dark:text-[#B8B3A8] border-slate-200 dark:border-[#262A33]'
                      }`}
                      title={tr('Лазерная указка [L]', 'Лазер заагч [L]', 'Laser pointer [L]')}
                    >
                      <Crosshair className="w-3.5 h-3.5" />
                      <span className="hidden lg:inline">{tr('Указка', 'Заагч', 'Laser')}</span>
                    </button>

                    {/* Overview grid */}
                    <button
                      type="button"
                      onClick={() => setShowSlideGrid(true)}
                      className="px-2.5 py-1.5 rounded-lg border bg-white dark:bg-[#121418] text-slate-700 dark:text-[#B8B3A8] border-slate-200 dark:border-[#262A33] hover:text-slate-900 dark:hover:text-[#F4F1EA] text-xs font-bold flex items-center gap-1 cursor-pointer whitespace-nowrap"
                      title={tr('Сетка слайдов [G]', 'Слайдын тор [G]', 'Overview grid [G]')}
                    >
                      <LayoutGrid className="w-3.5 h-3.5" />
                    </button>

                    <button
                      type="button"
                      onClick={() => setBlackout(true)}
                      className="px-2.5 py-1.5 rounded-lg border bg-white dark:bg-[#121418] text-slate-700 dark:text-[#B8B3A8] border-slate-200 dark:border-[#262A33] hover:text-slate-900 dark:hover:text-[#F4F1EA] text-xs font-bold flex items-center gap-1 cursor-pointer whitespace-nowrap"
                      title={tr('Чёрный экран [B]', 'Хар дэлгэц [B]', 'Blackout [B]')}
                    >
                      <EyeOff className="w-3.5 h-3.5" />
                    </button>

                    <button
                      type="button"
                      onClick={() => setShowFullscreenNotes((prev) => !prev)}
                      className={`px-3 py-1.5 rounded-lg border text-xs font-bold flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
                        showFullscreenNotes
                          ? 'bg-blue-600 text-white border-blue-600'
                          : 'bg-white dark:bg-[#121418] text-slate-700 dark:text-[#B8B3A8] border-slate-200 dark:border-[#262A33] hover:text-slate-900 dark:hover:text-[#F4F1EA]'
                      }`}
                    >
                      <ScrollText className="w-3.5 h-3.5" />
                      <span>{tr('Заметки [N]', 'Тэмдэглэл [N]', 'Notes [N]')}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setIsFullscreenMode(false)}
                      className="px-3 py-1.5 rounded-lg bg-white dark:bg-[#121418] hover:bg-slate-100 dark:hover:bg-[#1A1D23] text-slate-900 dark:text-[#F4F1EA] border border-slate-200 dark:border-[#262A33] text-xs font-bold flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                    >
                      <Minimize2 className="w-3.5 h-3.5" />
                      <span>{tr('Выход [Esc]', 'Гарах [Esc]', 'Exit [Esc]')}</span>
                    </button>
                  </div>
                </div>

                {/* Centered Slide Stage with optional Laser Pointer */}
                <div
                  className={`flex-1 flex items-center justify-center overflow-y-auto py-4 relative ${laserOn ? 'cursor-none' : ''}`}
                  onMouseMove={(e) => {
                    if (!laserOn) return;
                    const rect = e.currentTarget.getBoundingClientRect();
                    setLaserPos({ x: e.clientX - rect.left, y: e.clientY - rect.top });
                  }}
                  onMouseLeave={() => setLaserPos(null)}
                >
                  <SlideRenderer
                    slide={generatedResult.slides[currentSlideIndex]}
                    slideIndex={currentSlideIndex}
                    totalSlides={generatedResult.slides.length}
                    theme={THEMES[selectedTemplate] || THEMES['theme-dark']}
                    fontFamily={selectedFont}
                    globalAnimationsEnabled={globalAnimationsEnabled}
                    onOpenImageModal={() => setIsImageModalOpen(true)}
                    onOpenAnimationModal={() => setIsAnimationModalOpen(true)}
                    previewNonce={previewNonce}
                    isFullscreen
                  />
                  {laserOn && laserPos && (
                    <div
                      className="pointer-events-none absolute w-4 h-4 -translate-x-1/2 -translate-y-1/2 rounded-full bg-rose-500 shadow-[0_0_14px_5px_rgba(244,63,94,0.8)] border border-white z-40"
                      style={{ left: laserPos.x, top: laserPos.y }}
                    />
                  )}
                </div>

                {/* Teleprompter Notes Drawer + Next Slide Preview */}
                {showFullscreenNotes && (
                  <div className="max-w-5xl w-full mx-auto mb-3 p-4 rounded-2xl bg-white dark:bg-[#121418] border border-slate-200 dark:border-[#262A33] shadow-lg text-xs text-slate-700 dark:text-[#B8B3A8] grid grid-cols-1 md:grid-cols-12 gap-4 items-start">
                    <div className="md:col-span-8 space-y-1.5">
                      <span className="font-bold text-blue-600 dark:text-[#60A5FA] block">
                        {tr('Заметки спикера (можно править прямо сейчас):', 'Илтгэгчийн тэмдэглэл (шууд засах боломжтой):', 'Speaker notes (live editable):')}
                      </span>
                      <textarea
                        rows={3}
                        value={generatedResult.slides[currentSlideIndex].speakerNotes || ''}
                        onChange={(e) => handleUpdateSpeakerNotes(currentSlideIndex, e.target.value)}
                        placeholder={tr('Для этого слайда нет заметок.', 'Энэ слайд дээр тэмдэглэл алга.', 'No notes for this slide.')}
                        className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-[#262A33] bg-slate-50 dark:bg-[#0B0C0E] text-xs text-slate-900 dark:text-[#F4F1EA] focus:outline-none focus:border-blue-600"
                      />
                    </div>
                    <div className="md:col-span-4 flex flex-col justify-between gap-2 p-3 rounded-xl bg-slate-50 dark:bg-[#0B0C0E] border border-slate-200 dark:border-[#262A33]">
                      <div className="flex items-center justify-between">
                        <span className="font-mono text-[10px] uppercase tracking-wider text-slate-500 dark:text-[#848077]">
                          {tr('Следующий слайд', 'Дараагийн слайд', 'Up Next')}
                        </span>
                        <button
                          type="button"
                          onClick={() => setShowFullscreenNotes(false)}
                          className="p-0.5 text-slate-400 hover:text-slate-900 dark:hover:text-[#F4F1EA] cursor-pointer"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                      {generatedResult.slides[currentSlideIndex + 1] ? (
                        <button
                          type="button"
                          onClick={() => setCurrentSlideIndex(currentSlideIndex + 1)}
                          className="text-left cursor-pointer hover:text-blue-600 dark:hover:text-[#60A5FA]"
                        >
                          <div className="font-bold text-slate-900 dark:text-[#F4F1EA] line-clamp-2">
                            #{currentSlideIndex + 2} · {stripMd(generatedResult.slides[currentSlideIndex + 1].title)}
                          </div>
                          {generatedResult.slides[currentSlideIndex + 1].subtitle && (
                            <div className="mt-0.5 text-[11px] text-slate-500 dark:text-[#848077] line-clamp-2">
                              {stripMd(generatedResult.slides[currentSlideIndex + 1].subtitle)}
                            </div>
                          )}
                        </button>
                      ) : (
                        <div className="text-[11px] text-slate-500 dark:text-[#848077]">
                          {tr('Финальный слайд презентации', 'Илтгэлийн сүүлчийн слайд', 'End of presentation')}
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {/* Presenter Bottom Nav */}
                <div className="flex items-center justify-between max-w-7xl w-full mx-auto text-xs text-slate-500 dark:text-[#848077]">
                  <div className="hidden md:block">
                    {tr(
                      '← / → или Пробел · G сетка · N заметки · T таймер · L указка · A авто · B пауза · Esc выход',
                      '← / → эсвэл Зай · G тор · N тэмдэглэл · T цаг · L заагч · A авто · B завсарлага · Esc гарах',
                      '← / → or Space · G grid · N notes · T timer · L laser · A auto · B blackout · Esc exit'
                    )}
                  </div>
                  <div className="flex items-center gap-3 ml-auto">
                    <button
                      type="button"
                      onClick={() => setCurrentSlideIndex(Math.max(0, currentSlideIndex - 1))}
                      disabled={currentSlideIndex === 0}
                      className="px-4 py-2 rounded-xl bg-white dark:bg-[#121418] hover:bg-slate-100 dark:hover:bg-[#1A1D23] disabled:opacity-30 text-slate-800 dark:text-[#F4F1EA] font-bold flex items-center gap-1.5 cursor-pointer border border-slate-200 dark:border-[#262A33]"
                    >
                      <ChevronLeft className="w-4 h-4" /> {tr('Назад', 'Өмнөх', 'Previous')}
                    </button>
                    <span className="font-mono font-bold text-slate-900 dark:text-[#F4F1EA] tabular-nums">
                      {currentSlideIndex + 1} / {generatedResult.slides.length}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        setCurrentSlideIndex(
                          Math.min(generatedResult.slides.length - 1, currentSlideIndex + 1)
                        )
                      }
                      disabled={currentSlideIndex === generatedResult.slides.length - 1}
                      className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-30 text-white font-bold flex items-center gap-1.5 cursor-pointer"
                    >
                      {tr('Вперёд', 'Дараах', 'Next')} <ChevronRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </section>
  );
};
