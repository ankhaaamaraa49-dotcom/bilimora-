import type { Language } from './translations.ts';
import type {
  ShivaBodySystemId,
  ShivaBrainLevel,
  ShivaCognitivePhase,
  ShivaEquipmentState,
  ShivaInfectionState,
  ShivaMemoryCategory,
  ShivaMemorySystemType,
} from '../types/shiva.ts';

type LocalizedTriplet = { ru: string; mn: string; en: string };

const pick = (lang: Language, t: LocalizedTriplet): string => t[lang];

export const SHIVA_DAY_PHASE_LABELS: Record<'morning' | 'day' | 'evening' | 'night', LocalizedTriplet> = {
  morning: { ru: 'Утро', mn: 'Өглөө', en: 'Morning' },
  day: { ru: 'День', mn: 'Өдөр', en: 'Day' },
  evening: { ru: 'Вечер', mn: 'Орой', en: 'Evening' },
  night: { ru: 'Ночь', mn: 'Шөнө', en: 'Night' },
};

export function getLocalizedDayPhaseLabel(
  phase: 'morning' | 'day' | 'evening' | 'night',
  lang: Language
): string {
  return pick(lang, SHIVA_DAY_PHASE_LABELS[phase] || SHIVA_DAY_PHASE_LABELS.day);
}

export const SHIVA_SPECIES_LABELS: Record<string, LocalizedTriplet> = {
  deer: { ru: 'Олень', mn: 'Буга', en: 'Deer' },
  hare: { ru: 'Заяц', mn: 'Туулай', en: 'Hare' },
  bird: { ru: 'Птица', mn: 'Шувуу', en: 'Bird' },
  wolf: { ru: 'Волк', mn: 'Чоно', en: 'Wolf' },
  bear: { ru: 'Медведь', mn: 'Баавгай', en: 'Bear' },
};

export const SHIVA_BEHAVIOR_LABELS: Record<string, LocalizedTriplet> = {
  roaming: { ru: 'патрулирует', mn: 'эргүүл хийж байна', en: 'patrolling' },
  foraging: { ru: 'добывает пищу', mn: 'идэш хайж байна', en: 'foraging' },
  resting: { ru: 'отдыхает', mn: 'амарч байна', en: 'resting' },
  fleeing: { ru: 'убегает', mn: 'зугтаж байна', en: 'fleeing' },
  alert: { ru: 'настороже', mn: 'сэрэмжилж байна', en: 'alert' },
  hunting: { ru: 'охотится', mn: 'ан хийж байна', en: 'hunting' },
};

export interface LocalizedWildlifeText {
  title: string;
  subtitle: string;
  traits: string[];
}

const WILDLIFE_LOCALIZED: Record<
  string,
  {
    title: LocalizedTriplet;
    subtitle: LocalizedTriplet;
    traits: { ru: string[]; mn: string[]; en: string[] };
  }
> = {
  'deer-1': {
    title: { ru: 'Олень Альтаир', mn: 'Алтаир буга', en: 'Stag Altair' },
    subtitle: { ru: 'Благородный самец-вожак', mn: 'Сүргийн манлай эр буга', en: 'Noble lead stag' },
    traits: {
      ru: ['Ветвистые рога (5 отростков)', 'Густая зимняя грива', 'Копытные суставы'],
      mn: ['Салаалсан эвэр (5 салаа)', 'Өвлийн өтгөн дэл', 'Туурайт үе мөч'],
      en: ['Branched 5-point antlers', 'Dense winter ruff mane', 'Articulated hoof joints'],
    },
  },
  'deer-2': {
    title: { ru: 'Лань Вега', mn: 'Вега согоо', en: 'Doe Vega' },
    subtitle: { ru: 'Грациозная пятнистая самка', mn: 'Толбот уян хатан согоо', en: 'Graceful spotted doe' },
    traits: {
      ru: ['Пятнистая меховая шерсть', 'Безрогая изящная голова', 'Крупные чуткие уши'],
      mn: ['Толбот зөөлөн үс', 'Эвэргүй нарийн толгой', 'Сонор том чих'],
      en: ['Spotted dappled coat', 'Slender antlerless head', 'Large alert ears'],
    },
  },
  'deer-3': {
    title: { ru: 'Олень Кедр', mn: 'Хуш буга', en: 'Stag Kedr' },
    subtitle: { ru: 'Таёжный молодой самец', mn: 'Тайгын залуу буга', en: 'Young taiga stag' },
    traits: {
      ru: ['Компактные рога (3 отростка)', 'Серо-бурый подшерсток', 'Светлая грудка и круп'],
      mn: ['Богино эвэр (3 салаа)', 'Саарал хүрэн ноолуур', 'Цайвар цээж ба хондлой'],
      en: ['Compact 3-point antlers', 'Grey-brown undercoat', 'Pale chest and rump patch'],
    },
  },
  'hare-1': {
    title: { ru: 'Заяц Пушок', mn: 'Хөвсгөр туулай', en: 'Hare Pushok' },
    subtitle: { ru: 'Снежный пушистый беляк', mn: 'Цагаан өвлийн чандага', en: 'Fluffy mountain hare' },
    traits: {
      ru: ['Уши-лодочки с чёрным краем', 'Пружинистые задние лапы', 'Усы и подвижный нос'],
      mn: ['Хар үзүүртэй урт чих', 'Пүршин хойд хөл', 'Сахал ба хөдөлгөөнт хамар'],
      en: ['Black-tipped spoon ears', 'Spring-loaded hind legs', 'Whiskers & twitching nose'],
    },
  },
  'hare-2': {
    title: { ru: 'Заяц Искра', mn: 'Оч туулай', en: 'Hare Iskra' },
    subtitle: { ru: 'Рыжий лесной русак', mn: 'Улаан хүрэн ойн туулай', en: 'Russet woodland hare' },
    traits: {
      ru: ['Огненно-рыжий бархатный мех', 'Янтарные глаза с бликом', 'Светлый живот и щёчки'],
      mn: ['Гал улаан хилэн үс', 'Гялалзсан хуван нүд', 'Цайвар хэвлий ба хацар'],
      en: ['Russet velvet fur', 'Amber eyes with catchlight', 'Cream belly & cheeks'],
    },
  },
  'hare-3': {
    title: { ru: 'Заяц Снежок', mn: 'Цасхан туулай', en: 'Hare Snezhok' },
    subtitle: { ru: 'Серебристо-зимний беляк', mn: 'Мөнгөлөг өвлийн туулай', en: 'Silver-winter snow hare' },
    traits: {
      ru: ['Серебристый зимний подшерсток', 'Контрастная кайма ушей', 'Пушистый многослойный хвост'],
      mn: ['Мөнгөлөг өвлийн ноос', 'Тод эмжээртэй чих', 'Хөвсгөр давхар сүүл'],
      en: ['Silver winter underfur', 'High-contrast ear tips', 'Multi-tuft cotton tail'],
    },
  },
  'bird-1': {
    title: { ru: 'Сокол Орион', mn: 'Орион шонхор', en: 'Falcon Orion' },
    subtitle: { ru: 'Хищная птица неба', mn: 'Тэнгэрийн махчин шонхор', en: 'Sky apex raptor' },
    traits: {
      ru: ['Многоперьевые серповидные крылья', 'Крючковатый клюв и восковица', 'Ястребиные когти и полосы'],
      mn: ['Олон өдтөй хадуур далавч', 'Махир хошуу ба ууц', 'Хурц сарвуу ба судал'],
      en: ['Multi-feather scythe wings', 'Hooked beak & cere', 'Raptor talons & barred plumage'],
    },
  },
  'bird-2': {
    title: { ru: 'Свиристель', mn: 'Өрөвтас шувуу', en: 'Bohemian Waxwing' },
    subtitle: { ru: 'Таёжная хохлатая птица', mn: 'Тайгын залаатай шувуу', en: 'Crested taiga songbird' },
    traits: {
      ru: ['Пышный хохолок из перьев', 'Чёрная маска и алые бляшки', 'Жёлтая кайма веерного хвоста'],
      mn: ['Өдөн сүрлэг залаа', 'Хар маск ба улаан толбо', 'Шар хөвөөтэй дэлгэмэл сүүл'],
      en: ['Swept feather crest', 'Black mask & crimson wax tips', 'Yellow-tipped fanned tail'],
    },
  },
  'bird-3': {
    title: { ru: 'Ласточка', mn: 'Хараацай', en: 'Barn Swallow' },
    subtitle: { ru: 'Стремительный летун', mn: 'Хурдан нисэгч шувуу', en: 'Swift aerial flyer' },
    traits: {
      ru: ['Иридисцентная кобальтовая спинка', 'Длинный хвост-вилочка', 'Каштановое горло'],
      mn: ['Гялалзсан хөх нуруу', 'Урт салаа сүүл', 'Хүрэн улаан хоолой'],
      en: ['Iridescent cobalt back', 'Deeply forked streamer tail', 'Chestnut throat patch'],
    },
  },
  'bird-4': {
    title: { ru: 'Синица', mn: 'Хөх бух', en: 'Great Tit' },
    subtitle: { ru: 'Певучая лесная птица', mn: 'Дууч ойн шувуухай', en: 'Melodic woodland songbird' },
    traits: {
      ru: ['Лимонная грудка с галстуком', 'Чёрная шапочка и белые щёки', 'Многослойные маховые перья'],
      mn: ['Зангиатай шар цээж', 'Хар малгай ба цагаан хацар', 'Давхар нислэгийн өд'],
      en: ['Lemon breast with black stripe', 'Black cap & white cheeks', 'Layered flight primaries'],
    },
  },
  'wolf-1': {
    title: { ru: 'Серый Волк (Север)', mn: 'Саарал Чоно (Хойд)', en: 'Grey Wolf (North)' },
    subtitle: { ru: 'Полярный альфа-хищник', mn: 'Туйлын альфа махчин', en: 'Arctic alpha predator' },
    traits: {
      ru: ['Пышный многослойный воротник', 'Суставные прыжковые лапы', 'Янтарный хищный взгляд'],
      mn: ['Өтгөн давхар хүзүүвч', 'Үетэй хурдан савар', 'Хуван хурц харц'],
      en: ['Thick layered neck ruff', 'Articulated bounding paws', 'Amber predatory gaze'],
    },
  },
  'wolf-2': {
    title: { ru: 'Волк Хребта', mn: 'Нурууны Чоно', en: 'Ridge Wolf' },
    subtitle: { ru: 'Горный охотник стаи', mn: 'Уулын сүргийн анчин', en: 'Alpine pack hunter' },
    traits: {
      ru: ['Графитовый мех с охрой', 'Рельефный череп и надбровья', 'Низкая спринтерская стойка'],
      mn: ['Бараан саарал зосон үс', 'Товгор гавал ба хөмсөг', 'Доогуур хурдан зогсолт'],
      en: ['Graphite & ochre coat', 'Sculpted brow ridges', 'Low sprinter stance'],
    },
  },
  'bear-1': {
    title: { ru: 'Бурый Медведь', mn: 'Хүрэн Баавгай', en: 'Brown Bear' },
    subtitle: { ru: 'Могучий таёжный гризли', mn: 'Тайгын хүчирхэг баавгай', en: 'Mighty taiga grizzly' },
    traits: {
      ru: ['Цельноскульптурный плечевой горб', '5 изогнутых серповидных когтей', 'Посеребрённый густой мех'],
      mn: ['Хүчирхэг мөрний бөх', '5 махир хурц сарвуу', 'Мөнгөлөг өтгөн үс'],
      en: ['Muscular shoulder hump', '5 curved sickle claws', 'Silvertipped dense grizzled fur'],
    },
  },
};

