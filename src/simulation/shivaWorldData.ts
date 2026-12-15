import type {
  ShivaAnimalState,
  ShivaCognitiveState,
  ShivaEquipmentState,
  ShivaInfectionState,
  ShivaInventoryItem,
  ShivaLifeNeeds,
  ShivaPersistedState,
  ShivaWorldNode,
} from '../types/shiva.ts';

export const STUMP_POSITION = { x: -1.8, z: 2.2 };
export const LAKE_CENTER = { x: 5.6, z: 4.4, radius: 4.6 };
export const HOME_CAMP_POSITION = { x: -4.2, z: 1.4 };

export function riverCenterX(z: number): number {
  return 2.5 * Math.sin(z * 0.18) + 4.8;
}

export function isNearWater(x: number, z: number): boolean {
  const distLake = Math.hypot(x - LAKE_CENTER.x, z - LAKE_CENTER.z);
  if (distLake <= LAKE_CENTER.radius + 1.4) return true;
  const distRiver = Math.abs(x - riverCenterX(z));
  return distRiver <= 2.3;
}

export function nearestWaterPoint(x: number, z: number): { x: number; z: number } {
  const distLake = Math.hypot(x - LAKE_CENTER.x, z - LAKE_CENTER.z);
  const rX = riverCenterX(z);
  const distRiver = Math.abs(x - rX);
  if (distLake < distRiver + 2.2) {
    const ang = Math.atan2(z - LAKE_CENTER.z, x - LAKE_CENTER.x);
    return {
      x: LAKE_CENTER.x + Math.cos(ang) * (LAKE_CENTER.radius - 0.35),
      z: LAKE_CENTER.z + Math.sin(ang) * (LAKE_CENTER.radius - 0.35),
    };
  }
  const side = x >= rX ? 1.55 : -1.55;
  return { x: rX + side, z: Math.max(-15, Math.min(15, z)) };
}

export function groundHeightAt(x: number, z: number): number {
  const distCenter = Math.hypot(x, z);
  const rCenterX = riverCenterX(z);
  const distRiver = Math.abs(x - rCenterX);
  const riverBed = distRiver < 2.2 ? -0.42 * Math.cos((distRiver / 2.2) * (Math.PI / 2)) : 0;

  const mountain =
    z < -10
      ? Math.pow(Math.min((-10 - z) / 16, 1.4), 1.65) * 6.5 * (0.65 + 0.35 * Math.cos(x * 0.22))
      : 0;

  const hill =
    distCenter < 4.5
      ? 0
      : Math.sin(x * 0.18) * Math.cos(z * 0.16) * 0.72 +
        Math.sin(x * 0.08 + z * 0.1) * 0.45;

  return Math.max(-0.55, hill + riverBed + mountain);
}

export interface WorldZoneAnchor {
  name: string;
  x: number;
  z: number;
  radius: number;
  description: string;
}

export const WORLD_ZONES: WorldZoneAnchor[] = [
  {
    name: 'Солнечная поляна у пенька',
    x: -1.8,
    z: 2.2,
    radius: 5.0,
    description: 'Безопасная центральная поляна, удобная для лагеря и общения.',
  },
  {
    name: 'Светлая река',
    x: 5.2,
    z: 3.4,
    radius: 4.5,
    description: 'Пресный водоток и отмель для питья и очищения корпуса.',
  },
  {
    name: 'Изумрудное озеро',
    x: -8.6,
    z: 7.8,
    radius: 5.5,
    description: 'Богатые заросли ягод и трав рядом с тихой долиной.',
  },
  {
    name: 'Кристальная пещера',
    x: 7.5,
    z: -8.5,
    radius: 4.5,
    description: 'Источник кварцевых кристаллов и железной породы.',
  },
  {
    name: 'Северный горный склон',
    x: -4.2,
    z: -13.2,
    radius: 5.5,
    description: 'Высокогорная гряда, залежи руды и ареал волков и медведя.',
  },
];

