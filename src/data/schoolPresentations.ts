import type { Language } from '../i18n/translations.ts';

export interface SchoolPresentationTopic {
  id: string;
  title: string;
  subject: string;
  grade: string;
  description: string;
  prompt: string;
  goal: string;
  audience: string;
  slidesCount: number;
}

export const SCHOOL_PRESENTATION_TOPICS: SchoolPresentationTopic[] = [
  {
    id: 'solar-system',
    title: 'Путешествие по Солнечной Системе',
    subject: 'Астрономия / Физика',
    grade: '7-9 классы',
    description: 'Увлекательная презентация с фактами о планетах, орбитах, спутниках и космических миссиях.',
    prompt: 'Исследование планет Солнечной системы, их атмосферы, гравитации и спутников. Сравнение газовых гигантов и планет земной группы.',
    goal: 'Познакомить учащихся с устройством солнечной системы и последними открытиями астрономии',
    audience: 'Школьники 7-9 классов и преподаватели',
    slidesCount: 6,
  },
  {
    id: 'eco-world',
    title: 'Экология нашего региона: Защита природы',
    subject: 'Биология / Окружающий мир',
    grade: '5-8 классы',
    description: 'Важный проект о сохранении лесов, водоемов, раздельном сборе мусора и редких животных.',
    prompt: 'Экологические проблемы современных городов и регионов, методы утилизации отходов, возобновляемые источники энергии и роль каждого человека.',
    goal: 'Повысить экологическую грамотность школьников и предложить практические шаги по защите природы',
    audience: 'Ученики средней школы и экологические кружки',
    slidesCount: 6,
  },
  {
    id: 'ai-history',
    title: 'История Искусственного Интеллекта',
    subject: 'Информатика / Технологии',
    grade: '8-11 классы',
    description: 'От первых нейросетей Тьюринга до современных мультимодальных генераторов и будущих роботов.',
    prompt: 'Эволюция искусственного интеллекта от теста Тьюринга и перцептрона до больших языковых моделей и генеративного дизайна.',
    goal: 'Объяснить принципы работы ИИ, его историю и влияние на будущие профессии',
    audience: 'Старшеклассники и любители технологий',
    slidesCount: 6,
  },
  {
    id: 'great-discoveries',
    title: 'Великие географические открытия',
    subject: 'История / География',
    grade: '6-8 классы',
    description: 'Экспедиции Колумба, Магеллана, Васко да Гамы и открытие новых торговых путей.',
    prompt: 'Эпоха великих географических открытий: маршруты мореплавателей, карты мира, новые культуры и экономическое влияние на цивилизацию.',
    goal: 'Изучить ключевые исторические экспедиции и их значение для современной географии',
    audience: 'Школьники и преподаватели истории',
    slidesCount: 6,
  },
  {
    id: 'periodic-table',
    title: 'Таблица Менделеева: Тайны элементов',
    subject: 'Химия',
    grade: '8-10 классы',
    description: 'Как создавалась периодическая система, свойства металлов, неметаллов и редких земель.',
    prompt: 'Периодический закон Д.И. Менделеева, структура таблицы, свойства химических элементов и их применение в промышленности и медицине.',
    goal: 'Наглядно показать красоту и закономерности химии через структуру таблицы Менделеева',
    audience: 'Ученики химических классов',
    slidesCount: 6,
  },
  {
    id: 'literature-classics',
    title: 'Золотой век русской литературы',
    subject: 'Литература',
    grade: '9-11 классы',
    description: 'Творчество Пушкина, Лермонтова, Гоголя, Толстого и Достоевского.',
    prompt: 'Анализ ключевых произведений русской классической литературы XIX века, темы чести, совести, любви и поиска смысла жизни.',
    goal: 'Раскрыть глубину и актуальность классических литературных произведений для современных подростков',
    audience: 'Старшеклассники и филологи',
    slidesCount: 6,
  },
];

type SchoolTopicLocalizedFields = Omit<SchoolPresentationTopic, 'id' | 'slidesCount'>;

