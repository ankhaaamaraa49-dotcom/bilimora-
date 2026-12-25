export type ElementCategory =
  | 'alkali'
  | 'alkaline_earth'
  | 'transition'
  | 'post_transition'
  | 'metalloid'
  | 'nonmetal'
  | 'halogen'
  | 'noble_gas'
  | 'lanthanide'
  | 'actinide';

export type ReactionMediumId = 'water' | 'hcl' | 'cuso4' | 'air_flame' | 'naoh';

export interface PeriodicElement {
  z: number;
  symbol: string;
  nameRu: string;
  mass: number;
  group: number; // 1..18 (or column index for f-block)
  period: number; // 1..7 (or 8=lanthanide, 9=actinide display row)
  category: ElementCategory;
  shells: number[];
  electronegativity?: number;
  stateAtSTP: 'solid' | 'liquid' | 'gas';
  cpkHex: string;
  reactivityNote: string;
}

export const CATEGORY_META: Record<
  ElementCategory,
  { labelRu: string; bgClass: string; borderClass: string; textClass: string; hex: string }
> = {
  alkali: {
    labelRu: 'Щелочные металлы',
    bgClass: 'bg-rose-500/18 hover:bg-rose-500/30',
    borderClass: 'border-rose-500/45',
    textClass: 'text-rose-200',
    hex: '#F43F5E',
  },
  alkaline_earth: {
    labelRu: 'Щелочноземельные',
    bgClass: 'bg-orange-500/18 hover:bg-orange-500/30',
    borderClass: 'border-orange-500/45',
    textClass: 'text-orange-200',
    hex: '#F97316',
  },
  transition: {
    labelRu: 'Переходные металлы',
    bgClass: 'bg-amber-500/16 hover:bg-amber-500/28',
    borderClass: 'border-amber-500/40',
    textClass: 'text-amber-200',
    hex: '#F59E0B',
  },
  post_transition: {
    labelRu: 'Постпереходные',
    bgClass: 'bg-emerald-500/16 hover:bg-emerald-500/28',
    borderClass: 'border-emerald-500/40',
    textClass: 'text-emerald-200',
    hex: '#10B981',
  },
  metalloid: {
    labelRu: 'Полуметаллы',
    bgClass: 'bg-teal-500/16 hover:bg-teal-500/28',
    borderClass: 'border-teal-500/40',
    textClass: 'text-teal-200',
    hex: '#14B8A6',
  },
  nonmetal: {
    labelRu: 'Неметаллы',
    bgClass: 'bg-sky-500/18 hover:bg-sky-500/30',
    borderClass: 'border-sky-500/45',
    textClass: 'text-sky-200',
    hex: '#0EA5E9',
  },
  halogen: {
    labelRu: 'Галогены',
    bgClass: 'bg-indigo-500/18 hover:bg-indigo-500/30',
    borderClass: 'border-indigo-500/45',
    textClass: 'text-indigo-200',
    hex: '#6366F1',
  },
  noble_gas: {
    labelRu: 'Инертные газы',
    bgClass: 'bg-violet-500/18 hover:bg-violet-500/30',
    borderClass: 'border-violet-500/45',
    textClass: 'text-violet-200',
    hex: '#8B5CF6',
  },
  lanthanide: {
    labelRu: 'Лантаноиды',
    bgClass: 'bg-fuchsia-500/16 hover:bg-fuchsia-500/28',
    borderClass: 'border-fuchsia-500/40',
    textClass: 'text-fuchsia-200',
    hex: '#D946EF',
  },
  actinide: {
    labelRu: 'Актиноиды',
    bgClass: 'bg-pink-500/16 hover:bg-pink-500/28',
    borderClass: 'border-pink-500/40',
    textClass: 'text-pink-200',
    hex: '#EC4899',
  },
};

export const REACTION_MEDIA: Record<
  ReactionMediumId,
  { id: ReactionMediumId; label: string; formula: string; baseHex: string; basePh: number; desc: string }
> = {
  water: {
    id: 'water',
    label: 'Дистилл. вода',
    formula: 'H₂O',
    baseHex: '#93C5FD',
    basePh: 7.0,
    desc: 'Нейтральная среда с универсальным индикатором',
  },
  hcl: {
    id: 'hcl',
    label: 'Соляная кислота',
    formula: 'HCl (1 M)',
    baseHex: '#FCA5A5',
    basePh: 0.5,
    desc: 'Сильная кислота — проверка активности металлов (выделение H₂↑)',
  },
  cuso4: {
    id: 'cuso4',
    label: 'Сульфат меди',
    formula: 'CuSO₄ (0.5 M)',
    baseHex: '#38BDF8',
    basePh: 4.8,
    desc: 'Голубой раствор ионов Cu²⁺ — реакции замещения',
  },
  air_flame: {
    id: 'air_flame',
    label: 'Горелка Бунзена (O₂)',
    formula: 'O₂ + Δ',
    baseHex: '#1E293B',
    basePh: 7.0,
    desc: 'Окрашивание пламени и горение на воздухе',
  },
  naoh: {
    id: 'naoh',
    label: 'Щёлочь (NaOH)',
    formula: 'NaOH (1 M)',
    baseHex: '#A78BFA',
    basePh: 13.5,
    desc: 'Щелочная среда — амфотерные металлы и неметаллы',
  },
};

