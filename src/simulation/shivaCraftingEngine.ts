import type {
  ShivaEquipmentState,
  ShivaExperimentRecord,
  ShivaInventoryItem,
  ShivaItemType,
  ShivaRecipe,
  ShivaStructure,
  ShivaWorldNode,
} from '../types/shiva.ts';

export interface ItemTemplate {
  templateId: string;
  name: string;
  type: ShivaItemType;
  weightKg: number;
  maxDurability: number;
  purpose: string;
  uses: string[];
}

export const ITEM_TEMPLATES: Record<string, ItemTemplate> = {
  wood: {
    templateId: 'wood',
    name: 'Древесина',
    type: 'resource',
    weightKg: 0.8,
    maxDurability: 100,
    purpose: 'Базовый строительный материал и топливо',
    uses: ['Крафт инструментов', 'Постройка укрытия', 'Разведение костра'],
  },
  stone: {
    templateId: 'stone',
    name: 'Камень',
    type: 'resource',
    weightKg: 1.1,
    maxDurability: 100,
    purpose: 'Прочный минерал для лезвий и фундамента',
    uses: ['Каменный топор и кирка', 'Костёр', 'Фундамент мастерской'],
  },
  iron_ore: {
    templateId: 'iron_ore',
    name: 'Железная руда',
    type: 'resource',
    weightKg: 1.4,
    maxDurability: 100,
    purpose: 'Металлосодержащее сырьё для выплавки слитков',
    uses: ['Выплавка железного слитка на костре/печи'],
  },
  iron_ingot: {
    templateId: 'iron_ingot',
    name: 'Железный слиток',
    type: 'component',
    weightKg: 1.2,
    maxDurability: 100,
    purpose: 'Обработанная сталь и конструкционный металл',
    uses: ['Броня 2-го уровня', 'Клинок', 'Ствол пистолета и патроны'],
  },
  quartz_crystal: {
    templateId: 'quartz_crystal',
    name: 'Кварцевый кристалл',
    type: 'component',
    weightKg: 0.45,
    maxDurability: 100,
    purpose: 'Пьезоэлектрический и оптико-энергетический резонатор',
    uses: ['Кристальная броня', 'Энергоячейка пистолета', 'Солнечный генератор'],
  },
  berries: {
    templateId: 'berries',
    name: 'Лесные ягоды',
    type: 'food',
    weightKg: 0.15,
    maxDurability: 100,
    purpose: 'Свежие плоды для утоления голода и лёгкой гидратации',
    uses: ['Съесть (+18 голод, +6 жажда)'],
  },
  herb: {
    templateId: 'herb',
    name: 'Целебная трава',
    type: 'resource',
    weightKg: 0.12,
    maxDurability: 100,
    purpose: 'Растительный алкалоид с антисептическим действием',
    uses: ['Травяной отвар от простуды и инфекции'],
  },
  raw_meat: {
    templateId: 'raw_meat',
    name: 'Сырое мясо',
    type: 'food',
    weightKg: 0.7,
    maxDurability: 100,
    purpose: 'Белковая добыча, требует приготовления на костре',
    uses: ['Жарка на костре в жареное мясо'],
  },
  cooked_meat: {
    templateId: 'cooked_meat',
    name: 'Жареное мясо',
    type: 'food',
    weightKg: 0.55,
    maxDurability: 100,
    purpose: 'Высококалорийная безопасная пища',
    uses: ['Съесть (+42 голод, +8 здоровье)'],
  },
  hide: {
    templateId: 'hide',
    name: 'Шкура зверя',
    type: 'resource',
    weightKg: 0.65,
    maxDurability: 100,
    purpose: 'Плотный органический утеплитель и ременной материал',
    uses: ['Утеплённая броня 1-го уровня', 'Обмотка рукоятей'],
  },
  herbal_remedy: {
    templateId: 'herbal_remedy',
    name: 'Травяной антисептик',
    type: 'medicine',
    weightKg: 0.2,
    maxDurability: 100,
    purpose: 'Подавляет раневые инфекции и лихорадку',
    uses: ['Лечение инфекции (+65% прогресса излечения)'],
  },
  antiseptic_kit: {
    templateId: 'antiseptic_kit',
    name: 'Медпакет Арчи',
    type: 'medicine',
    weightKg: 0.35,
    maxDurability: 100,
    purpose: 'Полный био-синтетический комплект стерилизации и обогрева',
    uses: ['Полное излечение инфекции и восстановление +30 здоровья'],
  },
  stone_axe: {
    templateId: 'stone_axe',
    name: 'Каменный топор',
    type: 'tool',
    weightKg: 1.5,
    maxDurability: 60,
    purpose: 'Ускоряет рубку деревьев в 2.5 раза и даёт базовую защиту',
    uses: ['Добыча древесины', 'Ближний бой (урон 14)'],
  },
  stone_pickaxe: {
    templateId: 'stone_pickaxe',
    name: 'Каменная кирка',
    type: 'tool',
    weightKg: 1.6,
    maxDurability: 65,
    purpose: 'Необходима для эффективной добычи железа и кристаллов',
    uses: ['Добыча руды и кристаллов', 'Защита (урон 12)'],
  },
  flint_spear: {
    templateId: 'flint_spear',
    name: 'Охотничье копьё',
    type: 'weapon',
    weightKg: 1.4,
    maxDurability: 70,
    purpose: 'Удерживает дистанцию против волков и ускоряет охоту',
    uses: ['Охота и оборона (урон 22)'],
  },
  iron_blade: {
    templateId: 'iron_blade',
    name: 'Стальной клинок',
    type: 'weapon',
    weightKg: 1.3,
    maxDurability: 110,
    purpose: 'Надёжное холодное оружие ближнего боя',
    uses: ['Охота и оборона (урон 32)'],
  },
  leather_vest: {
    templateId: 'leather_vest',
    name: 'Утеплённая броня (Tier 1)',
    type: 'armor',
    weightKg: 1.8,
    maxDurability: 90,
    purpose: 'Снижает потерю тепла и смягчает укусы зверей',
    uses: ['Экипировка в слот брони (+10 защиты, термоизоляция)'],
  },
  iron_plate_armor: {
    templateId: 'iron_plate_armor',
    name: 'Железная броня (Tier 2)',
    type: 'armor',
    weightKg: 3.4,
    maxDurability: 160,
    purpose: 'Усиленные стальные пластины корпуса Арчи',
    uses: ['Экипировка в слот брони (+22 защиты)'],
  },
  crystal_aegis_armor: {
    templateId: 'crystal_aegis_armor',
    name: 'Кристальный экзокаркас (Tier 3)',
    type: 'armor',
    weightKg: 2.6,
    maxDurability: 240,
    purpose: 'Композитная броня с кварцевой экранирующей матрицей',
    uses: ['Экипировка в слот брони (+36 защиты, терморегуляция)'],
  },
  wooden_shield: {
    templateId: 'wooden_shield',
    name: 'Укреплённый щит',
    type: 'armor',
    weightKg: 1.4,
    maxDurability: 100,
    purpose: 'Блокирует до 35% входящего урона в бою',
    uses: ['Активная защита (+8 к броне)'],
  },
  mechanical_part: {
    templateId: 'mechanical_part',
    name: 'Прецизионный узел (УСМ)',
    type: 'component',
    weightKg: 0.4,
    maxDurability: 100,
    purpose: 'Затворный и пружинно-клапанный механизм точной механики',
    uses: ['Сборка пистолета', 'Сборка автотурели и генератора'],
  },
  engineered_pistol: {
    templateId: 'engineered_pistol',
    name: 'Инженерный пистолет «Импульс-1»',
    type: 'weapon',
    weightKg: 1.15,
    maxDurability: 180,
    purpose: 'Дальнобойное компактное оружие с кварцевым стабилизатором',
    uses: ['Дистанционная охота и защита (урон 48, дальность 6.5м)'],
  },
  pistol_ammo: {
    templateId: 'pistol_ammo',
    name: 'Картриджи к пистолету',
    type: 'ammo',
    weightKg: 0.08,
    maxDurability: 100,
    purpose: 'Боезапас для инженерного пистолета Арчи',
    uses: ['Боеприпас (1 выстрел = 1 картридж)'],
  },
};