const SCHOOL_PRESENTATION_LOCALES: Record<string, Record<'mn' | 'en', SchoolTopicLocalizedFields>> = {
  'solar-system': {
    mn: {
      title: 'Нарны аймаг дахь аялал',
      subject: 'Одон орон / Физик',
      grade: '7–9-р анги',
      description: 'Гараг эрхэс, тойрог зам, дагуулууд болон сансрын нислэгийн сонирхолтой танилцуулга.',
      prompt: 'Нарны аймгийн гарагууд, тэдгээрийн агаар мандал, таталцал ба дагуулуудын судалгаа. Хийн аварга гарагууд болон дэлхий төрлийн гарагуудын харьцуулалт.',
      goal: 'Сурагчдад нарны аймгийн бүтэц болон одон орны сүүлийн үеийн нээлтүүдийг танилцуулах',
      audience: '7–9-р ангийн сурагчид болон багш нар',
    },
    en: {
      title: 'Journey Through the Solar System',
      subject: 'Astronomy / Physics',
      grade: 'Grades 7–9',
      description: 'An engaging deck with facts about planets, orbits, moons, and space missions.',
      prompt: 'Exploration of Solar System planets, their atmospheres, gravity, and moons. Comparison of gas giants and terrestrial planets.',
      goal: 'Introduce students to Solar System structure and recent astronomical discoveries',
      audience: 'Grades 7–9 students and teachers',
    },
  },
  'eco-world': {
    mn: {
      title: 'Манай бүс нутгийн экологи: Байгаль хамгаалал',
      subject: 'Биологи / Хүрээлэн буй орчин',
      grade: '5–8-р анги',
      description: 'Ой мод, усны нөөцийг хамгаалах, хог хаягдлыг ангилах ба ховор амьтдыг хамгаалах төсөл.',
      prompt: 'Орчин үеийн хот, бүс нутгийн экологийн асуудлууд, хог хаягдал боловсруулах арга, сэргээгдэх эрчим хүч ба хүн бүрийн оролцоо.',
      goal: 'Сурагчдын экологийн мэдлэгийг дээшлүүлж, байгаль хамгаалах бодит алхмуудыг санал болгох',
      audience: 'Дунд ангийн сурагчид ба эко клубууд',
    },
    en: {
      title: 'Regional Ecology: Protecting Nature',
      subject: 'Biology / Environmental Science',
      grade: 'Grades 5–8',
      description: 'A vital project on forest conservation, water protection, recycling, and endangered species.',
      prompt: 'Ecological challenges in modern cities and regions, waste recycling methods, renewable energy sources, and individual responsibility.',
      goal: 'Raise students’ environmental literacy and propose practical conservation steps',
      audience: 'Middle school students and eco-clubs',
    },
  },
  'ai-history': {
    mn: {
      title: 'Хиймэл оюун ухааны түүх',
      subject: 'Мэдээлэл зүй / Технологи',
      grade: '8–11-р анги',
      description: 'Тьюрингийн анхны сүлжээнээс орчин үеийн олон хэлбэрийн загвар, роботууд хүртэл.',
      prompt: 'Тьюрингийн тест, перцептроноос эхлэн том хэлний загварууд болон генератив дизайн хүртэлх хиймэл оюун ухааны хувьсал.',
      goal: 'Хиймэл оюун ухааны ажиллах зарчим, түүх болон ирээдүйн мэргэжлүүдэд үзүүлэх нөлөөг тайлбарлах',
      audience: 'Ахлах ангийн сурагчид ба технологи сонирхогчид',
    },
    en: {
      title: 'History of Artificial Intelligence',
      subject: 'Computer Science / Tech',
      grade: 'Grades 8–11',
      description: 'From Turing’s early neural networks to modern multimodal models and future robotics.',
      prompt: 'Evolution of artificial intelligence from the Turing test and perceptron to large language models and generative design.',
      goal: 'Explain AI principles, its history, and its impact on future careers',
      audience: 'High school students and tech enthusiasts',
    },
  },
  'great-discoveries': {
    mn: {
      title: 'Их газарзүйн нээлтүүд',
      subject: 'Түүх / Газарзүй',
      grade: '6–8-р анги',
      description: 'Колумб, Магеллан, Васко да Гама нарын аялал болон шинэ худалдааны замууд.',
      prompt: 'Их газарзүйн нээлтүүдийн эрин үе: далайчдын чиглэл, дэлхийн газрын зураг, шинэ соёл ба соёл иргэншилд үзүүлсэн эдийн засгийн нөлөө.',
      goal: 'Түүхэн гол экспедицүүд болон орчин үеийн газарзүйд оруулсан хувь нэмрийг судлах',
      audience: 'Сурагчид болон түүхийн багш нар',
    },
    en: {
      title: 'Age of Great Geographical Discoveries',
      subject: 'History / Geography',
      grade: 'Grades 6–8',
      description: 'Expeditions of Columbus, Magellan, Vasco da Gama, and new global trade routes.',
      prompt: 'Age of Discovery: navigator routes, world cartography, cultural exchange, and economic impact on civilization.',
      goal: 'Examine key historical expeditions and their significance for modern geography',
      audience: 'Students and history teachers',
    },
  },
  'periodic-table': {
    mn: {
      title: 'Менделеевийн үелэх систем: Элементүүдийн нууц',
      subject: 'Хими',
      grade: '8–10-р анги',
      description: 'Үелэх систем хэрхэн бүтээгдсэн, металл, металл биш ба ховор элементийн шинж чанар.',
      prompt: 'Д.И. Менделеевийн үелэх хууль, хүснэгтийн бүтэц, химийн элементүүдийн шинж чанар ба үйлдвэрлэл, анагаах ухаан дахь хэрэглээ.',
      goal: 'Үелэх хүснэгтийн бүтцээр дамжуулан химийн гоо үзэсгэлэн, зүй тогтлыг тод харуулах',
      audience: 'Химийн ангийн сурагчид',
    },
    en: {
      title: 'The Periodic Table: Secrets of the Elements',
      subject: 'Chemistry',
      grade: 'Grades 8–10',
      description: 'How the periodic law was discovered, properties of metals, nonmetals, and rare earths.',
      prompt: 'Mendeleev’s periodic law, table structure, properties of chemical elements, and industrial and medical applications.',
      goal: 'Visually demonstrate the symmetry and patterns of chemistry through the periodic table',
      audience: 'Chemistry students',
    },
  },
  'literature-classics': {
    mn: {
      title: 'Оросын сонгодог уран зохиолын алтан үе',
      subject: 'Уран зохиол',
      grade: '9–11-р анги',
      description: 'Пушкин, Лермонтов, Гоголь, Толстой ба Достоевскийн уран бүтээл.',
      prompt: 'XIX зууны Оросын сонгодог уран зохиолын гол бүтээлүүдийн задлан шинжилгээ: нэр төр, мөс чанар, хайр ба амьдралын утга учир.',
      goal: 'Орчин үеийн өсвөр үеийнхэнд сонгодог бүтээлүүдийн гүн утга, ач холбогдлыг нээх',
      audience: 'Ахлах ангийн сурагчид ба хэл шинжээчид',
    },
    en: {
      title: 'Golden Age of Russian Literature',
      subject: 'Literature',
      grade: 'Grades 9–11',
      description: 'Works of Pushkin, Lermontov, Gogol, Tolstoy, and Dostoevsky.',
      prompt: 'Analysis of 19th-century Russian literary classics exploring themes of honor, conscience, love, and the search for meaning.',
      goal: 'Reveal the depth and relevance of classic literature for modern teenagers',
      audience: 'High school students and literature learners',
    },
  },
};

export function getLocalizedSchoolTopic(
  topic: SchoolPresentationTopic,
  language: Language
): SchoolPresentationTopic {
  if (language === 'ru') return topic;
  const localized = SCHOOL_PRESENTATION_LOCALES[topic.id]?.[language];
  if (!localized) return topic;
  return {
    ...topic,
    ...localized,
  };
}
