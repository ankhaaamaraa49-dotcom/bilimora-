import React, { useState } from 'react';
import { X, Check, Plus, Trash2, Edit3, Sparkles } from 'lucide-react';
import { ScientificMarkdown } from '../ScientificMarkdown.tsx';

interface SlideData {
  slideNumber: number;
  layout: string;
  title: string;
  subtitle?: string;
  bulletPoints: string[];
  highlightFact?: string;
  speakerNotes?: string;
  imageUrl?: string;
  imageAuthor?: string;
  imageSource?: string;
  imageTitle?: string;
}

interface SlideEditModalProps {
  isOpen: boolean;
  onClose: () => void;
  slide: SlideData;
  onSave: (updatedSlide: SlideData) => void;
}

export const SlideEditModal: React.FC<SlideEditModalProps> = ({
  isOpen,
  onClose,
  slide,
  onSave,
}) => {
  const [title, setTitle] = useState(slide.title);
  const [subtitle, setSubtitle] = useState(slide.subtitle || '');
  const [layout, setLayout] = useState(slide.layout || 'hero-split');
  const [bulletPoints, setBulletPoints] = useState<string[]>([...slide.bulletPoints]);
  const [highlightFact, setHighlightFact] = useState(slide.highlightFact || '');
  const [speakerNotes, setSpeakerNotes] = useState(slide.speakerNotes || '');

  if (!isOpen) return null;

  const handleAddBullet = () => {
    if (bulletPoints.length < 6) {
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

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave({
      ...slide,
      title: title.trim(),
      subtitle: subtitle.trim(),
      layout,
      bulletPoints: bulletPoints.map((b) => b.trim()).filter(Boolean),
      highlightFact: highlightFact.trim(),
      speakerNotes: speakerNotes.trim(),
    });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md animate-fadeIn">
      <div 
        className="w-full max-w-2xl max-h-[90vh] flex flex-col rounded-3xl bg-slate-900 border border-slate-800 shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="p-6 border-b border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-indigo-600/20 border border-indigo-500/30 flex items-center justify-center text-indigo-400">
              <Edit3 className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-lg font-black text-white">
                Редактирование слайда #{slide.slideNumber}
              </h3>
              <p className="text-xs text-slate-400">
                Изменение текстов, тезисов, акцентов и структуры макета
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="w-9 h-9 rounded-xl bg-slate-800/60 hover:bg-slate-800 text-slate-400 hover:text-white flex items-center justify-center transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-6 space-y-4">
          {/* Layout selector */}
          <div className="space-y-1.5">
            <label className="block text-xs font-bold uppercase tracking-wider text-indigo-300">
              Тип композиции
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2">
              {[
                { id: 'hero-split', label: '🖼️ Hero-Split', desc: 'Текст + Большое фото' },
                { id: 'bento-grid', label: '🍱 Bento-Сетка', desc: 'Модульные карточки' },
                { id: 'stat-highlight', label: '📊 Главный Факт', desc: 'Ключевая цифра / метрика' },
                { id: 'timeline-roadmap', label: '🛣️ Таймлайн & Шаги', desc: 'Дорожная карта этапов' },
                { id: 'comparison-table', label: '⚖️ Сравнение', desc: 'Сравнительная матрица' },
                { id: 'key-concept', label: '💡 Ключевой принцип', desc: 'Акцентная цитата / теорема' },
                { id: 'metric-cards', label: '📈 Карточки метрик', desc: 'Сетка показателей' },
              ].map((lt) => (
                <button
                  key={lt.id}
                  type="button"
                  onClick={() => setLayout(lt.id)}
                  className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                    layout === lt.id
                      ? 'bg-indigo-600/30 border-indigo-500 text-white font-bold ring-1 ring-indigo-500'
                      : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-white'
                  }`}
                >
                  <div className="text-xs">{lt.label}</div>
                  <div className="text-[10px] text-slate-400 mt-0.5">{lt.desc}</div>
                </button>
              ))}
            </div>
          </div>

          {/* Title */}
          <div className="space-y-1.5">
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-300">
              Заголовок слайда
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full px-4 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-sm text-white focus:outline-none focus:border-indigo-500"
              required
            />
          </div>

          {/* Subtitle */}
          <div className="space-y-1.5">
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-300">
              Подзаголовок
            </label>
            <input
              type="text"
              value={subtitle}
              onChange={(e) => setSubtitle(e.target.value)}
              className="w-full px-4 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-sm text-white focus:outline-none focus:border-indigo-500"
            />
          </div>

          {/* Bullet points */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-300">
                Ключевые тезисы (буллеты)
              </label>
              {bulletPoints.length < 5 && (
                <button
                  type="button"
                  onClick={handleAddBullet}
                  className="text-xs text-indigo-400 hover:text-indigo-300 font-bold flex items-center gap-1 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" /> Добавить тезис
                </button>
              )}
            </div>

            <div className="space-y-2">
              {bulletPoints.map((bp, idx) => (
                <div key={idx} className="flex gap-2 items-center">
                  <span className="w-6 h-6 rounded-lg bg-slate-800 text-slate-300 text-xs font-bold flex items-center justify-center shrink-0">
                    {idx + 1}
                  </span>
                  <input
                    type="text"
                    value={bp}
                    onChange={(e) => handleUpdateBullet(idx, e.target.value)}
                    placeholder={`Тезис ${idx + 1}...`}
                    className="flex-1 px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white focus:outline-none focus:border-indigo-500"
                  />
                  {bulletPoints.length > 1 && (
                    <button
                      type="button"
                      onClick={() => handleRemoveBullet(idx)}
                      className="p-2 rounded-lg bg-slate-850 hover:bg-rose-500/20 text-slate-400 hover:text-rose-400 transition-colors cursor-pointer"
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
            <label className="block text-xs font-bold uppercase tracking-wider text-amber-300 flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-amber-400" />
              <span>Главный факт или ключевая цифра</span>
            </label>
            <input
              type="text"
              value={highlightFact}
              onChange={(e) => setHighlightFact(e.target.value)}
              placeholder="Например: 1879 год — создание первой практичной лампы накаливания"
              className="w-full px-4 py-2.5 rounded-xl bg-slate-950 border border-amber-500/30 text-sm text-white focus:outline-none focus:border-amber-500"
            />
          </div>

          {/* Speaker notes */}
          <div className="space-y-1.5">
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-400">
              Заметки спикера (речь для выступления)
            </label>
            <textarea
              value={speakerNotes}
              onChange={(e) => setSpeakerNotes(e.target.value)}
              rows={3}
              placeholder="Текст речи, которую спикер произносит при показе этого слайда..."
              className="w-full px-4 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs text-slate-200 focus:outline-none focus:border-indigo-500"
            />
          </div>

          {/* Live Preview for formulas & formatting */}
          {(title.includes('$') || title.includes('\\') || bulletPoints.some(b => b.includes('$') || b.includes('\\')) || highlightFact.includes('$')) && (
            <div className="p-3.5 rounded-2xl bg-slate-950/90 border border-indigo-500/30 space-y-1.5">
              <span className="text-[10px] font-bold uppercase tracking-wider text-indigo-400">
                Предпросмотр формул KaTeX:
              </span>
              <div className="text-xs text-white">
                <ScientificMarkdown content={`**${title}**\n\n` + bulletPoints.filter(Boolean).map(b => `- ${b}`).join('\n')} />
              </div>
            </div>
          )}

          {/* Action buttons */}
          <div className="pt-4 flex justify-end gap-3 border-t border-slate-800">
            <button
              type="button"
              onClick={onClose}
              className="px-5 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-750 text-white text-xs font-bold cursor-pointer"
            >
              Отмена
            </button>
            <button
              type="submit"
              className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-500 hover:to-violet-500 text-white text-xs font-bold flex items-center gap-2 cursor-pointer shadow-lg shadow-indigo-600/30"
            >
              <Check className="w-4 h-4" />
              Сохранить изменения
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
