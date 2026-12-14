import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const prevDataDir = process.env.BILIMORA_DATA_DIR;
const prevGeminiKey = process.env.GEMINI_API_KEY;
const isolatedDir = fs.mkdtempSync(path.join(os.tmpdir(), 'bilimora-shiva-life-'));
process.env.BILIMORA_DATA_DIR = isolatedDir;
delete process.env.GEMINI_API_KEY;

import {
  addInventoryItem,
  craftRecipe,
  getInventoryWeight,
  getItemQuantity,
  harvestWorldNode,
  runPhysicsExperiment,
} from '../src/simulation/shivaCraftingEngine.ts';
import {
  applyConsumeFood,
  applyMedicalTreatment,
  getDayPhase,
  resolveCombatStrike,
  stepSurvivalTick,
} from '../src/simulation/shivaLifeEngine.ts';
import {
  COGNITIVE_PHASES_ORDER,
  evaluateProactiveCommunication,
  runAutonomousCognitiveCycle,
} from '../src/simulation/shivaCognitiveEngine.ts';
import {
  createInitialAnimals,
  createInitialCognitiveState,
  createInitialEquipment,
  createInitialInfection,
  createInitialInventory,
  createInitialLifeNeeds,
  createInitialWorldNodes,
} from '../src/simulation/shivaWorldData.ts';
import {
  converseWithShivaAgent,
  createShivaBackup,
  getShivaWorkspaceState,
  resetShivaWorkspaceMemory,
  restoreShivaBackup,
  syncShivaFullState,
} from '../server/services/shivaEngine.ts';

after(() => {
  if (prevDataDir === undefined) delete process.env.BILIMORA_DATA_DIR;
  else process.env.BILIMORA_DATA_DIR = prevDataDir;
  if (prevGeminiKey !== undefined) process.env.GEMINI_API_KEY = prevGeminiKey;
  fs.rmSync(isolatedDir, { recursive: true, force: true });
});

