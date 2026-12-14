import React from 'react';
import type { Discovery } from '../data/discoveries.ts';
import { X, Calendar, User, Award, Zap, Bookmark, BookmarkCheck, Sparkles, ArrowRight, ExternalLink } from 'lucide-react';
import { ScientificMarkdown } from './ScientificMarkdown.tsx';

interface DiscoveryDetailModalProps {
  discovery: Discovery | null;
  onClose: () => void;
  isSaved: boolean;
  onToggleSave: (id: string) => void;
  onAskAi: (discoveryTitle: string) => void;
}

export const DiscoveryDetailModal: React.FC<DiscoveryDetailModalProps> = ({
  discovery,
  onClose,
  isSaved,
  onToggleSave,
  onAskAi,
}) => {
  if (!discovery) return null;

  const wikiUrl = `https://ru.wikipedia.org/wiki/${encodeURIComponent(discovery.title.replace(/—.*$/, '').trim())}`;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/45 backdrop-blur-sm animate-fadeIn">
      <div className="relative w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-2xl bg-white border border-slate-200 shadow-2xl p-6 sm:p-8 space-y-6">
        {/* Top Header */}
        <div className="flex items-start justify-between gap-4 pb-4 border-b border-slate-200">
          <div>
            <div className="flex items-center flex-wrap gap-2 mb-2">
              <span className="text-xs font-bold uppercase tracking-wider text-blue-700 bg-blue-50 px-2.5 py-0.5 rounded border border-blue-200">
                {discovery.category}
              </span>
              <span className="text-xs font-mono text-slate-500 flex items-center gap-1">
                <Calendar className="w-3.5 h-3.5 text-slate-400" /> {discovery.year}
              </span>
              {discovery.nobelPrize && (
                <span className="text-xs font-medium text-amber-800 flex items-center gap-1 bg-amber-50 px-2 py-0.5 rounded border border-amber-200">
                  <Award className="w-3.5 h-3.5 text-amber-600" /> Nobel: {discovery.nobelPrize}
                </span>
              )}
            </div>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 leading-tight">
              {discovery.title}
            </h2>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              onClick={() => onToggleSave(discovery.id)}
              className={`p-2 rounded-xl transition-colors cursor-pointer border ${
                isSaved
                  ? 'bg-blue-50 border-blue-200 text-blue-700 hover:bg-blue-100'
                  : 'bg-slate-50 hover:bg-slate-100 text-slate-500 hover:text-slate-900 border-slate-200'
              }`}
              title={isSaved ? 'Удалить из сохранённых' : 'Сохранить открытие'}
            >
              {isSaved ? <BookmarkCheck className="w-5 h-5" /> : <Bookmark className="w-5 h-5" />}
            </button>
            <button
              onClick={onClose}
              className="p-2 rounded-xl bg-slate-50 hover:bg-slate-100 text-slate-500 hover:text-slate-900 transition-colors cursor-pointer border border-slate-200"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Scientists info */}
        <div className="flex items-center gap-2 text-sm text-slate-700 bg-slate-50 p-3 rounded-xl border border-slate-200">
          <User className="w-4 h-4 text-blue-600" />
          <span className="font-semibold text-slate-900">Первооткрыватель:</span>
          <span>{discovery.scientists.join(', ')}</span>
        </div>

        {/* Short Summary / Суть открытия */}
        <div className="text-sm leading-relaxed text-slate-800 bg-slate-50 border border-slate-200 p-4 rounded-xl">
          <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-1">
            Суть открытия
          </h4>
          <ScientificMarkdown content={discovery.summary} />
        </div>

        {/* Full Historical Deep Dive / Значение */}
        {discovery.fullStory && (
          <div className="space-y-2">
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500">
              История и значение для науки
            </h4>
            <div className="text-sm text-slate-700 leading-relaxed">
              <ScientificMarkdown content={discovery.fullStory} />
            </div>
          </div>
        )}

        {/* Key formula or principle */}
        {discovery.keyFactOrFormula && (
          <div className="p-4 rounded-xl bg-blue-50/60 border border-blue-200 space-y-1">
            <span className="text-[11px] font-bold uppercase tracking-wider text-blue-700">
              Формула / Фундаментальный принцип
            </span>
            <div className="text-base sm:text-lg font-bold text-slate-900 tracking-wide">
              <ScientificMarkdown content={discovery.keyFactOrFormula} />
            </div>
          </div>
        )}

        {/* Practical Application */}
        {discovery.practicalApplication && (
          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
            <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-700">
              <Zap className="w-3.5 h-3.5 text-blue-600" /> Практическое применение сегодня
            </div>
            <div className="text-xs sm:text-sm text-slate-700 leading-relaxed">
              <ScientificMarkdown content={discovery.practicalApplication} />
            </div>
          </div>
        )}

        {/* Wikipedia Link */}
        <div className="pt-2 flex flex-wrap items-center justify-between gap-3">
          <a
            href={wikiUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 text-xs text-slate-600 hover:text-blue-700 bg-slate-50 hover:bg-blue-50 px-3 py-1.5 rounded-lg border border-slate-200 transition-colors"
          >
            <ExternalLink className="w-3.5 h-3.5 text-slate-500" />
            <span>Читать в Википедии</span>
          </a>

          {/* Tags */}
          <div className="flex flex-wrap gap-1.5">
            {discovery.tags.map((tag, idx) => (
              <span
                key={idx}
                className="text-xs px-2.5 py-1 rounded-md bg-slate-100 text-slate-600 border border-slate-200"
              >
                #{tag}
              </span>
            ))}
          </div>
        </div>

        {/* Modal Actions */}
        <div className="pt-4 border-t border-slate-200 flex flex-col sm:flex-row gap-3 justify-end">
          <button
            onClick={() => {
              onClose();
              onAskAi(discovery.title);
            }}
            className="px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs sm:text-sm font-bold transition-all flex items-center justify-center gap-2 shadow-sm cursor-pointer"
          >
            <Sparkles className="w-4 h-4 text-white" />
            <span>Спросить ИИ-учителя об этом открытии</span>
            <ArrowRight className="w-4 h-4 text-white" />
          </button>
        </div>
      </div>
    </div>
  );
};
