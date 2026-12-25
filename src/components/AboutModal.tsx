import React, { useState } from 'react';
import { X, BookOpen, Sparkles, Brain, Target, Check, ArrowRight } from 'lucide-react';
import { useLanguage } from '../i18n/LanguageContext.tsx';
import type { UserCognitiveProfile } from '../types.ts';

interface AboutModalProps {
  isOpen: boolean;
  onClose: () => void;
  onOpenPricing?: () => void;
  cognitiveProfile?: UserCognitiveProfile | null;
  onNavigateSection?: (sectionId: string) => void;
}

export const AboutModal: React.FC<AboutModalProps> = ({
  isOpen,
  onClose,
  cognitiveProfile,
  onNavigateSection,
}) => {
  const { tr } = useLanguage();
  const [activeTab, setActiveTab] = useState<'about' | 'philosophy' | 'dashboard'>('philosophy');

  if (!isOpen) return null;

  const hf = cognitiveProfile?.humanFirst;
  const totalSessions =
    (hf?.selfSolvedCount || 0) +
    (hf?.assistedSolvedCount || 0) +
    (hf?.directAnswerRequests || 0) +
    (hf?.reverseLearningSessions || 0);

  const skillList = cognitiveProfile?.skills ? Object.values(cognitiveProfile.skills) : [];
  const completedSkillTasks = skillList.reduce((acc, s) => acc + (s.tasksCompleted || 0), 0);
  const avgSkillLevel =
    skillList.length > 0
      ? Math.round(skillList.reduce((acc, s) => acc + s.level, 0) / skillList.length)
      : 0;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 dark:bg-black/70 backdrop-blur-sm animate-fadeIn">
      <div className="relative w-full max-w-3xl max-h-[90vh] overflow-y-auto rounded-2xl bg-white dark:bg-[#121418] border border-[#E2E8F0] dark:border-[#262A33] shadow-2xl p-6 sm:p-8 space-y-6 text-[#0F172A] dark:text-[#F4F1EA]">
        {/* Header */}
        <div className="flex items-start justify-between pb-4 border-b border-[#E2E8F0] dark:border-[#262A33]">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#EFF6FF] dark:bg-[#172554]/40 border border-[#BFDBFE] dark:border-[#1E3A8A] flex items-center justify-center shrink-0">
              <Brain className="w-5 h-5 text-[#1D4ED8] dark:text-[#3B82F6]" />
            </div>
            <div>
              <h2 className="font-serif text-xl sm:text-2xl font-bold text-[#0F172A] dark:text-[#F4F1EA]">
                {tr('Bilimora — Thinking Engine', 'Bilimora · Thinking Engine', 'Bilimora — Thinking Engine')}
              </h2>
              <p className="text-xs text-[#64748B] dark:text-[#848077] mt-0.5">
                {tr(
                  'Среда развития независимого научного мышления · Автор: Амаржаргал',
                  'Бие даасан шинжлэх ухааны сэтгэлгээг хөгжүүлэх орчин · Зохиогч: Амаржаргал',
                  'An environment for independent scientific thinking · Author: Amarjargal',
                )}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label={tr('Закрыть окно', 'Цонх хаах', 'Close modal')}
            className="p-2 rounded-lg border border-[#E2E8F0] dark:border-[#262A33] bg-[#F8FAFC] dark:bg-[#1A1D23] text-[#64748B] dark:text-[#848077] hover:text-[#0F172A] dark:hover:text-[#F4F1EA] transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Navigation Tabs */}
        <div className="flex flex-wrap items-center gap-1.5 p-1 bg-[#F8FAFC] dark:bg-[#0B0C0E] rounded-xl border border-[#E2E8F0] dark:border-[#262A33]">
          <button
            type="button"
            onClick={() => setActiveTab('philosophy')}
            className={`flex-1 px-3.5 py-2 rounded-lg text-xs sm:text-sm font-semibold transition-colors flex items-center justify-center gap-2 cursor-pointer ${
              activeTab === 'philosophy'
                ? 'bg-white dark:bg-[#1A1D23] text-[#1D4ED8] dark:text-[#3B82F6] border border-[#E2E8F0] dark:border-[#262A33]'
                : 'text-[#64748B] dark:text-[#848077] hover:text-[#0F172A] dark:hover:text-[#F4F1EA]'
            }`}
          >
            <Sparkles className="w-4 h-4" />
            <span>{tr('Философия Human First', 'Human First философи', 'Human First Philosophy')}</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('dashboard')}
            className={`flex-1 px-3.5 py-2 rounded-lg text-xs sm:text-sm font-semibold transition-colors flex items-center justify-center gap-2 cursor-pointer ${
              activeTab === 'dashboard'
                ? 'bg-white dark:bg-[#1A1D23] text-[#1D4ED8] dark:text-[#3B82F6] border border-[#E2E8F0] dark:border-[#262A33]'
                : 'text-[#64748B] dark:text-[#848077] hover:text-[#0F172A] dark:hover:text-[#F4F1EA]'
            }`}
          >
            <Target className="w-4 h-4" />
            <span>{tr('Живая статистика сессии', 'Сессийн бодит статистик', 'Live Session Metrics')}</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('about')}
            className={`flex-1 px-3.5 py-2 rounded-lg text-xs sm:text-sm font-semibold transition-colors flex items-center justify-center gap-2 cursor-pointer ${
              activeTab === 'about'
                ? 'bg-white dark:bg-[#1A1D23] text-[#1D4ED8] dark:text-[#3B82F6] border border-[#E2E8F0] dark:border-[#262A33]'
                : 'text-[#64748B] dark:text-[#848077] hover:text-[#0F172A] dark:hover:text-[#F4F1EA]'
            }`}
          >
            <BookOpen className="w-4 h-4" />
            <span>{tr('Паспорт проекта', 'Төслийн танилцуулга', 'Project Overview')}</span>
          </button>
        </div>

        {/* TAB 1: PHILOSOPHY */}
        {activeTab === 'philosophy' && (
          <div className="space-y-5 animate-fadeIn">
            <div className="p-5 sm:p-6 rounded-xl bg-[#F8FAFC] dark:bg-[#171A21] border border-[#E2E8F0] dark:border-[#262A33] space-y-3">
              <p className="text-[11px] font-mono uppercase tracking-[0.14em] text-[#1D4ED8] dark:text-[#3B82F6]">
                {tr(
                  'Педагогическая архитектура · Human First. AI Second',
                  'Сурган хүмүүжүүлэх архитектур · Human First. AI Second',
                  'Pedagogical Architecture · Human First. AI Second',
                )}
              </p>
              <h3 className="font-serif text-lg sm:text-xl font-bold text-[#0F172A] dark:text-[#F4F1EA]">
                {tr(
                  'Переход от пассивного получения ответов к самостоятельному выводу законов',
                  'Бэлэн хариу авахаас бие даан хууль гаргаж авах руу шилжих нь',
                  'Moving from passive answers to independently deriving scientific laws',
                )}
              </h3>
              <p className="text-xs sm:text-sm text-[#475569] dark:text-[#B8B3A8] leading-relaxed">
                {tr(
                  'Обычный чат-бот снимает когнитивную нагрузку и выдаёт готовый ответ. Bilimora устроена наоборот: сначала ученик формулирует собственную гипотезу и снимает замеры на стенде с реалистичным шумом датчиков, затем AST-фальсификатор проверяет выведенную формулу на контрпримерах, а Сократовский диалог доводит мысль до строгого обоснования.',
                  'Энгийн чат-бот оюуны ачааллыг арилгаж бэлэн хариу өгдөг. Bilimora эсрэгээрээ: эхлээд суралцагч өөрийн таамаглал дэвшүүлж бодит дуу чимээтэй мэдрэгчээс хэмжилт авна, дараа нь AST-няцаагч гаргасан томьёог эсрэг жишээгээр шалгаж, Сократын яриа сэтгэлгээг нарийн үндэслэлд хүргэнэ.',
                  'Standard chatbots remove cognitive effort and hand out ready answers. Bilimora works in reverse: first you formulate a hypothesis and gather measurements with realistic sensor noise, then the AST falsifier tests your derived formula against counterexamples while Socratic dialogue guides rigorous proof.',
                )}
              </p>
            </div>

            <div className="grid sm:grid-cols-3 gap-3">
              <div className="p-4 rounded-xl bg-[#F8FAFC] dark:bg-[#171A21] border border-[#E2E8F0] dark:border-[#262A33] space-y-2">
                <div className="font-mono text-xs font-semibold text-[#1D4ED8] dark:text-[#3B82F6]">
                  {tr('01 · Фундамент', '01 · Суурь', '01 · Foundations')}
                </div>
                <h4 className="font-semibold text-[#0F172A] dark:text-[#F4F1EA] text-xs">
                  {tr('Зубрёжка → Первые принципы', 'Цээжлэл → Анхны зарчим', 'Rote Memorization → First Principles')}
                </h4>
                <p className="text-[11px] text-[#475569] dark:text-[#B8B3A8] leading-relaxed">
                  {tr(
                    'Понимание границ применимости закона, размерностей и предельных случаев вместо механического подставления чисел.',
                    'Тоо механик орлуулахын оронд хуулийн үйлчлэх хүрээ, хэмжигдэхүүн ба хязгаарын тохиолдлыг ойлгох.',
                    'Understanding law boundaries, dimensional analysis, and limiting cases instead of blind plug-and-chug.',
                  )}
                </p>
              </div>

              <div className="p-4 rounded-xl bg-[#F8FAFC] dark:bg-[#171A21] border border-[#E2E8F0] dark:border-[#262A33] space-y-2">
                <div className="font-mono text-xs font-semibold text-[#1D4ED8] dark:text-[#3B82F6]">
                  {tr('02 · Диалог и фальсификация', '02 · Яриа ба няцаалт', '02 · Dialogue & Falsification')}
                </div>
                <h4 className="font-semibold text-[#0F172A] dark:text-[#F4F1EA] text-xs">
                  {tr('Готовый ответ → Контрпример', 'Бэлэн хариу → Эсрэг жишээ', 'Ready Answer → Counterexample')}
                </h4>
                <p className="text-[11px] text-[#475569] dark:text-[#B8B3A8] leading-relaxed">
                  {tr(
                    'Ошибочная формула проверяется на таблице наблюдений ученика с выводом точной точки расхождения.',
                    'Алдаатай томьёог суралцагчийн ажиглалтын хүснэгт дээр шалгаж зөрүү гарсан цэгийг яг тодорхойлно.',
                    'Flawed formulas are tested directly against your observation table to pinpoint exact divergence.',
                  )}
                </p>
              </div>

              <div className="p-4 rounded-xl bg-[#F8FAFC] dark:bg-[#171A21] border border-[#E2E8F0] dark:border-[#262A33] space-y-2">
                <div className="font-mono text-xs font-semibold text-[#1D4ED8] dark:text-[#3B82F6]">
                  {tr('03 · Исследование', '03 · Судалгаа', '03 · Research')}
                </div>
                <h4 className="font-semibold text-[#0F172A] dark:text-[#F4F1EA] text-xs">
                  {tr('Тесты → Перенос знаний', 'Тест → Мэдлэг шилжүүлэлт', 'Tests → Knowledge Transfer')}
                </h4>
                <p className="text-[11px] text-[#475569] dark:text-[#B8B3A8] leading-relaxed">
                  {tr(
                    'Подготовка уровня «Шаг в будущее»: Pre/Post-тестирование, калибровка уверенности и проверка переноса принципа в новую область.',
                    'Олимпиадын түвшний бэлтгэл: Өмнөх/Дараах тест, итгэлцлийн тохиргоо ба зарчмыг шинэ салбарт шилжүүлэн шалгах.',
                    'Olympiad-grade preparation: Pre/Post testing, confidence calibration, and cross-domain transfer.',
                  )}
                </p>
              </div>
            </div>

            <div className="p-4 rounded-xl bg-[#F8FAFC] dark:bg-[#171A21] border border-[#E2E8F0] dark:border-[#262A33] space-y-1.5">
              <blockquote className="text-xs sm:text-sm text-[#0F172A] dark:text-[#F4F1EA] italic leading-relaxed">
                {tr(
                  '«Bilimora не должна производить людей, которые знают ответы на готовые вопросы. Она должна развивать исследователей, способных находить и проверять ответы на вопросы, которые ещё никто им не задавал.»',
                  '«Bilimora нь бэлэн асуултын хариуг мэддэг хүмүүс бэлтгэх ёсгүй. Хэн ч асуугаагүй асуултын хариуг олж, баталж чадах судлаачдыг хөгжүүлэх ёстой.»',
                  '"Bilimora should not produce people who merely memorize answers to existing questions. It must cultivate researchers able to discover and verify answers to questions no one has asked yet."',
                )}
              </blockquote>
              <span className="text-[11px] font-mono text-[#64748B] dark:text-[#848077] block">
                {tr('— Амаржаргал, автор проекта', '— Амаржаргал, төслийн зохиогч', '— Amarjargal, Project Creator')}
              </span>
            </div>
          </div>
        )}

        {/* TAB 2: HONEST LIVE SESSION METRICS */}
        {activeTab === 'dashboard' && (
          <div className="space-y-5 animate-fadeIn">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-[#E2E8F0] dark:border-[#262A33]">
              <div>
                <h3 className="font-serif text-base font-bold text-[#0F172A] dark:text-[#F4F1EA]">
                  {tr('Реальные показатели текущей сессии', 'Одоогийн сессийн бодит үзүүлэлтүүд', 'Actual Metrics of Current Session')}
                </h3>
                <p className="text-xs text-[#64748B] dark:text-[#848077]">
                  {tr(
                    'В системе отсутствуют выдуманные баллы IQ и шаблонные проценты — отображаются только зафиксированные действия.',
                    'Системд зохиомол IQ оноо, загвар хувь байхгүй — зөвхөн бүртгэгдсэн үйлдлүүд харагдана.',
                    'There are no fabricated IQ scores or canned percentages — only recorded actions are displayed.',
                  )}
                </p>
              </div>
              <div className="px-3 py-1.5 rounded-lg bg-[#EFF6FF] dark:bg-[#172554]/30 border border-[#BFDBFE] dark:border-[#1E3A8A] text-[#1D4ED8] dark:text-[#60A5FA] text-xs font-mono tabular-nums shrink-0">
                {tr('Самостоятельность:', 'Бие даалт:', 'Independence:')} {hf ? `${hf.independenceRatio}%` : '0%'}
              </div>
            </div>

            {/* 4 Live Counters */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="p-3.5 rounded-xl bg-[#F8FAFC] dark:bg-[#171A21] border border-[#E2E8F0] dark:border-[#262A33]">
                <div className="text-[11px] text-[#64748B] dark:text-[#848077]">{tr('Всего сессий', 'Нийт сесс', 'Total Sessions')}</div>
                <div className="font-mono text-xl font-bold tabular-nums mt-1">{totalSessions}</div>
              </div>
              <div className="p-3.5 rounded-xl bg-[#F8FAFC] dark:bg-[#171A21] border border-[#E2E8F0] dark:border-[#262A33]">
                <div className="text-[11px] text-[#64748B] dark:text-[#848077]">{tr('Со своей попыткой', 'Өөрийн оролдлоготой', 'With Own Attempt')}</div>
                <div className="font-mono text-xl font-bold tabular-nums text-[#059669] dark:text-[#34D399] mt-1">
                  {hf?.selfSolvedCount ?? 0}
                </div>
              </div>
              <div className="p-3.5 rounded-xl bg-[#F8FAFC] dark:bg-[#171A21] border border-[#E2E8F0] dark:border-[#262A33]">
                <div className="text-[11px] text-[#64748B] dark:text-[#848077]">{tr('Ошибок разобрано', 'Шинжилсэн алдаа', 'Errors Analyzed')}</div>
                <div className="font-mono text-xl font-bold tabular-nums mt-1">
                  {hf?.errorsFoundCount ?? 0}
                </div>
              </div>
              <div className="p-3.5 rounded-xl bg-[#F8FAFC] dark:bg-[#171A21] border border-[#E2E8F0] dark:border-[#262A33]">
                <div className="text-[11px] text-[#64748B] dark:text-[#848077]">{tr('Задач по навыкам', 'Ур чадварын даалгавар', 'Skill Tasks')}</div>
                <div className="font-mono text-xl font-bold tabular-nums mt-1">
                  {completedSkillTasks}
                </div>
              </div>
            </div>

            {skillList.length === 0 || (totalSessions === 0 && completedSkillTasks === 0) ? (
              <div className="p-6 rounded-xl border border-dashed border-[#CBD5E1] dark:border-[#262A33] bg-[#F8FAFC] dark:bg-[#171A21] text-center space-y-3">
                <div className="font-semibold text-sm text-[#0F172A] dark:text-[#F4F1EA]">
                  {tr('Замеры в этой сессии ещё не проводились', 'Энэ сессэд хэмжилт хараахан хийгдээгүй', 'No measurements recorded in this session yet')}
                </div>
                <p className="text-xs text-[#475569] dark:text-[#B8B3A8] max-w-lg mx-auto leading-relaxed">
                  {tr(
                    'Чтобы получить честный когнитивный профиль, выполните вывод формулы в Discovery Lab, задайте вопрос Архи с собственной попыткой или пройдите проверку в Cognitive Mirror.',
                    'Бодит танин мэдэхүйн профайл үүсгэхийн тулд Discovery Lab-д томьёо гаргаж, Архид өөрийн оролдлоготой асуулт илгээж эсвэл Cognitive Mirror шалгалтад оролцоно уу.',
                    'To build an honest cognitive profile, derive a formula in Discovery Lab, ask Archi with your own attempt, or complete a check in Cognitive Mirror.',
                  )}
                </p>
                {onNavigateSection && (
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onNavigateSection('cognitive-engine');
                    }}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#1D4ED8] dark:bg-[#3B82F6] text-white text-xs font-semibold cursor-pointer"
                  >
                    <span>{tr('Перейти в Cognitive Engine', 'Cognitive Engine рүү очих', 'Go to Cognitive Engine')}</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            ) : (
              <div className="space-y-3">
                <div className="flex items-center justify-between text-xs text-[#64748B] dark:text-[#848077] font-mono tabular-nums">
                  <span>{tr('Профиль 10 когнитивных навыков', '10 танин мэдэхүйн ур чадварын профайл', '10 Cognitive Skills Profile')}</span>
                  <span>{tr('Средний индекс:', 'Дундаж индекс:', 'Average index:')} {avgSkillLevel}%</span>
                </div>
                {skillList.slice(0, 7).map((sk) => (
                  <div
                    key={sk.id}
                    className="p-3.5 rounded-xl bg-[#F8FAFC] dark:bg-[#171A21] border border-[#E2E8F0] dark:border-[#262A33] space-y-2"
                  >
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-[#0F172A] dark:text-[#F4F1EA]">
                        {sk.name}
                      </span>
                      <span className="font-mono font-bold tabular-nums text-[#1D4ED8] dark:text-[#3B82F6]">
                        {sk.level}% · {tr('задач:', 'даалгавар:', 'tasks:')} {sk.tasksCompleted}
                      </span>
                    </div>
                    <div className="w-full h-1.5 rounded-sm bg-[#E2E8F0] dark:bg-[#262A33] overflow-hidden">
                      <div
                        className="h-full bg-[#1D4ED8] dark:bg-[#3B82F6] transition-all duration-500"
                        style={{ width: `${sk.level}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* TAB 3: ABOUT & PROJECT PASSPORT */}
        {activeTab === 'about' && (
          <div className="space-y-5 animate-fadeIn">
            <div className="p-5 rounded-xl bg-[#F8FAFC] dark:bg-[#171A21] border border-[#E2E8F0] dark:border-[#262A33] space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-[#1D4ED8] dark:text-[#3B82F6] font-mono text-[11px] uppercase tracking-wider">
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>{tr('Автор и ведущий архитектор', 'Төслийн зохиогч ба архитектор', 'Creator & Lead Architect')}</span>
                </div>
                <span className="text-xs font-semibold px-2.5 py-0.5 rounded-md bg-white dark:bg-[#121418] border border-[#E2E8F0] dark:border-[#262A33]">
                  {tr('Амаржаргал', 'Амаржаргал', 'Amarjargal')}
                </span>
              </div>
              <p className="text-xs sm:text-sm text-[#475569] dark:text-[#B8B3A8] leading-relaxed">
                {tr(
                  'Архитектура образовательной обсерватории Bilimora, педагогический контур Human First, AST-верификатор формул, численные лаборатории и среда SHIVA 3D разработаны Амаржаргалом.',
                  'Bilimora боловсролын ажиглалтын төв, Human First сургалтын горим, AST-томьёо шалгагч, тоон лабораториуд болон SHIVA 3D орчны архитектурыг Амаржаргал бүтээв.',
                  'The architecture of Bilimora Educational Observatory, Human First pedagogical loop, AST formula verifier, numerical labs, and SHIVA 3D environment was designed by Amarjargal.',
                )}
              </p>
              <div className="pt-3 border-t border-[#E2E8F0] dark:border-[#262A33] grid sm:grid-cols-3 gap-2.5 text-xs">
                <div className="p-3 rounded-lg bg-white dark:bg-[#121418] border border-[#E2E8F0] dark:border-[#262A33]">
                  <div className="font-mono font-bold tabular-nums text-[#0F172A] dark:text-[#F4F1EA]">
                    700+
                  </div>
                  <div className="text-[11px] text-[#64748B] dark:text-[#848077]">
                    {tr('Научных открытий в архиве', 'Архив дахь шинжлэх ухааны нээлт', 'Scientific discoveries in archive')}
                  </div>
                </div>
                <div className="p-3 rounded-lg bg-white dark:bg-[#121418] border border-[#E2E8F0] dark:border-[#262A33]">
                  <div className="font-mono font-bold tabular-nums text-[#0F172A] dark:text-[#F4F1EA]">
                    7 Live Labs
                  </div>
                  <div className="text-[11px] text-[#64748B] dark:text-[#848077]">
                    {tr('RK4, Лоренц, Титрование, Фурье', 'RK4, Лоренц, Титрлэлт, Фурье', 'RK4, Lorenz, Titration, Fourier')}
                  </div>
                </div>
                <div className="p-3 rounded-lg bg-white dark:bg-[#121418] border border-[#E2E8F0] dark:border-[#262A33]">
                  <div className="font-mono font-bold text-[#0F172A] dark:text-[#F4F1EA]">
                    AST + DH 6-DoF
                  </div>
                  <div className="text-[11px] text-[#64748B] dark:text-[#848077]">
                    {tr('Фальсификатор формул и Якобиан', 'Томьёо няцаагч ба Якобиан', 'Formula falsifier & Jacobian')}
                  </div>
                </div>
              </div>
            </div>

            <div className="p-4 rounded-xl bg-[#F8FAFC] dark:bg-[#171A21] border border-[#E2E8F0] dark:border-[#262A33] space-y-2">
              <div className="flex items-center justify-between">
                <strong className="text-xs flex items-center gap-1.5">
                  <Check className="w-4 h-4 text-[#059669] dark:text-[#34D399]" />
                  <span>{tr('Открытый образовательный доступ', 'Нээлттэй боловсролын хандалт', 'Open Educational Access')}</span>
                </strong>
                <span className="font-mono text-[11px] text-[#059669] dark:text-[#34D399]">
                  {tr('Бесплатно', 'Үнэ төлбөргүй', 'Free')}
                </span>
              </div>
              <p className="text-xs text-[#475569] dark:text-[#B8B3A8] leading-relaxed">
                {tr(
                  'Энциклопедия открытий, численные лаборатории, Discovery Lab и конструктор научных презентаций открыты для учеников и преподавателей без платных подписок.',
                  'Нээлтийн нэвтэрхий толь, тоон лабораториуд, Discovery Lab болон эрдэм шинжилгээний слайд бүтээгч нь сурагч, багш нарт төлбөртэй захиалгагүй нээлттэй.',
                  'The encyclopedia of discoveries, numerical labs, Discovery Lab, and scientific presentation studio are open to students and educators with no paid subscriptions.',
                )}
              </p>
            </div>

            <div className="p-4 rounded-xl bg-[#F8FAFC] dark:bg-[#171A21] border border-[#E2E8F0] dark:border-[#262A33] space-y-2">
              <span className="text-[11px] font-mono uppercase tracking-wider text-[#64748B] dark:text-[#848077]">
                {tr('Научные источники и база стандартов:', 'Шинжлэх ухааны эх сурвалжууд:', 'Scientific Sources & Standards:')}
              </span>
              <ul className="list-disc pl-4 space-y-1 text-xs text-[#475569] dark:text-[#B8B3A8]">
                <li>The Nobel Prize Archive &amp; CERN Open Data</li>
                <li>MIT OpenCourseWare &amp; Stanford Encyclopedia of Philosophy</li>
                <li>{tr('Nature, Science, arXiv препринты и справочники по численным методам', 'Nature, Science, arXiv судалгаа ба тоон аргын гарын авлага', 'Nature, Science, arXiv preprints, and numerical methods handbooks')}</li>
              </ul>
            </div>
          </div>
        )}

        {/* Action Buttons */}
        <div className="pt-2 flex items-center justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2.5 rounded-lg bg-[#1D4ED8] dark:bg-[#3B82F6] hover:bg-[#1E40AF] dark:hover:bg-[#2563EB] text-white text-xs font-semibold cursor-pointer transition-colors"
          >
            {tr('Понятно, закрыть', 'Ойлголоо, хаах', 'Got it, close')}
          </button>
        </div>
      </div>
    </div>
  );
};
