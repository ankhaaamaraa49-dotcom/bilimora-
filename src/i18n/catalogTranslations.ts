import type { Language } from './translations.ts';
import type { Category } from '../data/categories.ts';
import type { PlatformFeature } from '../data/features.ts';
import type { Lesson, Subject } from '../data/subjects.ts';
import type { HardProofStarter, MillenniumProblemItem } from '../data/millenniumProblems.ts';

export interface LocalizedCategoryText {
  name: string;
  articlesCount: string;
  description: string;
  popularTopics: string[];
}

export const CATEGORY_TR: Record<string, Record<'mn' | 'en', LocalizedCategoryText>> = {
  history: {
    mn: {
      name: 'Түүх',
      articlesCount: '800+ өгүүлэл',
      description: 'Эртний Месопотами, сонгодог гүрнүүдээс эхлэн их хувьсгал, даяаршлын эрин үе хүртэл.',
      popularTopics: ['Шумерын шаантаг бичиг', 'Газарзүйн их нээлтүүд', 'Аж үйлдвэрийн хувьсгал', 'Берлиний хана нурсан нь'],
    },
    en: {
      name: 'History',
      articlesCount: '800+ articles',
      description: 'From ancient Mesopotamia and classical empires to great revolutions and globalization.',
      popularTopics: ['Sumerian cuneiform', 'Age of Discovery', 'Industrial Revolution', 'Fall of the Berlin Wall'],
    },
  },
  geography: {
    mn: {
      name: 'Газар зүй',
      articlesCount: '300+ өгүүлэл',
      description: 'Плит тектоник, далайн урсгал, уур амьсгалын бүсүүд, зурагзүй ба дэлхийн экосистем.',
      popularTopics: ['Тивүүдийн шилжилт', 'Марианы хонхор', 'Эль-Ниньо', 'Дэлхийн биомууд'],
    },
    en: {
      name: 'Geography',
      articlesCount: '300+ articles',
      description: 'Plate tectonics, ocean currents, climate zones, cartography, and Earth ecosystems.',
      popularTopics: ['Continental drift', 'Mariana Trench', 'El Niño', 'Global biomes'],
    },
  },
  biology: {
    mn: {
      name: 'Биологи',
      articlesCount: '600+ өгүүлэл',
      description: 'Молекул генетик, ДНХ-ийн бүтэц, эсийн хуваагдал, физиологи ба амьд организмын хувьсал.',
      popularTopics: ['ДНХ-ийн давхар мушгиа', 'CRISPR-Cas9', 'Фотосинтез', 'Хүний геном'],
    },
    en: {
      name: 'Biology',
      articlesCount: '600+ articles',
      description: 'Molecular genetics, DNA structure, cell division, physiology, and evolution of life.',
      popularTopics: ['DNA double helix', 'CRISPR-Cas9', 'Photosynthesis', 'Human Genome'],
    },
  },
  chemistry: {
    mn: {
      name: 'Хими',
      articlesCount: '500+ өгүүлэл',
      description: 'Үелэх хууль, химийн холбоо, термохими, полимерүүд ба органик синтез.',
      popularTopics: ['Менделеевийн хүснэгт', 'Хабер–Бошийн синтез', 'Цацраг идэвхт чанар', 'Бензолын бүтэц'],
    },
    en: {
      name: 'Chemistry',
      articlesCount: '500+ articles',
      description: 'Periodic law, chemical bonding, thermochemistry, polymers, and organic synthesis.',
      popularTopics: ['Periodic table', 'Haber–Bosch process', 'Radioactivity', 'Benzene structure'],
    },
  },
  physics: {
    mn: {
      name: 'Физик',
      articlesCount: '700+ өгүүлэл',
      description: 'Харьцангуйн онол, квант физик, термодинамик, цахилгаан соронзон ба эгэл бөөмийн физик.',
      popularTopics: ['Харьцангуйн онол', 'Квант механик', 'Ньютоны хуулиуд', 'Хиггсийн бозон'],
    },
    en: {
      name: 'Physics',
      articlesCount: '700+ articles',
      description: 'Relativity, quantum physics, thermodynamics, electromagnetism, and particle physics.',
      popularTopics: ['Theory of relativity', 'Quantum mechanics', 'Newton’s laws', 'Higgs boson'],
    },
  },
  mathematics: {
    mn: {
      name: 'Математик',
      articlesCount: '900+ өгүүлэл',
      description: 'Математик анализ, тооны онол, геометр, магадлалын онол ба математик логикийн суурь.',
      popularTopics: ['Пифагорын теорем', 'Дифференциал тоолол', 'Гёделийн теорем', 'Риманы таамаглал'],
    },
    en: {
      name: 'Mathematics',
      articlesCount: '900+ articles',
      description: 'Calculus, number theory, geometry, probability theory, and foundations of mathematical logic.',
      popularTopics: ['Pythagorean theorem', 'Differential calculus', 'Gödel’s theorem', 'Riemann hypothesis'],
    },
  },
  informatics: {
    mn: {
      name: 'Мэдээлэл зүй',
      articlesCount: '400+ өгүүлэл',
      description: 'Тьюрингийн машин, фон Нейманы архитектур, мэдээллийн онол, шахалт ба шифрлэлтийн алгоритмууд.',
      popularTopics: ['Тьюрингийн машин', 'Булийн алгебр', 'Шэнноны онол', 'RSA криптограф'],
    },
    en: {
      name: 'Computer Science',
      articlesCount: '400+ articles',
      description: 'Turing machines, von Neumann architecture, information theory, compression, and cryptography.',
      popularTopics: ['Turing machine', 'Boolean algebra', 'Shannon theory', 'RSA cryptography'],
    },
  },
  literature: {
    mn: {
      name: 'Уран зохиол',
      articlesCount: '350+ өгүүлэл',
      description: 'Дэлхийн сонгодог зохиол, жүжгийн онол, яруу найргийн хэмнэл, модернизм ба утга зохиолын задлан шинжилгээ.',
      popularTopics: ['Яруу найргийн алтан үе', 'Ухамсарын урсгал', 'Эртний домог зүй', 'Домгийн бүтэц'],
    },
    en: {
      name: 'Literature',
      articlesCount: '350+ articles',
      description: 'World classics, drama theory, poetic meter, modernism, and literary text analysis.',
      popularTopics: ['Golden Age of poetry', 'Stream of consciousness', 'Classical mythology', 'Structure of myth'],
    },
  },
  languages: {
    mn: {
      name: 'Гадаад хэл',
      articlesCount: '250+ өгүүлэл',
      description: 'Хэлний язгуурууд, харьцуулсан дүрэм, авиа зүй, үгийн гарал зүй ба аялгуу судлал.',
      popularTopics: ['Индо-Европ язгуур', 'Авианы галиг', 'Цагийн дүрэм', 'Хэлц үгс'],
    },
    en: {
      name: 'Languages',
      articlesCount: '250+ articles',
      description: 'Language families, comparative grammar, phonetics, etymology, and dialectology.',
      popularTopics: ['Indo-European family', 'Phonetic transcription', 'Verb tenses', 'Idioms'],
    },
  },
  space: {
    mn: {
      name: 'Сансар огторгуй',
      articlesCount: '200+ өгүүлэл',
      description: 'Астрофизик, хар нүх, реликт цацраг, экзогариг ба Орчлон ертөнцийн тэлэлт.',
      popularTopics: ['Их тэсрэлт', 'Таталцлын долгион', 'Харанхуй матери', 'Экзогаригууд'],
    },
    en: {
      name: 'Space & Astronomy',
      articlesCount: '200+ articles',
      description: 'Astrophysics, black holes, cosmic microwave background, exoplanets, and cosmic expansion.',
      popularTopics: ['Big Bang', 'Gravitational waves', 'Dark matter', 'Exoplanets'],
    },
  },
  technologies: {
    mn: {
      name: 'Технологи',
      articlesCount: '450+ өгүүлэл',
      description: 'Теслагийн хувьсах гүйдэл, хагас дамжуулагч, GPS, хиймэл дагуулын холбоо ба сэргээгдэх эрчим хүч.',
      popularTopics: ['Хувьсах гүйдлийн сүлжээ', 'Транзистор', 'ARPANET интернэт', 'Лити-ион батерей'],
    },
    en: {
      name: 'Technology',
      articlesCount: '450+ articles',
      description: 'Tesla AC power, semiconductors, GPS, satellite links, and renewable energy systems.',
      popularTopics: ['AC power grid', 'Transistors', 'ARPANET & Internet', 'Lithium-ion batteries'],
    },
  },
  programming: {
    mn: {
      name: 'Програмчлал',
      articlesCount: '550+ өгүүлэл',
      description: 'Програмчлалын хэлнүүд, ООП, функцциональ парадигм, Git, микросервис архитектур ба нейро сүлжээ.',
      popularTopics: ['Transformer архитектур', 'C хэл ба Unix', 'World Wide Web', 'Linux ба Open Source'],
    },
    en: {
      name: 'Programming',
      articlesCount: '550+ articles',
      description: 'Programming languages, OOP, functional paradigms, Git, microservices, and neural networks.',
      popularTopics: ['Transformer architecture', 'C & Unix', 'World Wide Web', 'Linux & Open Source'],
    },
  },
};

