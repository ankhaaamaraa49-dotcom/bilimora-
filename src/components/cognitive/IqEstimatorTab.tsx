import React, { useEffect, useMemo, useState } from 'react';
import {
  Brain,
  CheckCircle2,
  XCircle,
  ChevronLeft,
  ChevronRight,
  RotateCcw,
  Clock,
  Pause,
  Play,
  AlertCircle,
  Sparkles,
  History,
  Trash2,
} from 'lucide-react';
import {
  IQ_DOMAINS,
  IQ_HISTORY_STORAGE_KEY,
  IQ_QUESTIONS,
  loadIqHistory,
  saveIqResult,
  scoreIqTest,
  type IqTestResult,
  type MatrixCellSpec,
} from '../../data/iqTestData.ts';
import { useLanguage } from '../../i18n/LanguageContext.tsx';
import {
  IQ_DOMAINS_I18N,
  getLocalizedIqQuestion,
  getLocalizedIqTierLabel,
} from '../../i18n/cognitiveTranslations.ts';

interface IqEstimatorTabProps {
  onOpenAiTeacher: (presetPrompt?: string) => void;
}

const MatrixCellSvg: React.FC<{ cell: MatrixCellSpec; size?: number }> = ({ cell, size = 64 }) => {
  if (cell.kind === 'missing') {
    return (
      <svg width={size} height={size} viewBox="0 0 64 64" className="mx-auto">
        <rect
          x="4"
          y="4"
          width="56"
          height="56"
          rx="8"
          fill="none"
          stroke="currentColor"
          strokeDasharray="4 4"
          strokeWidth="2"
          className="text-[#1D4ED8] dark:text-[#60A5FA]"
        />
        <text
          x="32"
          y="40"
          textAnchor="middle"
          fontSize="24"
          fontWeight="700"
          fill="currentColor"
          className="text-[#1D4ED8] dark:text-[#60A5FA]"
        >
          ?
        </text>
      </svg>
    );
  }

  if (cell.kind === 'dots') {
    const n = cell.count || 1;
    const coords: Record<number, Array<[number, number]>> = {
      1: [[32, 32]],
      2: [[20, 32], [44, 32]],
      3: [[20, 42], [44, 42], [32, 20]],
      4: [[20, 20], [44, 20], [20, 44], [44, 44]],
      5: [[20, 20], [44, 20], [32, 32], [20, 44], [44, 44]],
      6: [[20, 18], [44, 18], [20, 32], [44, 32], [20, 46], [44, 46]],
    };
    const pts = coords[n] || coords[1];
    return (
      <svg width={size} height={size} viewBox="0 0 64 64" className="mx-auto">
        {pts.map(([cx, cy], idx) => (
          <circle
            key={idx}
            cx={cx}
            cy={cy}
            r="5.2"
            fill="currentColor"
            className="text-[#0F172A] dark:text-[#F4F1EA]"
          />
        ))}
      </svg>
    );
  }

  if (cell.kind === 'arrow') {
    return (
      <svg width={size} height={size} viewBox="0 0 64 64" className="mx-auto">
        <g transform={`rotate(${cell.angleDeg || 0} 32 32)`} className="text-[#0F172A] dark:text-[#F4F1EA]">
          <line x1="32" y1="50" x2="32" y2="16" stroke="currentColor" strokeWidth="4" strokeLinecap="round" />
          <polyline
            points="21,27 32,14 43,27"
            fill="none"
            stroke="currentColor"
            strokeWidth="4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle cx="32" cy="50" r="3.5" fill="#3B82F6" />
        </g>
      </svg>
    );
  }

  if (cell.kind === 'segments') {
    const segs = new Set(cell.segments || []);
    return (
      <svg width={size} height={size} viewBox="0 0 64 64" className="mx-auto">
        <rect
          x="14"
          y="14"
          width="36"
          height="36"
          fill="none"
          stroke="currentColor"
          strokeOpacity="0.14"
          strokeWidth="1.5"
        />
        {segs.has('top') && (
          <line x1="14" y1="14" x2="50" y2="14" stroke="#7C3AED" strokeWidth="4.5" strokeLinecap="round" />
        )}
        {segs.has('right') && (
          <line x1="50" y1="14" x2="50" y2="50" stroke="#7C3AED" strokeWidth="4.5" strokeLinecap="round" />
        )}
        {segs.has('bottom') && (
          <line x1="14" y1="50" x2="50" y2="50" stroke="#7C3AED" strokeWidth="4.5" strokeLinecap="round" />
        )}
        {segs.has('left') && (
          <line x1="14" y1="14" x2="14" y2="50" stroke="#7C3AED" strokeWidth="4.5" strokeLinecap="round" />
        )}
      </svg>
    );
  }

  // shape_fill
  const fillMode = cell.fill || 'empty';
  const fillId = `iq-half-${cell.shape}-${fillMode}`;
  const isFilled = fillMode === 'filled';
  const isHalf = fillMode === 'half';
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" className="mx-auto">
      <defs>
        <linearGradient id={fillId} x1="0" x2="1" y1="0" y2="0">
          <stop offset="50%" stopColor="#0D9488" />
          <stop offset="50%" stopColor="transparent" />
        </linearGradient>
      </defs>
      {cell.shape === 'circle' && (
        <circle
          cx="32"
          cy="32"
          r="18"
          fill={isFilled ? '#0D9488' : isHalf ? `url(#${fillId})` : 'none'}
          stroke="currentColor"
          strokeWidth="3"
          className="text-[#0F172A] dark:text-[#F4F1EA]"
        />
      )}
      {cell.shape === 'square' && (
        <rect
          x="15"
          y="15"
          width="34"
          height="34"
          rx="3"
          fill={isFilled ? '#0D9488' : isHalf ? `url(#${fillId})` : 'none'}
          stroke="currentColor"
          strokeWidth="3"
          className="text-[#0F172A] dark:text-[#F4F1EA]"
        />
      )}
      {cell.shape === 'triangle' && (
        <polygon
          points="32,14 50,48 14,48"
          fill={isFilled ? '#0D9488' : isHalf ? `url(#${fillId})` : 'none'}
          stroke="currentColor"
          strokeWidth="3"
          strokeLinejoin="round"
          className="text-[#0F172A] dark:text-[#F4F1EA]"
        />
      )}
    </svg>
  );
};

