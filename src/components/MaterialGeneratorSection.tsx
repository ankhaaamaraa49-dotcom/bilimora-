import React, { useState } from 'react';
import { 
  Sparkles, Presentation, BookOpen, FileText, CheckCircle2, 
  Layers, Lightbulb, ChevronLeft, ChevronRight, Copy, Check, 
  RefreshCw, Download, Edit3, Image as ImageIcon, Plus, Trash2, 
  Printer, ArrowLeft, ArrowRight
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import type { MaterialFormat, TemplateId, ThemeConfig, UserPlan } from '../types.ts';
import { SlidesGenerator } from './slides/SlidesGenerator.tsx';
import { ImageSearchModal } from './slides/ImageSearchModal.tsx';
import { SlideEditModal } from './slides/SlideEditModal.tsx';
import { ScientificMarkdown } from './ScientificMarkdown.tsx';
import PptxGenJS from 'pptxgenjs';
import { generatePresentonHtmlBundle } from '../utils/presentonHtmlExport.ts';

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

interface MaterialGeneratorSectionProps {
  onOpenSchoolPresentations?: () => void;
  userPlan?: UserPlan;
  requestsRemaining?: number;
  maxRequests?: number;
  onConsumeRequest?: () => boolean;
  onOpenPricing?: () => void;
  presetTopic?: string | null;
}

export const MaterialGeneratorSection: React.FC<MaterialGeneratorSectionProps> = ({
  onOpenSchoolPresentations,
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

  // Flashcards state
  const [currentCardIndex, setCurrentCardIndex] = useState(0);
  const [isCardFlipped, setIsCardFlipped] = useState(false);

  const [copied, setCopied] = useState(false);
  const [isExportingPptx, setIsExportingPptx] = useState(false);

  // Modals & slide management state
  const [isImageModalOpen, setIsImageModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [isRegeneratingSlide, setIsRegeneratingSlide] = useState(false);
  const [currentStylePreset, setCurrentStylePreset] = useState('Академический');
  const [apiError, setApiError] = useState<string | null>(null);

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
    try {
      const currentSlide = generatedResult.slides[currentSlideIndex];
      const res = await fetch('/api/regenerate-slide', {
        method: 'POST',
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
      if (!res.ok) throw new Error('Ошибка обновления слайда');
      const data = await res.json();
      if (data.slide) {
        const newSlides = [...generatedResult.slides];
        newSlides[currentSlideIndex] = {
          ...data.slide,
          slideNumber: currentSlideIndex + 1,
        };
        setGeneratedResult({ ...generatedResult, slides: newSlides });
      }
    } catch (err) {
      console.error('Slide regeneration failed:', err);
    } finally {
      setIsRegeneratingSlide(false);
    }
  };

  const handleAddSlide = () => {
    if (!generatedResult || !generatedResult.slides) return;
    const newSlideNum = generatedResult.slides.length + 1;
    const newSlide = {
      slideNumber: newSlideNum,
      layout: 'hero-split',
      title: `Новый слайд ${newSlideNum}`,
      subtitle: 'Дополнительный раздел презентации',
      bulletPoints: ['Первый ключевой тезис раздела', 'Второй важный аспект темы', 'Практический вывод и значение'],
      highlightFact: 'Ключевая мысль или метрика темы',
      speakerNotes: 'Заметки для доклада спикера по данному слайду.',
      imageUrl: 'https://images.unsplash.com/photo-1451187580459-43490279c0fa?auto=format&fit=crop&w=1200&q=80',
      imageSource: 'Curated HD',
      imageAuthor: 'NASA',
    };
    const updatedSlides = [...generatedResult.slides, newSlide];
    setGeneratedResult({ ...generatedResult, slides: updatedSlides });
    setCurrentSlideIndex(updatedSlides.length - 1);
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
    window.print();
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
        res = await fetch(`/api/proxy-image?url=${encodeURIComponent(url)}`);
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
  }) => {
    if (onConsumeRequest) {
      const allowed = onConsumeRequest();
      if (!allowed) {
        if (onOpenPricing) onOpenPricing();
        return;
      }
    }

    setIsGenerating(true);
    setApiError(null);
    setGeneratedResult(null);
    setCurrentSlideIndex(0);
    setSelectedTemplate(options.template);

    try {
      const res = await fetch('/api/generate-material', {
        method: 'POST',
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
        if (res.status === 429 || errJson?.error === 'AI_QUOTA_EXCEEDED') {
          setApiError(errJson?.message || 'Лимит ИИ временно исчерпан. Пожалуйста, подождите или проверьте квоту аккаунта.');
          return;
        }
        if (res.status === 503 || errJson?.error === 'AI_TEMPORARILY_UNAVAILABLE') {
          setApiError(errJson?.message || 'ИИ временно перегружен. Повторите генерацию через несколько секунд.');
          return;
        }
        throw new Error(errJson?.message || 'Ошибка генерации презентации');
      }

      const data = await res.json();
      setGeneratedResult(data.material);
    } catch (err: any) {
      console.warn('Presentation gen caught:', err.message);
      setGeneratedResult({
        title: `Презентация: ${topic}`,
        topic,
        slides: Array.from({ length: options.slidesCount }).map((_, i) => ({
          slideNumber: i + 1,
          layout: i === 0 ? 'hero-split' : i % 2 === 0 ? 'bento-grid' : 'stat-highlight',
          title: i === 0 ? topic : `Слайд ${i + 1}: ${topic}`,
          subtitle: options.stylePreset,
          bulletPoints: ['Фундаментальные тезисы и концепция', 'Анализ факторов и ключевые данные', 'Выводы и практическое значение'],
          highlightFact: 'Важнейший ключевой показатель темы',
          speakerNotes: 'Доклад спикера по данному слайду.',
          imageUrl: 'https://images.unsplash.com/photo-1524654458049-e36be0b40fa9?auto=format&fit=crop&w=1200&q=80',
        })),
      });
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

    try {
      const res = await fetch('/api/generate-material', {
        method: 'POST',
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
        if (res.status === 429 || errJson?.error === 'AI_QUOTA_EXCEEDED') {
          setApiError(errJson?.message || 'Лимит ИИ временно исчерпан. Пожалуйста, подождите или проверьте квоту аккаунта.');
          return;
        }
        if (res.status === 503 || errJson?.error === 'AI_TEMPORARILY_UNAVAILABLE') {
          setApiError(errJson?.message || 'ИИ временно перегружен. Повторите попытку через несколько секунд.');
          return;
        }
        throw new Error(errJson?.message || 'Ошибка сервера при генерации');
      }

      const data = await res.json();
      setGeneratedResult(data.material);
    } catch (err: any) {
      console.warn('Generate material caught:', err.message);
      // Fallback
      setGeneratedResult({
        title: `Материал: ${topic}`,
        topic,
        slides: [
          {
            slideNumber: 1,
            title: topic,
            subtitle: 'Обзор ключевых фактов и открытий',
            bulletPoints: ['Предпосылки и исторический контекст', 'Ключевые авторы и открытия', 'Влияние на человечество'],
            highlightFact: 'Прорыв, изменивший ход цивилизации',
            speakerNotes: 'Введение в тему и ключевые тезисы для презентации.',
          },
        ],
      });
    } finally {
      setIsGenerating(false);
    }
  };

  const handleCopyText = () => {
    if (!generatedResult) return;
    const str = typeof generatedResult === 'string'
      ? generatedResult
      : JSON.stringify(generatedResult, null, 2);
    navigator.clipboard.writeText(str);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDownloadPptx = async () => {
    if (!generatedResult || !generatedResult.slides || isExportingPptx) return;
    setIsExportingPptx(true);

    try {
      const pptx = new PptxGenJS();
      pptx.layout = 'LAYOUT_16x9';

      const theme = THEMES[selectedTemplate];

      for (const slideData of generatedResult.slides) {
        const slide = pptx.addSlide();
        slide.background = { color: theme.bg };

        // Pre-fetch image to base64 so pptxgenjs never triggers raw cross-origin xhr.onerror
        let base64Data: string | null = null;
        if (slideData.imageUrl) {
          base64Data = await fetchImageAsBase64(slideData.imageUrl);
        }

        const hasImage = Boolean(base64Data);
        const textWidth = hasImage ? '55%' : '85%';

        // Title
        slide.addText(slideData.title || 'Слайд', {
          x: 0.8,
          y: 0.5,
          w: textWidth,
          h: 1.0,
          fontSize: 32,
          bold: true,
          color: theme.title,
        });

        // Subtitle
        if (slideData.subtitle) {
          slide.addText(slideData.subtitle, {
            x: 0.8,
            y: 1.5,
            w: textWidth,
            h: 0.5,
            fontSize: 16,
            color: theme.subtitle,
          });
        }

        // Bullet points
        if (slideData.bulletPoints && slideData.bulletPoints.length > 0) {
          const items = slideData.bulletPoints.map((bp: string) => ({
            text: bp,
            options: { bullet: { type: 'bullet', color: theme.accent }, fontSize: 14, color: theme.text, breakLine: true, spaceAfter: 12 },
          }));
          slide.addText(items, {
            x: 0.8,
            y: 2.2,
            w: textWidth,
            h: 3.5,
          });
        }

        // Highlight fact
        if (slideData.highlightFact) {
          slide.addText(`💡 ${slideData.highlightFact}`, {
            x: 0.8,
            y: 5.5,
            w: textWidth,
            h: 0.6,
            fontSize: 12,
            color: theme.accent,
            bold: true,
          });
        }

        // Embed base64 image directly: ZERO XHR, ZERO CORS ERRORS
        if (base64Data) {
          try {
            slide.addImage({ data: base64Data, x: 7.0, y: 1.2, w: 5.5, h: 3.8 });
          } catch (imgErr) {
            console.warn('Could not embed slide image in PPTX:', imgErr);
          }
        }

        // Speaker notes
        if (slideData.speakerNotes) {
          slide.notes = slideData.speakerNotes;
        }
      }

      const fileName = `${(generatedResult.title || 'Bilimora_Presentation').replace(/[^a-zA-Zа-яА-Я0-9]/g, '_')}.pptx`;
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
    const htmlContent = generatePresentonHtmlBundle(generatedResult, theme);
    const blob = new Blob([htmlContent], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${(generatedResult.title || 'Presenton_Presentation').replace(/[^a-zA-Zа-яА-Я0-9]/g, '_')}_Interactive.html`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <section id="generator" className="py-20 border-t border-slate-800 bg-slate-900/40 relative">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="text-center max-w-3xl mx-auto mb-10">
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-slate-900 border border-indigo-500/40 text-xs font-bold text-amber-300 mb-3 shadow-lg shadow-indigo-950/50">
            <Sparkles className="w-4 h-4 text-amber-400" />
            <span className="bg-gradient-to-r from-amber-300 via-indigo-200 to-violet-300 bg-clip-text text-transparent font-black">
              Умная академическая вёрстка • Интерактивный дизайн
            </span>
          </div>
          <h2 className="text-3xl sm:text-4xl font-extrabold text-white tracking-tight">
            Генератор
          </h2>
          <p className="mt-2 text-xl font-bold text-slate-200">
            Учебные материалы
          </p>
          <p className="mt-1 text-sm text-slate-400 mb-6">
            Выберите формат: интерактивные презентации, структурированные уроки, конспекты, проверочные тесты и карточки.
          </p>

          {/* Quick Action Button for School Presentations */}
          {onOpenSchoolPresentations && (
            <div className="flex flex-wrap items-center justify-center gap-3">
              <button
                onClick={onOpenSchoolPresentations}
                className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-500 hover:to-violet-500 text-white text-xs font-bold transition-all shadow-lg shadow-indigo-600/30 flex items-center gap-2 cursor-pointer"
              >
                <BookOpen className="w-4 h-4 text-indigo-200" />
                <span>Школьные презентации и темы</span>
              </button>
            </div>
          )}

          {/* Real AI Quota / Temporary error banner */}
          {apiError && (
            <div className="mt-4 p-4 rounded-2xl bg-amber-500/10 border border-amber-500/40 text-amber-200 text-xs flex items-center justify-between text-left max-w-xl mx-auto shadow-lg shadow-amber-950/30">
              <div className="flex items-center gap-3">
                <span className="text-lg">⚠️</span>
                <span>{apiError}</span>
              </div>
              <button
                onClick={() => setApiError(null)}
                className="text-amber-400 hover:text-white px-2 py-1 text-xs cursor-pointer"
              >
                ✕
              </button>
            </div>
          )}
        </div>

        {/* Template Archetype Selector */}
        <div className="mb-8 max-w-4xl mx-auto">
          <div className="flex items-center justify-between mb-3 px-1">
            <span className="text-xs font-black uppercase tracking-wider text-amber-400 flex items-center gap-1.5">
              <span>✨</span>
              <span>Фирменные стили оформления презентаций</span>
            </span>
            <span className="text-[11px] text-slate-400 font-medium">
              Активный: <strong className="text-white">{THEMES[selectedTemplate]?.name}</strong>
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
                  onClick={() => setSelectedTemplate(tid)}
                  className={`p-3 rounded-2xl text-left transition-all border flex flex-col justify-between cursor-pointer relative overflow-hidden group ${
                    isSelected
                      ? 'bg-indigo-950/80 border-indigo-400 shadow-xl shadow-indigo-950/80 scale-[1.02] ring-2 ring-indigo-500/50'
                      : 'bg-slate-900/90 border-slate-800 hover:border-slate-700 hover:bg-slate-850'
                  }`}
                >
                  <div className="flex items-center justify-between mb-2">
                    {/* Palette chips */}
                    <div className="flex items-center -space-x-1">
                      <span className="w-3.5 h-3.5 rounded-full border border-slate-900 shadow-xs" style={{ backgroundColor: `#${th.bg}` }} />
                      <span className="w-3.5 h-3.5 rounded-full border border-slate-900 shadow-xs" style={{ backgroundColor: `#${th.title}` }} />
                      <span className="w-3.5 h-3.5 rounded-full border border-slate-900 shadow-xs" style={{ backgroundColor: `#${th.accent}` }} />
                    </div>
                    {isSelected && (
                      <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                    )}
                  </div>

                  <div>
                    <h5 className="text-xs font-extrabold text-white leading-tight mb-1">
                      {th.name.replace(/^[^\s]+\s/, '')}
                    </h5>
                    <p className="text-[9px] text-slate-400 line-clamp-2 leading-tight">
                      {th.styleDescription || 'Шаблон презентации'}
                    </p>
                  </div>

                  {isSelected && (
                    <div className="mt-2 pt-1 border-t border-indigo-500/30 flex items-center justify-between text-[9px] font-bold text-indigo-300">
                      <span>✓ Выбран</span>
                      <span className="text-[8px] uppercase tracking-wider text-amber-300 font-mono">16:9</span>
                    </div>
                  )}
                </button>
              );
            })}
          </div>

          {/* Presenton Signature Styles Collection */}
          <div className="mb-3">
            <div className="flex items-center gap-1.5 mb-2 px-1">
              <span className="text-[10px] font-black uppercase tracking-wider text-indigo-300 flex items-center gap-1">
                <Sparkles className="w-3 h-3 text-amber-400" />
                <span>Фирменная коллекция стилей Presenton AI:</span>
              </span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
              {(['theme-nova', 'theme-momentum', 'theme-verdant', 'theme-dynamic', 'theme-pulse', 'theme-executive'] as TemplateId[]).map((tid) => {
                const th = THEMES[tid];
                const isSelected = selectedTemplate === tid;
                return (
                  <button
                    key={tid}
                    onClick={() => setSelectedTemplate(tid)}
                    className={`p-3 rounded-2xl text-left transition-all border flex flex-col justify-between cursor-pointer relative overflow-hidden group ${
                      isSelected
                        ? 'bg-blue-950/90 border-blue-400 shadow-xl shadow-blue-950/80 scale-[1.02] ring-2 ring-blue-500/50'
                        : 'bg-slate-900/90 border-slate-800 hover:border-slate-700 hover:bg-slate-850'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-2">
                      <div className="flex items-center -space-x-1">
                        <span className="w-3.5 h-3.5 rounded-full border border-slate-900 shadow-xs" style={{ backgroundColor: `#${th.bg}` }} />
                        <span className="w-3.5 h-3.5 rounded-full border border-slate-900 shadow-xs" style={{ backgroundColor: `#${th.title}` }} />
                        <span className="w-3.5 h-3.5 rounded-full border border-slate-900 shadow-xs" style={{ backgroundColor: `#${th.accent}` }} />
                      </div>
                      {isSelected && (
                        <span className="w-2 h-2 rounded-full bg-cyan-400 animate-pulse" />
                      )}
                    </div>

                    <div>
                      <h5 className="text-xs font-extrabold text-white leading-tight mb-1">
                        {th.name.replace(/^[^\s]+\s/, '')}
                      </h5>
                      <p className="text-[9px] text-slate-400 line-clamp-2 leading-tight">
                        {th.styleDescription || 'Шаблон Presenton'}
                      </p>
                    </div>

                    {isSelected && (
                      <div className="mt-2 pt-1 border-t border-blue-500/30 flex items-center justify-between text-[9px] font-bold text-blue-300">
                        <span>✓ Выбран</span>
                        <span className="text-[8px] uppercase tracking-wider text-cyan-300 font-mono">Presenton</span>
                      </div>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Other classic templates pill buttons */}
          <div className="flex flex-wrap items-center justify-center gap-1.5 pt-1">
            <span className="text-[10px] text-slate-500 font-bold mr-1">Классика:</span>
            {(['business-graphic', 'bento-ui', 'black-fold', 'premium-research', 'monochrome', 'architectural'] as TemplateId[]).map((tid) => (
              <button
                key={tid}
                onClick={() => setSelectedTemplate(tid)}
                className={`px-2.5 py-1 rounded-lg text-[10px] font-bold transition-all border cursor-pointer ${
                  selectedTemplate === tid
                    ? 'bg-blue-600 text-white border-blue-400 shadow-xs'
                    : 'bg-slate-900/60 text-slate-400 border-slate-800 hover:text-slate-200'
                }`}
              >
                {THEMES[tid].name}
              </button>
            ))}
          </div>
        </div>

        {/* Format Selector Pills */}
        <div className="flex flex-wrap items-center justify-center gap-2 sm:gap-3 mb-6">
          {(Object.keys(FORMAT_CONFIG) as MaterialFormat[]).map((fmt) => {
            const config = FORMAT_CONFIG[fmt];
            const Icon = config.icon;
            const isSelected = selectedFormat === fmt;

            return (
              <button
                key={fmt}
                onClick={() => setSelectedFormat(fmt)}
                className={`px-4 py-2.5 rounded-2xl text-xs sm:text-sm font-bold transition-all flex items-center gap-2 cursor-pointer border ${
                  isSelected
                    ? 'bg-gradient-to-r from-indigo-600 to-violet-600 text-white border-indigo-500 shadow-lg shadow-indigo-600/30 scale-[1.03]'
                    : 'bg-slate-900/80 text-slate-300 border-slate-800 hover:bg-slate-850 hover:text-white'
                }`}
              >
                <Icon className="w-4 h-4" />
                <span>{config.label}</span>
              </button>
            );
          })}
        </div>

        {/* Dynamic Hint */}
        <div className="text-center text-xs text-indigo-300 font-semibold mb-6">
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
          <div className="p-3 rounded-2xl bg-slate-900/80 border border-slate-800 flex items-center justify-between text-xs">
            <div className="flex items-center gap-2">
              <span className={`w-2 h-2 rounded-full ${userPlan === 'ultra' ? 'bg-purple-400' : userPlan === 'pro' ? 'bg-amber-400' : 'bg-emerald-400'} animate-pulse`} />
              <span className="font-bold text-white">
                Тариф: {userPlan === 'ultra' ? '👑 ULTRA (1000 зап./день)' : userPlan === 'pro' ? '⭐ PRO (100 зап./день)' : 'Нормальный (15 зап./день)'}
              </span>
              <span className="text-slate-400">•</span>
              <span className="text-slate-300">
                Осталось: <strong className={requestsRemaining > 0 ? 'text-emerald-400' : 'text-rose-400'}>{requestsRemaining} из {maxRequests}</strong>
              </span>
            </div>
            {onOpenPricing && userPlan !== 'ultra' && (
              <button
                type="button"
                onClick={onOpenPricing}
                className="text-[11px] font-extrabold text-amber-400 hover:text-amber-300 cursor-pointer transition-colors"
              >
                {userPlan === 'pro' ? '👑 ULTRA (1000 зап.) →' : '⭐ PRO / ULTRA →'}
              </button>
            )}
          </div>

          {/* Analytics Mode Selector */}
          <div className="flex items-center justify-center gap-2">
            <span className="text-xs text-slate-400 font-medium">Режим аналитики:</span>
            <div className="inline-flex items-center bg-slate-900 p-1 rounded-xl border border-slate-800 text-xs">
              <button
                onClick={() => setAiVersion('ultra-3.8')}
                className={`px-3 py-1 rounded-lg font-bold transition-all cursor-pointer ${
                  aiVersion === 'ultra-3.8' ? 'bg-amber-500 text-slate-950 shadow-xs' : 'text-slate-400 hover:text-white'
                }`}
              >
                Архи 3.8 Ultra
              </button>
              <button
                onClick={() => setAiVersion('pro-3.8')}
                className={`px-3 py-1 rounded-lg font-bold transition-all cursor-pointer ${
                  aiVersion === 'pro-3.8' ? 'bg-indigo-600 text-white shadow-xs' : 'text-slate-400 hover:text-white'
                }`}
              >
                Архи 3.8 Pro
              </button>
              <button
                onClick={() => setAiVersion('academic-3.5')}
                className={`px-3 py-1 rounded-lg font-bold transition-all cursor-pointer ${
                  aiVersion === 'academic-3.5' ? 'bg-slate-700 text-white shadow-xs' : 'text-slate-400 hover:text-white'
                }`}
              >
                Архи 3.5 Academic
              </button>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row gap-2 bg-slate-900/90 p-2.5 rounded-3xl border border-slate-800 shadow-2xl backdrop-blur-md">
            <input
              type="text"
              value={topicInput}
              onChange={(e) => setTopicInput(e.target.value)}
              placeholder="Введите тему материала…"
              className="flex-1 bg-transparent px-4 py-3 text-sm text-white placeholder-slate-500 focus:outline-none"
            />
            <button
              onClick={() => handleGenerate()}
              disabled={isGenerating || !topicInput.trim() || requestsRemaining <= 0}
              className={`px-7 py-3 rounded-2xl font-bold text-sm shadow-xl transition-all flex items-center justify-center gap-2 cursor-pointer ${
                requestsRemaining <= 0
                  ? 'bg-slate-800 text-slate-500 cursor-not-allowed border border-slate-700'
                  : 'bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-500 hover:to-violet-500 text-white shadow-indigo-600/30'
              }`}
            >
              {isGenerating ? (
                <>
                  <RefreshCw className="w-4 h-4 animate-spin" />
                  <span>Создаём…</span>
                </>
              ) : requestsRemaining <= 0 ? (
                <span>Лимит исчерпан</span>
              ) : (
                <>
                  <Sparkles className="w-4 h-4" />
                  <span>Создать</span>
                </>
              )}
            </button>
          </div>

          {/* Preset Prompts */}
          <div className="mt-3.5 flex flex-wrap items-center justify-center gap-2 text-xs">
            <span className="text-slate-500">Примеры:</span>
            {PRESET_TOPICS.map((topic, i) => (
              <button
                key={i}
                onClick={() => handleGenerate(topic)}
                className="px-3 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-slate-400 hover:text-indigo-300 border border-slate-800 text-[11px] transition-colors cursor-pointer"
              >
                {topic}
              </button>
            ))}
          </div>
        </div>
        )}

        {/* Live Interactive Viewer Area */}
        {generatedResult && (
          <div className="max-w-4xl mx-auto mt-12 rounded-3xl bg-slate-950/90 border border-slate-800 shadow-2xl p-6 sm:p-10 animate-fadeIn backdrop-blur-md">
            {/* Top Bar */}
            <div className="flex items-center justify-between pb-4 border-b border-slate-800 mb-6">
              <div>
                <span className="text-xs uppercase font-extrabold tracking-wider text-indigo-400">
                  {FORMAT_CONFIG[selectedFormat].label}
                </span>
                <h3 className="text-xl sm:text-2xl font-black text-white mt-0.5">
                  {generatedResult.title || generatedResult.testTitle || generatedResult.deckTitle || topicInput}
                </h3>
              </div>

              <div className="flex items-center gap-2">
                {selectedFormat === 'presentation' && generatedResult.slides && (
                  <>
                    <button
                      onClick={handlePrintPdf}
                      className="px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-slate-200 hover:text-white transition-all cursor-pointer text-xs flex items-center gap-1.5 border border-slate-700 shadow-sm"
                      title="Распечатать или сохранить в PDF (Ctrl+P)"
                    >
                      <Printer className="w-4 h-4 text-indigo-400" />
                      <span className="hidden sm:inline">Экспорт в PDF</span>
                    </button>
                    <button
                      onClick={handleDownloadPptx}
                      disabled={isExportingPptx}
                      className="px-4 py-2 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 disabled:opacity-50 text-white font-bold transition-all cursor-pointer text-xs flex items-center gap-2 shadow-lg shadow-emerald-600/30"
                      title="Скачать презентацию в PowerPoint (.pptx)"
                    >
                      {isExportingPptx ? (
                        <>
                          <RefreshCw className="w-4 h-4 animate-spin" />
                          <span>Формируем PPTX…</span>
                        </>
                      ) : (
                        <>
                          <Download className="w-4 h-4" />
                          <span>Скачать в PPTX</span>
                        </>
                      )}
                    </button>
                    <button
                      onClick={handleDownloadInteractiveHtml}
                      className="px-3.5 py-2 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white font-bold transition-all cursor-pointer text-xs flex items-center gap-1.5 shadow-lg shadow-blue-600/30"
                      title="Скачать автономный интерактивный веб-файл презентации (Presenton Standalone HTML)"
                    >
                      <Sparkles className="w-4 h-4 text-amber-300" />
                      <span className="hidden sm:inline">Интерактивный HTML</span>
                      <span className="sm:hidden">HTML</span>
                    </button>
                  </>
                )}
                <button
                  onClick={handleCopyText}
                  className="px-3 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-slate-300 hover:text-white transition-colors cursor-pointer text-xs flex items-center gap-1.5 border border-slate-800"
                  title="Скопировать в буфер"
                >
                  {copied ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
                  <span className="hidden sm:inline">Скопировать</span>
                </button>
              </div>
            </div>

            {/* Presentation View */}
            {selectedFormat === 'presentation' && generatedResult.slides && (
              <div>

                {/* Slide Management & Editor Toolbar */}
                <div className="no-print mb-4 flex flex-wrap items-center justify-between gap-2 p-2.5 rounded-2xl bg-slate-900/90 border border-slate-800 text-xs shadow-md">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      onClick={() => setIsEditModalOpen(true)}
                      className="px-3 py-1.5 rounded-xl bg-indigo-600/20 hover:bg-indigo-600/30 text-indigo-300 border border-indigo-500/30 font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
                      title="Редактировать тексты, тезисы и макет этого слайда"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                      <span>Редактировать текст</span>
                    </button>

                    <button
                      onClick={() => setIsImageModalOpen(true)}
                      className="px-3 py-1.5 rounded-xl bg-violet-600/20 hover:bg-violet-600/30 text-violet-300 border border-violet-500/30 font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
                      title="Поиск реальных фотографий в Wikimedia Commons и Unsplash"
                    >
                      <ImageIcon className="w-3.5 h-3.5" />
                      <span>Подобрать фото</span>
                    </button>

                    <button
                      onClick={handleRegenerateCurrentSlide}
                      disabled={isRegeneratingSlide}
                      className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-750 disabled:opacity-50 text-slate-300 hover:text-white font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
                      title="Обновить тезисы и структуру текущего слайда"
                    >
                      <RefreshCw className={`w-3.5 h-3.5 ${isRegeneratingSlide ? 'animate-spin text-amber-400' : ''}`} />
                      <span>{isRegeneratingSlide ? 'Обновляем…' : 'Обновить слайд'}</span>
                    </button>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <button
                      onClick={() => handleMoveSlide('left')}
                      disabled={currentSlideIndex === 0}
                      className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-750 disabled:opacity-30 text-slate-300 cursor-pointer"
                      title="Переместить слайд левее"
                    >
                      <ArrowLeft className="w-3.5 h-3.5" />
                    </button>

                    <button
                      onClick={() => handleMoveSlide('right')}
                      disabled={currentSlideIndex === generatedResult.slides.length - 1}
                      className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-750 disabled:opacity-30 text-slate-300 cursor-pointer"
                      title="Переместить слайд правее"
                    >
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>

                    <button
                      onClick={handleAddSlide}
                      className="px-2.5 py-1.5 rounded-xl bg-emerald-600/20 hover:bg-emerald-600/30 text-emerald-300 border border-emerald-500/30 font-bold flex items-center gap-1 cursor-pointer"
                      title="Добавить новый слайд"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span className="hidden sm:inline">Слайд</span>
                    </button>

                    {generatedResult.slides.length > 1 && (
                      <button
                        onClick={() => handleDeleteSlide(currentSlideIndex)}
                        className="p-1.5 rounded-lg bg-slate-850 hover:bg-rose-600/20 text-slate-400 hover:text-rose-400 cursor-pointer"
                        title="Удалить этот слайд"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>

                <AnimatePresence mode="wait">
                  {(() => {
                    const currentSlide = generatedResult.slides[currentSlideIndex] || generatedResult.slides[0];
                    const activeTheme = THEMES[selectedTemplate] || THEMES['theme-dark'];
                    const isDarkTheme = activeTheme.isDark;
                    const layoutType = currentSlide.layout || (currentSlideIndex === 0 ? 'hero-split' : currentSlideIndex % 2 === 0 ? 'bento-grid' : 'stat-highlight');

                    return (
                      <motion.div 
                        key={currentSlideIndex}
                        initial={{ opacity: 0, scale: 0.96, y: 16 }}
                        animate={{ opacity: 1, scale: 1, y: 0 }}
                        exit={{ opacity: 0, scale: 1.04, y: -16 }}
                        transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
                        style={{
                          backgroundColor: `#${activeTheme.bg}`,
                          borderColor: isDarkTheme ? 'rgba(255,255,255,0.12)' : 'rgba(0,0,0,0.08)',
                          color: `#${activeTheme.text}`,
                        }}
                        className="print-page relative rounded-3xl border p-6 sm:p-10 min-h-[460px] flex flex-col justify-between shadow-2xl transition-colors duration-300"
                      >
                        <div>
                          {/* Slide Archetype Header */}
                          <div className="flex flex-wrap items-center justify-between text-xs font-bold mb-4 uppercase tracking-wider gap-2">
                            <span style={{ color: `#${activeTheme.accent}` }}>
                              Слайд {currentSlide.slideNumber} из {generatedResult.slides.length} • {layoutType === 'bento-grid' ? '🍱 Bento Сетка' : layoutType === 'stat-highlight' ? '📊 Главный Факт' : '🖼️ Hero-Split'}
                            </span>
                            <div className="flex items-center gap-1.5">
                              <span 
                                style={{
                                  backgroundColor: isDarkTheme ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.05)',
                                  borderColor: `#${activeTheme.accent}40`,
                                  color: `#${activeTheme.title}`,
                                }}
                                className="border px-2.5 py-0.5 rounded-lg text-[10px] font-extrabold flex items-center gap-1"
                              >
                                <span>{activeTheme.name}</span>
                              </span>
                              <span className="bg-indigo-500/20 text-indigo-300 border border-indigo-500/30 px-2 py-0.5 rounded-lg text-[9px] font-bold">
                                16:9 HD • Реальные фото
                              </span>
                            </div>
                          </div>

                          {/* Slide Content by Layout */}
                          {layoutType === 'bento-grid' ? (
                            /* Bento Grid Layout (Modular Architecture) */
                            <div className="space-y-4">
                              <div className="space-y-1.5">
                                <h4 
                                  style={{ color: `#${activeTheme.title}` }}
                                  className="text-2xl sm:text-3xl font-black leading-tight"
                                >
                                  {currentSlide.title}
                                </h4>
                                {currentSlide.subtitle && (
                                  <p 
                                    style={{ color: `#${activeTheme.subtitle}` }}
                                    className="text-sm sm:text-base font-medium"
                                  >
                                    {currentSlide.subtitle}
                                  </p>
                                )}
                              </div>

                              <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch pt-2">
                                {/* Bento Bullet Tiles */}
                                <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-3">
                                  {currentSlide.bulletPoints?.map((bp: string, i: number) => (
                                    <div 
                                      key={i}
                                      style={{
                                        backgroundColor: isDarkTheme ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.02)',
                                        borderColor: isDarkTheme ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.06)',
                                      }}
                                      className="p-4 rounded-2xl border flex flex-col justify-between shadow-xs"
                                    >
                                      <div className="flex items-center gap-2 mb-2">
                                        <span 
                                          style={{ backgroundColor: `#${activeTheme.accent}` }}
                                          className="w-2 h-2 rounded-full shrink-0" 
                                        />
                                        <span className="text-[10px] font-mono uppercase tracking-wider text-slate-400">
                                          Пункт 0{i + 1}
                                        </span>
                                      </div>
                                      <div 
                                        style={{ color: `#${activeTheme.text}` }}
                                        className="text-xs sm:text-sm font-medium leading-relaxed"
                                      >
                                        <ScientificMarkdown content={bp} inlineOnly />
                                      </div>
                                    </div>
                                  ))}
                                  {currentSlide.highlightFact && (
                                    <div 
                                      style={{
                                        backgroundColor: isDarkTheme ? 'rgba(245,158,11,0.08)' : 'rgba(245,158,11,0.05)',
                                        borderColor: `#${activeTheme.accent}50`,
                                        color: `#${activeTheme.title}`,
                                      }}
                                      className="sm:col-span-2 p-3.5 rounded-2xl border text-xs font-semibold flex items-start gap-2.5"
                                    >
                                      <Sparkles style={{ color: `#${activeTheme.accent}` }} className="w-4 h-4 shrink-0 mt-0.5" />
                                      <div className="leading-snug">
                                        <ScientificMarkdown content={currentSlide.highlightFact} inlineOnly />
                                      </div>
                                    </div>
                                  )}
                                </div>

                                {/* Bento Photo Card */}
                                {currentSlide.imageUrl && (
                                  <div className="lg:col-span-5 relative group rounded-2xl overflow-hidden border shadow-lg h-56 sm:h-auto min-h-[220px]" style={{ borderColor: isDarkTheme ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.08)' }}>
                                    <img 
                                      src={currentSlide.imageUrl} 
                                      alt={currentSlide.title} 
                                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                                      onError={(e) => {
                                        const target = e.currentTarget;
                                        const proxy = currentSlide.imageProxyUrl || (currentSlide.imageUrl ? `/api/proxy-image?url=${encodeURIComponent(currentSlide.imageUrl)}` : '');
                                        const thumb = currentSlide.imageThumbnailUrl || currentSlide.thumbnailUrl;
                                        const backup = currentSlide.backupUrls?.[0];

                                        if (proxy && !target.src.includes('/api/proxy-image')) {
                                          target.src = proxy;
                                        } else if (thumb && target.src !== thumb) {
                                          target.src = thumb;
                                        } else if (backup && target.src !== backup) {
                                          target.src = backup;
                                        } else {
                                          target.src = 'https://images.unsplash.com/photo-1451187580459-43490279c0fa?auto=format&fit=crop&w=1200&q=80';
                                        }
                                      }}
                                    />
                                    {/* Action button overlay */}
                                    <button
                                      onClick={() => setIsImageModalOpen(true)}
                                      className="absolute top-2.5 right-2.5 px-2.5 py-1 rounded-lg bg-slate-950/80 hover:bg-indigo-600 text-[10px] font-bold text-white border border-slate-700/60 backdrop-blur-xs flex items-center gap-1.5 transition-colors cursor-pointer shadow-md"
                                      title="Подобрать другое фото для этого слайда"
                                    >
                                      <ImageIcon className="w-3 h-3" />
                                      <span>Сменить фото</span>
                                    </button>

                                    {/* Attribution footer */}
                                    <div className="absolute bottom-2 left-2 right-2 px-2.5 py-1 rounded-lg bg-slate-950/85 backdrop-blur-xs text-[9px] text-slate-300 border border-slate-700/60 flex items-center justify-between">
                                      <span className="truncate max-w-[70%]">
                                        📷 {currentSlide.imageAuthor || currentSlide.imageSource || 'Фотоархив'}
                                      </span>
                                      <span className="text-[8px] font-bold text-indigo-400 uppercase tracking-wider">
                                        {currentSlide.imageSource || 'Wikimedia'}
                                      </span>
                                    </div>
                                  </div>
                                )}
                              </div>
                            </div>
                          ) : (
                            /* Hero-Split & Standard Layout */
                            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
                              <motion.div 
                                initial={{ opacity: 0, x: -15 }}
                                animate={{ opacity: 1, x: 0 }}
                                transition={{ duration: 0.4, delay: 0.1 }}
                                className="lg:col-span-7 space-y-4"
                              >
                                <h4 
                                  style={{ color: `#${activeTheme.title}` }}
                                  className="text-2xl sm:text-3xl font-black leading-tight"
                                >
                                  {currentSlide.title}
                                </h4>
                                {currentSlide.subtitle && (
                                  <p 
                                    style={{ color: `#${activeTheme.subtitle}` }}
                                    className="text-base font-medium"
                                  >
                                    {currentSlide.subtitle}
                                  </p>
                                )}

                                <ul className="space-y-3 text-sm sm:text-base">
                                  {currentSlide.bulletPoints?.map((bp: string, i: number) => (
                                    <motion.li 
                                      key={i} 
                                      initial={{ opacity: 0, x: -10 }}
                                      animate={{ opacity: 1, x: 0 }}
                                      transition={{ duration: 0.3, delay: 0.15 + i * 0.08 }}
                                      className="flex items-start gap-3"
                                    >
                                      <span 
                                        style={{ backgroundColor: `#${activeTheme.accent}` }}
                                        className="w-2 h-2 rounded-full mt-2 shrink-0 shadow-xs" 
                                      />
                                      <div style={{ color: `#${activeTheme.text}` }} className="leading-relaxed font-normal">
                                        <ScientificMarkdown content={bp} inlineOnly />
                                      </div>
                                    </motion.li>
                                  ))}
                                </ul>

                                {currentSlide.highlightFact && (
                                  <motion.div 
                                    initial={{ opacity: 0, y: 10 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    transition={{ duration: 0.4, delay: 0.3 }}
                                    style={{
                                      backgroundColor: isDarkTheme ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.03)',
                                      borderColor: `#${activeTheme.accent}50`,
                                      color: `#${activeTheme.title}`,
                                    }}
                                    className="p-4 rounded-2xl border text-sm font-semibold flex items-start gap-3"
                                  >
                                    <Sparkles style={{ color: `#${activeTheme.accent}` }} className="w-5 h-5 shrink-0 mt-0.5" />
                                    <div>
                                      <ScientificMarkdown content={currentSlide.highlightFact} inlineOnly />
                                    </div>
                                  </motion.div>
                                )}
                              </motion.div>

                              {currentSlide.imageUrl && (
                                <motion.div 
                                  initial={{ opacity: 0, scale: 0.9, x: 15 }}
                                  animate={{ opacity: 1, scale: 1, x: 0 }}
                                  transition={{ duration: 0.5, delay: 0.2 }}
                                  className="lg:col-span-5"
                                >
                                  <div 
                                    style={{ borderColor: isDarkTheme ? 'rgba(255,255,255,0.12)' : 'rgba(0,0,0,0.08)' }}
                                    className="relative group rounded-2xl overflow-hidden border shadow-xl"
                                  >
                                    <img 
                                      src={currentSlide.imageUrl} 
                                      alt={currentSlide.title} 
                                      className="w-full h-56 sm:h-72 object-cover group-hover:scale-105 transition-transform duration-500"
                                      onError={(e) => {
                                        const target = e.currentTarget;
                                        const proxy = currentSlide.imageProxyUrl || (currentSlide.imageUrl ? `/api/proxy-image?url=${encodeURIComponent(currentSlide.imageUrl)}` : '');
                                        const thumb = currentSlide.imageThumbnailUrl || currentSlide.thumbnailUrl;
                                        const backup = currentSlide.backupUrls?.[0];

                                        if (proxy && !target.src.includes('/api/proxy-image')) {
                                          target.src = proxy;
                                        } else if (thumb && target.src !== thumb) {
                                          target.src = thumb;
                                        } else if (backup && target.src !== backup) {
                                          target.src = backup;
                                        } else {
                                          target.src = 'https://images.unsplash.com/photo-1451187580459-43490279c0fa?auto=format&fit=crop&w=1200&q=80';
                                        }
                                      }}
                                    />
                                    {/* Action button overlay */}
                                    <button
                                      onClick={() => setIsImageModalOpen(true)}
                                      className="absolute top-2.5 right-2.5 px-2.5 py-1 rounded-lg bg-slate-950/80 hover:bg-indigo-600 text-[10px] font-bold text-white border border-slate-700/60 backdrop-blur-xs flex items-center gap-1.5 transition-colors cursor-pointer shadow-md"
                                      title="Подобрать другое фото для этого слайда"
                                    >
                                      <ImageIcon className="w-3 h-3" />
                                      <span>Сменить фото</span>
                                    </button>

                                    {/* Attribution footer */}
                                    <div className="absolute bottom-2 left-2 right-2 px-2.5 py-1 rounded-lg bg-slate-950/85 backdrop-blur-xs text-[9px] text-slate-300 border border-slate-700/60 flex items-center justify-between">
                                      <span className="truncate max-w-[70%]">
                                        📷 {currentSlide.imageAuthor || currentSlide.imageSource || 'Фотоархив'}
                                      </span>
                                      <span className="text-[8px] font-bold text-indigo-400 uppercase tracking-wider">
                                        {currentSlide.imageSource || 'Wikimedia'}
                                      </span>
                                    </div>
                                  </div>
                                </motion.div>
                              )}
                            </div>
                          )}
                        </div>

                        {/* Speaker Notes */}
                        {currentSlide.speakerNotes && (
                          <motion.div 
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            transition={{ duration: 0.4, delay: 0.35 }}
                            style={{
                              borderColor: isDarkTheme ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.06)',
                              color: `#${activeTheme.subtitle}`,
                            }}
                            className="mt-8 pt-4 border-t text-xs italic flex items-start gap-1.5"
                          >
                            <span>🗣️</span>
                            <span><strong>Заметки спикера:</strong> {currentSlide.speakerNotes}</span>
                          </motion.div>
                        )}
                      </motion.div>
                    );
                  })()}
                </AnimatePresence>

                {/* Slides Navigation */}
                <div className="no-print mt-6 flex items-center justify-between">
                  <button
                    onClick={() => setCurrentSlideIndex(Math.max(0, currentSlideIndex - 1))}
                    disabled={currentSlideIndex === 0}
                    className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 disabled:opacity-30 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer border border-slate-800"
                  >
                    <ChevronLeft className="w-4 h-4" /> Назад
                  </button>

                  <div className="flex flex-wrap items-center justify-center gap-1.5 max-w-[60%]">
                    {generatedResult.slides.map((_: any, idx: number) => (
                      <button
                        key={idx}
                        onClick={() => setCurrentSlideIndex(idx)}
                        className={`px-2 py-0.5 rounded-lg text-[10px] font-bold transition-all cursor-pointer ${
                          idx === currentSlideIndex
                            ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/40 scale-110'
                            : 'bg-slate-900 text-slate-400 hover:text-white border border-slate-800'
                        }`}
                      >
                        {idx + 1}
                      </button>
                    ))}
                  </div>

                  <button
                    onClick={() => setCurrentSlideIndex(Math.min(generatedResult.slides.length - 1, currentSlideIndex + 1))}
                    disabled={currentSlideIndex === generatedResult.slides.length - 1}
                    className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-30 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer shadow-md"
                  >
                    Вперед <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            )}

            {/* Test View */}
            {selectedFormat === 'test' && generatedResult.questions && (
              <div className="space-y-6">
                {generatedResult.questions.map((q: any, qIdx: number) => {
                  const selectedOpt = userAnswers[q.id];
                  const hasAnswered = selectedOpt !== undefined;
                  const isCorrect = selectedOpt === q.correctIndex;

                  return (
                    <div key={q.id} className="p-6 rounded-2xl bg-slate-900 border border-slate-800 space-y-3.5 shadow-md">
                      <div className="text-sm sm:text-base font-bold text-white flex items-center gap-2.5">
                        <span className="w-7 h-7 rounded-full bg-indigo-600/30 text-indigo-300 text-xs flex items-center justify-center font-bold">
                          {qIdx + 1}
                        </span>
                        {q.question}
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-2">
                        {q.options.map((opt: string, optIdx: number) => {
                          const isThisSelected = selectedOpt === optIdx;
                          let btnStyle = 'bg-slate-850 hover:bg-slate-800 text-slate-200 border-slate-800';

                          if (hasAnswered) {
                            if (optIdx === q.correctIndex) {
                              btnStyle = 'bg-emerald-600/20 text-emerald-300 border-emerald-500/60 font-bold';
                            } else if (isThisSelected) {
                              btnStyle = 'bg-rose-600/20 text-rose-300 border-rose-500/60 font-bold';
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
                        <div className={`mt-3 p-3.5 rounded-xl text-xs leading-relaxed ${
                          isCorrect ? 'bg-emerald-500/10 text-emerald-300 border border-emerald-500/30' : 'bg-amber-500/10 text-amber-300 border border-amber-500/30'
                        }`}>
                          <div className="font-bold mb-1">
                            {isCorrect ? '🎉 Верно!' : '💡 Пояснение:'}
                          </div>
                          {q.explanation}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}

            {/* Flashcards View */}
            {selectedFormat === 'flashcards' && generatedResult.cards && (
              <div className="max-w-md mx-auto text-center">
                {(() => {
                  const card = generatedResult.cards[currentCardIndex] || generatedResult.cards[0];
                  return (
                    <div>
                      <div
                        onClick={() => setIsCardFlipped(!isCardFlipped)}
                        className="rounded-3xl bg-gradient-to-br from-slate-900 to-indigo-950/50 border border-indigo-500/40 p-10 min-h-[250px] flex flex-col items-center justify-center cursor-pointer shadow-2xl hover:border-indigo-400 transition-all select-none"
                      >
                        <span className="text-[10px] uppercase font-black tracking-widest text-slate-500 mb-3">
                          {isCardFlipped ? 'ОТВЕТ' : 'ВОПРОС'} (Кликните для переворота)
                        </span>

                        <div className="text-xl font-bold text-white mb-2 leading-relaxed">
                          {isCardFlipped ? card.back : card.front}
                        </div>

                        {!isCardFlipped && card.hint && (
                          <div className="text-xs text-indigo-300 mt-3 font-semibold">
                            💡 Подсказка: {card.hint}
                          </div>
                        )}
                      </div>

                      <div className="mt-5 flex items-center justify-between">
                        <button
                          onClick={() => {
                            setCurrentCardIndex(Math.max(0, currentCardIndex - 1));
                            setIsCardFlipped(false);
                          }}
                          disabled={currentCardIndex === 0}
                          className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 disabled:opacity-30 text-xs font-bold text-white border border-slate-800"
                        >
                          Назад
                        </button>
                        <span className="text-xs text-slate-400 font-semibold">
                          {currentCardIndex + 1} / {generatedResult.cards.length}
                        </span>
                        <button
                          onClick={() => {
                            setCurrentCardIndex(Math.min(generatedResult.cards.length - 1, currentCardIndex + 1));
                            setIsCardFlipped(false);
                          }}
                          disabled={currentCardIndex === generatedResult.cards.length - 1}
                          className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-30 text-xs font-bold text-white shadow-md"
                        >
                          Далее
                        </button>
                      </div>
                    </div>
                  );
                })()}
              </div>
            )}

            {/* Generic text/markdown content for Lesson / Summary / Explanation */}
            {generatedResult.content && (
              <div className="prose prose-invert max-w-none text-slate-200 text-sm leading-relaxed p-4 rounded-2xl bg-slate-950/60 border border-slate-800">
                <ScientificMarkdown content={generatedResult.content} />
              </div>
            )}
          </div>
        )}

        {/* Real Image Search Modal & Slide Editor Modal */}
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
              <SlideEditModal
                isOpen={isEditModalOpen}
                onClose={() => setIsEditModalOpen(false)}
                slide={generatedResult.slides[currentSlideIndex]}
                onSave={handleSaveEditedSlide}
              />
            )}
          </>
        )}
      </div>
    </section>
  );
};
