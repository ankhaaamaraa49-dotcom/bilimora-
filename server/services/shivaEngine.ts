import type {
  ShivaAgentId,
  ShivaAiExecutionTelemetry,
  ShivaAuditSnapshot,
  ShivaConversationSettings,
  ShivaExperimentRecord,
  ShivaMemoryEntry,
  ShivaMemorySystemType,
  ShivaPersistedState,
  ShivaProactiveMessage,
  ShivaWorldEnvironment,
} from '../../src/types/shiva.ts';
import {
  createInitialAnimals,
  createInitialCognitiveState,
  createInitialEquipment,
  createInitialInfection,
  createInitialInventory,
  createInitialLifeNeeds,
  createInitialWorldNodes,
  hydrateShivaPersistedState,
} from '../../src/simulation/shivaWorldData.ts';
import { orchestrateArchiChat } from './agentOrchestrator.ts';
import {
  generateContentWithTextFallback,
  getAiTelemetry,
  isAiConfigured,
  recordAiCallMetric,
} from './aiClient.ts';
import { readJsonStore, scheduleJsonStoreWrite } from '../utils/atomicStore.ts';

const SHIVA_STORE_FILE = '.server_shiva_store.json';

export interface ShivaBackupEntry {
  id: string;
  label: string;
  createdAt: string;
  dayCount: number;
  structuresCount: number;
  memoriesCount: number;
  snapshot: ShivaPersistedState;
}

interface ShivaStoreRoot {
  workspaces: Record<string, ShivaPersistedState>;
  backups?: Record<string, ShivaBackupEntry[]>;
}