describe('SHIVA Autonomous Artificial Life — Survival, Crafting, Weapons, Cognition & Persistence', () => {
  const testUser = 'shiva_e2e_user';

  before(() => {
    resetShivaWorkspaceMemory(testUser);
  });

  it('models day phases, metabolism, hypothermia infection, raw-meat poisoning, and medical recovery', () => {
    assert.strictEqual(getDayPhase(7.5), 'morning');
    assert.strictEqual(getDayPhase(13.0), 'day');
    assert.strictEqual(getDayPhase(19.5), 'evening');
    assert.strictEqual(getDayPhase(2.0), 'night');

    // Extreme cold winter night without campfire/shelter -> drops temperature & triggers hypothermia
    const needs = createInitialLifeNeeds();
    needs.temperature = 28;
    const infection = createInitialInfection();

    const coldTick = stepSurvivalTick({
      dtSec: 2.0,
      agentPos: { x: -4, z: -12 },
      activityState: 'exploring',
      needs,
      infection,
      environment: { timeOfDay: 1.5, autoCycleTime: true, weather: 'snow', season: 'winter', dayCount: 2 },
      structures: [],
      equipment: createInitialEquipment(),
    });
    assert.strictEqual(coldTick.infection.status, 'hypothermia');
    assert.ok(coldTick.contractedInfection);

    // Eating raw meat causes food poisoning if healthy
    let inv = addInventoryItem(createInitialInventory(), 'raw_meat', 1);
    const eatRaw = applyConsumeFood({
      templateId: 'raw_meat',
      inventory: inv,
      needs: { ...createInitialLifeNeeds(), hunger: 40 },
      infection: createInitialInfection(),
    });
    assert.strictEqual(eatRaw.success, true);
    assert.strictEqual(eatRaw.infection.status, 'food_poisoning');

    // Crafting/using antiseptic kit cures infection and restores health
    inv = addInventoryItem(eatRaw.inventory, 'antiseptic_kit', 1);
    const healed = applyMedicalTreatment({
      inventory: inv,
      needs: { ...eatRaw.needs, health: 62 },
      infection: eatRaw.infection,
    });
    assert.strictEqual(healed.usedMedicine, 'Медпакет Арчи');
    assert.strictEqual(healed.infection.status, 'healthy');
    assert.ok(healed.needs.health >= 90);
  });

  it('harvests real world nodes, crafts tools, builds shelter & workbench, equips armor, and crafts pistol + ammo', () => {
    let inv = createInitialInventory();
    let equip = createInitialEquipment();
    let structs: any[] = [];
    const nodes = createInitialWorldNodes();

    // Harvest a tree node until depleted
    let treeNode = nodes.find((n) => n.kind === 'tree')!;
    const beforeWood = getItemQuantity(inv, 'wood');
    for (let i = 0; i < 4 && !treeNode.depleted; i++) {
      const h = harvestWorldNode({ node: treeNode, inventory: inv, equipment: equip, nowMs: 10_000 + i * 100 });
      treeNode = h.node;
      inv = h.inventory;
      equip = h.equipment;
    }
    assert.strictEqual(treeNode.depleted, true);
    assert.ok(getItemQuantity(inv, 'wood') > beforeWood);
    assert.ok(getInventoryWeight(inv) > 0);

    // Provide raw resources to test full multi-stage crafting pipeline up to Pistol & Tier 3 Armor
    inv = addInventoryItem(inv, 'wood', 18);
    inv = addInventoryItem(inv, 'stone', 14);
    inv = addInventoryItem(inv, 'iron_ore', 8);
    inv = addInventoryItem(inv, 'quartz_crystal', 8);
    inv = addInventoryItem(inv, 'hide', 4);

    // Build Campfire & Workbench & Shelter
    for (const rId of ['recipe_campfire', 'recipe_workbench', 'recipe_shelter']) {
      const res = craftRecipe({
        recipeId: rId,
        inventory: inv,
        structures: structs,
        equipment: equip,
        dayCount: 2,
      });
      assert.strictEqual(res.success, true, `Failed recipe ${rId}: ${res.message}`);
      inv = res.inventory;
      structs = res.structures;
      equip = res.equipment;
    }
    assert.strictEqual(structs.length, 3);
    assert.ok(structs.some((s) => s.kind === 'shelter'));

    // Smelt iron -> craft mechanical part -> craft pistol + ammo -> craft crystal armor
    for (const rId of [
      'recipe_smelt_iron',
      'recipe_smelt_iron',
      'recipe_smelt_iron',
      'recipe_smelt_iron',
      'recipe_mechanical_part',
      'recipe_pistol',
      'recipe_pistol_ammo',
      'recipe_crystal_armor',
      'recipe_wooden_shield',
    ]) {
      const res = craftRecipe({
        recipeId: rId,
        inventory: inv,
        structures: structs,
        equipment: equip,
        dayCount: 3,
      });
      assert.strictEqual(res.success, true, `Failed recipe ${rId}: ${res.message}`);
      inv = res.inventory;
      structs = res.structures;
      equip = res.equipment;
    }

    assert.strictEqual(equip.weaponType, 'pistol');
    assert.strictEqual(equip.ammoCount, 6);
    assert.strictEqual(equip.armorTier, 3);
    assert.strictEqual(equip.shieldEquipped, true);
    assert.ok(equip.defenseRating >= 40);

    // Test hunting / shooting with engineered pistol consumes 1 ammo and drops meat + hide
    const hare = createInitialAnimals().find((a) => a.species === 'hare')!;
    const shot = resolveCombatStrike({
      attackerIsArchi: true,
      animal: hare,
      needs: createInitialLifeNeeds(),
      infection: createInitialInfection(),
      inventory: inv,
      equipment: equip,
      nowMs: 99_999,
    });
    assert.strictEqual(shot.shotFired, true);
    assert.strictEqual(shot.animal.alive, false);
    assert.strictEqual(shot.equipment.ammoCount, 5);
    assert.ok(getItemQuantity(shot.inventory, 'raw_meat') >= 1);
    assert.ok(getItemQuantity(shot.inventory, 'hide') >= 1);
  });

  it('validates physics experiments (both breakthrough and negative result) and full 8-phase cognitive cycle', () => {
    let inv = addInventoryItem(createInitialInventory(), 'quartz_crystal', 1);
    inv = addInventoryItem(inv, 'iron_ingot', 1);

    const okExp = runPhysicsExperiment({
      hypothesis: 'Кварц + железо образуют импульсный клапан',
      ingredients: ['quartz_crystal', 'iron_ingot'],
      inventory: inv,
      techStage: 3,
    });
    assert.strictEqual(okExp.record.success, true);
    assert.strictEqual(okExp.rewardedTemplateId, 'mechanical_part');

    const failExp = runPhysicsExperiment({
      hypothesis: 'Случайный тест без реагентов',
      ingredients: [],
      inventory: okExp.inventory,
      techStage: 1,
    });
    assert.strictEqual(failExp.record.success, false);

    // Multi-phase cognitive priority checks:
    // 1) Low thirst -> hydrate at water
    let cog = createInitialCognitiveState();
    const dThirst = runAutonomousCognitiveCycle({
      agentPos: { x: 0, z: 0 },
      currentZone: 'Солнечная поляна у пенька',
      needs: { ...createInitialLifeNeeds(), thirst: 22 },
      infection: createInitialInfection(),
      environment: { timeOfDay: 14, autoCycleTime: true, weather: 'clear', season: 'summer', dayCount: 1 },
      inventory: createInitialInventory(),
      equipment: createInitialEquipment(),
      structures: [],
      worldNodes: createInitialWorldNodes(),
      animals: createInitialAnimals(),
      memories: [],
      prevCognitive: cog,
    });
    assert.strictEqual(dThirst.intendedAction, 'drink');
    assert.strictEqual(dThirst.cognitive.phase, COGNITIVE_PHASES_ORDER[1]);

    // 2) Night & tired -> sleep
    cog = dThirst.cognitive;
    const dSleep = runAutonomousCognitiveCycle({
      agentPos: { x: 0, z: 0 },
      currentZone: 'Солнечная поляна у пенька',
      needs: { ...createInitialLifeNeeds(), sleep: 20 },
      infection: createInitialInfection(),
      environment: { timeOfDay: 23.5, autoCycleTime: true, weather: 'clear', season: 'autumn', dayCount: 1 },
      inventory: createInitialInventory(),
      equipment: createInitialEquipment(),
      structures: [],
      worldNodes: createInitialWorldNodes(),
      animals: createInitialAnimals(),
      memories: [],
      prevCognitive: cog,
    });
    assert.strictEqual(dSleep.intendedAction, 'sleep');

    // 3) Proactive communication gate respects quiet hours and importance threshold
    const mutedDecision = evaluateProactiveCommunication({
      eventTitle: 'Создан пистолет',
      eventCategory: 'crafting',
      importance: 95,
      quietHoursEnabled: true,
      notificationsMuted: false,
      lastProactiveTimestampMs: 0,
      nowMs: 100_000,
      minIntervalSec: 30,
    });
    assert.strictEqual(mutedDecision.shouldNotify, false);

    const activeDecision = evaluateProactiveCommunication({
      eventTitle: 'Создан пистолет',
      eventCategory: 'crafting',
      importance: 95,
      quietHoursEnabled: false,
      notificationsMuted: false,
      lastProactiveTimestampMs: 0,
      nowMs: 100_000,
      minIntervalSec: 30,
    });
    assert.strictEqual(activeDecision.shouldNotify, true);
    assert.strictEqual(activeDecision.engineSource, 'breakthrough');
  });

  it('persists full state, creates/restores backups, and answers grounded queries via shivaEngine', async () => {
    const initial = getShivaWorkspaceState(testUser);
    assert.ok(initial.needs);
    assert.ok(initial.worldNodes && initial.worldNodes.length > 0);

    const synced = syncShivaFullState(testUser, {
      needs: { ...initial.needs!, hunger: 64, health: 92 },
      techStage: 4,
      structures: [
        {
          id: 'st-test-1',
          kind: 'shelter',
          name: 'Деревянное укрытие',
          x: -6.2,
          z: 3.7,
          hp: 220,
          maxHp: 220,
          buildProgress: 100,
          active: true,
          builtAtDay: 3,
          tier: 2,
        },
      ],
    });
    assert.strictEqual(synced.techStage, 4);
    assert.strictEqual(synced.structures?.length, 1);

    const backup = createShivaBackup(testUser, 'Чекпоинт День 3');
    assert.strictEqual(backup.structuresCount, 1);

    // Mutate state & restore snapshot
    syncShivaFullState(testUser, { structures: [], techStage: 1 });
    const afterMutate = getShivaWorkspaceState(testUser);
    assert.strictEqual(afterMutate.structures?.length, 0);

    const restored = restoreShivaBackup(testUser, backup.id);
    assert.ok(restored);
    assert.strictEqual(restored!.structures?.length, 1);
    assert.strictEqual(restored!.techStage, 4);

    // Converse offline grounded response should cite real day/health/structures
    const chat = await converseWithShivaAgent({
      userKey: testUser,
      agentId: 'archi',
      message: 'Какие у тебя сейчас постройки и здоровье?',
    });
    assert.ok(chat.reply.includes('здоров'));
    assert.ok(chat.reply.includes('1') || chat.reply.includes('постройки'));
  });
});