export const PERIODIC_ELEMENTS: PeriodicElement[] = [
  // Period 1
  { z: 1, symbol: 'H', nameRu: 'Водород', mass: 1.008, group: 1, period: 1, category: 'nonmetal', shells: [1], electronegativity: 2.2, stateAtSTP: 'gas', cpkHex: '#F8FAFC', reactivityNote: 'Самый лёгкий газ; горит с кислородом, образуя воду.' },
  { z: 2, symbol: 'He', nameRu: 'Гелий', mass: 4.003, group: 18, period: 1, category: 'noble_gas', shells: [2], stateAtSTP: 'gas', cpkHex: '#D9FFFF', reactivityNote: 'Абсолютно инертен при обычных условиях; дублет 1s².' },
  // Period 2
  { z: 3, symbol: 'Li', nameRu: 'Литий', mass: 6.94, group: 1, period: 2, category: 'alkali', shells: [2, 1], electronegativity: 0.98, stateAtSTP: 'solid', cpkHex: '#CC80FF', reactivityNote: 'Плавает на воде, шипит с выделением H₂ и красит пламя в карминово-красный.' },
  { z: 4, symbol: 'Be', nameRu: 'Бериллий', mass: 9.012, group: 2, period: 2, category: 'alkaline_earth', shells: [2, 2], electronegativity: 1.57, stateAtSTP: 'solid', cpkHex: '#C2FF00', reactivityNote: 'Покрыт прочной оксидной плёнкой BeO; амфотерен.' },
  { z: 5, symbol: 'B', nameRu: 'Бор', mass: 10.81, group: 13, period: 2, category: 'metalloid', shells: [2, 3], electronegativity: 2.04, stateAtSTP: 'solid', cpkHex: '#FFB5B5', reactivityNote: 'Даёт красивое зелёное окрашивание пламени.' },
  { z: 6, symbol: 'C', nameRu: 'Углерод', mass: 12.011, group: 14, period: 2, category: 'nonmetal', shells: [2, 4], electronegativity: 2.55, stateAtSTP: 'solid', cpkHex: '#475569', reactivityNote: 'Основа органической химии; нерастворим в воде и кислотах.' },
  { z: 7, symbol: 'N', nameRu: 'Азот', mass: 14.007, group: 15, period: 2, category: 'nonmetal', shells: [2, 5], electronegativity: 3.04, stateAtSTP: 'gas', cpkHex: '#3050F8', reactivityNote: 'Тройная связь N≡N делает молекулу крайне прочной.' },
  { z: 8, symbol: 'O', nameRu: 'Кислород', mass: 15.999, group: 16, period: 2, category: 'nonmetal', shells: [2, 6], electronegativity: 3.44, stateAtSTP: 'gas', cpkHex: '#EF4444', reactivityNote: 'Сильный окислитель; поддерживает горение и дыхание.' },
  { z: 9, symbol: 'F', nameRu: 'Фтор', mass: 18.998, group: 17, period: 2, category: 'halogen', shells: [2, 7], electronegativity: 3.98, stateAtSTP: 'gas', cpkHex: '#90E050', reactivityNote: 'Самый электроотрицательный элемент (безопасен только в виртуальной модели).' },
  { z: 10, symbol: 'Ne', nameRu: 'Неон', mass: 20.18, group: 18, period: 2, category: 'noble_gas', shells: [2, 8], stateAtSTP: 'gas', cpkHex: '#B3E3F5', reactivityNote: 'Инертный газ с заполненной оболочкой; красно-оранжевое свечение в разряде.' },
  // Period 3
  { z: 11, symbol: 'Na', nameRu: 'Натрий', mass: 22.99, group: 1, period: 3, category: 'alkali', shells: [2, 8, 1], electronegativity: 0.93, stateAtSTP: 'solid', cpkHex: '#AB5CF2', reactivityNote: 'Бурно реагирует с водой (бегает по поверхности, H₂↑), жёлтое пламя.' },
  { z: 12, symbol: 'Mg', nameRu: 'Магний', mass: 24.305, group: 2, period: 3, category: 'alkaline_earth', shells: [2, 8, 2], electronegativity: 1.31, stateAtSTP: 'solid', cpkHex: '#8AFF00', reactivityNote: 'Энергично растворяется в кислотах с H₂↑; горит ослепительно белым пламенем.' },
  { z: 13, symbol: 'Al', nameRu: 'Алюминий', mass: 26.982, group: 13, period: 3, category: 'post_transition', shells: [2, 8, 3], electronegativity: 1.61, stateAtSTP: 'solid', cpkHex: '#BFA6A6', reactivityNote: 'Амфотерный металл: реагирует и с HCl, и с NaOH, выделяя водород.' },
  { z: 14, symbol: 'Si', nameRu: 'Кремний', mass: 28.085, group: 14, period: 3, category: 'metalloid', shells: [2, 8, 4], electronegativity: 1.9, stateAtSTP: 'solid', cpkHex: '#F0C8A0', reactivityNote: 'Основа микроэлектроники; растворяется в горячей щёлочи.' },
  { z: 15, symbol: 'P', nameRu: 'Фосфор', mass: 30.974, group: 15, period: 3, category: 'nonmetal', shells: [2, 8, 5], electronegativity: 2.19, stateAtSTP: 'solid', cpkHex: '#FF8000', reactivityNote: 'Горит на воздухе с белым дымом P₄O₁₀ (только виртуальная модель).' },
  { z: 16, symbol: 'S', nameRu: 'Сера', mass: 32.06, group: 16, period: 3, category: 'nonmetal', shells: [2, 8, 6], electronegativity: 2.58, stateAtSTP: 'solid', cpkHex: '#FFFF30', reactivityNote: 'Нерастворима в воде; горит красивым синим пламенем.' },
  { z: 17, symbol: 'Cl', nameRu: 'Хлор', mass: 35.45, group: 17, period: 3, category: 'halogen', shells: [2, 8, 7], electronegativity: 3.16, stateAtSTP: 'gas', cpkHex: '#1FF01F', reactivityNote: 'Жёлто-зелёный газ-окислитель (безопасное моделирование в 3D).' },
  { z: 18, symbol: 'Ar', nameRu: 'Аргон', mass: 39.948, group: 18, period: 3, category: 'noble_gas', shells: [2, 8, 8], stateAtSTP: 'gas', cpkHex: '#80D1E3', reactivityNote: 'Инертный газ; ~0.93% атмосферы Земли.' },
  // Period 4
  { z: 19, symbol: 'K', nameRu: 'Калий', mass: 39.098, group: 1, period: 4, category: 'alkali', shells: [2, 8, 8, 1], electronegativity: 0.82, stateAtSTP: 'solid', cpkHex: '#8F40D4', reactivityNote: 'Взаимодействует с водой со вспышкой (сиренево-фиолетовое пламя).' },
  { z: 20, symbol: 'Ca', nameRu: 'Кальций', mass: 40.078, group: 2, period: 4, category: 'alkaline_earth', shells: [2, 8, 8, 2], electronegativity: 1.0, stateAtSTP: 'solid', cpkHex: '#3DFF00', reactivityNote: 'Реагирует с водой с пузырьками H₂ и мутноватым Ca(OH)₂; кирпично-красное пламя.' },
  { z: 21, symbol: 'Sc', nameRu: 'Скандий', mass: 44.956, group: 3, period: 4, category: 'transition', shells: [2, 8, 9, 2], electronegativity: 1.36, stateAtSTP: 'solid', cpkHex: '#E6E6E6', reactivityNote: 'Лёгкий переходный металл; реагирует с кислотами.' },
  { z: 22, symbol: 'Ti', nameRu: 'Титан', mass: 47.867, group: 4, period: 4, category: 'transition', shells: [2, 8, 10, 2], electronegativity: 1.54, stateAtSTP: 'solid', cpkHex: '#BFC2C7', reactivityNote: 'Невероятно коррозионностойкий благодаря плёнке TiO₂.' },
  { z: 23, symbol: 'V', nameRu: 'Ванадий', mass: 50.942, group: 5, period: 4, category: 'transition', shells: [2, 8, 11, 2], electronegativity: 1.63, stateAtSTP: 'solid', cpkHex: '#A6A6AB', reactivityNote: 'Знаменит разноцветными степенями окисления (+2..+5).' },
  { z: 24, symbol: 'Cr', nameRu: 'Хром', mass: 51.996, group: 6, period: 4, category: 'transition', shells: [2, 8, 13, 1], electronegativity: 1.66, stateAtSTP: 'solid', cpkHex: '#8A99C7', reactivityNote: 'В соляной кислоте даёт голубовато-зелёный раствор Cr²⁺/Cr³⁺.' },
  { z: 25, symbol: 'Mn', nameRu: 'Марганец', mass: 54.938, group: 7, period: 4, category: 'transition', shells: [2, 8, 13, 2], electronegativity: 1.55, stateAtSTP: 'solid', cpkHex: '#9C7AC7', reactivityNote: 'Легко окисляется в кислоте до почти бесцветного Mn²⁺.' },
  { z: 26, symbol: 'Fe', nameRu: 'Железо', mass: 55.845, group: 8, period: 4, category: 'transition', shells: [2, 8, 14, 2], electronegativity: 1.83, stateAtSTP: 'solid', cpkHex: '#E06633', reactivityNote: 'Вытесняет медь из CuSO₄: раствор зеленеет (FeSO₄), оседает красная Cu!' },
  { z: 27, symbol: 'Co', nameRu: 'Кобальт', mass: 58.933, group: 9, period: 4, category: 'transition', shells: [2, 8, 15, 2], electronegativity: 1.88, stateAtSTP: 'solid', cpkHex: '#F090A0', reactivityNote: 'С кислотой образует розово-малиновые ионы Co²⁺.' },
  { z: 28, symbol: 'Ni', nameRu: 'Никель', mass: 58.693, group: 10, period: 4, category: 'transition', shells: [2, 8, 16, 2], electronegativity: 1.91, stateAtSTP: 'solid', cpkHex: '#50D050', reactivityNote: 'Медленно растворяется в HCl с образованием зелёного NiCl₂.' },
  { z: 29, symbol: 'Cu', nameRu: 'Медь', mass: 63.546, group: 11, period: 4, category: 'transition', shells: [2, 8, 18, 1], electronegativity: 1.9, stateAtSTP: 'solid', cpkHex: '#C88033', reactivityNote: 'Стоит правее H в ряду активности — с разб. HCl не реагирует; изумрудное пламя!' },
  { z: 30, symbol: 'Zn', nameRu: 'Цинк', mass: 65.38, group: 12, period: 4, category: 'transition', shells: [2, 8, 18, 2], electronegativity: 1.65, stateAtSTP: 'solid', cpkHex: '#7D80B0', reactivityNote: 'Классическая реакция: в HCl даёт ровный поток пузырьков H₂↑; амфотерен.' },
  { z: 31, symbol: 'Ga', nameRu: 'Галлий', mass: 69.723, group: 13, period: 4, category: 'post_transition', shells: [2, 8, 18, 3], electronegativity: 1.81, stateAtSTP: 'solid', cpkHex: '#C28F8F', reactivityNote: 'Плавится прямо в тёплой руке (Tпл = 29.8 °C).' },
  { z: 32, symbol: 'Ge', nameRu: 'Германий', mass: 72.63, group: 14, period: 4, category: 'metalloid', shells: [2, 8, 18, 4], electronegativity: 2.01, stateAtSTP: 'solid', cpkHex: '#668F8F', reactivityNote: 'Полупроводник; устойчив к воде и разбавленным кислотам.' },
  { z: 33, symbol: 'As', nameRu: 'Мышьяк', mass: 74.922, group: 15, period: 4, category: 'metalloid', shells: [2, 8, 18, 5], electronegativity: 2.18, stateAtSTP: 'solid', cpkHex: '#BD80E3', reactivityNote: 'Токсичный полуметалл (только безопасная симуляция).' },
  { z: 34, symbol: 'Se', nameRu: 'Селен', mass: 78.971, group: 16, period: 4, category: 'nonmetal', shells: [2, 8, 18, 6], electronegativity: 2.55, stateAtSTP: 'solid', cpkHex: '#FFA100', reactivityNote: 'Светочувствительный неметалл для фотоэлементов.' },
  { z: 35, symbol: 'Br', nameRu: 'Бром', mass: 79.904, group: 17, period: 4, category: 'halogen', shells: [2, 8, 18, 7], electronegativity: 2.96, stateAtSTP: 'liquid', cpkHex: '#A62929', reactivityNote: 'Единственный жидкий неметалл при комнатной температуре; бурый цвет.' },
  { z: 36, symbol: 'Kr', nameRu: 'Криптон', mass: 83.798, group: 18, period: 4, category: 'noble_gas', shells: [2, 8, 18, 8], electronegativity: 3.0, stateAtSTP: 'gas', cpkHex: '#5CB8D1', reactivityNote: 'Инертный газ с заполненным внешним октетом.' },
  // Key Period 5, 6, 7 elements (complete visually compelling periodic rows)
  { z: 37, symbol: 'Rb', nameRu: 'Рубидий', mass: 85.468, group: 1, period: 5, category: 'alkali', shells: [2, 8, 18, 8, 1], electronegativity: 0.82, stateAtSTP: 'solid', cpkHex: '#702EB0', reactivityNote: 'Крайне бурно реагирует с водой; малиново-красное пламя.' },
  { z: 38, symbol: 'Sr', nameRu: 'Стронций', mass: 87.62, group: 2, period: 5, category: 'alkaline_earth', shells: [2, 8, 18, 8, 2], electronegativity: 0.95, stateAtSTP: 'solid', cpkHex: '#00FF00', reactivityNote: 'Окрашивает пламя в насыщенный ало-красный цвет фейерверков.' },
  { z: 39, symbol: 'Y', nameRu: 'Иттрий', mass: 88.906, group: 3, period: 5, category: 'transition', shells: [2, 8, 18, 9, 2], electronegativity: 1.22, stateAtSTP: 'solid', cpkHex: '#94FFFF', reactivityNote: 'Применяется в сверхпроводниках и красных люминофорах.' },
  { z: 40, symbol: 'Zr', nameRu: 'Цирконий', mass: 91.224, group: 4, period: 5, category: 'transition', shells: [2, 8, 18, 10, 2], electronegativity: 1.33, stateAtSTP: 'solid', cpkHex: '#94E0E0', reactivityNote: 'Очень стойкий к кислотам и воде.' },
  { z: 41, symbol: 'Nb', nameRu: 'Ниобий', mass: 92.906, group: 5, period: 5, category: 'transition', shells: [2, 8, 18, 12, 1], electronegativity: 1.6, stateAtSTP: 'solid', cpkHex: '#73C2C9', reactivityNote: 'Сверхпроводящий тугоплавкий металл.' },
  { z: 42, symbol: 'Mo', nameRu: 'Молибден', mass: 95.95, group: 6, period: 5, category: 'transition', shells: [2, 8, 18, 13, 1], electronegativity: 2.16, stateAtSTP: 'solid', cpkHex: '#54B5B5', reactivityNote: 'Важен для жаропрочных сталей и ферментов.' },
  { z: 43, symbol: 'Tc', nameRu: 'Технеций', mass: 98, group: 7, period: 5, category: 'transition', shells: [2, 8, 18, 13, 2], electronegativity: 1.9, stateAtSTP: 'solid', cpkHex: '#3B9E9E', reactivityNote: 'Первый искусственно полученный радиоактивный элемент.' },
  { z: 44, symbol: 'Ru', nameRu: 'Рутений', mass: 101.07, group: 8, period: 5, category: 'transition', shells: [2, 8, 18, 15, 1], electronegativity: 2.2, stateAtSTP: 'solid', cpkHex: '#248F8F', reactivityNote: 'Благородный платиновый металл; катализатор.' },
  { z: 45, symbol: 'Rh', nameRu: 'Родий', mass: 102.91, group: 9, period: 5, category: 'transition', shells: [2, 8, 18, 16, 1], electronegativity: 2.28, stateAtSTP: 'solid', cpkHex: '#0A7D8C', reactivityNote: 'Рекордная отражательная способность; не тускнеет.' },
  { z: 46, symbol: 'Pd', nameRu: 'Палладий', mass: 106.42, group: 10, period: 5, category: 'transition', shells: [2, 8, 18, 18], electronegativity: 2.2, stateAtSTP: 'solid', cpkHex: '#006985', reactivityNote: 'Способен поглощать до 900 объёмов водорода.' },
  { z: 47, symbol: 'Ag', nameRu: 'Серебро', mass: 107.87, group: 11, period: 5, category: 'transition', shells: [2, 8, 18, 18, 1], electronegativity: 1.93, stateAtSTP: 'solid', cpkHex: '#C0C0C0', reactivityNote: 'Наилучший проводник электричества; не реагирует с HCl.' },
  { z: 48, symbol: 'Cd', nameRu: 'Кадмий', mass: 112.41, group: 12, period: 5, category: 'transition', shells: [2, 8, 18, 18, 2], electronegativity: 1.69, stateAtSTP: 'solid', cpkHex: '#FFD98F', reactivityNote: 'Мягкий металл (токсичен; только виртуальная модель).' },
  { z: 49, symbol: 'In', nameRu: 'Индий', mass: 114.82, group: 13, period: 5, category: 'post_transition', shells: [2, 8, 18, 18, 3], electronegativity: 1.78, stateAtSTP: 'solid', cpkHex: '#A67573', reactivityNote: 'Основа прозрачных проводящих экранов ITO.' },
  { z: 50, symbol: 'Sn', nameRu: 'Олово', mass: 118.71, group: 14, period: 5, category: 'post_transition', shells: [2, 8, 18, 18, 4], electronegativity: 1.96, stateAtSTP: 'solid', cpkHex: '#668080', reactivityNote: 'С HCl медленно выделяет водород H₂.' },
  { z: 51, symbol: 'Sb', nameRu: 'Сурьма', mass: 121.76, group: 15, period: 5, category: 'metalloid', shells: [2, 8, 18, 18, 5], electronegativity: 2.05, stateAtSTP: 'solid', cpkHex: '#9E63B5', reactivityNote: 'Хрупкий серебристый полуметалл.' },
  { z: 52, symbol: 'Te', nameRu: 'Теллур', mass: 127.6, group: 16, period: 5, category: 'metalloid', shells: [2, 8, 18, 18, 6], electronegativity: 2.1, stateAtSTP: 'solid', cpkHex: '#D47A00', reactivityNote: 'Используется в термоэлектриках и солнечных панелях.' },
  { z: 53, symbol: 'I', nameRu: 'Йод', mass: 126.9, group: 17, period: 5, category: 'halogen', shells: [2, 8, 18, 18, 7], electronegativity: 2.66, stateAtSTP: 'solid', cpkHex: '#940094', reactivityNote: 'При нагреве возгоняется в потрясающий фиолетовый пар!' },
  { z: 54, symbol: 'Xe', nameRu: 'Ксенон', mass: 131.29, group: 18, period: 5, category: 'noble_gas', shells: [2, 8, 18, 18, 8], electronegativity: 2.6, stateAtSTP: 'gas', cpkHex: '#429EB0', reactivityNote: 'Ионные двигатели космических аппаратов используют ксенон.' },
  // Period 6 (Main showcase)
  { z: 55, symbol: 'Cs', nameRu: 'Цезий', mass: 132.91, group: 1, period: 6, category: 'alkali', shells: [2, 8, 18, 18, 8, 1], electronegativity: 0.79, stateAtSTP: 'solid', cpkHex: '#57178F', reactivityNote: 'Эталон секунды (атомные часы); мгновенно реагирует с водой.' },
  { z: 56, symbol: 'Ba', nameRu: 'Барий', mass: 137.33, group: 2, period: 6, category: 'alkaline_earth', shells: [2, 8, 18, 18, 8, 2], electronegativity: 0.89, stateAtSTP: 'solid', cpkHex: '#00C900', reactivityNote: 'Даёт ярко-зелёное пламя в горелке Бунзена.' },
  { z: 57, symbol: 'La', nameRu: 'Лантан', mass: 138.91, group: 3, period: 6, category: 'lanthanide', shells: [2, 8, 18, 18, 9, 2], electronegativity: 1.1, stateAtSTP: 'solid', cpkHex: '#70D4FF', reactivityNote: 'Родоначальник ряда лантаноидов.' },
  { z: 72, symbol: 'Hf', nameRu: 'Гафний', mass: 178.49, group: 4, period: 6, category: 'transition', shells: [2, 8, 18, 32, 10, 2], electronegativity: 1.3, stateAtSTP: 'solid', cpkHex: '#4DC2FF', reactivityNote: 'Устойчивый тугоплавкий металл.' },
  { z: 73, symbol: 'Ta', nameRu: 'Тантал', mass: 180.95, group: 5, period: 6, category: 'transition', shells: [2, 8, 18, 32, 11, 2], electronegativity: 1.5, stateAtSTP: 'solid', cpkHex: '#4DA6FF', reactivityNote: 'Биосовместим и почти не растворим в кислотах.' },
  { z: 74, symbol: 'W', nameRu: 'Вольфрам', mass: 183.84, group: 6, period: 6, category: 'transition', shells: [2, 8, 18, 32, 12, 2], electronegativity: 2.36, stateAtSTP: 'solid', cpkHex: '#2194D6', reactivityNote: 'Рекордная температура плавления среди металлов (3422 °C).' },
  { z: 75, symbol: 'Re', nameRu: 'Рений', mass: 186.21, group: 7, period: 6, category: 'transition', shells: [2, 8, 18, 32, 13, 2], electronegativity: 1.9, stateAtSTP: 'solid', cpkHex: '#267DAB', reactivityNote: 'Один из самых редких элементов земной коры.' },
  { z: 76, symbol: 'Os', nameRu: 'Осмий', mass: 190.23, group: 8, period: 6, category: 'transition', shells: [2, 8, 18, 32, 14, 2], electronegativity: 2.2, stateAtSTP: 'solid', cpkHex: '#266696', reactivityNote: 'Самый плотный стабильный элемент (22.59 г/см³).' },
  { z: 77, symbol: 'Ir', nameRu: 'Иридий', mass: 192.22, group: 9, period: 6, category: 'transition', shells: [2, 8, 18, 32, 15, 2], electronegativity: 2.2, stateAtSTP: 'solid', cpkHex: '#175487', reactivityNote: 'Индикатор падения астероида Чикшулуб (мел-палеоген).' },
  { z: 78, symbol: 'Pt', nameRu: 'Платина', mass: 195.08, group: 10, period: 6, category: 'transition', shells: [2, 8, 18, 32, 17, 1], electronegativity: 2.28, stateAtSTP: 'solid', cpkHex: '#D0D0E0', reactivityNote: 'Благородный металл; не реагирует ни с водой, ни с HCl.' },
  { z: 79, symbol: 'Au', nameRu: 'Золото', mass: 196.97, group: 11, period: 6, category: 'transition', shells: [2, 8, 18, 32, 18, 1], electronegativity: 2.54, stateAtSTP: 'solid', cpkHex: '#FFD123', reactivityNote: 'Устойчиво к воде, кислороду и обычным кислотам (благодаря релятивистским эффектам 6s!).' },
  { z: 80, symbol: 'Hg', nameRu: 'Ртуть', mass: 200.59, group: 12, period: 6, category: 'transition', shells: [2, 8, 18, 32, 18, 2], electronegativity: 2.0, stateAtSTP: 'liquid', cpkHex: '#B8B8D0', reactivityNote: 'Единственный жидкий металл при 25 °C (токсична — только виртуальная модель).' },
  { z: 81, symbol: 'Tl', nameRu: 'Таллий', mass: 204.38, group: 13, period: 6, category: 'post_transition', shells: [2, 8, 18, 32, 18, 3], electronegativity: 1.62, stateAtSTP: 'solid', cpkHex: '#A6544D', reactivityNote: 'Окрашивает пламя в изумрудный цвет (только модель).' },
  { z: 82, symbol: 'Pb', nameRu: 'Свинец', mass: 207.2, group: 14, period: 6, category: 'post_transition', shells: [2, 8, 18, 32, 18, 4], electronegativity: 2.33, stateAtSTP: 'solid', cpkHex: '#575961', reactivityNote: 'Защитный экран от γ-излучения; пассивируется в HCl.' },
  { z: 83, symbol: 'Bi', nameRu: 'Висмут', mass: 208.98, group: 15, period: 6, category: 'post_transition', shells: [2, 8, 18, 32, 18, 5], electronegativity: 2.02, stateAtSTP: 'solid', cpkHex: '#9E4FB5', reactivityNote: 'Знаменит радужными ступенчатыми кристаллами.' },
  { z: 84, symbol: 'Po', nameRu: 'Полоний', mass: 209, group: 16, period: 6, category: 'post_transition', shells: [2, 8, 18, 32, 18, 6], electronegativity: 2.0, stateAtSTP: 'solid', cpkHex: '#AB5C00', reactivityNote: 'Редкий радиоактивный элемент (только теоретическая справка).' },
  { z: 85, symbol: 'At', nameRu: 'Астат', mass: 210, group: 17, period: 6, category: 'halogen', shells: [2, 8, 18, 32, 18, 7], electronegativity: 2.2, stateAtSTP: 'solid', cpkHex: '#754F45', reactivityNote: 'Редчайший галоген в природе.' },
  { z: 86, symbol: 'Rn', nameRu: 'Радон', mass: 222, group: 18, period: 6, category: 'noble_gas', shells: [2, 8, 18, 32, 18, 8], stateAtSTP: 'gas', cpkHex: '#428296', reactivityNote: 'Радиоактивный инертный газ.' },
  // Period 7 highlights
  { z: 87, symbol: 'Fr', nameRu: 'Франций', mass: 223, group: 1, period: 7, category: 'alkali', shells: [2, 8, 18, 32, 18, 8, 1], electronegativity: 0.7, stateAtSTP: 'solid', cpkHex: '#420066', reactivityNote: 'Крайне нестабильный щелочной металл (теоретический расчёт).' },
  { z: 88, symbol: 'Ra', nameRu: 'Радий', mass: 226, group: 2, period: 7, category: 'alkaline_earth', shells: [2, 8, 18, 32, 18, 8, 2], electronegativity: 0.9, stateAtSTP: 'solid', cpkHex: '#007D00', reactivityNote: 'Открыт Марией и Пьером Кюри (теоретическая справка).' },
  { z: 92, symbol: 'U', nameRu: 'Уран', mass: 238.03, group: 6, period: 7, category: 'actinide', shells: [2, 8, 18, 32, 21, 9, 2], electronegativity: 1.38, stateAtSTP: 'solid', cpkHex: '#008FFF', reactivityNote: 'Актиноид; изотоп ²³⁵U используется в ядерной энергетике (только теория).' },
];