export function resolveZoneName(x: number, z: number): string {
  let best = WORLD_ZONES[0];
  let bestDist = Infinity;
  for (const zone of WORLD_ZONES) {
    const d = Math.hypot(x - zone.x, z - zone.z);
    if (d < bestDist) {
      bestDist = d;
      best = zone;
    }
  }
  return best.name;
}

export function createInitialAnimals(): ShivaAnimalState[] {
  return [
    {
      id: 'deer-1',
      species: 'deer',
      name: 'Олень Альтаир',
      temperament: 'friendly',
      x: 3.2,
      z: 6.2,
      headingRad: 0.8,
      behavior: 'foraging',
      speed: 0.72,
      hp: 45,
      maxHp: 45,
      alive: true,
    },
    {
      id: 'deer-2',
      species: 'deer',
      name: 'Лань Вега',
      temperament: 'friendly',
      x: -7.5,
      z: 6.5,
      headingRad: -0.5,
      behavior: 'roaming',
      speed: 0.68,
      hp: 40,
      maxHp: 40,
      alive: true,
    },
    {
      id: 'deer-3',
      species: 'deer',
      name: 'Олень Кедр',
      temperament: 'friendly',
      x: 8.8,
      z: 1.5,
      headingRad: 2.1,
      behavior: 'resting',
      speed: 0.65,
      hp: 45,
      maxHp: 45,
      alive: true,
    },
    {
      id: 'hare-1',
      species: 'hare',
      name: 'Заяц Пушок',
      temperament: 'friendly',
      x: -4.6,
      z: 4.5,
      headingRad: 1.3,
      behavior: 'foraging',
      speed: 0.98,
      hp: 18,
      maxHp: 18,
      alive: true,
    },
    {
      id: 'hare-2',
      species: 'hare',
      name: 'Заяц Искра',
      temperament: 'friendly',
      x: 1.8,
      z: -1.8,
      headingRad: -1.7,
      behavior: 'roaming',
      speed: 1.04,
      hp: 18,
      maxHp: 18,
      alive: true,
    },
    {
      id: 'hare-3',
      species: 'hare',
      name: 'Заяц Снежок',
      temperament: 'friendly',
      x: -6.1,
      z: -2.4,
      headingRad: 0.2,
      behavior: 'foraging',
      speed: 0.94,
      hp: 18,
      maxHp: 18,
      alive: true,
    },
    {
      id: 'bird-1',
      species: 'bird',
      name: 'Сокол Орион',
      temperament: 'friendly',
      x: 0.5,
      z: 3.5,
      headingRad: 0.5,
      behavior: 'roaming',
      speed: 1.75,
      hp: 14,
      maxHp: 14,
      alive: true,
    },
    {
      id: 'bird-2',
      species: 'bird',
      name: 'Свиристель',
      temperament: 'friendly',
      x: -5.5,
      z: 8.5,
      headingRad: 2.4,
      behavior: 'roaming',
      speed: 1.6,
      hp: 12,
      maxHp: 12,
      alive: true,
    },
    {
      id: 'bird-3',
      species: 'bird',
      name: 'Ласточка',
      temperament: 'friendly',
      x: 6.8,
      z: -5.2,
      headingRad: -0.9,
      behavior: 'roaming',
      speed: 1.85,
      hp: 12,
      maxHp: 12,
      alive: true,
    },
    {
      id: 'bird-4',
      species: 'bird',
      name: 'Синица',
      temperament: 'friendly',
      x: -2.5,
      z: -6.2,
      headingRad: 1.1,
      behavior: 'roaming',
      speed: 1.55,
      hp: 12,
      maxHp: 12,
      alive: true,
    },
    {
      id: 'wolf-1',
      species: 'wolf',
      name: 'Серый Волк (Север)',
      temperament: 'potentially_dangerous',
      x: -8.5,
      z: -12.0,
      headingRad: 0.4,
      behavior: 'roaming',
      speed: 1.15,
      hp: 55,
      maxHp: 55,
      alive: true,
    },
    {
      id: 'wolf-2',
      species: 'wolf',
      name: 'Волк Хребта',
      temperament: 'potentially_dangerous',
      x: 11.2,
      z: -11.4,
      headingRad: -2.2,
      behavior: 'roaming',
      speed: 1.12,
      hp: 55,
      maxHp: 55,
      alive: true,
    },
    {
      id: 'bear-1',
      species: 'bear',
      name: 'Бурый Медведь',
      temperament: 'potentially_dangerous',
      x: 2.4,
      z: -15.5,
      headingRad: 1.7,
      behavior: 'foraging',
      speed: 0.85,
      hp: 110,
      maxHp: 110,
      alive: true,
    },
  ];
}

