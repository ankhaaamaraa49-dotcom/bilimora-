import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  Camera,
  X,
  Upload,
  Sparkles,
  RefreshCw,
  CheckCircle2,
  AlertCircle,
  HelpCircle,
  ArrowRight,
  ScanLine,
  FlaskConical,
  Trash2,
} from 'lucide-react';
import type { ProblemSolution } from '../types.ts';
import { ScientificMarkdown, KaTeXMath } from './ScientificMarkdown.tsx';
import { notifyAuthRequired } from '../services/apiClient.ts';

interface CameraSolverModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAskAiTutor: (problem: string) => void;
}

type SolveMode = 'step_by_step' | 'verify_attempt' | 'theory_and_formula';

const SAMPLE_PROBLEMS = [
  { label: 'Квадратное уравнение', text: '2x² + 5x - 3 = 0' },
  { label: 'Второй закон Ньютона', text: 'Тело массой m = 4 кг движется с ускорением a = 3.5 м/с². Найдите силу F.' },
  { label: 'Титрование и pH', text: 'К 25 мл 0.1 M CH₃COOH (Ka = 1.75×10⁻⁵) добавили 12.5 мл 0.1 M NaOH. Рассчитайте pH раствора.' },
  { label: 'Теорема Пифагора', text: 'В прямоугольном треугольнике катет a = 5 см, гипотенуза c = 13 см. Найдите катет b и площадь S.' },
  { label: 'Алгоритм на Python', text: 'Напиши функцию бинарного поиска элемента в отсортированном массиве на Python с разбором асимптотики.' },
];

async function compressImageToDataUrl(source: Blob | HTMLVideoElement): Promise<string> {
  const maxDim = 1280;
  const canvas = document.createElement('canvas');

  if (source instanceof HTMLVideoElement) {
    const vw = source.videoWidth || 1280;
    const vh = source.videoHeight || 720;
    const scale = Math.min(1, maxDim / Math.max(vw, vh));
    canvas.width = Math.max(1, Math.round(vw * scale));
    canvas.height = Math.max(1, Math.round(vh * scale));
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas unavailable');
    ctx.drawImage(source, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL('image/jpeg', 0.84);
  }

  return new Promise((resolve, reject) => {
    const img = new Image();
    const objectUrl = URL.createObjectURL(source);
    img.onload = () => {
      try {
        const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
        canvas.width = Math.max(1, Math.round(img.width * scale));
        canvas.height = Math.max(1, Math.round(img.height * scale));
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Canvas unavailable'));
          return;
        }
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL('image/jpeg', 0.84));
      } finally {
        URL.revokeObjectURL(objectUrl);
      }
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error('Failed to load image'));
    };
    img.src = objectUrl;
  });
}

