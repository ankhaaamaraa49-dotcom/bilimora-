import type {
  ShivaAnimalState,
  ShivaDayPhase,
  ShivaEquipmentState,
  ShivaInfectionState,
  ShivaInventoryItem,
  ShivaLifeNeeds,
  ShivaStructure,
  ShivaWorldEnvironment,
} from '../types/shiva.ts';
import { addInventoryItem, consumeInventoryItems, equipBestGear } from './shivaCraftingEngine.ts';
import { isNearWater } from './shivaWorldData.ts';

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

export function getDayPhase(timeOfDay: number): ShivaDayPhase {
  const h = ((timeOfDay % 24) + 24) % 24;
  if (h >= 6 && h < 11) return 'morning';
  if (h >= 11 && h < 18) return 'day';
  if (h >= 18 && h < 22) return 'evening';
  return 'night';
}

export function getDayPhaseLabel(phase: ShivaDayPhase): string {
  if (phase === 'morning') return 'Утро';
  if (phase === 'day') return 'День';
  if (phase === 'evening') return 'Вечер';
  return 'Ночь';
}

export function resolveStructureProximity(
  x: number,
  z: number,
  structures: ShivaStructure[]
): { nearCampfire: boolean; insideShelter: boolean; nearWorkbench: boolean; nearTurret: boolean } {
  let nearCampfire = false;
  let insideShelter = false;
  let nearWorkbench = false;
  let nearTurret = false;

  for (const s of structures) {
    if (s.buildProgress < 100 || !s.active) continue;
    const d = Math.hypot(x - s.x, z - s.z);
    if (s.kind === 'campfire' && d <= 4.2) nearCampfire = true;
    if (s.kind === 'shelter' && d <= 2.9) insideShelter = true;
    if (s.kind === 'workbench' && d <= 3.0) nearWorkbench = true;
    if (s.kind === 'auto_turret' && d <= 7.5) nearTurret = true;
  }
  return { nearCampfire, insideShelter, nearWorkbench, nearTurret };
}

