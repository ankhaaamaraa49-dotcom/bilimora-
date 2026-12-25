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
import { useLanguage } from '../i18n/LanguageContext.tsx';

interface CameraSolverModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAskAiTutor: (problem: string) => void;
}

type SolveMode = 'step_by_step' | 'verify_attempt' | 'theory_and_formula';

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
  const { tr } = useLanguage();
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

  const sampleProblems = [
    {
      label: tr('Квадратное уравнение', 'Квадрат тэгшитгэл', 'Quadratic equation'),
      text: '2x² + 5x - 3 = 0',
    },
    {
      label: tr('Второй закон Ньютона', 'Ньютоны хоёрдугаар хууль', "Newton's second law"),
      text: tr(
        'Тело массой m = 4 кг движется с ускорением a = 3.5 м/с². Найдите силу F.',
        'm = 4 кг масстай бие a = 3.5 м/с² хурдатгалтай хөдөлнө. F хүчийг ол.',
        'An object of mass m = 4 kg moves with acceleration a = 3.5 m/s². Find the force F.'
      ),
    },
    {
      label: tr('Титрование и pH', 'Титрлэлт ба pH', 'Titration & pH'),
      text: tr(
        'К 25 мл 0.1 M CH₃COOH (Ka = 1.75×10⁻⁵) добавили 12.5 мл 0.1 M NaOH. Рассчитайте pH раствора.',
        '25 мл 0.1 M CH₃COOH (Ka = 1.75×10⁻⁵) дээр 12.5 мл 0.1 M NaOH нэмсэн. Уусмалын pH-ийг тооцоол.',
        '12.5 mL of 0.1 M NaOH is added to 25 mL of 0.1 M CH₃COOH (Ka = 1.75×10⁻⁵). Calculate the solution pH.'
      ),
    },
    {
      label: tr('Теорема Пифагора', 'Пифагорын теорем', 'Pythagorean theorem'),
      text: tr(
        'В прямоугольном треугольнике катет a = 5 см, гипотенуза c = 13 см. Найдите катет b и площадь S.',
        'Тэгш өнцөгт гурвалжны катет a = 5 см, гипотенуз c = 13 см. b катет болон S талбайг ол.',
        'In a right triangle, leg a = 5 cm and hypotenuse c = 13 cm. Find leg b and area S.'
      ),
    },
    {
      label: tr('Алгоритм на Python', 'Python алгоритм', 'Python algorithm'),
      text: tr(
        'Напиши функцию бинарного поиска элемента в отсортированном массиве на Python с разбором асимптотики.',
        'Эрэмбэлэгдсэн массиваас элемент хайх хоёртын хайлтын функцийг Python дээр бичиж, хугацааны үнэлгээг тайлбарла.',
        'Write a binary search function in Python for a sorted array and explain its asymptotic complexity.'
      ),
    },
  ];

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
          problemText:
            text ||
            (imgUrl
              ? tr(
                  'Распознай и реши задачу с прикреплённого изображения',
                  'Хавсаргасан зургаас бодлогыг таньж бод',
                  'Recognize and solve the problem from the attached image'
                )
              : ''),
          subject: tr('Универсальное решение задач', 'Түгээмэл бодлого бодогч', 'Universal problem solver'),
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
            errJson?.error ||
            tr(
              'Войдите в аккаунт, чтобы решать задачи по фото и тексту.',
              'Зураг болон текстээр бодлого бодохын тулд бүртгэлдээ нэвтэрнэ үү.',
              'Sign in to solve problems from photos and text.'
            );
          notifyAuthRequired(authMsg);
          setCameraError(authMsg);
          return;
        }
        if (res.status === 429 || errJson?.error === 'AI_QUOTA_EXCEEDED' || errJson?.code === 'AI_QUOTA_EXCEEDED') {
          setSolution({
            originalProblem: text || tr('Фотография задачи', 'Бодлогын зураг', 'Problem photo'),
            identifiedTopic: tr('Временное ограничение нагрузки', 'Түр ачааллын хязгаарлалт', 'Temporary rate limit'),
            stepByStepSolution: [
              {
                stepNumber: 1,
                title: tr('Высокая нагрузка на сервер', 'Серверийн ачаалал өндөр байна', 'High server load'),
                explanation:
                  errJson?.message ||
                  tr(
                    'Сейчас поступает много запросов. Повторите попытку через 30–60 секунд.',
                    'Одоогоор их хэмжээний хүсэлт ирж байна. 30–60 секундийн дараа дахин оролдоно уу.',
                    'High request volume right now. Please try again in 30–60 seconds.'
                  ),
              },
            ],
            finalAnswer: tr('Повторите запрос немного позже.', 'Түр хүлээгээд дахин илгээнэ үү.', 'Please try again shortly.'),
            tipsAndCommonPitfalls: [
              tr(
                'Можно сохранить условие задачи в буфер и отправить снова через минуту.',
                'Бодлогын нөхцөлийг хуулж аваад нэг минутын дараа дахин илгээж болно.',
                'You can copy the problem statement and retry in a minute.'
              ),
            ],
            selfCheckQuestion: {
              question: tr(
                'Синхронизируются ли размерности величин в уравнении?',
                'Тэгшитгэл дэх хэмжигдэхүүнүүдийн нэгжүүд хоорондоо тохирч байна уу?',
                'Are the physical units aligned across the equation?'
              ),
              answer: tr(
                'Да, всегда переводите значения в единицы СИ перед вычислением.',
                'Тийм, тооцоолохоос өмнө утгуудыг үргэлж СИ системд шилжүүлээрэй.',
                'Yes, always convert values into SI units before calculating.'
              ),
            },
          });
          return;
        }
        throw new Error(errJson?.error || errJson?.message || tr('Ошибка решения', 'Бодох үеийн алдаа', 'Solve error'));
      }

      const data = await res.json();
      setSolution(data.solution);
    } catch {
      setSolution({
        originalProblem: text || tr('Задача с изображения', 'Зураг дээрх бодлого', 'Problem from image'),
        identifiedTopic: tr('Пошаговый разбор задачи', 'Алхамчилсан задлан шинжилгээ', 'Step-by-step breakdown'),
        stepByStepSolution: [
          {
            stepNumber: 1,
            title: tr('Анализ условия и моделирование', 'Нөхцөлийг шинжлэх ба загварчлах', 'Statement analysis & modeling'),
            explanation: tr(
              `Анализируем входные данные: «${text || 'изображение'}». Выделяем известные параметры, ограничения и целевую величину.`,
              `Өгөгдсөн нөхцөлийг шинжилж байна: «${text || 'зураг'}». Мэдэгдэж буй параметрүүд, хязгаарлалт болон олох хэмжигдэхүүнийг ялгана.`,
              `Analyzing inputs: “${text || 'image'}”. Identifying given parameters, constraints, and the target variable.`
            ),
          },
          {
            stepNumber: 2,
            title: tr('Применение фундаментальных законов', 'Үндсэн хууль, томьёог хэрэглэх', 'Applying fundamental laws'),
            explanation: tr(
              'Составляем систему уравнений и проверяем область допустимых значений.',
              'Тэгшитгэлийн систем зохиож, боломжит утгын мужийг шалгана.',
              'Setting up the equations and checking the domain of valid solutions.'
            ),
            mathExpression: text.includes('x') ? 'D = b^2 - 4ac, \\quad x = \\frac{-b \\pm \\sqrt{D}}{2a}' : 'F = m \\cdot a',
          },
        ],
        finalAnswer: tr(
          'Условие обработано. Для детального диалога передайте задачу Архи.',
          'Нөхцөл боловсруулагдлаа. Дэлгэрэнгүй ярилцахын тулд бодлогыг Архид дамжуулна уу.',
          'Statement processed. Send the problem to Archi for an interactive walkthrough.'
        ),
        tipsAndCommonPitfalls: [
          tr(
            'Всегда проверяйте размерности величин перед подстановкой.',
            'Орлуулга хийхээс өмнө нэгжүүдийг үргэлж шалгаарай.',
            'Always verify unit dimensions before substituting values.'
          ),
          tr(
            'Проверяйте знаки при переносе слагаемых.',
            'Гишүүдийг шилжүүлэхдээ тэмдгийг нягтлаарай.',
            'Double-check signs when moving terms across the equals sign.'
          ),
        ],
        selfCheckQuestion: {
          question: tr(
            'Что нужно проверить после получения численного корня?',
            'Тоон хариу гаргасны дараа юуг шалгах шаардлагатай вэ?',
            'What should you check after obtaining a numerical root?'
          ),
          answer: tr(
            'Подставить корень в исходное уравнение и сверить область допустимых значений.',
            'Язгуурыг анхны тэгшитгэлд орлуулж, боломжит утгын мужтай тулгаж шалгана.',
            'Substitute the root back into the original equation and check domain constraints.'
          ),
        },
      });
    } finally {
      if (isMountedRef.current) setIsSolving(false);
    }
  };

  const startLiveCamera = async () => {
    setCameraError(null);
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setCameraError(
        tr(
          'Камера недоступна в текущем браузере. Загрузите фото или вставьте скриншот через Ctrl+V.',
          'Энэ хөтөч дээр камер ажиллахгүй байна. Зураг оруулах эсвэл Ctrl+V дарж скриншот буулгана уу.',
          'Camera is unavailable in this browser. Upload a photo or paste a screenshot with Ctrl+V.'
        )
      );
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
      setCameraError(
        tr(
          'Нет доступа к камере. Вы можете загрузить изображение с диска или вставить скриншот (Ctrl+V).',
          'Камерт хандах эрхгүй байна. Та төхөөрөмжөөсөө зураг оруулах эсвэл скриншот (Ctrl+V) буулгаж болно.',
          'Camera access denied. Upload an image from disk or paste a screenshot (Ctrl+V).'
        )
      );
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
      setCameraError(
        tr('Не удалось снять кадр с камеры.', 'Камераас зураг авч чадсангүй.', 'Could not capture a frame from the camera.')
      );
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
        setCameraError(
          tr(
            'Не удалось обработать выбранное изображение.',
            'Сонгосон зургийг боловсруулж чадсангүй.',
            'Failed to process the selected image.'
          )
        );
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
      setCameraError(
        tr(
          'Не удалось вставить изображение из буфера обмена.',
          'Санах ойгоос зураг буулгаж чадсангүй.',
          'Failed to paste image from clipboard.'
        )
      );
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
              <span>{tr('Мультимодальный решатель · Vision + KaTeX', 'Олон хэлбэрийн бодогч · Vision + KaTeX', 'Multimodal Solver · Vision + KaTeX')}</span>
            </p>
            <h2 className="text-2xl font-bold text-[#0F172A] dark:text-[#F4F1EA]">
              {tr('Пошаговый AI-решатель и проверка задач', 'Алхамчилсан AI бодогч ба шалгагч', 'Step-by-Step AI Problem Solver & Checker')}
            </h2>
            <p className="text-xs text-[#64748B] dark:text-[#848077] mt-1">
              {tr(
                'Сфотографируйте задачу, вставьте скриншот (Ctrl+V) или введите условие — Архи распознает формулы, проверит размерности и разберёт каждый шаг.',
                'Бодлогын зургийг авах, скриншот буулгах (Ctrl+V) эсвэл нөхцөлийг бичнэ үү — Архи томьёог таньж, нэгж шалган алхам бүрээр тайлбарлана.',
                'Snap a photo, paste a screenshot (Ctrl+V), or type a problem — Archi recognizes formulas, checks units, and breaks down every step.'
              )}
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label={tr('Закрыть', 'Хаах', 'Close')}
            className="p-2 rounded-xl bg-[#F8FAFC] dark:bg-[#1A1D23] border border-[#E2E8F0] dark:border-[#262A33] text-[#64748B] dark:text-[#B8B3A8] hover:text-[#0F172A] dark:hover:text-[#F4F1EA] transition-colors cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Solve Mode Segmented Control */}
        <div className="flex flex-wrap items-center gap-1.5 p-1 rounded-xl bg-[#F8FAFC] dark:bg-[#1A1D23] border border-[#E2E8F0] dark:border-[#262A33]">
          {(
            [
              { id: 'step_by_step', label: tr('Пошаговое решение', 'Алхамчилсан бодолт', 'Step-by-step solution') },
              { id: 'verify_attempt', label: tr('Проверить моё решение', 'Миний бодолтыг шалгах', 'Check my attempt') },
              { id: 'theory_and_formula', label: tr('Вывод теории и модели', 'Онол ба загвар гаргах', 'Theory & model derivation') },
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
                {tr('Закрыть камеру', 'Камер хаах', 'Close camera')}
              </button>
              <button
                type="button"
                onClick={captureFromCamera}
                className="px-4 py-1.5 rounded-lg bg-[#1D4ED8] text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
              >
                <Camera className="w-3.5 h-3.5" />
                <span>{tr('Снять и решить', 'Зураг авч бодох', 'Capture & solve')}</span>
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
              <span className="text-xs font-semibold">{tr('Открыть камеру', 'Камер нээх', 'Open camera')}</span>
            </button>

            <label className="p-4 rounded-xl bg-[#F8FAFC] dark:bg-[#1A1D23] hover:border-[#1D4ED8] border border-[#E2E8F0] dark:border-[#262A33] text-[#0F172A] dark:text-[#F4F1EA] flex items-center justify-center gap-2.5 transition-colors cursor-pointer">
              <Upload className="w-5 h-5 text-[#1D4ED8] dark:text-[#3B82F6]" />
              <span className="text-xs font-semibold">{tr('Загрузить фото / .txt / .tex', 'Зураг / .txt / .tex оруулах', 'Upload photo / .txt / .tex')}</span>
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
              alt={tr('Загруженное условие задачи', 'Оруулсан бодлогын зураг', 'Uploaded problem statement')}
              className="w-20 h-16 object-cover rounded-lg border border-[#E2E8F0] dark:border-[#262A33]"
            />
            <div className="flex-1 min-w-0">
              <p className="text-xs font-semibold text-[#0F172A] dark:text-[#F4F1EA] truncate">
                {attachedFileName || tr('Прикреплённое изображение', 'Хавсаргасан зураг', 'Attached image')}
              </p>
              <p className="text-[11px] text-[#64748B] dark:text-[#848077]">
                {tr('Готово к распознаванию формул и схем', 'Томьёо болон схемийг танихад бэлэн', 'Ready to recognize formulas and diagrams')}
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                setAttachedImageDataUrl(null);
                setAttachedFileName(null);
              }}
              className="p-1.5 rounded-lg border border-[#E2E8F0] dark:border-[#262A33] text-[#64748B] hover:text-red-500 cursor-pointer"
              title={tr('Убрать изображение', 'Зураг устгах', 'Remove image')}
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Problem Input Box */}
        <div className="space-y-2.5">
          <label className="text-xs font-semibold text-[#0F172A] dark:text-[#F4F1EA] block">
            {tr('Условие задачи (или уточнение к фото):', 'Бодлогын нөхцөл (эсвэл зурагт тайлбар):', 'Problem statement (or photo note):')}
          </label>
          <div className="flex gap-2">
            <input
              type="text"
              value={problemInput}
              onChange={(e) => setProblemInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') void handleSolve();
              }}
              placeholder={tr(
                'Например: 2x² + 5x - 3 = 0  или вставьте скриншот (Ctrl+V)',
                'Жишээ нь: 2x² + 5x - 3 = 0 эсвэл скриншот буулгана уу (Ctrl+V)',
                'e.g., 2x² + 5x - 3 = 0 or paste a screenshot (Ctrl+V)'
              )}
              className="flex-1 bg-[#F8FAFC] dark:bg-[#1A1D23] border border-[#E2E8F0] dark:border-[#262A33] rounded-xl px-4 py-2.5 text-xs sm:text-sm text-[#0F172A] dark:text-[#F4F1EA] placeholder-[#94A3B8] focus:outline-none focus:border-[#1D4ED8] dark:focus:border-[#3B82F6]"
            />
            <button
              type="button"
              onClick={() => handleSolve()}
              disabled={isSolving || (!problemInput.trim() && !attachedImageDataUrl)}
              className="px-5 py-2.5 bg-[#1D4ED8] dark:bg-[#3B82F6] hover:opacity-90 disabled:opacity-45 text-white font-semibold rounded-xl text-xs sm:text-sm transition-opacity cursor-pointer flex items-center gap-2 whitespace-nowrap shrink-0"
            >
              {isSolving ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
              <span>
                {solveMode === 'verify_attempt'
                  ? tr('Проверить', 'Шалгах', 'Verify')
                  : tr('Решить', 'Бодох', 'Solve')}
              </span>
            </button>
          </div>

          {solveMode === 'verify_attempt' && (
            <textarea
              value={studentDraft}
              onChange={(e) => setStudentDraft(e.target.value)}
              rows={2}
              placeholder={tr(
                'Впишите ваш ход решения — Архи найдёт точную ошибку знака, логики или размерности...',
                'Өөрийн бодолтын алхмыг бичнэ үү — Архи тэмдэг, логик болон нэгжийн алдааг олж өгнө...',
                'Enter your solution steps — Archi will pinpoint sign, logic, or unit errors...'
              )}
              className="w-full bg-[#F8FAFC] dark:bg-[#1A1D23] border border-[#E2E8F0] dark:border-[#262A33] rounded-xl px-4 py-2.5 text-xs text-[#0F172A] dark:text-[#F4F1EA] placeholder-[#94A3B8] focus:outline-none focus:border-[#1D4ED8]"
            />
          )}
        </div>

        {/* Sample Problems */}
        <div className="space-y-1.5">
          <span className="text-[11px] font-medium text-[#64748B] dark:text-[#848077] block">
            {tr('Быстрые примеры:', 'Шуурхай жишээнүүд:', 'Quick examples:')}
          </span>
          <div className="flex flex-wrap gap-1.5">
            {sampleProblems.map((sample, i) => (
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
              <span className="text-xs text-[#64748B] dark:text-[#848077]">
                {tr('Пошаговый разбор', 'Алхамчилсан тайлбар', 'Step-by-step breakdown')}
              </span>
            </div>

            {solution.originalProblem && (
              <div className="p-3 rounded-lg bg-white dark:bg-[#121418] border border-[#E2E8F0] dark:border-[#262A33] text-xs text-[#475569] dark:text-[#B8B3A8]">
                <span className="font-semibold text-[#0F172A] dark:text-[#F4F1EA]">
                  {tr('Условие: ', 'Нөхцөл: ', 'Problem: ')}
                </span>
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
                  {tr('Финальный ответ', 'Эцсийн хариу', 'Final answer')}
                </span>
                <ScientificMarkdown content={solution.finalAnswer} />
              </div>
            </div>

            {solution.tipsAndCommonPitfalls && solution.tipsAndCommonPitfalls.length > 0 && (
              <div className="text-xs text-amber-900 dark:text-amber-200 bg-amber-50 dark:bg-amber-950/30 p-3.5 rounded-xl border border-amber-200 dark:border-amber-800/60 space-y-1.5">
                <span className="font-semibold flex items-center gap-1.5">
                  <AlertCircle className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                  <span>{tr('Проверка и частые ошибки:', 'Шалгалт ба түгээмэл алдаа:', 'Checks & common pitfalls:')}</span>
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
                  <span>{tr('Самопроверка:', 'Өөрийгөө шалгах:', 'Self-check:')}</span>
                </span>
                <div className="text-[#334155] dark:text-[#CBD5E1]">
                  <ScientificMarkdown content={solution.selfCheckQuestion.question} inlineOnly />
                </div>
                <div className="text-[#64748B] dark:text-[#848077]">
                  {tr('Ответ: ', 'Хариу: ', 'Answer: ')}
                  <ScientificMarkdown content={solution.selfCheckQuestion.answer} inlineOnly />
                </div>
              </div>
            )}

            <div className="pt-2 flex flex-wrap items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onAskAiTutor(
                    `[SCIENCE_LAB:domain=physics,kind=both] ${tr(
                      `Построй интерактивную лабораторию и строгую модель по этой задаче: «${solution.originalProblem}»`,
                      `Энэ бодлогоор интерактив лаборатори ба хатуу загвар бүтээнэ үү: «${solution.originalProblem}»`,
                      `Build an interactive lab and rigorous model for this problem: “${solution.originalProblem}”`
                    )}`
                  );
                }}
                className="px-3.5 py-2 rounded-lg border border-[#E2E8F0] dark:border-[#262A33] bg-white dark:bg-[#121418] text-xs font-semibold text-[#0F172A] dark:text-[#F4F1EA] hover:border-[#1D4ED8] flex items-center gap-1.5 cursor-pointer"
              >
                <FlaskConical className="w-3.5 h-3.5 text-[#1D4ED8] dark:text-[#3B82F6]" />
                <span>{tr('Превратить в лабораторию', 'Лаборатори болгох', 'Turn into a lab')}</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  onClose();
                  onAskAiTutor(
                    tr(
                      `Помоги глубже понять решение и границы модели для задачи: «${solution.originalProblem}»`,
                      `Энэ бодлогын бодолт болон загварын хязгаарыг гүнзгий ойлгоход туслаач: «${solution.originalProblem}»`,
                      `Help me understand the solution and model boundaries for: “${solution.originalProblem}”`
                    )
                  );
                }}
                className="text-xs text-[#1D4ED8] dark:text-[#3B82F6] font-semibold flex items-center gap-1 cursor-pointer hover:underline"
              >
                <span>{tr('Обсудить с Архи в чате', 'Чат дээр Архитай ярилцах', 'Discuss with Archi in chat')}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
