import React, { Suspense, useEffect, useState } from 'react';
import { ArrowRight, Send, Globe as GlobeIcon, Map as MapIcon, Compass, BrainCircuit, FlaskConical, Presentation, PenLine, BookCheck, Crown } from 'lucide-react';
import { ErrorBoundary } from './ErrorBoundary.tsx';
import { useLanguage } from '../i18n/LanguageContext.tsx';
import { lazyWithRetry } from '../utils/lazyWithRetry.ts';

const Globe3D = lazyWithRetry(() =>
  import('./Globe3D.tsx').then((m) => ({ default: m.Globe3D }))
);
const WorldMapExplorer = lazyWithRetry(() =>
  import('./WorldMapExplorer.tsx').then((m) => ({ default: m.WorldMapExplorer }))
);
const CelestialMap3D = lazyWithRetry(() =>
  import('./CelestialMap3D.tsx').then((m) => ({ default: m.CelestialMap3D }))
);
const ScientificMarkdown = lazyWithRetry(() =>
  import('./ScientificMarkdown.tsx').then((m) => ({ default: m.ScientificMarkdown }))
);

export type HeroObservatoryTab = 'globe' | 'worldmap' | 'celestial' | 'ai';

interface HeroSectionProps {
  onStartLearning: () => void;
  onOpenAiTeacher: (presetQuery?: string) => void;
  onOpenShivaLab?: () => void;
  onOpen3DLab?: () => void;
  onOpenWhiteboard?: () => void;
  onOpenExamPrep?: () => void;
  onOpenOgeMath?: () => void;
  onOpenChess?: () => void;
  onOpenGenerator?: () => void;
  onOpenJuryDemo?: () => void;
  onSelectCategory?: (category: string) => void;
  observatoryTabOverride?: { tab: HeroObservatoryTab; token: number } | null;
  isDarkMode?: boolean;
}

