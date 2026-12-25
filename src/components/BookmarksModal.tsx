import React from 'react';
import { Bookmark, X, Trash2 } from 'lucide-react';
import { DISCOVERIES, type Discovery } from '../data/discoveries.ts';
import { useLanguage } from '../i18n/LanguageContext.tsx';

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
  const { tr } = useLanguage();
  if (!isOpen) return null;

  const savedDiscoveries = DISCOVERIES.filter((d) => savedIds.includes(d.id));

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/45 backdrop-blur-sm animate-fadeIn">
      <div className="relative w-full max-w-xl max-h-[85vh] overflow-y-auto rounded-2xl bg-white border border-slate-200 shadow-2xl p-6 space-y-4">
        {/* Header */}
        <div className="flex items-center justify-between pb-3 border-b border-slate-200">
          <div className="flex items-center gap-2">
            <Bookmark className="w-5 h-5 text-blue-600" />
            <h3 className="text-lg font-bold text-slate-900">
              {tr('Сохранённые открытия', 'Хадгалсан нээлтүүд', 'Saved Discoveries')} ({savedDiscoveries.length})
            </h3>
          </div>
          <button
            onClick={onClose}
            aria-label={tr('Закрыть', 'Хаах', 'Close')}
            className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-500 hover:text-slate-900 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        {savedDiscoveries.length === 0 ? (
          <div className="py-12 text-center text-slate-500 text-sm space-y-2">
            <p>{tr('У вас пока нет сохранённых открытий.', 'Танд хадгалсан нээлт одоогоор алга.', 'You have no saved discoveries yet.')}</p>
            <p className="text-xs text-slate-400">
              {tr(
                'Нажмите значок закладки на любой карточке, чтобы добавить её сюда.',
                'Энд нэмэхийн тулд аль нэг карт дээрх хадгалах дүрс дээр дарна уу.',
                'Click the bookmark icon on any discovery card to add it here.',
              )}
            </p>
          </div>
        ) : (
          <div className="space-y-2.5">
            {savedDiscoveries.map((discovery) => (
              <div
                key={discovery.id}
                className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between gap-3 hover:border-blue-300 hover:bg-white transition-colors"
              >
                <div
                  onClick={() => {
                    onSelectDiscovery(discovery);
                    onClose();
                  }}
                  className="flex-1 cursor-pointer"
                >
                  <div className="text-xs font-semibold text-blue-600 mb-0.5">
                    {discovery.category} · {discovery.year}
                  </div>
                  <div className="text-sm font-bold text-slate-900 hover:text-blue-700 transition-colors">
                    {discovery.title}
                  </div>
                  <div className="text-xs text-slate-600 line-clamp-1 mt-0.5">
                    {discovery.summary}
                  </div>
                </div>

                <button
                  onClick={() => onToggleSave(discovery.id)}
                  title={tr('Удалить из сохранённых', 'Хадгалснаас хасах', 'Remove from bookmarks')}
                  className="p-2 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer shrink-0"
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