export function getLocalizedWildlifeText(
  animalId: string,
  species: string,
  fallbackName: string,
  fallbackSubtitle: string,
  fallbackTraits: string[],
  lang: Language
): LocalizedWildlifeText {
  const byId = WILDLIFE_LOCALIZED[animalId];
  if (byId) {
    return {
      title: byId.title[lang],
      subtitle: byId.subtitle[lang],
      traits: byId.traits[lang],
    };
  }
  const bySpecies = WILDLIFE_LOCALIZED[`${species}-1`];
  if (bySpecies) {
    return {
      title: lang === 'ru' ? fallbackName : bySpecies.title[lang],
      subtitle: bySpecies.subtitle[lang],
      traits: bySpecies.traits[lang],
    };
  }
  return {
    title: fallbackName,
    subtitle: fallbackSubtitle,
    traits: fallbackTraits,
  };
}

export const SHIVA_WEAPON_LABELS: Record<ShivaEquipmentState['weaponType'], LocalizedTriplet> = {
  none: { ru: 'Без оружия', mn: 'Зэвсэггүй', en: 'Unarmed' },
  club: { ru: 'Дубинка', mn: 'Бороохой', en: 'Club' },
  axe: { ru: 'Топор', mn: 'Сүх', en: 'Axe' },
  pickaxe: { ru: 'Кирка', mn: 'Зээтүү', en: 'Pickaxe' },
  spear: { ru: 'Копьё', mn: 'Жад', en: 'Spear' },
  crystal_blade: { ru: 'Стальной клинок', mn: 'Ган ир', en: 'Steel Blade' },
  pistol: { ru: 'Пистолет «Импульс-1»', mn: '«Импульс-1» гар буу', en: 'Impulse-1 Pistol' },
};

export const SHIVA_INFECTION_LABELS: Record<ShivaInfectionState['status'], LocalizedTriplet> = {
  healthy: { ru: 'Здоров (инфекций нет)', mn: 'Эрүүл (халдваргүй)', en: 'Healthy (no infection)' },
  hypothermia: { ru: 'Переохлаждение', mn: 'Хэт даарсан', en: 'Hypothermia' },
  wound_infection: { ru: 'Раневая инфекция', mn: 'Шархны халдвар', en: 'Wound Infection' },
  fever: { ru: 'Лихорадка', mn: 'Халууралт', en: 'Fever' },
  food_poisoning: { ru: 'Пищевое отравление', mn: 'Хоолны хордлого', en: 'Food Poisoning' },
};

export const SHIVA_INFECTION_SHORT: Record<ShivaInfectionState['status'], LocalizedTriplet> = {
  healthy: { ru: 'Здоров', mn: 'Эрүүл', en: 'Healthy' },
  hypothermia: { ru: 'Переохлаждение', mn: 'Хэт дааралт', en: 'Hypothermia' },
  wound_infection: { ru: 'Раневая инфекция', mn: 'Шархны халдвар', en: 'Wound Infection' },
  fever: { ru: 'Лихорадка', mn: 'Халууралт', en: 'Fever' },
  food_poisoning: { ru: 'Пищевое отравление', mn: 'Хоолны хордлого', en: 'Food Poisoning' },
};

export const SHIVA_MEMORY_CATEGORY_LABELS: Record<ShivaMemoryCategory | 'all', LocalizedTriplet> = {
  all: { ru: 'Все категории', mn: 'Бүх ангилал', en: 'All categories' },
  location: { ru: 'Локации', mn: 'Байршил', en: 'Locations' },
  animal: { ru: 'Животные', mn: 'Амьтад', en: 'Wildlife' },
  event: { ru: 'События', mn: 'Үйл явдлууд', en: 'Events' },
  observation: { ru: 'Наблюдения', mn: 'Ажиглалт', en: 'Observations' },
  conversation: { ru: 'Диалоги', mn: 'Харилцан яриа', en: 'Dialogues' },
  hypothesis: { ru: 'Гипотезы', mn: 'Таамаглал', en: 'Hypotheses' },
  research: { ru: 'Исследования', mn: 'Судалгаа', en: 'Research' },
  crafting: { ru: 'Крафт и технологии', mn: 'Бүтээл ба технологи', en: 'Crafting & Tech' },
  survival: { ru: 'Выживание и здоровье', mn: 'Амьд үлдэх ба эрүүл мэнд', en: 'Survival & Health' },
  combat: { ru: 'Охота и оборона', mn: 'Ан ба хамгаалалт', en: 'Hunting & Defense' },
};

export const SHIVA_MEMORY_SYSTEM_LABELS: Record<ShivaMemorySystemType | 'all', LocalizedTriplet> = {
  all: { ru: 'Все системы памяти', mn: 'Санах ойн бүх систем', en: 'All memory systems' },
  episodic: { ru: 'Эпизодическая', mn: 'Үйл явдлын', en: 'Episodic' },
  semantic: { ru: 'Семантическая', mn: 'Утга зүйн', en: 'Semantic' },
  procedural: { ru: 'Процедурная', mn: 'Үйлдлийн', en: 'Procedural' },
  spatial: { ru: 'Пространственная', mn: 'Орон зайн', en: 'Spatial' },
  social: { ru: 'Социальная', mn: 'Нийгмийн', en: 'Social' },
};

export const SHIVA_COGNITIVE_PHASE_LABELS: Record<ShivaCognitivePhase, LocalizedTriplet> = {
  perception: { ru: 'Восприятие', mn: 'Мэдрэхүй', en: 'Perception' },
  analysis: { ru: 'Анализ', mn: 'Шинжилгээ', en: 'Analysis' },
  memory_retrieval: { ru: 'Память', mn: 'Ой санамж', en: 'Memory' },
  goal_selection: { ru: 'Выбор цели', mn: 'Зорилго сонгох', en: 'Goal Selection' },
  planning: { ru: 'Планирование', mn: 'Төлөвлөлт', en: 'Planning' },
  action: { ru: 'Действие', mn: 'Үйлдэл', en: 'Action' },
  evaluation: { ru: 'Оценка', mn: 'Үнэлгээ', en: 'Evaluation' },
  learning: { ru: 'Адаптация', mn: 'Дасан зохицох', en: 'Adaptation' },
};

export const SHIVA_HORIZON_LABELS: Record<string, LocalizedTriplet> = {
  immediate: { ru: 'Мгновенный', mn: 'Шууд', en: 'Immediate' },
  short: { ru: 'Краткосрочный', mn: 'Богино хугацааны', en: 'Short-term' },
  long: { ru: 'Долгосрочный', mn: 'Урт хугацааны', en: 'Long-term' },
};

export const SHIVA_TECH_STAGE_NAMES: Record<number, LocalizedTriplet> = {
  1: { ru: 'Камень и дерево', mn: 'Чулуу ба мод', en: 'Stone & Timber' },
  2: { ru: 'Металлургия', mn: 'Металлурги', en: 'Metallurgy' },
  3: { ru: 'Инженерный импульс', mn: 'Инженерийн импульс', en: 'Precision Engineering' },
  4: { ru: 'Автономная база', mn: 'Бие даасан бааз', en: 'Autonomous Base' },
};

export const SHIVA_STRUCTURE_PREREQ_LABELS: Record<string, LocalizedTriplet> = {
  campfire: { ru: 'Костёр', mn: 'Түүдэг гал', en: 'Campfire' },
  workbench: { ru: 'Верстак', mn: 'Дархны ширээ', en: 'Workbench' },
  workshop: { ru: 'Мастерская', mn: 'Урлан', en: 'Workshop' },
  shelter: { ru: 'Укрытие', mn: 'Хоргодох байр', en: 'Shelter' },
  auto_turret: { ru: 'Турель', mn: 'Хамгаалах цамхаг', en: 'Auto Turret' },
};

export const SHIVA_ARMOR_LABELS: Record<number, LocalizedTriplet> = {
  0: { ru: 'Базовый титановый корпус', mn: 'Суурь титан их бие', en: 'Base Titanium Chassis' },
  1: { ru: 'Утеплённая броня (Tier 1)', mn: 'Дулаалгатай хуяг (1-р шат)', en: 'Insulated Armor (Tier 1)' },
  2: { ru: 'Железная броня (Tier 2)', mn: 'Төмөр хуяг (2-р шат)', en: 'Iron Plate Armor (Tier 2)' },
  3: { ru: 'Кристальный экзокаркас (Tier 3)', mn: 'Кристал экзо-хуяг (3-р шат)', en: 'Crystal Aegis Exoshell (Tier 3)' },
};

interface LocalizedRecipeInfo {
  name: LocalizedTriplet;
  description: LocalizedTriplet;
}