export function createInitialWorldNodes(): ShivaWorldNode[] {
  return [
    // Trees
    { id: 'node-tree-1', kind: 'tree', name: 'Сосна у поляны', x: -6.2, z: 0.4, hp: 3, maxHp: 3, yieldItemId: 'wood', yieldAmount: 3, depleted: false },
    { id: 'node-tree-2', kind: 'tree', name: 'Ель на холме', x: -7.8, z: -4.2, hp: 3, maxHp: 3, yieldItemId: 'wood', yieldAmount: 3, depleted: false },
    { id: 'node-tree-3', kind: 'tree', name: 'Кедр западный', x: -10.5, z: 3.1, hp: 4, maxHp: 4, yieldItemId: 'wood', yieldAmount: 4, depleted: false },
    { id: 'node-tree-4', kind: 'tree', name: 'Лиственница у реки', x: 1.6, z: -4.8, hp: 3, maxHp: 3, yieldItemId: 'wood', yieldAmount: 3, depleted: false },
    { id: 'node-tree-5', kind: 'tree', name: 'Сосна южная', x: -3.1, z: 9.2, hp: 3, maxHp: 3, yieldItemId: 'wood', yieldAmount: 3, depleted: false },
    { id: 'node-tree-6', kind: 'tree', name: 'Кедр восточный', x: 10.6, z: 6.4, hp: 4, maxHp: 4, yieldItemId: 'wood', yieldAmount: 4, depleted: false },
    // Stone Ore
    { id: 'node-stone-1', kind: 'stone_ore', name: 'Гранитный валун', x: -4.9, z: -5.6, hp: 3, maxHp: 3, yieldItemId: 'stone', yieldAmount: 3, depleted: false },
    { id: 'node-stone-2', kind: 'stone_ore', name: 'Речной камень', x: 2.2, z: 5.1, hp: 3, maxHp: 3, yieldItemId: 'stone', yieldAmount: 3, depleted: false },
    { id: 'node-stone-3', kind: 'stone_ore', name: 'Скальная порода', x: 5.1, z: -6.2, hp: 4, maxHp: 4, yieldItemId: 'stone', yieldAmount: 4, depleted: false },
    { id: 'node-stone-4', kind: 'stone_ore', name: 'Известняк западный', x: -11.4, z: -2.0, hp: 3, maxHp: 3, yieldItemId: 'stone', yieldAmount: 3, depleted: false },
    // Iron Ore
    { id: 'node-iron-1', kind: 'iron_ore', name: 'Железная жила (Пещера)', x: 6.0, z: -9.8, hp: 4, maxHp: 4, yieldItemId: 'iron_ore', yieldAmount: 2, depleted: false },
    { id: 'node-iron-2', kind: 'iron_ore', name: 'Магнетитовый выход', x: -2.5, z: -10.5, hp: 4, maxHp: 4, yieldItemId: 'iron_ore', yieldAmount: 2, depleted: false },
    { id: 'node-iron-3', kind: 'iron_ore', name: 'Рудный пласт северный', x: 10.2, z: -7.2, hp: 4, maxHp: 4, yieldItemId: 'iron_ore', yieldAmount: 3, depleted: false },
    // Berry Bushes
    { id: 'node-berry-1', kind: 'berry_bush', name: 'Ягодный куст', x: -5.2, z: 5.8, hp: 2, maxHp: 2, yieldItemId: 'berries', yieldAmount: 3, depleted: false },
    { id: 'node-berry-2', kind: 'berry_bush', name: 'Лесная малина', x: -0.6, z: 6.6, hp: 2, maxHp: 2, yieldItemId: 'berries', yieldAmount: 3, depleted: false },
    { id: 'node-berry-3', kind: 'berry_bush', name: 'Брусничник озёрный', x: -9.0, z: 8.2, hp: 2, maxHp: 2, yieldItemId: 'berries', yieldAmount: 4, depleted: false },
    { id: 'node-berry-4', kind: 'berry_bush', name: 'Куст черники', x: 2.1, z: 1.1, hp: 2, maxHp: 2, yieldItemId: 'berries', yieldAmount: 3, depleted: false },
    // Medicinal Herbs
    { id: 'node-herb-1', kind: 'herb_patch', name: 'Лечебный подорожник', x: 3.1, z: 3.9, hp: 2, maxHp: 2, yieldItemId: 'herb', yieldAmount: 2, depleted: false },
    { id: 'node-herb-2', kind: 'herb_patch', name: 'Шалфей горный', x: -7.2, z: 8.6, hp: 2, maxHp: 2, yieldItemId: 'herb', yieldAmount: 2, depleted: false },
    { id: 'node-herb-3', kind: 'herb_patch', name: 'Эхинацея лесная', x: -3.8, z: -2.8, hp: 2, maxHp: 2, yieldItemId: 'herb', yieldAmount: 2, depleted: false },
    // Quartz Crystals
    { id: 'node-crystal-1', kind: 'crystal_vein', name: 'Кварцевая друза (Север)', x: 7.4, z: -8.1, hp: 4, maxHp: 4, yieldItemId: 'quartz_crystal', yieldAmount: 2, depleted: false },
    { id: 'node-crystal-2', kind: 'crystal_vein', name: 'Аметистовая жила', x: 8.6, z: -9.4, hp: 4, maxHp: 4, yieldItemId: 'quartz_crystal', yieldAmount: 2, depleted: false },
  ];
}

