import React, { useState } from 'react';
import { GraduationCap, X, ArrowRight, Layers, Palette, Check } from 'lucide-react';
import { SCHOOL_PRESENTATION_TOPICS, SchoolPresentationTopic } from '../data/schoolPresentations';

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
  const [selectedStyle, setSelectedStyle] = useState<string>('theme-ivory');

  if (!isOpen) return null;

  const presentationStyles = [
    {
      id: 'theme-ivory',
      name: '🏛️ Академический стандарт (Слоновая Кость)',
      desc: 'Фарфоровый белый светлый фон, сапфировые буллеты и университетская чистота',
      badge: 'Минималистичный',
      color: 'bg-blue-600',
    },
    {
      id: 'theme-dark',
      name: '🌙 Научный минимализм (Тёмный Графит)',
      desc: 'Строгий обсидиановый фон с контрастной неоновой типографикой и акцентами',
      badge: 'Научный',
      color: 'bg-sky-400',
    },
    {
      id: 'theme-bento',
      name: '🍱 Креативная Бенто-Сетка',
      desc: 'Современные карточки фактов с яркими индиго и розовыми акцентами',
      badge: 'Креативный',
      color: 'bg-pink-500',
    },
  ];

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
                Школьные Презентации и Проекты
              </h3>
              <p className="text-xs text-slate-500">Выберите тему презентации и желаемый визуальный стиль оформления</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-500 hover:text-slate-900 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Visual Style Selector Header */}
        <div className="py-4 border-b border-slate-200 space-y-2.5">
          <div className="flex items-center gap-2 text-xs font-bold text-slate-700">
            <Palette className="w-4 h-4 text-blue-600" />
            <span>Выберите визуальный стиль (дизайн):</span>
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
                    <div className="text-xs font-bold text-slate-900 mb-0.5">{style.name.split(' ')[1]} {style.name.split(' ')[2]}</div>
                    <p className="text-[10px] text-slate-500 line-clamp-1">{style.desc}</p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Topics Grid */}
        <div className="flex-1 overflow-y-auto py-5 grid grid-cols-1 md:grid-cols-2 gap-4">
          {SCHOOL_PRESENTATION_TOPICS.map((item) => (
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
                  <div className="text-[10px] uppercase font-bold text-slate-500 tracking-wider">Цель проекта:</div>
                  <div className="italic text-slate-700">{item.goal}</div>
                </div>
              </div>

              <div className="pt-4 mt-4 border-t border-slate-200 flex items-center justify-between">
                <span className="text-xs text-slate-500 flex items-center gap-1">
                  <Layers className="w-3.5 h-3.5 text-slate-400" />
                  {item.slidesCount} слайдов
                </span>
                <button
                  onClick={() => {
                    onSelectTopic(item, selectedStyle);
                    onClose();
                  }}
                  className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold transition-colors shadow-xs flex items-center gap-1.5 cursor-pointer"
                >
                  <span>Создать слайды</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>

        <div className="pt-4 border-t border-slate-200 flex items-center justify-between text-xs text-slate-500">
          <span>Стиль и тема будут автоматически применены при генерации слайдов.</span>
          <button
            onClick={onClose}
            className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold transition-colors cursor-pointer"
          >
            Закрыть
          </button>
        </div>
      </div>
    </div>
  );
};
