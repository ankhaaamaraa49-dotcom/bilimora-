import React, { useState } from 'react';
import { 
  Sparkles, Presentation, Layers, Globe, Users, Target, 
  CheckCircle2, RefreshCw, Zap, Crown, Lock, AlertCircle,
  BookOpen, Search, Eye, X, Type, Mic
} from 'lucide-react';
import type { PresentationFontFamily, TemplateId, UserPlan } from '../../types.ts';
import { PRESENTATION_FONTS } from '../../data/presentationFonts.ts';
import { 
  PRESENTATION_TEMPLATES_CATALOG, 
  PRESENTATION_TEMPLATE_CATEGORIES, 
  type PresentationTemplateExample 
} from '../../data/presentationTemplates.ts';

interface SlidesGeneratorProps {
  onGenerate: (topic: string, options: {
    slidesCount: number;
    template: TemplateId;
    audience: string;
    goal: string;
    aspectRatio: '16:9' | '4:3';
    stylePreset: string;
    fontFamily?: PresentationFontFamily;
  }) => Promise<void>;
  isGenerating: boolean;
  userPlan?: UserPlan;
  requestsRemaining?: number;
  maxRequests?: number;
  hasUsedTrial?: boolean;
  onOpenPricing?: () => void;
  initialTopic?: string;
}

const TEMPLATES: { id: TemplateId; name: string; desc: string; color: string }[] = [
  { id: 'theme-dark', name: '🌟 Тёмный Графит', desc: 'Обсидиановый фон с неоновой типографикой', color: 'bg-[#0a0f1d]' },
  { id: 'theme-bento', name: '🍱 Модульная Бенто-Сетка', desc: 'Стеклянные карточки и четкая иерархия', color: 'bg-[#0f172a]' },
  { id: 'theme-ivory', name: '🏛️ Слоновая Кость', desc: 'Академический стандарт с сапфировыми акцентами', color: 'bg-[#fbfbfa]' },
  { id: 'theme-biotech', name: '🌿 Изумрудный Биотех', desc: 'Природная палитра для экологии и науки', color: 'bg-[#022c22]' },
  { id: 'theme-cyber', name: '⚡ Квантум & Технологии', desc: 'Футуристический космический стиль', color: 'bg-[#0b0b1a]' },
  { id: 'theme-academic', name: '🔬 Академический Чистый', desc: 'Строгая швейцарская типографика', color: 'bg-white' },
  { id: 'theme-nova', name: '🌌 Неоновая Nova (Presenton)', desc: 'Лазурные неоновые градиенты для технологий', color: 'bg-[#081225]' },
  { id: 'theme-momentum', name: '🚀 Моментум (Presenton)', desc: 'Бизнес-стиль с королевским кобальтом', color: 'bg-[#f8fafc]' },
  { id: 'theme-verdant', name: '🍃 Вердант (Presenton)', desc: 'Органический хвойный стиль для природы', color: 'bg-[#f4f7f4]' },
  { id: 'theme-dynamic', name: '🔥 Динамичный Уголь (Presenton)', desc: 'Обсидиан с пламенным янтарным акцентом', color: 'bg-[#171717]' },
  { id: 'theme-pulse', name: '🩺 Клинический Пульс (Presenton)', desc: 'Кристальный стиль для медицины и науки', color: 'bg-[#f0f7ff]' },
  { id: 'theme-executive', name: '👑 Лидерский Аметист (Presenton)', desc: 'Королевский аметист для стратегических презентаций', color: 'bg-[#0f0a1c]' },
];

const STYLE_PRESETS: { id: string; label: string; desc: string }[] = [
  { id: 'Академический', label: 'Академический', desc: 'Доказательства, термины, формулы и источники' },
  { id: 'TED-выступление', label: 'TED-выступление', desc: 'Живой нарратив, сильные метафоры и сторителлинг' },
  { id: 'Стартап и Питч-дек', label: 'Стартап / Питч-дек', desc: 'Проблема, решение, цифры рынка и выводы' },
  { id: 'Урок для школы', label: 'Школьный урок', desc: 'Понятные аналогии, наглядные этапы и вопросы' },
  { id: 'Научный отчёт', label: 'Научный отчёт', desc: 'Методология, графики, сравнения и выводы' },
];

