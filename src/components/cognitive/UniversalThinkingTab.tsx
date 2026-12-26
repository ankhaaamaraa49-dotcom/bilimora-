import React, { useState, useEffect } from 'react';
import {
  Brain,
  CheckCircle2,
  AlertTriangle,
  Send,
  Activity,
  Clock,
  ArrowRight,
  Target,
} from 'lucide-react';
import type {
  ThinkingModalityId,
  ThinkingModalityScore,
  CognitiveCapabilityMetric,
  CognitiveCapabilityId,
  LearnerPersonalProfile,
  ConfidenceCalibrationSummary,
  QualitativeThinkingRow,
} from '../../types.ts';
import { apiFetch } from '../../services/apiClient.ts';
import { useLanguage } from '../../i18n/LanguageContext.tsx';
import {
  THINKING_MODALITIES_I18N,
  CAPABILITIES_I18N,
  THINKING_CHALLENGES_I18N,
  QUALITATIVE_ROWS_I18N,
} from '../../i18n/cognitiveTranslations.ts';

interface UniversalThinkingTabProps {
  modalities: Record<ThinkingModalityId, ThinkingModalityScore> | null;
  capabilities: Record<string, CognitiveCapabilityMetric> | null;
  challenges: any[];
  ageCategory?: LearnerPersonalProfile['ageCategory'];
  confidenceCalibration?: ConfidenceCalibrationSummary;
  qualitativeAssessment?: QualitativeThinkingRow[] | null;
  onOpenAdaptiveDrills?: () => void;
  onOpenAuth?: () => void;
  onRefresh: () => void;
  onOpenAiTeacher: (prompt?: string) => void;
}

const MODALITY_TO_QUALITATIVE_TYPE: Record<ThinkingModalityId, string> = {
  abstract: 'Абстрактное',
  critical: 'Критическое',
  logical: 'Логическое',
  spatial: 'Пространственное',
  systems: 'Системное',
  analytical: 'Аналитическое',
  creative: 'Креативное',
  scientific: 'Научное',
  metacognition: 'Метакогнитивное',
};

function getQualitativeBadgeClass(assessment: string, isPriority?: boolean): string {
  const lower = assessment.toLowerCase();
  if (isPriority || lower.includes('слабее') || lower.includes('ухудшилась')) {
    return 'bg-amber-500/12 text-amber-800 dark:text-amber-300 border-amber-500/30';
  }
  if (assessment === 'Выражено') {
    return 'bg-emerald-500/12 text-emerald-800 dark:text-emerald-300 border-emerald-500/30';
  }
  return 'bg-sky-500/12 text-sky-800 dark:text-sky-300 border-sky-500/30';
}

const TREND_BADGE_CLASSES: Record<CognitiveCapabilityMetric['trend'], string> = {
  rising: 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400',
  stable: 'bg-[#F8FAFC] dark:bg-[#1E222B] text-[#64748B] dark:text-[#848077]',
  needs_practice: 'bg-amber-500/10 text-amber-700 dark:text-amber-300',
};

function getRecommendedBreakMinutes(ageCategory?: LearnerPersonalProfile['ageCategory']): number {
  if (ageCategory === 'school_junior') return 25;
  if (ageCategory === 'school_senior') return 40;
  return 50;
}