export interface ElementDropOutcome {
  elementSymbol: string;
  medium: ReactionMediumId;
  title: string;
  equation: string;
  liquidHex: string;
  phAfter: number;
  deltaTempC: number;
  bubbleIntensity: number; // 0..1
  vaporIntensity: number; // 0..1
  flameHex?: string; // visible flash/glow when dropped!
  precipitateHex?: string;
  spontaneous: boolean;
  safetyTag: 'safe_lab' | 'virtual_only' | 'inert';
  explanation: string;
  mechanism: string;
}

import type { Language } from '../i18n/translations.ts';
import { getLocalizedElementName, getLocalizedElementNote } from '../i18n/labsTranslations.ts';

export function simulateElementDrop(
  el: PeriodicElement,
  medium: ReactionMediumId,
  lang: Language = 'ru'
): ElementDropOutcome {
  const tr = (ru: string, mn: string, en: string) =>
    lang === 'mn' ? mn : lang === 'en' ? en : ru;
  const elName = getLocalizedElementName(el, lang);
  const elNote = getLocalizedElementNote(el, lang);

  // 1. Noble gases
  if (el.category === 'noble_gas') {
    return {
      elementSymbol: el.symbol,
      medium,
      title: tr(`${elName} (${el.symbol}) — реакции нет`, `${elName} (${el.symbol}) — урвал байхгүй`, `${elName} (${el.symbol}) — no reaction`),
      equation: `${el.symbol} + ${REACTION_MEDIA[medium].formula} → ∅ (${tr('нет реакции', 'урвал явагдахгүй', 'no reaction')})`,
      liquidHex: REACTION_MEDIA[medium].baseHex,
      phAfter: REACTION_MEDIA[medium].basePh,
      deltaTempC: 0,
      bubbleIntensity: 0.14,
      vaporIntensity: 0,
      flameHex: medium === 'air_flame' ? el.cpkHex : undefined,
      spontaneous: false,
      safetyTag: 'inert',
      explanation: tr(
        `У ${elName} полностью заполнена внешняя электронная оболочка (${el.shells.join(', ')}), поэтому он не отдаёт и не принимает электроны.`,
        `${elName}-ийн гаднах электрон бүрхүүл бүрэн дүүрсэн (${el.shells.join(', ')}) тул электрон алдах буюу авахгүй.`,
        `${elName} has a completely filled outer electron shell (${el.shells.join(', ')}), so it neither donates nor accepts electrons.`
      ),
      mechanism: tr(
        'Высочайшая энергия ионизации делает химическую связь энергетически невыгодной.',
        'Иончлолын энерги маш өндөр тул химийн холбоо үүсэх нь энергийн хувьд ашиггүй.',
        'Extremely high ionization energy makes chemical bonding energetically unfavorable.'
      ),
    };
  }

  // 2. Flame test / Bunsen burner (O2 + Heat)
  if (medium === 'air_flame') {
    const flameColors: Record<string, { hex: string; desc: [string, string, string]; eq: string; dt: number }> = {
      Li: { hex: '#E11D48', desc: ['Карминово-красное пламя (671 нм)', 'Кармин-улаан дөл (671 нм)', 'Carmine-red flame (671 nm)'], eq: '4Li + O₂ → 2Li₂O', dt: 42 },
      Na: { hex: '#FACC15', desc: ['Яркое золотисто-жёлтое пламя (589 нм, D-линия)', 'Тод алтан шар дөл (589 нм, D-шугам)', 'Bright golden-yellow flame (589 nm D-line)'], eq: '4Na + O₂ → 2Na₂O / Na₂O₂', dt: 48 },
      K: { hex: '#C084FC', desc: ['Сиренево-фиолетовое пламя (766 нм)', 'Хөх ягаан дөл (766 нм)', 'Lilac-violet flame (766 nm)'], eq: 'K + O₂ → KO₂', dt: 54 },
      Rb: { hex: '#A855F7', desc: ['Красно-фиолетовое пламя', 'Улаан ягаан дөл', 'Red-violet flame'], eq: 'Rb + O₂ → RbO₂', dt: 56 },
      Cs: { hex: '#6366F1', desc: ['Сине-фиолетовое пламя', 'Хөх нил дөл', 'Blue-violet flame'], eq: 'Cs + O₂ → CsO₂', dt: 58 },
      Ca: { hex: '#EA580C', desc: ['Кирпично-оранжевое пламя', 'Тоосгон улбар шар дөл', 'Brick-orange flame'], eq: '2Ca + O₂ → 2CaO', dt: 36 },
      Sr: { hex: '#DC2626', desc: ['Насыщенное алое пламя фейерверков', 'Салютны тод час улаан дөл', 'Deep crimson fireworks flame'], eq: '2Sr + O₂ → 2SrO', dt: 38 },
      Ba: { hex: '#22C55E', desc: ['Яблочно-зелёное пламя', 'Алимны ногоон дөл', 'Apple-green flame'], eq: '2Ba + O₂ → 2BaO', dt: 36 },
      Cu: { hex: '#10B981', desc: ['Изумрудно-сине-зелёное пламя', 'Маргад хөх-ногоон дөл', 'Emerald blue-green flame'], eq: '2Cu + O₂ → 2CuO', dt: 28 },
      B: { hex: '#4ADE80', desc: ['Ярко-зелёное пламя бора', 'Борын тод ногоон дөл', 'Bright boron-green flame'], eq: '4B + 3O₂ → 2B₂O₃', dt: 34 },
      Mg: { hex: '#F8FAFC', desc: ['Ослепительно белая вспышка с УФ-свечением', 'Нүд гялбам цагаан хурц гэрэл (ХЯТ)', 'Blinding white flash with UV emission'], eq: '2Mg + O₂ → 2MgO', dt: 65 },
      S: { hex: '#3B82F6', desc: ['Васильково-синее пламя с образованием SO₂', 'Хөх дөлөөр шатаж SO₂ үүсгэнэ', 'Cornflower-blue flame yielding SO₂'], eq: 'S + O₂ → SO₂↑', dt: 32 },
      I: { hex: '#A21CAF', desc: ['Густые фиолетовые пары возгонки йода I₂', 'Иод I₂-ийн өтгөн ягаан сублимацын уур', 'Dense violet iodine I₂ sublimation vapor'], eq: tr('I₂(тв) → I₂(газ) ↑', 'I₂(хат) → I₂(хий) ↑', 'I₂(s) → I₂(g) ↑'), dt: 22 },
      C: { hex: '#F97316', desc: ['Раскаление углей с яркими искрами', 'Улайссан нүүрс хурц оч хаяна', 'Glowing embers with bright sparks'], eq: 'C + O₂ → CO₂↑', dt: 44 },
      Fe: { hex: '#F59E0B', desc: ['Золотой сноп искр раскалённой железной стружки', 'Улайссан төмрийн зоргодсын алтан оч', 'Golden shower of sparks from iron filings'], eq: '3Fe + 2O₂ → Fe₃O₄', dt: 40 },
    };
    const match = flameColors[el.symbol];
    if (match) {
      return {
        elementSymbol: el.symbol,
        medium,
        title: tr(
          `Спектральная проба: ${elName} (${el.symbol}) в пламени`,
          `Спектрийн сорил: ${elName} (${el.symbol}) дөлөнд`,
          `Flame test: ${elName} (${el.symbol})`
        ),
        equation: match.eq,
        liquidHex: match.hex,
        phAfter: 7.0,
        deltaTempC: match.dt,
        bubbleIntensity: 0.35,
        vaporIntensity: 0.85,
        flameHex: match.hex,
        spontaneous: true,
        safetyTag: el.z >= 80 || el.category === 'alkali' ? 'virtual_only' : 'safe_lab',
        explanation: tr(
          `${match.desc[0]}. Электроны ${el.symbol} возбуждаются теплом горелки и при возвращении на нижний уровень испускают фотоны строго характерной длины волны.`,
          `${match.desc[1]}. ${el.symbol}-ийн электронууд шатаагчийн дулаанаар өдөөгдөж, доод түвшинд буцахдаа онцлог долгионы урттай фотон цацаргадаг.`,
          `${match.desc[2]}. ${el.symbol} electrons get excited by burner heat and emit photons at element-specific wavelengths as they relax.`
        ),
        mechanism: tr(
          'Атомно-эмиссионный спектр: ΔE = h·ν = h·c / λ определяет точный цвет свечения.',
          'Атом цацаргалтын спектр: ΔE = h·ν = h·c / λ гэрэлтэлтийн яг өнгийг тодорхойлно.',
          'Atomic emission spectrum: ΔE = h·ν = h·c / λ sets the exact emission wavelength.'
        ),
      };
    }
  }

  // 3. Water reactions (H2O)
  if (medium === 'water') {
    if (el.category === 'alkali') {
      const heatMap: Record<string, number> = { Li: 18, Na: 32, K: 46, Rb: 56, Cs: 64, Fr: 68 };
      const flameMap: Record<string, string> = { Li: '#F43F5E', Na: '#FACC15', K: '#C084FC', Rb: '#E879F9', Cs: '#818CF8' };
      return {
        elementSymbol: el.symbol,
        medium,
        title: tr(
          `Экзотермическая реакция: ${elName} + вода`,
          `Экзотермик урвал: ${elName} + ус`,
          `Exothermic reaction: ${elName} + water`
        ),
        equation: `2${el.symbol} + 2H₂O → 2${el.symbol}OH + H₂↑ + Q`,
        liquidHex: '#EC4899',
        phAfter: 13.0,
        deltaTempC: heatMap[el.symbol] || 30,
        bubbleIntensity: 1.0,
        vaporIntensity: 0.9,
        flameHex: flameMap[el.symbol] || '#F59E0B',
        spontaneous: true,
        safetyTag: 'virtual_only',
        explanation: tr(
          `Щелочной металл ${el.symbol} мгновенно отдаёт единственный валентный электрон молекуле воды! Выделяется водород H₂↑ и образуется сильная щёлочь ${el.symbol}OH (индикатор розовеет). Чем ниже в группе, тем сильнее радиус атома и тем бурнее реакция.`,
          `Шүлтийн металл ${el.symbol} ганц валентын электроноо усны молекулд агшин зуур өгнө! H₂↑ устөрөгч ялгарч хүчтэй шүлт ${el.symbol}OH үүснэ (индикатор ягаан болно). Бүлгийн доош уруудахад атомын радиус өсөж урвал улам ширүүсдэг.`,
          `Alkali metal ${el.symbol} instantaneously donates its single valence electron to water! H₂↑ gas and strong alkali ${el.symbol}OH form (indicator turns pink). Reactivity intensifies down group IA.`
        ),
        mechanism: tr(
          'Энергия ионизации убывает сверху вниз по группе IA: Li < Na < K < Rb < Cs.',
          'Иончлолын энерги IA бүлгийн дагуу доош буурдаг: Li < Na < K < Rb < Cs.',
          'Ionization energy decreases down Group IA: Li < Na < K < Rb < Cs.'
        ),
      };
    }
    if (el.symbol === 'Ca' || el.symbol === 'Sr' || el.symbol === 'Ba') {
      return {
        elementSymbol: el.symbol,
        medium,
        title: tr(`${elName} (${el.symbol}) + вода`, `${elName} (${el.symbol}) + ус`, `${elName} (${el.symbol}) + water`),
        equation: `${el.symbol} + 2H₂O → ${el.symbol}(OH)₂ + H₂↑`,
        liquidHex: '#E879F9',
        phAfter: 11.4,
        deltaTempC: 16,
        bubbleIntensity: 0.72,
        vaporIntensity: 0.25,
        precipitateHex: '#F1F5F9',
        spontaneous: true,
        safetyTag: 'safe_lab',
        explanation: tr(
          `Металл тонет и покрывается пузырьками H₂↑. Раствор мутнеет из-за малорастворимого гидроксида ${el.symbol}(OH)₂ и становится щелочным.`,
          `Металл живж H₂↑ бөмбөлгөөр бүрхэгдэнэ. Бага уусдаг ${el.symbol}(OH)₂ гидроксид үүссэнээс уусмал булингартаж шүлтлэг болно.`,
          `The metal sinks and becomes coated in H₂↑ bubbles. Slightly soluble ${el.symbol}(OH)₂ turns the solution cloudy and alkaline.`
        ),
        mechanism: tr(
          '2 электрона s-оболочки восстанавливают протоны воды до молекулярного водорода.',
          's-бүрхүүлийн 2 электрон усны протоныг молекул устөрөгч болгон ангижруулна.',
          'Two s-shell electrons reduce water protons to molecular hydrogen gas.'
        ),
      };
    }
    if (el.symbol === 'Mg') {
      return {
        elementSymbol: el.symbol,
        medium,
        title: tr('Магний (Mg) в воде', 'Магни (Mg) усанд', 'Magnesium (Mg) in water'),
        equation: tr('Mg + 2H₂O(гор.) → Mg(OH)₂↓ + H₂↑', 'Mg + 2H₂O(хал.) → Mg(OH)₂↓ + H₂↑', 'Mg + 2H₂O(hot) → Mg(OH)₂↓ + H₂↑'),
        liquidHex: '#BAE6FD',
        phAfter: 8.8,
        deltaTempC: 3,
        bubbleIntensity: 0.22,
        vaporIntensity: 0.05,
        precipitateHex: '#E2E8F0',
        spontaneous: true,
        safetyTag: 'safe_lab',
        explanation: tr(
          'В холодной воде магний покрывается плёнкой Mg(OH)₂ и реагирует очень медленно (редкие пузырьки). При нагревании плитки скорость заметно возрастает!',
          'Хүйтэн усанд магни Mg(OH)₂ хальсаар бүрхэгдэж маш удаан урвалд орно (цөөн бөмбөлөг). Халаахад хурд нь мэдэгдэхүйц өснө!',
          'In cold water magnesium is passivated by a Mg(OH)₂ film and reacts slowly. Heating the hotplate accelerates H₂↑ evolution noticeably!'
        ),
        mechanism: tr(
          'Пассивация поверхности гидроксидом тормозит контакт металла с молекулами воды.',
          'Гадаргуугийн гидроксидын хальс металлыг усны молекултай шүргэлцэхийг саатуулна.',
          'Surface hydroxide passivation slows contact between metal and water molecules.'
        ),
      };
    }
    if (el.symbol === 'Cl' || el.symbol === 'Br' || el.symbol === 'F') {
      return {
        elementSymbol: el.symbol,
        medium,
        title: tr(`Галоген ${elName} (${el.symbol}) в воде`, `Галоген ${elName} (${el.symbol}) усанд`, `Halogen ${elName} (${el.symbol}) in water`),
        equation: el.symbol === 'F' ? '2F₂ + 2H₂O → 4HF + O₂↑' : `${el.symbol}₂ + H₂O ⇌ H${el.symbol} + H${el.symbol}O`,
        liquidHex: el.symbol === 'Br' ? '#B45309' : el.symbol === 'Cl' ? '#D9F99D' : '#6EE7B7',
        phAfter: 3.1,
        deltaTempC: el.symbol === 'F' ? 28 : 4,
        bubbleIntensity: el.symbol === 'F' ? 0.85 : 0.28,
        vaporIntensity: 0.4,
        spontaneous: true,
        safetyTag: 'virtual_only',
        explanation: tr(
          `Галоген диспропорционирует (или окисляет воду, как фтор), окрашивая раствор и делая его кислым. В реальной школьной лаборатории опыт с ${el.symbol} не проводят без вытяжного шкафа.`,
          `Галоген диспропорцлогдож (эсвэл фтор шиг усыг исэлдүүлж) уусмалыг өнгөтэй, хүчиллэг болгоно. Бодит сургуулийн лабораторид ${el.symbol}-тэй туршилтыг татах шүүгээгүйгээр хийдэггүй.`,
          `Halogens disproportionate (or oxidize water like fluorine), tinting the solution and turning it acidic (virtual fume-hood simulation for ${el.symbol}).`
        ),
        mechanism: tr(
          'Высокая электроотрицательность галогенов запускает окислительно-восстановительное равновесие.',
          'Галогенуудын өндөр цахилгаан сөрөг чанар исэлдэн-ангижрах тэнцвэрийг эхлүүлнэ.',
          'High halogen electronegativity drives redox disproportionation equilibrium.'
        ),
      };
    }
    return {
      elementSymbol: el.symbol,
      medium,
      title: tr(`${elName} (${el.symbol}) в холодной воде`, `${elName} (${el.symbol}) хүйтэн усанд`, `${elName} (${el.symbol}) in cold water`),
      equation: `${el.symbol} + H₂O → ${tr('без заметной реакции', 'мэдэгдэх урвал байхгүй', 'no noticeable reaction')}`,
      liquidHex: REACTION_MEDIA.water.baseHex,
      phAfter: 7.0,
      deltaTempC: 0,
      bubbleIntensity: 0.04,
      vaporIntensity: 0,
      precipitateHex: el.cpkHex,
      spontaneous: false,
      safetyTag: el.z >= 80 ? 'virtual_only' : 'safe_lab',
      explanation: tr(
        `При комнатной температуре ${elName} не вытесняет водород из воды: либо из-за защитной оксидной плёнки, либо из-за положения правее водорода в ряду активности. Попробуйте опустить элемент в HCl или CuSO₄!`,
        `Тасалгааны температурт ${elName} уснаас устөрөгчийг халдаггүй: хамгаалах исэл хальс эсвэл идэвхийн эгнээний байрлалаас болдог. Элементийг HCl эсвэл CuSO₄ руу хийж үзээрэй!`,
        `At room temperature ${elName} does not displace H₂ from cold water due to oxide passivation or position below hydrogen. Try HCl or CuSO₄!`
      ),
      mechanism: tr(
        'Стандартный электродный потенциал E° и энергия активации слишком высоки для H₂O.',
        'Стандарт электрод потенциал E° болон идэвхжлийн энерги H₂O-д хэт өндөр байна.',
        'Standard electrode potential E° and activation barrier are too high for cold H₂O.'
      ),
    };
  }

  // 4. Hydrochloric Acid (HCl)
  if (medium === 'hcl') {
    const activeMetals = new Set(['Li', 'Na', 'K', 'Rb', 'Cs', 'Ca', 'Sr', 'Ba', 'Mg', 'Al', 'Zn', 'Fe', 'Cr', 'Mn', 'Co', 'Ni', 'Sn', 'Sc', 'Ti', 'La']);
    if (activeMetals.has(el.symbol)) {
      const rateMap: Record<string, { b: number; dt: number; hex: string }> = {
        Li: { b: 1.0, dt: 40, hex: '#BAE6FD' },
        Na: { b: 1.0, dt: 48, hex: '#BAE6FD' },
        K: { b: 1.0, dt: 58, hex: '#BAE6FD' },
        Mg: { b: 0.92, dt: 24, hex: '#E0F2FE' },
        Al: { b: 0.68, dt: 18, hex: '#E0F2FE' },
        Zn: { b: 0.72, dt: 15, hex: '#E2E8F0' },
        Fe: { b: 0.45, dt: 10, hex: '#86EFAC' },
        Cr: { b: 0.42, dt: 9, hex: '#67E8F9' },
        Co: { b: 0.35, dt: 7, hex: '#F9A8D4' },
        Ni: { b: 0.3, dt: 6, hex: '#4ADE80' },
        Sn: { b: 0.22, dt: 4, hex: '#E2E8F0' },
      };
      const r = rateMap[el.symbol] || { b: 0.6, dt: 14, hex: '#BAE6FD' };
      const valence = ['Al', 'Cr', 'Sc', 'La'].includes(el.symbol) ? 3 : ['Li', 'Na', 'K', 'Rb', 'Cs'].includes(el.symbol) ? 1 : 2;
      const eq =
        valence === 1
          ? `2${el.symbol} + 2HCl → 2${el.symbol}Cl + H₂↑`
          : valence === 3
          ? `2${el.symbol} + 6HCl → 2${el.symbol}Cl₃ + 3H₂↑`
          : `${el.symbol} + 2HCl → ${el.symbol}Cl₂ + H₂↑`;
      return {
        elementSymbol: el.symbol,
        medium,
        title: tr(
          `Реакция замещения: ${elName} (${el.symbol}) + HCl`,
          `Халах урвал: ${elName} (${el.symbol}) + HCl`,
          `Single displacement: ${elName} (${el.symbol}) + HCl`
        ),
        equation: eq,
        liquidHex: r.hex,
        phAfter: Math.min(5.8, 0.5 + r.b * 3.8),
        deltaTempC: r.dt,
        bubbleIntensity: r.b,
        vaporIntensity: r.dt > 18 ? 0.5 : 0.15,
        spontaneous: true,
        safetyTag: ['Li', 'Na', 'K', 'Rb', 'Cs'].includes(el.symbol) ? 'virtual_only' : 'safe_lab',
        explanation: tr(
          `${elName} стоит ЛЕВЕЕ водорода в электрохимическом ряду напряжений (E° < 0 В), поэтому вытесняет H⁺ из соляной кислоты с выделением пузырьков H₂↑! Обратите внимание на цвет ионов металла в растворе.`,
          `${elName} нь цахилгаан химийн хүчдэлийн эгнээнд устөрөгчийн ЗҮҮН талд (E° < 0 В) байрлах тул давсны хүчлээс H⁺-ийг халж H₂↑ бөмбөлөг ялгаруулна! Уусмал дахь металлын ионы өнгийг ажиглаарай.`,
          `${elName} sits above hydrogen in the electrochemical series (E° < 0 V), so it displaces H⁺ from HCl producing H₂↑ bubbles! Notice the metal ion tint in solution.`
        ),
        mechanism: `${el.symbol}⁰ → ${el.symbol}ⁿ⁺ + n·e⁻  |  2H⁺ + 2e⁻ → H₂↑`,
      };
    }
    return {
      elementSymbol: el.symbol,
      medium,
      title: tr(
        `${elName} (${el.symbol}) + HCl — без выделения H₂`,
        `${elName} (${el.symbol}) + HCl — H₂ ялгарахгүй`,
        `${elName} (${el.symbol}) + HCl — no H₂ evolution`
      ),
      equation: `${el.symbol} + HCl(${tr('разб.', 'шинг.', 'dil.')}) → ∅ (${tr('нет реакции', 'урвалгүй', 'no reaction')})`,
      liquidHex: REACTION_MEDIA.hcl.baseHex,
      phAfter: 0.5,
      deltaTempC: 0,
      bubbleIntensity: 0.03,
      vaporIntensity: 0,
      precipitateHex: el.cpkHex,
      spontaneous: false,
      safetyTag: 'safe_lab',
      explanation: tr(
        `${elName} находится правее водорода (например, Cu, Ag, Au, Pt) либо является неметаллом — он не способен восстановить протоны H⁺ из разбавленной соляной кислоты.`,
        `${elName} нь устөрөгчийн баруун талд (ж.нь Cu, Ag, Au, Pt) эсвэл металл бус тул шингэлсэн давсны хүчлээс H⁺ протоныг ангижруулж чадахгүй.`,
        `${elName} lies below hydrogen (e.g., Cu, Ag, Au, Pt) or is a nonmetal — it cannot reduce H⁺ protons from dilute HCl.`
      ),
      mechanism: tr(
        'Стандартный потенциал E° > 0 В: реакция термодинамически запрещена.',
        'Стандарт потенциал E° > 0 В: урвал термодинамикийн хувьд боломжгүй.',
        'Standard potential E° > 0 V: thermodynamically non-spontaneous.'
      ),
    };
  }

  // 5. Copper(II) Sulfate (CuSO4) displacement reactions
  if (medium === 'cuso4') {
    const displacers = new Set(['Fe', 'Zn', 'Mg', 'Al', 'Mn', 'Ni', 'Co', 'Cr', 'Sn']);
    if (displacers.has(el.symbol)) {
      const hexAfter = el.symbol === 'Fe' ? '#86EFAC' : el.symbol === 'Zn' || el.symbol === 'Mg' ? '#E2E8F0' : el.symbol === 'Ni' ? '#34D399' : '#A7F3D0';
      return {
        elementSymbol: el.symbol,
        medium,
        title: tr(
          `Вытеснение меди: ${elName} (${el.symbol}) + CuSO₄`,
          `Зэсийг халах: ${elName} (${el.symbol}) + CuSO₄`,
          `Copper displacement: ${elName} (${el.symbol}) + CuSO₄`
        ),
        equation: `${el.symbol} + CuSO₄ → ${el.symbol}SO₄ + Cu↓`,
        liquidHex: hexAfter,
        phAfter: 5.2,
        deltaTempC: el.symbol === 'Mg' ? 22 : 11,
        bubbleIntensity: el.symbol === 'Mg' ? 0.45 : 0.14,
        vaporIntensity: 0.08,
        precipitateHex: '#C87444',
        spontaneous: true,
        safetyTag: 'safe_lab',
        explanation: tr(
          `Классический красивый опыт! Более активный металл ${el.symbol} вытесняет ионы меди Cu²⁺ из раствора: голубой цвет медного купороса исчезает (например, для железа раствор становится бледно-зелёным FeSO₄), а на дно колбы выпадает красно-медный осадок Cu↓.`,
          `Сонгодог гоёмсог туршилт! Илүү идэвхтэй металл ${el.symbol} уусмалаас Cu²⁺ зэсийн ионыг халж, цэнхэр өнгө арилан (төмөр үед цайвар ногоон FeSO₄ болно) колбоны ёроолд улаан-зэсэн тунадас Cu↓ бууна.`,
          `Classic redox reaction! More reactive ${el.symbol} displaces Cu²⁺ ions: blue sulfate fades (to pale-green FeSO₄ for iron) while metallic red copper Cu↓ precipitates at the bottom.`
        ),
        mechanism: `${el.symbol}⁰ + Cu²⁺ → ${el.symbol}²⁺ + Cu⁰↓`,
      };
    }
    return {
      elementSymbol: el.symbol,
      medium,
      title: tr(`${elName} (${el.symbol}) в растворе CuSO₄`, `${elName} (${el.symbol}) CuSO₄ уусмалд`, `${elName} (${el.symbol}) in CuSO₄ solution`),
      equation: `${el.symbol} + CuSO₄ → ∅`,
      liquidHex: REACTION_MEDIA.cuso4.baseHex,
      phAfter: 4.8,
      deltaTempC: 0,
      bubbleIntensity: 0.04,
      vaporIntensity: 0,
      spontaneous: false,
      safetyTag: 'safe_lab',
      explanation: tr(
        'Чтобы вытеснить медь, элемент должен стоять левее Cu в ряду активности металлов (E° < +0.34 В). Попробуйте бросить сюда Железо (Fe), Цинк (Zn) или Магний (Mg)!',
        'Зэсийг халахын тулд элемент металлын идэвхийн эгнээнд Cu-аас зүүн талд (E° < +0.34 В) байх ёстой. Төмөр (Fe), Цайр (Zn) эсвэл Магни (Mg) хийж үзээрэй!',
        'To displace copper, the metal must sit above Cu in the activity series (E° < +0.34 V). Try dropping Iron (Fe), Zinc (Zn), or Magnesium (Mg)!'
      ),
      mechanism: tr(
        'Недостаточный восстановительный потенциал для реакции Cu²⁺ → Cu⁰.',
        'Cu²⁺ → Cu⁰ урвалд ангижруулах потенциал хүрэлцэхгүй байна.',
        'Insufficient reduction potential to drive Cu²⁺ → Cu⁰.'
      ),
    };
  }

  // 6. Alkaline medium (NaOH)
  if (medium === 'naoh') {
    if (el.symbol === 'Al' || el.symbol === 'Zn' || el.symbol === 'Si' || el.symbol === 'Be') {
      return {
        elementSymbol: el.symbol,
        medium,
        title: tr(
          `Амфотерное растворение: ${elName} (${el.symbol}) + NaOH`,
          `Амфотер уусалт: ${elName} (${el.symbol}) + NaOH`,
          `Amphoteric dissolution: ${elName} (${el.symbol}) + NaOH`
        ),
        equation:
          el.symbol === 'Al'
            ? '2Al + 2NaOH + 6H₂O → 2Na[Al(OH)₄] + 3H₂↑'
            : `${el.symbol} + 2NaOH + 2H₂O → Na₂[${el.symbol}(OH)₄] + H₂↑`,
        liquidHex: '#DDD6FE',
        phAfter: 12.6,
        deltaTempC: 19,
        bubbleIntensity: 0.78,
        vaporIntensity: 0.35,
        spontaneous: true,
        safetyTag: 'safe_lab',
        explanation: tr(
          `Неожиданный факт для многих! ${elName} растворяется не только в кислоте, но и в щёлочи, образуя гидроксокомплекс и выделяя водород H₂↑.`,
          `Сонирхолтой баримт! ${elName} нь зөвхөн хүчилд төдийгүй шүлтэд уусан гидроксокомплекс үүсгэж H₂↑ устөрөгч ялгаруулдаг.`,
          `Surprising chemistry! ${elName} dissolves in strong alkali as well as acid, forming a hydroxo-complex and evolving H₂↑ gas.`
        ),
        mechanism: tr(
          'Амфотерная природа: оксидная плёнка растворяется ионами OH⁻.',
          'Амфотер шинж чанар: исэл хальс OH⁻ ионоор уусна.',
          'Amphoteric behavior: oxide film dissolves via OH⁻ coordination.'
        ),
      };
    }
    return {
      elementSymbol: el.symbol,
      medium,
      title: tr(`${elName} (${el.symbol}) + NaOH`, `${elName} (${el.symbol}) + NaOH`, `${elName} (${el.symbol}) + NaOH`),
      equation: `${el.symbol} + NaOH → ${tr('без заметной реакции', 'мэдэгдэх урвалгүй', 'no noticeable reaction')}`,
      liquidHex: REACTION_MEDIA.naoh.baseHex,
      phAfter: 13.5,
      deltaTempC: 0,
      bubbleIntensity: 0.04,
      vaporIntensity: 0,
      spontaneous: false,
      safetyTag: 'safe_lab',
      explanation: tr(
        'Большинство металлов (Fe, Cu, Mg, Au) не реагируют со щелочами. Попробуйте бросить Алюминий (Al), Цинк (Zn) или Кремний (Si)!',
        'Ихэнх металл (Fe, Cu, Mg, Au) шүлттэй урвалд ордоггүй. Хөнгөн цагаан (Al), Цайр (Zn) эсвэл Цахиур (Si) туршаад үзээрэй!',
        'Most metals (Fe, Cu, Mg, Au) do not react with alkalis. Try Aluminum (Al), Zinc (Zn), or Silicon (Si)!'
      ),
      mechanism: tr(
        'Недостаточная амфотерность оксида и гидроксида.',
        'Исэл ба гидроксидын амфотер чанар хангалтгүй.',
        'Insufficient amphoteric character of oxide/hydroxide.'
      ),
    };
  }

  return {
    elementSymbol: el.symbol,
    medium,
    title: `${elName} (${el.symbol})`,
    equation: `${el.symbol} + ${REACTION_MEDIA[medium].formula}`,
    liquidHex: REACTION_MEDIA[medium].baseHex,
    phAfter: REACTION_MEDIA[medium].basePh,
    deltaTempC: 0,
    bubbleIntensity: 0.05,
    vaporIntensity: 0,
    spontaneous: false,
    safetyTag: 'safe_lab',
    explanation: elNote,
    mechanism: `${tr('Электронная конфигурация оболочек', 'Бүрхүүлийн электрон бүтэц', 'Electron shell configuration')}: ${el.shells.join(', ')}`,
  };
}