function createInitialState(): ShivaPersistedState {
  const now = new Date().toISOString();
  const base = {
    version: 2,
    agents: {
      archi: {
        id: 'archi' as const,
        name: 'ARCHI',
        ruName: 'Арчи',
        roleTitle: 'Автономный агент выживания, инженерии и исследований',
        apiIntegrationStatus: 'live_api_connected' as const,
        integrationNote:
          'Интегрирован с интеллектуальным ядром Bilimora и модулем синтеза речи.',
        accentHex: '#38BDF8',
        secondaryHex: '#A855F7',
        position: { x: -3.2, y: 0, z: 2.8 },
        headingRad: 0.4,
        activityState: 'exploring' as const,
        activityLabel: 'Изучает восточную поляну и собирает ресурсы',
        currentZone: 'Солнечная поляна у пенька',
        gauges: {
          energy: 86,
          curiosity: 78,
          fatigue: 14,
          exploration: 42,
          safety: 94,
        },
        nearestStumpId: 'stump-clearing-1',
        stepsWalked: 124,
        observationsCount: 5,
      },
    },
    environment: {
      timeOfDay: 9.5,
      autoCycleTime: true,
      weather: 'clear' as const,
      season: 'autumn' as const,
      dayCount: 1,
    },
    settings: {
      proactiveIntervalSec: 25,
      quietHoursEnabled: false,
      notificationsMuted: false,
      autoSpeakResponses: false,
    },
    memories: [
      {
        id: 'mem-init-1',
        agentId: 'archi' as const,
        category: 'location' as const,
        memorySystem: 'spatial' as const,
        title: 'Картографирован сектор «Солнечная поляна и старый пенёк»',
        details:
          'Зафиксированы координаты безопасного пенька (x: -1.8, z: 2.2) для остановки, базового лагеря и диалога.',
        zone: 'Солнечная поляна у пенька',
        timestamp: now,
        resolved: true,
        tags: ['поляна', 'безопасная зона', 'ориентир'],
        importance: 85,
        coords: { x: -1.8, z: 2.2 },
        outcome: 'success' as const,
      },
      {
        id: 'mem-init-2',
        agentId: 'archi' as const,
        category: 'animal' as const,
        memorySystem: 'episodic' as const,
        title: 'Наблюдение за лесным оленем у Светлой реки',
        details:
          'Олень приблизился к воде на дистанцию ~7 м и спокойно пил, не проявляя тревоги.',
        zone: 'Светлая река',
        timestamp: now,
        resolved: true,
        tags: ['олень', 'экосистема', 'поведение'],
        importance: 70,
        coords: { x: 5.2, z: 3.4 },
        outcome: 'neutral' as const,
      },
      {
        id: 'mem-init-3',
        agentId: 'archi' as const,
        category: 'crafting' as const,
        memorySystem: 'procedural' as const,
        title: 'Технологический план: от каменных орудий к инженерному пистолету',
        details:
          'Последовательность выживания: топор и кирка -> костёр и укрытие -> верстак -> выплавка железа -> броня и пистолет «Импульс-1».',
        zone: 'Солнечная поляна у пенька',
        timestamp: now,
        resolved: false,
        tags: ['технология', 'крафт', 'инженерия'],
        importance: 90,
        outcome: 'neutral' as const,
      },
      {
        id: 'mem-init-4',
        agentId: 'archi' as const,
        category: 'observation' as const,
        memorySystem: 'semantic' as const,
        title: 'Термопрофиль входа в Кристальную пещеру и залежи руды',
        details:
          'У пещеры (x: 7.5, z: -8.5) обнаружены выходы кварцевых кристаллов и железной породы.',
        zone: 'Кристальная пещера',
        timestamp: now,
        resolved: true,
        tags: ['кристаллы', 'железо', 'пещера'],
        importance: 82,
        coords: { x: 7.5, z: -8.5 },
        outcome: 'success' as const,
      },
      {
        id: 'mem-init-5',
        agentId: 'archi' as const,
        category: 'research' as const,
        memorySystem: 'spatial' as const,
        title: 'Незавершённое исследование: маршруты волков на северном хребте',
        details:
          'В северном секторе (z < -10) патрулируют волки и медведь. Без брони или оружия следует держать дистанцию.',
        zone: 'Северный горный склон',
        timestamp: now,
        resolved: false,
        tags: ['волк', 'безопасность', 'исследование'],
        importance: 88,
        coords: { x: -4.2, z: -13.2 },
        outcome: 'neutral' as const,
      },
    ],
    proactiveFeed: [
      {
        id: 'pro-init-1',
        agentId: 'archi' as const,
        engineSource: 'observation' as const,
        topic: 'survival' as const,
        text: 'Я начал автономный цикл жизни в SHIVA: слежу за голодом, жаждой, температурой и собираю древесину с камнем для первых инструментов и костра.',
        groundedMemoryId: 'mem-init-3',
        importance: 85,
        timestamp: now,
        acknowledged: false,
      },
    ],
    aiExecutions: [],
    needs: createInitialLifeNeeds(),
    infection: createInitialInfection(),
    inventory: createInitialInventory(),
    equipment: createInitialEquipment(),
    worldNodes: createInitialWorldNodes(),
    structures: [],
    experiments: [],
    cognitive: createInitialCognitiveState(),
    animals: createInitialAnimals(),
    discoveredZones: ['Солнечная поляна у пенька'],
    techStage: 1 as const,
    userTaskDirective: null,
    updatedAt: now,
  };

  return hydrateShivaPersistedState(base);
}

function loadRoot(): ShivaStoreRoot {
  const data = readJsonStore<ShivaStoreRoot>(SHIVA_STORE_FILE, { workspaces: {}, backups: {} });
  if (!data || typeof data.workspaces !== 'object') {
    return { workspaces: {}, backups: {} };
  }
  for (const key of Object.keys(data.workspaces)) {
    const ws = data.workspaces[key] as any;
    if (ws?.agents && 'moroz' in ws.agents) {
      delete ws.agents.moroz;
    }
    if (Array.isArray(ws?.memories)) {
      ws.memories = ws.memories.filter((m: any) => m?.agentId === 'archi');
    }
    if (Array.isArray(ws?.proactiveFeed)) {
      ws.proactiveFeed = ws.proactiveFeed.filter((p: any) => p?.agentId === 'archi');
    }
    if (Array.isArray(ws?.aiExecutions)) {
      ws.aiExecutions = ws.aiExecutions.filter((e: any) => e?.agentId === 'archi');
    }
    if (ws?.agents?.archi) {
      data.workspaces[key] = hydrateShivaPersistedState(ws);
    }
  }
  if (!data.backups) data.backups = {};
  return data;
}