const RECIPE_TEXTS: Record<string, LocalizedRecipeInfo> = {
  recipe_stone_axe: {
    name: { ru: 'Каменный топор', mn: 'Чулуун сүх', en: 'Stone Axe' },
    description: {
      ru: 'Ускоряет заготовку леса и даёт стартовую самооборону.',
      mn: 'Мод бэлтгэх хурдыг нэмэгдүүлж, анхны өөрөө хамгаалах зэвсэг болно.',
      en: 'Speeds up timber harvesting and provides basic self-defense.',
    },
  },
  recipe_stone_pickaxe: {
    name: { ru: 'Каменная кирка', mn: 'Чулуун зээтүү', en: 'Stone Pickaxe' },
    description: {
      ru: 'Открывает добычу железной руды и кварцевых кристаллов.',
      mn: 'Төмрийн хүдэр болон кварцын талст олборлох боломж нээнэ.',
      en: 'Unlocks iron ore and quartz crystal mining.',
    },
  },
  recipe_flint_spear: {
    name: { ru: 'Охотничье копьё', mn: 'Ангийн жад', en: 'Hunting Spear' },
    description: {
      ru: 'Оружие для охоты на зайцев/оленей и отпугивания волков.',
      mn: 'Туулай, буга агнах болон чоно үргээх зэвсэг.',
      en: 'Ranged melee spear for hunting prey and fending off wolves.',
    },
  },
  recipe_campfire: {
    name: { ru: 'Построить костёр', mn: 'Түүдэг гал барих', en: 'Build Campfire' },
    description: {
      ru: 'Источник тепла ночью, защита от переохлаждения и жарка мяса.',
      mn: 'Шөнийн дулааны эх үүсвэр, хөлдөлтөөс хамгаалах ба мах шарах газар.',
      en: 'Night heat source, prevents hypothermia, and cooks raw meat.',
    },
  },
  recipe_herbal_remedy: {
    name: { ru: 'Травяной антисептик', mn: 'Ургамлын антисептик', en: 'Herbal Antiseptic' },
    description: {
      ru: 'Снимает симптомы простуды, пищевого отравления и лёгкой инфекции.',
      mn: 'Ханиад, хоолны хордлого, хөнгөн халдварын шинж тэмдгийг бууруулна.',
      en: 'Treats fever, food poisoning, and early-stage infections.',
    },
  },
  recipe_cooked_meat: {
    name: { ru: 'Приготовить жареное мясо', mn: 'Шарсан мах бэлтгэх', en: 'Cook Roasted Meat' },
    description: {
      ru: 'Термообработка добычи на костре без риска отравления.',
      mn: 'Түүдэг гал дээр хордлогын эрсдэлгүйгээр мах болгоно.',
      en: 'Cooks raw game safely over campfire without poisoning risk.',
    },
  },
  recipe_workbench: {
    name: { ru: 'Построить верстак', mn: 'Дархны ширээ барих', en: 'Build Workbench' },
    description: {
      ru: 'Необходим для сложного крафта брони, металла и механики.',
      mn: 'Хуяг, металл болон нарийн механизм бүтээхэд зайлшгүй шаардлагатай.',
      en: 'Required for crafting armor, metalwork, and precision mechanics.',
    },
  },
  recipe_shelter: {
    name: { ru: 'Построить деревянное укрытие', mn: 'Модон хоргодох байр барих', en: 'Build Timber Shelter' },
    description: {
      ru: 'Защищённый дом-укрытие в 3D-мире для безопасного сна и защиты от шторма.',
      mn: 'Аюулгүй унтах, шуурганаас хамгаалах 3D ертөнцийн хамгаалалттай байр.',
      en: 'Protected cabin in the 3D world for safe sleep and storm shelter.',
    },
  },
  recipe_leather_vest: {
    name: { ru: 'Утеплённая броня (Tier 1)', mn: 'Дулаалгатай хуяг (1-р шат)', en: 'Insulated Armor (Tier 1)' },
    description: {
      ru: 'Повышает защиту (+10) и удерживает тепло в дождь и снег.',
      mn: 'Хамгаалалтыг (+10) нэмж, бороо цасанд дулаан хадгална.',
      en: 'Adds +10 defense and retains warmth during rain and snow.',
    },
  },
  recipe_wooden_shield: {
    name: { ru: 'Укреплённый щит', mn: 'Бэхжүүлсэн бамбай', en: 'Reinforced Shield' },
    description: {
      ru: 'Дополнительный щит (+8 защиты) в левой руке Арчи.',
      mn: 'Арчигийн зүүн гарт барих нэмэлт бамбай (+8 хамгаалалт).',
      en: 'Left-hand buckler shield (+8 defense rating) for ARCHI.',
    },
  },
  recipe_smelt_iron: {
    name: { ru: 'Выплавить железный слиток', mn: 'Төмөр гулдмай хайлуулах', en: 'Smelt Iron Ingot' },
    description: {
      ru: 'Плавка железа для брони 2-го уровня, оружия и механизмов.',
      mn: '2-р шатны хуяг, зэвсэг ба механизмд зориулж төмөр хайлуулах.',
      en: 'Smelts iron ore into ingots for Tier 2 armor, blades, and mechanisms.',
    },
  },
  recipe_iron_blade: {
    name: { ru: 'Стальной клинок', mn: 'Ган ир', en: 'Steel Blade' },
    description: {
      ru: 'Мощное оружие ближнего боя с высокой прочностью.',
      mn: 'Өндөр бат бөх ойрын тулааны хүчирхэг зэвсэг.',
      en: 'High-durability close-combat blade.',
    },
  },
  recipe_iron_armor: {
    name: { ru: 'Железная броня (Tier 2)', mn: 'Төмөр хуяг (2-р шат)', en: 'Iron Plate Armor (Tier 2)' },
    description: {
      ru: 'Защитные бронепластины на корпус (+22 защиты).',
      mn: 'Их биеийн хамгаалах ган хавтан (+22 хамгаалалт).',
      en: 'Heavy torso armor plating (+22 defense rating).',
    },
  },
  recipe_antiseptic_kit: {
    name: { ru: 'Медпакет Арчи', mn: 'Арчигийн эмнэлгийн багц', en: 'ARCHI Antiseptic Kit' },
    description: {
      ru: 'Мгновенно подавляет тяжёлую инфекцию и восстанавливает здоровье.',
      mn: 'Хүнд халдварыг шууд дарж эрүүл мэндийг сэргээнэ.',
      en: 'Instantly clears severe infections and restores +30 health.',
    },
  },
  recipe_mechanical_part: {
    name: { ru: 'Собрать прецизионный узел', mn: 'Нарийн зангилаа угсрах', en: 'Assemble Precision Mechanism' },
    description: {
      ru: 'Механико-оптический блок для пистолета, генератора и турели.',
      mn: 'Гар буу, генератор ба цамхагт зориулсан механик-оптик блок.',
      en: 'Opto-mechanical core for pistol, generator, and perimeter turret.',
    },
  },
  recipe_pistol: {
    name: { ru: 'Инженерный пистолет «Импульс-1»', mn: 'Инженерийн «Импульс-1» гар буу', en: 'Engineered Impulse-1 Pistol' },
    description: {
      ru: 'Дальнобойный пистолет Арчи для защиты от хищников и точной охоты.',
      mn: 'Махчдаас хамгаалах ба оновчтой ан хийх Арчигийн алсын тусгалтай гар буу.',
      en: 'Long-range quartz-stabilized sidearm for predator defense.',
    },
  },
  recipe_pistol_ammo: {
    name: { ru: 'Картриджи к пистолету (×6)', mn: 'Гар бууны цэнэг (×6)', en: 'Pistol Cartridges (×6)' },
    description: {
      ru: 'Комплект из 6 энергетическо-кинетических зарядов для пистолета.',
      mn: 'Гар бууны 6 ширхэг эрчим хүч-кинетик цэнэгийн багц.',
      en: 'Pack of 6 kinetic-quartz rounds for the Impulse-1 pistol.',
    },
  },
  recipe_crystal_armor: {
    name: { ru: 'Кристальный экзокаркас (Tier 3)', mn: 'Кристал экзо-хуяг (3-р шат)', en: 'Crystal Aegis Exoshell (Tier 3)' },
    description: {
      ru: 'Высший уровень композитной брони (+36 защиты) с терморегуляцией.',
      mn: 'Дулаан зохицуулагчтай дээд түвшний нийлмэл хуяг (+36 хамгаалалт).',
      en: 'Top-tier composite armor (+36 defense) with active thermal regulation.',
    },
  },
  recipe_workshop: {
    name: { ru: 'Построить инженерную мастерскую', mn: 'Инженерийн урлан барих', en: 'Build Engineering Workshop' },
    description: {
      ru: 'Стационарная научная станция и база технологического развития.',
      mn: 'Суурин шинжлэх ухааны станц ба технологийн хөгжлийн бааз.',
      en: 'Permanent science lab and advanced fabrication base.',
    },
  },
  recipe_auto_turret: {
    name: { ru: 'Построить защитную турель периметра', mn: 'Периметрийн хамгаалах цамхаг барих', en: 'Build Perimeter Defense Turret' },
    description: {
      ru: 'Отпугивает и нейтрализует хищников вблизи лагеря Арчи.',
      mn: 'Арчигийн баазын ойролцоох махчин амьтдыг үргээж саармагжуулна.',
      en: 'Deters and neutralizes predators approaching ARCHI’s base.',
    },
  },
};

export function getLocalizedRecipeText(
  recipeId: string,
  fallbackName: string,
  fallbackDesc: string,
  lang: Language
): { name: string; description: string } {
  const entry = RECIPE_TEXTS[recipeId];
  if (!entry) return { name: fallbackName, description: fallbackDesc };
  return { name: entry.name[lang], description: entry.description[lang] };
}

interface LocalizedItemInfo {
  name: LocalizedTriplet;
  purpose: LocalizedTriplet;
  uses: { ru: string[]; mn: string[]; en: string[] };
}