export const SHIVA_RECIPES: ShivaRecipe[] = [
  {
    id: 'recipe_stone_axe',
    outputTemplateId: 'stone_axe',
    name: 'Каменный топор',
    category: 'tools',
    techStage: 1,
    ingredients: [
      { templateId: 'wood', name: 'Древесина', quantity: 2 },
      { templateId: 'stone', name: 'Камень', quantity: 2 },
    ],
    outputQuantity: 1,
    description: 'Ускоряет заготовку леса и даёт стартовую самооборону.',
  },
  {
    id: 'recipe_stone_pickaxe',
    outputTemplateId: 'stone_pickaxe',
    name: 'Каменная кирка',
    category: 'tools',
    techStage: 1,
    ingredients: [
      { templateId: 'wood', name: 'Древесина', quantity: 2 },
      { templateId: 'stone', name: 'Камень', quantity: 3 },
    ],
    outputQuantity: 1,
    description: 'Открывает добычу железной руды и кварцевых кристаллов.',
  },
  {
    id: 'recipe_flint_spear',
    outputTemplateId: 'flint_spear',
    name: 'Охотничье копьё',
    category: 'weapons',
    techStage: 1,
    ingredients: [
      { templateId: 'wood', name: 'Древесина', quantity: 2 },
      { templateId: 'stone', name: 'Камень', quantity: 1 },
    ],
    outputQuantity: 1,
    description: 'Оружие для охоты на зайцев/оленей и отпугивания волков.',
  },
  {
    id: 'recipe_campfire',
    outputTemplateId: 'struct_campfire',
    name: 'Построить костёр',
    category: 'structures',
    techStage: 1,
    ingredients: [
      { templateId: 'wood', name: 'Древесина', quantity: 3 },
      { templateId: 'stone', name: 'Камень', quantity: 2 },
    ],
    outputQuantity: 1,
    description: 'Источник тепла ночью, защита от переохлаждения и жарка мяса.',
  },
  {
    id: 'recipe_herbal_remedy',
    outputTemplateId: 'herbal_remedy',
    name: 'Травяной антисептик',
    category: 'medicine',
    techStage: 1,
    ingredients: [
      { templateId: 'herb', name: 'Целебная трава', quantity: 2 },
      { templateId: 'berries', name: 'Лесные ягоды', quantity: 1 },
    ],
    outputQuantity: 1,
    description: 'Снимает симптомы простуды, пищевого отравления и лёгкой инфекции.',
  },
  {
    id: 'recipe_cooked_meat',
    outputTemplateId: 'cooked_meat',
    name: 'Приготовить жареное мясо',
    category: 'survival',
    techStage: 1,
    requiresStructure: 'campfire',
    ingredients: [{ templateId: 'raw_meat', name: 'Сырое мясо', quantity: 1 }],
    outputQuantity: 1,
    description: 'Термообработка добычи на костре без риска отравления.',
  },
  {
    id: 'recipe_workbench',
    outputTemplateId: 'struct_workbench',
    name: 'Построить верстак',
    category: 'structures',
    techStage: 2,
    ingredients: [
      { templateId: 'wood', name: 'Древесина', quantity: 4 },
      { templateId: 'stone', name: 'Камень', quantity: 2 },
    ],
    outputQuantity: 1,
    description: 'Необходим для сложного крафта брони, металла и механики.',
  },
  {
    id: 'recipe_shelter',
    outputTemplateId: 'struct_shelter',
    name: 'Построить деревянное укрытие',
    category: 'structures',
    techStage: 2,
    ingredients: [
      { templateId: 'wood', name: 'Древесина', quantity: 6 },
      { templateId: 'stone', name: 'Камень', quantity: 3 },
    ],
    outputQuantity: 1,
    description: 'Защищённый дом-укрытие в 3D-мире для безопасного сна и защиты от шторма.',
  },
  {
    id: 'recipe_leather_vest',
    outputTemplateId: 'leather_vest',
    name: 'Утеплённая броня (Tier 1)',
    category: 'armor',
    techStage: 2,
    ingredients: [
      { templateId: 'hide', name: 'Шкура зверя', quantity: 2 },
      { templateId: 'wood', name: 'Древесина', quantity: 1 },
    ],
    outputQuantity: 1,
    description: 'Повышает защиту (+10) и удерживает тепло в дождь и снег.',
  },
  {
    id: 'recipe_wooden_shield',
    outputTemplateId: 'wooden_shield',
    name: 'Укреплённый щит',
    category: 'armor',
    techStage: 2,
    requiresStructure: 'workbench',
    ingredients: [
      { templateId: 'wood', name: 'Древесина', quantity: 3 },
      { templateId: 'stone', name: 'Камень', quantity: 1 },
    ],
    outputQuantity: 1,
    description: 'Дополнительный щит (+8 защиты) в левой руке Арчи.',
  },
  {
    id: 'recipe_smelt_iron',
    outputTemplateId: 'iron_ingot',
    name: 'Выплавить железный слиток',
    category: 'survival',
    techStage: 3,
    requiresStructure: 'campfire',
    ingredients: [
      { templateId: 'iron_ore', name: 'Железная руда', quantity: 2 },
      { templateId: 'wood', name: 'Древесина', quantity: 1 },
    ],
    outputQuantity: 2,
    description: 'Плавка железа для брони 2-го уровня, оружия и механизмов.',
  },
  {
    id: 'recipe_iron_blade',
    outputTemplateId: 'iron_blade',
    name: 'Стальной клинок',
    category: 'weapons',
    techStage: 3,
    requiresStructure: 'workbench',
    ingredients: [
      { templateId: 'iron_ingot', name: 'Железный слиток', quantity: 2 },
      { templateId: 'wood', name: 'Древесина', quantity: 1 },
    ],
    outputQuantity: 1,
    description: 'Мощное оружие ближнего боя с высокой прочностью.',
  },
  {
    id: 'recipe_iron_armor',
    outputTemplateId: 'iron_plate_armor',
    name: 'Железная броня (Tier 2)',
    category: 'armor',
    techStage: 3,
    requiresStructure: 'workbench',
    ingredients: [
      { templateId: 'iron_ingot', name: 'Железный слиток', quantity: 4 },
      { templateId: 'hide', name: 'Шкура зверя', quantity: 1 },
    ],
    outputQuantity: 1,
    description: 'Защитные бронепластины на корпус (+22 защиты).',
  },
  {
    id: 'recipe_antiseptic_kit',
    outputTemplateId: 'antiseptic_kit',
    name: 'Медпакет Арчи',
    category: 'medicine',
    techStage: 3,
    requiresStructure: 'workbench',
    ingredients: [
      { templateId: 'herb', name: 'Целебная трава', quantity: 2 },
      { templateId: 'quartz_crystal', name: 'Кварцевый кристалл', quantity: 1 },
    ],
    outputQuantity: 1,
    description: 'Мгновенно подавляет тяжёлую инфекцию и восстанавливает здоровье.',
  },
  {
    id: 'recipe_mechanical_part',
    outputTemplateId: 'mechanical_part',
    name: 'Собрать прецизионный узел',
    category: 'advanced',
    techStage: 4,
    requiresStructure: 'workbench',
    ingredients: [
      { templateId: 'iron_ingot', name: 'Железный слиток', quantity: 2 },
      { templateId: 'quartz_crystal', name: 'Кварцевый кристалл', quantity: 1 },
    ],
    outputQuantity: 1,
    description: 'Механико-оптический блок для пистолета, генератора и турели.',
  },
  {
    id: 'recipe_pistol',
    outputTemplateId: 'engineered_pistol',
    name: 'Инженерный пистолет «Импульс-1»',
    category: 'weapons',
    techStage: 4,
    requiresStructure: 'workbench',
    ingredients: [
      { templateId: 'iron_ingot', name: 'Железный слиток', quantity: 2 },
      { templateId: 'mechanical_part', name: 'Прецизионный узел (УСМ)', quantity: 1 },
      { templateId: 'quartz_crystal', name: 'Кварцевый кристалл', quantity: 1 },
      { templateId: 'wood', name: 'Древесина', quantity: 1 },
    ],
    outputQuantity: 1,
    description: 'Дальнобойный пистолет Арчи для защиты от хищников и точной охоты.',
  },
  {
    id: 'recipe_pistol_ammo',
    outputTemplateId: 'pistol_ammo',
    name: 'Картриджи к пистолету (×6)',
    category: 'weapons',
    techStage: 4,
    requiresStructure: 'workbench',
    ingredients: [
      { templateId: 'iron_ingot', name: 'Железный слиток', quantity: 1 },
      { templateId: 'quartz_crystal', name: 'Кварцевый кристалл', quantity: 1 },
    ],
    outputQuantity: 6,
    description: 'Комплект из 6 энергетическо-кинетических зарядов для пистолета.',
  },
  {
    id: 'recipe_crystal_armor',
    outputTemplateId: 'crystal_aegis_armor',
    name: 'Кристальный экзокаркас (Tier 3)',
    category: 'armor',
    techStage: 4,
    requiresStructure: 'workbench',
    ingredients: [
      { templateId: 'iron_ingot', name: 'Железный слиток', quantity: 3 },
      { templateId: 'quartz_crystal', name: 'Кварцевый кристалл', quantity: 3 },
    ],
    outputQuantity: 1,
    description: 'Высший уровень композитной брони (+36 защиты) с терморегуляцией.',
  },
  {
    id: 'recipe_workshop',
    outputTemplateId: 'struct_workshop',
    name: 'Построить инженерную мастерскую',
    category: 'structures',
    techStage: 4,
    requiresStructure: 'workbench',
    ingredients: [
      { templateId: 'wood', name: 'Древесина', quantity: 5 },
      { templateId: 'stone', name: 'Камень', quantity: 4 },
      { templateId: 'iron_ingot', name: 'Железный слиток', quantity: 2 },
    ],
    outputQuantity: 1,
    description: 'Стационарная научная станция и база технологического развития.',
  },
  {
    id: 'recipe_auto_turret',
    outputTemplateId: 'struct_auto_turret',
    name: 'Построить защитную турель периметра',
    category: 'structures',
    techStage: 4,
    requiresStructure: 'workbench',
    ingredients: [
      { templateId: 'iron_ingot', name: 'Железный слиток', quantity: 3 },
      { templateId: 'mechanical_part', name: 'Прецизионный узел (УСМ)', quantity: 1 },
      { templateId: 'quartz_crystal', name: 'Кварцевый кристалл', quantity: 1 },
    ],
    outputQuantity: 1,
    description: 'Отпугивает и нейтрализует хищников вблизи лагеря Арчи.',
  },
];

