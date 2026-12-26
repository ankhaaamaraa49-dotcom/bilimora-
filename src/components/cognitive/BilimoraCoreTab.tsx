import React, { useMemo, useState } from 'react';
import {
  Brain,
  GitBranch,
  ShieldCheck,
  Database,
  Activity,
  Compass,
  FlaskConical,
  Download,
  Trash2,
  Plus,
  CheckCircle2,
  ArrowRight,
  Sparkles,
  Check,
  AlertTriangle,
  Cpu,
} from 'lucide-react';
import type {
  UserCognitiveProfile,
  ThinkingModalityScore,
  CognitiveCapabilityMetric,
  MentalSimulationScenario,
} from '../../types.ts';
import type { CognitiveSectionTab } from '../CognitiveEngineSection.tsx';
import type { SimulationPreset } from './MentalSimulationTab.tsx';
import { useLanguage } from '../../i18n/LanguageContext.tsx';
import {
  type ReproExperimentRecord,
  type EvolutionCycleItem,
  type EvolutionStage,
  type LoopStepId,
  type SevenMetricId,
  loadReproRecords,
  saveReproRecord,
  deleteReproRecord,
  exportReproJson,
  deriveSevenCognitiveMetrics,
  loadBaselines,
  saveBaselineSnapshot,
  computeComparableDeltas,
  loadEvolutionCycles,
  saveEvolutionCycles,
  buildRealEvolutionWeakZoneHint,
  loadLoopState,
  saveLoopState,
} from '../../utils/bilimoraCoreStore.ts';
import { CasVerifierPanel } from './CasVerifierPanel.tsx';
import { GeniusForgePanel } from './GeniusForgePanel.tsx';
import { SystemObservatoryCard } from './SystemObservatoryCard.tsx';

interface BilimoraCoreTabProps {
  profile: UserCognitiveProfile | null;
  modalities: ThinkingModalityScore[];
  capabilities: CognitiveCapabilityMetric[];
  scenarios: MentalSimulationScenario[];
  onNavigateTab: (tab: CognitiveSectionTab) => void;
  onLaunchSimulation: (preset: SimulationPreset) => void;
  onOpenAiTeacher: (prompt?: string) => void;
}

const LOOP_TOPICS: Array<{
  id: 'newton_second_law' | 'pendulum_period' | 'kepler_third_law' | 'ideal_gas_law';
  ru: string;
  mn: string;
  en: string;
  formulaHint: string;
  promptRu: string;
  promptMn: string;
  promptEn: string;
}> = [
  {
    id: 'newton_second_law',
    ru: 'Второй закон Ньютона',
    mn: 'Ньютоны II хууль',
    en: "Newton's Second Law",
    formulaHint: 'a = F / m',
    promptRu:
      'Режим наставника (Human First, Сократ + эпистемическая честность): я хочу не заучить F=ma, а сам вывести связь силы, массы и ускорения. Задай 2 наводящих вопроса, проверь моё предположение на ошибки мышления и, если каких-то условий не хватает или ты не уверен, прямо скажи «Я не знаю» и укажи, что нужно проверить.',
    promptMn:
      'Багшийн горим (Human First, Сократ + үнэнч байдал): би F=ma-г цээжлэхгүйгээр хүч, масс, хурдатгалын холбоог өөрөө гаргамаар байна. 2 чиглүүлэх асуулт тавьж, сэтгэлгээний алдааг шалга, хэрэв өгөгдөл дутуу эсвэл эргэлзээтэй бол «Би мэдэхгүй» гэж шууд хэлээд юуг шалгахыг заа.',
    promptEn:
      'Mentor mode (Human First, Socratic + epistemic honesty): help me derive the link between force, mass, and acceleration instead of memorizing F=ma. Ask 2 guiding questions, check my reasoning for errors, and whenever assumptions are missing or uncertain, explicitly say "I do not know" and state what requires verification.',
  },
  {
    id: 'pendulum_period',
    ru: 'Математический маятник',
    mn: 'Математик дүүжин',
    en: 'Simple Pendulum',
    formulaHint: 'T = 2π√(L / g)',
    promptRu:
      'Режим наставника (Сократ): помоги мне самому проверить, зависит ли период маятника от массы или только от длины и g. Если данных не хватает (например, большой угол), прямо укажи границу применимости модели.',
    promptMn:
      'Багшийн горим (Сократ): дүүжингийн үе массаас хамаарах эсэхийг өөрөө шалгахад тусал. Хэрэв нөхцөл дутуу бол (жишээ нь их өнцөг) загварын хязгаарыг шууд заа.',
    promptEn:
      'Mentor mode (Socratic): guide me to test whether pendulum period depends on mass or only on length and g. Explicitly point out model limits if angle is large.',
  },
  {
    id: 'kepler_third_law',
    ru: 'Третий закон Кеплера',
    mn: 'Кеплерийн III хууль',
    en: "Kepler's Third Law",
    formulaHint: 'T² ∝ a³ / M',
    promptRu:
      'Режим наставника (Сократ + проверка гипотез): я хочу вывести связь орбитального периода T и большой полуоси a из измерений симуляции. Проверь мою логику и явно отметь допущения.',
    promptMn:
      'Багшийн горим (Сократ): симуляцийн хэмжилтээс тойрог замын үе T ба их хагас тэнхлэг a-ийн холбоог гаргамаар байна. Миний логикийг шалга.',
    promptEn:
      'Mentor mode (Socratic + hypothesis testing): help me derive the relationship between orbital period T and semi-major axis a from simulation measurements.',
  },
  {
    id: 'ideal_gas_law',
    ru: 'Уравнение идеального газа',
    mn: 'Идеал хийн тэгшитгэл',
    en: 'Ideal Gas Law',
    formulaHint: 'PV = nRT',
    promptRu:
      'Режим наставника (Сократ): проведи меня от эксперимента с поршнем к формуле PV = nRT, проверяя, где модель идеального газа перестаёт работать.',
    promptMn:
      'Багшийн горим (Сократ): поршений туршилтаас PV = nRT томьёо руу хөтөлж, идеал хийн загвар хаана үйлчлэхгүйг заа.',
    promptEn:
      'Mentor mode (Socratic): guide me from the piston experiment to PV = nRT and challenge me on where the ideal gas model breaks down.',
  },
];

