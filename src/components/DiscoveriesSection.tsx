import React, { useState, useMemo } from 'react';
import { DISCOVERIES, type Discovery } from '../data/discoveries.ts';
import { 
  Search, Bookmark, BookmarkCheck, ArrowRight, Sparkles, Calendar, 
  LayoutGrid, Table as TableIcon, ArrowUpDown, Download, Check 
} from 'lucide-react';
import { useLanguage } from '../i18n/LanguageContext.tsx';

interface DiscoveriesSectionProps {
  onSelectDiscovery: (discovery: Discovery) => void;
  savedDiscoveryIds: string[];
  onToggleSave: (id: string) => void;
  selectedCategoryFilter: string | null;
  onClearCategoryFilter: () => void;
}

const CATEGORY_TABS = [
  'Все',
  'Физика',
  'Математика',
  'Химия',
  'Биология',
  'Космос',
  'Медицина',
  'История',
  'Технологии',
  'Информатика',
  'Программирование',
  'Эволюция',
  'Зоология',
];

export const DiscoveriesSection: React.FC<DiscoveriesSectionProps> = ({
  onSelectDiscovery,
  savedDiscoveryIds,
  onToggleSave,
  selectedCategoryFilter,
  onClearCategoryFilter,
}) => {
  const { lang, t } = useLanguage();
  const isMn = lang === 'mn';

  const [activeTab, setActiveTab] = useState<string>('Все');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [viewMode, setViewMode] = useState<'grid' | 'table'>('grid');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc' | 'default'>('default');
  const [downloaded, setDownloaded] = useState(false);

  const effectiveCategory = selectedCategoryFilter || (activeTab === 'Все' || activeTab === 'Бүгд' ? null : activeTab);

  const filteredDiscoveries = useMemo(() => {
    let list = DISCOVERIES.filter((d) => {
      if (effectiveCategory && d.category.toLowerCase() !== effectiveCategory.toLowerCase()) {
        return false;
      }

      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase().trim();
        const inTitle = d.title.toLowerCase().includes(q);
        const inSummary = d.summary.toLowerCase().includes(q);
        const inYear = d.year.toLowerCase().includes(q);
        const inScientists = d.scientists.some((s) => s.toLowerCase().includes(q));
        const inTags = d.tags.some((t) => t.toLowerCase().includes(q));

        return inTitle || inSummary || inYear || inScientists || inTags;
      }

      return true;
    });

    if (sortOrder !== 'default') {
      list = [...list].sort((a, b) => {
        // parse numeric year if possible
        const parseY = (y: string) => {
          if (y.includes('до н.э.') || y.includes('МЭӨ')) {
            const num = parseInt(y.replace(/\D/g, ''), 10) || 0;
            return -num;
          }
          if (y.includes('млн')) {
            const num = parseInt(y.replace(/\D/g, ''), 10) || 0;
            return -num * 1000000;
          }
          return parseInt(y.replace(/\D/g, ''), 10) || 0;
        };
        const yA = parseY(a.year);
        const yB = parseY(b.year);
        return sortOrder === 'asc' ? yA - yB : yB - yA;
      });
    }

    return list;
  }, [effectiveCategory, searchQuery, sortOrder]);

  const handleExportData = () => {
    const jsonStr = JSON.stringify(DISCOVERIES, null, 2);
    const blob = new Blob([jsonStr], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = isMn ? 'Medleg_Neeltuud.json' : 'Энциклопедия_Открытия.json';
    a.click();
    URL.revokeObjectURL(url);
    setDownloaded(true);
    setTimeout(() => setDownloaded(false), 2500);
  };

  return (
    <section id="discoveries" className="py-16 md:py-24 border-t border-slate-800 bg-slate-950">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Section Header */}
        <div className="text-center max-w-3xl mx-auto mb-10">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-slate-900 border border-slate-800 text-xs font-semibold text-cyan-400 mb-3">
            <Sparkles className="w-3.5 h-3.5" />
            <span>{isMn ? '700+ Шинжлэх ухааны нээлт' : '700+ Открытий в базе знаний'}</span>
          </div>
          <h2 className="text-3xl sm:text-4xl font-extrabold text-white tracking-tight">
            {t.discoveriesTitle}
          </h2>
          <p className="mt-2 text-base sm:text-lg text-slate-300">
            {t.discoveriesSubtitle}
          </p>
        </div>

        {/* Search Bar + Controls */}
        <div className="max-w-4xl mx-auto mb-6 flex flex-col sm:flex-row items-center gap-3">
          <div className="relative flex-1 w-full">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={t.discoveriesSearchPlaceholder}
              className="w-full bg-slate-900 border border-slate-800 rounded-xl pl-11 pr-4 py-3 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500 transition-colors shadow-sm"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-slate-400 hover:text-white"
              >
                {isMn ? 'Цэвэрлэх' : 'Очистить'}
              </button>
            )}
          </div>

          {/* View switcher & Sort & Export */}
          <div className="flex items-center gap-2 shrink-0">
            {/* View Mode Toggle */}
            <div className="flex items-center bg-slate-900 border border-slate-800 p-1 rounded-xl">
              <button
                onClick={() => setViewMode('grid')}
                className={`p-2 rounded-lg text-xs font-medium flex items-center gap-1.5 transition-all cursor-pointer ${
                  viewMode === 'grid' ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-white'
                }`}
                title="Вид: Сетка карточек"
              >
                <LayoutGrid className="w-4 h-4" />
                <span className="hidden md:inline">Сетка</span>
              </button>
              <button
                onClick={() => setViewMode('table')}
                className={`p-2 rounded-lg text-xs font-medium flex items-center gap-1.5 transition-all cursor-pointer ${
                  viewMode === 'table' ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-white'
                }`}
                title="Вид: Таблица открытий"
              >
                <TableIcon className="w-4 h-4" />
                <span className="hidden md:inline">Таблица</span>
              </button>
            </div>

            {/* Sort Order */}
            <button
              onClick={() => {
                if (sortOrder === 'default') setSortOrder('asc');
                else if (sortOrder === 'asc') setSortOrder('desc');
                else setSortOrder('default');
              }}
              className="px-3 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-850 border border-slate-800 text-slate-300 text-xs font-medium flex items-center gap-1.5 transition-colors cursor-pointer"
              title="Сортировка по годам"
            >
              <ArrowUpDown className="w-3.5 h-3.5 text-indigo-400" />
              <span className="hidden sm:inline">
                {sortOrder === 'default' ? 'Год' : sortOrder === 'asc' ? 'Сначала древние' : 'Сначала новые'}
              </span>
            </button>

            {/* Export Button */}
            <button
              onClick={handleExportData}
              className="px-3 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-850 border border-slate-800 text-slate-300 hover:text-white text-xs font-medium flex items-center gap-1.5 transition-colors cursor-pointer"
              title="Экспорт базы открытий в JSON"
            >
              {downloaded ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Download className="w-3.5 h-3.5 text-cyan-400" />}
              <span className="hidden sm:inline">Экспорт</span>
            </button>
          </div>
        </div>

        {/* Category Tabs */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-4 no-scrollbar mb-8 justify-start lg:justify-center">
          {CATEGORY_TABS.map((tab) => {
            const isSelected = (effectiveCategory === null && tab === 'Все') || (effectiveCategory?.toLowerCase() === tab.toLowerCase());

            return (
              <button
                key={tab}
                onClick={() => {
                  onClearCategoryFilter();
                  setActiveTab(tab);
                }}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-all cursor-pointer border ${
                  isSelected
                    ? 'bg-indigo-600 text-white border-indigo-500 shadow-sm shadow-indigo-600/30'
                    : 'bg-slate-900/80 text-slate-400 border-slate-800 hover:text-white hover:bg-slate-800'
                }`}
              >
                {tab}
              </button>
            );
          })}
        </div>

        {/* Results Counter */}
        <div className="flex items-center justify-between text-xs text-slate-400 mb-6 px-1">
          <span>Найдено открытий: <strong className="text-white">{filteredDiscoveries.length}</strong></span>
          {effectiveCategory && (
            <span className="text-indigo-400">Категория: {effectiveCategory}</span>
          )}
        </div>

        {/* Table View matching appmedo.com */}
        {viewMode === 'table' ? (
          <div className="overflow-x-auto rounded-2xl border border-slate-800 bg-slate-900/60 shadow-xl">
            <table className="w-full text-left text-xs sm:text-sm">
              <thead className="bg-slate-950/80 text-slate-400 text-[11px] uppercase tracking-wider border-b border-slate-800">
                <tr>
                  <th className="py-3 px-4 font-semibold">Открытие</th>
                  <th className="py-3 px-4 font-semibold">Кто открыл</th>
                  <th className="py-3 px-4 font-semibold">Год</th>
                  <th className="py-3 px-4 font-semibold hidden md:table-cell">Суть открытия</th>
                  <th className="py-3 px-4 font-semibold hidden lg:table-cell">Значение</th>
                  <th className="py-3 px-4 font-semibold text-right">Действие</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/80">
                {filteredDiscoveries.map((discovery) => (
                  <tr
                    key={discovery.id}
                    onClick={() => onSelectDiscovery(discovery)}
                    className="hover:bg-slate-850/80 cursor-pointer transition-colors group"
                  >
                    <td className="py-3.5 px-4 font-bold text-white group-hover:text-indigo-300">
                      <div>{discovery.title}</div>
                      <div className="text-[10px] font-normal text-indigo-400 md:hidden mt-0.5">
                        {discovery.category}
                      </div>
                    </td>
                    <td className="py-3.5 px-4 text-slate-300 font-medium whitespace-nowrap">
                      {discovery.scientists.join(', ')}
                    </td>
                    <td className="py-3.5 px-4 text-amber-400 font-bold whitespace-nowrap">
                      {discovery.year}
                    </td>
                    <td className="py-3.5 px-4 text-slate-300 hidden md:table-cell max-w-xs truncate">
                      {discovery.summary}
                    </td>
                    <td className="py-3.5 px-4 text-slate-400 hidden lg:table-cell max-w-xs truncate">
                      {discovery.practicalApplication || discovery.summary}
                    </td>
                    <td className="py-3.5 px-4 text-right whitespace-nowrap">
                      <span className="text-xs text-indigo-400 group-hover:text-indigo-300 font-semibold">
                        Открыть →
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          /* Grid Cards View */
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredDiscoveries.map((discovery) => {
              const isSaved = savedDiscoveryIds.includes(discovery.id);

              return (
                <div
                  key={discovery.id}
                  onClick={() => onSelectDiscovery(discovery)}
                  className="group relative rounded-2xl p-6 bg-slate-900/60 hover:bg-slate-900 border border-slate-800/90 hover:border-indigo-500/50 shadow-lg hover:shadow-indigo-500/10 transition-all duration-200 cursor-pointer flex flex-col justify-between"
                >
                  <div>
                    {/* Category & Year Header */}
                    <div className="flex items-center justify-between gap-2 mb-3">
                      <span className="text-[11px] font-bold uppercase tracking-wider text-indigo-400 bg-indigo-500/10 px-2.5 py-1 rounded-md border border-indigo-500/20">
                        {discovery.category}
                      </span>
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-extrabold text-amber-400 flex items-center gap-1">
                          <Calendar className="w-3.5 h-3.5 text-amber-400/80" />
                          {discovery.year}
                        </span>
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            onToggleSave(discovery.id);
                          }}
                          className="p-1 rounded-lg text-slate-500 hover:text-amber-400 transition-colors"
                          title={isSaved ? 'Удалить из закладок' : 'Сохранить открытие'}
                        >
                          {isSaved ? (
                            <BookmarkCheck className="w-4 h-4 text-amber-400" />
                          ) : (
                            <Bookmark className="w-4 h-4" />
                          )}
                        </button>
                      </div>
                    </div>

                    {/* Title */}
                    <h3 className="text-lg font-bold text-white group-hover:text-indigo-300 transition-colors mb-2 leading-snug">
                      {discovery.title}
                    </h3>

                    {/* Summary */}
                    <p className="text-xs text-slate-300 line-clamp-4 leading-relaxed mb-4">
                      {discovery.summary}
                    </p>
                  </div>

                  <div>
                    {/* Tags */}
                    <div className="flex flex-wrap gap-1.5 mb-4">
                      {discovery.tags.map((tag, idx) => (
                        <span
                          key={idx}
                          className="text-[10px] px-2 py-0.5 rounded bg-slate-800 text-slate-300 border border-slate-700/60"
                        >
                          {tag}
                        </span>
                      ))}
                    </div>

                    {/* Footer: Scientists & Action */}
                    <div className="pt-3 border-t border-slate-800/80 flex items-center justify-between text-xs text-slate-400">
                      <span className="font-medium text-slate-300 line-clamp-1">
                        {discovery.scientists.join(', ')}
                      </span>
                      <span className="text-indigo-400 group-hover:text-indigo-300 flex items-center gap-1 font-semibold shrink-0 ml-2">
                        Подробнее <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
                      </span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {filteredDiscoveries.length === 0 && (
          <div className="text-center py-16 text-slate-500 space-y-3">
            <p className="text-lg">Ничего не найдено по вашему запросу</p>
            <button
              onClick={() => {
                setSearchQuery('');
                setActiveTab('Все');
                onClearCategoryFilter();
              }}
              className="text-xs text-indigo-400 hover:underline"
            >
              Сбросить фильтры поиска
            </button>
          </div>
        )}
      </div>
    </section>
  );
};