export function createInitialLifeNeeds(): ShivaLifeNeeds {
  return {
    hunger: 82,
    thirst: 80,
    energy: 86,
    sleep: 88,
    hygiene: 84,
    health: 98,
    temperature: 74,
    safety: 94,
    curiosity: 78,
    socialNeed: 72,
  };
}

export function createInitialInfection(): ShivaInfectionState {
  return {
    status: 'healthy',
    severity: 0,
    cause: 'Патогенов не обнаружено',
    diagnosedAt: null,
    treatmentProgress: 0,
  };
}

export function createInitialInventory(): ShivaInventoryItem[] {
  return [
    {
      id: 'inv-berries',
      templateId: 'berries',
      name: 'Лесные ягоды',
      type: 'food',
      quantity: 3,
      weightKg: 0.15,
      durability: 100,
      maxDurability: 100,
      purpose: 'Быстрое восполнение голода и части жажды',
      uses: ['Питание (+18 к сытости)', 'Рецепт целебного отвара'],
    },
    {
      id: 'inv-wood',
      templateId: 'wood',
      name: 'Древесина',
      type: 'resource',
      quantity: 3,
      weightKg: 0.8,
      durability: 100,
      maxDurability: 100,
      purpose: 'Базовый строительный материал и топливо',
      uses: ['Рукояти инструментов', 'Костёр', 'Укрытие', 'Верстак'],
    },
  ];
}