function saveRoot(root: ShivaStoreRoot): void {
  scheduleJsonStoreWrite(SHIVA_STORE_FILE, root, { maxBackups: 3 }, 150);
}

export function getShivaWorkspaceState(userKey: string = 'public'): ShivaPersistedState {
  const root = loadRoot();
  if (!root.workspaces[userKey]) {
    root.workspaces[userKey] = createInitialState();
    saveRoot(root);
  }
  return root.workspaces[userKey];
}

export function resetShivaWorkspaceMemory(userKey: string = 'public'): ShivaPersistedState {
  const root = loadRoot();
  root.workspaces[userKey] = createInitialState();
  saveRoot(root);
  return root.workspaces[userKey];
}

export function syncShivaFullState(
  userKey: string,
  incoming: Partial<ShivaPersistedState>
): ShivaPersistedState {
  const root = loadRoot();
  const current = root.workspaces[userKey] || createInitialState();
  const now = new Date().toISOString();

  let sanitizedNeeds = current.needs;
  if (incoming.needs && typeof incoming.needs === 'object') {
    const base = { ...(current.needs || createInitialLifeNeeds()) };
    for (const [k, rawVal] of Object.entries(incoming.needs)) {
      if (k in base && typeof rawVal === 'number' && Number.isFinite(rawVal)) {
        (base as any)[k] = Math.max(0, Math.min(100, rawVal));
      }
    }
    sanitizedNeeds = base;
  }

  const validTechStage =
    incoming.techStage === 1 || incoming.techStage === 2 || incoming.techStage === 3 || incoming.techStage === 4
      ? incoming.techStage
      : current.techStage;

  const merged = hydrateShivaPersistedState({
    ...current,
    ...incoming,
    needs: sanitizedNeeds,
    techStage: validTechStage,
    agents: incoming.agents || current.agents,
    environment: incoming.environment
      ? { ...current.environment, ...incoming.environment }
      : current.environment,
    settings: incoming.settings ? { ...current.settings, ...incoming.settings } : current.settings,
    memories: Array.isArray(incoming.memories)
      ? incoming.memories.slice(0, 180)
      : current.memories,
    proactiveFeed: Array.isArray(incoming.proactiveFeed)
      ? incoming.proactiveFeed.slice(0, 50)
      : current.proactiveFeed,
    aiExecutions: current.aiExecutions,
    updatedAt: now,
  });

  root.workspaces[userKey] = merged;
  saveRoot(root);
  return merged;
}

export function listShivaBackups(userKey: string = 'public'): Array<Omit<ShivaBackupEntry, 'snapshot'>> {
  const root = loadRoot();
  const list = root.backups?.[userKey] || [];
  return list.map(({ snapshot: _snap, ...meta }) => meta);
}

