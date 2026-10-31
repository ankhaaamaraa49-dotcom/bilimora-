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
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md animate-fadeIn">
      <div className="relative w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-2xl bg-slate-900 border border-slate-800 shadow-2xl p-6 sm:p-8 space-y-6">
        {/* Top Header */}
        <div className="flex items-start justify-between gap-4 pb-4 border-b border-slate-800">
          <div>
            <div className="flex items-center gap-2 mb-2">
              <span className="text-xs font-bold uppercase tracking-wider text-indigo-400 bg-indigo-500/10 px-2.5 py-0.5 rounded border border-indigo-500/20">
                {discovery.category}
              </span>
              <span className="text-xs font-semibold text-amber-400 flex items-center gap-1">
                <Calendar className="w-3.5 h-3.5" /> {discovery.year}
              </span>
              {discovery.nobelPrize && (
                <span className="text-xs font-semibold text-yellow-300 flex items-center gap-1 bg-yellow-500/10 px-2 py-0.5 rounded border border-yellow-500/20">
                  <Award className="w-3.5 h-3.5" /> Nobel: {discovery.nobelPrize}
                </span>
              )}
            </div>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-white leading-tight">
              {discovery.title}
            </h2>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              onClick={() => onToggleSave(discovery.id)}
              className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-amber-400 transition-colors cursor-pointer"
              title={isSaved ? 'Удалить из сохранённых' : 'Сохранить открытие'}
            >
              {isSaved ? <BookmarkCheck className="w-5 h-5 text-amber-400" /> : <Bookmark className="w-5 h-5" />}
            </button>
            <button
              onClick={onClose}
              className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Scientists info */}
        <div className="flex items-center gap-2 text-sm text-slate-300 bg-slate-950/60 p-3 rounded-xl border border-slate-800">
          <User className="w-4 h-4 text-indigo-400" />
          <span className="font-semibold text-white">Первооткрыватель:</span>
          <span>{discovery.scientists.join(', ')}</span>
        </div>

        {/* Short Summary / Суть открытия */}
        <div className="text-sm leading-relaxed text-slate-200 bg-indigo-950/20 border border-indigo-500/30 p-4 rounded-xl">
          <h4 className="text-xs font-bold uppercase tracking-wider text-indigo-300 mb-1">
            Суть открытия
          </h4>
          <ScientificMarkdown content={discovery.summary} />
        </div>

        {/* Full Historical Deep Dive / Значение */}
        {discovery.fullStory && (
          <div className="space-y-2">
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400">
              История и значение для науки
            </h4>
            <div className="text-sm text-slate-300 leading-relaxed">
              <ScientificMarkdown content={discovery.fullStory} />
            </div>
          </div>
        )}

        {/* Key formula or principle */}
        {discovery.keyFactOrFormula && (
          <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-1">
            <span className="text-[11px] font-bold uppercase tracking-wider text-cyan-400">
              Формула / Фундаментальный принцип
            </span>
            <div className="text-base sm:text-lg font-bold text-white tracking-wide">
              <ScientificMarkdown content={discovery.keyFactOrFormula} />
            </div>
          </div>
        )}

        {/* Practical Application */}
        {discovery.practicalApplication && (
          <div className="p-4 rounded-xl bg-emerald-950/20 border border-emerald-500/30 space-y-1">
            <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-emerald-400">
              <Zap className="w-3.5 h-3.5" /> Практическое применение сегодня
            </div>
            <div className="text-xs sm:text-sm text-slate-300 leading-relaxed">
              <ScientificMarkdown content={discovery.practicalApplication} />
            </div>
          </div>
        )}

        {/* Wikipedia Link matching appmedo.com */}
        <div className="pt-2 flex items-center justify-between">
          <a
            href={wikiUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 text-xs text-slate-400 hover:text-white bg-slate-800/60 hover:bg-slate-800 px-3 py-1.5 rounded-lg border border-slate-700 transition-colors"
          >
            <ExternalLink className="w-3.5 h-3.5 text-slate-400" />
            <span>Читать в Википедии</span>
          </a>

          {/* Tags */}
          <div className="flex flex-wrap gap-1.5">
            {discovery.tags.map((tag, idx) => (
              <span
                key={idx}
                className="text-xs px-2.5 py-1 rounded-md bg-slate-800 text-slate-300 border border-slate-700/80"
              >
                #{tag}
              </span>
            ))}
          </div>
        </div>

        {/* Modal Actions */}
        <div className="pt-4 border-t border-slate-800 flex flex-col sm:flex-row gap-3 justify-end">
          <button
            onClick={() => {
              onClose();
              onAskAi(discovery.title);
            }}
            className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs sm:text-sm font-semibold transition-all flex items-center justify-center gap-2 shadow-lg shadow-indigo-600/30 cursor-pointer"
          >
            <Sparkles className="w-4 h-4" />
            <span>Спросить ИИ-учителя об этом открытии</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
};