const BellCurveSvg: React.FC<{ iq: number }> = ({ iq }) => {
  const width = 460;
  const height = 165;
  const padX = 28;
  const baseY = 132;
  const minIq = 55;
  const maxIq = 145;
  const toX = (val: number) => padX + ((val - minIq) / (maxIq - minIq)) * (width - padX * 2);
  const toY = (val: number) => {
    const z = (val - 100) / 15;
    return baseY - Math.exp(-0.5 * z * z) * 96;
  };

  const fullPts: string[] = [];
  const shadedPts: string[] = [`${toX(minIq)},${baseY}`];
  for (let v = minIq; v <= maxIq; v += 1.5) {
    const px = toX(v);
    const py = toY(v);
    fullPts.push(`${px.toFixed(1)},${py.toFixed(1)}`);
    if (v <= iq) {
      shadedPts.push(`${px.toFixed(1)},${py.toFixed(1)}`);
    }
  }
  const markerX = toX(Math.max(minIq, Math.min(maxIq, iq)));
  const markerY = toY(Math.max(minIq, Math.min(maxIq, iq)));
  shadedPts.push(`${markerX.toFixed(1)},${markerY.toFixed(1)}`);
  shadedPts.push(`${markerX.toFixed(1)},${baseY}`);

  return (
    <svg viewBox={`0 0 ${width} ${height}`} className="w-full max-w-lg mx-auto h-auto">
      <polygon points={shadedPts.join(' ')} fill="#3B82F6" fillOpacity="0.18" />
      <polyline
        points={fullPts.join(' ')}
        fill="none"
        stroke="currentColor"
        strokeWidth="2.2"
        className="text-[#475569] dark:text-[#94A3B8]"
      />
      <line
        x1={padX}
        y1={baseY}
        x2={width - padX}
        y2={baseY}
        stroke="currentColor"
        strokeWidth="1.2"
        className="text-[#CBD5E1] dark:text-[#334155]"
      />
      {[70, 85, 100, 115, 130, 145].map((tick) => (
        <g key={tick}>
          <line
            x1={toX(tick)}
            y1={baseY}
            x2={toX(tick)}
            y2={baseY + 5}
            stroke="currentColor"
            strokeWidth="1"
            className="text-[#94A3B8]"
          />
          <text
            x={toX(tick)}
            y={baseY + 19}
            textAnchor="middle"
            fontSize="11"
            className="fill-[#64748B] dark:fill-[#94A3B8] font-mono"
          >
            {tick}
          </text>
        </g>
      ))}
      <line
        x1={markerX}
        y1={20}
        x2={markerX}
        y2={baseY}
        stroke="#2563EB"
        strokeWidth="2"
        strokeDasharray="4 3"
      />
      <circle cx={markerX} cy={markerY} r="5" fill="#2563EB" />
      <rect x={Math.max(8, Math.min(width - 78, markerX - 35))} y="2" width="70" height="20" rx="5" fill="#1D4ED8" />
      <text
        x={Math.max(43, Math.min(width - 43, markerX))}
        y="16"
        textAnchor="middle"
        fontSize="11"
        fontWeight="700"
        fill="#FFFFFF"
        className="font-mono"
      >
        IQ ≈ {iq}
      </text>
    </svg>
  );
};

