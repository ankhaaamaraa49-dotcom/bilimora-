import React, { useMemo, useState } from 'react';
import { CheckCircle2, XCircle, ArrowRight, RotateCcw, MessageSquare } from 'lucide-react';
import { ERROR_INTEL_CATEGORIES } from '../../data/innovationData.ts';
import { useLanguage } from '../../i18n/LanguageContext.tsx';

interface ErrorIntelligencePanelProps {
  onErrorPassed?: (catId: string) => void;
  onSendToCouncil?: (hypothesis: string) => void;
}

const STORAGE_KEY = 'bilimora_error_intel_counts_v1';

function loadCounts(): Record<string, { caught: number; missed: number }> {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

export const ErrorIntelligencePanel: React.FC<ErrorIntelligencePanelProps> = ({
  onErrorPassed,
  onSendToCouncil,
}) => {
  const { lang, tr } = useLanguage();
  const [selectedId, setSelectedId] = useState(ERROR_INTEL_CATEGORIES[0].id);
  const [pickedOption, setPickedOption] = useState<string>('');
  const [stats, setStats] = useState<Record<string, { caught: number; missed: number }>>(loadCounts);

  const category = ERROR_INTEL_CATEGORIES.find((c) => c.id === selectedId) || ERROR_INTEL_CATEGORIES[0];
  const picked = category.drillOptions.find((o) => o.id === pickedOption) || null;

  const summary = useMemo(() => {
    let caught = 0;
    let missed = 0;
    let mastered = 0;
    let weakestId = '';
    let weakestRatio = 2;

    ERROR_INTEL_CATEGORIES.forEach((cat) => {
      const s = stats[cat.id] || { caught: 0, missed: 0 };
      caught += s.caught;
      missed += s.missed;
      if (s.caught > 0) mastered += 1;
      const total = s.caught + s.missed;
      if (total > 0) {
        const ratio = s.caught / total;
        if (ratio < weakestRatio) {
          weakestRatio = ratio;
          weakestId = cat.id;
        }
      }
    });

    const total = caught + missed;
    const accuracy = total > 0 ? Math.round((caught / total) * 100) : 0;
    return { caught, missed, total, accuracy, mastered, weakestId };
  }, [stats]);

  const handleSelectOption = (optId: string, correct: boolean) => {
    setPickedOption(optId);
    if (correct) onErrorPassed?.(category.id);
    setStats((prev) => {
      const cur = prev[category.id] || { caught: 0, missed: 0 };
      const next = {
        ...prev,
        [category.id]: {
          caught: cur.caught + (correct ? 1 : 0),
          missed: cur.missed + (correct ? 0 : 1),
        },
      };
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      } catch {}
      return next;
    });
  };

  const handleResetStats = () => {
    setStats({});
    setPickedOption('');
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {}
  };

  const handleSelectCategory = (id: typeof selectedId) => {
    setSelectedId(id);
    setPickedOption('');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-[#E2E8F0] dark:border-[#262A33]">
        <div>
          <p className="text-xs font-mono text-[#64748B] dark:text-[#848077] mb-1">
            {tr('Приоритет 03 · Диагностика природы ошибок', 'Эрэмбэ 03 · Алдааны мөн чанарыг оношлох', 'Priority 03 · Root-cause error diagnostics')}
          </p>
          <h3 className="font-serif text-2xl font-bold text-[#0F172A] dark:text-[#F4F1EA]">
            Error Intelligence
          </h3>
          <p className="mt-1 text-sm text-[#475569] dark:text-[#B8B3A8] max-w-2xl">
            {tr(
              'Система различает 5 классов когнитивных ошибок и подбирает точечные упражнения именно для слабого звена.',
              'Систем 5 төрлийн танин мэдэхүйн алдааг ялгаж, сул цэгт чиглэсэн дасгал санал болгодог.',
              'Classifies 5 root causes of reasoning errors and targets the exact weak link with focused drills.'
            )}
          </p>
        </div>

        <button
          type="button"
          onClick={handleResetStats}
          className="px-3 py-1.5 rounded-lg border border-[#E2E8F0] dark:border-[#262A33] text-xs font-semibold text-[#64748B] dark:text-[#848077] hover:text-[#0F172A] dark:hover:text-[#F4F1EA] flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 self-start sm:self-auto"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>{tr('Сбросить статистику', 'Статистик цэвэрлэх', 'Reset stats')}</span>
        </button>
      </div>

      {/* Accuracy summary strip */}
      <div className="grid grid-cols-3 gap-3">
        <div className="p-3 rounded-lg border border-[#E2E8F0] dark:border-[#262A33] bg-[#F8FAFC] dark:bg-[#121418]">
          <div className="text-[11px] font-mono text-[#64748B] dark:text-[#848077]">
            {tr('Точность', 'Нарийвчлал', 'Accuracy')}
          </div>
          <div className="mt-0.5 font-mono text-lg font-bold text-[#1D4ED8] dark:text-[#60A5FA] tabular-nums">
            {summary.accuracy}%
          </div>
        </div>
        <div className="p-3 rounded-lg border border-[#E2E8F0] dark:border-[#262A33] bg-[#F8FAFC] dark:bg-[#121418]">
          <div className="text-[11px] font-mono text-[#64748B] dark:text-[#848077]">
            {tr('Пройдено классов', 'Эзэмшсэн төрөл', 'Classes mastered')}
          </div>
          <div className="mt-0.5 font-mono text-lg font-bold text-[#0F172A] dark:text-[#F4F1EA] tabular-nums">
            {summary.mastered}/{ERROR_INTEL_CATEGORIES.length}
          </div>
        </div>
        <div className="p-3 rounded-lg border border-[#E2E8F0] dark:border-[#262A33] bg-[#F8FAFC] dark:bg-[#121418]">
          <div className="text-[11px] font-mono text-[#64748B] dark:text-[#848077]">
            {tr('Всего попыток', 'Нийт оролдлого', 'Total attempts')}
          </div>
          <div className="mt-0.5 font-mono text-lg font-bold text-[#0F172A] dark:text-[#F4F1EA] tabular-nums">
            {summary.total}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* 5-category selector */}
        <div className="lg:col-span-5 space-y-2.5">
          {ERROR_INTEL_CATEGORIES.map((cat) => {
            const cStats = stats[cat.id] || { caught: 0, missed: 0 };
            const active = cat.id === selectedId;
            const isWeak = summary.weakestId === cat.id && cStats.missed > 0;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => handleSelectCategory(cat.id)}
                className={`w-full text-left p-4 rounded-xl border transition-colors cursor-pointer ${
                  active
                    ? 'border-[#1D4ED8] dark:border-[#3B82F6] bg-[#1D4ED8]/6'
                    : isWeak
                    ? 'border-amber-500/50 bg-amber-500/5'
                    : 'border-[#E2E8F0] dark:border-[#262A33] bg-white dark:bg-[#121418] hover:border-[#94A3B8]'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-semibold text-[#0F172A] dark:text-[#F4F1EA] flex items-center gap-1.5">
                    {cStats.caught > 0 && (
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                    )}
                    <span>{cat.label[lang]}</span>
                  </span>
                  <span className="font-mono text-[11px] text-[#64748B] dark:text-[#848077] tabular-nums">
                    {cStats.caught}/{cStats.caught + cStats.missed}
                  </span>
                </div>
                {isWeak && (
                  <div className="mt-1 text-[10px] font-mono text-amber-700 dark:text-amber-400">
                    {tr('Рекомендуется повторить', 'Дахин давтахыг зөвлөж байна', 'Recommended focus')}
                  </div>
                )}
                <p className="mt-1 text-xs text-[#64748B] dark:text-[#848077] leading-relaxed">
                  {cat.description[lang]}
                </p>
              </button>
            );
          })}
        </div>

        {/* Targeted exercise card */}
        <div className="lg:col-span-7 p-6 rounded-xl border border-[#E2E8F0] dark:border-[#262A33] bg-[#F8FAFC] dark:bg-[#0B0C0E] space-y-5">
          <div className="space-y-1">
            <div className="text-xs font-mono text-[#1D4ED8] dark:text-[#60A5FA]">
              {tr('Сигнал ошибки:', 'Алдааны дохио:', 'Early warning signal:')}
            </div>
            <p className="text-sm text-[#475569] dark:text-[#B8B3A8]">{category.signal[lang]}</p>
          </div>

          <div className="p-4 rounded-xl bg-white dark:bg-[#121418] border border-[#E2E8F0] dark:border-[#262A33] space-y-3">
            <div className="text-xs font-mono text-[#64748B] dark:text-[#848077]">
              {tr('Целевое микро-упражнение', 'Зорилтот бичил дасгал', 'Targeted micro-drill')}
            </div>
            <p className="text-sm font-semibold text-[#0F172A] dark:text-[#F4F1EA] leading-relaxed">
              {category.drillQuestion[lang]}
            </p>
            <div className="space-y-2 pt-1">
              {category.drillOptions.map((opt) => {
                const isSelected = pickedOption === opt.id;
                const style =
                  isSelected && opt.correct
                    ? 'border-emerald-500 bg-emerald-500/8 text-emerald-900 dark:text-emerald-200'
                    : isSelected && !opt.correct
                    ? 'border-red-500 bg-red-500/8 text-red-900 dark:text-red-200'
                    : 'border-[#E2E8F0] dark:border-[#262A33] bg-[#F8FAFC] dark:bg-[#0B0C0E] text-[#0F172A] dark:text-[#F4F1EA] hover:border-[#94A3B8]';
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => handleSelectOption(opt.id, opt.correct)}
                    className={`w-full text-left px-4 py-2.5 rounded-lg border text-xs font-medium flex items-center justify-between gap-2 cursor-pointer transition-colors ${style}`}
                  >
                    <span>{opt.text[lang]}</span>
                    {isSelected && opt.correct && <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600" />}
                    {isSelected && !opt.correct && <XCircle className="w-4 h-4 shrink-0 text-red-600" />}
                  </button>
                );
              })}
            </div>
          </div>

          {picked && (
            <div className="p-4 rounded-xl bg-white dark:bg-[#121418] border border-[#E2E8F0] dark:border-[#262A33] space-y-3">
              <div className={`text-xs font-semibold ${picked.correct ? 'text-emerald-700 dark:text-emerald-400' : 'text-red-700 dark:text-red-400'}`}>
                {picked.correct
                  ? tr('Верно! Вы распознали ловушку.', 'Зөв! Та урхийг таньлаа.', 'Correct! You spotted the trap.')
                  : tr('Ловушка сработала — изучите правило защиты ниже.', 'Урхинд орлоо — доорх хамгаалах дүрмийг хараарай.', 'Caught by the trap — apply the safeguard below.')}
              </div>
              <p className="text-xs text-[#475569] dark:text-[#B8B3A8] leading-relaxed">
                <strong className="text-[#0F172A] dark:text-[#F4F1EA]">
                  {tr('Протокол исправления:', 'Засах протокол:', 'Fix protocol:')}
                </strong>{' '}
                {category.remedy[lang]}
              </p>
              <div className="flex flex-wrap items-center gap-4 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    const idx = ERROR_INTEL_CATEGORIES.findIndex((c) => c.id === selectedId);
                    handleSelectCategory(ERROR_INTEL_CATEGORIES[(idx + 1) % ERROR_INTEL_CATEGORIES.length].id);
                  }}
                  className="text-xs font-semibold text-[#1D4ED8] dark:text-[#60A5FA] hover:underline flex items-center gap-1 cursor-pointer"
                >
                  <span>{tr('Следующий класс ошибок', 'Дараагийн алдааны төрөл', 'Next error class')}</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
                {onSendToCouncil && (
                  <button
                    type="button"
                    onClick={() =>
                      onSendToCouncil(
                        tr(
                          `Разберите ловушку мышления «${category.label.ru}» на примере: ${category.drillQuestion.ru}`,
                          `«${category.label.mn}» сэтгэлгээний урхийг жишээн дээр задалж өгнө үү: ${category.drillQuestion.mn}`,
                          `Analyze the "${category.label.en}" reasoning trap using this example: ${category.drillQuestion.en}`
                        )
                      )
                    }
                    className="text-xs font-semibold text-[#475569] dark:text-[#B8B3A8] hover:text-[#0F172A] dark:hover:text-[#F4F1EA] flex items-center gap-1 cursor-pointer"
                  >
                    <MessageSquare className="w-3.5 h-3.5" />
                    <span>{tr('Разобрать похожий пример в AI Council', 'Төстэй жишээг AI Council-д шинжлэх', 'Debate trap in AI Council')}</span>
                  </button>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
