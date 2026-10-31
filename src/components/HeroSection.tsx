import React, { useState } from 'react';
import { 
  Sparkles, ArrowRight, BookOpen, Send, Compass, ShieldCheck, 
  BrainCircuit, Globe as GlobeIcon, GraduationCap 
} from 'lucide-react';
import { Globe3D } from './Globe3D.tsx';
import { useLanguage } from '../i18n/LanguageContext.tsx';

interface HeroSectionProps {
  onStartLearning: () => void;
  onOpenAiTeacher: (presetQuery?: string) => void;
  onSelectCategory?: (category: string) => void;
}

export const HeroSection: React.FC<HeroSectionProps> = ({
  onStartLearning,
  onOpenAiTeacher,
  onSelectCategory,
}) => {
  const [activeTab, setActiveTab] = useState<'globe' | 'ai'>('globe');
  const [interactiveStep, setInteractiveStep] = useState<number>(1);
  const [customMiniInput, setCustomMiniInput] = useState('');
  const { lang, t } = useLanguage();

  const handleMiniSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (customMiniInput.trim()) {
      onOpenAiTeacher(customMiniInput.trim());
      setCustomMiniInput('');
    }
  };

  const isMn = lang === 'mn';

  return (
    <section id="hero" className="relative pt-12 pb-20 md:pt-20 md:pb-28 overflow-hidden bg-radial-aurora bg-grid-mesh">
      {/* Background ambient glowing orbs */}
      <div className="absolute top-10 left-1/4 w-[500px] h-[500px] bg-indigo-600/15 rounded-full blur-3xl pointer-events-none -z-10 animate-floatOrb" />
      <div className="absolute top-1/3 right-10 w-[420px] h-[420px] bg-violet-600/15 rounded-full blur-3xl pointer-events-none -z-10 animate-pulseGlow" />
      <div className="absolute -bottom-20 left-1/3 w-[600px] h-[300px] bg-cyan-500/10 rounded-full blur-3xl pointer-events-none -z-10" />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid lg:grid-cols-12 gap-12 lg:gap-8 items-center">
          {/* Left Column: Hero Text & CTAs */}
          <div className="lg:col-span-7 space-y-8 text-center lg:text-left">
            {/* Top Badge */}
            <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-slate-900/90 border border-amber-500/40 text-amber-300 text-xs sm:text-sm font-semibold shadow-lg shadow-amber-500/10 backdrop-blur-md">
              <span className="flex h-2 w-2 rounded-full bg-amber-400 animate-pulse" />
              <span>{t.heroTopBadge}</span>
            </div>

            {/* Main Headline with multi-color gradient */}
            <h1 className="text-4xl sm:text-5xl md:text-6xl font-black tracking-tight text-white leading-[1.12]">
              {t.heroTitleMain} <br />
              <span className="bg-gradient-to-r from-indigo-400 via-violet-300 to-cyan-300 bg-clip-text text-transparent">
                {t.heroTitleHighlight}
              </span>
            </h1>

            {/* Subtitle */}
            <p className="text-lg sm:text-xl text-slate-300 max-w-2xl mx-auto lg:mx-0 font-normal leading-relaxed">
              {t.heroSubtitle}
            </p>

            {/* CTAs */}
            <div className="flex flex-wrap items-center justify-center lg:justify-start gap-4 pt-2">
              <button
                onClick={onStartLearning}
                className="group relative px-7 py-4 rounded-2xl bg-gradient-to-r from-indigo-600 via-indigo-500 to-violet-600 hover:from-indigo-500 hover:to-violet-500 text-white font-bold text-base shadow-xl shadow-indigo-600/30 hover:shadow-indigo-600/50 hover:scale-[1.02] active:scale-[0.98] transition-all flex items-center gap-2.5 cursor-pointer"
              >
                <GraduationCap className="w-5 h-5 text-indigo-200" />
                <span>{t.heroCtaStart}</span>
                <ArrowRight className="w-5 h-5 group-hover:translate-x-1.5 transition-transform" />
              </button>

              <button
                onClick={() => onOpenAiTeacher()}
                className="px-7 py-4 rounded-2xl bg-slate-900/90 hover:bg-slate-800 text-slate-100 hover:text-white font-bold text-base border border-slate-700 hover:border-indigo-500/50 hover:scale-[1.02] active:scale-[0.98] transition-all flex items-center gap-2.5 cursor-pointer shadow-lg backdrop-blur-md"
              >
                <Sparkles className="w-5 h-5 text-indigo-400" />
                <span>{t.heroCtaTeacher}</span>
              </button>
            </div>

            {/* Indicators */}
            <div className="pt-2 flex flex-wrap items-center justify-center lg:justify-start gap-3 text-xs sm:text-sm text-slate-300 font-medium">
              <div className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-slate-900/80 border border-slate-800 shadow-sm backdrop-blur-md">
                <Compass className="w-4 h-4 text-cyan-400" />
                <span>{t.heroBadgeDiscoveries}</span>
              </div>
              <div className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-slate-900/80 border border-slate-800 shadow-sm backdrop-blur-md">
                <BookOpen className="w-4 h-4 text-violet-400" />
                <span>{t.heroBadgeCategories}</span>
              </div>
              <div className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-slate-900/80 border border-slate-800 shadow-sm backdrop-blur-md">
                <ShieldCheck className="w-4 h-4 text-emerald-400" />
                <span>{t.heroBadgeAssistant}</span>
              </div>
            </div>
          </div>

          {/* Right Column: Interactive 3D Earth Globe or AI Assistant */}
          <div className="lg:col-span-5 flex flex-col items-center">
            {/* View Switcher Tabs */}
            <div className="mb-4 inline-flex items-center p-1 rounded-2xl bg-slate-900/90 border border-slate-800 backdrop-blur-md shadow-lg">
              <button
                onClick={() => setActiveTab('globe')}
                className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2 cursor-pointer ${
                  activeTab === 'globe'
                    ? 'bg-gradient-to-r from-indigo-600 to-cyan-600 text-white shadow-md shadow-indigo-600/30'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <GlobeIcon className="w-3.5 h-3.5 text-cyan-300" />
                <span>{isMn ? '3D Дэлхий' : '3D Земля'}</span>
              </button>
              <button
                onClick={() => setActiveTab('ai')}
                className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2 cursor-pointer ${
                  activeTab === 'ai'
                    ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/30'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <BrainCircuit className="w-3.5 h-3.5 text-indigo-300" />
                <span>{isMn ? 'Хиймэл оюун' : 'ИИ-Учитель'}</span>
              </button>
            </div>

            {activeTab === 'globe' ? (
              <div className="w-full flex justify-center animate-fadeIn">
                <Globe3D 
                  onSelectCategory={onSelectCategory}
                  onExploreKnowledge={onStartLearning}
                />
              </div>
            ) : (
              <div className="relative w-full max-w-md rounded-3xl bg-slate-950/80 backdrop-blur-xl border border-indigo-500/30 shadow-2xl shadow-indigo-950/60 p-6 transition-all hover:border-indigo-500/50 animate-fadeIn">
                {/* Card Header */}
                <div className="flex items-center justify-between pb-4 border-b border-slate-800 mb-4">
                  <div className="flex items-center gap-3">
                    <div className="relative">
                      <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-indigo-600 to-violet-500 flex items-center justify-center shadow-md shadow-indigo-600/30">
                        <BrainCircuit className="w-5 h-5 text-white" />
                      </div>
                      <span className="absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full bg-emerald-400 ring-2 ring-slate-950 animate-pulse" />
                    </div>
                    <div>
                      <h3 className="font-bold text-sm text-white flex items-center gap-2">
                        {isMn ? 'Архи Багш' : 'ИИ-учитель Архи'}
                        <span className="text-[10px] font-extrabold px-1.5 py-0.5 rounded-full bg-indigo-500/20 text-indigo-300 border border-indigo-500/30">
                          v3.8 Ultra
                        </span>
                      </h3>
                      <p className="text-[11px] text-emerald-400 font-semibold flex items-center gap-1">
                        ● {isMn ? 'Онлайн · Бүх асуултад хариулна' : 'Онлайн · Отвечает на любые вопросы'}
                      </p>
                    </div>
                  </div>
                  <button
                    onClick={() => onOpenAiTeacher()}
                    className="text-xs text-indigo-400 hover:text-indigo-300 font-semibold flex items-center gap-1 cursor-pointer hover:underline"
                  >
                    {isMn ? 'Чат' : 'Чат'} <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>

                {/* Chat simulation */}
                <div className="space-y-3.5 text-xs sm:text-sm">
                  <div className="flex justify-end">
                    <div className="bg-gradient-to-r from-indigo-600 to-violet-600 text-white rounded-2xl rounded-tr-xs px-4 py-2.5 max-w-[85%] shadow-md">
                      {isMn ? 'Ньютоны 1-р хуулийг энгийнээр тайлбарлаж өгнө үү' : 'Объясни закон Ньютона простыми словами'}
                    </div>
                  </div>

                  <div className="flex justify-start">
                    <div className="bg-slate-900/90 text-slate-200 border border-slate-800 rounded-2xl rounded-tl-xs px-4 py-3 max-w-[92%] space-y-2 shadow-sm">
                      <div className="flex items-center gap-1.5 text-[11px] font-bold text-indigo-400">
                        <Sparkles className="w-3.5 h-3.5" /> {isMn ? 'Ньютоны инерцийн хууль' : 'Первый закон Ньютона'}
                      </div>
                      <p className="leading-relaxed text-slate-300">
                        {isMn 
                          ? 'Ньютоны 1-р хууль (инерци): Гадны хүч үйлчлэхгүй бол аливаа бие тайван эсвэл шулуун замаар жигд хөдөлсөөр байдаг...' 
                          : 'Первый закон Ньютона — закон инерции: тело остаётся в покое или движется равномерно прямолинейно, пока внешняя сила не изменит это состояние…'}
                      </p>
                    </div>
                  </div>

                  {interactiveStep === 1 && (
                    <div className="pt-1 flex flex-col items-start gap-2">
                      <button
                        onClick={() => setInteractiveStep(2)}
                        className="px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-cyan-300 hover:text-cyan-200 border border-cyan-500/40 text-xs font-semibold flex items-center gap-2 transition-all cursor-pointer group shadow-sm"
                      >
                        <span>💡 {isMn ? 'Амьдрал дээрх жишээг харуул' : 'Приведи пример из жизни'}</span>
                        <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
                      </button>
                    </div>
                  )}

                  {interactiveStep === 2 && (
                    <div className="space-y-3 animate-fadeIn">
                      <div className="flex justify-end">
                        <div className="bg-gradient-to-r from-indigo-600 to-violet-600 text-white rounded-2xl rounded-tr-xs px-4 py-2 max-w-[85%]">
                          {isMn ? 'Амьдрал дээрх жишээ' : 'Приведи пример из жизни'}
                        </div>
                      </div>
                      <div className="flex justify-start">
                        <div className="bg-slate-900/90 text-slate-200 border border-slate-800 rounded-2xl rounded-tl-xs px-4 py-3 max-w-[92%] space-y-1.5">
                          <p className="leading-relaxed text-slate-300">
                            {isMn
                              ? '🚗 Автобус гэнэт тоормослоход зорчигчид инерцийн улмаас урагш шидэгддэг. Тийм ч учраас хамгаалалтын бүс амь нас авардаг!'
                              : '🚗 Когда автобус резко тормозит, тело продолжает двигаться вперёд по инерции. Именно поэтому ремни безопасности спасают жизни!'}
                          </p>
                        </div>
                      </div>
                    </div>
                  )}
                </div>

                {/* Input Form */}
                <form onSubmit={handleMiniSubmit} className="mt-4 pt-3 border-t border-slate-800 flex gap-2">
                  <input
                    type="text"
                    value={customMiniInput}
                    onChange={(e) => setCustomMiniInput(e.target.value)}
                    placeholder={t.heroAiPlaceholder}
                    className="flex-1 bg-slate-900/90 border border-slate-700/80 rounded-xl px-3.5 py-2.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500 transition-colors"
                  />
                  <button
                    type="submit"
                    className="px-3.5 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center justify-center shadow-md shadow-indigo-600/30"
                  >
                    <Send className="w-3.5 h-3.5" />
                  </button>
                </form>
              </div>
            )}
          </div>
        </div>

        {/* Platform in Numbers */}
        <div className="mt-20 pt-10 border-t border-slate-800/80">
          <div className="text-center mb-8">
            <h2 className="text-xs uppercase font-extrabold tracking-widest text-slate-400">
              {isMn ? 'Платформын үндсэн үзүүлэлт' : 'Платформа в цифрах'}
            </h2>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 sm:gap-6">
            <div className="p-6 rounded-2xl bg-slate-900/50 backdrop-blur-md border border-slate-800 hover:border-indigo-500/40 transition-all hover:-translate-y-1 text-center shadow-lg">
              <div className="text-3xl sm:text-4xl font-black text-indigo-400 mb-1">700+</div>
              <div className="text-sm font-bold text-slate-200">{isMn ? 'Шинжлэх ухааны нээлт' : 'Научных открытий'}</div>
              <div className="text-xs text-slate-400 mt-1">{isMn ? 'Бүрэн тайлбар, зохиогчтой' : 'С описаниями и авторами'}</div>
            </div>

            <div className="p-6 rounded-2xl bg-slate-900/50 backdrop-blur-md border border-slate-800 hover:border-violet-500/40 transition-all hover:-translate-y-1 text-center shadow-lg">
              <div className="text-3xl sm:text-4xl font-black text-violet-400 mb-1">12</div>
              <div className="text-sm font-bold text-slate-200">{isMn ? 'Суурь чиглэл' : 'Категорий знаний'}</div>
              <div className="text-xs text-slate-400 mt-1">{isMn ? 'Квантаас хэл шинжлэл хүртэл' : 'От квантов до языков'}</div>
            </div>

            <div className="p-6 rounded-2xl bg-slate-900/50 backdrop-blur-md border border-slate-800 hover:border-cyan-500/40 transition-all hover:-translate-y-1 text-center shadow-lg">
              <div className="text-3xl sm:text-4xl font-black text-cyan-400 mb-1">2 280</div>
              <div className="text-sm font-bold text-slate-200">{isMn ? 'Хичээлийн хөтөлбөр' : 'Уроков и лекций'}</div>
              <div className="text-xs text-slate-400 mt-1">{isMn ? 'Томьёоны KaTeX баталгаатай' : 'С формулами и доказательствами'}</div>
            </div>

            <div className="p-6 rounded-2xl bg-slate-900/50 backdrop-blur-md border border-slate-800 hover:border-emerald-500/40 transition-all hover:-translate-y-1 text-center shadow-lg">
              <div className="text-3xl sm:text-4xl font-black text-emerald-400 mb-1">24/7</div>
              <div className="text-sm font-bold text-slate-200">{isMn ? 'Хиймэл оюун туслах' : 'AI-помощник онлайн'}</div>
              <div className="text-xs text-slate-400 mt-1">{isMn ? 'Шуурхай хариулагч' : 'Мгновенные ответы'}</div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