function formatTime(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export const IqEstimatorTab: React.FC<IqEstimatorTabProps> = ({ onOpenAiTeacher }) => {
  const { lang, tr } = useLanguage();
  const [phase, setPhase] = useState<'intro' | 'testing' | 'result'>('intro');
  const [currentIdx, setCurrentIdx] = useState(0);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [paused, setPaused] = useState(false);
  const [latestResult, setLatestResult] = useState<IqTestResult | null>(null);
  const [history, setHistory] = useState<IqTestResult[]>(() => loadIqHistory());
  const [showReview, setShowReview] = useState(false);

  const dateLocale = lang === 'mn' ? 'mn-MN' : lang === 'en' ? 'en-US' : 'ru-RU';
  const currentQuestion = IQ_QUESTIONS[currentIdx];
  const currentLoc = currentQuestion ? getLocalizedIqQuestion(currentQuestion, lang) : null;
  const answeredCount = useMemo(
    () => Object.keys(answers).filter((k) => answers[k] !== undefined).length,
    [answers]
  );

  useEffect(() => {
    if (phase !== 'testing' || paused) return;
    const timer = window.setInterval(() => {
      setElapsedSeconds((s) => s + 1);
    }, 1000);
    return () => window.clearInterval(timer);
  }, [phase, paused]);

  // Keyboard shortcuts (1-4 to pick option, Enter to go next)
  useEffect(() => {
    if (phase !== 'testing' || !currentQuestion) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (['INPUT', 'TEXTAREA', 'SELECT'].includes((e.target as HTMLElement)?.tagName || '')) return;
      if (['1', '2', '3', '4'].includes(e.key)) {
        const idx = parseInt(e.key, 10) - 1;
        setAnswers((prev) => ({ ...prev, [currentQuestion.id]: idx }));
      } else if (e.key === 'ArrowRight' && currentIdx < IQ_QUESTIONS.length - 1) {
        setCurrentIdx((i) => i + 1);
      } else if (e.key === 'ArrowLeft' && currentIdx > 0) {
        setCurrentIdx((i) => i - 1);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [phase, currentQuestion, currentIdx]);

  const handleStart = () => {
    setAnswers({});
    setCurrentIdx(0);
    setElapsedSeconds(0);
    setPaused(false);
    setLatestResult(null);
    setShowReview(false);
    setPhase('testing');
  };

  const handleFinish = () => {
    const res = scoreIqTest(answers, elapsedSeconds);
    setLatestResult(res);
    setHistory(saveIqResult(res));
    setPhase('result');
  };

  const handleClearHistory = () => {
    try {
      window.localStorage.removeItem(IQ_HISTORY_STORAGE_KEY);
    } catch {
      // ignore
    }
    setHistory([]);
  };

  if (phase === 'intro') {
    return (
      <div className="space-y-6 animate-fadeIn">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-8 p-6 sm:p-8 rounded-2xl border border-[#E2E8F0] dark:border-[#262A33] bg-[#F8FAFC] dark:bg-[#121418] space-y-5">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-[#1D4ED8]/10 text-[#1D4ED8] dark:text-[#60A5FA] flex items-center justify-center shrink-0">
                <Brain className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-serif text-2xl font-bold text-[#0F172A] dark:text-[#F4F1EA]">
                  {tr(
                    'Ориентировочный тест оценки IQ',
                    'Ойролцоо IQ түвшин тогтоох тест',
                    'Orientational IQ Assessment Test'
                  )}
                </h3>
                <p className="mt-1 text-sm text-[#475569] dark:text-[#B8B3A8]">
                  {tr(
                    '18 заданий возрастающей сложности по 4 областям мышления с нормальным распределением (M = 100, SD = 15) и подробным разбором каждого ответа.',
                    'Сэтгэлгээний 4 чиглэлээр өсөх хүндрэлтэй 18 даалгавар, хэвийн тархалт (M = 100, SD = 15) ба хариулт бүрийн дэлгэрэнгүй тайлбартай.',
                    '18 progressively harder items across 4 reasoning domains calibrated to a normal distribution (M = 100, SD = 15) with step-by-step explanations.'
                  )}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
              {Object.values(IQ_DOMAINS).map((dom) => {
                const count = IQ_QUESTIONS.filter((q) => q.domain === dom.id).length;
                return (
                  <div
                    key={dom.id}
                    className="p-3.5 rounded-xl border border-[#E2E8F0] dark:border-[#262A33] bg-white dark:bg-[#0D1016]"
                  >
                    <div className={`font-semibold ${dom.colorClass}`}>
                      {IQ_DOMAINS_I18N[dom.id][lang].shortLabel}
                    </div>
                    <div className="mt-1 font-mono text-lg font-bold text-[#0F172A] dark:text-[#F4F1EA] tabular-nums">
                      {count}
                    </div>
                    <div className="text-[11px] text-[#64748B] dark:text-[#848077]">
                      {tr('заданий', 'даалгавар', 'items')}
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="p-3.5 rounded-xl border border-amber-500/30 bg-amber-500/5 text-xs text-amber-800 dark:text-amber-300 flex items-start gap-2.5">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <p className="leading-relaxed">
                {tr(
                  'Это учебная тренировка навыков распознавания закономерностей (ориентировочный разброс ±6, потолок 142), а не фиксированная оценка интеллекта или ценности человека. Результат показывает текущую практику и не заменяет клиническую диагностику.',
                  'Энэ нь зүй тогтол таних дадлагын үнэлгээ (±6 зөрүү, дээд хязгаар 142) бөгөөд хүний оюуны тогтмол хэмжүүр эсвэл үнэ цэнийн шалгуур биш юм. Одоогийн дадлагын явцыг л харуулна.',
                  'This is a pattern-reasoning practice check (educational spread ±6, ceiling 142), not a fixed intelligence label or measure of human worth. It reflects current practice and does not replace standardized psychometric testing.'
                )}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="button"
                onClick={handleStart}
                className="px-6 py-3 rounded-xl bg-[#1D4ED8] hover:bg-[#1E40AF] text-white text-sm font-semibold flex items-center gap-2 cursor-pointer transition-colors"
              >
                <Play className="w-4 h-4" />
                <span>
                  {tr(
                    'Начать тест (18 вопросов)',
                    'Тест эхлүүлэх (18 асуулт)',
                    'Start Test (18 Questions)'
                  )}
                </span>
              </button>
              <span className="text-xs text-[#64748B] dark:text-[#848077] font-mono">
                {tr(
                  'Рекомендуемое время: 10–15 мин · Клавиши 1–4',
                  'Зөвлөмж хугацаа: 10–15 мин · 1–4 товч',
                  'Recommended time: 10–15 min · Keys 1–4'
                )}
              </span>
            </div>
          </div>

          <div className="lg:col-span-4 p-6 rounded-2xl border border-[#E2E8F0] dark:border-[#262A33] bg-white dark:bg-[#121418] space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-sm font-semibold text-[#0F172A] dark:text-[#F4F1EA]">
                <History className="w-4 h-4 text-[#64748B]" />
                <span>{tr('История попыток', 'Оролдлогын түүх', 'Attempt History')}</span>
              </div>
              {history.length > 0 && (
                <button
                  type="button"
                  onClick={handleClearHistory}
                  className="text-xs text-[#64748B] hover:text-red-500 flex items-center gap-1 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            {history.length === 0 ? (
              <p className="text-xs text-[#64748B] dark:text-[#848077] leading-relaxed">
                {tr(
                  'Пока нет сохранённых результатов. После прохождения ваша оценка и прогресс сохранятся локально в браузере.',
                  'Одоогоор хадгалсан үр дүн алга. Тест өгсний дараа үнэлгээ болон ахиц хөтөч дээр хадгалагдана.',
                  'No saved results yet. After completing the test, your estimate and progress will be stored locally in your browser.'
                )}
              </p>
            ) : (
              <div className="space-y-2.5 max-h-64 overflow-y-auto pr-1">
                {history.map((item, idx) => (
                  <div
                    key={item.timestamp + idx}
                    className="p-3 rounded-lg border border-[#E2E8F0] dark:border-[#262A33] bg-[#F8FAFC] dark:bg-[#0D1016] flex items-center justify-between text-xs"
                  >
                    <div>
                      <div className="font-mono font-bold text-sm text-[#1D4ED8] dark:text-[#60A5FA] tabular-nums">
                        IQ ≈ {item.iqEstimate}{' '}
                        <span className="text-[11px] font-normal text-[#64748B]">
                          ({item.rangeLow}–{item.rangeHigh})
                        </span>
                      </div>
                      <div className="text-[11px] text-[#64748B] dark:text-[#848077]">
                        {item.correctCount}/{item.totalCount} · {formatTime(item.elapsedSeconds)} · {item.percentile}%
                      </div>
                    </div>
                    <div className="text-[10px] font-mono text-[#64748B]">
                      {new Date(item.timestamp).toLocaleDateString(dateLocale)}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  if (phase === 'testing' && currentQuestion && currentLoc) {
    const domMeta = IQ_DOMAINS[currentQuestion.domain];
    const domLoc = IQ_DOMAINS_I18N[currentQuestion.domain][lang];
    const selectedOpt = answers[currentQuestion.id];
    const pct = Math.round((answeredCount / IQ_QUESTIONS.length) * 100);

    return (
      <div className="space-y-5 animate-fadeIn">
        {/* Top bar */}
        <div className="p-4 rounded-xl border border-[#E2E8F0] dark:border-[#262A33] bg-white dark:bg-[#121418] flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="font-mono text-sm font-bold text-[#0F172A] dark:text-[#F4F1EA] tabular-nums">
              {currentIdx + 1} / {IQ_QUESTIONS.length}
            </span>
            <span className={`text-xs font-semibold ${domMeta.colorClass}`}>{domLoc.label}</span>
            <span className="text-[11px] font-mono text-[#64748B] dark:text-[#848077]">
              {tr('Сложность', 'Хүндрэл', 'Difficulty')} {currentQuestion.difficulty}/4
            </span>
          </div>

          <div className="flex items-center gap-2.5">
            <div className="flex items-center gap-1.5 font-mono text-xs text-[#475569] dark:text-[#CBD5E1] tabular-nums">
              <Clock className="w-3.5 h-3.5" />
              <span>{formatTime(elapsedSeconds)}</span>
            </div>
            <button
              type="button"
              onClick={() => setPaused((p) => !p)}
              className="px-2.5 py-1 rounded-md border border-[#E2E8F0] dark:border-[#262A33] text-xs text-[#475569] dark:text-[#CBD5E1] cursor-pointer flex items-center gap-1"
            >
              {paused ? <Play className="w-3 h-3" /> : <Pause className="w-3 h-3" />}
              <span>
                {paused
                  ? tr('Продолжить', 'Үргэлжлүүлэх', 'Resume')
                  : tr('Пауза', 'Түр зогсоох', 'Pause')}
              </span>
            </button>
          </div>
        </div>

        <div className="h-1.5 rounded-full bg-[#E2E8F0] dark:bg-[#1E222B] overflow-hidden">
          <div
            className="h-full bg-[#1D4ED8] dark:bg-[#3B82F6] transition-all duration-300"
            style={{ width: `${pct}%` }}
          />
        </div>

        {/* Question card */}
        <div className="p-6 sm:p-8 rounded-2xl border border-[#CBD5E1] dark:border-[#262A33] bg-white dark:bg-[#121418] space-y-6">
          <p className="text-base sm:text-lg font-medium text-[#0F172A] dark:text-[#F4F1EA] whitespace-pre-line leading-relaxed">
            {currentLoc.prompt}
          </p>

          {/* Optional Raven-style 3x3 SVG matrix */}
          {currentQuestion.matrix && (
            <div className="max-w-xs mx-auto p-3 rounded-xl border border-[#CBD5E1] dark:border-[#2E3440] bg-[#F8FAFC] dark:bg-[#0D1016] grid grid-cols-3 gap-2">
              {currentQuestion.matrix.flatMap((row, rIdx) =>
                row.map((cell, cIdx) => (
                  <div
                    key={`${rIdx}-${cIdx}`}
                    className="aspect-square rounded-lg border border-[#E2E8F0] dark:border-[#262A33] bg-white dark:bg-[#161B24] flex items-center justify-center p-1"
                  >
                    <MatrixCellSvg cell={cell} size={62} />
                  </div>
                ))
              )}
            </div>
          )}

          {/* Options */}
          <div className={`grid gap-3 ${currentQuestion.optionCells ? 'grid-cols-2 sm:grid-cols-4' : 'grid-cols-1 sm:grid-cols-2'}`}>
            {currentLoc.options.map((opt, idx) => {
              const isSelected = selectedOpt === idx;
              return (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setAnswers((prev) => ({ ...prev, [currentQuestion.id]: idx }))}
                  className={`p-4 rounded-xl border text-left transition-all cursor-pointer flex items-center gap-3 ${
                    isSelected
                      ? 'border-[#1D4ED8] bg-[#1D4ED8]/10 text-[#0F172A] dark:text-[#F4F1EA] ring-2 ring-[#1D4ED8]/25'
                      : 'border-[#E2E8F0] dark:border-[#262A33] bg-[#F8FAFC] dark:bg-[#0D1016] text-[#334155] dark:text-[#CBD5E1] hover:border-[#94A3B8]'
                  } ${currentQuestion.optionCells ? 'flex-col justify-center text-center' : ''}`}
                >
                  {currentQuestion.optionCells?.[idx] && (
                    <div className="p-1.5 rounded-lg bg-white dark:bg-[#161B24] border border-[#E2E8F0] dark:border-[#262A33]">
                      <MatrixCellSvg cell={currentQuestion.optionCells[idx]} size={56} />
                    </div>
                  )}
                  <div className="flex items-center gap-2.5">
                    <span
                      className={`w-6 h-6 rounded-md font-mono text-xs font-bold flex items-center justify-center shrink-0 ${
                        isSelected
                          ? 'bg-[#1D4ED8] text-white'
                          : 'bg-[#E2E8F0] dark:bg-[#262A33] text-[#475569] dark:text-[#CBD5E1]'
                      }`}
                    >
                      {idx + 1}
                    </span>
                    <span className="text-sm leading-snug">{opt}</span>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Navigation */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[#E2E8F0] dark:border-[#262A33]">
            <button
              type="button"
              disabled={currentIdx === 0}
              onClick={() => setCurrentIdx((i) => Math.max(0, i - 1))}
              className="px-4 py-2 rounded-lg border border-[#E2E8F0] dark:border-[#262A33] text-xs font-medium text-[#475569] dark:text-[#CBD5E1] disabled:opacity-40 cursor-pointer flex items-center gap-1"
            >
              <ChevronLeft className="w-4 h-4" />
              <span>{tr('Назад', 'Өмнөх', 'Back')}</span>
            </button>

            <div className="flex items-center gap-2">
              {currentIdx < IQ_QUESTIONS.length - 1 ? (
                <button
                  type="button"
                  onClick={() => setCurrentIdx((i) => Math.min(IQ_QUESTIONS.length - 1, i + 1))}
                  className="px-5 py-2 rounded-lg bg-[#1D4ED8] hover:bg-[#1E40AF] text-white text-xs font-semibold cursor-pointer flex items-center gap-1"
                >
                  <span>{tr('Далее', 'Дараах', 'Next')}</span>
                  <ChevronRight className="w-4 h-4" />
                </button>
              ) : null}

              <button
                type="button"
                onClick={handleFinish}
                className={`px-5 py-2 rounded-lg text-xs font-semibold cursor-pointer ${
                  currentIdx === IQ_QUESTIONS.length - 1 || answeredCount === IQ_QUESTIONS.length
                    ? 'bg-emerald-600 hover:bg-emerald-500 text-white'
                    : 'border border-emerald-500/40 text-emerald-700 dark:text-emerald-400 hover:bg-emerald-500/10'
                }`}
              >
                {tr('Завершить и оценить', 'Дуусгаж үнэлэх', 'Finish & Score')} ({answeredCount}/{IQ_QUESTIONS.length})
              </button>
            </div>
          </div>
        </div>

        {/* Question Jump Strip */}
        <div className="flex flex-wrap gap-1.5">
          {IQ_QUESTIONS.map((q, idx) => {
            const done = answers[q.id] !== undefined;
            const active = idx === currentIdx;
            return (
              <button
                key={q.id}
                type="button"
                onClick={() => setCurrentIdx(idx)}
                className={`w-8 h-8 rounded-md font-mono text-xs font-semibold border cursor-pointer transition-colors ${
                  active
                    ? 'bg-[#1D4ED8] border-[#1D4ED8] text-white'
                    : done
                    ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-700 dark:text-emerald-300'
                    : 'bg-white dark:bg-[#121418] border-[#E2E8F0] dark:border-[#262A33] text-[#64748B]'
                }`}
              >
                {idx + 1}
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  // ---- RESULT PHASE ----
  if (!latestResult) return null;
  const weakestMeta = IQ_DOMAINS_I18N[latestResult.weakestDomain][lang];
  const localizedTierLabel = getLocalizedIqTierLabel(latestResult.iqEstimate, lang);

  return (
    <div className="space-y-6 animate-fadeIn">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 p-6 sm:p-8 rounded-2xl border border-[#CBD5E1] dark:border-[#262A33] bg-white dark:bg-[#121418] space-y-5">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <div className="text-xs font-mono text-[#64748B] dark:text-[#848077]">
                {tr(
                  'Ориентировочный результат · M = 100, SD = 15',
                  'Ойролцоо үр дүн · M = 100, SD = 15',
                  'Estimated Result · M = 100, SD = 15'
                )}
              </div>
              <div className="mt-1 flex items-baseline gap-3">
                <span className="font-mono text-5xl font-bold text-[#1D4ED8] dark:text-[#60A5FA] tabular-nums">
                  {latestResult.iqEstimate}
                </span>
                <span className="text-sm font-mono text-[#64748B] dark:text-[#94A3B8]">
                  {tr('интервал', 'завсар', 'range')} {latestResult.rangeLow}–{latestResult.rangeHigh}
                </span>
              </div>
              <div className="mt-1 text-sm font-semibold text-[#0F172A] dark:text-[#F4F1EA]">
                {localizedTierLabel}
              </div>
            </div>

            <div className="grid grid-cols-3 gap-3 text-center text-xs">
              <div className="px-3 py-2.5 rounded-xl bg-[#F8FAFC] dark:bg-[#0D1016] border border-[#E2E8F0] dark:border-[#262A33]">
                <div className="font-mono text-base font-bold text-[#0F172A] dark:text-[#F4F1EA] tabular-nums">
                  {latestResult.percentile}%
                </div>
                <div className="text-[10px] text-[#64748B]">{tr('перцентиль', 'перцентиль', 'percentile')}</div>
              </div>
              <div className="px-3 py-2.5 rounded-xl bg-[#F8FAFC] dark:bg-[#0D1016] border border-[#E2E8F0] dark:border-[#262A33]">
                <div className="font-mono text-base font-bold text-[#0F172A] dark:text-[#F4F1EA] tabular-nums">
                  {latestResult.correctCount}/{latestResult.totalCount}
                </div>
                <div className="text-[10px] text-[#64748B]">{tr('верно', 'зөв', 'correct')}</div>
              </div>
              <div className="px-3 py-2.5 rounded-xl bg-[#F8FAFC] dark:bg-[#0D1016] border border-[#E2E8F0] dark:border-[#262A33]">
                <div className="font-mono text-base font-bold text-[#0F172A] dark:text-[#F4F1EA] tabular-nums">
                  {formatTime(latestResult.elapsedSeconds)}
                </div>
                <div className="text-[10px] text-[#64748B]">{tr('время', 'хугацаа', 'time')}</div>
              </div>
            </div>
          </div>

          <BellCurveSvg iq={latestResult.iqEstimate} />

          <p className="text-xs text-[#64748B] dark:text-[#94A3B8] leading-relaxed">
            {tr('Взвешенный балл сложности:', 'Хүндрэлээр жигнэсэн оноо:', 'Difficulty-weighted score:')}{' '}
            <strong className="font-mono text-[#0F172A] dark:text-[#F4F1EA]">{latestResult.weightedScorePct}%</strong>.{' '}
            {tr(
              'Результат является ориентировочной самооценкой и не заменяет профессиональное стандартизированное тестирование (например, WAIS или официальные матрицы Равена).',
              'Энэ үр дүн нь ойролцоо өөрийн үнэлгээ бөгөөд мэргэжлийн стандартчилагдсан тестийг (жишээ нь, WAIS эсвэл Равены албан ёсны матриц) орлохгүй.',
              'This result is an educational self-estimate and does not replace professional standardized testing (e.g., WAIS or official Raven matrices).'
            )}
          </p>
        </div>

        <div className="lg:col-span-5 p-6 rounded-2xl border border-[#CBD5E1] dark:border-[#262A33] bg-white dark:bg-[#121418] flex flex-col justify-between gap-5">
          <div className="space-y-4">
            <h4 className="font-serif text-lg font-bold text-[#0F172A] dark:text-[#F4F1EA]">
              {tr('Профиль по 4 областям', '4 чиглэлийн профайл', 'Profile Across 4 Domains')}
            </h4>
            <div className="space-y-3.5">
              {latestResult.domainScores.map((ds) => {
                const dm = IQ_DOMAINS[ds.domain];
                const dmLabel = IQ_DOMAINS_I18N[ds.domain][lang].label;
                return (
                  <div key={ds.domain} className="space-y-1">
                    <div className="flex justify-between text-xs">
                      <span className="font-medium text-[#334155] dark:text-[#CBD5E1]">{dmLabel}</span>
                      <span className="font-mono text-[#0F172A] dark:text-[#F4F1EA] tabular-nums">
                        {ds.correct}/{ds.total} ({ds.percent}%)
                      </span>
                    </div>
                    <div className="h-2 rounded-full bg-[#E2E8F0] dark:bg-[#1E222B] overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all duration-500"
                        style={{ width: `${ds.percent}%`, backgroundColor: dm.barHex }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="space-y-2.5 pt-3 border-t border-[#E2E8F0] dark:border-[#262A33]">
            <button
              type="button"
              onClick={() =>
                onOpenAiTeacher(
                  tr(
                    `Я прошёл ориентировочный тест IQ в Bilimora (оценка ≈ ${latestResult.iqEstimate}, верно ${latestResult.correctCount}/${latestResult.totalCount}). Самая слабая область: «${weakestMeta.label}». Дай мне 2 сильных тренировочных задания по этой теме без готовых ответов.`,
                    `Би Bilimora дээр ойролцоо IQ тест өглөө (үнэлгээ ≈ ${latestResult.iqEstimate}, зөв ${latestResult.correctCount}/${latestResult.totalCount}). Хамгийн сул чиглэл: «${weakestMeta.label}». Энэ сэдвээр бэлэн хариугүй 2 сайн дасгал өгөөч.`,
                    `I completed the orientational IQ test on Bilimora (estimate ≈ ${latestResult.iqEstimate}, correct ${latestResult.correctCount}/${latestResult.totalCount}). Weakest area: "${weakestMeta.label}". Give me 2 challenging practice tasks on this topic without revealing answers.`
                  )
                )
              }
              className="w-full py-2.5 px-4 rounded-xl bg-[#1D4ED8] hover:bg-[#1E40AF] text-white text-xs font-semibold flex items-center justify-center gap-2 cursor-pointer"
            >
              <Sparkles className="w-4 h-4" />
              <span>
                {tr(
                  `Тренировать «${weakestMeta.shortLabel}» с Архи`,
                  `«${weakestMeta.shortLabel}» чиглэлийг Архитай давтах`,
                  `Train "${weakestMeta.shortLabel}" with Archi`
                )}
              </span>
            </button>

            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setShowReview((v) => !v)}
                className="flex-1 py-2 rounded-xl border border-[#CBD5E1] dark:border-[#2E3440] text-xs font-semibold text-[#0F172A] dark:text-[#F4F1EA] cursor-pointer"
              >
                {showReview
                  ? tr('Скрыть разбор', 'Тайлбар нуух', 'Hide Review')
                  : tr('Разобрать ответы', 'Хариулт задлах', 'Review Answers')}
              </button>
              <button
                type="button"
                onClick={handleStart}
                className="px-4 py-2 rounded-xl border border-[#CBD5E1] dark:border-[#2E3440] text-xs font-semibold text-[#475569] dark:text-[#CBD5E1] cursor-pointer flex items-center gap-1"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>{tr('Заново', 'Дахин эхлэх', 'Retake')}</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Step-by-step review */}
      {showReview && (
        <div className="space-y-3">
          {IQ_QUESTIONS.map((q, idx) => {
            const qLoc = getLocalizedIqQuestion(q, lang);
            const picked = answers[q.id];
            const ok = picked === q.correctIndex;
            return (
              <div
                key={q.id}
                className={`p-4 rounded-xl border text-xs space-y-2 ${
                  ok
                    ? 'border-emerald-500/30 bg-emerald-500/5'
                    : 'border-red-500/30 bg-red-500/5'
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="font-semibold text-[#0F172A] dark:text-[#F4F1EA]">
                    {idx + 1}. {qLoc.prompt.split('\n')[0]}
                  </div>
                  {ok ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                  ) : (
                    <XCircle className="w-4 h-4 text-red-500 shrink-0" />
                  )}
                </div>
                <div className="text-[#475569] dark:text-[#CBD5E1]">
                  {tr('Ваш ответ:', 'Таны хариулт:', 'Your answer:')}{' '}
                  <strong>
                    {picked !== undefined ? qLoc.options[picked] : tr('пропущен', 'алгассан', 'skipped')}
                  </strong>
                  {!ok && (
                    <>
                      {' · '}
                      {tr('Верный ответ:', 'Зөв хариулт:', 'Correct answer:')}{' '}
                      <strong className="text-emerald-700 dark:text-emerald-400">
                        {qLoc.options[q.correctIndex]}
                      </strong>
                    </>
                  )}
                </div>
                <p className="text-[#475569] dark:text-[#94A3B8] leading-relaxed">{qLoc.explanation}</p>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