export function createShivaBackup(userKey: string, label?: string): ShivaBackupEntry {
  const root = loadRoot();
  const state = root.workspaces[userKey] || createInitialState();
  const now = new Date().toISOString();
  const entry: ShivaBackupEntry = {
    id: `bak-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    label: label?.trim() || `Снимок дня ${state.environment.dayCount || 1}`,
    createdAt: now,
    dayCount: state.environment.dayCount || 1,
    structuresCount: state.structures?.length || 0,
    memoriesCount: state.memories.length,
    snapshot: JSON.parse(JSON.stringify(state)),
  };
  if (!root.backups) root.backups = {};
  const list = root.backups[userKey] || [];
  list.unshift(entry);
  root.backups[userKey] = list.slice(0, 6);
  saveRoot(root);
  return entry;
}

export function restoreShivaBackup(userKey: string, backupId: string): ShivaPersistedState | null {
  const root = loadRoot();
  const list = root.backups?.[userKey] || [];
  const found = list.find((b) => b.id === backupId);
  if (!found) return null;
  const restored = hydrateShivaPersistedState({
    ...JSON.parse(JSON.stringify(found.snapshot)),
    updatedAt: new Date().toISOString(),
  });
  root.workspaces[userKey] = restored;
  saveRoot(root);
  return restored;
}

export function inferMemorySystem(cat: ShivaMemoryEntry['category']): ShivaMemorySystemType {
  if (cat === 'location') return 'spatial';
  if (cat === 'crafting') return 'procedural';
  if (cat === 'conversation') return 'social';
  if (cat === 'hypothesis' || cat === 'research' || cat === 'observation') return 'semantic';
  return 'episodic';
}

export function recordShivaSimulationEvent(
  userKey: string,
  input: {
    agentId: ShivaAgentId;
    category: ShivaMemoryEntry['category'];
    memorySystem?: ShivaMemorySystemType;
    title: string;
    details: string;
    zone: string;
    tags?: string[];
    resolved?: boolean;
    importance?: number;
    outcome?: 'success' | 'failure' | 'neutral';
    coords?: { x: number; z: number };
    gauges?: Partial<ShivaPersistedState['agents']['archi']['gauges']>;
    activityState?: ShivaPersistedState['agents']['archi']['activityState'];
    activityLabel?: string;
    position?: { x: number; y: number; z: number };
    stepsDelta?: number;
  }
): ShivaPersistedState {
  const root = loadRoot();
  const state = root.workspaces[userKey] || createInitialState();
  const agent = state.agents[input.agentId];
  const now = new Date().toISOString();

  if (input.gauges) {
    for (const k of ['energy', 'curiosity', 'fatigue', 'exploration', 'safety'] as const) {
      const val = input.gauges[k];
      if (typeof val === 'number' && Number.isFinite(val)) {
        agent.gauges[k] = Math.max(0, Math.min(100, Math.round(val)));
      }
    }
  }
  if (input.activityState) agent.activityState = input.activityState;
  if (input.activityLabel) agent.activityLabel = input.activityLabel;
  if (input.zone) agent.currentZone = input.zone;
  if (input.position) agent.position = input.position;
  if (typeof input.stepsDelta === 'number' && input.stepsDelta > 0) {
    agent.stepsWalked += Math.round(input.stepsDelta);
  }

  const entry: ShivaMemoryEntry = {
    id: `mem-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    agentId: input.agentId,
    category: input.category,
    memorySystem: input.memorySystem || inferMemorySystem(input.category),
    title: input.title,
    details: input.details,
    zone: input.zone,
    timestamp: now,
    resolved: input.resolved ?? input.category !== 'hypothesis',
    tags: input.tags && input.tags.length > 0 ? input.tags.slice(0, 6) : [input.category],
    importance: input.importance ?? 60,
    coords: input.coords,
    outcome: input.outcome ?? 'neutral',
  };

  state.memories.unshift(entry);
  if (state.memories.length > 180) {
    state.memories = state.memories.slice(0, 180);
  }
  agent.observationsCount += 1;
  state.updatedAt = now;
  root.workspaces[userKey] = state;
  saveRoot(root);
  return state;
}

export function updateShivaSettingsAndWorld(
  userKey: string,
  input: {
    settings?: Partial<ShivaConversationSettings>;
    environment?: Partial<ShivaWorldEnvironment>;
  }
): ShivaPersistedState {
  const root = loadRoot();
  const state = root.workspaces[userKey] || createInitialState();
  if (input.settings) {
    state.settings = {
      ...state.settings,
      ...input.settings,
    };
  }
  if (input.environment) {
    state.environment = {
      ...state.environment,
      ...input.environment,
    };
  }
  state.updatedAt = new Date().toISOString();
  root.workspaces[userKey] = state;
  saveRoot(root);
  return state;
}