export function stepSurvivalTick(params: {
  dtSec: number;
  agentPos: { x: number; z: number };
  activityState: string;
  needs: ShivaLifeNeeds;
  infection: ShivaInfectionState;
  environment: ShivaWorldEnvironment;
  structures: ShivaStructure[];
  equipment: ShivaEquipmentState;
}): {
  needs: ShivaLifeNeeds;
  infection: ShivaInfectionState;
  contractedInfection?: string;
  curedInfection?: string;
} {
  const { dtSec, agentPos, activityState, environment, structures, equipment } = params;
  const needs = { ...params.needs };
  let infection = { ...params.infection };

  const phase = getDayPhase(environment.timeOfDay);
  const prox = resolveStructureProximity(agentPos.x, agentPos.z, structures);
  const nearWater = isNearWater(agentPos.x, agentPos.z);

  const workMult =
    activityState === 'gathering' ||
    activityState === 'building' ||
    activityState === 'fighting' ||
    activityState === 'hunting' ||
    activityState === 'retreating'
      ? 1.55
      : activityState === 'sleeping'
      ? 0.25
      : 1.0;

  // Hunger & Thirst metabolism (1 game-minute scale)
  needs.hunger = clamp(needs.hunger - 0.14 * workMult * dtSec, 0, 100);
  needs.thirst = clamp(needs.thirst - 0.19 * workMult * dtSec, 0, 100);

  // Sleep & Energy
  const sleepDrain = phase === 'night' || phase === 'evening' ? 0.22 : 0.08;
  if (activityState === 'sleeping') {
    const shelterBonus = prox.insideShelter ? 2.4 : prox.nearCampfire ? 1.65 : 1.1;
    needs.sleep = clamp(needs.sleep + 2.6 * shelterBonus * dtSec, 0, 100);
    needs.energy = clamp(needs.energy + 3.1 * shelterBonus * dtSec, 0, 100);
  } else if (activityState === 'resting') {
    needs.sleep = clamp(needs.sleep + 0.7 * dtSec, 0, 100);
    needs.energy = clamp(needs.energy + 2.2 * dtSec, 0, 100);
  } else {
    needs.sleep = clamp(needs.sleep - sleepDrain * workMult * dtSec, 0, 100);
    needs.energy = clamp(needs.energy - 0.13 * workMult * dtSec, 0, 100);
  }

  // Hygiene
  if (activityState === 'bathing') {
    needs.hygiene = clamp(needs.hygiene + 8.5 * dtSec, 0, 100);
  } else {
    const dirtyMult =
      activityState === 'gathering' || activityState === 'fighting' || environment.weather === 'rain'
        ? 1.8
        : 1.0;
    needs.hygiene = clamp(needs.hygiene - 0.09 * dirtyMult * dtSec, 0, 100);
  }

  // Ambient Temperature & Thermal Comfort
  let targetTemp = 74;
  if (environment.season === 'winter') targetTemp -= 26;
  else if (environment.season === 'autumn') targetTemp -= 8;
  if (environment.weather === 'snow') targetTemp -= 22;
  else if (environment.weather === 'rain') targetTemp -= 14;
  else if (environment.weather === 'mist') targetTemp -= 6;
  if (phase === 'night') targetTemp -= 15;
  if (agentPos.z < -10) targetTemp -= 10; // cold mountain peaks

  // Armor & structures mitigate cold
  targetTemp += equipment.armorTier * 6;
  if (prox.nearCampfire) targetTemp += 28;
  if (prox.insideShelter) targetTemp += 24;
  targetTemp = clamp(targetTemp, 12, 86);

  needs.temperature = clamp(
    needs.temperature + (targetTemp - needs.temperature) * Math.min(1, 0.25 * dtSec),
    0,
    100
  );

  // Drinking / Bathing bonuses if right at water & performing action
  if (activityState === 'drinking' && nearWater) {
    needs.thirst = clamp(needs.thirst + 14 * dtSec, 0, 100);
  }

  // Social & Curiosity natural drift
  if (activityState === 'conversing' || activityState === 'seated_thinking') {
    needs.socialNeed = clamp(needs.socialNeed + 4.0 * dtSec, 0, 100);
  } else {
    needs.socialNeed = clamp(needs.socialNeed - 0.04 * dtSec, 0, 100);
  }

  if (activityState === 'exploring' || activityState === 'experimenting' || activityState === 'observing') {
    needs.curiosity = clamp(needs.curiosity + 0.45 * dtSec, 0, 100);
  } else {
    needs.curiosity = clamp(needs.curiosity - 0.03 * dtSec, 0, 100);
  }

  // Infection mechanics: hypothermia if prolonged cold without fire/shelter
  let contractedInfection: string | undefined;
  let curedInfection: string | undefined;

  if (infection.status === 'healthy') {
    if (needs.temperature < 32 && !prox.nearCampfire && !prox.insideShelter) {
      infection = {
        status: 'hypothermia',
        severity: 28,
        cause: `Переохлаждение (${environment.weather}, температура комфорта ${Math.round(needs.temperature)}%)`,
        diagnosedAt: new Date().toISOString(),
        treatmentProgress: 0,
      };
      contractedInfection = 'Переохлаждение (гипотермия)';
    } else if (needs.hygiene < 18 && needs.health < 75) {
      infection = {
        status: 'fever',
        severity: 24,
        cause: 'Загрязнение фильтров и критическое снижение гигиены',
        diagnosedAt: new Date().toISOString(),
        treatmentProgress: 0,
      };
      contractedInfection = 'Лихорадка от антисанитарии';
    }
  } else {
    // Natural recovery when warm, clean, resting/sleeping
    const goodConditions =
      (infection.status === 'hypothermia' && (needs.temperature > 58 || prox.nearCampfire || prox.insideShelter)) ||
      (infection.status !== 'hypothermia' && needs.hunger > 45 && needs.thirst > 45 && (activityState === 'sleeping' || activityState === 'resting' || prox.nearCampfire));

    if (goodConditions) {
      infection.treatmentProgress = clamp(infection.treatmentProgress + 2.4 * dtSec, 0, 100);
      infection.severity = clamp(infection.severity - 1.5 * dtSec, 0, 100);
      if (infection.treatmentProgress >= 100 || infection.severity <= 4) {
        curedInfection = infection.status;
        infection = {
          status: 'healthy',
          severity: 0,
          cause: 'Патогенов не обнаружено',
          diagnosedAt: null,
          treatmentProgress: 0,
        };
      }
    } else {
      infection.severity = clamp(infection.severity + 0.18 * dtSec, 0, 100);
    }
  }

  // Health impact from starvation, dehydration, temperature, infection
  let healthDelta = 0;
  if (needs.hunger < 12) healthDelta -= 0.75;
  if (needs.thirst < 10) healthDelta -= 0.95;
  if (needs.temperature < 22) healthDelta -= 0.45;
  if (infection.status !== 'healthy') healthDelta -= (infection.severity / 100) * 0.55;

  if (
    healthDelta === 0 &&
    needs.hunger > 55 &&
    needs.thirst > 55 &&
    needs.temperature > 42 &&
    infection.status === 'healthy'
  ) {
    healthDelta += activityState === 'sleeping' ? 1.25 : 0.35;
  }

  needs.health = clamp(needs.health + healthDelta * dtSec, 5, 100);

  return { needs, infection, contractedInfection, curedInfection };
}

