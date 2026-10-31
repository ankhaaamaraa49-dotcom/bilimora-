export interface Category {
  id: string;
  name: string;
  articlesCount: string;
  iconName: string;
  color: string;
  gradient: string;
  bgLight: string;
  borderColor: string;
  description: string;
  popularTopics: string[];
}

export const CATEGORIES: Category[] = [
  {
    id: 'history',
    name: 'История',
    articlesCount: '800+ статей',
    iconName: 'Landmark',
    color: 'amber-400',
    gradient: 'from-amber-500/20 to-orange-500/20',
    bgLight: 'bg-amber-500/10 text-amber-300',
    borderColor: 'border-amber-500/30',
    description: 'От Древней Месопотамии и античных империй до великих революций и эпохи глобализации.',
    popularTopics: ['Шумерская клинопись', 'Великие географические открытия', 'Промышленная революция', 'Падение Берлинской стены']
  },
  {
    id: 'geography',
    name: 'География',
    articlesCount: '300+ статей',
    iconName: 'Globe',
    color: 'emerald-400',
    gradient: 'from-emerald-500/20 to-teal-500/20',
    bgLight: 'bg-emerald-500/10 text-emerald-300',
    borderColor: 'border-emerald-500/30',
    description: 'Тектоника плит, океанические течения, климатические зоны, картография и экосистемы Земли.',
    popularTopics: ['Дрейф материков', 'Марианская впадина', 'Эль-Ниньо', 'Биомы планеты']
  },
  {
    id: 'biology',
    name: 'Биология',
    articlesCount: '600+ статей',
    iconName: 'Dna',
    color: 'lime-400',
    gradient: 'from-lime-500/20 to-emerald-500/20',
    bgLight: 'bg-lime-500/10 text-lime-300',
    borderColor: 'border-lime-500/30',
    description: 'Молекулярная генетика, структура ДНК, клеточное деление, физиология и эволюция живых организмов.',
    popularTopics: ['Двойная спираль ДНК', 'CRISPR-Cas9', 'Фотосинтез', 'Геном человека']
  },
  {
    id: 'chemistry',
    name: 'Химия',
    articlesCount: '500+ статей',
    iconName: 'FlaskConical',
    color: 'rose-400',
    gradient: 'from-rose-500/20 to-pink-500/20',
    bgLight: 'bg-rose-500/10 text-rose-300',
    borderColor: 'border-rose-500/30',
    description: 'Периодический закон, химические связи, термохимия, полимеры и органический синтез.',
    popularTopics: ['Таблица Менделеева', 'Синтез Габера-Боша', 'Радиоактивность', 'Структура бензола']
  },
  {
    id: 'physics',
    name: 'Физика',
    articlesCount: '700+ статей',
    iconName: 'Atom',
    color: 'cyan-400',
    gradient: 'from-cyan-500/20 to-blue-500/20',
    bgLight: 'bg-cyan-500/10 text-cyan-300',
    borderColor: 'border-cyan-500/30',
    description: 'Теория относительности, квантовая физика, термодинамика, электромагнетизм и физика элементарных частиц.',
    popularTopics: ['Теория относительности', 'Квантовая механика', 'Законы Ньютона', 'Бозон Хиггса']
  },
  {
    id: 'mathematics',
    name: 'Математика',
    articlesCount: '900+ статей',
    iconName: 'Binary',
    color: 'indigo-400',
    gradient: 'from-indigo-500/20 to-violet-500/20',
    bgLight: 'bg-indigo-500/10 text-indigo-300',
    borderColor: 'border-indigo-500/30',
    description: 'Математический анализ, теория чисел, геометрия, теория вероятностей и основания математической логики.',
    popularTopics: ['Теорема Пифагора', 'Дифференциальное исчисление', 'Теорема Гёделя', 'Гипотеза Римана']
  },
  {
    id: 'informatics',
    name: 'Информатика',
    articlesCount: '400+ статей',
    iconName: 'Cpu',
    color: 'blue-400',
    gradient: 'from-blue-500/20 to-cyan-500/20',
    bgLight: 'bg-blue-500/10 text-blue-300',
    borderColor: 'border-blue-500/30',
    description: 'Машина Тьюринга, архитектура фон Неймана, теория информации, алгоритмы сжатия и шифрование.',
    popularTopics: ['Машина Тьюринга', 'Алгебра Буля', 'Теория Шэннона', 'Криптография RSA']
  },
  {
    id: 'literature',
    name: 'Литература',
    articlesCount: '350+ статей',
    iconName: 'BookOpen',
    color: 'fuchsia-400',
    gradient: 'from-fuchsia-500/20 to-purple-500/20',
    bgLight: 'bg-fuchsia-500/10 text-fuchsia-300',
    borderColor: 'border-fuchsia-500/30',
    description: 'Мировая классика, теория драмы, поэтические размеры, модернизм и литературный анализ произведений.',
    popularTopics: ['Золотой век поэзии', 'Поток сознания', 'Античная мифология', 'Структура мифа']
  },
  {
    id: 'languages',
    name: 'Иностранные языки',
    articlesCount: '250+ статей',
    iconName: 'Languages',
    color: 'violet-400',
    gradient: 'from-violet-500/20 to-purple-500/20',
    bgLight: 'bg-violet-500/10 text-violet-300',
    borderColor: 'border-violet-500/30',
    description: 'Лингвистические семьи, сравнительная грамматика, фонетика, этимология и диалектология.',
    popularTopics: ['Индоевропейская семья', 'Фонетическая транскрипция', 'Грамматические времена', 'Идиоматика']
  },
  {
    id: 'space',
    name: 'Космос',
    articlesCount: '200+ статей',
    iconName: 'Sparkles',
    color: 'purple-400',
    gradient: 'from-purple-500/20 to-indigo-500/20',
    bgLight: 'bg-purple-500/10 text-purple-300',
    borderColor: 'border-purple-500/30',
    description: 'Астрофизика, черные дыры, реликтовое излучение, экзопланеты и расширение Вселенной.',
    popularTopics: ['Большой взрыв', 'Гравитационные волны', 'Тёмная материя', 'Экзопланеты']
  },
  {
    id: 'technologies',
    name: 'Технологии',
    articlesCount: '450+ статей',
    iconName: 'Zap',
    color: 'yellow-400',
    gradient: 'from-yellow-500/20 to-amber-500/20',
    bgLight: 'bg-yellow-500/10 text-yellow-300',
    borderColor: 'border-yellow-500/30',
    description: 'Электроэнергетика Теслы, полупроводники, GPS, спутниковая связь и возобновляемая энергетика.',
    popularTopics: ['Сеть переменного тока', 'Транзисторы', 'Интернет ARPANET', 'Литий-ионные батареи']
  },
  {
    id: 'programming',
    name: 'Программирование',
    articlesCount: '550+ статей',
    iconName: 'Code2',
    color: 'teal-400',
    gradient: 'from-teal-500/20 to-emerald-500/20',
    bgLight: 'bg-teal-500/10 text-teal-300',
    borderColor: 'border-teal-500/30',
    description: 'Языки программирования, ООП, функциональные парадигмы, Git, архитектура микросервисов и нейросети.',
    popularTopics: ['Архитектура Transformer', 'Язык C и Unix', 'World Wide Web', 'Linux и Open Source']
  }
];
