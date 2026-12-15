import React, { useState, useEffect } from 'react';
import {
  Calendar,
  CheckCircle2,
  Clock,
  Award,
  Filter,
  Check,
  Sparkles,
  ArrowRight,
} from 'lucide-react';
import type {
  ProgramTrack,
  DevelopmentProgramState,
  ProgramDayMission,
  ThinkingModalityId,
} from '../../types.ts';
import { ScientificMarkdown } from '../ScientificMarkdown.tsx';

interface DevelopmentProgramsTabProps {
  activeTrack: ProgramTrack;
  programState: DevelopmentProgramState | null;
  onTrackChange: (track: ProgramTrack) => void;
  onCompleteDay: (day: number, reflection: string, timeMinutes: number) => Promise<boolean>;
  onOpenAiTeacher: (prompt?: string) => void;
}

const MODALITY_LABELS: Record<ThinkingModalityId, { name: string; color: string; icon: string }> = {
  abstract: { name: 'Абстрактное', color: 'text-purple-600 dark:text-purple-400', icon: '🌌' },
  critical: { name: 'Критическое', color: 'text-amber-600 dark:text-amber-400', icon: '🔍' },
  logical: { name: 'Логическое', color: 'text-blue-600 dark:text-blue-400', icon: '⚖️' },
  spatial: { name: 'Пространственное', color: 'text-emerald-600 dark:text-emerald-400', icon: '📐' },
  systems: { name: 'Системное', color: 'text-rose-600 dark:text-rose-400', icon: '🕸️' },
  analytical: { name: 'Аналитическое', color: 'text-indigo-600 dark:text-indigo-400', icon: '🧮' },
  creative: { name: 'Креативное', color: 'text-orange-600 dark:text-orange-400', icon: '💡' },
  scientific: { name: 'Научное', color: 'text-teal-600 dark:text-teal-400', icon: '🔬' },
  metacognition: { name: 'Метапознание', color: 'text-slate-600 dark:text-slate-400', icon: '🧭' },
};

