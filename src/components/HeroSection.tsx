import React, { Suspense, useState } from 'react';
import { ArrowRight, Send, Globe as GlobeIcon, Sparkles, BrainCircuit, Award } from 'lucide-react';
import { Globe3D } from './Globe3D.tsx';
import { ErrorBoundary } from './ErrorBoundary.tsx';
import { useLanguage } from '../i18n/LanguageContext.tsx';
import { lazyWithRetry } from '../utils/lazyWithRetry.ts';

const CelestialMap3D = lazyWithRetry(() =>
  import('./CelestialMap3D.tsx').then((m) => ({ default: m.CelestialMap3D }))
);
const ScientificMarkdown = lazyWithRetry(() =>
  import('./ScientificMarkdown.tsx').then((m) => ({ default: m.ScientificMarkdown }))
);

interface HeroSectionProps {
  onStartLearning: () => void;
  onOpenAiTeacher: (presetQuery?: string) => void;
  onOpenShivaLab?: () => void;
  onOpen3DLab?: () => void;
  onOpenJuryDemo?: () => void;
  onSelectCategory?: (category: string) => void;
  isDarkMode?: boolean;
}

export const HeroSection: React.FC<HeroSectionProps> = ({
  onStartLearning,
  onOpenAiTeacher,
  onOpenShivaLab,
  onOpen3DLab,
  onOpenJuryDemo,
  onSelectCategory,
}) => {
  const [activeTab, setActiveTab] = useState<'globe' | 'celestial' | 'ai'>('globe');
  const [customMiniInput, setCustomMiniInput] = useState('');
  const { lang, t } = useLanguage();
  const isMn = lang === 'mn';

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
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-mono text-[#64748B] dark:text-[#848077]">
                <span>{isMn ? 'Амаржаргал' : 'Амаржаргал'}</span>
                <span aria-hidden="true">·</span>
                <span>
                  {isMn
                    ? 'Хүн нэгдүгээрт — Хиймэл оюун хоёрдугаарт'
                    : 'Human First · AI Second'}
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

              {/* Single Dominant Primary CTA + 1 Crisp Secondary CTA */}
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
                  className="px-5 py-3 rounded-lg border border-[#E2E8F0] dark:border-[#262A33] bg-white dark:bg-[#121418] hover:border-[#0F172A] dark:hover:border-[#F4F1EA] text-[#0F172A] dark:text-[#F4F1EA] font-semibold text-sm transition-colors flex items-center gap-2 cursor-pointer whitespace-nowrap shrink-0"
                >
                  <BrainCircuit className="w-4 h-4 text-[#1D4ED8] dark:text-[#3B82F6]" />
                  <span>{t.heroCtaTeacher}</span>
                </button>
              </div>

              {/* Quiet Unboxed Quick-Jump Links */}
              {(onOpen3DLab || onOpenShivaLab || onOpenJuryDemo) && (
                <div className="flex flex-wrap items-center gap-x-6 gap-y-2 pt-1 text-xs font-medium text-[#475569] dark:text-[#B8B3A8]">
                  {onOpen3DLab && (
                    <button
                      type="button"
                      onClick={onOpen3DLab}
                      className="inline-flex items-center gap-1.5 text-[#1D4ED8] dark:text-[#60A5FA] hover:underline transition-colors cursor-pointer whitespace-nowrap shrink-0 font-semibold"
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>{isMn ? '3D Физик & Хими лаб →' : '3D-лаба: пружины, динамометр и колбы →'}</span>
                    </button>
                  )}
                  {onOpenShivaLab && (
                    <button
                      type="button"
                      onClick={onOpenShivaLab}
                      className="inline-flex items-center gap-1.5 hover:text-[#1D4ED8] dark:hover:text-[#60A5FA] transition-colors cursor-pointer whitespace-nowrap shrink-0"
                    >
                      <Sparkles className="w-3.5 h-3.5 text-[#1D4ED8] dark:text-[#3B82F6]" />
                      <span>{isMn ? 'SHIVA 3D Лаборатори нээх →' : 'Открыть 3D-среду SHIVA →'}</span>
                    </button>
                  )}
                  {onOpenJuryDemo && (
                    <button
                      type="button"
                      onClick={onOpenJuryDemo}
                      className="inline-flex items-center gap-1.5 hover:text-[#1D4ED8] dark:hover:text-[#60A5FA] transition-colors cursor-pointer whitespace-nowrap shrink-0"
                    >
                      <Award className="w-3.5 h-3.5 text-[#1D4ED8] dark:text-[#3B82F6]" />
                      <span>{isMn ? 'Шүүгчдийн 4 үе шаттай демо →' : 'Демо для жюри (4 акта) →'}</span>
                    </button>
                  )}
                </div>
              )}
            </div>

            <div className="mt-8 pt-5 border-t border-[#E2E8F0] dark:border-[#262A33] text-xs text-[#64748B] dark:text-[#848077] leading-relaxed">
              {isMn
                ? 'Зорилго: бэлэн хариу хуулах биш, харин физикийн болон математикийн хуулийг анхдагч зарчмаас нь бие даан нээх сэтгэлгээг төлөвшүүлэх.'
                : 'Принцип работы: сначала ваша собственная гипотеза и попытка вывода, затем точные наводящие вопросы, контрпримеры и проверка границ модели.'}
            </div>
          </div>

          {/* Right Column: Interactive Observatory Frame */}
          <div className="lg:col-span-6 flex flex-col justify-between rounded-2xl border border-[#E2E8F0] dark:border-[#262A33] bg-[#F8FAFC]/65 dark:bg-[#121418] p-3.5 sm:p-4">
            {/* Segmented Mode Switcher */}
            <div className="flex items-center border-b border-[#E2E8F0] dark:border-[#262A33] mb-3.5">
              <button
                type="button"
                onClick={() => setActiveTab('globe')}
                className={`px-3.5 py-2.5 text-xs font-semibold border-b-2 -mb-px transition-colors flex items-center gap-2 cursor-pointer whitespace-nowrap shrink-0 ${
                  activeTab === 'globe'
                    ? 'border-[#1D4ED8] dark:border-[#3B82F6] text-[#0F172A] dark:text-[#F4F1EA]'
                    : 'border-transparent text-[#64748B] dark:text-[#848077] hover:text-[#0F172A] dark:hover:text-[#F4F1EA]'
                }`}
              >
                <GlobeIcon className="w-3.5 h-3.5" />
                <span>{isMn ? '3D Дэлхий' : '3D Глобус'}</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('celestial')}
                className={`px-3.5 py-2.5 text-xs font-semibold border-b-2 -mb-px transition-colors flex items-center gap-2 cursor-pointer whitespace-nowrap shrink-0 ${
                  activeTab === 'celestial'
                    ? 'border-[#1D4ED8] dark:border-[#3B82F6] text-[#0F172A] dark:text-[#F4F1EA]'
                    : 'border-transparent text-[#64748B] dark:text-[#848077] hover:text-[#0F172A] dark:hover:text-[#F4F1EA]'
                }`}
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>{isMn ? 'Одны зураг' : 'Звёздная карта'}</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('ai')}
                className={`px-3.5 py-2.5 text-xs font-semibold border-b-2 -mb-px transition-colors flex items-center gap-2 cursor-pointer whitespace-nowrap shrink-0 ${
                  activeTab === 'ai'
                    ? 'border-[#1D4ED8] dark:border-[#3B82F6] text-[#0F172A] dark:text-[#F4F1EA]'
                    : 'border-transparent text-[#64748B] dark:text-[#848077] hover:text-[#0F172A] dark:hover:text-[#F4F1EA]'
                }`}
              >
                <BrainCircuit className="w-3.5 h-3.5" />
                <span>{isMn ? 'Архи Багш' : 'ИИ Архи'}</span>
              </button>
            </div>

            {activeTab === 'globe' && (
              <div className="animate-fadeIn flex-1">
                <ErrorBoundary fallbackTitle="3D-глобус временно недоступен">
                  <Globe3D
                    onSelectCategory={onSelectCategory}
                    onExploreKnowledge={onStartLearning}
                  />
                </ErrorBoundary>
              </div>
            )}

            {activeTab === 'celestial' && (
              <div className="animate-fadeIn flex-1">
                <ErrorBoundary fallbackTitle="Звёздная карта временно недоступна">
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
                        {isMn ? 'Архи Багш' : 'Архи · Наставник от Первых Принципов'}
                      </h3>
                      <p className="text-xs text-[#64748B] dark:text-[#848077] font-mono mt-0.5">
                        12 режимов · KaTeX · RU / MN / EN
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => onOpenAiTeacher()}
                      className="text-xs font-semibold text-[#1D4ED8] dark:text-[#3B82F6] hover:underline flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0"
                    >
                      <span>{isMn ? 'Нээх' : 'Открыть чат'}</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <div className="space-y-4 text-sm">
                    <div className="p-3.5 rounded-lg bg-[#F8FAFC] dark:bg-[#121418] text-[#0F172A] dark:text-[#F4F1EA]">
                      <div className="text-[11px] font-mono text-[#64748B] dark:text-[#848077] mb-1">
                        {isMn ? 'Жишээ асуулт' : 'Пример разбора'}
                      </div>
                      {isMn
                        ? 'Ньютоны инерцийн хууль яагаад орчлон ертөнцийн суурь зарчим болдог вэ?'
                        : 'Почему первый закон Ньютона вводит понятие инерциальной системы отсчёта?'}
                    </div>

                    <div className="p-4 rounded-lg border border-[#E2E8F0] dark:border-[#262A33] text-[#475569] dark:text-[#B8B3A8] leading-relaxed space-y-2">
                      <p>
                        {isMn
                          ? 'Галилей ба Ньютон хоёр хөдөлгөөнийг биш, харин хурдатгалыг шалтгаантай холбосон. Нийлбэр хүч тэг бол импульс хадгалагдана:'
                          : 'Без внешней силы вектор скорости сохраняется — следствие однородности пространства. Причину имеет не движение, а его изменение:'}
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
                    aria-label={isMn ? 'Илгээх' : 'Отправить'}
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
              {isMn ? 'Шинжлэх ухааны нээлт' : 'Научных открытий в архиве'}
            </div>
          </div>
          <div>
            <div className="font-mono text-2xl sm:text-3xl font-semibold tabular-nums text-[#0F172A] dark:text-[#F4F1EA]">
              2 280
            </div>
            <div className="text-xs text-[#64748B] dark:text-[#848077] mt-1">
              {isMn ? 'KaTeX томьёотой хичээл' : 'Уроков с формулами KaTeX'}
            </div>
          </div>
          <div>
            <div className="font-mono text-2xl sm:text-3xl font-semibold tabular-nums text-[#0F172A] dark:text-[#F4F1EA]">
              101
            </div>
            <div className="text-xs text-[#64748B] dark:text-[#848077] mt-1">
              {isMn ? 'Архи-гийн мэргэшсэн агент' : 'Специализированный профиль Архи'}
            </div>
          </div>
          <div>
            <div className="font-mono text-2xl sm:text-3xl font-semibold tabular-nums text-[#1D4ED8] dark:text-[#3B82F6]">
              7 + SHIVA
            </div>
            <div className="text-xs text-[#64748B] dark:text-[#848077] mt-1">
              {isMn ? 'Симулятор ба 3D экосистем' : 'Лабораторий и 3D-мир жизни'}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