export function getLocalizedCategory(cat: Category, lang: Language): Category {
  if (lang === 'ru') return cat;
  const tr = CATEGORY_TR[cat.id]?.[lang];
  if (!tr) return cat;
  return {
    ...cat,
    name: tr.name,
    articlesCount: tr.articlesCount,
    description: tr.description,
    popularTopics: tr.popularTopics,
  };
}

export const DISCOVERY_CAT_TR: Record<string, { mn: string; en: string }> = {
  'Все': { mn: 'Бүгд', en: 'All' },
  'Физика': { mn: 'Физик', en: 'Physics' },
  'Математика': { mn: 'Математик', en: 'Mathematics' },
  'Химия': { mn: 'Хими', en: 'Chemistry' },
  'Биология': { mn: 'Биологи', en: 'Biology' },
  'Космос': { mn: 'Сансар огторгуй', en: 'Space' },
  'Медицина': { mn: 'Анагаах ухаан', en: 'Medicine' },
  'История': { mn: 'Түүх', en: 'History' },
  'Технологии': { mn: 'Технологи', en: 'Technology' },
  'Информатика': { mn: 'Мэдээлэл зүй', en: 'Computer Science' },
  'Программирование': { mn: 'Програмчлал', en: 'Programming' },
  'Эволюция': { mn: 'Хувьсал', en: 'Evolution' },
  'Зоология': { mn: 'Амьтан судлал', en: 'Zoology' },
};

export function getDiscoveryCategoryLabel(cat: string, lang: Language): string {
  if (lang === 'ru') return cat;
  return DISCOVERY_CAT_TR[cat]?.[lang] || cat;
}

export const FEATURE_TR: Record<string, Record<'mn' | 'en', { title: string; description: string; badge?: string }>> = {
  '01': {
    mn: {
      title: 'Хичээлүүд',
      description: 'Хичээл бүрт дэлгэрэнгүй тайлбар, зураг чимэглэл, бодлогын алхам, томьёо ба интерактив сорил бий.',
      badge: '2 280 хичээл',
    },
    en: {
      title: 'Lessons',
      description: 'Each lesson combines clear theory, visual examples, formulas, worked problems, and a quick self-check quiz.',
      badge: '2,280 lessons',
    },
  },
  '02': {
    mn: {
      title: 'Шуурхай хайлт',
      description: 'Бүх сан дахь хичээл, нээлт, томьёо, эрдэмтэн болон шинжлэх ухааны тодорхойлолтод агшин зуур хүрнэ.',
      badge: 'Шуурхай',
    },
    en: {
      title: 'Instant Search',
      description: 'Immediate lookup across lessons, discoveries, formulas, scientists, and scientific definitions.',
      badge: 'Instant',
    },
  },
  '03': {
    mn: {
      title: 'Архи Хиймэл Оюун Багш',
      description: 'Хүнд сэдвийг энгийнээр ойлгуулж, бодолт ба кодын алдааг олж, сорил болон тэмдэглэл бэлтгэнэ.',
      badge: 'Архи v2.6 Pro',
    },
    en: {
      title: 'Archi AI Mentor',
      description: 'Explains complex topics simply, checks solutions, spots errors in math or code, and drafts notes and quizzes.',
      badge: 'Core v2.6 Pro',
    },
  },
  '04': {
    mn: {
      title: 'Зургаар бодох',
      description: 'Бодлогын зураг авч оруулбал хиймэл оюун нөхцөлийг таньж алхам алхмаар бодож харуулна.',
      badge: 'AI Vision',
    },
    en: {
      title: 'Photo Solver',
      description: 'Snap or upload a problem and AI recognizes the prompt and breaks down the solution step by step.',
      badge: 'AI Vision',
    },
  },
  '05': {
    mn: {
      title: 'Сорил ба Шалгалт',
      description: 'Хариуг үнэлж алдааг нарийвчлан тодруулна, эзэмшилтийн хувь болон давтах сэдвийг заана.',
      badge: 'Дасан зохицох',
    },
    en: {
      title: 'Adaptive Quizzes',
      description: 'Grades answers, highlights exact mistakes, tracks mastery percentage, and suggests review topics.',
      badge: 'Adaptive',
    },
  },
  '06': {
    mn: {
      title: 'Хувь хүний сургалт',
      description: 'Өсөлт болон сул талыг шинжилж таны зорилго, хурдад тохирсон хувийн сургалтын төлөвлөгөө гаргана.',
      badge: 'Хувийн төлөвлөгөө',
    },
    en: {
      title: 'Personalized Path',
      description: 'Analyzes progress and weak spots to build an individualized study schedule at your pace.',
      badge: 'Personalized',
    },
  },
  '07': {
    mn: {
      title: 'Ахиц ба Статистик',
      description: 'Үзсэн сэдэв, тасралтгүй өдөр, когнитив индексийн графикаар өөрийн өсөлтийг хянаарай.',
      badge: 'Аналитик',
    },
    en: {
      title: 'Progress Analytics',
      description: 'Track study momentum with mastery graphs, completed topics, streaks, and independence indices.',
      badge: 'Analytics',
    },
  },
  '08': {
    mn: {
      title: 'Конспект ба Илтгэл',
      description: 'Дурын сэдвээр илтгэлийн слайд, хичээлийн тэмдэглэл, реферат болон цэгцтэй шпаргалка бэлтгэнэ.',
      badge: 'Генератор',
    },
    en: {
      title: 'Notes & Slide Decks',
      description: 'Generates lecture notes, essays, structured cheat sheets, and editable PowerPoint slides on any topic.',
      badge: 'Generator',
    },
  },
  '09': {
    mn: {
      title: 'Үнэ төлбөргүй нээлттэй',
      description: 'Платформын суурь бүх боломж нээлттэй, хугацааны хязгаарлалтгүй бөгөөд сурагч бүрт хүртээмжтэй.',
      badge: '100% Free',
    },
    en: {
      title: 'Open Access',
      description: 'All foundational encyclopedic tools, lessons, and simulators are free with no paywalls.',
      badge: '100% Free',
    },
  },
  '10': {
    mn: {
      title: 'Гадаад хэл',
      description: 'Хэл зүйн интерактив хичээл, зөв дуудлага ба 5 хэлээр ярилцах хиймэл оюун харилцагч.',
      badge: '5 хэл',
    },
    en: {
      title: 'World Languages',
      description: 'Interactive grammar lessons, pronunciation support, and an AI conversation partner across 5 languages.',
      badge: '5 languages',
    },
  },
  '11': {
    mn: {
      title: 'Бүх төхөөрөмжид',
      description: 'Нэмэлт апп суулгах шаардлагагүй — утас, таблет, компьютер дээр шууд браузераас ажиллана.',
      badge: 'Web App',
    },
    en: {
      title: 'Any Device',
      description: 'Runs smoothly in the browser on phone, tablet, or desktop with nothing extra to install.',
      badge: 'Web App',
    },
  },
};

export function getLocalizedFeature(f: PlatformFeature, lang: Language): PlatformFeature {
  if (lang === 'ru') return f;
  const tr = FEATURE_TR[f.number]?.[lang];
  if (!tr) return f;
  return {
    ...f,
    title: tr.title,
    description: tr.description,
    badge: tr.badge ?? f.badge,
  };
}

export interface LocalizedSubjectEntry {
  name: string;
  category: string;
  description: string;
  modules: string[];
  lessonTitle?: string;
  lessonGrade?: string;
  lessonSummary?: string;
}

