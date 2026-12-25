import React, { useState, useEffect } from 'react';
import type { Subject, Lesson } from '../data/subjects.ts';
import { X, BookOpen, CheckCircle2, Play, Sparkles, FileDown, Printer, Loader2 } from 'lucide-react';
import { ScientificMarkdown, KaTeXMath } from './ScientificMarkdown.tsx';
import {
  buildLessonPdfDocument,
  downloadStructuredPdf,
  printStructuredDocument,
} from '../utils/pdfExport.ts';
import { useLanguage } from '../i18n/LanguageContext.tsx';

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
  const { language, tr } = useLanguage();
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [testSubmitted, setTestSubmitted] = useState(false);
  const [exportingPdf, setExportingPdf] = useState(false);
  const [exportError, setExportError] = useState<string | null>(null);

  useEffect(() => {
    setSelectedOption(null);
    setTestSubmitted(false);
    setExportError(null);
  }, [subject?.id, initialLesson?.id]);

  if (!subject) return null;

  const currentLesson: Lesson = initialLesson || subject.sampleLessons[0] || {
    id: 'placeholder',
    subjectId: subject.id,
    title: tr(
      `Вводный урок по предмету ${subject.name}`,
      `${subject.name} хичээлийн оршил хичээл`,
      `Introductory lesson in ${subject.name}`,
    ),
    gradeLevel: tr('Все классы', 'Бүх анги', 'All grades'),
    durationMinutes: 20,
    summary: subject.description,
    theory: [
      tr(
        `Предмет «${subject.name}» включает ${subject.lessonCount} структурированных уроков в базе знаний.`,
        `«${subject.name}» хичээл нь мэдлэгийн санд ${subject.lessonCount} цэгцтэй хичээлтэй.`,
        `${subject.name} includes ${subject.lessonCount} structured lessons in the knowledge base.`,
      ),
      tr(
        'Каждый модуль содержит практические упражнения, разбор типовых задач и контрольные вопросы.',
        'Модуль бүр дадлагын дасгал, жишиг бодлогын задлал ба шалгах асуулттай.',
        'Each module contains practical exercises, worked examples, and review questions.',
      ),
      tr(
        'Используйте ИИ-учителя для разбора персональных вопросов по этой дисциплине.',
        'Энэ хичээлээр хувийн асуултаа задлахад AI-багшийг ашиглаарай.',
        'Use the AI Teacher to work through custom questions in this subject.',
      ),
    ],
    exampleProblem: {
      question: tr(
        `Каковы базовые законы и концепции предмета «${subject.name}»?`,
        `«${subject.name}» хичээлийн үндсэн хууль, ойлголтууд юу вэ?`,
        `What are the foundational laws and concepts of ${subject.name}?`,
      ),
      stepByStepSolution: [
        tr(
          'Шаг 1: Изучите теоретический фундамент и аксиомы.',
          'Алхам 1: Онолын суурь ба аксиомуудыг судална уу.',
          'Step 1: Review the theoretical foundation and axioms.',
        ),
        tr(
          'Шаг 2: Примените формулы к практическим примерам.',
          'Алхам 2: Томьёонуудыг практик жишээн дээр хэрэгжүүлнэ үү.',
          'Step 2: Apply the formulas to worked examples.',
        ),
        tr(
          'Шаг 3: Закрепите материал решением контрольного мини-теста.',
          'Алхам 3: Шалгах мини-тест бодож мэдлэгээ бататгана уу.',
          'Step 3: Reinforce the material by completing the mini-quiz.',
        ),
      ],
      answer: tr('Материал готов к изучению.', 'Материал судлахад бэлэн.', 'Material ready to study.'),
    },
    miniTest: {
      question: tr(
        `Сколько уроков содержит база данных по предмету ${subject.name}?`,
        `${subject.name} хичээлийн мэдээллийн санд хэдэн хичээл байгаа вэ?`,
        `How many lessons are in the ${subject.name} curriculum database?`,
      ),
      options: [
        `${subject.lessonCount} ${tr('уроков', 'хичээл', 'lessons')}`,
        tr('50 уроков', '50 хичээл', '50 lessons'),
        tr('10 уроков', '10 хичээл', '10 lessons'),
        tr('Только теория', 'Зөвхөн онол', 'Theory only'),
      ],
      correctIndex: 0,
      explanation: tr(
        `В энциклопедии по предмету ${subject.name} подготовлено ${subject.lessonCount} полноценных уроков.`,
        `${subject.name} хичээлийн нэвтэрхий тольд бүрэн хэмжээний ${subject.lessonCount} хичээл бэлтгэсэн.`,
        `The curriculum archive for ${subject.name} contains ${subject.lessonCount} full lessons.`,
      ),
    },
  };

  const isCorrect = selectedOption === currentLesson.miniTest.correctIndex;

  const handleDownloadPdf = async () => {
    if (exportingPdf) return;
    setExportingPdf(true);
    setExportError(null);
    try {
      const doc = buildLessonPdfDocument(subject, currentLesson, language);
      await downloadStructuredPdf(doc);
    } catch (err: any) {
      setExportError(err?.message || tr('Не удалось сформировать PDF', 'PDF үүсгэж чадсангүй', 'Failed to generate PDF'));
    } finally {
      setExportingPdf(false);
    }
  };

  const handlePrint = () => {
    setExportError(null);
    const doc = buildLessonPdfDocument(subject, currentLesson, language);
    printStructuredDocument(doc);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm animate-fadeIn">
      <div className="relative w-full max-w-3xl max-h-[92vh] overflow-y-auto rounded-2xl bg-white dark:bg-[#121418] border border-slate-200 dark:border-[#262A33] shadow-2xl p-6 sm:p-8 space-y-6">
        {/* Top Header */}
        <div className="flex items-start justify-between gap-4 pb-4 border-b border-slate-200 dark:border-[#262A33]">
          <div>
            <div className="flex items-center flex-wrap gap-2 text-xs text-slate-500 dark:text-[#848077] mb-2">
              <span className="font-semibold text-[#1D4ED8] dark:text-[#60A5FA]">
                {subject.name}
              </span>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums">
                {subject.lessonCount} {tr('уроков в базе', 'хичээл санд', 'lessons in archive')}
              </span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">
                {currentLesson.gradeLevel}
              </span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">
                ~{currentLesson.durationMinutes} {tr('мин', 'мин', 'min')}
              </span>
            </div>
            <h2 className="font-editorial text-2xl sm:text-3xl font-bold text-slate-900 dark:text-[#F4F1EA] leading-tight">
              {currentLesson.title}
            </h2>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handlePrint}
              className="px-3 py-2 rounded-xl bg-slate-50 dark:bg-[#1A1D23] hover:bg-slate-100 dark:hover:bg-[#232730] text-slate-700 dark:text-[#D5D0C5] border border-slate-200 dark:border-[#262A33] text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
              title={tr('Распечатать конспект урока', 'Хичээлийн хураангуйг хэвлэх', 'Print lesson notes')}
            >
              <Printer className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">{tr('Печать', 'Хэвлэх', 'Print')}</span>
            </button>
            <button
              type="button"
              onClick={handleDownloadPdf}
              disabled={exportingPdf}
              className="px-3 py-2 rounded-xl bg-slate-900 dark:bg-[#F4F1EA] hover:bg-slate-800 dark:hover:bg-white disabled:opacity-60 text-white dark:text-[#0B0C0E] text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
              title={tr('Скачать PDF для офлайн-изучения', 'Офлайн уншихад PDF татах', 'Download PDF for offline study')}
            >
              {exportingPdf ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <FileDown className="w-3.5 h-3.5" />
              )}
              <span>{exportingPdf ? 'PDF…' : tr('Скачать PDF', 'PDF татах', 'Download PDF')}</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label={tr('Закрыть', 'Хаах', 'Close')}
              className="p-2 rounded-xl bg-slate-100 dark:bg-[#1A1D23] hover:bg-slate-200 dark:hover:bg-[#232730] text-slate-500 dark:text-[#848077] hover:text-slate-900 dark:hover:text-[#F4F1EA] transition-colors cursor-pointer shrink-0 border border-slate-200 dark:border-[#262A33]"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {exportError && (
          <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-500/30 text-xs text-rose-700 dark:text-rose-300">
            {exportError}
          </div>
        )}

        {/* Modules curriculum overview */}
        <div className="p-4 rounded-xl bg-slate-50 dark:bg-[#0B0C0E] border border-slate-200 dark:border-[#262A33] space-y-2">
          <span className="text-xs font-semibold text-slate-600 dark:text-[#848077]">
            {tr('Учебные модули курса', 'Сургалтын модулиуд', 'Course Modules')} ({subject.modules.length}):
          </span>
          <div className="grid sm:grid-cols-2 gap-2">
            {subject.modules.map((mod, i) => (
              <div key={i} className="text-xs text-slate-700 dark:text-[#D5D0C5] flex items-center gap-2">
                <span className="font-mono text-[11px] text-slate-400 dark:text-[#66635B] tabular-nums">
                  {String(i + 1).padStart(2, '0')}.
                </span>
                <span>{mod}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Lesson Theory */}
        <div className="space-y-3">
          <h3 className="text-sm font-bold text-slate-800 dark:text-[#F4F1EA] flex items-center gap-2">
            <BookOpen className="w-4 h-4 text-blue-600 dark:text-blue-400" />
            <span>{tr('Теоретическая часть урока', 'Хичээлийн онолын хэсэг', 'Lesson Theory')}</span>
          </h3>
          <div className="space-y-2.5 text-sm text-slate-800 dark:text-[#D5D0C5] leading-relaxed bg-slate-50 dark:bg-[#0B0C0E] p-4 rounded-xl border border-slate-200 dark:border-[#262A33]">
            {currentLesson.theory.map((paragraph, idx) => (
              <div key={idx}>
                <ScientificMarkdown content={paragraph} />
              </div>
            ))}
          </div>
        </div>

        {/* Formula */}
        {currentLesson.keyFormula && (
          <div className="p-4 rounded-xl bg-blue-50/70 dark:bg-blue-950/25 border border-blue-200 dark:border-blue-500/30 flex items-center justify-between gap-4">
            <div className="w-full">
              <div className="text-xs font-semibold text-blue-700 dark:text-blue-300">
                {tr('Ключевая формула урока', 'Хичээлийн гол томьёо', 'Key Lesson Formula')}
              </div>
              <div className="text-lg font-bold text-slate-900 dark:text-[#F4F1EA] mt-1">
                <KaTeXMath tex={currentLesson.keyFormula} displayMode={true} />
              </div>
            </div>
          </div>
        )}

        {/* Step by Step Example */}
        <div className="space-y-3">
          <h3 className="text-sm font-bold text-slate-800 dark:text-[#F4F1EA] flex items-center gap-2">
            <Play className="w-4 h-4 fill-current text-blue-600 dark:text-blue-400" />
            <span>{tr('Разбор типовой задачи', 'Жишиг бодлогын задлал', 'Worked Example')}</span>
          </h3>
          <div className="p-4 rounded-xl bg-slate-50 dark:bg-[#0B0C0E] border border-slate-200 dark:border-[#262A33] space-y-3 text-sm">
            <div className="font-semibold text-slate-900 dark:text-[#F4F1EA]">
              <ScientificMarkdown
                content={`${tr('Вопрос:', 'Асуулт:', 'Question:')} ${currentLesson.exampleProblem.question}`}
                inlineOnly
              />
            </div>
            <div className="space-y-2 text-slate-700 dark:text-[#D5D0C5] text-xs sm:text-sm p-3.5 rounded-lg bg-white dark:bg-[#121418] border border-slate-200 dark:border-[#262A33]">
              {currentLesson.exampleProblem.stepByStepSolution.map((step, i) => (
                <div key={i}>
                  <ScientificMarkdown content={step} />
                </div>
              ))}
            </div>
            <div className="pt-1 text-xs font-bold text-emerald-700 dark:text-emerald-400">
              <ScientificMarkdown
                content={`${tr('Ответ:', 'Хариу:', 'Answer:')} ${currentLesson.exampleProblem.answer}`}
                inlineOnly
              />
            </div>
          </div>
        </div>

        {/* Interactive Mini-Test */}
        <div className="space-y-3 pt-2 border-t border-slate-200 dark:border-[#262A33]">
          <h3 className="text-sm font-bold text-slate-800 dark:text-[#F4F1EA] flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-blue-600 dark:text-blue-400" />
            <span>{tr('Закрепление материала: Мини-тест', 'Мэдлэг бататгах: Мини-тест', 'Practice Check: Mini-Quiz')}</span>
          </h3>
          <div className="p-4 rounded-xl bg-slate-50 dark:bg-[#0B0C0E] border border-slate-200 dark:border-[#262A33] space-y-3 text-sm">
            <div className="font-medium text-slate-900 dark:text-[#F4F1EA]">
              {currentLesson.miniTest.question}
            </div>

            <div className="grid sm:grid-cols-2 gap-2">
              {currentLesson.miniTest.options.map((option, idx) => {
                let btnStyle =
                  'bg-white dark:bg-[#121418] hover:bg-slate-100 dark:hover:bg-[#1A1D23] text-slate-800 dark:text-[#F4F1EA] border-slate-200 dark:border-[#262A33]';

                if (testSubmitted) {
                  if (idx === currentLesson.miniTest.correctIndex) {
                    btnStyle =
                      'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-900 dark:text-emerald-300 border-emerald-500 font-bold';
                  } else if (selectedOption === idx) {
                    btnStyle =
                      'bg-rose-50 dark:bg-rose-950/40 text-rose-800 dark:text-rose-300 border-rose-400';
                  }
                } else if (selectedOption === idx) {
                  btnStyle =
                    'bg-blue-50 dark:bg-blue-950/40 text-blue-900 dark:text-blue-300 border-blue-500 font-bold';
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
              <div className="mt-2 p-3 rounded-lg text-xs leading-relaxed bg-white dark:bg-[#121418] text-slate-700 dark:text-[#B8B3A8] border border-slate-200 dark:border-[#262A33]">
                <div className={`font-bold mb-1 ${isCorrect ? 'text-emerald-700 dark:text-emerald-400' : 'text-slate-900 dark:text-[#F4F1EA]'}`}>
                  {isCorrect
                    ? tr('Верно! Отличный результат.', 'Зөв! Маш сайн үр дүн.', 'Correct! Great job.')
                    : tr('Пояснение:', 'Тайлбар:', 'Explanation:')}
                </div>
                {currentLesson.miniTest.explanation}
              </div>
            )}
          </div>
        </div>

        {/* Modal Footer Actions */}
        <div className="pt-4 border-t border-slate-200 dark:border-[#262A33] flex flex-col sm:flex-row gap-3 justify-between items-center">
          <span className="text-xs text-slate-500 dark:text-[#848077]">
            {tr(
              'Скачайте конспект в PDF для офлайн-изучения или разберите сложные шаги с ИИ.',
              'Офлайн судлахын тулд хураангуйг PDF татаж эсвэл хүнд алхмуудыг AI-тай задлаарай.',
              'Download PDF notes for offline study or review tricky steps with AI.',
            )}
          </span>
          <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
            <button
              type="button"
              onClick={handleDownloadPdf}
              disabled={exportingPdf}
              className="px-4 py-2.5 rounded-xl bg-slate-100 dark:bg-[#1A1D23] hover:bg-slate-200 dark:hover:bg-[#232730] text-slate-800 dark:text-[#F4F1EA] border border-slate-200 dark:border-[#262A33] text-xs font-semibold transition-colors flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <FileDown className="w-4 h-4" />
              <span>{tr('Экспорт PDF', 'PDF экспорт', 'Export PDF')}</span>
            </button>
            <button
              onClick={() => {
                onClose();
                onAskAi(
                  tr(
                    `Объясни подробнее урок «${currentLesson.title}» по предмету ${subject.name}`,
                    `${subject.name} хичээлийн «${currentLesson.title}» сэдвийг дэлгэрэнгүй тайлбарлана уу`,
                    `Explain the lesson "${currentLesson.title}" in ${subject.name} in detail`,
                  ),
                );
              }}
              className="px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs sm:text-sm font-semibold transition-all flex items-center gap-2 cursor-pointer shadow-sm whitespace-nowrap"
            >
              <Sparkles className="w-4 h-4 text-white" />
              <span>{tr('Разобрать с ИИ-учителем', 'AI-багштай задлах', 'Discuss with AI Teacher')}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
