import React, { useState } from 'react';
import { X, BookOpen, Sparkles, Zap, Brain, Target, CheckCircle2, Award, Layers } from 'lucide-react';
import { useLanguage } from '../i18n/LanguageContext.tsx';

interface AboutModalProps {
  isOpen: boolean;
  onClose: () => void;
  onOpenPricing?: () => void;
}

export const AboutModal: React.FC<AboutModalProps> = ({ isOpen, onClose, onOpenPricing }) => {
  const { lang, t } = useLanguage();
  const isMn = lang === 'mn';
  const [activeTab, setActiveTab] = useState<'about' | 'philosophy' | 'dashboard'>('philosophy');

  if (!isOpen) return null;

  // Mock student mastery stats for Thinking Principles dashboard
  const thinkingPrinciples = [
    { name: isMn ? 'Суурь ойлголт (Понимание фундамента)' : 'Понимание фундамента (First Principles)', progress: 88, level: 'Уровень 4: Продвинутый' },
    { name: isMn ? 'Логика ба шалтгаан (Логика и причины)' : 'Логика и причинно-следственные связи', progress: 82, level: 'Уровень 4: Продвинутый' },
    { name: isMn ? 'Бүтцийн анализ (Анализ структуры)' : 'Анализ структуры и декомпозиция', progress: 76, level: 'Уровень 3: Уверенный' },
    { name: isMn ? 'Бие даасан байдал (Самостоятельность)' : 'Интеллектуальная самостоятельность', progress: 92, level: 'Уровень 5: Эксперт' },
    { name: isMn ? 'Шүүмжлэлт сэтгэлгээ (Критическое мышление)' : 'Критическое мышление и контрпримеры', progress: 79, level: 'Уровень 3: Уверенный' },
    { name: isMn ? 'Бүтээлч байдал (Творчество и гипотезы)' : 'Творчество и гипотезы', progress: 70, level: 'Уровень 2: Развивающийся' },
    { name: isMn ? 'Судлаачийн түвшин (Исследователь)' : 'Исследовательский подход и перенос знаний', progress: 75, level: 'Уровень 3: Уверенный' },
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md animate-fadeIn">
      <div className="relative w-full max-w-3xl max-h-[90vh] overflow-y-auto rounded-3xl bg-slate-900 border border-slate-800 shadow-2xl p-6 sm:p-8 space-y-6 text-slate-100">
        {/* Header */}
        <div className="flex items-start justify-between pb-4 border-b border-slate-800">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-indigo-600 via-violet-600 to-cyan-400 p-0.5 shadow-md">
              <div className="w-full h-full bg-slate-950 rounded-[10px] flex items-center justify-center">
                <Brain className="w-5 h-5 text-cyan-400" />
              </div>
            </div>
            <div>
              <h2 className="text-xl sm:text-2xl font-extrabold text-white">
                {isMn ? 'Bilimora & Thinking Engine 2.0' : 'Bilimora — Thinking Engine 2.0'}
              </h2>
              <p className="text-xs text-slate-400">
                {isMn ? 'Амаржаргалын санаачилсан бие даасан сэтгэлгээг хөгжүүлэх систем' : 'Система развития независимого мышления (Автор: Амаржаргал)'}
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Navigation Tabs */}
        <div className="flex flex-wrap items-center gap-2 p-1 bg-slate-950 rounded-xl border border-slate-800">
          <button
            onClick={() => setActiveTab('philosophy')}
            className={`flex-1 px-4 py-2 rounded-lg text-xs sm:text-sm font-bold transition-all flex items-center justify-center gap-2 cursor-pointer ${
              activeTab === 'philosophy'
                ? 'bg-gradient-to-r from-indigo-600 to-violet-600 text-white shadow-md'
                : 'text-slate-400 hover:text-white hover:bg-slate-900'
            }`}
          >
            <Sparkles className="w-4 h-4 text-amber-400" />
            <span>{isMn ? 'Педагогик философи' : 'Философия Bilimora'}</span>
          </button>

          <button
            onClick={() => setActiveTab('dashboard')}
            className={`flex-1 px-4 py-2 rounded-lg text-xs sm:text-sm font-bold transition-all flex items-center justify-center gap-2 cursor-pointer ${
              activeTab === 'dashboard'
                ? 'bg-gradient-to-r from-indigo-600 to-violet-600 text-white shadow-md'
                : 'text-slate-400 hover:text-white hover:bg-slate-900'
            }`}
          >
            <Target className="w-4 h-4 text-cyan-400" />
            <span>{isMn ? 'Сэтгэлгээний зарчмууд (Dashboard)' : 'Трекер принципов мышления'}</span>
          </button>

          <button
            onClick={() => setActiveTab('about')}
            className={`flex-1 px-4 py-2 rounded-lg text-xs sm:text-sm font-bold transition-all flex items-center justify-center gap-2 cursor-pointer ${
              activeTab === 'about'
                ? 'bg-gradient-to-r from-indigo-600 to-violet-600 text-white shadow-md'
                : 'text-slate-400 hover:text-white hover:bg-slate-900'
            }`}
          >
            <BookOpen className="w-4 h-4 text-emerald-400" />
            <span>{isMn ? 'Төслийн тухай' : 'О проекте и тарифах'}</span>
          </button>
        </div>

        {/* TAB 1: PHILOSOPHY */}
        {activeTab === 'philosophy' && (
          <div className="space-y-6 animate-fadeIn">
            {/* Mission Card */}
            <div className="p-6 rounded-2xl bg-gradient-to-br from-indigo-950/70 via-slate-950 to-purple-950/50 border border-indigo-500/30 space-y-4 shadow-xl">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-500/20 text-indigo-300 text-xs font-bold uppercase tracking-wider">
                <Brain className="w-3.5 h-3.5 text-indigo-400" />
                <span>Педагогическая миссия Bilimora</span>
              </div>
              <h3 className="text-lg sm:text-xl font-black text-white">
                От «знания ответов» к «самостоятельному мышлению»
              </h3>
              <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                Обычный ИИ выдает готовые решения за секунду, делая человека зависимым от подсказок. 
                <strong> Bilimora Thinking Engine 2.0</strong> работает иначе: он не решает задачу за ученика, а обучает его спускаться на уровень 
                <span className="text-amber-300 font-semibold"> Первых Принципов (First Principles)</span>, видеть скрытые закономерности и самостоятельно находить ответы на вопросы, с которыми он еще никогда не сталкивался.
              </p>
            </div>

            {/* Core Shifts Grid */}
            <div className="grid sm:grid-cols-3 gap-3">
              <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-2">
                <div className="w-8 h-8 rounded-lg bg-indigo-500/20 text-indigo-400 flex items-center justify-center font-bold text-xs">
                  01
                </div>
                <h4 className="font-bold text-white text-xs">Зубрежка → Фундамент</h4>
                <p className="text-[11px] text-slate-400 leading-relaxed">
                  Понимание того, почему концепция появилась и какую реальную проблему она решает.
                </p>
              </div>

              <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-2">
                <div className="w-8 h-8 rounded-lg bg-cyan-500/20 text-cyan-400 flex items-center justify-center font-bold text-xs">
                  02
                </div>
                <h4 className="font-bold text-white text-xs">Готовые ответы → Сократ</h4>
                <p className="text-[11px] text-slate-400 leading-relaxed">
                  Развитие логики и поиск противоречий через мощные наводящие вопросы и контрпримеры.
                </p>
              </div>

              <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-2">
                <div className="w-8 h-8 rounded-lg bg-purple-500/20 text-purple-400 flex items-center justify-center font-bold text-xs">
                  03
                </div>
                <h4 className="font-bold text-white text-xs">Тесты → Исследователь</h4>
                <p className="text-[11px] text-slate-400 leading-relaxed">
                  Подготовка к конкурсам уровня «Шаг в будущее»: гипотезы, эксперименты и перенос знаний.
                </p>
              </div>
            </div>

            {/* Quote by Author */}
            <div className="p-4 rounded-2xl bg-slate-950 border border-slate-800 flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-amber-500/20 text-amber-400 border border-amber-500/30 flex items-center justify-center shrink-0 font-bold">
                💡
              </div>
              <div>
                <blockquote className="text-xs text-slate-300 italic">
                  «Bilimora не должна производить людей, которые знают ответы на готовые вопросы. Она должна развивать людей, способных самостоятельно находить ответы на вопросы, которые ещё никто им не задавал.»
                </blockquote>
                <span className="text-[10px] text-amber-400 font-bold mt-1 block">— Амаржаргал, автор проекта</span>
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: THINKING PRINCIPLES DASHBOARD */}
        {activeTab === 'dashboard' && (
          <div className="space-y-6 animate-fadeIn">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-2 border-b border-slate-800">
              <div>
                <h3 className="text-base font-bold text-white">Трекер принципов мышления (Dashboard)</h3>
                <p className="text-xs text-slate-400">
                  Ваш прогресс в освоении 7 базовых когнитивных навыков и исследовательских принципов Bilimora.
                </p>
              </div>
              <div className="px-3 py-1.5 rounded-xl bg-cyan-500/10 border border-cyan-500/30 text-cyan-300 text-xs font-bold text-center">
                Общий уровень: 82% (Продвинутый)
              </div>
            </div>

            {/* Principles List */}
            <div className="space-y-3">
              {thinkingPrinciples.map((item, idx) => (
                <div key={idx} className="p-4 rounded-2xl bg-slate-950 border border-slate-800 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-white flex items-center gap-2">
                      <span className="w-5 h-5 rounded-lg bg-indigo-600/30 text-indigo-400 flex items-center justify-center font-mono text-[10px]">
                        {idx + 1}
                      </span>
                      {item.name}
                    </span>
                    <span className="text-xs font-bold text-cyan-400">{item.progress}%</span>
                  </div>

                  {/* Progress Bar */}
                  <div className="w-full h-2 rounded-full bg-slate-900 overflow-hidden border border-slate-800">
                    <div
                      className="h-full bg-gradient-to-r from-indigo-500 via-violet-500 to-cyan-400 rounded-full transition-all duration-1000"
                      style={{ width: `${item.progress}%` }}
                    />
                  </div>

                  <div className="flex items-center justify-between text-[11px] text-slate-400">
                    <span>Статус: <strong className="text-slate-300">{item.level}</strong></span>
                    <span className="text-emerald-400 font-semibold">✓ Активен в диалогах</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TAB 3: ABOUT & PRICING */}
        {activeTab === 'about' && (
          <div className="space-y-6 animate-fadeIn">
            {/* Creator Section */}
            <div className="p-5 rounded-2xl bg-gradient-to-br from-indigo-950/80 via-slate-950 to-amber-950/50 border border-amber-500/40 space-y-3 shadow-xl">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-amber-300 font-bold text-xs uppercase tracking-wider">
                  <Sparkles className="w-4 h-4 text-amber-400" />
                  <span>{isMn ? 'Платформыг үүсгэн байгуулагч ба ерөнхий архитектор' : 'Создатель и ведущий архитектор платформы'}</span>
                </div>
                <span className="text-[10px] font-black uppercase px-2 py-0.5 rounded bg-amber-500/20 text-amber-300 border border-amber-500/40">
                  Амаржаргал
                </span>
              </div>
              <p className="text-xs sm:text-sm text-slate-200 leading-relaxed">
                {isMn 
                  ? 'Энэхүү системийн архитектур, Архи хиймэл оюун ухааны сургалт болон шинжлэх ухааны нээлтүүдийн баазыг Амаржаргал өөрийн гараар бүтээж хөгжүүлсэн.' 
                  : 'Вся архитектура платформы, логика ИИ-наставника Thinking Engine и база научных открытий разработаны Амаржаргалом.'}
              </p>
              <div className="pt-2 border-t border-slate-800/80 grid sm:grid-cols-3 gap-2 text-xs text-slate-300">
                <div className="p-2.5 rounded-xl bg-slate-900/80 border border-slate-800">
                  <div className="text-amber-400 font-bold">700 {isMn ? 'Нээлт' : 'Открытий'}</div>
                  <div className="text-[11px] text-slate-400">{isMn ? 'Цогц сан хөмрөг' : 'Каталогизировано'}</div>
                </div>
                <div className="p-2.5 rounded-xl bg-slate-900/80 border border-slate-800">
                  <div className="text-indigo-400 font-bold">2 280 {isMn ? 'Хичээл' : 'Уроков'}</div>
                  <div className="text-[11px] text-slate-400">{isMn ? '18 суурь хичээл' : 'По 18 предметам'}</div>
                </div>
                <div className="p-2.5 rounded-xl bg-slate-900/80 border border-slate-800">
                  <div className="text-cyan-400 font-bold">Thinking Engine 2.0</div>
                  <div className="text-[11px] text-slate-400">{isMn ? 'Амаржаргалын сургасан ИИ' : 'Обучен автором'}</div>
                </div>
              </div>
            </div>

            {/* Plans overview */}
            <div className="space-y-3">
              <div className="text-xs font-bold uppercase tracking-wider text-slate-400">
                {isMn ? 'Үнийн тарифууд:' : 'Тарифные планы:'}
              </div>
              <div className="grid sm:grid-cols-2 gap-3">
                <div className="p-4 rounded-2xl bg-slate-950 border border-slate-800">
                  <div className="flex items-center justify-between mb-1">
                    <strong className="text-white text-xs">{isMn ? 'Үнэгүй багц' : 'Нормальная версия'}</strong>
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-slate-800 text-slate-300">$0</span>
                  </div>
                  <p className="text-xs text-slate-400 mb-2">
                    <strong>{isMn ? 'Өдөрт 15 асуулт' : '15 запросов в день'}</strong> {isMn ? 'ИИ-ээс асуух эрх, нэвтэрхий толийг бүрэн унших боломж.' : 'к ИИ. Полный доступ к энциклопедии открытий и каталогу предметов.'}
                  </p>
                </div>

                <div className="p-4 rounded-2xl bg-gradient-to-b from-indigo-950/60 to-slate-950 border border-amber-500/40">
                  <div className="flex items-center justify-between mb-1">
                    <strong className="text-amber-400 text-xs flex items-center gap-1">
                      <Zap className="w-3.5 h-3.5" /> {isMn ? 'PRO Багц' : 'PRO Версия'}
                    </strong>
                    <span className="text-[10px] font-black px-2 py-0.5 rounded bg-amber-500 text-slate-950">$5 / {isMn ? 'сар' : 'мес'}</span>
                  </div>
                  <p className="text-xs text-slate-300 mb-2">
                    <strong>{isMn ? 'Өдөрт 100 асуулт' : '100 запросов в день'}</strong>, {isMn ? 'сургуулийн илтгэл хязгааргүй бэлтгэх ба Stripe-аар төлөх.' : 'генератор презентаций без ограничений и мгновенная оплата через Stripe.'}
                  </p>
                </div>
              </div>
            </div>

            {/* Sources matching */}
            <div className="p-4 rounded-2xl bg-slate-950 border border-slate-800 space-y-2">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                {isMn ? 'Шинжлэх ухааны найдвартай эх сурвалжууд:' : 'Использованные научные источники:'}
              </span>
              <ul className="list-disc pl-4 space-y-1 text-xs text-slate-400">
                <li>{isMn ? 'Нобелийн шагналтнуудын архив (The Nobel Prize Archive)' : 'Архивы и публикации Нобелевского комитета (The Nobel Prize Archive)'}</li>
                <li>Encyclopaedia Britannica & MIT / Stanford OpenCourseWare</li>
                <li>Nature, Science, arXiv & CERN {isMn ? 'судалгааны ажлууд' : 'публикации'}</li>
              </ul>
            </div>
          </div>
        )}

        {/* Action Buttons */}
        <div className="pt-2 flex items-center justify-between">
          {onOpenPricing ? (
            <button
              onClick={() => {
                onClose();
                onOpenPricing();
              }}
              className="px-4 py-2 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 text-slate-950 text-xs font-bold hover:opacity-95 cursor-pointer flex items-center gap-1.5 shadow-md"
            >
              <Zap className="w-3.5 h-3.5 fill-slate-950" />
              <span>{isMn ? 'PRO эрх авах ($5)' : 'Оформить PRO за $5'}</span>
            </button>
          ) : <div />}

          <button
            onClick={onClose}
            className="px-5 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-white text-xs font-semibold cursor-pointer transition-colors"
          >
            {isMn ? 'Ойлгомжтой, хаах' : 'Понятно, закрыть'}
          </button>
        </div>
      </div>
    </div>
  );
};
