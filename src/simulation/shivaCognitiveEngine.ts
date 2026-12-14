import type {
  ShivaAnimalState,
  ShivaCognitivePhase,
  ShivaCognitiveState,
  ShivaEquipmentState,
  ShivaInfectionState,
  ShivaInventoryItem,
  ShivaLifeNeeds,
  ShivaMemoryEntry,
  ShivaProactiveMessage,
  ShivaStructure,
  ShivaWorldEnvironment,
  ShivaWorldNode,
} from '../types/shiva.ts';
import { canCraftRecipe, getItemQuantity, SHIVA_RECIPES } from './shivaCraftingEngine.ts';
import { getDayPhase, getDayPhaseLabel, resolveStructureProximity } from './shivaLifeEngine.ts';
import { nearestWaterPoint } from './shivaWorldData.ts';

export const COGNITIVE_PHASES_ORDER: ShivaCognitivePhase[] = [
  'perception',
  'analysis',
  'memory_retrieval',
  'goal_selection',
  'planning',
  'action',
  'evaluation',
  'learning',
];

export interface CognitiveDecision {
  cognitive: ShivaCognitiveState;
  targetPos: { x: number; z: number };
  intendedAction:
    | 'retreat'
    | 'fight_predator'
    | 'hunt_prey'
    | 'drink'
    | 'eat'
    | 'treat'
    | 'sleep'
    | 'bathe'
    | 'harvest'
    | 'craft'
    | 'build'
    | 'experiment'
    | 'explore';
  targetNodeId?: string;
  targetAnimalId?: string;
  targetRecipeId?: string;
  eatTemplateId?: 'cooked_meat' | 'berries' | 'raw_meat';
  activityLabel: string;
}

const PRIORITY_BUILD_RECIPES = [
  'recipe_stone_axe',
  'recipe_stone_pickaxe',
  'recipe_campfire',
  'recipe_flint_spear',
  'recipe_workbench',
  'recipe_shelter',
  'recipe_leather_vest',
  'recipe_wooden_shield',
  'recipe_smelt_iron',
  'recipe_iron_blade',
  'recipe_iron_armor',
  'recipe_mechanical_part',
  'recipe_pistol',
  'recipe_pistol_ammo',
  'recipe_crystal_armor',
  'recipe_workshop',
  'recipe_auto_turret',
];

