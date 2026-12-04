import React, { useState, useMemo } from 'react';
import { DISCOVERIES, type Discovery } from '../data/discoveries.ts';
import {
  Search, Bookmark, BookmarkCheck, ArrowRight,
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

  const effectiveCategory =
    selectedCategoryFilter || (activeTab === 'Все' || activeTab === 'Бүгд' ? null : activeTab);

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
        const inTags = d.tags.some((tag) => tag.toLowerCase().includes(q));
        return inTitle || inSummary || inYear || inScientists || inTags;
      }

      return true;
    });

    if (sortOrder !== 'default') {
      list = [...list].sort((a, b) => {
        const parseY = (y: string) => {
          if (y.includes('до н.э.') || y.includes('МЭӨ')) {
            return -(parseInt(y.replace(/\D/g, ''), 10) || 0);
          }
          if (y.includes('млн')) {
            return -(parseInt(y.replace(/\D/g, ''), 10) || 0) * 1000000;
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
    a.download = isMn ? 'Medleg_Neeltuud.json' : 'Bilimora_Discoveries.json';
    a.click();
    URL.revokeObjectURL(url);
    setDownloaded(true);
    setTimeout(() => setDownloaded(false), 2500);
  };

  return (
    <section
      id="discoveries"
      className="py-16 lg:py-24 border-b border-[#DED9CE] dark:border-[#262A33] bg-[#EFECE6]/45 dark:bg-[#0B0C0E]"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Editorial Header */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-10">
          <div className="max-w-2xl">
            <p className="text-xs font-mono uppercase tracking-[0.16em] text-[#787268] dark:text-[#848077] mb-2">
              {isMn ? '02 · Шинжлэх ухааны архив' : '02 · Архив открытий'}
            </p>
            <h2 className="font-serif text-3xl sm:text-4xl font-bold text-[#181715] dark:text-[#F4F1EA] tracking-tight">
              {t.discoveriesTitle}
            </h2>
            <p className="mt-2 text-base text-[#524E48] dark:text-[#B8B3A8]">
              {t.discoveriesSubtitle}
            </p>
          </div>

          {/* Search & View Controls */}
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative w-full sm:w-64">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#787268] dark:text-[#848077]" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={t.discoveriesSearchPlaceholder}
                className="w-full bg-white dark:bg-[#121418] border border-[#DED9CE] dark:border-[#262A33] rounded-lg pl-9 pr-3 py-2 text-xs text-[#181715] dark:text-[#F4F1EA] placeholder-[#787268] dark:placeholder-[#848077] focus:outline-none focus:border-[#1D4ED8] dark:focus:border-[#3B82F6]"
              />
            </div>

            <div className="flex items-center border border-[#DED9CE] dark:border-[#262A33] rounded-lg bg-white dark:bg-[#121418] p-0.5">
              <button
                onClick={() => setViewMode('grid')}
                className={`px-2.5 py-1.5 rounded-md text-xs font-medium flex items-center gap-1.5 cursor-pointer transition-colors ${
                  viewMode === 'grid'
                    ? 'bg-[#181715] dark:bg-[#F4F1EA] text-[#F9F7F2] dark:text-[#0B0C0E]'
                    : 'text-[#524E48] dark:text-[#B8B3A8]'
                }`}
              >
                <LayoutGrid className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">{isMn ? 'Хүснэгт' : 'Каталог'}</span>
              </button>
              <button
                onClick={() => setViewMode('table')}
                className={`px-2.5 py-1.5 rounded-md text-xs font-medium flex items-center gap-1.5 cursor-pointer transition-colors ${
                  viewMode === 'table'
                    ? 'bg-[#181715] dark:bg-[#F4F1EA] text-[#F9F7F2] dark:text-[#0B0C0E]'
                    : 'text-[#524E48] dark:text-[#B8B3A8]'
                }`}
              >
                <TableIcon className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">{isMn ? 'Жагсаалт' : 'Реестр'}</span>
              </button>
            </div>

            <button
              onClick={() => {
                if (sortOrder === 'default') setSortOrder('asc');
                else if (sortOrder === 'asc') setSortOrder('desc');
                else setSortOrder('default');
              }}
              className="px-3 py-2 rounded-lg bg-white dark:bg-[#121418] border border-[#DED9CE] dark:border-[#262A33] text-xs font-medium text-[#524E48] dark:text-[#B8B3A8] hover:text-[#181715] dark:hover:text-[#F4F1EA] flex items-center gap-1.5 cursor-pointer"
            >
              <ArrowUpDown className="w-3.5 h-3.5" />
              <span className="font-mono">
                {sortOrder === 'default' ? 'Хронология' : sortOrder === 'asc' ? '↑ Древние' : '↓ Новые'}
              </span>
            </button>

            <button
              onClick={handleExportData}
              className="px-3 py-2 rounded-lg bg-white dark:bg-[#121418] border border-[#DED9CE] dark:border-[#262A33] text-xs font-medium text-[#524E48] dark:text-[#B8B3A8] hover:text-[#181715] dark:hover:text-[#F4F1EA] flex items-center gap-1.5 cursor-pointer"
              title="JSON"
            >
              {downloaded ? <Check className="w-3.5 h-3.5 text-[#1D4ED8] dark:text-[#3B82F6]" /> : <Download className="w-3.5 h-3.5" />}
              <span className="hidden sm:inline font-mono">JSON</span>
            </button>
          </div>
        </div>

        {/* Category Filter Tabs */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-4 no-scrollbar mb-6 border-b border-[#DED9CE] dark:border-[#262A33]">
          {CATEGORY_TABS.map((tab) => {
            const isSelected =
              (effectiveCategory === null && tab === 'Все') ||
              effectiveCategory?.toLowerCase() === tab.toLowerCase();

            return (
              <button
                key={tab}
                onClick={() => {
                  onClearCategoryFilter();
                  setActiveTab(tab);
                }}
                className={`px-3 py-1.5 rounded-md text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
                  isSelected
                    ? 'bg-[#1D4ED8] dark:bg-[#3B82F6] text-white'
                    : 'text-[#524E48] dark:text-[#B8B3A8] hover:bg-white dark:hover:bg-[#121418]'
                }`}
              >
                {tab}
              </button>
            );
          })}
        </div>

        {/* Accession Count */}
        <div className="flex items-center justify-between text-xs font-mono text-[#787268] dark:text-[#848077] mb-6">
          <span>
            {isMn ? 'Нийт олдсон:' : 'Записей в выборке:'}{' '}
            <strong className="text-[#181715] dark:text-[#F4F1EA] tabular-nums">
              {filteredDiscoveries.length}
            </strong>
          </span>
          {effectiveCategory && (
            <button
              onClick={onClearCategoryFilter}
              className="text-[#1D4ED8] dark:text-[#3B82F6] hover:underline cursor-pointer"
            >
              {effectiveCategory} ×
            </button>
          )}
        </div>

        {/* Chronological Register Table View */}
        {viewMode === 'table' ? (
          <div className="overflow-x-auto rounded-xl border border-[#DED9CE] dark:border-[#262A33] bg-white dark:bg-[#121418]">
            <table className="w-full text-left text-xs sm:text-sm">
              <thead className="bg-[#EFECE6]/70 dark:bg-[#1A1D23] text-[#787268] dark:text-[#848077] font-mono text-[11px] uppercase tracking-wider border-b border-[#DED9CE] dark:border-[#262A33]">
                <tr>
                  <th className="py-3 px-4 font-semibold">Открытие</th>
                  <th className="py-3 px-4 font-semibold">Автор</th>
                  <th className="py-3 px-4 font-semibold">Год</th>
                  <th className="py-3 px-4 font-semibold hidden md:table-cell">Суть</th>
                  <th className="py-3 px-4 font-semibold text-right">Действие</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#DED9CE] dark:divide-[#262A33]">
                {filteredDiscoveries.map((discovery) => (
                  <tr
                    key={discovery.id}
                    onClick={() => onSelectDiscovery(discovery)}
                    className="hover:bg-[#EFECE6]/50 dark:hover:bg-[#1A1D23]/60 cursor-pointer transition-colors group"
                  >
                    <td className="py-3.5 px-4 font-semibold text-[#181715] dark:text-[#F4F1EA] group-hover:text-[#1D4ED8] dark:group-hover:text-[#3B82F6]">
                      <div>{discovery.title}</div>
                      <div className="text-[11px] font-mono text-[#787268] dark:text-[#848077] md:hidden mt-0.5">
                        {discovery.category}
                      </div>
                    </td>
                    <td className="py-3.5 px-4 text-[#524E48] dark:text-[#B8B3A8]">
                      {discovery.scientists.join(', ')}
                    </td>
                    <td className="py-3.5 px-4 font-mono tabular-nums text-[#1D4ED8] dark:text-[#3B82F6] whitespace-nowrap">
                      {discovery.year}
                    </td>
                    <td className="py-3.5 px-4 text-[#524E48] dark:text-[#B8B3A8] hidden md:table-cell max-w-md truncate">
                      {discovery.summary}
                    </td>
                    <td className="py-3.5 px-4 text-right whitespace-nowrap font-mono text-xs text-[#787268] dark:text-[#848077] group-hover:text-[#181715] dark:group-hover:text-[#F4F1EA]">
                      Открыть →
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          /* Editorial Grid View */
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {filteredDiscoveries.map((discovery) => {
              const isSaved = savedDiscoveryIds.includes(discovery.id);

              return (
                <article
                  key={discovery.id}
                  onClick={() => onSelectDiscovery(discovery)}
                  className="group rounded-xl p-6 bg-white dark:bg-[#121418] border border-[#DED9CE] dark:border-[#262A33] hover:border-[#1D4ED8] dark:hover:border-[#3B82F6] transition-colors cursor-pointer flex flex-col justify-between"
                >
                  <div>
                    {/* Unboxed Metadata Line */}
                    <div className="flex items-center justify-between gap-2 mb-3">
                      <span className="text-[11px] font-mono uppercase tracking-wider text-[#787268] dark:text-[#848077]">
                        {discovery.category} · <span className="tabular-nums text-[#1D4ED8] dark:text-[#3B82F6]">{discovery.year}</span>
                      </span>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          onToggleSave(discovery.id);
                        }}
                        className="p-1 text-[#787268] dark:text-[#848077] hover:text-[#1D4ED8] dark:hover:text-[#3B82F6] transition-colors cursor-pointer"
                        title={isSaved ? 'Удалить из закладок' : 'Сохранить'}
                      >
                        {isSaved ? (
                          <BookmarkCheck className="w-4 h-4 text-[#1D4ED8] dark:text-[#3B82F6]" />
                        ) : (
                          <Bookmark className="w-4 h-4" />
                        )}
                      </button>
                    </div>

                    <h3 className="font-serif text-lg font-semibold text-[#181715] dark:text-[#F4F1EA] group-hover:text-[#1D4ED8] dark:group-hover:text-[#3B82F6] transition-colors mb-2 leading-snug">
                      {discovery.title}
                    </h3>

                    <p className="text-xs text-[#524E48] dark:text-[#B8B3A8] line-clamp-3 leading-relaxed mb-4">
                      {discovery.summary}
                    </p>
                  </div>

                  <div className="pt-3 border-t border-[#DED9CE]/70 dark:border-[#262A33] flex items-center justify-between text-xs">
                    <span className="text-[#787268] dark:text-[#848077] truncate">
                      {discovery.scientists.join(', ')}
                    </span>
                    <span className="font-medium text-[#181715] dark:text-[#F4F1EA] group-hover:text-[#1D4ED8] dark:group-hover:text-[#3B82F6] flex items-center gap-1 shrink-0 ml-2">
                      Подробнее <ArrowRight className="w-3.5 h-3.5" />
                    </span>
                  </div>
                </article>
              );
            })}
          </div>
        )}

        {filteredDiscoveries.length === 0 && (
          <div className="text-center py-16 text-[#787268] dark:text-[#848077] space-y-3">
            <p className="text-base">По вашему запросу ничего не найдено.</p>
            <button
              onClick={() => {
                setSearchQuery('');
                setActiveTab('Все');
                onClearCategoryFilter();
              }}
              className="text-xs text-[#1D4ED8] dark:text-[#3B82F6] hover:underline cursor-pointer"
            >
              Сбросить фильтры
            </button>
          </div>
        )}
      </div>
    </section>
  );
};
