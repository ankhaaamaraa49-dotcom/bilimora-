import React, { useState, useEffect } from 'react';
import {
  Play,
  Sparkles,
  CheckCircle2,
  Compass,
  Eye,
  EyeOff,
  AlertCircle,
} from 'lucide-react';
import type {
  MentalSimulationScenario,
  MentalSimulationEvaluation,
  SimulationDataPoint,
} from '../../types.ts';
import { apiFetch } from '../../services/apiClient.ts';
import { ScientificMarkdown } from '../ScientificMarkdown.tsx';

interface MentalSimulationTabProps {
  scenarios: MentalSimulationScenario[];
  onOpenAiTeacher: (prompt?: string) => void;
  onEvaluationComplete?: () => void;
}

export const MentalSimulationTab: React.FC<MentalSimulationTabProps> = ({
  scenarios,
  onOpenAiTeacher,
  onEvaluationComplete,
}) => {
  const [selectedScenarioId, setSelectedScenarioId] = useState<string>(
    scenarios[0]?.id || 'pendulum_period'
  );
  const activeScenario =
    scenarios.find((s) => s.id === selectedScenarioId) || scenarios[0];

  const [paramValues, setParamValues] = useState<Record<string, number>>({});
  const [observationHistory, setObservationHistory] = useState<SimulationDataPoint[]>([]);
  const [studentHypothesis, setStudentHypothesis] = useState('');
  const [derivedFormula, setDerivedFormula] = useState('');
  const [reasoningTrace, setReasoningTrace] = useState('');
  const [showPatternHint, setShowPatternHint] = useState(false);
  const [evaluating, setEvaluating] = useState(false);
  const [evalResult, setEvalResult] = useState<MentalSimulationEvaluation | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (activeScenario) {
      const defaults: Record<string, number> = {};
      activeScenario.parameters.forEach((p) => {
        defaults[p.name] = p.defaultValue;
      });
      setParamValues(defaults);
      setObservationHistory(activeScenario.sampleObservations || []);
      setEvalResult(null);
      setStudentHypothesis('');
      setDerivedFormula('');
      setReasoningTrace('');
      setShowPatternHint(false);
      setErrorMsg(null);
    }
  }, [selectedScenarioId, activeScenario]);

  const handleRunSimulation = async () => {
    if (!activeScenario) return;
    setErrorMsg(null);
    try {
      const data = await apiFetch<{ result: SimulationDataPoint }>('/api/simulation/run', {
        method: 'POST',
        body: {
          scenarioId: activeScenario.id,
          inputs: paramValues,
        },
      });
      if (data.result) {
        setObservationHistory((prev) => [data.result, ...prev.slice(0, 9)]);
      }
    } catch (err: any) {
      setErrorMsg(err?.message || 'Ошибка симуляции');
    }
  };

  const handleEvaluateHypothesis = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeScenario || !studentHypothesis.trim() || evaluating) return;
    setEvaluating(true);
    setErrorMsg(null);
    try {
      const data = await apiFetch<{ evaluation?: MentalSimulationEvaluation }>(
        '/api/simulation/evaluate',
        {
          method: 'POST',
          body: {
            scenarioId: activeScenario.id,
            studentHypothesis: studentHypothesis.trim(),
            derivedFormulaCandidate: derivedFormula.trim() || undefined,
            reasoningTrace: reasoningTrace.trim() || studentHypothesis.trim(),
          },
        }
      );
      if (data.evaluation) {
        setEvalResult(data.evaluation);
        onEvaluationComplete?.();
      }
    } catch (err: any) {
      setErrorMsg(err?.message || 'Ошибка проверки гипотезы');
    } finally {
      setEvaluating(false);
    }
  };

  const canRevealCanonicalFormula =
    Boolean(evalResult?.patternRecognitionPassed) &&
    evalResult?.formulaDerivationQuality !== 'needs_revision';

  return (
    <div className="space-y-8 animate-fadeIn">
      {/* Intro Header */}
      <div className="p-6 rounded-2xl border border-[#E2E8F0] dark:border-[#262A33] bg-gradient-to-br from-white via-white to-[#F6F4EE] dark:from-[#121418] dark:via-[#121418] dark:to-[#171A21] space-y-3">
        <div className="flex items-center gap-2 text-[#1D4ED8] dark:text-[#3B82F6] font-mono text-xs uppercase tracking-wider">
          <Compass className="w-4 h-4" />
          <span>Mental Simulation Engine · Самостоятельный вывод законов</span>
        </div>
        <h3 className="font-serif text-2xl font-bold text-[#0F172A] dark:text-[#F4F1EA]">
          Открывай формулы самостоятельно, а не заучивай готовые
        </h3>
        <p className="text-xs sm:text-sm text-[#475569] dark:text-[#B8B3A8] max-w-3xl leading-relaxed">
          Научный метод начинается с наблюдения и мысленного эксперимента. Изменяйте входные параметры, наблюдайте за поведением системы, формулируйте гипотезу и самостоятельно выводите математический закон природы.
        </p>
      </div>

      {/* Scenario Selector Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-2">
        {scenarios.map((sc) => (
          <button
            key={sc.id}
            type="button"
            onClick={() => setSelectedScenarioId(sc.id)}
            className={`px-4 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer border ${
              selectedScenarioId === sc.id
                ? 'bg-[#1D4ED8] dark:bg-[#3B82F6] text-white border-transparent'
                : 'bg-white dark:bg-[#121418] border-[#E2E8F0] dark:border-[#262A33] text-[#475569] dark:text-[#B8B3A8] hover:text-[#0F172A] dark:hover:text-[#F4F1EA]'
            }`}
          >
            {sc.title}
          </button>
        ))}
      </div>

      {activeScenario && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Left Column: Interactive Simulation Sandbox & Observation Table */}
          <div className="lg:col-span-5 space-y-6">
            <div className="p-6 rounded-2xl border border-[#E2E8F0] dark:border-[#262A33] bg-white dark:bg-[#121418] space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-mono uppercase tracking-wider text-[#64748B] dark:text-[#848077]">
                  Лаборатория параметров
                </span>
                <span className="text-xs px-2.5 py-0.5 rounded-full bg-[#1D4ED8]/10 text-[#1D4ED8] dark:text-[#3B82F6] font-semibold">
                  {activeScenario.domain.toUpperCase()}
                </span>
              </div>

              <div>
                <h4 className="font-serif text-lg font-bold text-[#0F172A] dark:text-[#F4F1EA]">
                  {activeScenario.title}
                </h4>
                <p className="mt-1 text-xs text-[#475569] dark:text-[#B8B3A8]">
                  {activeScenario.description}
                </p>
              </div>

              <div className="p-3.5 rounded-xl bg-[#F6F4EE] dark:bg-[#171A21] text-xs text-[#1D4ED8] dark:text-[#3B82F6] font-semibold">
                Вопрос исследования: {activeScenario.coreQuestion}
              </div>

              {/* Sliders */}
              <div className="space-y-4 pt-2">
                {activeScenario.parameters.map((param) => {
                  const val = paramValues[param.name] ?? param.defaultValue;
                  const inputId = `sim-param-${activeScenario.id}-${param.name}`;
                  return (
                    <div key={param.name} className="space-y-1.5">
                      <div className="flex justify-between text-xs">
                        <label
                          htmlFor={inputId}
                          className="font-medium text-[#0F172A] dark:text-[#F4F1EA]"
                        >
                          {param.label}
                        </label>
                        <span className="font-mono font-bold text-[#1D4ED8] dark:text-[#3B82F6]">
                          {val} {param.unit || ''}
                        </span>
                      </div>
                      <input
                        id={inputId}
                        type="range"
                        min={param.min}
                        max={param.max}
                        step={param.step}
                        value={val}
                        aria-label={param.label}
                        onChange={(e) =>
                          setParamValues({
                            ...paramValues,
                            [param.name]: Number(e.target.value),
                          })
                        }
                        className="w-full accent-[#1D4ED8] dark:accent-[#3B82F6] cursor-pointer"
                      />
                    </div>
                  );
                })}

                <button
                  type="button"
                  onClick={handleRunSimulation}
                  className="w-full py-2.5 rounded-xl bg-[#1D4ED8] dark:bg-[#3B82F6] hover:bg-[#1E40AF] dark:hover:bg-[#2563EB] text-white text-xs font-semibold flex items-center justify-center gap-2 cursor-pointer transition-colors"
                >
                  <Play className="w-3.5 h-3.5 fill-current" />
                  <span>Запустить измерение и занести в таблицу</span>
                </button>
              </div>
            </div>

            {/* Observation Table */}
            <div className="p-6 rounded-2xl border border-[#E2E8F0] dark:border-[#262A33] bg-white dark:bg-[#121418] space-y-3">
              <div className="flex items-center justify-between">
                <h5 className="font-serif text-sm font-bold text-[#0F172A] dark:text-[#F4F1EA]">
                  Журнал наблюдений
                </h5>
                <span className="text-[11px] text-[#64748B] dark:text-[#848077]">
                  {observationHistory.length} записей
                </span>
              </div>

              <div className="overflow-x-auto max-h-56 overflow-y-auto border border-[#E2E8F0]/60 dark:border-[#262A33] rounded-xl">
                <table className="w-full text-left text-xs">
                  <thead className="bg-[#F6F4EE] dark:bg-[#171A21] text-[#64748B] dark:text-[#848077] sticky top-0 font-mono text-[11px]">
                    <tr>
                      <th className="p-2.5">Входные данные</th>
                      <th className="p-2.5">Результат</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E2E8F0]/60 dark:divide-[#262A33]">
                    {observationHistory.map((obs, idx) => (
                      <tr key={idx} className="hover:bg-[#FBF9F5] dark:hover:bg-[#16181D]">
                        <td className="p-2.5 font-mono text-[11px] text-[#475569] dark:text-[#B8B3A8]">
                          {Object.entries(obs.inputs)
                            .map(([k, v]) => `${k}=${v}`)
                            .join(', ')}
                        </td>
                        <td className="p-2.5 font-mono text-[11px] font-bold text-[#0F172A] dark:text-[#F4F1EA]">
                          {Object.entries(obs.outputs)
                            .map(([k, v]) => `${k}: ${v}`)
                            .join(', ')}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Human-First Hint Disclosure */}
              <div className="pt-1 space-y-2">
                <button
                  type="button"
                  onClick={() => setShowPatternHint((prev) => !prev)}
                  className="text-[11px] font-semibold text-amber-700 dark:text-amber-300 hover:underline flex items-center gap-1.5 cursor-pointer"
                >
                  {showPatternHint ? (
                    <EyeOff className="w-3.5 h-3.5" />
                  ) : (
                    <Eye className="w-3.5 h-3.5" />
                  )}
                  <span>
                    {showPatternHint
                      ? 'Скрыть подсказку наблюдателя'
                      : 'Показать подсказку наблюдателя (если зашли в тупик)'}
                  </span>
                </button>

                {showPatternHint && (
                  <div className="p-3 rounded-xl bg-amber-500/5 border border-amber-500/30 text-[11px] text-amber-800 dark:text-amber-300 leading-relaxed animate-fadeIn">
                    <strong>Подсказка наблюдателя:</strong> {activeScenario.targetPatternHint}
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Right Column: Hypothesis & Formula Derivation Studio */}
          <div className="lg:col-span-7 space-y-6">
            <div className="p-6 rounded-2xl border border-[#E2E8F0] dark:border-[#262A33] bg-white dark:bg-[#121418] space-y-4">
              <h4 className="font-serif text-lg font-bold text-[#0F172A] dark:text-[#F4F1EA] flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-[#1D4ED8] dark:text-[#3B82F6]" />
                <span>Студия вывода формулы и проверки гипотез</span>
              </h4>

              <form onSubmit={handleEvaluateHypothesis} className="space-y-4">
                <div>
                  <label
                    htmlFor="sim-hypothesis-input"
                    className="block text-xs font-semibold text-[#0F172A] dark:text-[#F4F1EA] mb-1"
                  >
                    1. Ваша гипотеза о закономерности (что вы заметили в данных?):
                  </label>
                  <textarea
                    id="sim-hypothesis-input"
                    value={studentHypothesis}
                    onChange={(e) => setStudentHypothesis(e.target.value)}
                    placeholder="Например: Я заметил, что при увеличении длины в 4 раза период удваивается, а масса груза вообще не влияет..."
                    rows={3}
                    className="w-full p-3 text-xs rounded-xl border border-[#E2E8F0] dark:border-[#262A33] bg-[#FBF9F5] dark:bg-[#1A1D23] text-[#0F172A] dark:text-[#F4F1EA] focus:outline-none focus:ring-1 focus:ring-[#1D4ED8]"
                  />
                </div>

                <div>
                  <label
                    htmlFor="sim-formula-input"
                    className="block text-xs font-semibold text-[#0F172A] dark:text-[#F4F1EA] mb-1"
                  >
                    2. Выведенная вами формула (кандидат математического закона):
                  </label>
                  <input
                    id="sim-formula-input"
                    type="text"
                    value={derivedFormula}
                    onChange={(e) => setDerivedFormula(e.target.value)}
                    placeholder="Например: T = 2 * pi * sqrt(L / g) или S = n*(n+1)/2"
                    className="w-full px-3 py-2 text-xs font-mono rounded-xl border border-[#E2E8F0] dark:border-[#262A33] bg-[#FBF9F5] dark:bg-[#1A1D23] text-[#0F172A] dark:text-[#F4F1EA] focus:outline-none focus:ring-1 focus:ring-[#1D4ED8]"
                  />
                </div>

                <div>
                  <label
                    htmlFor="sim-reasoning-input"
                    className="block text-xs font-semibold text-[#0F172A] dark:text-[#F4F1EA] mb-1"
                  >
                    3. Мысленная проверка пределов и допущений:
                  </label>
                  <textarea
                    id="sim-reasoning-input"
                    value={reasoningTrace}
                    onChange={(e) => setReasoningTrace(e.target.value)}
                    placeholder="Что произойдёт при стремлении параметра к нулю или бесконечности? В каких границах модель верна?"
                    rows={2}
                    className="w-full p-3 text-xs rounded-xl border border-[#E2E8F0] dark:border-[#262A33] bg-[#FBF9F5] dark:bg-[#1A1D23] text-[#0F172A] dark:text-[#F4F1EA] focus:outline-none focus:ring-1 focus:ring-[#1D4ED8]"
                  />
                </div>

                <div className="flex items-center justify-between pt-2">
                  <button
                    type="button"
                    onClick={() =>
                      onOpenAiTeacher(
                        `Архи, разберём физический смысл сценария: ${activeScenario.title}. Задай мне Сократовский вопрос по таблице наблюдений.`
                      )
                    }
                    className="text-xs text-[#1D4ED8] dark:text-[#3B82F6] hover:underline cursor-pointer"
                  >
                    Обсудить закономерность с Архи в диалоге
                  </button>

                  <button
                    type="submit"
                    disabled={evaluating || !studentHypothesis.trim()}
                    className="px-5 py-2.5 rounded-xl bg-[#1D4ED8] dark:bg-[#3B82F6] hover:bg-[#1E40AF] dark:hover:bg-[#2563EB] text-white text-xs font-semibold flex items-center gap-2 cursor-pointer transition-colors disabled:opacity-50"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>{evaluating ? 'Анализирую вывод...' : 'Проверить гипотезу и формулу'}</span>
                  </button>
                </div>
              </form>

              {errorMsg && (
                <div className="p-3 rounded-lg border border-red-500/40 bg-red-500/5 text-xs text-red-600 dark:text-red-400">
                  {errorMsg}
                </div>
              )}

              {/* Evaluation Card */}
              {evalResult && (
                <div
                  className={`p-5 rounded-2xl border space-y-4 text-xs animate-fadeIn ${
                    canRevealCanonicalFormula
                      ? 'border-emerald-500/40 bg-emerald-500/5'
                      : 'border-amber-500/40 bg-amber-500/5'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <div
                      className={`flex items-center gap-2 font-bold text-sm ${
                        canRevealCanonicalFormula
                          ? 'text-emerald-700 dark:text-emerald-400'
                          : 'text-amber-700 dark:text-amber-400'
                      }`}
                    >
                      {canRevealCanonicalFormula ? (
                        <CheckCircle2 className="w-4 h-4" />
                      ) : (
                        <AlertCircle className="w-4 h-4" />
                      )}
                      <span>Оценка самостоятельного вывода: {evalResult.hypothesisSoundnessScore}/100</span>
                    </div>
                    <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-white dark:bg-[#121418] border border-[#E2E8F0] dark:border-[#262A33] text-[#0F172A] dark:text-[#F4F1EA]">
                      Качество: {evalResult.formulaDerivationQuality.toUpperCase()}
                    </span>
                  </div>

                  <div className="space-y-1.5">
                    <div className="font-semibold text-[#0F172A] dark:text-[#F4F1EA]">
                      Анализ гипотезы:
                    </div>
                    <ul className="list-disc pl-4 space-y-1 text-[#475569] dark:text-[#B8B3A8]">
                      {evalResult.feedback.map((f, i) => (
                        <li key={i}>{f}</li>
                      ))}
                    </ul>
                  </div>

                  <div className="p-3.5 rounded-xl bg-white dark:bg-[#121418] border border-[#E2E8F0] dark:border-[#262A33] space-y-1.5">
                    <div className="font-semibold text-[#1D4ED8] dark:text-[#3B82F6]">
                      Сократовский вопрос Архи для следующего шага:
                    </div>
                    <p className="text-[#0F172A] dark:text-[#F4F1EA] italic">
                      «{evalResult.socraticNextPrompt}»
                    </p>
                  </div>

                  {canRevealCanonicalFormula ? (
                    <div className="p-3 rounded-xl bg-[#F6F4EE] dark:bg-[#171A21] text-[11px] text-[#64748B] dark:text-[#848077] flex flex-wrap items-center justify-between gap-2">
                      <span>Канонический закон природы (открыт после успешного вывода):</span>
                      <span className="font-mono font-bold text-[#0F172A] dark:text-[#F4F1EA]">
                        <ScientificMarkdown content={`$${activeScenario.canonicalFormula}$`} inlineOnly />
                      </span>
                    </div>
                  ) : (
                    <div className="p-3 rounded-xl bg-[#F6F4EE] dark:bg-[#171A21] text-[11px] text-[#475569] dark:text-[#B8B3A8]">
                      Каноническая формула скрыта по принципу <strong>Human First</strong>: проведите ещё 2 замера в лаборатории параметров, проверьте зависимость в таблице и уточните формулу самостоятельно.
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