const ITEM_TEMPLATE_TEXTS: Record<string, LocalizedItemInfo> = {
  wood: {
    name: { ru: 'Древесина', mn: 'Мод', en: 'Timber' },
    purpose: {
      ru: 'Базовый строительный материал и топливо',
      mn: 'Барилгын суурь материал ба түлш',
      en: 'Core building material and fuel',
    },
    uses: {
      ru: ['Крафт инструментов', 'Постройка укрытия', 'Разведение костра'],
      mn: ['Багаж бүтээх', 'Хоргодох байр барих', 'Түүдэг асаах'],
      en: ['Tool handles', 'Shelter framing', 'Campfire fuel'],
    },
  },
  stone: {
    name: { ru: 'Камень', mn: 'Чулуу', en: 'Stone' },
    purpose: {
      ru: 'Прочный минерал для лезвий и фундамента',
      mn: 'Ир болон сууринд зориулсан бат бөх эрдэс',
      en: 'Durable mineral for blades and foundations',
    },
    uses: {
      ru: ['Каменный топор и кирка', 'Костёр', 'Фундамент мастерской'],
      mn: ['Чулуун сүх ба зээтүү', 'Түүдэг гал', 'Урлангийн суурь'],
      en: ['Stone axe & pickaxe', 'Campfire ring', 'Workshop foundation'],
    },
  },
  iron_ore: {
    name: { ru: 'Железная руда', mn: 'Төмрийн хүдэр', en: 'Iron Ore' },
    purpose: {
      ru: 'Металлосодержащее сырьё для выплавки слитков',
      mn: 'Гулдмай хайлуулах металлын түүхий эд',
      en: 'Raw metallic ore for ingot smelting',
    },
    uses: {
      ru: ['Выплавка железного слитка на костре'],
      mn: ['Түүдэг дээр төмөр гулдмай хайлуулах'],
      en: ['Smelting iron ingots over campfire'],
    },
  },
  iron_ingot: {
    name: { ru: 'Железный слиток', mn: 'Төмөр гулдмай', en: 'Iron Ingot' },
    purpose: {
      ru: 'Обработанная сталь и конструкционный металл',
      mn: 'Боловсруулсан ган ба хийцийн металл',
      en: 'Refined steel and structural metal',
    },
    uses: {
      ru: ['Броня 2-го уровня', 'Клинок', 'Ствол пистолета и патроны'],
      mn: ['2-р шатны хуяг', 'Ган ир', 'Гар буу ба сум'],
      en: ['Tier 2 Armor', 'Steel Blade', 'Pistol assembly & cartridges'],
    },
  },
  quartz_crystal: {
    name: { ru: 'Кварцевый кристалл', mn: 'Кварцын талст', en: 'Quartz Crystal' },
    purpose: {
      ru: 'Пьезоэлектрический и оптико-энергетический резонатор',
      mn: 'Пьезоцахилгаан болон оптик-эрчим хүчний резонатор',
      en: 'Piezoelectric & opto-energetic resonator',
    },
    uses: {
      ru: ['Кристальная броня', 'Энергоячейка пистолета', 'Медпакет Арчи'],
      mn: ['Кристал хуяг', 'Гар бууны эрчим хүчний үүр', 'Эмнэлгийн багц'],
      en: ['Crystal Aegis armor', 'Pistol energy cell', 'Antiseptic kit'],
    },
  },
  berries: {
    name: { ru: 'Лесные ягоды', mn: 'Ойн жимс', en: 'Wild Berries' },
    purpose: {
      ru: 'Свежие плоды для утоления голода и лёгкой гидратации',
      mn: 'Өлсгөлөн дарж, чийгшил сэргээх шинэ жимс',
      en: 'Fresh berries for quick hunger & hydration recovery',
    },
    uses: {
      ru: ['Съесть (+18 голод, +6 жажда)', 'Целебный отвар'],
      mn: ['Идэх (+18 цатгалан, +6 цангаа)', 'Ургамлын ханд'],
      en: ['Consume (+18 hunger, +6 thirst)', 'Herbal remedy'],
    },
  },
  herb: {
    name: { ru: 'Целебная трава', mn: 'Эмийн ургамал', en: 'Medicinal Herb' },
    purpose: {
      ru: 'Растительный алкалоид с антисептическим действием',
      mn: 'Антисептик үйлчилгээтэй ургамлын алкалоид',
      en: 'Botanical alkaloid with antiseptic properties',
    },
    uses: {
      ru: ['Травяной отвар от простуды и инфекции'],
      mn: ['Ханиад, халдварын эсрэг ургамлын ханд'],
      en: ['Brewing herbal antiseptic against fever & infection'],
    },
  },
  raw_meat: {
    name: { ru: 'Сырое мясо', mn: 'Түүхий мах', en: 'Raw Meat' },
    purpose: {
      ru: 'Белковая добыча, требует приготовления на костре',
      mn: 'Уургаар баялаг олз, түүдэг дээр болгох шаардлагатай',
      en: 'Protein game cut; must be cooked over campfire',
    },
    uses: {
      ru: ['Жарка на костре в жареное мясо'],
      mn: ['Түүдэг дээр шарах'],
      en: ['Cook on campfire into roasted meat'],
    },
  },
  cooked_meat: {
    name: { ru: 'Жареное мясо', mn: 'Шарсан мах', en: 'Roasted Meat' },
    purpose: {
      ru: 'Высококалорийная безопасная пища',
      mn: 'Илчлэг өндөртэй аюулгүй хоол',
      en: 'High-calorie safe cooked meal',
    },
    uses: {
      ru: ['Съесть (+42 голод, +8 здоровье)'],
      mn: ['Идэх (+42 цатгалан, +8 эрүүл мэнд)'],
      en: ['Consume (+42 hunger, +8 health)'],
    },
  },
  hide: {
    name: { ru: 'Шкура зверя', mn: 'Амьтны арьс', en: 'Animal Hide' },
    purpose: {
      ru: 'Плотный органический утеплитель и ременной материал',
      mn: 'Нягт органик дулаалга ба оосрын материал',
      en: 'Dense organic thermal insulator & strapping',
    },
    uses: {
      ru: ['Утеплённая броня 1-го уровня', 'Обмотка рукоятей'],
      mn: ['1-р шатны дулаан хуяг', 'Бариул ороох'],
      en: ['Tier 1 Insulated Armor', 'Grip wrapping'],
    },
  },
  herbal_remedy: {
    name: { ru: 'Травяной антисептик', mn: 'Ургамлын антисептик', en: 'Herbal Antiseptic' },
    purpose: {
      ru: 'Подавляет раневые инфекции и лихорадку',
      mn: 'Шархны халдвар ба халууралтыг дарна',
      en: 'Suppresses wound infections and fever',
    },
    uses: {
      ru: ['Лечение инфекции (+65% прогресса излечения)'],
      mn: ['Халдвар эмчлэх (+65% эдгэрэлт)'],
      en: ['Treat infection (+65% cure progress)'],
    },
  },
  antiseptic_kit: {
    name: { ru: 'Медпакет Арчи', mn: 'Арчигийн эмнэлгийн багц', en: 'ARCHI Antiseptic Kit' },
    purpose: {
      ru: 'Полный био-синтетический комплект стерилизации и обогрева',
      mn: 'Ариутгал ба дулаацуулгын бүрэн био-синтетик иж бүрдэл',
      en: 'Complete bio-synthetic sterilization & warming kit',
    },
    uses: {
      ru: ['Полное излечение инфекции и +30 здоровья'],
      mn: ['Халдварыг бүрэн эмчилж +30 эрүүл мэнд нэмэх'],
      en: ['Full infection cure and +30 health'],
    },
  },
  stone_axe: {
    name: { ru: 'Каменный топор', mn: 'Чулуун сүх', en: 'Stone Axe' },
    purpose: {
      ru: 'Ускоряет рубку деревьев в 2.5 раза и даёт базовую защиту',
      mn: 'Мод огтлолтыг 2.5 дахин хурдасгаж анхны хамгаалалт өгнө',
      en: 'Fells timber 2.5× faster and offers melee defense',
    },
    uses: {
      ru: ['Добыча древесины', 'Ближний бой (урон 14)'],
      mn: ['Мод бэлтгэх', 'Ойрын тулаан (хүч 14)'],
      en: ['Wood chopping', 'Melee defense (14 dmg)'],
    },
  },
  stone_pickaxe: {
    name: { ru: 'Каменная кирка', mn: 'Чулуун зээтүү', en: 'Stone Pickaxe' },
    purpose: {
      ru: 'Необходима для эффективной добычи железа и кристаллов',
      mn: 'Төмөр ба талст олборлоход зайлшгүй хэрэгтэй',
      en: 'Essential for mining iron ore and quartz veins',
    },
    uses: {
      ru: ['Добыча руды и кристаллов', 'Защита (урон 12)'],
      mn: ['Хүдэр ба талст олборлох', 'Хамгаалалт (хүч 12)'],
      en: ['Ore & crystal mining', 'Defense (12 dmg)'],
    },
  },
  flint_spear: {
    name: { ru: 'Охотничье копьё', mn: 'Ангийн жад', en: 'Hunting Spear' },
    purpose: {
      ru: 'Удерживает дистанцию против волков и ускоряет охоту',
      mn: 'Чоноос зай барьж ан хийхийг хурдасгана',
      en: 'Keeps distance against wolves & speeds up hunting',
    },
    uses: {
      ru: ['Охота и оборона (урон 22)'],
      mn: ['Ан ба хамгаалалт (хүч 22)'],
      en: ['Hunting & defense (22 dmg)'],
    },
  },
  iron_blade: {
    name: { ru: 'Стальной клинок', mn: 'Ган ир', en: 'Steel Blade' },
    purpose: {
      ru: 'Надёжное холодное оружие ближнего боя',
      mn: 'Найдвартай ойрын тулааны хүйтэн зэвсэг',
      en: 'Reliable close-quarters steel blade',
    },
    uses: {
      ru: ['Охота и оборона (урон 32)'],
      mn: ['Ан ба хамгаалалт (хүч 32)'],
      en: ['Hunting & defense (32 dmg)'],
    },
  },
  leather_vest: {
    name: { ru: 'Утеплённая броня (Tier 1)', mn: 'Дулаалгатай хуяг (1-р шат)', en: 'Insulated Armor (Tier 1)' },
    purpose: {
      ru: 'Снижает потерю тепла и смягчает укусы зверей',
      mn: 'Дулааны алдагдлыг бууруулж амьтны хазалтыг зөөлрүүлнэ',
      en: 'Reduces heat loss and cushions animal bites',
    },
    uses: {
      ru: ['Экипировка в слот брони (+10 защиты, термоизоляция)'],
      mn: ['Хуяг өмсөх (+10 хамгаалалт, дулаан тусгаарлалт)'],
      en: ['Armor slot (+10 defense, thermal insulation)'],
    },
  },
  iron_plate_armor: {
    name: { ru: 'Железная броня (Tier 2)', mn: 'Төмөр хуяг (2-р шат)', en: 'Iron Plate Armor (Tier 2)' },
    purpose: {
      ru: 'Усиленные стальные пластины корпуса Арчи',
      mn: 'Арчигийн их биеийн хүчитгэсэн ган хавтан',
      en: 'Reinforced steel plating for ARCHI torso',
    },
    uses: {
      ru: ['Экипировка в слот брони (+22 защиты)'],
      mn: ['Хуяг өмсөх (+22 хамгаалалт)'],
      en: ['Armor slot (+22 defense)'],
    },
  },
  crystal_aegis_armor: {
    name: { ru: 'Кристальный экзокаркас (Tier 3)', mn: 'Кристал экзо-хуяг (3-р шат)', en: 'Crystal Aegis Exoshell (Tier 3)' },
    purpose: {
      ru: 'Композитная броня с кварцевой экранирующей матрицей',
      mn: 'Кварц хамгаалалтын матрицтай нийлмэл хуяг',
      en: 'Composite armor with quartz shielding matrix',
    },
    uses: {
      ru: ['Экипировка в слот брони (+36 защиты, терморегуляция)'],
      mn: ['Хуяг өмсөх (+36 хамгаалалт, дулаан зохицуулалт)'],
      en: ['Armor slot (+36 defense, thermal regulation)'],
    },
  },
  wooden_shield: {
    name: { ru: 'Укреплённый щит', mn: 'Бэхжүүлсэн бамбай', en: 'Reinforced Shield' },
    purpose: {
      ru: 'Блокирует до 35% входящего урона в бою',
      mn: 'Тулааны үед ирэх хохирлын 35%-ийг хаана',
      en: 'Blocks up to 35% of incoming combat damage',
    },
    uses: {
      ru: ['Активная защита (+8 к броне)'],
      mn: ['Идэвхтэй хамгаалалт (+8 хуяг)'],
      en: ['Active defense (+8 armor)'],
    },
  },
  mechanical_part: {
    name: { ru: 'Прецизионный узел (УСМ)', mn: 'Нарийн зангилаа (УСМ)', en: 'Precision Mechanism' },
    purpose: {
      ru: 'Затворный и пружинно-клапанный механизм точной механики',
      mn: 'Нарийн механикийн түгжээ болон пүрш-хавхлагын механизм',
      en: 'Bolt and spring-valve precision mechanical unit',
    },
    uses: {
      ru: ['Сборка пистолета', 'Сборка автотурели и генератора'],
      mn: ['Гар буу угсрах', 'Цамхаг ба генератор угсрах'],
      en: ['Pistol assembly', 'Turret & generator build'],
    },
  },
  engineered_pistol: {
    name: { ru: 'Инженерный пистолет «Импульс-1»', mn: 'Инженерийн «Импульс-1» гар буу', en: 'Engineered Impulse-1 Pistol' },
    purpose: {
      ru: 'Дальнобойное компактное оружие с кварцевым стабилизатором',
      mn: 'Кварц тогтворжуулагчтай алсын тусгалтай авсаархан зэвсэг',
      en: 'Long-range compact sidearm with quartz stabilizer',
    },
    uses: {
      ru: ['Дистанционная охота и защита (урон 48, дальность 6.5м)'],
      mn: ['Алсын ан ба хамгаалалт (хүч 48, зай 6.5м)'],
      en: ['Ranged hunting & defense (48 dmg, 6.5m reach)'],
    },
  },
  pistol_ammo: {
    name: { ru: 'Картриджи к пистолету', mn: 'Гар бууны цэнэг', en: 'Pistol Cartridges' },
    purpose: {
      ru: 'Боезапас для инженерного пистолета Арчи',
      mn: 'Арчигийн инженерийн гар бууны сум',
      en: 'Ammunition cells for ARCHI’s Impulse-1 pistol',
    },
    uses: {
      ru: ['Боеприпас (1 выстрел = 1 картридж)'],
      mn: ['Сум (1 буудалт = 1 цэнэг)'],
      en: ['Ammo (1 shot = 1 cartridge)'],
    },
  },
};