export const SUBJECT_TR: Record<string, Record<'mn' | 'en', LocalizedSubjectEntry>> = {
  math: {
    mn: {
      name: 'Математик',
      category: 'Нарийн шинжлэх ухаан',
      description: 'Арифметикийн суурь, энгийн ба аравтын бутархай, хувь, пропорц, нэг хувьсагчтай тэгшитгэл.',
      modules: ['Бутархай ба хувь', 'Харьцаа ба пропорц', 'Нэг хувьсагчтай тэгшитгэл', 'Хөдөлгөөний өгүүлбэртэй бодлого'],
      lessonTitle: 'Ялгаатай хуваарьтай бутархайг нэмэх ба хасах',
      lessonGrade: '5–6-р анги',
      lessonSummary: 'Хамгийн бага ерөнхий хуваагдагчийг (ХБЕХ) олж ижил хуваарьтай болгон цэгцтэй бодох арга.',
    },
    en: {
      name: 'Mathematics',
      category: 'Exact Sciences',
      description: 'Arithmetic foundations, fractions, percentages, proportions, linear equations, and word problems.',
      modules: ['Fractions & percentages', 'Ratios & proportions', 'One-variable equations', 'Motion word problems'],
      lessonTitle: 'Adding & subtracting fractions with unlike denominators',
      lessonGrade: 'Grades 5–6',
      lessonSummary: 'How to find the least common denominator (LCD), scale numerators, and simplify fractions cleanly.',
    },
  },
  algebra: {
    mn: {
      name: 'Алгебр',
      category: 'Нарийн шинжлэх ухаан',
      description: 'Квадрат тэгшитгэл, тэгшитгэлийн систем, зэрэг ба язгуур, функц, прогресс.',
      modules: ['Квадрат тэгшитгэл ба Виетийн теорем', 'Тэнцэтгэл биш ба интервалын арга', 'Арифметик ба геометр прогресс', 'Логарифм ба илтгэгч тэгшитгэл'],
      lessonTitle: 'Дискриминант ашиглан квадрат тэгшитгэл бодох',
      lessonGrade: '8-р анги',
      lessonSummary: 'D = b² − 4ac томьёо ба бодит язгуурыг олох сонгодог алгоритм.',
    },
    en: {
      name: 'Algebra',
      category: 'Exact Sciences',
      description: 'Quadratic equations, systems of equations, exponents, roots, functions, and progressions.',
      modules: ['Quadratics & Vieta’s formulas', 'Inequalities & sign charts', 'Arithmetic & geometric series', 'Logarithms & exponentials'],
      lessonTitle: 'Solving quadratic equations via the discriminant',
      lessonGrade: 'Grade 8',
      lessonSummary: 'The classic discriminant formula D = b² − 4ac and roots x = (−b ± √D) / (2a).',
    },
  },
  geometry: {
    mn: {
      name: 'Геометр',
      category: 'Нарийн шинжлэх ухаан',
      description: 'Хавтгайн ба огторгуйн геометр, гурвалжны тэнцүү ба төсөөтэй шинж, тойрог, талбай, вектор.',
      modules: ['Гурвалжны төсөөтэй шинж', 'Синус ба косинусын теорем', 'Тойрог ба шүргэгч', 'Эргэлтийн биеийн эзлэхүүн'],
      lessonTitle: 'Пифагорын теорем ба бодлого дахь хэрэглээ',
      lessonGrade: '8-р анги',
      lessonSummary: 'Тэгш өнцөгт гурвалжны талуудын хамаарал ба гипотенуз, катетыг олох арга.',
    },
    en: {
      name: 'Geometry',
      category: 'Exact Sciences',
      description: 'Plane and solid geometry, triangle congruence, circles, areas, volumes, and vectors.',
      modules: ['Triangle similarity criteria', 'Laws of sines and cosines', 'Circles & tangents', 'Volumes of solids of revolution'],
      lessonTitle: 'The Pythagorean Theorem and its applications',
      lessonGrade: 'Grade 8',
      lessonSummary: 'Relationship between sides of a right triangle and practical ways to compute legs or hypotenuse.',
    },
  },
  physics: {
    mn: {
      name: 'Физик',
      category: 'Байгалийн шинжлэх ухаан',
      description: 'Кинематик, Ньютоны динамик, энерги хадгалагдах хууль, цахилгаан хэлхээ, оптик, термодинамик.',
      modules: ['Кинематик ба чөлөөт уналт', 'Ньютоны динамикийн хуулиуд', 'Импульс ба энерги хадгалагдах хууль', 'Цахилгаан гүйдэл ба Омын хууль'],
      lessonTitle: 'Ньютоны хоёрдугаар хууль: хүч, масс ба хурдатгал',
      lessonGrade: '9-р анги',
      lessonSummary: 'Биеийн хурдатгал нь нийлбэр хүчтэй шууд, масстай урвуу пропорциональ.',
    },
    en: {
      name: 'Physics',
      category: 'Natural Sciences',
      description: 'Kinematics, Newtonian dynamics, conservation laws, circuits, optics, and thermodynamics.',
      modules: ['Kinematics & free fall', 'Newton’s laws of dynamics', 'Momentum & energy conservation', 'Electric current & Ohm’s law'],
      lessonTitle: 'Newton’s Second Law: force, mass, and acceleration',
      lessonGrade: 'Grade 9',
      lessonSummary: 'Acceleration is directly proportional to net force and inversely proportional to mass.',
    },
  },
  chemistry: {
    mn: {
      name: 'Хими',
      category: 'Байгалийн шинжлэх ухаан',
      description: 'Атомын бүтэц, химийн холбоо, ионы урвал, исэлдэн-ангижрах урвал, органик хими.',
      modules: ['Үелэх систем ба электрон бүрхүүл', 'Химийн холбооны төрлүүд', 'Исэлдэн-ангижрах урвал', 'Нүүрс-устөрөгчид'],
      lessonTitle: 'Исэлдэн-ангижрах урвал ба электрон баланс',
      lessonGrade: '8–9-р анги',
      lessonSummary: 'Исэлдүүлэгч электрон авч, ангижруулагч электрон алдах үндсэн зарчим.',
    },
    en: {
      name: 'Chemistry',
      category: 'Natural Sciences',
      description: 'Atomic structure, chemical bonds, ionic reactions, redox balancing, and organic chemistry.',
      modules: ['Periodic table & electron shells', 'Types of chemical bonds', 'Redox & electron balance', 'Hydrocarbons & functional groups'],
      lessonTitle: 'Oxidation-Reduction (Redox) reactions',
      lessonGrade: 'Grades 8–9',
      lessonSummary: 'Oxidizers gain electrons while reducers donate electrons and increase oxidation state.',
    },
  },
  biology: {
    mn: {
      name: 'Биологи',
      category: 'Байгалийн шинжлэх ухаан',
      description: 'Эс судлал, молекул биологи, хүний анатоми, физиологи, Менделийн генетик ба экологи.',
      modules: ['Ургамал ба амьтны эсийн бүтэц', 'ДНХ, РНХ ба уургийн биосинтез', 'Цусны ба мэдрэлийн систем', 'Генетикийн үндэс'],
      lessonTitle: 'Уургийн биосинтез: транскрипц ба трансляц',
      lessonGrade: '9–10-р анги',
      lessonSummary: 'Генийн мэдээлэл ДНХ-ээс мРНХ-д хуулагдаж рибосом дээр уураг болон угсрагдах үйл явц.',
    },
    en: {
      name: 'Biology',
      category: 'Natural Sciences',
      description: 'Cell structure, molecular biology, human anatomy, physiology, Mendelian genetics, and ecology.',
      modules: ['Plant & animal cell organelles', 'DNA, RNA & protein synthesis', 'Circulatory & nervous systems', 'Foundations of genetics'],
      lessonTitle: 'Protein Synthesis: Transcription & Translation',
      lessonGrade: 'Grades 9–10',
      lessonSummary: 'How DNA blueprints are transcribed onto mRNA and translated into polypeptide chains on ribosomes.',
    },
  },
  geography: {
    mn: {
      name: 'Газар зүй',
      category: 'Нийгмийн шинжлэх ухаан',
      description: 'Литосфер, плит тектоник, усан мандал, агаарын даралт, уур амьсгал ба дэлхийн эдийн засаг.',
      modules: ['Дэлхийн бүтэц ба тивийн шилжилт', 'Дэлхийн далай ба урсгал', 'Уур амьсгалын бүсүүд', 'Дэлхийн улс төрийн зураг'],
      lessonTitle: 'Плит тектоник ба гадаргын хэлбэржилт',
      lessonGrade: '7-р анги',
      lessonSummary: 'Литосферийн хавтангуудын нийлэх, салах, гулсах хөдөлгөөн ба уул үүсэл.',
    },
    en: {
      name: 'Geography',
      category: 'Social Sciences',
      description: 'Lithosphere, plate tectonics, hydrosphere, atmospheric circulation, climate zones, and world economy.',
      modules: ['Earth interior & continental drift', 'World oceans & currents', 'Global climate belts', 'Political & economic geography'],
      lessonTitle: 'Plate Tectonics & Landform Evolution',
      lessonGrade: 'Grade 7',
      lessonSummary: 'Subduction, continental collision, sea-floor spreading, and transform faults shaping Earth’s crust.',
    },
  },
  history: {
    mn: {
      name: 'Дэлхийн түүх',
      category: 'Хүмүүнлэгийн ухаан',
      description: 'Эртний ертөнц, Дундад зуун, Шинэ үе, Дэлхийн I ба II дайн, Хүйтэн дайн ба орчин үе.',
      modules: ['Эртний ардчилал ба Ромын эзэнт гүрэн', 'Дундад зуун ба феодализм', 'Сэргэн мандалт ба Шинэчлэл', 'Дэлхийн дайнууд'],
      lessonTitle: 'Дэлхийн нэгдүгээр дайны шалтгаан ба нөхцөл',
      lessonGrade: '9–10-р анги',
      lessonSummary: 'Милитаризм, эвслүүд, империализм, үндсэрхэг үзэл (MAIN) ба Сараевогийн хэрэг явдал.',
    },
    en: {
      name: 'World History',
      category: 'Humanities',
      description: 'Ancient civilizations, Middle Ages, Early Modern era, World Wars I & II, Cold War, and modern times.',
      modules: ['Classical democracies & Rome', 'Middle Ages & feudalism', 'Renaissance & Reformation', 'World Wars I & II'],
      lessonTitle: 'Origins and Causes of World War I',
      lessonGrade: 'Grades 9–10',
      lessonSummary: 'The MAIN system—Militarism, Alliances, Imperialism, Nationalism—and the Sarajevo trigger.',
    },
  },
  'russian-lang': {
    mn: {
      name: 'Орос хэл',
      category: 'Хэл шинжлэл',
      description: 'Зөв бичих дүрэм, цэг тэмдэг, үгийн бүтэц, нийлмэл өгүүлбэрийн синтакс ба найруулга зүй.',
      modules: ['Язгуурын эгшиг сэлгэлт', 'Н ба НН бичих дүрэм', 'Нийлмэл өгүүлбэрийн цэг тэмдэг', 'Өргөлтийн хэм хэмжээ'],
      lessonTitle: 'Орос хэлний Н болон НН дагаврын дүрэм',
      lessonGrade: '7–8-р анги',
      lessonSummary: 'Давхар НН бичих дөрвөн тодорхой нөхцөл ба богино оролцуулагч үгийн онцлог.',
    },
    en: {
      name: 'Russian Language',
      category: 'Philology',
      description: 'Orthography, punctuation, morphology, complex sentence syntax, and stylistics.',
      modules: ['Alternating vowel roots', 'N vs NN suffix rules', 'Compound sentence punctuation', 'Modifiers & syntax'],
      lessonTitle: 'N vs NN spelling rules in participles & adjectives',
      lessonGrade: 'Grades 7–8',
      lessonSummary: 'Four exact rules determining whether a participle takes single Н or double НН.',
    },
  },
  literature: {
    mn: {
      name: 'Уран зохиол',
      category: 'Хэл шинжлэл',
      description: 'Сонгодог зохиолын задлан шинжилгээ, утга зохиолын онол, шүлгийн хэмжээ, романтизм ба реализм.',
      modules: ['Утга зохиолын онол: өрнөл ба зохиомж', 'Яруу найргийн алтан үе', 'Л.Толстойн «Дайн ба энх»', 'А.Чеховын жүжгийн зохиол'],
      lessonTitle: '«Евгений Онегин» шүлэглэсэн роман ба Онегины бадаг',
      lessonGrade: '9-р анги',
      lessonSummary: '14 мөрт Онегины бадгийн толгой сүүл холбох бүтэц ба XIX зууны дүрийн шинжилгээ.',
    },
    en: {
      name: 'Literature',
      category: 'Philology',
      description: 'Literary analysis of classics, narrative theory, poetic meter, romanticism, realism, and modernism.',
      modules: ['Plot vs narrative structure', 'Golden Age of poetry', 'Tolstoy’s War and Peace', 'Chekhov’s subtext & drama'],
      lessonTitle: 'Eugene Onegin and the Onegin Stanza',
      lessonGrade: 'Grade 9',
      lessonSummary: 'The 14-line iambic tetrameter stanza structure (aBaB ccDD eFFe GG) and character study.',
    },
  },
  informatics: {
    mn: {
      name: 'Мэдээлэл зүй',
      category: 'МТ ба програмчлал',
      description: 'Тооллын систем, логик илэрхийлэл, дуу ба зураг кодчилол, хайлтын алгоритм ба граф.',
      modules: ['Хоёртын, наймтын, арван зургаатын тоолол', 'Үнэний хүснэгт ба логик функц', 'Эрэмбэлэлт ба O(n) үнэлгээ', 'Граф дээрх BFS ба DFS хайлт'],
      lessonTitle: 'Аравтын ба хоёртын тооллын системийн хувиргалт',
      lessonGrade: '7–8-р анги',
      lessonSummary: '2-д хувааж үлдэгдэл цуглуулах арга ба 2-ын зэргээр задлах зарчим.',
    },
    en: {
      name: 'Computer Science',
      category: 'IT & Programming',
      description: 'Number systems, Boolean expressions, audio/image encoding, search algorithms, and graph theory.',
      modules: ['Binary, octal & hexadecimal systems', 'Truth tables & Boolean logic', 'Sorting & O(n) complexity', 'BFS & DFS graph traversal'],
      lessonTitle: 'Converting between decimal and binary number systems',
      lessonGrade: 'Grades 7–8',
      lessonSummary: 'Repeated division by 2 with remainder reversal and powers-of-two positional expansion.',
    },
  },
  'english-lang': {
    mn: {
      name: 'Англи хэл',
      category: 'Хэл шинжлэл',
      description: 'Цагийн тогтолцоо, идэвхгүй хэв, нөхцөлт өгүүлбэр, баймж үйл үгс ба ярианы дадал.',
      modules: ['Present Perfect vs Past Simple', 'Conditional Sentences (0, 1, 2, 3)', 'Passive Voice', 'Phrasal Verbs ба хэлц үгс'],
      lessonTitle: 'Present Perfect ба Past Simple цагийн ялгаа',
      lessonGrade: 'A2–B1',
      lessonSummary: 'Одоо цагийн үр дүнг онцлох үед болон өнгөрсөнд тодорхой цагт дууссан үйлдлийн ялгаа.',
    },
    en: {
      name: 'English Language',
      category: 'Philology',
      description: 'Tense architecture, Passive Voice, Conditionals, modal verbs, phrasal verbs, and fluency.',
      modules: ['Present Perfect vs Past Simple', 'Conditional Sentences (Types 0–3)', 'Passive Voice', 'Phrasal Verbs & idioms'],
      lessonTitle: 'Present Perfect vs Past Simple: Usage & Time Markers',
      lessonGrade: 'CEFR A2–B1',
      lessonSummary: 'Distinguishing present relevance and life experience from completed past events with time anchors.',
    },
  },
  economics: {
    mn: {
      name: 'Эдийн засаг',
      category: 'Нийгмийн шинжлэх ухаан',
      description: 'Эрэлт ба нийлүүлэлт, инфляци, ДНБ, төсөв ба мөнгөний бодлого, санхүүгийн боловсрол.',
      modules: ['Зах зээлийн тэнцвэр: эрэлт ба нийлүүлэлт', 'Мөнгө, банк ба бодлогын хүү', 'Инфляцийн шалтгаан ба үр дагавар', 'Хөрөнгө оруулалт ба багц бүрдүүлэлт'],
      lessonTitle: 'Эрэлт нийлүүлэлтийн хууль ба зах зээлийн тэнцвэр',
      lessonGrade: '10–11-р анги',
      lessonSummary: 'Эрэлтийн D ба нийлүүлэлтийн S муруй огтлолцох E тэнцвэрт үнэ ба тоо хэмжээ.',
    },
    en: {
      name: 'Economics',
      category: 'Social Sciences',
      description: 'Supply and demand, inflation, GDP, fiscal and monetary policy, and financial literacy.',
      modules: ['Market equilibrium: supply & demand', 'Money, banking & interest rates', 'Inflation: causes & effects', 'Investing & portfolio diversification'],
      lessonTitle: 'Law of Supply & Demand and Market Equilibrium',
      lessonGrade: 'Grades 10–11',
      lessonSummary: 'Demand and supply curves, equilibrium price P_e, surplus, and shortage.',
    },
  },
  'social-studies': {
    mn: {
      name: 'Нийгэм судлал',
      category: 'Нийгмийн шинжлэх ухаан',
      description: 'Хүн ба нийгэм, эрх зүйт төр, үндсэн хууль, нийгмийн давхраажилт ба улс төрийн дэглэм.',
      modules: ['Нийгэмшил ба хувь хүний бүтэц', 'Засаглалын хэлбэр ба улс төрийн дэглэм', 'Эрх зүйн тогтолцоо', 'Иргэний нийгэм ба эрх зүйт төр'],
      lessonTitle: 'Улс төрийн дэглэм: ардчилсан, авторитар, тоталитар',
      lessonGrade: '9–11-р анги',
      lessonSummary: 'Төрийн эрх мэдлийг хэрэгжүүлэх арга ба иргэдийн эрх, эрх чөлөөний түвшний ялгаа.',
    },
    en: {
      name: 'Social Studies',
      category: 'Social Sciences',
      description: 'Human & society, rule of law, constitutional systems, social stratification, and civic governance.',
      modules: ['Socialization & identity', 'Forms of government & regimes', 'Legal systems & civic rights', 'Civil society & rule of law'],
      lessonTitle: 'Political Regimes: Democratic, Authoritarian & Totalitarian',
      lessonGrade: 'Grades 9–11',
      lessonSummary: 'How state power operates, separation of powers, and boundaries of civil liberty.',
    },
  },
  'space-subject': {
    mn: {
      name: 'Сансар судлал',
      category: 'Одон орон',
      description: 'Нарны аймаг, оддын амьдралын мөчлөг, хар нүх, космологи ба сансрын нислэг.',
      modules: ['Нарны аймгийн гараг ба Койперийн бүс', 'Оддын хувьсал: прото-од ба супернова', 'Сансрын хөлгийн траектори', 'Дрейкийн тэгшитгэл ба амьдрал'],
      lessonTitle: 'Оддын амьдралын мөчлөг: мананцраас хар нүх хүртэл',
      lessonGrade: '8–11-р анги',
      lessonSummary: 'Устөрөгчийн халуун цөмийн урвал, гидростатик тэнцвэр ба оддын хувь заяа.',
    },
    en: {
      name: 'Space & Cosmology',
      category: 'Astronomy',
      description: 'Solar system, stellar lifecycles, black holes, cosmology, and orbital spaceflight.',
      modules: ['Planets & Kuiper belt', 'Stellar evolution: protostar to supernova', 'Spacecraft trajectories', 'Astrobiology & Drake equation'],
      lessonTitle: 'Lifecycle of Stars: From Nebula to Black Hole',
      lessonGrade: 'Grades 8–11',
      lessonSummary: 'Hydrogen fusion, hydrostatic equilibrium, red giants, white dwarfs, neutron stars, and black holes.',
    },
  },
  'tech-ai-subject': {
    mn: {
      name: 'Технологи ба Хиймэл Оюун',
      category: 'МТ ба програмчлал',
      description: 'Машин сургалт, их хэлний загварууд (LLM), компьютерын хараа, ИИ ёс зүй ба робот техник.',
      modules: ['Нейросүлжээ хэрхэн суралцдаг вэ?', 'LLM ба Transformer архитектур', 'Зургийн диффуз загварууд', 'ИИ-ийн аюулгүй байдал ба ёс зүй'],
      lessonTitle: 'Их хэлний загвар (LLM) хэрхэн ажилладаг вэ?',
      lessonGrade: 'Бүх түвшин',
      lessonSummary: 'Токенжуулалт, дараагийн токены магадлалын таамаглал ба Self-Attention механизм.',
    },
    en: {
      name: 'Technology & AI',
      category: 'IT & Programming',
      description: 'Machine learning, large language models, computer vision, AI alignment/ethics, and robotics.',
      modules: ['How neural networks learn', 'LLMs & Transformers', 'Diffusion models for images', 'AI ethics & safety'],
      lessonTitle: 'How Large Language Models (LLMs) Work',
      lessonGrade: 'All levels',
      lessonSummary: 'Tokenization, semantic vector embeddings, Self-Attention layers, and next-token prediction.',
    },
  },
  'logic-subject': {
    mn: {
      name: 'Логик ба Сэтгэлгээ',
      category: 'Философи',
      description: 'Албан ёсны логик, силлогизм, сэтгэлгээний гажуудал, шүүмжлэлт сэтгэлгээ ба парадоксууд.',
      modules: ['Логикийн үндсэн хуулиуд', 'Аристотелийн силлогизм', 'Танин мэдэхүйн гажуудлууд', 'Алдартай логик парадоксууд'],
      lessonTitle: 'Аристотелийн силлогизм ба дедуктив дүгнэлтийн дүрэм',
      lessonGrade: '8–11-р анги',
      lessonSummary: 'Их ба бага нөхцөлөөс зайлшгүй үнэн дүгнэлт гаргах арга ба индукцээс ялгагдах нь.',
    },
    en: {
      name: 'Logic & Critical Thinking',
      category: 'Philosophy',
      description: 'Formal logic, syllogisms, cognitive biases, critical reasoning, and classical paradoxes.',
      modules: ['Laws of logic', 'Categorical syllogisms', 'Cognitive biases & fallacies', 'Famous logical paradoxes'],
      lessonTitle: 'Aristotelian Syllogisms & Deductive Reasoning',
      lessonGrade: 'Grades 8–11',
      lessonSummary: 'Major premise, minor premise, sound conclusion, and deduction vs induction.',
    },
  },
  'engineering-subject': {
    mn: {
      name: 'Инженерчлэл',
      category: 'Хэрэглээний ухаан',
      description: 'Материалын эсэргүүцэл, механизм, 3D загварчлал, цахилгаан хэлхээ, шингэний механик.',
      modules: ['Энгийн механизмууд: хөшүүрэг ба блок', 'Материалын эсэргүүцэл ба ачаалал', 'Схем техник', 'Найдвартай систем зохион бүтээх нь'],
      lessonTitle: 'Механикийн алтан дүрэм ба хөшүүрэг',
      lessonGrade: '7–8-р анги',
      lessonSummary: 'Хүч хожихын хэрээр зам алдах зарчим ба моментын тэнцвэр F₁·L₁ = F₂·L₂.',
    },
    en: {
      name: 'Engineering',
      category: 'Applied Sciences',
      description: 'Mechanics of materials, mechanisms, 3D CAD, electronic circuits, fluid dynamics, and reliability.',
      modules: ['Simple machines: levers & pulleys', 'Strength of materials & loads', 'Circuit design', 'Designing reliable systems'],
      lessonTitle: 'The Golden Rule of Mechanics & Levers',
      lessonGrade: 'Grades 7–8',
      lessonSummary: 'Torque equilibrium F₁·L₁ = F₂·L₂ and trading distance for mechanical advantage.',
    },
  },
};