const SEVEN_METRIC_META: Array<{ id: SevenMetricId; ru: string; mn: string; en: string; descRu: string; descMn: string; descEn: string }> = [
  { id: 'logical', ru: 'Логическое мышление', mn: 'Логик сэтгэлгээ', en: 'Logical reasoning', descRu: 'Дедукция и поиск противоречий', descMn: 'Дедукц ба зөрчил илрүүлэлт', descEn: 'Deduction & contradiction checks' },
  { id: 'abstract', ru: 'Абстрактное мышление', mn: 'Хийсвэр сэтгэлгээ', en: 'Abstract reasoning', descRu: 'Перенос принципа на новые условия', descMn: 'Зарчмыг шинэ нөхцөлд шилжүүлэх', descEn: 'Pattern abstraction & transfer' },
  { id: 'spatial', ru: 'Пространственное мышление', mn: 'Орон зайн сэтгэлгээ', en: 'Spatial reasoning', descRu: '3D-геометрия, векторы и кинематика', descMn: '3D геометр ба кинематик', descEn: '3D geometry, vectors & kinematics' },
  { id: 'working_memory', ru: 'Рабочая память', mn: 'Ажлын санах ой', en: 'Working memory', descRu: 'Удержание шагов и условий задачи', descMn: 'Бодлогын алхам ба нөхцөл тогтоох', descEn: 'Holding steps & constraints active' },
  { id: 'attention', ru: 'Внимание', mn: 'Анхаарал', en: 'Attention', descRu: 'Устойчивость к деталям и знакам', descMn: 'Нарийн ширийн ба тэмдгийн хяналт', descEn: 'Sustained focus on edge cases' },
  { id: 'critical', ru: 'Критическое мышление', mn: 'Шүүмжлэлт сэтгэлгээ', en: 'Critical thinking', descRu: 'Проверка фактов и допущений', descMn: 'Баримт ба таамаглал шалгах', descEn: 'Evidence & assumption auditing' },
  { id: 'systems', ru: 'Системное мышление', mn: 'Системийн сэтгэлгээ', en: 'Systems thinking', descRu: 'Связи и обратные контуры моделей', descMn: 'Холбоо ба эргэх хэлхээ', descEn: 'Feedback loops & coupled variables' },
];

const EVOLUTION_STAGES: Array<{ id: EvolutionStage; ru: string; mn: string; en: string }> = [
  { id: 'analysis', ru: '1. Анализ', mn: '1. Шинжилгээ', en: '1. Analysis' },
  { id: 'detection', ru: '2. Обнаружение', mn: '2. Илрүүлэлт', en: '2. Detection' },
  { id: 'hypothesis', ru: '3. Гипотеза', mn: '3. Таамаглал', en: '3. Hypothesis' },
  { id: 'experiment', ru: '4. Эксперимент', mn: '4. Туршилт', en: '4. Experiment' },
  { id: 'evaluation', ru: '5. Оценка', mn: '5. Үнэлгээ', en: '5. Evaluation' },
  { id: 'adoption', ru: '6. Обновление', mn: '6. Шинэчлэлт', en: '6. Adoption' },
];

const SCROLL_TO_GRAPH = () => {
  const el = document.getElementById('knowledge-graph');
  if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
};

