import React, { useState } from 'react';
import { SUBJECTS, TOTAL_LESSONS_COUNT, type Subject, type Lesson } from '../data/subjects.ts';
import { 
  Calculator, FunctionSquare, Triangle, Atom, FlaskConical, Dna, Globe, 
  Landmark, PenTool, BookOpen, Cpu, Languages, TrendingUp, Users, 
  Sparkles, Zap, BrainCircuit, Wrench, ChevronRight, Search 
} from 'lucide-react';
import { useLanguage } from '../i18n/LanguageContext.tsx';

interface SubjectsSectionProps {
  onOpenLesson: (subject: Subject, lesson?: Lesson) => void;
}

const ICON_MAP: Record<string, React.ElementType> = {
  Calculator,
  FunctionSquare,
  Triangle,
  Atom,
  FlaskConical,
  Dna,
  Globe,
  Landmark,
  PenTool,
  BookOpen,
  Cpu,
  Languages,
  TrendingUp,
  Users,
  Sparkles,
  Zap,
  BrainCircuit,
  Wrench,
};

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
    <section id="subjects" className="py-20 border-t border-slate-800 bg-slate-900/30 relative">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Section Header */}
        <div className="text-center max-w-2xl mx-auto mb-10">
          <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-slate-900 border border-slate-800 text-xs font-bold text-cyan-400 mb-3 shadow-sm">
            <BookOpen className="w-3.5 h-3.5" />
            <span>{isMn ? 'Сургалтын үндсэн хөтөлбөр' : 'Учебная программа'}</span>
          </div>
          <h2 className="text-3xl sm:text-4xl font-extrabold text-white tracking-tight">
            {t.subjectsTitle}
          </h2>
          <p className="mt-2 text-lg text-slate-300 font-medium">
            {t.subjectsSubtitle}
          </p>
          <p className="text-sm text-indigo-400 font-semibold mt-1">
            {isMn 
              ? `18 үндсэн хичээл · ${TOTAL_LESSONS_COUNT.toLocaleString('mn-MN')} хичээлийн сэдэв` 
              : `18 предметов · ${TOTAL_LESSONS_COUNT.toLocaleString('ru-RU')} уроков в базе`}
          </p>
        </div>

        {/* Quick search input within subjects */}
        <div className="max-w-md mx-auto mb-8">
          <div className="relative">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input
              type="text"
              value={filterQuery}
              onChange={(e) => setFilterQuery(e.target.value)}
              placeholder={isMn ? 'Хичээл хайх (жишээ нь: Физик, Алгебр)...' : 'Поиск по предмету (например, Физика, Алгебра)…'}
              className="w-full bg-slate-900/90 border border-slate-700/80 rounded-2xl pl-10 pr-4 py-3 text-xs sm:text-sm text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500 transition-colors shadow-inner"
            />
          </div>
        </div>

        {/* Grid of Subjects */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
          {filteredSubjects.map((sub) => {
            const Icon = ICON_MAP[sub.iconName] || BookOpen;
            const displayName = isMn ? (SUBJECT_NAMES_MN[sub.name] || sub.name) : sub.name;

            return (
              <div
                key={sub.id}
                onClick={() => onOpenLesson(sub)}
                className="group relative rounded-2xl p-5 sm:p-6 bg-slate-900/60 hover:bg-slate-900 border border-slate-800 hover:border-indigo-500/50 shadow-lg hover:shadow-indigo-500/10 transition-all duration-200 cursor-pointer flex flex-col justify-between hover:-translate-y-0.5"
              >
                <div>
                  <div className="flex items-center justify-between mb-4">
                    <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-indigo-600/30 to-violet-600/30 border border-indigo-500/40 flex items-center justify-center text-indigo-300 group-hover:scale-110 transition-transform shadow-sm">
                      <Icon className="w-6 h-6" />
                    </div>
                    <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-indigo-500/10 text-indigo-300 border border-indigo-500/20">
                      {sub.lessonsCount} {isMn ? 'хичээл' : 'уроков'}
                    </span>
                  </div>

                  <h3 className="text-base sm:text-lg font-bold text-white group-hover:text-indigo-200 transition-colors">
                    {displayName}
                  </h3>
                  <p className="text-xs text-slate-400 mt-1.5 leading-relaxed line-clamp-2">
                    {sub.description}
                  </p>
                </div>

                <div className="mt-5 pt-4 border-t border-slate-800/80 flex items-center justify-between text-xs font-semibold text-slate-400 group-hover:text-indigo-300 transition-colors">
                  <span>{isMn ? 'Хичээл үзэх' : 'Открыть уроки'}</span>
                  <ChevronRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
};
