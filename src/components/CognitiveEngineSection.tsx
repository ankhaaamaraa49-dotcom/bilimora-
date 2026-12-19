import React, { useState, useEffect, useCallback, useRef } from 'react';
import { apiFetch } from '../services/apiClient.ts';
import {
  RefreshCw,
  ArrowRight,
  Trash2,
  Download,
  Check,
  AlertCircle,
  BookOpen,
} from 'lucide-react';
import type {
  UserCognitiveProfile,
  UserAccount,
  ErrorDnaCategory,
  CognitiveMirrorReport,
  LearnerPersonalProfile,
  EcosystemModuleRoadmapStatus,
  TransferChallenge,
  TransferEvaluationResult,
  ReverseLearningEvaluation,
  ThinkingModalityId,
  ThinkingModalityScore,
  CognitiveCapabilityMetric,
  MentalSimulationScenario,
  ProgramTrack,
  DevelopmentProgramState,
  AmarLaboratorySpec,
} from '../types.ts';
import { ScientificMarkdown } from './ScientificMarkdown.tsx';
import { UniversalThinkingTab } from './cognitive/UniversalThinkingTab.tsx';
import { MentalSimulationTab, type SimulationPreset } from './cognitive/MentalSimulationTab.tsx';
import { DevelopmentProgramsTab } from './cognitive/DevelopmentProgramsTab.tsx';
import { AmarLaboratoryTab } from './cognitive/AmarLaboratoryTab.tsx';
import { IqEstimatorTab } from './cognitive/IqEstimatorTab.tsx';
import { AdaptiveDrillsTab } from './cognitive/AdaptiveDrillsTab.tsx';
import type { AdaptiveDrillTrack } from '../data/adaptiveDrillsData.ts';

export type CognitiveSectionTab =
  | 'thinking'
  | 'iq_test'
  | 'adaptive_drills'
  | 'simulation'
  | 'programs'
  | 'amar_lab'
  | 'protocol'
  | 'map'
  | 'mirror'
  | 'error_dna'
  | 'decay';

interface CognitiveEngineSectionProps {
  currentUser: UserAccount | null;
  refreshTrigger: number;
  mirrorDraft?: { problem: string; attempt: string } | null;
  activeTabOverride?: CognitiveSectionTab;
  tabOverrideToken?: number;
  simulationPreset?: SimulationPreset | null;
  onOpenAiTeacher: (presetPrompt?: string) => void;
  onInterestsUpdated?: (interests: string[]) => void;
  onProfileSnapshotSync?: (profile: UserCognitiveProfile) => void;
  onProfileLoaded?: (profile: UserCognitiveProfile) => void;
}

const INTEREST_OPTIONS = [
  'Космонавтика',
  'Робототехника',
  'Экология',
  'Алгоритмы и ИИ',
  'Энергетика',
  'Биомедицина',
  'Физика частиц',
];

const ROADMAP_MODULES: EcosystemModuleRoadmapStatus[] = [
  {
    phase: 'phase_3_knowledge',
    title: 'Phase 3 · Knowledge Engine & Граф зависимостей',
    implemented: true,
    plannedCapabilities: [
      'Граф зависимостей тем и предпосылок обучения (раздел #knowledge-graph)',
      'Верификация научных утверждений, границ применимости и допущений',
    ],
  },
  {
    phase: 'phase_4_research',
    title: 'Phase 4 · Предметные лаборатории (Physics / Math / Biochem / AI)',
    implemented: true,
    plannedCapabilities: [
      '4 интерактивных симулятора в реальном времени (раздел #simulation-labs)',
      'Фазовое пространство, 3D градиент, эффект Бора и оптимизация потерь',
    ],
  },
  {
    phase: 'phase_5_global',
    title: 'Phase 5 · Global Knowledge Network',
    implemented: false,
    plannedCapabilities: [
      'Многопользовательские научные публикации учащихся с рецензированием',
      'Совместные исследовательские проекты и глобальная проверка доказательств',
    ],
  },
];