export function evaluateNextCraftOrBuildGoal(params: {
  inventory: ShivaInventoryItem[];
  structures: ShivaStructure[];
  equipment: ShivaEquipmentState;
  infection: ShivaInfectionState;
  needs: ShivaLifeNeeds;
}): {
  readyRecipeId?: string;
  desiredResourceKind?: ShivaWorldNode['kind'];
  goalDescription: string;
  planSteps: string[];
} {
  const { inventory, structures, equipment, infection, needs } = params;

  // Immediate food cooking if raw meat & campfire exist
  if (getItemQuantity(inventory, 'raw_meat') > 0 && structures.some((s) => s.kind === 'campfire')) {
    return {
      readyRecipeId: 'recipe_cooked_meat',
      goalDescription: 'Приготовить жареное мясо на костре',
      planSteps: ['Подойти к костру', 'Термически обработать сырое мясо', 'Пополнить запас безопасной пищи'],
    };
  }

  // Medicine priority if infected or hurt
  if (infection.status !== 'healthy' || needs.health < 70) {
    const antiKit = SHIVA_RECIPES.find((r) => r.id === 'recipe_antiseptic_kit')!;
    if (canCraftRecipe(antiKit, inventory, structures).ok && getItemQuantity(inventory, 'antiseptic_kit') === 0) {
      return {
        readyRecipeId: antiKit.id,
        goalDescription: 'Синтезировать медпакет для лечения инфекции',
        planSteps: ['Подойти к верстаку', 'Собрать медпакет', 'Провести стерилизацию'],
      };
    }
    const herbRem = SHIVA_RECIPES.find((r) => r.id === 'recipe_herbal_remedy')!;
    if (canCraftRecipe(herbRem, inventory, structures).ok && getItemQuantity(inventory, 'herbal_remedy') === 0) {
      return {
        readyRecipeId: herbRem.id,
        goalDescription: 'Приготовить травяной антисептик',
        planSteps: ['Смешать лечебные травы и ягоды', 'Применить антисептик'],
      };
    }
    if (getItemQuantity(inventory, 'herb') < 2) {
      return {
        desiredResourceKind: 'herb_patch',
        goalDescription: 'Найти целебные травы для антисептика',
        planSteps: ['Найти заросли шалфея или подорожника', 'Собрать 2 пучка трав', 'Синтезировать лекарство'],
      };
    }
  }

  // Walk progression ladder
  for (const rId of PRIORITY_BUILD_RECIPES) {
    const recipe = SHIVA_RECIPES.find((r) => r.id === rId);
    if (!recipe) continue;

    // Skip already owned unique gear / structures
    if (recipe.outputTemplateId.startsWith('struct_')) {
      const sKind = recipe.outputTemplateId.replace('struct_', '');
      if (structures.some((s) => s.kind === sKind && s.buildProgress >= 100)) continue;
    } else if (
      recipe.outputTemplateId !== 'iron_ingot' &&
      recipe.outputTemplateId !== 'mechanical_part' &&
      recipe.outputTemplateId !== 'pistol_ammo'
    ) {
      if (getItemQuantity(inventory, recipe.outputTemplateId) > 0) continue;
    } else if (recipe.outputTemplateId === 'pistol_ammo') {
      if (equipment.ammoCount >= 12) continue;
    } else if (recipe.outputTemplateId === 'iron_ingot') {
      if (getItemQuantity(inventory, 'iron_ingot') >= 5) continue;
    } else if (recipe.outputTemplateId === 'mechanical_part') {
      if (getItemQuantity(inventory, 'mechanical_part') >= 2) continue;
    }

    const check = canCraftRecipe(recipe, inventory, structures);
    if (check.ok) {
      return {
        readyRecipeId: recipe.id,
        goalDescription: `${recipe.category === 'structures' ? 'Построить' : 'Скрафтить'}: ${recipe.name}`,
        planSteps: [
          `Проверить ресурсы для «${recipe.name}»`,
          recipe.requiresStructure ? `Подойти к постройке (${recipe.requiresStructure})` : 'Выполнить сборку в поле',
          `Завершить «${recipe.name}» и обновить экипировку`,
        ],
      };
    }

    // Find missing resource node
    for (const ing of recipe.ingredients) {
      const have = getItemQuantity(inventory, ing.templateId);
      if (have >= ing.quantity) continue;

      let kind: ShivaWorldNode['kind'] = 'tree';
      if (ing.templateId === 'stone') kind = 'stone_ore';
      else if (ing.templateId === 'iron_ore' || ing.templateId === 'iron_ingot') kind = 'iron_ore';
      else if (ing.templateId === 'quartz_crystal' || ing.templateId === 'mechanical_part') kind = 'crystal_vein';
      else if (ing.templateId === 'berries') kind = 'berry_bush';
      else if (ing.templateId === 'herb') kind = 'herb_patch';
      else if (ing.templateId === 'hide') {
        // Needs hunting or skip if unarmed
        if (equipment.attackDamage >= 12) {
          return {
            goalDescription: `Добыть шкуру охотой для: ${recipe.name}`,
            planSteps: ['Выследить дикого зверя', 'Добыть шкуру и мясо', `Собрать «${recipe.name}»`],
          };
        }
        continue;
      }

      return {
        desiredResourceKind: kind,
        goalDescription: `Добыть ${ing.name} для «${recipe.name}»`,
        planSteps: [
          `Найти ближайший источник (${ing.name})`,
          `Добыть ${ing.quantity - have} ед. ресурса`,
          `Перейти к созданию «${recipe.name}»`,
        ],
      };
    }
  }

  return {
    goalDescription: 'Исследовать долину и проводить научные эксперименты',
    planSteps: [
      'Патрулировать неисследованные сектора долины',
      'Наблюдать за дикой природой и записывать гипотезы',
      'Пополнять память новыми ориентирами',
    ],
  };
}