export const DevelopmentProgramsTab: React.FC<DevelopmentProgramsTabProps> = ({
  activeTrack,
  programState,
  onTrackChange,
  onCompleteDay,
  onOpenAiTeacher,
}) => {
  const [selectedDayMission, setSelectedDayMission] = useState<ProgramDayMission | null>(null);
  const [reflectionText, setReflectionText] = useState('');
  const [timeSpent, setTimeSpent] = useState(20);
  const [submitting, setSubmitting] = useState(false);
  const [viewFilter, setViewFilter] = useState<'all' | 'pending' | 'completed'>('all');
  const [activeCheckpointIndex, setActiveCheckpointIndex] = useState<number>(0);

  useEffect(() => {
    if (!selectedDayMission) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setSelectedDayMission(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [selectedDayMission]);

  const missions = programState?.missions || [];
  const currentDay = programState?.currentDay || 1;
  const completedCount = missions.filter((m) => m.completed).length;
  const progressPct = Math.round((completedCount / Math.max(1, missions.length)) * 100);

  const milestoneCheckpoints =
    programState?.checkpoints?.filter((c) => c.checkpointDay > 1) || [];
  const passedMilestonesCount = milestoneCheckpoints.filter(
    (c) => c.checkpointDay <= currentDay && completedCount >= c.checkpointDay - 1
  ).length;

  const filteredMissions = missions.filter((m) => {
    if (viewFilter === 'completed') return m.completed;
    if (viewFilter === 'pending') return !m.completed;
    return true;
  });

  const handleOpenCompleteModal = (mission: ProgramDayMission) => {
    setSelectedDayMission(mission);
    setReflectionText('');
    setTimeSpent(20);
  };

  const handleSubmitCompletion = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedDayMission || submitting) return;
    setSubmitting(true);
    try {
      const ok = await onCompleteDay(selectedDayMission.day, reflectionText.trim(), timeSpent);
      if (ok) {
        setSelectedDayMission(null);
        setReflectionText('');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-8 animate-fadeIn">
      {/* Program Selector & Stats */}
      <div className="p-6 rounded-2xl border border-[#E2E8F0] dark:border-[#262A33] bg-white dark:bg-[#121418] space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-xs font-mono uppercase tracking-wider text-[#64748B] dark:text-[#848077]">
              <Calendar className="w-3.5 h-3.5 text-[#1D4ED8] dark:text-[#3B82F6]" />
              <span>Программы развития мышления</span>
            </div>
            <h3 className="text-xl sm:text-2xl font-serif font-bold text-[#0F172A] dark:text-[#F4F1EA] mt-1">
              {activeTrack === '30_days'
                ? '30-дневный интенсив: Основы самостоятельности'
                : '90-дневная траектория: Системное мастерство'}
            </h3>
            <p className="text-xs text-[#475569] dark:text-[#B8B3A8] mt-1 max-w-2xl">
              {activeTrack === '30_days'
                ? 'Формирование устойчивой сократовской привычки: от первичной диагностики до формулирования собственных законов и устойчивости к когнитивным ловушкам.'
                : 'Глубокая трансформация когнитивных паттернов: междисциплинарный перенос, синтез формальных моделей и решение нестандартных инженерных задач.'}
            </p>
          </div>

          {/* Track Switcher */}
          <div className="flex items-center gap-1.5 p-1 rounded-xl bg-[#F4F1EA] dark:bg-[#0B0C0E] border border-[#E2E8F0] dark:border-[#262A33] self-start sm:self-auto">
            <button
              type="button"
              onClick={() => {
                onTrackChange('30_days');
                setActiveCheckpointIndex(0);
              }}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                activeTrack === '30_days'
                  ? 'bg-white dark:bg-[#1D4ED8] text-[#0F172A] dark:text-white shadow-sm'
                  : 'text-[#64748B] dark:text-[#848077] hover:text-[#0F172A] dark:hover:text-[#F4F1EA]'
              }`}
            >
              30 дней
            </button>
            <button
              type="button"
              onClick={() => {
                onTrackChange('90_days');
                setActiveCheckpointIndex(0);
              }}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                activeTrack === '90_days'
                  ? 'bg-white dark:bg-[#1D4ED8] text-[#0F172A] dark:text-white shadow-sm'
                  : 'text-[#64748B] dark:text-[#848077] hover:text-[#0F172A] dark:hover:text-[#F4F1EA]'
              }`}
            >
              90 дней
            </button>
          </div>
        </div>

        {/* Dynamic Metric Bars */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 pt-2 border-t border-[#E2E8F0] dark:border-[#262A33]">
          <div className="p-4 rounded-xl bg-[#FFFFFF] dark:bg-[#0B0C0E] border border-[#E2E8F0]/60 dark:border-[#262A33]/60">
            <div className="text-[11px] text-[#64748B] dark:text-[#848077]">Текущий день программы</div>
            <div className="font-mono text-2xl font-bold text-[#0F172A] dark:text-[#F4F1EA] mt-1">
              День {currentDay} <span className="text-xs font-normal text-[#64748B]">/ {missions.length}</span>
            </div>
            <div className="mt-1 text-[11px] text-[#059669] dark:text-[#34D399]">
              {programState?.completedDaysCount ?? completedCount} дней регулярной практики
            </div>
          </div>

          <div className="p-4 rounded-xl bg-[#FFFFFF] dark:bg-[#0B0C0E] border border-[#E2E8F0]/60 dark:border-[#262A33]/60">
            <div className="text-[11px] text-[#64748B] dark:text-[#848077]">Выполнено заданий</div>
            <div className="font-mono text-2xl font-bold text-[#1D4ED8] dark:text-[#3B82F6] mt-1">
              {completedCount} <span className="text-xs font-normal text-[#64748B]">из {missions.length}</span>
            </div>
            <div className="mt-1 text-[11px] text-[#64748B] dark:text-[#848077]">
              {progressPct}% завершено
            </div>
          </div>

          <div className="p-4 rounded-xl bg-[#FFFFFF] dark:bg-[#0B0C0E] border border-[#E2E8F0]/60 dark:border-[#262A33]/60">
            <div className="text-[11px] text-[#64748B] dark:text-[#848077]">Пройдено рубежных срезов</div>
            <div className="font-mono text-2xl font-bold text-[#0F172A] dark:text-[#F4F1EA] mt-1">
              {passedMilestonesCount}{' '}
              <span className="text-xs font-normal text-[#64748B]">из {milestoneCheckpoints.length}</span>
            </div>
            <div className="mt-1 text-[11px] text-[#64748B] dark:text-[#848077]">
              Аудит прогресса каждые 10 дней
            </div>
          </div>

          <div className="p-4 rounded-xl bg-[#FFFFFF] dark:bg-[#0B0C0E] border border-[#E2E8F0]/60 dark:border-[#262A33]/60">
            <div className="text-[11px] text-[#64748B] dark:text-[#848077]">Наставник трека</div>
            <div className="font-serif text-base font-bold text-[#0F172A] dark:text-[#F4F1EA] mt-1 flex items-center gap-1.5">
              <span>Архи · Bilimora</span>
            </div>
            <div className="mt-1 text-[11px] text-[#1D4ED8] dark:text-[#3B82F6]">
              Сократовский контроль
            </div>
          </div>
        </div>

        {/* Progress Bar */}
        <div className="space-y-1.5">
          <div className="flex justify-between text-xs font-mono text-[#64748B] dark:text-[#848077]">
            <span>Прогресс курса</span>
            <span className="font-semibold text-[#0F172A] dark:text-[#F4F1EA]">{progressPct}%</span>
          </div>
          <div className="w-full h-2 rounded-full bg-[#F8FAFC] dark:bg-[#1A1D23] overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-[#1D4ED8] to-[#059669] transition-all duration-500"
              style={{ width: `${progressPct}%` }}
            />
          </div>
        </div>
      </div>

      {/* Checkpoints & Baseline vs Current Milestone Viewer */}
      {programState?.checkpoints && programState.checkpoints.length > 0 && (
        <div className="p-6 rounded-2xl border border-[#E2E8F0] dark:border-[#262A33] bg-white dark:bg-[#121418] space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <div className="flex items-center gap-1.5 text-xs font-mono text-[#1D4ED8] dark:text-[#3B82F6] font-semibold uppercase tracking-wider">
                <Award className="w-3.5 h-3.5" />
                <span>Контрольные срезы и аудит динамики</span>
              </div>
              <h4 className="font-serif text-lg font-bold text-[#0F172A] dark:text-[#F4F1EA] mt-0.5">
                Сравнение исходных и текущих показателей (Baseline vs Current)
              </h4>
            </div>

            <div className="flex flex-wrap gap-2">
              {programState.checkpoints.map((cp, idx) => {
                const isBaseline = cp.checkpointDay === 1;
                const isPassed = !isBaseline && cp.checkpointDay <= currentDay && completedCount >= cp.checkpointDay - 1;
                return (
                  <button
                    key={cp.checkpointDay}
                    type="button"
                    onClick={() => setActiveCheckpointIndex(idx)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-mono font-medium transition-colors cursor-pointer ${
                      activeCheckpointIndex === idx
                        ? 'bg-[#1D4ED8] text-white'
                        : 'border border-[#E2E8F0] dark:border-[#262A33] text-[#475569] dark:text-[#B8B3A8] hover:text-[#0F172A]'
                    }`}
                  >
                    {isBaseline ? 'День 1 (Старт)' : `День ${cp.checkpointDay} ${isPassed ? '✓' : ''}`}
                  </button>
                );
              })}
            </div>
          </div>

          {(() => {
            const cp = programState.checkpoints[activeCheckpointIndex] || programState.checkpoints[0];
            if (!cp) return null;
            const isBaseline = cp.checkpointDay === 1;
            const isPassed = isBaseline || (cp.checkpointDay <= currentDay && completedCount >= cp.checkpointDay - 1);

            return (
              <div className="p-4 rounded-xl bg-[#FFFFFF] dark:bg-[#0B0C0E] border border-[#E2E8F0] dark:border-[#262A33] space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-[#E2E8F0] dark:border-[#262A33] pb-3">
                  <div>
                    <h5 className="font-serif text-sm font-bold text-[#0F172A] dark:text-[#F4F1EA]">
                      {isBaseline ? 'Входной базовый срез' : 'Контрольный срез'}: {cp.title} (День {cp.checkpointDay})
                    </h5>
                    <p className="text-xs text-[#475569] dark:text-[#B8B3A8] mt-0.5">
                      {isBaseline
                        ? 'Исходная точка программы для честного сравнения динамики на 10-й, 20-й и 30-й дни.'
                        : isPassed
                        ? 'Аудит зафиксирован на основе фактических оценок модальностей.'
                        : `Контрольный срез откроется по достижении ${cp.checkpointDay}-го дня практики.`}
                    </p>
                  </div>
                  <span
                    className={`text-xs font-mono ${
                      isBaseline
                        ? 'text-[#1D4ED8] dark:text-[#3B82F6] font-semibold'
                        : isPassed
                        ? 'text-emerald-600 dark:text-emerald-400 font-semibold'
                        : 'text-amber-600 dark:text-amber-400'
                    }`}
                  >
                    {isBaseline ? 'Точка отсчёта' : isPassed ? 'Срез подтверждён' : 'Ожидает выполнения'}
                  </span>
                </div>

                {/* Modality Deltas Grid */}
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                  {(['abstract', 'critical', 'logical', 'spatial', 'systems'] as ThinkingModalityId[]).map((modKey) => {
                    const comp = cp.baselineComparison[modKey] || { delta: 0, current: 50 };
                    const delta = comp.delta;
                    const modMeta = MODALITY_LABELS[modKey];
                    return (
                      <div
                        key={modKey}
                        className="p-3 rounded-lg bg-white dark:bg-[#121418] border border-[#E2E8F0]/80 dark:border-[#262A33]/80 text-center"
                      >
                        <div className="text-base">{modMeta.icon}</div>
                        <div className="text-[11px] font-semibold text-[#475569] dark:text-[#B8B3A8] mt-1">
                          {modMeta.name}
                        </div>
                        <div
                          className={`font-mono text-base font-bold mt-1 ${
                            delta >= 0
                              ? 'text-emerald-600 dark:text-emerald-400'
                              : 'text-amber-600 dark:text-amber-400'
                          }`}
                        >
                          {delta >= 0 ? `+${delta}%` : `${delta}%`}
                        </div>
                        <div className="text-[10px] text-[#64748B] dark:text-[#848077]">
                          текущий: {comp.current}
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Socratic Feedback from Archi */}
                <div className="p-3.5 rounded-lg border border-[#E2E8F0] dark:border-[#262A33] bg-white dark:bg-[#121418] text-xs space-y-1.5">
                  <div className="flex items-center gap-1.5 font-semibold text-[#0F172A] dark:text-[#F4F1EA]">
                    <Sparkles className="w-3.5 h-3.5 text-[#1D4ED8] dark:text-[#3B82F6]" />
                    <span>Заключение Архи по контрольной точке:</span>
                  </div>
                  <p className="text-[#475569] dark:text-[#B8B3A8] leading-relaxed">
                    {cp.summary ||
                      'Продолжайте ежедневную практику формулирования собственных гипотез и проверки предельных случаев.'}
                  </p>
                </div>
              </div>
            );
          })()}
        </div>
      )}

      {/* Daily Missions Feed */}
      <div className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h4 className="font-serif text-lg font-bold text-[#0F172A] dark:text-[#F4F1EA]">
              Ежедневные образовательные миссии
            </h4>
            <p className="text-xs text-[#475569] dark:text-[#B8B3A8]">
              Каждое задание развивает одну из 9 модальностей мышления и требует собственного рассуждения.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <Filter className="w-3.5 h-3.5 text-[#64748B] dark:text-[#848077]" />
            <div className="flex gap-1 text-xs font-mono">
              <button
                type="button"
                onClick={() => setViewFilter('all')}
                className={`px-2.5 py-1 rounded cursor-pointer ${
                  viewFilter === 'all'
                    ? 'bg-[#0F172A] dark:bg-[#F4F1EA] text-white dark:text-black font-semibold'
                    : 'text-[#64748B] dark:text-[#848077]'
                }`}
              >
                Все ({missions.length})
              </button>
              <button
                type="button"
                onClick={() => setViewFilter('pending')}
                className={`px-2.5 py-1 rounded cursor-pointer ${
                  viewFilter === 'pending'
                    ? 'bg-[#0F172A] dark:bg-[#F4F1EA] text-white dark:text-black font-semibold'
                    : 'text-[#64748B] dark:text-[#848077]'
                }`}
              >
                Предстоящие ({missions.length - completedCount})
              </button>
              <button
                type="button"
                onClick={() => setViewFilter('completed')}
                className={`px-2.5 py-1 rounded cursor-pointer ${
                  viewFilter === 'completed'
                    ? 'bg-[#0F172A] dark:bg-[#F4F1EA] text-white dark:text-black font-semibold'
                    : 'text-[#64748B] dark:text-[#848077]'
                }`}
              >
                Завершённые ({completedCount})
              </button>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredMissions.map((mission) => {
            const isCurrent = mission.day === currentDay;
            const isCompleted = mission.completed;
            const modMeta = MODALITY_LABELS[mission.focusModality] || MODALITY_LABELS.abstract;

            return (
              <div
                key={mission.day}
                className={`p-5 rounded-xl border bg-white dark:bg-[#121418] space-y-3 transition-all relative ${
                  isCurrent
                    ? 'border-[#1D4ED8] dark:border-[#3B82F6] ring-2 ring-[#1D4ED8]/20 shadow-md'
                    : isCompleted
                    ? 'border-emerald-500/40 bg-emerald-500/5 dark:bg-emerald-500/5'
                    : 'border-[#E2E8F0] dark:border-[#262A33]'
                }`}
              >
                {/* Header Badge Row */}
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span
                      className={`font-mono text-xs font-bold px-2.5 py-1 rounded-lg ${
                        isCurrent
                          ? 'bg-[#1D4ED8] text-white'
                          : isCompleted
                          ? 'bg-emerald-500 text-white'
                          : 'bg-[#F8FAFC] dark:bg-[#1A1D23] text-[#475569] dark:text-[#B8B3A8]'
                      }`}
                    >
                      День {mission.day}
                    </span>
                    <span className="text-xs font-mono text-[#64748B] dark:text-[#848077] flex items-center gap-1">
                      <span>{modMeta.icon}</span>
                      <span>{modMeta.name}</span>
                    </span>
                  </div>

                  <div className="flex items-center gap-1.5 text-xs text-[#64748B] dark:text-[#848077]">
                    <Clock className="w-3.5 h-3.5" />
                    <span>{mission.timeSpentMinutes ? `${mission.timeSpentMinutes} мин` : '~20 мин'}</span>
                  </div>
                </div>

                {/* Mission Title & Objective */}
                <div>
                  <h5 className="font-serif text-base font-bold text-[#0F172A] dark:text-[#F4F1EA]">
                    {mission.title}
                  </h5>
                </div>

                {/* Task Type Badge */}
                <div className="p-3 rounded-lg bg-[#FFFFFF] dark:bg-[#0B0C0E] border border-[#E2E8F0]/60 dark:border-[#262A33]/60 text-xs text-[#0F172A] dark:text-[#F4F1EA]">
                  <div className="font-mono text-[11px] text-[#64748B] dark:text-[#848077] uppercase tracking-wide">
                    Тип практики: {mission.taskType}
                  </div>
                  <div className="mt-1">
                    <ScientificMarkdown content={mission.goal} />
                  </div>
                </div>

                {/* Saved Reflection Display */}
                {isCompleted && mission.reflection && (
                  <div className="p-3 rounded-lg bg-white dark:bg-[#121418] border border-emerald-500/30 text-xs space-y-1">
                    <div className="font-mono text-[10px] uppercase tracking-wider text-emerald-700 dark:text-emerald-400 font-semibold">
                      Зафиксированная рефлексия
                    </div>
                    <p className="text-[#475569] dark:text-[#B8B3A8] leading-relaxed">
                      {mission.reflection}
                    </p>
                  </div>
                )}

                {/* Action Footer */}
                <div className="pt-2 border-t border-[#E2E8F0] dark:border-[#262A33] flex items-center justify-between gap-3">
                  <div className="text-[11px] font-mono text-[#64748B] dark:text-[#848077]">
                    {isCompleted ? (
                      <span className="text-emerald-600 dark:text-emerald-400 font-semibold flex items-center gap-1">
                        <Check className="w-3 h-3" /> Выполнено
                      </span>
                    ) : isCurrent ? (
                      <span className="text-[#1D4ED8] dark:text-[#3B82F6] font-semibold">
                        Активно сегодня
                      </span>
                    ) : (
                      <span>Предстоит</span>
                    )}
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        onOpenAiTeacher(
                          `Миссия дня ${mission.day} (${mission.title}): «${mission.goal}». Архи, давай разберём эту задачу сократически, не давай мне готовый ответ.`
                        )
                      }
                      className="px-2.5 py-1.5 rounded-lg border border-[#E2E8F0] dark:border-[#262A33] text-[11px] font-medium text-[#475569] dark:text-[#B8B3A8] hover:text-[#0F172A] dark:hover:text-[#F4F1EA] cursor-pointer"
                    >
                      Обсудить с Архи
                    </button>

                    {!isCompleted && (
                      <button
                        type="button"
                        onClick={() => handleOpenCompleteModal(mission)}
                        className="px-3 py-1.5 rounded-lg bg-[#1D4ED8] dark:bg-[#3B82F6] text-white text-xs font-semibold hover:bg-[#1E40AF] transition-colors cursor-pointer flex items-center gap-1"
                      >
                        <span>Зафиксировать</span>
                        <ArrowRight className="w-3 h-3" />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Mission Completion Modal */}
      {selectedDayMission && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="program-modal-title"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/45 backdrop-blur-xs"
        >
          <div className="w-full max-w-lg p-6 rounded-2xl bg-white dark:bg-[#121418] border border-[#E2E8F0] dark:border-[#262A33] shadow-2xl space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <span className="text-xs font-mono font-semibold text-[#1D4ED8] dark:text-[#3B82F6] uppercase tracking-wider">
                  Завершение дня {selectedDayMission.day}
                </span>
                <h4
                  id="program-modal-title"
                  className="font-serif text-lg font-bold text-[#0F172A] dark:text-[#F4F1EA] mt-0.5"
                >
                  {selectedDayMission.title}
                </h4>
              </div>
              <button
                type="button"
                aria-label="Закрыть модальное окно"
                onClick={() => setSelectedDayMission(null)}
                className="text-[#64748B] hover:text-[#0F172A] dark:hover:text-[#F4F1EA] text-sm cursor-pointer"
              >
                ✕
              </button>
            </div>

            <p className="text-xs text-[#475569] dark:text-[#B8B3A8]">
              {selectedDayMission.goal}
            </p>

            <form onSubmit={handleSubmitCompletion} className="space-y-4 pt-2 border-t border-[#E2E8F0] dark:border-[#262A33]">
              <div className="space-y-1">
                <label
                  htmlFor="program-reflection-input"
                  className="text-xs font-semibold text-[#0F172A] dark:text-[#F4F1EA]"
                >
                  Метакогнитивная рефлексия (Что вы открыли? С какой трудностью столкнулись?)
                </label>
                <textarea
                  id="program-reflection-input"
                  rows={4}
                  required
                  value={reflectionText}
                  onChange={(e) => setReflectionText(e.target.value)}
                  placeholder="Опишите логический вывод, который вы сформулировали самостоятельно, и какое сомнение/ловушку удалось преодолеть..."
                  className="w-full p-3 rounded-lg border border-[#E2E8F0] dark:border-[#262A33] bg-[#FFFFFF] dark:bg-[#0B0C0E] text-xs text-[#0F172A] dark:text-[#F4F1EA] focus:outline-none focus:ring-1 focus:ring-[#1D4ED8]"
                />
              </div>

              <div className="space-y-1">
                <div className="flex justify-between text-xs text-[#475569] dark:text-[#B8B3A8]">
                  <label htmlFor="program-time-range">Затраченное время практики</label>
                  <span className="font-mono font-semibold text-[#0F172A] dark:text-[#F4F1EA]">{timeSpent} минут</span>
                </div>
                <input
                  id="program-time-range"
                  type="range"
                  min={5}
                  max={90}
                  step={5}
                  value={timeSpent}
                  aria-label="Затраченное время практики"
                  onChange={(e) => setTimeSpent(Number(e.target.value))}
                  className="w-full cursor-pointer accent-[#1D4ED8]"
                />
              </div>

              <div className="pt-2 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setSelectedDayMission(null)}
                  className="px-4 py-2 rounded-lg border border-[#E2E8F0] dark:border-[#262A33] text-xs font-medium text-[#475569] dark:text-[#B8B3A8] hover:text-[#0F172A] cursor-pointer"
                >
                  Отмена
                </button>
                <button
                  type="submit"
                  disabled={submitting || !reflectionText.trim()}
                  className="px-4 py-2 rounded-lg bg-[#1D4ED8] dark:bg-[#3B82F6] text-white text-xs font-semibold hover:bg-[#1E40AF] transition-colors cursor-pointer disabled:opacity-40 flex items-center gap-1.5"
                >
                  {submitting ? (
                    <span>Сохранение...</span>
                  ) : (
                    <>
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>Подтвердить выполнение дня</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
