import React, { useState, useEffect, useMemo } from 'react';
import { Search, X, Atom, BookOpen, ChevronRight } from 'lucide-react';
import { DISCOVERIES, type Discovery } from '../data/discoveries.ts';
import { SUBJECTS, type Subject } from '../data/subjects.ts';
import { useLanguage } from '../i18n/LanguageContext.tsx';

interface SearchModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectDiscovery: (discovery: Discovery) => void;
  onSelectSubject: (subject: Subject) => void;
}

export const SearchModal: React.FC<SearchModalProps> = ({
  isOpen,
  onClose,
  onSelectDiscovery,
  onSelectSubject,
}) => {
  const { tr } = useLanguage();
  const [query, setQuery] = useState('');

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  const q = query.toLowerCase().trim();

  const matchedDiscoveries = useMemo(() => {
    if (!q) return DISCOVERIES.slice(0, 6);
    return DISCOVERIES.filter(
      (d) =>
        d.title.toLowerCase().includes(q) ||
        d.category.toLowerCase().includes(q) ||
        d.summary.toLowerCase().includes(q) ||
        d.scientists.some((s) => s.toLowerCase().includes(q))
    ).slice(0, 8);
  }, [q]);

  const matchedSubjects = useMemo(() => {
    if (!q) return SUBJECTS.slice(0, 4);
    return SUBJECTS.filter(
      (s) =>
        s.name.toLowerCase().includes(q) ||
        s.description.toLowerCase().includes(q)
    ).slice(0, 5);
  }, [q]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center pt-16 sm:pt-20 p-4 bg-slate-900/45 backdrop-blur-sm animate-fadeIn"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-2xl rounded-2xl bg-[#FFFFFF] dark:bg-[#121418] border border-[#E2E8F0] dark:border-[#262A33] shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center px-4 border-b border-[#E2E8F0] dark:border-[#262A33]">
          <Search className="w-4 h-4 text-[#64748B] dark:text-[#848077] shrink-0" />
          <input
            type="text"
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={tr(
              'Поиск по открытиям, учёным и 18 школьным предметам...',
              'Нээлт, эрдэмтэд болон 18 хичээлээр хайх...',
              'Search discoveries, scientists, and 18 school subjects...',
            )}
            className="w-full bg-transparent px-3 py-3.5 text-sm text-[#0F172A] dark:text-[#F4F1EA] placeholder-[#64748B] dark:placeholder-[#848077] focus:outline-none"
          />
          <button
            onClick={onClose}
            aria-label={tr('Закрыть', 'Хаах', 'Close')}
            className="p-1.5 rounded text-[#64748B] hover:text-[#0F172A] dark:hover:text-[#F4F1EA] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="max-h-[65vh] overflow-y-auto p-3.5 space-y-4">
          {matchedDiscoveries.length > 0 && (
            <div>
              <div className="text-[10px] font-mono uppercase tracking-wider text-[#64748B] dark:text-[#848077] px-2 mb-1.5 flex items-center gap-1.5">
                <Atom className="w-3.5 h-3.5 text-[#1D4ED8] dark:text-[#3B82F6]" />
                <span>{tr('Научные открытия', 'Шинжлэх ухааны нээлтүүд', 'Scientific Discoveries')}</span>
              </div>
              <div className="space-y-1">
                {matchedDiscoveries.map((d) => (
                  <button
                    key={d.id}
                    onClick={() => {
                      onSelectDiscovery(d);
                      onClose();
                    }}
                    className="w-full text-left p-2.5 rounded-lg hover:bg-[#F8FAFC] dark:hover:bg-[#1A1D23] flex items-center justify-between cursor-pointer transition-colors"
                  >
                    <div className="min-w-0">
                      <div className="text-xs sm:text-sm font-semibold text-[#0F172A] dark:text-[#F4F1EA] truncate">
                        {d.title}
                      </div>
                      <div className="text-[11px] text-[#64748B] dark:text-[#848077] truncate">
                        {d.category} · {d.year} · {d.scientists.join(', ')}
                      </div>
                    </div>
                    <ChevronRight className="w-4 h-4 text-[#64748B] shrink-0" />
                  </button>
                ))}
              </div>
            </div>
          )}

          {matchedSubjects.length > 0 && (
            <div>
              <div className="text-[10px] font-mono uppercase tracking-wider text-[#64748B] dark:text-[#848077] px-2 mb-1.5 flex items-center gap-1.5">
                <BookOpen className="w-3.5 h-3.5 text-[#1D4ED8] dark:text-[#3B82F6]" />
                <span>{tr('Предметы и уроки', 'Хичээл ба сэдвүүд', 'Subjects & Lessons')}</span>
              </div>
              <div className="space-y-1">
                {matchedSubjects.map((s) => (
                  <button
                    key={s.id}
                    onClick={() => {
                      onSelectSubject(s);
                      onClose();
                    }}
                    className="w-full text-left p-2.5 rounded-lg hover:bg-[#F8FAFC] dark:hover:bg-[#1A1D23] flex items-center justify-between cursor-pointer transition-colors"
                  >
                    <div className="min-w-0">
                      <div className="text-xs sm:text-sm font-semibold text-[#0F172A] dark:text-[#F4F1EA]">
                        {s.name}
                      </div>
                      <div className="text-[11px] text-[#64748B] dark:text-[#848077] truncate">
                        {s.lessonCount} {tr('уроков', 'хичээл', 'lessons')} · {s.description}
                      </div>
                    </div>
                    <ChevronRight className="w-4 h-4 text-[#64748B] shrink-0" />
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