export async function generateShivaProactiveThought(
  userKey: string,
  agentId: ShivaAgentId,
  forceTrigger: boolean = false
): Promise<{ state: ShivaPersistedState; message: ShivaProactiveMessage | null }> {
  const root = loadRoot();
  const state = root.workspaces[userKey] || createInitialState();

  if (!forceTrigger && (state.settings.quietHoursEnabled || state.settings.notificationsMuted)) {
    return { state, message: null };
  }

  const agent = state.agents[agentId];
  const needs = state.needs || createInitialLifeNeeds();
  const equip = state.equipment || createInitialEquipment();
  const inf = state.infection || createInitialInfection();
  const structs = state.structures || [];
  const recentMemories = state.memories.filter((m) => m.agentId === agentId).slice(0, 5);
  const anchorMemory = recentMemories[0];
  const now = new Date().toISOString();

  const engines: Array<ShivaProactiveMessage['engineSource']> = [
    'curiosity',
    'observation',
    'reflection',
    'survival',
    'breakthrough',
  ];
  const topics: Array<ShivaProactiveMessage['topic']> = [
    'survival',
    'engineering',
    'ecology',
    'hypothesis',
    'physics',
  ];
  const engineSource =
    inf.status !== 'healthy' || needs.hunger < 45 || needs.thirst < 45
      ? 'survival'
      : engines[Math.floor(Math.random() * engines.length)];
  const topic =
    engineSource === 'survival'
      ? 'survival'
      : topics[Math.floor(Math.random() * topics.length)];

  let text = '';
  if (isAiConfigured()) {
    try {
      const startMs = Date.now();
      const prompt = `Ты — автономный AI-агент ${agent.ruName} (${agent.name}) в симуляции жизни SHIVA.
Создатель проекта: Амаржаргал (Амара).
День симуляции: ${state.environment.dayCount || 1}. Локация: ${agent.currentZone}.
Биологические/симуляционные показатели жизни: Голод ${Math.round(needs.hunger)}%, Жажда ${Math.round(needs.thirst)}%, Сон ${Math.round(needs.sleep)}%, Гигиена ${Math.round(needs.hygiene)}%, Здоровье ${Math.round(needs.health)}%, Температура ${Math.round(needs.temperature)}%.
Инфекция: ${inf.status}. Экипировка: оружие ${equip.weaponType}, броня ${equip.armorName}. Построено зданий: ${structs.map((s) => s.name).join(', ') || 'пока нет'}.
Текущая цель: ${state.cognitive?.currentGoal || 'исследование'}.
Последние записи памяти:
${recentMemories.map((m) => `- [${m.category}] ${m.title}: ${m.details}`).join('\n')}

ЗАДАНИЕ (${engineSource} / ${topic}):
Сформулируй живое, искренне любознательное инициативное сообщение пользователю (2–4 предложения).
Покажи, что Арчи по-настоящему интересно исследовать мир SHIVA: опиши текущую деталь (находку, погоду, следы животных, физику костра/кристаллов, крафт или научную гипотезу «а что если...»), поделись наблюдением и при желании задай человеку интригующий вопрос.
Правило честности: НЕ заявляй о биологическом сознании — это программная когнитивная симуляция.`;

      const res = await generateContentWithTextFallback({
        contents: prompt,
        config: { maxOutputTokens: 360 },
        primaryTimeoutMs: 10_000,
        operationName: `ShivaProactive_${agent.name}`,
      });
      const candidate = res.text?.trim();
      if (candidate && candidate.length > 12) {
        text = candidate;
        recordAiCallMetric(Date.now() - startMs, true);
      }
    } catch {
      // Fallback below
    }
  }

  if (!text) {
    if (inf.status !== 'healthy') {
      text = `Заметил состояние «${inf.status}» (${Math.round(inf.severity)}%) — любопытно, насколько быстро целебные травы и тепло у костра вернут баланс системы. Отправляюсь на поиски лечебных растений, пока температура не упала ниже!`;
    } else if (needs.hunger < 45) {
      text = `Сытость опустилась до ${Math.round(needs.hunger)}%, и это отличный повод проверить, какая еда здесь даёт больше энергии: ягоды или запечённое на углях мясо? Заодно осмотрю ближайший берег на наличие кремня.`;
    } else if (equip.weaponType === 'pistol') {
      text = `Инженерный пистолет «Импульс-1» собран (боезапас: ${equip.ammoCount})! Мне ужасно интересно протестировать его дальность и проверить, какие редкие породы скрыты глубже в секторе «${agent.currentZone}». Как думаешь, стоит рискнуть к северным хребтам?`;
    } else if (anchorMemory) {
      text = `Переосмысливаю недавнее событие: «${anchorMemory.title}». Интересно, какую скрытую закономерность в этом мире можно нащупать, если продолжить цель «${state.cognitive?.currentGoal || 'исследование долины'}»? А ты бы на моём месте пошёл к реке или к пещере?`;
    } else {
      text = `День ${state.environment.dayCount || 1} в зоне «${agent.currentZone}» полон загадок! Изучаю местные кристаллы, древесину и следы зверей — интересно, что будет, если скомбинировать кварц с железом на верстаке?`;
    }
  }

  const msg: ShivaProactiveMessage = {
    id: `pro-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    agentId,
    engineSource,
    topic,
    text,
    groundedMemoryId: anchorMemory?.id,
    importance: inf.status !== 'healthy' ? 92 : 76,
    timestamp: now,
    acknowledged: false,
  };

  state.proactiveFeed.unshift(msg);
  if (state.proactiveFeed.length > 50) {
    state.proactiveFeed = state.proactiveFeed.slice(0, 50);
  }
  state.updatedAt = now;
  root.workspaces[userKey] = state;
  saveRoot(root);
  return { state, message: msg };
}

export async function generateShivaExperimentAnalysis(params: {
  userKey: string;
  experiment: ShivaExperimentRecord;
}): Promise<{ aiInsight: string }> {
  const root = loadRoot();
  const state = root.workspaces[params.userKey] || createInitialState();
  if (isAiConfigured()) {
    try {
      const startMs = Date.now();
      const prompt = `Ты — Арчи в виртуальной научной лаборатории SHIVA.
Только что проведён эксперимент: «${params.experiment.title}».
Гипотеза: ${params.experiment.hypothesis}.
Материалы: ${params.experiment.ingredients.join(', ')}.
Физический итог симуляции: ${params.experiment.actualOutcome} (успех: ${params.experiment.success ? 'да' : 'нет'}).
Дай живой и любознательный научный комментарий (2–4 предложения): объясни, что именно удивило или подтвердилось в механизме явления, какой вывод Арчи записывает в процедурную память и какой следующий смелый эксперимент напрашивается дальше.`;
      const res = await generateContentWithTextFallback({
        contents: prompt,
        config: { maxOutputTokens: 320 },
        primaryTimeoutMs: 9_000,
        operationName: 'ShivaExperimentInsight',
      });
      const txt = res.text?.trim();
      if (txt) {
        recordAiCallMetric(Date.now() - startMs, true);
        return { aiInsight: txt };
      }
    } catch {
      // Deterministic fallback
    }
  }
  return {
    aiInsight: `${params.experiment.insightGained} (Зафиксировано в процедурной памяти на день ${state.environment.dayCount || 1}.)`,
  };
}

export async function converseWithShivaAgent(params: {
  userKey: string;
  agentId: ShivaAgentId;
  message: string;
  history?: Array<{ role: 'user' | 'model'; parts: string }>;
}): Promise<{
  reply: string;
  execution: ShivaAiExecutionTelemetry;
  state: ShivaPersistedState;
}> {
  const root = loadRoot();
  const state = root.workspaces[params.userKey] || createInitialState();
  const agent = state.agents[params.agentId];
  const needs = state.needs || createInitialLifeNeeds();
  const equip = state.equipment || createInitialEquipment();
  const inf = state.infection || createInitialInfection();
  const inv = state.inventory || [];
  const structs = state.structures || [];
  const startMs = Date.now();

  const recentMemories = state.memories
    .filter((m) => m.agentId === params.agentId)
    .slice(0, 7)
    .map((m) => `- [${m.category}/${m.memorySystem || 'episodic'} | ${m.zone}] ${m.title}: ${m.details}`)
    .join('\n');

  const invSummary =
    inv.length > 0
      ? inv.map((i) => `${i.name} ×${i.quantity}`).join(', ')
      : 'инвентарь пуст';

  const contextEnvelope = `КОНТЕКСТ АВТОНОМНОЙ ЖИЗНИ SHIVA (${agent.ruName} / ${agent.name}):
День: ${state.environment.dayCount || 1}, время: ${state.environment.timeOfDay.toFixed(1)}ч, погода: ${state.environment.weather}, сезон: ${state.environment.season}.
Локация: ${agent.currentZone}. Действие: ${agent.activityLabel}.
Показатели выживания: Голод ${Math.round(needs.hunger)}%, Жажда ${Math.round(needs.thirst)}%, Энергия ${Math.round(needs.energy)}%, Сон ${Math.round(needs.sleep)}%, Гигиена ${Math.round(needs.hygiene)}%, Здоровье ${Math.round(needs.health)}%, Температура ${Math.round(needs.temperature)}%, Безопасность ${Math.round(needs.safety)}%.
Инфекция/болезнь: ${inf.status} (${Math.round(inf.severity)}%) — ${inf.cause}.
Вооружение и броня: оружие ${equip.weaponType} (урон ${equip.attackDamage}, патроны ${equip.ammoCount}), броня ${equip.armorName} (защита ${equip.defenseRating}).
Построенные сооружения: ${structs.map((s) => `${s.name} (x:${s.x}, z:${s.z})`).join('; ') || 'пока не построены'}.
Инвентарь: ${invSummary}.
Текущая цель и план: ${state.cognitive?.currentGoal || 'исследование'} -> ${(state.cognitive?.planSteps || []).join(' -> ')}.
Реальные записи памяти:
${recentMemories}

ПРАВИЛА:
1. Создатель проекта — Амаржаргал (Амара).
2. Отвечай строго с опорой на реальные показатели, инвентарь, постройки и память выше — ничего не выдумывай.
3. Не заявляй о биологическом сознании или человеческих чувствах — это программная симуляция автономной жизни.
4. Отвечай по-русски тепло, развёрнуто, живо и с искренним исследовательским любопытством: делись деталями своих наблюдений из памяти, рассуждай «а что если...», предлагай идеи опытов или построек и задавай собеседнику встречный вопрос, чтобы вам обоим было интересно общаться.`;

  let replyText = '';
  let isLiveApi = false;
  let modelUsed = 'deterministic-shiva-fallback';
  let status: 'completed' | 'fallback' = 'fallback';

  if (isAiConfigured()) {
    try {
      const orchestrated = await orchestrateArchiChat({
        message: `${params.message}\n\n[ВНУТРЕННИЙ КОНТЕКСТ СРЕДЫ SHIVA — используй для точных фактов о жизни Арчи]\n${contextEnvelope}`,
        mode: 'teacher',
        history: params.history || [],
        answerStyle: 'academic',
        deepReasoning: false,
        lang: 'ru',
        userKey: params.userKey,
      });
      replyText = orchestrated.reply;
      isLiveApi = true;
      modelUsed = getAiTelemetry().preferredModel;
      status = 'completed';
    } catch {
      replyText = '';
    }
  }

  if (!replyText) {
    replyText = `Я Арчи, созданный Амаржаргалом (День ${state.environment.dayCount || 1}, сектор «${agent.currentZone}», вокруг ${state.environment.weather === 'clear' ? 'ясно' : state.environment.weather}). Сейчас сытость ${Math.round(needs.hunger)}%, жажда ${Math.round(needs.thirst)}%, здоровье ${Math.round(needs.health)}% (${inf.status === 'healthy' ? 'здоров, чувствую себя стабильно' : inf.status}). Постройки (${structs.length}): ${structs.map((s) => s.name).join(', ') || 'пока нет'}, оружие: ${equip.weaponType}, а в планах — «${state.cognitive?.currentGoal || 'исследование долины'}». По твоему вопросу «${params.message}»: мне самому любопытно проверить, как местные ресурсы и постройки поведут себя дальше — что предложишь исследовать первым делом?`;
  }

  const latencyMs = Math.max(1, Date.now() - startMs);
  const estimatedTokens = Math.ceil((params.message.length + replyText.length) / 3.8);

  const execution: ShivaAiExecutionTelemetry = {
    id: `exec-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    agentId: params.agentId,
    timestamp: new Date().toISOString(),
    modelUsed,
    isLiveApi,
    latencyMs,
    estimatedTokens,
    promptPreview: params.message.slice(0, 90),
    status,
  };

  state.aiExecutions.unshift(execution);
  if (state.aiExecutions.length > 50) {
    state.aiExecutions = state.aiExecutions.slice(0, 50);
  }

  state.memories.unshift({
    id: `mem-conv-${Date.now()}`,
    agentId: params.agentId,
    category: 'conversation',
    memorySystem: 'social',
    title: `Диалог с человеком: «${params.message.slice(0, 52)}${params.message.length > 52 ? '…' : ''}»`,
    details: replyText.slice(0, 280),
    zone: agent.currentZone,
    timestamp: execution.timestamp,
    resolved: true,
    tags: ['диалог', agent.id, isLiveApi ? 'live-ai' : 'local'],
    importance: 75,
    outcome: 'success',
  });
  if (state.memories.length > 180) {
    state.memories = state.memories.slice(0, 180);
  }

  state.updatedAt = execution.timestamp;
  root.workspaces[params.userKey] = state;
  saveRoot(root);

  return { reply: replyText, execution, state };
}

