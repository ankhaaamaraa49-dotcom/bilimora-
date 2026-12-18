import React from 'react';
import { CATEGORIES } from '../data/categories.ts';
import { ArrowUpRight } from 'lucide-react';
import { useLanguage } from '../i18n/LanguageContext.tsx';

interface CategoriesSectionProps {
  selectedCategory: string | null;
  onSelectCategory: (categoryName: string) => void;
}

const CATEGORY_NAMES_MN: Record<string, string> = {
  'Физика': 'Физик',
  'Математика': 'Математик',
  'Химия': 'Хими',
  'Биология': 'Биологи',
  'Информатика': 'Мэдээлэл зүй',
  'Астрономия': 'Одон орон',
  'История': 'Түүх',
  'География': 'Газар зүй',
  'Медицина': 'Анагаах ухаан',
  'Технологии': 'Технологи',
  'Философия': 'Философи',
  'Лингвистика': 'Хэл шинжлэл',
};

export const CategoriesSection: React.FC<CategoriesSectionProps> = ({
  selectedCategory,
  onSelectCategory,
}) => {
  const { lang, t } = useLanguage();
  const isMn = lang === 'mn';

  return (
    <section
      id="categories"
      className="py-16 lg:py-24 border-b border-[#E2E8F0] dark:border-[#262A33] bg-[#F8FAFC]/60 dark:bg-[#0F1115]"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Editorial Section Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10">
          <div className="max-w-2xl">
            <p className="text-xs font-mono tracking-[0.08em] text-[#64748B] dark:text-[#848077] mb-2">
              {isMn ? '02 · Шинжлэх ухааны ангилал' : '02 · Классификатор наук'}
            </p>
            <h2 className="font-serif text-3xl sm:text-4xl font-bold text-[#0F172A] dark:text-[#F4F1EA] tracking-tight text-balance">
              {t.categoriesTitle}
            </h2>
            <p className="mt-2 text-base text-[#475569] dark:text-[#B8B3A8]">
              {t.categoriesSubtitle}
            </p>
          </div>

          {selectedCategory && (
            <button
              type="button"
              onClick={() => onSelectCategory('')}
              className="text-xs font-mono text-[#1D4ED8] dark:text-[#3B82F6] hover:underline cursor-pointer self-start md:self-auto whitespace-nowrap shrink-0"
            >
              {isMn
                ? `Шүүлтүүр цуцлах («${selectedCategory}»)`
                : `Сбросить фильтр: ${selectedCategory}`}
            </button>
          )}
        </div>

        {/* Architectural Hairline Index Matrix */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 border-t border-l border-[#E2E8F0] dark:border-[#262A33] bg-white dark:bg-[#121418]">
          {CATEGORIES.map((cat, idx) => {
            const isSelected = selectedCategory === cat.name;
            const displayName = isMn ? (CATEGORY_NAMES_MN[cat.name] || cat.name) : cat.name;
            const indexLabel = String(idx + 1).padStart(2, '0');

            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => onSelectCategory(cat.name)}
                className={`group text-left p-6 border-r border-b border-[#E2E8F0] dark:border-[#262A33] transition-colors cursor-pointer flex flex-col justify-between min-h-[180px] ${
                  isSelected
                    ? 'bg-[#EFF6FF]/60 dark:bg-[#1A1D23]'
                    : 'bg-white dark:bg-[#121418] hover:bg-[#F8FAFC] dark:hover:bg-[#1A1D23]'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between mb-4">
                    <span className="font-mono text-xs text-[#64748B] dark:text-[#848077] tabular-nums">
                      {indexLabel} · {cat.articlesCount}
                    </span>
                    <ArrowUpRight className="w-4 h-4 text-[#64748B] dark:text-[#848077] group-hover:text-[#1D4ED8] dark:group-hover:text-[#3B82F6] group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-all" />
                  </div>

                  <h3 className="font-serif text-xl font-semibold text-[#0F172A] dark:text-[#F4F1EA] group-hover:text-[#1D4ED8] dark:group-hover:text-[#3B82F6] transition-colors mb-2">
                    {displayName}
                  </h3>

                  <p className="text-xs text-[#475569] dark:text-[#B8B3A8] line-clamp-2 leading-relaxed">
                    {cat.description}
                  </p>
                </div>

                <div className="mt-4 pt-3 border-t border-[#E2E8F0]/60 dark:border-[#262A33]/70 text-[11px] font-mono text-[#64748B] dark:text-[#848077] truncate">
                  {cat.popularTopics.slice(0, 2).join(' · ')}
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
};
