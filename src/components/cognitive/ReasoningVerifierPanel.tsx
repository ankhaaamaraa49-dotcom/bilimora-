import React, { useState } from 'react';
import {
  CheckCircle2,
  AlertTriangle,
  AlertCircle,
  GitBranch,
  ShieldCheck,
  HelpCircle,
  Play,
} from 'lucide-react';
import {
  verifyStepByStepReasoning,
  type ReasoningVerificationReport,
} from '../../math/reasoningVerifier.ts';
import { apiFetch } from '../../services/apiClient.ts';
import { useLanguage } from '../../i18n/LanguageContext.tsx';

interface ReasoningVerifierPanelProps {
  onCalibrationSaved?: () => void;
}

export const ReasoningVerifierPanel: React.FC<ReasoningVerifierPanelProps> = ({
  onCalibrationSaved,
}) => {
  const { tr } = useLanguage();

  const [problemStatement, setProblemStatement] = useState(
    'Решите линейное уравнение 2*x + 4 = 10 и проверьте каждый шаг вывода.'
  );
  const [givenContext, setGivenContext] = useState('x ∈ ℝ');
  const [solutionText, setSolutionText] = useState(
    'Дано: 2*x + 4 = 10\n2*x = 6\nОтвет: x = 3'
  );
  const [confidencePct, setConfidencePct] = useState<number>(80);
  const [recordCalibration, setRecordCalibration] = useState<boolean>(false);
  const [loading, setLoading] = useState<boolean>(false);
  const [report, setReport] = useState<ReasoningVerificationReport | null>(() =>
    verifyStepByStepReasoning({
      problemStatement: 'Решите линейное уравнение 2*x + 4 = 10 и проверьте каждый шаг вывода.',
      givenContext: 'x ∈ ℝ',
      solutionText: 'Дано: 2*x + 4 = 10\n2*x = 6\nОтвет: x = 3',
      statedConfidencePct: 80,
    })
  );

  const presets = [
    {
      id: 'valid_algebra',
      label: tr('Верный вывод (2x+4=10)', 'Зөв гаргалгаа (2x+4=10)', 'Valid derivation (2x+4=10)'),
      problem: 'Решите уравнение 2*x + 4 = 10 и обоснуйте преобразования.',
      given: 'x ∈ ℝ',
      solution: 'Дано: 2*x + 4 = 10\n2*x = 6\nОтвет: x = 3',
      confidence: 85,
    },
    {
      id: 'broken_domain',
      label: tr('Ошибка + скрытое ОДЗ (1/x)', 'Алдаа + далд хязгаар (1/x)', 'Error + hidden domain (1/x)'),
      problem: 'Решите уравнение 1/x = 2 и проверьте допустимые значения.',
      given: '',
      solution: '1/x = 2\n1 = 2*x\nОтвет: x = 4',
      confidence: 95,
    },
    {
      id: 'si_physics',
      label: tr('Физика (СИ: сила F=ma)', 'Физик (СИ: F=ma)', 'Physics (SI: F=ma)'),
      problem: 'Определите равнодействующую силу для массы 4 кг и ускорения 3 м/с^2.',
      given: 'm = 4 kg; a = 3 m/s^2',
      solution: 'F = m * a\nF = 12 N',
      confidence: 90,
    },
  ];

  const handleRunVerify = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!solutionText.trim() || loading) return;
    setLoading(true);
    try {
      const data = await apiFetch<{ report?: ReasoningVerificationReport }>(
        '/api/cognitive/verify-reasoning',
        {
          method: 'POST',
          body: {
            problemStatement,
            givenContext,
            solutionText,
            statedConfidencePct: confidencePct,
            recordCalibration,
          },
        }
      );
      if (data.report) {
        setReport(data.report);
        if (recordCalibration) {
          onCalibrationSaved?.();
        }
      }
    } catch {
      // Deterministic client fallback if session is temporarily unavailable
      const localReport = verifyStepByStepReasoning({
        problemStatement,
        givenContext,
        solutionText,
        statedConfidencePct: confidencePct,
      });
      setReport(localReport);
    } finally {
      setLoading(false);
    }
  };

  const applyPreset = (preset: (typeof presets)[number]) => {
    setProblemStatement(preset.problem);
    setGivenContext(preset.given);
    setSolutionText(preset.solution);
    setConfidencePct(preset.confidence);
    const localReport = verifyStepByStepReasoning({
      problemStatement: preset.problem,
      givenContext: preset.given,
      solutionText: preset.solution,
      statedConfidencePct: preset.confidence,
    });
    setReport(localReport);
  };

  const renderVerdictIcon = (verdict: ReasoningVerificationReport['verdict']) => {
    if (verdict === 'verified_chain') {
      return <CheckCircle2 className="w-4 h-4 text-[#059669] dark:text-[#34D399] shrink-0" />;
    }
    if (verdict === 'contains_error') {
      return <AlertCircle className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0" />;
    }
    return <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />;
  };

  const getLayerStatusMeta = (status: string) => {
    if (status === 'passed') {
      return {
        label: tr('Пройден', 'Амжилттай', 'Passed'),
        cls: 'text-[#059669] dark:text-[#34D399]',
        icon: <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />,
      };
    }
    if (status === 'failed') {
      return {
        label: tr('Нарушение', 'Алдаа', 'Failed'),
        cls: 'text-rose-600 dark:text-rose-400',
        icon: <AlertCircle className="w-3.5 h-3.5 shrink-0" />,
      };
    }
    if (status === 'partial') {
      return {
        label: tr('Частично', 'Хэсэгчлэн', 'Partial'),
        cls: 'text-amber-700 dark:text-amber-300',
        icon: <AlertTriangle className="w-3.5 h-3.5 shrink-0" />,
      };
    }
    return {
      label: tr('Недоступен локально', 'Локал орчинд боломжгүй', 'Unavailable locally'),
      cls: 'text-[#64748B] dark:text-[#94A3B8]',
      icon: <HelpCircle className="w-3.5 h-3.5 shrink-0" />,
    };
  };

  return (
    <div className="p-6 rounded-2xl border border-[#E2E8F0] dark:border-[#262A33] bg-white dark:bg-[#121418] space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
        <div className="space-y-1">
          <div className="text-[11px] font-mono uppercase tracking-[0.08em] text-[#1D4ED8] dark:text-[#3B82F6] flex items-center gap-1.5">
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>
              Priority Zero ·{' '}
              {tr(
                'Движок пошаговой верификации рассуждений',
                'Алхам алхмаар сэтгэлгээ баталгаажуулагч',
                'Step-by-Step Reasoning Verification Engine'
              )}
            </span>
          </div>
          <h3 className="font-serif text-xl sm:text-2xl font-bold text-[#0F172A] dark:text-[#F4F1EA]">
            {tr(
              'Проверка переходов, допущений и контрпримеров',
              'Шилжилт, далд таамаглал ба сөрөг жишээний шалгалт',
              'Proof Transitions, Domain Assumptions & Counterexamples'
            )}
          </h3>
          <p className="text-xs text-[#475569] dark:text-[#B8B3A8] max-w-3xl leading-relaxed">
            {tr(
              'Разделяет правдоподобный текст и строго доказанные шаги: строит граф зависимостей, локализует первый сбой, находит неоговорённые ОДЗ и честно отмечает границы локальной проверки (без имитации Lean 4).',
              'Энгийн тайлбарыг хатуу баталгаанаас ялгаж, хамаарлын граф байгуулан эхний алдааг олж, локал шалгалтын хязгаарыг үнэнчээр харуулна.',
              'Separates plausible prose from proven algebraic transitions, builds a step dependency DAG, localizes the first faulty step, detects unstated domain constraints, and honestly marks Lean 4 unavailability.'
            )}
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {presets.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => applyPreset(p)}
              className="px-2.5 py-1.5 rounded-lg border border-[#E2E8F0] dark:border-[#262A33] bg-[#F8FAFC] dark:bg-[#0B0C0E] hover:border-[#1D4ED8] dark:hover:border-[#3B82F6] text-[11px] font-medium text-[#0F172A] dark:text-[#F4F1EA] cursor-pointer whitespace-nowrap"
            >
              {p.label}
            </button>
          ))}
        </div>
      </div>

      <form onSubmit={handleRunVerify} className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-5 space-y-3">
          <div>
            <label className="block text-xs font-medium text-[#475569] dark:text-[#B8B3A8] mb-1">
              {tr('Постановка задачи', 'Бодлогын өгөгдөл', 'Problem Statement')}
            </label>
            <input
              type="text"
              value={problemStatement}
              onChange={(e) => setProblemStatement(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-[#E2E8F0] dark:border-[#262A33] bg-[#FFFFFF] dark:bg-[#0B0C0E] text-xs text-[#0F172A] dark:text-[#F4F1EA] focus:outline-none focus:border-[#1D4ED8]"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#475569] dark:text-[#B8B3A8] mb-1">
              {tr('Дано и ограничения (через ; или новую строку)', 'Өгөгдсөн нөхцөл ба хязгаарлалт', 'Given & Constraints (optional)')}
            </label>
            <input
              type="text"
              value={givenContext}
              onChange={(e) => setGivenContext(e.target.value)}
              placeholder="m = 4 kg; a = 3 m/s^2"
              className="w-full px-3 py-2 rounded-lg border border-[#E2E8F0] dark:border-[#262A33] bg-[#FFFFFF] dark:bg-[#0B0C0E] font-mono text-xs text-[#0F172A] dark:text-[#F4F1EA] focus:outline-none focus:border-[#1D4ED8]"
            />
          </div>

          <div className="p-3.5 rounded-xl border border-[#E2E8F0] dark:border-[#262A33] bg-[#F8FAFC] dark:bg-[#0B0C0E] space-y-2.5">
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium text-[#0F172A] dark:text-[#F4F1EA]">
                {tr('Ваша уверенность в доказательстве', 'Таны итгэлтэй байдал', 'Stated Proof Confidence')}
              </span>
              <span className="font-mono font-semibold tabular-nums text-[#1D4ED8] dark:text-[#3B82F6]">
                {confidencePct}%
              </span>
            </div>
            <input
              type="range"
              min={0}
              max={100}
              step={5}
              value={confidencePct}
              onChange={(e) => setConfidencePct(Number(e.target.value))}
              className="w-full accent-[#1D4ED8]"
            />
            <label className="flex items-center gap-2 text-[11px] text-[#475569] dark:text-[#B8B3A8] cursor-pointer">
              <input
                type="checkbox"
                checked={recordCalibration}
                onChange={(e) => setRecordCalibration(e.target.checked)}
                className="rounded border-[#CBD5E1]"
              />
              <span>
                {tr(
                  'Сохранить калибровку уверенности в когнитивный профиль',
                  'Итгэлийн калибровкийг танин мэдэхүйн профайлд хадгалах',
                  'Save confidence calibration into cognitive profile'
                )}
              </span>
            </label>
          </div>
        </div>

        <div className="lg:col-span-7 flex flex-col gap-3">
          <div className="flex-1 flex flex-col">
            <label className="block text-xs font-medium text-[#475569] dark:text-[#B8B3A8] mb-1">
              {tr('Пошаговое решение (каждый шаг с новой строки)', 'Алхам алхмаар шийдэл (мөр бүрт нэг алхам)', 'Step-by-Step Solution (one step per line)')}
            </label>
            <textarea
              value={solutionText}
              onChange={(e) => setSolutionText(e.target.value)}
              rows={6}
              spellCheck={false}
              className="w-full flex-1 px-3.5 py-2.5 rounded-lg border border-[#E2E8F0] dark:border-[#262A33] bg-[#FFFFFF] dark:bg-[#0B0C0E] font-mono text-xs text-[#0F172A] dark:text-[#F4F1EA] focus:outline-none focus:border-[#1D4ED8] resize-y"
              placeholder={'Дано: 2*x + 4 = 10\n2*x = 6\nОтвет: x = 3'}
            />
          </div>

          <div className="flex items-center justify-between gap-3">
            <span className="text-[11px] text-[#64748B] dark:text-[#94A3B8]">
              {tr(
                'Детерминированный разбор AST, ОДЗ, переходов и размерностей СИ.',
                'AST, ОДЗ, шилжилт болон СИ нэгжийн детерминистик шалгалт.',
                'Deterministic AST, domain bounds, transition, and SI dimension audit.'
              )}
            </span>
            <button
              type="submit"
              disabled={!solutionText.trim() || loading}
              className="px-4 py-2 rounded-lg bg-[#1D4ED8] hover:bg-[#1E40AF] disabled:opacity-40 text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
            >
              <Play className="w-3.5 h-3.5" />
              <span>{loading ? tr('Проверка...', 'Шалгаж байна...', 'Verifying...') : tr('Проверить шаги', 'Алхмуудыг шалгах', 'Verify Steps')}</span>
            </button>
          </div>
        </div>
      </form>

      {report && (
        <div className="space-y-5 pt-2 border-t border-[#E2E8F0] dark:border-[#262A33]">
          {/* Verdict Summary */}
          <div className="p-4 rounded-xl border border-[#E2E8F0] dark:border-[#262A33] bg-[#F8FAFC] dark:bg-[#0B0C0E] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-start gap-2.5">
              {renderVerdictIcon(report.verdict)}
              <div className="space-y-1 text-xs">
                <div className="font-semibold text-[#0F172A] dark:text-[#F4F1EA]">
                  {report.verdictSummary}
                </div>
                <div className="font-mono text-[11px] text-[#64748B] dark:text-[#94A3B8] tabular-nums">
                  {report.reproChecksum} · {tr('Проверено шагов', 'Баталгаажсан алхам', 'Verified steps')}:{' '}
                  {report.verifiedStepsCount}/{report.totalSteps}
                  {report.firstErrorStepNumber !== null
                    ? ` · ${tr('Первая ошибка: шаг', 'Эхний алдаа: алхам', 'First error: step')} #${report.firstErrorStepNumber}`
                    : report.firstUnverifiedStepNumber !== null
                    ? ` · ${tr('Первый пробел: шаг', 'Эхний цоорхой: алхам', 'First unverified: step')} #${report.firstUnverifiedStepNumber}`
                    : ''}
                </div>
              </div>
            </div>
            <div className="text-xs font-mono tabular-nums text-[#0F172A] dark:text-[#F4F1EA] shrink-0">
              {tr('Калибровка:', 'Калибровка:', 'Calibration:')} {report.confidenceCalibration.verifiedCoveragePct}%
            </div>
          </div>

          {/* Unstated Domain Assumptions */}
          {report.unstatedAssumptions.length > 0 && (
            <div className="p-4 rounded-xl border border-amber-500/35 bg-amber-500/[0.04] space-y-1.5 text-xs">
              <div className="font-semibold text-amber-800 dark:text-amber-300 flex items-center gap-1.5">
                <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                <span>
                  {tr(
                    `Обнаружены неоговорённые допущения (${report.unstatedAssumptions.length})`,
                    `Далд таамаглал илэрлээ (${report.unstatedAssumptions.length})`,
                    `Unstated Domain Assumptions Detected (${report.unstatedAssumptions.length})`
                  )}
                </span>
              </div>
              <ul className="space-y-1 text-[#475569] dark:text-[#B8B3A8]">
                {report.unstatedAssumptions.map((a, idx) => (
                  <li key={idx} className="font-mono text-[11px]">
                    • {a.condition} — {a.note}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Step-by-Step Dependency & Transition Audit */}
          <div className="space-y-2.5">
            <div className="text-xs font-semibold text-[#0F172A] dark:text-[#F4F1EA] flex items-center gap-1.5">
              <GitBranch className="w-3.5 h-3.5 text-[#1D4ED8] dark:text-[#3B82F6]" />
              <span>
                {tr(
                  'Граф зависимостей и пошаговый аудит',
                  'Хамаарлын граф ба алхмын шалгалт',
                  'Dependency Graph & Step Audit'
                )}
              </span>
            </div>

            <div className="space-y-2">
              {report.steps.map((step) => {
                const stateCls =
                  step.status === 'verified' || step.status === 'si_verified'
                    ? 'text-[#059669] dark:text-[#34D399]'
                    : step.status === 'invalid'
                    ? 'text-rose-600 dark:text-rose-400'
                    : 'text-amber-700 dark:text-amber-300';
                const stateIcon =
                  step.status === 'verified' || step.status === 'si_verified' ? (
                    <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                  ) : step.status === 'invalid' ? (
                    <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                  ) : (
                    <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                  );

                return (
                  <div
                    key={step.stepNumber}
                    className="p-3.5 rounded-xl border border-[#E2E8F0] dark:border-[#262A33] bg-[#FFFFFF] dark:bg-[#0B0C0E] space-y-1.5 text-xs"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="font-mono text-[11px] text-[#64748B] dark:text-[#94A3B8] tabular-nums">
                        {tr('Шаг', 'Алхам', 'Step')} #{step.stepNumber} · {step.kind}
                        {step.dependsOn.length > 0
                          ? ` · ${tr('зависит от', 'хамаарал', 'depends on')}: ${step.dependsOn.map((d) => `#${d}`).join(', ')}`
                          : ''}
                      </div>
                      <div className={`flex items-center gap-1 font-medium text-[11px] ${stateCls}`}>
                        {stateIcon}
                        <span>{step.transitionStatus}</span>
                      </div>
                    </div>

                    <div className="font-mono text-xs text-[#0F172A] dark:text-[#F4F1EA]">
                      {step.rawText}
                    </div>

                    <div className="text-[11px] text-[#475569] dark:text-[#B8B3A8]">
                      {step.transitionNote}
                    </div>

                    {step.counterexample && (
                      <div className="p-2.5 rounded-lg border border-rose-500/35 bg-rose-500/[0.05] text-[11px] font-mono text-rose-700 dark:text-rose-300">
                        {tr('Контрпример:', 'Сөрөг жишээ:', 'Counterexample:')} {step.counterexample.description}
                      </div>
                    )}

                    {step.issues.length > 0 && (
                      <ul className="space-y-0.5 text-[11px] text-amber-800 dark:text-amber-300">
                        {step.issues.map((iss, i) => (
                          <li key={i}>— {iss}</li>
                        ))}
                      </ul>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* 5-Layer Verification Matrix */}
          <div className="space-y-2">
            <div className="text-xs font-semibold text-[#0F172A] dark:text-[#F4F1EA]">
              {tr(
                '5 уровней проверки (строгое разделение эвристики и формального доказательства)',
                'Баталгаажуулалтын 5 давхарга',
                '5-Layer Verification Breakdown'
              )}
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-[#E2E8F0] dark:border-[#262A33] text-[#64748B] dark:text-[#94A3B8]">
                    <th className="py-2 pr-4 font-medium">{tr('Уровень', 'Давхарга', 'Layer')}</th>
                    <th className="py-2 pr-4 font-medium">{tr('Статус', 'Төлөв', 'Status')}</th>
                    <th className="py-2 pr-4 font-medium">{tr('Метод', 'Арга', 'Method')}</th>
                    <th className="py-2 font-medium">{tr('Результат / Ограничения', 'Үр дүн / Хязгаарлалт', 'Outcome / Scope')}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2E8F0]/70 dark:divide-[#262A33]/70">
                  {report.verificationLayers.map((layer) => {
                    const meta = getLayerStatusMeta(layer.status);
                    return (
                      <tr key={layer.layer}>
                        <td className="py-2 pr-4 font-semibold text-[#0F172A] dark:text-[#F4F1EA] whitespace-nowrap">
                          {layer.label}
                        </td>
                        <td className={`py-2 pr-4 whitespace-nowrap ${meta.cls}`}>
                          <span className="inline-flex items-center gap-1 font-medium">
                            {meta.icon}
                            <span>{meta.label}</span>
                          </span>
                        </td>
                        <td className="py-2 pr-4 font-mono text-[11px] text-[#475569] dark:text-[#B8B3A8]">
                          {layer.method}
                        </td>
                        <td className="py-2 text-[11px] text-[#475569] dark:text-[#B8B3A8]">
                          {layer.detail}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* Calibration & Honest Conclusion */}
          <div className="p-3.5 rounded-xl border border-[#E2E8F0] dark:border-[#262A33] bg-[#F8FAFC] dark:bg-[#0B0C0E] text-[11px] text-[#475569] dark:text-[#B8B3A8] space-y-1">
            <div className="font-semibold text-[#0F172A] dark:text-[#F4F1EA]">
              {report.conclusionNote}
            </div>
            <div>{report.confidenceCalibration.verdictNote}</div>
          </div>
        </div>
      )}
    </div>
  );
};
