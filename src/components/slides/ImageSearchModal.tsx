import React, { useState, useEffect, useCallback } from 'react';
import { Search, X, RefreshCw, Check, Globe, Link, Image as ImageIcon, AlertCircle } from 'lucide-react';
import { useLanguage } from '../../i18n/LanguageContext.tsx';

export interface ImageSearchResultItem {
  url: string;
  thumbnailUrl: string;
  proxyUrl?: string;
  title: string;
  author?: string;
  source: 'Bilimora UI' | 'Web Search' | 'Wikimedia Commons' | 'Wikipedia' | 'Unsplash' | 'Pexels' | 'Curated HD';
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
  const { tr } = useLanguage();
  const [query, setQuery] = useState(initialQuery);
  const [results, setResults] = useState<ImageSearchResultItem[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [activeTab, setActiveTab] = useState<'search' | 'url'>('search');
  const [customUrl, setCustomUrl] = useState('');
  const [customAuthor, setCustomAuthor] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleSearch = useCallback(async (searchQuery: string) => {
    if (!searchQuery.trim()) return;
    setIsLoading(true);
    setErrorMsg(null);

    try {
      const res = await fetch(`/api/search-images?q=${encodeURIComponent(searchQuery.trim())}`, {
        credentials: 'include',
      });
      if (!res.ok) throw new Error(tr('Ошибка сервера при поиске', 'Хайлт хийхэд серверийн алдаа гарлаа', 'Server error during search'));
      const data = await res.json();
      setResults(data.results || []);
      if (!data.results || data.results.length === 0) {
        setErrorMsg(tr(
          'По данному запросу изображений не найдено. Попробуйте другие ключевые слова.',
          'Энэ хайлтаар зураг олдсонгүй. Өөр түлхүүр үгээр оролдоно уу.',
          'No images found for this query. Try different keywords.'
        ));
      }
    } catch (err: any) {
      console.error('Image search failed:', err);
      setErrorMsg(tr(
        'Не удалось выполнить поиск. Проверьте соединение.',
        'Хайлт амжилтгүй боллоо. Интернэт холболтоо шалгана уу.',
        'Could not complete image search. Please check your connection.'
      ));
    } finally {
      setIsLoading(false);
    }
  }, [tr]);

  useEffect(() => {
    if (isOpen) {
      setQuery(initialQuery);
      if (initialQuery.trim()) {
        handleSearch(initialQuery.trim());
      }
    }
  }, [isOpen, initialQuery, handleSearch]);

  const handleSubmitSearch = (e: React.FormEvent) => {
    e.preventDefault();
    handleSearch(query);
  };

  const handleApplyCustomUrl = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customUrl.trim()) return;
    onSelectImage({
      url: customUrl.trim(),
      author: customAuthor.trim() || tr('Пользовательский источник', 'Хэрэглэгчийн эх сурвалж', 'Custom source'),
      source: 'Custom URL',
      title: tr('Пользовательское изображение', 'Хэрэглэгчийн зураг', 'Custom image'),
    });
    onClose();
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/45 backdrop-blur-sm animate-fadeIn">
      <div
        className="w-full max-w-4xl max-h-[90vh] flex flex-col rounded-3xl bg-white border border-slate-200 shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="p-6 border-b border-slate-200 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-blue-50 border border-blue-200 flex items-center justify-center text-blue-600">
              <ImageIcon className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-lg font-black text-slate-900 flex items-center gap-2">
                {tr('Подбор изображения', 'Зураг сонгох', 'Select Image')}
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                  {tr('🌐 Поиск в Сети • Википедия • Архивы', '🌐 Веб хайлт • Википедиа • Архив', '🌐 Web Search • Wikipedia • Archives')}
                </span>
              </h3>
              <p className="text-xs text-slate-500">
                {tr(
                  'Поиск реальных фотографий высокого разрешения по теме слайда',
                  'Слайдын сэдвээр өндөр нарийвчлалтай бодит зураг хайх',
                  'Search high-resolution real photographs matching your slide topic'
                )}
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="w-9 h-9 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-500 hover:text-slate-900 flex items-center justify-center transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tabs & Search Bar */}
        <div className="p-6 border-b border-slate-200 space-y-4">
          <div className="flex items-center gap-2">
            <button
              onClick={() => setActiveTab('search')}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-2 ${
                activeTab === 'search'
                  ? 'bg-blue-600 text-white shadow-xs'
                  : 'bg-slate-100 text-slate-600 hover:text-slate-900'
              }`}
            >
              <Search className="w-3.5 h-3.5" />
              <span>{tr('Поиск по базе знаний', 'Мэдлэгийн сангаас хайх', 'Search Knowledge Archives')}</span>
            </button>
            <button
              onClick={() => setActiveTab('url')}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-2 ${
                activeTab === 'url'
                  ? 'bg-blue-600 text-white shadow-xs'
                  : 'bg-slate-100 text-slate-600 hover:text-slate-900'
              }`}
            >
              <Link className="w-3.5 h-3.5" />
              <span>{tr('Указать прямую ссылку', 'Шууд холбоос оруулах', 'Enter Direct URL')}</span>
            </button>
          </div>

          {activeTab === 'search' ? (
            <div className="space-y-2.5">
              <form onSubmit={handleSubmitSearch} className="flex gap-2">
                <div className="relative flex-1">
                  <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                  <input
                    type="text"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder={tr(
                      'Введите тему, историческую личность, планету, термин...',
                      'Сэдэв, түүхэн хүн, гараг, нэр томьёо оруулна уу...',
                      'Enter a topic, historical figure, planet, term...'
                    )}
                    className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:border-blue-500"
                  />
                </div>
                <button
                  type="submit"
                  disabled={isLoading || !query.trim()}
                  className="px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white text-xs font-bold flex items-center gap-2 cursor-pointer shadow-xs"
                >
                  {isLoading ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />}
                  <span>{tr('Искать', 'Хайх', 'Search')}</span>
                </button>
              </form>
              <div className="flex flex-wrap items-center gap-2 text-[11px]">
                <span className="text-slate-400 font-medium">
                  {tr('Быстрый выбор:', 'Шуурхай сонголт:', 'Quick pick:')}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    const uiQuery = 'Bilimora интерфейс сайта';
                    setQuery(uiQuery);
                    handleSearch(uiQuery);
                  }}
                  className="px-2.5 py-1 rounded-lg bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200 font-semibold transition-colors cursor-pointer"
                >
                  {tr('Интерфейс сайта Bilimora', 'Bilimora сайтын интерфейс', 'Bilimora Interface')}
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleApplyCustomUrl} className="space-y-3">
              <input
                type="url"
                value={customUrl}
                onChange={(e) => setCustomUrl(e.target.value)}
                placeholder="https://example.com/photo.jpg"
                className="w-full px-4 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:border-blue-500"
                required
              />
              <div className="flex gap-2">
                <input
                  type="text"
                  value={customAuthor}
                  onChange={(e) => setCustomAuthor(e.target.value)}
                  placeholder={tr('Автор / Источник (необязательно)', 'Зохиогч / Эх сурвалж (заавал биш)', 'Author / Source (optional)')}
                  className="flex-1 px-4 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:border-blue-500"
                />
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer"
                >
                  {tr('Применить URL', 'URL хэрэглэх', 'Apply URL')}
                </button>
              </div>
            </form>
          )}
        </div>

        {/* Content / Results Grid */}
        <div className="flex-1 overflow-y-auto p-6 space-y-4">
          {isLoading && (
            <div className="py-20 flex flex-col items-center justify-center gap-3 text-slate-500">
              <RefreshCw className="w-8 h-8 animate-spin text-blue-600" />
              <p className="text-sm font-semibold">
                {tr(
                  'Ищем проверенные фотографии в открытых архивах…',
                  'Нээлттэй архиваас баталгаажсан зураг хайж байна…',
                  'Searching verified photographs in open archives…'
                )}
              </p>
            </div>
          )}

          {!isLoading && errorMsg && (
            <div className="py-12 flex flex-col items-center justify-center gap-3 text-center text-slate-500">
              <AlertCircle className="w-8 h-8 text-amber-500" />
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
                  className="group relative rounded-2xl overflow-hidden border border-slate-200 hover:border-blue-500 bg-slate-50 transition-all cursor-pointer flex flex-col justify-between hover:scale-[1.02] shadow-xs hover:shadow-md"
                >
                  <div className="relative aspect-video w-full overflow-hidden bg-slate-100">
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
                    <div className="absolute top-2 right-2 px-1.5 py-0.5 rounded-md bg-white/90 text-[8px] font-bold text-slate-800 border border-slate-200">
                      {item.source}
                    </div>
                  </div>

                  <div className="p-2.5 space-y-1">
                    <p className="text-xs font-bold text-slate-900 line-clamp-1 group-hover:text-blue-700 transition-colors">
                      {item.title}
                    </p>
                    {item.author && (
                      <p className="text-[10px] text-slate-500 line-clamp-1">
                        {item.author}
                      </p>
                    )}
                  </div>

                  <div className="p-2 pt-0 flex justify-end">
                    <span className="text-[10px] font-bold text-blue-600 opacity-0 group-hover:opacity-100 transition-opacity flex items-center gap-1">
                      <Check className="w-3 h-3" /> {tr('Выбрать', 'Сонгох', 'Select')}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-4 px-6 border-t border-slate-200 bg-slate-50 flex items-center justify-between text-xs text-slate-500">
          <div className="flex items-center gap-1.5">
            <Globe className="w-3.5 h-3.5 text-blue-600" />
            <span>
              {tr(
                'Прямые официальные запросы к открытым мировым базам знаний',
                'Дэлхийн нээлттэй мэдлэгийн сан руу хийх шууд хүсэлт',
                'Direct queries to verified global open knowledge archives'
              )}
            </span>
          </div>
          <button
            onClick={onClose}
            className="px-4 py-1.5 rounded-xl bg-slate-200 hover:bg-slate-300 text-slate-800 font-bold cursor-pointer"
          >
            {tr('Закрыть', 'Хаах', 'Close')}
          </button>
        </div>
      </div>
    </div>
  );
};
