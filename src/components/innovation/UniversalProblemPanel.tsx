import React, { useState } from 'react';
import { Loader2, Sparkles, Wrench, FlaskConical, CheckSquare, Square } from 'lucide-react';
import { apiFetch } from '../../services/apiClient.ts';
import { useLanguage } from '../../i18n/LanguageContext.tsx';

interface UniversalProblem {
  title: string;
  scenario: string;
  domains: string[];
  difficulty: string;
  constraints: string[];
  deliverables: string[];
  rubric: Array<{ domain: string; criterion: string }>;
  firstHint: string;
}

interface UniversalProblemPanelProps {
  onGenerated?: () => void;
  onSendToInvention?: (title: string, problem: string) => void;
  onSendToResearch?: (title: string, hypothesis: string) => void;
}

export const UniversalProblemPanel: React.FC<UniversalProblemPanelProps> = ({
  onGenerated,
  onSendToInvention,
  onSendToResearch,
}) => {
  const { lang, tr } = useLanguage();
  const domainChoices = [
    { id: 'Math', label: tr('Математика', 'Математик', 'Mathematics') },
    { id: 'Physics', label: tr('Физика', 'Физик', 'Physics') },
    { id: 'Biology', label: tr('Биология', 'Биологи', 'Biology') },
    { id: 'Engineering', label: tr('Инженерия', 'Инженерчлэл', 'Engineering') },
    { id: 'Economics', label: tr('Экономика', 'Эдийн засаг', 'Economics') },
    { id: 'Logic', label: tr('Логика', 'Логик', 'Logic') },
  ];

  const [selected, setSelected] = useState<string[]>(['Math', 'Physics', 'Biology', 'Engineering']);
  const [difficulty, setDifficulty] = useState<'beginner' | 'intermediate' | 'advanced' | 'olympiad'>('intermediate');
  const [theme, setTheme] = useState(() => tr('Спроектируй поселение на Марсе', 'Ангараг дээрх суурин зохион бүтээ', 'Design a Mars settlement'));
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<UniversalProblem | null>(null);
  const [checked, setChecked] = useState<Record<number, boolean>>({});

  const toggleDomain = (id: string) => {
    setSelected((prev) => (prev.includes(id) ? (prev.length > 2 ? prev.filter((x) => x !== id) : prev) : [...prev, id]));
  };

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (loading || selected.length < 2) return;
    setLoading(true);
    try {
      const data = await apiFetch<UniversalProblem>('/api/innovation/universal-problem', {
        method: 'POST',
        body: { domains: selected, difficulty, theme: theme.trim() || undefined, lang },
        skipAuthPrompt: true,
      });
      setResult(data);
      setChecked({});
      onGenerated?.();
    } finally {
      setLoading(false);
    }
  };

  const doneCount = result ? result.rubric.filter((_, i) => checked[i]).length : 0;

  return (
    <div className="space-y-6">
      <div className="pb-5 border-b border-[#E2E8F0] dark:border-[#262A33]">
        <p className="text-xs font-mono text-[#64748B] dark:text-[#848077] mb-1">
          {tr('Идея 12 · Междисциплинарные задачи с адаптивной сложностью', 'Санаа 12 · Дасан зохицох салбар дундын бодлого үүсгэгч', 'Idea 12 · Cross-disciplinary adaptive challenge generator')}
        </p>
        <h3 className="font-serif text-2xl font-bold text-[#0F172A] dark:text-[#F4F1EA]">
          Universal Problem Generator
        </h3>
      </div>

      <form onSubmit={handleGenerate} className="space-y-4 p-5 rounded-xl border border-[#E2E8F0] dark:border-[#262A33] bg-[#F8FAFC] dark:bg-[#0B0C0E]">
        <div className="flex flex-wrap gap-2">
          {domainChoices.map((d) => {
            const active = selected.includes(d.id);
            return (
              <button
                key={d.id}
                type="button"
                onClick={() => toggleDomain(d.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer ${
                  active
                    ? 'bg-[#1D4ED8] text-white border-[#1D4ED8]'
                    : 'bg-white dark:bg-[#121418] text-[#475569] dark:text-[#B8B3A8] border-[#E2E8F0] dark:border-[#262A33]'
                }`}
              >
                {d.label}
              </button>
            );
          })}
        </div>
        <div className="flex flex-col sm:flex-row gap-3">
          <input
            type="text"
            value={theme}
            onChange={(e) => setTheme(e.target.value)}
            placeholder={tr('Тема (например, «Поселение на Марсе»)', 'Сэдэв (жишээ нь «Ангараг дээрх суурин»)', 'Theme (e.g., Mars settlement)')}
            className="flex-1 px-3.5 py-2 rounded-lg border border-[#E2E8F0] dark:border-[#262A33] bg-white dark:bg-[#121418] text-xs text-[#0F172A] dark:text-[#F4F1EA]"
          />
          <select
            value={difficulty}
            onChange={(e) => setDifficulty(e.target.value as any)}
            className="px-3 py-2 rounded-lg border border-[#E2E8F0] dark:border-[#262A33] bg-white dark:bg-[#121418] text-xs font-semibold text-[#0F172A] dark:text-[#F4F1EA]"
          >
            <option value="beginner">{tr('Базовый', 'Анхан', 'Beginner')}</option>
            <option value="intermediate">{tr('Средний', 'Дунд', 'Intermediate')}</option>
            <option value="advanced">{tr('Продвинутый', 'Ахисан', 'Advanced')}</option>
            <option value="olympiad">{tr('Олимпиадный', 'Олимпиад', 'Olympiad')}</option>
          </select>
          <button
            type="submit"
            disabled={loading}
            className="px-4 py-2 rounded-lg bg-[#1D4ED8] hover:bg-[#1E40AF] text-white text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50 whitespace-nowrap shrink-0"
          >
            {loading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
            <span>{tr('Сгенерировать задачу', 'Бодлого үүсгэх', 'Generate Challenge')}</span>
          </button>
        </div>
      </form>

      {result && (
        <div className="p-6 rounded-xl border border-[#E2E8F0] dark:border-[#262A33] bg-white dark:bg-[#121418] space-y-5">
          <div>
            <div className="font-mono text-xs text-[#1D4ED8] dark:text-[#60A5FA]">
              {result.domains.join(' · ')} · {result.difficulty}
            </div>
            <h4 className="mt-1 font-serif text-xl font-bold text-[#0F172A] dark:text-[#F4F1EA]">{result.title}</h4>
            <p className="mt-2 text-sm text-[#475569] dark:text-[#B8B3A8] leading-relaxed">{result.scenario}</p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
            <div>
              <h5 className="font-mono text-[#0F172A] dark:text-[#F4F1EA] mb-1.5">{tr('Ограничения', 'Хязгаарлалт', 'Constraints')}</h5>
              <ul className="list-disc list-inside space-y-1 text-[#475569] dark:text-[#B8B3A8]">
                {result.constraints.map((c, i) => <li key={i}>{c}</li>)}
              </ul>
            </div>
            <div>
              <h5 className="font-mono text-[#0F172A] dark:text-[#F4F1EA] mb-1.5">{tr('Ожидаемые результаты', 'Гарах үр дүн', 'Deliverables')}</h5>
              <ul className="list-disc list-inside space-y-1 text-[#475569] dark:text-[#B8B3A8]">
                {result.deliverables.map((d, i) => <li key={i}>{d}</li>)}
              </ul>
            </div>
          </div>

          {/* Interactive self-grading rubric */}
          {result.rubric && result.rubric.length > 0 && (
            <div className="p-4 rounded-xl bg-[#F8FAFC] dark:bg-[#0B0C0E] border border-[#E2E8F0] dark:border-[#262A33] space-y-2.5">
              <div className="flex items-center justify-between text-xs">
                <span className="font-mono text-[#0F172A] dark:text-[#F4F1EA] font-semibold">
                  {tr('Чек-лист самопроверки', 'Өөрийгөө шалгах хуудас', 'Self-grading rubric')}
                </span>
                <span className="font-mono text-[#1D4ED8] dark:text-[#60A5FA] tabular-nums">
                  {doneCount}/{result.rubric.length}
                </span>
              </div>
              <div className="space-y-1.5">
                {result.rubric.map((r, i) => {
                  const isDone = Boolean(checked[i]);
                  return (
                    <button
                      key={i}
                      type="button"
                      onClick={() => setChecked((prev) => ({ ...prev, [i]: !prev[i] }))}
                      className="w-full text-left flex items-start gap-2 text-xs text-[#475569] dark:text-[#B8B3A8] hover:text-[#0F172A] dark:hover:text-[#F4F1EA] cursor-pointer"
                    >
                      {isDone ? (
                        <CheckSquare className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                      ) : (
                        <Square className="w-4 h-4 text-[#94A3B8] shrink-0 mt-0.5" />
                      )}
                      <span>
                        <strong className="font-mono text-[#0F172A] dark:text-[#F4F1EA] mr-1.5">{r.domain}:</strong>
                        <span className={isDone ? 'line-through opacity-70' : ''}>{r.criterion}</span>
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-[#E2E8F0] dark:border-[#262A33] text-xs">
            <div className="text-[#475569] dark:text-[#B8B3A8]">
              <strong className="text-[#0F172A] dark:text-[#F4F1EA]">{tr('Первый шаг:', 'Эхний алхам:', 'Starting hint:')}</strong> {result.firstHint}
            </div>
            <div className="flex flex-wrap gap-2">
              {onSendToInvention && (
                <button
                  type="button"
                  onClick={() => onSendToInvention(result.title, result.scenario)}
                  className="px-3 py-1.5 rounded-lg border border-[#E2E8F0] dark:border-[#262A33] text-xs font-semibold text-[#0F172A] dark:text-[#F4F1EA] flex items-center gap-1.5 cursor-pointer"
                >
                  <Wrench className="w-3.5 h-3.5" />
                  <span>{tr('В Invention Studio', 'Invention Studio руу', 'To Invention Studio')}</span>
                </button>
              )}
              {onSendToResearch && (
                <button
                  type="button"
                  onClick={() => onSendToResearch(result.title, result.scenario)}
                  className="px-3 py-1.5 rounded-lg bg-[#1D4ED8] text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                >
                  <FlaskConical className="w-3.5 h-3.5" />
                  <span>{tr('В Bilimora Research', 'Bilimora Research руу', 'To Bilimora Research')}</span>
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