export function getLocalizedItemText(
  templateId: string,
  fallbackName: string,
  fallbackPurpose: string,
  fallbackUses: string[],
  lang: Language
): { name: string; purpose: string; uses: string[] } {
  const entry = ITEM_TEMPLATE_TEXTS[templateId];
  if (!entry) return { name: fallbackName, purpose: fallbackPurpose, uses: fallbackUses };
  return {
    name: entry.name[lang],
    purpose: entry.purpose[lang],
    uses: entry.uses[lang],
  };
}

export function getLocalizedItemName(templateId: string, fallbackName: string, lang: Language): string {
  return ITEM_TEMPLATE_TEXTS[templateId]?.name[lang] || fallbackName;
}

export function getLocalizedStructureName(kind: string, fallbackName: string, lang: Language): string {
  return SHIVA_STRUCTURE_PREREQ_LABELS[kind]?.[lang] || fallbackName;
}

export const SHIVA_BODY_SYSTEM_META: Record<
  ShivaBodySystemId,
  { label: LocalizedTriplet; color: string; shortDesc: LocalizedTriplet }
> = {
  skeleton: {
    label: { ru: 'Каркас', mn: 'Араг яс', en: 'Frame' },
    color: '#94A3B8',
    shortDesc: {
      ru: 'Титановый позвоночник, рёберный каркас, амортизаторы и шарниры.',
      mn: 'Титан нуруу, хавирганы хүрээ, амортизатор ба үе мөч.',
      en: 'Titanium spine, rib cage, hydraulic dampers, and ball joints.',
    },
  },
  neural: {
    label: { ru: 'Нейрошина', mn: 'Мэдрэлийн шугам', en: 'Neural Bus' },
    color: '#7C3AED',
    shortDesc: {
      ru: 'Краниальный мозг, спинной ствол и оптоволоконная периферия.',
      mn: 'Гавлын тархи, нугасны гол ба шилэн кабелийн сүлжээ.',
      en: 'Cranial brain dome, spinal trunk, and fiber-optic periphery.',
    },
  },
  energy: {
    label: { ru: 'Питание', mn: 'Эрчим хүч', en: 'Power Core' },
    color: '#D97706',
    shortDesc: {
      ru: 'Многокольцевой реакторный модуль и силовые шины 48В.',
      mn: 'Олон цагирагт реактор болон 48В тэжээлийн шугам.',
      en: 'Multi-ring reactor core and 48V copper power buses.',
    },
  },
  circulation: {
    label: { ru: 'Циркуляция', mn: 'Эргэлт', en: 'Circulation' },
    color: '#0891B2',
    shortDesc: {
      ru: 'Двухконтурный насос и магистраль диэлектрического хладагента.',
      mn: 'Хоёр хэлхээт шахуурга ба диэлектрик хөргөгчийн шугам.',
      en: 'Dual-loop peristaltic pump and dielectric coolant lines.',
    },
  },
  sensor: {
    label: { ru: 'Сенсоры', mn: 'Мэдрэгч', en: 'Sensors' },
    color: '#0284C7',
    shortDesc: {
      ru: 'Бинокулярная оптика с ирис-оправами, LiDAR и акустические массивы.',
      mn: 'Солонгон хүрээтэй хос оптик, LiDAR ба акустик массив.',
      en: 'Binocular iris optics, LiDAR scanner, and acoustic telemetry fins.',
    },
  },
  computing: {
    label: { ru: 'Вычислитель', mn: 'Тооцоолуур', en: 'Compute' },
    color: '#4F46E5',
    shortDesc: {
      ru: 'Тензорные лезвия с медными теплоотводами и оптическим интерфейсом.',
      mn: 'Зэс дулаан шингээгчтэй тензор хавтан ба оптик интерфэйс.',
      en: 'Tensor blades with copper heatspreaders and optical interconnects.',
    },
  },
  cooling: {
    label: { ru: 'Охлаждение', mn: 'Хөргөлт', en: 'Cooling' },
    color: '#06B6D4',
    shortDesc: {
      ru: 'Ребристый теплообменник, теплотрубки и двойные турбовентиляторы.',
      mn: 'Хавиргат дулаан солилцуур, дулааны хоолой ба хос турбо сэнс.',
      en: 'Finned heat exchanger, copper heatpipes, and twin turbo fans.',
    },
  },
};

export interface LocalizedBodyPartText {
  label: string;
  systemLabel: string;
  description: string;
  telemetryNote: string;
}

const BODY_PART_LOCALIZED: Record<
  string,
  {
    label: LocalizedTriplet;
    systemLabel: LocalizedTriplet;
    description: LocalizedTriplet;
    telemetryNote: LocalizedTriplet;
  }
