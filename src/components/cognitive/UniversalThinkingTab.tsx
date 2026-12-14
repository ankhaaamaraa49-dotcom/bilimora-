import React, { useState } from 'react';
import {
  Brain,
  CheckCircle2,
  AlertTriangle,
  Send,
  Activity,
} from 'lucide-react';
import type {
  ThinkingModalityId,
  ThinkingModalityScore,
  CognitiveCapabilityMetric,
} from '../../types.ts';
import { apiFetch } from '../../services/apiClient.ts';

interface UniversalThinkingTabProps {
  modalities: Record<ThinkingModalityId, ThinkingModalityScore> | null;
  capabilities: Record<string, CognitiveCapabilityMetric> | null;
  challenges: any[];
  onRefresh: () => void;
  onOpenAiTeacher: (prompt?: string) => void;
}

const TREND_BADGES: Record<
  CognitiveCapabilityMetric['trend'],
  { label: string; className: string }
> = {
  rising: {
    label: '↑ растёт',
    className: 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400',
  },
  stable: {
    label: '• стабильно',
    className: 'bg-[#F8FAFC] dark:bg-[#1E222B] text-[#64748B] dark:text-[#848077]',
  },
  needs_practice: {
    label: '↘ нужна практика',
    className: 'bg-amber-500/10 text-amber-700 dark:text-amber-300',
  },
};

