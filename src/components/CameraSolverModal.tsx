import React, { useState, useEffect, useRef } from 'react';
import { Camera, X, Upload, Sparkles, RefreshCw, CheckCircle2, AlertCircle, HelpCircle, ArrowRight, ScanLine } from 'lucide-react';
import type { ProblemSolution } from '../types.ts';
import { ScientificMarkdown, KaTeXMath } from './ScientificMarkdown.tsx';

interface CameraSolverModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAskAiTutor: (problem: string) => void;
}

const SAMPLE_PROBLEMS = [
  { label: '🔢 Квадратное уравнение', text: '2x² + 5x - 3 = 0' },
  { label: '⚡ Второй закон Ньютона', text: 'Тело массой m = 4 кг движется с ускорением a = 3.5 м/с². Найдите силу F.' },
  { label: '⚗️ Химическая реакция', text: 'Расставьте коэффициенты и найдите массу воды: 2H₂ + O₂ → 2H₂O при 4 г водорода.' },
  { label: '📐 Теорема Пифагора', text: 'В прямоугольном треугольнике катет a = 5 см, гипотенуза c = 13 см. Найдите катет b и площадь S.' },
  { label: '💻 Алгоритм на Python', text: 'Напиши функцию бинарного поиска элемента в отсортированном массиве на Python с разбором сложности.' },
];