export const HeroSection: React.FC<HeroSectionProps> = ({
  onStartLearning,
  onOpenAiTeacher,
  onOpen3DLab,
  onOpenWhiteboard,
  onOpenExamPrep,
  onOpenOgeMath,
  onOpenChess,
  onOpenGenerator,
  onSelectCategory,
  observatoryTabOverride,
}) => {
  const [activeTab, setActiveTab] = useState<HeroObservatoryTab>('globe');
  const [customMiniInput, setCustomMiniInput] = useState('');
  const { t, tr } = useLanguage();

  useEffect(() => {
    if (observatoryTabOverride?.tab) {
      setActiveTab(observatoryTabOverride.tab);
    }
  }, [observatoryTabOverride]);

  const handleMiniSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (customMiniInput.trim()) {
      onOpenAiTeacher(customMiniInput.trim());
      setCustomMiniInput('');
    }
  };

  return (
    <section
      id="hero"
      className="relative pt-10 pb-14 lg:pt-16 lg:pb-20 border-b border-[#E2E8F0] dark:border-[#262A33] bg-[#FFFFFF] dark:bg-[#0B0C0E] bg-observatory-grid"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
          {/* Left Column: Editorial Lead & Single Focal Anchor */}
          <div className="lg:col-span-6 flex flex-col justify-between py-2">
            <div className="space-y-6">
              <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-[#64748B] dark:text-[#848077]">
                <span>{tr('Амаржаргал', 'Амаржаргал', 'Amarjargal')}</span>
                <span aria-hidden="true">·</span>
                <span>
                  {tr(
                    'Бесплатно на русском, монгольском и английском',
                    'Орос, монгол, англи хэлээр үнэгүй',
                    'Free in Russian, Mongolian, and English'
                  )}
                </span>
              </div>

              <h1
                className="font-serif font-bold tracking-tight text-[#0F172A] dark:text-[#F4F1EA] leading-[1.06] text-balance"
                style={{ fontSize: 'clamp(2.25rem, 4.1vw, 3.6rem)' }}
              >
                {t.heroTitleMain}{' '}
                <span className="italic font-semibold text-[#1D4ED8] dark:text-[#3B82F6]">
                  {t.heroTitleHighlight}
                </span>
              </h1>

              <p className="text-base sm:text-lg text-[#475569] dark:text-[#B8B3A8] max-w-xl leading-relaxed">
                {t.heroSubtitle}
              </p>

              {/* Primary CTA + Instant AI (No Login) */}
              <div className="flex flex-wrap items-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={onStartLearning}
                  className="px-6 py-3 rounded-lg bg-[#1D4ED8] dark:bg-[#3B82F6] hover:bg-[#1E40AF] dark:hover:bg-[#2563EB] text-white font-semibold text-sm transition-colors flex items-center gap-2 cursor-pointer whitespace-nowrap shrink-0"
                >
                  <span>{t.heroCtaStart}</span>
                  <ArrowRight className="w-4 h-4" />
                </button>

                <button
                  type="button"
                  onClick={() => onOpenAiTeacher()}
                  className="px-5 py-3 rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#121418] hover:border-[#1D4ED8] dark:hover:border-[#60A5FA] text-[#0F172A] dark:text-[#F4F1EA] font-semibold text-sm transition-colors flex items-center gap-2 cursor-pointer whitespace-nowrap shrink-0"
                >
                  <BrainCircuit className="w-4 h-4 text-[#1D4ED8] dark:text-[#3B82F6]" />
                  <span>{t.heroCtaTeacher}</span>
                </button>
              </div>

              <div className="text-[11px] font-mono text-[#059669] dark:text-[#34D399]">
                {tr(
                  '✓ Чат с ИИ-наставником работает сразу без авторизации · история и профиль сохраняются на устройстве',
                  '✓ AI багштай нэвтрэхгүйгээр шууд ярилцаж болно · түүх ба профайл төхөөрөмж дээр хадгалагдана',
                  '✓ AI mentor works immediately without sign-in · history and preferences persist on this device'
                )}
              </div>

              {/* Quiet Unboxed Quick-Jump Links for real student tasks */}
              {(onOpen3DLab || onOpenWhiteboard || onOpenExamPrep || onOpenGenerator) && (
                <div className="flex flex-wrap items-center gap-x-6 gap-y-2 pt-1 text-xs font-medium text-[#475569] dark:text-[#B8B3A8]">
                  {onOpenOgeMath && (
                    <button
                      type="button"
                      onClick={onOpenOgeMath}
                      className="inline-flex items-center gap-1.5 text-emerald-700 dark:text-emerald-400 hover:underline transition-colors cursor-pointer whitespace-nowrap shrink-0 font-semibold"
                    >
                      <BookCheck className="w-3.5 h-3.5" />
                      <span>
                        {tr('ОГЭ Матан · на 5', 'ОГЭ Математик · 5', 'OGE Math · Grade 5')}
                      </span>
                    </button>
                  )}
                  {onOpenExamPrep && (
                    <button
                      type="button"
                      onClick={onOpenExamPrep}
                      className="inline-flex items-center gap-1.5 text-[#1D4ED8] dark:text-[#60A5FA] hover:underline transition-colors cursor-pointer whitespace-nowrap shrink-0 font-semibold"
                    >
                      <BookCheck className="w-3.5 h-3.5" />
                      <span>
                        {tr('ОГЭ / ЕГЭ · ФИПИ', 'ОГЭ / ЕГЭ · ФИПИ', 'OGE / EGE · FIPI')}
                      </span>
                    </button>
                  )}
                  {onOpenWhiteboard && (
                    <button
                      type="button"
                      onClick={onOpenWhiteboard}
                      className="inline-flex items-center gap-1.5 hover:text-[#1D4ED8] dark:hover:text-[#60A5FA] transition-colors cursor-pointer whitespace-nowrap shrink-0"
                    >
                      <PenLine className="w-3.5 h-3.5 text-[#64748B] dark:text-[#848077]" />
                      <span>
                        {tr('Открыть доску', 'Самбар нээх', 'Open whiteboard')}
                      </span>
                    </button>
                  )}
                  {onOpenChess && (
                    <button
                      type="button"
                      onClick={onOpenChess}
                      className="inline-flex items-center gap-1.5 hover:text-[#81B64C] transition-colors cursor-pointer whitespace-nowrap shrink-0 font-semibold"
                    >
                      <Crown className="w-3.5 h-3.5 text-[#81B64C]" />
                      <span>
                        {tr('Шахматы', 'Шатар', 'Chess')}
                      </span>
                    </button>
                  )}
                  {onOpen3DLab && (
                    <button
                      type="button"
                      onClick={onOpen3DLab}
                      className="inline-flex items-center gap-1.5 hover:text-[#1D4ED8] dark:hover:text-[#60A5FA] transition-colors cursor-pointer whitespace-nowrap shrink-0"
                    >
                      <FlaskConical className="w-3.5 h-3.5 text-[#64748B] dark:text-[#848077]" />
                      <span>
                        {tr('3D-лаборатория', '3D лаборатори', '3D Lab')}
                      </span>
                    </button>
                  )}
                  {onOpenGenerator && (
                    <button
                      type="button"
                      onClick={onOpenGenerator}
                      className="inline-flex items-center gap-1.5 hover:text-[#1D4ED8] dark:hover:text-[#60A5FA] transition-colors cursor-pointer whitespace-nowrap shrink-0"
                    >
                      <Presentation className="w-3.5 h-3.5 text-[#64748B] dark:text-[#848077]" />
                      <span>
                        {tr('Сделать презентацию', 'Илтгэл бэлтгэх', 'Build a presentation')}
                      </span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setActiveTab('worldmap')}
                    className="inline-flex items-center gap-1.5 hover:text-[#1D4ED8] dark:hover:text-[#60A5FA] transition-colors cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <MapIcon className="w-3.5 h-3.5 text-[#64748B] dark:text-[#848077]" />
                    <span>{tr('Карта мира', 'Дэлхийн газрын зураг', 'World map')}</span>
                  </button>
                </div>
              )}
            </div>

            <div className="mt-8 pt-5 border-t border-[#E2E8F0] dark:border-[#262A33] space-y-4">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div>
                  <div className="font-mono text-lg font-bold text-[#0F172A] dark:text-[#F4F1EA] tabular-nums">8</div>
                  <div className="text-[11px] text-[#64748B] dark:text-[#848077]">
                    {tr('движков Core', 'Core хөдөлгүүр', 'Core engines')}
                  </div>
                </div>
                <div>
                  <div className="font-mono text-lg font-bold text-[#0F172A] dark:text-[#F4F1EA] tabular-nums">3D PBR</div>
                  <div className="text-[11px] text-[#64748B] dark:text-[#848077]">
                    {tr('лаборатории и робот', 'лаборатори ба робот', 'labs & 6-DoF arm')}
                  </div>
                </div>
                <div>
                  <div className="font-mono text-lg font-bold text-[#0F172A] dark:text-[#F4F1EA] tabular-nums">50+</div>
                  <div className="text-[11px] text-[#64748B] dark:text-[#848077]">
                    {tr('задач ОГЭ/ЕГЭ', 'ОГЭ/ЕГЭ бодлого', 'exam tasks')}
                  </div>
                </div>
                <div>
                  <div className="font-mono text-lg font-bold text-[#0F172A] dark:text-[#F4F1EA] tabular-nums">3</div>
                  <div className="text-[11px] text-[#64748B] dark:text-[#848077]">
                    {tr('языка RU / MN / EN', 'хэл RU / MN / EN', 'languages')}
                  </div>
                </div>
              </div>
              <p className="text-xs text-[#64748B] dark:text-[#848077] leading-relaxed">
                {tr(
                  'Human First: сначала ваша гипотеза или попытка, затем сократические вопросы, воспроизводимый журнал проверок (FNV-1a) и оценка прогресса без выдуманного IQ.',
                  'Human First: эхлээд таны таамаглал, дараа нь Сократын асуулт, давтагдах шалгалтын дэвтэр (FNV-1a) ба бодит өсөлт.',
                  'Human First: start with your own hypothesis, then Socratic guidance, reproducible checksummed lab records (FNV-1a), and honest non-IQ progress.'
                )}
              </p>
            </div>
          </div>

          {/* Right Column: Interactive Observatory Frame */}
          <div className="lg:col-span-6 flex flex-col justify-between rounded-2xl border border-[#E2E8F0] dark:border-[#262A33] bg-[#F8FAFC]/65 dark:bg-[#121418] p-3.5 sm:p-4">
            {/* Segmented Mode Switcher */}
            <div className="flex items-center overflow-x-auto border-b border-[#E2E8F0] dark:border-[#262A33] mb-3.5">
              <button
                type="button"
                onClick={() => setActiveTab('globe')}
                className={`px-3 py-2.5 text-xs font-semibold border-b-2 -mb-px transition-colors flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 ${
                  activeTab === 'globe'
                    ? 'border-[#1D4ED8] dark:border-[#3B82F6] text-[#0F172A] dark:text-[#F4F1EA]'
                    : 'border-transparent text-[#64748B] dark:text-[#848077] hover:text-[#0F172A] dark:hover:text-[#F4F1EA]'
                }`}
              >
                <GlobeIcon className="w-3.5 h-3.5" />
                <span>{tr('3D Глобус', '3D Дэлхий', '3D Globe')}</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('worldmap')}
                className={`px-3 py-2.5 text-xs font-semibold border-b-2 -mb-px transition-colors flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 ${
                  activeTab === 'worldmap'
                    ? 'border-[#1D4ED8] dark:border-[#3B82F6] text-[#0F172A] dark:text-[#F4F1EA]'
                    : 'border-transparent text-[#64748B] dark:text-[#848077] hover:text-[#0F172A] dark:hover:text-[#F4F1EA]'
                }`}
              >
                <MapIcon className="w-3.5 h-3.5" />
                <span>{tr('Карта мира', 'Газрын зураг', 'World Map')}</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('celestial')}
                className={`px-3 py-2.5 text-xs font-semibold border-b-2 -mb-px transition-colors flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 ${
                  activeTab === 'celestial'
                    ? 'border-[#1D4ED8] dark:border-[#3B82F6] text-[#0F172A] dark:text-[#F4F1EA]'
                    : 'border-transparent text-[#64748B] dark:text-[#848077] hover:text-[#0F172A] dark:hover:text-[#F4F1EA]'
                }`}
              >
                <Compass className="w-3.5 h-3.5" />
                <span>{tr('Звёздная карта', 'Одны зураг', 'Star Map')}</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('ai')}
                className={`px-3 py-2.5 text-xs font-semibold border-b-2 -mb-px transition-colors flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 ${
                  activeTab === 'ai'
                    ? 'border-[#1D4ED8] dark:border-[#3B82F6] text-[#0F172A] dark:text-[#F4F1EA]'
                    : 'border-transparent text-[#64748B] dark:text-[#848077] hover:text-[#0F172A] dark:hover:text-[#F4F1EA]'
                }`}
              >
                <BrainCircuit className="w-3.5 h-3.5" />
                <span>{tr('Репетитор', 'Багш', 'Tutor')}</span>
              </button>
            </div>

            {activeTab === 'globe' && (
              <div className="animate-fadeIn flex-1">
                <ErrorBoundary fallbackTitle={tr('3D-глобус временно недоступен', '3D дэлхий түр ачаалагдсангүй', '3D globe temporarily unavailable')}>
                  <Suspense fallback={<div className="w-full h-[460px] rounded-xl bg-[#F1F5F9] dark:bg-[#0B1220] border border-[#E2E8F0] dark:border-[#283852]" />}>
                    <Globe3D
                      onSelectCategory={onSelectCategory}
                      onExploreKnowledge={onStartLearning}
                    />
                  </Suspense>
                </ErrorBoundary>
              </div>
            )}

            {activeTab === 'worldmap' && (
              <div className="animate-fadeIn flex-1">
                <ErrorBoundary fallbackTitle={tr('Карта мира временно недоступна', 'Дэлхийн газрын зураг түр ачаалагдсангүй', 'World map temporarily unavailable')}>
                  <Suspense fallback={<div className="w-full h-[460px] rounded-xl bg-[#F1F5F9] dark:bg-[#0B1220] border border-[#E2E8F0] dark:border-[#283852]" />}>
                    <WorldMapExplorer
                      onSelectCategory={onSelectCategory}
                      onExploreKnowledge={onStartLearning}
                      onOpenAiTeacher={onOpenAiTeacher}
                    />
                  </Suspense>
                </ErrorBoundary>
              </div>
            )}

            {activeTab === 'celestial' && (
              <div className="animate-fadeIn flex-1">
                <ErrorBoundary fallbackTitle={tr('Звёздная карта временно недоступна', 'Одны зураг түр ачаалагдсангүй', 'Star map temporarily unavailable')}>
                  <Suspense fallback={<div className="w-full h-[460px] rounded-xl bg-[#070B14] border border-[#1E293B]" />}>
                    <CelestialMap3D
                      onSelectCategory={onSelectCategory}
                      onExploreKnowledge={onStartLearning}
                    />
                  </Suspense>
                </ErrorBoundary>
              </div>
            )}

            {activeTab === 'ai' && (
              <div className="w-full h-full min-h-[440px] rounded-xl bg-white dark:bg-[#0B0C0E] border border-[#E2E8F0] dark:border-[#262A33] p-5 sm:p-6 flex flex-col justify-between animate-fadeIn">
                <div>
                  <div className="flex items-center justify-between pb-4 border-b border-[#E2E8F0] dark:border-[#262A33] mb-5">
                    <div>
                      <h3 className="font-serif text-lg font-semibold text-[#0F172A] dark:text-[#F4F1EA]">
                        {tr('Архи · Пошаговый разбор', 'Архи · Алхамчилсан тайлбар', 'Archi · Step-by-step tutor')}
                      </h3>
                      <p className="text-xs text-[#64748B] dark:text-[#848077] mt-0.5">
                        {tr('Математика, физика, химия · формулы KaTeX', 'Математик, физик, хими · KaTeX томьёо', 'Math, physics, chemistry · KaTeX formulas')}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => onOpenAiTeacher()}
                      className="text-xs font-semibold text-[#1D4ED8] dark:text-[#3B82F6] hover:underline flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0"
                    >
                      <span>{tr('Открыть чат', 'Чат нээх', 'Open chat')}</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <div className="space-y-4 text-sm">
                    <div className="p-3.5 rounded-lg bg-[#F8FAFC] dark:bg-[#121418] text-[#0F172A] dark:text-[#F4F1EA]">
                      <div className="text-[11px] font-mono text-[#64748B] dark:text-[#848077] mb-1">
                        {tr('Пример разбора', 'Жишээ шинжилгээ', 'Sample breakdown')}
                      </div>
                      {tr(
                        'Почему первый закон Ньютона вводит понятие инерциальной системы отсчёта?',
                        'Ньютоны инерцийн хууль яагаад инерциал тооллын системийн ойлголтыг оруулдаг вэ?',
                        'Why does Newton’s First Law introduce the concept of an inertial reference frame?'
                      )}
                    </div>

                    <div className="p-4 rounded-lg border border-[#E2E8F0] dark:border-[#262A33] text-[#475569] dark:text-[#B8B3A8] leading-relaxed space-y-2">
                      <p>
                        {tr(
                          'Без внешней силы вектор скорости сохраняется — следствие однородности пространства. Причину имеет не движение, а его изменение:',
                          'Гадны хүч үйлчлэхгүй бол хурдны вектор хадгалагдана — орон зайн нэгэн төрлийн шинжийн үр дагавар. Хөдөлгөөн биш, түүний өөрчлөлт л шалтгаантай:',
                          'Without a net external force, velocity remains constant—a consequence of spatial homogeneity. Change in motion, not motion itself, requires a cause:'
                        )}
                      </p>
                      <div className="pt-1 text-[#0F172A] dark:text-[#F4F1EA]">
                        <Suspense fallback={<span className="font-mono text-xs">∑ F = 0 ⇒ dp/dt = 0 ⇒ v = const</span>}>
                          <ScientificMarkdown content="$\\sum \\vec{F} = 0 \\implies \\frac{d\\vec{p}}{dt} = 0 \\implies \\vec{v} = \\text{const}$" />
                        </Suspense>
                      </div>
                    </div>
                  </div>
                </div>

                <form
                  onSubmit={handleMiniSubmit}
                  className="mt-6 pt-4 border-t border-[#E2E8F0] dark:border-[#262A33] flex gap-2"
                >
                  <input
                    type="text"
                    value={customMiniInput}
                    onChange={(e) => setCustomMiniInput(e.target.value)}
                    placeholder={t.heroAiPlaceholder}
                    className="flex-1 bg-[#FFFFFF] dark:bg-[#121418] border border-[#E2E8F0] dark:border-[#262A33] rounded-lg px-3.5 py-2.5 text-sm text-[#0F172A] dark:text-[#F4F1EA] placeholder-[#64748B] dark:placeholder-[#848077] focus:outline-none focus:border-[#1D4ED8] dark:focus:border-[#3B82F6]"
                  />
                  <button
                    type="submit"
                    aria-label={tr('Отправить', 'Илгээх', 'Send')}
                    className="px-4 py-2.5 rounded-lg bg-[#1D4ED8] dark:bg-[#3B82F6] hover:bg-[#1E40AF] dark:hover:bg-[#2563EB] text-white font-semibold text-sm transition-colors cursor-pointer flex items-center gap-1.5 shrink-0"
                  >
                    <Send className="w-4 h-4" />
                  </button>
                </form>
              </div>
            )}
          </div>
        </div>

        {/* Full-Width 4-Column Unboxed Observatory Strip */}
        <div className="mt-12 pt-8 border-t border-[#E2E8F0] dark:border-[#262A33] grid grid-cols-2 sm:grid-cols-4 gap-6">
          <div>
            <div className="font-mono text-2xl sm:text-3xl font-semibold tabular-nums text-[#0F172A] dark:text-[#F4F1EA]">
              700+
            </div>
            <div className="text-xs text-[#64748B] dark:text-[#848077] mt-1">
              {tr('Научных открытий в архиве', 'Шинжлэх ухааны нээлт', 'Scientific discoveries archived')}
            </div>
          </div>
          <div>
            <div className="font-mono text-2xl sm:text-3xl font-semibold tabular-nums text-[#0F172A] dark:text-[#F4F1EA]">
              2 280
            </div>
            <div className="text-xs text-[#64748B] dark:text-[#848077] mt-1">
              {tr('Уроков с формулами KaTeX', 'KaTeX томьёотой хичээл', 'Lessons with KaTeX formulas')}
            </div>
          </div>
          <div>
            <div className="font-mono text-2xl sm:text-3xl font-semibold tabular-nums text-[#0F172A] dark:text-[#F4F1EA]">
              18
            </div>
            <div className="text-xs text-[#64748B] dark:text-[#848077] mt-1">
              {tr('Учебных предметов', 'Хичээлийн салбар', 'School & college subjects')}
            </div>
          </div>
          <div>
            <div className="font-mono text-2xl sm:text-3xl font-semibold tabular-nums text-[#0F172A] dark:text-[#F4F1EA]">
              3
            </div>
            <div className="text-xs text-[#64748B] dark:text-[#848077] mt-1">
              {tr('Языка: русский, монгольский, английский', 'Хэл: орос, монгол, англи', 'Languages: RU, MN, EN')}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