export const CognitiveEngineSection: React.FC<CognitiveEngineSectionProps> = ({
  currentUser: _currentUser,
  refreshTrigger,
  mirrorDraft,
  activeTabOverride,
  tabOverrideToken,
  simulationPreset,
  onOpenAiTeacher,
  onInterestsUpdated,
  onProfileSnapshotSync,
  onProfileLoaded,
}) => {
  const [activeTab, setActiveTab] = useState<CognitiveSectionTab>(activeTabOverride || 'thinking');
  const [profile, setProfile] = useState<UserCognitiveProfile | null>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [nowMs, setNowMs] = useState<number>(() => Date.now());

  // Universal Thinking Engine state
  const [modalities, setModalities] = useState<Record<ThinkingModalityId, ThinkingModalityScore> | null>(null);
  const [capabilities, setCapabilities] = useState<Record<string, CognitiveCapabilityMetric> | null>(null);
  const [challenges, setChallenges] = useState<any[]>([]);

  // Mental Simulation Engine state
  const [scenarios, setScenarios] = useState<MentalSimulationScenario[]>([]);

  // Development Programs state
  const [activeTrack, setActiveTrack] = useState<ProgramTrack>('30_days');
  const [programState, setProgramState] = useState<DevelopmentProgramState | null>(null);

  // Amar Laboratory state
  const [amarSpec, setAmarSpec] = useState<AmarLaboratorySpec | null>(null);

  // Cognitive Mirror form
  const [mirrorSubject, setMirrorSubject] = useState('Физика / Математика');
  const [mirrorProblem, setMirrorProblem] = useState('');
  const [mirrorAttempt, setMirrorAttempt] = useState('');
  const [mirrorUsedAi, setMirrorUsedAi] = useState(false);
  const [mirrorLoading, setMirrorLoading] = useState(false);
  const [latestMirror, setLatestMirror] = useState<CognitiveMirrorReport | null>(null);

  // Error DNA drill state
  const [drillLoadingCat, setDrillLoadingCat] = useState<ErrorDnaCategory | null>(null);
  const [activeDrill, setActiveDrill] = useState<{
    category: ErrorDnaCategory;
    title: string;
    problemText: string;
    trapWarning: string;
    checkQuestion: string;
  } | null>(null);

  // Knowledge decay new topic
  const [newTopicSubject, setNewTopicSubject] = useState('Математика');
  const [newTopicName, setNewTopicName] = useState('');
  const [newTopicScore] = useState(70);

  // Personal Profile edit
  const [personalForm, setPersonalForm] = useState<LearnerPersonalProfile | null>(null);
  const [profileSavedNotice, setProfileSavedNotice] = useState(false);

  // Transfer Task Studio state
  const [transferTopicInput, setTransferTopicInput] = useState('Закон сохранения энергии');
  const [transferLoading, setTransferLoading] = useState(false);
  const [transferChallenge, setTransferChallenge] = useState<TransferChallenge | null>(null);
  const [transferSolution, setTransferSolution] = useState('');
  const [transferEvaluating, setTransferEvaluating] = useState(false);
  const [transferResult, setTransferResult] = useState<TransferEvaluationResult | null>(null);
  const [showTransferHint, setShowTransferHint] = useState(false);

  // Reverse Learning Studio state
  const [reverseTopic, setReverseTopic] = useState('Второй закон Ньютона');
  const [reverseExplanation, setReverseExplanation] = useState('');
  const [reverseEvaluating, setReverseEvaluating] = useState(false);
  const [reverseResult, setReverseResult] = useState<ReverseLearningEvaluation | null>(null);

  // Cognitive Map radar focused skill
  const [focusedSkillId, setFocusedSkillId] = useState<string | null>(null);
  const mirrorHydratedRef = useRef(false);

  const fetchProfile = useCallback(async (signal?: AbortSignal) => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const data = await apiFetch<{ profile?: UserCognitiveProfile }>('/api/cognitive/profile', {
        signal,
      });
      if (data.profile) {
        setProfile(data.profile);
        setNowMs(Date.now());
        setPersonalForm(data.profile.personalProfile);
        onInterestsUpdated?.(data.profile.personalProfile.interests || []);
        onProfileLoaded?.(data.profile);
        if (!mirrorHydratedRef.current && data.profile.mirrorHistory?.length > 0) {
          mirrorHydratedRef.current = true;
          setLatestMirror(data.profile.mirrorHistory[0]);
        }
      }
    } catch (err: any) {
      if (err?.code !== 'TIMEOUT' && err?.name !== 'AbortError') {
        setErrorMsg(err?.message || 'Ошибка загрузки когнитивных данных');
      }
    } finally {
      setLoading(false);
    }
  }, [onInterestsUpdated, onProfileLoaded]);

  const fetchThinkingAndPrograms = useCallback(async (signal?: AbortSignal) => {
    try {
      const [modRes, capRes, chalRes, scenRes, progRes, specRes] = await Promise.allSettled([
        apiFetch<{ modalities: Record<ThinkingModalityId, ThinkingModalityScore> }>('/api/thinking/modalities', { signal }),
        apiFetch<{ capabilities: Record<string, CognitiveCapabilityMetric> }>('/api/thinking/capabilities', { signal }),
        apiFetch<{ challenges: any[] }>('/api/thinking/challenges', { signal }),
        apiFetch<{ scenarios: MentalSimulationScenario[] }>('/api/simulation/scenarios', { signal }),
        apiFetch<{ programState: DevelopmentProgramState }>(`/api/programs/${activeTrack}`, { signal }),
        apiFetch<{ spec: AmarLaboratorySpec }>('/api/amar-laboratory/spec', { signal }),
      ]);

      if (modRes.status === 'fulfilled' && modRes.value.modalities) {
        setModalities(modRes.value.modalities);
      }
      if (capRes.status === 'fulfilled' && capRes.value.capabilities) {
        setCapabilities(capRes.value.capabilities);
      }
      if (chalRes.status === 'fulfilled' && chalRes.value.challenges) {
        setChallenges(chalRes.value.challenges);
      }
      if (scenRes.status === 'fulfilled' && scenRes.value.scenarios) {
        setScenarios(scenRes.value.scenarios);
      }
      if (progRes.status === 'fulfilled' && progRes.value.programState) {
        setProgramState(progRes.value.programState);
      }
      if (specRes.status === 'fulfilled') {
        const specPayload = (specRes.value as { spec?: AmarLaboratorySpec } & Partial<AmarLaboratorySpec>);
        const resolvedSpec = specPayload?.spec ?? (specPayload?.workstationCluster ? (specPayload as AmarLaboratorySpec) : null);
        if (resolvedSpec) setAmarSpec(resolvedSpec);
      }
    } catch (err: any) {
      if (err?.name !== 'AbortError') {
        console.warn('Non-blocking thinking load warning:', err);
      }
    }
  }, [activeTrack]);

  useEffect(() => {
    const controller = new AbortController();
    fetchProfile(controller.signal);
    fetchThinkingAndPrograms(controller.signal);
    return () => controller.abort();
  }, [fetchProfile, fetchThinkingAndPrograms, refreshTrigger]);

  const handleCompleteProgramDay = async (day: number, reflection: string, timeMinutes: number): Promise<boolean> => {
    setErrorMsg(null);
    try {
      const data = await apiFetch<{
        success: boolean;
        programState?: DevelopmentProgramState;
        profile?: UserCognitiveProfile;
        error?: string;
      }>(`/api/programs/${activeTrack}/complete-day`, {
        method: 'POST',
        body: { day, reflection, timeSpentMinutes: timeMinutes },
      });
      if (data.programState) {
        setProgramState(data.programState);
      }
      if (data.profile) {
        setProfile(data.profile);
        onProfileLoaded?.(data.profile);
      }
      // Re-fetch modalities to reflect checkpoint updates
      const modRes = await apiFetch<{ modalities: Record<ThinkingModalityId, ThinkingModalityScore> }>('/api/thinking/modalities');
      if (modRes.modalities) {
        setModalities(modRes.modalities);
      }
      return true;
    } catch (err: any) {
      setErrorMsg(err?.message || 'Не удалось сохранить выполнение миссии дня');
      return false;
    }
  };

  useEffect(() => {
    if (mirrorDraft && (mirrorDraft.problem || mirrorDraft.attempt)) {
      setMirrorProblem(mirrorDraft.problem);
      setMirrorAttempt(mirrorDraft.attempt);
      setActiveTab('mirror');
    }
  }, [mirrorDraft]);

  useEffect(() => {
    if (activeTabOverride && tabOverrideToken && tabOverrideToken > 0) {
      setActiveTab(activeTabOverride);
    }
  }, [activeTabOverride, tabOverrideToken]);

  const handleRunMirror = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!mirrorProblem.trim() || !mirrorAttempt.trim() || mirrorLoading) return;
    setMirrorLoading(true);
    setErrorMsg(null);
    try {
      const data = await apiFetch<{ report?: CognitiveMirrorReport; profile?: UserCognitiveProfile }>(
        '/api/cognitive/mirror',
        {
          method: 'POST',
          body: {
            subject: mirrorSubject,
            problemText: mirrorProblem.trim(),
            studentSolution: mirrorAttempt.trim(),
            usedAiHelp: mirrorUsedAi,
          },
        }
      );
      if (data.report) {
        mirrorHydratedRef.current = true;
        setLatestMirror(data.report);
      }
      if (data.profile) {
        setProfile(data.profile);
        onProfileLoaded?.(data.profile);
      }
    } catch (err: any) {
      setErrorMsg(err?.message || 'Не удалось выполнить анализ');
    } finally {
      setMirrorLoading(false);
    }
  };

  const handleGenerateDrill = async (category: ErrorDnaCategory) => {
    setDrillLoadingCat(category);
    setErrorMsg(null);
    try {
      const data = await apiFetch<{
        drill?: {
          category: ErrorDnaCategory;
          title: string;
          problemText: string;
          trapWarning: string;
          checkQuestion: string;
        };
      }>('/api/cognitive/error-drill', {
        method: 'POST',
        body: { errorCategory: category },
      });
      if (data.drill) {
        setActiveDrill(data.drill);
      }
    } catch (err: any) {
      setErrorMsg(err?.message || 'Не удалось создать упражнение');
    } finally {
      setDrillLoadingCat(null);
    }
  };

  const handleReviewTopic = async (topicOrId: string, subject: string, qualityScore: number) => {
    setErrorMsg(null);
    try {
      const data = await apiFetch<{ profile?: UserCognitiveProfile }>(
        '/api/cognitive/decay/review',
        {
          method: 'POST',
          body: { topicOrId, subject, qualityScore },
        }
      );
      if (data.profile) {
        setProfile(data.profile);
        onProfileLoaded?.(data.profile);
      }
    } catch (err: any) {
      setErrorMsg(err?.message || 'Ошибка повторения темы');
    }
  };

  const handleAddDecayTopic = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTopicName.trim()) return;
    await handleReviewTopic(newTopicName.trim(), newTopicSubject, newTopicScore);
    setNewTopicName('');
  };

  const handleSavePersonalProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!personalForm) return;
    setErrorMsg(null);
    try {
      const data = await apiFetch<{ profile?: UserCognitiveProfile }>('/api/cognitive/profile', {
        method: 'PUT',
        body: { personalProfile: personalForm },
      });
      if (data.profile) {
        setProfile(data.profile);
        onInterestsUpdated?.(data.profile.personalProfile.interests || []);
        onProfileSnapshotSync?.(data.profile);
        onProfileLoaded?.(data.profile);
      }
      setProfileSavedNotice(true);
      setTimeout(() => setProfileSavedNotice(false), 2500);
    } catch (err: any) {
      setErrorMsg(err?.message || 'Ошибка сохранения профиля');
    }
  };

  const handleDeleteCognitiveData = async () => {
    setErrorMsg(null);
    try {
      const data = await apiFetch<{ profile?: UserCognitiveProfile }>('/api/cognitive/profile', {
        method: 'DELETE',
      });
      if (data.profile) {
        setProfile(data.profile);
        setPersonalForm(data.profile.personalProfile);
        mirrorHydratedRef.current = false;
        setLatestMirror(null);
        setActiveDrill(null);
        onProfileLoaded?.(data.profile);
      }
    } catch (err: any) {
      setErrorMsg(err?.message || 'Не удалось удалить данные');
    }
  };

  const handleExportProfile = () => {
    if (!profile) return;
    const blob = new Blob([JSON.stringify(profile, null, 2)], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `bilimora-cognitive-profile-${Date.now()}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleGenerateTransfer = async () => {
    setTransferLoading(true);
    setErrorMsg(null);
    setTransferResult(null);
    setTransferSolution('');
    setShowTransferHint(false);
    try {
      const data = await apiFetch<{ challenge?: TransferChallenge }>(
        '/api/cognitive/transfer/generate',
        {
          method: 'POST',
          body: { sourceTopic: transferTopicInput.trim() || undefined },
        }
      );
      if (data.challenge) setTransferChallenge(data.challenge);
    } catch (err: any) {
      setErrorMsg(err?.message || 'Не удалось сгенерировать задачу');
    } finally {
      setTransferLoading(false);
    }
  };

  const handleEvaluateTransfer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!transferChallenge || !transferSolution.trim() || transferEvaluating) return;
    setTransferEvaluating(true);
    setErrorMsg(null);
    try {
      const data = await apiFetch<{ evaluation?: TransferEvaluationResult; profile?: UserCognitiveProfile }>(
        '/api/cognitive/transfer/evaluate',
        {
          method: 'POST',
          body: {
            sourceConcept: transferChallenge.sourceConcept,
            problemText: transferChallenge.problemText,
            studentSolution: transferSolution.trim(),
          },
        }
      );
      if (data.evaluation) setTransferResult(data.evaluation);
      if (data.profile) {
        setProfile(data.profile);
        onProfileLoaded?.(data.profile);
      }
    } catch (err: any) {
      setErrorMsg(err?.message || 'Ошибка проверки переноса знаний');
    } finally {
      setTransferEvaluating(false);
    }
  };

  const handleEvaluateReverse = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reverseTopic.trim() || !reverseExplanation.trim() || reverseEvaluating) return;
    setReverseEvaluating(true);
    setErrorMsg(null);
    try {
      const data = await apiFetch<{ evaluation?: ReverseLearningEvaluation; profile?: UserCognitiveProfile }>(
        '/api/cognitive/reverse/evaluate',
        {
          method: 'POST',
          body: {
            topic: reverseTopic.trim(),
            studentExplanation: reverseExplanation.trim(),
          },
        }
      );
      if (data.evaluation) setReverseResult(data.evaluation);
      if (data.profile) {
        setProfile(data.profile);
        onProfileLoaded?.(data.profile);
      }
    } catch (err: any) {
      setErrorMsg(err?.message || 'Не удалось оценить объяснение');
    } finally {
      setReverseEvaluating(false);
    }
  };

  const handleAdaptiveDrillComplete = useCallback(
    async (payload: {
      track: AdaptiveDrillTrack;
      accuracyPct: number;
      levelAfter: number;
      topic: string;
    }) => {
      try {
        await apiFetch('/api/cognitive/record-event', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            eventType: 'self_attempt',
            subject:
              payload.track === 'verbal_logic' ? 'Вербальная логика' : 'Рабочая память',
            topic: `${payload.topic} (ур. ${payload.levelAfter})`,
            hasStudentAttempt: true,
            rubricScore: payload.accuracyPct,
          }),
        });
        await fetchProfile();
      } catch {
        // Keep local drill progress working seamlessly even if offline or unauthenticated
      }
    },
    [fetchProfile]
  );

  const hf = profile?.humanFirst;
  const totalInteractions =
    (hf?.selfSolvedCount || 0) +
    (hf?.assistedSolvedCount || 0) +
    (hf?.directAnswerRequests || 0) +
    (hf?.reverseLearningSessions || 0);
  const ownerQualitativeRows =
    Array.isArray(profile?.qualitativeAssessment) && profile!.qualitativeAssessment.length > 0
      ? profile!.qualitativeAssessment
      : null;

  return (
    <section
      id="cognitive-engine"
      className="py-16 lg:py-24 border-b border-[#E2E8F0] dark:border-[#262A33] bg-[#FFFFFF] dark:bg-[#0B0C0E]"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        {/* Section Header */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div>
            <p className="text-xs font-mono tracking-[0.08em] text-[#64748B] dark:text-[#848077] mb-2">
              07 · Human First · AI Second · Cognitive Engine
            </p>
            <h2 className="font-serif text-3xl sm:text-4xl font-bold text-[#0F172A] dark:text-[#F4F1EA] tracking-tight text-balance">
              Когнитивный профиль и самостоятельность мышления
            </h2>
            <p className="mt-2 text-base text-[#475569] dark:text-[#B8B3A8] max-w-2xl">
              Измеримые образовательные показатели, разбор ошибок, интервальное повторение и ориентировочный тест оценки IQ (не заменяет клиническую диагностику).
            </p>
          </div>

          <button
            type="button"
            onClick={() => fetchProfile()}
            disabled={loading}
            className="self-start lg:self-auto px-3.5 py-2 rounded-lg border border-[#E2E8F0] dark:border-[#262A33] text-xs font-medium text-[#475569] dark:text-[#B8B3A8] hover:text-[#0F172A] dark:hover:text-[#F4F1EA] flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>Обновить данные</span>
          </button>
        </div>

        {/* Navigation Tabs */}
        <div className="border-b border-[#E2E8F0] dark:border-[#262A33] flex items-center gap-5 overflow-x-auto no-scrollbar">
          {(
            [
              { id: 'thinking', label: 'Universal Thinking (9 модальностей)' },
              { id: 'iq_test', label: 'Тест оценки IQ' },
              { id: 'adaptive_drills', label: 'Тренировка памяти и логики' },
              { id: 'simulation', label: 'Discovery Lab · Симуляции' },
              { id: 'programs', label: 'Программы развития (30 / 90)' },
              { id: 'amar_lab', label: 'AMAR LABORATORY' },
              { id: 'protocol', label: 'Human First & Зависимость' },
              { id: 'map', label: 'Cognitive Map (10 навыков)' },
              { id: 'mirror', label: 'Cognitive Mirror' },
              { id: 'error_dna', label: 'Error DNA' },
              { id: 'decay', label: 'Knowledge Decay & Профиль' },
            ] as const
          ).map((tab) => {
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`py-3 text-xs sm:text-sm font-semibold border-b-2 -mb-px transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  isActive
                    ? 'border-[#1D4ED8] dark:border-[#3B82F6] text-[#0F172A] dark:text-[#F4F1EA]'
                    : 'border-transparent text-[#64748B] dark:text-[#848077] hover:text-[#0F172A] dark:hover:text-[#F4F1EA]'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* OWNER-ONLY QUALITATIVE TABLE (STRICTLY SEPARATED FROM TASK-COMPUTED NUMERIC SCORES) */}
        {ownerQualitativeRows && (
          <div className="p-5 sm:p-6 rounded-xl border border-[#1D4ED8]/25 dark:border-[#3B82F6]/25 bg-[#F8FAFC] dark:bg-[#121418] space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
              <div className="space-y-1">
                <p className="text-[11px] font-mono text-[#1D4ED8] dark:text-[#3B82F6]">
                  Личная карточка владельца · отдельно от числовых баллов за задачи
                </p>
                <h3 className="font-serif text-xl font-bold text-[#0F172A] dark:text-[#F4F1EA]">
                  Качественная самооценка (16 типов мышления)
                </h3>
                <p className="text-xs text-[#64748B] dark:text-[#848077] max-w-2xl">
                  Эта таблица хранит точную качественную оценку без искусственных баллов 100/100. Числовые уровни на вкладке Cognitive Map обновляются только по реально выполненным заданиям.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setActiveTab('adaptive_drills')}
                className="self-start px-3.5 py-2 rounded-lg bg-[#1D4ED8] hover:bg-[#1E40AF] text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
              >
                <span>Тренировать слабые зоны</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-[#E2E8F0] dark:border-[#262A33] text-[#64748B] dark:text-[#848077]">
                    <th className="py-2 pr-3 font-medium w-10">№</th>
                    <th className="py-2 pr-4 font-medium">Тип мышления</th>
                    <th className="py-2 font-medium">Новая оценка</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2E8F0]/70 dark:divide-[#262A33]/70">
                  {ownerQualitativeRows.map((row) => {
                    const isPriority = row.focusTag === 'priority_drill';
                    return (
                      <tr
                        key={row.index}
                        className={isPriority ? 'bg-amber-500/[0.06] dark:bg-amber-400/[0.07]' : ''}
                      >
                        <td className="py-2 pr-3 font-mono tabular-nums text-[#64748B] dark:text-[#848077]">
                          {row.index}
                        </td>
                        <td className="py-2 pr-4 font-semibold text-[#0F172A] dark:text-[#F4F1EA]">
                          {row.thinkingType}
                        </td>
                        <td
                          className={`py-2 ${
                            isPriority
                              ? 'font-medium text-amber-800 dark:text-amber-300'
                              : 'text-[#475569] dark:text-[#B8B3A8]'
                          }`}
                        >
                          {row.assessment}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {errorMsg && (
          <div className="p-3.5 rounded-lg border border-red-500/40 bg-red-500/5 text-xs text-red-600 dark:text-red-400 flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        {/* TAB 0A: UNIVERSAL THINKING ENGINE (9 MODALITIES & METRIC DYNAMICS) */}
        {activeTab === 'thinking' && (
          <UniversalThinkingTab
            modalities={modalities}
            capabilities={capabilities}
            challenges={challenges}
            ageCategory={profile?.personalProfile.ageCategory}
            confidenceCalibration={profile?.confidenceCalibration}
            onRefresh={() => {
              fetchProfile();
              fetchThinkingAndPrograms();
            }}
            onOpenAiTeacher={onOpenAiTeacher}
          />
        )}

        {/* TAB 0A-2: ORIENTATIONAL IQ ESTIMATOR */}
        {activeTab === 'iq_test' && (
          <IqEstimatorTab onOpenAiTeacher={onOpenAiTeacher} />
        )}

        {/* TAB 0A-3: ADAPTIVE VERBAL-LOGIC & WORKING MEMORY DRILLS */}
        {activeTab === 'adaptive_drills' && (
          <AdaptiveDrillsTab
            onOpenAiTeacher={onOpenAiTeacher}
            onDrillComplete={handleAdaptiveDrillComplete}
          />
        )}

        {/* TAB 0B: DISCOVERY LAB & FORMULA FALSIFICATION */}
        {activeTab === 'simulation' && (
          <MentalSimulationTab
            scenarios={scenarios}
            simulationPreset={simulationPreset}
            onOpenAiTeacher={onOpenAiTeacher}
            onEvaluationComplete={() => {
              fetchProfile();
              fetchThinkingAndPrograms();
            }}
          />
        )}

        {/* TAB 0C: 30 & 90 DAY DEVELOPMENT PROGRAMS */}
        {activeTab === 'programs' && (
          <DevelopmentProgramsTab
            activeTrack={activeTrack}
            programState={programState}
            onTrackChange={(track) => setActiveTrack(track)}
            onCompleteDay={handleCompleteProgramDay}
            onOpenAiTeacher={onOpenAiTeacher}
          />
        )}

        {/* TAB 0D: AMAR LABORATORY FUTURE INFRASTRUCTURE & 6-DOF ROBOTICS */}
        {activeTab === 'amar_lab' && (
          <AmarLaboratoryTab
            spec={amarSpec}
            onOpenAiTeacher={onOpenAiTeacher}
          />
        )}

        {/* TAB 1: HUMAN FIRST PROTOCOL & AI DEPENDENCY MONITOR */}
        {activeTab === 'protocol' && hf && (
          <div className="space-y-8 animate-fadeIn">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div className="p-5 rounded-xl border border-[#E2E8F0] dark:border-[#262A33] bg-white dark:bg-[#121418]">
                <div className="text-xs text-[#64748B] dark:text-[#848077]">Индекс самостоятельности</div>
                <div className="mt-2 font-mono text-2xl font-bold text-[#1D4ED8] dark:text-[#3B82F6] tabular-nums">
                  {hf.independenceRatio}%
                </div>
                <div className="mt-1 text-[11px] text-[#64748B] dark:text-[#848077]">
                  На основе {totalInteractions} сессий
                </div>
              </div>

              <div className="p-5 rounded-xl border border-[#E2E8F0] dark:border-[#262A33] bg-white dark:bg-[#121418]">
                <div className="text-xs text-[#64748B] dark:text-[#848077]">Решено со своей попыткой</div>
                <div className="mt-2 font-mono text-2xl font-bold text-[#0F172A] dark:text-[#F4F1EA] tabular-nums">
                  {hf.selfSolvedCount}
                </div>
                <div className="mt-1 text-[11px] text-[#64748B] dark:text-[#848077]">
                  Прямых ответов без попытки: {hf.directAnswerRequests}
                </div>
              </div>

              <div className="p-5 rounded-xl border border-[#E2E8F0] dark:border-[#262A33] bg-white dark:bg-[#121418]">
                <div className="text-xs text-[#64748B] dark:text-[#848077]">Обратное обучение</div>
                <div className="mt-2 font-mono text-2xl font-bold text-[#0F172A] dark:text-[#F4F1EA] tabular-nums">
                  {hf.reverseLearningSessions}
                </div>
                <div className="mt-1 text-[11px] text-[#64748B] dark:text-[#848077]">
                  Качество объяснения: {hf.explanationScore > 0 ? `${hf.explanationScore}%` : 'нет данных'}
                </div>
              </div>

              <div className="p-5 rounded-xl border border-[#E2E8F0] dark:border-[#262A33] bg-white dark:bg-[#121418]">
                <div className="text-xs text-[#64748B] dark:text-[#848077]">Аргументация и ошибки</div>
                <div className="mt-2 font-mono text-2xl font-bold text-[#0F172A] dark:text-[#F4F1EA] tabular-nums">
                  {hf.argumentationScore > 0 ? `${hf.argumentationScore}%` : '—'}
                </div>
                <div className="mt-1 text-[11px] text-[#64748B] dark:text-[#848077]">
                  Разобрано ошибок: {hf.errorsFoundCount} · Подсказок: {hf.hintsUsedTotal}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* AI Dependency Monitor */}
              <div className="p-6 rounded-xl border border-[#E2E8F0] dark:border-[#262A33] bg-white dark:bg-[#121418] space-y-4">
                <h3 className="font-serif text-lg font-bold text-[#0F172A] dark:text-[#F4F1EA]">
                  AI Dependency Monitor
                </h3>
                <p className="text-xs leading-relaxed text-[#475569] dark:text-[#B8B3A8]">
                  Показатель показывает не «уровень интеллекта», а учебную привычку: как часто вы формулируете собственную гипотезу до обращения к ИИ, сколько подсказок используете и проверяете ли себя через перенос знаний.
                </p>

                <div className="space-y-3 pt-2 border-t border-[#E2E8F0] dark:border-[#262A33] text-xs">
                  <div className="flex justify-between">
                    <span className="text-[#475569] dark:text-[#B8B3A8]">Доля прямых запросов без попытки:</span>
                    <span className="font-mono font-semibold text-[#0F172A] dark:text-[#F4F1EA] tabular-nums">
                      {totalInteractions > 0
                        ? `${Math.round((hf.directAnswerRequests / totalInteractions) * 100)}%`
                        : '0%'}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#475569] dark:text-[#B8B3A8]">Решено с пошаговыми наводками:</span>
                    <span className="font-mono font-semibold text-[#0F172A] dark:text-[#F4F1EA] tabular-nums">
                      {hf.assistedSolvedCount}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#475569] dark:text-[#B8B3A8]">Задачи на перенос знаний:</span>
                    <span className="font-mono font-semibold text-[#0F172A] dark:text-[#F4F1EA] tabular-nums">
                      {hf.transferTasksSolved} / {hf.transferTasksAttempted}
                    </span>
                  </div>
                </div>

                <div className="pt-3 flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => onOpenAiTeacher('Разберём задачу в сократовском режиме: задай первый наводящий вопрос.')}
                    className="px-3.5 py-2 rounded-lg bg-[#1D4ED8] dark:bg-[#3B82F6] text-white text-xs font-semibold hover:bg-[#1E40AF] dark:hover:bg-[#2563EB] transition-colors cursor-pointer"
                  >
                    Начать в Сократовском режиме
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveTab('mirror')}
                    className="px-3.5 py-2 rounded-lg border border-[#E2E8F0] dark:border-[#262A33] text-xs font-semibold text-[#0F172A] dark:text-[#F4F1EA] hover:bg-[#F8FAFC] dark:hover:bg-[#1A1D23] transition-colors cursor-pointer"
                  >
                    Проверить своё решение в Mirror
                  </button>
                </div>
              </div>

              {/* Honest Ecosystem Implementation Roadmap (Section 14 honesty requirement) */}
              <div className="p-6 rounded-xl border border-[#E2E8F0] dark:border-[#262A33] bg-white dark:bg-[#121418] space-y-4">
                <h3 className="font-serif text-lg font-bold text-[#0F172A] dark:text-[#F4F1EA]">
                  Модули экосистемы Bilimora (Phases 1–5)
                </h3>
                <p className="text-xs leading-relaxed text-[#475569] dark:text-[#B8B3A8]">
                  Phase 1 (Core: Архи в 12 режимах), Phase 2 (Cognitive Engine), Phase 3 (Knowledge Graph и проверка утверждений) и Phase 4 (Предметные лаборатории) активны. Phase 5 подготовлена как контракт для следующего этапа:
                </p>

                <div className="space-y-3 pt-1">
                  {ROADMAP_MODULES.map((mod) => (
                    <div key={mod.phase} className="pt-2.5 border-t border-[#E2E8F0] dark:border-[#262A33]">
                      <div className="flex items-center justify-between gap-2 text-xs font-semibold text-[#0F172A] dark:text-[#F4F1EA]">
                        <span>{mod.title}</span>
                        <span
                          className={`font-mono text-[11px] ${
                            mod.implemented
                              ? 'text-[#059669] dark:text-[#34D399]'
                              : 'text-[#64748B] dark:text-[#848077]'
                          }`}
                        >
                          {mod.implemented ? 'Активно' : 'В архитектуре'}
                        </span>
                      </div>
                      <ul className="mt-1 space-y-0.5 text-[11px] text-[#475569] dark:text-[#B8B3A8]">
                        {mod.plannedCapabilities.map((cap, i) => (
                          <li key={i}>· {cap}</li>
                        ))}
                      </ul>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Interactive Transfer Task Studio + Reverse Learning Studio */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Transfer Task Studio */}
              <div className="p-6 rounded-xl border border-[#E2E8F0] dark:border-[#262A33] bg-white dark:bg-[#121418] space-y-4 text-xs">
                <div>
                  <h3 className="font-serif text-lg font-bold text-[#0F172A] dark:text-[#F4F1EA]">
                    Тренажёр переноса знаний (Transfer Learning)
                  </h3>
                  <p className="text-xs text-[#475569] dark:text-[#B8B3A8] mt-1">
                    Проверка способности применить знакомый принцип в незнакомой научной области.
                  </p>
                </div>

                <div className="flex gap-2">
                  <input
                    type="text"
                    value={transferTopicInput}
                    onChange={(e) => setTransferTopicInput(e.target.value)}
                    placeholder="Принцип (например: Закон сохранения импульса)"
                    className="flex-1 px-3 py-2 rounded-lg border border-[#E2E8F0] dark:border-[#262A33] bg-[#FFFFFF] dark:bg-[#0B0C0E] text-xs"
                  />
                  <button
                    type="button"
                    disabled={transferLoading}
                    onClick={handleGenerateTransfer}
                    className="px-3.5 py-2 rounded-lg bg-[#1D4ED8] dark:bg-[#3B82F6] text-white font-semibold flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                  >
                    {transferLoading && <RefreshCw className="w-3.5 h-3.5 animate-spin" />}
                    <span>Создать задачу</span>
                  </button>
                </div>

                {transferChallenge && (
                  <form onSubmit={handleEvaluateTransfer} className="space-y-3 pt-3 border-t border-[#E2E8F0] dark:border-[#262A33]">
                    <div>
                      <div className="text-[11px] font-mono text-[#64748B] dark:text-[#848077]">
                        Новый контекст: {transferChallenge.newContext}
                      </div>
                      <h4 className="font-serif text-sm font-bold text-[#0F172A] dark:text-[#F4F1EA] mt-0.5">
                        {transferChallenge.title}
                      </h4>
                    </div>

                    <div className="p-3 rounded-lg bg-[#F8FAFC] dark:bg-[#1A1D23] text-[#0F172A] dark:text-[#F4F1EA]">
                      <ScientificMarkdown content={transferChallenge.problemText} />
                    </div>

                    <button
                      type="button"
                      onClick={() => setShowTransferHint((v) => !v)}
                      className="text-[11px] font-semibold text-[#1D4ED8] dark:text-[#3B82F6] hover:underline cursor-pointer"
                    >
                      {showTransferHint ? 'Скрыть подсказку' : 'Показать наводящую подсказку'}
                    </button>

                    {showTransferHint && (
                      <div className="p-2.5 rounded-lg border border-[#E2E8F0] dark:border-[#262A33] text-[#475569] dark:text-[#B8B3A8]">
                        <ScientificMarkdown content={transferChallenge.guidingHint} inlineOnly />
                      </div>
                    )}

                    <textarea
                      rows={3}
                      required
                      value={transferSolution}
                      onChange={(e) => setTransferSolution(e.target.value)}
                      placeholder="Напишите, какой фундаментальный закон переносится и ваше решение..."
                      className="w-full px-3 py-2 rounded-lg border border-[#E2E8F0] dark:border-[#262A33] bg-[#FFFFFF] dark:bg-[#0B0C0E] text-xs"
                    />

                    <button
                      type="submit"
                      disabled={transferEvaluating || !transferSolution.trim()}
                      className="w-full py-2 rounded-lg bg-[#0F172A] dark:bg-[#F4F1EA] text-[#FFFFFF] dark:text-[#0B0C0E] font-semibold flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-40"
                    >
                      {transferEvaluating && <RefreshCw className="w-3.5 h-3.5 animate-spin" />}
                      <span>Проверить перенос знаний</span>
                    </button>
                  </form>
                )}

                {transferResult && (
                  <div className="p-3.5 rounded-lg border border-[#E2E8F0] dark:border-[#262A33] bg-[#F8FAFC]/60 dark:bg-[#1A1D23] space-y-2">
                    <div className="flex items-center justify-between font-semibold">
                      <span className={transferResult.passed ? 'text-[#059669] dark:text-[#34D399]' : 'text-[#D97706]'}>
                        {transferResult.passed ? 'Перенос принципа подтверждён' : 'Требуется доработка логики переноса'}
                      </span>
                      <span className="font-mono tabular-nums">{transferResult.score}%</span>
                    </div>
                    {transferResult.correctPrincipleTransfer.length > 0 && (
                      <div className="text-[#475569] dark:text-[#B8B3A8]">
                        <strong>Верно:</strong> {transferResult.correctPrincipleTransfer.join('; ')}
                      </div>
                    )}
                    {transferResult.missingLinks.length > 0 && (
                      <div className="text-[#475569] dark:text-[#B8B3A8]">
                        <strong>Недостающие звенья:</strong> {transferResult.missingLinks.join('; ')}
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Reverse Learning Studio */}
              <div className="p-6 rounded-xl border border-[#E2E8F0] dark:border-[#262A33] bg-white dark:bg-[#121418] space-y-4 text-xs">
                <div>
                  <h3 className="font-serif text-lg font-bold text-[#0F172A] dark:text-[#F4F1EA]">
                    Обратное обучение · Объясни тему Архи
                  </h3>
                  <p className="text-xs text-[#475569] dark:text-[#B8B3A8] mt-1">
                    Лучший тест на понимание — объяснить концепцию своими словами. Архи найдёт пробелы и упущенные границы модели.
                  </p>
                </div>

                <form onSubmit={handleEvaluateReverse} className="space-y-3">
                  <input
                    type="text"
                    required
                    value={reverseTopic}
                    onChange={(e) => setReverseTopic(e.target.value)}
                    placeholder="Тема (например: Эффект Бора или Теорема Нётер)"
                    className="w-full px-3 py-2 rounded-lg border border-[#E2E8F0] dark:border-[#262A33] bg-[#FFFFFF] dark:bg-[#0B0C0E] text-xs"
                  />
                  <textarea
                    rows={4}
                    required
                    value={reverseExplanation}
                    onChange={(e) => setReverseExplanation(e.target.value)}
                    placeholder="Объясните принцип простым и точным языком, указав, при каких условиях он работает..."
                    className="w-full px-3 py-2 rounded-lg border border-[#E2E8F0] dark:border-[#262A33] bg-[#FFFFFF] dark:bg-[#0B0C0E] text-xs"
                  />
                  <button
                    type="submit"
                    disabled={reverseEvaluating || !reverseTopic.trim() || !reverseExplanation.trim()}
                    className="w-full py-2.5 rounded-lg bg-[#1D4ED8] dark:bg-[#3B82F6] hover:bg-[#1E40AF] text-white font-semibold flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-40"
                  >
                    {reverseEvaluating && <RefreshCw className="w-3.5 h-3.5 animate-spin" />}
                    <span>Оценить моё объяснение</span>
                  </button>
                </form>

                {reverseResult && (
                  <div className="p-3.5 rounded-lg border border-[#E2E8F0] dark:border-[#262A33] bg-[#F8FAFC]/60 dark:bg-[#1A1D23] space-y-2">
                    <div className="flex items-center justify-between font-semibold">
                      <span className="text-[#0F172A] dark:text-[#F4F1EA]">Точность и ясность объяснения</span>
                      <span className="font-mono text-[#1D4ED8] dark:text-[#3B82F6] tabular-nums">
                        {reverseResult.clarityScore}%
                      </span>
                    </div>
                    {reverseResult.strengths.length > 0 && (
                      <div className="text-[#475569] dark:text-[#B8B3A8]">
                        <strong>Сильные стороны:</strong> {reverseResult.strengths.join('; ')}
                      </div>
                    )}
                    {reverseResult.gapsAndMisconceptions.length > 0 && (
                      <div className="text-[#475569] dark:text-[#B8B3A8]">
                        <strong>Пробелы:</strong> {reverseResult.gapsAndMisconceptions.join('; ')}
                      </div>
                    )}
                    {reverseResult.boundaryConditionsMissed.length > 0 && (
                      <div className="text-[#475569] dark:text-[#B8B3A8]">
                        <strong>Упущенные ограничения:</strong> {reverseResult.boundaryConditionsMissed.join('; ')}
                      </div>
                    )}
                    <div className="pt-2 border-t border-[#E2E8F0] dark:border-[#262A33] text-[#0F172A] dark:text-[#F4F1EA]">
                      <strong>Контрольный вопрос Архи:</strong>{' '}
                      <ScientificMarkdown content={reverseResult.followUpQuestion} inlineOnly />
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: COGNITIVE MAP (10 SKILLS + SVG DECAGON RADAR) */}
        {activeTab === 'map' && profile && (
          <div className="space-y-6 animate-fadeIn">
            {/* SVG 10-Axis Cognitive Profile Radar */}
            {(() => {
              const skillList = Object.values(profile.skills);
              const size = 380;
              const cx = size / 2;
              const cy = size / 2;
              const radius = 128;
              const levels = [20, 40, 60, 80, 100];

              const getPoint = (idx: number, pct: number): [number, number] => {
                const angle = (Math.PI * 2 * idx) / skillList.length - Math.PI / 2;
                const r = (Math.max(6, pct) / 100) * radius;
                return [cx + Math.cos(angle) * r, cy + Math.sin(angle) * r];
              };

              const polygonPoints = skillList
                .map((sk, idx) => getPoint(idx, sk.level).join(','))
                .join(' ');

              const avgLevel = Math.round(
                skillList.reduce((sum, s) => sum + s.level, 0) / Math.max(1, skillList.length)
              );

              return (
                <div className="p-6 rounded-xl border border-[#E2E8F0] dark:border-[#262A33] bg-white dark:bg-[#121418] grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
                  <div className="lg:col-span-6 flex justify-center">
                    <svg viewBox={`0 0 ${size} ${size}`} className="w-full max-w-[380px] h-auto select-none">
                      {levels.map((lv) => {
                        const ringPts = skillList
                          .map((_, idx) => getPoint(idx, lv).join(','))
                          .join(' ');
                        return (
                          <polygon
                            key={lv}
                            points={ringPts}
                            fill="none"
                            stroke="currentColor"
                            className="text-[#E2E8F0] dark:text-[#262A33]"
                            strokeWidth={1}
                          />
                        );
                      })}

                      {skillList.map((sk, idx) => {
                        const [ox, oy] = getPoint(idx, 100);
                        const angle = (Math.PI * 2 * idx) / skillList.length - Math.PI / 2;
                        const lx = cx + Math.cos(angle) * (radius + 26);
                        const ly = cy + Math.sin(angle) * (radius + 22);
                        const [px, py] = getPoint(idx, sk.level);
                        const isFocused = focusedSkillId === sk.id;

                        return (
                          <g
                            key={sk.id}
                            onClick={() => setFocusedSkillId(sk.id)}
                            className="cursor-pointer"
                          >
                            <line
                              x1={cx}
                              y1={cy}
                              x2={ox}
                              y2={oy}
                              stroke="currentColor"
                              className="text-[#E2E8F0] dark:text-[#262A33]"
                              strokeWidth={1}
                            />
                            <circle
                              cx={px}
                              cy={py}
                              r={isFocused ? 5.5 : 3.8}
                              className="fill-[#1D4ED8] dark:fill-[#3B82F6]"
                            />
                            <text
                              x={lx}
                              y={ly}
                              textAnchor="middle"
                              dominantBaseline="middle"
                              className={`text-[9px] font-mono ${
                                isFocused
                                  ? 'fill-[#1D4ED8] dark:fill-[#3B82F6] font-bold'
                                  : 'fill-[#475569] dark:fill-[#B8B3A8]'
                              }`}
                            >
                              {sk.name.split(' ')[0]}
                            </text>
                          </g>
                        );
                      })}

                      <polygon
                        points={polygonPoints}
                        className="fill-[#1D4ED8]/15 dark:fill-[#3B82F6]/20 stroke-[#1D4ED8] dark:stroke-[#3B82F6]"
                        strokeWidth={2}
                      />
                    </svg>
                  </div>

                  <div className="lg:col-span-6 space-y-4">
                    <div>
                      <div className="text-xs font-mono text-[#64748B] dark:text-[#848077]">
                        Профиль 10 когнитивных навыков · Нажмите на вершину для фокуса
                      </div>
                      <h3 className="font-serif text-2xl font-bold text-[#0F172A] dark:text-[#F4F1EA] mt-1">
                        Радар интеллектуальной самостоятельности
                      </h3>
                    </div>

                    <p className="text-xs text-[#475569] dark:text-[#B8B3A8] leading-relaxed">
                      Средний уровень по 10 направлениям: <strong className="font-mono tabular-nums text-[#1D4ED8] dark:text-[#3B82F6]">{avgLevel}%</strong>. Значения растут только после реального решения задач, лабораторных гипотез, проверок Cognitive Mirror и сессий обратного обучения.
                    </p>

                    {focusedSkillId && profile.skills[focusedSkillId as keyof typeof profile.skills] && (
                      <div className="p-3.5 rounded-lg bg-[#F8FAFC] dark:bg-[#1A1D23] text-xs space-y-1">
                        <div className="font-semibold text-[#0F172A] dark:text-[#F4F1EA]">
                          Выбранный навык: {profile.skills[focusedSkillId as keyof typeof profile.skills].name} ({profile.skills[focusedSkillId as keyof typeof profile.skills].level}%)
                        </div>
                        <div className="text-[#475569] dark:text-[#B8B3A8]">
                          Рекомендация: {profile.skills[focusedSkillId as keyof typeof profile.skills].recommendedExercises[0]}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              );
            })()}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {Object.values(profile.skills).map((skill) => {
                const isFocused = focusedSkillId === skill.id;
                return (
                <div
                  key={skill.id}
                  onClick={() => setFocusedSkillId(skill.id)}
                  className={`p-5 rounded-xl border bg-white dark:bg-[#121418] space-y-3 transition-colors cursor-pointer ${
                    isFocused
                      ? 'border-[#1D4ED8] dark:border-[#3B82F6]'
                      : 'border-[#E2E8F0] dark:border-[#262A33]'
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h4 className="font-serif text-base font-bold text-[#0F172A] dark:text-[#F4F1EA]">
                        {skill.name}
                      </h4>
                      <p className="text-xs text-[#475569] dark:text-[#B8B3A8] mt-0.5">
                        {skill.description}
                      </p>
                    </div>
                    <div className="text-right shrink-0">
                      <div className="font-mono text-lg font-bold text-[#1D4ED8] dark:text-[#3B82F6] tabular-nums">
                        {skill.level}%
                      </div>
                      <div className="text-[11px] font-mono text-[#64748B] dark:text-[#848077] tabular-nums">
                        задач: {skill.tasksCompleted}
                      </div>
                    </div>
                  </div>

                  {/* Progress Track */}
                  <div className="w-full h-1.5 rounded-full bg-[#F8FAFC] dark:bg-[#1A1D23] overflow-hidden">
                    <div
                      className="h-full bg-[#1D4ED8] dark:bg-[#3B82F6] transition-all duration-300"
                      style={{ width: `${skill.level}%` }}
                    />
                  </div>

                  <div className="text-[11px] text-[#475569] dark:text-[#B8B3A8] space-y-1">
                    {skill.strengths.length > 0 && (
                      <div>
                        <strong className="text-[#0F172A] dark:text-[#F4F1EA]">Сильные стороны:</strong>{' '}
                        {skill.strengths.join('; ')}
                      </div>
                    )}
                    {skill.difficulties.length > 0 && (
                      <div>
                        <strong className="text-[#0F172A] dark:text-[#F4F1EA]">Трудности:</strong>{' '}
                        {skill.difficulties.join('; ')}
                      </div>
                    )}
                    <div>
                      <strong className="text-[#0F172A] dark:text-[#F4F1EA]">Упражнение:</strong>{' '}
                      {skill.recommendedExercises[0]}
                    </div>
                  </div>

                  <div className="pt-2 border-t border-[#E2E8F0] dark:border-[#262A33] flex items-center justify-between gap-2">
                    <span className="text-[11px] font-mono text-[#64748B] dark:text-[#848077]">
                      {skill.history.length > 0
                        ? `Последнее: ${skill.history[skill.history.length - 1].delta >= 0 ? '+' : ''}${
                            skill.history[skill.history.length - 1].delta
                          }%`
                        : 'Пока не оценивался'}
                    </span>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onOpenAiTeacher(
                          `Предложи 1 задачу для тренировки навыка «${skill.name}» (без готового ответа, сначала дай мне подумать).`
                        );
                      }}
                      className="text-xs font-semibold text-[#1D4ED8] dark:text-[#3B82F6] hover:underline flex items-center gap-1 cursor-pointer"
                    >
                      <span>Тренировать</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
              })}
            </div>
          </div>
        )}

        {/* TAB 3: COGNITIVE MIRROR */}
        {activeTab === 'mirror' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 animate-fadeIn">
            <form
              onSubmit={handleRunMirror}
              className="lg:col-span-5 p-6 rounded-xl border border-[#E2E8F0] dark:border-[#262A33] bg-white dark:bg-[#121418] space-y-4 self-start"
            >
              <div>
                <h3 className="font-serif text-lg font-bold text-[#0F172A] dark:text-[#F4F1EA]">
                  Разбор хода мышления
                </h3>
                <p className="text-xs text-[#475569] dark:text-[#B8B3A8] mt-1">
                  Опишите условие задачи и свой собственный ход решения. Архи разберёт ваши предположения, верные переходы, точные ошибки и обновит Cognitive Map.
                </p>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-[#0F172A] dark:text-[#F4F1EA]">Предмет</label>
                <input
                  type="text"
                  value={mirrorSubject}
                  onChange={(e) => setMirrorSubject(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-[#E2E8F0] dark:border-[#262A33] bg-[#FFFFFF] dark:bg-[#0B0C0E] text-xs text-[#0F172A] dark:text-[#F4F1EA]"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-[#0F172A] dark:text-[#F4F1EA]">Условие задачи *</label>
                <textarea
                  rows={3}
                  required
                  value={mirrorProblem}
                  onChange={(e) => setMirrorProblem(e.target.value)}
                  placeholder="Например: Решить уравнение x² - 5x + 6 = 0 или описать движение тела..."
                  className="w-full px-3 py-2 rounded-lg border border-[#E2E8F0] dark:border-[#262A33] bg-[#FFFFFF] dark:bg-[#0B0C0E] text-xs text-[#0F172A] dark:text-[#F4F1EA]"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-[#0F172A] dark:text-[#F4F1EA]">
                  Ваш ход решения и рассуждения *
                </label>
                <textarea
                  rows={4}
                  required
                  value={mirrorAttempt}
                  onChange={(e) => setMirrorAttempt(e.target.value)}
                  placeholder="Запишите шаги, формулы и допущения, которые вы сделали..."
                  className="w-full px-3 py-2 rounded-lg border border-[#E2E8F0] dark:border-[#262A33] bg-[#FFFFFF] dark:bg-[#0B0C0E] text-xs text-[#0F172A] dark:text-[#F4F1EA]"
                />
              </div>

              <label className="flex items-center gap-2 text-xs text-[#475569] dark:text-[#B8B3A8] cursor-pointer">
                <input
                  type="checkbox"
                  checked={mirrorUsedAi}
                  onChange={(e) => setMirrorUsedAi(e.target.checked)}
                />
                <span>Использовались подсказки ИИ при решении</span>
              </label>

              <button
                type="submit"
                disabled={mirrorLoading || !mirrorProblem.trim() || !mirrorAttempt.trim()}
                className="w-full py-2.5 rounded-lg bg-[#1D4ED8] dark:bg-[#3B82F6] hover:bg-[#1E40AF] dark:hover:bg-[#2563EB] disabled:opacity-40 text-white text-xs font-semibold cursor-pointer flex items-center justify-center gap-2"
              >
                {mirrorLoading && <RefreshCw className="w-3.5 h-3.5 animate-spin" />}
                <span>{mirrorLoading ? 'Анализируем ход мысли...' : 'Запустить Cognitive Mirror'}</span>
              </button>
            </form>

            <div className="lg:col-span-7 space-y-4">
              {latestMirror ? (
                <div className="p-6 rounded-xl border border-[#E2E8F0] dark:border-[#262A33] bg-white dark:bg-[#121418] space-y-4 text-xs leading-relaxed">
                  <div className="flex items-center justify-between border-b border-[#E2E8F0] dark:border-[#262A33] pb-3">
                    <div>
                      <span className="font-mono text-[11px] text-[#64748B] dark:text-[#848077]">
                        {latestMirror.subject} · {new Date(latestMirror.createdAt).toLocaleString('ru-RU')}
                      </span>
                      <h4 className="font-serif text-base font-bold text-[#0F172A] dark:text-[#F4F1EA] mt-0.5">
                        Отчёт Cognitive Mirror
                      </h4>
                    </div>
                  </div>

                  <div>
                    <div className="font-semibold text-[#0F172A] dark:text-[#F4F1EA] mb-1">1. Подход ученика</div>
                    <ScientificMarkdown content={latestMirror.studentApproach} />
                  </div>

                  {latestMirror.methodsUsed.length > 0 && (
                    <div>
                      <div className="font-semibold text-[#0F172A] dark:text-[#F4F1EA] mb-1">2. Использованные методы</div>
                      <ul className="list-disc pl-4 space-y-0.5 text-[#475569] dark:text-[#B8B3A8]">
                        {latestMirror.methodsUsed.map((m, i) => (
                          <li key={i}><ScientificMarkdown content={m} inlineOnly /></li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {latestMirror.validTransitions.length > 0 && (
                    <div>
                      <div className="font-semibold text-[#0F172A] dark:text-[#F4F1EA] mb-1">3. Верные логические переходы</div>
                      <ul className="list-disc pl-4 space-y-0.5 text-[#475569] dark:text-[#B8B3A8]">
                        {latestMirror.validTransitions.map((v, i) => (
                          <li key={i}><ScientificMarkdown content={v} inlineOnly /></li>
                        ))}
                      </ul>
                    </div>
                  )}

                  <div>
                    <div className="font-semibold text-[#0F172A] dark:text-[#F4F1EA] mb-1">4. Выявленные ошибки (Error DNA)</div>
                    {latestMirror.errorSpots.length === 0 ? (
                      <p className="text-[#475569] dark:text-[#B8B3A8]">Критических ошибок в шагах не обнаружено.</p>
                    ) : (
                      <ul className="space-y-2">
                        {latestMirror.errorSpots.map((err, i) => (
                          <li key={i} className="p-2.5 rounded-lg bg-[#F8FAFC] dark:bg-[#1A1D23] text-[#0F172A] dark:text-[#F4F1EA]">
                            <span className="font-mono text-[10px] uppercase text-[#1D4ED8] dark:text-[#3B82F6] block mb-0.5">
                              {err.category}
                            </span>
                            <div><ScientificMarkdown content={err.detail} inlineOnly /></div>
                            <div className="text-[#475569] dark:text-[#B8B3A8] mt-1">
                              Исправление: <ScientificMarkdown content={err.fix} inlineOnly />
                            </div>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>

                  {latestMirror.alternativeSolutions.length > 0 && (
                    <div>
                      <div className="font-semibold text-[#0F172A] dark:text-[#F4F1EA] mb-1">5. Альтернативные способы</div>
                      <ul className="list-disc pl-4 space-y-0.5 text-[#475569] dark:text-[#B8B3A8]">
                        {latestMirror.alternativeSolutions.map((alt, i) => (
                          <li key={i}><ScientificMarkdown content={alt} inlineOnly /></li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {latestMirror.improvementPlan.length > 0 && (
                    <div>
                      <div className="font-semibold text-[#0F172A] dark:text-[#F4F1EA] mb-1">6. Как улучшить процесс решения</div>
                      <ul className="list-disc pl-4 space-y-0.5 text-[#475569] dark:text-[#B8B3A8]">
                        {latestMirror.improvementPlan.map((step, i) => (
                          <li key={i}><ScientificMarkdown content={step} inlineOnly /></li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              ) : (
                <div className="p-8 rounded-xl border border-[#E2E8F0] dark:border-[#262A33] bg-white dark:bg-[#121418] text-center text-xs text-[#64748B] dark:text-[#848077]">
                  Заполните условие и свой ход решения слева, чтобы получить подробный анализ Cognitive Mirror.
                </div>
              )}
            </div>
          </div>
        )}

        {/* TAB 4: ERROR DNA */}
        {activeTab === 'error_dna' && profile && (
          <div className="space-y-6 animate-fadeIn">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {Object.values(profile.errorDna).map((rec) => (
                <div
                  key={rec.category}
                  className="p-5 rounded-xl border border-[#E2E8F0] dark:border-[#262A33] bg-white dark:bg-[#121418] flex flex-col justify-between space-y-3"
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <h4 className="font-serif text-sm font-bold text-[#0F172A] dark:text-[#F4F1EA]">
                        {rec.label}
                      </h4>
                      <span className="font-mono text-sm font-bold text-[#1D4ED8] dark:text-[#3B82F6] tabular-nums">
                        {rec.count}
                      </span>
                    </div>
                    <p className="text-xs text-[#475569] dark:text-[#B8B3A8] leading-relaxed">
                      {rec.remediationTip}
                    </p>
                    {rec.examples.length > 0 && (
                      <div className="pt-2 border-t border-[#E2E8F0] dark:border-[#262A33] text-[11px] text-[#64748B] dark:text-[#848077]">
                        Последний пример: {rec.examples[0]}
                      </div>
                    )}
                  </div>

                  <button
                    type="button"
                    disabled={drillLoadingCat === rec.category}
                    onClick={() => handleGenerateDrill(rec.category)}
                    className="w-full py-2 rounded-lg border border-[#E2E8F0] dark:border-[#262A33] hover:border-[#1D4ED8] dark:hover:border-[#3B82F6] text-xs font-semibold text-[#0F172A] dark:text-[#F4F1EA] transition-colors cursor-pointer flex items-center justify-center gap-1.5"
                  >
                    {drillLoadingCat === rec.category && <RefreshCw className="w-3.5 h-3.5 animate-spin" />}
                    <span>Персональное упражнение</span>
                  </button>
                </div>
              ))}
            </div>

            {activeDrill && (
              <div className="p-6 rounded-xl border border-[#1D4ED8]/40 dark:border-[#3B82F6]/40 bg-white dark:bg-[#121418] space-y-3 text-xs">
                <div className="flex items-center justify-between">
                  <h4 className="font-serif text-base font-bold text-[#0F172A] dark:text-[#F4F1EA]">
                    {activeDrill.title}
                  </h4>
                  <button
                    type="button"
                    onClick={() =>
                      onOpenAiTeacher(
                        `Я решаю тренировочное задание (режим Рецензент, без готового ответа):\n${activeDrill.problemText}`
                      )
                    }
                    className="text-xs font-semibold text-[#1D4ED8] dark:text-[#3B82F6] hover:underline cursor-pointer"
                  >
                    Решить и проверить с Архи →
                  </button>
                </div>
                <div className="text-sm text-[#0F172A] dark:text-[#F4F1EA]">
                  <ScientificMarkdown content={activeDrill.problemText} />
                </div>
                <div className="p-3 rounded-lg bg-[#F8FAFC] dark:bg-[#1A1D23] text-[#475569] dark:text-[#B8B3A8]">
                  <strong>Ловушка для контроля:</strong> <ScientificMarkdown content={activeDrill.trapWarning} inlineOnly />
                </div>
                <div className="text-[#64748B] dark:text-[#848077]">
                  <strong>Контрольный вопрос:</strong> <ScientificMarkdown content={activeDrill.checkQuestion} inlineOnly />
                </div>
              </div>
            )}
          </div>
        )}

        {/* TAB 5: KNOWLEDGE DECAY & PERSONAL PROFILE / PRIVACY */}
        {activeTab === 'decay' && profile && personalForm && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 animate-fadeIn">
            {/* Spaced Repetition Queue */}
            <div className="lg:col-span-7 p-6 rounded-xl border border-[#E2E8F0] dark:border-[#262A33] bg-white dark:bg-[#121418] space-y-4">
              <div>
                <h3 className="font-serif text-lg font-bold text-[#0F172A] dark:text-[#F4F1EA]">
                  Knowledge Decay · Интервальное повторение
                </h3>
                <p className="text-xs text-[#475569] dark:text-[#B8B3A8] mt-1">
                  Темы автоматически добавляются из чата с Архи и Cognitive Mirror. Интервал пересчитывается по результатам повторения.
                </p>
              </div>

              <form onSubmit={handleAddDecayTopic} className="grid grid-cols-1 sm:grid-cols-4 gap-2">
                <input
                  type="text"
                  value={newTopicSubject}
                  onChange={(e) => setNewTopicSubject(e.target.value)}
                  placeholder="Предмет"
                  className="px-3 py-2 rounded-lg border border-[#E2E8F0] dark:border-[#262A33] bg-[#FFFFFF] dark:bg-[#0B0C0E] text-xs"
                />
                <input
                  type="text"
                  value={newTopicName}
                  onChange={(e) => setNewTopicName(e.target.value)}
                  placeholder="Новая тема для контроля..."
                  className="sm:col-span-2 px-3 py-2 rounded-lg border border-[#E2E8F0] dark:border-[#262A33] bg-[#FFFFFF] dark:bg-[#0B0C0E] text-xs"
                />
                <button
                  type="submit"
                  className="px-3 py-2 rounded-lg bg-[#1D4ED8] dark:bg-[#3B82F6] text-white text-xs font-semibold cursor-pointer"
                >
                  Добавить
                </button>
              </form>

              {profile.knowledgeDecay.length === 0 ? (
                <div className="py-8 text-center text-xs text-[#64748B] dark:text-[#848077] border-t border-[#E2E8F0] dark:border-[#262A33]">
                  <BookOpen className="w-5 h-5 mx-auto mb-2 opacity-60" />
                  Тем в графике повторения пока нет — задайте вопрос Архи или добавьте тему вручную.
                </div>
              ) : (
                <div className="divide-y divide-[#E2E8F0] dark:divide-[#262A33] border-t border-[#E2E8F0] dark:border-[#262A33]">
                  {profile.knowledgeDecay.map((item) => {
                    const isDue = new Date(item.nextReviewAt).getTime() <= nowMs;
                    return (
                      <div key={item.id} className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
                        <div>
                          <div className="font-semibold text-[#0F172A] dark:text-[#F4F1EA]">
                            {item.topic}
                          </div>
                          <div className="font-mono text-[11px] text-[#64748B] dark:text-[#848077] tabular-nums">
                            {item.subject} · Освоение: {item.masteryScore}% · Интервал: {item.intervalDays} дн. ·{' '}
                            {isDue ? 'Пора повторить' : `След. повтор: ${new Date(item.nextReviewAt).toLocaleDateString('ru-RU')}`}
                          </div>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <button
                            type="button"
                            onClick={() => handleReviewTopic(item.id, item.subject, 90)}
                            className="px-2.5 py-1 rounded border border-[#E2E8F0] dark:border-[#262A33] hover:border-[#1D4ED8] text-[11px] font-medium cursor-pointer"
                          >
                            Повторено
                          </button>
                          <button
                            type="button"
                            onClick={() => handleReviewTopic(item.id, item.subject, 45)}
                            className="px-2.5 py-1 rounded border border-[#E2E8F0] dark:border-[#262A33] text-[11px] text-[#64748B] dark:text-[#848077] cursor-pointer"
                          >
                            Трудно
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Personalization & Data Controls (Section 12) */}
            <div className="lg:col-span-5 p-6 rounded-xl border border-[#E2E8F0] dark:border-[#262A33] bg-white dark:bg-[#121418] space-y-4">
              <h3 className="font-serif text-lg font-bold text-[#0F172A] dark:text-[#F4F1EA]">
                Персонализация и управление данными
              </h3>

              <form onSubmit={handleSavePersonalProfile} className="space-y-3 text-xs">
                <div className="space-y-1">
                  <label className="font-semibold text-[#475569] dark:text-[#B8B3A8]">Возрастная категория</label>
                  <select
                    value={personalForm.ageCategory}
                    onChange={(e) =>
                      setPersonalForm({
                        ...personalForm,
                        ageCategory: e.target.value as LearnerPersonalProfile['ageCategory'],
                      })
                    }
                    className="w-full px-3 py-2 rounded-lg border border-[#E2E8F0] dark:border-[#262A33] bg-[#FFFFFF] dark:bg-[#0B0C0E]"
                  >
                    <option value="school_junior">Школа (5–8 класс)</option>
                    <option value="school_senior">Старшая школа (9–11 класс)</option>
                    <option value="university">Студент вуза</option>
                    <option value="researcher">Исследователь / Специалист</option>
                    <option value="self_learner">Самостоятельное обучение</option>
                  </select>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div className="space-y-1">
                    <label className="font-semibold text-[#475569] dark:text-[#B8B3A8]">Уровень</label>
                    <select
                      value={personalForm.currentLevel}
                      onChange={(e) =>
                        setPersonalForm({
                          ...personalForm,
                          currentLevel: e.target.value as LearnerPersonalProfile['currentLevel'],
                        })
                      }
                      className="w-full px-3 py-2 rounded-lg border border-[#E2E8F0] dark:border-[#262A33] bg-[#FFFFFF] dark:bg-[#0B0C0E]"
                    >
                      <option value="beginner">Базовый</option>
                      <option value="intermediate">Средний</option>
                      <option value="advanced">Продвинутый</option>
                      <option value="olympiad">Олимпиадный</option>
                    </select>
                  </div>
                  <div className="space-y-1">
                    <label className="font-semibold text-[#475569] dark:text-[#B8B3A8]">Метод обучения</label>
                    <select
                      value={personalForm.preferredMethod}
                      onChange={(e) =>
                        setPersonalForm({
                          ...personalForm,
                          preferredMethod: e.target.value as LearnerPersonalProfile['preferredMethod'],
                        })
                      }
                      className="w-full px-3 py-2 rounded-lg border border-[#E2E8F0] dark:border-[#262A33] bg-[#FFFFFF] dark:bg-[#0B0C0E]"
                    >
                      <option value="socratic">Сократовские вопросы</option>
                      <option value="examples">Через примеры</option>
                      <option value="formal_proof">Строгие доказательства</option>
                      <option value="practice">Практика и разбор ошибок</option>
                    </select>
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="font-semibold text-[#475569] dark:text-[#B8B3A8]">Образовательные цели</label>
                  <textarea
                    rows={2}
                    value={personalForm.goals}
                    onChange={(e) => setPersonalForm({ ...personalForm, goals: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-[#E2E8F0] dark:border-[#262A33] bg-[#FFFFFF] dark:bg-[#0B0C0E]"
                  />
                </div>

                {/* Interest Graph Selector */}
                <div className="space-y-1.5">
                  <label className="font-semibold text-[#475569] dark:text-[#B8B3A8] block">
                    Граф интересов (для подсветки тем и формул)
                  </label>
                  <div className="flex flex-wrap gap-1.5">
                    {INTEREST_OPTIONS.map((tag) => {
                      const active = (personalForm.interests || []).includes(tag);
                      return (
                        <button
                          key={tag}
                          type="button"
                          onClick={() => {
                            const current = personalForm.interests || [];
                            const next = active
                              ? current.filter((i) => i !== tag)
                              : [...current, tag].slice(0, 10);
                            setPersonalForm({ ...personalForm, interests: next });
                          }}
                          className={`px-2.5 py-1 rounded-lg border text-[11px] font-medium transition-colors cursor-pointer ${
                            active
                              ? 'bg-[#1D4ED8] dark:bg-[#3B82F6] text-white border-transparent'
                              : 'border-[#E2E8F0] dark:border-[#262A33] bg-[#F8FAFC] dark:bg-[#1A1D23] text-[#475569] dark:text-[#B8B3A8] hover:text-[#0F172A] dark:hover:text-[#F4F1EA]'
                          }`}
                        >
                          {tag}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {profile.confidenceCalibration && profile.confidenceCalibration.samples > 0 && (
                  <div className="p-2.5 rounded-lg bg-[#F8FAFC] dark:bg-[#1A1D23] border border-[#E2E8F0] dark:border-[#262A33] text-[11px] font-mono tabular-nums text-[#475569] dark:text-[#B8B3A8]">
                    Калибровка уверенности ({profile.confidenceCalibration.samples} замеров): уверенность {profile.confidenceCalibration.avgConfidence ?? profile.confidenceCalibration.lastSelfConfidence ?? 0}% vs точность {profile.confidenceCalibration.avgAccuracy ?? profile.confidenceCalibration.lastActualScore ?? 0}%
                  </div>
                )}

                <button
                  type="submit"
                  className="w-full py-2 rounded-lg bg-[#1D4ED8] dark:bg-[#3B82F6] text-white font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  {profileSavedNotice && <Check className="w-3.5 h-3.5" />}
                  <span>{profileSavedNotice ? 'Профиль сохранён' : 'Сохранить настройки профиля'}</span>
                </button>
              </form>

              <div className="pt-3 border-t border-[#E2E8F0] dark:border-[#262A33] flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={handleExportProfile}
                  className="flex-1 py-2 px-3 rounded-lg border border-[#E2E8F0] dark:border-[#262A33] text-xs font-medium flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Экспорт JSON</span>
                </button>
                <button
                  type="button"
                  onClick={handleDeleteCognitiveData}
                  className="flex-1 py-2 px-3 rounded-lg border border-red-500/40 text-xs font-medium text-red-600 dark:text-red-400 flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Удалить мои данные</span>
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </section>
  );
};
