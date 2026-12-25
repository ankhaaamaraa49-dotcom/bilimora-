import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  FlaskConical,
  Hash,
  ShieldCheck,
  Sparkles,
  XCircle,
} from 'lucide-react';
import { useLanguage } from '../../i18n/LanguageContext.tsx';
import {
  verifyFormulaOrEquation,
  type VerificationCertificate,
  type VerificationMode,
} from '../../math/casVerifier.ts';

interface CasVerifierPanelProps {
  onOpenAiTeacher?: (prompt: string) => void;
}

const VERIFIER_PRESETS: Array<{
  id: string;
  ru: string;
  mn: string;
  en: string;
  expr: string;
  mode: VerificationMode;
}> = [
  {
    id: 'newton_ok',
    ru: 'F = m·a (СИ верно)',
    mn: 'F = m·a (СИ зөв)',
    en: 'F = m*a (SI valid)',
    expr: 'F = m*a',
    mode: 'dimensions',
  },
  {
    id: 'newton_err',
    ru: 'F = m·v (ловушка СИ)',
    mn: 'F = m·v (СИ алдаа)',
    en: 'F = m*v (SI error)',
    expr: 'F = m*v',
    mode: 'dimensions',
  },
  {
    id: 'energy',
    ru: 'E = m·v²/2 (СИ)',
    mn: 'E = m·v²/2 (СИ)',
    en: 'E = m*v^2/2 (SI)',
    expr: 'E = m*v^2/2',
    mode: 'dimensions',
  },
  {
    id: 'pendulum',
    ru: 'T = 2π√(L/g) (СИ)',
    mn: 'T = 2π√(L/g) (СИ)',
    en: 'T = 2*pi*sqrt(L/g)',
    expr: 'T = 2*pi*sqrt(L/g)',
    mode: 'dimensions',
  },
  {
    id: 'deriv_ok',
    ru: "d/dx(sin(x²)) = 2x·cos(x²)",
    mn: "d/dx(sin(x²)) = 2x·cos(x²)",
    en: "d/dx(sin(x^2)) = 2*x*cos(x^2)",
    expr: 'd/dx(sin(x^2)) = 2*x*cos(x^2)',
    mode: 'derivative',
  },
  {
    id: 'algebra',
    ru: '(x+1)² = x² + 2x + 1',
    mn: '(x+1)² = x² + 2x + 1',
    en: '(x+1)^2 = x^2 + 2*x + 1',
    expr: '(x+1)^2 = x^2 + 2*x + 1',
    mode: 'equivalence',
  },
];