> = {
  'leg-skel-0': {
    label: {
      ru: 'Левая опора, демпфер и коленный редуктор',
      mn: 'Зүүн тулгуур, амортизатор ба өвдөгний редуктор',
      en: 'Left Strut, Damper & Knee Actuator',
    },
    systemLabel: { ru: 'Каркас', mn: 'Араг яс', en: 'Frame' },
    description: {
      ru: 'Двойная титановая голень, хромированный шток амортизатора, тормозная гидролиния и раздельная стопа.',
      mn: 'Хос титан шилбэ, хром амортизатор, гидравлик тоормос ба хуваагдмал тавхай.',
      en: 'Dual titanium shin struts, chrome damper rod, hydraulic line, and split articulated foot.',
    },
    telemetryNote: { ru: 'Ход: 140 мм', mn: 'Зай: 140 мм', en: 'Travel: 140 mm' },
  },
  'leg-skel-1': {
    label: {
      ru: 'Правая опора, демпфер и коленный редуктор',
      mn: 'Баруун тулгуур, амортизатор ба өвдөгний редуктор',
      en: 'Right Strut, Damper & Knee Actuator',
    },
    systemLabel: { ru: 'Каркас', mn: 'Араг яс', en: 'Frame' },
    description: {
      ru: 'Двойная титановая голень, хромированный шток амортизатора, тормозная гидролиния и раздельная стопа.',
      mn: 'Хос титан шилбэ, хром амортизатор, гидравлик тоормос ба хуваагдмал тавхай.',
      en: 'Dual titanium shin struts, chrome damper rod, hydraulic line, and split articulated foot.',
    },
    telemetryNote: { ru: 'Ход: 140 мм', mn: 'Зай: 140 мм', en: 'Travel: 140 mm' },
  },
  'leg-shell-0': {
    label: {
      ru: 'Левая керамическая броня ног',
      mn: 'Зүүн хөлийн керамик хуяг',
      en: 'Left Ceramic Leg Armor',
    },
    systemLabel: { ru: 'Внешняя оболочка', mn: 'Гадна бүрхүүл', en: 'Outer Shell' },
    description: {
      ru: 'Многопанельные щитки с сервисной расшивкой, наколенный щит и амортизирующая манжета.',
      mn: 'Олон хавтант хамгаалалт, өвдөгний бамбай ба зөөлрүүлэгч манжет.',
      en: 'Multi-panel contoured greaves, patella guard, and shock-absorbing ankle cuff.',
    },
    telemetryNote: { ru: 'Класс IP68', mn: 'IP68 хамгаалалт', en: 'IP68 Rated' },
  },
  'leg-shell-1': {
    label: {
      ru: 'Правая керамическая броня ног',
      mn: 'Баруун хөлийн керамик хуяг',
      en: 'Right Ceramic Leg Armor',
    },
    systemLabel: { ru: 'Внешняя оболочка', mn: 'Гадна бүрхүүл', en: 'Outer Shell' },
    description: {
      ru: 'Многопанельные щитки с сервисной расшивкой, наколенный щит и амортизирующая манжета.',
      mn: 'Олон хавтант хамгаалалт, өвдөгний бамбай ба зөөлрүүлэгч манжет.',
      en: 'Multi-panel contoured greaves, patella guard, and shock-absorbing ankle cuff.',
    },
    telemetryNote: { ru: 'Класс IP68', mn: 'IP68 хамгаалалт', en: 'IP68 Rated' },
  },
  'spine-skeleton': {
    label: {
      ru: 'Позвоночный столб, лопатки и грудная рама',
      mn: 'Нурууны багана, дал ба цээжний хүрээ',
      en: 'Spinal Column, Scapulae & Rib Frame',
    },
    systemLabel: { ru: 'Каркас', mn: 'Араг яс', en: 'Frame' },
    description: {
      ru: '7 позвонков с остистыми отростками, телескопические приводы талии, лопатки и титановые рёбра.',
      mn: '7 нугалмай, бүсэлхийн телескоп хөтлөгч, дал ба титан хавирга.',
      en: '7 articulated vertebrae, telescopic waist actuators, dorsal scapulae, and titanium ribs.',
    },
    telemetryNote: { ru: 'Нагрузка: 420 Н·м', mn: 'Ачаалал: 420 Н·м', en: 'Load: 420 N·m' },
  },
  'energy-core': {
    label: {
      ru: 'Гексагональное реакторное ядро питания',
      mn: 'Зургаан өнцөгт эрчим хүчний реактор',
      en: 'Hexagonal Reactor Power Core',
    },
    systemLabel: { ru: 'Питание', mn: 'Эрчим хүч', en: 'Power Core' },
    description: {
      ru: 'Магнито-турбинный генератор с 6 катушками индукции и двойной медной шиной 48В.',
      mn: '6 индукцийн ороомогтой соронзон-турбин генератор ба хос 48В зэс шугам.',
      en: 'Magneto-turbine generator with 6 induction coils and dual 48V copper rails.',
    },
    telemetryNote: { ru: 'Выход: 48.2 В · КПД 96%', mn: 'Гаралт: 48.2 В · АҮК 96%', en: 'Output: 48.2 V · 96% Eff' },
  },
  'circulation-loop': {
    label: {
      ru: 'Контур циркуляции хладагента',
      mn: 'Хөргөгчийн эргэлтийн хэлхээ',
      en: 'Coolant Circulation Loop',
    },
    systemLabel: { ru: 'Циркуляция', mn: 'Эргэлт', en: 'Circulation' },
    description: {
      ru: 'Перистальтический насос и магистрали теплоносителя с 8 активными импульсами потока.',
      mn: 'Перистальтик шахуурга ба урсгалын 8 идэвхтэй импульстэй дулаан дамжуулах шугам.',
      en: 'Peristaltic pump and thermal manifolds with 8 active flow pulses.',
    },
    telemetryNote: { ru: 'Поток: 2.8 л/мин', mn: 'Урсгал: 2.8 л/мин', en: 'Flow: 2.8 L/min' },
  },
  'neural-bus': {
    label: {
      ru: 'Нервная оптоволоконная система',
      mn: 'Шилэн кабелийн мэдрэлийн систем',
      en: 'Fiber-Optic Neural Bus',
    },
    systemLabel: { ru: 'Нейрошина', mn: 'Мэдрэлийн шугам', en: 'Neural Bus' },
    description: {
      ru: 'Двухполушарный краниальный мозг с рельефной корой, мозжечок и спинальная шина.',
      mn: 'Атираат гадаргуутай хос тархи, бага тархи ба нурууны мэдрэлийн шугам.',
      en: 'Dual-hemisphere cranial brain with cortical sulci, cerebellum, and spinal trunk.',
    },
    telemetryNote: { ru: 'Пропуск: 120 Гбит/с', mn: 'Хурд: 120 Гбит/с', en: 'Bandwidth: 120 Gbps' },
  },
  'compute-rack': {
    label: {
      ru: 'Вычислительный тензорный блок',
      mn: 'Тензор тооцоолох блок',
      en: 'Tensor Compute Blade Rack',
    },
    systemLabel: { ru: 'Вычислитель', mn: 'Тооцоолуур', en: 'Compute' },
    description: {
      ru: 'Скошенные тензорные лезвия с медными шинами, хромированным мостом и оптической петлёй.',
      mn: 'Зэс шугам, хром гүүр ба оптик гогцоотой тензор тооцоолох хавтангууд.',
      en: 'Beveled tensor blades with copper rails, chrome bridge, and optical loopback.',
    },
    telemetryNote: { ru: 'Произв.: 240 TOPS', mn: 'Хүчин чадал: 240 TOPS', en: 'Peak: 240 TOPS' },
  },
  'cooling-fins': {
    label: {
      ru: 'Радиаторный блок и турбовентиляторы',
      mn: 'Радиатор ба турбо сэнсний блок',
      en: 'Radiator Array & Turbo Fans',
    },
    systemLabel: { ru: 'Охлаждение', mn: 'Хөргөлт', en: 'Cooling' },
    description: {
      ru: '11-пластинчатый теплообменник, медная теплотрубка и два активных 6-лопастных кулера.',
      mn: '11 хавтант дулаан солилцуур, зэс хоолой ба хоёр 6-далбаат сэнс.',
      en: '11-fin heat exchanger, copper vapor pipe, and twin 6-blade turbo coolers.',
    },
    telemetryNote: { ru: '4 200 об/мин', mn: '4 200 эрг/мин', en: '4,200 RPM' },
  },
  'thoracic-window': {
    label: {
      ru: 'Сапфировое окно реактора',
      mn: 'Реакторын индранил цонх',
      en: 'Sapphire Reactor Viewport',
    },
    systemLabel: { ru: 'Внешняя оболочка', mn: 'Гадна бүрхүүл', en: 'Outer Shell' },
    description: {
      ru: 'Бронированный кварцевый иллюминатор с титановым ободом и тремя защитными рёбрами.',
      mn: 'Титан хүрээтэй, гурван хамгаалалтын хавиргатай хуягласан кварц цонх.',
      en: 'Armored quartz viewport framed with a titanium bezel and triple guard ribs.',
    },
    telemetryNote: { ru: 'Защита: Сапфир', mn: 'Хамгаалалт: Индранил', en: 'Shield: Sapphire' },
  },
  'fiber-cables': {
    label: {
      ru: 'Оптоволоконные силовые жгуты',
      mn: 'Шилэн кабелийн хүчний багц',
      en: 'Armored Fiber-Optic Harnesses',
    },
    systemLabel: { ru: 'Нейрошина', mn: 'Мэдрэлийн шугам', en: 'Neural Bus' },
    description: {
      ru: 'Армированные каналы питания и телеметрии, соединяющие реактор с плечами и куполом.',
      mn: 'Реакторыг мөр болон гавлын бөмбөгөртэй холбох тэжээл ба телеметрийн суваг.',
      en: 'Armored telemetry & power conduits linking core reactor to shoulders and dome.',
    },
    telemetryNote: { ru: 'Задержка: 0.18 мс', mn: 'Саатал: 0.18 мс', en: 'Latency: 0.18 ms' },
  },
  'dorsal-vents': {
    label: {
      ru: 'Дорсальные воздухозаборники и сопла',
      mn: 'Нурууны агаар сорогч ба цорго',
      en: 'Dorsal Air Intakes & Cowls',
    },
    systemLabel: { ru: 'Охлаждение', mn: 'Хөргөлт', en: 'Cooling' },
    description: {
      ru: 'Парные профилированные каналы отвода тепла с оптоиндикаторами нагрузки.',
      mn: 'Ачааллын оптик заагчтай хос дулаан гадагшлуулах суваг.',
      en: 'Twin sculpted thermal exhaust ducts with optical load status strips.',
    },
    telemetryNote: { ru: 'Темп.: 36.4°C', mn: 'Темп.: 36.4°C', en: 'Temp: 36.4°C' },
  },
  'chest-plate-l': {
    label: {
      ru: 'Левая грудная бронепанель',
      mn: 'Цээжний зүүн хуяг',
      en: 'Left Ceramic Chest Plate',
    },
    systemLabel: { ru: 'Внешняя оболочка', mn: 'Гадна бүрхүүл', en: 'Outer Shell' },
    description: {
      ru: 'Многослойная керамическая панель грудного отсека со скошенными кромками и креплениями.',
      mn: 'Налуу ирмэг ба бэхэлгээтэй цээжний олон давхаргат керамик хавтан.',
      en: 'Multi-layer beveled ceramic thoracic armor panel with magnetic latches.',
    },
    telemetryNote: { ru: 'Магнитный замок', mn: 'Соронзон түгжээ', en: 'Magnetic Lock' },
  },
  'chest-plate-r': {
    label: {
      ru: 'Правая грудная бронепанель',
      mn: 'Цээжний баруун хуяг',
      en: 'Right Ceramic Chest Plate',
    },
    systemLabel: { ru: 'Внешняя оболочка', mn: 'Гадна бүрхүүл', en: 'Outer Shell' },
    description: {
      ru: 'Многослойная керамическая панель грудного отсека со скошенными кромками и креплениями.',
      mn: 'Налуу ирмэг ба бэхэлгээтэй цээжний олон давхаргат керамик хавтан.',
      en: 'Multi-layer beveled ceramic thoracic armor panel with magnetic latches.',
    },
    telemetryNote: { ru: 'Магнитный замок', mn: 'Соронзон түгжээ', en: 'Magnetic Lock' },
  },
  'head-cranium': {
    label: {
      ru: 'Краниальный оптический шлем',
      mn: 'Гавлын оптик дуулга',
      en: 'Cranial Optical Dome & Helmet',
    },
    systemLabel: { ru: 'Внешняя оболочка', mn: 'Гадна бүрхүүл', en: 'Outer Shell' },
    description: {
      ru: 'Титановый обод купола, шейные сервотяги и сапфировая сфера, открывающая мозг.',
      mn: 'Титан хүрээ, хүзүүний серво татуурга ба тархийг харуулах индранил бөмбөгөр.',
      en: 'Titanium cranial halo rim, cervical servo pistons, and sapphire dome revealing the brain.',
    },
    telemetryNote: { ru: 'Экран ЭМИ: активен', mn: 'ЭМИ хамгаалалт: идэвхтэй', en: 'EMI Shield: Active' },
  },
  'sensor-visor': {
    label: {
      ru: 'Сенсорный визор, антенны и массив датчиков',
      mn: 'Мэдрэгч визор, антен ба датчикийн массив',
      en: 'Sensor Visor, Antennas & Optic Array',
    },
    systemLabel: { ru: 'Сенсоры', mn: 'Мэдрэгч', en: 'Sensors' },
    description: {
      ru: 'Оптические камеры с титановыми ирис-кольцами, LiDAR и боковые антенны телеметрии.',
      mn: 'Титан цагирагтай оптик камер, LiDAR ба хажуугийн телеметрийн антен.',
      en: 'Dual iris-ring optical cameras, chest radar, LiDAR, and side telemetry antennas.',
    },
    telemetryNote: { ru: 'Захват: 360°', mn: 'Хамрах хүрээ: 360°', en: 'FOV: 360°' },
  },
  'arm-l': {
    label: {
      ru: 'Левая рука-манипулятор (3-фаланговая кисть)',
      mn: 'Зүүн манипулятор гар (3 үет сарвуу)',
      en: 'Left Manipulator Arm (3-Phalanx Hand)',
    },
    systemLabel: { ru: 'Внешняя оболочка', mn: 'Гадна бүрхүүл', en: 'Outer Shell' },
    description: {
      ru: 'Многосуставной манипулятор с поршнем бицепса, локтевым редуктором и 3-фаланговыми пальцами.',
      mn: 'Хоёр толгойтын поршень, тохойн редуктор ба 3 үет хуруутай олон үет гар.',
      en: 'Multi-jointed arm with bicep piston, rotary elbow drum, and 3-phalanx fingers.',
    },
    telemetryNote: { ru: 'Степеней свободы: 14', mn: 'Чөлөөний зэрэг: 14', en: '14 Degrees of Freedom' },
  },
  'arm-r': {
    label: {
      ru: 'Правая рука-манипулятор (3-фаланговая кисть)',
      mn: 'Баруун манипулятор гар (3 үет сарвуу)',
      en: 'Right Manipulator Arm (3-Phalanx Hand)',
    },
    systemLabel: { ru: 'Внешняя оболочка', mn: 'Гадна бүрхүүл', en: 'Outer Shell' },
    description: {
      ru: 'Многосуставной манипулятор с поршнем бицепса, локтевым редуктором и 3-фаланговыми пальцами.',
      mn: 'Хоёр толгойтын поршень, тохойн редуктор ба 3 үет хуруутай олон үет гар.',
      en: 'Multi-jointed arm with bicep piston, rotary elbow drum, and 3-phalanx fingers.',
    },
    telemetryNote: { ru: 'Степеней свободы: 14', mn: 'Чөлөөний зэрэг: 14', en: '14 Degrees of Freedom' },
  },
};

