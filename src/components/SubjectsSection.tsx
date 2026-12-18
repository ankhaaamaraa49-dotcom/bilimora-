import React, { useState, useMemo } from 'react';
import { SUBJECTS, TOTAL_LESSONS_COUNT, type Subject, type Lesson } from '../data/subjects.ts';
import { ChevronRight, Search } from 'lucide-react';
import { useLanguage } from '../i18n/LanguageContext.tsx';

interface SubjectsSectionProps {
  onOpenLesson: (subject: Subject, lesson?: Lesson) => void;
}

const SUBJECT_NAMES_MN: Record<string, string> = {
  'Алгебра': 'Алгебр',
  'Геометрия': 'Геометр',
  'Математический анализ': 'Математик анализ',
  'Физика': 'Физик',
  'Химия': 'Хими',
  'Биология': 'Биологи',
  'Информатика и алгоритмы': 'Мэдээлэл зүй ба алгоритм',
  'Астрономия': 'Одон орон',
  'География': 'Газар зүй',
  'Всемирная история': 'Дэлхийн түүх',
  'Обществознание': 'Нийгэм судлал',
  'Литература': 'Уран зохиол',
  'Русский язык': 'Хэл шинжлэл',
  'Английский язык': 'Англи хэл',
  'Экономика': 'Эдийн засаг',
  'Философия и логика': 'Философи ба логик',
  'Психология': 'Сэтгэл зүй',
  'Инженерия и робототехника': 'Инженерчлэл ба робот техник',
};

type SubjectCluster = 'all' | 'stem' | 'natural' | 'humanities';

const STEM_SUBJECTS = new Set([
  'Алгебра',
  'Геометрия',
  'Математический анализ',
  'Физика',
  'Информатика и алгоритмы',
  'Инженерия и робототехника',
]);

const NATURAL_SUBJECTS = new Set([
  'Химия',
  'Биология',
  'Астрономия',
  'География',
]);

export const SubjectsSection: React.FC<SubjectsSectionProps> = ({ onOpenLesson }) => {
  const [filterQuery, setFilterQuery] = useState('');
  const [cluster, setCluster] = useState<SubjectCluster>('all');
  const { lang, t } = useLanguage();
  const isMn = lang === 'mn';

  const filteredSubjects = useMemo(() => {
    return SUBJECTS.filter((sub) => {
      if (cluster === 'stem' && !STEM_SUBJECTS.has(sub.name)) return false;
      if (cluster === 'natural' && !NATURAL_SUBJECTS.has(sub.name)) return false;
      if (cluster === 'humanities' && (STEM_SUBJECTS.has(sub.name) || NATURAL_SUBJECTS.has(sub.name))) {
        return false;
      }
      if (!filterQuery.trim()) return true;
      const mnName = SUBJECT_NAMES_MN[sub.name] || '';
      const q = filterQuery.toLowerCase();
      return (
        sub.name.toLowerCase().includes(q) ||
        mnName.toLowerCase().includes(q) ||
        sub.description.toLowerCase().includes(q)
      );
    });
  }, [cluster, filterQuery]);

  return (
    <section
      id="subjects"
      className="py-16 lg:py-24 border-b border-[#E2E8F0] dark:border-[#262A33] bg-[#F8FAFC]/60 dark:bg-[#0F1115]"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-8">
          <div className="max-w-2xl">
            <p className="text-xs font-mono tracking-[0.08em] text-[#64748B] dark:text-[#848077] mb-2 tabular-nums">
              {isMn
                ? `04 · 18 үндсэн хичээл · ${TOTAL_LESSONS_COUNT.toLocaleString('mn-MN')} сэдэв`
                : `04 · 18 дисциплин · ${TOTAL_LESSONS_COUNT.toLocaleString('ru-RU')} уроков`}
            </p>
            <h2 className="font-serif text-3xl sm:text-4xl font-bold text-[#0F172A] dark:text-[#F4F1EA] tracking-tight text-balance">
              {t.subjectsTitle}
            </h2>
            <p className="mt-2 text-base text-[#475569] dark:text-[#B8B3A8]">
              {t.subjectsSubtitle}
            </p>
          </div>

          <div className="relative w-full md:w-72">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#64748B] dark:text-[#848077]" />
            <input
              type="text"
              value={filterQuery}
              onChange={(e) => setFilterQuery(e.target.value)}
              placeholder={isMn ? 'Хичээл хайх...' : 'Фильтр предметов...'}
              className="w-full bg-white dark:bg-[#121418] border border-[#E2E8F0] dark:border-[#262A33] rounded-lg pl-9 pr-3 py-2 text-xs text-[#0F172A] dark:text-[#F4F1EA] placeholder-[#64748B] dark:placeholder-[#848077] focus:outline-none focus:border-[#1D4ED8] dark:focus:border-[#3B82F6]"
            />
          </div>
        </div>

        {/* Discipline Cluster Filter Tabs */}
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-4 mb-6 border-b border-[#E2E8F0] dark:border-[#262A33]">
          {(
            [
              { id: 'all', label: isMn ? 'Бүх хичээл (18)' : 'Все дисциплины (18)' },
              { id: 'stem', label: isMn ? 'Математик, Физик, ИТ (6)' : 'Точные науки и ИТ (6)' },
              { id: 'natural', label: isMn ? 'Байгалийн ухаан (4)' : 'Естественные науки (4)' },
              { id: 'humanities', label: isMn ? 'Хүмүүнлэг ба Эдийн засаг (8)' : 'Гуманитарные и право (8)' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setCluster(tab.id)}
              className={`px-3 py-1.5 rounded-md text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                cluster === tab.id
                  ? 'bg-[#1D4ED8] dark:bg-[#3B82F6] text-white'
                  : 'text-[#475569] dark:text-[#B8B3A8] hover:bg-white dark:hover:bg-[#121418]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Clean Curriculum Ledger */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredSubjects.map((sub, idx) => {
            const displayName = isMn ? (SUBJECT_NAMES_MN[sub.name] || sub.name) : sub.name;
            const num = String(idx + 1).padStart(2, '0');

            return (
              <button
                key={sub.id}
                type="button"
                onClick={() => onOpenLesson(sub)}
                className="group text-left rounded-xl p-5 bg-white dark:bg-[#121418] border border-[#E2E8F0] dark:border-[#262A33] hover:border-[#1D4ED8] dark:hover:border-[#3B82F6] transition-colors cursor-pointer flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between text-xs font-mono text-[#64748B] dark:text-[#848077] mb-3 tabular-nums">
                    <span>{num}</span>
                    <span>
                      {sub.lessonCount} {isMn ? 'хичээл' : 'уроков'}
                    </span>
                  </div>

                  <h3 className="font-serif text-lg font-semibold text-[#0F172A] dark:text-[#F4F1EA] group-hover:text-[#1D4ED8] dark:group-hover:text-[#3B82F6] transition-colors">
                    {displayName}
                  </h3>
                  <p className="text-xs text-[#475569] dark:text-[#B8B3A8] mt-1.5 leading-relaxed line-clamp-2">
                    {sub.description}
                  </p>
                </div>

                <div className="mt-4 pt-3 border-t border-[#E2E8F0]/70 dark:border-[#262A33] flex items-center justify-between text-xs font-medium text-[#475569] dark:text-[#B8B3A8] group-hover:text-[#0F172A] dark:group-hover:text-[#F4F1EA]">
                  <span>{isMn ? 'Хичээл үзэх' : 'Открыть курс'}</span>
                  <ChevronRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
};