export const BilimoraCoreTab: React.FC<BilimoraCoreTabProps> = ({
  profile,
  modalities,
  capabilities,
  scenarios,
  onNavigateTab,
  onLaunchSimulation,
  onOpenAiTeacher,
}) => {
  const { tr } = useLanguage();

  const [reproRecords, setReproRecords] = useState<ReproExperimentRecord[]>(() => loadReproRecords());
  const [baselines, setBaselines] = useState(() => loadBaselines());
  const [loopState, setLoopState] = useState(() => loadLoopState());
  const [evolutionItems, setEvolutionItems] = useState<EvolutionCycleItem[]>(() => loadEvolutionCycles());

  // Manual reproducible research entry form
  const [showReproForm, setShowReproForm] = useState(false);
  const [rTitle, setRTitle] = useState('');
  const [rHypothesis, setRHypothesis] = useState('');
  const [rMethod, setRMethod] = useState('');
  const [rFormula, setRFormula] = useState('');
  const [rResult, setRResult] = useState('');

  // Evolution proposal form
  const [showEvoForm, setShowEvoForm] = useState(false);
  const [evoTitle, setEvoTitle] = useState('');
  const [evoHypothesis, setEvoHypothesis] = useState('');
  const [evoMetric, setEvoMetric] = useState('');

  // Honest 7-metric computation (null = insufficient comparable evidence)
  const currentMetrics = useMemo(
    () => deriveSevenCognitiveMetrics(modalities, capabilities),
    [modalities, capabilities]
  );
  const activeBaseline = baselines[0] || null;
  const deltas = useMemo(
    () => computeComparableDeltas(activeBaseline, currentMetrics),
    [activeBaseline, currentMetrics]
  );
  const hasAnyMetricEvidence = Object.values(currentMetrics).some((v) => v !== null);

  const errorDnaList = useMemo(
    () => (profile?.errorDna ? Object.values(profile.errorDna) : []),
    [profile]
  );
  const weakZoneHint = useMemo(
    () => buildRealEvolutionWeakZoneHint(modalities, errorDnaList),
    [modalities, errorDnaList]
  );

  const activeTopic =
    LOOP_TOPICS.find((t) => t.id === loopState.activeTopicId) || LOOP_TOPICS[0];
  const completedSteps = loopState.completedByTopic[activeTopic.id] || [];

  const toggleLoopStep = (step: LoopStepId) => {
    const prev = loopState.completedByTopic[activeTopic.id] || [];
    const nextList = prev.includes(step) ? prev.filter((s) => s !== step) : [...prev, step];
    const nextState = {
      ...loopState,
      completedByTopic: { ...loopState.completedByTopic, [activeTopic.id]: nextList },
    };
    setLoopState(nextState);
    saveLoopState(nextState);
  };

  const selectLoopTopic = (id: typeof activeTopic.id) => {
    const nextState = { ...loopState, activeTopicId: id };
    setLoopState(nextState);
    saveLoopState(nextState);
  };

  const handleSaveBaseline = () => {
    const label = `${tr('Срез', 'Түвшин', 'Baseline')} #${baselines.length + 1}`;
    const note = tr(
      'Снимок реальных сопоставимых показателей (без оценок активности).',
      'Ижил даалгаврын бодит үзүүлэлтийн хадгалалт.',
      'Snapshot of real comparable task scores (activity excluded).'
    );
    setBaselines(saveBaselineSnapshot(currentMetrics, label, note));
  };

  const handleAddReproRecord = (e: React.FormEvent) => {
    e.preventDefault();
    if (!rTitle.trim() || !rHypothesis.trim()) return;
    const saved = saveReproRecord({
      source: 'manual',
      scenarioId: activeTopic.id,
      title: rTitle.trim(),
      hypothesis: rHypothesis.trim(),
      method: rMethod.trim() || tr('Контролируемый эксперимент', 'Хяналттай туршилт', 'Controlled experiment'),
      parameters: { topic: activeTopic.id },
      observationsCount: 1,
      formula: rFormula.trim() || undefined,
      resultSummary: rResult.trim() || tr('Ожидает проверки', 'Шалгалт хүлээж байна', 'Awaiting verification'),
      verificationStatus: 'unverified',
    });
    setReproRecords((prev) => [saved, ...prev]);
    setRTitle('');
    setRHypothesis('');
    setRMethod('');
    setRFormula('');
    setRResult('');
    setShowReproForm(false);
  };

  const handleExportRepro = () => {
    const blob = new Blob([exportReproJson(reproRecords)], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'bilimora-reproducible-science-lab.json';
    link.click();
    URL.revokeObjectURL(url);
  };

  const handleAddEvoItem = (e: React.FormEvent) => {
    e.preventDefault();
    if (!evoTitle.trim() || !evoHypothesis.trim()) return;
    const item: EvolutionCycleItem = {
      id: `evo_${Date.now()}`,
      createdAt: new Date().toISOString(),
      stage: 'hypothesis',
      title: evoTitle.trim(),
      sourceSignal:
        weakZoneHint?.sourceSignal ||
        tr('Ручное наблюдение исследователя', 'Судлаачийн ажиглалт', 'Manual researcher observation'),
      hypothesis: evoHypothesis.trim(),
      benchmarkMetric:
        evoMetric.trim() ||
        tr('Точность переноса на незнакомую задачу', 'Шинэ бодлогод шилжүүлэх нарийвчлал', 'Transfer accuracy on novel tasks'),
      beforeScore: null,
      afterScore: null,
      humanApproved: false,
    };
    const next = [item, ...evolutionItems];
    setEvolutionItems(next);
    saveEvolutionCycles(next);
    setEvoTitle('');
    setEvoHypothesis('');
    setEvoMetric('');
    setShowEvoForm(false);
  };

  const updateEvoItem = (id: string, patch: Partial<EvolutionCycleItem>) => {
    const next = evolutionItems.map((it) => (it.id === id ? { ...it, ...patch } : it));
    setEvolutionItems(next);
    saveEvolutionCycles(next);
  };

  const deleteEvoItem = (id: string) => {
    const next = evolutionItems.filter((it) => it.id !== id);
    setEvolutionItems(next);
    saveEvolutionCycles(next);
  };

  const engineCards: Array<{
    key: string;
    title: string;
    sub: string;
    metric: string;
    icon: React.FC<{ className?: string }>;
    action: () => void;
  }> = [
    {
      key: 'thinking',
      title: 'Thinking Engine',
      sub: tr('Логика и рассуждение (9 модальностей)', 'Логик ба сэтгэлгээ (9 төрөл)', 'Logic & reasoning (9 modalities)'),
      metric: `${modalities.length} ${tr('мод.', 'төрөл', 'mod.')}`,
      icon: Brain,
      action: () => onNavigateTab('thinking'),
    },
    {
      key: 'knowledge',
      title: 'Knowledge Engine',
      sub: tr('Знания, зависимости и связи', 'Мэдлэг ба хамаарлын граф', 'Knowledge & dependency graph'),
      metric: tr('Граф', 'Граф', 'Graph'),
      icon: GitBranch,
      action: SCROLL_TO_GRAPH,
    },
    {
      key: 'reasoning',
      title: 'Reasoning Engine',
      sub: tr('Многошаговый анализ и симуляции', 'Олон алхамт шинжилгээ', 'Multi-step analysis & sims'),
      metric: `${scenarios.length} ${tr('сцен.', 'сцен.', 'scen.')}`,
      icon: Compass,
      action: () => onNavigateTab('simulation'),
    },
    {
      key: 'verification',
      title: 'Reasoning & Transfer',
      sub: tr('Верификатор шагов, режимы A–D и перенос', 'Алхам шалгалт, A–D горим ба шилжүүлэлт', 'Step verifier, modes A–D & transfer'),
      metric: `${reproRecords.filter((r) => r.verificationStatus === 'verified').length} CAS`,
      icon: ShieldCheck,
      action: () => onNavigateTab('reasoning_transfer'),
    },
    {
      key: 'memory',
      title: 'Memory System',
      sub: tr('Контекст, Knowledge Decay и Error DNA', 'Контекст, санах ой ба Error DNA', 'Context, decay & Error DNA'),
      metric: `${profile?.knowledgeDecay?.length ?? 0} ${tr('тем', 'сэдэв', 'topics')}`,
      icon: Database,
      action: () => onNavigateTab('decay'),
    },
    {
      key: 'adaptive',
      title: 'Adaptive Learning',
      sub: tr('Персональные тренировки слабых зон', 'Хувьчилсан дасгал', 'Targeted weak-zone drills'),
      metric: tr('Старт', 'Эхлэх', 'Launch'),
      icon: Sparkles,
      action: () => onNavigateTab('adaptive_drills'),
    },
    {
      key: 'neural',
      title: 'Neural Network / Archi',
      sub: tr('Наставник: стратегия + «Я не знаю»', 'Зөвлөгч: стратеги + «Мэдэхгүй»', 'Mentor: strategy + uncertainty'),
      metric: 'API / Sim',
      icon: Cpu,
      action: () => onOpenAiTeacher(tr(activeTopic.promptRu, activeTopic.promptMn, activeTopic.promptEn)),
    },
    {
      key: 'progress',
      title: 'Progress Engine',
      sub: tr('Сопоставимые замеры 7 способностей', '7 чадварын бодит динамик', 'Comparable 7-metric deltas'),
      metric: activeBaseline ? `${baselines.length} ${tr('среза', 'түвшин', 'snaps')}` : tr('Нет базы', 'Суурьгүй', 'No base'),
      icon: Activity,
      action: () => onNavigateTab('map'),
    },
  ];

  const loopSteps: Array<{
    id: LoopStepId;
    num: string;
    title: string;
    desc: string;
    cta: string;
    onRun: () => void;
  }> = [
    {
      id: 'study',
      num: '01',
      title: tr('Цель и сократический диалог', 'Зорилго ба Сократын яриа', 'Goal & Socratic Mentor'),
      desc: tr('Archi выбирает стратегию и честно говорит «Я не знаю», если условий мало.', 'Арчи стратеги сонгож, өгөгдөл дутуу бол шууд хэлнэ.', 'Archi picks a teaching strategy and states uncertainty explicitly.'),
      cta: tr('Спросить Archi', 'Арчигаас асуух', 'Ask Archi'),
      onRun: () => {
        onOpenAiTeacher(tr(activeTopic.promptRu, activeTopic.promptMn, activeTopic.promptEn));
      },
    },
    {
      id: 'experiment',
      num: '02',
      title: tr('Эксперимент и вывод формулы', 'Туршилт ба томьёо гаргах', 'Experiment & Derivation'),
      desc: tr(`Выдвини гипотезу и проверь «${activeTopic.formulaHint}» на данных симуляции.`, `Таамаглал дэвшүүлж «${activeTopic.formulaHint}»-г туршилтаар шалга.`, `Hypothesize and derive "${activeTopic.formulaHint}" from simulation data.`),
      cta: tr('Открыть Discovery Lab', 'Discovery Lab нээх', 'Open Discovery Lab'),
      onRun: () => {
        onLaunchSimulation({ token: Date.now(), scenarioId: activeTopic.id });
      },
    },
    {
      id: 'reasoning',
      num: '03',
      title: tr('Анализ рассуждения', 'Сэтгэлгээний шинжилгээ', 'Reasoning Analysis'),
      desc: tr('Thinking Engine оценивает логику, ошибки и абстрактный перенос.', 'Thinking Engine логик ба шилжүүлгийг үнэлнэ.', 'Thinking Engine evaluates logic, biases, and transfer.'),
      cta: tr('Universal Thinking', 'Universal Thinking', 'Universal Thinking'),
      onRun: () => onNavigateTab('thinking'),
    },
    {
      id: 'knowledge',
      num: '04',
      title: tr('Связь со знаниями', 'Мэдлэгийн холбоос', 'Knowledge Bridge'),
      desc: tr('Свяжи открытие с предпосылками и смежными законами в графе.', 'Нээлтийг бусад хууль ба урьдчилсан нөхцөлтэй холбо.', 'Link your discovery to prerequisites and adjacent laws.'),
      cta: tr('Открыть граф', 'Граф нээх', 'Open Graph'),
      onRun: SCROLL_TO_GRAPH,
    },
    {
      id: 'verify',
      num: '05',
      title: tr('Верификация и воспроизводимость', 'Баталгаажуулалт ба давталт', 'Verify & Reproducibility'),
      desc: tr('Проверка утверждений и фиксация расчётов с контрольной суммой.', 'Дүгнэлт шалгаж тооцооллыг checksum-тай хадгална.', 'Check claims and store deterministic checksums.'),
      cta: tr('Журнал проверок', 'Шалгалтын дэвтэр', 'Repro Log'),
      onRun: () => {
        const el = document.getElementById('bilimora-repro-lab');
        el?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      },
    },
    {
      id: 'progress',
      num: '06',
      title: tr('Динамика интеллекта', 'Хөгжлийн динамик', 'Cognitive Progress'),
      desc: tr('Сравнение с базовым срезом на сопоставимых задачах.', 'Суурь үзүүлэлттэй ижил бодлогоор харьцуулна.', 'Compare against baseline using comparable tasks.'),
      cta: tr('Сохранить срез', 'Срез хадгалах', 'Save Snapshot'),
      onRun: handleSaveBaseline,
    },
  ];

  const loopPct = Math.round((completedSteps.length / loopSteps.length) * 100);

  return (
    <div className="space-y-8 animate-fadeIn">
      {/* 1. BILIMORA CORE ARCHITECTURE HUB */}
      <div className="p-6 rounded-2xl border border-[#E2E8F0] dark:border-[#262A33] bg-white dark:bg-[#121418] space-y-5">
        <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
          <div className="space-y-1.5">
            <div className="text-[11px] font-mono uppercase tracking-[0.08em] text-[#1D4ED8] dark:text-[#60A5FA]">
              BILIMORA CORE · {tr('Единая интеллектуальная инфраструктура', 'Нэгдсэн оюунлаг дэд бүтэц', 'Unified Cognitive Infrastructure')}
            </div>
            <h3 className="font-serif text-2xl font-bold text-[#0F172A] dark:text-[#F4F1EA]">
              {tr(
                '8 движков вокруг человека: «Human First, AI Second»',
                'Хүнийг төвд тавьсан 8 хөдөлгүүр: «Human First»',
                '8 Coupled Engines Around Human Agency: Human First'
              )}
            </h3>
            <p className="text-xs text-[#475569] dark:text-[#B8B3A8] max-w-3xl leading-relaxed">
              {tr(
                'Все уже созданные модули связаны в один рабочий контур. Нажмите на любой движок ниже, чтобы перейти к его реальному интерфейсу; система не выдумывает баллы и не заменяет самостоятельное мышление.',
                'Бүх модулиуд нэг урсгалд холбогдсон. Аль ч хөдөлгүүр дээр дарж бодит интерфэйс рүү орно; систем хуурамч оноо зохиохгүй.',
                'All existing modules operate as one connected loop. Click any engine below to jump straight into its live workspace; no synthetic scores are fabricated.'
              )}
            </p>
          </div>
          <div className="shrink-0 px-3.5 py-2 rounded-lg border border-[#CBD5E1] dark:border-[#262A33] bg-[#F8FAFC] dark:bg-[#0B0C0E] text-xs font-mono tabular-nums text-[#0F172A] dark:text-[#F4F1EA]">
            Human First: {profile?.humanFirst?.independenceRatio ?? 0}%
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {engineCards.map((eng) => {
            const Icon = eng.icon;
            return (
              <button
                key={eng.key}
                type="button"
                onClick={eng.action}
                className="text-left p-4 rounded-xl border border-[#E2E8F0] dark:border-[#262A33] bg-[#F8FAFC]/60 dark:bg-[#0B0C0E] hover:border-[#1D4ED8] dark:hover:border-[#3B82F6] transition-colors cursor-pointer group"
              >
                <div className="flex items-center justify-between gap-2">
                  <Icon className="w-4 h-4 text-[#1D4ED8] dark:text-[#60A5FA]" />
                  <span className="text-[10px] font-mono tabular-nums text-[#64748B] dark:text-[#94A3B8]">
                    {eng.metric}
                  </span>
                </div>
                <div className="mt-2 font-semibold text-sm text-[#0F172A] dark:text-[#F4F1EA] flex items-center justify-between">
                  <span>{eng.title}</span>
                  <ArrowRight className="w-3.5 h-3.5 opacity-0 group-hover:opacity-100 transition-opacity text-[#1D4ED8] dark:text-[#60A5FA]" />
                </div>
                <p className="mt-1 text-[11px] text-[#475569] dark:text-[#B8B3A8] leading-snug">
                  {eng.sub}
                </p>
              </button>
            );
          })}
        </div>

        {/* 3 Evolution Levels strip */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-2 border-t border-[#E2E8F0] dark:border-[#262A33] text-xs">
          <div className="p-3 rounded-lg bg-[#F8FAFC] dark:bg-[#0B0C0E] border border-[#E2E8F0]/70 dark:border-[#262A33]/70">
            <div className="font-mono text-[10px] text-[#64748B]">{tr('УРОВЕНЬ 1', 'ТҮВШИН 1', 'LEVEL 1')}</div>
            <div className="font-semibold text-[#0F172A] dark:text-[#F4F1EA] mt-0.5">Education</div>
            <div className="text-[11px] text-[#475569] dark:text-[#B8B3A8] mt-0.5">
              {tr('Помогать осваивать знания и готовиться к экзаменам.', 'Мэдлэг эзэмших, шалгалтанд бэлтгэх.', 'Master knowledge and exam fundamentals.')}
            </div>
          </div>
          <div className="p-3 rounded-lg bg-[#F8FAFC] dark:bg-[#0B0C0E] border border-[#1D4ED8]/35 dark:border-[#3B82F6]/35">
            <div className="font-mono text-[10px] text-[#1D4ED8] dark:text-[#60A5FA]">{tr('УРОВЕНЬ 2', 'ТҮВШИН 2', 'LEVEL 2')}</div>
            <div className="font-semibold text-[#0F172A] dark:text-[#F4F1EA] mt-0.5">Intelligence Development</div>
            <div className="text-[11px] text-[#475569] dark:text-[#B8B3A8] mt-0.5">
              {tr('Развивать мышление, перенос идей и самостоятельность.', 'Сэтгэлгээ, шилжүүлэг, бие даасан байдал.', 'Build independent reasoning and transfer.')}
            </div>
          </div>
          <div className="p-3 rounded-lg bg-[#F8FAFC] dark:bg-[#0B0C0E] border border-[#059669]/35 dark:border-[#34D399]/35">
            <div className="font-mono text-[10px] text-[#059669] dark:text-[#34D399]">{tr('УРОВЕНЬ 3', 'ТҮВШИН 3', 'LEVEL 3')}</div>
            <div className="font-semibold text-[#0F172A] dark:text-[#F4F1EA] mt-0.5">Scientific Discovery</div>
            <div className="text-[11px] text-[#475569] dark:text-[#B8B3A8] mt-0.5">
              {tr('Воспроизводимые гипотезы, доказательства и лаборатории.', 'Давтагдах таамаглал, баталгаа, лаборатори.', 'Reproducible research, proofs, and labs.')}
            </div>
          </div>
        </div>
      </div>

      {/* 2. UNIFIED COGNITIVE LOOP */}
      <div className="p-6 rounded-2xl border border-[#E2E8F0] dark:border-[#262A33] bg-white dark:bg-[#121418] space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div>
            <div className="text-[11px] font-mono uppercase tracking-[0.08em] text-[#059669] dark:text-[#34D399]">
              Unified Cognitive Loop · {tr('Непрерывное обучение через эксперимент', 'Туршилтаар тасралтгүй суралцах', 'Continuous Experiment-First Loop')}
            </div>
            <h4 className="font-serif text-xl font-bold text-[#0F172A] dark:text-[#F4F1EA] mt-0.5">
              {tr('Один непрерывный процесс вместо разрозненных инструментов', 'Тусдаа хэрэгслүүдийн оронд нэг тасралтгүй урсгал', 'One Continuous Pipeline Across All Modules')}
            </h4>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {LOOP_TOPICS.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => selectLoopTopic(t.id)}
                className={`px-2.5 py-1.5 rounded-lg text-xs font-mono cursor-pointer transition-colors ${
                  activeTopic.id === t.id
                    ? 'bg-[#0F172A] dark:bg-[#F4F1EA] text-white dark:text-[#0B0C0E] font-semibold'
                    : 'border border-[#E2E8F0] dark:border-[#262A33] text-[#475569] dark:text-[#B8B3A8]'
                }`}
              >
                {tr(t.ru, t.mn, t.en)}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-1.5">
          <div className="flex justify-between text-xs font-mono text-[#64748B] dark:text-[#94A3B8]">
            <span>{tr('Прогресс цикла по теме', 'Сэдвийн мөчлөгийн явц', 'Topic loop completion')}</span>
            <span className="tabular-nums font-semibold text-[#0F172A] dark:text-[#F4F1EA]">
              {completedSteps.length}/{loopSteps.length} ({loopPct}%)
            </span>
          </div>
          <div className="h-2 rounded-sm bg-[#E2E8F0] dark:bg-[#1E222B] overflow-hidden">
            <div className="h-full bg-[#1D4ED8] dark:bg-[#3B82F6] transition-all" style={{ width: `${loopPct}%` }} />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
          {loopSteps.map((step) => {
            const done = completedSteps.includes(step.id);
            return (
              <div
                key={step.id}
                className={`p-4 rounded-xl border flex flex-col justify-between gap-3 ${
                  done
                    ? 'border-[#059669]/40 bg-emerald-500/[0.04]'
                    : 'border-[#E2E8F0] dark:border-[#262A33] bg-[#F8FAFC]/50 dark:bg-[#0B0C0E]'
                }`}
              >
                <div className="space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-mono text-[#64748B]">{step.num}</span>
                    <button
                      type="button"
                      onClick={() => toggleLoopStep(step.id)}
                      className={`text-[10px] font-mono px-1.5 py-0.5 rounded border cursor-pointer flex items-center gap-1 ${
                        done
                          ? 'border-[#059669] text-[#059669] dark:text-[#34D399]'
                          : 'border-[#CBD5E1] dark:border-[#334155] text-[#64748B]'
                      }`}
                    >
                      <Check className="w-3 h-3" />
                      <span>{done ? tr('Готово', 'Бэлэн', 'Done') : tr('Отметить', 'Тэмдэглэх', 'Mark')}</span>
                    </button>
                  </div>
                  <div className="text-sm font-semibold text-[#0F172A] dark:text-[#F4F1EA]">
                    {step.title}
                  </div>
                  <p className="text-[11px] text-[#475569] dark:text-[#B8B3A8] leading-snug">
                    {step.desc}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={step.onRun}
                  className="self-start text-xs font-semibold text-[#1D4ED8] dark:text-[#60A5FA] hover:underline flex items-center gap-1 cursor-pointer"
                >
                  <span>{step.cta}</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            );
          })}
        </div>
      </div>

      {/* 3. REAL 7-METRIC COGNITIVE PROGRESS (NO FAKE IQ) */}
      <div className="p-6 rounded-2xl border border-[#E2E8F0] dark:border-[#262A33] bg-white dark:bg-[#121418] space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
          <div>
            <div className="text-[11px] font-mono uppercase tracking-[0.08em] text-[#1D4ED8] dark:text-[#60A5FA]">
              Cognitive Progress · {tr('Без выдуманного IQ', 'Хуурамч IQ-гүй', 'No Fabricated IQ')}
            </div>
            <h4 className="font-serif text-xl font-bold text-[#0F172A] dark:text-[#F4F1EA] mt-0.5">
              {tr('Динамика 7 реальных способностей на сопоставимых задачах', 'Ижил даалгаврууд дээрх 7 бодит чадварын динамик', '7 Real Cognitive Metrics Tracked on Comparable Tasks')}
            </h4>
            <p className="text-xs text-[#475569] dark:text-[#B8B3A8] mt-1 max-w-2xl">
              {tr(
                'Если реальных попыток ещё нет, показывается «Нет данных», а не случайные проценты за количество уроков. Зафиксируйте базовый срез и сравните его после повторных заданий.',
                'Бодит оролдлого байхгүй бол хуурамч хувь биш «Өгөгдөлгүй» гэж харагдана.',
                'When no real evidence exists yet, fields honestly display "No data" instead of inflating scores from lesson clicks. Save a baseline snapshot and retest on comparable tasks.'
              )}
            </p>
          </div>
          <button
            type="button"
            onClick={handleSaveBaseline}
            disabled={!hasAnyMetricEvidence}
            className="self-start px-3.5 py-2 rounded-lg bg-[#0F172A] dark:bg-[#F4F1EA] text-white dark:text-[#0B0C0E] disabled:opacity-40 text-xs font-semibold cursor-pointer whitespace-nowrap"
          >
            {tr('Зафиксировать базовый срез', 'Суурь түвшин хадгалах', 'Save Baseline Snapshot')}
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-[#E2E8F0] dark:border-[#262A33] text-[#64748B] dark:text-[#94A3B8]">
                <th className="py-2 pr-4 font-medium">{tr('Способность', 'Чадвар', 'Metric')}</th>
                <th className="py-2 pr-4 font-medium">{tr('Что измеряет', 'Хэмжих зүйл', 'What it measures')}</th>
                <th className="py-2 pr-4 font-medium tabular-nums">{tr('База', 'Суурь', 'Baseline')}</th>
                <th className="py-2 pr-4 font-medium tabular-nums">{tr('Текущий', 'Одоо', 'Current')}</th>
                <th className="py-2 font-medium tabular-nums">{tr('Динамика', 'Өөрчлөлт', 'Delta')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0]/70 dark:divide-[#262A33]/70">
              {SEVEN_METRIC_META.map((m) => {
                const base = activeBaseline?.metrics[m.id] ?? null;
                const curr = currentMetrics[m.id];
                const d = deltas[m.id];
                return (
                  <tr key={m.id}>
                    <td className="py-2.5 pr-4 font-semibold text-[#0F172A] dark:text-[#F4F1EA]">
                      {tr(m.ru, m.mn, m.en)}
                    </td>
                    <td className="py-2.5 pr-4 text-[#475569] dark:text-[#B8B3A8]">
                      {tr(m.descRu, m.descMn, m.descEn)}
                    </td>
                    <td className="py-2.5 pr-4 font-mono tabular-nums text-[#64748B]">
                      {base !== null ? `${base}/100` : '—'}
                    </td>
                    <td className="py-2.5 pr-4 font-mono tabular-nums font-semibold text-[#0F172A] dark:text-[#F4F1EA]">
                      {curr !== null ? `${curr}/100` : tr('Нет данных', 'Өгөгдөлгүй', 'No data')}
                    </td>
                    <td
                      className={`py-2.5 font-mono tabular-nums font-semibold ${
                        d === null
                          ? 'text-[#64748B]'
                          : d > 0
                          ? 'text-[#059669] dark:text-[#34D399]'
                          : d < 0
                          ? 'text-rose-600 dark:text-rose-400'
                          : 'text-[#64748B]'
                      }`}
                    >
                      {d === null ? tr('Нужна база + повтор', 'Суурь + давталт', 'Need base + retest') : `${d > 0 ? '+' : ''}${d}%`}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* Independent validation study protocol callout */}
        <div className="p-4 rounded-xl border border-[#CBD5E1] dark:border-[#262A33] bg-[#F8FAFC] dark:bg-[#0B0C0E] text-xs space-y-1">
          <div className="font-semibold text-[#0F172A] dark:text-[#F4F1EA]">
            {tr('Протокол независимого доказательства эффективности (A/B исследование)', 'Бие даасан үр дүнгийн шалгалтын протокол', 'Independent Effectiveness Study Protocol')}
          </div>
          <p className="text-[11px] text-[#475569] dark:text-[#B8B3A8] leading-relaxed">
            {tr(
              '1) Входной срез на незнакомых задачах (экспериментальная и контрольная группы, например по 50 учеников). 2) Сопоставимый период обучения. 3) Слепой пост-тест на новых задачах переноса. Эффект считается доказанным только при статистически значимом росте переноса по сравнению с контролем.',
              '1) Эхний шалгалт (туршилт ба хяналтын бүлэг). 2) Ижил хугацааны сургалт. 3) Шинэ бодлоготой сохор дахин шалгалт.',
              '1) Pre-test on novel tasks (treatment vs control groups, e.g., 50 each). 2) Matched study duration. 3) Blind post-test on unseen transfer tasks. Claims hold only with statistically significant gain over control.'
            )}
          </p>
        </div>
      </div>

      {/* 4. REPRODUCIBLE SCIENCE LAB NOTEBOOK */}
      <div id="bilimora-repro-lab" className="p-6 rounded-2xl border border-[#E2E8F0] dark:border-[#262A33] bg-white dark:bg-[#121418] space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <div className="text-[11px] font-mono uppercase tracking-[0.08em] text-[#059669] dark:text-[#34D399] flex items-center gap-1.5">
              <FlaskConical className="w-3.5 h-3.5" />
              <span>Bilimora Science Lab · {tr('Воспроизводимость исследований', 'Судалгааны давтагдах байдал', 'Reproducible Research Log')}</span>
            </div>
            <h4 className="font-serif text-xl font-bold text-[#0F172A] dark:text-[#F4F1EA] mt-0.5">
              {tr('Журнал экспериментов с контрольной суммой (FNV-1a)', 'Хяналтын нийлбэртэй туршилтын дэвтэр', 'Checksummed Experiment & Proof Notebook')}
            </h4>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setShowReproForm((v) => !v)}
              className="px-3 py-1.5 rounded-lg border border-[#E2E8F0] dark:border-[#262A33] text-xs font-medium text-[#0F172A] dark:text-[#F4F1EA] flex items-center gap-1 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{tr('Запись', 'Бүртгэл', 'Log Entry')}</span>
            </button>
            <button
              type="button"
              onClick={handleExportRepro}
              disabled={reproRecords.length === 0}
              className="px-3 py-1.5 rounded-lg bg-[#0F172A] dark:bg-[#F4F1EA] text-white dark:text-[#0B0C0E] disabled:opacity-40 text-xs font-semibold flex items-center gap-1 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>JSON</span>
            </button>
          </div>
        </div>

        {showReproForm && (
          <form onSubmit={handleAddReproRecord} className="p-4 rounded-xl border border-[#CBD5E1] dark:border-[#262A33] bg-[#F8FAFC] dark:bg-[#0B0C0E] grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
            <input
              value={rTitle}
              onChange={(e) => setRTitle(e.target.value)}
              placeholder={tr('Название исследования *', 'Судалгааны нэр *', 'Experiment title *')}
              className="px-3 py-2 rounded-lg border border-[#CBD5E1] dark:border-[#262A33] bg-white dark:bg-[#121418] text-[#0F172A] dark:text-[#F4F1EA]"
              required
            />
            <input
              value={rFormula}
              onChange={(e) => setRFormula(e.target.value)}
              placeholder={tr('Формула / модель (опц.)', 'Томьёо / загвар', 'Formula / model (optional)')}
              className="px-3 py-2 rounded-lg border border-[#CBD5E1] dark:border-[#262A33] bg-white dark:bg-[#121418] text-[#0F172A] dark:text-[#F4F1EA] font-mono"
            />
            <input
              value={rHypothesis}
              onChange={(e) => setRHypothesis(e.target.value)}
              placeholder={tr('Гипотеза *', 'Таамаглал *', 'Hypothesis *')}
              className="px-3 py-2 rounded-lg border border-[#CBD5E1] dark:border-[#262A33] bg-white dark:bg-[#121418] text-[#0F172A] dark:text-[#F4F1EA]"
              required
            />
            <input
              value={rMethod}
              onChange={(e) => setRMethod(e.target.value)}
              placeholder={tr('Метод и параметры', 'Арга ба параметр', 'Method & parameters')}
              className="px-3 py-2 rounded-lg border border-[#CBD5E1] dark:border-[#262A33] bg-white dark:bg-[#121418] text-[#0F172A] dark:text-[#F4F1EA]"
            />
            <input
              value={rResult}
              onChange={(e) => setRResult(e.target.value)}
              placeholder={tr('Наблюдаемый результат', 'Ажигласан үр дүн', 'Observed result')}
              className="md:col-span-2 px-3 py-2 rounded-lg border border-[#CBD5E1] dark:border-[#262A33] bg-white dark:bg-[#121418] text-[#0F172A] dark:text-[#F4F1EA]"
            />
            <div className="md:col-span-2 flex justify-end gap-2">
              <button
                type="submit"
                className="px-3.5 py-1.5 rounded-lg bg-[#059669] text-white text-xs font-semibold cursor-pointer"
              >
                {tr('Сохранить с checksum', 'Checksum-тай хадгалах', 'Save with checksum')}
              </button>
            </div>
          </form>
        )}

        {reproRecords.length === 0 ? (
          <div className="p-5 rounded-xl border border-dashed border-[#CBD5E1] dark:border-[#262A33] text-xs text-[#64748B] dark:text-[#94A3B8]">
            {tr(
              'Записей пока нет. Выполните любую проверку гипотезы в Discovery Lab — она автоматически попадёт сюда со всеми параметрами, формулой и FNV-1a контрольной суммой.',
              'Одоогоор бүртгэл алга. Discovery Lab-д таамаглал шалгахад энд автоматаар хадгалагдана.',
              'No entries yet. Every hypothesis check in Discovery Lab automatically records here with its inputs, formula, verification state, and FNV-1a checksum.'
            )}
          </div>
        ) : (
          <div className="space-y-2.5">
            {reproRecords.slice(0, 8).map((rec) => (
              <div
                key={rec.id}
                className="p-4 rounded-xl border border-[#E2E8F0] dark:border-[#262A33] bg-[#F8FAFC]/60 dark:bg-[#0B0C0E] flex flex-col sm:flex-row sm:items-start justify-between gap-3"
              >
                <div className="space-y-1 text-xs min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-semibold text-[#0F172A] dark:text-[#F4F1EA]">{rec.title}</span>
                    <span className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-[#E2E8F0] dark:bg-[#1E222B] text-[#334155] dark:text-[#CBD5E1]">
                      {rec.checksum}
                    </span>
                    <span
                      className={`font-mono text-[10px] px-1.5 py-0.5 rounded ${
                        rec.verificationStatus === 'verified'
                          ? 'bg-emerald-500/15 text-[#059669] dark:text-[#34D399]'
                          : rec.verificationStatus === 'needs_revision'
                          ? 'bg-amber-500/15 text-amber-700 dark:text-amber-300'
                          : 'bg-slate-500/15 text-[#475569] dark:text-[#94A3B8]'
                      }`}
                    >
                      {rec.verificationStatus}
                    </span>
                  </div>
                  <div className="text-[#475569] dark:text-[#B8B3A8]">
                    <strong>H:</strong> {rec.hypothesis}
                  </div>
                  {rec.formula && (
                    <div className="font-mono text-[11px] text-[#1D4ED8] dark:text-[#60A5FA]">
                      {rec.formula}
                    </div>
                  )}
                  <div className="text-[11px] text-[#64748B] dark:text-[#94A3B8]">
                    {rec.resultSummary} · {new Date(rec.createdAt).toLocaleDateString()}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setReproRecords(deleteReproRecord(rec.id))}
                  className="self-start p-1.5 rounded text-[#64748B] hover:text-rose-600 cursor-pointer"
                  aria-label="Delete"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* 5. BILIMORA EVOLUTION SYSTEM (CONTROLLED HUMAN-APPROVED LOOP) */}
      <div className="p-6 rounded-2xl border border-[#E2E8F0] dark:border-[#262A33] bg-white dark:bg-[#121418] space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
          <div>
            <div className="text-[11px] font-mono uppercase tracking-[0.08em] text-amber-700 dark:text-amber-300">
              Bilimora Evolution System · {tr('Управляемый цикл (не слепая самоперезапись)', 'Хяналттай хөгжлийн мөчлөг', 'Controlled Human-Gated Cycle')}
            </div>
            <h4 className="font-serif text-xl font-bold text-[#0F172A] dark:text-[#F4F1EA] mt-0.5">
              {tr('Анализ → Обнаружение → Гипотеза → Эксперимент → Оценка → Обновление', 'Шинжилгээ → Илрүүлэлт → Таамаглал → Туршилт → Үнэлгээ → Шинэчлэлт', 'Analysis → Detection → Hypothesis → Experiment → Evaluation → Adoption')}
            </h4>
            {weakZoneHint && (
              <p className="text-[11px] text-[#475569] dark:text-[#B8B3A8] mt-1 font-mono">
                {tr('Реальный сигнал слабой зоны:', 'Сул бүсийн бодит дохио:', 'Live weak-zone signal:')} {weakZoneHint.sourceSignal}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={() => setShowEvoForm((v) => !v)}
            className="self-start px-3 py-1.5 rounded-lg border border-[#E2E8F0] dark:border-[#262A33] text-xs font-medium text-[#0F172A] dark:text-[#F4F1EA] flex items-center gap-1 cursor-pointer whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>{tr('Предложить улучшение', 'Сайжруулалт санал болгох', 'Propose Improvement')}</span>
          </button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2 text-[10px] font-mono">
          {EVOLUTION_STAGES.map((st) => {
            const count = evolutionItems.filter((it) => it.stage === st.id).length;
            return (
              <div
                key={st.id}
                className="p-2.5 rounded-lg border border-[#E2E8F0] dark:border-[#262A33] bg-[#F8FAFC] dark:bg-[#0B0C0E] flex items-center justify-between"
              >
                <span className="text-[#475569] dark:text-[#B8B3A8] truncate">{tr(st.ru, st.mn, st.en)}</span>
                <span className="font-bold text-[#0F172A] dark:text-[#F4F1EA] tabular-nums ml-1">{count}</span>
              </div>
            );
          })}
        </div>

        {showEvoForm && (
          <form onSubmit={handleAddEvoItem} className="p-4 rounded-xl border border-[#CBD5E1] dark:border-[#262A33] bg-[#F8FAFC] dark:bg-[#0B0C0E] grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
            <input
              value={evoTitle}
              onChange={(e) => setEvoTitle(e.target.value)}
              placeholder={tr('Название изменения *', 'Өөрчлөлтийн нэр *', 'Improvement title *')}
              className="px-3 py-2 rounded-lg border border-[#CBD5E1] dark:border-[#262A33] bg-white dark:bg-[#121418] text-[#0F172A] dark:text-[#F4F1EA]"
              required
            />
            <input
              value={evoMetric}
              onChange={(e) => setEvoMetric(e.target.value)}
              placeholder={tr('Целевая метрика (напр. точность переноса)', 'Зорилтот үзүүлэлт', 'Benchmark metric')}
              className="px-3 py-2 rounded-lg border border-[#CBD5E1] dark:border-[#262A33] bg-white dark:bg-[#121418] text-[#0F172A] dark:text-[#F4F1EA]"
            />
            <input
              value={evoHypothesis}
              onChange={(e) => setEvoHypothesis(e.target.value)}
              placeholder={tr('Архитектурная гипотеза *', 'Архитектурын таамаглал *', 'Architectural hypothesis *')}
              className="md:col-span-2 px-3 py-2 rounded-lg border border-[#CBD5E1] dark:border-[#262A33] bg-white dark:bg-[#121418] text-[#0F172A] dark:text-[#F4F1EA]"
              required
            />
            <div className="md:col-span-2 flex justify-end">
              <button type="submit" className="px-3.5 py-1.5 rounded-lg bg-[#0F172A] dark:bg-[#F4F1EA] text-white dark:text-[#0B0C0E] text-xs font-semibold cursor-pointer">
                {tr('Создать цикл', 'Мөчлөг үүсгэх', 'Create Cycle')}
              </button>
            </div>
          </form>
        )}

        {evolutionItems.length === 0 ? (
          <div className="p-4 rounded-xl border border-dashed border-[#CBD5E1] dark:border-[#262A33] text-xs text-[#64748B] dark:text-[#94A3B8]">
            {tr(
              'Активных гипотез улучшения пока нет. Нажмите «Предложить улучшение», чтобы зафиксировать изменение, сравнить метрики до/после и утвердить его только после ручной проверки.',
              'Идэвхтэй сайжруулалт алга. Дээрх товчоор таамаглал нэмж өмнө/дараа хэмжилтээ харьцуулна уу.',
              'No active evolution hypotheses yet. Click "Propose Improvement" to track a controlled change, compare before/after benchmark scores, and require human sign-off before adoption.'
            )}
          </div>
        ) : (
          <div className="space-y-3">
            {evolutionItems.map((it) => (
              <div key={it.id} className="p-4 rounded-xl border border-[#E2E8F0] dark:border-[#262A33] bg-[#F8FAFC]/60 dark:bg-[#0B0C0E] space-y-2 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="font-semibold text-[#0F172A] dark:text-[#F4F1EA]">{it.title}</div>
                  <div className="flex items-center gap-2">
                    <select
                      value={it.stage}
                      onChange={(e) => {
                        const nextStage = e.target.value as EvolutionStage;
                        if (nextStage === 'adoption' && !it.humanApproved) return;
                        updateEvoItem(it.id, { stage: nextStage });
                      }}
                      className="px-2 py-1 rounded border border-[#CBD5E1] dark:border-[#262A33] bg-white dark:bg-[#121418] text-[11px] font-mono text-[#0F172A] dark:text-[#F4F1EA]"
                    >
                      {EVOLUTION_STAGES.map((st) => (
                        <option key={st.id} value={st.id} disabled={st.id === 'adoption' && !it.humanApproved}>
                          {tr(st.ru, st.mn, st.en)}
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      onClick={() => updateEvoItem(it.id, { humanApproved: !it.humanApproved })}
                      className={`px-2 py-1 rounded border text-[10px] font-mono flex items-center gap-1 cursor-pointer ${
                        it.humanApproved
                          ? 'border-[#059669] bg-emerald-500/10 text-[#059669] dark:text-[#34D399]'
                          : 'border-amber-500/50 text-amber-700 dark:text-amber-300'
                      }`}
                    >
                      {it.humanApproved ? <CheckCircle2 className="w-3 h-3" /> : <AlertTriangle className="w-3 h-3" />}
                      <span>{it.humanApproved ? tr('Одобрено', 'Зөвшөөрсөн', 'Approved') : tr('Нужна проверка', 'Шалгалт хэрэгтэй', 'Needs Approval')}</span>
                    </button>
                    <button type="button" onClick={() => deleteEvoItem(it.id)} className="p-1 text-[#64748B] hover:text-rose-600 cursor-pointer">
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
                <div className="text-[#475569] dark:text-[#B8B3A8]">{it.hypothesis}</div>
                <div className="flex flex-wrap items-center gap-3 text-[11px] font-mono text-[#64748B]">
                  <span>{tr('Сигнал:', 'Дохио:', 'Signal:')} {it.sourceSignal}</span>
                  <span>{tr('Метрика:', 'Үзүүлэлт:', 'Metric:')} {it.benchmarkMetric}</span>
                  <label className="flex items-center gap-1">
                    <span>{tr('До:', 'Өмнө:', 'Before:')}</span>
                    <input
                      type="number"
                      value={it.beforeScore ?? ''}
                      onChange={(e) => updateEvoItem(it.id, { beforeScore: e.target.value === '' ? null : Number(e.target.value) })}
                      className="w-16 px-1.5 py-0.5 rounded border border-[#CBD5E1] dark:border-[#262A33] bg-white dark:bg-[#121418] text-[#0F172A] dark:text-[#F4F1EA] tabular-nums"
                    />
                  </label>
                  <label className="flex items-center gap-1">
                    <span>{tr('После:', 'Дараа:', 'After:')}</span>
                    <input
                      type="number"
                      value={it.afterScore ?? ''}
                      onChange={(e) => updateEvoItem(it.id, { afterScore: e.target.value === '' ? null : Number(e.target.value) })}
                      className="w-16 px-1.5 py-0.5 rounded border border-[#CBD5E1] dark:border-[#262A33] bg-white dark:bg-[#121418] text-[#0F172A] dark:text-[#F4F1EA] tabular-nums"
                    />
                  </label>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <GeniusForgePanel onOpenAiTeacher={onOpenAiTeacher} />

      <CasVerifierPanel onOpenAiTeacher={onOpenAiTeacher} />

      <SystemObservatoryCard />
    </div>
  );
};
