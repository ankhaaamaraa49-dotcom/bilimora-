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
import { useLanguage } from '../../i18n/LanguageContext.tsx';
import { SIM_SCENARIOS_I18N } from '../../i18n/cognitiveTranslations.ts';
import { saveReproRecord } from '../../utils/bilimoraCoreStore.ts';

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

type TrFn = (ru: string, mn: string, en: string) => string;

const renderScenarioSchematic = (
  scenarioId: string,
  params: Record<string, number>,
  tr: TrFn
): React.ReactNode => {
  switch (scenarioId) {
    case 'newton_second_law': {
      const f = Number(params.force ?? params.F ?? 12);
      const m = Math.max(0.5, Number(params.mass ?? params.m ?? 4));
      const a = f / m;
      const arrowLen = Math.min(100, Math.max(22, (f / 80) * 95));
      const boxW = Math.min(64, Math.max(28, 24 + (m / 20) * 38));
      return (
        <svg viewBox="0 0 320 112" className="w-full h-28 rounded-xl bg-[#F8FAFC] dark:bg-[#0B0C0E] border border-[#E2E8F0] dark:border-[#262A33]" role="img" aria-label={tr('Схема ровера и вектора силы', 'Ровер ба хүчний векторын схем', 'Rover and force vector schematic')}>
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
            F = {f} {tr('Н', 'Н', 'N')}
          </text>
          <text x="292" y="24" textAnchor="end" className="fill-[#64748B] dark:fill-[#94A3B8] text-[10px] font-mono">
            {tr('Отклик:', 'Хариу:', 'Response:')} a ≈ {a.toFixed(2)} {tr('м/с²', 'м/с²', 'm/s²')}
          </text>
        </svg>
      );
    }
    case 'pendulum_period': {
      const len = Number(params.length ?? params.L ?? 1);
      const g = Number(params.gravity ?? params.g ?? 9.81);
      const ropePx = Math.min(64, Math.max(26, 22 + (len / 16) * 42));
      return (
        <svg viewBox="0 0 320 112" className="w-full h-28 rounded-xl bg-[#F8FAFC] dark:bg-[#0B0C0E] border border-[#E2E8F0] dark:border-[#262A33]" role="img" aria-label={tr('Схема математического маятника', 'Математик дүүжингийн схем', 'Simple pendulum schematic')}>
          <line x1="90" y1="14" x2="230" y2="14" stroke="currentColor" className="text-[#94A3B8]" strokeWidth="3" />
          <line x1="160" y1="14" x2="188" y2={14 + ropePx} stroke="#1D4ED8" strokeWidth="2" />
          <line x1="160" y1="14" x2="160" y2={14 + ropePx} stroke="currentColor" className="text-[#CBD5E1] dark:text-[#334155]" strokeDasharray="3 3" strokeWidth="1" />
          <circle cx="188" cy={14 + ropePx} r="9" className="fill-[#1D4ED8] dark:fill-[#3B82F6]" />
          <text x="16" y="28" className="fill-[#475569] dark:fill-[#94A3B8] text-[10px] font-mono">L = {len} {tr('м', 'м', 'm')}</text>
          <text x="16" y="44" className="fill-[#475569] dark:fill-[#94A3B8] text-[10px] font-mono">g = {g} {tr('м/с²', 'м/с²', 'm/s²')}</text>
          <text x="304" y="28" textAnchor="end" className="fill-[#1D4ED8] dark:fill-[#3B82F6] text-[10px] font-mono font-semibold">{tr('малые углы', 'бага өнцөг', 'small angles')}</text>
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
        <svg viewBox="0 0 320 112" className="w-full h-28 rounded-xl bg-[#F8FAFC] dark:bg-[#0B0C0E] border border-[#E2E8F0] dark:border-[#262A33]" role="img" aria-label={tr('Схема орбиты планеты вокруг звезды', 'Одны тойрон дахь гаригийн тойрог замын схем', 'Planetary orbit schematic')}>
          <ellipse cx="160" cy="56" rx={rx} ry={ry} fill="none" stroke="currentColor" className="text-[#94A3B8]" strokeDasharray="4 3" strokeWidth="1.5" />
          <circle cx="160" cy="56" r={starR} fill="#F59E0B" />
          <circle cx={160 + rx} cy="56" r="5.5" className="fill-[#1D4ED8] dark:fill-[#3B82F6]" />
          <text x="14" y="22" className="fill-[#475569] dark:fill-[#94A3B8] text-[10px] font-mono">a = {r} {tr('а.е.', 'о.н.', 'AU')}</text>
          <text x="14" y="38" className="fill-[#475569] dark:fill-[#94A3B8] text-[10px] font-mono">M★ = {m} M☉</text>
        </svg>
      );
    }
    case 'ideal_gas_law': {
      const t = Number(params.temperature ?? params.T ?? 300);
      const v = Number(params.volume ?? params.V ?? 0.1);
      const pistonY = Math.min(72, Math.max(22, 76 - (Math.min(v, 2.0) / 2.0) * 50));
      return (
        <svg viewBox="0 0 320 112" className="w-full h-28 rounded-xl bg-[#F8FAFC] dark:bg-[#0B0C0E] border border-[#E2E8F0] dark:border-[#262A33]" role="img" aria-label={tr('Схема цилиндра идеального газа под поршнем', 'Поршений доорх идеал хийн цилиндрийн схем', 'Ideal gas cylinder and piston schematic')}>
          <rect x="120" y="16" width="80" height="80" fill="none" stroke="currentColor" className="text-[#64748B]" strokeWidth="2" />
          <rect x="122" y={pistonY} width="76" height={96 - pistonY - 2} className="fill-[#1D4ED8]/15 dark:fill-[#3B82F6]/20" />
          <rect x="121" y={pistonY - 6} width="78" height="6" className="fill-[#475569] dark:fill-[#94A3B8]" />
          <line x1="160" y1="4" x2="160" y2={pistonY - 6} stroke="currentColor" className="text-[#475569]" strokeWidth="3" />
          <text x="14" y="28" className="fill-[#475569] dark:fill-[#94A3B8] text-[10px] font-mono">T = {t} K</text>
          <text x="14" y="44" className="fill-[#475569] dark:fill-[#94A3B8] text-[10px] font-mono">V = {v} {tr('м³', 'м³', 'm³')}</text>
        </svg>
      );
    }
    default: {
      const entries = Object.entries(params).slice(0, 3);
      return (
        <svg viewBox="0 0 320 96" className="w-full h-24 rounded-xl bg-[#F8FAFC] dark:bg-[#0B0C0E] border border-[#E2E8F0] dark:border-[#262A33]" role="img" aria-label={tr('Схема экспериментальных параметров', 'Туршилтын параметрийн схем', 'Experimental parameters schematic')}>
          <path d="M 24 72 Q 110 22, 195 54 T 296 28" fill="none" stroke="#1D4ED8" strokeWidth="2.2" />
          <circle cx="110" cy="40" r="4.5" fill="#1D4ED8" />
          <circle cx="195" cy="54" r="4.5" fill="#059669" />
          <text x="16" y="20" className="fill-[#64748B] dark:fill-[#94A3B8] text-[10px] font-mono">
            {entries.map(([k, v]) => `${k}=${v}`).join(' · ') || tr('Параметры модели', 'Загварын параметр', 'Model parameters')}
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
  const { lang, tr } = useLanguage();
  const [selectedScenarioId, setSelectedScenarioId] = useState<string>(
    simulationPreset?.scenarioId || scenarios[0]?.id || 'pendulum_period'
  );
  const activeScenario =
    scenarios.find((s) => s.id === selectedScenarioId) || scenarios[0];
  const activeLoc = activeScenario ? SIM_SCENARIOS_I18N[activeScenario.id]?.[lang] : undefined;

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
      setErrorMsg(err?.message || tr('Ошибка симуляции', 'Симуляцийн алдаа', 'Simulation error'));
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
        const fCheck = data.evaluation.verification?.formulaCheck;
        const status =
          data.evaluation.patternRecognitionPassed && (!fCheck || (fCheck.validSyntax && fCheck.matchesAllObservations))
            ? 'verified'
            : data.evaluation.formulaDerivationQuality === 'needs_revision'
            ? 'needs_revision'
            : 'partial';
        saveReproRecord({
          source: 'mental_simulation',
          scenarioId: activeScenario.id,
          title: activeScenario.title,
          hypothesis: studentHypothesis.trim(),
          method: `Discovery Lab (${noisySensors ? 'noisy ±1.8%' : 'ideal'})`,
          parameters: { ...paramValues },
          observationsCount: observationHistory.length,
          sampleObservations: observationHistory.slice(0, 5),
          formula: derivedFormula.trim() || undefined,
          resultSummary: `${data.evaluation.formulaDerivationQuality} · ${data.evaluation.patternRecognitionPassed ? 'pattern ok' : 'needs more evidence'}`,
          verificationStatus: status,
        });
        onEvaluationComplete?.();
      }
    } catch (err: any) {
      setErrorMsg(err?.message || tr('Ошибка проверки гипотезы', 'Таамаглал шалгах алдаа', 'Hypothesis check error'));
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
          <span>
            {tr(
              'Discovery Lab · Самостоятельный вывод законов',
              'Discovery Lab · Хуулиудыг бие даан гаргах',
              'Discovery Lab · Independent Law Derivation'
            )}
          </span>
        </div>
        <h3 className="font-serif text-2xl font-bold text-[#0F172A] dark:text-[#F4F1EA]">
          {tr(
            'Открывай формулы самостоятельно, а не заучивай готовые',
            'Бэлэн томьёо цээжлэхийн оронд өөрөө нээж гарга',
            'Derive formulas independently instead of memorizing them'
          )}
        </h3>
        <p className="text-xs sm:text-sm text-[#475569] dark:text-[#B8B3A8] max-w-3xl leading-relaxed">
          {tr(
            'Научный метод начинается с наблюдения и проверки гипотез. Меняйте параметры среды, собирайте таблицу замеров, выводите формулу и проверяйте её фальсификатором — программа найдёт контрпример, если формула не сходится с экспериментом.',
            'Шинжлэх ухааны арга нь ажиглалт ба таамаглал шалгахаас эхэлнэ. Орчны параметрийг өөрчилж, хэмжилтийн хүснэгт цуглуулж, томьёо гаргаад няцаагчаар шалгаарай — туршилттай зөрчилдвөл програм эсрэг жишээ олно.',
            'The scientific method begins with observation and hypothesis testing. Vary environment parameters, collect measurements, derive a formula, and run the falsifier—the engine finds a counterexample if your formula disagrees with data.'
          )}
        </p>
      </div>

      {/* Scenario Selector Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-2">
        {scenarios.map((sc) => {
          const loc = SIM_SCENARIOS_I18N[sc.id]?.[lang];
          return (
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
              {loc?.title || sc.title}
            </button>
          );
        })}
      </div>

      {activeScenario && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Left Column: Interactive Simulation Sandbox & Observation Table */}
          <div className="lg:col-span-5 space-y-6">
            <div className="p-6 rounded-2xl border border-[#E2E8F0] dark:border-[#262A33] bg-white dark:bg-[#121418] space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-mono uppercase tracking-wider text-[#64748B] dark:text-[#848077]">
                  {tr('Лаборатория параметров', 'Параметрийн лаборатори', 'Parameter Sandbox')}
                </span>
                <span className="text-[11px] font-mono uppercase tracking-wider text-[#1D4ED8] dark:text-[#3B82F6] font-semibold">
                  {activeLoc?.domain || activeScenario.domain}
                </span>
              </div>

              <div>
                <h4 className="font-serif text-lg font-bold text-[#0F172A] dark:text-[#F4F1EA]">
                  {activeLoc?.title || activeScenario.title}
                </h4>
                <p className="mt-1 text-xs text-[#475569] dark:text-[#B8B3A8]">
                  {activeLoc?.description || activeScenario.description}
                </p>
              </div>

              {/* Live SVG Physical Schematic */}
              {renderScenarioSchematic(activeScenario.id, paramValues, tr)}

              <div className="p-3.5 rounded-xl bg-[#F6F4EE] dark:bg-[#171A21] text-xs text-[#1D4ED8] dark:text-[#3B82F6] font-semibold">
                {tr('Вопрос исследования:', 'Судалгааны асуулт:', 'Research question:')}{' '}
                {activeLoc?.coreQuestion || activeScenario.coreQuestion}
              </div>

              {/* Sliders */}
              <div className="space-y-4 pt-2">
                {activeScenario.parameters.map((param) => {
                  const val = paramValues[param.name] ?? param.defaultValue;
                  const inputId = `sim-param-${activeScenario.id}-${param.name}`;
                  const pLoc = activeLoc?.paramLabels?.[param.name];
                  const pLabel = pLoc?.label || param.label;
                  const pUnit = pLoc?.unit ?? param.unit ?? '';
                  return (
                    <div key={param.name} className="space-y-1.5">
                      <div className="flex justify-between text-xs">
                        <label
                          htmlFor={inputId}
                          className="font-medium text-[#0F172A] dark:text-[#F4F1EA]"
                        >
                          {pLabel}
                        </label>
                        <span className="font-mono font-bold tabular-nums text-[#1D4ED8] dark:text-[#3B82F6]">
                          {val} {pUnit}
                        </span>
                      </div>
                      <input
                        id={inputId}
                        type="range"
                        min={param.min}
                        max={param.max}
                        step={param.step}
                        value={val}
                        aria-label={pLabel}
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
                  <span>
                    {tr(
                      'Реалистичные датчики (±1.8% погрешность прибора)',
                      'Бодит мэдрэгч (±1.8% багажийн алдаа)',
                      'Realistic sensors (±1.8% measurement noise)'
                    )}
                  </span>
                </label>

                <button
                  type="button"
                  onClick={handleRunSimulation}
                  className="w-full py-2.5 rounded-xl bg-[#1D4ED8] dark:bg-[#3B82F6] hover:bg-[#1E40AF] dark:hover:bg-[#2563EB] text-white text-xs font-semibold flex items-center justify-center gap-2 cursor-pointer transition-colors"
                >
                  <Play className="w-3.5 h-3.5 fill-current" />
                  <span>
                    {tr(
                      'Запустить измерение и занести в таблицу',
                      'Хэмжилт хийж хүснэгтэд бүртгэх',
                      'Run Measurement & Log to Table'
                    )}
                  </span>
                </button>
              </div>
            </div>

            {/* Observation Table */}
            <div className="p-6 rounded-2xl border border-[#E2E8F0] dark:border-[#262A33] bg-white dark:bg-[#121418] space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h5 className="font-serif text-sm font-bold text-[#0F172A] dark:text-[#F4F1EA]">
                  {tr('Журнал наблюдений', 'Ажиглалтын тэмдэглэл', 'Observation Log')}
                </h5>
                <div className="flex items-center gap-3">
                  <span className="text-[11px] font-mono tabular-nums text-[#64748B] dark:text-[#848077]">
                    {observationHistory.length} {tr('записей', 'бичлэг', 'rows')}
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
                      <th className="p-2.5">{tr('Входные данные', 'Оролтын өгөгдөл', 'Inputs')}</th>
                      <th className="p-2.5">{tr('Результат', 'Үр дүн', 'Output')}</th>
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
                      ? tr('Скрыть подсказку наблюдателя', 'Ажиглагчийн сэжүүр нуух', 'Hide observer hint')
                      : tr('Показать подсказку наблюдателя (если зашли в тупик)', 'Ажиглагчийн сэжүүр харах (гацсан үед)', 'Show observer hint (if stuck)')}
                  </span>
                </button>

                {showPatternHint && (
                  <div className="p-3 rounded-xl bg-amber-500/5 border border-amber-500/30 text-[11px] text-amber-800 dark:text-amber-300 leading-relaxed animate-fadeIn">
                    <strong>{tr('Подсказка наблюдателя:', 'Ажиглагчийн сэжүүр:', 'Observer hint:')}</strong>{' '}
                    {activeLoc?.targetPatternHint || activeScenario.targetPatternHint}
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
                <span>
                  {tr(
                    'Студия вывода формулы и проверки гипотез',
                    'Томьёо гаргах ба таамаглал шалгах студи',
                    'Formula Derivation & Hypothesis Studio'
                  )}
                </span>
              </h4>

              <form onSubmit={handleEvaluateHypothesis} className="space-y-4">
                <div>
                  <label
                    htmlFor="sim-hypothesis-input"
                    className="block text-xs font-semibold text-[#0F172A] dark:text-[#F4F1EA] mb-1"
                  >
                    {tr(
                      '1. Ваша гипотеза о закономерности (что вы заметили в данных?):',
                      '1. Зүй тогтлын талаарх таны таамаглал (өгөгдлөөс юу анзаарав?):',
                      '1. Your hypothesis on the pattern (what did you notice in the data?):'
                    )}
                  </label>
                  <textarea
                    id="sim-hypothesis-input"
                    value={studentHypothesis}
                    onChange={(e) => setStudentHypothesis(e.target.value)}
                    placeholder={tr(
                      'Например: При удвоении силы ускорение удваивается, а при росте массы оно уменьшается обратно пропорционально...',
                      'Жишээ нь: Хүчийг 2 дахин нэмэхэд хурдатгал 2 дахин өсөж, масс өсөхөд урвуу пропорционалаар буурч байна...',
                      'E.g.: Doubling force doubles acceleration, while increasing mass reduces it inversely...'
                    )}
                    rows={3}
                    className="w-full p-3 text-xs rounded-xl border border-[#E2E8F0] dark:border-[#262A33] bg-[#FBF9F5] dark:bg-[#1A1D23] text-[#0F172A] dark:text-[#F4F1EA] focus:outline-none focus:ring-1 focus:ring-[#1D4ED8]"
                  />
                </div>

                <div>
                  <label
                    htmlFor="sim-formula-input"
                    className="block text-xs font-semibold text-[#0F172A] dark:text-[#F4F1EA] mb-1"
                  >
                    {tr(
                      '2. Выведенная вами формула (AST-проверка против таблицы наблюдений):',
                      '2. Таны гаргасан томьёо (ажиглалтын хүснэгтийн эсрэг AST шалгалт):',
                      '2. Your derived formula (AST verification against the observation table):'
                    )}
                  </label>
                  <input
                    id="sim-formula-input"
                    type="text"
                    value={derivedFormula}
                    onChange={(e) => setDerivedFormula(e.target.value)}
                    placeholder={tr(
                      'Например: a = F / m или T = 2 * pi * sqrt(L / g)',
                      'Жишээ нь: a = F / m эсвэл T = 2 * pi * sqrt(L / g)',
                      'E.g.: a = F / m or T = 2 * pi * sqrt(L / g)'
                    )}
                    className="w-full px-3 py-2 text-xs font-mono rounded-xl border border-[#E2E8F0] dark:border-[#262A33] bg-[#FBF9F5] dark:bg-[#1A1D23] text-[#0F172A] dark:text-[#F4F1EA] focus:outline-none focus:ring-1 focus:ring-[#1D4ED8]"
                  />
                </div>

                <div>
                  <label
                    htmlFor="sim-reasoning-input"
                    className="block text-xs font-semibold text-[#0F172A] dark:text-[#F4F1EA] mb-1"
                  >
                    {tr(
                      '3. Мысленная проверка пределов и допущений:',
                      '3. Хязгаар ба таамаглалын оюун ухааны шалгалт:',
                      '3. Thought experiment on limits and assumptions:'
                    )}
                  </label>
                  <textarea
                    id="sim-reasoning-input"
                    value={reasoningTrace}
                    onChange={(e) => setReasoningTrace(e.target.value)}
                    placeholder={tr(
                      'Что произойдёт при стремлении параметра к нулю или бесконечности? В каких границах модель верна?',
                      'Параметр тэг эсвэл хязгааргүй рүү тэмүүлэхэд юу болох вэ? Загвар ямар хүрээнд үнэн байх вэ?',
                      'What happens as a parameter approaches zero or infinity? Within what bounds does the model hold?'
                    )}
                    rows={2}
                    className="w-full p-3 text-xs rounded-xl border border-[#E2E8F0] dark:border-[#262A33] bg-[#FBF9F5] dark:bg-[#1A1D23] text-[#0F172A] dark:text-[#F4F1EA] focus:outline-none focus:ring-1 focus:ring-[#1D4ED8]"
                  />
                </div>

                {/* Metacognitive Confidence Calibration Slider */}
                <div className="p-3.5 rounded-xl bg-[#F8FAFC] dark:bg-[#171A21] border border-[#E2E8F0]/80 dark:border-[#262A33] space-y-1.5">
                  <div className="flex justify-between text-xs">
                    <label htmlFor="sim-confidence-slider" className="font-semibold text-[#0F172A] dark:text-[#F4F1EA]">
                      {tr(
                        '4. Уверенность в вашей гипотезе до проверки (калибровка мышления)',
                        '4. Шалгахаас өмнөх таамаглалдаа итгэх итгэл (сэтгэлгээний тохируулга)',
                        '4. Confidence in your hypothesis before testing (calibration)'
                      )}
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
                        tr(
                          `Архи, разберём физический смысл сценария: ${activeLoc?.title || activeScenario.title}. Задай мне Сократовский вопрос по таблице наблюдений.`,
                          `Архи, «${activeLoc?.title || activeScenario.title}» хувилбарын физик утгыг задлая. Ажиглалтын хүснэгтийн дагуу надаас Сократын асуулт асуугаарай.`,
                          `Archi, let's unpack the physics behind "${activeLoc?.title || activeScenario.title}". Ask me a Socratic question based on the observation table.`
                        )
                      )
                    }
                    className="text-xs text-[#1D4ED8] dark:text-[#3B82F6] hover:underline cursor-pointer"
                  >
                    {tr(
                      'Обсудить закономерность с Архи в диалоге',
                      'Зүй тогтлыг Архитай харилцан ярилцах',
                      'Discuss the pattern with Archi'
                    )}
                  </button>

                  <button
                    type="submit"
                    disabled={evaluating || !studentHypothesis.trim()}
                    className="px-5 py-2.5 rounded-xl bg-[#1D4ED8] dark:bg-[#3B82F6] hover:bg-[#1E40AF] dark:hover:bg-[#2563EB] text-white text-xs font-semibold flex items-center gap-2 cursor-pointer transition-colors disabled:opacity-50"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>
                      {evaluating
                        ? tr('Анализирую вывод...', 'Дүгнэлтийг шинжилж байна...', 'Analyzing derivation...')
                        : tr('Проверить гипотезу и формулу', 'Таамаглал ба томьёог шалгах', 'Verify Hypothesis & Formula')}
                    </span>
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
                      <span>
                        {tr('Оценка самостоятельного вывода:', 'Бие даасан дүгнэлтийн үнэлгээ:', 'Derivation Soundness Score:')}{' '}
                        {evalResult.hypothesisSoundnessScore}/100
                      </span>
                    </div>
                    <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-white dark:bg-[#121418] border border-[#E2E8F0] dark:border-[#262A33] text-[#0F172A] dark:text-[#F4F1EA]">
                      {tr('Качество:', 'Чанар:', 'Quality:')} {evalResult.formulaDerivationQuality.toUpperCase()}
                    </span>
                  </div>

                  {/* Deterministic Counterexample Callout */}
                  {formulaCheck && !formulaCheck.matchesAllObservations && (
                    <div className="p-3.5 rounded-xl bg-white dark:bg-[#121418] border border-red-500/40 text-xs space-y-1">
                      <div className="font-semibold text-red-700 dark:text-red-400">
                        {tr(
                          'Фальсификация формулы по данным лаборатории',
                          'Лабораторийн өгөгдлөөр томьёо няцаагдлаа',
                          'Formula Falsified Against Lab Observations'
                        )}
                      </div>
                      {formulaCheck.counterexample ? (
                        <p className="text-[#475569] dark:text-[#B8B3A8] font-mono tabular-nums">
                          {tr(
                            `В точке (${Object.entries(formulaCheck.counterexample.inputs).map(([k, v]) => `${k}=${v}`).join(', ')}) формула дала ${formulaCheck.counterexample.predicted}, а наблюдение = ${formulaCheck.counterexample.observed} (расхождение ${formulaCheck.counterexample.relativeErrorPct}%).`,
                            `(${Object.entries(formulaCheck.counterexample.inputs).map(([k, v]) => `${k}=${v}`).join(', ')}) цэгт томьёо ${formulaCheck.counterexample.predicted} өгсөн бол ажиглалт = ${formulaCheck.counterexample.observed} (зөрүү ${formulaCheck.counterexample.relativeErrorPct}%).`,
                            `At point (${Object.entries(formulaCheck.counterexample.inputs).map(([k, v]) => `${k}=${v}`).join(', ')}), formula predicted ${formulaCheck.counterexample.predicted}, whereas observed = ${formulaCheck.counterexample.observed} (error ${formulaCheck.counterexample.relativeErrorPct}%).`
                          )}
                        </p>
                      ) : (
                        <p className="text-[#475569] dark:text-[#B8B3A8]">
                          {formulaCheck.parseError || tr(
                            'Формула не прошла проверку на таблице наблюдений.',
                            'Томьёо ажиглалтын хүснэгтийн шалгалтыг давсангүй.',
                            'Formula failed validation against the observation table.'
                          )}
                        </p>
                      )}
                    </div>
                  )}

                  {evalResult.verification?.calibrationNote && (
                    <div className="p-3 rounded-xl bg-white dark:bg-[#121418] border border-[#E2E8F0] dark:border-[#262A33] text-[11px] text-[#475569] dark:text-[#B8B3A8]">
                      <strong>{tr('Калибровка уверенности:', 'Итгэлийн тохируулга:', 'Confidence calibration:')}</strong>{' '}
                      {evalResult.verification.calibrationNote}
                    </div>
                  )}

                  <div className="space-y-1.5">
                    <div className="font-semibold text-[#0F172A] dark:text-[#F4F1EA]">
                      {tr('Анализ гипотезы:', 'Таамаглалын шинжилгээ:', 'Hypothesis Analysis:')}
                    </div>
                    <ul className="list-disc pl-4 space-y-1 text-[#475569] dark:text-[#B8B3A8]">
                      {evalResult.feedback.map((f, i) => (
                        <li key={i}>{f}</li>
                      ))}
                    </ul>
                  </div>

                  <div className="p-3.5 rounded-xl bg-white dark:bg-[#121418] border border-[#E2E8F0] dark:border-[#262A33] space-y-1.5">
                    <div className="font-semibold text-[#1D4ED8] dark:text-[#3B82F6]">
                      {tr(
                        'Сократовский вопрос Архи для следующего шага:',
                        'Дараагийн алхамд зориулсан Архи-ийн Сократын асуулт:',
                        'Archi’s Socratic Prompt for Next Step:'
                      )}
                    </div>
                    <p className="text-[#0F172A] dark:text-[#F4F1EA] italic">
                      «{evalResult.socraticNextPrompt}»
                    </p>
                  </div>

                  {canRevealCanonicalFormula ? (
                    <div className="p-3 rounded-xl bg-[#F6F4EE] dark:bg-[#171A21] text-[11px] text-[#64748B] dark:text-[#848077] flex flex-wrap items-center justify-between gap-2">
                      <span>
                        {tr(
                          'Канонический закон природы (открыт после успешного вывода):',
                          'Байгалийн канон хууль (амжилттай гаргасны дараа нээгдлээ):',
                          'Canonical Law of Nature (unlocked after successful derivation):'
                        )}
                      </span>
                      <span className="font-mono font-bold text-[#0F172A] dark:text-[#F4F1EA]">
                        <ScientificMarkdown content={`$${activeScenario.canonicalFormula}$`} inlineOnly />
                      </span>
                    </div>
                  ) : (
                    <div className="p-3 rounded-xl bg-[#F6F4EE] dark:bg-[#171A21] text-[11px] text-[#475569] dark:text-[#B8B3A8]">
                      {tr(
                        'Каноническая формула скрыта по принципу Human First: проведите ещё 2 замера в лаборатории параметров, проверьте зависимость в таблице и уточните формулу самостоятельно.',
                        'Human First зарчмаар үндсэн томьёо нуугдмал байна: параметрийн лабораторид дахин 2 хэмжилт хийж, хүснэгт дэх хамаарлыг шалгаад томьёогоо бие даан нарийвчлаарай.',
                        'Canonical formula locked under Human First: take 2 more measurements in the sandbox, inspect the relationship table, and refine your formula independently.'
                      )}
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
