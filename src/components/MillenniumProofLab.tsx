import React from 'react';
import { ChevronDown, ChevronUp, ShieldCheck, BookOpen, Compass, Sparkles } from 'lucide-react';
import {
  MILLENNIUM_PRIZE_PROBLEMS,
  HARD_PROOF_STARTERS,
  type MillenniumProblemItem,
} from '../data/millenniumProblems.ts';
import type { TeacherMode } from '../types.ts';
import { useLanguage } from '../i18n/LanguageContext.tsx';
import { getHardProofStarter, getMillenniumItem } from '../i18n/catalogTranslations.ts';

export type ExplainStyle = 'child' | 'simple' | 'ladder' | 'academic' | 'deep';

interface MillenniumProofLabProps {
  isOpen: boolean;
  onToggle: () => void;
  disabled?: boolean;
  onLaunchPrompt: (params: {
    prompt: string;
    mode: TeacherMode;
    answerStyle: ExplainStyle;
    deepReasoning: boolean;
  }) => void;
  onOpenProofAudit: () => void;
}

export const MillenniumProofLab: React.FC<MillenniumProofLabProps> = ({
  isOpen,
  onToggle,
  disabled = false,
  onLaunchPrompt,
  onOpenProofAudit,
}) => {
  const { lang, tr } = useLanguage();
  const solvedCount = MILLENNIUM_PRIZE_PROBLEMS.filter((p) => p.status === 'solved').length;
  const openCount = MILLENNIUM_PRIZE_PROBLEMS.length - solvedCount;

  const handleCardAction = (
    problem: MillenniumProblemItem,
    action: 'child' | 'proof' | 'barrier'
  ) => {
    if (disabled) return;
    const loc = getMillenniumItem(problem, lang);
    if (action === 'child') {
      onLaunchPrompt({
        prompt: loc.childPrompt,
        mode: 'teacher',
        answerStyle: 'child',
        deepReasoning: false,
      });
      return;
    }
    if (action === 'barrier') {
      onLaunchPrompt({
        prompt: loc.barrierPrompt,
        mode: 'researcher',
        answerStyle: 'deep',
        deepReasoning: true,
      });
      return;
    }
    onLaunchPrompt({
      prompt: loc.proofPrompt,
      mode: 'proof',
      answerStyle: 'deep',
      deepReasoning: true,
    });
  };

  return (
    <div className="border-b border-[#E2E8F0] dark:border-[#262A33] bg-[#F8FAFC]/80 dark:bg-[#0E1014]">
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={isOpen}
        className="w-full px-5 py-2.5 flex items-center justify-between gap-3 text-left hover:bg-[#F1F5F9]/80 dark:hover:bg-[#151820] transition-colors cursor-pointer"
      >
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 min-w-0">
          <Compass className="w-4 h-4 text-[#1D4ED8] dark:text-[#3B82F6] shrink-0" />
          <span className="text-xs font-semibold text-[#0F172A] dark:text-[#F4F1EA]">
            {tr(
              'Лаборатория доказательств и 7 задач тысячелетия',
              'Баталгааны лаборатори ба Мянганы 7 бодлого',
              'Proof Lab & 7 Millennium Prize Problems'
            )}
          </span>
          <span className="text-[11px] font-mono text-[#64748B] dark:text-[#848077]">
            {tr(
              `${solvedCount} решена · ${openCount} открыты · 6-шаговая проверка`,
              `${solvedCount} шийдэгдсэн · ${openCount} нээлттэй · 6 алхамт шалгалт`,
              `${solvedCount} solved · ${openCount} open · 6-step audit`
            )}
          </span>
        </div>
        <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[#1D4ED8] dark:text-[#3B82F6] shrink-0">
          <span>
            {isOpen ? tr('Свернуть', 'Хураах', 'Collapse') : tr('Открыть', 'Нээх', 'Open')}
          </span>
          {isOpen ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
        </span>
      </button>

      {isOpen && (
        <div className="px-5 pb-4 pt-2 space-y-4 border-t border-[#E2E8F0] dark:border-[#262A33]">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-2.5">
            {MILLENNIUM_PRIZE_PROBLEMS.map((problem) => {
              const isSolved = problem.status === 'solved';
              const loc = getMillenniumItem(problem, lang);
              return (
                <div
                  key={problem.id}
                  className="rounded-lg border border-[#E2E8F0] dark:border-[#262A33] bg-white dark:bg-[#121418] p-3 flex flex-col justify-between gap-2.5"
                >
                  <div className="space-y-1.5">
                    <div className="flex items-start justify-between gap-2">
                      <span className="text-[10px] font-mono uppercase tracking-wide text-[#64748B] dark:text-[#848077]">
                        {problem.order}. {loc.field}
                      </span>
                      <span
                        className={`text-[10px] font-mono font-semibold whitespace-nowrap ${
                          isSolved
                            ? 'text-[#047857] dark:text-[#34D399]'
                            : 'text-[#1D4ED8] dark:text-[#60A5FA]'
                        }`}
                      >
                        {loc.statusLabel}
                      </span>
                    </div>
                    <h4 className="text-xs font-semibold text-[#0F172A] dark:text-[#F4F1EA] leading-snug">
                      {loc.titleRu}
                    </h4>
                    <p className="text-[11px] leading-relaxed text-[#475569] dark:text-[#B8B3A8] line-clamp-3">
                      {loc.childAnalogy}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5 pt-1 border-t border-[#F1F5F9] dark:border-[#1E222B]">
                    <button
                      type="button"
                      disabled={disabled}
                      onClick={() => handleCardAction(problem, 'child')}
                      className="px-2 py-1 rounded border border-[#E2E8F0] dark:border-[#262A33] text-[11px] font-medium text-[#0F172A] dark:text-[#F4F1EA] hover:border-[#1D4ED8] dark:hover:border-[#3B82F6] transition-colors cursor-pointer disabled:opacity-50"
                    >
                      {tr('Как ребёнку', 'Хүүхдэд шиг', 'Like to a Child')}
                    </button>
                    <button
                      type="button"
                      disabled={disabled}
                      onClick={() => handleCardAction(problem, 'proof')}
                      className="px-2 py-1 rounded border border-[#1D4ED8]/30 dark:border-[#3B82F6]/30 bg-[#1D4ED8]/5 dark:bg-[#3B82F6]/10 text-[11px] font-medium text-[#1D4ED8] dark:text-[#60A5FA] hover:bg-[#1D4ED8]/15 transition-colors cursor-pointer disabled:opacity-50"
                    >
                      {isSolved
                        ? tr('Доказательство', 'Баталгаа', 'Proof')
                        : tr('Строгий разбор', 'Нарийн задаргаа', 'Rigorous Breakdown')}
                    </button>
                    <button
                      type="button"
                      disabled={disabled}
                      onClick={() => handleCardAction(problem, 'barrier')}
                      className="px-2 py-1 rounded text-[11px] font-medium text-[#64748B] dark:text-[#848077] hover:text-[#0F172A] dark:hover:text-[#F4F1EA] transition-colors cursor-pointer disabled:opacity-50"
                    >
                      {isSolved
                        ? tr('Трудности', 'Бэрхшээлүүд', 'Key Hurdles')
                        : tr('Барьеры', 'Саад хязгаар', 'Barriers')}
                    </button>
                  </div>
                </div>
              );
            })}

            {/* Referee Audit Card for User's Own Proof Attempt */}
            <div className="rounded-lg border border-dashed border-[#1D4ED8]/40 dark:border-[#3B82F6]/40 bg-[#1D4ED8]/[0.03] dark:bg-[#3B82F6]/[0.05] p-3 flex flex-col justify-between gap-2.5">
              <div className="space-y-1.5">
                <div className="flex items-center gap-1.5 text-[10px] font-mono uppercase tracking-wide text-[#1D4ED8] dark:text-[#60A5FA]">
                  <ShieldCheck className="w-3.5 h-3.5" />
                  <span>{tr('Аудит рецензента', 'Шүүмжлэгчийн аудит', 'Referee Audit')}</span>
                </div>
                <h4 className="text-xs font-semibold text-[#0F172A] dark:text-[#F4F1EA] leading-snug">
                  {tr(
                    'Проверить вашу идею доказательства',
                    'Өөрийн баталгааны санааг шалгуулах',
                    'Verify your proof attempt'
                  )}
                </h4>
                <p className="text-[11px] leading-relaxed text-[#475569] dark:text-[#B8B3A8]">
                  {tr(
                    'Вставьте свой набросок, лемму или попытку доказательства — Архи проверит переходы, кванторы, краевые случаи и поищет контрпример.',
                    'Өөрийн ноорог, лемм эсвэл баталгааны оролдлогоо оруул — Архи шилжилт, квантор, хязгаарын тохиолдлыг шалгаж сөрөг жишээ хайна.',
                    'Paste your proof sketch, lemma, or argument — Archi will check logical steps, quantifiers, edge cases, and search for counterexamples.'
                  )}
                </p>
              </div>
              <button
                type="button"
                disabled={disabled}
                onClick={onOpenProofAudit}
                className="w-full px-2.5 py-1.5 rounded bg-[#1D4ED8] dark:bg-[#3B82F6] text-white text-[11px] font-medium hover:bg-[#1E40AF] dark:hover:bg-[#2563EB] transition-colors cursor-pointer disabled:opacity-50"
              >
                {tr(
                  'Вставить попытку для проверки',
                  'Шалгуулах оролдлого оруулах',
                  'Submit attempt for audit'
                )}
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 pt-1">
            <span className="inline-flex items-center gap-1 text-[11px] font-mono text-[#64748B] dark:text-[#848077] mr-1">
              <BookOpen className="w-3.5 h-3.5" />
              <span>{tr('Примеры:', 'Жишээнүүд:', 'Starters:')}</span>
            </span>
            {HARD_PROOF_STARTERS.map((starter) => {
              const locStarter = getHardProofStarter(starter, lang);
              return (
                <button
                  key={starter.id}
                  type="button"
                  disabled={disabled}
                  onClick={() =>
                    onLaunchPrompt({
                      prompt: locStarter.prompt,
                      mode: starter.mode,
                      answerStyle: starter.answerStyle,
                      deepReasoning: true,
                    })
                  }
                  className="px-2.5 py-1 rounded-md border border-[#E2E8F0] dark:border-[#262A33] bg-white dark:bg-[#121418] hover:border-[#1D4ED8] dark:hover:border-[#3B82F6] text-[11px] font-medium text-[#0F172A] dark:text-[#F4F1EA] transition-colors cursor-pointer disabled:opacity-50 inline-flex items-center gap-1.5"
                >
                  <span>{locStarter.label}</span>
                  <span className="text-[10px] font-mono text-[#64748B] dark:text-[#848077]">
                    {locStarter.tag}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="flex items-start gap-2 text-[11px] text-[#64748B] dark:text-[#848077] leading-relaxed">
            <Sparkles className="w-3.5 h-3.5 shrink-0 mt-0.5 text-[#1D4ED8] dark:text-[#3B82F6]" />
            <span>
              <strong>
                {tr(
                  'Научная честность (Clay Mathematics Institute):',
                  'Шинжлэх ухааны шударга байдал (Clay Mathematics Institute):',
                  'Scientific Integrity (Clay Mathematics Institute):'
                )}
              </strong>{' '}
              {tr(
                'из 7 задач тысячелетия строго доказана только гипотеза Пуанкаре (Г. Перельман, 2003). Для 6 открытых проблем Архи не выдумывает фейковых доказательств — он объясняет суть «как ребёнку», разбирает строгую постановку, доказанные частные случаи, барьеры и честно проверяет ваши идеи.',
                'Мянганы 7 бодлогоос зөвхөн Пуанкарегийн таамаглал л хатуу батлагдсан (Г. Перельман, 2003). Нээлттэй 6 бодлогод Архи хуурамч баталгаа зохиохгүй — мөн чанарыг «хүүхдэд шиг» тайлбарлаж, хатуу томьёолол, батлагдсан тусгай тохиолдол, саадыг задлан таны санааг шударгаар шалгана.',
                'Out of the 7 Millennium Problems, only the Poincaré conjecture has been rigorously solved (G. Perelman, 2003). For the 6 open problems, Archi never fabricates fake proofs — he explains the intuition "like to a child", breaks down the formal statement, proven special cases, known barriers, and honestly audits your ideas.'
              )}
            </span>
          </div>
        </div>
      )}
    </div>
  );
};
