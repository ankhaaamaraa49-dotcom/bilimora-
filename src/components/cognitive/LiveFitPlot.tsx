import React from 'react';
import { CheckCircle2, XCircle } from 'lucide-react';
import { useLanguage } from '../../i18n/LanguageContext.tsx';
import type { LiveFormulaFit } from '../../math/liveDiscoveryFit.ts';

interface LiveFitPlotProps {
  fit: LiveFormulaFit;
  outputSymbol?: string;
}

export const LiveFitPlot: React.FC<LiveFitPlotProps> = ({ fit, outputSymbol = 'y' }) => {
  const { tr } = useLanguage();

  if (!fit.parseOk) {
    return (
      <div className="px-3 py-2 rounded-lg border border-amber-500/40 bg-amber-500/10 text-[11px] font-mono text-amber-800 dark:text-amber-200">
        {tr('Синтаксис:', 'Бичиглэл:', 'Syntax:')} {fit.parseError}
      </div>
    );
  }

  const siStatus = fit.siCertificate?.status;
  const siOk = siStatus === 'si_verified' || siStatus === 'verified';
  const siMismatch = siStatus === 'mismatch';

  // Build SVG parity plot (Expected vs Predicted) when points are present
  const hasPoints = fit.points.length > 0;
  const maxVal = hasPoints
    ? Math.max(
        1,
        ...fit.points.map((p) => Math.max(Math.abs(p.expected), Math.abs(p.predicted)))
      ) * 1.12
    : 10;

  const minVal = hasPoints
    ? Math.min(0, ...fit.points.map((p) => Math.min(p.expected, p.predicted)))
    : 0;
  const span = Math.max(1e-6, maxVal - minVal);
  const toX = (v: number) => 38 + ((v - minVal) / span) * 204;
  const toY = (v: number) => 112 - ((v - minVal) / span) * 94;

  return (
    <div className="p-3 rounded-xl border border-[#CBD5E1] dark:border-[#262A33] bg-white dark:bg-[#121418] space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-2 text-[10px] font-mono">
        <div className="flex flex-wrap items-center gap-2">
          {fit.siCertificate && (
            <span
              className={`px-2 py-0.5 rounded border inline-flex items-center gap-1 ${
                siOk
                  ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
                  : siMismatch
                  ? 'border-rose-500/40 bg-rose-500/10 text-rose-700 dark:text-rose-300'
                  : 'border-[#CBD5E1] dark:border-[#262A33] text-[#64748B]'
              }`}
            >
              {siOk ? <CheckCircle2 className="w-3 h-3" /> : siMismatch ? <XCircle className="w-3 h-3" /> : null}
              <span>
                {fit.siCertificate.mode === 'dimensions' && fit.siCertificate.dimensionReport
                  ? `${fit.siCertificate.dimensionReport.lhsFormatted} vs ${fit.siCertificate.dimensionReport.rhsFormatted}`
                  : fit.siCertificate.status.toUpperCase()}
              </span>
            </span>
          )}
          {fit.totalCount > 0 && (
            <span className="text-[#475569] dark:text-[#94A3B8]">
              {tr('Опыты:', 'Туршилт:', 'Fit:')}{' '}
              <strong className={fit.matchedCount === fit.totalCount ? 'text-emerald-600 dark:text-emerald-400' : 'text-[#0F172A] dark:text-[#F4F1EA]'}>
                {fit.matchedCount}/{fit.totalCount}
              </strong>
            </span>
          )}
        </div>
        {fit.r2 !== null && (
          <div className="flex items-center gap-3 text-[#475569] dark:text-[#94A3B8] tabular-nums">
            <span>
              R² = <strong className={fit.r2 >= 0.99 ? 'text-emerald-600 dark:text-emerald-400' : 'text-amber-600 dark:text-amber-400'}>{fit.r2.toFixed(4)}</strong>
            </span>
            {fit.maxRelError !== null && (
              <span>
                max err = <strong>{(fit.maxRelError * 100).toFixed(2)}%</strong>
              </span>
            )}
          </div>
        )}
      </div>

      {hasPoints && (
        <svg viewBox="0 0 260 128" className="w-full h-28" role="img" aria-label="Live parity plot expected vs predicted">
          {/* Axes */}
          <line x1="38" y1="112" x2="242" y2="112" stroke="currentColor" className="text-[#CBD5E1] dark:text-[#334155]" strokeWidth="1" />
          <line x1="38" y1="18" x2="38" y2="112" stroke="currentColor" className="text-[#CBD5E1] dark:text-[#334155]" strokeWidth="1" />
          {/* Ideal parity line y = x */}
          <line
            x1={toX(minVal)}
            y1={toY(minVal)}
            x2={toX(maxVal)}
            y2={toY(maxVal)}
            stroke="#10B981"
            strokeWidth="1.4"
            strokeDasharray="4 3"
          />
          <text x="42" y="14" className="fill-[#64748B] text-[8px] font-mono">
            {tr(`Предсказание (${outputSymbol}) vs факт`, `Таамаг (${outputSymbol}) vs бодит`, `Predicted (${outputSymbol}) vs Measured`)}
          </text>
          <text x="34" y="23" textAnchor="end" className="fill-[#64748B] text-[8px] font-mono">
            {maxVal.toFixed(1)}
          </text>
          <text x="34" y="114" textAnchor="end" className="fill-[#64748B] text-[8px] font-mono">
            {minVal.toFixed(0)}
          </text>
          <text x="242" y="124" textAnchor="end" className="fill-[#64748B] text-[8px] font-mono">
            {tr('Факт', 'Бодит', 'Measured')} ({maxVal.toFixed(1)})
          </text>
          {/* Points + residual stems */}
          {fit.points.map((pt) => {
            const cx = toX(pt.expected);
            const cy = toY(pt.predicted);
            const idealY = toY(pt.expected);
            const color = pt.pass ? '#10B981' : '#F43F5E';
            return (
              <g key={pt.index}>
                <line x1={cx} y1={idealY} x2={cx} y2={cy} stroke={color} strokeWidth="1.2" strokeOpacity="0.6" />
                <circle cx={cx} cy={cy} r={4.2} fill={color} stroke="#FFFFFF" strokeWidth="1" />
              </g>
            );
          })}
        </svg>
      )}
    </div>
  );
};
