import React, { useState } from 'react';
import type { Subject, Lesson } from '../data/subjects.ts';
import { X, BookOpen, CheckCircle2, ChevronRight, Play, Sparkles, Award } from 'lucide-react';
import { ScientificMarkdown, KaTeXMath } from './ScientificMarkdown.tsx';

interface LessonModalProps {
  subject: Subject | null;
  lesson?: Lesson | null;
  onClose: () => void;
  onAskAi: (topic: string) => void;
}

export const LessonModal: React.FC<LessonModalProps> = ({
  subject,
  lesson: initialLesson,
  onClose,
  onAskAi,
}) => {
  if (!subject) return null;

  const currentLesson: Lesson = initialLesson || subject.sampleLessons[0] || {
    id: 'placeholder',
    subjectId: subject.id,
    title: `Вводный урок по предмету ${subject.name}`,
    gradeLevel: 'Все классы',
    durationMinutes: 20,
    summary: subject.description,
    theory: [
      `Предмет «${subject.name}» включает ${subject.lessonCount} структурированных уроков в базе знаний.`,
      'Каждый модуль содержит практические упражнения, разбор типовых задач и контрольные вопросы.',
      'Используйте ИИ-учителя для разбора персональных вопросов по этой дисциплине.'
    ],
    exampleProblem: {
      question: `Каковы базовые законы и концепции предмета «${subject.name}»?`,
      stepByStepSolution: [
        'Шаг 1: Изучите теоретический фундамент и аксиомы.',
        'Шаг 2: Примените формулы к практическим примерам.',
        'Шаг 3: Закрепите материал решением контрольного мини-теста.'
      ],
      answer: 'Материал готов к изучению.'
    },
    miniTest: {
      question: `Сколько уроков содержит база данных по предмету ${subject.name}?`,
      options: [`${subject.lessonCount} уроков`, '50 уроков', '10 уроков', 'Только теория'],
      correctIndex: 0,
      explanation: `В энциклопедии по предмету ${subject.name} подготовлено ${subject.lessonCount} полноценных уроков.`
    }
  };

  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [testSubmitted, setTestSubmitted] = useState(false);

  const isCorrect = selectedOption === currentLesson.miniTest.correctIndex;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md animate-fadeIn">
      <div className="relative w-full max-w-3xl max-h-[92vh] overflow-y-auto rounded-2xl bg-slate-900 border border-slate-800 shadow-2xl p-6 sm:p-8 space-y-6">
        {/* Top Header */}
        <div className="flex items-start justify-between gap-4 pb-4 border-b border-slate-800">
          <div>
            <div className="flex items-center gap-2 mb-2">
              <span className="text-xs font-bold uppercase tracking-wider text-indigo-400 bg-indigo-500/10 px-2.5 py-0.5 rounded border border-indigo-500/20">
                {subject.name}
              </span>
              <span className="text-xs text-slate-400">
                {subject.lessonCount} уроков в базе
              </span>
              <span className="text-xs text-cyan-400 bg-cyan-500/10 px-2 py-0.5 rounded border border-cyan-500/20">
                {currentLesson.gradeLevel} · ~{currentLesson.durationMinutes} мин
              </span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-white leading-tight">
              {currentLesson.title}
            </h2>
          </div>

          <button
            onClick={onClose}
            className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white transition-colors cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modules curriculum overview */}
        <div className="p-4 rounded-xl bg-slate-950/70 border border-slate-800 space-y-2">
          <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
            Учебные модули курса ({subject.modules.length}):
          </span>
          <div className="grid sm:grid-cols-2 gap-2">
            {subject.modules.map((mod, i) => (
              <div key={i} className="text-xs text-slate-300 flex items-center gap-2">
                <span className="w-1.5 h-1.5 rounded-full bg-indigo-400 shrink-0" />
                <span>{mod}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Lesson Theory */}
        <div className="space-y-3">
          <h3 className="text-sm font-bold uppercase tracking-wider text-indigo-300 flex items-center gap-2">
            <BookOpen className="w-4 h-4" /> Теоретическая часть урока
          </h3>
          <div className="space-y-2 text-sm text-slate-200 leading-relaxed bg-slate-850/60 p-4 rounded-xl border border-slate-800">
            {currentLesson.theory.map((paragraph, idx) => (
              <div key={idx}>
                <ScientificMarkdown content={paragraph} />
              </div>
            ))}
          </div>
        </div>

        {/* Formula */}
        {currentLesson.keyFormula && (
          <div className="p-4 rounded-xl bg-slate-950 border border-indigo-500/30 flex items-center justify-between gap-4">
            <div className="w-full">
              <div className="text-[10px] font-bold uppercase tracking-wider text-indigo-400">
                Ключевая формула урока
              </div>
              <div className="text-lg font-bold text-white mt-0.5">
                <KaTeXMath tex={currentLesson.keyFormula} displayMode={true} />
              </div>
            </div>
          </div>
        )}

        {/* Step by Step Example */}
        <div className="space-y-3">
          <h3 className="text-sm font-bold uppercase tracking-wider text-cyan-300 flex items-center gap-2">
            <Play className="w-4 h-4 fill-current text-cyan-400" /> Разбор типовой задачи
          </h3>
          <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-3 text-sm">
            <div className="font-semibold text-white">
              <ScientificMarkdown content={`Вопрос: ${currentLesson.exampleProblem.question}`} inlineOnly />
            </div>
            <div className="space-y-1.5 text-slate-300 text-xs sm:text-sm pl-2 border-l-2 border-cyan-500">
              {currentLesson.exampleProblem.stepByStepSolution.map((step, i) => (
                <div key={i}>
                  <ScientificMarkdown content={step} />
                </div>
              ))}
            </div>
            <div className="pt-2 text-xs font-bold text-emerald-400">
              <ScientificMarkdown content={`Ответ: ${currentLesson.exampleProblem.answer}`} inlineOnly />
            </div>
          </div>
        </div>

        {/* Interactive Mini-Test */}
        <div className="space-y-3 pt-2 border-t border-slate-800">
          <h3 className="text-sm font-bold uppercase tracking-wider text-amber-300 flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4" /> Закрепление материала: Мини-тест
          </h3>
          <div className="p-4 rounded-xl bg-slate-900 border border-slate-800 space-y-3 text-sm">
            <div className="font-medium text-white">
              {currentLesson.miniTest.question}
            </div>

            <div className="grid sm:grid-cols-2 gap-2">
              {currentLesson.miniTest.options.map((option, idx) => {
                let btnStyle = 'bg-slate-800 hover:bg-slate-750 text-slate-300 border-slate-700';

                if (testSubmitted) {
                  if (idx === currentLesson.miniTest.correctIndex) {
                    btnStyle = 'bg-emerald-600/20 text-emerald-300 border-emerald-500/50';
                  } else if (selectedOption === idx) {
                    btnStyle = 'bg-rose-600/20 text-rose-300 border-rose-500/50';
                  }
                } else if (selectedOption === idx) {
                  btnStyle = 'bg-indigo-600/30 text-indigo-200 border-indigo-500';
                }

                return (
                  <button
                    key={idx}
                    onClick={() => {
                      if (!testSubmitted) {
                        setSelectedOption(idx);
                        setTestSubmitted(true);
                      }
                    }}
                    className={`p-3 rounded-lg border text-left text-xs font-medium transition-all cursor-pointer ${btnStyle}`}
                  >
                    {option}
                  </button>
                );
              })}
            </div>

            {testSubmitted && (
              <div className={`mt-2 p-3 rounded-lg text-xs leading-relaxed ${
                isCorrect ? 'bg-emerald-500/10 text-emerald-300 border border-emerald-500/30' : 'bg-amber-500/10 text-amber-300 border border-amber-500/30'
              }`}>
                <div className="font-bold mb-1">
                  {isCorrect ? '🎉 Правильно! Отличный результат!' : '💡 Пояснение:'}
                </div>
                {currentLesson.miniTest.explanation}
              </div>
            )}
          </div>
        </div>

        {/* Modal Footer Actions */}
        <div className="pt-4 border-t border-slate-800 flex flex-col sm:flex-row gap-3 justify-between items-center">
          <span className="text-xs text-slate-400">
            Урок завершен? Задайте вопрос ИИ-учителю для закрепления.
          </span>
          <button
            onClick={() => {
              onClose();
              onAskAi(`Объясни подробнее урок «${currentLesson.title}» по предмету ${subject.name}`);
            }}
            className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs sm:text-sm font-semibold transition-all flex items-center gap-2 cursor-pointer shadow-lg shadow-indigo-600/30"
          >
            <Sparkles className="w-4 h-4" />
            <span>Разобрать с ИИ-учителем</span>
          </button>
        </div>
      </div>
    </div>
  );
};
