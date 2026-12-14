import React, { useState, useEffect } from 'react';
import type { Subject, Lesson } from '../data/subjects.ts';
import { X, BookOpen, CheckCircle2, Play, Sparkles } from 'lucide-react';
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
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [testSubmitted, setTestSubmitted] = useState(false);

  useEffect(() => {
    setSelectedOption(null);
    setTestSubmitted(false);
  }, [subject?.id, initialLesson?.id]);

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

  const isCorrect = selectedOption === currentLesson.miniTest.correctIndex;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/45 backdrop-blur-sm animate-fadeIn">
      <div className="relative w-full max-w-3xl max-h-[92vh] overflow-y-auto rounded-2xl bg-white border border-slate-200 shadow-2xl p-6 sm:p-8 space-y-6">
        {/* Top Header */}
        <div className="flex items-start justify-between gap-4 pb-4 border-b border-slate-200">
          <div>
            <div className="flex items-center flex-wrap gap-2 mb-2">
              <span className="text-xs font-bold uppercase tracking-wider text-blue-700 bg-blue-50 px-2.5 py-0.5 rounded border border-blue-200">
                {subject.name}
              </span>
              <span className="text-xs text-slate-500 font-mono">
                {subject.lessonCount} уроков в базе
              </span>
              <span className="text-xs text-slate-600 bg-slate-100 px-2 py-0.5 rounded border border-slate-200">
                {currentLesson.gradeLevel} · ~{currentLesson.durationMinutes} мин
              </span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 leading-tight">
              {currentLesson.title}
            </h2>
          </div>

          <button
            onClick={onClose}
            className="p-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-500 hover:text-slate-900 transition-colors cursor-pointer shrink-0 border border-slate-200"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modules curriculum overview */}
        <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
          <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
            Учебные модули курса ({subject.modules.length}):
          </span>
          <div className="grid sm:grid-cols-2 gap-2">
            {subject.modules.map((mod, i) => (
              <div key={i} className="text-xs text-slate-700 flex items-center gap-2">
                <span className="w-1.5 h-1.5 rounded-full bg-blue-600 shrink-0" />
                <span>{mod}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Lesson Theory */}
        <div className="space-y-3">
          <h3 className="text-sm font-bold uppercase tracking-wider text-slate-700 flex items-center gap-2">
            <BookOpen className="w-4 h-4 text-blue-600" /> Теоретическая часть урока
          </h3>
          <div className="space-y-2 text-sm text-slate-800 leading-relaxed bg-slate-50 p-4 rounded-xl border border-slate-200">
            {currentLesson.theory.map((paragraph, idx) => (
              <div key={idx}>
                <ScientificMarkdown content={paragraph} />
              </div>
            ))}
          </div>
        </div>

        {/* Formula */}
        {currentLesson.keyFormula && (
          <div className="p-4 rounded-xl bg-blue-50/60 border border-blue-200 flex items-center justify-between gap-4">
            <div className="w-full">
              <div className="text-[10px] font-bold uppercase tracking-wider text-blue-700">
                Ключевая формула урока
              </div>
              <div className="text-lg font-bold text-slate-900 mt-0.5">
                <KaTeXMath tex={currentLesson.keyFormula} displayMode={true} />
              </div>
            </div>
          </div>
        )}

        {/* Step by Step Example */}
        <div className="space-y-3">
          <h3 className="text-sm font-bold uppercase tracking-wider text-slate-700 flex items-center gap-2">
            <Play className="w-4 h-4 fill-current text-blue-600" /> Разбор типовой задачи
          </h3>
          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3 text-sm">
            <div className="font-semibold text-slate-900">
              <ScientificMarkdown content={`Вопрос: ${currentLesson.exampleProblem.question}`} inlineOnly />
            </div>
            <div className="space-y-1.5 text-slate-700 text-xs sm:text-sm pl-3 border-l-2 border-blue-500">
              {currentLesson.exampleProblem.stepByStepSolution.map((step, i) => (
                <div key={i}>
                  <ScientificMarkdown content={step} />
                </div>
              ))}
            </div>
            <div className="pt-2 text-xs font-bold text-slate-900">
              <ScientificMarkdown content={`Ответ: ${currentLesson.exampleProblem.answer}`} inlineOnly />
            </div>
          </div>
        </div>

        {/* Interactive Mini-Test */}
        <div className="space-y-3 pt-2 border-t border-slate-200">
          <h3 className="text-sm font-bold uppercase tracking-wider text-slate-700 flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-blue-600" /> Закрепление материала: Мини-тест
          </h3>
          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3 text-sm">
            <div className="font-medium text-slate-900">
              {currentLesson.miniTest.question}
            </div>

            <div className="grid sm:grid-cols-2 gap-2">
              {currentLesson.miniTest.options.map((option, idx) => {
                let btnStyle = 'bg-white hover:bg-slate-100 text-slate-800 border-slate-200';

                if (testSubmitted) {
                  if (idx === currentLesson.miniTest.correctIndex) {
                    btnStyle = 'bg-emerald-50 text-emerald-900 border-emerald-500 font-bold';
                  } else if (selectedOption === idx) {
                    btnStyle = 'bg-rose-50 text-rose-800 border-rose-300';
                  }
                } else if (selectedOption === idx) {
                  btnStyle = 'bg-blue-50 text-blue-900 border-blue-500 font-bold';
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
              <div className="mt-2 p-3 rounded-lg text-xs leading-relaxed bg-white text-slate-700 border border-slate-200">
                <div className={`font-bold mb-1 ${isCorrect ? 'text-emerald-700' : 'text-slate-900'}`}>
                  {isCorrect ? '✓ Правильно! Отличный результат!' : '💡 Пояснение:'}
                </div>
                {currentLesson.miniTest.explanation}
              </div>
            )}
          </div>
        </div>

        {/* Modal Footer Actions */}
        <div className="pt-4 border-t border-slate-200 flex flex-col sm:flex-row gap-3 justify-between items-center">
          <span className="text-xs text-slate-500">
            Урок завершен? Задайте вопрос ИИ-учителю для закрепления.
          </span>
          <button
            onClick={() => {
              onClose();
              onAskAi(`Объясни подробнее урок «${currentLesson.title}» по предмету ${subject.name}`);
            }}
            className="px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs sm:text-sm font-semibold transition-all flex items-center gap-2 cursor-pointer shadow-sm"
          >
            <Sparkles className="w-4 h-4 text-white" />
            <span>Разобрать с ИИ-учителем</span>
          </button>
        </div>
      </div>
    </div>
  );
};
