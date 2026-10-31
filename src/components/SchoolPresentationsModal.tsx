import React from 'react';
import { GraduationCap, BookOpen, Sparkles, X, ArrowRight, Layers } from 'lucide-react';
import { SCHOOL_PRESENTATION_TOPICS, SchoolPresentationTopic } from '../data/schoolPresentations';

interface SchoolPresentationsModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectTopic: (topic: SchoolPresentationTopic) => void;
}

export const SchoolPresentationsModal: React.FC<SchoolPresentationsModalProps> = ({
  isOpen,
  onClose,
  onSelectTopic,
}) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md animate-fadeIn">
      <div className="relative w-full max-w-4xl max-h-[90vh] flex flex-col rounded-3xl bg-slate-900 border border-slate-800 shadow-2xl p-6 md:p-8 overflow-hidden">
        <div className="flex items-center justify-between pb-4 border-b border-slate-800">
          <div className="flex items-center gap-3">
            <div className="p-3 rounded-2xl bg-indigo-500/10 border border-indigo-500/30 text-indigo-400">
              <GraduationCap className="w-6 h-6" />
            </div>
            <div>
              <h3 className="text-xl font-bold text-white flex items-center gap-2">
                Школьные Презентации и Проекты
              </h3>
              <p className="text-xs text-slate-400">Готовые описания, темы и структуры для уроков, докладов и сайтов</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto py-6 grid grid-cols-1 md:grid-cols-2 gap-4">
          {SCHOOL_PRESENTATION_TOPICS.map((item) => (
            <div
              key={item.id}
              className="group relative rounded-2xl bg-slate-950/60 border border-slate-800 hover:border-indigo-500/50 p-5 transition-all duration-300 hover:shadow-xl hover:shadow-indigo-500/10 flex flex-col justify-between"
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="px-3 py-1 rounded-full bg-indigo-500/10 border border-indigo-500/20 text-indigo-300 text-xs font-bold">
                    {item.subject}
                  </span>
                  <span className="text-[11px] font-mono text-slate-400 bg-slate-900 px-2 py-0.5 rounded border border-slate-800">
                    {item.grade}
                  </span>
                </div>

                <div>
                  <h4 className="text-base font-bold text-white group-hover:text-indigo-300 transition-colors">
                    {item.title}
                  </h4>
                  <p className="text-xs text-slate-400 mt-1 line-clamp-2">
                    {item.description}
                  </p>
                </div>

                <div className="p-3 rounded-xl bg-slate-900/80 border border-slate-800 text-xs text-slate-300 space-y-1">
                  <div className="text-[10px] uppercase font-bold text-indigo-400 tracking-wider">Цель проекта:</div>
                  <div className="italic text-slate-300">{item.goal}</div>
                </div>
              </div>

              <div className="pt-4 mt-4 border-t border-slate-900 flex items-center justify-between">
                <span className="text-xs text-slate-400 flex items-center gap-1">
                  <Layers className="w-3.5 h-3.5 text-indigo-400" />
                  {item.slidesCount} слайдов
                </span>
                <button
                  onClick={() => {
                    onSelectTopic(item);
                    onClose();
                  }}
                  className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold transition-colors shadow-md flex items-center gap-1.5 cursor-pointer"
                >
                  <span>Создать слайды</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>

        <div className="pt-4 border-t border-slate-800 flex items-center justify-between text-xs text-slate-400">
          <span>Выберите любую тему, чтобы мгновенно сгенерировать профессиональную презентацию.</span>
          <button
            onClick={onClose}
            className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-bold transition-colors"
          >
            Закрыть
          </button>
        </div>
      </div>
    </div>
  );
};
