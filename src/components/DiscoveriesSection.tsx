import React, { useState, useMemo, useEffect } from 'react';
import { DISCOVERIES, type Discovery } from '../data/discoveries.ts';
import {
  Search, Bookmark, BookmarkCheck, ArrowRight,
  LayoutGrid, Table as TableIcon, ArrowUpDown, Download, Check, ChevronLeft, ChevronRight
} from 'lucide-react';
import { useLanguage } from '../i18n/LanguageContext.tsx';
import { getDiscoveryCategoryLabel } from '../i18n/catalogTranslations.ts';
import { getLocalizedDiscovery } from '../i18n/discoveriesTranslations.ts';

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
  const { lang, t, tr } = useLanguage();

  const [activeTab, setActiveTab] = useState<string>('Все');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [viewMode, setViewMode] = useState<'grid' | 'table'>('grid');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc' | 'default'>('default');
  const [downloaded, setDownloaded] = useState(false);
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [showAllRows, setShowAllRows] = useState<boolean>(false);

  const effectiveCategory =
    selectedCategoryFilter || (activeTab === 'Все' ? null : activeTab);

  useEffect(() => {
    setCurrentPage(1);
  }, [effectiveCategory, searchQuery, sortOrder, viewMode]);

  const filteredDiscoveries = useMemo(() => {
    let list = DISCOVERIES.filter((raw) => {
      if (effectiveCategory && raw.category.toLowerCase() !== effectiveCategory.toLowerCase()) {
        return false;
      }

      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase().trim();
        const loc = getLocalizedDiscovery(raw, lang);
        const fields = [
          raw.title,
          raw.summary,
          raw.year,
          raw.category,
          ...raw.scientists,
          ...raw.tags,
          loc.title,
          loc.summary,
          loc.year,
          loc.category,
          ...loc.scientists,
          ...loc.tags,
        ];
        return fields.some((f) => f.toLowerCase().includes(q));
      }

      return true;
    });

    if (sortOrder !== 'default') {
      list = [...list].sort((a, b) => {
        const parseY = (y: string) => {
          if (y.includes('до н.э.') || y.includes('МЭӨ') || y.includes('BCE')) {
            return -(parseInt(y.replace(/\D/g, ''), 10) || 0);
          }
          if (y.includes('млн') || y.includes('million')) {
            return -(parseInt(y.replace(/\D/g, ''), 10) || 0) * 1000000;
          }
          return parseInt(y.replace(/\D/g, ''), 10) || 0;
        };
        const yA = parseY(a.year);
        const yB = parseY(b.year);
        return sortOrder === 'asc' ? yA - yB : yB - yA;
      });
    }

    return list.map((raw) => getLocalizedDiscovery(raw, lang));
  }, [effectiveCategory, searchQuery, sortOrder, lang]);

  const pageSize = viewMode === 'table' ? 15 : 9;
  const totalPages = Math.max(1, Math.ceil(filteredDiscoveries.length / pageSize));
  const safePage = Math.min(currentPage, totalPages);

  const visibleDiscoveries = useMemo(() => {
    if (showAllRows) return filteredDiscoveries;
    const start = (safePage - 1) * pageSize;
    return filteredDiscoveries.slice(start, start + pageSize);
  }, [filteredDiscoveries, showAllRows, safePage, pageSize]);

  const rangeStart = filteredDiscoveries.length === 0 ? 0 : showAllRows ? 1 : (safePage - 1) * pageSize + 1;
  const rangeEnd = showAllRows
    ? filteredDiscoveries.length
    : Math.min(safePage * pageSize, filteredDiscoveries.length);

  const handleExportData = () => {
    const localizedList = DISCOVERIES.map((raw) => getLocalizedDiscovery(raw, lang));
    const jsonStr = JSON.stringify(localizedList, null, 2);
    const blob = new Blob([jsonStr], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = tr('Bilimora_Discoveries_RU.json', 'Bilimora_Neeltuud_MN.json', 'Bilimora_Discoveries_EN.json');
    a.click();
    URL.revokeObjectURL(url);
    setDownloaded(true);
    setTimeout(() => setDownloaded(false), 2500);
  };

  return (
    <section
      id="discoveries"
      className="py-16 lg:py-24 border-b border-[#E2E8F0] dark:border-[#262A33] bg-[#FFFFFF] dark:bg-[#0B0C0E]"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Editorial Header */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-8">
          <div className="max-w-2xl">
            <p className="text-xs font-mono tracking-[0.08em] text-[#64748B] dark:text-[#848077] mb-2">
              {tr('03 · Архив открытий', '03 · Шинжлэх ухааны архив', '03 · Discovery Archive')}
            </p>
            <h2 className="font-serif text-3xl sm:text-4xl font-bold text-[#0F172A] dark:text-[#F4F1EA] tracking-tight text-balance">
              {t.discoveriesTitle}
            </h2>
            <p className="mt-2 text-base text-[#475569] dark:text-[#B8B3A8]">
              {t.discoveriesSubtitle}
            </p>
          </div>

          {/* Search & View Controls */}
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative w-full sm:w-64">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#64748B] dark:text-[#848077]" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={t.discoveriesSearchPlaceholder}
                className="w-full bg-white dark:bg-[#121418] border border-[#E2E8F0] dark:border-[#262A33] rounded-lg pl-9 pr-3 py-2 text-xs text-[#0F172A] dark:text-[#F4F1EA] placeholder-[#64748B] dark:placeholder-[#848077] focus:outline-none focus:border-[#1D4ED8] dark:focus:border-[#3B82F6]"
              />
            </div>

            <div className="flex items-center border border-[#E2E8F0] dark:border-[#262A33] rounded-lg bg-white dark:bg-[#121418] p-0.5">
              <button
                type="button"
                onClick={() => setViewMode('grid')}
                className={`px-2.5 py-1.5 rounded-md text-xs font-medium flex items-center gap-1.5 cursor-pointer transition-colors whitespace-nowrap shrink-0 ${
                  viewMode === 'grid'
                    ? 'bg-[#0F172A] dark:bg-[#F4F1EA] text-[#FFFFFF] dark:text-[#0B0C0E]'
                    : 'text-[#475569] dark:text-[#B8B3A8]'
                }`}
              >
                <LayoutGrid className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">{tr('Каталог', 'Хүснэгт', 'Catalog')}</span>
              </button>
              <button
                type="button"
                onClick={() => setViewMode('table')}
                className={`px-2.5 py-1.5 rounded-md text-xs font-medium flex items-center gap-1.5 cursor-pointer transition-colors whitespace-nowrap shrink-0 ${
                  viewMode === 'table'
                    ? 'bg-[#0F172A] dark:bg-[#F4F1EA] text-[#FFFFFF] dark:text-[#0B0C0E]'
                    : 'text-[#475569] dark:text-[#B8B3A8]'
                }`}
              >
                <TableIcon className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">{tr('Реестр', 'Жагсаалт', 'Ledger')}</span>
              </button>
            </div>

            <button
              type="button"
              onClick={() => {
                if (sortOrder === 'default') setSortOrder('asc');
                else if (sortOrder === 'asc') setSortOrder('desc');
                else setSortOrder('default');
              }}
              className="px-3 py-2 rounded-lg bg-white dark:bg-[#121418] border border-[#E2E8F0] dark:border-[#262A33] text-xs font-medium text-[#475569] dark:text-[#B8B3A8] hover:text-[#0F172A] dark:hover:text-[#F4F1EA] flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
            >
              <ArrowUpDown className="w-3.5 h-3.5" />
              <span className="font-mono">
                {sortOrder === 'default'
                  ? tr('Хронология', 'Он дараалал', 'Timeline')
                  : sortOrder === 'asc'
                  ? tr('↑ Древние', '↑ Эртний', '↑ Oldest')
                  : tr('↓ Новые', '↓ Шинэ', '↓ Newest')}
              </span>
            </button>

            <button
              type="button"
              onClick={handleExportData}
              className="px-3 py-2 rounded-lg bg-white dark:bg-[#121418] border border-[#E2E8F0] dark:border-[#262A33] text-xs font-medium text-[#475569] dark:text-[#B8B3A8] hover:text-[#0F172A] dark:hover:text-[#F4F1EA] flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
              title="JSON"
            >
              {downloaded ? <Check className="w-3.5 h-3.5 text-[#1D4ED8] dark:text-[#3B82F6]" /> : <Download className="w-3.5 h-3.5" />}
              <span className="hidden sm:inline font-mono">JSON</span>
            </button>
          </div>
        </div>

        {/* Category Filter Tabs */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-4 no-scrollbar mb-5 border-b border-[#E2E8F0] dark:border-[#262A33]">
          {CATEGORY_TABS.map((tab) => {
            const isSelected =
              (effectiveCategory === null && tab === 'Все') ||
              effectiveCategory?.toLowerCase() === tab.toLowerCase();

            return (
              <button
                key={tab}
                type="button"
                onClick={() => {
                  onClearCategoryFilter();
                  setActiveTab(tab);
                }}
                className={`px-3 py-1.5 rounded-md text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  isSelected
                    ? 'bg-[#1D4ED8] dark:bg-[#3B82F6] text-white'
                    : 'text-[#475569] dark:text-[#B8B3A8] hover:bg-[#F8FAFC] dark:hover:bg-[#121418]'
                }`}
              >
                {getDiscoveryCategoryLabel(tab, lang)}
              </button>
            );
          })}
        </div>

        {/* Accession & Pagination Summary */}
        <div className="flex flex-wrap items-center justify-between gap-3 text-xs font-mono text-[#64748B] dark:text-[#848077] mb-6">
          <div className="flex flex-wrap items-center gap-3">
            <span>
              {tr('Показано', 'Харагдаж буй:', 'Showing')}{' '}
              <strong className="text-[#0F172A] dark:text-[#F4F1EA] tabular-nums">
                {rangeStart}–{rangeEnd}
              </strong>{' '}
              {tr('из', 'нийт', 'of')}{' '}
              <strong className="text-[#0F172A] dark:text-[#F4F1EA] tabular-nums">
                {filteredDiscoveries.length}
              </strong>
            </span>
            {effectiveCategory && (
              <button
                type="button"
                onClick={onClearCategoryFilter}
                className="text-[#1D4ED8] dark:text-[#3B82F6] hover:underline cursor-pointer"
              >
                {getDiscoveryCategoryLabel(effectiveCategory, lang)} ×
              </button>
            )}
          </div>

          {filteredDiscoveries.length > pageSize && (
            <button
              type="button"
              onClick={() => setShowAllRows((prev) => !prev)}
              className="text-[#1D4ED8] dark:text-[#60A5FA] hover:underline cursor-pointer whitespace-nowrap shrink-0"
            >
              {showAllRows
                ? tr('Свернуть постранично', 'Хуудсаар харах', 'Paginate view')
                : tr(
                    `Показать весь список (${filteredDiscoveries.length})`,
                    `Бүгдийг харах (${filteredDiscoveries.length})`,
                    `Show all (${filteredDiscoveries.length})`
                  )}
            </button>
          )}
        </div>

        {/* Chronological Register Table View */}
        {viewMode === 'table' ? (
          <div className="overflow-x-auto rounded-xl border border-[#E2E8F0] dark:border-[#262A33] bg-white dark:bg-[#121418]">
            <table className="w-full text-left text-xs sm:text-sm">
              <thead className="bg-[#F8FAFC] dark:bg-[#1A1D23] text-[#64748B] dark:text-[#848077] font-mono text-[11px] tracking-wider border-b border-[#E2E8F0] dark:border-[#262A33]">
                <tr>
                  <th className="py-3 px-4 font-semibold">{tr('Открытие', 'Нээлт', 'Discovery')}</th>
                  <th className="py-3 px-4 font-semibold">{tr('Автор', 'Эрдэмтэн', 'Scientist')}</th>
                  <th className="py-3 px-4 font-semibold">{tr('Год', 'Он', 'Year')}</th>
                  <th className="py-3 px-4 font-semibold hidden md:table-cell">{tr('Суть', 'Гол санаа', 'Summary')}</th>
                  <th className="py-3 px-4 font-semibold text-right">{tr('Действие', 'Үйлдэл', 'Action')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0] dark:divide-[#262A33]">
                {visibleDiscoveries.map((discovery) => (
                  <tr
                    key={discovery.id}
                    onClick={() => onSelectDiscovery(discovery)}
                    className="hover:bg-[#F8FAFC] dark:hover:bg-[#1A1D23]/70 cursor-pointer transition-colors group"
                  >
                    <td className="py-3.5 px-4 font-semibold text-[#0F172A] dark:text-[#F4F1EA] group-hover:text-[#1D4ED8] dark:group-hover:text-[#3B82F6]">
                      <div>{discovery.title}</div>
                      <div className="text-[11px] font-mono text-[#64748B] dark:text-[#848077] md:hidden mt-0.5">
                        {discovery.category}
                      </div>
                    </td>
                    <td className="py-3.5 px-4 text-[#475569] dark:text-[#B8B3A8]">
                      {discovery.scientists.join(', ')}
                    </td>
                    <td className="py-3.5 px-4 font-mono tabular-nums text-[#1D4ED8] dark:text-[#3B82F6] whitespace-nowrap">
                      {discovery.year}
                    </td>
                    <td className="py-3.5 px-4 text-[#475569] dark:text-[#B8B3A8] hidden md:table-cell max-w-md truncate">
                      {discovery.summary}
                    </td>
                    <td className="py-3.5 px-4 text-right whitespace-nowrap font-mono text-xs text-[#64748B] dark:text-[#848077] group-hover:text-[#0F172A] dark:group-hover:text-[#F4F1EA]">
                      {tr('Открыть →', 'Нээх →', 'Open →')}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          /* Editorial Grid View */
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {visibleDiscoveries.map((discovery) => {
              const isSaved = savedDiscoveryIds.includes(discovery.id);
              const saveLabel = isSaved
                ? tr('Удалить из закладок', 'Тэмдэглэлээс хасах', 'Remove bookmark')
                : tr('Сохранить', 'Хадгалах', 'Bookmark');

              return (
                <article
                  key={discovery.id}
                  onClick={() => onSelectDiscovery(discovery)}
                  className="group rounded-xl p-6 bg-white dark:bg-[#121418] border border-[#E2E8F0] dark:border-[#262A33] hover:border-[#1D4ED8] dark:hover:border-[#3B82F6] transition-colors cursor-pointer flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-3">
                      <span className="text-[11px] font-mono text-[#64748B] dark:text-[#848077]">
                        {discovery.category} ·{' '}
                        <span className="tabular-nums text-[#1D4ED8] dark:text-[#3B82F6] font-medium">
                          {discovery.year}
                        </span>
                      </span>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onToggleSave(discovery.id);
                        }}
                        className="p-1 text-[#64748B] dark:text-[#848077] hover:text-[#1D4ED8] dark:hover:text-[#3B82F6] transition-colors cursor-pointer"
                        title={saveLabel}
                        aria-label={saveLabel}
                      >
                        {isSaved ? (
                          <BookmarkCheck className="w-4 h-4 text-[#1D4ED8] dark:text-[#3B82F6]" />
                        ) : (
                          <Bookmark className="w-4 h-4" />
                        )}
                      </button>
                    </div>

                    <h3 className="font-serif text-lg font-semibold text-[#0F172A] dark:text-[#F4F1EA] group-hover:text-[#1D4ED8] dark:group-hover:text-[#3B82F6] transition-colors mb-2 leading-snug">
                      {discovery.title}
                    </h3>

                    <p className="text-xs text-[#475569] dark:text-[#B8B3A8] line-clamp-3 leading-relaxed mb-4">
                      {discovery.summary}
                    </p>
                  </div>

                  <div className="pt-3 border-t border-[#E2E8F0]/70 dark:border-[#262A33] flex items-center justify-between text-xs">
                    <span className="text-[#64748B] dark:text-[#848077] truncate">
                      {discovery.scientists.join(', ')}
                    </span>
                    <span className="font-medium text-[#0F172A] dark:text-[#F4F1EA] group-hover:text-[#1D4ED8] dark:group-hover:text-[#3B82F6] flex items-center gap-1 shrink-0 ml-2">
                      {t.discoveriesDetailsBtn} <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
                    </span>
                  </div>
                </article>
              );
            })}
          </div>
        )}

        {/* Pagination Bar */}
        {!showAllRows && totalPages > 1 && (
          <div className="mt-8 pt-6 border-t border-[#E2E8F0] dark:border-[#262A33] flex flex-wrap items-center justify-between gap-4">
            <div className="text-xs font-mono text-[#64748B] dark:text-[#848077] tabular-nums">
              {tr(`Страница ${safePage} из ${totalPages}`, `Хуудас ${safePage} / ${totalPages}`, `Page ${safePage} of ${totalPages}`)}
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={safePage <= 1}
                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                className="px-3 py-2 rounded-lg border border-[#E2E8F0] dark:border-[#262A33] bg-white dark:bg-[#121418] text-xs font-medium text-[#0F172A] dark:text-[#F4F1EA] disabled:opacity-40 disabled:cursor-not-allowed hover:border-[#1D4ED8] dark:hover:border-[#3B82F6] flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
                <span>{tr('Назад', 'Өмнөх', 'Prev')}</span>
              </button>

              <button
                type="button"
                disabled={safePage >= totalPages}
                onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                className="px-3 py-2 rounded-lg border border-[#E2E8F0] dark:border-[#262A33] bg-white dark:bg-[#121418] text-xs font-medium text-[#0F172A] dark:text-[#F4F1EA] disabled:opacity-40 disabled:cursor-not-allowed hover:border-[#1D4ED8] dark:hover:border-[#3B82F6] flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0"
              >
                <span>{tr('Вперёд', 'Дараах', 'Next')}</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}

        {filteredDiscoveries.length === 0 && (
          <div className="text-center py-16 text-[#64748B] dark:text-[#848077] space-y-3">
            <p className="text-base">
              {tr('По вашему запросу ничего не найдено.', 'Таны хайлтад тохирох илэрц олдсонгүй.', 'No matching discoveries found.')}
            </p>
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setActiveTab('Все');
                onClearCategoryFilter();
              }}
              className="text-xs text-[#1D4ED8] dark:text-[#3B82F6] hover:underline cursor-pointer"
            >
              {tr('Сбросить фильтры', 'Шүүлтүүрийг арилгах', 'Reset filters')}
            </button>
          </div>
        )}
      </div>
    </section>
  );
};
