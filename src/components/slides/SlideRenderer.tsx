import React, { useState, useEffect } from 'react';
import {
  Sparkles,
  Image as ImageIcon,
  Film,
  TrendingUp,
  Milestone,
  CheckCircle2,
  SplitSquareVertical,
  Award,
  Compass,
  BarChart3,
  Quote,
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import type {
  PresentationSlide,
  ThemeConfig,
  SlideTransitionType,
  SlideTransitionConfig,
  PresentationFontFamily,
  SlideChartData,
} from '../../types.ts';
import { getFontConfig } from '../../data/presentationFonts.ts';
import { ScientificMarkdown } from '../ScientificMarkdown.tsx';
import { useLanguage } from '../../i18n/LanguageContext.tsx';
import { LAYOUT_LABELS_I18N, pickTri } from '../../i18n/slidesTranslations.ts';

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
  isFullscreen?: boolean;
}

const SlideChartView: React.FC<{
  chartData: SlideChartData;
  theme: ThemeConfig;
  isDarkTheme: boolean;
}> = ({ chartData, theme, isDarkTheme }) => {
  const items = chartData.items?.slice(0, 7) || [];
  if (items.length === 0) return null;

  const maxVal = Math.max(...items.map((d) => Number(d.value) || 0), 1);
  const minVal = Math.min(...items.map((d) => Number(d.value) || 0), 0);
  const range = Math.max(maxVal - Math.min(0, minVal), 1);
  const isLine = chartData.chartType === 'line' && items.length >= 2;

  const width = 560;
  const height = 220;
  const padLeft = 36;
  const padRight = 24;
  const padTop = 28;
  const padBottom = 42;
  const plotW = width - padLeft - padRight;
  const plotH = height - padTop - padBottom;

  return (
    <div
      style={{
        backgroundColor: isDarkTheme ? 'rgba(255,255,255,0.03)' : 'rgba(0,0,0,0.02)',
        borderColor: isDarkTheme ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.08)',
      }}
      className="p-4 sm:p-5 rounded-2xl border space-y-3"
    >
      <div className="flex items-baseline justify-between gap-3">
        <div className="flex items-center gap-2 text-xs font-bold" style={{ color: `#${theme.title}` }}>
          <BarChart3 className="w-4 h-4 shrink-0" style={{ color: `#${theme.accent}` }} />
          <span>{chartData.title}</span>
        </div>
        {chartData.unit && (
          <span
            style={{ color: `#${theme.subtitle}` }}
            className="text-[11px] font-mono tabular-nums shrink-0"
          >
            {chartData.unit}
          </span>
        )}
      </div>

      <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-auto overflow-visible" role="img" aria-label={chartData.title}>
        {/* Horizontal grid lines */}
        {[0, 0.25, 0.5, 0.75, 1].map((frac, idx) => {
          const y = padTop + plotH * (1 - frac);
          const tickVal = Math.round((Math.min(0, minVal) + range * frac) * 10) / 10;
          return (
            <g key={idx}>
              <line
                x1={padLeft}
                y1={y}
                x2={width - padRight}
                y2={y}
                stroke={isDarkTheme ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.08)'}
                strokeDasharray="3 3"
              />
              <text
                x={padLeft - 8}
                y={y + 3}
                textAnchor="end"
                fill={`#${theme.subtitle}`}
                fontSize="10"
                className="font-mono tabular-nums"
              >
                {tickVal}
              </text>
            </g>
          );
        })}

        {isLine ? (
          <>
            {/* Area fill under line */}
            <polygon
              fill={`#${theme.accent}`}
              fillOpacity={0.14}
              points={[
                `${padLeft},${padTop + plotH}`,
                ...items.map((item, i) => {
                  const x = padLeft + (i / Math.max(items.length - 1, 1)) * plotW;
                  const y = padTop + plotH - (((Number(item.value) || 0) - Math.min(0, minVal)) / range) * plotH;
                  return `${x},${y}`;
                }),
                `${padLeft + plotW},${padTop + plotH}`,
              ].join(' ')}
            />
            <polyline
              fill="none"
              stroke={`#${theme.accent}`}
              strokeWidth="3"
              strokeLinecap="round"
              strokeLinejoin="round"
              points={items
                .map((item, i) => {
                  const x = padLeft + (i / Math.max(items.length - 1, 1)) * plotW;
                  const y = padTop + plotH - (((Number(item.value) || 0) - Math.min(0, minVal)) / range) * plotH;
                  return `${x},${y}`;
                })
                .join(' ')}
            />
            {items.map((item, i) => {
              const x = padLeft + (i / Math.max(items.length - 1, 1)) * plotW;
              const val = Number(item.value) || 0;
              const y = padTop + plotH - ((val - Math.min(0, minVal)) / range) * plotH;
              return (
                <g key={i}>
                  <circle cx={x} cy={y} r="5" fill={`#${theme.bg}`} stroke={`#${theme.accent}`} strokeWidth="2.5" />
                  <text
                    x={x}
                    y={y - 10}
                    textAnchor="middle"
                    fill={`#${theme.title}`}
                    fontSize="11"
                    fontWeight="700"
                    className="font-mono tabular-nums"
                  >
                    {val}
                  </text>
                  <text
                    x={x}
                    y={height - 14}
                    textAnchor="middle"
                    fill={`#${theme.subtitle}`}
                    fontSize="10"
                  >
                    {item.label.length > 12 ? `${item.label.slice(0, 11)}…` : item.label}
                  </text>
                </g>
              );
            })}
          </>
        ) : (
          items.map((item, i) => {
            const slotW = plotW / items.length;
            const barW = Math.min(48, slotW * 0.58);
            const x = padLeft + i * slotW + (slotW - barW) / 2;
            const val = Number(item.value) || 0;
            const barH = Math.max(4, ((val - Math.min(0, minVal)) / range) * plotH);
            const y = padTop + plotH - barH;
            return (
              <g key={i}>
                <rect
                  x={x}
                  y={y}
                  width={barW}
                  height={barH}
                  rx="6"
                  fill={`#${theme.accent}`}
                  fillOpacity={0.88}
                />
                <text
                  x={x + barW / 2}
                  y={y - 7}
                  textAnchor="middle"
                  fill={`#${theme.title}`}
                  fontSize="11"
                  fontWeight="700"
                  className="font-mono tabular-nums"
                >
                  {val}
                </text>
                <text
                  x={x + barW / 2}
                  y={height - 14}
                  textAnchor="middle"
                  fill={`#${theme.subtitle}`}
                  fontSize="10"
                >
                  {item.label.length > 11 ? `${item.label.slice(0, 10)}…` : item.label}
                </text>
              </g>
            );
          })
        )}
      </svg>
    </div>
  );
};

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
  isFullscreen = false,
}) => {
  const { lang, tr } = useLanguage();
  const fontConfig = getFontConfig(fontFamily);
  const isDarkTheme = theme.isDark;
  const layoutType = slide.layout || (slideIndex === 0 ? 'hero-split' : slideIndex % 2 === 0 ? 'bento-grid' : 'stat-highlight');
  const transitionConfig: SlideTransitionConfig = slide.transition || { type: 'fade', duration: 0.7 };
  const transitionType: SlideTransitionType = globalAnimationsEnabled ? (transitionConfig.type || 'fade') : 'none';
  const duration = globalAnimationsEnabled ? (transitionConfig.duration || 0.7) : 0;
  const direction = transitionConfig.direction || 'left';

  const [imgSrc, setImgSrc] = useState<string>(slide.imageUrl || slide.imageThumbnailUrl || '');
  const [fallbackStep, setFallbackStep] = useState(0);
  const [imageFailed, setImageFailed] = useState(false);

  useEffect(() => {
    setImgSrc(slide.imageUrl || slide.imageThumbnailUrl || '');
    setFallbackStep(0);
    setImageFailed(false);
  }, [slide.imageUrl, slide.imageThumbnailUrl]);

  const handleImageError = () => {
    const isExternalUrl = Boolean(slide.imageUrl && /^https?:\/\//i.test(slide.imageUrl));
    if (fallbackStep === 0 && isExternalUrl && !imgSrc.includes('/api/proxy-image')) {
      setFallbackStep(1);
      setImgSrc(`/api/proxy-image?url=${encodeURIComponent(slide.imageUrl!)}`);
    } else if (fallbackStep <= 1 && slide.imageThumbnailUrl && imgSrc !== slide.imageThumbnailUrl) {
      setFallbackStep(2);
      setImgSrc(slide.imageThumbnailUrl);
    } else if (fallbackStep <= 2 && slide.backupUrls && slide.backupUrls.length > 0) {
      setFallbackStep(3);
      setImgSrc(slide.backupUrls[0]);
    } else {
      setFallbackStep(4);
      setImageFailed(true);
    }
  };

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
        const offset = direction === 'left' ? 100 : direction === 'right' ? -100 : 0;
        const offsetY = direction === 'top' ? 80 : direction === 'bottom' ? -80 : 0;
        return {
          initial: { opacity: 0, x: offset, y: offsetY },
          animate: { opacity: 1, x: 0, y: 0 },
          exit: { opacity: 0, x: -offset, y: -offsetY },
        };
      }
      case 'zoom':
        return {
          initial: { opacity: 0, scale: 0.88 },
          animate: { opacity: 1, scale: 1 },
          exit: { opacity: 0, scale: 1.08 },
        };
      case 'split':
        return {
          initial: { opacity: 0, scaleY: 0.9, filter: 'blur(4px)' },
          animate: { opacity: 1, scaleY: 1, filter: 'blur(0px)' },
          exit: { opacity: 0, scaleY: 1.05, filter: 'blur(4px)' },
        };
      case 'wipe':
        return {
          initial: { opacity: 0, clipPath: 'inset(0% 100% 0% 0%)' },
          animate: { opacity: 1, clipPath: 'inset(0% 0% 0% 0%)' },
          exit: { opacity: 0, clipPath: 'inset(0% 0% 0% 100%)' },
        };
      case 'reveal':
        return {
          initial: { opacity: 0, y: 24 },
          animate: { opacity: 1, y: 0 },
          exit: { opacity: 0, y: -18 },
        };
      case 'cover':
        return {
          initial: { opacity: 0, y: 40, scale: 0.97 },
          animate: { opacity: 1, y: 0, scale: 1 },
          exit: { opacity: 0.5, scale: 0.97 },
        };
      case 'uncover':
        return {
          initial: { opacity: 0.5, scale: 0.97 },
          animate: { opacity: 1, scale: 1 },
          exit: { opacity: 0, y: -40 },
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
  const cardSurface = isDarkTheme ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.025)';
  const cardBorder = isDarkTheme ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.08)';

  const renderPhotoCard = (className = '', minHeight = 'h-56 sm:h-72') => (
    <motion.div
      layoutId={transitionType === 'morph' ? (slide.imageMorphId || 'shared-slide-image') : undefined}
      transition={{ duration, ease: [0.22, 1, 0.36, 1] }}
      className={`relative group rounded-2xl overflow-hidden border shadow-xl ${minHeight} ${className}`}
      style={{
        borderColor: cardBorder,
        background: `linear-gradient(135deg, #${theme.bg}, #${theme.accent}22)`,
      }}
    >
      {!imageFailed && imgSrc ? (
        <img
          src={imgSrc}
          alt={slide.title}
          referrerPolicy="no-referrer"
          onError={handleImageError}
          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
        />
      ) : (
        <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center gap-2">
          <ImageIcon className="w-8 h-8 opacity-40" style={{ color: `#${theme.title}` }} />
          <span className="text-xs font-semibold opacity-75" style={{ color: `#${theme.subtitle}` }}>
            {slide.title}
          </span>
        </div>
      )}

      {/* Subtle bottom contrast scrim */}
      <div className="absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-black/75 via-black/30 to-transparent pointer-events-none" />

      {!isFullscreen && (
        <div className="absolute top-2.5 right-2.5 flex items-center gap-1.5 opacity-90 group-hover:opacity-100 transition-opacity">
          <button
            type="button"
            onClick={onOpenImageModal}
            className="px-2.5 py-1 rounded-lg bg-slate-950/85 hover:bg-white hover:text-slate-950 text-[10px] font-bold text-white border border-white/15 backdrop-blur-xs flex items-center gap-1.5 transition-colors cursor-pointer shadow-md whitespace-nowrap shrink-0"
            title={tr('Подобрать другое фото', 'Өөр зураг сонгох', 'Choose another photo')}
          >
            <ImageIcon className="w-3 h-3" />
            <span>{tr('Сменить фото', 'Зураг солих', 'Change Photo')}</span>
          </button>
        </div>
      )}

      <div className="absolute bottom-2.5 left-3 right-3 text-[10px] text-white/85 flex items-center justify-between gap-2 pointer-events-none">
        <span className="truncate">{slide.imageAuthor || slide.imageSource || tr('Архив', 'Архив', 'Archive')}</span>
        <span className="text-[9px] font-semibold opacity-80 shrink-0">{slide.imageSource || 'Web'}</span>
      </div>
    </motion.div>
  );

  const renderSlideHeader = (centered = false) => (
    <div className={`space-y-1.5 ${centered ? 'text-center max-w-2xl mx-auto' : ''}`}>
      {slide.kicker && (
        <div
          style={{ color: `#${theme.accent}` }}
          className="text-xs font-bold tracking-wide"
        >
          {slide.kicker}
        </div>
      )}
      <motion.h4
        initial={globalAnimationsEnabled ? { opacity: 0, y: 10 } : false}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35, delay: 0.08 }}
        style={{
          color: `#${theme.title}`,
          fontFamily: fontConfig.titleFont,
          textWrap: 'balance',
        }}
        className="text-2xl sm:text-3xl font-extrabold leading-tight tracking-tight"
      >
        <ScientificMarkdown content={slide.title} inlineOnly />
      </motion.h4>
      {slide.subtitle && (
        <motion.div
          initial={globalAnimationsEnabled ? { opacity: 0 } : false}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.35, delay: 0.14 }}
          style={{ color: `#${theme.subtitle}` }}
          className="text-sm sm:text-base font-medium leading-relaxed"
        >
          <ScientificMarkdown content={slide.subtitle} inlineOnly />
        </motion.div>
      )}
    </div>
  );

  const renderHighlightBox = () =>
    slide.highlightFact ? (
      <div
        style={{
          backgroundColor: isDarkTheme ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.03)',
          borderColor: `#${theme.accent}45`,
          color: `#${theme.title}`,
        }}
        className="p-3.5 sm:p-4 rounded-xl border text-xs sm:text-sm font-semibold flex items-start gap-2.5"
      >
        <Sparkles style={{ color: `#${theme.accent}` }} className="w-4 h-4 shrink-0 mt-0.5" />
        <div className="leading-snug">
          <ScientificMarkdown content={slide.highlightFact} inlineOnly />
        </div>
      </div>
    ) : null;

  const renderFormulaBlock = () =>
    slide.formula ? (
      <div
        style={{
          backgroundColor: isDarkTheme ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.03)',
          borderColor: cardBorder,
          color: `#${theme.title}`,
        }}
        className="p-4 rounded-xl border text-center overflow-x-auto"
      >
        <ScientificMarkdown content={`$$${slide.formula.replace(/^\$\$|\$\$$/g, '').trim()}$$`} />
      </div>
    ) : null;

  const bentoCards =
    slide.cards && slide.cards.length > 0
      ? slide.cards
      : (slide.bulletPoints || []).map((bp, idx) => {
          const clean = bp.replace(/\*\*/g, '');
          const colonIdx = clean.indexOf(':');
          return {
            title: colonIdx > 0 && colonIdx < 48 ? clean.slice(0, colonIdx).trim() : `${tr('Аспект', 'Тал', 'Aspect')} 0${idx + 1}`,
            body: colonIdx > 0 && colonIdx < 48 ? clean.slice(colonIdx + 1).trim() : bp,
            metric: undefined,
          };
        });

  const timelineSteps =
    slide.timelineSteps && slide.timelineSteps.length > 0
      ? slide.timelineSteps
      : (slide.bulletPoints || []).slice(0, 4).map((bp, idx) => {
          const clean = bp.replace(/\*\*/g, '');
          const colonIdx = clean.indexOf(':');
          return {
            period: `${tr('Этап', 'Үе шат', 'Stage')} 0${idx + 1}`,
            title: colonIdx > 0 && colonIdx < 40 ? clean.slice(0, colonIdx).trim() : `${tr('Шаг', 'Алхам', 'Step')} ${idx + 1}`,
            detail: colonIdx > 0 && colonIdx < 40 ? clean.slice(colonIdx + 1).trim() : bp,
          };
        });

  return (
    <AnimatePresence mode="wait">
      <motion.div
        key={`${slideIndex}-${previewNonce}`}
        initial="initial"
        animate="animate"
        exit="exit"
        variants={variants}
        transition={{ duration, ease: [0.25, 0.1, 0.25, 1.0] }}
        style={{
          backgroundColor: `#${theme.bg}`,
          color: `#${theme.text}`,
          borderColor: cardBorder,
          fontFamily: fontConfig.bodyFont,
        }}
        className={`rounded-3xl p-6 sm:p-10 border shadow-2xl relative overflow-hidden transition-colors duration-300 ${
          isFullscreen ? 'w-full max-w-6xl mx-auto min-h-[540px] flex flex-col justify-between' : ''
        }`}
      >
        {/* Subtle ambient accent glow */}
        <div
          className="absolute -top-36 -right-36 w-80 h-80 rounded-full blur-3xl opacity-15 pointer-events-none"
          style={{ backgroundColor: `#${theme.accent}` }}
        />

        <div className="relative z-10 space-y-6">
          {/* Clean Top Meta Bar (Unboxed metadata + optional controls) */}
          <div
            className="flex items-center justify-between gap-4 border-b pb-3.5 text-xs"
            style={{ borderColor: isDarkTheme ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.07)' }}
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <span
                style={{
                  backgroundColor: `#${theme.accent}`,
                  color: isDarkTheme ? '#020617' : '#ffffff',
                }}
                className="w-6 h-6 rounded-lg flex items-center justify-center text-[11px] font-black tabular-nums shrink-0"
              >
                {slideIndex + 1}
              </span>
              <div
                style={{ color: `#${theme.subtitle}` }}
                className="flex items-center gap-2 truncate tabular-nums font-medium"
              >
                <span>{tr(`Слайд ${slideIndex + 1} / ${totalSlides}`, `Слайд ${slideIndex + 1} / ${totalSlides}`, `Slide ${slideIndex + 1} / ${totalSlides}`)}</span>
                <span aria-hidden="true">·</span>
                <span className="truncate">
                  {LAYOUT_LABELS_I18N[layoutType]
                    ? pickTri(LAYOUT_LABELS_I18N[layoutType].label, lang)
                    : tr('Слайд', 'Слайд', 'Slide')}
                </span>
              </div>
            </div>

            <div className="flex items-center gap-3 shrink-0">
              <span style={{ color: `#${theme.subtitle}` }} className="hidden md:inline text-[11px]">
                {fontConfig.name}
              </span>
              {!isFullscreen && (
                <button
                  type="button"
                  onClick={onOpenAnimationModal}
                  style={{
                    backgroundColor: cardSurface,
                    borderColor: cardBorder,
                    color: `#${theme.subtitle}`,
                  }}
                  className="border px-2.5 py-1 rounded-lg text-[11px] font-semibold flex items-center gap-1.5 hover:opacity-100 transition-opacity cursor-pointer whitespace-nowrap shrink-0"
                  title={tr('Настроить переходы и анимацию слайда', 'Слайдын шилжилт ба анимаци тохируулах', 'Configure slide transitions & animation')}
                >
                  <Film className="w-3.5 h-3.5" style={{ color: `#${theme.accent}` }} />
                  <span className="font-mono tabular-nums">
                    {transitionType.toUpperCase()} · {duration.toFixed(1)}s
                  </span>
                </button>
              )}
            </div>
          </div>

          {/* Layout Router */}
          {layoutType === 'bento-grid' ? (
            <div className="space-y-5">
              {renderSlideHeader()}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
                <div className="lg:col-span-7 flex flex-col justify-between gap-3">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {bentoCards.slice(0, 4).map((card, i) => (
                      <motion.div
                        key={i}
                        initial={globalAnimationsEnabled ? { opacity: 0, y: 12 } : false}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.3, delay: 0.1 + i * 0.08 }}
                        style={{ backgroundColor: cardSurface, borderColor: cardBorder }}
                        className="p-4 rounded-2xl border flex flex-col justify-between gap-2"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <h5
                            style={{ color: `#${theme.title}`, fontFamily: fontConfig.titleFont }}
                            className="text-xs sm:text-sm font-bold leading-snug"
                          >
                            <ScientificMarkdown content={card.title} inlineOnly />
                          </h5>
                          {card.metric && (
                            <span
                              style={{ color: `#${theme.accent}` }}
                              className="text-xs font-mono font-bold tabular-nums shrink-0"
                            >
                              {card.metric}
                            </span>
                          )}
                        </div>
                        <div style={{ color: `#${theme.text}` }} className="text-xs leading-relaxed opacity-90">
                          <ScientificMarkdown content={card.body} inlineOnly />
                        </div>
                      </motion.div>
                    ))}
                  </div>
                  {renderHighlightBox()}
                </div>
                <div className="lg:col-span-5">{renderPhotoCard('h-full min-h-[240px]')}</div>
              </div>
            </div>
          ) : layoutType === 'stat-highlight' || layoutType === 'metric-cards' ? (
            <div className="space-y-5">
              {renderSlideHeader()}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
                <div className="lg:col-span-7 flex flex-col justify-between gap-4">
                  {/* Giant Hero Stat Callout */}
                  <div
                    style={{
                      backgroundColor: cardSurface,
                      borderColor: `#${theme.accent}55`,
                    }}
                    className="p-5 sm:p-6 rounded-2xl border space-y-2"
                  >
                    <div className="flex items-center gap-2 text-xs font-bold" style={{ color: `#${theme.accent}` }}>
                      <TrendingUp className="w-4 h-4" />
                      <span>{slide.statLabel || tr('Ключевой показатель', 'Гол үзүүлэлт', 'Key Metric')}</span>
                    </div>
                    {slide.statValue ? (
                      <div
                        style={{ color: `#${theme.title}`, fontFamily: fontConfig.titleFont }}
                        className="text-3xl sm:text-5xl font-black tracking-tight tabular-nums leading-none py-1"
                      >
                        {slide.statValue}
                      </div>
                    ) : null}
                    <div className="text-sm font-semibold leading-snug" style={{ color: `#${theme.text}` }}>
                      <ScientificMarkdown content={slide.statContext || slide.highlightFact || ''} inlineOnly />
                    </div>
                  </div>

                  {/* Supporting Insight Cards */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {slide.bulletPoints?.slice(0, 4).map((bp, i) => (
                      <div
                        key={i}
                        style={{ backgroundColor: cardSurface, borderColor: cardBorder }}
                        className="p-3.5 rounded-xl border space-y-1"
                      >
                        <span className="text-[11px] font-mono font-bold tabular-nums" style={{ color: `#${theme.accent}` }}>
                          0{i + 1}
                        </span>
                        <div style={{ color: `#${theme.text}` }} className="text-xs sm:text-sm leading-relaxed">
                          <ScientificMarkdown content={bp} inlineOnly />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
                <div className="lg:col-span-5">{renderPhotoCard('h-full min-h-[250px]')}</div>
              </div>
            </div>
          ) : layoutType === 'timeline-roadmap' || layoutType === 'chronicle-step' ? (
            <div className="space-y-5">
              {renderSlideHeader()}
              <div
                className={`grid grid-cols-1 gap-3 ${
                  timelineSteps.length >= 4 ? 'md:grid-cols-4' : 'md:grid-cols-3'
                }`}
              >
                {timelineSteps.slice(0, 4).map((step, i) => (
                  <motion.div
                    key={i}
                    initial={globalAnimationsEnabled ? { opacity: 0, y: 12 } : false}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.3, delay: 0.1 + i * 0.08 }}
                    style={{ backgroundColor: cardSurface, borderColor: cardBorder }}
                    className="p-4 rounded-2xl border flex flex-col justify-between gap-2.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span
                        style={{ color: `#${theme.accent}` }}
                        className="text-xs font-mono font-bold tabular-nums flex items-center gap-1.5"
                      >
                        <Milestone className="w-3.5 h-3.5 shrink-0" />
                        <span>{step.period}</span>
                      </span>
                    </div>
                    <div className="space-y-1">
                      <h5
                        style={{ color: `#${theme.title}`, fontFamily: fontConfig.titleFont }}
                        className="text-sm font-bold leading-snug"
                      >
                        <ScientificMarkdown content={step.title} inlineOnly />
                      </h5>
                      <div style={{ color: `#${theme.text}` }} className="text-xs leading-relaxed opacity-90">
                        <ScientificMarkdown content={step.detail} inlineOnly />
                      </div>
                    </div>
                  </motion.div>
                ))}
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-center">
                {slide.highlightFact && (
                  <div
                    style={{ backgroundColor: cardSurface, borderColor: `#${theme.accent}45` }}
                    className="lg:col-span-7 p-4 rounded-2xl border flex items-start gap-3"
                  >
                    <Award style={{ color: `#${theme.accent}` }} className="w-5 h-5 shrink-0 mt-0.5" />
                    <div className="space-y-0.5">
                      <span className="text-[11px] font-bold block" style={{ color: `#${theme.accent}` }}>
                        {tr('Итог эволюции', 'Хөгжлийн дүгнэлт', 'Evolution Summary')}
                      </span>
                      <div className="text-xs sm:text-sm font-semibold" style={{ color: `#${theme.title}` }}>
                        <ScientificMarkdown content={slide.highlightFact} inlineOnly />
                      </div>
                    </div>
                  </div>
                )}
                <div className={slide.highlightFact ? 'lg:col-span-5' : 'lg:col-span-12'}>
                  {renderPhotoCard('h-40 sm:h-44')}
                </div>
              </div>
            </div>
          ) : layoutType === 'comparison-table' ? (
            <div className="space-y-5">
              {renderSlideHeader()}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
                <div className="lg:col-span-8 grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {/* Left Column */}
                  <div
                    style={{ backgroundColor: cardSurface, borderColor: cardBorder }}
                    className="p-5 rounded-2xl border space-y-3"
                  >
                    <div
                      className="flex items-center gap-2 text-sm font-bold pb-2 border-b"
                      style={{ color: `#${theme.title}`, borderColor: cardBorder }}
                    >
                      <SplitSquareVertical className="w-4 h-4 shrink-0" style={{ color: `#${theme.subtitle}` }} />
                      <span>{slide.comparison?.leftTitle || tr('До / Классический подход', 'Өмнөх / Уламжлалт арга', 'Before / Legacy Approach')}</span>
                    </div>
                    <ul className="space-y-2.5">
                      {(slide.comparison?.leftItems || slide.bulletPoints?.slice(0, 2) || []).map((item, idx) => (
                        <li key={idx} className="flex items-start gap-2 text-xs sm:text-sm leading-relaxed">
                          <span className="mt-1.5 w-1.5 h-1.5 rounded-full shrink-0" style={{ backgroundColor: `#${theme.subtitle}` }} />
                          <span style={{ color: `#${theme.text}` }}>
                            <ScientificMarkdown content={item} inlineOnly />
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  {/* Right Column */}
                  <div
                    style={{ backgroundColor: cardSurface, borderColor: `#${theme.accent}60` }}
                    className="p-5 rounded-2xl border space-y-3"
                  >
                    <div
                      className="flex items-center gap-2 text-sm font-bold pb-2 border-b"
                      style={{ color: `#${theme.accent}`, borderColor: `#${theme.accent}35` }}
                    >
                      <CheckCircle2 className="w-4 h-4 shrink-0" />
                      <span>{slide.comparison?.rightTitle || tr('После / Современный подход', 'Дараах / Орчин үеийн арга', 'After / Modern Approach')}</span>
                    </div>
                    <ul className="space-y-2.5">
                      {(slide.comparison?.rightItems || slide.bulletPoints?.slice(1, 3) || []).map((item, idx) => (
                        <li key={idx} className="flex items-start gap-2 text-xs sm:text-sm leading-relaxed">
                          <span className="mt-1.5 w-1.5 h-1.5 rounded-full shrink-0" style={{ backgroundColor: `#${theme.accent}` }} />
                          <span style={{ color: `#${theme.text}` }}>
                            <ScientificMarkdown content={item} inlineOnly />
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
                <div className="lg:col-span-4 flex flex-col justify-between gap-3">
                  {renderPhotoCard('h-44 sm:h-48')}
                  {renderHighlightBox()}
                </div>
              </div>
            </div>
          ) : layoutType === 'data-chart' && slide.chartData?.items?.length ? (
            <div className="space-y-5">
              {renderSlideHeader()}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
                <div className="lg:col-span-7 flex flex-col justify-between gap-3">
                  <SlideChartView chartData={slide.chartData} theme={theme} isDarkTheme={isDarkTheme} />
                  {renderHighlightBox()}
                </div>
                <div className="lg:col-span-5 flex flex-col justify-between gap-3">
                  <div
                    style={{ backgroundColor: cardSurface, borderColor: cardBorder }}
                    className="p-4 rounded-2xl border space-y-2.5"
                  >
                    <span className="text-xs font-bold block" style={{ color: `#${theme.accent}` }}>
                      {tr('Что показывают данные', 'Өгөгдөл юу харуулж байна вэ', 'What the Data Shows')}
                    </span>
                    <ul className="space-y-2">
                      {slide.bulletPoints?.map((bp, i) => (
                        <li key={i} className="flex items-start gap-2 text-xs sm:text-sm leading-relaxed">
                          <span style={{ backgroundColor: `#${theme.accent}` }} className="w-1.5 h-1.5 rounded-full mt-2 shrink-0" />
                          <span style={{ color: `#${theme.text}` }}>
                            <ScientificMarkdown content={bp} inlineOnly />
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>
                  {renderPhotoCard('h-36 sm:h-40')}
                </div>
              </div>
            </div>
          ) : layoutType === 'key-concept' ? (
            <div className="space-y-5">
              {renderSlideHeader(true)}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
                <div className="lg:col-span-7 space-y-4">
                  {renderFormulaBlock()}
                  {slide.quote?.text && (
                    <blockquote
                      style={{ backgroundColor: cardSurface, borderColor: `#${theme.accent}55` }}
                      className="p-4 sm:p-5 rounded-2xl border space-y-2"
                    >
                      <div className="flex items-start gap-2.5">
                        <Quote className="w-5 h-5 shrink-0 mt-0.5" style={{ color: `#${theme.accent}` }} />
                        <p style={{ color: `#${theme.title}` }} className="text-sm sm:text-base font-semibold italic leading-relaxed">
                          «{slide.quote.text}»
                        </p>
                      </div>
                      <footer style={{ color: `#${theme.subtitle}` }} className="text-xs font-medium pl-7">
                        — {slide.quote.author}
                      </footer>
                    </blockquote>
                  )}
                  <ul className="space-y-2.5">
                    {slide.bulletPoints?.map((bp, i) => (
                      <li key={i} className="flex items-start gap-2.5 text-xs sm:text-sm leading-relaxed">
                        <Compass style={{ color: `#${theme.accent}` }} className="w-4 h-4 mt-0.5 shrink-0" />
                        <span style={{ color: `#${theme.text}` }}>
                          <ScientificMarkdown content={bp} inlineOnly />
                        </span>
                      </li>
                    ))}
                  </ul>
                  {renderHighlightBox()}
                </div>
                <div className="lg:col-span-5">{renderPhotoCard('h-56 sm:h-64')}</div>
              </div>
            </div>
          ) : (
            /* Hero-Split Layout */
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
              <div className="lg:col-span-7 space-y-4">
                {renderSlideHeader()}
                {renderFormulaBlock()}
                <ul className="space-y-3 text-sm sm:text-base pt-1">
                  {slide.bulletPoints?.map((bp, i) => (
                    <motion.li
                      key={i}
                      initial={globalAnimationsEnabled ? { opacity: 0, x: -10 } : false}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ duration: 0.3, delay: 0.12 + i * 0.08 }}
                      className="flex items-start gap-3"
                    >
                      <span
                        style={{ backgroundColor: `#${theme.accent}` }}
                        className="w-2 h-2 rounded-full mt-2 shrink-0"
                      />
                      <div style={{ color: `#${theme.text}` }} className="leading-relaxed">
                        <ScientificMarkdown content={bp} inlineOnly />
                      </div>
                    </motion.li>
                  ))}
                </ul>
                {renderHighlightBox()}
              </div>
              <div className="lg:col-span-5">{renderPhotoCard('h-60 sm:h-72')}</div>
            </div>
          )}
        </div>

        {/* Speaker Notes */}
        {slide.speakerNotes && !isFullscreen && (
          <motion.div
            initial={globalAnimationsEnabled ? { opacity: 0 } : false}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.35, delay: 0.3 }}
            style={{
              borderColor: isDarkTheme ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.07)',
              color: `#${theme.subtitle}`,
            }}
            className="mt-6 pt-4 border-t text-xs leading-relaxed flex items-start gap-2"
          >
            <span className="font-bold shrink-0" style={{ color: `#${theme.accent}` }}>
              {tr('Заметки спикера:', 'Илтгэгчийн тэмдэглэл:', 'Speaker Notes:')}
            </span>
            <div>
              <ScientificMarkdown content={slide.speakerNotes} inlineOnly />
            </div>
          </motion.div>
        )}
      </motion.div>
    </AnimatePresence>
  );
};