export function getLocalizedBodyPart(
  id: string,
  fallback: LocalizedBodyPartText,
  lang: Language
): LocalizedBodyPartText {
  const entry = BODY_PART_LOCALIZED[id];
  if (!entry) return fallback;
  return {
    label: entry.label[lang],
    systemLabel: entry.systemLabel[lang],
    description: entry.description[lang],
    telemetryNote: entry.telemetryNote[lang],
  };
}

export const SHIVA_BRAIN_LEVEL_META: Record<
  ShivaBrainLevel,
  { code: LocalizedTriplet; label: LocalizedTriplet; hint: LocalizedTriplet }
> = {
  1: {
    code: { ru: 'Уровень 1 · Весь мозг', mn: 'Түвшин 1 · Бүтэн тархи', en: 'Level 1 · Whole Brain' },
    label: { ru: 'Весь мозг', mn: 'Бүтэн тархи', en: 'Whole Brain' },
    hint: {
      ru: 'Многослойная кора с бороздами, гиппокамп, мозолистое тело, пучки белого вещества, мозжечок и колебания коры.',
      mn: 'Атираат гадаргуу, гиппокамп, эвэрлэг бие, цагаан бодис, бага тархи ба гадрын хэлбэлзэл.',
      en: 'Multi-layered gyri cortex, hippocampus, corpus callosum, white matter tracts, cerebellum & cortical waves.',
    },
  },
  2: {
    code: { ru: 'Уровень 2 · Области мозга', mn: 'Түвшин 2 · Тархины бүсүүд', en: 'Level 2 · Brain Regions' },
    label: { ru: 'Области мозга', mn: 'Тархины бүсүүд', en: 'Brain Regions' },
    hint: {
      ru: 'Функциональные домены в геодезических каркасах: рассуждение, память, сенсорика, рефлексия и моторика.',
      mn: 'Геодезийн торонд байрлах үүргийн бүсүүд: сэтгэлгээ, санах ой, мэдрэхүй, эргэцүүлэл ба хөдөлгөөн.',
      en: 'Functional domains inside geodesic cages: reasoning, memory, sensory, reflection, and motor control.',
    },
  },
  3: {
    code: { ru: 'Уровень 3 · Нейросеть', mn: 'Түвшин 3 · Мэдрэлийн сүлжээ', en: 'Level 3 · Neural Network' },
    label: { ru: 'Нейронная сеть', mn: 'Мэдрэлийн сүлжээ', en: 'Neural Network' },
    hint: {
      ru: 'Кристаллические ретрансляторы, объёмные магистральные фасцикулы и 40 импульсов потенциала действия.',
      mn: 'Кристал дамжуулагч зангилаа, төв мэдрэлийн багц ба 40 үйлчлэлийн потенциалын импульс.',
      en: 'Crystalline relay hubs, volumetric white-matter fascicles, and 40 traveling action potential pulses.',
    },
  },
  4: {
    code: { ru: 'Уровень 4 · Нейроны', mn: 'Түвшин 4 · Нейронууд', en: 'Level 4 · Neurons' },
    label: { ru: 'Нейроны', mn: 'Нейронууд', en: 'Neurons' },
    hint: {
      ru: 'Пирамидальные сомы с ядрышком, ветвящиеся дендриты с шипиками, миелиновые муфты и перехваты Ранвье.',
      mn: 'Бөөмтэй пирамид их бие, салаалсан дендрит, миелин бүрхүүл ба Ранвьегийн тасархай.',
      en: 'Pyramidal somas with nucleolus, branching dendritic arbors, myelin sheaths, and nodes of Ranvier.',
    },
  },
  5: {
    code: { ru: 'Уровень 5 · Синапсы', mn: 'Түвшин 5 · Синапсууд', en: 'Level 5 · Synapses' },
    label: { ru: 'Синапсы', mn: 'Синапсууд', en: 'Synapses' },
    hint: {
      ru: 'Синаптическая щель с митохондриями, активной зоной, пентамерными ионными каналами и везикулами.',
      mn: 'Митохондри, идэвхтэй бүс, пентамер ионы суваг ба везикул бүхий синаптик завсар.',
      en: 'Synaptic cleft with mitochondria, active zone, pentameric ion channels, and neurotransmitter vesicles.',
    },
  },
};

const BRAIN_NODE_LOCALIZED: Record<
  string,
  { title: LocalizedTriplet; subtitle: LocalizedTriplet; description: LocalizedTriplet }
