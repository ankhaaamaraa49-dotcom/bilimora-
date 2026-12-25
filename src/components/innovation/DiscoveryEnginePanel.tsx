import React, { useMemo, useState } from 'react';
import { ArrowRight, CheckCircle2, RotateCcw, AlertTriangle, FlaskConical, MessageSquare, Trash2 } from 'lucide-react';
import { DISCOVERY_LAWS } from '../../data/innovationData.ts';
import { useLanguage } from '../../i18n/LanguageContext.tsx';

interface DiscoveryEnginePanelProps {
  discoveredIds?: string[];
  onLawDiscovered?: (lawId: string) => void;
  onSendToCouncil?: (hypothesis: string) => void;
}

interface ExtraTrial {
  x: number;
  noise: number;
}

export const DiscoveryEnginePanel: React.FC<DiscoveryEnginePanelProps> = ({
  discoveredIds = [],
  onLawDiscovered,
  onSendToCouncil,
}) => {
  const { lang, tr } = useLanguage();
  const [lawIndex, setLawIndex] = useState(0);
  const [stage, setStage] = useState<1 | 2 | 3 | 4 | 5>(1);
  const [selectedHypId, setSelectedHypId] = useState<string>('');
  const [studentHypothesis, setStudentHypothesis] = useState('');
  const [paramK, setParamK] = useState(DISCOVERY_LAWS[0].defaultK);
  const [showResiduals, setShowResiduals] = useState(true);
  const [extraTrials, setExtraTrials] = useState<ExtraTrial[]>([]);

  const law = DISCOVERY_LAWS[lawIndex];
  const selectedHyp = law.hypothesisOptions.find((h) => h.id === selectedHypId) || null;
  const isCurrentDiscovered = discoveredIds.includes(law.id);

  const selectLaw = (idx: number) => {
    setLawIndex(idx);
    setStage(1);
    setSelectedHypId('');
    setStudentHypothesis('');
    setParamK(DISCOVERY_LAWS[idx].defaultK);
    setExtraTrials([]);
  };

  const handleCollectTrial = () => {
    const minX = Math.min(...law.xValues);
    const maxX = Math.max(...law.xValues);
    const rawX = minX + Math.random() * (maxX - minX);
    const x = Number(rawX.toFixed(1));
    const noise = 0.96 + Math.random() * 0.08; // ±4% realistic lab sensor jitter
    setExtraTrials((prev) => [...prev.slice(-14), { x, noise }]);
  };

  // Compute real data points vs student's model curve
  const series = useMemo(() => {
    const baseMeasured = law.xValues.map((x, idx) => {
      const noise = idx % 2 === 0 ? 1.018 : 0.984;
      return { x, y: Number((law.trueY(x, paramK) * noise).toFixed(2)), extra: false };
    });
    const extraMeasured = extraTrials.map((t) => ({
      x: t.x,
      y: Number((law.trueY(t.x, paramK) * t.noise).toFixed(2)),
      extra: true,
    }));
    const measured = [...baseMeasured, ...extraMeasured].sort((a, b) => a.x - b.x);

    const maxX = Math.max(...law.xValues);
    const minX = Math.min(...law.xValues);
    const curveSamples = 40;
    const modelCurve = selectedHyp
      ? Array.from({ length: curveSamples + 1 }, (_, i) => {
          const x = minX + ((maxX - minX) * i) / curveSamples;
          return { x, y: Number(selectedHyp.evalFn(x, paramK).toFixed(2)) };
        })
      : [];

    const residuals = selectedHyp
      ? measured.map((p) => {
          const pred = Number(selectedHyp.evalFn(p.x, paramK).toFixed(2));
          return { x: p.x, y: p.y, pred, diff: p.y - pred };
        })
      : [];

    const maxY = Math.max(
      1,
      ...measured.map((p) => p.y),
      ...modelCurve.map((p) => p.y)
    );

    let rmse = 0;
    let r2 = 0;
    if (residuals.length > 0) {
      const sqErr = residuals.reduce((acc, r) => acc + r.diff * r.diff, 0);
      rmse = Math.sqrt(sqErr / residuals.length);
      const meanY = residuals.reduce((acc, r) => acc + r.y, 0) / residuals.length;
      const ssTot = residuals.reduce((acc, r) => acc + Math.pow(r.y - meanY, 2), 0);
      r2 = ssTot > 1e-6 ? 1 - sqErr / ssTot : 1;
    }

    return { measured, modelCurve, residuals, maxX, maxY, rmse, r2 };
  }, [law, paramK, selectedHyp, extraTrials]);

  // SVG plot geometry
  const W = 520;
  const H = 270;
  const padL = 50;
  const padR = 20;
  const padT = 18;
  const padB = 36;
  const plotW = W - padL - padR;
  const plotH = H - padT - padB;
  const sx = (x: number) => padL + (x / series.maxX) * plotW;
  const sy = (y: number) => padT + plotH - (y / (series.maxY * 1.12)) * plotH;

  const modelPath = series.modelCurve
    .map((p, i) => `${i === 0 ? 'M' : 'L'} ${sx(p.x).toFixed(1)} ${sy(p.y).toFixed(1)}`)
    .join(' ');

  const stageNames = [
    tr('1. Наблюдение', '1. Ажиглалт', '1. Observation'),
    tr('2. Гипотеза', '2. Таамаглал', '2. Hypothesis'),
    tr('3. Модель', '3. Загвар', '3. Math Model'),
    tr('4. Проверка', '4. Туршилт', '4. Test'),
    tr('5. Сравнение', '5. Харьцуулалт', '5. Compare'),
  ];

  const fitQuality =
    selectedHyp && series.rmse / Math.max(0.5, series.maxY) < 0.06 ? 'good' : 'off';

  const handleGoCompare = () => {
    setStage(5);
    if (fitQuality === 'good' && onLawDiscovered) {
      onLawDiscovered(law.id);
    }
  };

  const councilPrompt = () => {
    const hypText =
      studentHypothesis.trim() ||
      (selectedHyp ? `${law.title[lang]}: ${selectedHyp.formulaHint}` : law.observation[lang]);
    onSendToCouncil?.(
      tr(
        `Проверьте мою гипотезу по закону «${law.title.ru}»: ${hypText} (R² = ${series.r2.toFixed(3)}, RMSE = ${series.rmse.toFixed(2)} ${law.yUnit}).`,
        `«${law.title.mn}» хуулийн талаарх миний таамаглалыг шалгана уу: ${hypText} (R² = ${series.r2.toFixed(3)}, RMSE = ${series.rmse.toFixed(2)} ${law.yUnit}).`,
        `Critique my hypothesis for "${law.title.en}": ${hypText} (R² = ${series.r2.toFixed(3)}, RMSE = ${series.rmse.toFixed(2)} ${law.yUnit}).`
      )
    );
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-5 border-b border-[#E2E8F0] dark:border-[#262A33]">
        <div>
          <p className="text-xs font-mono text-[#64748B] dark:text-[#848077] mb-1">
            {tr('Приоритет 02 · Открывай законы самостоятельно', 'Эрэмбэ 02 · Хуулийг өөрөө нээх', 'Priority 02 · Rediscover scientific laws yourself')}
          </p>
          <h3 className="font-serif text-2xl font-bold text-[#0F172A] dark:text-[#F4F1EA]">
            Discovery Engine
          </h3>
        </div>

        <div className="flex flex-wrap gap-2">
          {DISCOVERY_LAWS.map((item, idx) => {
            const done = discoveredIds.includes(item.id);
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => selectLaw(idx)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer whitespace-nowrap shrink-0 transition-colors flex items-center gap-1.5 ${
                  lawIndex === idx
                    ? 'bg-[#1D4ED8] text-white border-[#1D4ED8]'
                    : 'bg-white dark:bg-[#121418] text-[#475569] dark:text-[#B8B3A8] border-[#E2E8F0] dark:border-[#262A33] hover:text-[#0F172A] dark:hover:text-[#F4F1EA]'
                }`}
              >
                {done && (
                  <CheckCircle2
                    className={`w-3.5 h-3.5 ${
                      lawIndex === idx ? 'text-emerald-200' : 'text-emerald-600 dark:text-emerald-400'
                    }`}
                  />
                )}
                <span>{item.title[lang]}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Stepper */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        {stageNames.map((label, idx) => {
          const stepNum = (idx + 1) as 1 | 2 | 3 | 4 | 5;
          const active = stage === stepNum;
          const done = stage > stepNum;
          return (
            <button
              key={label}
              type="button"
              onClick={() => setStage(stepNum)}
              className={`px-3 py-2 rounded-lg text-xs font-semibold border whitespace-nowrap shrink-0 cursor-pointer flex items-center gap-1.5 ${
                active
                  ? 'border-[#1D4ED8] dark:border-[#3B82F6] bg-[#1D4ED8]/10 text-[#1D4ED8] dark:text-[#60A5FA]'
                  : done
                  ? 'border-[#E2E8F0] dark:border-[#262A33] text-[#0F172A] dark:text-[#F4F1EA]'
                  : 'border-transparent text-[#64748B] dark:text-[#848077]'
              }`}
            >
              {done && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />}
              <span>{label}</span>
            </button>
          );
        })}
      </div>

      {/* Two-zone sandbox layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Interactive Stage */}
        <div className="lg:col-span-7 p-5 rounded-xl border border-[#E2E8F0] dark:border-[#262A33] bg-[#F8FAFC] dark:bg-[#0B0C0E] space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="font-semibold text-[#0F172A] dark:text-[#F4F1EA]">
              {law.yLabel[lang]} ({law.yUnit}) vs {law.xLabel[lang]} ({law.xUnit})
            </span>
            <div className="flex items-center gap-3 font-mono tabular-nums">
              {selectedHyp ? (
                <>
                  <span className={fitQuality === 'good' ? 'text-emerald-600 dark:text-emerald-400 font-bold' : 'text-red-600 dark:text-red-400 font-bold'}>
                    R² = {Math.max(-9.99, series.r2).toFixed(3)}
                  </span>
                  <span className="text-[#64748B] dark:text-[#848077]">
                    RMSE: {series.rmse.toFixed(2)} {law.yUnit}
                  </span>
                </>
              ) : (
                <span className="text-[#64748B] dark:text-[#848077]">
                  {tr('Выберите модель на шаге 3', '3-р алхамд загвараа сонгоно уу', 'Choose a model in step 3')}
                </span>
              )}
            </div>
          </div>

          <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-auto" role="img" aria-label="Discovery experiment plot">
            {/* Horizontal grid lines */}
            {[0, 0.25, 0.5, 0.75, 1].map((t) => {
              const y = padT + plotH * (1 - t);
              const val = (series.maxY * 1.12 * t).toFixed(1);
              return (
                <g key={t}>
                  <line
                    x1={padL}
                    y1={y}
                    x2={W - padR}
                    y2={y}
                    stroke="currentColor"
                    className="text-[#E2E8F0] dark:text-[#1E232B]"
                    strokeWidth="1"
                  />
                  <text
                    x={padL - 8}
                    y={y + 3}
                    textAnchor="end"
                    className="fill-[#64748B] dark:fill-[#848077] text-[10px] font-mono tabular-nums"
                  >
                    {val}
                  </text>
                </g>
              );
            })}

            {/* Axes */}
            <line x1={padL} y1={padT} x2={padL} y2={H - padB} stroke="currentColor" className="text-[#94A3B8] dark:text-[#475569]" strokeWidth="1.2" />
            <line x1={padL} y1={H - padB} x2={W - padR} y2={H - padB} stroke="currentColor" className="text-[#94A3B8] dark:text-[#475569]" strokeWidth="1.2" />

            {/* X tick labels */}
            {law.xValues.map((xv) => (
              <text
                key={xv}
                x={sx(xv)}
                y={H - padB + 16}
                textAnchor="middle"
                className="fill-[#64748B] dark:fill-[#848077] text-[10px] font-mono tabular-nums"
              >
                {xv}
              </text>
            ))}

            {/* Residual lines (y - y_hat) */}
            {showResiduals && selectedHyp && series.residuals.map((r, i) => {
              const small = Math.abs(r.diff) / Math.max(0.5, series.maxY) < 0.06;
              return (
                <line
                  key={`res_${i}`}
                  x1={sx(r.x)}
                  y1={sy(r.y)}
                  x2={sx(r.x)}
                  y2={sy(r.pred)}
                  stroke={small ? '#10B981' : '#EF4444'}
                  strokeWidth="1.4"
                  strokeDasharray="3 2"
                  opacity="0.75"
                />
              );
            })}

            {/* Student model curve */}
            {selectedHyp && (
              <path
                d={modelPath}
                fill="none"
                stroke={fitQuality === 'good' ? '#059669' : '#DC2626'}
                strokeWidth="2.5"
                strokeDasharray={fitQuality === 'good' ? undefined : '6 4'}
              />
            )}

            {/* Experimental points */}
            {series.measured.map((p, i) => (
              <circle
                key={`${p.x}_${i}`}
                cx={sx(p.x)}
                cy={sy(p.y)}
                r={p.extra ? '4.5' : '5'}
                fill={p.extra ? '#0EA5E9' : '#1D4ED8'}
                stroke="#FFFFFF"
                strokeWidth="1.5"
              />
            ))}
          </svg>

          {/* Live Lab Controls */}
          <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#E2E8F0] dark:border-[#262A33]">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleCollectTrial}
                className="px-3 py-1.5 rounded-lg bg-[#0F172A] dark:bg-[#F4F1EA] text-white dark:text-[#0B0C0E] text-xs font-semibold flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
              >
                <FlaskConical className="w-3.5 h-3.5" />
                <span>{tr('Провести новый замер', 'Шинэ хэмжилт хийх', 'Run new trial')}</span>
              </button>
              {extraTrials.length > 0 && (
                <button
                  type="button"
                  onClick={() => setExtraTrials([])}
                  className="px-2.5 py-1.5 rounded-lg border border-[#E2E8F0] dark:border-[#262A33] text-xs text-[#64748B] dark:text-[#848077] hover:text-[#0F172A] dark:hover:text-[#F4F1EA] flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0"
                  title={tr('Очистить доп. замеры', 'Нэмэлт хэмжилт цэвэрлэх', 'Clear extra trials')}
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span className="font-mono tabular-nums">{extraTrials.length}</span>
                </button>
              )}
            </div>

            <label className="flex items-center gap-1.5 text-xs text-[#475569] dark:text-[#B8B3A8] cursor-pointer whitespace-nowrap shrink-0">
              <input
                type="checkbox"
                checked={showResiduals}
                onChange={(e) => setShowResiduals(e.target.checked)}
                className="accent-[#1D4ED8]"
              />
              <span>{tr('Линии ошибок (y − ŷ)', 'Зөрүүний шугам (y − ŷ)', 'Residuals (y − ŷ)')}</span>
            </label>
          </div>

          {/* Parameter slider */}
          <div className="pt-2 border-t border-[#E2E8F0] dark:border-[#262A33] space-y-2">
            <div className="flex items-center justify-between text-xs">
              <label htmlFor="discovery-param" className="font-medium text-[#0F172A] dark:text-[#F4F1EA]">
                {law.parameterName[lang]}
              </label>
              <span className="font-mono font-bold text-[#1D4ED8] dark:text-[#60A5FA] tabular-nums">
                {paramK} {law.parameterUnit}
              </span>
            </div>
            <input
              id="discovery-param"
              type="range"
              min={law.minK}
              max={law.maxK}
              step={law.stepK}
              value={paramK}
              onChange={(e) => setParamK(Number(e.target.value))}
              className="w-full accent-[#1D4ED8] cursor-pointer"
            />
          </div>

          <div className="flex flex-wrap items-center gap-4 text-[11px] font-mono text-[#64748B] dark:text-[#848077]">
            <span>● {tr('Базовые точки', 'Үндсэн цэгүүд', 'Baseline data')}</span>
            {extraTrials.length > 0 && (
              <span className="text-sky-600 dark:text-sky-400">
                ● {tr('Ваши замеры', 'Таны хэмжилт', 'Your trials')} ({extraTrials.length})
              </span>
            )}
            {selectedHyp && (
              <span className={fitQuality === 'good' ? 'text-emerald-600 dark:text-emerald-400' : 'text-red-600 dark:text-red-400'}>
                — {selectedHyp.formulaHint}
              </span>
            )}
          </div>
        </div>

        {/* Guided control deck */}
        <div className="lg:col-span-5 p-5 rounded-xl border border-[#E2E8F0] dark:border-[#262A33] bg-white dark:bg-[#121418] space-y-4">
          {stage === 1 && (
            <div className="space-y-4">
              <h4 className="font-serif text-lg font-bold text-[#0F172A] dark:text-[#F4F1EA]">
                {tr('Архи предлагает наблюдение', 'Архи ажиглалт санал болгож байна', 'Observation from Archi')}
              </h4>
              <p className="text-sm text-[#475569] dark:text-[#B8B3A8] leading-relaxed">
                {law.observation[lang]}
              </p>
              <p className="text-xs font-medium text-[#0F172A] dark:text-[#F4F1EA] bg-[#F8FAFC] dark:bg-[#0B0C0E] p-3.5 rounded-lg border border-[#E2E8F0] dark:border-[#262A33]">
                {law.promptQuestion[lang]}
              </p>
              <button
                type="button"
                onClick={() => setStage(2)}
                className="px-4 py-2.5 rounded-lg bg-[#1D4ED8] hover:bg-[#1E40AF] text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
              >
                <span>{tr('Сформулировать гипотезу', 'Таамаглал дэвшүүлэх', 'Formulate hypothesis')}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {stage === 2 && (
            <div className="space-y-4">
              <h4 className="font-serif text-lg font-bold text-[#0F172A] dark:text-[#F4F1EA]">
                {tr('Ваша собственная гипотеза', 'Таны өөрийн таамаглал', 'Your own hypothesis')}
              </h4>
              <textarea
                rows={4}
                value={studentHypothesis}
                onChange={(e) => setStudentHypothesis(e.target.value)}
                placeholder={tr(
                  'Например: если удвоить силу, ускорение тоже вырастет вдвое, потому что...',
                  'Жишээ нь: хүчийг хоёр дахин ихэсгэхэд хурдатгал хоёр дахин өснө, учир нь...',
                  'Example: doubling the force should double acceleration because...'
                )}
                className="w-full px-3.5 py-2.5 rounded-lg border border-[#E2E8F0] dark:border-[#262A33] bg-[#F8FAFC] dark:bg-[#0B0C0E] text-sm text-[#0F172A] dark:text-[#F4F1EA] focus:outline-none focus:border-[#1D4ED8]"
              />
              <button
                type="button"
                onClick={() => setStage(3)}
                className="px-4 py-2.5 rounded-lg bg-[#1D4ED8] hover:bg-[#1E40AF] text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
              >
                <span>{tr('Построить математическую модель', 'Математик загвар байгуулах', 'Build math model')}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {stage === 3 && (
            <div className="space-y-3">
              <h4 className="font-serif text-lg font-bold text-[#0F172A] dark:text-[#F4F1EA]">
                {tr('Выберите формулу-кандидат', 'Томьёоны загвараа сонго', 'Pick a candidate model')}
              </h4>
              {law.hypothesisOptions.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setSelectedHypId(opt.id)}
                  className={`w-full text-left p-3.5 rounded-lg border transition-colors cursor-pointer ${
                    selectedHypId === opt.id
                      ? 'border-[#1D4ED8] dark:border-[#3B82F6] bg-[#1D4ED8]/8 text-[#0F172A] dark:text-[#F4F1EA]'
                      : 'border-[#E2E8F0] dark:border-[#262A33] text-[#475569] dark:text-[#B8B3A8] hover:border-[#94A3B8]'
                  }`}
                >
                  <div className="text-sm font-semibold">{opt.label[lang]}</div>
                  <div className="text-xs font-mono text-[#64748B] dark:text-[#848077] mt-0.5">{opt.formulaHint}</div>
                </button>
              ))}
              <button
                type="button"
                disabled={!selectedHypId}
                onClick={() => setStage(4)}
                className="px-4 py-2.5 rounded-lg bg-[#1D4ED8] hover:bg-[#1E40AF] text-white text-xs font-semibold disabled:opacity-40 flex items-center gap-1.5 cursor-pointer"
              >
                <span>{tr('Проверить на графике', 'График дээр шалгах', 'Test against data')}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {stage === 4 && (
            <div className="space-y-4">
              <h4 className="font-serif text-lg font-bold text-[#0F172A] dark:text-[#F4F1EA]">
                {tr('Проверка модели по данным', 'Өгөгдөл дээр загвар шалгах', 'Experimental fit check')}
              </h4>
              {selectedHyp && fitQuality === 'good' ? (
                <div className="p-3.5 rounded-lg border border-emerald-500/40 bg-emerald-500/5 text-xs text-emerald-800 dark:text-emerald-300 flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>
                    {tr(
                      `Отличное совпадение (R² = ${series.r2.toFixed(3)})! Проведите ещё пару замеров и подвигайте ползунок, чтобы убедиться в универсальности закона.`,
                      `Маш сайн таарлаа (R² = ${series.r2.toFixed(3)})! Дахин хэмжилт хийж хууль бүх мужид хүчинтэйг шалгаарай.`,
                      `Strong fit (R² = ${series.r2.toFixed(3)})! Collect a few extra trials and slide the parameter to verify invariance.`
                    )}
                  </span>
                </div>
              ) : (
                <div className="p-3.5 rounded-lg border border-amber-500/40 bg-amber-500/5 text-xs text-amber-900 dark:text-amber-300 flex items-start gap-2">
                  <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>
                    {tr(
                      `Кривая расходится с точками (RMSE = ${series.rmse.toFixed(2)} ${law.yUnit}, R² = ${series.r2.toFixed(2)}). Посмотрите на длинные красные линии ошибок и испытайте другую формулу.`,
                      `Муруй цэгүүдээс зөрж байна (RMSE = ${series.rmse.toFixed(2)} ${law.yUnit}, R² = ${series.r2.toFixed(2)}). Улаан зөрүүний шугамуудыг хараад өөр томьёо турш.`,
                      `Curve diverges (RMSE = ${series.rmse.toFixed(2)} ${law.yUnit}, R² = ${series.r2.toFixed(2)}). Check the red residual lines and try another model.`
                    )}
                  </span>
                </div>
              )}

              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => setStage(3)}
                  className="px-3.5 py-2 rounded-lg border border-[#E2E8F0] dark:border-[#262A33] text-xs font-semibold text-[#0F172A] dark:text-[#F4F1EA] cursor-pointer"
                >
                  {tr('Сменить модель', 'Загвар солих', 'Change model')}
                </button>
                <button
                  type="button"
                  onClick={handleGoCompare}
                  className="px-4 py-2 rounded-lg bg-[#1D4ED8] hover:bg-[#1E40AF] text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                >
                  <span>{tr('Сравнить с открытием учёных', 'Шинжлэх ухааны нээлттэй харьцуулах', 'Compare with real discovery')}</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
              {onSendToCouncil && (
                <button
                  type="button"
                  onClick={councilPrompt}
                  className="text-xs font-semibold text-[#1D4ED8] dark:text-[#60A5FA] hover:underline flex items-center gap-1.5 cursor-pointer"
                >
                  <MessageSquare className="w-3.5 h-3.5" />
                  <span>{tr('Обсудить гипотезу в AI Council', 'Таамаглалаа AI Council-д хэлэлцэх', 'Debate hypothesis in AI Council')}</span>
                </button>
              )}
            </div>
          )}

          {stage === 5 && (
            <div className="space-y-4">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-mono text-[#1D4ED8] dark:text-[#60A5FA]">
                  {law.historicalYear} · {law.historicalScientist[lang]}
                </span>
                <span className="font-mono text-sm font-bold text-[#0F172A] dark:text-[#F4F1EA]">
                  {law.formulaLabel}
                </span>
              </div>
              {isCurrentDiscovered && (
                <div className="text-xs font-semibold text-emerald-700 dark:text-emerald-400 flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4" />
                  <span>{tr('Закон записан в ваш журнал открытий', 'Хууль таны нээлтийн дэвтэрт бүртгэгдлээ', 'Law recorded in your discovery log')}</span>
                </div>
              )}
              <p className="text-sm text-[#475569] dark:text-[#B8B3A8] leading-relaxed">
                {law.historicalStory[lang]}
              </p>
              <div className="p-3.5 rounded-lg bg-[#F8FAFC] dark:bg-[#0B0C0E] border border-[#E2E8F0] dark:border-[#262A33] text-xs text-[#0F172A] dark:text-[#F4F1EA]">
                <strong>{tr('Ключевая идея:', 'Гол санаа:', 'Key insight:')}</strong> {law.keyInsight[lang]}
              </div>
              {studentHypothesis.trim() && (
                <div className="text-xs text-[#64748B] dark:text-[#848077]">
                  <strong className="text-[#0F172A] dark:text-[#F4F1EA]">{tr('Ваша гипотеза:', 'Таны таамаглал:', 'Your hypothesis:')}</strong>{' '}
                  {studentHypothesis}
                </div>
              )}
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => selectLaw((lawIndex + 1) % DISCOVERY_LAWS.length)}
                  className="px-4 py-2 rounded-lg bg-[#0F172A] dark:bg-[#F4F1EA] text-white dark:text-[#0B0C0E] text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>{tr('Следующее открытие', 'Дараагийн нээлт', 'Next discovery')}</span>
                </button>
                {onSendToCouncil && (
                  <button
                    type="button"
                    onClick={councilPrompt}
                    className="px-3.5 py-2 rounded-lg border border-[#E2E8F0] dark:border-[#262A33] text-xs font-semibold text-[#0F172A] dark:text-[#F4F1EA] flex items-center gap-1.5 cursor-pointer"
                  >
                    <MessageSquare className="w-3.5 h-3.5" />
                    <span>{tr('В AI Council', 'AI Council руу', 'To AI Council')}</span>
                  </button>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