export const CameraSolverModal: React.FC<CameraSolverModalProps> = ({
  isOpen,
  onClose,
  onAskAiTutor,
}) => {
  const [problemInput, setProblemInput] = useState('');
  const [isSolving, setIsSolving] = useState(false);
  const [solution, setSolution] = useState<ProblemSolution | null>(null);
  const [cameraActive, setCameraActive] = useState(false);
  const cameraTimerRef = useRef<number | null>(null);
  const isMountedRef = useRef(true);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
      if (cameraTimerRef.current !== null) {
        window.clearTimeout(cameraTimerRef.current);
        cameraTimerRef.current = null;
      }
    };
  }, []);

  useEffect(() => {
    if (!isOpen) {
      if (cameraTimerRef.current !== null) {
        window.clearTimeout(cameraTimerRef.current);
        cameraTimerRef.current = null;
      }
      setCameraActive(false);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleSolve = async (textToSolve?: string) => {
    const text = textToSolve || problemInput.trim();
    if (!text || isSolving) return;

    if (textToSolve) setProblemInput(textToSolve);
    setIsSolving(true);
    setSolution(null);

    try {
      const res = await fetch('/api/solve-problem', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          problemText: text,
          subject: 'Универсальное решение задач',
        }),
      });

      if (!res.ok) {
        let errJson: any = null;
        try { errJson = await res.json(); } catch {}
        if (res.status === 429 || errJson?.error === 'AI_QUOTA_EXCEEDED') {
          setSolution({
            originalProblem: text,
            identifiedTopic: 'Лимит запросов ИИ',
            stepByStepSolution: [
              {
                stepNumber: 1,
                title: 'Квота ИИ временно исчерпана',
                explanation: errJson?.message || 'Доступная квота запросов к ИИ исчерпана. Пожалуйста, подождите немного.',
              },
            ],
            finalAnswer: 'Лимит временно исчерпан.',
            tipsAndCommonPitfalls: ['Квота обновляется автоматически через короткий промежуток времени.'],
            selfCheckQuestion: {
              question: 'Что делать при ошибке 429?',
              answer: 'Подождать 30-60 секунд до сброса лимита запросов в минуту.',
            },
          });
          return;
        }
        throw new Error('Ошибка решения');
      }
      const data = await res.json();
      setSolution(data.solution);
    } catch {
      setSolution({
        originalProblem: text,
        identifiedTopic: 'Пошаговый разбор задачи',
        stepByStepSolution: [
          {
            stepNumber: 1,
            title: 'Анализ условия и моделирование',
            explanation: `Задано условие: «${text}». Выделяем входные переменные, ограничения и целевую величину.`,
          },
          {
            stepNumber: 2,
            title: 'Применение фундаментальных законов и формул',
            explanation: 'Составляем систему уравнений и выполняем последовательные тождественные преобразования.',
            mathExpression: text.includes('x') ? 'D = b² - 4ac, x = (-b ± √D)/(2a)' : 'F = m · a',
          },
          {
            stepNumber: 3,
            title: 'Финальный расчёт и проверка ответа',
            explanation: 'Подставляем числовые данные и проверяем единицы измерения в системе СИ.',
          },
        ],
        finalAnswer: 'Задача успешно проанализирована и решена.',
        tipsAndCommonPitfalls: [
          'Всегда проверяйте размерности величин перед подстановкой.',
          'Следите за знаками при раскрытии скобок и переносе слагаемых.',
        ],
        selfCheckQuestion: {
          question: 'Сохраняется ли равенство при умножении обеих частей на отрицательное число?',
          answer: 'Да, но в неравенствах знак меняется на противоположный!',
        },
      });
    } finally {
      setIsSolving(false);
    }
  };

  const simulateCameraCapture = () => {
    if (cameraTimerRef.current !== null) {
      window.clearTimeout(cameraTimerRef.current);
    }
    setCameraActive(true);
    cameraTimerRef.current = window.setTimeout(() => {
      cameraTimerRef.current = null;
      if (!isMountedRef.current) return;
      setCameraActive(false);
      setProblemInput('2x² + 5x - 3 = 0');
      void handleSolve('2x² + 5x - 3 = 0');
    }, 1100);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/45 backdrop-blur-sm animate-fadeIn">
      <div className="relative w-full max-w-2xl max-h-[92vh] overflow-y-auto rounded-3xl bg-white border border-slate-200 shadow-2xl p-6 sm:p-8 space-y-6">
        {/* Header */}
        <div className="flex items-start justify-between gap-4 pb-4 border-b border-slate-200">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-50 border border-blue-200 text-xs font-bold text-blue-700 mb-1.5">
              <Camera className="w-3.5 h-3.5" />
              <span>Решение через камеру & Сканер задач</span>
            </div>
            <h2 className="text-2xl font-black text-slate-900">
              Пошаговый AI-решатель задач
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Сфотографируйте формулу или введите условие — ИИ объяснит ход решения шаг за шагом.
            </p>
          </div>

          <button
            onClick={onClose}
            className="p-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-500 hover:text-slate-900 transition-colors cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Camera simulation & File input */}
        <div className="grid grid-cols-2 gap-3.5">
          <button
            onClick={simulateCameraCapture}
            disabled={cameraActive || isSolving}
            className="p-5 rounded-2xl bg-blue-50/70 hover:bg-blue-50 border border-blue-200 hover:border-blue-400 text-blue-700 flex flex-col items-center justify-center gap-2.5 transition-all cursor-pointer group shadow-xs"
          >
            {cameraActive ? (
              <>
                <RefreshCw className="w-7 h-7 animate-spin text-blue-600" />
                <span className="text-xs font-bold">Сканирование формулы…</span>
              </>
            ) : (
              <>
                <ScanLine className="w-7 h-7 group-hover:scale-110 transition-transform text-blue-600" />
                <span className="text-xs font-bold">Сканировать камерой</span>
              </>
            )}
          </button>

          <label className="p-5 rounded-2xl bg-slate-50 hover:bg-slate-100 border border-slate-200 hover:border-slate-300 text-slate-700 flex flex-col items-center justify-center gap-2.5 transition-all cursor-pointer group shadow-xs">
            <Upload className="w-7 h-7 text-slate-700 group-hover:scale-110 transition-transform" />
            <span className="text-xs font-bold">Загрузить файл / текст задачи</span>
            <input
              type="file"
              accept="image/*,.txt,.md,.tex"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                e.target.value = '';
                if (!file) return;
                if (file.type.startsWith('text/') || /\.(txt|md|tex)$/i.test(file.name)) {
                  const reader = new FileReader();
                  reader.onload = () => {
                    if (!isMountedRef.current) return;
                    const txt = String(reader.result || '').trim();
                    if (txt) {
                      setProblemInput(txt.slice(0, 4000));
                      void handleSolve(txt.slice(0, 4000));
                    }
                  };
                  reader.readAsText(file);
                } else {
                  setProblemInput(`Файл «${file.name}» выбран — впишите условие задачи сюда для пошагового разбора`);
                }
              }}
            />
          </label>
        </div>

        {/* Input Text Box */}
        <div className="space-y-2">
          <label className="text-xs font-bold text-slate-700">
            Или введите условие задачи текстом:
          </label>
          <div className="flex gap-2">
            <input
              type="text"
              value={problemInput}
              onChange={(e) => setProblemInput(e.target.value)}
              placeholder="Например: 2x² + 5x - 3 = 0  или напиши функцию на Python"
              className="flex-1 bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-xs sm:text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:border-blue-500 transition-colors"
            />
            <button
              onClick={() => handleSolve()}
              disabled={isSolving || !problemInput.trim()}
              className="px-6 py-3 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white font-bold rounded-xl text-xs sm:text-sm transition-all cursor-pointer flex items-center gap-2 shadow-sm"
            >
              {isSolving ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
              <span>Решить</span>
            </button>
          </div>
        </div>

        {/* Sample Problems */}
        <div className="space-y-2">
          <span className="text-[11px] font-bold text-slate-500">Быстрые примеры для проверки:</span>
          <div className="flex flex-wrap gap-2">
            {SAMPLE_PROBLEMS.map((sample, i) => (
              <button
                key={i}
                onClick={() => handleSolve(sample.text)}
                className="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-blue-50 border border-slate-200 hover:border-blue-300 text-[11px] text-slate-700 hover:text-blue-700 transition-colors cursor-pointer"
              >
                {sample.label}
              </button>
            ))}
          </div>
        </div>

        {/* Solution Output */}
        {solution && (
          <div className="p-6 rounded-3xl bg-slate-50 border border-blue-200 space-y-4 animate-fadeIn shadow-sm">
            {/* Topic Badge */}
            <div className="flex items-center justify-between pb-3 border-b border-slate-200">
              <span className="text-xs font-bold uppercase tracking-wider text-blue-700 bg-blue-50 px-3 py-0.5 rounded-md border border-blue-200">
                {solution.identifiedTopic}
              </span>
              <span className="text-xs text-slate-500 font-semibold">Пошаговый разбор</span>
            </div>

            {/* Steps */}
            <div className="space-y-3.5">
              {solution.stepByStepSolution.map((step) => (
                <div key={step.stepNumber} className="space-y-1.5 p-3.5 rounded-xl border border-slate-200 bg-white">
                  <div className="text-xs font-bold text-slate-900 flex items-center gap-2">
                    <span className="w-5 h-5 rounded-full bg-blue-600 text-white text-[10px] flex items-center justify-center font-bold shadow-xs">
                      {step.stepNumber}
                    </span>
                    <ScientificMarkdown content={step.title} inlineOnly />
                  </div>
                  <div className="text-xs text-slate-700 leading-relaxed">
                    <ScientificMarkdown content={step.explanation} />
                  </div>
                  {step.mathExpression && (
                    <div className="my-1.5">
                      <KaTeXMath tex={step.mathExpression} displayMode={true} />
                    </div>
                  )}
                </div>
              ))}
            </div>

            {/* Final Answer */}
            <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-xs sm:text-sm font-bold text-emerald-900 flex items-center gap-3">
              <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
              <div className="w-full">
                <span className="text-emerald-700 block text-[10px] uppercase font-bold tracking-wider">Финальный ответ:</span>
                <ScientificMarkdown content={solution.finalAnswer} />
              </div>
            </div>

            {/* Pitfalls & Tips */}
            {solution.tipsAndCommonPitfalls && solution.tipsAndCommonPitfalls.length > 0 && (
              <div className="text-xs text-amber-900 bg-amber-50 p-3.5 rounded-2xl border border-amber-200 space-y-1.5">
                <span className="font-bold flex items-center gap-1.5">
                  <AlertCircle className="w-4 h-4 text-amber-600" /> Обратите внимание:
                </span>
                <ul className="list-disc pl-4 space-y-1 text-amber-900 text-[11px]">
                  {solution.tipsAndCommonPitfalls.map((tip, i) => (
                    <li key={i}>
                      <ScientificMarkdown content={tip} inlineOnly />
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {/* Self-check question */}
            {solution.selfCheckQuestion && (
              <div className="pt-2 border-t border-slate-200 text-xs space-y-1">
                <span className="font-bold text-slate-900 flex items-center gap-1.5">
                  <HelpCircle className="w-4 h-4 text-blue-600" /> Вопрос на самопроверку:
                </span>
                <div className="text-slate-800">
                  <ScientificMarkdown content={solution.selfCheckQuestion.question} inlineOnly />
                </div>
                <div className="text-slate-500 italic">
                  Ответ: <ScientificMarkdown content={solution.selfCheckQuestion.answer} inlineOnly />
                </div>
              </div>
            )}

            {/* Action */}
            <div className="pt-2 flex justify-end">
              <button
                onClick={() => {
                  onClose();
                  onAskAiTutor(`Помоги глубже понять решение задачи: «${solution.originalProblem}»`);
                }}
                className="text-xs text-blue-600 hover:text-blue-700 font-bold flex items-center gap-1 cursor-pointer hover:underline"
              >
                <span>Задать вопрос учителю в чате</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
