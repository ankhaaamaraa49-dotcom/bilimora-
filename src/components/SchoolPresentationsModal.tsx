import React, { useState } from 'react';
import { GraduationCap, X, ArrowRight, Layers, Palette, Check } from 'lucide-react';
import {
  SCHOOL_PRESENTATION_TOPICS,
  SchoolPresentationTopic,
  getLocalizedSchoolTopic,
} from '../data/schoolPresentations';
import { useLanguage } from '../i18n/LanguageContext.tsx';

interface SchoolPresentationsModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectTopic: (topic: SchoolPresentationTopic, stylePreset?: string) => void;
}

export const SchoolPresentationsModal: React.FC<SchoolPresentationsModalProps> = ({
  isOpen,
  onClose,
  onSelectTopic,
}) => {
  const { language, tr } = useLanguage();
  const [selectedStyle, setSelectedStyle] = useState<string>('theme-ivory');

  if (!isOpen) return null;

  const presentationStyles = [
    {
      id: 'theme-ivory',
      shortName: tr('Академический стандарт', 'Академик стандарт', 'Academic Standard'),
      desc: tr(
        'Фарфоровый белый светлый фон, сапфировые буллеты и университетская чистота',
        'Шаазан цагаан дэвсгэр, сапфир цэгүүд ба их сургуулийн цэвэр загвар',
        'Porcelain light backdrop, sapphire bullets, and crisp university clarity'
      ),
      badge: tr('Минималистичный', 'Минималист', 'Minimalist'),
      color: 'bg-blue-600',
    },
    {
      id: 'theme-dark',
      shortName: tr('Научный минимализм', 'Шинжлэх ухааны минимализм', 'Scientific Minimalism'),
      desc: tr(
        'Строгий обсидиановый фон с контрастной неоновой типографикой и акцентами',
        'Эрс тэс неон бичвэр ба онцлох өнгөтэй обсидиан хар дэвсгэр',
        'Sleek obsidian backdrop with high-contrast typography and vibrant accents'
      ),
      badge: tr('Научный', 'Шинжлэх ухаан', 'Scientific'),
      color: 'bg-sky-400',
    },
    {
      id: 'theme-bento',
      shortName: tr('Креативная Бенто-Сетка', 'Бүтээлч Бенто-Сүлжээ', 'Creative Bento Grid'),
      desc: tr(
        'Современные карточки фактов с яркими индиго и розовыми акцентами',
        'Индиго болон ягаан тодотголтой орчин үеийн баримтын картууд',
        'Modern fact cards accented in vivid indigo and rose'
      ),
      badge: tr('Креативный', 'Бүтээлч', 'Creative'),
      color: 'bg-pink-500',
    },
  ];

  const localizedTopics = SCHOOL_PRESENTATION_TOPICS.map((topic) =>
    getLocalizedSchoolTopic(topic, language)
  );

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/45 backdrop-blur-sm animate-fadeIn">
      <div className="relative w-full max-w-4xl max-h-[92vh] flex flex-col rounded-3xl bg-white border border-slate-200 shadow-2xl p-6 md:p-8 overflow-hidden">
        <div className="flex items-center justify-between pb-4 border-b border-slate-200">
          <div className="flex items-center gap-3">
            <div className="p-3 rounded-2xl bg-blue-50 border border-blue-200 text-blue-600">
              <GraduationCap className="w-6 h-6" />
            </div>
            <div>
              <h3 className="text-xl font-bold text-slate-900 flex items-center gap-2">
                {tr(
                  'Школьные Презентации и Проекты',
                  'Сургуулийн танилцуулга ба төслүүд',
                  'School Presentations & Projects'
                )}
              </h3>
              <p className="text-xs text-slate-500">
                {tr(
                  'Выберите тему презентации и желаемый визуальный стиль оформления',
                  'Танилцуулгын сэдэв болон харагдах загварыг сонгоно уу',
                  'Choose a presentation topic and your preferred visual design style'
                )}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            aria-label={tr('Закрыть', 'Хаах', 'Close')}
            className="p-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-500 hover:text-slate-900 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Visual Style Selector Header */}
        <div className="py-4 border-b border-slate-200 space-y-2.5">
          <div className="flex items-center gap-2 text-xs font-bold text-slate-700">
            <Palette className="w-4 h-4 text-blue-600" />
            <span>
              {tr(
                'Выберите визуальный стиль (дизайн):',
                'Харагдах загвар (дизайн) сонгох:',
                'Select a visual design style:'
              )}
            </span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            {presentationStyles.map((style) => {
              const isSelected = selectedStyle === style.id;
              return (
                <button
                  key={style.id}
                  type="button"
                  onClick={() => setSelectedStyle(style.id)}
                  className={`p-3 rounded-2xl text-left border transition-all flex flex-col justify-between cursor-pointer ${
                    isSelected
                      ? 'bg-blue-50/70 border-blue-600 shadow-xs ring-1 ring-blue-600/20'
                      : 'bg-slate-50 border-slate-200 hover:border-slate-300 hover:bg-white'
                  }`}
                >
                  <div className="flex items-center justify-between mb-1.5">
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-white text-slate-700 border border-slate-200">
                      {style.badge}
                    </span>
                    {isSelected && <Check className="w-4 h-4 text-blue-600" />}
                  </div>
                  <div>
                    <div className="text-xs font-bold text-slate-900 mb-0.5">{style.shortName}</div>
                    <p className="text-[10px] text-slate-500 line-clamp-1">{style.desc}</p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Topics Grid */}
        <div className="flex-1 overflow-y-auto py-5 grid grid-cols-1 md:grid-cols-2 gap-4">
          {localizedTopics.map((item) => (
            <div
              key={item.id}
              className="group relative rounded-2xl bg-slate-50 border border-slate-200 hover:border-blue-300 hover:bg-white p-5 transition-all duration-200 hover:shadow-md flex flex-col justify-between"
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="px-3 py-1 rounded-full bg-blue-50 border border-blue-200 text-blue-700 text-xs font-bold">
                    {item.subject}
                  </span>
                  <span className="text-[11px] font-mono text-slate-600 bg-white px-2 py-0.5 rounded border border-slate-200">
                    {item.grade}
                  </span>
                </div>

                <div>
                  <h4 className="text-base font-bold text-slate-900 group-hover:text-blue-700 transition-colors">
                    {item.title}
                  </h4>
                  <p className="text-xs text-slate-600 mt-1 line-clamp-2">
                    {item.description}
                  </p>
                </div>

                <div className="p-3 rounded-xl bg-white border border-slate-200 text-xs text-slate-700 space-y-1">
                  <div className="text-[10px] uppercase font-bold text-slate-500 tracking-wider">
                    {tr('Цель проекта:', 'Төслийн зорилго:', 'Project goal:')}
                  </div>
                  <div className="italic text-slate-700">{item.goal}</div>
                </div>
              </div>

              <div className="pt-4 mt-4 border-t border-slate-200 flex items-center justify-between">
                <span className="text-xs text-slate-500 flex items-center gap-1">
                  <Layers className="w-3.5 h-3.5 text-slate-400" />
                  {tr(`${item.slidesCount} слайдов`, `${item.slidesCount} слайд`, `${item.slidesCount} slides`)}
                </span>
                <button
                  onClick={() => {
                    onSelectTopic(item, selectedStyle);
                    onClose();
                  }}
                  className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold transition-colors shadow-xs flex items-center gap-1.5 cursor-pointer"
                >
                  <span>{tr('Создать слайды', 'Слайд үүсгэх', 'Create slides')}</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>

        <div className="pt-4 border-t border-slate-200 flex items-center justify-between text-xs text-slate-500">
          <span>
            {tr(
              'Стиль и тема будут автоматически применены при генерации слайдов.',
              'Слайд үүсгэх үед загвар болон сэдэв автоматаар хэрэгжинэ.',
              'Style and topic will be applied automatically when generating slides.'
            )}
          </span>
          <button
            onClick={onClose}
            className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold transition-colors cursor-pointer"
          >
            {tr('Закрыть', 'Хаах', 'Close')}
          </button>
        </div>
      </div>
    </div>
  );
};
