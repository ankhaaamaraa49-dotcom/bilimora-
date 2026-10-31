import React, { useState } from 'react';
import { 
  Sparkles, X, Play, Wand2, Sliders, Check, Layers, 
  ArrowRight, ArrowLeft, ArrowUp, ArrowDown, Eye, Clock, 
  Zap, Copy, ShieldCheck, Film, RefreshCw, Layout
} from 'lucide-react';
import type { 
  SlideTransitionType, 
  TransitionDirection, 
  SlideTransitionConfig, 
  ElementAnimationConfig,
  PresentationSlide
} from '../../types.ts';

interface AnimationModalProps {
  isOpen: boolean;
  onClose: () => void;
  slide: PresentationSlide;
  slideIndex: number;
  totalSlides: number;
  globalAnimationsEnabled: boolean;
  onToggleGlobalAnimations: (enabled: boolean) => void;
  onUpdateSlideTransition: (transition: SlideTransitionConfig, imageMorphId?: string) => void;
  onApplyTransitionToAll: (transition: SlideTransitionConfig) => void;
  onTriggerPreview: () => void;
}

const TRANSITION_PRESETS: {
  id: SlideTransitionType;
  name: string;
  icon: string;
  desc: string;
  hasDirection?: boolean;
  isPro?: boolean;
}[] = [
  { 
    id: 'morph', 
    name: 'Morph / Transform', 
    icon: '✨', 
    desc: 'Бесшовная интерполяция положения, масштаба и геометрии общих объектов между слайдами',
    isPro: true 
  },
  { 
    id: 'fade', 
    name: 'Fade (Растворение)', 
    icon: '🌫️', 
    desc: 'Элегантное мягкое растворение одного слайда в другой без скачков' 
  },
  { 
    id: 'push', 
    name: 'Push (Сдвиг)', 
    icon: '➡️', 
    desc: 'Новый слайд динамично сдвигает предыдущий в выбранном направлении',
    hasDirection: true 
  },
  { 
    id: 'wipe', 
    name: 'Wipe (Шторка / Протирка)', 
    icon: '🪄', 
    desc: 'Последовательное открывающее сканирование поверхности слайда',
    hasDirection: true 
  },
  { 
    id: 'split', 
    name: 'Split (Створки)', 
    icon: '🪟', 
    desc: 'Разделение слайда из центра подобно раскрывающимся театральным створкам' 
  },
  { 
    id: 'zoom', 
    name: 'Zoom (Приближение)', 
    icon: '🔍', 
    desc: 'Кинематографический оптический наезд камеры из глубины кадра' 
  },
  { 
    id: 'reveal', 
    name: 'Reveal (Проявление)', 
    icon: '🌅', 
    desc: 'Постепенное проявление контента с объемным световым градиентом' 
  },
  { 
    id: 'cover', 
    name: 'Cover (Наложение)', 
    icon: '📑', 
    desc: 'Слайд ложится поверх предыдущего плотным листом',
    hasDirection: true 
  },
  { 
    id: 'uncover', 
    name: 'Uncover (Снятие слоя)', 
    icon: '📤', 
    desc: 'Предыдущий слайд плавно сдвигается, обнажая следующий',
    hasDirection: true 
  },
  { 
    id: 'none', 
    name: 'Без перехода (Static)', 
    icon: '⏹️', 
    desc: 'Мгновенное переключение слайдов без анимации' 
  },
];