export function applyConsumeFood(params: {
  templateId: 'berries' | 'cooked_meat' | 'raw_meat';
  inventory: ShivaInventoryItem[];
  needs: ShivaLifeNeeds;
  infection: ShivaInfectionState;
}): {
  success: boolean;
  message: string;
  inventory: ShivaInventoryItem[];
  needs: ShivaLifeNeeds;
  infection: ShivaInfectionState;
} {
  const consumed = consumeInventoryItems(params.inventory, [{ templateId: params.templateId, quantity: 1 }]);
  if (!consumed) {
    return {
      success: false,
      message: 'Нет выбранной еды в инвентаре.',
      inventory: params.inventory,
      needs: params.needs,
      infection: params.infection,
    };
  }

  const nextNeeds = { ...params.needs };
  let nextInf = { ...params.infection };

  if (params.templateId === 'berries') {
    nextNeeds.hunger = clamp(nextNeeds.hunger + 18, 0, 100);
    nextNeeds.thirst = clamp(nextNeeds.thirst + 6, 0, 100);
    return {
      success: true,
      message: 'Съедены лесные ягоды (+18% сытости, +6% жажды).',
      inventory: consumed,
      needs: nextNeeds,
      infection: nextInf,
    };
  }

  if (params.templateId === 'cooked_meat') {
    nextNeeds.hunger = clamp(nextNeeds.hunger + 44, 0, 100);
    nextNeeds.health = clamp(nextNeeds.health + 8, 0, 100);
    nextNeeds.energy = clamp(nextNeeds.energy + 10, 0, 100);
    return {
      success: true,
      message: 'Съедено жареное мясо (+44% сытости, +8% здоровья).',
      inventory: consumed,
      needs: nextNeeds,
      infection: nextInf,
    };
  }

  // Raw meat: fills hunger partially but risks food poisoning
  nextNeeds.hunger = clamp(nextNeeds.hunger + 20, 0, 100);
  if (nextInf.status === 'healthy') {
    nextInf = {
      status: 'food_poisoning',
      severity: 32,
      cause: 'Употребление сырого мяса без термообработки',
      diagnosedAt: new Date().toISOString(),
      treatmentProgress: 0,
    };
    return {
      success: true,
      message: 'Съедено сырое мясо (+20% сытости), но вызвано пищевое отравление!',
      inventory: consumed,
      needs: nextNeeds,
      infection: nextInf,
    };
  }

  return {
    success: true,
    message: 'Съедено сырое мясо (+20% сытости).',
    inventory: consumed,
    needs: nextNeeds,
    infection: nextInf,
  };
}

export function applyMedicalTreatment(params: {
  inventory: ShivaInventoryItem[];
  needs: ShivaLifeNeeds;
  infection: ShivaInfectionState;
}): {
  usedMedicine: string | null;
  inventory: ShivaInventoryItem[];
  needs: ShivaLifeNeeds;
  infection: ShivaInfectionState;
} {
  if (params.infection.status === 'healthy' && params.needs.health > 88) {
    return {
      usedMedicine: null,
      inventory: params.inventory,
      needs: params.needs,
      infection: params.infection,
    };
  }

  const kit = consumeInventoryItems(params.inventory, [{ templateId: 'antiseptic_kit', quantity: 1 }]);
  if (kit) {
    return {
      usedMedicine: 'Медпакет Арчи',
      inventory: kit,
      needs: { ...params.needs, health: clamp(params.needs.health + 30, 0, 100), temperature: Math.max(params.needs.temperature, 66) },
      infection: {
        status: 'healthy',
        severity: 0,
        cause: 'Патогенов не обнаружено',
        diagnosedAt: null,
        treatmentProgress: 0,
      },
    };
  }

  const herbMed = consumeInventoryItems(params.inventory, [{ templateId: 'herbal_remedy', quantity: 1 }]);
  if (herbMed) {
    const nextProg = clamp(params.infection.treatmentProgress + 68, 0, 100);
    const nextSev = clamp(params.infection.severity - 26, 0, 100);
    const cured = nextProg >= 100 || nextSev <= 5;
    return {
      usedMedicine: 'Травяной антисептик',
      inventory: herbMed,
      needs: { ...params.needs, health: clamp(params.needs.health + 15, 0, 100) },
      infection: cured
        ? { status: 'healthy', severity: 0, cause: 'Патогенов не обнаружено', diagnosedAt: null, treatmentProgress: 0 }
        : { ...params.infection, severity: nextSev, treatmentProgress: nextProg },
    };
  }

  return {
    usedMedicine: null,
    inventory: params.inventory,
    needs: params.needs,
    infection: params.infection,
  };
}

