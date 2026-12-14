import React, { useState } from 'react';
import { X, BookOpen, Sparkles, Brain, Target, Check } from 'lucide-react';
import { useLanguage } from '../i18n/LanguageContext.tsx';

interface AboutModalProps {
  isOpen: boolean;
  onClose: () => void;
  onOpenPricing?: () => void;
}

export const AboutModal: React.FC<AboutModalProps> = ({ isOpen, onClose, onOpenPricing: _onOpenPricing }) => {
  const { lang } = useLanguage();
  const isMn = lang === 'mn';
  const [activeTab, setActiveTab] = useState<'about' | 'philosophy' | 'dashboard'>('philosophy');

  if (!isOpen) return null;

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
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/45 backdrop-blur-sm animate-fadeIn">
      <div className="relative w-full max-w-3xl max-h-[90vh] overflow-y-auto rounded-3xl bg-white border border-slate-200 shadow-2xl p-6 sm:p-8 space-y-6 text-slate-900">
        {/* Header */}
        <div className="flex items-start justify-between pb-4 border-b border-slate-200">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-blue-50 border border-blue-200 flex items-center justify-center shadow-xs">
              <Brain className="w-5 h-5 text-blue-600" />
            </div>
            <div>
              <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900">
                {isMn ? 'Bilimora & Thinking Engine 2.0' : 'Bilimora — Thinking Engine 2.0'}
              </h2>
              <p className="text-xs text-slate-500">
                {isMn ? 'Амаржаргалын санаачилсан бие даасан сэтгэлгээг хөгжүүлэх систем' : 'Система развития независимого мышления (Автор: Амаржаргал)'}
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-500 hover:text-slate-900 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Navigation Tabs */}
        <div className="flex flex-wrap items-center gap-2 p-1 bg-slate-100 rounded-xl border border-slate-200">
          <button
            onClick={() => setActiveTab('philosophy')}
            className={`flex-1 px-4 py-2 rounded-lg text-xs sm:text-sm font-bold transition-all flex items-center justify-center gap-2 cursor-pointer ${
              activeTab === 'philosophy'
                ? 'bg-white text-blue-700 shadow-xs border border-slate-200'
                : 'text-slate-600 hover:text-slate-900 hover:bg-white/60'
            }`}
          >
            <Sparkles className="w-4 h-4" />
            <span>{isMn ? 'Педагогик философи' : 'Философия Bilimora'}</span>
          </button>

          <button
            onClick={() => setActiveTab('dashboard')}
            className={`flex-1 px-4 py-2 rounded-lg text-xs sm:text-sm font-bold transition-all flex items-center justify-center gap-2 cursor-pointer ${
              activeTab === 'dashboard'
                ? 'bg-white text-blue-700 shadow-xs border border-slate-200'
                : 'text-slate-600 hover:text-slate-900 hover:bg-white/60'
            }`}
          >
            <Target className="w-4 h-4" />
            <span>{isMn ? 'Сэтгэлгээний зарчмууд (Dashboard)' : 'Трекер принципов мышления'}</span>
          </button>

          <button
            onClick={() => setActiveTab('about')}
            className={`flex-1 px-4 py-2 rounded-lg text-xs sm:text-sm font-bold transition-all flex items-center justify-center gap-2 cursor-pointer ${
              activeTab === 'about'
                ? 'bg-white text-blue-700 shadow-xs border border-slate-200'
                : 'text-slate-600 hover:text-slate-900 hover:bg-white/60'
            }`}
          >
            <BookOpen className="w-4 h-4" />
            <span>{isMn ? 'Төслийн тухай' : 'О проекте'}</span>
          </button>
        </div>

        {/* TAB 1: PHILOSOPHY */}
        {activeTab === 'philosophy' && (
          <div className="space-y-6 animate-fadeIn">
            {/* Mission Card */}
            <div className="p-6 rounded-2xl bg-slate-50 border border-slate-200 space-y-4">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-50 border border-blue-200 text-blue-700 text-xs font-bold uppercase tracking-wider">
                <Brain className="w-3.5 h-3.5" />
                <span>Педагогическая миссия Bilimora</span>
              </div>
              <h3 className="text-lg sm:text-xl font-black text-slate-900">
                Переход от «знания ответов» к «независимому мышлению»
              </h3>
              <p className="text-xs sm:text-sm text-slate-700 leading-relaxed">
                Миссия Bilimora заключается в отказе от зубрежки и переходе к <strong>независимому мышлению (Independent Thinking)</strong>.
                Система Thinking Engine обучает учеников через <strong>фундаментальное понимание (Fundamental Comprehension)</strong> законов природы и
                <strong> распознавание закономерностей (Pattern Recognition)</strong> в различных дисциплинах, превращая каждого ученика в способного исследователя.
              </p>
            </div>

            {/* Core Shifts Grid */}
            <div className="grid sm:grid-cols-3 gap-3">
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
                <div className="w-8 h-8 rounded-lg bg-blue-50 border border-blue-200 text-blue-700 flex items-center justify-center font-bold text-xs">
                  01
                </div>
                <h4 className="font-bold text-slate-900 text-xs">Зубрежка → Фундамент</h4>
                <p className="text-[11px] text-slate-600 leading-relaxed">
                  Понимание того, почему концепция появилась и какую реальную проблему она решает.
                </p>
              </div>

              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
                <div className="w-8 h-8 rounded-lg bg-blue-50 border border-blue-200 text-blue-700 flex items-center justify-center font-bold text-xs">
                  02
                </div>
                <h4 className="font-bold text-slate-900 text-xs">Готовые ответы → Сократ</h4>
                <p className="text-[11px] text-slate-600 leading-relaxed">
                  Развитие логики и поиск противоречий через мощные наводящие вопросы и контрпримеры.
                </p>
              </div>

              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
                <div className="w-8 h-8 rounded-lg bg-blue-50 border border-blue-200 text-blue-700 flex items-center justify-center font-bold text-xs">
                  03
                </div>
                <h4 className="font-bold text-slate-900 text-xs">Тесты → Исследователь</h4>
                <p className="text-[11px] text-slate-600 leading-relaxed">
                  Подготовка к конкурсам уровня «Шаг в будущее»: гипотезы, эксперименты и перенос знаний.
                </p>
              </div>
            </div>

            {/* Quote by Author */}
            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-white text-slate-900 border border-slate-200 flex items-center justify-center shrink-0 font-bold shadow-xs">
                💡
              </div>
              <div>
                <blockquote className="text-xs text-slate-700 italic">
                  «Bilimora не должна производить людей, которые знают ответы на готовые вопросы. Она должна развивать людей, способных самостоятельно находить ответы на вопросы, которые ещё никто им не задавал.»
                </blockquote>
                <span className="text-[10px] text-slate-500 font-bold mt-1 block">— Амаржаргал, автор проекта</span>
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: THINKING PRINCIPLES DASHBOARD */}
        {activeTab === 'dashboard' && (
          <div className="space-y-6 animate-fadeIn">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-2 border-b border-slate-200">
              <div>
                <h3 className="text-base font-bold text-slate-900">Трекер принципов мышления (Dashboard)</h3>
                <p className="text-xs text-slate-500">
                  Ваш прогресс в освоении 7 базовых когнитивных навыков и исследовательских принципов Bilimora.
                </p>
              </div>
              <div className="px-3 py-1.5 rounded-xl bg-blue-50 border border-blue-200 text-blue-700 text-xs font-bold text-center">
                Общий уровень: 82% (Продвинутый)
              </div>
            </div>

            {/* Principles List */}
            <div className="space-y-3">
              {thinkingPrinciples.map((item, idx) => (
                <div key={idx} className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-900 flex items-center gap-2">
                      <span className="w-5 h-5 rounded-lg bg-white border border-slate-200 text-slate-700 flex items-center justify-center font-mono text-[10px]">
                        {idx + 1}
                      </span>
                      {item.name}
                    </span>
                    <span className="text-xs font-mono font-bold text-blue-700">{item.progress}%</span>
                  </div>

                  {/* Progress Bar */}
                  <div className="w-full h-2 rounded-full bg-slate-200 overflow-hidden">
                    <div
                      className="h-full bg-blue-600 rounded-full transition-all duration-1000"
                      style={{ width: `${item.progress}%` }}
                    />
                  </div>

                  <div className="flex items-center justify-between text-[11px] text-slate-500">
                    <span>Статус: <strong className="text-slate-800">{item.level}</strong></span>
                    <span className="text-emerald-700 font-semibold">✓ Активен в диалогах</span>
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
            <div className="p-5 rounded-2xl bg-slate-50 border border-slate-200 space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-blue-700 font-bold text-xs uppercase tracking-wider">
                  <Sparkles className="w-4 h-4 text-blue-600" />
                  <span>{isMn ? 'Платформыг үүсгэн байгуулагч ба ерөнхий архитектор' : 'Создатель и ведущий архитектор платформы'}</span>
                </div>
                <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded bg-white text-slate-900 border border-slate-200">
                  Амаржаргал
                </span>
              </div>
              <p className="text-xs sm:text-sm text-slate-700 leading-relaxed">
                {isMn
                  ? 'Энэхүү системийн архитектур, Архи хиймэл оюун ухааны сургалт болон шинжлэх ухааны нээлтүүдийн баазыг Амаржаргал өөрийн гараар бүтээж хөгжүүлсэн.'
                  : 'Вся архитектура платформы, логика ИИ-наставника Thinking Engine и база научных открытий разработаны Амаржаргалом.'}
              </p>
              <div className="pt-2 border-t border-slate-200 grid sm:grid-cols-3 gap-2 text-xs text-slate-700">
                <div className="p-2.5 rounded-xl bg-white border border-slate-200">
                  <div className="text-slate-900 font-bold">700 {isMn ? 'Нээлт' : 'Открытий'}</div>
                  <div className="text-[11px] text-slate-500">{isMn ? 'Цогц сан хөмрөг' : 'Каталогизировано'}</div>
                </div>
                <div className="p-2.5 rounded-xl bg-white border border-slate-200">
                  <div className="text-slate-900 font-bold">2 280 {isMn ? 'Хичээл' : 'Уроков'}</div>
                  <div className="text-[11px] text-slate-500">{isMn ? '18 суурь хичээл' : 'По 18 предметам'}</div>
                </div>
                <div className="p-2.5 rounded-xl bg-white border border-slate-200">
                  <div className="text-slate-900 font-bold">Thinking Engine 2.0</div>
                  <div className="text-[11px] text-slate-500">{isMn ? 'Амаржаргалын сургасан ИИ' : 'Обучен автором'}</div>
                </div>
              </div>
            </div>

            {/* Plans overview */}
            <div className="space-y-3">
              <div className="text-xs font-bold uppercase tracking-wider text-slate-500">
                {isMn ? 'Нээлттэй боловсрол:' : 'Открытое образование:'}
              </div>
              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200">
                <div className="flex items-center justify-between mb-1">
                  <strong className="text-slate-900 text-xs flex items-center gap-1.5">
                    <Check className="w-4 h-4 text-emerald-600" />
                    {isMn ? '100% Үнэгүй нээлттэй хандалт' : '100% Бесплатный открытый доступ'}
                  </strong>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200">
                    $0 / {isMn ? 'үүрд' : 'навсегда'}
                  </span>
                </div>
                <p className="text-xs text-slate-600 leading-relaxed">
                  {isMn
                    ? 'Амаржаргалын санаачилгаар Bilimora AI бүх суралцагчдад бүрэн үнэ төлбөргүй нээлттэй. Өдөрт 500 асуулт, 30 слайд хүртэлх илтгэл болон 700 шинжлэх ухааны нээлт хүн бүрт чөлөөтэй нээлттэй.'
                    : 'Благодаря создателю Амаржаргалу платформа Bilimora AI полностью бесплатна и открыта для всех. 500 запросов к ИИ в день, генерация презентаций до 30 слайдов и каталог из 700 открытий доступны без каких-либо платных подписок.'}
                </p>
              </div>
            </div>

            {/* Sources matching */}
            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-2">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                {isMn ? 'Шинжлэх ухааны найдвартай эх сурвалжууд:' : 'Использованные научные источники:'}
              </span>
              <ul className="list-disc pl-4 space-y-1 text-xs text-slate-600">
                <li>{isMn ? 'Нобелийн шагналтнуудын архив (The Nobel Prize Archive)' : 'Архивы и публикации Нобелевского комитета (The Nobel Prize Archive)'}</li>
                <li>Encyclopaedia Britannica & MIT / Stanford OpenCourseWare</li>
                <li>Nature, Science, arXiv & CERN {isMn ? 'судалгааны ажлууд' : 'публикации'}</li>
              </ul>
            </div>
          </div>
        )}

        {/* Action Buttons */}
        <div className="pt-2 flex items-center justify-end">
          <button
            onClick={onClose}
            className="px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold cursor-pointer transition-colors"
          >
            {isMn ? 'Ойлгомжтой, хаах' : 'Понятно, закрыть'}
          </button>
        </div>
      </div>
    </div>
  );
};