export const AnimationModal: React.FC<AnimationModalProps> = ({
  isOpen,
  onClose,
  slide,
  slideIndex,
  totalSlides,
  globalAnimationsEnabled,
  onToggleGlobalAnimations,
  onUpdateSlideTransition,
  onApplyTransitionToAll,
  onTriggerPreview,
}) => {
  const currentTransition = slide.transition || { type: 'fade', duration: 0.8 };
  const [selectedType, setSelectedType] = useState<SlideTransitionType>(currentTransition.type || 'fade');
  const [duration, setDuration] = useState<number>(currentTransition.duration || 0.8);
  const [direction, setDirection] = useState<TransitionDirection>(currentTransition.direction || 'left');
  const [enableMorphSharedImage, setEnableMorphSharedImage] = useState<boolean>(
    Boolean(slide.imageMorphId && slide.imageMorphId.length > 0) || selectedType === 'morph'
  );
  const [activeTab, setActiveTab] = useState<'transitions' | 'elements' | 'director'>('transitions');
  const [cascadeBullets, setCascadeBullets] = useState(true);
  const [appliedToAllNotification, setAppliedToAllNotification] = useState(false);

  if (!isOpen) return null;

  const currentConfig: SlideTransitionConfig = {
    type: selectedType,
    duration,
    direction: ['push', 'wipe', 'cover', 'uncover'].includes(selectedType) ? direction : undefined,
  };

  const handleSave = () => {
    const morphId = enableMorphSharedImage ? (slide.imageMorphId || 'shared-hero-image') : undefined;
    onUpdateSlideTransition(currentConfig, morphId);
    onClose();
  };

  const handleApplyAll = () => {
    onApplyTransitionToAll(currentConfig);
    setAppliedToAllNotification(true);
    setTimeout(() => setAppliedToAllNotification(false), 2500);
  };

  const handlePreview = () => {
    const morphId = enableMorphSharedImage ? (slide.imageMorphId || 'shared-hero-image') : undefined;
    onUpdateSlideTransition(currentConfig, morphId);
    onTriggerPreview();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/85 backdrop-blur-md animate-fadeIn">
      <div 
        className="w-full max-w-4xl max-h-[92vh] flex flex-col rounded-3xl bg-slate-900 border border-slate-800 shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="p-6 border-b border-slate-800 flex items-center justify-between bg-slate-950/40">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-amber-500/20 via-indigo-600/20 to-violet-600/20 border border-indigo-500/30 flex items-center justify-center text-amber-300">
              <Film className="w-5 h-5 text-indigo-400" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-lg font-black text-white">
                  Студия Анимаций & Morph Pro
                </h3>
                <span className="text-[10px] uppercase font-extrabold px-2 py-0.5 rounded-full bg-gradient-to-r from-amber-500/20 to-indigo-500/20 text-amber-300 border border-amber-500/30">
                  Слайд {slideIndex + 1} из {totalSlides}
                </span>
              </div>
              <p className="text-xs text-slate-400">
                Кинематографические переходы, PowerPoint Morph и хореография объектов
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {/* Global Toggle */}
            <button
              onClick={() => onToggleGlobalAnimations(!globalAnimationsEnabled)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all border flex items-center gap-1.5 cursor-pointer ${
                globalAnimationsEnabled
                  ? 'bg-emerald-600/20 text-emerald-300 border-emerald-500/30 hover:bg-emerald-600/30'
                  : 'bg-slate-800 text-slate-400 border-slate-700 hover:text-white'
              }`}
              title="Включить или выключить воспроизведение всех анимаций"
            >
              <Zap className="w-3.5 h-3.5" />
              <span>{globalAnimationsEnabled ? 'Анимации: ВКЛ' : 'Анимации: ВЫКЛ'}</span>
            </button>

            <button
              onClick={onClose}
              className="w-9 h-9 rounded-xl bg-slate-800/60 hover:bg-slate-800 text-slate-400 hover:text-white flex items-center justify-center transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Tab Navigation */}
        <div className="px-6 pt-4 pb-2 border-b border-slate-800 flex items-center gap-2 bg-slate-900/60 text-xs">
          <button
            onClick={() => setActiveTab('transitions')}
            className={`px-4 py-2 rounded-xl font-bold transition-all flex items-center gap-2 cursor-pointer ${
              activeTab === 'transitions'
                ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/30'
                : 'text-slate-400 hover:text-white hover:bg-slate-850'
            }`}
          >
            <span>✨ Переход слайда</span>
          </button>
          <button
            onClick={() => setActiveTab('elements')}
            className={`px-4 py-2 rounded-xl font-bold transition-all flex items-center gap-2 cursor-pointer ${
              activeTab === 'elements'
                ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/30'
                : 'text-slate-400 hover:text-white hover:bg-slate-850'
            }`}
          >
            <span>🎭 Анимация элементов</span>
          </button>
          <button
            onClick={() => setActiveTab('director')}
            className={`px-4 py-2 rounded-xl font-bold transition-all flex items-center gap-2 cursor-pointer ${
              activeTab === 'director'
                ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/30'
                : 'text-slate-400 hover:text-white hover:bg-slate-850'
            }`}
          >
            <span>🎬 AI Motion Director</span>
          </button>
        </div>

        {/* Tab Content */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {activeTab === 'transitions' && (
            <div className="space-y-6">
              {/* Transition Cards Grid */}
              <div className="space-y-2">
                <label className="text-xs font-bold uppercase tracking-wider text-indigo-300 flex items-center justify-between">
                  <span>Выберите кинематографический эффект перекрёстного перехода</span>
                  <span className="text-[11px] text-slate-400 font-normal">
                    Текущий: <strong className="text-white">{selectedType.toUpperCase()}</strong>
                  </span>
                </label>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  {TRANSITION_PRESETS.map((t) => {
                    const isSelected = selectedType === t.id;
                    return (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => {
                          setSelectedType(t.id);
                          if (t.id === 'morph') setEnableMorphSharedImage(true);
                        }}
                        className={`p-3.5 rounded-2xl text-left transition-all border flex flex-col justify-between cursor-pointer relative ${
                          isSelected
                            ? 'bg-indigo-950/90 border-indigo-400 shadow-xl shadow-indigo-950/90 ring-2 ring-indigo-500/50 scale-[1.01]'
                            : 'bg-slate-950/60 border-slate-800 hover:border-slate-700 hover:bg-slate-900'
                        }`}
                      >
                        <div className="flex items-center justify-between mb-2">
                          <span className="text-xl">{t.icon}</span>
                          {t.isPro && (
                            <span className="text-[9px] font-extrabold px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-300 border border-amber-500/40">
                              PowerPoint Morph
                            </span>
                          )}
                          {isSelected && <Check className="w-4 h-4 text-emerald-400" />}
                        </div>
                        <div>
                          <h4 className="text-xs font-black text-white mb-1 flex items-center gap-1.5">
                            {t.name}
                          </h4>
                          <p className="text-[10px] text-slate-400 line-clamp-2 leading-relaxed">
                            {t.desc}
                          </p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Transition Settings: Duration & Direction */}
              <div className="p-4 rounded-2xl bg-slate-950/60 border border-slate-800 space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {/* Duration Slider */}
                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-bold text-slate-300 flex items-center gap-1.5">
                        <Clock className="w-3.5 h-3.5 text-indigo-400" />
                        Продолжительность перехода
                      </span>
                      <span className="font-mono text-indigo-300 font-bold">{duration.toFixed(1)} сек</span>
                    </div>
                    <input
                      type="range"
                      min={0.3}
                      max={2.5}
                      step={0.1}
                      value={duration}
                      onChange={(e) => setDuration(Number(e.target.value))}
                      className="w-full accent-indigo-500 cursor-pointer"
                    />
                    <div className="flex justify-between text-[10px] text-slate-500 font-mono">
                      <span>0.3с (Быстро)</span>
                      <span>1.0с (Кино)</span>
                      <span>2.5с (Медленно)</span>
                    </div>
                  </div>

                  {/* Direction Selector (if applicable) */}
                  {['push', 'wipe', 'cover', 'uncover'].includes(selectedType) && (
                    <div className="space-y-2">
                      <label className="block text-xs font-bold text-slate-300">
                        Направление анимации
                      </label>
                      <div className="grid grid-cols-4 gap-2">
                        {[
                          { id: 'left' as const, label: 'Слева', icon: ArrowLeft },
                          { id: 'right' as const, label: 'Справа', icon: ArrowRight },
                          { id: 'top' as const, label: 'Сверху', icon: ArrowUp },
                          { id: 'bottom' as const, label: 'Снизу', icon: ArrowDown },
                        ].map((d) => {
                          const Icon = d.icon;
                          const isCur = direction === d.id;
                          return (
                            <button
                              key={d.id}
                              type="button"
                              onClick={() => setDirection(d.id)}
                              className={`py-2 rounded-xl text-[11px] font-bold flex flex-col items-center justify-center gap-1 transition-all cursor-pointer border ${
                                isCur
                                  ? 'bg-indigo-600 text-white border-indigo-500'
                                  : 'bg-slate-900 text-slate-400 border-slate-800 hover:text-white'
                              }`}
                            >
                              <Icon className="w-3.5 h-3.5" />
                              <span>{d.label}</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>

                {/* Morph Shared-Element Special Controls */}
                <div className="pt-2 border-t border-slate-800/80">
                  <label className="flex items-start gap-3 p-3 rounded-xl bg-slate-900 hover:bg-slate-850 cursor-pointer transition-colors border border-slate-800">
                    <input
                      type="checkbox"
                      checked={enableMorphSharedImage}
                      onChange={(e) => setEnableMorphSharedImage(e.target.checked)}
                      className="mt-0.5 w-4 h-4 rounded accent-indigo-600 cursor-pointer"
                    />
                    <div className="space-y-0.5 text-xs">
                      <span className="font-extrabold text-white flex items-center gap-1.5">
                        <Sparkles className="w-3.5 h-3.5 text-amber-400" />
                        Связать главное изображение через Morph (Shared Element)
                      </span>
                      <p className="text-[11px] text-slate-400 leading-relaxed">
                        Изображение на этом слайде плавно интерполирует своё положение и размер из предыдущего слайда без мерцания и исчезновения.
                      </p>
                    </div>
                  </label>
                </div>
              </div>

              {/* Batch Actions */}
              <div className="flex flex-wrap items-center justify-between gap-2 p-3 rounded-2xl bg-indigo-950/40 border border-indigo-500/20 text-xs">
                <span className="text-indigo-300 font-medium flex items-center gap-1.5">
                  <Copy className="w-3.5 h-3.5" />
                  Применить эффект <strong className="text-white">{selectedType.toUpperCase()} ({duration}s)</strong> ко всей презентации:
                </span>
                <button
                  type="button"
                  onClick={handleApplyAll}
                  className="px-3 py-1.5 rounded-xl bg-indigo-600/30 hover:bg-indigo-600/50 text-indigo-200 hover:text-white font-bold border border-indigo-500/40 transition-colors cursor-pointer"
                >
                  Применить ко всем {totalSlides} слайдам
                </button>
              </div>

              {appliedToAllNotification && (
                <div className="p-2.5 rounded-xl bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 text-xs font-bold text-center animate-fadeIn">
                  ✓ Переход успешно применён ко всем слайдам презентации!
                </div>
              )}
            </div>
          )}

          {activeTab === 'elements' && (
            <div className="space-y-4">
              <div className="p-4 rounded-2xl bg-slate-950/60 border border-slate-800 space-y-3">
                <h4 className="text-xs font-bold text-slate-300 uppercase tracking-wider flex items-center gap-2">
                  <Layers className="w-4 h-4 text-indigo-400" />
                  Хореография объектов слайда
                </h4>

                <div className="space-y-3 text-xs">
                  {/* Title row */}
                  <div className="flex items-center justify-between p-3 rounded-xl bg-slate-900 border border-slate-800">
                    <div>
                      <span className="font-extrabold text-white">Заголовок слайда</span>
                      <p className="text-[10px] text-slate-400">Плавное восхождение с лёгким смещением (Fade Up)</p>
                    </div>
                    <span className="px-2.5 py-1 rounded-lg bg-indigo-600/20 text-indigo-300 font-mono text-[11px] font-bold border border-indigo-500/30">
                      Fade In • 0.4s
                    </span>
                  </div>

                  {/* Image row */}
                  <div className="flex items-center justify-between p-3 rounded-xl bg-slate-900 border border-slate-800">
                    <div>
                      <span className="font-extrabold text-white">Иллюстрация / Фотография</span>
                      <p className="text-[10px] text-slate-400">
                        {enableMorphSharedImage ? 'Shared-Element Morph интерполяция положения' : 'Оптический масштаб (Zoom In)'}
                      </p>
                    </div>
                    <span className="px-2.5 py-1 rounded-lg bg-amber-500/20 text-amber-300 font-mono text-[11px] font-bold border border-amber-500/30">
                      {enableMorphSharedImage ? 'Morph Layout • 0.6s' : 'Zoom In • 0.5s'}
                    </span>
                  </div>

                  {/* Bullets row */}
                  <div className="flex items-center justify-between p-3 rounded-xl bg-slate-900 border border-slate-800">
                    <div>
                      <span className="font-extrabold text-white">Тезисы и ключевые пункты</span>
                      <p className="text-[10px] text-slate-400">Каскадное пошаговое появление (Stagger 0.15s)</p>
                    </div>
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={cascadeBullets}
                        onChange={(e) => setCascadeBullets(e.target.checked)}
                        className="w-4 h-4 rounded accent-indigo-600 cursor-pointer"
                      />
                      <span className="text-[11px] text-slate-300 font-bold">Каскад ВКЛ</span>
                    </label>
                  </div>

                  {/* Highlight Fact row */}
                  <div className="flex items-center justify-between p-3 rounded-xl bg-slate-900 border border-slate-800">
                    <div>
                      <span className="font-extrabold text-white">Ключевой факт / Метрика</span>
                      <p className="text-[10px] text-slate-400">Пульсирующий световой акцент с задержкой 0.4с</p>
                    </div>
                    <span className="px-2.5 py-1 rounded-lg bg-emerald-500/20 text-emerald-300 font-mono text-[11px] font-bold border border-emerald-500/30">
                      Accent Pulse • 0.4s
                    </span>
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'director' && (
            <div className="space-y-4">
              <div className="p-5 rounded-2xl bg-gradient-to-br from-indigo-950/60 to-slate-950 border border-indigo-500/30 space-y-4">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-2xl bg-indigo-600/20 border border-indigo-500/40 flex items-center justify-center text-indigo-400">
                    <Wand2 className="w-5 h-5 text-indigo-300" />
                  </div>
                  <div>
                    <h4 className="text-sm font-black text-white">Режиссерская цель движения (Motion Intent)</h4>
                    <p className="text-[11px] text-slate-400">Искусственный интеллект автоматически определяет темп и акценты слайда</p>
                  </div>
                </div>

                <div className="p-3.5 rounded-xl bg-slate-900/90 border border-slate-800 text-xs text-indigo-200 font-medium leading-relaxed">
                  «{slide.motionIntent || 'Плавная подача с фокусом на развитии мысли через непрерывную визуальную связку'}»
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-2">
                  {[
                    { id: 'cinematic', label: 'Кинематографичный', desc: 'Глубокие наплывы и Morph' },
                    { id: 'dynamic', label: 'Динамичный', desc: 'Энергичные сдвиги' },
                    { id: 'minimal', label: 'Минималистичный', desc: 'Только тонкий Fade' },
                    { id: 'academic', label: 'Академический', desc: 'Строгость без шума' },
                  ].map((p) => (
                    <div key={p.id} className="p-2.5 rounded-xl bg-slate-900 border border-slate-800 text-left">
                      <span className="text-[11px] font-bold text-white block mb-0.5">{p.label}</span>
                      <span className="text-[9px] text-slate-400">{p.desc}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-4 px-6 border-t border-slate-800 bg-slate-950/70 flex flex-wrap items-center justify-between gap-3 text-xs">
          <button
            type="button"
            onClick={handlePreview}
            className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-750 text-white font-bold flex items-center gap-2 cursor-pointer transition-colors shadow-sm"
          >
            <Play className="w-4 h-4 text-amber-400 fill-amber-400" />
            <span>Воспроизвести анимацию</span>
          </button>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl bg-slate-850 hover:bg-slate-800 text-slate-300 hover:text-white font-bold transition-colors cursor-pointer"
            >
              Отмена
            </button>
            <button
              type="button"
              onClick={handleSave}
              className="px-5 py-2 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-500 hover:to-violet-500 text-white font-bold transition-all shadow-lg shadow-indigo-600/30 cursor-pointer"
            >
              Сохранить параметры
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
