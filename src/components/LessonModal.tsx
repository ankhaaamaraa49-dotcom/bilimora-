import React, { useState } from 'react';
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
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-md animate-fadeIn">
      <div className="relative w-full max-w-3xl max-h-[92vh] overflow-y-auto rounded-2xl bg-zinc-950 border border-zinc-800 shadow-2xl p-6 sm:p-8 space-y-6">
        {/* Top Header */}
        <div className="flex items-start justify-between gap-4 pb-4 border-b border-zinc-800">
          <div>
            <div className="flex items-center gap-2 mb-2">
              <span className="text-xs font-bold uppercase tracking-wider text-zinc-300 bg-zinc-900 px-2.5 py-0.5 rounded border border-zinc-800">
                {subject.name}
              </span>
              <span className="text-xs text-zinc-500 font-mono">
                {subject.lessonCount} уроков в базе
              </span>
              <span className="text-xs text-zinc-400 bg-zinc-900 px-2 py-0.5 rounded border border-zinc-800">
                {currentLesson.gradeLevel} · ~{currentLesson.durationMinutes} мин
              </span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-white leading-tight">
              {currentLesson.title}
            </h2>
          </div>

          <button
            onClick={onClose}
            className="p-2 rounded-xl bg-zinc-900 hover:bg-zinc-850 text-zinc-400 hover:text-white transition-colors cursor-pointer shrink-0 border border-zinc-800"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modules curriculum overview */}
        <div className="p-4 rounded-xl bg-zinc-900 border border-zinc-800 space-y-2">
          <span className="text-[11px] font-bold uppercase tracking-wider text-zinc-400">
            Учебные модули курса ({subject.modules.length}):
          </span>
          <div className="grid sm:grid-cols-2 gap-2">
            {subject.modules.map((mod, i) => (
              <div key={i} className="text-xs text-zinc-300 flex items-center gap-2">
                <span className="w-1.5 h-1.5 rounded-full bg-zinc-500 shrink-0" />
                <span>{mod}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Lesson Theory */}
        <div className="space-y-3">
          <h3 className="text-sm font-bold uppercase tracking-wider text-zinc-300 flex items-center gap-2">
            <BookOpen className="w-4 h-4 text-zinc-400" /> Теоретическая часть урока
          </h3>
          <div className="space-y-2 text-sm text-zinc-200 leading-relaxed bg-zinc-900 p-4 rounded-xl border border-zinc-800">
            {currentLesson.theory.map((paragraph, idx) => (
              <div key={idx}>
                <ScientificMarkdown content={paragraph} />
              </div>
            ))}
          </div>
        </div>

        {/* Formula */}
        {currentLesson.keyFormula && (
          <div className="p-4 rounded-xl bg-zinc-900 border border-zinc-800 flex items-center justify-between gap-4">
            <div className="w-full">
              <div className="text-[10px] font-bold uppercase tracking-wider text-zinc-400">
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
          <h3 className="text-sm font-bold uppercase tracking-wider text-zinc-300 flex items-center gap-2">
            <Play className="w-4 h-4 fill-current text-zinc-400" /> Разбор типовой задачи
          </h3>
          <div className="p-4 rounded-xl bg-zinc-900 border border-zinc-800 space-y-3 text-sm">
            <div className="font-semibold text-white">
              <ScientificMarkdown content={`Вопрос: ${currentLesson.exampleProblem.question}`} inlineOnly />
            </div>
            <div className="space-y-1.5 text-zinc-300 text-xs sm:text-sm pl-3 border-l-2 border-zinc-700">
              {currentLesson.exampleProblem.stepByStepSolution.map((step, i) => (
                <div key={i}>
                  <ScientificMarkdown content={step} />
                </div>
              ))}
            </div>
            <div className="pt-2 text-xs font-bold text-zinc-300">
              <ScientificMarkdown content={`Ответ: ${currentLesson.exampleProblem.answer}`} inlineOnly />
            </div>
          </div>
        </div>

        {/* Interactive Mini-Test */}
        <div className="space-y-3 pt-2 border-t border-zinc-800">
          <h3 className="text-sm font-bold uppercase tracking-wider text-zinc-300 flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-zinc-400" /> Закрепление материала: Мини-тест
          </h3>
          <div className="p-4 rounded-xl bg-zinc-900 border border-zinc-800 space-y-3 text-sm">
            <div className="font-medium text-white">
              {currentLesson.miniTest.question}
            </div>

            <div className="grid sm:grid-cols-2 gap-2">
              {currentLesson.miniTest.options.map((option, idx) => {
                let btnStyle = 'bg-zinc-950 hover:bg-zinc-800 text-zinc-300 border-zinc-800';

                if (testSubmitted) {
                  if (idx === currentLesson.miniTest.correctIndex) {
                    btnStyle = 'bg-zinc-800 text-white border-white font-bold';
                  } else if (selectedOption === idx) {
                    btnStyle = 'bg-zinc-950 text-zinc-500 border-zinc-800';
                  }
                } else if (selectedOption === idx) {
                  btnStyle = 'bg-zinc-800 text-white border-zinc-600 font-bold';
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
              <div className="mt-2 p-3 rounded-lg text-xs leading-relaxed bg-zinc-950 text-zinc-300 border border-zinc-800">
                <div className="font-bold mb-1 text-white">
                  {isCorrect ? '✓ Правильно! Отличный результат!' : '💡 Пояснение:'}
                </div>
                {currentLesson.miniTest.explanation}
              </div>
            )}
          </div>
        </div>

        {/* Modal Footer Actions */}
        <div className="pt-4 border-t border-zinc-800 flex flex-col sm:flex-row gap-3 justify-between items-center">
          <span className="text-xs text-zinc-400">
            Урок завершен? Задайте вопрос ИИ-учителю для закрепления.
          </span>
          <button
            onClick={() => {
              onClose();
              onAskAi(`Объясни подробнее урок «${currentLesson.title}» по предмету ${subject.name}`);
            }}
            className="px-5 py-2.5 rounded-xl bg-white hover:bg-zinc-200 text-black text-xs sm:text-sm font-semibold transition-all flex items-center gap-2 cursor-pointer shadow-md"
          >
            <Sparkles className="w-4 h-4 text-black" />
            <span>Разобрать с ИИ-учителем</span>
          </button>
        </div>
      </div>
    </div>
  );
};
