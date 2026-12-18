import React, { useState, useEffect } from 'react';
import {
  Play,
  Sparkles,
  CheckCircle2,
  Compass,
  Eye,
  EyeOff,
  AlertCircle,
  Download,
} from 'lucide-react';
import type {
  MentalSimulationScenario,
  MentalSimulationEvaluation,
  SimulationDataPoint,
} from '../../types.ts';
import { apiFetch } from '../../services/apiClient.ts';
import { ScientificMarkdown } from '../ScientificMarkdown.tsx';

export interface SimulationPreset {
  token: number;
  scenarioId: string;
  hypothesis?: string;
  formula?: string;
  reasoning?: string;
  confidencePercent?: number;
}

interface MentalSimulationTabProps {
  scenarios: MentalSimulationScenario[];
  simulationPreset?: SimulationPreset | null;
  onOpenAiTeacher: (prompt?: string) => void;
  onEvaluationComplete?: () => void;
}

const renderScenarioSchematic = (
  scenarioId: string,
  params: Record<string, number>
): React.ReactNode => {
  switch (scenarioId) {
    case 'newton_second_law': {
      const f = Number(params.force ?? params.F ?? 12);
      const m = Math.max(0.5, Number(params.mass ?? params.m ?? 4));
      const a = f / m;
      const arrowLen = Math.min(100, Math.max(22, (f / 80) * 95));
      const boxW = Math.min(64, Math.max(28, 24 + (m / 20) * 38));
      return (
        <svg viewBox="0 0 320 112" className="w-full h-28 rounded-xl bg-[#F8FAFC] dark:bg-[#0B0C0E] border border-[#E2E8F0] dark:border-[#262A33]" role="img" aria-label="Схема ровера и вектора силы">
          <line x1="20" y1="88" x2="300" y2="88" stroke="currentColor" className="text-[#CBD5E1] dark:text-[#334155]" strokeWidth="2" />
          <rect x={85 - boxW / 2} y={82 - boxW * 0.65} width={boxW} height={boxW * 0.65} rx="6" className="fill-[#1D4ED8]/15 dark:fill-[#3B82F6]/20 stroke-[#1D4ED8] dark:stroke-[#3B82F6]" strokeWidth="2" />
          <circle cx={85 - boxW * 0.28} cy="84" r="5" className="fill-[#0F172A] dark:fill-[#F4F1EA]" />
          <circle cx={85 + boxW * 0.28} cy="84" r="5" className="fill-[#0F172A] dark:fill-[#F4F1EA]" />
          <text x="85" y={82 - boxW * 0.32} textAnchor="middle" dominantBaseline="middle" className="fill-[#0F172A] dark:fill-[#F4F1EA] text-[10px] font-mono font-bold">
            m={m}
          </text>
          <line x1={85 + boxW / 2 + 4} y1={82 - boxW * 0.32} x2={85 + boxW / 2 + 4 + arrowLen} y2={82 - boxW * 0.32} stroke="#059669" strokeWidth="3" />
          <polygon points={`${85 + boxW / 2 + 4 + arrowLen},${82 - boxW * 0.32 - 5} ${85 + boxW / 2 + 13 + arrowLen},${82 - boxW * 0.32} ${85 + boxW / 2 + 4 + arrowLen},${82 - boxW * 0.32 + 5}`} fill="#059669" />
          <text x={85 + boxW / 2 + 8} y={82 - boxW * 0.32 - 10} className="fill-[#059669] dark:fill-[#34D399] text-[10px] font-mono font-bold">
            F = {f} Н
          </text>
          <text x="292" y="24" textAnchor="end" className="fill-[#64748B] dark:fill-[#94A3B8] text-[10px] font-mono">
            Отклик: a ≈ {a.toFixed(2)} м/с²
          </text>
        </svg>
      );
    }
    case 'pendulum_period': {
      const len = Number(params.length ?? params.L ?? 1);
      const g = Number(params.gravity ?? params.g ?? 9.81);
      const ropePx = Math.min(64, Math.max(26, 22 + (len / 16) * 42));
      return (
        <svg viewBox="0 0 320 112" className="w-full h-28 rounded-xl bg-[#F8FAFC] dark:bg-[#0B0C0E] border border-[#E2E8F0] dark:border-[#262A33]" role="img" aria-label="Схема математического маятника">
          <line x1="90" y1="14" x2="230" y2="14" stroke="currentColor" className="text-[#94A3B8]" strokeWidth="3" />
          <line x1="160" y1="14" x2="188" y2={14 + ropePx} stroke="#1D4ED8" strokeWidth="2" />
          <line x1="160" y1="14" x2="160" y2={14 + ropePx} stroke="currentColor" className="text-[#CBD5E1] dark:text-[#334155]" strokeDasharray="3 3" strokeWidth="1" />
          <circle cx="188" cy={14 + ropePx} r="9" className="fill-[#1D4ED8] dark:fill-[#3B82F6]" />
          <text x="16" y="28" className="fill-[#475569] dark:fill-[#94A3B8] text-[10px] font-mono">L = {len} м</text>
          <text x="16" y="44" className="fill-[#475569] dark:fill-[#94A3B8] text-[10px] font-mono">g = {g} м/с²</text>
          <text x="304" y="28" textAnchor="end" className="fill-[#1D4ED8] dark:fill-[#3B82F6] text-[10px] font-mono font-semibold">малые углы</text>
        </svg>
      );
    }
    case 'kepler_third_law': {
      const r = Number(params.semiMajorAxis ?? params.R ?? 1);
      const m = Number(params.starMass ?? params.M ?? 1);
      const rx = Math.min(115, Math.max(36, 32 + (r / 40) * 80));
      const ry = rx * 0.36;
      const starR = Math.min(16, Math.max(7, 6 + m * 2.2));
      return (
        <svg viewBox="0 0 320 112" className="w-full h-28 rounded-xl bg-[#F8FAFC] dark:bg-[#0B0C0E] border border-[#E2E8F0] dark:border-[#262A33]" role="img" aria-label="Схема орбиты планеты вокруг звезды">
          <ellipse cx="160" cy="56" rx={rx} ry={ry} fill="none" stroke="currentColor" className="text-[#94A3B8]" strokeDasharray="4 3" strokeWidth="1.5" />
          <circle cx="160" cy="56" r={starR} fill="#F59E0B" />
          <circle cx={160 + rx} cy="56" r="5.5" className="fill-[#1D4ED8] dark:fill-[#3B82F6]" />
          <text x="14" y="22" className="fill-[#475569] dark:fill-[#94A3B8] text-[10px] font-mono">a = {r} а.е.</text>
          <text x="14" y="38" className="fill-[#475569] dark:fill-[#94A3B8] text-[10px] font-mono">M★ = {m} M☉</text>
        </svg>
      );
    }
    case 'ideal_gas_law': {
      const t = Number(params.temperature ?? params.T ?? 300);
      const v = Number(params.volume ?? params.V ?? 0.1);
      const pistonY = Math.min(72, Math.max(22, 76 - (Math.min(v, 2.0) / 2.0) * 50));
      return (
        <svg viewBox="0 0 320 112" className="w-full h-28 rounded-xl bg-[#F8FAFC] dark:bg-[#0B0C0E] border border-[#E2E8F0] dark:border-[#262A33]" role="img" aria-label="Схема цилиндра идеального газа под поршнем">
          <rect x="120" y="16" width="80" height="80" fill="none" stroke="currentColor" className="text-[#64748B]" strokeWidth="2" />
          <rect x="122" y={pistonY} width="76" height={96 - pistonY - 2} className="fill-[#1D4ED8]/15 dark:fill-[#3B82F6]/20" />
          <rect x="121" y={pistonY - 6} width="78" height="6" className="fill-[#475569] dark:fill-[#94A3B8]" />
          <line x1="160" y1="4" x2="160" y2={pistonY - 6} stroke="currentColor" className="text-[#475569]" strokeWidth="3" />
          <text x="14" y="28" className="fill-[#475569] dark:fill-[#94A3B8] text-[10px] font-mono">T = {t} K</text>
          <text x="14" y="44" className="fill-[#475569] dark:fill-[#94A3B8] text-[10px] font-mono">V = {v} м³</text>
        </svg>
      );
    }
    default: {
      const entries = Object.entries(params).slice(0, 3);
      return (
        <svg viewBox="0 0 320 96" className="w-full h-24 rounded-xl bg-[#F8FAFC] dark:bg-[#0B0C0E] border border-[#E2E8F0] dark:border-[#262A33]" role="img" aria-label="Схема экспериментальных параметров">
          <path d="M 24 72 Q 110 22, 195 54 T 296 28" fill="none" stroke="#1D4ED8" strokeWidth="2.2" />
          <circle cx="110" cy="40" r="4.5" fill="#1D4ED8" />
          <circle cx="195" cy="54" r="4.5" fill="#059669" />
          <text x="16" y="20" className="fill-[#64748B] dark:fill-[#94A3B8] text-[10px] font-mono">
            {entries.map(([k, v]) => `${k}=${v}`).join(' · ') || 'Параметры модели'}
          </text>
        </svg>
      );
    }
  }
};

