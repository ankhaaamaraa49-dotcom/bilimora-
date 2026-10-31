export interface PlatformFeature {
  number: string;
  title: string;
  description: string;
  iconName: string;
  badge?: string;
}

export const PLATFORM_FEATURES: PlatformFeature[] = [
  {
    number: '01',
    title: 'Уроки',
    description: 'Каждый урок: подробное объяснение, иллюстрации, наглядные примеры, формулы, практика и интерактивный мини-тест.',
    iconName: 'GraduationCap',
    badge: '2 280 уроков'
  },
  {
    number: '02',
    title: 'Поиск',
    description: 'Мгновенный доступ к урокам, статьям, формулам, учёным и научным определениям по всей базе данных.',
    iconName: 'Search',
    badge: 'Мгновенно'
  },
  {
    number: '03',
    title: 'ИИ-учитель',
    description: 'Объяснит тему простыми словами, проверит решение, найдет ошибку в коде или расчетах, составит тест и напишет конспект.',
    iconName: 'Sparkles',
    badge: 'Нейросеть v2.6 Pro'
  },
  {
    number: '04',
    title: 'Решение через камеру',
    description: 'Сфотографируй или загрузи задачу — ИИ распознает условие и разложит ход решения шаг за шагом.',
    iconName: 'Camera',
    badge: 'AI Vision'
  },
  {
    number: '05',
    title: 'Тесты',
    description: 'Система оценивает результаты, детально подсвечивает ошибки, показывает процент усвоения и темы для повторения.',
    iconName: 'CheckCircle2',
    badge: 'Адаптивно'
  },
  {
    number: '06',
    title: 'Персональное обучение',
    description: 'Анализирует динамику и слабые места, формируя индивидуальный план занятий под вашу цель и темп.',
    iconName: 'UserCheck',
    badge: 'Индивидуально'
  },
  {
    number: '07',
    title: 'Прогресс',
    description: 'Отслеживай динамику обучения с наглядными графиками, счетчиками изученных тем, сериями дней и статистикой.',
    iconName: 'TrendingUp',
    badge: 'Аналитика'
  },
  {
    number: '08',
    title: 'Конспекты и рефераты',
    description: 'ИИ пишет конспекты, рефераты, презентации со слайдами и структурированные шпаргалки по любой теме.',
    iconName: 'FileText',
    badge: 'Генератор'
  },
  {
    number: '09',
    title: 'Бесплатно',
    description: 'Все базовые функции платформы бесплатны. Никаких скрытых платежей, подписок и ограничений по времени.',
    iconName: 'Gift',
    badge: '100% Free'
  },
  {
    number: '10',
    title: 'Иностранные языки',
    description: 'Интерактивные уроки грамматики, правильное произношение и ИИ-собеседник на 5 мировых языках.',
    iconName: 'Languages',
    badge: '5 языков'
  },
  {
    number: '11',
    title: 'Любое устройство',
    description: 'Работает на телефоне, планшете и компьютере прямо в браузере без необходимости установки приложений.',
    iconName: 'Smartphone',
    badge: 'Web App'
  }
];