export const SlidesGenerator: React.FC<SlidesGeneratorProps> = ({ 
  onGenerate, 
  isGenerating,
  userPlan = 'free',
  requestsRemaining = 15,
  maxRequests = 15,
  hasUsedTrial = false,
  onOpenPricing,
  initialTopic,
}) => {
  // Mode: 'templates' (Catalog of presentation examples) or 'custom' (Builder from scratch)
  const [activeTab, setActiveTab] = useState<'templates' | 'custom'>('templates');
  
  // Trial PRO status: new free users can make 1 presentation with up to 10 slides
  const canUseTrialPro = userPlan === 'free' && !hasUsedTrial;

  // Custom builder form state
  const [topic, setTopic] = useState(initialTopic || 'Изобретения XIX века и промышленная революция');
  const [slidesCount, setSlidesCount] = useState<number>(() => (userPlan === 'free' ? (canUseTrialPro ? 8 : 6) : 8));
  const [selectedTemplate, setSelectedTemplate] = useState<TemplateId>('theme-dark');
  const [stylePreset, setStylePreset] = useState<string>('Академический');
  const [fontFamily, setFontFamily] = useState<PresentationFontFamily>('montserrat');
  const [audience, setAudience] = useState('Студенты и исследователи');
  const [goal, setGoal] = useState('Образовательный обзор и анализ влияния');
  const [aspectRatio, setAspectRatio] = useState<'16:9' | '4:3'>('16:9');

  // Template catalog filter & search
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  
  // Modal for viewing template slide preview outline
  const [previewTemplate, setPreviewTemplate] = useState<PresentationTemplateExample | null>(null);

  // Maximum allowed slides per plan (30 slides fully unlocked for everyone)
  const maxSlidesForPlan = 30;
  const isSlideCountLocked = false;

  const handleSlidesCountChange = (val: number) => {
    setSlidesCount(val);
  };

  // Select a pre-made template example and prepare form or generate
  const handleSelectTemplate = (item: PresentationTemplateExample, immediateGenerate: boolean = false) => {
    const adjustedSlideCount = item.recommendedSlides;
    setTopic(item.prompt);
    setSlidesCount(adjustedSlideCount);
    setSelectedTemplate(item.templateStyle);
    setAudience(item.audience);
    setGoal(item.goal);

    if (immediateGenerate) {
      if (requestsRemaining <= 0 && onOpenPricing) {
        onOpenPricing();
        return;
      }
      onGenerate(item.prompt, {
        slidesCount: adjustedSlideCount,
        template: item.templateStyle,
        audience: item.audience,
        goal: item.goal,
        aspectRatio,
        stylePreset,
        fontFamily,
      });
    } else {
      setActiveTab('custom');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!topic.trim()) return;

    // Check request quota
    if (requestsRemaining <= 0) {
      if (onOpenPricing) onOpenPricing();
      return;
    }

    // Check plan slide limit
    if (isSlideCountLocked) {
      if (onOpenPricing) onOpenPricing();
      return;
    }

    await onGenerate(topic.trim(), {
      slidesCount,
      template: selectedTemplate,
      audience,
      goal,
      aspectRatio,
      stylePreset,
      fontFamily,
    });
  };

  // Filter templates catalog
  const filteredTemplates = PRESENTATION_TEMPLATES_CATALOG.filter((item) => {
    const matchesCategory = selectedCategory === 'all' || item.category === selectedCategory;
    const matchesQuery = !searchQuery.trim() || 
      item.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.subtitle.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.tags.some(t => t.toLowerCase().includes(searchQuery.toLowerCase()));
    return matchesCategory && matchesQuery;
  });

  return (
    <div className="max-w-4xl mx-auto p-6 sm:p-8 rounded-3xl bg-white border border-slate-200 shadow-lg relative">
      {/* Top Banner: Limits and Plan Status */}
      <div className="mb-6 p-4 rounded-2xl bg-slate-50 border border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className={`w-10 h-10 rounded-xl flex items-center justify-center font-bold text-lg shadow-xs shrink-0 ${
            userPlan === 'ultra'
              ? 'bg-blue-600 text-white'
              : userPlan === 'pro'
              ? 'bg-amber-400 text-slate-950'
              : 'bg-white text-slate-700 border border-slate-200'
          }`}>
            {userPlan === 'ultra' ? <Crown className="w-5 h-5 text-amber-200" /> : userPlan === 'pro' ? <Zap className="w-5 h-5 text-slate-950 fill-current" /> : '🆓'}
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-xs font-black uppercase tracking-wider text-slate-900">
                Тариф: {userPlan === 'ultra' ? '👑 ULTRA (1000 зап./день)' : userPlan === 'pro' ? '⭐ PRO (100 зап./день)' : 'Нормальный (15 зап./день)'}
              </span>
              <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                userPlan === 'ultra'
                  ? 'bg-blue-50 text-blue-700 border border-blue-200'
                  : userPlan === 'pro'
                  ? 'bg-amber-50 text-amber-800 border border-amber-200'
                  : 'bg-white text-slate-600 border border-slate-200'
              }`}>
                Лимит: до {maxSlidesForPlan} слайдов
              </span>
            </div>
            <p className="text-[11px] text-slate-500 flex items-center gap-1.5 mt-0.5">
              <span>Осталось генераций сегодня:</span>
              <strong className={requestsRemaining > 0 ? 'text-emerald-700 font-extrabold' : 'text-rose-600 font-extrabold'}>
                {requestsRemaining} из {maxRequests}
              </strong>
            </p>
          </div>
        </div>

        {/* Open Access & Quota Indicator */}
        <div className="px-3.5 py-1.5 rounded-xl text-xs font-bold bg-white border border-slate-200 text-slate-700 flex items-center gap-2 shrink-0">
          <span className="w-2 h-2 rounded-full bg-emerald-500" />
          <span>Запросы: {requestsRemaining} / {maxRequests}</span>
        </div>
      </div>

      {/* Header and Title */}
      <div className="flex items-center justify-between gap-3 mb-6 pb-4 border-b border-slate-200 flex-wrap">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-2xl bg-blue-600 flex items-center justify-center shadow-sm shrink-0">
            <Presentation className="w-6 h-6 text-white" />
          </div>
          <div>
            <h2 className="text-xl font-black text-slate-900 flex items-center gap-2">
              Генератор Презентаций
              <span className="text-[10px] uppercase font-extrabold px-2 py-0.5 rounded bg-blue-50 text-blue-700 border border-blue-200">
                Студия
              </span>
            </h2>
            <p className="text-xs text-slate-500">
              Готовые примеры шаблонов или создание презентации по вашей произвольной теме
            </p>
          </div>
        </div>

        {/* Segmented Mode Tabs: Templates Catalog vs Custom Topic */}
        <div className="flex items-center bg-slate-100 p-1.5 rounded-2xl border border-slate-200">
          <button
            type="button"
            onClick={() => setActiveTab('templates')}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
              activeTab === 'templates'
                ? 'bg-blue-600 text-white shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <BookOpen className="w-3.5 h-3.5" />
            <span>Каталог шаблонов ({PRESENTATION_TEMPLATES_CATALOG.length})</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('custom')}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
              activeTab === 'custom'
                ? 'bg-blue-600 text-white shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>Свой запрос</span>
          </button>
        </div>
      </div>

      {isGenerating && activeTab === 'templates' && (
        <div className="mb-6 p-4 rounded-2xl bg-blue-50/70 border border-blue-200 space-y-2.5 animate-fadeIn">
          <div className="flex items-center gap-2 text-xs text-blue-700 font-bold">
            <RefreshCw className="w-4 h-4 animate-spin text-blue-600 shrink-0" />
            <span>{`Создаём презентацию (${slidesCount} слайдов)…`}</span>
          </div>
          <div className="w-full bg-slate-200 rounded-full h-1.5 overflow-hidden">
            <div className="bg-blue-600 h-full rounded-full transition-all duration-500 w-[85%]" />
          </div>
        </div>
      )}

      {/* VIEW 1: CATALOG OF TEMPLATES & EXAMPLES */}
      {activeTab === 'templates' && (
        <div className="space-y-5 animate-fadeIn">
          {/* Subheader and Search */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
            <div>
              <h3 className="text-sm font-extrabold text-slate-900 flex items-center gap-1.5">
                <span>Выберите готовый шаблон презентации</span>
                <span className="text-[11px] font-normal text-slate-500">
                  (с продуманной структурой, фактами и оформлением)
                </span>
              </h3>
            </div>
            <div className="relative min-w-[240px]">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Поиск по теме, автору..."
                className="w-full pl-9 pr-3 py-1.5 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:border-blue-500"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-800"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>

          {/* Category Chips Filter */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-thin">
            {PRESENTATION_TEMPLATE_CATEGORIES.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => setSelectedCategory(cat.id)}
                className={`whitespace-nowrap px-3 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer border ${
                  selectedCategory === cat.id
                    ? 'bg-blue-50 border-blue-500 text-blue-700'
                    : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-white hover:text-slate-900'
                }`}
              >
                <span>{cat.icon}</span>
                <span>{cat.label}</span>
              </button>
            ))}
          </div>

          {/* Templates Grid Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {filteredTemplates.map((item) => (
              <div
                key={item.id}
                className="group relative rounded-2xl bg-slate-50 border border-slate-200 hover:border-blue-300 hover:bg-white p-4 transition-all duration-200 hover:shadow-md flex flex-col justify-between"
              >
                <div>
                  {/* Card Header & Badge */}
                  <div className="flex items-center justify-between gap-2 mb-2.5">
                    <span className="px-2.5 py-0.5 rounded-full bg-blue-50 border border-blue-200 text-blue-700 text-[10px] font-bold">
                      {item.categoryLabel}
                    </span>
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-50 border border-amber-200 text-amber-800">
                      {item.badge}
                    </span>
                  </div>

                  {/* Title & Subtitle */}
                  <h4 className="text-sm font-extrabold text-slate-900 group-hover:text-blue-700 transition-colors line-clamp-1 mb-1">
                    {item.title}
                  </h4>
                  <p className="text-xs text-slate-600 line-clamp-2 mb-3">
                    {item.subtitle}
                  </p>

                  {/* Tags */}
                  <div className="flex flex-wrap gap-1.5 mb-3">
                    {item.tags.slice(0, 3).map((tag, tIdx) => (
                      <span key={tIdx} className="text-[10px] font-medium px-2 py-0.5 rounded-md bg-white text-slate-600 border border-slate-200">
                        #{tag}
                      </span>
                    ))}
                    <span className="text-[10px] font-medium px-2 py-0.5 rounded-md bg-blue-50 text-blue-700 border border-blue-200">
                      {item.templateStyleName}
                    </span>
                  </div>

                  {/* Slides Count Indicator */}
                  <div className="flex items-center justify-between text-xs text-slate-600 bg-white p-2.5 rounded-xl border border-slate-200 mb-3">
                    <span className="flex items-center gap-1.5">
                      <Layers className="w-3.5 h-3.5 text-blue-600" />
                      <span>Структура: <strong>{item.recommendedSlides} слайдов</strong></span>
                    </span>
                    <button
                      type="button"
                      onClick={() => setPreviewTemplate(item)}
                      className="text-blue-600 hover:text-blue-700 text-[11px] font-bold flex items-center gap-1 cursor-pointer transition-colors"
                    >
                      <Eye className="w-3 h-3" />
                      <span>Смотреть структуру</span>
                    </button>
                  </div>
                </div>

                {/* Card Action Buttons */}
                <div className="pt-2 border-t border-slate-200 flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleSelectTemplate(item, false)}
                    className="flex-1 py-2 px-3 rounded-xl bg-white hover:bg-slate-100 text-slate-800 text-xs font-bold transition-colors border border-slate-200 hover:border-slate-300 flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <span>Настроить</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSelectTemplate(item, true)}
                    disabled={isGenerating || requestsRemaining <= 0}
                    className="flex-1 py-2 px-3 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold transition-all shadow-xs flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>Быстрый запуск</span>
                  </button>
                </div>
              </div>
            ))}
          </div>

          {filteredTemplates.length === 0 && (
            <div className="p-8 text-center bg-slate-50 rounded-2xl border border-slate-200">
              <p className="text-sm text-slate-600 mb-2">Шаблонов по запросу «{searchQuery}» не найдено.</p>
              <button
                type="button"
                onClick={() => { setSearchQuery(''); setSelectedCategory('all'); }}
                className="text-xs text-blue-600 font-bold hover:underline"
              >
                Сбросить фильтры
              </button>
            </div>
          )}
        </div>
      )}

      {/* VIEW 2: CUSTOM TOPIC & BUILDER */}
      {activeTab === 'custom' && (
        <form onSubmit={handleSubmit} className="space-y-6 animate-fadeIn">
          {/* Quick Preset Chips */}
          <div className="space-y-1.5">
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-500">
              Быстрые темы из каталога:
            </label>
            <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-thin">
              {PRESENTATION_TEMPLATES_CATALOG.slice(0, 6).map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleSelectTemplate(item, false)}
                  className="whitespace-nowrap px-2.5 py-1 rounded-lg bg-slate-50 border border-slate-200 hover:border-blue-400 text-[11px] text-slate-700 hover:text-blue-700 transition-all cursor-pointer flex items-center gap-1"
                >
                  <span>{item.category === 'space' ? '🚀' : item.category === 'ai' ? '💻' : item.category === 'science' ? '🔬' : item.category === 'biology' ? '🌿' : item.category === 'history' ? '📜' : '💼'}</span>
                  <span>{item.title.split(':')[0]}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Topic Input */}
          <div className="space-y-2">
            <label className="block text-xs font-bold uppercase tracking-wider text-blue-700">
              Тема или описание презентации *
            </label>
            <textarea
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              rows={3}
              placeholder="Например: История освоения космоса от запуска первого спутника до миссий на Марс..."
              className="w-full rounded-2xl bg-slate-50 border border-slate-200 p-4 text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:border-blue-500 transition-colors"
              required
            />
          </div>

          {/* Grid settings */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {/* Slides count with plan limits indicator */}
            <div className="space-y-1.5">
              <label className="block text-xs font-bold text-slate-700 flex items-center justify-between">
                <span className="flex items-center gap-1.5">
                  <Layers className="w-4 h-4 text-blue-600" />
                  <span>Количество слайдов</span>
                </span>
                {isSlideCountLocked && (
                  <span className="text-[10px] text-amber-700 font-extrabold flex items-center gap-1">
                    <Lock className="w-3 h-3" /> Нужен {slidesCount > 14 ? 'ULTRA' : 'PRO'}
                  </span>
                )}
              </label>
              <select
                value={slidesCount}
                onChange={(e) => handleSlidesCountChange(Number(e.target.value))}
                className={`w-full rounded-xl bg-slate-50 border p-3 text-sm text-slate-900 focus:outline-none transition-colors ${
                  isSlideCountLocked ? 'border-amber-400 bg-amber-50 text-amber-900' : 'border-slate-200 focus:border-blue-500'
                }`}
              >
                <option value={6}>6 слайдов (Краткий обзор)</option>
                <option value={8}>8 слайдов (Стандартный)</option>
                <option value={10}>10 слайдов (Развернутый)</option>
                <option value={12}>12 слайдов (Тематический)</option>
                <option value={14}>14 слайдов (Углубленный)</option>
                <option value={18}>18 слайдов (Полный курс)</option>
                <option value={24}>24 слайда (Академический)</option>
                <option value={30}>30 слайдов (Максимальный)</option>
              </select>
            </div>

            {/* Aspect Ratio */}
            <div className="space-y-1.5">
              <label className="block text-xs font-bold text-slate-700 flex items-center gap-1.5">
                <Globe className="w-4 h-4 text-blue-600" />
                <span>Формат экрана</span>
              </label>
              <select
                value={aspectRatio}
                onChange={(e) => setAspectRatio(e.target.value as '16:9' | '4:3')}
                className="w-full rounded-xl bg-slate-50 border border-slate-200 p-3 text-sm text-slate-900 focus:outline-none focus:border-blue-500"
              >
                <option value="16:9">16:9 (Широкоформатный)</option>
                <option value="4:3">4:3 (Классический)</option>
              </select>
            </div>

            {/* Target Audience */}
            <div className="space-y-1.5">
              <label className="block text-xs font-bold text-slate-700 flex items-center gap-1.5">
                <Users className="w-4 h-4 text-blue-600" />
                <span>Аудитория</span>
              </label>
              <input
                type="text"
                value={audience}
                onChange={(e) => setAudience(e.target.value)}
                placeholder="Школьники, студенты, жюри..."
                className="w-full rounded-xl bg-slate-50 border border-slate-200 p-3 text-sm text-slate-900 focus:outline-none focus:border-blue-500"
              />
            </div>

            {/* Goal */}
            <div className="space-y-1.5">
              <label className="block text-xs font-bold text-slate-700 flex items-center gap-1.5">
                <Target className="w-4 h-4 text-amber-600" />
                <span>Цель презентации</span>
              </label>
              <input
                type="text"
                value={goal}
                onChange={(e) => setGoal(e.target.value)}
                placeholder="Защита проекта, урок, доклад..."
                className="w-full rounded-xl bg-slate-50 border border-slate-200 p-3 text-sm text-slate-900 focus:outline-none focus:border-blue-500"
              />
            </div>
          </div>

          {requestsRemaining <= 0 && (
            <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 flex items-center gap-3 text-xs text-slate-700 animate-fadeIn">
              <AlertCircle className="w-4 h-4 text-slate-500 shrink-0" />
              <span>
                Дневной лимит {maxRequests} запросов на сегодня исчерпан. Лимит автоматически обновится завтра в 00:00.
              </span>
            </div>
          )}

          {/* Tone / Presentation Format & Typography Pairings */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <label className="block text-xs font-bold uppercase tracking-wider text-blue-700 flex items-center gap-1.5">
                <Mic className="w-3.5 h-3.5" />
                <span>Подача и драматургия</span>
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {STYLE_PRESETS.map((preset) => {
                  const isActive = stylePreset === preset.id;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => setStylePreset(preset.id)}
                      className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                        isActive
                          ? 'bg-blue-50 border-blue-500 text-blue-900'
                          : 'bg-slate-50 border-slate-200 text-slate-700 hover:border-slate-300'
                      }`}
                    >
                      <div className="text-xs font-bold">{preset.label}</div>
                      <div className="text-[10px] text-slate-500 line-clamp-1 mt-0.5">{preset.desc}</div>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-2">
              <label className="block text-xs font-bold uppercase tracking-wider text-blue-700 flex items-center gap-1.5">
                <Type className="w-3.5 h-3.5" />
                <span>Шрифтовая пара</span>
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {PRESENTATION_FONTS.map((f) => {
                  const isActive = fontFamily === f.id;
                  return (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => setFontFamily(f.id)}
                      className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                        isActive
                          ? 'bg-blue-50 border-blue-500 text-blue-900'
                          : 'bg-slate-50 border-slate-200 text-slate-700 hover:border-slate-300'
                      }`}
                    >
                      <div className="text-xs font-bold" style={{ fontFamily: f.titleFont }}>
                        {f.name}
                      </div>
                      <div className="text-[10px] text-slate-500 line-clamp-1 mt-0.5">{f.badge}</div>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Template Archetype Selector */}
          <div className="space-y-3">
            <label className="block text-xs font-bold uppercase tracking-wider text-blue-700">
              Выберите стиль оформления (Archetype)
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              {TEMPLATES.map((tpl) => {
                const isSelected = selectedTemplate === tpl.id;
                return (
                  <button
                    key={tpl.id}
                    type="button"
                    onClick={() => setSelectedTemplate(tpl.id)}
                    className={`p-3.5 rounded-2xl text-left transition-all border flex flex-col justify-between cursor-pointer relative ${
                      isSelected
                        ? 'bg-blue-50/70 border-blue-500 shadow-xs ring-2 ring-blue-500/20'
                        : 'bg-slate-50 border-slate-200 hover:border-slate-300 hover:bg-white'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-2">
                      <span className={`w-4 h-4 rounded-full border border-slate-300 ${tpl.color}`} />
                      {isSelected && <CheckCircle2 className="w-4 h-4 text-blue-600" />}
                    </div>
                    <div>
                      <h4 className="text-xs font-extrabold text-slate-900 mb-0.5">{tpl.name}</h4>
                      <p className="text-[10px] text-slate-500 line-clamp-2">{tpl.desc}</p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Submit Button & Progress Indicator */}
          <div className="pt-2">
            {isGenerating ? (
              <div className="p-5 rounded-2xl bg-blue-50/70 border border-blue-200 space-y-3 animate-fadeIn">
                <div className="flex items-center justify-between text-xs gap-2">
                  <div className="flex items-center gap-2 text-blue-700 font-bold">
                    <RefreshCw className="w-4 h-4 animate-spin text-blue-600 shrink-0" />
                    <span>{`Формируем логику, факты и верстаем ${slidesCount} слайдов…`}</span>
                  </div>
                  <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-white text-blue-700 border border-blue-200 font-bold shrink-0">
                    {stylePreset} · {aspectRatio}
                  </span>
                </div>

                <div className="w-full bg-slate-200 rounded-full h-2 overflow-hidden">
                  <div className="bg-blue-600 h-full rounded-full transition-all duration-500 w-[85%]" />
                </div>

                <div className="flex flex-wrap items-center justify-between text-[11px] text-slate-600 gap-1 pt-1">
                  <span className="text-blue-800">
                    Подбираем достоверные данные, графики, сравнения и архивные иллюстрации…
                  </span>
                  <span className="text-[10px] text-slate-500 font-medium">
                    Проверка структуры и макетов
                  </span>
                </div>
              </div>
            ) : (
              <button
                type="submit"
                disabled={!topic.trim() || requestsRemaining <= 0}
                className={`w-full py-4 rounded-2xl font-extrabold text-base shadow-sm transition-all flex items-center justify-center gap-2.5 cursor-pointer ${
                  requestsRemaining <= 0
                    ? 'bg-slate-100 text-slate-400 cursor-not-allowed border border-slate-200'
                    : 'bg-blue-600 hover:bg-blue-700 text-white'
                }`}
              >
                {requestsRemaining <= 0 ? (
                  <>
                    <AlertCircle className="w-5 h-5 text-slate-400" />
                    <span>Лимит запросов исчерпан (обновится завтра)</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="w-5 h-5" />
                    <span>Создать презентацию ({slidesCount} слайдов)</span>
                  </>
                )}
              </button>
            )}
          </div>
        </form>
      )}

      {/* POPUP: Template Slide Outline Preview Modal */}
      {previewTemplate && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/45 backdrop-blur-sm animate-fadeIn">
          <div className="relative w-full max-w-2xl max-h-[85vh] flex flex-col rounded-3xl bg-white border border-slate-200 shadow-2xl p-6 overflow-hidden">
            {/* Modal Header */}
            <div className="flex items-start justify-between pb-4 border-b border-slate-200 gap-3">
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <span className="px-2.5 py-0.5 rounded-full bg-blue-50 border border-blue-200 text-blue-700 text-[10px] font-bold">
                    {previewTemplate.categoryLabel}
                  </span>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-50 border border-amber-200 text-amber-800">
                    {previewTemplate.badge}
                  </span>
                  <span className="text-[10px] text-slate-500">
                    {previewTemplate.recommendedSlides} слайдов
                  </span>
                </div>
                <h3 className="text-base font-extrabold text-slate-900">
                  {previewTemplate.title}
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  {previewTemplate.subtitle}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPreviewTemplate(null)}
                className="p-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-500 hover:text-slate-900 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Slides Outline List */}
            <div className="flex-1 overflow-y-auto py-4 space-y-2.5 pr-1">
              <div className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">
                План и структура слайдов:
              </div>
              {previewTemplate.previewOutline.map((slide) => (
                <div
                  key={slide.slideNumber}
                  className="p-3 rounded-xl bg-slate-50 border border-slate-200 flex items-start gap-3"
                >
                  <div className="w-6 h-6 rounded-lg bg-blue-50 text-blue-700 border border-blue-200 font-bold text-xs flex items-center justify-center shrink-0">
                    {slide.slideNumber}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2">
                      <h5 className="text-xs font-bold text-slate-900 truncate">
                        {slide.title}
                      </h5>
                      <span className="text-[10px] font-mono text-slate-500 uppercase px-1.5 py-0.5 rounded bg-white border border-slate-200 shrink-0">
                        {slide.layout}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-600 mt-0.5">
                      {slide.description}
                    </p>
                  </div>
                </div>
              ))}
            </div>

            {/* Modal Footer Actions */}
            <div className="pt-4 border-t border-slate-200 flex items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => setPreviewTemplate(null)}
                className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold transition-colors cursor-pointer"
              >
                Назад
              </button>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    const tpl = previewTemplate;
                    setPreviewTemplate(null);
                    handleSelectTemplate(tpl, false);
                  }}
                  className="px-4 py-2 rounded-xl bg-white hover:bg-slate-100 text-slate-800 text-xs font-bold transition-colors border border-slate-200 cursor-pointer"
                >
                  Настроить форму
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const tpl = previewTemplate;
                    setPreviewTemplate(null);
                    handleSelectTemplate(tpl, true);
                  }}
                  disabled={isGenerating || requestsRemaining <= 0}
                  className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold transition-all shadow-xs flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>Сгенерировать сейчас</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