export const CasVerifierPanel: React.FC<CasVerifierPanelProps> = ({ onOpenAiTeacher }) => {
  const { tr } = useLanguage();
  const [expr, setExpr] = useState('F = m*a');
  const [mode, setMode] = useState<VerificationMode>('auto');
  const [unitOverridesRaw, setUnitOverridesRaw] = useState('');

  const parsedOverrides = useMemo(() => {
    const out: Record<string, string> = {};
    if (!unitOverridesRaw.trim()) return out;
    for (const pair of unitOverridesRaw.split(/[,;]+/)) {
      const idx = pair.indexOf('=');
      if (idx > 0) {
        const key = pair.slice(0, idx).trim();
        const val = pair.slice(idx + 1).trim();
        if (key && val) out[key] = val;
      }
    }
    return out;
  }, [unitOverridesRaw]);

  const cert: VerificationCertificate = useMemo(
    () =>
      verifyFormulaOrEquation(expr, {
        mode,
        unitOverrides: parsedOverrides,
      }),
    [expr, mode, parsedOverrides]
  );

  const badge = (() => {
    if (cert.status === 'verified' || cert.status === 'si_verified') {
      return {
        cls: 'border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300',
        icon: <CheckCircle2 className="w-3.5 h-3.5" />,
        label:
          cert.status === 'si_verified'
            ? tr('СИ-размерность верна', 'СИ хэмжээс зөв', 'SI Dimensions Verified')
            : tr('Математически подтверждено', 'Математик батлагдсан', 'Mathematically Verified'),
      };
    }
    if (cert.status === 'mismatch') {
      return {
        cls: 'border-rose-500/40 bg-rose-500/10 text-rose-700 dark:text-rose-300',
        icon: <XCircle className="w-3.5 h-3.5" />,
        label: tr('Обнаружено несоответствие', 'Зөрүү илэрлээ', 'Mismatch Detected'),
      };
    }
    return {
      cls: 'border-amber-500/40 bg-amber-500/10 text-amber-700 dark:text-amber-300',
      icon: <AlertTriangle className="w-3.5 h-3.5" />,
      label:
        cert.status === 'incomplete'
          ? tr('Нужны единицы СИ', 'СИ нэгж шаардлагатай', 'Units Required')
          : tr('Ошибка синтаксиса', 'Бичлэгийн алдаа', 'Syntax Error'),
    };
  })();

  const handleAskArchi = () => {
    if (!onOpenAiTeacher) return;
    onOpenAiTeacher(
      tr(
        `Проверь формулу «${expr}» (режим: ${cert.mode}, контрольная сумма: ${cert.reproChecksum}, статус: ${cert.status}). Объясни через первые принципы и укажи границы применимости модели.`,
        `«${expr}» томьёог шалгаарай (чек-сум: ${cert.reproChecksum}, төлөв: ${cert.status}). Анхдагч зарчмаар тайлбарлана уу.`,
        `Verify the formula "${expr}" (mode: ${cert.mode}, checksum: ${cert.reproChecksum}, status: ${cert.status}). Explain from first principles and state model limitations.`
      )
    );
  };

  return (
    <div className="p-5 sm:p-6 rounded-2xl border border-[#E2E8F0] dark:border-[#262A33] bg-white dark:bg-[#121418] space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-[#0F172A] dark:text-[#F4F1EA]">
            <ShieldCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
            <h3 className="text-sm sm:text-base font-semibold tracking-tight">
              {tr(
                'CAS & SI-Верификатор формул',
                'CAS ба СИ томьёо шалгагч',
                'CAS & SI Formula Verifier'
              )}
            </h3>
          </div>
          <p className="text-xs text-[#64748B] dark:text-[#94A3B8] max-w-2xl">
            {tr(
              'Детерминированная проверка без eval и без галлюцинаций AI: безопасный AST-парсер, символьная производная, тождественность и анализ размерностей СИ [M, L, T, I, Θ, N, J].',
              'eval-гүй ба хиймэл оюун ухааны таамаггүй детерминист шалгалт: AST парсер, уламжлал, тэнцүү байдал болон СИ хэмжээс.',
              'Deterministic verification with zero eval and zero LLM guessing: safe AST parser, symbolic derivatives, equivalence checking, and SI base-unit analysis [M, L, T, I, Θ, N, J].'
            )}
          </p>
        </div>

        <div className={`px-2.5 py-1 rounded-lg border text-[11px] font-mono flex items-center gap-1.5 ${badge.cls}`}>
          {badge.icon}
          <span>{badge.label}</span>
        </div>
      </div>

      {/* Presets */}
      <div className="flex flex-wrap gap-1.5">
        {VERIFIER_PRESETS.map((p) => (
          <button
            key={p.id}
            type="button"
            onClick={() => {
              setExpr(p.expr);
              setMode(p.mode);
            }}
            className="px-2.5 py-1 rounded-lg border border-[#CBD5E1] dark:border-[#262A33] bg-[#F8FAFC] dark:bg-[#0B0C0E] hover:border-[#0F172A] dark:hover:border-[#F4F1EA] text-[11px] font-mono text-[#334155] dark:text-[#D1CDC4] transition-colors cursor-pointer"
          >
            {tr(p.ru, p.mn, p.en)}
          </button>
        ))}
      </div>

      {/* Input Row */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-2.5">
        <input
          value={expr}
          onChange={(e) => setExpr(e.target.value)}
          aria-label={tr('Формула или уравнение', 'Томьёо эсвэл тэгшитгэл', 'Formula or equation')}
          placeholder="F = m*a  |  d/dx(sin(x^2)) = 2*x*cos(x^2)"
          className="md:col-span-6 px-3.5 py-2.5 rounded-xl border border-[#CBD5E1] dark:border-[#262A33] bg-[#F8FAFC] dark:bg-[#0B0C0E] text-sm font-mono text-[#0F172A] dark:text-[#F4F1EA] focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
        />
        <select
          value={mode}
          onChange={(e) => setMode(e.target.value as VerificationMode)}
          className="md:col-span-3 px-3 py-2.5 rounded-xl border border-[#CBD5E1] dark:border-[#262A33] bg-[#F8FAFC] dark:bg-[#0B0C0E] text-xs font-mono text-[#0F172A] dark:text-[#F4F1EA]"
        >
          <option value="auto">{tr('Авто-режим', 'Авто горим', 'Auto detect')}</option>
          <option value="dimensions">{tr('Размерности СИ', 'СИ хэмжээс', 'SI dimensions')}</option>
          <option value="equivalence">{tr('Тождественность', 'Тэнцүү байдал', 'Equivalence')}</option>
          <option value="derivative">{tr('Производная d/dx', 'Уламжлал d/dx', 'Derivative d/dx')}</option>
        </select>
        <input
          value={unitOverridesRaw}
          onChange={(e) => setUnitOverridesRaw(e.target.value)}
          aria-label={tr('Свои единицы переменных', 'Хувьсагчийн нэгж', 'Custom variable units')}
          placeholder={tr('Свои единицы: m=kg, v=m/s', 'Нэгж: m=kg, v=m/s', 'Units: m=kg, v=m/s')}
          className="md:col-span-3 px-3 py-2.5 rounded-xl border border-[#CBD5E1] dark:border-[#262A33] bg-[#F8FAFC] dark:bg-[#0B0C0E] text-xs font-mono text-[#0F172A] dark:text-[#F4F1EA]"
        />
      </div>

      {/* Verification Certificate Output */}
      <div className="p-4 rounded-xl border border-[#E2E8F0] dark:border-[#262A33] bg-[#F8FAFC] dark:bg-[#0B0C0E] space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono text-[#475569] dark:text-[#94A3B8]">
          <div className="flex items-center gap-2">
            <FlaskConical className="w-3.5 h-3.5" />
            <span>
              {tr('Режим:', 'Горим:', 'Mode:')} <strong className="text-[#0F172A] dark:text-[#F4F1EA]">{cert.mode}</strong>
            </span>
            {cert.symbolicResult && (
              <span className="text-emerald-700 dark:text-emerald-300">
                → {cert.symbolicResult}
              </span>
            )}
          </div>
          <div className="flex items-center gap-1.5 text-[#0F172A] dark:text-[#F4F1EA]">
            <Hash className="w-3 h-3" />
            <span className="tabular-nums">{cert.reproChecksum}</span>
          </div>
        </div>

        {cert.dimensionReport && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs font-mono">
            <div className="p-2.5 rounded-lg bg-white dark:bg-[#121418] border border-[#E2E8F0] dark:border-[#262A33]">
              <div className="text-[10px] uppercase tracking-wider text-[#64748B]">LHS</div>
              <div className="text-[#0F172A] dark:text-[#F4F1EA] mt-0.5">
                [{cert.dimensionReport.lhsFormatted}]
                {cert.dimensionReport.lhsNamed ? ` · ${cert.dimensionReport.lhsNamed}` : ''}
              </div>
            </div>
            <div className="p-2.5 rounded-lg bg-white dark:bg-[#121418] border border-[#E2E8F0] dark:border-[#262A33]">
              <div className="text-[10px] uppercase tracking-wider text-[#64748B]">RHS</div>
              <div className="text-[#0F172A] dark:text-[#F4F1EA] mt-0.5">
                [{cert.dimensionReport.rhsFormatted}]
                {cert.dimensionReport.rhsNamed ? ` · ${cert.dimensionReport.rhsNamed}` : ''}
              </div>
            </div>
          </div>
        )}

        <ul className="space-y-1 text-xs font-mono text-[#334155] dark:text-[#CBD5E1]">
          {cert.steps.map((step, i) => (
            <li key={`${i}-${step}`} className="flex items-start gap-2">
              <span className="text-[#64748B] select-none">{i + 1}.</span>
              <span>{step}</span>
            </li>
          ))}
        </ul>

        {cert.limitations.length > 0 && (
          <div className="pt-2 border-t border-[#E2E8F0] dark:border-[#262A33] flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#64748B] dark:text-[#94A3B8]">
            <span>{cert.limitations[0]}</span>
            {onOpenAiTeacher && (
              <button
                type="button"
                onClick={handleAskArchi}
                className="px-2.5 py-1 rounded-lg border border-[#CBD5E1] dark:border-[#262A33] hover:border-emerald-500/60 text-[#0F172A] dark:text-[#F4F1EA] font-medium flex items-center gap-1.5 cursor-pointer"
              >
                <Sparkles className="w-3 h-3 text-emerald-500" />
                <span>{tr('Разобрать с Archi', 'Archi-тай шинжлэх', 'Explain with Archi')}</span>
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