export function resolveCombatStrike(params: {
  attackerIsArchi: boolean;
  animal: ShivaAnimalState;
  needs: ShivaLifeNeeds;
  infection: ShivaInfectionState;
  inventory: ShivaInventoryItem[];
  equipment: ShivaEquipmentState;
  nowMs: number;
}): {
  animal: ShivaAnimalState;
  needs: ShivaLifeNeeds;
  infection: ShivaInfectionState;
  inventory: ShivaInventoryItem[];
  equipment: ShivaEquipmentState;
  logSummary: string | null;
  shotFired: boolean;
} {
  const nextAnimal = { ...params.animal };
  const nextNeeds = { ...params.needs };
  let nextInf = { ...params.infection };
  let nextInv = params.inventory.map((i) => ({ ...i }));
  let nextEquip = { ...params.equipment };
  let shotFired = false;
  let logSummary: string | null = null;

  if (!nextAnimal.alive) {
    return { animal: nextAnimal, needs: nextNeeds, infection: nextInf, inventory: nextInv, equipment: nextEquip, logSummary, shotFired };
  }

  if (params.attackerIsArchi) {
    let damage = nextEquip.attackDamage;
    if (nextEquip.weaponType === 'pistol' && nextEquip.ammoCount > 0) {
      const afterShot = consumeInventoryItems(nextInv, [{ templateId: 'pistol_ammo', quantity: 1 }]);
      if (afterShot) {
        nextInv = afterShot;
        shotFired = true;
        nextEquip = {
          ...nextEquip,
          ammoCount: Math.max(0, nextEquip.ammoCount - 1),
          lastShotAt: params.nowMs,
          lastShotTarget: { x: nextAnimal.x, z: nextAnimal.z },
        };
      } else {
        damage = 8;
      }
    }

    nextAnimal.hp = Math.max(0, nextAnimal.hp - damage);
    if (nextAnimal.hp === 0) {
      nextAnimal.alive = false;
      nextAnimal.respawnAtMs = params.nowMs + 85_000;
      const meatAmt = nextAnimal.species === 'bear' ? 3 : nextAnimal.species === 'deer' || nextAnimal.species === 'wolf' ? 2 : 1;
      const hideAmt = nextAnimal.species === 'hare' ? 1 : 2;
      nextInv = addInventoryItem(nextInv, 'raw_meat', meatAmt);
      nextInv = addInventoryItem(nextInv, 'hide', hideAmt);
      logSummary = `Добыча (${nextAnimal.name}): получено +${meatAmt} сырого мяса и +${hideAmt} шкуры.`;
    } else {
      logSummary = shotFired
        ? `Выстрел из пистолета по ${nextAnimal.name} (-${damage} HP).`
        : `Удар (${nextEquip.weaponType}) по ${nextAnimal.name} (-${damage} HP).`;
    }
    nextEquip = equipBestGear(nextInv, nextEquip);
    return { animal: nextAnimal, needs: nextNeeds, infection: nextInf, inventory: nextInv, equipment: nextEquip, logSummary, shotFired };
  }

  // Predator counter-attack on ARCHI
  const rawBite = nextAnimal.species === 'bear' ? 16 : 9;
  const mitigated = Math.max(2, Math.round(rawBite * (1 - Math.min(0.72, nextEquip.defenseRating / 55))));
  nextNeeds.health = clamp(nextNeeds.health - mitigated, 5, 100);
  nextNeeds.safety = clamp(nextNeeds.safety - 12, 10, 100);

  // Armor wear
  if (nextEquip.armorId) {
    const ar = nextInv.find((i) => i.id === nextEquip.armorId);
    if (ar) ar.durability = Math.max(0, ar.durability - 2);
  }

  // Wound infection chance when unarmored or low hygiene
  const infRisk = nextEquip.armorTier === 0 ? 0.35 : 0.12;
  if (nextInf.status === 'healthy' && ((params.nowMs % 100) / 100 < infRisk || nextNeeds.hygiene < 40)) {
    nextInf = {
      status: 'wound_infection',
      severity: 34,
      cause: `Укус хищника (${nextAnimal.name}) при защите ${nextEquip.defenseRating}`,
      diagnosedAt: new Date().toISOString(),
      treatmentProgress: 0,
    };
  }

  nextEquip = equipBestGear(nextInv, nextEquip);
  return {
    animal: nextAnimal,
    needs: nextNeeds,
    infection: nextInf,
    inventory: nextInv,
    equipment: nextEquip,
    logSummary: `${nextAnimal.name} атаковал Арчи (-${mitigated} HP, броня ${nextEquip.defenseRating}).`,
    shotFired: false,
  };
}
