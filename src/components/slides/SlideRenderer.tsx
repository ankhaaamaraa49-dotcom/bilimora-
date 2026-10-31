import React, { useState, useEffect } from 'react';
import { 
  Sparkles, 
  Image as ImageIcon, 
  Film, 
  Play, 
  RefreshCw, 
  ZoomIn, 
  ArrowRight,
  TrendingUp,
  Milestone,
  CheckCircle2,
  SplitSquareVertical,
  Layers,
  Award,
  Compass
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import type { 
  PresentationSlide, 
  ThemeConfig, 
  SlideTransitionType, 
  SlideTransitionConfig,
  PresentationFontFamily,
} from '../../types.ts';
import { getFontConfig } from '../../data/presentationFonts.ts';
import { ScientificMarkdown } from '../ScientificMarkdown.tsx';

interface SlideRendererProps {
  slide: PresentationSlide;
  slideIndex: number;
  totalSlides: number;
  theme: ThemeConfig;
  fontFamily?: PresentationFontFamily;
  globalAnimationsEnabled: boolean;
  onOpenImageModal: () => void;
  onOpenAnimationModal: () => void;
  previewNonce?: number;
}

export const SlideRenderer: React.FC<SlideRendererProps> = ({
  slide,
  slideIndex,
  totalSlides,
  theme,
  fontFamily = 'montserrat',
  globalAnimationsEnabled,
  onOpenImageModal,
  onOpenAnimationModal,
  previewNonce = 0,
}) => {
  const fontConfig = getFontConfig(fontFamily);
  const isDarkTheme = theme.isDark;
  const layoutType = slide.layout || (slideIndex === 0 ? 'hero-split' : slideIndex % 2 === 0 ? 'bento-grid' : 'stat-highlight');
  const transitionConfig: SlideTransitionConfig = slide.transition || { type: 'fade', duration: 0.8 };
  const transitionType: SlideTransitionType = globalAnimationsEnabled ? (transitionConfig.type || 'fade') : 'none';
  const duration = globalAnimationsEnabled ? (transitionConfig.duration || 0.8) : 0;
  const direction = transitionConfig.direction || 'left';

  // Multi-tier image loading fallback
  const [imgSrc, setImgSrc] = useState<string>(slide.imageUrl || slide.imageThumbnailUrl || '');
  const [fallbackStep, setFallbackStep] = useState(0);

  useEffect(() => {
    setImgSrc(slide.imageUrl || slide.imageThumbnailUrl || '');
    setFallbackStep(0);
  }, [slide.imageUrl, slide.imageThumbnailUrl]);

  const handleImageError = () => {
    if (fallbackStep === 0 && slide.imageUrl && !imgSrc.includes('/api/proxy-image')) {
      setFallbackStep(1);
      setImgSrc(`/api/proxy-image?url=${encodeURIComponent(slide.imageUrl)}`);
    } else if (fallbackStep <= 1 && slide.imageThumbnailUrl && imgSrc !== slide.imageThumbnailUrl) {
      setFallbackStep(2);
      setImgSrc(slide.imageThumbnailUrl);
    } else if (fallbackStep <= 2 && slide.backupUrls && slide.backupUrls.length > 0) {
      setFallbackStep(3);
      setImgSrc(slide.backupUrls[0]);
    } else {
      setFallbackStep(4);
      setImgSrc('https://images.unsplash.com/photo-1451187580459-43490279c0fa?auto=format&fit=crop&w=1200&q=80');
    }
  };

  // Compute transition variants
  const getTransitionVariants = () => {
    if (!globalAnimationsEnabled || transitionType === 'none') {
      return {
        initial: { opacity: 1, scale: 1, x: 0, y: 0 },
        animate: { opacity: 1, scale: 1, x: 0, y: 0 },
        exit: { opacity: 1, scale: 1, x: 0, y: 0 },
      };
    }

    switch (transitionType) {
      case 'morph':
        return {
          initial: { opacity: 0.9, scale: 0.98 },
          animate: { opacity: 1, scale: 1 },
          exit: { opacity: 0.9, scale: 1.02 },
        };

      case 'push': {
        const offset = direction === 'left' ? 120 : direction === 'right' ? -120 : 0;
        const offsetY = direction === 'top' ? 100 : direction === 'bottom' ? -100 : 0;
        return {
          initial: { opacity: 0, x: offset, y: offsetY },
          animate: { opacity: 1, x: 0, y: 0 },
          exit: { opacity: 0, x: -offset, y: -offsetY },
        };
      }

      case 'zoom':
        return {
          initial: { opacity: 0, scale: 0.78 },
          animate: { opacity: 1, scale: 1 },
          exit: { opacity: 0, scale: 1.15 },
        };

      case 'split':
        return {
          initial: { opacity: 0, scaleY: 0.85, filter: 'blur(6px)' },
          animate: { opacity: 1, scaleY: 1, filter: 'blur(0px)' },
          exit: { opacity: 0, scaleY: 1.1, filter: 'blur(6px)' },
        };

      case 'wipe':
        return {
          initial: { opacity: 0, clipPath: 'inset(0% 100% 0% 0%)' },
          animate: { opacity: 1, clipPath: 'inset(0% 0% 0% 0%)' },
          exit: { opacity: 0, clipPath: 'inset(0% 0% 0% 100%)' },
        };

      case 'reveal':
        return {
          initial: { opacity: 0, y: 35, filter: 'brightness(1.4)' },
          animate: { opacity: 1, y: 0, filter: 'brightness(1)' },
          exit: { opacity: 0, y: -25, filter: 'brightness(0.8)' },
        };

      case 'cover':
        return {
          initial: { opacity: 0, y: 60, scale: 0.95 },
          animate: { opacity: 1, y: 0, scale: 1 },
          exit: { opacity: 0.5, scale: 0.95 },
        };

      case 'uncover':
        return {
          initial: { opacity: 0.5, scale: 0.95 },
          animate: { opacity: 1, scale: 1 },
          exit: { opacity: 0, y: -60 },
        };

      case 'fade':
      default:
        return {
          initial: { opacity: 0 },
          animate: { opacity: 1 },
          exit: { opacity: 0 },
        };
    }
  };

  const variants = getTransitionVariants();

  // Helper component for slide photo card
  const renderPhotoCard = (className = '', minHeight = 'h-56 sm:h-72') => (
    <motion.div
      layoutId={transitionType === 'morph' ? (slide.imageMorphId || 'shared-slide-image') : undefined}
      transition={{ duration: duration, ease: [0.22, 1, 0.36, 1] }}
      className={`relative group rounded-2xl overflow-hidden border shadow-xl ${minHeight} ${className}`}
      style={{ borderColor: isDarkTheme ? 'rgba(255,255,255,0.12)' : 'rgba(0,0,0,0.08)' }}
    >
      <img 
        src={imgSrc} 
        alt={slide.title} 
        onError={handleImageError}
        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
      />

      {transitionType === 'morph' && (
        <div className="absolute top-2.5 left-2.5 px-2 py-0.5 rounded-lg bg-amber-500/90 text-slate-950 text-[9px] font-black uppercase tracking-wider backdrop-blur-xs shadow-md flex items-center gap-1">
          <Sparkles className="w-2.5 h-2.5" />
          <span>Morphing Object</span>
        </div>
      )}

      <div className="absolute top-2.5 right-2.5 flex items-center gap-1.5 opacity-90 group-hover:opacity-100 transition-opacity">
        <button
          onClick={onOpenImageModal}
          className="px-2.5 py-1 rounded-lg bg-slate-950/80 hover:bg-indigo-600 text-[10px] font-bold text-white border border-slate-700/60 backdrop-blur-xs flex items-center gap-1.5 transition-colors cursor-pointer shadow-md"
          title="Подобрать другое фото"
        >
          <ImageIcon className="w-3 h-3" />
          <span>Сменить фото</span>
        </button>
      </div>

      <div className="absolute bottom-2 left-2 right-2 px-2.5 py-1 rounded-lg bg-slate-950/85 backdrop-blur-xs text-[9px] text-slate-300 border border-slate-700/60 flex items-center justify-between">
        <span className="truncate max-w-[70%]">
          📷 {slide.imageAuthor || slide.imageSource || 'Фотоархив'}
        </span>
        <span className="text-[8px] font-bold text-indigo-400 uppercase tracking-wider">
          {slide.imageSource || 'Web Photo'}
        </span>
      </div>
    </motion.div>
  );

  return (
    <AnimatePresence mode="wait">
      <motion.div
        key={`${slideIndex}-${previewNonce}`}
        initial="initial"
        animate="animate"
        exit="exit"
        variants={variants}
        transition={{ duration: duration, ease: [0.25, 0.1, 0.25, 1.0] }}
        style={{
          backgroundColor: `#${theme.bg}`,
          color: `#${theme.text}`,
          borderColor: isDarkTheme ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.08)',
          fontFamily: fontConfig.bodyFont,
        }}
        className="rounded-3xl p-6 sm:p-10 border shadow-2xl relative overflow-hidden transition-colors duration-300"
      >
        {/* Subtle decorative radial glow */}
        <div 
          className="absolute -top-32 -right-32 w-80 h-80 rounded-full blur-3xl opacity-20 pointer-events-none"
          style={{ backgroundColor: `#${theme.accent}` }}
        />

        <div className="relative z-10 space-y-6">
          {/* Header Bar: Slide Number, Badges & Animation Trigger */}
          <div className="flex items-center justify-between border-b pb-4"
               style={{ borderColor: isDarkTheme ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.06)' }}>
            <div className="flex items-center gap-2">
              <span 
                style={{
                  backgroundColor: `#${theme.accent}`,
                  color: isDarkTheme ? '#020617' : '#ffffff',
                }}
                className="w-7 h-7 rounded-xl flex items-center justify-center text-xs font-black shadow-md"
              >
                {slideIndex + 1}
              </span>
              <span 
                style={{ color: `#${theme.subtitle}` }}
                className="text-xs font-semibold uppercase tracking-wider font-mono"
              >
                Слайд {slideIndex + 1} из {totalSlides}
              </span>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={onOpenAnimationModal}
                style={{
                  backgroundColor: isDarkTheme ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.04)',
                  borderColor: isDarkTheme ? 'rgba(255,255,255,0.12)' : 'rgba(0,0,0,0.08)',
                  color: `#${theme.subtitle}`,
                }}
                className="border px-2.5 py-1 rounded-lg text-[10px] font-bold flex items-center gap-1.5 hover:border-amber-400 hover:text-amber-300 transition-colors cursor-pointer"
                title="Настроить кинематографические переходы и анимацию элементов"
              >
                <Film className="w-3 h-3 text-amber-400" />
                <span className="font-mono">
                  {transitionType === 'morph'
                    ? '✨ MORPH' 
                    : `${transitionType.toUpperCase()}`}{' '}
                  • {duration.toFixed(1)}s
                </span>
              </button>

              <span 
                style={{
                  backgroundColor: isDarkTheme ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.05)',
                  borderColor: `#${theme.accent}40`,
                  color: `#${theme.title}`,
                }}
                className="border px-2.5 py-1 rounded-lg text-[10px] font-extrabold hidden sm:inline-flex items-center gap-1"
              >
                {theme.name}
              </span>

              <span 
                style={{
                  backgroundColor: isDarkTheme ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.05)',
                  borderColor: `#${theme.accent}40`,
                  color: `#${theme.title}`,
                  fontFamily: fontConfig.titleFont,
                }}
                className="border px-2.5 py-1 rounded-lg text-[10px] font-extrabold hidden md:inline-flex items-center gap-1"
                title={`Шрифтовая пара: ${fontConfig.name}`}
              >
                🔤 {fontConfig.badge}
              </span>
            </div>
          </div>

          {/* Slide Layout Content Switch */}
          {layoutType === 'bento-grid' ? (
            /* Bento Grid Layout (Modular cards) */
            <div className="space-y-4">
              <div className="space-y-1.5">
                <motion.h4
                  initial={globalAnimationsEnabled ? { opacity: 0, y: 12 } : false}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.4, delay: 0.1 }}
                  style={{ color: `#${theme.title}`, fontFamily: fontConfig.titleFont }}
                  className="text-2xl sm:text-3xl font-black leading-tight"
                >
                  <ScientificMarkdown content={slide.title} inlineOnly />
                </motion.h4>
                {slide.subtitle && (
                  <motion.div
                    initial={globalAnimationsEnabled ? { opacity: 0 } : false}
                    animate={{ opacity: 1 }}
                    transition={{ duration: 0.4, delay: 0.18 }}
                    style={{ color: `#${theme.subtitle}` }}
                    className="text-sm sm:text-base font-medium"
                  >
                    <ScientificMarkdown content={slide.subtitle} inlineOnly />
                  </motion.div>
                )}
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch pt-2">
                <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {slide.bulletPoints?.map((bp: string, i: number) => (
                    <motion.div
                      key={i}
                      initial={globalAnimationsEnabled ? { opacity: 0, y: 15, scale: 0.96 } : false}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      transition={{ duration: 0.35, delay: 0.15 + i * 0.1 }}
                      style={{
                        backgroundColor: isDarkTheme ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.02)',
                        borderColor: isDarkTheme ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.06)',
                      }}
                      className="p-4 rounded-2xl border flex flex-col justify-between shadow-xs"
                    >
                      <div className="flex items-center gap-2 mb-2">
                        <span 
                          style={{ backgroundColor: `#${theme.accent}` }}
                          className="w-2 h-2 rounded-full shrink-0" 
                        />
                        <span className="text-[10px] font-mono uppercase tracking-wider text-slate-400">
                          Пункт 0{i + 1}
                        </span>
                      </div>
                      <div 
                        style={{ color: `#${theme.text}` }}
                        className="text-xs sm:text-sm font-medium leading-relaxed"
                      >
                        <ScientificMarkdown content={bp} inlineOnly />
                      </div>
                    </motion.div>
                  ))}

                  {slide.highlightFact && (
                    <motion.div
                      initial={globalAnimationsEnabled ? { opacity: 0, scale: 0.95 } : false}
                      animate={{ opacity: 1, scale: 1 }}
                      transition={{ duration: 0.4, delay: 0.4 }}
                      style={{
                        backgroundColor: isDarkTheme ? 'rgba(245,158,11,0.08)' : 'rgba(245,158,11,0.05)',
                        borderColor: `#${theme.accent}50`,
                        color: `#${theme.title}`,
                      }}
                      className="sm:col-span-2 p-3.5 rounded-2xl border text-xs font-semibold flex items-start gap-2.5"
                    >
                      <Sparkles style={{ color: `#${theme.accent}` }} className="w-4 h-4 shrink-0 mt-0.5" />
                      <div className="leading-snug">
                        <ScientificMarkdown content={slide.highlightFact} inlineOnly />
                      </div>
                    </motion.div>
                  )}
                </div>

                <div className="lg:col-span-5">
                  {renderPhotoCard('h-full min-h-[220px]')}
                </div>
              </div>
            </div>
          ) : layoutType === 'stat-highlight' || layoutType === 'metric-cards' ? (
            /* Presenton-grade Metric / Stat Highlight Layout */
            <div className="space-y-6">
              <div className="space-y-2">
                <motion.h4
                  style={{ color: `#${theme.title}`, fontFamily: fontConfig.titleFont }}
                  className="text-2xl sm:text-3xl font-black leading-tight"
                >
                  <ScientificMarkdown content={slide.title} inlineOnly />
                </motion.h4>
                {slide.subtitle && (
                  <div style={{ color: `#${theme.subtitle}` }} className="text-base font-medium">
                    <ScientificMarkdown content={slide.subtitle} inlineOnly />
                  </div>
                )}
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
                {/* Hero Stat Metric Callout */}
                <div className="lg:col-span-7 flex flex-col justify-between space-y-4">
                  {slide.highlightFact && (
                    <div 
                      style={{
                        backgroundColor: isDarkTheme ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.02)',
                        borderColor: `#${theme.accent}60`,
                      }}
                      className="p-6 rounded-2xl border relative overflow-hidden"
                    >
                      <div className="flex items-center gap-2 mb-2 text-xs font-extrabold uppercase tracking-wider" style={{ color: `#${theme.accent}` }}>
                        <TrendingUp className="w-4 h-4" />
                        <span>Ключевой показатель / Открытие</span>
                      </div>
                      <div className="text-lg sm:text-xl font-black leading-snug" style={{ color: `#${theme.title}` }}>
                        <ScientificMarkdown content={slide.highlightFact} inlineOnly />
                      </div>
                    </div>
                  )}

                  {/* Metric Chips / Bullet Cards */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {slide.bulletPoints?.map((bp: string, i: number) => (
                      <div
                        key={i}
                        style={{
                          backgroundColor: isDarkTheme ? 'rgba(255,255,255,0.03)' : 'rgba(0,0,0,0.02)',
                          borderColor: isDarkTheme ? 'rgba(255,255,255,0.07)' : 'rgba(0,0,0,0.05)',
                        }}
                        className="p-3.5 rounded-xl border flex flex-col justify-between"
                      >
                        <span className="text-[10px] font-mono font-bold uppercase tracking-wider mb-1" style={{ color: `#${theme.accent}` }}>
                          Инсайт #{i + 1}
                        </span>
                        <div style={{ color: `#${theme.text}` }} className="text-xs sm:text-sm font-medium leading-relaxed">
                          <ScientificMarkdown content={bp} inlineOnly />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Right Photo */}
                <div className="lg:col-span-5">
                  {renderPhotoCard('h-full min-h-[240px]')}
                </div>
              </div>
            </div>
          ) : layoutType === 'timeline-roadmap' || layoutType === 'chronicle-step' ? (
            /* Presenton-grade Roadmap & Timeline Layout */
            <div className="space-y-6">
              <div className="space-y-2">
                <div className="flex items-center gap-2 text-xs font-mono uppercase tracking-wider" style={{ color: `#${theme.accent}` }}>
                  <Milestone className="w-4 h-4" />
                  <span>Хронология & Дорожная карта</span>
                </div>
                <motion.h4
                  style={{ color: `#${theme.title}`, fontFamily: fontConfig.titleFont }}
                  className="text-2xl sm:text-3xl font-black leading-tight"
                >
                  <ScientificMarkdown content={slide.title} inlineOnly />
                </motion.h4>
                {slide.subtitle && (
                  <div style={{ color: `#${theme.subtitle}` }} className="text-sm sm:text-base font-medium">
                    <ScientificMarkdown content={slide.subtitle} inlineOnly />
                  </div>
                )}
              </div>

              {/* Sequential Steps Cards */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3 relative">
                {slide.bulletPoints?.slice(0, 3).map((bp: string, i: number) => (
                  <div
                    key={i}
                    style={{
                      backgroundColor: isDarkTheme ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.02)',
                      borderColor: isDarkTheme ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.06)',
                    }}
                    className="p-4 rounded-2xl border flex flex-col justify-between relative shadow-sm"
                  >
                    <div className="flex items-center justify-between mb-3">
                      <span 
                        style={{ backgroundColor: `#${theme.accent}`, color: isDarkTheme ? '#020617' : '#ffffff' }}
                        className="w-7 h-7 rounded-xl flex items-center justify-center text-xs font-black shadow-xs"
                      >
                        0{i + 1}
                      </span>
                      {i < 2 && (
                        <ArrowRight className="w-4 h-4 text-slate-500 hidden md:block" />
                      )}
                    </div>
                    <div style={{ color: `#${theme.text}` }} className="text-xs sm:text-sm font-medium leading-relaxed">
                      <ScientificMarkdown content={bp} inlineOnly />
                    </div>
                  </div>
                ))}
              </div>

              {/* Bottom Split: Highlight Fact + Photo */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-center">
                {slide.highlightFact && (
                  <div 
                    style={{
                      backgroundColor: isDarkTheme ? 'rgba(255,255,255,0.03)' : 'rgba(0,0,0,0.02)',
                      borderColor: `#${theme.accent}40`,
                    }}
                    className="lg:col-span-7 p-4 rounded-2xl border flex items-start gap-3"
                  >
                    <Award style={{ color: `#${theme.accent}` }} className="w-5 h-5 shrink-0 mt-0.5" />
                    <div>
                      <span className="text-[10px] font-bold uppercase tracking-wider block mb-0.5" style={{ color: `#${theme.accent}` }}>
                        Главный вывод этапа
                      </span>
                      <div className="text-xs sm:text-sm font-semibold" style={{ color: `#${theme.title}` }}>
                        <ScientificMarkdown content={slide.highlightFact} inlineOnly />
                      </div>
                    </div>
                  </div>
                )}
                <div className={slide.highlightFact ? "lg:col-span-5" : "lg:col-span-12"}>
                  {renderPhotoCard('h-40 sm:h-44')}
                </div>
              </div>
            </div>
          ) : layoutType === 'comparison-table' ? (
            /* Presenton-grade Comparison Layout */
            <div className="space-y-6">
              <div className="space-y-1.5">
                <div className="flex items-center gap-2 text-xs font-mono uppercase tracking-wider" style={{ color: `#${theme.accent}` }}>
                  <SplitSquareVertical className="w-4 h-4" />
                  <span>Сравнительный анализ & Подходы</span>
                </div>
                <motion.h4
                  style={{ color: `#${theme.title}`, fontFamily: fontConfig.titleFont }}
                  className="text-2xl sm:text-3xl font-black leading-tight"
                >
                  <ScientificMarkdown content={slide.title} inlineOnly />
                </motion.h4>
                {slide.subtitle && (
                  <div style={{ color: `#${theme.subtitle}` }} className="text-sm font-medium">
                    <ScientificMarkdown content={slide.subtitle} inlineOnly />
                  </div>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {slide.bulletPoints?.map((bp: string, i: number) => (
                  <div
                    key={i}
                    style={{
                      backgroundColor: isDarkTheme ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.02)',
                      borderColor: i === 0 ? `#${theme.accent}60` : isDarkTheme ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.08)',
                    }}
                    className="p-5 rounded-2xl border space-y-2 shadow-sm"
                  >
                    <div className="flex items-center gap-2 text-xs font-bold" style={{ color: i === 0 ? `#${theme.accent}` : `#${theme.title}` }}>
                      <CheckCircle2 className="w-4 h-4" />
                      <span>{i === 0 ? 'Концепция / До' : 'Альтернатива / После'}</span>
                    </div>
                    <div style={{ color: `#${theme.text}` }} className="text-xs sm:text-sm leading-relaxed">
                      <ScientificMarkdown content={bp} inlineOnly />
                    </div>
                  </div>
                ))}
              </div>

              {renderPhotoCard('h-44 sm:h-52')}
            </div>
          ) : layoutType === 'key-concept' ? (
            /* Presenton-grade Key Concept Spotlight Layout */
            <div className="space-y-6">
              <div className="text-center max-w-2xl mx-auto space-y-2">
                <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider"
                     style={{ backgroundColor: isDarkTheme ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.04)', color: `#${theme.accent}` }}>
                  <Compass className="w-3.5 h-3.5" />
                  <span>Фундаментальный принцип</span>
                </div>
                <motion.h4
                  style={{ color: `#${theme.title}`, fontFamily: fontConfig.titleFont }}
                  className="text-2xl sm:text-4xl font-black leading-tight"
                >
                  <ScientificMarkdown content={slide.title} inlineOnly />
                </motion.h4>
                {slide.subtitle && (
                  <div style={{ color: `#${theme.subtitle}` }} className="text-base font-medium">
                    <ScientificMarkdown content={slide.subtitle} inlineOnly />
                  </div>
                )}
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
                <div className="lg:col-span-7 space-y-4">
                  {slide.highlightFact && (
                    <div 
                      style={{
                        backgroundColor: isDarkTheme ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.03)',
                        borderColor: `#${theme.accent}70`,
                      }}
                      className="p-5 rounded-2xl border-2 text-sm sm:text-base font-semibold leading-relaxed shadow-lg"
                    >
                      <Sparkles style={{ color: `#${theme.accent}` }} className="w-5 h-5 mb-2" />
                      <ScientificMarkdown content={slide.highlightFact} inlineOnly />
                    </div>
                  )}

                  <ul className="space-y-2.5">
                    {slide.bulletPoints?.map((bp: string, i: number) => (
                      <li key={i} className="flex items-start gap-2.5 text-xs sm:text-sm">
                        <span style={{ backgroundColor: `#${theme.accent}` }} className="w-2 h-2 rounded-full mt-1.5 shrink-0" />
                        <span style={{ color: `#${theme.text}` }}>
                          <ScientificMarkdown content={bp} inlineOnly />
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="lg:col-span-5">
                  {renderPhotoCard('h-56 sm:h-64')}
                </div>
              </div>
            </div>
          ) : (
            /* Classic Hero-Split Layout */
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
              <div className="lg:col-span-7 space-y-4">
                <motion.h4
                  initial={globalAnimationsEnabled ? { opacity: 0, x: -15 } : false}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ duration: 0.4, delay: 0.1 }}
                  style={{ color: `#${theme.title}`, fontFamily: fontConfig.titleFont }}
                  className="text-2xl sm:text-3xl font-black leading-tight"
                >
                  <ScientificMarkdown content={slide.title} inlineOnly />
                </motion.h4>
                {slide.subtitle && (
                  <motion.div
                    initial={globalAnimationsEnabled ? { opacity: 0 } : false}
                    animate={{ opacity: 1 }}
                    transition={{ duration: 0.4, delay: 0.18 }}
                    style={{ color: `#${theme.subtitle}` }}
                    className="text-base font-medium"
                  >
                    <ScientificMarkdown content={slide.subtitle} inlineOnly />
                  </motion.div>
                )}

                <ul className="space-y-3 text-sm sm:text-base">
                  {slide.bulletPoints?.map((bp: string, i: number) => (
                    <motion.li
                      key={i}
                      initial={globalAnimationsEnabled ? { opacity: 0, x: -12 } : false}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ duration: 0.35, delay: 0.18 + i * 0.1 }}
                      className="flex items-start gap-3"
                    >
                      <span 
                        style={{ backgroundColor: `#${theme.accent}` }}
                        className="w-2 h-2 rounded-full mt-2 shrink-0 shadow-xs" 
                      />
                      <div style={{ color: `#${theme.text}` }} className="leading-relaxed font-normal">
                        <ScientificMarkdown content={bp} inlineOnly />
                      </div>
                    </motion.li>
                  ))}
                </ul>

                {slide.highlightFact && (
                  <motion.div
                    initial={globalAnimationsEnabled ? { opacity: 0, y: 12 } : false}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.4, delay: 0.45 }}
                    style={{
                      backgroundColor: isDarkTheme ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.03)',
                      borderColor: `#${theme.accent}50`,
                      color: `#${theme.title}`,
                    }}
                    className="p-4 rounded-2xl border text-sm font-semibold flex items-start gap-3"
                  >
                    <Sparkles style={{ color: `#${theme.accent}` }} className="w-5 h-5 shrink-0 mt-0.5" />
                    <div>
                      <ScientificMarkdown content={slide.highlightFact} inlineOnly />
                    </div>
                  </motion.div>
                )}
              </div>

              <div className="lg:col-span-5">
                {renderPhotoCard()}
              </div>
            </div>
          )}
        </div>

        {/* Speaker Notes */}
        {slide.speakerNotes && (
          <motion.div 
            initial={globalAnimationsEnabled ? { opacity: 0 } : false}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.4, delay: 0.5 }}
            style={{
              borderColor: isDarkTheme ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.06)',
              color: `#${theme.subtitle}`,
            }}
            className="mt-8 pt-4 border-t text-xs italic flex items-start gap-1.5"
          >
            <span>🗣️</span>
            <div>
              <strong>Заметки спикера:</strong>{' '}
              <ScientificMarkdown content={slide.speakerNotes} inlineOnly />
            </div>
          </motion.div>
        )}
      </motion.div>
    </AnimatePresence>
  );
};