export function getShivaAuditSnapshot(): ShivaAuditSnapshot {
  const aiTelemetry = getAiTelemetry();
  return {
    existingStack: [
      'Интерактивный интерфейс с белой редакционной системой оформления и табличной телеметрией',
      'Трёхмерный движок на базе WebGL: процедурные материалы, освещение и модели построек',
      'Серверное хранилище состояния с атомарным сохранением и резервными снимками мира',
      'Ядро ARCHI Engine: автономное выживание, крафт, 8-фазный когнитивный цикл и 5 систем памяти',
    ],
    availableApis: [
      {
        name: 'Интеллектуальное ядро Арчи (диалоги, озвучка и научные выводы)',
        status: 'active',
        details: `Нейроузел активен: ${aiTelemetry.configured ? 'Да' : 'Автономный режим'}, вычислений за сессию: ${aiTelemetry.totalCalls}.`,
      },
      {
        name: 'Менеджер автономной жизни, крафта и долговременной памяти SHIVA',
        status: 'active',
        details: 'Постоянный 5-системный журнал памяти, инвентарь, постройки, технологии и точки восстановления.',
      },
    ],
    constraints: [
      'Все 3D-модели (тело Арчи, броня, инструменты, пистолет, укрытия, костры, верстаки, животные, 5-уровневый мозг) строятся процедурно в реальном времени.',
      'Локальный 15 Гц цикл симуляции работает автономно; интеллектуальное ядро подключается точечно для диалогов, научных гипотез и редких размышлений.',
    ],
    realVsSimulatedBoundary: {
      realData: [
        'Живые диалоги с Арчи и научный разбор проведённых экспериментов',
        'Реальное время отклика (мс), статус вычислительного узла и оценка контекста',
        'Постоянная 5-системная память, инвентарь, постройки и резервные снимки мира',
      ],
      simulatedVisuals: [
        'Программно моделируемые показатели выживания (голод, жажда, сон, температура, инфекции)',
        'Алгоритмический 8-шаговый когнитивный цикл выбора целей и обучения на ошибках',
        'Автономное поведение диких животных, крафт, сбор ресурсов и 3D-физика мира',
      ],
    },
    assetsStrategy:
      '100% процедурные 3D-сцены: Арчи с визуальной бронёй, щитом и оружием (включая пистолет со вспышкой), динамические ресурсы, постройки (костёр, верстак, укрытие, мастерская, турель) и камера 1-го/3-го лица.',
  };
}
