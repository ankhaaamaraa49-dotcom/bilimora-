import { useCallback, useEffect, useRef, useState } from 'react';
import { apiFetch } from '../../services/apiClient.ts';
import { useLanguage } from '../../i18n/LanguageContext.tsx';
import { getShivaInteractiveStepLabels } from '../../i18n/shivaTranslations.ts';
import {
  craftRecipe,
  equipBestGear,
  harvestWorldNode,
  runPhysicsExperiment,
} from '../../simulation/shivaCraftingEngine.ts';
import {
  applyConsumeFood,
  applyMedicalTreatment,
  resolveCombatStrike,
  stepSurvivalTick,
} from '../../simulation/shivaLifeEngine.ts';
import {
  evaluateProactiveCommunication,
  runAutonomousCognitiveCycle,
} from '../../simulation/shivaCognitiveEngine.ts';
import {
  STUMP_POSITION,
  createInitialAnimals,
  createInitialCognitiveState,
  createInitialEquipment,
  createInitialInfection,
  createInitialInventory,
  createInitialLifeNeeds,
  createInitialWorldNodes,
  groundHeightAt,
  hydrateShivaPersistedState,
  isNearWater,
  resolveZoneName,
} from '../../simulation/shivaWorldData.ts';
import type {
  ShivaAgentId,
  ShivaAgentProfile,
  ShivaAnimalState,
  ShivaAuditSnapshot,
  ShivaCameraFocus,
  ShivaConversationSettings,
  ShivaInteractionMode,
  ShivaInteractiveStepStatus,
  ShivaMemoryCategory,
  ShivaMemoryEntry,
  ShivaMemorySystemType,
  ShivaPersistedState,
  ShivaProactiveMessage,
  ShivaWorldEnvironment,
} from '../../types/shiva.ts';

export interface ShivaChatMessage {
  id: string;
  role: 'user' | 'agent';
  agentId: ShivaAgentId;
  text: string;
  timestamp: string;
  modelUsed?: string;
  isLiveApi?: boolean;
  latencyMs?: number;
  estimatedTokens?: number;
}

export interface ShivaBackupMeta {
  id: string;
  label: string;
  createdAt: string;
  dayCount: number;
  structuresCount: number;
  memoriesCount: number;
}