export function createInitialEquipment(): ShivaEquipmentState {
  return {
    handToolId: null,
    weaponType: 'none',
    armorId: null,
    armorTier: 0,
    armorName: 'Базовый титановый корпус',
    shieldEquipped: false,
    ammoCount: 0,
    attackDamage: 5,
    defenseRating: 2,
  };
}

export function createInitialCognitiveState(): ShivaCognitiveState {
  return {
    phase: 'perception',
    cycleCount: 1,
    currentGoal: 'Оценить показатели выживания и обследовать поляну',
    goalType: 'explore_learn',
    goalHorizon: 'short',
    planSteps: [
      'Собрать стартовые ресурсы (древесина, камень, ягоды)',
      'Развести костёр и построить верстак',
      'Изготовить базовые инструменты и укрытие к ночи',
    ],
    activeStepIndex: 0,
    currentHypothesis:
      'Если совместить ранний сбор ресурсов у пенька с постройкой костра, расход энергии ночью снизится на 35%.',
    perceptions: [
      'Центральная поляна устойчива и защищена от ветра',
      'Пресная река в ~7 метрах к востоку',
    ],
    retrievedMemories: [
      'mem-init-1: Солнечная поляна у пенька безопасна для диалога и базы',
    ],
    learningEvents: [],
    strategyWeights: {
      foragingBias: 0.55,
      combatCourage: 0.3,
      shelterPriority: 0.65,
      techFocus: 0.6,
    },
    lastEvaluation: 'Инициализация когнитивного цикла завершена корректно.',
  };
}

export function hydrateShivaPersistedState(raw: Partial<ShivaPersistedState> & Pick<ShivaPersistedState, 'agents' | 'environment' | 'settings' | 'memories' | 'proactiveFeed' | 'aiExecutions' | 'updatedAt'>): ShivaPersistedState {
  const cleanAgents = { ...raw.agents };
  if (cleanAgents.archi && /\bapi\b|\/api\//i.test(cleanAgents.archi.integrationNote || '')) {
    cleanAgents.archi = {
      ...cleanAgents.archi,
      integrationNote: 'Интегрирован с интеллектуальным ядром Bilimora и модулем синтеза речи.',
    };
  }
  return {
    version: 2,
    agents: cleanAgents,
    environment: {
      dayCount: 1,
      ...raw.environment,
    },
    settings: raw.settings,
    memories: raw.memories || [],
    proactiveFeed: raw.proactiveFeed || [],
    aiExecutions: raw.aiExecutions || [],
    needs: raw.needs ? { ...createInitialLifeNeeds(), ...raw.needs } : createInitialLifeNeeds(),
    infection: raw.infection ? { ...createInitialInfection(), ...raw.infection } : createInitialInfection(),
    inventory: Array.isArray(raw.inventory) ? raw.inventory : createInitialInventory(),
    equipment: raw.equipment ? { ...createInitialEquipment(), ...raw.equipment } : createInitialEquipment(),
    worldNodes: Array.isArray(raw.worldNodes) && raw.worldNodes.length > 0 ? raw.worldNodes : createInitialWorldNodes(),
    structures: Array.isArray(raw.structures) ? raw.structures : [],
    experiments: Array.isArray(raw.experiments) ? raw.experiments : [],
    cognitive: raw.cognitive ? { ...createInitialCognitiveState(), ...raw.cognitive } : createInitialCognitiveState(),
    animals: Array.isArray(raw.animals) && raw.animals.length > 0 ? raw.animals : createInitialAnimals(),
    discoveredZones: Array.isArray(raw.discoveredZones) && raw.discoveredZones.length > 0
      ? raw.discoveredZones
      : ['Солнечная поляна у пенька'],
    techStage: raw.techStage || 1,
    userTaskDirective: raw.userTaskDirective ?? null,
    updatedAt: raw.updatedAt || new Date().toISOString(),
  };
}