export function getLocalizedSubject(sub: Subject, lang: Language): Subject {
  if (lang === 'ru') return sub;
  const tr = SUBJECT_TR[sub.id]?.[lang];
  if (!tr) return sub;
  const sampleLessons: Lesson[] = sub.sampleLessons.map((lesson, idx) =>
    idx === 0
      ? {
          ...lesson,
          title: tr.lessonTitle || lesson.title,
          gradeLevel: tr.lessonGrade || lesson.gradeLevel,
          summary: tr.lessonSummary || lesson.summary,
        }
      : lesson
  );
  return {
    ...sub,
    name: tr.name,
    category: tr.category,
    description: tr.description,
    modules: tr.modules,
    sampleLessons,
  };
}

export const MILLENNIUM_TR: Record<
  MillenniumProblemItem['id'],
  Record<
    'mn' | 'en',
    {
      title: string;
      field: string;
      statusLabel: string;
      solver?: string;
      childAnalogy: string;
      formalStatement: string;
      knownBarriers: string;
      childPrompt: string;
      proofPrompt: string;
      barrierPrompt: string;
    }
  >
> = {
  poincare: {
    mn: {
      title: 'Пуанкарегийн таамаглал',
      field: 'Топологи',
      statusLabel: 'Бодогдсон · 2003',
      solver: 'Григорий Перельман (2003)',
      childAnalogy: 'Биетийн гадаргуу дээрх утсан гогцоог таслахгүйгээр нэг цэгт агшааж болж байвал 3D-д тэр нь «цагираг» биш, заавал «бөмбөг» (бөмбөрцөг) байна.',
      formalStatement: 'Хязгааргүй, нэг холбоост, компакт гурван хэмжээст аливаа олон янз байдал нь $S^3$ бөмбөрцөгтэй гомеоморф байна.',
      knownBarriers: 'Цорын ганц шийдэгдсэн Мянганы бодлого: Г.Перельман (2002–2003) Риччийн урсгал ба мэс засал, энтропийн функционал ашиглан баталсан.',
      childPrompt: 'Пуанкарегийн таамаглалыг 7 настай хүүхдэд утас, бөмбөг, цагиргийн жишээгээр ойлгуулж, Григорий Перельман хэрхэн баталсныг тайлбарлаж өгөөч.',
      proofPrompt: 'Пуанкарегийн таамаглалыг Г.Перельман (2003) хэрхэн баталсны гол санааг нарийвчлан шинжил: $S^3$ томьёолол, Риччийн урсгал, онцгой цэгүүдийн мэс засал ба энтропийн монотон чанар.',
      barrierPrompt: 'Пуанкарегийн таамаглалыг батлах явцад Перельман ямар техникийн саадуудыг (cigar solitons, neckpinch singularities) даван туулсан бэ?',
    },
    en: {
      title: 'Poincaré Conjecture',
      field: 'Topology',
      statusLabel: 'Solved · 2003',
      solver: 'Grigori Perelman (2003)',
      childAnalogy: 'If any loop drawn on a 3D shape can be shrunk smoothly to a point without cutting, that shape is topologically a "ball" ($S^3$) rather than a "donut".',
      formalStatement: 'Every simply connected, closed 3-manifold is homeomorphic to the 3-sphere $S^3$.',
      knownBarriers: 'The only solved Millennium Prize problem: proved by G. Perelman (2002–2003) via Ricci flow with surgery, entropy functionals, and Hamilton’s program.',
      childPrompt: 'Explain the Poincaré Conjecture to a 7-year-old using a rubber band, a ball, and a donut, and tell the story of how Grigori Perelman solved it.',
      proofPrompt: 'Present the rigorous core of Perelman’s proof of the Poincaré Conjecture (2003): $S^3$ statement, Ricci flow, finite-time singularities, surgery, and entropy monotonicity.',
      barrierPrompt: 'What major technical obstacles (neckpinches, cigar singularities, finite-time extinction) did Perelman overcome to complete Hamilton’s Ricci flow program?',
    },
  },
  riemann: {
    mn: {
      title: 'Риманы таамаглал',
      field: 'Тооны онол',
      statusLabel: 'Нээлттэй · $1M',
      childAnalogy: 'Анхны тоонууд санамсаргүй ноот шиг сонсогдох ч тэдний бүх «хөгжим» үл үзэгдэх ганц шулуун утасны дагуу тэгш эгнэсэн гэж Риман таамагласан.',
      formalStatement: 'Риманы дзета-функц $\\zeta(s)$-ийн бүх бодит бус тэг цэгүүд $\\operatorname{Re}(s) = \\tfrac{1}{2}$ критик шулуун дээр оршино.',
      knownBarriers: 'Хязгааргүй олон (40 гаруй хувь) тэг цэг шулуун дээр байх нь батлагдсан ч $\\operatorname{Re}(s)=1/2$-оос гадуур тэг гарахгүй гэдгийг бүрэн батлах механизм олдоогүй байна.',
      childPrompt: 'Риманы таамаглалыг хүүхдэд ойлгомжтойгоор тайлбарла: анхны тоонууд ба тэг цэгүүдийн «үл үзэгдэх утас» яагаад дэлхий дахинд чухал вэ?',
      proofPrompt: 'Риманы таамаглалыг судалгааны түвшинд шинжил: $\\zeta(s)$-ийн аналитик үргэлжлэл, функцциональ тэгшитгэл, $\\pi(x)$-тэй холбоо, батлагдсан теоремууд ба үндсэн саадууд (Клэйн хүрээлэнгийн нээлттэй бодлого).',
      barrierPrompt: 'Одоогийн аргууд (Адамар–Пуссен, санамсаргүй матриц, Гильберт–Пойагийн санаа, Вейлийн аналог) яагаад Риманы таамаглалыг бүрэн баталж чадахгүй байна вэ?',
    },
    en: {
      title: 'Riemann Hypothesis',
      field: 'Number Theory',
      statusLabel: 'Open · $1M',
      childAnalogy: 'Prime numbers look like unpredictable notes, yet Riemann conjectured that all of their hidden music vibrates along a single invisible straight wire.',
      formalStatement: 'All non-trivial zeros of the Riemann zeta function $\\zeta(s)$ have real part $\\operatorname{Re}(s) = \\tfrac{1}{2}$.',
      knownBarriers: 'Infinitely many zeros (and >40%) are proven to lie on the critical line, with trillions checked numerically, yet no mechanism rules out an off-line zero.',
      childPrompt: 'Explain the Riemann Hypothesis like to a child: what primes are, the "invisible string" of zeros, and why mathematicians worldwide are searching for its proof.',
      proofPrompt: 'Analyze the Riemann Hypothesis rigorously: analytic continuation of $\\zeta(s)$, functional equation, prime counting $\\pi(x)$, partial theorems, key barriers, and honest Clay Institute status.',
      barrierPrompt: 'Why do current tools (Hadamard–de la Vallée Poussin, random matrix theory, Hilbert–Pólya approach, Weil analogy) stop short of proving the Riemann Hypothesis?',
    },
  },
  'p-vs-np': {
    mn: {
      title: 'P ба NP тэнцэл',
      field: 'Мэдээлэл зүй',
      statusLabel: 'Нээлттэй · $1M',
      childAnalogy: 'Том эвлүүлдэг зураг эвлүүлэх хэцүү, харин зөв эвлүүлснийг шалгах амархан. Шалгадаг шигээ хурдан эвлүүлдэг шидэт арга байгаа болов уу?',
      formalStatement: 'Детерминист Тьюрингийн машинаар полином хугацаанд бодогдох бодлогуудын анги ($P$) нь хариу нь полином хугацаанд шалгагдах анги ($NP$)-тэй тэнцүү юу?',
      knownBarriers: 'Гурван суурь саад: релятивчлал (Бейкер–Гилл–Соловей), байгалийн баталгаа (Разборов–Рудич), алгебрчлал (Ааронсон–Вигдерсон).',
      childPrompt: 'P болон NP бодлогыг 7 настай хүүхдэд эвлүүлдэг зураг, судоку ба гэрийн даалгавар шалгах жишээгээр тайлбарлаж өгөөч.',
      proofPrompt: '$P$ vs $NP$ асуудлыг хатуу онолын түвшинд задлан шинжил: Тьюрингийн машин ба гэрчилгээ, NP-бүрэн чанар (Кук–Левин), 3 том саад ба нээлттэй статус.',
      barrierPrompt: '$P \\neq NP$ батлахад тулгардаг 3 барьерыг (relativization, natural proofs, algebrization) дэлгэрэнгүй тайлбарлаж, шинэ арга юуг зөрчих ёстойг үзүүл.',
    },
    en: {
      title: 'P vs NP',
      field: 'Computer Science',
      statusLabel: 'Open · $1M',
      childAnalogy: 'Solving a giant jigsaw puzzle is hard, whereas checking a finished puzzle is easy. Is there always a fast trick to solve just as fast as checking?',
      formalStatement: 'Does the class of problems solvable in polynomial time ($P$) equal the class whose solutions can be verified in polynomial time ($NP$)?',
      knownBarriers: 'Three major proof barriers: Relativization (Baker–Gill–Solovay), Natural Proofs (Razborov–Rudich), and Algebrization (Aaronson–Wigderson).',
      childPrompt: 'Explain P vs NP to a 7-year-old using jigsaw puzzles, Sudoku, and checking homework.',
      proofPrompt: 'Examine $P$ vs $NP$ rigorously: formal Turing machine definitions and certificates, Cook–Levin NP-completeness, the three known barriers, and honest open status.',
      barrierPrompt: 'Break down the three barriers to proving $P \\neq NP$ and explain what any successful technique (like Geometric Complexity Theory) must bypass.',
    },
  },
  'navier-stokes': {
    mn: {
      title: 'Навье–Стоксын тэгшитгэл',
      field: 'Математик физик',
      statusLabel: 'Нээлттэй · $1M',
      childAnalogy: 'Тэгшитгэл нь ус, утаа хэрхэн урсахыг тооцдог. Гэхдээ усны хурд гэнэт нэг цэгт хязгааргүй өсөж дэлбэрэх боломжтой юу гэдгийг бид хараахан батлаагүй байна.',
      formalStatement: '$\\mathbb{R}^3$ (эсвэл $\\mathbb{T}^3$) орон зайд шахагдашгүй зуурамтгай шингэний тэгшитгэлд дурын гөлгөр анхны нөхцөлд глобал гөлгөр шийд оршин байх уу?',
      knownBarriers: '2D-д глобал гөлгөр чанар батлагдсан (Ладыженская). 3D-д Лерегийн сул шийд мэдэгддэг ч хуйлралтын задрал энергийн хяналтыг хүндрүүлдэг.',
      childPrompt: 'Навье–Стоксын тэгшитгэлийн нууцыг хүүхдэд горхи, цайны аяган дахь халбага ба эргүүлгийн жишээгээр тайлбарла.',
      proofPrompt: 'Навье–Стоксын тэгшитгэлийн оршин байх ба гөлгөр байх бодлогыг задла: энергийн тэнцэтгэл биш, 2D vs 3D ялгаа, Бил–Като–Маидагийн шалгуур, сул шийд ба нээлттэй статус.',
      barrierPrompt: 'Яагаад 2D-д Навье–Стокс глобал гөлгөр байдаг атлаа 3D-д суперкритик масштаб ба blow-up эрсдэл үүсдэг вэ?',
    },
    en: {
      title: 'Navier–Stokes Equations',
      field: 'Mathematical Physics',
      statusLabel: 'Open · $1M',
      childAnalogy: 'These equations predict how rivers and smoke swirl, yet we still cannot prove whether water velocity could ever shoot to infinity at a single point.',
      formalStatement: 'Do smooth, globally defined solutions exist for all smooth initial data of the 3D incompressible Navier–Stokes equations, or can finite-time blow-up occur?',
      knownBarriers: '2D global regularity is proved (Ladyzhenskaya). In 3D, Leray weak solutions and Caffarelli–Kohn–Nirenberg partial regularity hold, but vortex stretching stays supercritical.',
      childPrompt: 'Explain the Navier–Stokes mystery to a child using a stream, stirring tea with a spoon, and a bathtub whirlpool.',
      proofPrompt: 'Present the 3D Navier–Stokes existence & smoothness problem rigorously: energy inequality, 2D vs 3D vortex stretching $\\omega\\cdot\\nabla u$, Beale–Kato–Majda criterion, and open status.',
      barrierPrompt: 'Why are 2D Navier–Stokes globally smooth while 3D exhibits scaling supercriticality and potential blow-up?',
    },
  },
  'yang-mills': {
    mn: {
      title: 'Янг–Миллс ба массын завсар',
      field: 'Квант орны онол',
      statusLabel: 'Нээлттэй · $1M',
      childAnalogy: 'Гэрлийн бөөм жингүй байдаг бол атомын цөмийг наалдуулдаг «цавуу» нь хамгийн бага тэгээс их жинтэй байх ёстой. Физикчид туршилтаар хардаг ч хатуу математикаар батлаагүй.',
      formalStatement: 'Дурын компакт энгийн калибровкын $G$ бүлэгт зориулж $\\mathbb{R}^4$ дээр эерэг массын завсар $\\Delta > 0$-тай математикийн хувьд хатуу Янг–Миллсийн квант онолыг байгуулах.',
      knownBarriers: 'Асимптот эрх чөлөө ба lattice QCD тооцоогоор батлагдсан ч 4D тасралтгүй орон зай-цаг хугацаанд Остервальдер–Шрадерийн аксиомыг хангасан бүтээн байгуулалт байхгүй.',
      childPrompt: 'Янг–Миллсийн онол ба «массын завсар»-ыг хүүхдэд жижигхэн атомын доторх үл үзэгдэх пүрш ба шатны гишгүүрээр тайлбарла.',
      proofPrompt: 'Янг–Миллс ба массын завсрын бодлогыг шинжил: абель бус калибровкын тэгш хэм, Остервальдер–Шрадерийн аксиомууд, конфайнмент ба 4D яагаад нээлттэй байгаа шалтгаан.',
      barrierPrompt: 'Lattice загварчлал ба пертурбацийн онолоос тасралтгүй 4D Янг–Миллсийн хатуу хязгаар ба $\\Delta > 0$ руу шилжихэд ямар саад тулгардаг вэ?',
    },
    en: {
      title: 'Yang–Mills & Mass Gap',
      field: 'Quantum Field Theory',
      statusLabel: 'Open · $1M',
      childAnalogy: 'Light particles are massless, yet the "glue" binding atomic nuclei appears forced to have a minimum positive weight. Physicists observe it, but no rigorous proof exists.',
      formalStatement: 'For any compact simple gauge group $G$, construct a rigorous quantum Yang–Mills theory on $\\mathbb{R}^4$ exhibiting a positive mass gap $\\Delta > 0$.',
      knownBarriers: 'Backed by asymptotic freedom and lattice QCD simulations, yet lacks a constructive continuum 4D proof satisfying the Wightman / Osterwalder–Schrader axioms.',
      childPrompt: 'Explain Yang–Mills theory and the "mass gap" to a child using invisible springs inside an atom and steps on a ladder.',
      proofPrompt: 'Examine the Yang–Mills Mass Gap problem: non-abelian gauge symmetry, Osterwalder–Schrader axioms, asymptotic freedom, confinement, and why 4D stays open.',
      barrierPrompt: 'Why has passing from perturbation theory and lattice simulations to a rigorous continuum 4D Yang–Mills limit with $\\Delta > 0$ remained unsolved?',
    },
  },
  bsd: {
    mn: {
      title: 'Бёрч ба Свиннертон-Дайер',
      field: 'Алгебрын геометр',
      statusLabel: 'Нээлттэй · $1M',
      childAnalogy: 'Муруй шугам дээр бутархай координаттай цэгүүд заримдаа цөөн, заримдаа хязгааргүй олон оршино. Тусгай томьёоны ганц цэг дэх «чимээг» сонсоод хариуг нь мэдэж болох уу?',
      formalStatement: '$\\mathbb{Q}$ дээрх $E$ эллиптик муруйн рационал цэгүүдийн бүлэг $E(\\mathbb{Q})$-ийн алгебрийн ранг нь $L(E,s)$ функцийн $s=1$ цэг дэх тэгийн эрэмбэтэй тэнцүү.',
      knownBarriers: 'Ранг 0 болон 1-ийн хувьд батлагдсан (Гросс–Цагир, Колывагин, модуляр чанарын теорем). Ранг $\\ge 2$ ерөнхий тохиолдол нээлттэй хэвээр.',
      childPrompt: 'Бёрч ба Свиннертон-Дайерийн таамаглалыг хүүхдэд гоё муруй дээрх цэгүүдийг шидэт «хурд хэмжигчээр» тоолох жишээгээр тайлбарла.',
      proofPrompt: 'BSD таамаглалыг нарийн задла: Морделл–Вейлийн теорем, эллиптик муруйн $L$-функц, модуляр чанар, ранг 0 ба 1-ийн баталгаа болон ранг $\\ge 2$-ийн саадууд.',
      barrierPrompt: 'Шафаревич–Тейтийн бүлэг ба өндөр рангад Хигнерийн цэгийн аналог дутах зэрэг ямар саадууд $\\operatorname{ord}_{s=1} L(E,s) \\ge 2$ үед саад болдог вэ?',
    },
    en: {
      title: 'Birch & Swinnerton-Dyer',
      field: 'Algebraic Geometry',
      statusLabel: 'Open · $1M',
      childAnalogy: 'Rational points on a curved line can be few or infinitely many. Can we simply "listen" to one special formula at a single point to tell them apart?',
      formalStatement: 'For an elliptic curve $E$ over $\\mathbb{Q}$, the algebraic rank of $E(\\mathbb{Q})$ equals the order of vanishing of $L(E,s)$ at $s = 1$.',
      knownBarriers: 'Proved for analytic ranks 0 and 1 (Coates–Wiles, Gross–Zagier, Kolyvagin, plus Modularity). The general case for rank $\\ge 2$ remains open.',
      childPrompt: 'Explain the Birch and Swinnerton-Dyer Conjecture to a child as counting points on a curve using a magical "speedometer".',
      proofPrompt: 'Analyze the BSD conjecture strictly: Mordell–Weil theorem, elliptic $L$-functions, modularity continuation, proved ranks 0 and 1, and open rank $\\ge 2$ status.',
      barrierPrompt: 'What obstacles (Tate–Shafarevich group, lack of higher-rank Heegner point analogues) block proving BSD when $\\operatorname{ord}_{s=1} L(E,s) \\ge 2$?',
    },
  },
  hodge: {
    mn: {
      title: 'Ходжийн таамаглал',
      field: 'Геометр / Топологи',
      statusLabel: 'Нээлттэй · $1M',
      childAnalogy: 'Олон хэмжээст нарийн цайзыг энгийн тэгшитгэлийн «тоосгоор» угсарч болдог. Цайз доторх аливаа зөв хээ нь үргэлж тийм тоосгоноос бүтсэн байдаг уу?',
      formalStatement: 'Онцгой бус проектив комплекс алгебрийн олон янз байдал дээрх аливаа Ходжийн анги нь алгебрийн циклүүдийн ангиудын рационал шугаман хослол мөн.',
      knownBarriers: 'Тусгай тохиолдлуудад батлагдсан (Лефшецийн $(1,1)$-теорем). Бүхэл тоон болон Кэлерийн хувилбарт эсрэг жишээ олдсон ч рационал проектив тохиолдол нээлттэй.',
      childPrompt: 'Ходжийн таамаглалыг хүүхдэд энгийн конструкторын хэсгүүдээр нарийн дүрс угсрах жишээгээр тайлбарла.',
      proofPrompt: 'Ходжийн таамаглалыг нарийн шинжил: когомологийн Ходж задрал, $(p,p)$-анги, Лефшецийн $(1,1)$-теорем, эсрэг жишээнүүд ба $\\mathbb{Q}$ дээрх нээлттэй статус.',
      barrierPrompt: 'Яагаад бүхэл тоон ба Кэлерийн Ходжийн таамаглал худал болох нь батлагдсан ч рационал проектив хувилбар нээлттэй үлдэв?',
    },
    en: {
      title: 'Hodge Conjecture',
      field: 'Geometry / Topology',
      statusLabel: 'Open · $1M',
      childAnalogy: 'Complex multi-dimensional castles can be glued together from simple equation "bricks." Is every symmetric pattern inside always made of those algebraic bricks?',
      formalStatement: 'On a non-singular projective complex algebraic variety, every Hodge class is a rational linear combination of classes of algebraic cycles.',
      knownBarriers: 'Proved in special cases (Lefschetz $(1,1)$ theorem, low dimensions). Integral and Kähler versions admit counterexamples, while the rational projective case remains open.',
      childPrompt: 'Explain the Hodge Conjecture to a child using building a complicated shape out of simple LEGO-like equation pieces.',
      proofPrompt: 'Examine the Hodge Conjecture rigorously: Hodge decomposition, $(p,p)$-classes, Lefschetz $(1,1)$ theorem, integral/Kähler counterexamples, and open rational status.',
      barrierPrompt: 'Why do integral and Kähler Hodge conjectures fail while the rational projective statement resists general proof techniques?',
    },
  },
};