> = {
  'hemisphere-l': {
    title: { ru: 'Левое полушарие (Аналитика)', mn: 'Зүүн тал бөмбөлөг (Шинжилгээ)', en: 'Left Hemisphere (Analytics)' },
    subtitle: { ru: 'Уровень 1 · Весь мозг', mn: 'Түвшин 1 · Бүтэн тархи', en: 'Level 1 · Whole Brain' },
    description: {
      ru: 'Трёхмерная кортикальная кора с трёхоктавным рельефом борозд и непрерывной волной активности.',
      mn: 'Гурван октавын атираат гадаргуу ба тасралтгүй идэвхжилийн долгионтой 3D тархины гадар.',
      en: 'Three-dimensional cortex sculpted with multi-octave sulci and continuous cortical wave oscillation.',
    },
  },
  'hemisphere-r': {
    title: { ru: 'Правое полушарие (Синтез)', mn: 'Баруун тал бөмбөлөг (Синтез)', en: 'Right Hemisphere (Synthesis)' },
    subtitle: { ru: 'Уровень 1 · Весь мозг', mn: 'Түвшин 1 · Бүтэн тархи', en: 'Level 1 · Whole Brain' },
    description: {
      ru: 'Трёхмерная кортикальная кора с трёхоктавным рельефом борозд и непрерывной волной активности.',
      mn: 'Гурван октавын атираат гадаргуу ба тасралтгүй идэвхжилийн долгионтой 3D тархины гадар.',
      en: 'Three-dimensional cortex sculpted with multi-octave sulci and continuous cortical wave oscillation.',
    },
  },
  prefrontal: {
    title: { ru: 'Префронтальная кора рассуждений', mn: 'Сэтгэлгээний урд хальс', en: 'Prefrontal Reasoning Cortex' },
    subtitle: { ru: 'Уровень 2 · Области мозга', mn: 'Түвшин 2 · Тархины бүсүүд', en: 'Level 2 · Brain Regions' },
    description: {
      ru: 'Отвечает за формулировку гипотез, планирование действий и логический вывод.',
      mn: 'Таамаглал дэвшүүлэх, үйлдэл төлөвлөх ба логик дүгнэлт гаргахыг хариуцна.',
      en: 'Formulates hypotheses, plans autonomous actions, and executes logical inference.',
    },
  },
  temporal_l: {
    title: { ru: 'Левый центр памяти', mn: 'Зүүн санах ойн төв', en: 'Left Memory Center' },
    subtitle: { ru: 'Уровень 2 · Области мозга', mn: 'Түвшин 2 · Тархины бүсүүд', en: 'Level 2 · Brain Regions' },
    description: {
      ru: 'Индексирует посещённые зоны мира, встречи с животными и историю диалогов.',
      mn: 'Зочилсон бүсүүд, амьтадтай таарсан учрал болон харилцан ярианы түүхийг хадгална.',
      en: 'Indexes explored valley zones, wildlife encounters, and conversation history.',
    },
  },
  temporal_r: {
    title: { ru: 'Правый ассоциативный сектор', mn: 'Баруун холбоосын сектор', en: 'Right Associative Sector' },
    subtitle: { ru: 'Уровень 2 · Области мозга', mn: 'Түвшин 2 · Тархины бүсүүд', en: 'Level 2 · Brain Regions' },
    description: {
      ru: 'Сопоставляет наблюдения мира с научными концепциями и моделями.',
      mn: 'Дэлхийн ажиглалтуудыг шинжлэх ухааны ойлголт, загваруудтай холбоно.',
      en: 'Maps environmental observations to scientific concepts and physical models.',
    },
  },
  sensory: {
    title: { ru: 'Сенсорно-наблюдательный узел', mn: 'Мэдрэхүй-ажиглалтын зангилаа', en: 'Sensory Observation Hub' },
    subtitle: { ru: 'Уровень 2 · Области мозга', mn: 'Түвшин 2 · Тархины бүсүүд', en: 'Level 2 · Brain Regions' },
    description: {
      ru: 'Обработка виртуального зрения, погоды, угроз (волки/медведи) и дистанций.',
      mn: 'Виртуал хараа, цаг агаар, аюул (чоно/баавгай) болон зайг боловсруулна.',
      en: 'Processes virtual vision, weather dynamics, predator proximity, and spatial range.',
    },
  },
  reflection: {
    title: { ru: 'Зона рефлексии и любознательности', mn: 'Эргэцүүлэл ба сониуч зангийн бүс', en: 'Reflection & Curiosity Zone' },
    subtitle: { ru: 'Уровень 2 · Области мозга', mn: 'Түвшин 2 · Тархины бүсүүд', en: 'Level 2 · Brain Regions' },
    description: {
      ru: 'Инициирует исследовательские вопросы и гипотезы.',
      mn: 'Судалгааны асуулт ба шинэ таамаглалуудыг санаачилна.',
      en: 'Initiates autonomous research questions and proactive experimental hypotheses.',
    },
  },
  cerebellum: {
    title: { ru: 'Моторно-координационный блок', mn: 'Хөдөлгөөн зохицуулах блок', en: 'Motor Coordination Cerebellum' },
    subtitle: { ru: 'Уровень 2 · Области мозга', mn: 'Түвшин 2 · Тархины бүсүүд', en: 'Level 2 · Brain Regions' },
    description: {
      ru: 'Синхронизирует траекторию движения к пеньку, посадку и кинематику тела.',
      mn: 'Хожуул руу явах чиглэл, суух хөдөлгөөн болон их биеийн кинематикийг тааруулна.',
      en: 'Synchronizes stump navigation pathing, seating posture, and full-body kinematics.',
    },
  },
  'synapse-pre': {
    title: { ru: 'Пресинаптическая терминаль', mn: 'Пресинаптик төгсгөл', en: 'Presynaptic Terminal' },
    subtitle: { ru: 'Уровень 5 · Синапсы', mn: 'Түвшин 5 · Синапсууд', en: 'Level 5 · Synapses' },
    description: {
      ru: 'Активная зона с митохондрией АТФ-питания и пулом докированных везикул нейромедиатора.',
      mn: 'АТФ тэжээлийн митохондри ба нейромедиаторын везикулын идэвхтэй бүс.',
      en: 'Active zone housing ATP mitochondria and a docked pool of neurotransmitter vesicles.',
    },
  },
  'synapse-post': {
    title: { ru: 'Постсинаптический рецепторный узел', mn: 'Постсинаптик хүлээн авагч', en: 'Postsynaptic Receptor Site' },
    subtitle: { ru: 'Уровень 5 · Синапсы', mn: 'Түвшин 5 · Синапсууд', en: 'Level 5 · Synapses' },
    description: {
      ru: 'Мембрана с PSD-95 плотностью и 6 пентамерными ионными каналами для приёма медиатора.',
      mn: 'PSD-95 нягтрал ба медиатор хүлээн авах 6 пентамер ионы сувагтай мембран.',
      en: 'Postsynaptic membrane with PSD-95 density and 6 pentameric ligand-gated ion channels.',
    },
  },
};

export function getLocalizedBrainInspectable(
  node: { id: string; level: ShivaBrainLevel; title: string; subtitle: string; description: string },
  lang: Language
): { id: string; level: ShivaBrainLevel; title: string; subtitle: string; description: string } {
  const exact = BRAIN_NODE_LOCALIZED[node.id];
  if (exact) {
    return {
      ...node,
      title: exact.title[lang],
      subtitle: exact.subtitle[lang],
      description: exact.description[lang],
    };
  }
  if (node.id.startsWith('net-hub-')) {
    const idx = Number(node.id.replace('net-hub-', '')) + 1;
    return {
      ...node,
      title:
        lang === 'mn'
          ? `Мэдрэлийн зангилаа #${idx}`
          : lang === 'en'
          ? `Neural Relay Hub #${idx}`
          : `Нейронный хаб #${idx}`,
      subtitle: SHIVA_BRAIN_LEVEL_META[3].code[lang],
      description:
        lang === 'mn'
          ? 'Үүргийн бүсүүдийн хооронд кортикал дохиог чиглүүлэх зангилаа.'
          : lang === 'en'
          ? 'Routing hub directing cortical signals across functional domains.'
          : 'Узел маршрутизации кортикальных сигналов между функциональными зонами.',
    };
  }
  if (node.id.startsWith('neuron-')) {
    const nIdx = Number(node.id.replace('neuron-', ''));
    return {
      ...node,
      title:
        lang === 'mn'
          ? `Пирамид нейрон N-${101 + nIdx}`
          : lang === 'en'
          ? `Pyramidal Neuron N-${101 + nIdx}`
          : `Пирамидальный нейрон N-${101 + nIdx}`,
      subtitle: SHIVA_BRAIN_LEVEL_META[4].code[lang],
      description:
        lang === 'mn'
          ? 'Бөөмтэй пирамид сома, салаалсан дендрит, синаптик өргөс ба Ранвьегийн тасархай.'
          : lang === 'en'
          ? 'Pyramidal soma with nucleolus, branching dendrites, dendritic spines, and nodes of Ranvier.'
          : 'Пирамидальная сома с ядрышком, ветвящимися дендритами, синаптическими шипиками и перехватами Ранвье.',
    };
  }
  return node;
}

export function getShivaInteractiveStepLabels(lang: Language): string[] {
  if (lang === 'mn') {
    return [
      '1. Хэрэглэгчийн асуултыг хүлээн авах',
      '2. Бие даасан судалгааг түр зогсоох',
      '3. Ойр орчмын аюулыг шалгах',
      '4. Аюулгүй хожуул руу алхах',
      '5. Цэвэрлэгээнд хожуул дээр суух',
      '6. 3D тархинд хариу тооцоолох',
      '7. Ухамсарт хариу бүрдүүлэх',
      '8. Хариуг нийтэлж дуу оруулах',
      '9. Бие даасан эргүүлд буцах',
    ];
  }
  if (lang === 'en') {
    return [
      '1. Receiving user prompt',
      '2. Pausing autonomous exploration',
      '3. Scanning nearby hazards',
      '4. Walking to safe study stump',
      '5. Seating on clearing stump',
      '6. Computing answer in 3D brain',
      '7. Synthesizing grounded reply',
      '8. Publishing & speaking response',
      '9. Resuming autonomous cycle',
    ];
  }
  return [
    '1. Получение вопроса от пользователя',
    '2. Пауза автономного исследования',
    '3. Проверка угроз поблизости',
    '4. Переход к безопасному пеньку',
    '5. Посадка на пенёк у поляны',
    '6. Вычисление ответа в 3D-мозге',
    '7. Формирование осознанного ответа',
    '8. Публикация и озвучка ответа',
    '9. Возврат к автономному обходу',
  ];
}

export const SHIVA_ZONE_NAME_LABELS: Record<string, LocalizedTriplet> = {
  'Солнечная поляна у пенька': {
    ru: 'Солнечная поляна у пенька',
    mn: 'Хожуулын дэргэдэх нартай цэвэрлэгээ',
    en: 'Sunny Clearing by the Stump',
  },
  'Светлая река': {
    ru: 'Светлая река',
    mn: 'Цэлмэг гол',
    en: 'Bright River',
  },
  'Изумрудное озеро': {
    ru: 'Изумрудное озеро',
    mn: 'Маргад нуур',
    en: 'Emerald Lake',
  },
  'Кристальная пещера': {
    ru: 'Кристальная пещера',
    mn: 'Талст агуй',
    en: 'Crystal Cave',
  },
  'Северный горный склон': {
    ru: 'Северный горный склон',
    mn: 'Хойд уулын бэл',
    en: 'Northern Mountain Slope',
  },
};

export function getLocalizedZoneName(zoneName: string, lang: Language): string {
  const entry = SHIVA_ZONE_NAME_LABELS[zoneName];
  return entry ? entry[lang] : zoneName;
}

