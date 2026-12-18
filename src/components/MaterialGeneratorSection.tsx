import React, { useState, useEffect } from 'react';
import { 
  Sparkles, Presentation, BookOpen, FileText, CheckCircle2, 
  Layers, Lightbulb, ChevronLeft, ChevronRight, Copy, Check, 
  RefreshCw, Download, Edit3, Image as ImageIcon, Plus, Trash2, 
  Printer, ArrowLeft, ArrowRight, Maximize2, Minimize2, Film, 
  Wand2, Palette, Type, ScrollText, X, RotateCcw, CopyPlus, FileDown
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

const FORMAT_CONFIG: Record<MaterialFormat, { label: string; icon: React.ElementType; hint: string }> = {
  presentation: {
    label: 'Презентация',
    icon: Presentation,
    hint: '💡 Слайды с заголовками, фактами, дизайном и заметками спикера',
  },
  lesson: {
    label: 'Урок',
    icon: BookOpen,
    hint: '📘 Полноценный структурированный урок с теорией и практическими примерами',
  },
  summary: {
    label: 'Конспект',
    icon: FileText,
    hint: '📝 Краткая выжимка с тезисами, терминами и ключевыми формулами',
  },
  test: {
    label: 'Тест',
    icon: CheckCircle2,
    hint: '🎯 Интерактивный тест с вариантами ответов, проверкой и пояснениями',
  },
  flashcards: {
    label: 'Карточки',
    hint: '🗂️ Интерактивные флеш-карточки для интервального запоминания',
    icon: Layers,
  },
  explanation: {
    label: 'Объяснение',
    icon: Lightbulb,
    hint: '💡 Простое объяснение сложной темы «на пальцах» для любого возраста',
  },
};

const PRESET_TOPICS = [
  'Сделай презентацию про изобретения XIX века на 8 слайдов…',
  'Вторая мировая война: причины и итоги',
  'Фотосинтез для 8 класса — 6 слайдов',
  'Как работают квантовые компьютеры простыми словами',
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
  const [selectedFormat, setSelectedFormat] = useState<MaterialFormat>('presentation');
  const [selectedTemplate, setSelectedTemplate] = useState<TemplateId>('theme-dark');
  const [aiVersion, setAiVersion] = useState<'ultra-3.8' | 'pro-3.8' | 'academic-3.5'>('ultra-3.8');
  const [topicInput, setTopicInput] = useState('Изобретения XIX века — 8 слайдов');
  const [isGenerating, setIsGenerating] = useState(false);
  const [generatedResult, setGeneratedResult] = useState<any>(null);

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
  const [isRegeneratingSlide, setIsRegeneratingSlide] = useState(false);
  const [isRefiningSlide, setIsRefiningSlide] = useState(false);
  const [currentStylePreset, setCurrentStylePreset] = useState('Академический');
  const [lastSlideRequest, setLastSlideRequest] = useState<{ topic: string; options: any } | null>(null);
  const [apiError, setApiError] = useState<string | null>(null);

  useEffect(() => {
    if (!isFullscreenMode) return;
    const total = generatedResult?.slides?.length || 0;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsFullscreenMode(false);
      } else if (e.key === 'ArrowRight' || e.key === ' ' || e.key === 'PageDown') {
        e.preventDefault();
        setCurrentSlideIndex((prev) => Math.min(Math.max(total - 1, 0), prev + 1));
      } else if (e.key === 'ArrowLeft' || e.key === 'PageUp') {
        e.preventDefault();
        setCurrentSlideIndex((prev) => Math.max(0, prev - 1));
      } else if (e.key.toLowerCase() === 'n') {
        setShowFullscreenNotes((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isFullscreenMode, generatedResult]);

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
          const authMsg = errJson?.error || 'Войдите в аккаунт, чтобы редактировать слайды с ИИ.';
          notifyAuthRequired(authMsg);
          throw new Error(authMsg);
        }
        throw new Error(errJson?.error || errJson?.message || 'Не удалось улучшить слайд');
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
      setApiError(err?.message || 'Ошибка при доработке слайда с ИИ');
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
          const authMsg = errJson?.error || 'Войдите в аккаунт, чтобы перегенерировать слайды с ИИ.';
          notifyAuthRequired(authMsg);
          throw new Error(authMsg);
        }
        throw new Error(errJson?.error || errJson?.message || 'Ошибка обновления слайда');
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
      setApiError(err?.message || 'Не удалось перегенерировать слайд.');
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
      title: `Новый слайд ${newSlideNum}`,
      subtitle: 'Дополнительный раздел презентации',
      bulletPoints: ['Первый ключевой тезис раздела', 'Второй важный аспект темы', 'Практический вывод и значение'],
      highlightFact: 'Ключевая мысль или метрика темы',
      speakerNotes: 'Заметки для доклада спикера по данному слайду.',
      imageUrl: createSlideBackdropDataUrl(activeTheme),
      imageSource: 'Векторная схема темы',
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
      title: `${source.title || 'Слайд'} (копия)`,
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
    const doc = buildMaterialPdfDocument(selectedFormat, topicInput, generatedResult);
    printStructuredDocument(doc);
  };

  const handleDownloadPdf = async () => {
    if (!generatedResult || isExportingPdf) return;
    setIsExportingPdf(true);
    try {
      const doc = buildMaterialPdfDocument(selectedFormat, topicInput, generatedResult);
      await downloadStructuredPdf(doc);
    } catch (err: any) {
      setApiError(err?.message || 'Не удалось экспортировать материал в PDF');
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
          const authMsg = errJson?.error || 'Войдите в аккаунт, чтобы генерировать презентации с ИИ.';
          notifyAuthRequired(authMsg);
          setApiError(authMsg);
          return;
        }
        if (res.status === 429 || errJson?.code === 'AI_QUOTA_EXCEEDED' || errJson?.error === 'AI_QUOTA_EXCEEDED') {
          setApiError(errJson?.error || errJson?.message || 'Сервер сейчас перегружен. Попробуйте повторить запрос чуть позже.');
          return;
        }
        if (res.status === 503 || errJson?.error === 'AI_TEMPORARILY_UNAVAILABLE') {
          setApiError(errJson?.message || 'ИИ временно перегружен. Повторите генерацию через несколько секунд.');
          return;
        }
        throw new Error(errJson?.error || errJson?.message || 'Ошибка генерации презентации');
      }

      const data = await res.json();
      if (!data.material || !Array.isArray(data.material.slides) || data.material.slides.length === 0) {
        throw new Error('ИИ вернул пустую структуру презентации. Попробуйте ещё раз.');
      }
      setGeneratedResult({
        ...data.material,
        fontFamily: options.fontFamily || selectedFont,
      });
    } catch (err: any) {
      setApiError(err?.message || 'Не удалось сгенерировать презентацию. Попробуйте еще раз.');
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
          const authMsg = errJson?.error || 'Войдите в аккаунт, чтобы создавать учебные материалы с ИИ.';
          notifyAuthRequired(authMsg);
          setApiError(authMsg);
          return;
        }
        if (res.status === 429 || errJson?.code === 'AI_QUOTA_EXCEEDED' || errJson?.error === 'AI_QUOTA_EXCEEDED') {
          setApiError(errJson?.error || errJson?.message || 'Сервер сейчас перегружен. Попробуйте повторить запрос чуть позже.');
          return;
        }
        if (res.status === 503 || errJson?.error === 'AI_TEMPORARILY_UNAVAILABLE') {
          setApiError(errJson?.message || 'ИИ временно перегружен. Повторите попытку через несколько секунд.');
          return;
        }
        throw new Error(errJson?.error || errJson?.message || 'Ошибка сервера при генерации');
      }

      const data = await res.json();
      setGeneratedResult(data.material);
    } catch (err: any) {
      setApiError(err?.message || 'Не удалось создать учебный материал. Повторите попытку.');
    } finally {
      setIsGenerating(false);
    }
  };

  const buildReadableMarkdown = (): string => {
    if (!generatedResult) return '';
    if (typeof generatedResult === 'string') return generatedResult;
    const title = generatedResult.title || generatedResult.testTitle || generatedResult.deckTitle || topicInput;
    if (Array.isArray(generatedResult.slides)) {
      const slidesMd = (generatedResult.slides as PresentationSlide[])
        .map((s, idx) => {
          const lines: string[] = [`## Слайд ${idx + 1}: ${s.title || ''}`];
          if (s.subtitle) lines.push(`*${s.subtitle}*`);
          if (s.formula) lines.push(`$$\n${s.formula}\n$$`);
          if (s.bulletPoints?.length) {
            lines.push(s.bulletPoints.map((b) => `- ${b}`).join('\n'));
          }
          if (s.highlightFact) lines.push(`> Ключевой факт: ${s.highlightFact}`);
          if (s.speakerNotes) lines.push(`**Заметки спикера:** ${s.speakerNotes}`);
          return lines.join('\n\n');
        })
        .join('\n\n---\n\n');
      return `# ${title}\n\n${slidesMd}`;
    }
    if (Array.isArray(generatedResult.questions)) {
      const qsMd = generatedResult.questions
        .map((q: any, i: number) => {
          const opts = (q.options || []).map((o: string, oi: number) => `- [${oi === q.correctIndex ? 'x' : ' '}] ${o}`).join('\n');
          return `### ${i + 1}. ${q.question}\n${opts}\n\n*Пояснение:* ${q.explanation || ''}`;
        })
        .join('\n\n');
      return `# ${title}\n\n${qsMd}`;
    }
    if (Array.isArray(generatedResult.cards)) {
      const cardsMd = generatedResult.cards
        .map((c: any, i: number) => `**${i + 1}. ${c.front}**\nОтвет: ${c.back}${c.hint ? ` _(Подсказка: ${c.hint})_` : ''}`)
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
        slide.addText(
          `${slideData.kicker ? `${stripMd(slideData.kicker)}  ·  ` : ''}Слайд ${slideData.slideNumber}`,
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
        slide.addText(stripMd(slideData.title || 'Слайд'), {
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
                  title: `Аспект 0${idx + 1}`,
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
          slide.addText(stripMd(slideData.statLabel || 'Ключевой показатель'), {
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
                  period: `Этап 0${idx + 1}`,
                  title: `Шаг ${idx + 1}`,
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
          const leftTitle = stripMd(slideData.comparison?.leftTitle || 'До / Классический подход');
          const rightTitle = stripMd(slideData.comparison?.rightTitle || 'После / Современный подход');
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
    const htmlContent = generatePresentonHtmlBundle(
      {
        ...generatedResult,
        template: selectedTemplate,
        templateName: theme.name,
        fontFamily: selectedFont,
      },
      theme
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
              11 · Material & Presentation Studio · Академическая вёрстка
            </p>
            <h2 className="font-serif text-3xl sm:text-4xl font-bold text-[#0F172A] dark:text-[#F4F1EA] tracking-tight font-editorial">
              Генератор учебных материалов
            </h2>
            <p className="mt-2 text-base text-[#475569] dark:text-[#B8B3A8]">
              Выберите формат: интерактивные презентации с формулами, структурированные уроки, конспекты, тесты и карточки для запоминания.
            </p>
          </div>

          {onOpenSchoolPresentations && (
            <button
              type="button"
              onClick={onOpenSchoolPresentations}
              className="self-start lg:self-end px-4 py-2.5 rounded-lg bg-[#1D4ED8] dark:bg-[#3B82F6] hover:bg-[#1E40AF] dark:hover:bg-[#2563EB] text-white text-xs font-semibold transition-colors flex items-center gap-2 cursor-pointer whitespace-nowrap shrink-0"
            >
              <BookOpen className="w-4 h-4 text-white" />
              <span>Школьные презентации и темы</span>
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
                  Повторить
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
              Фирменные стили оформления презентаций
            </span>
            <span className="text-xs text-[#64748B] dark:text-[#848077] font-medium">
              Активный: <strong className="text-[#0F172A] dark:text-[#F4F1EA]">{THEMES[selectedTemplate]?.name}</strong>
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
                      {th.name.replace(/^[^\s]+\s/, '')}
                    </h5>
                    <p className="text-[11px] text-[#64748B] dark:text-[#848077] line-clamp-2 leading-tight">
                      {th.styleDescription || 'Шаблон презентации'}
                    </p>
                  </div>

                  {isSelected && (
                    <div className="mt-2 pt-1.5 border-t border-[#E2E8F0] dark:border-[#262A33] flex items-center justify-between text-[11px] font-semibold text-[#1D4ED8] dark:text-[#3B82F6]">
                      <span>Выбран</span>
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
                <span>Коллекция стилей Presenton AI:</span>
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
                        {th.name.replace(/^[^\s]+\s/, '')}
                      </h5>
                      <p className="text-[11px] text-[#64748B] dark:text-[#848077] line-clamp-2 leading-tight">
                        {th.styleDescription || 'Шаблон Presenton'}
                      </p>
                    </div>

                    {isSelected && (
                      <div className="mt-2 pt-1.5 border-t border-[#E2E8F0] dark:border-[#262A33] flex items-center justify-between text-[11px] font-semibold text-[#1D4ED8] dark:text-[#3B82F6]">
                        <span>Выбран</span>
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
            <span className="text-[11px] text-[#64748B] dark:text-[#848077] font-mono mr-1">Классика:</span>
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
                {THEMES[tid].name}
              </button>
            ))}
          </div>
        </div>

        {/* Format Selector */}
        <div className="flex flex-wrap items-center gap-2 sm:gap-2.5 mb-4">
          {(Object.keys(FORMAT_CONFIG) as MaterialFormat[]).map((fmt) => {
            const config = FORMAT_CONFIG[fmt];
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
          {FORMAT_CONFIG[selectedFormat].hint}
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
                Тариф: {userPlan === 'ultra' ? 'ULTRA (1000 зап./день)' : userPlan === 'pro' ? 'PRO (100 зап./день)' : 'Стандартный (15 зап./день)'}
              </span>
              <span className="text-[#64748B] dark:text-[#848077]">·</span>
              <span className="text-[#475569] dark:text-[#B8B3A8] tabular-nums">
                Осталось: <strong className={requestsRemaining > 0 ? 'text-[#0F172A] dark:text-[#F4F1EA]' : 'text-slate-400'}>{requestsRemaining} из {maxRequests}</strong>
              </span>
            </div>
            {onOpenPricing && userPlan !== 'ultra' && (
              <button
                type="button"
                onClick={onOpenPricing}
                className="text-[11px] font-semibold text-[#1D4ED8] dark:text-[#3B82F6] hover:underline cursor-pointer transition-colors whitespace-nowrap shrink-0"
              >
                {userPlan === 'pro' ? 'ULTRA (1000 зап.) →' : 'PRO / ULTRA →'}
              </button>
            )}
          </div>

          {/* Analytics Mode Selector */}
          <div className="flex items-center justify-center gap-2">
            <span className="text-xs text-[#64748B] dark:text-[#848077] font-medium">Режим аналитики:</span>
            <div className="inline-flex items-center bg-[#F8FAFC] dark:bg-[#121418] p-1 rounded-lg border border-[#E2E8F0] dark:border-[#262A33] text-xs">
              <button
                type="button"
                onClick={() => setAiVersion('ultra-3.8')}
                className={`px-3 py-1 rounded-md font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  aiVersion === 'ultra-3.8' ? 'bg-white dark:bg-[#1F242D] text-[#0F172A] dark:text-[#F4F1EA]' : 'text-[#64748B] dark:text-[#848077] hover:text-[#0F172A] dark:hover:text-[#F4F1EA]'
                }`}
              >
                Архи 3.8 Ultra
              </button>
              <button
                type="button"
                onClick={() => setAiVersion('pro-3.8')}
                className={`px-3 py-1 rounded-md font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  aiVersion === 'pro-3.8' ? 'bg-white dark:bg-[#1F242D] text-[#0F172A] dark:text-[#F4F1EA]' : 'text-[#64748B] dark:text-[#848077] hover:text-[#0F172A] dark:hover:text-[#F4F1EA]'
                }`}
              >
                Архи 3.8 Pro
              </button>
              <button
                type="button"
                onClick={() => setAiVersion('academic-3.5')}
                className={`px-3 py-1 rounded-md font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  aiVersion === 'academic-3.5' ? 'bg-white dark:bg-[#1F242D] text-[#0F172A] dark:text-[#F4F1EA]' : 'text-[#64748B] dark:text-[#848077] hover:text-[#0F172A] dark:hover:text-[#F4F1EA]'
                }`}
              >
                Архи 3.5 Academic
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
              placeholder="Введите тему материала…"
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
                  <span>Создаём…</span>
                </>
              ) : requestsRemaining <= 0 ? (
                <span>Лимит исчерпан</span>
              ) : (
                <>
                  <Sparkles className="w-4 h-4 text-white" />
                  <span>Создать</span>
                </>
              )}
            </button>
          </div>

          {/* Preset Prompts */}
          <div className="mt-3 flex flex-wrap items-center justify-center gap-2 text-xs">
            <span className="text-[#64748B] dark:text-[#848077]">Примеры:</span>
            {PRESET_TOPICS.map((topic, i) => (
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
                  {FORMAT_CONFIG[selectedFormat].label}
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
                  title="Распечатать материал (Ctrl+P)"
                >
                  <Printer className="w-4 h-4 text-slate-500 dark:text-[#848077]" />
                  <span className="hidden sm:inline">Печать</span>
                </button>
                <button
                  type="button"
                  onClick={handleDownloadPdf}
                  disabled={isExportingPdf}
                  className="px-3.5 py-1.5 rounded-xl bg-slate-900 dark:bg-[#F4F1EA] hover:bg-slate-800 dark:hover:bg-white disabled:opacity-60 text-white dark:text-[#0B0C0E] font-bold transition-all cursor-pointer text-xs flex items-center gap-1.5 shadow-xs whitespace-nowrap"
                  title="Скачать PDF-конспект для печати и офлайн-изучения"
                >
                  {isExportingPdf ? (
                    <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <FileDown className="w-3.5 h-3.5" />
                  )}
                  <span>{isExportingPdf ? 'PDF…' : 'Скачать PDF'}</span>
                </button>
                {selectedFormat === 'presentation' && generatedResult.slides && (
                  <>
                    <button
                      onClick={handleDownloadPptx}
                      disabled={isExportingPptx}
                      className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white font-bold transition-all cursor-pointer text-xs flex items-center gap-2 shadow-sm whitespace-nowrap"
                      title="Скачать презентацию в PowerPoint (.pptx)"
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
                      title="Скачать автономный интерактивный веб-файл презентации (Presenton Standalone HTML)"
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
                  title="Скачать материал в Markdown (.md)"
                >
                  <FileDown className="w-4 h-4 text-[#059669]" />
                  <span className="hidden sm:inline">.MD</span>
                </button>
                <button
                  onClick={handleCopyText}
                  className="px-3 py-1.5 rounded-xl bg-slate-50 dark:bg-[#1A1D23] hover:bg-slate-100 dark:hover:bg-[#232832] text-slate-700 dark:text-[#F4F1EA] transition-colors cursor-pointer text-xs flex items-center gap-1.5 border border-slate-200 dark:border-[#262A33] whitespace-nowrap"
                  title="Скопировать текст в буфер"
                >
                  {copied ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4" />}
                  <span className="hidden sm:inline">{copied ? 'Скопировано' : 'Копировать'}</span>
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
                      title="Редактировать тексты, тезисы, макет или улучшить слайд с ИИ"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                      <span>Редактировать</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleRefineCurrentSlide('Сделай слайд более выразительным, конкретным и визуально ёмким с проверяемыми фактами')}
                      disabled={isRefiningSlide}
                      className="px-3 py-1.5 rounded-lg bg-blue-50 dark:bg-blue-950/40 hover:bg-blue-100 text-blue-700 dark:text-[#60A5FA] border border-blue-200 dark:border-blue-800/60 font-bold flex items-center gap-1.5 transition-colors cursor-pointer disabled:opacity-50 whitespace-nowrap shrink-0"
                      title="Быстро улучшить текущий слайд через ИИ"
                    >
                      <Wand2 className={`w-3.5 h-3.5 ${isRefiningSlide ? 'animate-spin' : ''}`} />
                      <span>{isRefiningSlide ? 'Улучшаем…' : 'Улучшить ИИ'}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setIsImageModalOpen(true)}
                      className="px-3 py-1.5 rounded-lg bg-white dark:bg-[#121418] hover:bg-slate-100 dark:hover:bg-[#232832] text-slate-800 dark:text-[#F4F1EA] border border-slate-200 dark:border-[#262A33] font-bold flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                      title="Поиск реальных фотографий в Wikimedia Commons и Unsplash"
                    >
                      <ImageIcon className="w-3.5 h-3.5" />
                      <span>Фото</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setIsAnimationModalOpen(true)}
                      className="px-3 py-1.5 rounded-lg bg-white dark:bg-[#121418] hover:bg-slate-100 dark:hover:bg-[#232832] text-slate-800 dark:text-[#F4F1EA] border border-slate-200 dark:border-[#262A33] font-bold flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                      title="Настроить переходы и анимацию слайда"
                    >
                      <Film className="w-3.5 h-3.5" />
                      <span>Анимация</span>
                    </button>

                    <button
                      type="button"
                      onClick={handleRegenerateCurrentSlide}
                      disabled={isRegeneratingSlide}
                      className="px-3 py-1.5 rounded-lg bg-white dark:bg-[#121418] hover:bg-slate-100 dark:hover:bg-[#232832] border border-slate-200 dark:border-[#262A33] disabled:opacity-50 text-slate-700 dark:text-[#F4F1EA] font-bold flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                      title="Полностью перегенерировать этот слайд"
                    >
                      <RefreshCw className={`w-3.5 h-3.5 ${isRegeneratingSlide ? 'animate-spin text-blue-600' : ''}`} />
                      <span>{isRegeneratingSlide ? 'Обновляем…' : 'Пересоздать'}</span>
                    </button>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => handleMoveSlide('left')}
                      disabled={currentSlideIndex === 0}
                      className="p-1.5 rounded-lg bg-white dark:bg-[#121418] hover:bg-slate-100 dark:hover:bg-[#232832] border border-slate-200 dark:border-[#262A33] disabled:opacity-30 text-slate-700 dark:text-[#F4F1EA] cursor-pointer"
                      title="Переместить слайд левее"
                    >
                      <ArrowLeft className="w-3.5 h-3.5" />
                    </button>

                    <button
                      type="button"
                      onClick={() => handleMoveSlide('right')}
                      disabled={currentSlideIndex === generatedResult.slides.length - 1}
                      className="p-1.5 rounded-lg bg-white dark:bg-[#121418] hover:bg-slate-100 dark:hover:bg-[#232832] border border-slate-200 dark:border-[#262A33] disabled:opacity-30 text-slate-700 dark:text-[#F4F1EA] cursor-pointer"
                      title="Переместить слайд правее"
                    >
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>

                    <button
                      type="button"
                      onClick={handleDuplicateSlide}
                      className="p-1.5 rounded-lg bg-white dark:bg-[#121418] hover:bg-slate-100 dark:hover:bg-[#232832] border border-slate-200 dark:border-[#262A33] text-slate-700 dark:text-[#F4F1EA] cursor-pointer"
                      title="Дублировать текущий слайд"
                    >
                      <CopyPlus className="w-3.5 h-3.5" />
                    </button>

                    <button
                      type="button"
                      onClick={handleAddSlide}
                      className="px-2.5 py-1.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 hover:bg-emerald-100 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800/60 font-bold flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0"
                      title="Добавить новый слайд"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span className="hidden sm:inline">Слайд</span>
                    </button>

                    {generatedResult.slides.length > 1 && (
                      <button
                        type="button"
                        onClick={() => handleDeleteSlide(currentSlideIndex)}
                        className="p-1.5 rounded-lg bg-white dark:bg-[#121418] hover:bg-rose-50 dark:hover:bg-rose-950/30 border border-slate-200 dark:border-[#262A33] text-slate-500 hover:text-rose-600 cursor-pointer"
                        title="Удалить этот слайд"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => setIsFullscreenMode(true)}
                      className="px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-bold flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
                      title="Запустить полноэкранный показ слайдов"
                    >
                      <Maximize2 className="w-3.5 h-3.5" />
                      <span className="hidden sm:inline">Показ</span>
                    </button>
                  </div>
                </div>

                {/* Live Theme, Layout & Typography Switcher */}
                <div className="no-print flex flex-wrap items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-[#1A1D23] border border-slate-200 dark:border-[#262A33] text-xs">
                  <div className="flex items-center gap-2 min-w-0">
                    <Palette className="w-3.5 h-3.5 text-slate-500 dark:text-[#848077] shrink-0" />
                    <span className="text-slate-600 dark:text-[#B8B3A8] font-medium shrink-0">Тема:</span>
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
                          {THEMES[tid].name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="flex items-center gap-2 min-w-0">
                    <Layers className="w-3.5 h-3.5 text-slate-500 dark:text-[#848077] shrink-0" />
                    <span className="text-slate-600 dark:text-[#B8B3A8] font-medium shrink-0">Макет:</span>
                    <select
                      value={generatedResult.slides[currentSlideIndex]?.layout || 'hero-split'}
                      onChange={(e) => handleChangeSlideLayout(e.target.value)}
                      className="bg-white dark:bg-[#121418] border border-slate-200 dark:border-[#262A33] rounded-lg px-2.5 py-1 text-xs text-slate-900 dark:text-[#F4F1EA] focus:outline-none focus:border-blue-600 cursor-pointer"
                    >
                      <option value="hero-split">Hero Split (Текст + Фото)</option>
                      <option value="bento-grid">Bento Grid (Сетка карточек)</option>
                      <option value="stat-highlight">Stat Highlight (Крупная метрика)</option>
                      <option value="data-chart">Data Chart (График / Диаграмма)</option>
                      <option value="comparison-table">Comparison (Сравнение)</option>
                      <option value="timeline-roadmap">Timeline (Хронология этапов)</option>
                      <option value="key-concept">Key Concept (Формула / Тезис)</option>
                    </select>
                  </div>

                  <div className="flex items-center gap-2 min-w-0">
                    <Type className="w-3.5 h-3.5 text-slate-500 dark:text-[#848077] shrink-0" />
                    <span className="text-slate-600 dark:text-[#B8B3A8] font-medium shrink-0">Шрифт:</span>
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
                            {s.layout || 'hero-split'}
                          </span>
                        </div>
                        <div className="text-xs font-semibold line-clamp-1">
                          {stripMd(s.title) || `Слайд ${idx + 1}`}
                        </div>
                      </button>
                    );
                  })}
                </div>

                {/* Slides Prev/Next Bar */}
                <div className="no-print flex items-center justify-between pt-1">
                  <button
                    type="button"
                    onClick={() => setCurrentSlideIndex(Math.max(0, currentSlideIndex - 1))}
                    disabled={currentSlideIndex === 0}
                    className="px-4 py-2 rounded-xl bg-white dark:bg-[#1A1D23] hover:bg-slate-50 dark:hover:bg-[#232832] disabled:opacity-30 text-slate-700 dark:text-[#F4F1EA] text-xs font-bold flex items-center gap-1.5 cursor-pointer border border-slate-200 dark:border-[#262A33]"
                  >
                    <ChevronLeft className="w-4 h-4" /> Назад
                  </button>

                  <span className="text-xs text-slate-500 dark:text-[#848077] font-mono tabular-nums">
                    Слайд {currentSlideIndex + 1} / {generatedResult.slides.length}
                  </span>

                  <button
                    type="button"
                    onClick={() => setCurrentSlideIndex(Math.min(generatedResult.slides.length - 1, currentSlideIndex + 1))}
                    disabled={currentSlideIndex === generatedResult.slides.length - 1}
                    className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-30 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer shadow-sm"
                  >
                    Вперед <ChevronRight className="w-4 h-4" />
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
                        Отвечено: {answeredCount} из {questions.length} · Верно: {correctCount} ({pct}%)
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
                          <span>Пройти заново</span>
                        </button>
                      )}
                      {onOpenAiTeacher && wrongQuestions.length > 0 && (
                        <button
                          type="button"
                          onClick={() => {
                            const summary = wrongQuestions
                              .slice(0, 4)
                              .map((q) => `• «${q.question}» (мой ответ: ${q.options[userAnswers[q.id]]}, верный: ${q.options[q.correctIndex]})`)
                              .join('\n');
                            onOpenAiTeacher(
                              `Разбери мои ошибки в тесте «${generatedResult.testTitle || topicInput}» и объясни ловушки:\n${summary}`
                            );
                          }}
                          className="px-3 py-1.5 rounded-lg bg-[#1D4ED8] dark:bg-[#3B82F6] text-white font-semibold flex items-center gap-1 cursor-pointer whitespace-nowrap"
                        >
                          <span>Разобрать ошибки с Архи</span>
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
                              {isCorrect ? '✓ Верно!' : 'Пояснение:'}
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
                      Освоено: <strong className="text-[#059669]">{knownCount}</strong> / {allCards.length}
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
                        {onlyReviewCards ? `Сложные (${reviewIndices.length})` : `Повторить сложные (${reviewIndices.length})`}
                      </button>
                    )}
                  </div>

                  <div
                    onClick={() => setIsCardFlipped(!isCardFlipped)}
                    className="rounded-3xl bg-slate-50 dark:bg-[#1A1D23] border border-slate-200 dark:border-[#262A33] p-10 min-h-[250px] flex flex-col items-center justify-center cursor-pointer shadow-md hover:border-blue-400 transition-all select-none"
                  >
                    <span className="text-[10px] uppercase font-bold tracking-widest text-blue-600 dark:text-[#3B82F6] mb-3">
                      {isCardFlipped ? 'ОТВЕТ' : 'ВОПРОС'} · Пробел или клик
                    </span>

                    <div className="text-xl font-bold text-slate-900 dark:text-[#F4F1EA] mb-2 leading-relaxed">
                      {isCardFlipped ? card.back : card.front}
                    </div>

                    {!isCardFlipped && card.hint && (
                      <div className="text-xs text-slate-500 dark:text-[#848077] mt-3 font-medium">
                        Подсказка: {card.hint}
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
                      Повторить позже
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
                      Знаю уверенно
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
                      ← Назад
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
                      Далее →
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

            {/* Full-Screen Presenter Mode */}
            {isFullscreenMode && generatedResult.slides[currentSlideIndex] && (
              <div className="fixed inset-0 z-50 bg-slate-50/98 backdrop-blur-lg flex flex-col justify-between p-4 sm:p-6">
                {/* Progress Bar */}
                <div className="fixed top-0 left-0 right-0 h-1 bg-slate-200">
                  <div
                    className="h-full bg-blue-600 transition-all duration-300"
                    style={{
                      width: `${((currentSlideIndex + 1) / Math.max(generatedResult.slides.length, 1)) * 100}%`,
                    }}
                  />
                </div>

                {/* Presenter Top Controls */}
                <div className="flex items-center justify-between gap-4 text-xs text-slate-700 max-w-6xl w-full mx-auto pt-1">
                  <div className="font-bold text-slate-900 truncate">
                    {generatedResult.title || topicInput}
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => setShowFullscreenNotes((prev) => !prev)}
                      className={`px-3 py-1.5 rounded-lg border text-xs font-bold flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
                        showFullscreenNotes
                          ? 'bg-blue-600 text-white border-blue-600'
                          : 'bg-white text-slate-700 border-slate-200 hover:text-slate-900'
                      }`}
                    >
                      <ScrollText className="w-3.5 h-3.5" />
                      <span>Заметки [N]</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setIsFullscreenMode(false)}
                      className="px-3 py-1.5 rounded-lg bg-white hover:bg-slate-100 text-slate-900 border border-slate-200 text-xs font-bold flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                    >
                      <Minimize2 className="w-3.5 h-3.5" />
                      <span>Выход [Esc]</span>
                    </button>
                  </div>
                </div>

                {/* Centered Slide Stage */}
                <div className="flex-1 flex items-center justify-center overflow-y-auto py-4">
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
                </div>

                {/* Optional Teleprompter Notes Drawer */}
                {showFullscreenNotes && (
                  <div className="max-w-4xl w-full mx-auto mb-3 p-4 rounded-2xl bg-white border border-slate-200 shadow-lg text-xs sm:text-sm text-slate-700 leading-relaxed flex items-start justify-between gap-4">
                    <div>
                      <span className="font-bold text-blue-600 block mb-1">Заметки спикера:</span>
                      <p>{generatedResult.slides[currentSlideIndex].speakerNotes || 'Для этого слайда нет заметок.'}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setShowFullscreenNotes(false)}
                      className="p-1 text-slate-400 hover:text-slate-900 cursor-pointer"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                )}

                {/* Presenter Bottom Nav */}
                <div className="flex items-center justify-between max-w-6xl w-full mx-auto text-xs text-slate-500">
                  <div className="hidden sm:block">
                    Стрелки ← / → или Пробел для переключения · N — заметки · Esc — выход
                  </div>
                  <div className="flex items-center gap-3 ml-auto">
                    <button
                      type="button"
                      onClick={() => setCurrentSlideIndex(Math.max(0, currentSlideIndex - 1))}
                      disabled={currentSlideIndex === 0}
                      className="px-4 py-2 rounded-xl bg-white hover:bg-slate-100 disabled:opacity-30 text-slate-800 font-bold flex items-center gap-1.5 cursor-pointer border border-slate-200"
                    >
                      <ChevronLeft className="w-4 h-4" /> Назад
                    </button>
                    <span className="font-mono font-bold text-slate-900 tabular-nums">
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
                      Вперёд <ChevronRight className="w-4 h-4" />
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
