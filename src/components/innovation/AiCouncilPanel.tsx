import React, { useEffect, useState } from 'react';
import { Loader2, Send, MessageSquarePlus, Sparkles } from 'lucide-react';
import { apiFetch } from '../../services/apiClient.ts';
import { useLanguage } from '../../i18n/LanguageContext.tsx';
import type { Loc3 } from '../../data/innovationData.ts';
import type { InnovationHandoff } from './innovationProgress.ts';

interface CouncilMember {
  roleId: 'archimedes' | 'newton' | 'socrates' | 'davinci' | 'critic' | 'researcher';
  stance: 'support' | 'challenge' | 'refine' | 'verify';
  argument: string;
  keyQuestion: string;
}

interface CouncilResponse {
  members: CouncilMember[];
  tensionPoint: string;
  synthesisNextSteps: string[];
  disclaimer: string;
  source: 'gemini' | 'structured_fallback';
}

interface AiCouncilPanelProps {
  handoff?: InnovationHandoff | null;
  onDebateDone?: () => void;
}

const ROLE_META: Record<
  CouncilMember['roleId'],
  { name: Loc3; fn: Loc3 }
> = {
  archimedes: {
    name: { ru: 'Архимед', mn: 'Архимед', en: 'Archimedes' },
    fn: { ru: 'Математика', mn: 'Математик', en: 'Mathematics' },
  },
  newton: {
    name: { ru: 'Ньютон', mn: 'Ньютон', en: 'Newton' },
    fn: { ru: 'Физика', mn: 'Физик', en: 'Physics' },
  },
  socrates: {
    name: { ru: 'Сократ', mn: 'Сократ', en: 'Socrates' },
    fn: { ru: 'Вопросы и философия', mn: 'Асуулт ба философи', en: 'Questions & Philosophy' },
  },
  davinci: {
    name: { ru: 'Да Винчи', mn: 'Да Винчи', en: 'Da Vinci' },
    fn: { ru: 'Креативность', mn: 'Бүтээлч сэтгэлгээ', en: 'Creativity' },
  },
  critic: {
    name: { ru: 'Критик', mn: 'Шүүмжлэгч', en: 'Critic' },
    fn: { ru: 'Поиск ошибок', mn: 'Алдаа илрүүлэлт', en: 'Error Hunting' },
  },
  researcher: {
    name: { ru: 'Исследователь', mn: 'Судлаач', en: 'Researcher' },
    fn: { ru: 'Проверка источников', mn: 'Эх сурвалж шалгах', en: 'Source Verification' },
  },
};

