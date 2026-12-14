import React, { useState } from 'react';
import { ArrowRight, Send, Globe as GlobeIcon, Sparkles, BrainCircuit } from 'lucide-react';
import { Globe3D } from './Globe3D.tsx';
import { CelestialMap3D } from './CelestialMap3D.tsx';
import { useLanguage } from '../i18n/LanguageContext.tsx';

interface HeroSectionProps {
  onStartLearning: () => void;
  onOpenAiTeacher: (presetQuery?: string) => void;
  onOpenShivaLab?: () => void;
  onSelectCategory?: (category: string) => void;
  isDarkMode?: boolean;
}

export const HeroSection: React.FC<HeroSectionProps> = ({
  onStartLearning,
  onOpenAiTeacher,
  onOpenShivaLab,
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
      className="relative pt-10 pb-16 lg:pt-16 lg:pb-20 border-b border-[#E2E8F0] dark:border-[#262A33] bg-[#FFFFFF] dark:bg-[#0B0C0E] bg-observatory-grid"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
          {/* Left Column: Editorial Lead */}
          <div className="lg:col-span-6 flex flex-col justify-between py-2">
            <div className="space-y-6">
              {/* Unboxed Editorial Kicker */}
              <p className="text-xs font-mono uppercase tracking-[0.16em] text-[#64748B] dark:text-[#848077]">
                {isMn
                  ? 'Амаржаргал · Нээлттэй мэдлэгийн сан'
                  : 'Амаржаргал · Открытая научная обсерватория'}
              </p>

              {/* Editorial Serif Headline */}
              <h1 className="font-serif text-4xl sm:text-5xl lg:text-[3.5rem] font-bold tracking-tight text-[#0F172A] dark:text-[#F4F1EA] leading-[1.08]">
                {t.heroTitleMain}{' '}
                <span className="italic font-semibold text-[#1D4ED8] dark:text-[#3B82F6]">
                  {t.heroTitleHighlight}
                </span>
              </h1>

              {/* Editorial Subtitle */}
              <p className="text-base sm:text-lg text-[#475569] dark:text-[#B8B3A8] max-w-xl leading-relaxed">
                {t.heroSubtitle}
              </p>

              {/* Actions */}
              <div className="flex flex-wrap items-center gap-3 pt-2">
                <button
                  onClick={onStartLearning}
                  className="px-6 py-3 rounded-lg bg-[#1D4ED8] dark:bg-[#3B82F6] hover:bg-[#1E40AF] dark:hover:bg-[#2563EB] text-white font-semibold text-sm transition-colors flex items-center gap-2 cursor-pointer"
                >
                  <span>{t.heroCtaStart}</span>
                  <ArrowRight className="w-4 h-4" />
                </button>

                <button
                  onClick={() => onOpenAiTeacher()}
                  className="px-6 py-3 rounded-lg border border-[#E2E8F0] dark:border-[#262A33] bg-white dark:bg-[#121418] hover:border-[#0F172A] dark:hover:border-[#F4F1EA] text-[#0F172A] dark:text-[#F4F1EA] font-semibold text-sm transition-colors flex items-center gap-2 cursor-pointer"
                >
                  <BrainCircuit className="w-4 h-4 text-[#1D4ED8] dark:text-[#3B82F6]" />
                  <span>{t.heroCtaTeacher}</span>
                </button>

                {onOpenShivaLab && (
                  <button
                    onClick={onOpenShivaLab}
                    className="px-5 py-3 rounded-lg border border-[#E2E8F0] dark:border-cyan-500/40 bg-white dark:bg-[#090D1A] hover:border-[#2563EB] dark:hover:border-cyan-400 text-[#0F172A] dark:text-cyan-200 font-semibold text-sm transition-colors flex items-center gap-2 cursor-pointer shadow-sm"
                  >
                    <Sparkles className="w-4 h-4 text-[#2563EB] dark:text-cyan-400" />
                    <span>SHIVA 3D Lab</span>
                  </button>
                )}
              </div>
            </div>

            {/* Unboxed Hairline Stat Strip */}
            <div className="mt-10 pt-6 border-t border-[#E2E8F0] dark:border-[#262A33] grid grid-cols-2 sm:grid-cols-4 gap-6">
              <div>
                <div className="font-mono text-2xl font-semibold tabular-nums text-[#0F172A] dark:text-[#F4F1EA]">
                  700+
                </div>
                <div className="text-xs text-[#64748B] dark:text-[#848077] mt-0.5">
                  {isMn ? 'Шинжлэх ухааны нээлт' : 'Открытий в архиве'}
                </div>
              </div>
              <div>
                <div className="font-mono text-2xl font-semibold tabular-nums text-[#0F172A] dark:text-[#F4F1EA]">
                  12
                </div>
                <div className="text-xs text-[#64748B] dark:text-[#848077] mt-0.5">
                  {isMn ? 'Салбар ухаан' : 'Дисциплин науки'}
                </div>
              </div>
              <div>
                <div className="font-mono text-2xl font-semibold tabular-nums text-[#0F172A] dark:text-[#F4F1EA]">
                  2 280
                </div>
                <div className="text-xs text-[#64748B] dark:text-[#848077] mt-0.5">
                  {isMn ? 'Хичээлийн сэдэв' : 'Уроков с KaTeX'}
                </div>
              </div>
              <div>
                <div className="font-mono text-2xl font-semibold tabular-nums text-[#1D4ED8] dark:text-[#3B82F6]">
                  24/7
                </div>
                <div className="text-xs text-[#64748B] dark:text-[#848077] mt-0.5">
                  {isMn ? 'Архи туслах' : 'Архи на связи'}
                </div>
              </div>
            </div>
          </div>

          {/* Right Column: Interactive Observatory Frame */}
          <div className="lg:col-span-6 flex flex-col justify-between">
            {/* Rectangular Segmented Switcher */}
            <div className="flex items-center border-b border-[#E2E8F0] dark:border-[#262A33] mb-4">
              <button
                onClick={() => setActiveTab('globe')}
                className={`px-4 py-2.5 text-xs font-semibold border-b-2 -mb-px transition-colors flex items-center gap-2 cursor-pointer ${
                  activeTab === 'globe'
                    ? 'border-[#1D4ED8] dark:border-[#3B82F6] text-[#0F172A] dark:text-[#F4F1EA]'
                    : 'border-transparent text-[#64748B] dark:text-[#848077] hover:text-[#0F172A] dark:hover:text-[#F4F1EA]'
                }`}
              >
                <GlobeIcon className="w-3.5 h-3.5" />
                <span>{isMn ? '3D Дэлхий' : '3D Глобус'}</span>
              </button>
              <button
                onClick={() => setActiveTab('celestial')}
                className={`px-4 py-2.5 text-xs font-semibold border-b-2 -mb-px transition-colors flex items-center gap-2 cursor-pointer ${
                  activeTab === 'celestial'
                    ? 'border-[#1D4ED8] dark:border-[#3B82F6] text-[#0F172A] dark:text-[#F4F1EA]'
                    : 'border-transparent text-[#64748B] dark:text-[#848077] hover:text-[#0F172A] dark:hover:text-[#F4F1EA]'
                }`}
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>{isMn ? 'Одны зураг' : 'Звёздная карта'}</span>
              </button>
              <button
                onClick={() => setActiveTab('ai')}
                className={`px-4 py-2.5 text-xs font-semibold border-b-2 -mb-px transition-colors flex items-center gap-2 cursor-pointer ${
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
              <div className="animate-fadeIn">
                <Globe3D
                  onSelectCategory={onSelectCategory}
                  onExploreKnowledge={onStartLearning}
                />
              </div>
            )}

            {activeTab === 'celestial' && (
              <div className="animate-fadeIn">
                <CelestialMap3D
                  onSelectCategory={onSelectCategory}
                  onExploreKnowledge={onStartLearning}
                />
              </div>
            )}

            {activeTab === 'ai' && (
              <div className="w-full h-full min-h-[460px] rounded-xl bg-white dark:bg-[#121418] border border-[#E2E8F0] dark:border-[#262A33] p-6 flex flex-col justify-between animate-fadeIn">
                <div>
                  <div className="flex items-center justify-between pb-4 border-b border-[#E2E8F0] dark:border-[#262A33] mb-5">
                    <div>
                      <h3 className="font-serif text-lg font-semibold text-[#0F172A] dark:text-[#F4F1EA]">
                        {isMn ? 'Архи Багш' : 'Архи · Наставник от Первых Принципов'}
                      </h3>
                      <p className="text-xs text-[#64748B] dark:text-[#848077] font-mono mt-0.5">
                        3.8 Ultra · KaTeX · RU / MN / EN
                      </p>
                    </div>
                    <button
                      onClick={() => onOpenAiTeacher()}
                      className="text-xs font-semibold text-[#1D4ED8] dark:text-[#3B82F6] hover:underline flex items-center gap-1 cursor-pointer"
                    >
                      <span>{isMn ? 'Нээх' : 'Открыть чат'}</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <div className="space-y-4 text-sm">
                    <div className="p-3.5 rounded-lg bg-[#F8FAFC] dark:bg-[#1A1D23] text-[#0F172A] dark:text-[#F4F1EA]">
                      <div className="text-[11px] font-mono uppercase tracking-wider text-[#64748B] dark:text-[#848077] mb-1">
                        {isMn ? 'Жишээ асуулт' : 'Пример разбора'}
                      </div>
                      {isMn
                        ? 'Ньютоны инерцийн хууль яагаад орчлон ертөнцийн суурь зарчим болдог вэ?'
                        : 'Почему первый закон Ньютона вводит понятие инерциальной системы отсчёта?'}
                    </div>

                    <div className="p-4 rounded-lg border border-[#E2E8F0] dark:border-[#262A33] text-[#475569] dark:text-[#B8B3A8] leading-relaxed">
                      <p>
                        {isMn
                          ? 'Галилей ба Ньютон хоёр хөдөлгөөнийг биш, харин хурдатгалыг (өөрчлөлтийг) шалтгаантай холбосон. Хэрэв бие дээр нийлбэр хүч тэг бол хурд өөрчлөгдөхгүй — өөрөөр хэлбэл орон зайн симметр хадгалагдана.'
                          : 'Без внешней силы сохраняется вектор скорости. Это следствие однородности пространства: физика не меняется при равномерном прямолинейном движении, поэтому причину имеет не само движение, а лишь его изменение — ускорение.'}
                      </p>
                    </div>
                  </div>
                </div>

                <form onSubmit={handleMiniSubmit} className="mt-6 pt-4 border-t border-[#E2E8F0] dark:border-[#262A33] flex gap-2">
                  <input
                    type="text"
                    value={customMiniInput}
                    onChange={(e) => setCustomMiniInput(e.target.value)}
                    placeholder={t.heroAiPlaceholder}
                    className="flex-1 bg-[#FFFFFF] dark:bg-[#0B0C0E] border border-[#E2E8F0] dark:border-[#262A33] rounded-lg px-3.5 py-2.5 text-sm text-[#0F172A] dark:text-[#F4F1EA] placeholder-[#64748B] dark:placeholder-[#848077] focus:outline-none focus:border-[#1D4ED8] dark:focus:border-[#3B82F6]"
                  />
                  <button
                    type="submit"
                    className="px-4 py-2.5 rounded-lg bg-[#1D4ED8] dark:bg-[#3B82F6] hover:bg-[#1E40AF] dark:hover:bg-[#2563EB] text-white font-semibold text-sm transition-colors cursor-pointer flex items-center gap-1.5"
                  >
                    <Send className="w-4 h-4" />
                  </button>
                </form>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
};