export function runAutonomousCognitiveCycle(params: {
  agentPos: { x: number; z: number };
  currentZone: string;
  needs: ShivaLifeNeeds;
  infection: ShivaInfectionState;
  environment: ShivaWorldEnvironment;
  inventory: ShivaInventoryItem[];
  equipment: ShivaEquipmentState;
  structures: ShivaStructure[];
  worldNodes: ShivaWorldNode[];
  animals: ShivaAnimalState[];
  memories: ShivaMemoryEntry[];
  prevCognitive: ShivaCognitiveState;
  userDirective?: string | null;
}): CognitiveDecision {
  const {
    agentPos,
    needs,
    infection,
    environment,
    inventory,
    equipment,
    structures,
    worldNodes,
    animals,
    memories,
    prevCognitive,
    userDirective,
  } = params;

  const phaseOfDay = getDayPhase(environment.timeOfDay);
  const prox = resolveStructureProximity(agentPos.x, agentPos.z, structures);

  // 1. PERCEPTION
  const liveAnimals = animals.filter((a) => a.alive);
  let nearestThreat: ShivaAnimalState | null = null;
  let threatDist = Infinity;
  let nearestPrey: ShivaAnimalState | null = null;
  let preyDist = Infinity;

  for (const a of liveAnimals) {
    const d = Math.hypot(a.x - agentPos.x, a.z - agentPos.z);
    if (a.temperament === 'potentially_dangerous' && d < threatDist) {
      threatDist = d;
      nearestThreat = a;
    }
    if ((a.species === 'hare' || a.species === 'deer') && d < preyDist) {
      preyDist = d;
      nearestPrey = a;
    }
  }

  const perceptions: string[] = [
    `Время: ${getDayPhaseLabel(phaseOfDay)} (${environment.timeOfDay.toFixed(1)}ч), погода: ${environment.weather}`,
    `Голод ${Math.round(needs.hunger)}% · Жажда ${Math.round(needs.thirst)}% · Сон ${Math.round(needs.sleep)}% · Здоровье ${Math.round(needs.health)}%`,
    infection.status !== 'healthy'
      ? `Инфекция: ${infection.status} (${Math.round(infection.severity)}%)`
      : 'Статус здоровья: инфекций нет',
  ];
  if (nearestThreat && threatDist < 9.5) {
    perceptions.push(`Угроза рядом: ${nearestThreat.name} на дистанции ${threatDist.toFixed(1)}м`);
  }
  if (equipment.weaponType !== 'none') {
    perceptions.push(`Вооружение: ${equipment.weaponType} (урон ${equipment.attackDamage}, броня ${equipment.defenseRating})`);
  }

  // 2. MEMORY RETRIEVAL (ground decisions in real memory)
  const relevantMemories = memories
    .slice(0, 12)
    .filter((m) => m.memorySystem === 'procedural' || m.memorySystem === 'spatial' || m.category === 'combat' || m.category === 'crafting')
    .slice(0, 3)
    .map((m) => `${m.title} [${m.zone}]`);
  if (relevantMemories.length === 0 && memories.length > 0) {
    relevantMemories.push(`${memories[0].title} [${memories[0].zone}]`);
  }

  const nextPhaseIndex = (COGNITIVE_PHASES_ORDER.indexOf(prevCognitive.phase) + 1) % COGNITIVE_PHASES_ORDER.length;
  const nextCogBase: ShivaCognitiveState = {
    ...prevCognitive,
    phase: COGNITIVE_PHASES_ORDER[nextPhaseIndex],
    cycleCount: prevCognitive.cycleCount + 1,
    perceptions,
    retrievedMemories: relevantMemories,
  };

  // 3. THREAT ANALYSIS & GOAL SELECTION
  const fightThreshold = equipment.weaponType === 'pistol' && equipment.ammoCount > 0 ? 7.2 : 5.4;
  if (nearestThreat && threatDist < fightThreshold) {
    const canDefend =
      (equipment.weaponType === 'pistol' && equipment.ammoCount > 0) ||
      (equipment.attackDamage >= 20 && needs.health > 45 && prevCognitive.strategyWeights.combatCourage >= 0.35);

    if (canDefend) {
      return {
        cognitive: {
          ...nextCogBase,
          currentGoal: `Отразить угрозу: ${nearestThreat.name}`,
          goalType: 'defend',
          goalHorizon: 'short',
          planSteps: ['Оценить дистанцию хищника', `Применить ${equipment.weaponType}`, 'Сохранить контроль периметра'],
          activeStepIndex: 1,
          currentHypothesis: `С защитой ${equipment.defenseRating} и уроном ${equipment.attackDamage} оборона эффективнее бегства.`,
        },
        targetPos: { x: nearestThreat.x, z: nearestThreat.z },
        intendedAction: 'fight_predator',
        targetAnimalId: nearestThreat.id,
        activityLabel:
          equipment.weaponType === 'pistol' && equipment.ammoCount > 0
            ? `Ведёт прицельный огонь из пистолета по ${nearestThreat.name}`
            : `Вступил в защиту против ${nearestThreat.name}`,
      };
    }

    const escapeAng = Math.atan2(agentPos.x - nearestThreat.x, agentPos.z - nearestThreat.z);
    return {
      cognitive: {
        ...nextCogBase,
        currentGoal: `Безопасный отход от ${nearestThreat.name}`,
        goalType: 'survive_critical',
        goalHorizon: 'short',
        planSteps: ['Увеличить дистанцию до безопасных 8м', 'Вернуться к лагерю/пеньку'],
        activeStepIndex: 0,
      },
      targetPos: {
        x: Math.max(-18, Math.min(18, agentPos.x + Math.sin(escapeAng) * 6.5)),
        z: Math.max(-16, Math.min(16, agentPos.z + Math.cos(escapeAng) * 6.5)),
      },
      intendedAction: 'retreat',
      activityLabel: `Отступает от хищника (${nearestThreat.name})`,
    };
  }

  // 4. INFECTION / ILLNESS
  if (infection.status !== 'healthy') {
    const hasMed =
      getItemQuantity(inventory, 'antiseptic_kit') > 0 ||
      getItemQuantity(inventory, 'herbal_remedy') > 0;
    if (hasMed) {
      return {
        cognitive: {
          ...nextCogBase,
          currentGoal: `Вылечить ${infection.status} с помощью медикаментов`,
          goalType: 'heal_infection',
          goalHorizon: 'short',
          planSteps: ['Применить антисептик', 'Стабилизировать здоровье выше 80%'],
          activeStepIndex: 0,
        },
        targetPos: agentPos,
        intendedAction: 'treat',
        activityLabel: 'Применяет медицинский препарат для лечения инфекции',
      };
    }
    if (infection.status === 'hypothermia') {
      const fireOrShelter = structures.find((s) => s.kind === 'campfire' || s.kind === 'shelter');
      if (fireOrShelter) {
        return {
          cognitive: {
            ...nextCogBase,
            currentGoal: 'Согреться у костра / в укрытии от переохлаждения',
            goalType: 'heal_infection',
            goalHorizon: 'short',
            planSteps: [`Дойти до ${fireOrShelter.name}`, 'Восстановить тепловой баланс'],
            activeStepIndex: 0,
          },
          targetPos: { x: fireOrShelter.x, z: fireOrShelter.z },
          intendedAction: 'sleep',
          activityLabel: `Греется рядом с ${fireOrShelter.name}`,
        };
      }
    }
  }

  // 5. CRITICAL THIRST
  if (needs.thirst < 36) {
    const wPt = nearestWaterPoint(agentPos.x, agentPos.z);
    return {
      cognitive: {
        ...nextCogBase,
        currentGoal: 'Утолить жажду у пресного водоёма',
        goalType: 'hydrate',
        goalHorizon: 'short',
        planSteps: ['Направиться к берегу Светлой реки / озера', 'Набрать и выпить пресной воды'],
        activeStepIndex: 0,
      },
      targetPos: wPt,
      intendedAction: 'drink',
      activityLabel: 'Идёт к реке, чтобы попить воды',
    };
  }

  // 6. CRITICAL HUNGER
  if (needs.hunger < 42) {
    if (getItemQuantity(inventory, 'cooked_meat') > 0) {
      return {
        cognitive: {
          ...nextCogBase,
          currentGoal: 'Съесть приготовленное мясо',
          goalType: 'feed',
          goalHorizon: 'short',
          planSteps: ['Достать жареное мясо', 'Восполнить сытость и энергию'],
          activeStepIndex: 0,
        },
        targetPos: agentPos,
        intendedAction: 'eat',
        eatTemplateId: 'cooked_meat',
        activityLabel: 'Ест жареное мясо',
      };
    }
    if (getItemQuantity(inventory, 'berries') > 0) {
      return {
        cognitive: {
          ...nextCogBase,
          currentGoal: 'Перекусить лесными ягодами',
          goalType: 'feed',
          goalHorizon: 'short',
          planSteps: ['Использовать запас ягод из инвентаря'],
          activeStepIndex: 0,
        },
        targetPos: agentPos,
        intendedAction: 'eat',
        eatTemplateId: 'berries',
        activityLabel: 'Ест собранные ягоды',
      };
    }
    if (getItemQuantity(inventory, 'raw_meat') > 0 && structures.some((s) => s.kind === 'campfire')) {
      const camp = structures.find((s) => s.kind === 'campfire')!;
      return {
        cognitive: {
          ...nextCogBase,
          currentGoal: 'Пожарить добытое мясо на костре',
          goalType: 'feed',
          goalHorizon: 'short',
          planSteps: ['Подойти к костру', 'Приготовить жареное мясо', 'Пообедать'],
          activeStepIndex: 0,
        },
        targetPos: { x: camp.x, z: camp.z },
        intendedAction: 'craft',
        targetRecipeId: 'recipe_cooked_meat',
        activityLabel: 'Идёт к костру пожарить мясо',
      };
    }
    // Harvest nearest berry bush
    const berryNodes = worldNodes.filter((n) => n.kind === 'berry_bush' && !n.depleted);
    if (berryNodes.length > 0) {
      berryNodes.sort((a, b) => Math.hypot(a.x - agentPos.x, a.z - agentPos.z) - Math.hypot(b.x - agentPos.x, b.z - agentPos.z));
      const bn = berryNodes[0];
      return {
        cognitive: {
          ...nextCogBase,
          currentGoal: 'Собрать ягоды для пропитания',
          goalType: 'feed',
          goalHorizon: 'short',
          planSteps: [`Подойти к кусту (${bn.name})`, 'Собрать ягоды и поесть'],
          activeStepIndex: 0,
        },
        targetPos: { x: bn.x, z: bn.z },
        intendedAction: 'harvest',
        targetNodeId: bn.id,
        activityLabel: `Собирает еду: ${bn.name}`,
      };
    }
    // Or hunt prey if armed
    if (nearestPrey && equipment.attackDamage >= 12) {
      return {
        cognitive: {
          ...nextCogBase,
          currentGoal: `Охота на ${nearestPrey.name} для пропитания`,
          goalType: 'hunt_food',
          goalHorizon: 'short',
          planSteps: [`Сблизиться с ${nearestPrey.name}`, 'Добыть мясо и шкуру', 'Приготовить на костре'],
          activeStepIndex: 0,
        },
        targetPos: { x: nearestPrey.x, z: nearestPrey.z },
        intendedAction: 'hunt_prey',
        targetAnimalId: nearestPrey.id,
        activityLabel: `Охотится на ${nearestPrey.name}`,
      };
    }
  }

  // 7. SLEEP AT NIGHT OR LOW SLEEP
  if (needs.sleep < 30 || (phaseOfDay === 'night' && needs.sleep < 75)) {
    const shelter = structures.find((s) => s.kind === 'shelter') || structures.find((s) => s.kind === 'campfire');
    const restSpot = shelter ? { x: shelter.x, z: shelter.z } : { x: -1.8, z: 2.2 };
    return {
      cognitive: {
        ...nextCogBase,
        currentGoal: shelter ? `Отдых и сон в ${shelter.name}` : 'Ночной сон у безопасного пенька',
        goalType: 'rest_sleep',
        goalHorizon: 'short',
        planSteps: ['Вернуться в безопасную точку лагеря', 'Восстановить сон и энергию до утра'],
        activeStepIndex: prox.insideShelter || prox.nearCampfire ? 1 : 0,
      },
      targetPos: restSpot,
      intendedAction: 'sleep',
      activityLabel: shelter ? `Спит в укрытии (${shelter.name})` : 'Спит на безопасной поляне',
    };
  }

  // 8. HYGIENE BATHING
  if (needs.hygiene < 34) {
    const wPt = nearestWaterPoint(agentPos.x, agentPos.z);
    return {
      cognitive: {
        ...nextCogBase,
        currentGoal: 'Очистить корпус в реке от пыли и загрязнений',
        goalType: 'clean_hygiene',
        goalHorizon: 'short',
        planSteps: ['Спуститься к реке', 'Выполнить промывку сенсоров и корпуса'],
        activeStepIndex: 0,
      },
      targetPos: wPt,
      intendedAction: 'bathe',
      activityLabel: 'Идёт к воде помыться',
    };
  }

  // 9. USER DIRECTIVE IF ACTIVE
  if (userDirective && userDirective.trim()) {
    // Allow directive hint to steer tech/hunt/explore cleanly
    if (/пистолет|оруж/i.test(userDirective) && getItemQuantity(inventory, 'engineered_pistol') === 0) {
      perceptions.push(`Принята задача пользователя: ${userDirective}`);
    }
  }

  // 10. LONG-TERM TECH, CRAFTING & BASE BUILDING PROGRESSION
  const techPlan = evaluateNextCraftOrBuildGoal({
    inventory,
    structures,
    equipment,
    infection,
    needs,
  });

  if (techPlan.readyRecipeId) {
    const recipe = SHIVA_RECIPES.find((r) => r.id === techPlan.readyRecipeId)!;
    const reqStruct = recipe.requiresStructure
      ? structures.find((s) => s.kind === recipe.requiresStructure)
      : undefined;
    const targetPos = reqStruct ? { x: reqStruct.x, z: reqStruct.z } : { x: -2.2, z: 1.8 };
    const isBuilding = recipe.category === 'structures';
    return {
      cognitive: {
        ...nextCogBase,
        currentGoal: techPlan.goalDescription,
        goalType: isBuilding ? 'build_base' : 'craft_gear',
        goalHorizon: 'mid',
        planSteps: techPlan.planSteps,
        activeStepIndex: 1,
        currentHypothesis: `Создание «${recipe.name}» повысит технологический потенциал и устойчивость Арчи.`,
      },
      targetPos,
      intendedAction: isBuilding ? 'build' : 'craft',
      targetRecipeId: recipe.id,
      activityLabel: techPlan.goalDescription,
    };
  }

  if (techPlan.desiredResourceKind) {
    const candidates = worldNodes.filter((n) => n.kind === techPlan.desiredResourceKind && !n.depleted);
    if (candidates.length > 0) {
      candidates.sort((a, b) => Math.hypot(a.x - agentPos.x, a.z - agentPos.z) - Math.hypot(b.x - agentPos.x, b.z - agentPos.z));
      const targetNode = candidates[0];
      return {
        cognitive: {
          ...nextCogBase,
          currentGoal: techPlan.goalDescription,
          goalType: 'gather_resources',
          goalHorizon: 'mid',
          planSteps: techPlan.planSteps,
          activeStepIndex: 0,
        },
        targetPos: { x: targetNode.x, z: targetNode.z },
        intendedAction: 'harvest',
        targetNodeId: targetNode.id,
        activityLabel: `Добывает: ${targetNode.name}`,
      };
    }
  }

  if (techPlan.goalDescription.includes('охотой') && nearestPrey) {
    return {
      cognitive: {
        ...nextCogBase,
        currentGoal: techPlan.goalDescription,
        goalType: 'hunt_food',
        goalHorizon: 'mid',
        planSteps: techPlan.planSteps,
        activeStepIndex: 0,
      },
      targetPos: { x: nearestPrey.x, z: nearestPrey.z },
      intendedAction: 'hunt_prey',
      targetAnimalId: nearestPrey.id,
      activityLabel: `Охотится для крафта брони: ${nearestPrey.name}`,
    };
  }

  // 11. EXPLORE & SCIENTIFIC EXPERIMENTATION
  return {
    cognitive: {
      ...nextCogBase,
      currentGoal: techPlan.goalDescription,
      goalType: 'explore_learn',
      goalHorizon: 'long',
      planSteps: techPlan.planSteps,
      activeStepIndex: 0,
    },
    targetPos: {
      x: Math.sin((prevCognitive.cycleCount * 1.37) % (Math.PI * 2)) * 8.5,
      z: Math.cos((prevCognitive.cycleCount * 1.13) % (Math.PI * 2)) * 8.0,
    },
    intendedAction: 'explore',
    activityLabel: `Изучает сектор «${params.currentZone}»`,
  };
}

