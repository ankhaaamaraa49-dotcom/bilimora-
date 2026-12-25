export type ShivaAgentId = 'archi';

export type ShivaSectionId =
  | 'world'
  | 'life'
  | 'body'
  | 'anatomy'
  | 'brain'
  | 'neural'
  | 'memory'
  | 'conversation'
  | 'code'
  | 'analytics';

export type ShivaBodySystemId =
  | 'skeleton'
  | 'neural'
  | 'energy'
  | 'circulation'
  | 'sensor'
  | 'computing'
  | 'cooling';

export type ShivaBodyViewMode = 'solid' | 'transparent' | 'xray';

export type ShivaBrainLevel = 1 | 2 | 3 | 4 | 5;

export type ShivaWeather = 'clear' | 'mist' | 'rain' | 'snow';
export type ShivaSeason = 'spring' | 'summer' | 'autumn' | 'winter';
export type ShivaDayPhase = 'morning' | 'day' | 'evening' | 'night';

export type ShivaAnimalSpecies = 'deer' | 'hare' | 'bird' | 'wolf' | 'bear';
export type ShivaAnimalTemperament = 'friendly' | 'potentially_dangerous';

export type ShivaAgentActivityState =
  | 'exploring'
  | 'observing'
  | 'resting'
  | 'retreating'
  | 'receiving_query'
  | 'seeking_stump'
  | 'seated_thinking'
  | 'conversing'
  | 'foraging'
  | 'drinking'
  | 'eating'
  | 'bathing'
  | 'sleeping'
  | 'gathering'
  | 'hunting'
  | 'crafting'
  | 'building'
  | 'treating'
  | 'fighting'
  | 'experimenting';

export interface ShivaSimulationGauges {
  energy: number;
  curiosity: number;
  fatigue: number;
  exploration: number;
  safety: number;
}

export interface ShivaLifeNeeds {
  hunger: number; // 0..100 (100 = full)
  thirst: number; // 0..100 (100 = hydrated)
  energy: number; // 0..100
  sleep: number; // 0..100 (100 = well rested)
  hygiene: number; // 0..100 (100 = clean)
  health: number; // 0..100
  temperature: number; // 0..100 (optimal 65..85; <35 hypothermia risk)
  safety: number; // 0..100
  curiosity: number; // 0..100
  socialNeed: number; // 0..100 (100 = satisfied)
}

export type ShivaInfectionStatus =
  | 'healthy'
  | 'hypothermia'
  | 'wound_infection'
  | 'fever'
  | 'food_poisoning';

export interface ShivaInfectionState {
  status: ShivaInfectionStatus;
  severity: number; // 0..100
  cause: string;
  diagnosedAt: string | null;
  treatmentProgress: number; // 0..100
}

export type ShivaItemType =
  | 'resource'
  | 'food'
  | 'medicine'
  | 'tool'
  | 'weapon'
  | 'armor'
  | 'ammo'
  | 'component';

export interface ShivaInventoryItem {
  id: string;
  templateId: string;
  name: string;
  type: ShivaItemType;
  quantity: number;
  weightKg: number;
  durability: number;
  maxDurability: number;
  purpose: string;
  uses: string[];
}

export interface ShivaEquipmentState {
  handToolId: string | null;
  weaponType: 'none' | 'club' | 'axe' | 'pickaxe' | 'spear' | 'crystal_blade' | 'pistol';
  armorId: string | null;
  armorTier: 0 | 1 | 2 | 3;
  armorName: string;
  shieldEquipped: boolean;
  ammoCount: number;
  attackDamage: number;
  defenseRating: number;
  lastShotAt?: number;
  lastShotTarget?: { x: number; z: number };
}

export type ShivaWorldNodeKind =
  | 'tree'
  | 'stone_ore'
  | 'iron_ore'
  | 'berry_bush'
  | 'herb_patch'
  | 'crystal_vein';

export interface ShivaWorldNode {
  id: string;
  kind: ShivaWorldNodeKind;
  name: string;
  x: number;
  z: number;
  hp: number;
  maxHp: number;
  yieldItemId: string;
  yieldAmount: number;
  depleted: boolean;
  respawnAtMs?: number;
}

export type ShivaStructureKind =
  | 'campfire'
  | 'workbench'
  | 'shelter'
  | 'storage_chest'
  | 'workshop'
  | 'solar_generator'
  | 'auto_turret';

export interface ShivaStructure {
  id: string;
  kind: ShivaStructureKind;
  name: string;
  x: number;
  z: number;
  hp: number;
  maxHp: number;
  buildProgress: number; // 0..100
  active: boolean;
  builtAtDay: number;
  tier: number;
}

export interface ShivaRecipeIngredient {
  templateId: string;
  name: string;
  quantity: number;
}

export interface ShivaRecipe {
  id: string;
  outputTemplateId: string;
  name: string;
  category: 'survival' | 'tools' | 'armor' | 'weapons' | 'medicine' | 'structures' | 'advanced';
  techStage: 1 | 2 | 3 | 4;
  requiresStructure?: ShivaStructureKind;
  ingredients: ShivaRecipeIngredient[];
  outputQuantity: number;
  description: string;
}

export interface ShivaExperimentRecord {
  id: string;
  title: string;
  hypothesis: string;
  ingredients: string[];
  predictedOutcome: string;
  actualOutcome: string;
  success: boolean;
  insightGained: string;
  techUnlocked?: string;
  timestamp: string;
}

export type ShivaCognitivePhase =
  | 'perception'
  | 'analysis'
  | 'memory_retrieval'
  | 'goal_selection'
  | 'planning'
  | 'action'
  | 'evaluation'
  | 'learning';