export const AiCouncilPanel: React.FC<AiCouncilPanelProps> = ({ handoff, onDebateDone }) => {
  const { lang, tr } = useLanguage();
  const [hypothesis, setHypothesis] = useState(() =>
    tr(
      'Если покрыть городские крыши фотоэлектрическими панелями с фазовым охлаждением, потребность в пиковых электростанциях снизится на 40%.',
      'Хотын дээврийг фазын хөргөлттэй нарны хавтангаар бүрхвэл оргил ачааллын цахилгаан станцын хэрэгцээ 40%-иар буурна.',
      'Covering urban rooftops with phase-change cooled solar panels can cut peak power-plant demand by 40%.'
    )
  );
  const [domain, setDomain] = useState(() => tr('Энергетика и физика', 'Эрчим хүч ба физик', 'Energy & Physics'));
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<CouncilResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [focusRole, setFocusRole] = useState<'all' | CouncilMember['roleId']>('all');
  const [rebuttal, setRebuttal] = useState('');
  const [round, setRound] = useState(1);

  const presets = [
    {
      domain: tr('Энергетика и физика', 'Эрчим хүч ба физик', 'Energy & Physics'),
      text: tr(
        'Если покрыть городские крыши фотоэлектрическими панелями с фазовым охлаждением, потребность в пиковых электростанциях снизится на 40%.',
        'Хотын дээврийг фазын хөргөлттэй нарны хавтангаар бүрхвэл оргил ачааллын цахилгаан станцын хэрэгцээ 40%-иар буурна.',
        'Covering urban rooftops with phase-change cooled solar panels can cut peak power-plant demand by 40%.'
      ),
    },
    {
      domain: tr('Космос и биология', 'Сансар ба биологи', 'Space & Biology'),
      text: tr(
        'Замкнутая гидропонная оранжерея на базе микроводорослей способна полностью обеспечивать кислородом экипаж из 4 человек на Марсе.',
        'Бичил замаг бүхий хаалттай гидропоник хүлэмж Ангараг дээрх 4 гишүүнтэй багийн хүчилтөрөгчийг бүрэн хангаж чадна.',
        'A closed microalgae photobioreactor can supply 100% of breathable oxygen for a 4-person Mars crew.'
      ),
    },
    {
      domain: tr('Математика и ИИ', 'Математик ба ХО', 'Math & AI'),
      text: tr(
        'Любую школьную олимпиадную задачу можно решить быстрее, если сначала проверять предельные случаи и симметрию, а формулы писать в конце.',
        'Аливаа олимпиадын бодлогыг эхлээд хязгаарын утга ба тэгш хэмээр шалгаж, томьёогоо сүүлд нь бичвэл илүү хурдан бодогдоно.',
        'Testing boundary cases and symmetry before writing equations solves most olympiad problems faster.'
      ),
    },
  ];

  useEffect(() => {
    if (handoff?.hypothesis) {
      setHypothesis(handoff.hypothesis);
      if (handoff.domain) setDomain(handoff.domain);
      setResult(null);
      setRound(1);
    }
  }, [handoff?.token, handoff?.hypothesis, handoff?.domain]);

  const conveneCouncil = async (claim: string, nextRound: number) => {
    if (claim.trim().length < 8 || loading) return;
    setLoading(true);
    setError(null);
    try {
      const data = await apiFetch<CouncilResponse>('/api/innovation/council', {
        method: 'POST',
        body: { hypothesis: claim.trim(), domain: domain.trim(), lang },
        skipAuthPrompt: true,
      });
      setResult(data);
      setRound(nextRound);
      setFocusRole('all');
      onDebateDone?.();
    } catch (err: any) {
      setError(err?.message || tr('Не удалось созвать совет.', 'Зөвлөлийг хуралдуулж чадсангүй.', 'Could not convene the council.'));
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void conveneCouncil(hypothesis, 1);
  };

  const handleRebuttal = (e: React.FormEvent) => {
    e.preventDefault();
    if (!rebuttal.trim()) return;
    const combined = `${hypothesis.trim()}\n\n[${tr('Ответ автора, раунд', 'Зохиогчийн хариулт, үе', 'Author rebuttal, round')} ${round + 1}]: ${rebuttal.trim()}`;
    setHypothesis(combined);
    setRebuttal('');
    void conveneCouncil(combined, round + 1);
  };

  const stanceLabel = (s: CouncilMember['stance']) => {
    if (s === 'support') return tr('Поддержка', 'Дэмжлэг', 'Support');
    if (s === 'challenge') return tr('Возражение', 'Эсэргүүцэл', 'Challenge');
    if (s === 'verify') return tr('Проверка', 'Баталгаа', 'Verify');
    return tr('Уточнение', 'Тодруулга', 'Refine');
  };

  const stanceColor = (s: CouncilMember['stance']) => {
    if (s === 'support') return 'text-emerald-700 dark:text-emerald-400';
    if (s === 'challenge') return 'text-red-700 dark:text-red-400';
    if (s === 'verify') return 'text-amber-700 dark:text-amber-400';
    return 'text-[#1D4ED8] dark:text-[#60A5FA]';
  };

  const displayedMembers = result
    ? focusRole === 'all'
      ? result.members
      : result.members.filter((m) => m.roleId === focusRole)
    : [];

  return (
    <div className="space-y-6">
      <div className="pb-5 border-b border-[#E2E8F0] dark:border-[#262A33]">
        <p className="text-xs font-mono text-[#64748B] dark:text-[#848077] mb-1">
          {tr(
            'Приоритет 05 · Интеллектуальные роли, не имитация исторических личностей',
            'Эрэмбэ 05 · Түүхэн хүний дүр эсгэлт бус оюунлаг сэтгэлгээний үүргүүд',
            'Priority 05 · Analytical intellectual roles, not historical impersonations'
          )}
        </p>
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h3 className="font-serif text-2xl font-bold text-[#0F172A] dark:text-[#F4F1EA]">
            AI Council
          </h3>
          {result && (
            <span className="font-mono text-xs text-[#64748B] dark:text-[#848077] tabular-nums">
              {tr('Раунд дебатов:', 'Мэтгэлцээний үе:', 'Debate round:')} {round}
            </span>
          )}
        </div>
      </div>

      {/* Curated hypothesis presets */}
      <div className="flex flex-wrap gap-2">
        {presets.map((p, i) => (
          <button
            key={i}
            type="button"
            onClick={() => {
              setDomain(p.domain);
              setHypothesis(p.text);
              setRound(1);
            }}
            className="px-3 py-1.5 rounded-lg border border-[#E2E8F0] dark:border-[#262A33] bg-white dark:bg-[#121418] text-xs font-medium text-[#475569] dark:text-[#B8B3A8] hover:border-[#1D4ED8] hover:text-[#0F172A] dark:hover:text-[#F4F1EA] flex items-center gap-1.5 cursor-pointer"
          >
            <Sparkles className="w-3 h-3 text-[#1D4ED8] dark:text-[#60A5FA]" />
            <span>{p.domain}</span>
          </button>
        ))}
      </div>

      <form onSubmit={handleSubmit} className="space-y-3 p-5 rounded-xl border border-[#E2E8F0] dark:border-[#262A33] bg-[#F8FAFC] dark:bg-[#0B0C0E]">
        <div className="flex flex-col sm:flex-row gap-3">
          <input
            type="text"
            value={domain}
            onChange={(e) => setDomain(e.target.value)}
            placeholder={tr('Область (например, физика, экономика)', 'Салбар (жишээ нь физик, эдийн засаг)', 'Domain (e.g., physics, economics)')}
            className="sm:w-64 px-3.5 py-2 rounded-lg border border-[#E2E8F0] dark:border-[#262A33] bg-white dark:bg-[#121418] text-xs text-[#0F172A] dark:text-[#F4F1EA] focus:outline-none focus:border-[#1D4ED8]"
          />
          <button
            type="submit"
            disabled={loading || hypothesis.trim().length < 8}
            className="px-4 py-2 rounded-lg bg-[#1D4ED8] hover:bg-[#1E40AF] text-white text-xs font-semibold flex items-center justify-center gap-1.5 disabled:opacity-50 cursor-pointer whitespace-nowrap shrink-0 sm:ml-auto"
          >
            {loading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Send className="w-3.5 h-3.5" />}
            <span>{tr('Обсудить гипотезу', 'Таамаглал хэлэлцэх', 'Debate hypothesis')}</span>
          </button>
        </div>
        <textarea
          rows={3}
          value={hypothesis}
          onChange={(e) => setHypothesis(e.target.value)}
          placeholder={tr('Сформулируйте вашу гипотезу или научную идею...', 'Өөрийн таамаглал эсвэл шинжлэх ухааны санаагаа бичнэ үү...', 'Enter your hypothesis or scientific claim...')}
          className="w-full px-3.5 py-2.5 rounded-lg border border-[#E2E8F0] dark:border-[#262A33] bg-white dark:bg-[#121418] text-sm text-[#0F172A] dark:text-[#F4F1EA] focus:outline-none focus:border-[#1D4ED8]"
        />
        {error && <p className="text-xs text-red-600 dark:text-red-400">{error}</p>}
      </form>

      {/* Role cards */}
      {result ? (
        <div className="space-y-5">
          {/* Role focus filter */}
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setFocusRole('all')}
              className={`px-3 py-1 rounded-lg text-xs font-semibold border cursor-pointer whitespace-nowrap shrink-0 ${
                focusRole === 'all'
                  ? 'bg-[#0F172A] dark:bg-[#F4F1EA] text-white dark:text-[#0B0C0E] border-transparent'
                  : 'bg-white dark:bg-[#121418] text-[#475569] dark:text-[#B8B3A8] border-[#E2E8F0] dark:border-[#262A33]'
              }`}
            >
              {tr('Все 6 ролей', 'Бүх 6 үүрэг', 'All 6 roles')}
            </button>
            {result.members.map((m) => (
              <button
                key={m.roleId}
                type="button"
                onClick={() => setFocusRole(m.roleId)}
                className={`px-3 py-1 rounded-lg text-xs font-semibold border cursor-pointer whitespace-nowrap shrink-0 ${
                  focusRole === m.roleId
                    ? 'bg-[#1D4ED8] text-white border-[#1D4ED8]'
                    : 'bg-white dark:bg-[#121418] text-[#475569] dark:text-[#B8B3A8] border-[#E2E8F0] dark:border-[#262A33]'
                }`}
              >
                {ROLE_META[m.roleId].name[lang]}
              </button>
            ))}
          </div>

          <div className={`grid grid-cols-1 ${focusRole === 'all' ? 'md:grid-cols-2 lg:grid-cols-3' : 'md:grid-cols-1'} gap-4`}>
            {displayedMembers.map((m) => {
              const meta = ROLE_META[m.roleId];
              return (
                <div
                  key={m.roleId}
                  className="p-4 rounded-xl border border-[#E2E8F0] dark:border-[#262A33] bg-white dark:bg-[#121418] flex flex-col justify-between gap-3"
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="font-serif font-bold text-[#0F172A] dark:text-[#F4F1EA] text-base">
                        {meta.name[lang]}
                      </span>
                      <span className={`font-mono text-[11px] font-semibold ${stanceColor(m.stance)}`}>
                        {stanceLabel(m.stance)}
                      </span>
                    </div>
                    <p className="text-[11px] font-mono text-[#1D4ED8] dark:text-[#60A5FA]">{meta.fn[lang]}</p>
                    <p className="text-xs text-[#475569] dark:text-[#B8B3A8] leading-relaxed">{m.argument}</p>
                  </div>
                  <div className="pt-2.5 border-t border-[#E2E8F0] dark:border-[#262A33] text-xs font-medium text-[#0F172A] dark:text-[#F4F1EA]">
                    {m.keyQuestion}
                  </div>
                </div>
              );
            })}
          </div>

          <div className="p-5 rounded-xl border border-[#E2E8F0] dark:border-[#262A33] bg-[#F8FAFC] dark:bg-[#0B0C0E] space-y-2">
            <div className="text-xs font-mono text-[#1D4ED8] dark:text-[#60A5FA]">
              {tr('Главная точка спора', 'Маргааны гол цэг', 'Core tension point')}
            </div>
            <p className="text-sm text-[#0F172A] dark:text-[#F4F1EA]">{result.tensionPoint}</p>
            <ul className="pt-2 space-y-1 text-xs text-[#475569] dark:text-[#B8B3A8] list-disc list-inside">
              {result.synthesisNextSteps.map((step, i) => (
                <li key={i}>{step}</li>
              ))}
            </ul>
            <p className="pt-2 text-[11px] text-[#64748B] dark:text-[#848077]">{result.disclaimer}</p>
          </div>

          {/* Round 2+ rebuttal box */}
          <form onSubmit={handleRebuttal} className="p-4 rounded-xl border border-[#E2E8F0] dark:border-[#262A33] bg-white dark:bg-[#121418] space-y-2.5">
            <div className="text-xs font-semibold text-[#0F172A] dark:text-[#F4F1EA] flex items-center gap-1.5">
              <MessageSquarePlus className="w-3.5 h-3.5 text-[#1D4ED8] dark:text-[#60A5FA]" />
              <span>
                {tr(
                  'Ответить Критику и Сократу — созвать следующий раунд',
                  'Шүүмжлэгч ба Сократад хариулж дараагийн үеийг эхлүүлэх',
                  'Reply to Critic & Socrates — convene next round'
                )}
              </span>
            </div>
            <div className="flex flex-col sm:flex-row gap-2">
              <input
                type="text"
                value={rebuttal}
                onChange={(e) => setRebuttal(e.target.value)}
                placeholder={tr(
                  'Ваше уточнение, контрпример или цифра для проверки...',
                  'Тодруулга, сөрөг жишээ эсвэл шалгах тоон утгаа оруулна уу...',
                  'Your refinement, counter-argument, or quantitative evidence...'
                )}
                className="flex-1 px-3.5 py-2 rounded-lg border border-[#E2E8F0] dark:border-[#262A33] bg-[#F8FAFC] dark:bg-[#0B0C0E] text-xs text-[#0F172A] dark:text-[#F4F1EA] focus:outline-none focus:border-[#1D4ED8]"
              />
              <button
                type="submit"
                disabled={loading || !rebuttal.trim()}
                className="px-4 py-2 rounded-lg bg-[#0F172A] dark:bg-[#F4F1EA] text-white dark:text-[#0B0C0E] text-xs font-semibold disabled:opacity-40 cursor-pointer whitespace-nowrap shrink-0"
              >
                {tr(`Раунд ${round + 1}`, `${round + 1}-р үе`, `Round ${round + 1}`)}
              </button>
            </div>
          </form>
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          {(Object.keys(ROLE_META) as CouncilMember['roleId'][]).map((roleId) => (
            <div
              key={roleId}
              className="p-3.5 rounded-xl border border-[#E2E8F0] dark:border-[#262A33] bg-white dark:bg-[#121418]"
            >
              <div className="font-serif font-bold text-sm text-[#0F172A] dark:text-[#F4F1EA]">
                {ROLE_META[roleId].name[lang]}
              </div>
              <div className="mt-0.5 text-[11px] font-mono text-[#64748B] dark:text-[#848077]">
                {ROLE_META[roleId].fn[lang]}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
