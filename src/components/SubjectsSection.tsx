import React, { useState } from 'react';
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

export const SubjectsSection: React.FC<SubjectsSectionProps> = ({ onOpenLesson }) => {
  const [filterQuery, setFilterQuery] = useState('');
  const { lang, t } = useLanguage();
  const isMn = lang === 'mn';

  const filteredSubjects = SUBJECTS.filter((sub) => {
    const mnName = SUBJECT_NAMES_MN[sub.name] || '';
    return (
      sub.name.toLowerCase().includes(filterQuery.toLowerCase()) ||
      mnName.toLowerCase().includes(filterQuery.toLowerCase()) ||
      sub.description.toLowerCase().includes(filterQuery.toLowerCase())
    );
  });

  return (
    <section
      id="subjects"
      className="py-16 lg:py-24 border-b border-[#DED9CE] dark:border-[#262A33] bg-[#F9F7F2] dark:bg-[#0B0C0E]"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10">
          <div className="max-w-2xl">
            <p className="text-xs font-mono uppercase tracking-[0.16em] text-[#787268] dark:text-[#848077] mb-2">
              {isMn
                ? `03 · 18 үндсэн хичээл · ${TOTAL_LESSONS_COUNT.toLocaleString('mn-MN')} сэдэв`
                : `03 · 18 дисциплин · ${TOTAL_LESSONS_COUNT.toLocaleString('ru-RU')} уроков`}
            </p>
            <h2 className="font-serif text-3xl sm:text-4xl font-bold text-[#181715] dark:text-[#F4F1EA] tracking-tight">
              {t.subjectsTitle}
            </h2>
            <p className="mt-2 text-base text-[#524E48] dark:text-[#B8B3A8]">
              {t.subjectsSubtitle}
            </p>
          </div>

          <div className="relative w-full md:w-72">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#787268] dark:text-[#848077]" />
            <input
              type="text"
              value={filterQuery}
              onChange={(e) => setFilterQuery(e.target.value)}
              placeholder={isMn ? 'Хичээл хайх...' : 'Фильтр предметов...'}
              className="w-full bg-white dark:bg-[#121418] border border-[#DED9CE] dark:border-[#262A33] rounded-lg pl-9 pr-3 py-2 text-xs text-[#181715] dark:text-[#F4F1EA] placeholder-[#787268] dark:placeholder-[#848077] focus:outline-none focus:border-[#1D4ED8] dark:focus:border-[#3B82F6]"
            />
          </div>
        </div>

        {/* Clean Curriculum Ledger */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredSubjects.map((sub, idx) => {
            const displayName = isMn ? (SUBJECT_NAMES_MN[sub.name] || sub.name) : sub.name;
            const num = String(idx + 1).padStart(2, '0');

            return (
              <button
                key={sub.id}
                onClick={() => onOpenLesson(sub)}
                className="group text-left rounded-xl p-5 bg-white dark:bg-[#121418] border border-[#DED9CE] dark:border-[#262A33] hover:border-[#1D4ED8] dark:hover:border-[#3B82F6] transition-colors cursor-pointer flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between text-xs font-mono text-[#787268] dark:text-[#848077] mb-3">
                    <span>{num}</span>
                    <span className="tabular-nums">
                      {sub.lessonCount} {isMn ? 'хичээл' : 'уроков'}
                    </span>
                  </div>

                  <h3 className="font-serif text-lg font-semibold text-[#181715] dark:text-[#F4F1EA] group-hover:text-[#1D4ED8] dark:group-hover:text-[#3B82F6] transition-colors">
                    {displayName}
                  </h3>
                  <p className="text-xs text-[#524E48] dark:text-[#B8B3A8] mt-1.5 leading-relaxed line-clamp-2">
                    {sub.description}
                  </p>
                </div>

                <div className="mt-4 pt-3 border-t border-[#DED9CE]/70 dark:border-[#262A33] flex items-center justify-between text-xs font-medium text-[#524E48] dark:text-[#B8B3A8] group-hover:text-[#181715] dark:group-hover:text-[#F4F1EA]">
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
