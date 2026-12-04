import React, { useState, useEffect } from 'react';
import { Search, X, RefreshCw, Check, Globe, Link, Image as ImageIcon, AlertCircle } from 'lucide-react';

export interface ImageSearchResultItem {
  url: string;
  thumbnailUrl: string;
  proxyUrl?: string;
  title: string;
  author?: string;
  source: 'Wikimedia Commons' | 'Wikipedia' | 'Unsplash' | 'Pexels' | 'Curated HD';
  license?: string;
  width?: number;
  height?: number;
}

interface ImageSearchModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialQuery: string;
  onSelectImage: (image: { url: string; author?: string; source: string; title?: string }) => void;
}

export const ImageSearchModal: React.FC<ImageSearchModalProps> = ({
  isOpen,
  onClose,
  initialQuery,
  onSelectImage,
}) => {
  const [query, setQuery] = useState(initialQuery);
  const [results, setResults] = useState<ImageSearchResultItem[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [activeTab, setActiveTab] = useState<'search' | 'url'>('search');
  const [customUrl, setCustomUrl] = useState('');
  const [customAuthor, setCustomAuthor] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleSearch = async (searchQuery: string) => {
    if (!searchQuery.trim()) return;
    setIsLoading(true);
    setErrorMsg(null);

    try {
      const res = await fetch(`/api/search-images?q=${encodeURIComponent(searchQuery.trim())}`, {
        credentials: 'include',
      });
      if (!res.ok) throw new Error('Ошибка сервера при поиске');
      const data = await res.json();
      setResults(data.results || []);
      if (!data.results || data.results.length === 0) {
        setErrorMsg('По данному запросу изображений не найдено. Попробуйте другие ключевые слова.');
      }
    } catch (err: any) {
      console.error('Image search failed:', err);
      setErrorMsg('Не удалось выполнить поиск. Проверьте соединение.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (isOpen) {
      setQuery(initialQuery);
      if (initialQuery.trim()) {
        handleSearch(initialQuery.trim());
      }
    }
  }, [isOpen, initialQuery]);

  const handleSubmitSearch = (e: React.FormEvent) => {
    e.preventDefault();
    handleSearch(query);
  };

  const handleApplyCustomUrl = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customUrl.trim()) return;
    onSelectImage({
      url: customUrl.trim(),
      author: customAuthor.trim() || 'Пользовательский источник',
      source: 'Custom URL',
      title: 'Пользовательское изображение',
    });
    onClose();
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md animate-fadeIn">
      <div 
        className="w-full max-w-4xl max-h-[90vh] flex flex-col rounded-3xl bg-slate-900 border border-slate-800 shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="p-6 border-b border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-indigo-600/20 border border-indigo-500/30 flex items-center justify-center text-indigo-400">
              <ImageIcon className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-lg font-black text-white flex items-center gap-2">
                Подбор изображения
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                  🌐 Поиск в Сети • Википедия • Архивы
                </span>
              </h3>
              <p className="text-xs text-slate-400">
                Поиск реальных фотографий высокого разрешения по теме слайда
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

        {/* Tabs & Search Bar */}
        <div className="p-6 border-b border-slate-800 space-y-4">
          <div className="flex items-center gap-2">
            <button
              onClick={() => setActiveTab('search')}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-2 ${
                activeTab === 'search'
                  ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/30'
                  : 'bg-slate-850 text-slate-400 hover:text-white'
              }`}
            >
              <Search className="w-3.5 h-3.5" />
              <span>Поиск по базе знаний</span>
            </button>
            <button
              onClick={() => setActiveTab('url')}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-2 ${
                activeTab === 'url'
                  ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/30'
                  : 'bg-slate-850 text-slate-400 hover:text-white'
              }`}
            >
              <Link className="w-3.5 h-3.5" />
              <span>Указать прямую ссылку</span>
            </button>
          </div>

          {activeTab === 'search' ? (
            <form onSubmit={handleSubmitSearch} className="flex gap-2">
              <div className="relative flex-1">
                <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                <input
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Введите тему, историческую личность, планету, термин..."
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500"
                />
              </div>
              <button
                type="submit"
                disabled={isLoading || !query.trim()}
                className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white text-xs font-bold flex items-center gap-2 cursor-pointer shadow-md"
              >
                {isLoading ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />}
                <span>Искать</span>
              </button>
            </form>
          ) : (
            <form onSubmit={handleApplyCustomUrl} className="space-y-3">
              <input
                type="url"
                value={customUrl}
                onChange={(e) => setCustomUrl(e.target.value)}
                placeholder="https://example.com/photo.jpg"
                className="w-full px-4 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500"
                required
              />
              <div className="flex gap-2">
                <input
                  type="text"
                  value={customAuthor}
                  onChange={(e) => setCustomAuthor(e.target.value)}
                  placeholder="Автор / Источник (необязательно)"
                  className="flex-1 px-4 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500"
                />
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold cursor-pointer"
                >
                  Применить URL
                </button>
              </div>
            </form>
          )}
        </div>

        {/* Content / Results Grid */}
        <div className="flex-1 overflow-y-auto p-6 space-y-4">
          {isLoading && (
            <div className="py-20 flex flex-col items-center justify-center gap-3 text-slate-400">
              <RefreshCw className="w-8 h-8 animate-spin text-indigo-400" />
              <p className="text-sm font-semibold">Ищем проверенные фотографии в открытых архивах…</p>
            </div>
          )}

          {!isLoading && errorMsg && (
            <div className="py-12 flex flex-col items-center justify-center gap-3 text-center text-slate-400">
              <AlertCircle className="w-8 h-8 text-amber-400" />
              <p className="text-sm max-w-md">{errorMsg}</p>
            </div>
          )}

          {!isLoading && results.length > 0 && (
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3.5">
              {results.map((item, idx) => (
                <div
                  key={idx}
                  onClick={() => {
                    onSelectImage({
                      url: item.url,
                      author: item.author,
                      source: item.source,
                      title: item.title,
                    });
                    onClose();
                  }}
                  className="group relative rounded-2xl overflow-hidden border border-slate-800 hover:border-indigo-500 bg-slate-950 transition-all cursor-pointer flex flex-col justify-between hover:scale-[1.02] shadow-md hover:shadow-indigo-950/50"
                >
                  <div className="relative aspect-video w-full overflow-hidden bg-slate-900">
                    <img
                      src={item.thumbnailUrl || item.url}
                      alt={item.title}
                      loading="lazy"
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      onError={(e) => {
                        const img = e.currentTarget;
                        if (item.proxyUrl && img.src !== window.location.origin + item.proxyUrl && !img.src.includes('/api/proxy-image')) {
                          img.src = item.proxyUrl;
                        } else if (item.thumbnailUrl && img.src !== item.thumbnailUrl) {
                          img.src = item.thumbnailUrl;
                        } else {
                          img.style.display = 'none';
                        }
                      }}
                    />
                    <div className="absolute top-2 right-2 px-1.5 py-0.5 rounded-md bg-slate-950/80 backdrop-blur-xs text-[8px] font-bold text-slate-300 border border-slate-700/60">
                      {item.source}
                    </div>
                  </div>

                  <div className="p-2.5 space-y-1">
                    <p className="text-xs font-bold text-white line-clamp-1 group-hover:text-indigo-300 transition-colors">
                      {item.title}
                    </p>
                    {item.author && (
                      <p className="text-[10px] text-slate-400 line-clamp-1">
                        {item.author}
                      </p>
                    )}
                  </div>

                  <div className="p-2 pt-0 flex justify-end">
                    <span className="text-[10px] font-bold text-indigo-400 opacity-0 group-hover:opacity-100 transition-opacity flex items-center gap-1">
                      <Check className="w-3 h-3" /> Выбрать
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-4 px-6 border-t border-slate-800 bg-slate-950/60 flex items-center justify-between text-xs text-slate-400">
          <div className="flex items-center gap-1.5">
            <Globe className="w-3.5 h-3.5 text-indigo-400" />
            <span>Прямые официальные запросы к открытым мировым базам знаний</span>
          </div>
          <button
            onClick={onClose}
            className="px-4 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-750 text-white font-bold cursor-pointer"
          >
            Закрыть
          </button>
        </div>
      </div>
    </div>
  );
};
