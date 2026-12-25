import React, { useState, useEffect } from 'react';
import { X, Check, Plus, Trash2, Edit3, Sparkles, Wand2, RefreshCw } from 'lucide-react';
import type { PresentationSlide, SlideLayoutType } from '../../types.ts';
import { ScientificMarkdown } from '../ScientificMarkdown.tsx';
import { notifyAuthRequired } from '../../services/apiClient.ts';
import { useLanguage } from '../../i18n/LanguageContext.tsx';
import { LAYOUT_LABELS_I18N, pickTri } from '../../i18n/slidesTranslations.ts';

interface SlideEditModalProps {
  isOpen: boolean;
  onClose: () => void;
  slide: PresentationSlide;
  onSave: (updatedSlide: PresentationSlide) => void;
  topic?: string;
  totalSlides?: number;
  stylePreset?: string;
}

const LAYOUT_IDS: SlideLayoutType[] = [
  'hero-split',
  'bento-grid',
  'stat-highlight',
  'data-chart',
  'timeline-roadmap',
  'comparison-table',
  'key-concept',
];

export const SlideEditModal: React.FC<SlideEditModalProps> = ({
  isOpen,
  onClose,
  slide,
  onSave,
  topic = '',
  totalSlides = 8,
  stylePreset = 'Академический',
}) => {
  const { lang, tr } = useLanguage();
  const [draftSlide, setDraftSlide] = useState<PresentationSlide>(slide);
  const [kicker, setKicker] = useState(slide.kicker || '');
  const [title, setTitle] = useState(slide.title);
  const [subtitle, setSubtitle] = useState(slide.subtitle || '');
  const [layout, setLayout] = useState<SlideLayoutType>(slide.layout || 'hero-split');
  const [bulletPoints, setBulletPoints] = useState<string[]>([...(slide.bulletPoints || [])]);
  const [highlightFact, setHighlightFact] = useState(slide.highlightFact || '');
  const [statValue, setStatValue] = useState(slide.statValue || '');
  const [statLabel, setStatLabel] = useState(slide.statLabel || '');
  const [formula, setFormula] = useState(slide.formula || '');
  const [speakerNotes, setSpeakerNotes] = useState(slide.speakerNotes || '');

  const [aiInstruction, setAiInstruction] = useState('');
  const [isRefining, setIsRefining] = useState(false);
  const [refineError, setRefineError] = useState<string | null>(null);

  const aiRefinePresets = [
    {
      label: tr('Короче и ярче', 'Товч бөгөөд тод', 'Shorter & Punchier'),
      instruction: tr(
        'Сделай заголовок и тезисы более лаконичными, ёмкими и выразительными без потери фактов.',
        'Гарчиг болон гол санаануудыг баримтаа алдахгүйгээр илүү товч, илэрхийлэлтэй болго (монгол хэлээр).',
        'Make the title and bullet points more concise, punchy, and expressive without losing facts (in English).'
      ),
    },
    {
      label: tr('Больше цифр и фактов', 'Илүү их тоо, баримт', 'More Numbers & Facts'),
      instruction: tr(
        'Добавь конкретные проверяемые числа, даты или статистику, выдели главную метрику (statValue и statLabel).',
        'Баталгаатай тоо, огноо эсвэл статистик нэмж, гол үзүүлэлтийг (statValue ба statLabel) онцол (монгол хэлээр).',
        'Add concrete verifiable figures, dates, or statistics and highlight the main metric (statValue and statLabel) in English.'
      ),
    },
    {
      label: tr('Сделать сравнением', 'Харьцуулалт болгох', 'Turn Into Comparison'),
      instruction: tr(
        'Перестрой слайд в макет comparison-table с двумя четкими колонками сравнения.',
        'Слайдыг хоёр тодорхой харьцуулсан баганатай comparison-table болгож өөрчил (монгол хэлээр).',
        'Restructure this slide into a comparison-table layout with two clear comparison columns in English.'
      ),
    },
    {
      label: tr('Добавить график данных', 'Өгөгдлийн график нэмэх', 'Add Data Chart'),
      instruction: tr(
        'Преврати данные слайда в макет data-chart с достоверным числовым графиком chartData.',
        'Слайдын өгөгдлийг бодит тоон график бүхий data-chart загвар болгож хөрвүүл (монгол хэлээр).',
        'Convert the slide content into a data-chart layout with grounded numeric chartData in English.'
      ),
    },
  ];

  useEffect(() => {
    if (isOpen && slide) {
      setDraftSlide(slide);
      setKicker(slide.kicker || '');
      setTitle(slide.title || '');
      setSubtitle(slide.subtitle || '');
      setLayout(slide.layout || 'hero-split');
      setBulletPoints([...(slide.bulletPoints || [])]);
      setHighlightFact(slide.highlightFact || '');
      setStatValue(slide.statValue || '');
      setStatLabel(slide.statLabel || '');
      setFormula(slide.formula || '');
      setSpeakerNotes(slide.speakerNotes || '');
      setRefineError(null);
    }
  }, [isOpen, slide]);

  if (!isOpen) return null;

  const handleAddBullet = () => {
    if (bulletPoints.length < 5) {
      setBulletPoints([...bulletPoints, '']);
    }
  };

  const handleUpdateBullet = (index: number, val: string) => {
    const updated = [...bulletPoints];
    updated[index] = val;
    setBulletPoints(updated);
  };

  const handleRemoveBullet = (index: number) => {
    setBulletPoints(bulletPoints.filter((_, i) => i !== index));
  };

  const buildCurrentSlidePayload = (): PresentationSlide => ({
    ...draftSlide,
    kicker: kicker.trim() || undefined,
    title: title.trim(),
    subtitle: subtitle.trim() || undefined,
    layout,
    bulletPoints: bulletPoints.map((b) => b.trim()).filter(Boolean),
    highlightFact: highlightFact.trim() || undefined,
    statValue: statValue.trim() || undefined,
    statLabel: statLabel.trim() || undefined,
    formula: formula.trim() || undefined,
    speakerNotes: speakerNotes.trim() || undefined,
  });

  const handleRefineWithAI = async (customPrompt?: string) => {
    const instruction = (customPrompt ?? aiInstruction).trim();
    if (!instruction || isRefining) return;

    setIsRefining(true);
    setRefineError(null);

    try {
      const currentPayload = buildCurrentSlidePayload();
      const res = await fetch('/api/refine-slide', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          topic: topic || currentPayload.title,
          slide: currentPayload,
          instruction,
          totalSlides,
          stylePreset,
        }),
      });

      if (!res.ok) {
        let errJson: any = null;
        try { errJson = await res.json(); } catch {}
        if (res.status === 401) {
          const authMsg = errJson?.error || tr(
            'Войдите в аккаунт, чтобы улучшать слайды с ИИ.',
            'ХИ-ээр слайд сайжруулахын тулд бүртгэлээрээ нэвтэрнэ үү.',
            'Sign in to refine slides with AI.'
          );
          notifyAuthRequired(authMsg);
          throw new Error(authMsg);
        }
        throw new Error(errJson?.error || errJson?.message || tr('Не удалось улучшить слайд', 'Слайдыг сайжруулж чадсангүй', 'Failed to refine slide'));
      }

      const data = await res.json();
      if (data.slide) {
        const refined: PresentationSlide = data.slide;
        setDraftSlide(refined);
        setKicker(refined.kicker || '');
        setTitle(refined.title || '');
        setSubtitle(refined.subtitle || '');
        setLayout(refined.layout || 'hero-split');
        setBulletPoints([...(refined.bulletPoints || [])]);
        setHighlightFact(refined.highlightFact || '');
        setStatValue(refined.statValue || '');
        setStatLabel(refined.statLabel || '');
        setFormula(refined.formula || '');
        setSpeakerNotes(refined.speakerNotes || '');
        if (!customPrompt) setAiInstruction('');
      }
    } catch (err: any) {
      setRefineError(err?.message || tr('Ошибка при доработке слайда с ИИ', 'Слайдыг ХИ-ээр засах үед алдаа гарлаа', 'Error refining slide with AI'));
    } finally {
      setIsRefining(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave(buildCurrentSlidePayload());
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/45 backdrop-blur-sm animate-fadeIn"
      onClick={onClose}
    >
      <div
        className="w-full max-w-3xl max-h-[90vh] flex flex-col rounded-3xl bg-white border border-slate-200 shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="p-6 border-b border-slate-200 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-blue-50 border border-blue-200 flex items-center justify-center text-blue-600">
              <Edit3 className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-lg font-black text-slate-900">
                {tr(`Редактирование слайда #${slide.slideNumber}`, `Слайд #${slide.slideNumber} засварлах`, `Edit Slide #${slide.slideNumber}`)}
              </h3>
              <p className="text-xs text-slate-500">
                {tr('Ручная правка или точечная доработка слайда через ИИ', 'Гараар засах эсвэл ХИ-ээр сайжруулах', 'Manual editing or targeted AI refinement')}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-500 hover:text-slate-900 flex items-center justify-center transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-6 space-y-5">
          {/* AI Refine Section */}
          <div className="p-4 rounded-2xl bg-blue-50/70 border border-blue-200 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold uppercase tracking-wider text-blue-700 flex items-center gap-1.5">
                <Wand2 className="w-4 h-4 text-blue-600" />
                <span>{tr('Улучшить этот слайд с ИИ', 'Энэ слайдыг ХИ-ээр сайжруулах', 'Refine This Slide with AI')}</span>
              </span>
              {isRefining && (
                <span className="text-[11px] text-blue-700 flex items-center gap-1.5">
                  <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                  {tr('Перерабатываем слайд…', 'Слайдыг шинэчилж байна…', 'Refining slide…')}
                </span>
              )}
            </div>

            <div className="flex flex-wrap gap-1.5">
              {aiRefinePresets.map((preset) => (
                <button
                  key={preset.label}
                  type="button"
                  disabled={isRefining}
                  onClick={() => handleRefineWithAI(preset.instruction)}
                  className="px-3 py-1.5 rounded-xl bg-white hover:bg-blue-50 border border-slate-200 hover:border-blue-400 text-[11px] font-semibold text-slate-700 hover:text-blue-700 transition-colors cursor-pointer disabled:opacity-50"
                >
                  {preset.label}
                </button>
              ))}
            </div>

            <div className="flex gap-2">
              <input
                type="text"
                value={aiInstruction}
                onChange={(e) => setAiInstruction(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleRefineWithAI();
                  }
                }}
                placeholder={tr(
                  'Своя инструкция ИИ (например: добавь реальный пример применения)...',
                  'ХИ-д өгөх өөрийн заавар (жишээ нь: бодит жишээ нэм)...',
                  'Custom AI instruction (e.g., add a real-world example)...'
                )}
                className="flex-1 px-3.5 py-2 rounded-xl bg-white border border-slate-200 text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:border-blue-500"
              />
              <button
                type="button"
                disabled={isRefining || !aiInstruction.trim()}
                onClick={() => handleRefineWithAI()}
                className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer shrink-0"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>{tr('Применить ИИ', 'ХИ ашиглах', 'Apply AI')}</span>
              </button>
            </div>

            {refineError && (
              <div className="text-xs text-rose-700 bg-rose-50 border border-rose-200 rounded-xl px-3 py-2">
                {refineError}
              </div>
            )}
          </div>

          {/* Layout selector */}
          <div className="space-y-1.5">
            <label className="block text-xs font-bold uppercase tracking-wider text-blue-700">
              {tr('Тип композиции', 'Зохиомжийн төрөл', 'Slide Layout')}
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {LAYOUT_IDS.map((ltId) => {
                const ltMeta = LAYOUT_LABELS_I18N[ltId];
                return (
                  <button
                    key={ltId}
                    type="button"
                    onClick={() => setLayout(ltId)}
                    className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                      layout === ltId
                        ? 'bg-blue-50 border-blue-600 text-blue-900 font-bold ring-1 ring-blue-600/30'
                        : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-white hover:text-slate-900'
                    }`}
                  >
                    <div className="text-xs font-bold">{pickTri(ltMeta.label, lang)}</div>
                    <div className="text-[10px] text-slate-500 mt-0.5">{pickTri(ltMeta.desc, lang)}</div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Kicker & Title */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="space-y-1.5">
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-600">
                {tr('Надзаголовок (Kicker)', 'Дээд гарчиг (Kicker)', 'Kicker')}
              </label>
              <input
                type="text"
                value={kicker}
                onChange={(e) => setKicker(e.target.value)}
                placeholder={tr('Например: Проблема · Масштаб', 'Жишээ нь: Асуудал · Цар хүрээ', 'e.g. Problem · Scale')}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-900 focus:outline-none focus:border-blue-500"
              />
            </div>

            <div className="sm:col-span-2 space-y-1.5">
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-600">
                {tr('Заголовок слайда (Assertion)', 'Слайдын гарчиг', 'Slide Headline')}
              </label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full px-4 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm text-slate-900 focus:outline-none focus:border-blue-500"
                required
              />
            </div>
          </div>

          {/* Subtitle */}
          <div className="space-y-1.5">
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-600">
              {tr('Подзаголовок', 'Дэд гарчиг', 'Subtitle')}
            </label>
            <input
              type="text"
              value={subtitle}
              onChange={(e) => setSubtitle(e.target.value)}
              className="w-full px-4 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm text-slate-900 focus:outline-none focus:border-blue-500"
            />
          </div>

          {/* Stat Value & Formula row */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="space-y-1.5">
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-600">
                {tr('Ключевая цифра', 'Гол тоо', 'Key Number')}
              </label>
              <input
                type="text"
                value={statValue}
                onChange={(e) => setStatValue(e.target.value)}
                placeholder={tr('Например: +42% или 1879', 'Жишээ нь: +42% эсвэл 1879', 'e.g. +42% or 1879')}
                className="w-full px-3.5 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-900 focus:outline-none focus:border-blue-500"
              />
            </div>
            <div className="space-y-1.5">
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-600">
                {tr('Подпись метрики', 'Үзүүлэлтийн тайлбар', 'Metric Label')}
              </label>
              <input
                type="text"
                value={statLabel}
                onChange={(e) => setStatLabel(e.target.value)}
                placeholder={tr('Рост эффективности', 'Үр ашгийн өсөлт', 'Efficiency gain')}
                className="w-full px-3.5 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-900 focus:outline-none focus:border-blue-500"
              />
            </div>
            <div className="space-y-1.5">
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-600">
                {tr('Формула (LaTeX)', 'Томьёо (LaTeX)', 'Formula (LaTeX)')}
              </label>
              <input
                type="text"
                value={formula}
                onChange={(e) => setFormula(e.target.value)}
                placeholder="E = mc^2"
                className="w-full px-3.5 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-900 font-mono focus:outline-none focus:border-blue-500"
              />
            </div>
          </div>

          {/* Bullet points */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-600">
                {tr('Ключевые тезисы (буллеты)', 'Гол санаанууд', 'Key Bullet Points')}
              </label>
              {bulletPoints.length < 5 && (
                <button
                  type="button"
                  onClick={handleAddBullet}
                  className="text-xs text-blue-600 hover:text-blue-700 font-bold flex items-center gap-1 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" /> {tr('Добавить тезис', 'Санаа нэмэх', 'Add Point')}
                </button>
              )}
            </div>

            <div className="space-y-2">
              {bulletPoints.map((bp, idx) => (
                <div key={idx} className="flex gap-2 items-center">
                  <span className="w-6 h-6 rounded-lg bg-slate-100 border border-slate-200 text-slate-700 text-xs font-bold flex items-center justify-center shrink-0">
                    {idx + 1}
                  </span>
                  <input
                    type="text"
                    value={bp}
                    onChange={(e) => handleUpdateBullet(idx, e.target.value)}
                    placeholder={tr(`Тезис ${idx + 1}...`, `Санаа ${idx + 1}...`, `Bullet point ${idx + 1}...`)}
                    className="flex-1 px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-900 focus:outline-none focus:border-blue-500"
                  />
                  {bulletPoints.length > 1 && (
                    <button
                      type="button"
                      onClick={() => handleRemoveBullet(idx)}
                      className="p-2 rounded-lg bg-slate-100 hover:bg-rose-50 text-slate-500 hover:text-rose-600 transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Highlight fact */}
          <div className="space-y-1.5">
            <label className="block text-xs font-bold uppercase tracking-wider text-amber-700 flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-amber-600" />
              <span>{tr('Главный инсайт или вывод', 'Гол дүгнэлт эсвэл баримт', 'Key Takeaway / Highlight')}</span>
            </label>
            <input
              type="text"
              value={highlightFact}
              onChange={(e) => setHighlightFact(e.target.value)}
              placeholder={tr(
                'Ключевой вывод, который зритель должен запомнить...',
                'Үзэгчдийн санаж үлдэх гол дүгнэлт...',
                'Key takeaway you want the audience to remember...'
              )}
              className="w-full px-4 py-2.5 rounded-xl bg-amber-50/50 border border-amber-200 text-sm text-slate-900 focus:outline-none focus:border-amber-500"
            />
          </div>

          {/* Speaker notes */}
          <div className="space-y-1.5">
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-600">
              {tr('Заметки спикера (речь для выступления)', 'Илтгэгчийн тэмдэглэл', 'Speaker Notes')}
            </label>
            <textarea
              value={speakerNotes}
              onChange={(e) => setSpeakerNotes(e.target.value)}
              rows={3}
              placeholder={tr(
                'Текст речи, которую спикер произносит при показе этого слайда...',
                'Энэ слайдыг үзүүлэх үед илтгэгчийн хэлэх үг...',
                'Talking points to deliver while showing this slide...'
              )}
              className="w-full px-4 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-800 focus:outline-none focus:border-blue-500"
            />
          </div>

          {/* Live Preview for formulas & formatting */}
          {(title.includes('$') || formula || bulletPoints.some((b) => b.includes('$')) || highlightFact.includes('$')) && (
            <div className="p-3.5 rounded-2xl bg-slate-50 border border-blue-200 space-y-1.5">
              <span className="text-[10px] font-bold uppercase tracking-wider text-blue-700">
                {tr('Предпросмотр формул KaTeX:', 'KaTeX томьёоны урьдчилсан харагдац:', 'KaTeX Formula Preview:')}
              </span>
              <div className="text-xs text-slate-900">
                <ScientificMarkdown
                  content={
                    `**${title}**\n\n` +
                    (formula ? `$$${formula.replace(/^\$\$|\$\$$/g, '').trim()}$$\n\n` : '') +
                    bulletPoints.filter(Boolean).map((b) => `- ${b}`).join('\n')
                  }
                />
              </div>
            </div>
          )}

          {/* Action buttons */}
          <div className="pt-4 flex justify-end gap-3 border-t border-slate-200">
            <button
              type="button"
              onClick={onClose}
              className="px-5 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold cursor-pointer"
            >
              {tr('Отмена', 'Цуцлах', 'Cancel')}
            </button>
            <button
              type="submit"
              className="px-6 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold flex items-center gap-2 cursor-pointer shadow-sm"
            >
              <Check className="w-4 h-4" />
              {tr('Сохранить изменения', 'Өөрчлөлтийг хадгалах', 'Save Changes')}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