export const HARD_PROOF_STARTERS_TR: Record<string, Record<'mn' | 'en', { label: string; tag: string; prompt: string }>> = {
  'ladder-relativity': {
    mn: {
      label: 'ЕХНО: 5 шатлалт ойлголт',
      tag: '5 түвшин',
      prompt: 'Ерөнхий харьцангуйн онол ба орон зай-цаг хугацааны муруйлтыг 7 настай хүүхдээс эхлээд Эйнштейний тэгшитгэлтэй судлаачийн түвшин хүртэл 5 шатаар тайлбарла.',
    },
    en: {
      label: 'GR: 5-Level Ladder',
      tag: '5 levels',
      prompt: 'Explain General Relativity and spacetime curvature on a 5-step ladder from a 7-year-old child up to a researcher with Einstein field equations.',
    },
  },
  'proof-basel': {
    mn: {
      label: 'Базелийн бодлого (π²/6)',
      tag: 'Баталгаа',
      prompt: '$\\sum_{n=1}^{\\infty} \\frac{1}{n^2} = \\frac{\\pi^2}{6}$ Базелийн бодлогыг хүүхэд шиг зөн совин, хатуу математик баталгаа, хэсгийн нийлбэрийн шалгалттайгаар баталж өгөөч.',
    },
    en: {
      label: 'Basel Problem (π²/6)',
      tag: 'Rigorous Proof',
      prompt: 'Give a rigorous proof of the Basel problem $\\sum_{n=1}^{\\infty} \\frac{1}{n^2} = \\frac{\\pi^2}{6}$, including child-friendly intuition, derivation, partial-sum checks, and infinite-product validity.',
    },
  },
  'proof-primes': {
    mn: {
      label: 'Анхны тооны төгсгөлгүй байдал',
      tag: '2 аргаар',
      prompt: 'Анхны тоо төгсгөлгүй олон болохыг бие даасан 2 аргаар (Евклидийн арга ба $\\sum 1/p$ цувааны задрал) баталж, түгээмэл буруу ойлголтыг шалгаж өгөөч.',
    },
    en: {
      label: 'Infinitude of Primes',
      tag: '2 Proofs',
      prompt: 'Prove there are infinitely many primes in two independent ways (Euclid’s construction and Euler’s divergence of $\\sum 1/p$), auditing common sloppy shortcuts.',
    },
  },
  'proof-godel': {
    mn: {
      label: 'Гёделийн бүрэн бус теорем',
      tag: 'Хүүхэд → Хатуу',
      prompt: 'Гёделийн анхдугаар бүрэн бус байдлын теоремыг эхлээд 7 настай хүүхдэд оньсогоор, дараа нь арифметикжуулалтаар тайлбарлаж, яг аль нөхцөлд үйлчлэхийг зааж өг.',
    },
    en: {
      label: 'Gödel’s Incompleteness',
      tag: 'Child → Formal',
      prompt: 'Explain Gödel’s First Incompleteness Theorem: first to a 7-year-old via a puzzle, then via self-reference and Gödel numbering, noting exact scope limits.',
    },
  },
  'proof-olympiad-nt': {
    mn: {
      label: 'Олимпиад IMO сорил',
      tag: 'Олимпиад',
      prompt: 'IMO түвшний тооны онол эсвэл комбинаторикийн хүнд бодлого сонгоод 6 алхамт бүрэн баталгаа хий: томьёолол, санаа, лемм, баталгаа, бага $n$ шалгалт, шүүгчийн дүгнэлт.',
    },
    en: {
      label: 'IMO Olympiad Challenge',
      tag: 'Olympiad',
      prompt: 'Present a challenging IMO-level number theory or combinatorics problem with a full 6-step proof: formalization, intuition, lemmas, proof, small-$n$ sanity check, and referee verdict.',
    },
  },
};

export function getMillenniumItem(item: MillenniumProblemItem, lang: Language): MillenniumProblemItem {
  if (lang === 'ru') return item;
  const tr = MILLENNIUM_TR[item.id]?.[lang];
  if (!tr) return item;
  return {
    ...item,
    titleRu: tr.title,
    field: tr.field,
    statusLabel: tr.statusLabel,
    solver: tr.solver ?? item.solver,
    childAnalogy: tr.childAnalogy,
    formalStatement: tr.formalStatement,
    knownBarriers: tr.knownBarriers,
    childPrompt: tr.childPrompt,
    proofPrompt: tr.proofPrompt,
    barrierPrompt: tr.barrierPrompt,
  };
}

export function getHardProofStarter(item: HardProofStarter, lang: Language): HardProofStarter {
  if (lang === 'ru') return item;
  const tr = HARD_PROOF_STARTERS_TR[item.id]?.[lang];
  if (!tr) return item;
  return {
    ...item,
    label: tr.label,
    tag: tr.tag,
    prompt: tr.prompt,
  };
}
