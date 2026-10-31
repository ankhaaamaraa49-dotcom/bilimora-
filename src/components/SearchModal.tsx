import React, { useState, useEffect } from 'react';
import { Search, X, Atom, BookOpen, ChevronRight } from 'lucide-react';
import { DISCOVERIES, type Discovery } from '../data/discoveries.ts';
import { SUBJECTS, type Subject } from '../data/subjects.ts';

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
  const [query, setQuery] = useState('');

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault();
        if (isOpen) onClose();
      }
      if (e.key === 'Escape' && isOpen) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const q = query.toLowerCase().trim();

  const matchedDiscoveries = q
    ? DISCOVERIES.filter(
        (d) =>
          d.title.toLowerCase().includes(q) ||
          d.category.toLowerCase().includes(q) ||
          d.scientists.some((s) => s.toLowerCase().includes(q)) ||
          d.tags.some((t) => t.toLowerCase().includes(q))
      ).slice(0, 8)
    : DISCOVERIES.slice(0, 5);

  const matchedSubjects = q
    ? SUBJECTS.filter(
        (s) =>
          s.name.toLowerCase().includes(q) ||
          s.description.toLowerCase().includes(q)
      ).slice(0, 4)
    : SUBJECTS.slice(0, 3);

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center pt-20 p-4 bg-slate-950/80 backdrop-blur-md animate-fadeIn">
      <div className="relative w-full max-w-2xl rounded-2xl bg-slate-900 border border-slate-800 shadow-2xl overflow-hidden">
        {/* Search Input Bar */}
        <div className="flex items-center px-4 border-b border-slate-800">
          <Search className="w-5 h-5 text-slate-400 shrink-0" />
          <input
            type="text"
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Поиск по 700+ открытиям, 18 предметам, учёным…"
            className="w-full bg-transparent px-4 py-4 text-sm sm:text-base text-white placeholder-slate-500 focus:outline-none"
          />
          <button
            onClick={onClose}
            className="p-1 rounded-lg text-slate-400 hover:text-white"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Results */}
        <div className="max-h-[60vh] overflow-y-auto p-4 space-y-4">
          {/* Discoveries */}
          <div>
            <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400 px-2 mb-2 flex items-center gap-1.5">
              <Atom className="w-3.5 h-3.5 text-indigo-400" /> Научные открытия
            </div>
            <div className="space-y-1">
              {matchedDiscoveries.map((d) => (
                <div
                  key={d.id}
                  onClick={() => {
                    onSelectDiscovery(d);
                    onClose();
                  }}
                  className="p-2.5 rounded-xl hover:bg-slate-800 flex items-center justify-between cursor-pointer transition-colors group"
                >
                  <div>
                    <div className="text-xs sm:text-sm font-semibold text-white group-hover:text-indigo-300">
                      {d.title}
                    </div>
                    <div className="text-[11px] text-slate-400">
                      {d.category} · {d.year} · {d.scientists.join(', ')}
                    </div>
                  </div>
                  <ChevronRight className="w-4 h-4 text-slate-600 group-hover:text-slate-300" />
                </div>
              ))}
            </div>
          </div>

          {/* Subjects */}
          <div>
            <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400 px-2 mb-2 flex items-center gap-1.5">
              <BookOpen className="w-3.5 h-3.5 text-cyan-400" /> Предметы
            </div>
            <div className="space-y-1">
              {matchedSubjects.map((s) => (
                <div
                  key={s.id}
                  onClick={() => {
                    onSelectSubject(s);
                    onClose();
                  }}
                  className="p-2.5 rounded-xl hover:bg-slate-800 flex items-center justify-between cursor-pointer transition-colors group"
                >
                  <div>
                    <div className="text-xs sm:text-sm font-semibold text-white group-hover:text-cyan-300">
                      {s.name}
                    </div>
                    <div className="text-[11px] text-slate-400">
                      {s.lessonCount} уроков · {s.description}
                    </div>
                  </div>
                  <ChevronRight className="w-4 h-4 text-slate-600 group-hover:text-slate-300" />
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