export const UniversalThinkingTab: React.FC<UniversalThinkingTabProps> = ({
  modalities,
  capabilities,
  challenges,
  ageCategory,
  confidenceCalibration,
  qualitativeAssessment,
  onOpenAdaptiveDrills,
  onOpenAuth,
  onRefresh,
  onOpenAiTeacher,
}) => {
  const { lang, tr } = useLanguage();
  const [selectedChallengeId, setSelectedChallengeId] = useState<string>(
    challenges[0]?.id || 'spatial_slice_cube'
  );
  const [studentReasoning, setStudentReasoning] = useState('');
  const [hintsUsed, setHintsUsed] = useState(0);
  const [confidenceScore, setConfidenceScore] = useState(65);
  const [evaluating, setEvaluating] = useState(false);
  const [feedbackResult, setFeedbackResult] = useState<any | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [sessionSeconds, setSessionSeconds] = useState(0);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setSessionSeconds((s) => s + 1);
    }, 1000);
    return () => window.clearInterval(timer);
  }, []);

  const activeChallenge = challenges.find((c) => c.id === selectedChallengeId) || challenges[0];
  const activeChallengeLoc = activeChallenge ? THINKING_CHALLENGES_I18N[activeChallenge.id]?.[lang] : undefined;

  const modalityIcons: Record<ThinkingModalityId, string> = {
    abstract: '🌌',
    critical: '🔍',
    logical: '⚖️',
    spatial: '📐',
    systems: '🕸️',
    analytical: '🧮',
    creative: '💡',
    scientific: '🔬',
    metacognition: '🧭',
  };

  const recommendedBreakMin = getRecommendedBreakMinutes(ageCategory);
  const sessionMinutes = Math.floor(sessionSeconds / 60);
  const breakDue = sessionMinutes >= recommendedBreakMin;

  const handleRunLoop = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeChallenge || !studentReasoning.trim() || evaluating) return;
    setEvaluating(true);
    setErrorMsg(null);
    setFeedbackResult(null);

    try {
      const data = await apiFetch<any>('/api/thinking/loop', {
        method: 'POST',
        body: {
          taskTitle: activeChallenge.title,
          modality: activeChallenge.modality,
          studentReasoning: studentReasoning.trim(),
          hintsUsed,
          isSelfSolved: hintsUsed === 0,
          reflection: {
            confidenceScore,
          },
        },
      });
      setFeedbackResult(data);
      onRefresh();
    } catch (err: any) {
      setErrorMsg(err?.message || tr('Ошибка обработки решения', 'Шийдлийг боловсруулахад алдаа гарлаа', 'Error evaluating solution'));
    } finally {
      setEvaluating(false);
    }
  };

  return (
    <div className="space-y-8 animate-fadeIn">
      {/* Overview Banner + Study Pacing Monitor */}
      <div className="p-6 rounded-2xl border border-[#E2E8F0] dark:border-[#262A33] bg-gradient-to-br from-white via-white to-[#F6F4EE] dark:from-[#121418] dark:via-[#121418] dark:to-[#171A21] space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
          <div className="space-y-2 max-w-3xl">
            <div className="flex items-center gap-2.5 text-[#1D4ED8] dark:text-[#3B82F6] font-mono text-xs uppercase tracking-wider">
              <Brain className="w-4 h-4" />
              <span>
                {tr(
                  'Universal Thinking Engine · 9 типов мышления',
                  'Universal Thinking Engine · Сэтгэлгээний 9 төрөл',
                  'Universal Thinking Engine · 9 Thinking Modalities'
                )}
              </span>
            </div>
            <h3 className="font-serif text-2xl font-bold text-[#0F172A] dark:text-[#F4F1EA]">
              {tr(
                'Развитие самостоятельного мышления без подсказок ИИ',
                'Хиймэл оюуны сэжүүргүйгээр бие даасан сэтгэлгээг хөгжүүлэх',
                'Developing Independent Thinking Without AI Hints'
              )}
            </h3>
            <p className="text-xs sm:text-sm text-[#475569] dark:text-[#B8B3A8] leading-relaxed">
              {tr(
                'Система целенаправленно тренирует девять интеллектуальных модальностей — от абстрактного и критического анализа до научного метода, креативности и метапознания.',
                'Энэ систем нь хийсвэр болон шүүмжлэлт задлан шинжилгээнээс эхлээд шинжлэх ухааны арга, бүтээлч сэтгэлгээ, мета танин мэдэхүй хүртэл есөн оюуны чиглэлийг зорилготой дасгалжуулдаг.',
                'The system systematically trains nine intellectual modalities—from abstract and critical analysis to scientific method, creativity, and metacognition.'
              )}
            </p>
            {qualitativeAssessment && qualitativeAssessment.length > 0 ? (
              <p className="text-[11px] font-medium text-emerald-700 dark:text-emerald-400">
                {tr(
                  'Показана ваша личная качественная оценка (16 типов мышления) — отдельно от числовых баллов за выполненные задачи.',
                  'Таны хувийн чанарын үнэлгээ (сэтгэлгээний 16 төрөл) бодсон бодлогын тоон онооноос тусдаа харагдаж байна.',
                  'Showing your personal qualitative assessment (16 thinking types)—kept separate from numeric scores on completed tasks.'
                )}
              </p>
            ) : (
              <p className="text-[11px] text-[#64748B] dark:text-[#848077]">
                {tr(
                  'Личная качественная самооценка (16 типов мышления) отображается после входа в аккаунт владельца.',
                  'Хувийн чанарын өөрийн үнэлгээ (сэтгэлгээний 16 төрөл) эзэмшигчийн бүртгэлээр нэвтэрсний дараа харагдана.',
                  'Personal qualitative assessment (16 thinking types) is displayed after signing in to the owner account.'
                )}
              </p>
            )}
          </div>

          <div className={`p-3.5 rounded-xl border text-xs shrink-0 space-y-1.5 ${
            breakDue
              ? 'border-amber-500/40 bg-amber-500/5 text-amber-800 dark:text-amber-300'
              : 'border-[#E2E8F0] dark:border-[#262A33] bg-white dark:bg-[#121418] text-[#475569] dark:text-[#B8B3A8]'
          }`}>
            <div className="flex items-center justify-between gap-3 font-mono text-[11px] tabular-nums">
              <span className="flex items-center gap-1.5 font-semibold text-[#0F172A] dark:text-[#F4F1EA]">
                <Clock className="w-3.5 h-3.5 text-[#1D4ED8] dark:text-[#3B82F6]" />
                {tr('Ритм занятий:', 'Хичээлийн хэмнэл:', 'Study pacing:')} {sessionMinutes} / {recommendedBreakMin} {tr('мин', 'мин', 'min')}
              </span>
              <button
                type="button"
                onClick={() => setSessionSeconds(0)}
                className="text-[#1D4ED8] dark:text-[#3B82F6] hover:underline cursor-pointer"
              >
                {tr('Отдохнул', 'Амарлаа', 'Took a break')}
              </button>
            </div>
            <p className="text-[11px] leading-snug max-w-[240px]">
              {breakDue
                ? tr(
                    'Рекомендуется 5-минутный перерыв для зрения и закрепления материала.',
                    'Нүдээ амраах, мэдлэгээ бататгахын тулд 5 минутын завсарлага авахыг зөвлөж байна.',
                    'A 5-minute break is recommended to rest your eyes and consolidate memory.'
                  )
                : tr(
                    'Здоровый учебный темп без перегрузки и экранов на ночь.',
                    'Шөнийн хэт ачаалалгүй эрүүл суралцах хэмнэл.',
                    'Healthy study pace without overload or late-night screen fatigue.'
                  )}
            </p>
            {confidenceCalibration && confidenceCalibration.samples > 0 && (
              <div className="pt-1 border-t border-[#E2E8F0] dark:border-[#262A33] text-[10px] font-mono tabular-nums">
                {tr('Калибровка уверенности:', 'Итгэлийн тохируулга:', 'Confidence calibration:')}{' '}
                {confidenceCalibration.avgConfidence ?? confidenceCalibration.lastSelfConfidence ?? 0}%{' '}
                {tr('против', 'эсрэг', 'vs')}{' '}
                {confidenceCalibration.avgAccuracy ?? confidenceCalibration.lastActualScore ?? 0}%{' '}
                {tr('точности', 'нарийвчлал', 'accuracy')} ({confidenceCalibration.samples} {tr('замеров', 'хэмжилт', 'samples')})
              </div>
            )}
          </div>
        </div>
      </div>

      {/* 9 Modalities Grid */}
      {(() => {
        const qualByType = new Map<string, QualitativeThinkingRow>();
        if (qualitativeAssessment && qualitativeAssessment.length > 0) {
          for (const row of qualitativeAssessment) {
            qualByType.set(row.thinkingType.trim().toLowerCase(), row);
          }
        }
        const priorityRows =
          qualitativeAssessment?.filter(
            (row) => row.focusTag === 'priority_drill' || row.index === 14 || row.index === 16
          ) || [];

        return (
          <div className="space-y-4">
            {qualitativeAssessment && qualitativeAssessment.length > 0 ? (
              <div className="px-4 py-2.5 rounded-xl border border-emerald-500/30 bg-emerald-500/[0.06] flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="font-medium text-emerald-800 dark:text-emerald-300">
                  {tr(
                    'Аккаунт владельца · качественные оценки показаны прямо на карточках (числовые задачи считаются отдельно)',
                    'Эзэмшигчийн бүртгэл · чанарын үнэлгээ карт бүр дээр харагдаж байна (бодлогын тоон оноо тусдаа тооцогдоно)',
                    'Owner account · qualitative ratings shown directly on cards (numeric task scores tracked separately)'
                  )}
                </span>
                {onOpenAdaptiveDrills && (
                  <button
                    type="button"
                    onClick={onOpenAdaptiveDrills}
                    className="text-[11px] font-semibold text-[#1D4ED8] dark:text-[#3B82F6] hover:underline cursor-pointer"
                  >
                    {tr('К тренировке слабых зон →', 'Сул бүсийг давтах →', 'Practice weak areas →')}
                  </button>
                )}
              </div>
            ) : (
              <div className="px-4 py-2.5 rounded-xl border border-[#CBD5E1] dark:border-[#334155] bg-[#F8FAFC] dark:bg-[#16181D] flex flex-wrap items-center justify-between gap-3 text-xs">
                <span className="text-[#475569] dark:text-[#B8B3A8]">
                  <strong className="text-[#0F172A] dark:text-[#F4F1EA]">
                    {tr('Гостевой режим (стартовые баллы 0/100)', 'Зочны горим (эхлэх оноо 0/100)', 'Guest mode (starting score 0/100)')}
                  </strong>{' '}
                  — {tr(
                    'личная качественная оценка (16 типов мышления) открывается после входа в аккаунт владельца.',
                    'хувийн чанарын үнэлгээ (сэтгэлгээний 16 төрөл) эзэмшигчийн бүртгэлээр нэвтэрсний дараа нээгдэнэ.',
                    'personal qualitative assessment (16 thinking types) unlocks upon signing in as owner.'
                  )}
                </span>
                {onOpenAuth && (
                  <button
                    type="button"
                    onClick={onOpenAuth}
                    className="px-3 py-1.5 rounded-lg bg-[#1D4ED8] hover:bg-[#1E40AF] text-white text-[11px] font-semibold cursor-pointer whitespace-nowrap shrink-0 transition-colors"
                  >
                    {tr('Войти в аккаунт', 'Бүртгэлээр нэвтрэх', 'Sign In')}
                  </button>
                )}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {modalities &&
                Object.values(modalities).map((m) => {
                  const evCount = m.evidenceCount ?? m.tasksAttempted;
                  const preliminary = m.isPreliminary ?? evCount < 5;
                  const targetType = MODALITY_TO_QUALITATIVE_TYPE[m.id];
                  const qualRow = targetType
                    ? qualByType.get(targetType.toLowerCase()) || null
                    : null;
                  const hasOwnerQual = Boolean(qualRow);
                  const isMeasured = m.tasksAttempted > 0;
                  const barWidth = hasOwnerQual
                    ? isMeasured
                      ? m.level
                      : 0
                    : m.level;
                  const modLoc = THINKING_MODALITIES_I18N[m.id]?.[lang];
                  const qualLoc = qualRow ? QUALITATIVE_ROWS_I18N[qualRow.index]?.[lang] : undefined;

                  return (
                    <div
                      key={m.id}
                      className={`p-4 rounded-xl border bg-white dark:bg-[#121418] flex flex-col justify-between space-y-3 transition-colors ${
                        hasOwnerQual
                          ? 'border-[#1D4ED8]/30 dark:border-[#3B82F6]/30 hover:border-[#1D4ED8] dark:hover:border-[#3B82F6]'
                          : 'border-[#E2E8F0] dark:border-[#262A33] hover:border-[#1D4ED8] dark:hover:border-[#3B82F6]'
                      }`}
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2 text-lg">
                          <span>{modalityIcons[m.id]}</span>
                          {hasOwnerQual ? (
                            <span className="font-mono text-[11px] font-semibold tabular-nums text-[#64748B] dark:text-[#848077]">
                              {isMeasured ? `${m.level}/100` : `№${qualRow!.index} · ${tr('профиль', 'профайл', 'profile')}`}
                            </span>
                          ) : (
                            <span className="font-mono text-sm font-bold tabular-nums text-[#1D4ED8] dark:text-[#3B82F6]">
                              {isMeasured
                                ? `${m.level}/100`
                                : tr('Не оценено · 0/100', 'Үнэлээгүй · 0/100', 'Unassessed · 0/100')}
                            </span>
                          )}
                        </div>
                        <h4 className="mt-2 text-xs font-bold text-[#0F172A] dark:text-[#F4F1EA]">
                          {modLoc?.name || m.nameRu}
                        </h4>
                        {qualRow ? (
                          <div className="mt-2 space-y-1.5">
                            <div
                              className={`inline-flex items-center px-2.5 py-1 rounded-lg border text-[11px] font-semibold leading-snug ${getQualitativeBadgeClass(
                                qualRow.assessment,
                                qualRow.focusTag === 'priority_drill'
                              )}`}
                            >
                              {qualLoc?.assessment || qualRow.assessment}
                            </div>
                            <div className="text-[11px] font-mono tabular-nums text-[#64748B] dark:text-[#848077]">
                              {isMeasured
                                ? `${tr('Задач:', 'Бодлого:', 'Tasks:')} ${m.tasksMastered}/${m.tasksAttempted} · ${m.level}/100`
                                : tr('Задач: 0/0 · замеры отдельно', 'Бодлого: 0/0 · хэмжилт тусдаа', 'Tasks: 0/0 · measured separately')}
                            </div>
                          </div>
                        ) : (
                          <div className="mt-1 text-[11px] font-mono tabular-nums text-[#64748B] dark:text-[#848077]">
                            {m.tasksMastered} {tr('решено из', 'бодсон /', 'solved of')} {m.tasksAttempted} ·{' '}
                            {preliminary
                              ? tr('Предварительно (< 5 замеров)', 'Урьдчилсан (< 5 хэмжилт)', 'Preliminary (< 5 samples)')
                              : tr('Подтверждено', 'Баталгаажсан', 'Confirmed')}
                          </div>
                        )}
                      </div>

                      <div className="space-y-1.5 pt-2 border-t border-[#E2E8F0]/60 dark:border-[#262A33]">
                        <div className="w-full bg-[#F8FAFC] dark:bg-[#1E222B] h-1.5 rounded-full overflow-hidden">
                          <div
                            className={`h-full rounded-full transition-all duration-500 ${
                              hasOwnerQual && !isMeasured
                                ? 'bg-transparent'
                                : 'bg-[#1D4ED8] dark:bg-[#3B82F6]'
                            }`}
                            style={{ width: `${barWidth}%` }}
                          />
                        </div>
                        <div className="text-[10px] text-[#64748B] dark:text-[#848077] truncate">
                          {tr('Стратегия:', 'Стратеги:', 'Strategy:')} {modLoc?.strategy || m.keyStrategies[0] || tr('Анализ условий', 'Нөхцөл шинжлэх', 'Constraint analysis')}
                        </div>
                      </div>
                    </div>
                  );
                })}
            </div>

            {priorityRows.length > 0 && (
              <div className="p-4 sm:p-5 rounded-xl border border-amber-500/35 bg-amber-500/[0.05] dark:bg-amber-400/[0.06] space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex items-center gap-2 text-xs font-bold text-amber-900 dark:text-amber-300">
                    <Target className="w-4 h-4 shrink-0" />
                    <span>{tr('Приоритетные зоны для тренировки', 'Тэргүүн дасгалын чиглэлүүд', 'Priority Training Areas')}</span>
                  </div>
                  {onOpenAdaptiveDrills && (
                    <button
                      type="button"
                      onClick={onOpenAdaptiveDrills}
                      className="self-start sm:self-auto px-3.5 py-2 rounded-lg bg-[#1D4ED8] hover:bg-[#1E40AF] text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 transition-colors"
                    >
                      <span>{tr('Тренировка памяти и логики', 'Санах ой ба логикийн дасгал', 'Memory & Logic Drills')}</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {priorityRows.map((row) => {
                    const rowLoc = QUALITATIVE_ROWS_I18N[row.index]?.[lang];
                    return (
                      <div
                        key={row.index}
                        className="p-3.5 rounded-lg border border-amber-500/25 bg-white/80 dark:bg-[#121418] space-y-1"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-bold text-[#0F172A] dark:text-[#F4F1EA]">
                            {rowLoc?.thinkingType || row.thinkingType}
                          </span>
                          <span className="font-mono text-[10px] tabular-nums text-amber-700 dark:text-amber-300">
                            №{row.index}
                          </span>
                        </div>
                        <p className="text-xs text-amber-800 dark:text-amber-200 leading-snug">
                          {rowLoc?.assessment || row.assessment}
                        </p>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        );
      })()}

      {/* Cognitive Capabilities Dynamics (Non-IQ Task Performance) */}
      <div className="p-6 rounded-2xl border border-[#E2E8F0] dark:border-[#262A33] bg-white dark:bg-[#121418] space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h3 className="font-serif text-lg font-bold text-[#0F172A] dark:text-[#F4F1EA] flex items-center gap-2">
              <Activity className="w-4 h-4 text-[#1D4ED8] dark:text-[#3B82F6]" />
              <span>
                {tr(
                  'Cognitive Capabilities Tracker (7 отдельных способностей)',
                  'Cognitive Capabilities Tracker (7 тусгай чадвар)',
                  'Cognitive Capabilities Tracker (7 Distinct Capabilities)'
                )}
              </span>
            </h3>
            <p className="text-xs text-[#64748B] dark:text-[#848077]">
              {tr(
                'Показатели отражают объективные результаты решения задач и интервального повторения, без псевдонаучных шкал IQ.',
                'Үзүүлэлтүүд нь бодлого бодолт ба интервалт давталтын бодит үр дүнг тусгадаг бөгөөд шинжлэх ухааны үндэслэлгүй IQ шатлалгүй.',
                'Metrics reflect objective problem-solving and spaced-repetition performance without pseudoscientific IQ claims.'
              )}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3 pt-2">
          {capabilities &&
            Object.values(capabilities).map((cap) => {
              const trendClass = TREND_BADGE_CLASSES[cap.trend] || TREND_BADGE_CLASSES.stable;
              const trendLabel =
                cap.trend === 'rising'
                  ? tr('↑ растёт', '↑ өсөж байна', '↑ rising')
                  : cap.trend === 'needs_practice'
                  ? tr('↘ нужна практика', '↘ дасгал хэрэгтэй', '↘ needs practice')
                  : tr('• стабильно', '• тогтвортой', '• stable');
              const capLoc = CAPABILITIES_I18N[cap.id as CognitiveCapabilityId]?.[lang];
              return (
                <div
                  key={cap.id}
                  className="p-3.5 rounded-xl border border-[#E2E8F0] dark:border-[#262A33] bg-[#FBF9F5] dark:bg-[#16181D] space-y-2"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-[#0F172A] dark:text-[#F4F1EA]">
                      {capLoc?.name || cap.nameRu}
                    </span>
                    <span className="font-mono text-xs font-bold tabular-nums text-[#1D4ED8] dark:text-[#3B82F6]">
                      {cap.score}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2 text-[10px] font-mono">
                    <span className={`px-1.5 py-0.5 rounded ${trendClass}`}>
                      {trendLabel}
                    </span>
                    <span className="text-[#64748B] dark:text-[#848077] tabular-nums">
                      {tr('замеров:', 'хэмжилт:', 'samples:')} {cap.history?.length || 1}
                    </span>
                  </div>
                  <p className="text-[11px] text-[#475569] dark:text-[#B8B3A8] leading-tight">
                    {capLoc?.note || cap.scientificNote}
                  </p>
                </div>
              );
            })}
        </div>
      </div>

      {/* Interactive Thinking Modality Challenge Studio */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-5 p-6 rounded-2xl border border-[#E2E8F0] dark:border-[#262A33] bg-white dark:bg-[#121418] space-y-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-mono uppercase tracking-wider text-[#64748B] dark:text-[#848077]">
              {tr('Практический кейс', 'Практик даалгавар', 'Practical Challenge')}
            </span>
            <span className="text-[11px] font-mono uppercase tracking-wider text-[#1D4ED8] dark:text-[#3B82F6] font-semibold">
              {activeChallenge
                ? THINKING_MODALITIES_I18N[activeChallenge.modality as ThinkingModalityId]?.[lang]?.shortName ||
                  activeChallenge.modality
                : ''}
            </span>
          </div>

          <div>
            <label
              htmlFor="thinking-challenge-select"
              className="block text-xs font-semibold text-[#0F172A] dark:text-[#F4F1EA] mb-1.5"
            >
              {tr('Выберите тренировочную задачу:', 'Дасгалын бодлого сонгох:', 'Select a training challenge:')}
            </label>
            <select
              id="thinking-challenge-select"
              value={selectedChallengeId}
              onChange={(e) => {
                setSelectedChallengeId(e.target.value);
                setFeedbackResult(null);
                setStudentReasoning('');
              }}
              className="w-full px-3 py-2 text-xs rounded-xl border border-[#E2E8F0] dark:border-[#262A33] bg-[#FBF9F5] dark:bg-[#1A1D23] text-[#0F172A] dark:text-[#F4F1EA] focus:outline-none focus:ring-1 focus:ring-[#1D4ED8]"
            >
              {challenges.map((c) => {
                const cLoc = THINKING_CHALLENGES_I18N[c.id]?.[lang];
                const mShort =
                  THINKING_MODALITIES_I18N[c.modality as ThinkingModalityId]?.[lang]?.shortName || c.modality;
                return (
                  <option key={c.id} value={c.id}>
                    [{mShort.toUpperCase()}] {cLoc?.title || c.title}
                  </option>
                );
              })}
            </select>
          </div>

          <div className="p-4 rounded-xl bg-[#F6F4EE] dark:bg-[#171A21] space-y-2 text-xs">
            <div className="font-semibold text-[#0F172A] dark:text-[#F4F1EA]">
              {tr('Условие:', 'Нөхцөл:', 'Condition:')}
            </div>
            <p className="text-[#475569] dark:text-[#B8B3A8] leading-relaxed">
              {activeChallengeLoc?.scenarioText || activeChallenge?.scenarioText}
            </p>
            <div className="pt-2 border-t border-[#E2E8F0] dark:border-[#262A33] font-semibold text-[#1D4ED8] dark:text-[#3B82F6]">
              {activeChallengeLoc?.corePrompt || activeChallenge?.corePrompt}
            </div>
          </div>

          <div className="p-3.5 rounded-xl border border-amber-500/30 bg-amber-500/5 text-xs text-amber-700 dark:text-amber-300 flex items-start gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{activeChallengeLoc?.trapWarning || activeChallenge?.trapWarning}</span>
          </div>
        </div>

        <div className="lg:col-span-7 p-6 rounded-2xl border border-[#E2E8F0] dark:border-[#262A33] bg-white dark:bg-[#121418] space-y-4">
          <h4 className="font-serif text-lg font-bold text-[#0F172A] dark:text-[#F4F1EA]">
            {tr(
              'Ваш независимый ход рассуждения',
              'Таны бие даасан бодолтын алхам',
              'Your Independent Reasoning Trace'
            )}
          </h4>

          <form onSubmit={handleRunLoop} className="space-y-4">
            <div>
              <label
                htmlFor="thinking-reasoning-textarea"
                className="block text-xs font-semibold text-[#0F172A] dark:text-[#F4F1EA] mb-1"
              >
                {tr(
                  'Опишите доказательство, построение или обнаруженный инвариант:',
                  'Нотолгоо, байгуулалт эсвэл олсон инвариантаа бичнэ үү:',
                  'Describe your proof, construction, or discovered invariant:'
                )}
              </label>
              <textarea
                id="thinking-reasoning-textarea"
                value={studentReasoning}
                onChange={(e) => setStudentReasoning(e.target.value)}
                placeholder={tr(
                  'Шаг 1: фиксируем параметры... Шаг 2: замечаем инвариант... Шаг 3: делаем вывод...',
                  'Алхам 1: параметрийг бэхэлнэ... Алхам 2: инвариантыг олно... Алхам 3: дүгнэлт хийнэ...',
                  'Step 1: fix parameters... Step 2: spot the invariant... Step 3: conclude...'
                )}
                rows={5}
                className="w-full p-3 text-xs rounded-xl border border-[#E2E8F0] dark:border-[#262A33] bg-[#FBF9F5] dark:bg-[#1A1D23] text-[#0F172A] dark:text-[#F4F1EA] focus:outline-none focus:ring-1 focus:ring-[#1D4ED8]"
              />
            </div>

            <div className="p-3 rounded-xl bg-[#F8FAFC] dark:bg-[#171A21] border border-[#E2E8F0]/80 dark:border-[#262A33] space-y-1">
              <div className="flex justify-between text-xs">
                <label htmlFor="thinking-confidence-range" className="font-semibold text-[#0F172A] dark:text-[#F4F1EA]">
                  {tr(
                    'Уверенность в вашем решении до проверки',
                    'Шалгахаас өмнөх шийдэлдээ итгэх итгэл',
                    'Confidence in your solution before review'
                  )}
                </label>
                <span className="font-mono font-bold tabular-nums text-[#1D4ED8] dark:text-[#3B82F6]">
                  {confidenceScore}%
                </span>
              </div>
              <input
                id="thinking-confidence-range"
                type="range"
                min={0}
                max={100}
                step={5}
                value={confidenceScore}
                onChange={(e) => setConfidenceScore(Number(e.target.value))}
                className="w-full accent-[#1D4ED8] dark:accent-[#3B82F6] cursor-pointer"
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
              <div className="flex items-center gap-2 text-xs text-[#64748B] dark:text-[#848077]">
                <label htmlFor="thinking-hints-select">
                  {tr('Использовано подсказок:', 'Ашигласан сэжүүр:', 'Hints used:')}
                </label>
                <select
                  id="thinking-hints-select"
                  value={hintsUsed}
                  onChange={(e) => setHintsUsed(Number(e.target.value))}
                  className="px-2 py-1 rounded border border-[#E2E8F0] dark:border-[#262A33] bg-transparent text-xs"
                >
                  <option value={0}>{tr('0 (Полностью самостоятельно)', '0 (Бүрэн бие даан)', '0 (Completely independent)')}</option>
                  <option value={1}>{tr('1 (С наводящим вопросом)', '1 (Чиглүүлэх асуулттай)', '1 (With guiding prompt)')}</option>
                  <option value={2}>{tr('2+ (С пошаговым разбором)', '2+ (Алхамчилсан задаргаатай)', '2+ (With step-by-step aid)')}</option>
                </select>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() =>
                    onOpenAiTeacher(
                      tr(
                        `Давай разберём вызов «${activeChallengeLoc?.title || activeChallenge?.title}»: «${activeChallengeLoc?.scenarioText || activeChallenge?.scenarioText}». Архи, задай мне первый наводящий вопрос сократически.`,
                        `«${activeChallengeLoc?.title || activeChallenge?.title}» сорилтыг задлая: «${activeChallengeLoc?.scenarioText || activeChallenge?.scenarioText}». Архи, надад Сократын эхний чиглүүлэх асуулт тавиач.`,
                        `Let's solve the challenge "${activeChallengeLoc?.title || activeChallenge?.title}": "${activeChallengeLoc?.scenarioText || activeChallenge?.scenarioText}". Archi, ask me the first Socratic guiding question.`
                      )
                    )
                  }
                  className="px-3.5 py-2.5 rounded-xl border border-[#E2E8F0] dark:border-[#262A33] text-xs font-medium text-[#475569] dark:text-[#B8B3A8] hover:text-[#0F172A] dark:hover:text-[#F4F1EA] cursor-pointer"
                >
                  {tr('Разобрать с Архи', 'Архитай хамт задлах', 'Explore with Archi')}
                </button>
                <button
                  type="submit"
                  disabled={evaluating || !studentReasoning.trim()}
                  className="px-5 py-2.5 rounded-xl bg-[#1D4ED8] dark:bg-[#3B82F6] hover:bg-[#1E40AF] dark:hover:bg-[#2563EB] text-white text-xs font-semibold flex items-center gap-2 cursor-pointer transition-colors disabled:opacity-50"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>
                    {evaluating
                      ? tr('Анализирую цепочку...', 'Гинжийг шинжилж байна...', 'Analyzing reasoning...')
                      : tr('Проверить ход рассуждения', 'Бодолтын алхмыг шалгах', 'Evaluate Reasoning')}
                  </span>
                </button>
              </div>
            </div>
          </form>

          {errorMsg && (
            <div className="p-3 rounded-lg border border-red-500/40 bg-red-500/5 text-xs text-red-600 dark:text-red-400">
              {errorMsg}
            </div>
          )}

          {feedbackResult && (
            <div className="p-4 rounded-xl border border-emerald-500/40 bg-emerald-500/5 space-y-3 text-xs animate-fadeIn">
              <div className="flex items-center gap-2 text-emerald-700 dark:text-emerald-400 font-bold">
                <CheckCircle2 className="w-4 h-4" />
                <span>
                  {tr(
                    'Обратная связь по рассуждению зафиксирована',
                    'Бодолтын санал хүсэлт бүртгэгдлээ',
                    'Reasoning Feedback Recorded'
                  )}
                </span>
              </div>
              <p className="text-[#0F172A] dark:text-[#F4F1EA] leading-relaxed">
                {feedbackResult.pedagogicalFeedback}
              </p>
              {feedbackResult.calibrationNote && (
                <div className="p-2.5 rounded bg-white dark:bg-[#121418] border border-[#E2E8F0] dark:border-[#262A33] text-[#475569] dark:text-[#B8B3A8]">
                  <strong>{tr('Калибровка уверенности:', 'Итгэлийн тохируулга:', 'Confidence calibration:')}</strong>{' '}
                  {feedbackResult.calibrationNote}
                </div>
              )}
              {feedbackResult.identifiedBias && (
                <div className="p-2.5 rounded bg-amber-500/10 text-amber-800 dark:text-amber-300">
                  <strong>{tr('Замеченная когнитивная ловушка:', 'Илэрсэн танин мэдэхүйн урхи:', 'Detected cognitive bias:')}</strong>{' '}
                  {feedbackResult.identifiedBias}
                </div>
              )}
              <div className="pt-2 border-t border-emerald-500/20 flex items-center justify-between text-[11px] text-[#64748B] dark:text-[#848077]">
                <span>
                  {tr('Рекомендуемое следующее направление:', 'Санал болгох дараагийн чиглэл:', 'Recommended next modality:')}
                </span>
                <span className="font-semibold text-[#1D4ED8] dark:text-[#3B82F6]">
                  {THINKING_MODALITIES_I18N[feedbackResult.recommendedNextModality as ThinkingModalityId]?.[lang]?.name ||
                    feedbackResult.recommendedNextModality.toUpperCase()}
                </span>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