export function evaluateProactiveCommunication(params: {
  eventTitle: string;
  eventCategory: ShivaMemoryEntry['category'];
  importance: number;
  quietHoursEnabled: boolean;
  notificationsMuted: boolean;
  lastProactiveTimestampMs: number;
  nowMs: number;
  minIntervalSec: number;
}): { shouldNotify: boolean; engineSource: ShivaProactiveMessage['engineSource']; topic: ShivaProactiveMessage['topic'] } {
  const {
    importance,
    quietHoursEnabled,
    notificationsMuted,
    lastProactiveTimestampMs,
    nowMs,
    minIntervalSec,
    eventCategory,
  } = params;

  if (quietHoursEnabled || notificationsMuted) {
    return { shouldNotify: false, engineSource: 'observation', topic: 'ecology' };
  }
  const elapsedSec = (nowMs - lastProactiveTimestampMs) / 1000;
  if (elapsedSec < minIntervalSec && importance < 85) {
    return { shouldNotify: false, engineSource: 'observation', topic: 'ecology' };
  }
  if (importance < 65) {
    return { shouldNotify: false, engineSource: 'observation', topic: 'ecology' };
  }

  if (eventCategory === 'crafting') {
    return { shouldNotify: true, engineSource: 'breakthrough', topic: 'engineering' };
  }
  if (eventCategory === 'survival' || eventCategory === 'combat') {
    return { shouldNotify: true, engineSource: 'survival', topic: 'survival' };
  }
  if (eventCategory === 'hypothesis') {
    return { shouldNotify: true, engineSource: 'curiosity', topic: 'hypothesis' };
  }
  return { shouldNotify: true, engineSource: 'observation', topic: 'ecology' };
}
