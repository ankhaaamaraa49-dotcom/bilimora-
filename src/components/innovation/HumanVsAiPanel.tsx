import React, { useMemo, useState } from 'react';
import { Loader2, Lock, Unlock, Sparkles } from 'lucide-react';
import { apiFetch } from '../../services/apiClient.ts';
import { useLanguage } from '../../i18n/LanguageContext.tsx';

interface ComparisonResult {
  aiApproach: string;
  aiAssumptions: string[];
  comparisonRows: Array<{ criterion: string; human: string; ai: string; takeaway: string }>;
  humanStrengths: string[];
  caughtErrors: string[];
  independentGrowthTip: string;
}

interface HumanVsAiPanelProps {
  onCompleted?: () => void;
}

export const HumanVsAiPanel: React.FC<HumanVsAiPanelProps> = ({ onCompleted }) => {
  const { lang, tr } = useLanguage();
  const presets = [
    tr(
      'Оцените, сколько литров воды нужно для обеспечения автономной базы из 10 человек на Марсе в течение 30 дней при 85% переработке.',
      '85% дахин боловсруулалттай үед Ангараг дээрх 10 хүний 30 хоногийн бие даасан баазад хэдэн литр ус хэрэгтэйг тооцоолно уу.',
      'Estimate the water mass required to supply a 10-person Mars base for 30 days assuming 85% closed-loop recycling.'
    ),
    tr(
      'Сколько солнечных панелей площадью 2 м² понадобится, чтобы полностью питать среднюю школу в ясный день с учётом КПД инвертора и запаса на облачность?',
      'Инвертерийн АҮК болон үүлэрхэг өдрийн нөөцийг тооцвол дунд сургуулийг бүрэн тэжээхэд 2 м² хэдэн нарны хавтан хэрэгтэй вэ?',
      'How many 2 m² solar panels are needed to power a typical high school including inverter losses and cloud-cover reserve?'
    ),
    tr(
      'Можно ли доказать, что сумма углов треугольника на сфере больше 180° без сложного математического анализа? Постройте простое объяснение.',
      'Бөмбөрцөг дээрх гурвалжны дотоод өнцгийн нийлбэр 180°-аас их болохыг нарийн анализгүйгээр энгийнээр баталж чадах уу?',
      'Prove intuitively—without advanced calculus—why the angles of a triangle drawn on a sphere sum to more than 180°.'
    ),
  ];

  const [problem, setProblem] = useState(presets[0]);
  const [studentSolution, setStudentSolution] = useState('');
  const [studentAssumptions, setStudentAssumptions] = useState('');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<ComparisonResult | null>(null);

  const rigor = useMemo(() => {
    const words = studentSolution.trim().split(/\s+/).filter(Boolean).length;
    const assumptions = studentAssumptions
      .split(/[,;\n]+/)
      .map((s) => s.trim())
      .filter(Boolean).length;
    const score = Math.min(100, Math.round(Math.min(60, words * 2) + Math.min(40, assumptions * 12)));
    return { words, assumptions, score };
  }, [studentSolution, studentAssumptions]);

  const handleCompare = async (e: React.FormEvent) => {
    e.preventDefault();
    if (studentSolution.trim().length < 10 || loading) return;
    setLoading(true);
    try {
      const data = await apiFetch<ComparisonResult>('/api/innovation/human-vs-ai', {
        method: 'POST',
        body: {
          problem: problem.trim(),
          studentSolution: studentSolution.trim(),
          studentAssumptions: studentAssumptions.trim() || undefined,
          lang,
        },
        skipAuthPrompt: true,
      });
      setResult(data);
      onCompleted?.();
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="pb-5 border-b border-[#E2E8F0] dark:border-[#262A33]">
        <p className="text-xs font-mono text-[#64748B] dark:text-[#848077] mb-1">
          {tr('Идея 11 · Цель — не победить ИИ, а научиться мыслить самостоятельно', 'Санаа 11 · Зорилго нь AI-г ялах бус, бие даан сэтгэж сурах', 'Idea 11 · Independent comparison to sharpen human reasoning')}
        </p>
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h3 className="font-serif text-2xl font-bold text-[#0F172A] dark:text-[#F4F1EA]">
            Human vs AI
          </h3>
          <span className="font-mono text-xs flex items-center gap-1.5 text-[#64748B] dark:text-[#848077]">
            {result ? <Unlock className="w-3.5 h-3.5 text-emerald-600" /> : <Lock className="w-3.5 h-3.5 text-amber-600" />}
            <span>
              {result
                ? tr('Ответ ИИ открыт для сравнения', 'AI-ийн хариу харьцуулалтад нээгдсэн', 'AI solution unlocked for comparison')
                : tr('Ответ ИИ скрыт до фиксации вашей попытки', 'Таны шийдэл түгжигдтэл AI хариу нууц байна', 'AI solution locked until you commit')}
            </span>
          </span>
        </div>
      </div>

      {/* Challenge presets */}
      <div className="flex flex-wrap gap-2">
        {presets.map((p, i) => (
          <button
            key={i}
            type="button"
            onClick={() => {
              setProblem(p);
              setResult(null);
            }}
            className="px-3 py-1.5 rounded-lg border border-[#E2E8F0] dark:border-[#262A33] bg-white dark:bg-[#121418] text-xs font-medium text-[#475569] dark:text-[#B8B3A8] hover:border-[#1D4ED8] flex items-center gap-1.5 cursor-pointer"
          >
            <Sparkles className="w-3 h-3 text-[#1D4ED8] dark:text-[#60A5FA]" />
            <span>{tr(`Задача ${i + 1}`, `Бодлого ${i + 1}`, `Challenge ${i + 1}`)}</span>
          </button>
        ))}
      </div>

      <form onSubmit={handleCompare} className="space-y-4 p-5 rounded-xl border border-[#E2E8F0] dark:border-[#262A33] bg-[#F8FAFC] dark:bg-[#0B0C0E]">
        <div>
          <label className="text-xs font-semibold text-[#0F172A] dark:text-[#F4F1EA]">{tr('Научная задача', 'Шинжлэх ухааны бодлого', 'Scientific problem')}</label>
          <textarea rows={2} value={problem} onChange={(e) => setProblem(e.target.value)} className="mt-1 w-full px-3.5 py-2 rounded-lg border border-[#E2E8F0] dark:border-[#262A33] bg-white dark:bg-[#121418] text-sm text-[#0F172A] dark:text-[#F4F1EA]" />
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="text-xs font-semibold text-[#0F172A] dark:text-[#F4F1EA]">{tr('1. Ваше независимое решение (сначала!)', '1. Таны бие даасан шийдэл (эхлээд!)', '1. Your independent attempt (first!)')}</label>
            <textarea
              rows={4}
              value={studentSolution}
              onChange={(e) => setStudentSolution(e.target.value)}
              placeholder={tr('Опишите свой ход рассуждений и численную оценку...', 'Бодолтын алхам ба тоон үнэлгээгээ бичнэ үү...', 'Write your reasoning steps and estimate before unlocking AI...')}
              className="mt-1 w-full px-3.5 py-2 rounded-lg border border-[#E2E8F0] dark:border-[#262A33] bg-white dark:bg-[#121418] text-xs text-[#0F172A] dark:text-[#F4F1EA]"
            />
          </div>
          <div>
            <label className="text-xs font-semibold text-[#0F172A] dark:text-[#F4F1EA]">{tr('2. Ваши явные допущения (через запятую)', '2. Таны илэрхий таамаглалууд (таслалаар)', '2. Explicit assumptions (comma separated)')}</label>
            <textarea
              rows={4}
              value={studentAssumptions}
              onChange={(e) => setStudentAssumptions(e.target.value)}
              placeholder={tr('Например: 20 л/чел/день, стартовый резерв 100%, без потерь на утечку', 'Жишээ нь: 20 л/хүн/өдөр, 100% эхний нөөц, алдагдалгүй', 'Example: 20 L/person/day, zero leak losses, initial 1-day buffer')}
              className="mt-1 w-full px-3.5 py-2 rounded-lg border border-[#E2E8F0] dark:border-[#262A33] bg-white dark:bg-[#121418] text-xs text-[#0F172A] dark:text-[#F4F1EA]"
            />
          </div>
        </div>

        {/* Live rigor meter */}
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono text-[#64748B] dark:text-[#848077] tabular-nums">
            <span>
              {tr('Слов:', 'Үг:', 'Words:')} {rigor.words} · {tr('Явных допущений:', 'Таамаглал:', 'Explicit assumptions:')} {rigor.assumptions}
            </span>
            <span className="font-bold text-[#1D4ED8] dark:text-[#60A5FA]">
              {tr('Строгость обоснования:', 'Үндэслэлийн нягтрал:', 'Rigor meter:')} {rigor.score}%
            </span>
          </div>
          <div className="h-1.5 w-full rounded-full bg-[#E2E8F0] dark:bg-[#1E232B] overflow-hidden">
            <div className="h-full bg-[#1D4ED8] transition-all" style={{ width: `${rigor.score}%` }} />
          </div>
        </div>

        <button
          type="submit"
          disabled={loading || studentSolution.trim().length < 10}
          className="px-4 py-2.5 rounded-lg bg-[#1D4ED8] hover:bg-[#1E40AF] text-white text-xs font-semibold flex items-center gap-1.5 disabled:opacity-45 cursor-pointer"
        >
          {loading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Lock className="w-3.5 h-3.5" />}
          <span>{tr('Зафиксировать решение и сравнить с ИИ', 'Шийдлээ түгжиж AI-тай харьцуулах', 'Lock attempt & compare with AI')}</span>
        </button>
      </form>

      {result && (
        <div className="space-y-4">
          <div className="p-4 rounded-xl border border-[#E2E8F0] dark:border-[#262A33] bg-white dark:bg-[#121418]">
            <div className="text-xs font-mono text-[#1D4ED8] dark:text-[#60A5FA] mb-1">{tr('Независимый подход ИИ', 'AI-ийн бие даасан хандлага', 'Independent AI Approach')}</div>
            <p className="text-sm text-[#0F172A] dark:text-[#F4F1EA]">{result.aiApproach}</p>
          </div>
          <div className="overflow-x-auto rounded-xl border border-[#E2E8F0] dark:border-[#262A33]">
            <table className="w-full text-left text-xs bg-white dark:bg-[#121418]">
              <thead className="bg-[#F8FAFC] dark:bg-[#0B0C0E] text-[#64748B] dark:text-[#848077]">
                <tr>
                  <th className="p-3 font-semibold">{tr('Критерий', 'Шалгуур', 'Criterion')}</th>
                  <th className="p-3 font-semibold">{tr('Человек', 'Хүн', 'Human')}</th>
                  <th className="p-3 font-semibold">AI</th>
                  <th className="p-3 font-semibold">{tr('Вывод', 'Дүгнэлт', 'Takeaway')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0] dark:divide-[#262A33]">
                {result.comparisonRows.map((row, i) => (
                  <tr key={i}>
                    <td className="p-3 font-semibold text-[#0F172A] dark:text-[#F4F1EA]">{row.criterion}</td>
                    <td className="p-3 text-[#475569] dark:text-[#B8B3A8]">{row.human}</td>
                    <td className="p-3 text-[#475569] dark:text-[#B8B3A8]">{row.ai}</td>
                    <td className="p-3 text-[#1D4ED8] dark:text-[#60A5FA]">{row.takeaway}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="text-xs text-[#475569] dark:text-[#B8B3A8]">{result.independentGrowthTip}</p>
        </div>
      )}
    </div>
  );
};
