import React from 'react';
import { CATEGORIES } from '../data/categories.ts';
import { 
  Landmark, Globe, Dna, FlaskConical, Atom, Binary, Cpu, BookOpen, 
  Languages, Sparkles, Zap, Code2, ArrowUpRight 
} from 'lucide-react';
import { useLanguage } from '../i18n/LanguageContext.tsx';

interface CategoriesSectionProps {
  selectedCategory: string | null;
  onSelectCategory: (categoryName: string) => void;
}

const ICON_MAP: Record<string, React.ElementType> = {
  Landmark,
  Globe,
  Dna,
  FlaskConical,
  Atom,
  Binary,
  Cpu,
  BookOpen,
  Languages,
  Sparkles,
  Zap,
  Code2,
};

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
    <section id="categories" className="py-20 border-t border-slate-800 bg-slate-950 relative overflow-hidden">
      {/* Background glow */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[800px] h-[350px] bg-indigo-900/10 rounded-full blur-3xl pointer-events-none -z-10" />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Section Header */}
        <div className="text-center max-w-2xl mx-auto mb-14">
          <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-slate-900 border border-slate-800 text-xs font-bold text-indigo-400 mb-3 shadow-sm">
            <Sparkles className="w-3.5 h-3.5" />
            <span>{isMn ? '12 Салбар шинжлэх ухаан' : '12 Направлений обучения'}</span>
          </div>
          <h2 className="text-3xl sm:text-4xl font-extrabold text-white tracking-tight">
            {t.categoriesTitle}
          </h2>
          <p className="mt-2 text-base text-slate-400">
            {t.categoriesSubtitle}
          </p>
        </div>

        {/* 12 Categories Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-5 sm:gap-6">
          {CATEGORIES.map((cat) => {
            const Icon = ICON_MAP[cat.iconName] || BookOpen;
            const isSelected = selectedCategory === cat.name;
            const displayName = isMn ? (CATEGORY_NAMES_MN[cat.name] || cat.name) : cat.name;

            return (
              <div
                key={cat.id}
                onClick={() => onSelectCategory(cat.name)}
                className={`group relative rounded-2xl p-6 transition-all duration-300 cursor-pointer border ${
                  isSelected
                    ? 'bg-slate-900/95 border-indigo-500 shadow-xl shadow-indigo-500/20 ring-2 ring-indigo-500/50 scale-[1.02]'
                    : 'bg-slate-900/40 hover:bg-slate-900/80 border-slate-800 hover:border-indigo-500/40 shadow-lg hover:shadow-indigo-500/10 hover:-translate-y-1'
                }`}
              >
                {/* Top header of card */}
                <div className="flex items-start justify-between mb-4">
                  <div className={`w-12 h-12 rounded-2xl flex items-center justify-center ${cat.bgLight} border ${cat.borderColor} group-hover:scale-110 transition-transform duration-300 shadow-sm`}>
                    <Icon className="w-6 h-6" />
                  </div>
                  <span className="text-xs font-semibold text-slate-400 group-hover:text-indigo-300 flex items-center gap-1 transition-colors">
                    {isMn ? 'Үзэх' : 'Изучить'} <ArrowUpRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
                  </span>
                </div>

                {/* Name */}
                <h3 className="text-lg font-bold text-white mb-1 group-hover:text-indigo-200 transition-colors">
                  {displayName}
                </h3>

                {/* Count badge */}
                <div className="inline-block text-[11px] font-bold text-slate-400 mb-2">
                  {isMn ? `${cat.articlesCount} (нээлтүүд)` : cat.articlesCount}
                </div>

                <p className="text-xs text-slate-400 line-clamp-2 leading-relaxed mb-4">
                  {cat.description}
                </p>

                {/* Popular topic chips */}
                <div className="flex flex-wrap gap-1.5 pt-3 border-t border-slate-800/80">
                  {cat.popularTopics.slice(0, 2).map((topic, i) => (
                    <span
                      key={i}
                      className="text-[10px] px-2 py-0.5 rounded-md bg-slate-800/80 text-slate-300 group-hover:bg-indigo-950/60 group-hover:text-indigo-200 border border-transparent group-hover:border-indigo-500/20 transition-all"
                    >
                      {topic}
                    </span>
                  ))}
                </div>
              </div>
            );
          })}
        </div>

        {selectedCategory && (
          <div className="mt-8 text-center">
            <button
              onClick={() => onSelectCategory('')}
              className="text-xs text-slate-400 hover:text-white underline cursor-pointer"
            >
              {isMn ? `Шүүлтүүрийг цуцлах («${selectedCategory}»)` : `Сбросить фильтр по категории («${selectedCategory}»)`}
            </button>
          </div>
        )}
      </div>
    </section>
  );
};