export const MentalSimulationTab: React.FC<MentalSimulationTabProps> = ({
  scenarios,
  simulationPreset,
  onOpenAiTeacher,
  onEvaluationComplete,
}) => {
  const [selectedScenarioId, setSelectedScenarioId] = useState<string>(
    simulationPreset?.scenarioId || scenarios[0]?.id || 'pendulum_period'
  );
  const activeScenario =
    scenarios.find((s) => s.id === selectedScenarioId) || scenarios[0];

  const [paramValues, setParamValues] = useState<Record<string, number>>({});
  const [noisySensors, setNoisySensors] = useState(false);
  const [observationHistory, setObservationHistory] = useState<SimulationDataPoint[]>([]);
  const [studentHypothesis, setStudentHypothesis] = useState('');
  const [derivedFormula, setDerivedFormula] = useState('');
  const [reasoningTrace, setReasoningTrace] = useState('');
  const [confidencePercent, setConfidencePercent] = useState(65);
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
      setConfidencePercent(65);
      setShowPatternHint(false);
      setErrorMsg(null);
    }
  }, [selectedScenarioId, activeScenario]);

  useEffect(() => {
    if (!simulationPreset || simulationPreset.token <= 0) return;
    if (simulationPreset.scenarioId && simulationPreset.scenarioId !== selectedScenarioId) {
      setSelectedScenarioId(simulationPreset.scenarioId);
      return;
    }
    if (simulationPreset.hypothesis !== undefined) {
      setStudentHypothesis(simulationPreset.hypothesis);
    }
    if (simulationPreset.formula !== undefined) {
      setDerivedFormula(simulationPreset.formula);
    }
    if (simulationPreset.reasoning !== undefined) {
      setReasoningTrace(simulationPreset.reasoning);
    }
    if (typeof simulationPreset.confidencePercent === 'number') {
      setConfidencePercent(simulationPreset.confidencePercent);
    }
    setEvalResult(null);
    setErrorMsg(null);
  }, [simulationPreset, selectedScenarioId, activeScenario]);

  const handleRunSimulation = async () => {
    if (!activeScenario) return;
    setErrorMsg(null);
    try {
      const data = await apiFetch<{ result: SimulationDataPoint }>('/api/simulation/run', {
        method: 'POST',
        body: {
          scenarioId: activeScenario.id,
          inputs: paramValues,
          noisySensors,
        },
      });
      if (data.result) {
        setObservationHistory((prev) => [data.result, ...prev.slice(0, 14)]);
      }
    } catch (err: any) {
      setErrorMsg(err?.message || 'Ошибка симуляции');
    }
  };

  const handleExportCsv = () => {
    if (!activeScenario || observationHistory.length === 0) return;
    const inputKeys = Object.keys(observationHistory[0]?.inputs || {});
    const outputKeys = Object.keys(observationHistory[0]?.outputs || {});
    const header = [...inputKeys, ...outputKeys, 'note'].join(',');
    const rows = observationHistory.map((row) => {
      const ins = inputKeys.map((k) => row.inputs[k] ?? '');
      const outs = outputKeys.map((k) => row.outputs[k] ?? '');
      const note = `"${String(row.note || '').replace(/"/g, '""')}"`;
      return [...ins, ...outs, note].join(',');
    });
    const csv = [header, ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `bilimora-${activeScenario.id}-observations.csv`;
    link.click();
    URL.revokeObjectURL(url);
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
            confidencePercent,
            observations: observationHistory,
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

  const formulaCheck = evalResult?.verification?.formulaCheck;
  const formulaContradicted =
    Boolean(formulaCheck) && (!formulaCheck?.validSyntax || !formulaCheck?.matchesAllObservations);
  const canRevealCanonicalFormula =
    Boolean(evalResult?.patternRecognitionPassed) &&
    evalResult?.formulaDerivationQuality !== 'needs_revision' &&
    !formulaContradicted;

  return (
    <div className="space-y-8 animate-fadeIn">
      {/* Intro Header */}
      <div className="p-6 rounded-2xl border border-[#E2E8F0] dark:border-[#262A33] bg-gradient-to-br from-white via-white to-[#F6F4EE] dark:from-[#121418] dark:via-[#121418] dark:to-[#171A21] space-y-3">
        <div className="flex items-center gap-2 text-[#1D4ED8] dark:text-[#3B82F6] font-mono text-xs uppercase tracking-wider">
          <Compass className="w-4 h-4" />
          <span>Discovery Lab · Самостоятельный вывод законов</span>
        </div>
        <h3 className="font-serif text-2xl font-bold text-[#0F172A] dark:text-[#F4F1EA]">
          Открывай формулы самостоятельно, а не заучивай готовые
        </h3>
        <p className="text-xs sm:text-sm text-[#475569] dark:text-[#B8B3A8] max-w-3xl leading-relaxed">
          Научный метод начинается с наблюдения и проверки гипотез. Меняйте параметры среды, собирайте таблицу замеров, выводите формулу и проверяйте её фальсификатором — программа найдёт контрпример, если формула не сходится с экспериментом.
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
                <span className="text-[11px] font-mono uppercase tracking-wider text-[#1D4ED8] dark:text-[#3B82F6] font-semibold">
                  {activeScenario.domain}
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

              {/* Live SVG Physical Schematic */}
              {renderScenarioSchematic(activeScenario.id, paramValues)}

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
                        <span className="font-mono font-bold tabular-nums text-[#1D4ED8] dark:text-[#3B82F6]">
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

                <label className="flex items-center gap-2 text-xs text-[#475569] dark:text-[#B8B3A8] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={noisySensors}
                    onChange={(e) => setNoisySensors(e.target.checked)}
                    className="accent-[#1D4ED8]"
                  />
                  <span>Реалистичные датчики (±1.8% погрешность прибора)</span>
                </label>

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
              <div className="flex items-center justify-between gap-2">
                <h5 className="font-serif text-sm font-bold text-[#0F172A] dark:text-[#F4F1EA]">
                  Журнал наблюдений
                </h5>
                <div className="flex items-center gap-3">
                  <span className="text-[11px] font-mono tabular-nums text-[#64748B] dark:text-[#848077]">
                    {observationHistory.length} записей
                  </span>
                  <button
                    type="button"
                    onClick={handleExportCsv}
                    disabled={observationHistory.length === 0}
                    className="text-[11px] font-medium text-[#1D4ED8] dark:text-[#3B82F6] hover:underline flex items-center gap-1 cursor-pointer disabled:opacity-40"
                  >
                    <Download className="w-3 h-3" />
                    <span>CSV</span>
                  </button>
                </div>
              </div>

              <div className="overflow-x-auto max-h-56 overflow-y-auto border border-[#E2E8F0]/60 dark:border-[#262A33] rounded-xl">
                <table className="w-full text-left text-xs">
                  <thead className="bg-[#F6F4EE] dark:bg-[#171A21] text-[#64748B] dark:text-[#848077] sticky top-0 font-mono text-[11px]">
                    <tr>
                      <th className="p-2.5">Входные данные</th>
                      <th className="p-2.5">Результат</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E2E8F0]/60 dark:divide-[#262A33] tabular-nums">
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
                    placeholder="Например: При удвоении силы ускорение удваивается, а при росте массы оно уменьшается обратно пропорционально..."
                    rows={3}
                    className="w-full p-3 text-xs rounded-xl border border-[#E2E8F0] dark:border-[#262A33] bg-[#FBF9F5] dark:bg-[#1A1D23] text-[#0F172A] dark:text-[#F4F1EA] focus:outline-none focus:ring-1 focus:ring-[#1D4ED8]"
                  />
                </div>

                <div>
                  <label
                    htmlFor="sim-formula-input"
                    className="block text-xs font-semibold text-[#0F172A] dark:text-[#F4F1EA] mb-1"
                  >
                    2. Выведенная вами формула (AST-проверка против таблицы наблюдений):
                  </label>
                  <input
                    id="sim-formula-input"
                    type="text"
                    value={derivedFormula}
                    onChange={(e) => setDerivedFormula(e.target.value)}
                    placeholder="Например: a = F / m или T = 2 * pi * sqrt(L / g)"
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

                {/* Metacognitive Confidence Calibration Slider */}
                <div className="p-3.5 rounded-xl bg-[#F8FAFC] dark:bg-[#171A21] border border-[#E2E8F0]/80 dark:border-[#262A33] space-y-1.5">
                  <div className="flex justify-between text-xs">
                    <label htmlFor="sim-confidence-slider" className="font-semibold text-[#0F172A] dark:text-[#F4F1EA]">
                      4. Уверенность в вашей гипотезе до проверки (калибровка мышления)
                    </label>
                    <span className="font-mono font-bold tabular-nums text-[#1D4ED8] dark:text-[#3B82F6]">
                      {confidencePercent}%
                    </span>
                  </div>
                  <input
                    id="sim-confidence-slider"
                    type="range"
                    min={0}
                    max={100}
                    step={5}
                    value={confidencePercent}
                    onChange={(e) => setConfidencePercent(Number(e.target.value))}
                    className="w-full accent-[#1D4ED8] dark:accent-[#3B82F6] cursor-pointer"
                  />
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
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
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div
                      className={`flex items-center gap-2 font-bold text-sm tabular-nums ${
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

                  {/* Deterministic Counterexample Callout */}
                  {formulaCheck && !formulaCheck.matchesAllObservations && (
                    <div className="p-3.5 rounded-xl bg-white dark:bg-[#121418] border border-red-500/40 text-xs space-y-1">
                      <div className="font-semibold text-red-700 dark:text-red-400">
                        Фальсификация формулы по данным лаборатории
                      </div>
                      {formulaCheck.counterexample ? (
                        <p className="text-[#475569] dark:text-[#B8B3A8] font-mono tabular-nums">
                          В точке ({Object.entries(formulaCheck.counterexample.inputs).map(([k, v]) => `${k}=${v}`).join(', ')}) формула дала {formulaCheck.counterexample.predicted}, а наблюдение = {formulaCheck.counterexample.observed} (расхождение {formulaCheck.counterexample.relativeErrorPct}%).
                        </p>
                      ) : (
                        <p className="text-[#475569] dark:text-[#B8B3A8]">
                          {formulaCheck.parseError || 'Формула не прошла проверку на таблице наблюдений.'}
                        </p>
                      )}
                    </div>
                  )}

                  {evalResult.verification?.calibrationNote && (
                    <div className="p-3 rounded-xl bg-white dark:bg-[#121418] border border-[#E2E8F0] dark:border-[#262A33] text-[11px] text-[#475569] dark:text-[#B8B3A8]">
                      <strong>Калибровка уверенности:</strong> {evalResult.verification.calibrationNote}
                    </div>
                  )}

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