export const INTERACTIVE_STEP_LABELS = [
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

function buildFallbackInitialState(): ShivaPersistedState {
  const now = new Date().toISOString();
  return hydrateShivaPersistedState({
    version: 2,
    agents: {
      archi: {
        id: 'archi',
        name: 'ARCHI',
        ruName: 'Арчи',
        roleTitle: 'Автономный агент выживания, инженерии и исследований',
        apiIntegrationStatus: 'live_api_connected',
        integrationNote: 'Интегрирован с интеллектуальным ядром Bilimora и голосовым модулем.',
        accentHex: '#38BDF8',
        secondaryHex: '#A855F7',
        position: { x: -3.2, y: 0, z: 2.8 },
        headingRad: 0.4,
        activityState: 'exploring',
        activityLabel: 'Изучает восточную поляну и собирает ресурсы',
        currentZone: 'Солнечная поляна у пенька',
        gauges: { energy: 86, curiosity: 78, fatigue: 14, exploration: 42, safety: 94 },
        nearestStumpId: 'stump-clearing-1',
        stepsWalked: 124,
        observationsCount: 5,
      },
    },
    environment: { timeOfDay: 9.5, autoCycleTime: true, weather: 'clear', season: 'autumn', dayCount: 1 },
    settings: {
      proactiveIntervalSec: 25,
      quietHoursEnabled: false,
      notificationsMuted: false,
      autoSpeakResponses: false,
    },
    memories: [],
    proactiveFeed: [],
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
    updatedAt: now,
  });
}

function makeSteps(activeStep: number, labels: string[]): ShivaInteractiveStepStatus[] {
  return labels.map((label, idx) => {
    const stepNumber = idx + 1;
    return {
      stepNumber,
      label,
      active: activeStep === stepNumber,
      completed: activeStep > stepNumber,
    };
  });
}

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

export function useShivaSimulation() {
  const { lang, tr } = useLanguage();
  const trRef = useRef(tr);
  const langRef = useRef(lang);
  useEffect(() => {
    trRef.current = tr;
    langRef.current = lang;
  }, [lang, tr]);

  const [persistedState, setPersistedState] = useState<ShivaPersistedState>(buildFallbackInitialState);
  const [auditSnapshot, setAuditSnapshot] = useState<ShivaAuditSnapshot | null>(null);
  const [backups, setBackups] = useState<ShivaBackupMeta[]>([]);
  const [aiTelemetry, setAiTelemetry] = useState<{
    configured: boolean;
    preferredModel: string;
    totalCalls: number;
    failedCalls: number;
    avgLatencyMs: number;
  } | null>(null);
  const [animals, setAnimals] = useState<ShivaAnimalState[]>(createInitialAnimals);
  const [conversation, setConversation] = useState<ShivaChatMessage[]>([
    {
      id: 'init-welcome',
      role: 'agent',
      agentId: 'archi',
      text: tr(
        'Добро пожаловать в экосистему SHIVA. Я Арчи — самостоятельно слежу за голодом, жаждой, сном, температурой, лечусь от болезней, добываю ресурсы, строю базу, создаю инструменты, броню и даже инженерный пистолет. Задавай вопросы или выдавай задачи!',
        'SHIVA экосистемд тавтай морил. Би бол Арчи — өлсгөлөн, цангаа, нойр, дулаанаа бие даан хянаж, өвчнөө эмчилж, нөөц олборлон, бааз барьж, багаж, хуяг бүр инженерийн гар буу хүртэл бүтээдэг. Асуултаа асууж, даалгавар өгөөрэй!',
        'Welcome to the SHIVA ecosystem. I am ARCHI — I autonomously track hunger, thirst, sleep, and temperature, heal infections, harvest resources, build a base, and craft tools, armor, and even an impulse pistol. Ask questions or assign missions!'
      ),
      timestamp: new Date().toISOString(),
      modelUsed: 'shiva-init',
      isLiveApi: false,
    },
  ]);

  const [activeAgentId, setActiveAgentId] = useState<ShivaAgentId>('archi');
  const [worldFocus, setWorldFocus] = useState<ShivaCameraFocus>('archi');
  const [interactionMode, setInteractionMode] = useState<ShivaInteractionMode>('interaction');
  const [simulationSpeed, setSimulationSpeed] = useState<1 | 2 | 4>(1);
  const [isLiveAiComputing, setIsLiveAiComputing] = useState(false);
  const [lastExecutionLabel, setLastExecutionLabel] = useState<string>(() =>
    tr('Готов к диалогу', 'Харилцаанд бэлэн', 'Ready for dialogue')
  );
  const [interactiveSteps, setInteractiveSteps] = useState<ShivaInteractiveStepStatus[]>(() =>
    makeSteps(0, getShivaInteractiveStepLabels(lang))
  );

  useEffect(() => {
    const labels = getShivaInteractiveStepLabels(lang);
    setInteractiveSteps((prev) =>
      prev.map((step, i) => ({ ...step, label: labels[i] || step.label }))
    );
    setConversation((prev) =>
      prev.map((msg) =>
        msg.id === 'init-welcome'
          ? {
              ...msg,
              text: tr(
                'Добро пожаловать в экосистему SHIVA. Я Арчи — самостоятельно слежу за голодом, жаждой, сном, температурой, лечусь от болезней, добываю ресурсы, строю базу, создаю инструменты, броню и даже инженерный пистолет. Задавай вопросы или выдавай задачи!',
                'SHIVA экосистемд тавтай морил. Би бол Арчи — өлсгөлөн, цангаа, нойр, дулаанаа бие даан хянаж, өвчнөө эмчилж, нөөц олборлон, бааз барьж, багаж, хуяг бүр инженерийн гар буу хүртэл бүтээдэг. Асуултаа асууж, даалгавар өгөөрэй!',
                'Welcome to the SHIVA ecosystem. I am ARCHI — I autonomously track hunger, thirst, sleep, and temperature, heal infections, harvest resources, build a base, and craft tools, armor, and even an impulse pistol. Ask questions or assign missions!'
              ),
            }
          : msg
      )
    );
  }, [lang, tr]);
  const [isQueryRunning, setIsQueryRunning] = useState(false);
  const [loadingInitial, setLoadingInitial] = useState(true);
  const [errorBanner, setErrorBanner] = useState<string | null>(null);
  const [speakingId, setSpeakingId] = useState<string | null>(null);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const isMountedRef = useRef(true);
  const pendingTimersRef = useRef<Set<number>>(new Set());
  const conversationRef = useRef<ShivaChatMessage[]>(conversation);
  const isQueryRunningRef = useRef<boolean>(false);

  useEffect(() => {
    conversationRef.current = conversation;
  }, [conversation]);

  const stateRef = useRef<ShivaPersistedState>(persistedState);
  const animalsRef = useRef<ShivaAnimalState[]>(animals);
  const simulationSpeedRef = useRef<number>(simulationSpeed);
  useEffect(() => {
    simulationSpeedRef.current = simulationSpeed;
  }, [simulationSpeed]);

  const interactiveLockRef = useRef<{ agentId: ShivaAgentId | null; phase: 'none' | 'walking' | 'seated' }>({
    agentId: null,
    phase: 'none',
  });
  const animalWaypointsRef = useRef<Record<string, { x: number; z: number; pauseUntil: number }>>({});
  const lastActionCooldownRef = useRef<number>(0);
  const lastSyncAtRef = useRef<number>(0);
  const lastProactiveCheckRef = useRef<number>(0);

  const syncFullStateToBackend = useCallback(async (snapshot: ShivaPersistedState) => {
    try {
      await apiFetch('/api/shiva/sync', {
        method: 'POST',
        body: {
          agents: {
            archi: {
              position: snapshot.agents.archi.position,
              headingRad: snapshot.agents.archi.headingRad,
              activityState: snapshot.agents.archi.activityState,
              activityLabel: snapshot.agents.archi.activityLabel,
              currentZone: snapshot.agents.archi.currentZone,
              gauges: snapshot.agents.archi.gauges,
              stepsWalked: snapshot.agents.archi.stepsWalked,
            },
          },
          environment: snapshot.environment,
          needs: snapshot.needs,
          cognitive: snapshot.cognitive
            ? {
                phase: snapshot.cognitive.phase,
                cycleCount: snapshot.cognitive.cycleCount,
                currentGoal: snapshot.cognitive.currentGoal,
                goalHorizon: snapshot.cognitive.goalHorizon,
                planSteps: snapshot.cognitive.planSteps,
                activeStepIndex: snapshot.cognitive.activeStepIndex,
                currentHypothesis: snapshot.cognitive.currentHypothesis,
                lastEvaluation: snapshot.cognitive.lastEvaluation,
              }
            : undefined,
          animals: animalsRef.current,
          memories: snapshot.memories,
          proactiveFeed: snapshot.proactiveFeed,
          discoveredZones: snapshot.discoveredZones,
          userTaskDirective: snapshot.userTaskDirective,
        },
      });
    } catch {
      // Non-blocking periodic sync
    }
  }, []);

  const refreshFromBackend = useCallback(async () => {
    try {
      const data = await apiFetch<{
        state: ShivaPersistedState;
        backups?: ShivaBackupMeta[];
        audit: ShivaAuditSnapshot;
        aiTelemetry: any;
      }>('/api/shiva/state');

      if (data?.state) {
        const hydrated = hydrateShivaPersistedState(data.state);
        stateRef.current = hydrated;
        if (hydrated.animals && hydrated.animals.length > 0) {
          animalsRef.current = hydrated.animals;
          setAnimals(hydrated.animals);
        }
        setPersistedState(hydrated);
      }
      if (data?.backups) setBackups(data.backups);
      if (data?.audit) setAuditSnapshot(data.audit);
      if (data?.aiTelemetry) setAiTelemetry(data.aiTelemetry);
    } catch (err: any) {
      setErrorBanner(
        err?.message ||
          trRef.current(
            'Не удалось загрузить состояние SHIVA',
            'SHIVA төлөвийг ачаалж чадсангүй',
            'Failed to load SHIVA state'
          )
      );
    } finally {
      setLoadingInitial(false);
    }
  }, []);

  useEffect(() => {
    refreshFromBackend();
  }, [refreshFromBackend]);

  const stopSpeech = useCallback(() => {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current = null;
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    if (isMountedRef.current) setSpeakingId(null);
  }, []);

  useEffect(() => {
    isMountedRef.current = true;
    const timers = pendingTimersRef.current;
    return () => {
      isMountedRef.current = false;
      timers.forEach((id) => window.clearTimeout(id));
      timers.clear();
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current = null;
      }
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  const speakMessage = useCallback(
    async (msgId: string, text: string) => {
      if (speakingId === msgId) {
        stopSpeech();
        return;
      }
      stopSpeech();
      setSpeakingId(msgId);

      const fallbackBrowserTts = () => {
        if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
          const utter = new SpeechSynthesisUtterance(text.slice(0, 600));
          utter.lang = langRef.current === 'mn' ? 'mn-MN' : langRef.current === 'en' ? 'en-US' : 'ru-RU';
          utter.rate = 1.0;
          utter.onend = () => setSpeakingId(null);
          utter.onerror = () => setSpeakingId(null);
          window.speechSynthesis.speak(utter);
        } else {
          setSpeakingId(null);
        }
      };

      try {
        const res = await fetch('/api/tts', {
          method: 'POST',
          credentials: 'include',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ text: text.slice(0, 900), lang: langRef.current, voiceName: 'Charon' }),
        });
        if (!res.ok) {
          fallbackBrowserTts();
          return;
        }
        const data = await res.json();
        if (data?.audioDataUrl) {
          const audio = new Audio(data.audioDataUrl);
          audioRef.current = audio;
          audio.onended = () => {
            audioRef.current = null;
            setSpeakingId(null);
          };
          audio.onerror = () => {
            audioRef.current = null;
            fallbackBrowserTts();
          };
          await audio.play();
          return;
        }
        fallbackBrowserTts();
      } catch {
        fallbackBrowserTts();
      }
    },
    [speakingId, stopSpeech]
  );

  const pushLocalMemory = useCallback(
    (
      entry: Omit<ShivaMemoryEntry, 'id' | 'agentId' | 'timestamp'> & {
        agentId?: ShivaAgentId;
      }
    ) => {
      const mem: ShivaMemoryEntry = {
        id: `mem-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        agentId: entry.agentId || 'archi',
        timestamp: new Date().toISOString(),
        ...entry,
      };
      const cur = stateRef.current;
      const nextMemories = [mem, ...cur.memories].slice(0, 180);
      cur.memories = nextMemories;
      cur.agents.archi.observationsCount += 1;

      // Event-driven proactive notification check
      const nowMs = Date.now();
      const decision = evaluateProactiveCommunication({
        eventTitle: mem.title,
        eventCategory: mem.category,
        importance: mem.importance ?? 60,
        quietHoursEnabled: cur.settings.quietHoursEnabled,
        notificationsMuted: cur.settings.notificationsMuted,
        lastProactiveTimestampMs: lastProactiveCheckRef.current,
        nowMs,
        minIntervalSec: cur.settings.proactiveIntervalSec || 25,
      });

      if (decision.shouldNotify) {
        lastProactiveCheckRef.current = nowMs;
        const pro: ShivaProactiveMessage = {
          id: `pro-${nowMs}-${Math.random().toString(36).slice(2, 5)}`,
          agentId: 'archi',
          engineSource: decision.engineSource,
          topic: decision.topic,
          text: `${mem.title}. ${mem.details}`,
          groundedMemoryId: mem.id,
          importance: mem.importance,
          timestamp: mem.timestamp,
          acknowledged: false,
        };
        cur.proactiveFeed = [pro, ...cur.proactiveFeed].slice(0, 50);
      }
    },
    []
  );

  const recordSimulationEvent = useCallback(
    async (payload: {
      agentId: ShivaAgentId;
      category: ShivaMemoryCategory;
      memorySystem?: ShivaMemorySystemType;
      title: string;
      details: string;
      zone: string;
      tags?: string[];
      resolved?: boolean;
      stepsDelta?: number;
      importance?: number;
    }) => {
      try {
        const agent = stateRef.current.agents[payload.agentId];
        const res = await apiFetch<{ state: ShivaPersistedState }>('/api/shiva/event', {
          method: 'POST',
          body: {
            ...payload,
            gauges: {
              energy: Math.round(agent.gauges.energy),
              curiosity: Math.round(agent.gauges.curiosity),
              fatigue: Math.round(agent.gauges.fatigue),
              exploration: Math.round(agent.gauges.exploration),
              safety: Math.round(agent.gauges.safety),
            },
            activityState: agent.activityState,
            activityLabel: agent.activityLabel,
            position: {
              x: Number(agent.position.x.toFixed(2)),
              y: Number(agent.position.y.toFixed(2)),
              z: Number(agent.position.z.toFixed(2)),
            },
          },
        });
        if (res?.state) {
          stateRef.current.memories = res.state.memories;
          setPersistedState((prev) => ({
            ...prev,
            memories: res.state.memories,
            aiExecutions: res.state.aiExecutions,
            proactiveFeed: res.state.proactiveFeed,
            updatedAt: res.state.updatedAt,
          }));
        }
      } catch {
        // Ignore transient offline drop
      }
    },
    []
  );

  // MAIN 15Hz AUTONOMOUS LIFE & WORLD LOOP
  useEffect(() => {
    const baseDt = 0.068;
    const timer = window.setInterval(() => {
      const nowMs = Date.now();
      const speedMult = simulationSpeedRef.current;
      const dt = baseDt * speedMult;

      const cur = stateRef.current;
      const nextEnv = { ...cur.environment };

      // 1. Day/Night Cycle & Day Increment
      if (nextEnv.autoCycleTime) {
        const nextHour = nextEnv.timeOfDay + 0.018 * speedMult;
        if (nextHour >= 24) {
          nextEnv.dayCount = (nextEnv.dayCount || 1) + 1;
        }
        nextEnv.timeOfDay = nextHour % 24;
      }

      // 2. Respawn depleted world nodes & dead wildlife
      const nextNodes = (cur.worldNodes || []).map((n) =>
        n.depleted && n.respawnAtMs && nowMs >= n.respawnAtMs
          ? { ...n, depleted: false, hp: n.maxHp, respawnAtMs: undefined }
          : n
      );

      const archiPos = cur.agents.archi.position;
      const alivePredators = animalsRef.current.filter(
        (a) => a.alive && a.temperament === 'potentially_dangerous'
      );

      const nextAnimals = animalsRef.current.map((animal) => {
        if (!animal.alive) {
          if (animal.respawnAtMs && nowMs >= animal.respawnAtMs) {
            return { ...animal, alive: true, hp: animal.maxHp, respawnAtMs: undefined, behavior: 'roaming' as const };
          }
          return animal;
        }

        let wp = animalWaypointsRef.current[animal.id];
        if (!wp) {
          wp = {
            x: animal.x + (Math.random() - 0.5) * 8,
            z: animal.z + (Math.random() - 0.5) * 8,
            pauseUntil: 0,
          };
          animalWaypointsRef.current[animal.id] = wp;
        }

        let behavior = animal.behavior;
        let targetX = wp.x;
        let targetZ = wp.z;
        let animalSpeedMult = 1.0;

        // Friendly animals flee from predators OR ARCHI if armed nearby
        if (animal.temperament === 'friendly' && animal.species !== 'bird') {
          let nearestThreatDist = Infinity;
          let tx = 0;
          let tz = 0;
          for (const p of alivePredators) {
            const d = Math.hypot(animal.x - p.x, animal.z - p.z);
            if (d < nearestThreatDist) {
              nearestThreatDist = d;
              tx = p.x;
              tz = p.z;
            }
          }
          if (nearestThreatDist < 5.4) {
            behavior = 'fleeing';
            animalSpeedMult = 1.65;
            const ang = Math.atan2(animal.x - tx, animal.z - tz);
            targetX = clamp(animal.x + Math.sin(ang) * 6, -19, 19);
            targetZ = clamp(animal.z + Math.cos(ang) * 6, -19, 19);
          } else if (behavior === 'fleeing') {
            behavior = 'roaming';
          }
        } else if (animal.temperament === 'potentially_dangerous') {
          // Wolf/bear senses ARCHI within 6.2m and stalks
          const distArchi = Math.hypot(animal.x - archiPos.x, animal.z - archiPos.z);
          if (distArchi < 6.2) {
            behavior = 'hunting';
            targetX = archiPos.x;
            targetZ = archiPos.z;
            animalSpeedMult = 1.12;
          } else if (behavior === 'hunting') {
            behavior = 'roaming';
          }
        }

        if (nowMs < wp.pauseUntil && behavior !== 'fleeing' && behavior !== 'hunting') {
          return { ...animal, behavior: 'resting' as const };
        }

        const dx = targetX - animal.x;
        const dz = targetZ - animal.z;
        const dist = Math.hypot(dx, dz);

        if (dist < 0.7 && behavior !== 'hunting') {
          const isPred = animal.temperament === 'potentially_dangerous';
          wp.x = clamp((Math.random() - 0.5) * 32, -19, 19);
          wp.z = isPred ? clamp(-17 + Math.random() * 14, -18, 2) : clamp((Math.random() - 0.5) * 30, -16, 17);
          wp.pauseUntil = nowMs + 1500 + Math.random() * 3500;
          return { ...animal, behavior: 'foraging' as const };
        }

        if (dist > 0.25) {
          const step = animal.speed * animalSpeedMult * dt;
          const nx = animal.x + (dx / dist) * step;
          const nz = animal.z + (dz / dist) * step;
          return {
            ...animal,
            x: nx,
            z: nz,
            headingRad: Math.atan2(dx, dz),
            behavior: behavior === 'resting' ? ('roaming' as const) : behavior,
          };
        }
        return animal;
      });
      animalsRef.current = nextAnimals;

      // 3. ARCHI Autonomous Survival, Needs, Cognitive Cycle, Crafting & Combat
      const agent = { ...cur.agents.archi };
      let needs = cur.needs ? { ...cur.needs } : createInitialLifeNeeds();
      let infection = cur.infection ? { ...cur.infection } : createInitialInfection();
      let inventory = cur.inventory ? [...cur.inventory] : createInitialInventory();
      let equipment = cur.equipment ? { ...cur.equipment } : createInitialEquipment();
      let structures = cur.structures ? [...cur.structures] : [];
      let cognitive = cur.cognitive ? { ...cur.cognitive } : createInitialCognitiveState();
      const discoveredZones = cur.discoveredZones ? [...cur.discoveredZones] : ['Солнечная поляна у пенька'];

      const lock = interactiveLockRef.current;

      if (lock.agentId === 'archi' && lock.phase !== 'none') {
        if (lock.phase === 'walking') {
          const dx = STUMP_POSITION.x - agent.position.x;
          const dz = STUMP_POSITION.z - agent.position.z;
          const dist = Math.hypot(dx, dz);
          if (dist > 0.28) {
            const step = Math.min(dist, 3.6 * dt);
            const nx = agent.position.x + (dx / dist) * step;
            const nz = agent.position.z + (dz / dist) * step;
            agent.position = { x: nx, y: groundHeightAt(nx, nz), z: nz };
            agent.headingRad = Math.atan2(dx, dz);
            agent.currentZone = resolveZoneName(nx, nz);
            agent.stepsWalked += 1;
          }
        }
      } else {
        // Run 8-stage Cognitive Cycle decision
        const decision = runAutonomousCognitiveCycle({
          agentPos: agent.position,
          currentZone: agent.currentZone,
          needs,
          infection,
          environment: nextEnv,
          inventory,
          equipment,
          structures,
          worldNodes: nextNodes,
          animals: nextAnimals,
          memories: cur.memories,
          prevCognitive: cognitive,
          userDirective: cur.userTaskDirective,
        });
        cognitive = decision.cognitive;
        agent.activityLabel = decision.activityLabel;

        // Track new zone discovery for spatial memory
        const curZone = resolveZoneName(agent.position.x, agent.position.z);
        agent.currentZone = curZone;
        if (!discoveredZones.includes(curZone)) {
          discoveredZones.push(curZone);
          pushLocalMemory({
            category: 'location',
            memorySystem: 'spatial',
            title: `Открыта новая локация: ${curZone}`,
            details: `Зафиксирована на карте долины (x: ${agent.position.x.toFixed(1)}, z: ${agent.position.z.toFixed(1)}).`,
            zone: curZone,
            tags: ['карта', 'локация'],
            importance: 75,
            coords: { x: agent.position.x, z: agent.position.z },
            outcome: 'success',
          });
        }

        const dx = decision.targetPos.x - agent.position.x;
        const dz = decision.targetPos.z - agent.position.z;
        const distToTarget = Math.hypot(dx, dz);

        const attackReach =
          equipment.weaponType === 'pistol' && equipment.ammoCount > 0 ? 5.6 : 1.55;
        const actionReach =
          decision.intendedAction === 'fight_predator' || decision.intendedAction === 'hunt_prey'
            ? attackReach
            : 1.35;

        if (
          distToTarget > actionReach &&
          decision.intendedAction !== 'eat' &&
          decision.intendedAction !== 'treat'
        ) {
          const moveSpeed =
            decision.intendedAction === 'retreat'
              ? 2.25
              : decision.intendedAction === 'hunt_prey'
              ? 1.85
              : 1.5;
          const step = Math.min(distToTarget, moveSpeed * dt);
          const nx = clamp(agent.position.x + (dx / distToTarget) * step, -19, 19);
          const nz = clamp(agent.position.z + (dz / distToTarget) * step, -17, 17);
          agent.position = { x: nx, y: groundHeightAt(nx, nz), z: nz };
          agent.headingRad = Math.atan2(dx, dz);
          agent.stepsWalked += 1;
          agent.activityState =
            decision.intendedAction === 'retreat'
              ? 'retreating'
              : decision.intendedAction === 'hunt_prey'
              ? 'hunting'
              : 'exploring';
        } else {
          // Execute action in range!
          const actionCooldownReady = nowMs - lastActionCooldownRef.current > Math.max(450, 1250 / speedMult);

          if (decision.intendedAction === 'drink') {
            agent.activityState = 'drinking';
            if (isNearWater(agent.position.x, agent.position.z)) {
              needs.thirst = clamp(needs.thirst + 18 * dt, 0, 100);
              if (needs.thirst > 92 && actionCooldownReady) {
                lastActionCooldownRef.current = nowMs;
                pushLocalMemory({
                  category: 'survival',
                  memorySystem: 'episodic',
                  title: 'Пополнена жажда у водоёма',
                  details: `Арчи напился пресной воды в зоне «${agent.currentZone}».`,
                  zone: agent.currentZone,
                  tags: ['вода', 'выживание'],
                  importance: 45,
                  outcome: 'success',
                });
              }
            }
          } else if (decision.intendedAction === 'bathe') {
            agent.activityState = 'bathing';
            needs.hygiene = clamp(needs.hygiene + 16 * dt, 0, 100);
          } else if (decision.intendedAction === 'sleep') {
            agent.activityState = 'sleeping';
          } else if (decision.intendedAction === 'eat' && decision.eatTemplateId && actionCooldownReady) {
            agent.activityState = 'eating';
            lastActionCooldownRef.current = nowMs;
            const res = applyConsumeFood({
              templateId: decision.eatTemplateId,
              inventory,
              needs,
              infection,
            });
            inventory = res.inventory;
            needs = res.needs;
            infection = res.infection;
            if (res.success) {
              pushLocalMemory({
                category: 'survival',
                memorySystem: 'episodic',
                title: 'Приём пищи',
                details: res.message,
                zone: agent.currentZone,
                tags: ['еда', 'выживание'],
                importance: 55,
                outcome: infection.status === 'food_poisoning' ? 'failure' : 'success',
              });
            }
          } else if (decision.intendedAction === 'treat' && actionCooldownReady) {
            agent.activityState = 'treating';
            lastActionCooldownRef.current = nowMs;
            const medRes = applyMedicalTreatment({ inventory, needs, infection });
            inventory = medRes.inventory;
            needs = medRes.needs;
            infection = medRes.infection;
            if (medRes.usedMedicine) {
              pushLocalMemory({
                category: 'survival',
                memorySystem: 'procedural',
                title: `Лечение инфекции (${medRes.usedMedicine})`,
                details:
                  infection.status === 'healthy'
                    ? 'Инфекция полностью подавлена, состояние стабилизировано.'
                    : `Прогресс лечения: ${Math.round(infection.treatmentProgress)}%.`,
                zone: agent.currentZone,
                tags: ['медицина', 'здоровье'],
                importance: 86,
                outcome: 'success',
              });
            }
          } else if (decision.intendedAction === 'harvest' && decision.targetNodeId && actionCooldownReady) {
            agent.activityState = 'gathering';
            lastActionCooldownRef.current = nowMs;
            const idx = nextNodes.findIndex((n) => n.id === decision.targetNodeId);
            if (idx >= 0) {
              const hRes = harvestWorldNode({
                node: nextNodes[idx],
                inventory,
                equipment,
                nowMs,
              });
              nextNodes[idx] = hRes.node;
              inventory = hRes.inventory;
              equipment = hRes.equipment;
              if (hRes.depletedNow) {
                pushLocalMemory({
                  category: 'observation',
                  memorySystem: 'spatial',
                  title: `Добыт ресурс: ${hRes.node.name} (+${hRes.harvestedAmount})`,
                  details: `Источник исчерпан в точке (${hRes.node.x.toFixed(1)}, ${hRes.node.z.toFixed(1)}). Вес груза обновлён.`,
                  zone: agent.currentZone,
                  tags: ['ресурсы', hRes.node.kind],
                  importance: 52,
                  coords: { x: hRes.node.x, z: hRes.node.z },
                  outcome: 'success',
                });
              }
            }
          } else if (
            (decision.intendedAction === 'craft' || decision.intendedAction === 'build') &&
            decision.targetRecipeId &&
            actionCooldownReady
          ) {
            agent.activityState = decision.intendedAction === 'build' ? 'building' : 'crafting';
            lastActionCooldownRef.current = nowMs;
            const cRes = craftRecipe({
              recipeId: decision.targetRecipeId,
              inventory,
              structures,
              equipment,
              dayCount: nextEnv.dayCount || 1,
              baseAnchor: STUMP_POSITION,
            });
            inventory = cRes.inventory;
            structures = cRes.structures;
            equipment = cRes.equipment;
            if (cRes.success) {
              pushLocalMemory({
                category: 'crafting',
                memorySystem: 'procedural',
                title: cRes.message,
                details: `Технология освоена автономно в День ${nextEnv.dayCount || 1}.`,
                zone: agent.currentZone,
                tags: ['крафт', 'технологии', cRes.craftedTemplateId || 'build'],
                importance:
                  cRes.craftedTemplateId === 'engineered_pistol' ||
                  cRes.builtStructure?.kind === 'shelter' ||
                  cRes.builtStructure?.kind === 'workshop'
                    ? 94
                    : 78,
                outcome: 'success',
              });
            }
          } else if (
            (decision.intendedAction === 'fight_predator' || decision.intendedAction === 'hunt_prey') &&
            decision.targetAnimalId &&
            actionCooldownReady
          ) {
            agent.activityState = decision.intendedAction === 'hunt_prey' ? 'hunting' : 'fighting';
            lastActionCooldownRef.current = nowMs;
            const aIdx = nextAnimals.findIndex((a) => a.id === decision.targetAnimalId);
            if (aIdx >= 0) {
              agent.headingRad = Math.atan2(
                nextAnimals[aIdx].x - agent.position.x,
                nextAnimals[aIdx].z - agent.position.z
              );
              const hit = resolveCombatStrike({
                attackerIsArchi: true,
                animal: nextAnimals[aIdx],
                needs,
                infection,
                inventory,
                equipment,
                nowMs,
              });
              nextAnimals[aIdx] = hit.animal;
              needs = hit.needs;
              infection = hit.infection;
              inventory = hit.inventory;
              equipment = hit.equipment;
              if (!hit.animal.alive && hit.logSummary) {
                cognitive.strategyWeights = {
                  ...cognitive.strategyWeights,
                  combatCourage: clamp(cognitive.strategyWeights.combatCourage + 0.04, 0.1, 1),
                };
                pushLocalMemory({
                  category: 'combat',
                  memorySystem: 'episodic',
                  title: hit.logSummary,
                  details: `Использовано оружие: ${equipment.weaponType}.`,
                  zone: agent.currentZone,
                  tags: ['охота', hit.animal.species],
                  importance: 82,
                  outcome: 'success',
                });
              }
            }
          } else {
            agent.activityState = 'observing';
          }
        }

        // Predator bite if wolf/bear gets within melee 1.35m
        for (let idx = 0; idx < nextAnimals.length; idx++) {
          const pred = nextAnimals[idx];
          if (!pred.alive || pred.temperament !== 'potentially_dangerous') continue;
          const pDist = Math.hypot(pred.x - agent.position.x, pred.z - agent.position.z);
          if (pDist < 1.35 && nowMs - lastActionCooldownRef.current > 1100) {
            lastActionCooldownRef.current = nowMs;
            const bite = resolveCombatStrike({
              attackerIsArchi: false,
              animal: pred,
              needs,
              infection,
              inventory,
              equipment,
              nowMs,
            });
            needs = bite.needs;
            infection = bite.infection;
            inventory = bite.inventory;
            equipment = bite.equipment;
            if (bite.logSummary) {
              cognitive.learningEvents = [
                {
                  id: `learn-${nowMs}`,
                  lesson: `Сближение с ${pred.name} без достаточной брони опасно`,
                  cause: bite.logSummary,
                  adjustment: 'Увеличить приоритет брони, оружия и дистанции безопасности.',
                  timestamp: new Date().toISOString(),
                },
                ...cognitive.learningEvents,
              ].slice(0, 12);
              pushLocalMemory({
                category: 'combat',
                memorySystem: 'episodic',
                title: `Ранение от ${pred.name}`,
                details: bite.logSummary,
                zone: agent.currentZone,
                tags: ['опасность', pred.species],
                importance: 90,
                outcome: 'failure',
              });
            }
          }
        }
      }

      // 4. Survival Tick (Hunger, Thirst, Sleep, Hygiene, Temperature, Health, Infections)
      const surv = stepSurvivalTick({
        dtSec: dt,
        agentPos: agent.position,
        activityState: agent.activityState,
        needs,
        infection,
        environment: nextEnv,
        structures,
        equipment,
      });
      needs = surv.needs;
      infection = surv.infection;

      if (surv.contractedInfection) {
        cognitive.learningEvents = [
          {
            id: `learn-inf-${nowMs}`,
            lesson: `Зафиксирован сбой: ${surv.contractedInfection}`,
            cause: infection.cause,
            adjustment: 'Держать запас целебных трав и костёр для согрева.',
            timestamp: new Date().toISOString(),
          },
          ...cognitive.learningEvents,
        ].slice(0, 12);
        pushLocalMemory({
          category: 'survival',
          memorySystem: 'episodic',
          title: `Заболевание: ${surv.contractedInfection}`,
          details: infection.cause,
          zone: agent.currentZone,
          tags: ['болезнь', 'здоровье'],
          importance: 92,
          outcome: 'failure',
        });
      }
      if (surv.curedInfection) {
        pushLocalMemory({
          category: 'survival',
          memorySystem: 'procedural',
          title: 'Выздоровление и стабилизация организма',
          details: 'Все жизненные показатели возвращены в безопасный диапазон.',
          zone: agent.currentZone,
          tags: ['здоровье', 'лечение'],
          importance: 82,
          outcome: 'success',
        });
      }

      // Sync legacy gauges with rich life needs
      agent.gauges = {
        energy: Math.round(needs.energy),
        curiosity: Math.round(needs.curiosity),
        fatigue: Math.round(100 - needs.sleep),
        exploration: Math.min(100, Math.round((discoveredZones.length / 5) * 100)),
        safety: Math.round(needs.safety),
      };

      // Compute Tech Stage 1..4
      let techStage: 1 | 2 | 3 | 4 = 1;
      if (structures.some((s) => s.kind === 'workbench' || s.kind === 'shelter')) techStage = 2;
      if (equipment.armorTier >= 2 || inventory.some((i) => i.templateId === 'iron_ingot')) techStage = 3;
      if (
        equipment.weaponType === 'pistol' ||
        structures.some((s) => s.kind === 'workshop' || s.kind === 'auto_turret')
      ) {
        techStage = 4;
      }

      const nextSnapshot: ShivaPersistedState = {
        ...cur,
        agents: { archi: agent },
        environment: nextEnv,
        needs,
        infection,
        inventory,
        equipment,
        worldNodes: nextNodes,
        structures,
        cognitive,
        animals: nextAnimals,
        discoveredZones,
        techStage,
        updatedAt: new Date().toISOString(),
      };

      stateRef.current = nextSnapshot;
      setAnimals(nextAnimals);
      setPersistedState(nextSnapshot);

      // Throttled full-state persistence to backend every ~6s
      if (nowMs - lastSyncAtRef.current > 6000) {
        lastSyncAtRef.current = nowMs;
        void syncFullStateToBackend(nextSnapshot);
      }
    }, 68);

    return () => window.clearInterval(timer);
  }, [pushLocalMemory, syncFullStateToBackend]);

  const applyServerCommand = useCallback(
    async (body: Record<string, unknown>) => {
      try {
        const res = await apiFetch<{
          ok: boolean;
          message: string;
          state: ShivaPersistedState;
          experimentRecord?: any;
        }>('/api/shiva/command', {
          method: 'POST',
          body,
          skipAuthPrompt: true,
        });
        if (res?.state && isMountedRef.current) {
          const hydrated = hydrateShivaPersistedState(res.state);
          stateRef.current = hydrated;
          setPersistedState(hydrated);
        }
        return res;
      } catch (err: any) {
        if (isMountedRef.current && err?.message) {
          setErrorBanner(err.message);
        }
        void refreshFromBackend();
        return null;
      }
    },
    [refreshFromBackend]
  );

  // User manual actions routed through server-authoritative /api/shiva/command
  const performManualCraft = useCallback(
    (recipeId: string): { ok: boolean; message: string } => {
      const cur = stateRef.current;
      const res = craftRecipe({
        recipeId,
        inventory: cur.inventory || [],
        structures: cur.structures || [],
        equipment: cur.equipment || createInitialEquipment(),
        dayCount: cur.environment.dayCount || 1,
        baseAnchor: STUMP_POSITION,
      });
      if (res.success) {
        cur.inventory = res.inventory;
        cur.structures = res.structures;
        cur.equipment = res.equipment;
        setPersistedState({ ...cur });
        void applyServerCommand({ command: 'craft', recipeId });
      }
      return { ok: res.success, message: res.message };
    },
    [applyServerCommand]
  );

  const performConsumeOrHeal = useCallback(
    (kind: 'berries' | 'cooked_meat' | 'raw_meat' | 'heal') => {
      const cur = stateRef.current;
      let needs = cur.needs || createInitialLifeNeeds();
      let infection = cur.infection || createInitialInfection();
      let inventory = cur.inventory || [];
      let message: string;

      if (kind === 'heal') {
        const res = applyMedicalTreatment({ inventory, needs, infection });
        inventory = res.inventory;
        needs = res.needs;
        infection = res.infection;
        message = res.usedMedicine
          ? trRef.current(
              `Применено средство: ${res.usedMedicine}`,
              `Хэрэглэсэн эм: ${res.usedMedicine}`,
              `Applied medicine: ${res.usedMedicine}`
            )
          : trRef.current(
              'В инвентаре нет лекарства или лечение не требуется.',
              'Ачаанд эм байхгүй эсвэл эмчилгээ шаардлагагүй.',
              'No medicine in inventory or treatment is not required.'
            );
        void applyServerCommand({ command: 'heal' });
      } else {
        const res = applyConsumeFood({ templateId: kind, inventory, needs, infection });
        inventory = res.inventory;
        needs = res.needs;
        infection = res.infection;
        message = res.message;
        void applyServerCommand({ command: 'consume', templateId: kind });
      }
      cur.inventory = inventory;
      cur.needs = needs;
      cur.infection = infection;
      setPersistedState({ ...cur });
      return message;
    },
    [applyServerCommand]
  );

  const runOpenExperiment = useCallback(
    async (hypothesis: string, ingredients: string[]) => {
      const cur = stateRef.current;
      const cmdRes = await applyServerCommand({
        command: 'experiment',
        hypothesis,
        ingredients,
      });
      const record =
        cmdRes?.experimentRecord ||
        (() => {
          const fallback = runPhysicsExperiment({
            hypothesis,
            ingredients,
            inventory: cur.inventory || [],
            techStage: cur.techStage || 1,
          });
          cur.inventory = fallback.inventory;
          cur.equipment = equipBestGear(fallback.inventory, cur.equipment || createInitialEquipment());
          cur.experiments = [fallback.record, ...(cur.experiments || [])].slice(0, 40);
          setPersistedState({ ...cur });
          return fallback.record;
        })();

      // Ask backend Gemini for optional rich insight without blocking physics outcome
      try {
        const aiRes = await apiFetch<{ aiInsight: string }>('/api/shiva/experiment', {
          method: 'POST',
          body: { experiment: record },
          skipAuthPrompt: true,
        });
        if (aiRes?.aiInsight) {
          cur.experiments = (cur.experiments || []).map((e) =>
            e.id === record.id ? { ...e, insightGained: aiRes.aiInsight } : e
          );
          setPersistedState({ ...cur });
        }
      } catch {
        // Offline insight already captured
      }
      return record;
    },
    [applyServerCommand]
  );

  const triggerStressCondition = useCallback(
    (condition: 'storm_snow' | 'infect_wound' | 'spawn_supply' | 'restore_health') => {
      void applyServerCommand({ command: 'stress_test', condition });
    },
    [applyServerCommand]
  );

  const setTaskDirective = useCallback(
    (directive: string | null) => {
      const cur = stateRef.current;
      cur.userTaskDirective = directive;
      setPersistedState({ ...cur });
      void applyServerCommand({ command: 'set_directive', directive });
    },
    [applyServerCommand]
  );

  const createBackupSnapshot = useCallback(async (label?: string) => {
    await syncFullStateToBackend(stateRef.current);
    const res = await apiFetch<{ backups: ShivaBackupMeta[] }>('/api/shiva/backups', {
      method: 'POST',
      body: { label },
    });
    if (res?.backups) setBackups(res.backups);
  }, [syncFullStateToBackend]);

  const restoreBackupSnapshot = useCallback(async (backupId: string) => {
    const res = await apiFetch<{ state: ShivaPersistedState }>('/api/shiva/backups/restore', {
      method: 'POST',
      body: { backupId },
    });
    if (res?.state) {
      const hydrated = hydrateShivaPersistedState(res.state);
      stateRef.current = hydrated;
      if (hydrated.animals) {
        animalsRef.current = hydrated.animals;
        setAnimals(hydrated.animals);
      }
      setPersistedState(hydrated);
    }
  }, []);

  const triggerProactiveThought = useCallback(async (agentId: ShivaAgentId, force: boolean = true) => {
    try {
      const res = await apiFetch<{ state: ShivaPersistedState; message: ShivaProactiveMessage | null }>(
        '/api/shiva/proactive',
        { method: 'POST', body: { agentId, force }, skipAuthPrompt: true }
      );
      if (res?.state) {
        stateRef.current.proactiveFeed = res.state.proactiveFeed;
        setPersistedState((prev) => ({
          ...prev,
          proactiveFeed: res.state.proactiveFeed,
          updatedAt: res.state.updatedAt,
        }));
      }
      return res?.message || null;
    } catch {
      return null;
    }
  }, []);

  const updateEnvironment = useCallback(async (partial: Partial<ShivaWorldEnvironment>) => {
    const merged = { ...stateRef.current.environment, ...partial };
    stateRef.current.environment = merged;
    setPersistedState((prev) => ({ ...prev, environment: merged }));
    try {
      await apiFetch('/api/shiva/settings', { method: 'POST', body: { environment: merged } });
    } catch {
      // Keep local update smoothly
    }
  }, []);

  const updateSettings = useCallback(async (partial: Partial<ShivaConversationSettings>) => {
    const merged = { ...stateRef.current.settings, ...partial };
    stateRef.current.settings = merged;
    setPersistedState((prev) => ({ ...prev, settings: merged }));
    try {
      await apiFetch('/api/shiva/settings', { method: 'POST', body: { settings: merged } });
    } catch (err: any) {
      setErrorBanner(
        err?.message ||
          trRef.current(
            'Ошибка сохранения настроек',
            'Тохиргоог хадгалахад алдаа гарлаа',
            'Failed to save settings'
          )
      );
    }
  }, []);

  const resetMemory = useCallback(async () => {
    try {
      const res = await apiFetch<{ state: ShivaPersistedState }>('/api/shiva/memory', { method: 'DELETE' });
      if (res?.state) {
        const hydrated = hydrateShivaPersistedState(res.state);
        stateRef.current = hydrated;
        animalsRef.current = hydrated.animals || createInitialAnimals();
        setAnimals(animalsRef.current);
        setPersistedState(hydrated);
      }
    } catch (err: any) {
      setErrorBanner(
        err?.message ||
          trRef.current(
            'Не удалось сбросить симуляцию',
            'Симуляцийг дахин эхлүүлж чадсангүй',
            'Failed to reset simulation'
          )
      );
    }
  }, []);

  // 9-STEP INTERACTIVE RESPONSE PIPELINE
  const sendInteractiveQuery = useCallback(
    async (agentId: ShivaAgentId, rawText: string) => {
      const text = rawText.trim();
      if (!text || isQueryRunningRef.current) return;

      isQueryRunningRef.current = true;
      setErrorBanner(null);
      setIsQueryRunning(true);
      setActiveAgentId(agentId);
      setWorldFocus('archi');

      await syncFullStateToBackend(stateRef.current);

      const userMsgId = `usr-${Date.now()}`;
      setConversation((prev) => [
        ...prev,
        { id: userMsgId, role: 'user', agentId, text, timestamp: new Date().toISOString() },
      ]);

      const wait = (ms: number) =>
        new Promise<boolean>((resolve) => {
          const id = window.setTimeout(() => {
            pendingTimersRef.current.delete(id);
            resolve(isMountedRef.current);
          }, ms);
          pendingTimersRef.current.add(id);
        });

      const patchAgentState = (stateKey: ShivaAgentProfile['activityState'], label: string) => {
        if (!isMountedRef.current) return;
        stateRef.current.agents[agentId] = {
          ...stateRef.current.agents[agentId],
          activityState: stateKey,
          activityLabel: label,
        };
        setPersistedState({ ...stateRef.current });
      };

      const stepLabels = () => getShivaInteractiveStepLabels(langRef.current);
      const t = trRef.current;

      try {
        setInteractiveSteps(makeSteps(1, stepLabels()));
        patchAgentState('receiving_query', t('Получил вопрос от человека', 'Хэрэглэгчийн асуултыг хүлээн авлаа', 'Received user prompt'));
        if (!(await wait(280))) return;

        setInteractiveSteps(makeSteps(2, stepLabels()));
        if (!(await wait(220))) return;

        setInteractiveSteps(makeSteps(3, stepLabels()));
        patchAgentState('seeking_stump', t('Идёт к безопасному пеньку для ответа', 'Хариулах аюулгүй хожуул руу явж байна', 'Walking to safe clearing stump'));
        if (!(await wait(220))) return;

        setInteractiveSteps(makeSteps(4, stepLabels()));
        interactiveLockRef.current = { agentId, phase: 'walking' };
        const walkStart = Date.now();
        while (Date.now() - walkStart < 3200) {
          if (!isMountedRef.current) return;
          const p = stateRef.current.agents[agentId].position;
          if (Math.hypot(STUMP_POSITION.x - p.x, STUMP_POSITION.z - p.z) < 0.45) break;
          if (!(await wait(120))) return;
        }

        setInteractiveSteps(makeSteps(5, stepLabels()));
        interactiveLockRef.current = { agentId, phase: 'seated' };
        stateRef.current.agents[agentId] = {
          ...stateRef.current.agents[agentId],
          position: { x: STUMP_POSITION.x, y: groundHeightAt(STUMP_POSITION.x, STUMP_POSITION.z), z: STUMP_POSITION.z },
          headingRad: 0.25,
          currentZone: 'Солнечная поляна у пенька',
          activityState: 'seated_thinking',
          activityLabel: t('Присел на пенёк и активирует 3D-мозг', 'Хожуул дээр сууж 3D тархиа идэвхжүүлж байна', 'Seated on stump, activating 3D brain'),
        };
        if (stateRef.current.needs) {
          stateRef.current.needs.socialNeed = clamp(stateRef.current.needs.socialNeed + 16, 0, 100);
        }
        setPersistedState({ ...stateRef.current });
        if (!(await wait(300))) return;

        setInteractiveSteps(makeSteps(6, stepLabels()));
        setIsLiveAiComputing(true);
        setLastExecutionLabel(t('Обработка запроса для ARCHI...', 'ARCHI хүсэлтийг боловсруулж байна...', 'Computing response for ARCHI...'));
        if (!(await wait(240))) return;

        setInteractiveSteps(makeSteps(7, stepLabels()));
        const recentHistory = conversationRef.current.slice(-6).map((m) => ({
          role: m.role === 'user' ? ('user' as const) : ('model' as const),
          parts: m.text,
        }));

        const res = await apiFetch<{
          reply: string;
          execution: any;
          state: ShivaPersistedState;
          aiTelemetry?: any;
        }>('/api/shiva/converse', {
          method: 'POST',
          timeoutMs: 360000,
          body: { agentId, message: text, history: recentHistory, language: langRef.current },
        });

        if (!isMountedRef.current) return;
        setIsLiveAiComputing(false);
        if (res?.aiTelemetry) setAiTelemetry(res.aiTelemetry);

        setInteractiveSteps(makeSteps(8, stepLabels()));
        patchAgentState('conversing', t('Озвучивает и показывает ответ', 'Хариултыг уншиж, харуулж байна', 'Speaking and displaying reply'));

        const agentMsgId = `ag-${Date.now()}`;
        setConversation((prev) => [
          ...prev,
          {
            id: agentMsgId,
            role: 'agent',
            agentId,
            text: res.reply,
            timestamp: res.execution?.timestamp || new Date().toISOString(),
            modelUsed: res.execution?.modelUsed,
            isLiveApi: Boolean(res.execution?.isLiveApi),
            latencyMs: res.execution?.latencyMs,
            estimatedTokens: res.execution?.estimatedTokens,
          },
        ]);

        if (res.execution) {
          setLastExecutionLabel(
            `${res.execution.agentId.toUpperCase()} · ${res.execution.modelUsed} · ${res.execution.latencyMs} ${t('мс', 'мс', 'ms')} (${
              res.execution.isLiveApi
                ? t('Активный нейроузел', 'Идэвхтэй мэдрэлийн зангилаа', 'Active neural node')
                : t('Автономный режим', 'Бие даасан горим', 'Autonomous mode')
            })`
          );
        }

        if (res.state) {
          stateRef.current.memories = res.state.memories;
          stateRef.current.aiExecutions = res.state.aiExecutions;
          setPersistedState({ ...stateRef.current });
        }

        if (stateRef.current.settings.autoSpeakResponses && res.reply) {
          void speakMessage(agentMsgId, res.reply);
        }

        if (!(await wait(1100))) return;

        setInteractiveSteps(makeSteps(9, stepLabels()));
        interactiveLockRef.current = { agentId: null, phase: 'none' };
        patchAgentState('exploring', t('Возвращается к автономному циклу жизни', 'Амьдралын бие даасан мөчлөгтөө буцаж байна', 'Returning to autonomous life cycle'));
        if (!(await wait(500))) return;
        setInteractiveSteps(makeSteps(10, stepLabels()));
      } catch (err: any) {
        if (!isMountedRef.current) return;
        setIsLiveAiComputing(false);
        interactiveLockRef.current = { agentId: null, phase: 'none' };
        patchAgentState('exploring', t('Возобновил автономный цикл после сбоя связи', 'Холболтын саатлын дараа бие даасан горимоо сэргээлээ', 'Resumed autonomous cycle after link error'));
        setErrorBanner(
          err?.message ||
            t(
              'Ошибка при обработке ответа агента',
              'Агентын хариултыг боловсруулахад алдаа гарлаа',
              'Error processing agent response'
            )
        );
        setInteractiveSteps(makeSteps(0, stepLabels()));
      } finally {
        isQueryRunningRef.current = false;
        if (isMountedRef.current) setIsQueryRunning(false);
      }
    },
    [speakMessage, syncFullStateToBackend]
  );

  return {
    persistedState,
    auditSnapshot,
    backups,
    aiTelemetry,
    animals,
    conversation,
    activeAgentId,
    setActiveAgentId,
    worldFocus,
    setWorldFocus,
    interactionMode,
    setInteractionMode,
    simulationSpeed,
    setSimulationSpeed,
    isLiveAiComputing,
    lastExecutionLabel,
    interactiveSteps,
    isQueryRunning,
    loadingInitial,
    errorBanner,
    setErrorBanner,
    speakingId,
    speakMessage,
    stopSpeech,
    updateEnvironment,
    updateSettings,
    triggerProactiveThought,
    recordSimulationEvent,
    performManualCraft,
    performConsumeOrHeal,
    runOpenExperiment,
    triggerStressCondition,
    setTaskDirective,
    createBackupSnapshot,
    restoreBackupSnapshot,
    resetMemory,
    sendInteractiveQuery,
    refreshFromBackend,
  };
}