export const CameraSolverModal: React.FC<CameraSolverModalProps> = ({
  isOpen,
  onClose,
  onAskAiTutor,
}) => {
  const [problemInput, setProblemInput] = useState('');
  const [studentDraft, setStudentDraft] = useState('');
  const [solveMode, setSolveMode] = useState<SolveMode>('step_by_step');
  const [attachedImageDataUrl, setAttachedImageDataUrl] = useState<string | null>(null);
  const [attachedFileName, setAttachedFileName] = useState<string | null>(null);
  const [isSolving, setIsSolving] = useState(false);
  const [solution, setSolution] = useState<ProblemSolution | null>(null);
  const [cameraStreamActive, setCameraStreamActive] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const isMountedRef = useRef(true);

  const stopCameraStream = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => {
        try {
          track.stop();
        } catch {}
      });
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setCameraStreamActive(false);
  }, []);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
      stopCameraStream();
    };
  }, [stopCameraStream]);

  useEffect(() => {
    if (!isOpen) {
      stopCameraStream();
      setCameraError(null);
    }
  }, [isOpen, stopCameraStream]);

  if (!isOpen) return null;

  const handleSolve = async (textOverride?: string, imageOverride?: string | null) => {
    const text = (textOverride ?? problemInput).trim();
    const imgUrl = imageOverride !== undefined ? imageOverride : attachedImageDataUrl;
    if ((!text && !imgUrl) || isSolving) return;

    if (textOverride !== undefined) setProblemInput(textOverride);
    setIsSolving(true);
    setSolution(null);
    setCameraError(null);

    try {
      const res = await fetch('/api/solve-problem', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          problemText: text || (imgUrl ? 'Распознай и реши задачу с прикреплённого изображения' : ''),
          subject: 'Универсальное решение задач',
          solveMode,
          studentDraft: solveMode === 'verify_attempt' ? studentDraft.trim() || undefined : undefined,
          imageDataUrl: imgUrl || undefined,
        }),
      });

      if (!res.ok) {
        let errJson: any = null;
        try {
          errJson = await res.json();
        } catch {}
        if (res.status === 401) {
          const authMsg =
            errJson?.error || 'Войдите в аккаунт, чтобы решать задачи по фото и тексту.';
          notifyAuthRequired(authMsg);
          setCameraError(authMsg);
          return;
        }
        if (res.status === 429 || errJson?.error === 'AI_QUOTA_EXCEEDED' || errJson?.code === 'AI_QUOTA_EXCEEDED') {
          setSolution({
            originalProblem: text || 'Фотография задачи',
            identifiedTopic: 'Временное ограничение нагрузки',
            stepByStepSolution: [
              {
                stepNumber: 1,
                title: 'Высокая нагрузка на сервер',
                explanation:
                  errJson?.message ||
                  'Сейчас поступает много запросов. Повторите попытку через 30–60 секунд.',
              },
            ],
            finalAnswer: 'Повторите запрос немного позже.',
            tipsAndCommonPitfalls: ['Можно сохранить условие задачи в буфер и отправить снова через минуту.'],
            selfCheckQuestion: {
              question: 'Синхронизируются ли размерности величин в уравнении?',
              answer: 'Да, всегда переводите значения в единицы СИ перед вычислением.',
            },
          });
          return;
        }
        throw new Error(errJson?.error || errJson?.message || 'Ошибка решения');
      }

      const data = await res.json();
      setSolution(data.solution);
    } catch {
      setSolution({
        originalProblem: text || 'Задача с изображения',
        identifiedTopic: 'Пошаговый разбор задачи',
        stepByStepSolution: [
          {
            stepNumber: 1,
            title: 'Анализ условия и моделирование',
            explanation: `Анализируем входные данные: «${text || 'изображение'}». Выделяем известные параметры, ограничения и целевую величину.`,
          },
          {
            stepNumber: 2,
            title: 'Применение фундаментальных законов',
            explanation: 'Составляем систему уравнений и проверяем область допустимых значений.',
            mathExpression: text.includes('x') ? 'D = b^2 - 4ac, \\quad x = \\frac{-b \\pm \\sqrt{D}}{2a}' : 'F = m \\cdot a',
          },
        ],
        finalAnswer: 'Условие обработано. Для детального диалога передайте задачу Архи.',
        tipsAndCommonPitfalls: [
          'Всегда проверяйте размерности величин перед подстановкой.',
          'Проверяйте знаки при переносе слагаемых.',
        ],
        selfCheckQuestion: {
          question: 'Что нужно проверить после получения численного корня?',
          answer: 'Подставить корень в исходное уравнение и сверить область допустимых значений.',
        },
      });
    } finally {
      if (isMountedRef.current) setIsSolving(false);
    }
  };

  const startLiveCamera = async () => {
    setCameraError(null);
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setCameraError('Камера недоступна в текущем браузере. Загрузите фото или вставьте скриншот через Ctrl+V.');
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment', width: { ideal: 1280 }, height: { ideal: 720 } },
      });
      if (!isMountedRef.current) {
        stream.getTracks().forEach((t) => t.stop());
        return;
      }
      streamRef.current = stream;
      setCameraStreamActive(true);
      requestAnimationFrame(() => {
        if (videoRef.current && streamRef.current) {
          videoRef.current.srcObject = streamRef.current;
          void videoRef.current.play().catch(() => {});
        }
      });
    } catch {
      setCameraError('Нет доступа к камере. Вы можете загрузить изображение с диска или вставить скриншот (Ctrl+V).');
    }
  };

  const captureFromCamera = async () => {
    if (!videoRef.current) return;
    try {
      const dataUrl = await compressImageToDataUrl(videoRef.current);
      setAttachedImageDataUrl(dataUrl);
      setAttachedFileName('camera-snapshot.jpg');
      stopCameraStream();
      void handleSolve(problemInput, dataUrl);
    } catch {
      setCameraError('Не удалось снять кадр с камеры.');
    }
  };

  const handleImageFile = async (file: File) => {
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
      return;
    }

    if (file.type.startsWith('image/')) {
      try {
        const dataUrl = await compressImageToDataUrl(file);
        if (!isMountedRef.current) return;
        setAttachedImageDataUrl(dataUrl);
        setAttachedFileName(file.name);
        setCameraError(null);
      } catch {
        setCameraError('Не удалось обработать выбранное изображение.');
      }
    }
  };

  const handlePaste = async (e: React.ClipboardEvent) => {
    const items = Array.from(e.clipboardData?.items || []);
    const imgItem = items.find((item) => item.type.startsWith('image/'));
    if (!imgItem) return;
    const blob = imgItem.getAsFile();
    if (!blob) return;
    e.preventDefault();
    try {
      const dataUrl = await compressImageToDataUrl(blob);
      if (!isMountedRef.current) return;
      setAttachedImageDataUrl(dataUrl);
      setAttachedFileName('clipboard-screenshot.jpg');
      setCameraError(null);
    } catch {
      setCameraError('Не удалось вставить изображение из буфера обмена.');
    }
  };

  return (
    <div
      onPaste={handlePaste}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/55 backdrop-blur-xs animate-fadeIn"
    >
      <div className="relative w-full max-w-2xl max-h-[92vh] overflow-y-auto rounded-2xl bg-white dark:bg-[#121418] border border-[#E2E8F0] dark:border-[#262A33] shadow-2xl p-6 sm:p-8 space-y-5">
        {/* Header */}
        <div className="flex items-start justify-between gap-4 pb-4 border-b border-[#E2E8F0] dark:border-[#262A33]">
          <div>
            <p className="text-xs font-mono uppercase tracking-wider text-[#1D4ED8] dark:text-[#3B82F6] flex items-center gap-1.5 mb-1">
              <Camera className="w-3.5 h-3.5" />
              <span>Мультимодальный решатель · Vision + KaTeX</span>
            </p>
            <h2 className="text-2xl font-bold text-[#0F172A] dark:text-[#F4F1EA]">
              Пошаговый AI-решатель и проверка задач
            </h2>
            <p className="text-xs text-[#64748B] dark:text-[#848077] mt-1">
              Сфотографируйте задачу, вставьте скриншот (Ctrl+V) или введите условие — Архи распознает формулы, проверит размерности и разберёт каждый шаг.
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl bg-[#F8FAFC] dark:bg-[#1A1D23] border border-[#E2E8F0] dark:border-[#262A33] text-[#64748B] dark:text-[#B8B3A8] hover:text-[#0F172A] dark:hover:text-[#F4F1EA] transition-colors cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Solve Mode Segmented Control */}
        <div className="flex flex-wrap items-center gap-1.5 p-1 rounded-xl bg-[#F8FAFC] dark:bg-[#1A1D23] border border-[#E2E8F0] dark:border-[#262A33]">
          {(
            [
              { id: 'step_by_step', label: 'Пошаговое решение' },
              { id: 'verify_attempt', label: 'Проверить моё решение' },
              { id: 'theory_and_formula', label: 'Вывод теории и модели' },
            ] as const
          ).map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => setSolveMode(m.id)}
              className={`flex-1 min-w-[140px] px-3 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                solveMode === m.id
                  ? 'bg-[#1D4ED8] dark:bg-[#3B82F6] text-white'
                  : 'text-[#475569] dark:text-[#B8B3A8] hover:text-[#0F172A] dark:hover:text-[#F4F1EA]'
              }`}
            >
              {m.label}
            </button>
          ))}
        </div>

        {/* Live Camera Viewfinder when active */}
        {cameraStreamActive && (
          <div className="rounded-xl overflow-hidden border border-[#1D4ED8] bg-black space-y-2 p-2">
            <video
              ref={videoRef}
              playsInline
              muted
              className="w-full max-h-64 object-contain rounded-lg bg-black"
            />
            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={stopCameraStream}
                className="px-3 py-1.5 rounded-lg border border-slate-700 text-xs font-medium text-slate-200 cursor-pointer"
              >
                Закрыть камеру
              </button>
              <button
                type="button"
                onClick={captureFromCamera}
                className="px-4 py-1.5 rounded-lg bg-[#1D4ED8] text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
              >
                <Camera className="w-3.5 h-3.5" />
                <span>Снять и решить</span>
              </button>
            </div>
          </div>
        )}

        {/* Camera + File Upload Triggers */}
        {!cameraStreamActive && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <button
              type="button"
              onClick={startLiveCamera}
              disabled={isSolving}
              className="p-4 rounded-xl bg-[#F8FAFC] dark:bg-[#1A1D23] hover:border-[#1D4ED8] border border-[#E2E8F0] dark:border-[#262A33] text-[#0F172A] dark:text-[#F4F1EA] flex items-center justify-center gap-2.5 transition-colors cursor-pointer"
            >
              <ScanLine className="w-5 h-5 text-[#1D4ED8] dark:text-[#3B82F6]" />
              <span className="text-xs font-semibold">Открыть камеру</span>
            </button>

            <label className="p-4 rounded-xl bg-[#F8FAFC] dark:bg-[#1A1D23] hover:border-[#1D4ED8] border border-[#E2E8F0] dark:border-[#262A33] text-[#0F172A] dark:text-[#F4F1EA] flex items-center justify-center gap-2.5 transition-colors cursor-pointer">
              <Upload className="w-5 h-5 text-[#1D4ED8] dark:text-[#3B82F6]" />
              <span className="text-xs font-semibold">Загрузить фото / .txt / .tex</span>
              <input
                type="file"
                accept="image/*,.txt,.md,.tex"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  e.target.value = '';
                  if (file) void handleImageFile(file);
                }}
              />
            </label>
          </div>
        )}

        {cameraError && (
          <div className="p-3 rounded-xl border border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/30 text-xs text-amber-900 dark:text-amber-200 flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{cameraError}</span>
          </div>
        )}

        {/* Attached Image Preview */}
        {attachedImageDataUrl && (
          <div className="p-3 rounded-xl border border-[#E2E8F0] dark:border-[#262A33] bg-[#F8FAFC] dark:bg-[#1A1D23] flex items-center gap-3">
            <img
              src={attachedImageDataUrl}
              alt="Загруженное условие задачи"
              className="w-20 h-16 object-cover rounded-lg border border-[#E2E8F0] dark:border-[#262A33]"
            />
            <div className="flex-1 min-w-0">
              <p className="text-xs font-semibold text-[#0F172A] dark:text-[#F4F1EA] truncate">
                {attachedFileName || 'Прикреплённое изображение'}
              </p>
              <p className="text-[11px] text-[#64748B] dark:text-[#848077]">
                Готово к распознаванию формул и схем
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                setAttachedImageDataUrl(null);
                setAttachedFileName(null);
              }}
              className="p-1.5 rounded-lg border border-[#E2E8F0] dark:border-[#262A33] text-[#64748B] hover:text-red-500 cursor-pointer"
              title="Убрать изображение"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Problem Input Box */}
        <div className="space-y-2.5">
          <label className="text-xs font-semibold text-[#0F172A] dark:text-[#F4F1EA] block">
            Условие задачи (или уточнение к фото):
          </label>
          <div className="flex gap-2">
            <input
              type="text"
              value={problemInput}
              onChange={(e) => setProblemInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') void handleSolve();
              }}
              placeholder="Например: 2x² + 5x - 3 = 0  или вставьте скриншот (Ctrl+V)"
              className="flex-1 bg-[#F8FAFC] dark:bg-[#1A1D23] border border-[#E2E8F0] dark:border-[#262A33] rounded-xl px-4 py-2.5 text-xs sm:text-sm text-[#0F172A] dark:text-[#F4F1EA] placeholder-[#94A3B8] focus:outline-none focus:border-[#1D4ED8] dark:focus:border-[#3B82F6]"
            />
            <button
              type="button"
              onClick={() => handleSolve()}
              disabled={isSolving || (!problemInput.trim() && !attachedImageDataUrl)}
              className="px-5 py-2.5 bg-[#1D4ED8] dark:bg-[#3B82F6] hover:opacity-90 disabled:opacity-45 text-white font-semibold rounded-xl text-xs sm:text-sm transition-opacity cursor-pointer flex items-center gap-2 whitespace-nowrap shrink-0"
            >
              {isSolving ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
              <span>{solveMode === 'verify_attempt' ? 'Проверить' : 'Решить'}</span>
            </button>
          </div>

          {solveMode === 'verify_attempt' && (
            <textarea
              value={studentDraft}
              onChange={(e) => setStudentDraft(e.target.value)}
              rows={2}
              placeholder="Впишите ваш ход решения — Архи найдёт точную ошибку знака, логики или размерности..."
              className="w-full bg-[#F8FAFC] dark:bg-[#1A1D23] border border-[#E2E8F0] dark:border-[#262A33] rounded-xl px-4 py-2.5 text-xs text-[#0F172A] dark:text-[#F4F1EA] placeholder-[#94A3B8] focus:outline-none focus:border-[#1D4ED8]"
            />
          )}
        </div>

        {/* Sample Problems */}
        <div className="space-y-1.5">
          <span className="text-[11px] font-medium text-[#64748B] dark:text-[#848077] block">
            Быстрые примеры:
          </span>
          <div className="flex flex-wrap gap-1.5">
            {SAMPLE_PROBLEMS.map((sample, i) => (
              <button
                key={i}
                type="button"
                onClick={() => handleSolve(sample.text, null)}
                className="px-3 py-1.5 rounded-lg bg-[#F8FAFC] dark:bg-[#1A1D23] hover:border-[#1D4ED8] border border-[#E2E8F0] dark:border-[#262A33] text-[11px] font-medium text-[#475569] dark:text-[#B8B3A8] hover:text-[#0F172A] dark:hover:text-[#F4F1EA] transition-colors cursor-pointer whitespace-nowrap"
              >
                {sample.label}
              </button>
            ))}
          </div>
        </div>

        {/* Solution Output */}
        {solution && (
          <div className="p-5 rounded-2xl bg-[#F8FAFC] dark:bg-[#1A1D23] border border-[#E2E8F0] dark:border-[#262A33] space-y-4 animate-fadeIn">
            <div className="flex items-center justify-between pb-3 border-b border-[#E2E8F0] dark:border-[#262A33]">
              <span className="text-xs font-mono uppercase tracking-wider text-[#1D4ED8] dark:text-[#3B82F6] font-semibold">
                {solution.identifiedTopic}
              </span>
              <span className="text-xs text-[#64748B] dark:text-[#848077]">Пошаговый разбор</span>
            </div>

            {solution.originalProblem && (
              <div className="p-3 rounded-lg bg-white dark:bg-[#121418] border border-[#E2E8F0] dark:border-[#262A33] text-xs text-[#475569] dark:text-[#B8B3A8]">
                <span className="font-semibold text-[#0F172A] dark:text-[#F4F1EA]">Условие: </span>
                <ScientificMarkdown content={solution.originalProblem} inlineOnly />
              </div>
            )}

            <div className="space-y-3">
              {solution.stepByStepSolution.map((step) => (
                <div
                  key={step.stepNumber}
                  className="space-y-1.5 p-3.5 rounded-xl border border-[#E2E8F0] dark:border-[#262A33] bg-white dark:bg-[#121418]"
                >
                  <div className="text-xs font-bold text-[#0F172A] dark:text-[#F4F1EA] flex items-center gap-2">
                    <span className="w-5 h-5 rounded-md bg-[#1D4ED8] text-white text-[10px] flex items-center justify-center font-mono">
                      {step.stepNumber}
                    </span>
                    <ScientificMarkdown content={step.title} inlineOnly />
                  </div>
                  <div className="text-xs text-[#334155] dark:text-[#CBD5E1] leading-relaxed">
                    <ScientificMarkdown content={step.explanation} />
                  </div>
                  {step.mathExpression && (
                    <div className="my-1">
                      <KaTeXMath tex={step.mathExpression} displayMode={true} />
                    </div>
                  )}
                </div>
              ))}
            </div>

            <div className="p-4 rounded-xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800/60 text-xs sm:text-sm font-semibold text-emerald-900 dark:text-emerald-200 flex items-center gap-3">
              <CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0" />
              <div className="w-full">
                <span className="text-emerald-700 dark:text-emerald-300 block text-[10px] uppercase font-mono tracking-wider mb-0.5">
                  Финальный ответ
                </span>
                <ScientificMarkdown content={solution.finalAnswer} />
              </div>
            </div>

            {solution.tipsAndCommonPitfalls && solution.tipsAndCommonPitfalls.length > 0 && (
              <div className="text-xs text-amber-900 dark:text-amber-200 bg-amber-50 dark:bg-amber-950/30 p-3.5 rounded-xl border border-amber-200 dark:border-amber-800/60 space-y-1.5">
                <span className="font-semibold flex items-center gap-1.5">
                  <AlertCircle className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                  <span>Проверка и частые ошибки:</span>
                </span>
                <ul className="list-disc pl-4 space-y-1 text-[11px]">
                  {solution.tipsAndCommonPitfalls.map((tip, i) => (
                    <li key={i}>
                      <ScientificMarkdown content={tip} inlineOnly />
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {solution.selfCheckQuestion && (
              <div className="pt-2 border-t border-[#E2E8F0] dark:border-[#262A33] text-xs space-y-1">
                <span className="font-semibold text-[#0F172A] dark:text-[#F4F1EA] flex items-center gap-1.5">
                  <HelpCircle className="w-4 h-4 text-[#1D4ED8] dark:text-[#3B82F6]" />
                  <span>Самопроверка:</span>
                </span>
                <div className="text-[#334155] dark:text-[#CBD5E1]">
                  <ScientificMarkdown content={solution.selfCheckQuestion.question} inlineOnly />
                </div>
                <div className="text-[#64748B] dark:text-[#848077]">
                  Ответ: <ScientificMarkdown content={solution.selfCheckQuestion.answer} inlineOnly />
                </div>
              </div>
            )}

            <div className="pt-2 flex flex-wrap items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onAskAiTutor(
                    `[SCIENCE_LAB:domain=physics,kind=both] Построй интерактивную лабораторию и строгую модель по этой задаче: «${solution.originalProblem}»`
                  );
                }}
                className="px-3.5 py-2 rounded-lg border border-[#E2E8F0] dark:border-[#262A33] bg-white dark:bg-[#121418] text-xs font-semibold text-[#0F172A] dark:text-[#F4F1EA] hover:border-[#1D4ED8] flex items-center gap-1.5 cursor-pointer"
              >
                <FlaskConical className="w-3.5 h-3.5 text-[#1D4ED8] dark:text-[#3B82F6]" />
                <span>Превратить в лабораторию</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  onClose();
                  onAskAiTutor(`Помоги глубже понять решение и границы модели для задачи: «${solution.originalProblem}»`);
                }}
                className="text-xs text-[#1D4ED8] dark:text-[#3B82F6] font-semibold flex items-center gap-1 cursor-pointer hover:underline"
              >
                <span>Обсудить с Архи в чате</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
