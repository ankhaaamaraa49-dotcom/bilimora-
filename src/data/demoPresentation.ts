import type { GeneratedPresentation } from '../types.ts';

/**
 * 5-Slide Cinematic Animation & Morph Showcase Presentation
 * Explicitly demonstrating:
 * 1. Fade & Smooth Title Reveal
 * 2. Real Shared-Element Morph (planet/satellite image moves & scales from corner to center)
 * 3. Sequential Staggered Bullets Entrance
 * 4. Animated Split Transition & Metric/Diagram Highlight
 * 5. Camera Zoom Transition into Conclusions
 */
export const DEMO_ANIMATED_PRESENTATION: GeneratedPresentation = {
  title: 'Кинематографические Анимации & Morph Pro',
  topic: 'Демонстрация переходов, Morph-трансформации и анимаций',
  template: 'theme-dark',
  templateName: '🌟 Тёмный Графит (Pro Motion)',
  stylePreset: 'Современный технологический',
  engine: 'Motion Director AI Engine',
  globalAnimationsEnabled: true,
  motionDirector: {
    intent: 'Глубокая кинематографическая динамика с непрерывным визуальным повествованием через Morph',
    pace: 'cinematic',
    autoPlayInterval: 5,
  },
  slides: [
    // Slide 1: Fade & Elegant Title Reveal
    {
      slideNumber: 1,
      layout: 'hero-split',
      title: 'Эволюция Презентаций: Эпоха Morph & AI',
      subtitle: 'Кинематографические переходы и интеллектуальная хореография объектов',
      bulletPoints: [
        'Бесшовные переходы между слайдами вместо статичных кадров',
        'Shared-element интерполяция положения, масштаба и геометрии',
        'Интеллектуальный AI Motion Director для осмысленного движения',
      ],
      highlightFact: 'Плавный переход увеличивает удержание внимания аудитории на 47%',
      speakerNotes: 'Добро пожаловать в новую эру презентаций. На этом слайде применяется мягкий Fade-переход с плавным восхождением заголовка.',
      imageUrl: 'https://images.unsplash.com/photo-1451187580459-43490279c0fa?auto=format&fit=crop&w=1400&q=80',
      imageAuthor: 'NASA Earth Observatory',
      imageSource: 'Curated HD',
      imageTitle: 'Planet Earth in Space',
      imageMorphId: 'demo-planet-morph',
      transition: {
        type: 'fade',
        duration: 0.9,
        easing: 'ease-in-out',
      },
      motionIntent: 'Плавный Fade и появление фокусного визуального объекта',
    },

    // Slide 2: Real Shared-Element Morph (Same image transforms, moves to center and scales up!)
    {
      slideNumber: 2,
      layout: 'bento-grid',
      title: 'Технология Morph: Непрерывная Трансформация',
      subtitle: 'Один и тот же объект плавно меняет позицию, размер и контекст',
      bulletPoints: [
        'Изображение Земли не исчезает — оно физически перемещается в бенто-сетку',
        'Интерполяция координат X/Y, ширины, высоты и радиуса скругления в 60 FPS',
        'Отсутствие резких скачков и визуального мерцания между слайдами',
      ],
      highlightFact: 'Morph-переход сохраняет пространственный контекст восприятия зрителя',
      speakerNotes: 'Обратите внимание: изображение Земли с предыдущего слайда плавно трансформировалось в новую позицию благодаря алгоритму shared-element layoutId.',
      imageUrl: 'https://images.unsplash.com/photo-1451187580459-43490279c0fa?auto=format&fit=crop&w=1400&q=80',
      imageAuthor: 'NASA Earth Observatory',
      imageSource: 'Curated HD',
      imageTitle: 'Planet Earth in Space (Morphed)',
      imageMorphId: 'demo-planet-morph',
      transition: {
        type: 'morph',
        duration: 1.2,
        easing: 'anticipate',
      },
      motionIntent: 'Shared-Element Morph: плавное перемещение и масштабирование объекта',
    },

    // Slide 3: Sequential Bullets Entrance (Push transition)
    {
      slideNumber: 3,
      layout: 'hero-split',
      title: 'Каскадная Подача Информации',
      subtitle: 'Последовательное появление тезисов устраняет когнитивную перегрузку',
      bulletPoints: [
        'Шаг 1: Фокус на первом ключевом принципе без отвлечения на остальной текст',
        'Шаг 2: Появление аргументов и подтверждающих данных строго в тайминг спикера',
        'Шаг 3: Финальный вывод и практическое применение формируются органично',
      ],
      highlightFact: 'Каскадный показ снижает когнитивную усталость слушателей в 2.4 раза',
      speakerNotes: 'На третьем слайде слайд сдвигается эффектом Push, а тезисы появляются один за другим с настраиваемой задержкой (Stagger).',
      imageUrl: 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&w=1400&q=80',
      imageAuthor: 'SHIVA Neural Studio',
      imageSource: 'Curated HD',
      imageTitle: 'Neural Network Waves',
      imageMorphId: 'demo-neural-flow',
      transition: {
        type: 'push',
        direction: 'left',
        duration: 0.8,
        easing: 'ease-in-out',
      },
      motionIntent: 'Push-сдвиг влево и каскадное появление тезисов по очереди',
    },

    // Slide 4: Split Transition & Metric/Diagram Animation
    {
      slideNumber: 4,
      layout: 'bento-grid',
      title: 'Аналитическая Динамика и Сплит-Переход',
      subtitle: 'Разделение пространства и визуальный акцент на ключевой метрике',
      bulletPoints: [
        'Створки слайда раскрываются из центра эффектом Split / Шторка',
        'Информационные карточки всплывают синхронно с сеткой макета',
        'Ключевая цифра или метрика получает импульсный акцент',
      ],
      highlightFact: '+185% к запоминаемости числовых метрик при акцентной анимации',
      speakerNotes: 'Четвертый слайд демонстрирует Split-переход: эффект раскрытия створок из центра с динамическим всплытием аналитических карточек.',
      imageUrl: 'https://images.unsplash.com/photo-1460925895917-afdab827c52f?auto=format&fit=crop&w=1400&q=80',
      imageAuthor: 'Financial Analytics Lab',
      imageSource: 'Curated HD',
      imageTitle: 'Market Growth Metrics',
      imageMorphId: 'demo-analytics-card',
      transition: {
        type: 'split',
        duration: 0.85,
        easing: 'ease-in-out',
      },
      motionIntent: 'Split-раскрытие из центра и пульсирующий акцент на метриках',
    },

    // Slide 5: Deep Zoom Camera Transition into Conclusions
    {
      slideNumber: 5,
      layout: 'hero-split',
      title: 'Глубокий Zoom: Финал и Главный Вывод',
      subtitle: 'Приближение камеры фокусирует внимание на стратегическом итоге',
      bulletPoints: [
        'Оптический Zoom плавно масштабирует слайд из глубины пространства',
        'Полный контроль таймингов, триггеров и экспорта в PowerPoint',
        'Совместимость с экспортом PPTX и PDF с точным сохранением разметки',
      ],
      highlightFact: 'Готово к публичным выступлениям, защите стартапов и конференциям',
      speakerNotes: 'Заключительный слайд использует эффект Zoom: кинематографический наезд камеры, фиксирующий внимание на ключевом призыве к действию.',
      imageUrl: 'https://images.unsplash.com/photo-1506703719100-a0f3a48c0f86?auto=format&fit=crop&w=1400&q=80',
      imageAuthor: 'Hubble Space Telescope',
      imageSource: 'Curated HD',
      imageTitle: 'Deep Space Nebula Zoom',
      imageMorphId: 'demo-nebula-zoom',
      transition: {
        type: 'zoom',
        duration: 1.0,
        easing: 'ease-in-out',
      },
      motionIntent: 'Кинематографический Zoom-наезд камеры на итоговый слайд',
    },
  ],
};