export type ShivaMemorySystemType =
  | 'episodic'
  | 'semantic'
  | 'procedural'
  | 'spatial'
  | 'social';

export interface ShivaLearningEvent {
  id: string;
  lesson: string;
  cause: string;
  adjustment: string;
  timestamp: string;
}

export interface ShivaCognitiveState {
  phase: ShivaCognitivePhase;
  cycleCount: number;
  currentGoal: string;
  goalType:
    | 'survive_critical'
    | 'hydrate'
    | 'feed'
    | 'rest_sleep'
    | 'clean_hygiene'
    | 'heal_infection'
    | 'gather_resources'
    | 'craft_gear'
    | 'build_base'
    | 'hunt_food'
    | 'defend'
    | 'experiment'
    | 'explore_learn';
  goalHorizon: 'short' | 'mid' | 'long';
  planSteps: string[];
  activeStepIndex: number;
  currentHypothesis: string;
  perceptions: string[];
  retrievedMemories: string[];
  learningEvents: ShivaLearningEvent[];
  strategyWeights: {
    foragingBias: number;
    combatCourage: number;
    shelterPriority: number;
    techFocus: number;
  };
  lastEvaluation: string;
}

export type ShivaInteractionMode = 'observer' | 'interaction' | 'experiment' | 'debug';
export type ShivaCameraFocus = ShivaAgentId | 'first_person' | 'stump' | 'shelter' | 'free';

export interface ShivaAgentProfile {
  id: ShivaAgentId;
  name: string;
  ruName: string;
  roleTitle: string;
  apiIntegrationStatus: 'live_api_connected' | 'local_simulation_bridge';
  integrationNote: string;
  accentHex: string;
  secondaryHex: string;
  position: { x: number; y: number; z: number };
  headingRad: number;
  activityState: ShivaAgentActivityState;
  activityLabel: string;
  currentZone: string;
  gauges: ShivaSimulationGauges;
  nearestStumpId: string | null;
  stepsWalked: number;
  observationsCount: number;
}

export type ShivaMemoryCategory =
  | 'location'
  | 'animal'
  | 'event'
  | 'observation'
  | 'conversation'
  | 'hypothesis'
  | 'research'
  | 'crafting'
  | 'survival'
  | 'combat';

export interface ShivaMemoryEntry {
  id: string;
  agentId: ShivaAgentId;
  category: ShivaMemoryCategory;
  memorySystem?: ShivaMemorySystemType;
  title: string;
  details: string;
  zone: string;
  timestamp: string;
  resolved?: boolean;
  tags: string[];
  importance?: number;
  coords?: { x: number; z: number };
  outcome?: 'success' | 'failure' | 'neutral';
}

export interface ShivaProactiveMessage {
  id: string;
  agentId: ShivaAgentId;
  engineSource: 'curiosity' | 'observation' | 'reflection' | 'survival' | 'breakthrough';
  topic: 'philosophy' | 'physics' | 'mathematics' | 'ecology' | 'hypothesis' | 'survival' | 'engineering';
  text: string;
  groundedMemoryId?: string;
  importance?: number;
  timestamp: string;
  acknowledged: boolean;
}

export interface ShivaConversationSettings {
  proactiveIntervalSec: number;
  quietHoursEnabled: boolean;
  notificationsMuted: boolean;
  autoSpeakResponses: boolean;
}

export interface ShivaWorldEnvironment {
  timeOfDay: number; // 0..24 hours
  autoCycleTime: boolean;
  weather: ShivaWeather;
  season: ShivaSeason;
  dayCount?: number;
}

export interface ShivaAnimalState {
  id: string;
  species: ShivaAnimalSpecies;
  name: string;
  temperament: ShivaAnimalTemperament;
  x: number;
  z: number;
  headingRad: number;
  behavior: 'foraging' | 'roaming' | 'resting' | 'alert' | 'fleeing' | 'hunting';
  speed: number;
  hp: number;
  maxHp: number;
  alive: boolean;
  respawnAtMs?: number;
}

export interface ShivaAiExecutionTelemetry {
  id: string;
  agentId: ShivaAgentId;
  timestamp: string;
  modelUsed: string;
  isLiveApi: boolean;
  latencyMs: number;
  estimatedTokens: number;
  promptPreview: string;
  status: 'completed' | 'fallback';
}

export interface ShivaPersistedState {
  version: number;
  agents: Record<ShivaAgentId, ShivaAgentProfile>;
  environment: ShivaWorldEnvironment;
  settings: ShivaConversationSettings;
  memories: ShivaMemoryEntry[];
  proactiveFeed: ShivaProactiveMessage[];
  aiExecutions: ShivaAiExecutionTelemetry[];
  // Autonomous Artificial Life extensions (v2)
  needs?: ShivaLifeNeeds;
  infection?: ShivaInfectionState;
  inventory?: ShivaInventoryItem[];
  equipment?: ShivaEquipmentState;
  worldNodes?: ShivaWorldNode[];
  structures?: ShivaStructure[];
  experiments?: ShivaExperimentRecord[];
  cognitive?: ShivaCognitiveState;
  animals?: ShivaAnimalState[];
  discoveredZones?: string[];
  techStage?: 1 | 2 | 3 | 4;
  userTaskDirective?: string | null;
  updatedAt: string;
}

export interface ShivaAuditSnapshot {
  existingStack: string[];
  availableApis: Array<{ name: string; status: 'active' | 'pending_external'; details: string }>;
  constraints: string[];
  realVsSimulatedBoundary: {
    realData: string[];
    simulatedVisuals: string[];
  };
  assetsStrategy: string;
}

export interface ShivaInteractiveStepStatus {
  stepNumber: number;
  label: string;
  active: boolean;
  completed: boolean;
}
