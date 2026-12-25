import React, { useState } from 'react';
import { 
  Sparkles, X, Play, Wand2, Check, Layers, 
  ArrowRight, ArrowLeft, ArrowUp, ArrowDown, Clock, 
  Zap, Copy, Film
} from 'lucide-react';
import type { 
  SlideTransitionType, 
  TransitionDirection, 
  SlideTransitionConfig, 
  PresentationSlide
} from '../../types.ts';

import { useLanguage } from '../../i18n/LanguageContext.tsx';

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
  const { tr } = useLanguage();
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

  const transitionPresets: {
    id: SlideTransitionType;
    name: string;
    icon: string;
    desc: string;
    hasDirection?: boolean;
    isPro?: boolean;
  }[] = [
    { id: 'morph', name: 'Morph / Transform', icon: '✨', desc: tr('Бесшовная интерполяция положения, масштаба и геометрии общих объектов между слайдами', 'Слайдуудын хоорондох нийтлэг объектын байрлал, хэмжээг тасралтгүй шилжүүлнэ', 'Seamless interpolation of shared object position and scale across slides'), isPro: true },
    { id: 'fade', name: tr('Fade (Растворение)', 'Fade (Уусах)', 'Fade (Cross Dissolve)'), icon: '🌫️', desc: tr('Элегантное мягкое растворение одного слайда в другой без скачков', 'Нэг слайд нөгөөд зөөлөн, огцом өөрчлөлтгүй уусаж шилжих', 'Smooth cross-dissolve between slides without jarring cuts') },
    { id: 'push', name: tr('Push (Сдвиг)', 'Push (Түлхэлт)', 'Push (Slide)'), icon: '➡️', desc: tr('Новый слайд динамично сдвигает предыдущий в выбранном направлении', 'Шинэ слайд өмнөхөө сонгосон чиглэлд динамикаар түлхэн гаргана', 'Incoming slide pushes the previous slide in the selected direction'), hasDirection: true },
    { id: 'wipe', name: tr('Wipe (Шторка / Протирка)', 'Wipe (Арчих)', 'Wipe (Sweep)'), icon: '🪄', desc: tr('Последовательное открывающее сканирование поверхности слайда', 'Слайдын гадаргууг дараалан нээх шүүрдэлт', 'Directional progressive reveal across the slide'), hasDirection: true },
    { id: 'split', name: tr('Split (Створки)', 'Split (Хавтас)', 'Split (Curtain)'), icon: '🪟', desc: tr('Разделение слайда из центра подобно раскрывающимся театральным створкам', 'Төвөөс хоёр тийш театрын хөшиг мэт нээгдэнэ', 'Opens outward from the center like stage curtains') },
    { id: 'zoom', name: tr('Zoom (Приближение)', 'Zoom (Томруулах)', 'Zoom (Push-In)'), icon: '🔍', desc: tr('Кинематографический оптический наезд камеры из глубины кадра', 'Дүрсний гүнээс оптик камер ойртох кино эффект', 'Cinematic optical zoom from frame depth') },
    { id: 'reveal', name: tr('Reveal (Проявление)', 'Reveal (Тодрох)', 'Reveal (Emerge)'), icon: '🌅', desc: tr('Постепенное проявление контента с объемным световым градиентом', 'Гэрлийн градиентаар контент аажмаар тодорч гарах', 'Gradual lift and emergence with subtle depth motion') },
    { id: 'cover', name: tr('Cover (Наложение)', 'Cover (Бүрхэх)', 'Cover (Overlay)'), icon: '📑', desc: tr('Слайд ложится поверх предыдущего плотным листом', 'Шинэ слайд өмнөх слайд дээр хуудас мэт давхарлан бууна', 'Next slide glides cleanly on top of the previous card'), hasDirection: true },
    { id: 'uncover', name: tr('Uncover (Снятие слоя)', 'Uncover (Хуулах)', 'Uncover (Peel Off)'), icon: '📤', desc: tr('Предыдущий слайд плавно сдвигается, обнажая следующий', 'Өмнөх слайд гулсан зайлж дараагийнх нь ил гарна', 'Current slide glides out to reveal the next underneath'), hasDirection: true },
    { id: 'none', name: tr('Без перехода (Static)', 'Шилжилтгүй (Static)', 'Static (No Transition)'), icon: '⏹️', desc: tr('Мгновенное переключение слайдов без анимации', 'Анимацгүйгээр шууд слайд солих', 'Instant cut between slides with zero motion') },
  ];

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
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/45 backdrop-blur-sm animate-fadeIn">
      <div
        className="w-full max-w-4xl max-h-[92vh] flex flex-col rounded-3xl bg-white border border-slate-200 shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="p-6 border-b border-slate-200 flex items-center justify-between bg-white">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-blue-50 border border-blue-200 flex items-center justify-center">
              <Film className="w-5 h-5 text-blue-600" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-lg font-black text-slate-900">
                  {tr('Студия Анимаций & Morph Pro', 'Анимацийн Студи & Morph Pro', 'Animation & Morph Pro Studio')}
                </h3>
                <span className="text-[10px] uppercase font-extrabold px-2 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200">
                  {tr(`Слайд ${slideIndex + 1} из ${totalSlides}`, `Слайд ${slideIndex + 1} / ${totalSlides}`, `Slide ${slideIndex + 1} of ${totalSlides}`)}
                </span>
              </div>
              <p className="text-xs text-slate-500">
                {tr('Кинематографические переходы, PowerPoint Morph и хореография объектов', 'Кино шилжилт, PowerPoint Morph ба объектын хөдөлгөөний найруулга', 'Cinematic transitions, PowerPoint Morph, and element choreography')}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {/* Global Toggle */}
            <button
              onClick={() => onToggleGlobalAnimations(!globalAnimationsEnabled)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all border flex items-center gap-1.5 cursor-pointer ${
                globalAnimationsEnabled
                  ? 'bg-emerald-50 text-emerald-700 border-emerald-300 hover:bg-emerald-100'
                  : 'bg-slate-100 text-slate-600 border-slate-200 hover:text-slate-900'
              }`}
              title={tr('Включить или выключить воспроизведение всех анимаций', 'Бүх анимацийг асаах эсвэл унтраах', 'Toggle all slide animations')}
            >
              <Zap className="w-3.5 h-3.5" />
              <span>{globalAnimationsEnabled ? tr('Анимации: ВКЛ', 'Анимаци: АСААЛТТАЙ', 'Animations: ON') : tr('Анимации: ВЫКЛ', 'Анимаци: УНТРААЛТТАЙ', 'Animations: OFF')}</span>
            </button>

            <button
              onClick={onClose}
              className="w-9 h-9 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-500 hover:text-slate-900 flex items-center justify-center transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Tab Navigation */}
        <div className="px-6 pt-4 pb-2 border-b border-slate-200 flex items-center gap-2 bg-slate-50 text-xs">
          <button
            onClick={() => setActiveTab('transitions')}
            className={`px-4 py-2 rounded-xl font-bold transition-all flex items-center gap-2 cursor-pointer ${
              activeTab === 'transitions'
                ? 'bg-blue-600 text-white shadow-xs'
                : 'text-slate-600 hover:text-slate-900 hover:bg-white'
            }`}
          >
            <span>{tr('✨ Переход слайда', '✨ Слайдын шилжилт', '✨ Slide Transition')}</span>
          </button>
          <button
            onClick={() => setActiveTab('elements')}
            className={`px-4 py-2 rounded-xl font-bold transition-all flex items-center gap-2 cursor-pointer ${
              activeTab === 'elements'
                ? 'bg-blue-600 text-white shadow-xs'
                : 'text-slate-600 hover:text-slate-900 hover:bg-white'
            }`}
          >
            <span>{tr('🎭 Анимация элементов', '🎭 Элементийн анимаци', '🎭 Element Choreography')}</span>
          </button>
          <button
            onClick={() => setActiveTab('director')}
            className={`px-4 py-2 rounded-xl font-bold transition-all flex items-center gap-2 cursor-pointer ${
              activeTab === 'director'
                ? 'bg-blue-600 text-white shadow-xs'
                : 'text-slate-600 hover:text-slate-900 hover:bg-white'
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
                <label className="text-xs font-bold uppercase tracking-wider text-blue-700 flex items-center justify-between">
                  <span>{tr('Выберите кинематографический эффект перекрёстного перехода', 'Шилжилтийн кино эффектийг сонгоно уу', 'Choose a cinematic transition effect')}</span>
                  <span className="text-[11px] text-slate-500 font-normal">
                    {tr('Текущий:', 'Одоогийн:', 'Current:')} <strong className="text-slate-900">{selectedType.toUpperCase()}</strong>
                  </span>
                </label>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  {transitionPresets.map((t) => {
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
                            ? 'bg-blue-50 border-blue-600 shadow-xs ring-2 ring-blue-500/20'
                            : 'bg-slate-50 border-slate-200 hover:border-slate-300 hover:bg-white'
                        }`}
                      >
                        <div className="flex items-center justify-between mb-2">
                          <span className="text-xl">{t.icon}</span>
                          {t.isPro && (
                            <span className="text-[9px] font-extrabold px-1.5 py-0.5 rounded bg-amber-50 text-amber-800 border border-amber-200">
                              PowerPoint Morph
                            </span>
                          )}
                          {isSelected && <Check className="w-4 h-4 text-blue-600" />}
                        </div>
                        <div>
                          <h4 className="text-xs font-black text-slate-900 mb-1 flex items-center gap-1.5">
                            {t.name}
                          </h4>
                          <p className="text-[10px] text-slate-500 line-clamp-2 leading-relaxed">
                            {t.desc}
                          </p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Transition Settings: Duration & Direction */}
              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {/* Duration Slider */}
                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-bold text-slate-700 flex items-center gap-1.5">
                        <Clock className="w-3.5 h-3.5 text-blue-600" />
                        {tr('Продолжительность перехода', 'Шилжилтийн хугацаа', 'Transition Duration')}
                      </span>
                      <span className="font-mono text-blue-700 font-bold">{duration.toFixed(1)} {tr('сек', 'сек', 's')}</span>
                    </div>
                    <input
                      type="range"
                      min={0.3}
                      max={2.5}
                      step={0.1}
                      value={duration}
                      onChange={(e) => setDuration(Number(e.target.value))}
                      className="w-full accent-blue-600 cursor-pointer"
                    />
                    <div className="flex justify-between text-[10px] text-slate-500 font-mono">
                      <span>{tr('0.3с (Быстро)', '0.3с (Хурдан)', '0.3s (Fast)')}</span>
                      <span>{tr('1.0с (Кино)', '1.0с (Кино)', '1.0s (Cinema)')}</span>
                      <span>{tr('2.5с (Медленно)', '2.5с (Удаан)', '2.5s (Slow)')}</span>
                    </div>
                  </div>

                  {/* Direction Selector */}
                  {['push', 'wipe', 'cover', 'uncover'].includes(selectedType) && (
                    <div className="space-y-2">
                      <label className="block text-xs font-bold text-slate-700">
                        {tr('Направление анимации', 'Хөдөлгөөний чиглэл', 'Motion Direction')}
                      </label>
                      <div className="grid grid-cols-4 gap-2">
                        {[
                          { id: 'left' as const, label: tr('Слева', 'Зүүнээс', 'Left'), icon: ArrowLeft },
                          { id: 'right' as const, label: tr('Справа', 'Баруунаас', 'Right'), icon: ArrowRight },
                          { id: 'top' as const, label: tr('Сверху', 'Дээрээс', 'Top'), icon: ArrowUp },
                          { id: 'bottom' as const, label: tr('Снизу', 'Доороос', 'Bottom'), icon: ArrowDown },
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
                                  ? 'bg-blue-600 text-white border-blue-600'
                                  : 'bg-white text-slate-600 border-slate-200 hover:text-slate-900'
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
                <div className="pt-2 border-t border-slate-200">
                  <label className="flex items-start gap-3 p-3 rounded-xl bg-white hover:bg-slate-50 cursor-pointer transition-colors border border-slate-200">
                    <input
                      type="checkbox"
                      checked={enableMorphSharedImage}
                      onChange={(e) => setEnableMorphSharedImage(e.target.checked)}
                      className="mt-0.5 w-4 h-4 rounded accent-blue-600 cursor-pointer"
                    />
                    <div className="space-y-0.5 text-xs">
                      <span className="font-extrabold text-slate-900 flex items-center gap-1.5">
                        <Sparkles className="w-3.5 h-3.5 text-amber-500" />
                        {tr('Связать главное изображение через Morph (Shared Element)', 'Үндсэн зургийг Morph-оор холбох (Shared Element)', 'Link Hero Image via Shared-Element Morph')}
                      </span>
                      <p className="text-[11px] text-slate-500 leading-relaxed">
                        {tr('Изображение на этом слайде плавно интерполирует своё положение и размер из предыдущего слайда без мерцания и исчезновения.', 'Энэ слайдын зураг өмнөх слайдаас байрлал болон хэмжээгээ анивчихгүйгээр жигд шилжүүлнэ.', 'Smoothly interpolates image position and size from the previous slide without flicker.')}
                      </p>
                    </div>
                  </label>
                </div>
              </div>

              {/* Batch Actions */}
              <div className="flex flex-wrap items-center justify-between gap-2 p-3 rounded-2xl bg-blue-50/70 border border-blue-200 text-xs">
                <span className="text-blue-800 font-medium flex items-center gap-1.5">
                  <Copy className="w-3.5 h-3.5" />
                  {tr('Применить эффект', 'Эффектийг хэрэглэх:', 'Apply effect')} <strong className="text-slate-900">{selectedType.toUpperCase()} ({duration}s)</strong> {tr('ко всей презентации:', 'бүх слайдад:', 'to entire presentation:')}
                </span>
                <button
                  type="button"
                  onClick={handleApplyAll}
                  className="px-3 py-1.5 rounded-xl bg-white hover:bg-blue-50 text-blue-700 font-bold border border-blue-300 transition-colors cursor-pointer"
                >
                  {tr(`Применить ко всем ${totalSlides} слайдам`, `Бүх ${totalSlides} слайдад хэрэглэх`, `Apply to all ${totalSlides} slides`)}
                </button>
              </div>

              {appliedToAllNotification && (
                <div className="p-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold text-center animate-fadeIn">
                  {tr('✓ Переход успешно применён ко всем слайдам презентации!', '✓ Шилжилтийг бүх слайдад амжилттай хэрэглэлээ!', '✓ Transition applied to all presentation slides!')}
                </div>
              )}
            </div>
          )}

          {activeTab === 'elements' && (
            <div className="space-y-4">
              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-3">
                <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wider flex items-center gap-2">
                  <Layers className="w-4 h-4 text-blue-600" />
                  {tr('Хореография объектов слайда', 'Слайдын объектын хөдөлгөөний дараалал', 'Slide Object Choreography')}
                </h4>

                <div className="space-y-3 text-xs">
                  {/* Title row */}
                  <div className="flex items-center justify-between p-3 rounded-xl bg-white border border-slate-200">
                    <div>
                      <span className="font-extrabold text-slate-900">{tr('Заголовок слайда', 'Слайдын гарчиг', 'Slide Title')}</span>
                      <p className="text-[10px] text-slate-500">{tr('Плавное восхождение с лёгким смещением (Fade Up)', 'Хөнгөн дээшлэлттэй жигд гарч ирэлт (Fade Up)', 'Smooth upward glide with fade (Fade Up)')}</p>
                    </div>
                    <span className="px-2.5 py-1 rounded-lg bg-blue-50 text-blue-700 font-mono text-[11px] font-bold border border-blue-200">
                      Fade In • 0.4s
                    </span>
                  </div>

                  {/* Image row */}
                  <div className="flex items-center justify-between p-3 rounded-xl bg-white border border-slate-200">
                    <div>
                      <span className="font-extrabold text-slate-900">{tr('Иллюстрация / Фотография', 'Зураг / Иллюстраци', 'Illustration / Photograph')}</span>
                      <p className="text-[10px] text-slate-500">
                        {enableMorphSharedImage ? tr('Shared-Element Morph интерполяция положения', 'Shared-Element Morph байрлал шилжилт', 'Shared-Element Morph position interpolation') : tr('Оптический масштаб (Zoom In)', 'Оптик томруулалт (Zoom In)', 'Optical scale-in (Zoom In)')}
                      </p>
                    </div>
                    <span className="px-2.5 py-1 rounded-lg bg-amber-50 text-amber-800 font-mono text-[11px] font-bold border border-amber-200">
                      {enableMorphSharedImage ? 'Morph Layout • 0.6s' : 'Zoom In • 0.5s'}
                    </span>
                  </div>

                  {/* Bullets row */}
                  <div className="flex items-center justify-between p-3 rounded-xl bg-white border border-slate-200">
                    <div>
                      <span className="font-extrabold text-slate-900">{tr('Тезисы и ключевые пункты', 'Гол санаа ба цэгүүд', 'Key Bullet Points')}</span>
                      <p className="text-[10px] text-slate-500">{tr('Каскадное пошаговое появление (Stagger 0.15s)', 'Шат дараалсан гарч ирэлт (Stagger 0.15s)', 'Staggered sequential reveal (0.15s)')}</p>
                    </div>
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={cascadeBullets}
                        onChange={(e) => setCascadeBullets(e.target.checked)}
                        className="w-4 h-4 rounded accent-blue-600 cursor-pointer"
                      />
                      <span className="text-[11px] text-slate-800 font-bold">{tr('Каскад ВКЛ', 'Шатлал АСААЛТТАЙ', 'Stagger ON')}</span>
                    </label>
                  </div>

                  {/* Highlight Fact row */}
                  <div className="flex items-center justify-between p-3 rounded-xl bg-white border border-slate-200">
                    <div>
                      <span className="font-extrabold text-slate-900">{tr('Ключевой факт / Метрика', 'Гол баримт / Үзүүлэлт', 'Key Fact / Metric')}</span>
                      <p className="text-[10px] text-slate-500">{tr('Пульсирующий световой акцент с задержкой 0.4с', '0.4с сааталтай гэрлэн өргөлт', 'Subtle accent reveal with 0.4s delay')}</p>
                    </div>
                    <span className="px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-800 font-mono text-[11px] font-bold border border-emerald-200">
                      Accent Pulse • 0.4s
                    </span>
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'director' && (
            <div className="space-y-4">
              <div className="p-5 rounded-2xl bg-slate-50 border border-slate-200 space-y-4">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-2xl bg-blue-50 border border-blue-200 flex items-center justify-center">
                    <Wand2 className="w-5 h-5 text-blue-600" />
                  </div>
                  <div>
                    <h4 className="text-sm font-black text-slate-900">{tr('Режиссерская цель движения (Motion Intent)', 'Хөдөлгөөний найруулгын зорилго (Motion Intent)', 'Director Motion Intent')}</h4>
                    <p className="text-[11px] text-slate-500">{tr('Искусственный интеллект автоматически определяет темп и акценты слайда', 'Хиймэл оюун слайдын хэмнэл ба өргөлтийг автоматаар тохируулна', 'AI automatically paces transition rhythm and emphasis per slide')}</p>
                  </div>
                </div>

                <div className="p-3.5 rounded-xl bg-white border border-slate-200 text-xs text-blue-800 font-medium leading-relaxed">
                  «{slide.motionIntent || tr('Плавная подача с фокусом на развитии мысли через непрерывную визуальную связку', 'Үзэл санааны хөгжлийг тасралтгүй дүрсний холбоосоор илэрхийлэх жигд хэмнэл', 'Smooth pacing focused on developing ideas through visual continuity')}»
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-2">
                  {[
                    { id: 'cinematic', label: tr('Кинематографичный', 'Кинематограф', 'Cinematic'), desc: tr('Глубокие наплывы и Morph', 'Гүн уусах ба Morph', 'Deep glides and Morph') },
                    { id: 'dynamic', label: tr('Динамичный', 'Динамик', 'Dynamic'), desc: tr('Энергичные сдвиги', 'Эрч хүчтэй шилжилт', 'Energetic cuts') },
                    { id: 'minimal', label: tr('Минималистичный', 'Минималист', 'Minimal'), desc: tr('Только тонкий Fade', 'Зөвхөн зөөлөн Fade', 'Subtle Fade only') },
                    { id: 'academic', label: tr('Академический', 'Академик', 'Academic'), desc: tr('Строгость без шума', 'Илүүц чимэггүй цэгцтэй', 'Clean & focused') },
                  ].map((p) => (
                    <div key={p.id} className="p-2.5 rounded-xl bg-white border border-slate-200 text-left">
                      <span className="text-[11px] font-bold text-slate-900 block mb-0.5">{p.label}</span>
                      <span className="text-[9px] text-slate-500">{p.desc}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-4 px-6 border-t border-slate-200 bg-slate-50 flex flex-wrap items-center justify-between gap-3 text-xs">
          <button
            type="button"
            onClick={handlePreview}
            className="px-4 py-2 rounded-xl bg-white hover:bg-slate-100 text-slate-900 border border-slate-200 font-bold flex items-center gap-2 cursor-pointer transition-colors shadow-xs"
          >
            <Play className="w-4 h-4 text-amber-500 fill-amber-500" />
            <span>{tr('Воспроизвести анимацию', 'Анимаци тоглуулах', 'Preview Animation')}</span>
          </button>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold transition-colors cursor-pointer"
            >
              {tr('Отмена', 'Цуцлах', 'Cancel')}
            </button>
            <button
              type="button"
              onClick={handleSave}
              className="px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold transition-all shadow-xs cursor-pointer"
            >
              {tr('Сохранить параметры', 'Тохиргоог хадгалах', 'Save Settings')}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