export function getInventoryWeight(inventory: ShivaInventoryItem[]): number {
  const total = inventory.reduce((sum, item) => sum + item.weightKg * item.quantity, 0);
  return Math.round(total * 100) / 100;
}

export function getItemQuantity(inventory: ShivaInventoryItem[], templateId: string): number {
  return inventory
    .filter((i) => i.templateId === templateId)
    .reduce((sum, i) => sum + i.quantity, 0);
}

export function addInventoryItem(
  inventory: ShivaInventoryItem[],
  templateId: string,
  quantity: number = 1
): ShivaInventoryItem[] {
  const tpl = ITEM_TEMPLATES[templateId];
  if (!tpl || quantity <= 0) return inventory;

  const next = inventory.map((item) => ({ ...item }));
  const stackable = tpl.type !== 'tool' && tpl.type !== 'weapon' && tpl.type !== 'armor';
  if (stackable) {
    const existing = next.find((i) => i.templateId === templateId);
    if (existing) {
      existing.quantity += quantity;
      return next;
    }
  }

  const count = stackable ? 1 : quantity;
  const qtyPerSlot = stackable ? quantity : 1;
  for (let i = 0; i < count; i++) {
    next.push({
      id: `item-${templateId}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      templateId: tpl.templateId,
      name: tpl.name,
      type: tpl.type,
      quantity: qtyPerSlot,
      weightKg: tpl.weightKg,
      durability: tpl.maxDurability,
      maxDurability: tpl.maxDurability,
      purpose: tpl.purpose,
      uses: tpl.uses,
    });
  }
  return next;
}

export function consumeInventoryItems(
  inventory: ShivaInventoryItem[],
  reqs: Array<{ templateId: string; quantity: number }>
): ShivaInventoryItem[] | null {
  for (const req of reqs) {
    if (getItemQuantity(inventory, req.templateId) < req.quantity) {
      return null;
    }
  }

  let next = inventory.map((i) => ({ ...i }));
  for (const req of reqs) {
    let remaining = req.quantity;
    for (const item of next) {
      if (item.templateId !== req.templateId || remaining <= 0) continue;
      const take = Math.min(item.quantity, remaining);
      item.quantity -= take;
      remaining -= take;
    }
    next = next.filter((i) => i.quantity > 0);
  }
  return next;
}

export function canCraftRecipe(
  recipe: ShivaRecipe,
  inventory: ShivaInventoryItem[],
  structures: ShivaStructure[]
): { ok: boolean; reason?: string } {
  if (recipe.requiresStructure) {
    const hasStruct = structures.some(
      (s) => s.kind === recipe.requiresStructure && s.buildProgress >= 100
    );
    if (!hasStruct) {
      const labelMap: Record<string, string> = {
        campfire: 'Костёр',
        workbench: 'Верстак',
        shelter: 'Укрытие',
      };
      return {
        ok: false,
        reason: `Требуется постройка: ${labelMap[recipe.requiresStructure] || recipe.requiresStructure}`,
      };
    }
  }
  for (const ing of recipe.ingredients) {
    const have = getItemQuantity(inventory, ing.templateId);
    if (have < ing.quantity) {
      return {
        ok: false,
        reason: `Не хватает ресурса «${ing.name}» (${have}/${ing.quantity})`,
      };
    }
  }
  return { ok: true };
}

export function equipBestGear(
  inventory: ShivaInventoryItem[],
  prevEquipment: ShivaEquipmentState
): ShivaEquipmentState {
  const next = { ...prevEquipment };

  // Best armor
  const armorPriority: Array<{ tpl: string; tier: 1 | 2 | 3; def: number }> = [
    { tpl: 'crystal_aegis_armor', tier: 3, def: 36 },
    { tpl: 'iron_plate_armor', tier: 2, def: 22 },
    { tpl: 'leather_vest', tier: 1, def: 10 },
  ];
  let bestArmor = { id: null as string | null, tier: 0 as 0 | 1 | 2 | 3, name: 'Базовый титановый корпус', def: 2 };
  for (const ap of armorPriority) {
    const found = inventory.find((i) => i.templateId === ap.tpl && i.durability > 0);
    if (found) {
      bestArmor = { id: found.id, tier: ap.tier, name: found.name, def: ap.def };
      break;
    }
  }
  const hasShield = inventory.some((i) => i.templateId === 'wooden_shield' && i.durability > 0);
  next.armorId = bestArmor.id;
  next.armorTier = bestArmor.tier;
  next.armorName = bestArmor.name;
  next.shieldEquipped = hasShield;
  next.defenseRating = bestArmor.def + (hasShield ? 8 : 0);

  // Ammo count
  next.ammoCount = getItemQuantity(inventory, 'pistol_ammo');

  // Best weapon / tool
  const weaponPriority: Array<{
    tpl: string;
    weaponType: ShivaEquipmentState['weaponType'];
    dmg: number;
    requiresAmmo?: boolean;
  }> = [
    { tpl: 'engineered_pistol', weaponType: 'pistol', dmg: 48, requiresAmmo: true },
    { tpl: 'iron_blade', weaponType: 'crystal_blade', dmg: 32 },
    { tpl: 'flint_spear', weaponType: 'spear', dmg: 22 },
    { tpl: 'stone_axe', weaponType: 'axe', dmg: 14 },
    { tpl: 'stone_pickaxe', weaponType: 'pickaxe', dmg: 12 },
  ];

  let chosenToolId: string | null = null;
  let chosenType: ShivaEquipmentState['weaponType'] = 'none';
  let chosenDmg = 6;
  for (const wp of weaponPriority) {
    const found = inventory.find((i) => i.templateId === wp.tpl && i.durability > 0);
    if (!found) continue;
    if (wp.requiresAmmo && next.ammoCount <= 0) continue;
    chosenToolId = found.id;
    chosenType = wp.weaponType;
    chosenDmg = wp.dmg;
    break;
  }
  // If pistol owned even without ammo, show it only if no melee, else fallback melee
  if (!chosenToolId) {
    const pistol = inventory.find((i) => i.templateId === 'engineered_pistol');
    if (pistol) {
      chosenToolId = pistol.id;
      chosenType = 'pistol';
      chosenDmg = next.ammoCount > 0 ? 48 : 8;
    }
  }

  next.handToolId = chosenToolId;
  next.weaponType = chosenType;
  next.attackDamage = chosenDmg;
  return next;
}

const STRUCTURE_OFFSET_BY_KIND: Record<string, { dx: number; dz: number; tier: number; maxHp: number }> = {
  campfire: { dx: -0.6, dz: -0.6, tier: 1, maxHp: 80 },
  workbench: { dx: -2.6, dz: 0.4, tier: 2, maxHp: 120 },
  shelter: { dx: -4.4, dz: 1.5, tier: 2, maxHp: 220 },
  storage_chest: { dx: -2.8, dz: 1.8, tier: 2, maxHp: 100 },
  workshop: { dx: -5.8, dz: -1.6, tier: 4, maxHp: 280 },
  solar_generator: { dx: -4.5, dz: -2.4, tier: 4, maxHp: 180 },
  auto_turret: { dx: -0.2, dz: -2.8, tier: 4, maxHp: 160 },
};

export function craftRecipe(params: {
  recipeId: string;
  inventory: ShivaInventoryItem[];
  structures: ShivaStructure[];
  equipment: ShivaEquipmentState;
  dayCount: number;
  baseAnchor?: { x: number; z: number };
}): {
  success: boolean;
  message: string;
  inventory: ShivaInventoryItem[];
  structures: ShivaStructure[];
  equipment: ShivaEquipmentState;
  builtStructure?: ShivaStructure;
  craftedTemplateId?: string;
} {
  const recipe = SHIVA_RECIPES.find((r) => r.id === params.recipeId);
  if (!recipe) {
    return {
      success: false,
      message: 'Рецепт не найден.',
      inventory: params.inventory,
      structures: params.structures,
      equipment: params.equipment,
    };
  }

  const check = canCraftRecipe(recipe, params.inventory, params.structures);
  if (!check.ok) {
    return {
      success: false,
      message: check.reason || 'Недостаточно условий для крафта.',
      inventory: params.inventory,
      structures: params.structures,
      equipment: params.equipment,
    };
  }

  const consumed = consumeInventoryItems(params.inventory, recipe.ingredients);
  if (!consumed) {
    return {
      success: false,
      message: 'Недостаточно материалов.',
      inventory: params.inventory,
      structures: params.structures,
      equipment: params.equipment,
    };
  }

  let nextInventory = consumed;
  const nextStructures = params.structures.map((s) => ({ ...s }));
  let builtStructure: ShivaStructure | undefined;

  if (recipe.outputTemplateId.startsWith('struct_')) {
    const kind = recipe.outputTemplateId.replace('struct_', '') as ShivaStructure['kind'];
    const existing = nextStructures.find((s) => s.kind === kind);
    if (existing) {
      existing.hp = existing.maxHp;
      existing.buildProgress = 100;
      existing.active = true;
      builtStructure = existing;
    } else {
      const anchor = params.baseAnchor || { x: -1.8, z: 2.2 };
      const spec = STRUCTURE_OFFSET_BY_KIND[kind] || { dx: 1.5, dz: 1.5, tier: 1, maxHp: 120 };
      const created: ShivaStructure = {
        id: `struct-${kind}-${Date.now()}`,
        kind,
        name: recipe.name.replace(/^Построить\s+/i, ''),
        x: Number((anchor.x + spec.dx).toFixed(2)),
        z: Number((anchor.z + spec.dz).toFixed(2)),
        hp: spec.maxHp,
        maxHp: spec.maxHp,
        buildProgress: 100,
        active: true,
        builtAtDay: params.dayCount,
        tier: spec.tier,
      };
      nextStructures.push(created);
      builtStructure = created;
    }
  } else {
    nextInventory = addInventoryItem(nextInventory, recipe.outputTemplateId, recipe.outputQuantity);
  }

  const nextEquipment = equipBestGear(nextInventory, params.equipment);
  return {
    success: true,
    message: builtStructure
      ? `Построено сооружение: ${builtStructure.name}`
      : `Создано: ${recipe.name} (×${recipe.outputQuantity})`,
    inventory: nextInventory,
    structures: nextStructures,
    equipment: nextEquipment,
    builtStructure,
    craftedTemplateId: recipe.outputTemplateId,
  };
}

export function harvestWorldNode(params: {
  node: ShivaWorldNode;
  inventory: ShivaInventoryItem[];
  equipment: ShivaEquipmentState;
  nowMs: number;
}): {
  node: ShivaWorldNode;
  inventory: ShivaInventoryItem[];
  equipment: ShivaEquipmentState;
  harvestedAmount: number;
  depletedNow: boolean;
} {
  if (params.node.depleted) {
    return {
      node: params.node,
      inventory: params.inventory,
      equipment: params.equipment,
      harvestedAmount: 0,
      depletedNow: false,
    };
  }

  let power = 1;
  if (params.node.kind === 'tree' && params.equipment.weaponType === 'axe') power = 2;
  if (
    (params.node.kind === 'stone_ore' ||
      params.node.kind === 'iron_ore' ||
      params.node.kind === 'crystal_vein') &&
    params.equipment.weaponType === 'pickaxe'
  ) {
    power = 2;
  }

  const nextHp = Math.max(0, params.node.hp - power);
  const depletedNow = nextHp === 0;
  let nextInv = params.inventory.map((i) => ({ ...i }));

  // Slight tool wear
  if (params.equipment.handToolId) {
    const held = nextInv.find((i) => i.id === params.equipment.handToolId);
    if (held && (held.type === 'tool' || held.type === 'weapon')) {
      held.durability = Math.max(0, held.durability - 1);
    }
  }

  let harvestedAmount = 0;
  if (depletedNow) {
    harvestedAmount = params.node.yieldAmount;
    nextInv = addInventoryItem(nextInv, params.node.yieldItemId, harvestedAmount);
  }

  const updatedNode: ShivaWorldNode = {
    ...params.node,
    hp: nextHp,
    depleted: depletedNow,
    respawnAtMs: depletedNow ? params.nowMs + 75_000 : undefined,
  };

  return {
    node: updatedNode,
    inventory: nextInv.filter((i) => i.durability > 0 || (i.type !== 'tool' && i.type !== 'weapon')),
    equipment: equipBestGear(nextInv, params.equipment),
    harvestedAmount,
    depletedNow,
  };
}

export function runPhysicsExperiment(params: {
  hypothesis: string;
  ingredients: string[];
  inventory: ShivaInventoryItem[];
  techStage: 1 | 2 | 3 | 4;
}): {
  record: ShivaExperimentRecord;
  inventory: ShivaInventoryItem[];
  rewardedTemplateId?: string;
} {
  const ingSet = new Set(params.ingredients);
  const ts = new Date().toISOString();

  // Check if user/Archi actually has at least 1 of selected ingredients (if none specified, allow observational experiment)
  let nextInv = params.inventory;
  if (params.ingredients.length > 0) {
    const reqs = params.ingredients.map((t) => ({ templateId: t, quantity: 1 }));
    const consumed = consumeInventoryItems(params.inventory, reqs);
    if (consumed) nextInv = consumed;
  }

  // Known physical/chemical combinations in SHIVA world
  if (ingSet.has('quartz_crystal') && ingSet.has('iron_ingot')) {
    nextInv = addInventoryItem(nextInv, 'mechanical_part', 1);
    return {
      record: {
        id: `exp-${Date.now()}`,
        title: 'Пьезо-металлургический синтез узла',
        hypothesis: params.hypothesis || 'Кварцевый кристалл в стальной матрице стабилизирует импульсный привод.',
        ingredients: params.ingredients,
        predictedOutcome: 'Устойчивый пьезо-клапанный блок для оружия и автоматики.',
        actualOutcome: 'Успешно получен прецизионный узел (УСМ) с высокой проводимостью!',
        success: true,
        insightGained: 'Соединение железа и кварца даёт базу для инженерного пистолета и турелей.',
        techUnlocked: 'mechanical_part',
        timestamp: ts,
      },
      inventory: nextInv,
      rewardedTemplateId: 'mechanical_part',
    };
  }

  if (ingSet.has('herb') && (ingSet.has('berries') || ingSet.has('quartz_crystal'))) {
    nextInv = addInventoryItem(nextInv, 'herbal_remedy', 1);
    return {
      record: {
        id: `exp-${Date.now()}`,
        title: 'Фитохимический экстракт против инфекций',
        hypothesis: params.hypothesis || 'Смесь алкалоидов трав и органических кислот подавляет бактериальную нагрузку.',
        ingredients: params.ingredients,
        predictedOutcome: 'Стабильный антисептический раствор для обработки ран.',
        actualOutcome: 'Получен травяной антисептик без побочных реакций.',
        success: true,
        insightGained: 'Полевой фитосинтез эффективно предотвращает развитие сепсиса.',
        techUnlocked: 'herbal_remedy',
        timestamp: ts,
      },
      inventory: nextInv,
      rewardedTemplateId: 'herbal_remedy',
    };
  }

  if (ingSet.has('wood') && ingSet.has('stone')) {
    nextInv = addInventoryItem(nextInv, 'stone', 1);
    return {
      record: {
        id: `exp-${Date.now()}`,
        title: 'Тест прочности ударного рычага',
        hypothesis: params.hypothesis || 'Длина рукояти увеличивает момент импульса при сколе камня.',
        ingredients: params.ingredients,
        predictedOutcome: 'Повышение эффективности рубки на 40%.',
        actualOutcome: 'Успешно проверена механика рычага и балансировки топора.',
        success: true,
        insightGained: 'Зафиксирован оптимальный угол заточки 32° для каменных орудий.',
        timestamp: ts,
      },
      inventory: nextInv,
    };
  }

  // Realistic failure case so ARCHI learns from unsuccessful hypotheses too
  return {
    record: {
      id: `exp-${Date.now()}`,
      title: 'Нестабильная комбинация материалов',
      hypothesis: params.hypothesis || 'Проверка совместимости выбранных компонентов.',
      ingredients: params.ingredients.length > 0 ? params.ingredients : ['ambient_sample'],
      predictedOutcome: 'Образование полезного композита или лекарства.',
      actualOutcome: 'Реакция не дала устойчивой структуры — компоненты рассеялись без синтеза.',
      success: false,
      insightGained: 'Зафиксирован отрицательный результат: требуются либо кристаллы/металл, либо целебные травы.',
      timestamp: ts,
    },
    inventory: nextInv,
  };
}
