import React from 'react';
import { Bookmark, X, Trash2, ArrowRight } from 'lucide-react';
import { DISCOVERIES, type Discovery } from '../data/discoveries.ts';

interface BookmarksModalProps {
  isOpen: boolean;
  onClose: () => void;
  savedIds: string[];
  onSelectDiscovery: (discovery: Discovery) => void;
  onToggleSave: (id: string) => void;
}

export const BookmarksModal: React.FC<BookmarksModalProps> = ({
  isOpen,
  onClose,
  savedIds,
  onSelectDiscovery,
  onToggleSave,
}) => {
  if (!isOpen) return null;

  const savedDiscoveries = DISCOVERIES.filter((d) => savedIds.includes(d.id));

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md animate-fadeIn">
      <div className="relative w-full max-w-xl max-h-[85vh] overflow-y-auto rounded-2xl bg-slate-900 border border-slate-800 shadow-2xl p-6 space-y-4">
        {/* Header */}
        <div className="flex items-center justify-between pb-3 border-b border-slate-800">
          <div className="flex items-center gap-2">
            <Bookmark className="w-5 h-5 text-amber-400" />
            <h3 className="text-lg font-bold text-white">
              Сохранённые открытия ({savedDiscoveries.length})
            </h3>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg text-slate-400 hover:text-white cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        {savedDiscoveries.length === 0 ? (
          <div className="py-12 text-center text-slate-500 text-sm space-y-2">
            <p>У вас пока нет сохранённых открытий.</p>
            <p className="text-xs">
              Нажмите значок закладки на любой карточке, чтобы добавить её сюда.
            </p>
          </div>
        ) : (
          <div className="space-y-2.5">
            {savedDiscoveries.map((discovery) => (
              <div
                key={discovery.id}
                className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 flex items-center justify-between gap-3 hover:border-slate-700 transition-colors"
              >
                <div
                  onClick={() => {
                    onSelectDiscovery(discovery);
                    onClose();
                  }}
                  className="flex-1 cursor-pointer"
                >
                  <div className="text-xs font-semibold text-indigo-400 mb-0.5">
                    {discovery.category} · {discovery.year}
                  </div>
                  <div className="text-sm font-bold text-white hover:text-indigo-300 transition-colors">
                    {discovery.title}
                  </div>
                  <div className="text-xs text-slate-400 line-clamp-1 mt-0.5">
                    {discovery.summary}
                  </div>
                </div>

                <button
                  onClick={() => onToggleSave(discovery.id)}
                  title="Удалить из сохранённых"
                  className="p-2 text-slate-500 hover:text-rose-400 hover:bg-slate-900 rounded-lg transition-colors cursor-pointer shrink-0"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