export const UniversalThinkingTab: React.FC<UniversalThinkingTabProps> = ({
  modalities,
  capabilities,
  challenges,
  onRefresh,
  onOpenAiTeacher,
}) => {
  const [selectedChallengeId, setSelectedChallengeId] = useState<string>(
    challenges[0]?.id || 'spatial_slice_cube'
  );
  const [studentReasoning, setStudentReasoning] = useState('');
  const [hintsUsed, setHintsUsed] = useState(0);
  const [evaluating, setEvaluating] = useState(false);
  const [feedbackResult, setFeedbackResult] = useState<any | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const activeChallenge = challenges.find((c) => c.id === selectedChallengeId) || challenges[0];

  const modalityIcons: Record<ThinkingModalityId, string> = {
    abstract: '🌌',
    critical: '🔍',
    logical: '⚖️',
    spatial: '📐',
    systems: '🕸️',
  };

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
        },
      });
      setFeedbackResult(data);
      onRefresh();
    } catch (err: any) {
      setErrorMsg(err?.message || 'Ошибка обработки решения');
    } finally {
      setEvaluating(false);
    }
  };

  return (
    <div className="space-y-8 animate-fadeIn">
      {/* Overview Banner */}
      <div className="p-6 rounded-2xl border border-[#E2E8F0] dark:border-[#262A33] bg-gradient-to-br from-white via-white to-[#F6F4EE] dark:from-[#121418] dark:via-[#121418] dark:to-[#171A21] space-y-3">
        <div className="flex items-center gap-2.5 text-[#1D4ED8] dark:text-[#3B82F6] font-mono text-xs uppercase tracking-wider">
          <Brain className="w-4 h-4" />
          <span>Universal Thinking Engine · 5 типов мышления</span>
        </div>
        <h3 className="font-serif text-2xl font-bold text-[#0F172A] dark:text-[#F4F1EA]">
          Развитие самостоятельного мышления без подсказок ИИ
        </h3>
        <p className="text-xs sm:text-sm text-[#475569] dark:text-[#B8B3A8] max-w-3xl leading-relaxed">
          Система целенаправленно тренирует пять независимых интеллектуальных модальностей. Цель — научить человека самостоятельно декомпозировать неизвестные задачи, находить скрытые инварианты, моделировать пространственные формы и понимать нелинейные эффекты сложных систем.
        </p>
      </div>

      {/* 5 Modalities Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        {modalities &&
          Object.values(modalities).map((m) => (
            <div
              key={m.id}
              className="p-4 rounded-xl border border-[#E2E8F0] dark:border-[#262A33] bg-white dark:bg-[#121418] flex flex-col justify-between space-y-3 hover:border-[#1D4ED8] dark:hover:border-[#3B82F6] transition-colors"
            >
              <div>
                <div className="flex items-center justify-between text-lg">
                  <span>{modalityIcons[m.id]}</span>
                  <span className="font-mono text-sm font-bold text-[#1D4ED8] dark:text-[#3B82F6]">
                    {m.level}/100
                  </span>
                </div>
                <h4 className="mt-2 text-xs font-bold text-[#0F172A] dark:text-[#F4F1EA]">
                  {m.nameRu}
                </h4>
                <div className="mt-1 text-[11px] text-[#64748B] dark:text-[#848077]">
                  {m.tasksMastered} решено из {m.tasksAttempted}
                </div>
              </div>

              <div className="space-y-1.5 pt-2 border-t border-[#E2E8F0]/60 dark:border-[#262A33]">
                <div className="w-full bg-[#F8FAFC] dark:bg-[#1E222B] h-1.5 rounded-full overflow-hidden">
                  <div
                    className="bg-[#1D4ED8] dark:bg-[#3B82F6] h-full rounded-full transition-all duration-500"
                    style={{ width: `${m.level}%` }}
                  />
                </div>
                <div className="text-[10px] text-[#64748B] dark:text-[#848077] truncate">
                  Стратегия: {m.keyStrategies[0] || 'Анализ условий'}
                </div>
              </div>
            </div>
          ))}
      </div>

      {/* 7 Cognitive Capabilities Dynamics (Non-IQ Task Performance) */}
      <div className="p-6 rounded-2xl border border-[#E2E8F0] dark:border-[#262A33] bg-white dark:bg-[#121418] space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h3 className="font-serif text-lg font-bold text-[#0F172A] dark:text-[#F4F1EA] flex items-center gap-2">
              <Activity className="w-4 h-4 text-[#1D4ED8] dark:text-[#3B82F6]" />
              <span>Cognitive Capabilities Tracker (7 отдельных способностей)</span>
            </h3>
            <p className="text-xs text-[#64748B] dark:text-[#848077]">
              Показатели отражают объективные результаты решения задач и интервального повторения, без псевдонаучных шкал IQ.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3 pt-2">
          {capabilities &&
            Object.values(capabilities).map((cap) => {
              const trendMeta = TREND_BADGES[cap.trend] || TREND_BADGES.stable;
              return (
                <div
                  key={cap.id}
                  className="p-3.5 rounded-xl border border-[#E2E8F0] dark:border-[#262A33] bg-[#FBF9F5] dark:bg-[#16181D] space-y-2"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-[#0F172A] dark:text-[#F4F1EA]">
                      {cap.nameRu}
                    </span>
                    <span className="font-mono text-xs font-bold text-[#1D4ED8] dark:text-[#3B82F6]">
                      {cap.score}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2 text-[10px] font-mono">
                    <span className={`px-1.5 py-0.5 rounded ${trendMeta.className}`}>
                      {trendMeta.label}
                    </span>
                    <span className="text-[#64748B] dark:text-[#848077]">
                      замеров: {cap.history?.length || 1}
                    </span>
                  </div>
                  <p className="text-[11px] text-[#475569] dark:text-[#B8B3A8] leading-tight">
                    {cap.scientificNote}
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
              Практический кейс
            </span>
            <span className="text-xs px-2.5 py-0.5 rounded-full bg-[#1D4ED8]/10 text-[#1D4ED8] dark:text-[#3B82F6] font-semibold">
              {activeChallenge?.modality.toUpperCase()}
            </span>
          </div>

          <div>
            <label
              htmlFor="thinking-challenge-select"
              className="block text-xs font-semibold text-[#0F172A] dark:text-[#F4F1EA] mb-1.5"
            >
              Выберите тренировочную задачу:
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
              {challenges.map((c) => (
                <option key={c.id} value={c.id}>
                  [{c.modality.toUpperCase()}] {c.title}
                </option>
              ))}
            </select>
          </div>

          <div className="p-4 rounded-xl bg-[#F6F4EE] dark:bg-[#171A21] space-y-2 text-xs">
            <div className="font-semibold text-[#0F172A] dark:text-[#F4F1EA]">
              Условие:
            </div>
            <p className="text-[#475569] dark:text-[#B8B3A8] leading-relaxed">
              {activeChallenge?.scenarioText}
            </p>
            <div className="pt-2 border-t border-[#E2E8F0] dark:border-[#262A33] font-semibold text-[#1D4ED8] dark:text-[#3B82F6]">
              {activeChallenge?.corePrompt}
            </div>
          </div>

          <div className="p-3.5 rounded-xl border border-amber-500/30 bg-amber-500/5 text-xs text-amber-700 dark:text-amber-300 flex items-start gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{activeChallenge?.trapWarning}</span>
          </div>
        </div>

        <div className="lg:col-span-7 p-6 rounded-2xl border border-[#E2E8F0] dark:border-[#262A33] bg-white dark:bg-[#121418] space-y-4">
          <h4 className="font-serif text-lg font-bold text-[#0F172A] dark:text-[#F4F1EA]">
            Ваш независимый ход рассуждения
          </h4>

          <form onSubmit={handleRunLoop} className="space-y-4">
            <div>
              <label
                htmlFor="thinking-reasoning-textarea"
                className="block text-xs font-semibold text-[#0F172A] dark:text-[#F4F1EA] mb-1"
              >
                Опишите доказательство, построение или обнаруженный инвариант:
              </label>
              <textarea
                id="thinking-reasoning-textarea"
                value={studentReasoning}
                onChange={(e) => setStudentReasoning(e.target.value)}
                placeholder="Шаг 1: фиксируем параметры... Шаг 2: замечаем инвариант... Шаг 3: делаем вывод..."
                rows={5}
                className="w-full p-3 text-xs rounded-xl border border-[#E2E8F0] dark:border-[#262A33] bg-[#FBF9F5] dark:bg-[#1A1D23] text-[#0F172A] dark:text-[#F4F1EA] focus:outline-none focus:ring-1 focus:ring-[#1D4ED8]"
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
              <div className="flex items-center gap-2 text-xs text-[#64748B] dark:text-[#848077]">
                <label htmlFor="thinking-hints-select">Использовано подсказок:</label>
                <select
                  id="thinking-hints-select"
                  value={hintsUsed}
                  onChange={(e) => setHintsUsed(Number(e.target.value))}
                  className="px-2 py-1 rounded border border-[#E2E8F0] dark:border-[#262A33] bg-transparent text-xs"
                >
                  <option value={0}>0 (Полностью самостоятельно)</option>
                  <option value={1}>1 (С наводящим вопросом)</option>
                  <option value={2}>2+ (С пошаговым разбором)</option>
                </select>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() =>
                    onOpenAiTeacher(
                      `Давай разберём вызов «${activeChallenge?.title}»: «${activeChallenge?.scenarioText}». Архи, задай мне первый наводящий вопрос сократически.`
                    )
                  }
                  className="px-3.5 py-2.5 rounded-xl border border-[#E2E8F0] dark:border-[#262A33] text-xs font-medium text-[#475569] dark:text-[#B8B3A8] hover:text-[#0F172A] dark:hover:text-[#F4F1EA] cursor-pointer"
                >
                  Разобрать с Архи
                </button>
                <button
                  type="submit"
                  disabled={evaluating || !studentReasoning.trim()}
                  className="px-5 py-2.5 rounded-xl bg-[#1D4ED8] dark:bg-[#3B82F6] hover:bg-[#1E40AF] dark:hover:bg-[#2563EB] text-white text-xs font-semibold flex items-center gap-2 cursor-pointer transition-colors disabled:opacity-50"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>{evaluating ? 'Анализирую цепочку...' : 'Проверить ход рассуждения'}</span>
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
                <span>Обратная связь по рассуждению зафиксирована</span>
              </div>
              <p className="text-[#0F172A] dark:text-[#F4F1EA] leading-relaxed">
                {feedbackResult.pedagogicalFeedback}
              </p>
              {feedbackResult.identifiedBias && (
                <div className="p-2.5 rounded bg-amber-500/10 text-amber-800 dark:text-amber-300">
                  <strong>Замеченная когнитивная ловушка:</strong> {feedbackResult.identifiedBias}
                </div>
              )}
              <div className="pt-2 border-t border-emerald-500/20 flex items-center justify-between text-[11px] text-[#64748B] dark:text-[#848077]">
                <span>Рекомендуемое следующее направление:</span>
                <span className="font-semibold text-[#1D4ED8] dark:text-[#3B82F6]">
                  {feedbackResult.recommendedNextModality.toUpperCase()}
                </span>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
